import hashlib
import hmac
import os
import secrets
import smtplib
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from auth import create_access_token, get_current_user
from database import get_db
from google.oauth2 import id_token
from google.auth.transport import requests
from models import EmailOtpCode, User
from schemas import (
    EmailOtpRequest,
    EmailOtpVerifyRequest,
    GoogleAuthRequest,
    TokenResponse,
    UserRead,
)

router = APIRouter(prefix="/auth", tags=["auth"])

OTP_PURPOSE_LOGIN = "login"
OTP_LENGTH = int(os.getenv("OTP_LENGTH", "6"))
OTP_TTL_MINUTES = int(os.getenv("OTP_TTL_MINUTES", "5"))
OTP_MAX_ATTEMPTS = int(os.getenv("OTP_MAX_ATTEMPTS", "5"))
OTP_RESEND_COOLDOWN_SECONDS = int(os.getenv("OTP_RESEND_COOLDOWN_SECONDS", "45"))
OTP_HASH_SECRET = os.getenv("OTP_HASH_SECRET", os.getenv("SECRET_KEY"))
if not OTP_HASH_SECRET or OTP_HASH_SECRET == "change-me":
    raise RuntimeError("OTP_HASH_SECRET (or SECRET_KEY) environment variable is not set or uses a weak default.")
OTP_REQUEST_WINDOW_MINUTES = int(os.getenv("OTP_REQUEST_WINDOW_MINUTES", "15"))
OTP_MAX_REQUESTS_PER_EMAIL_WINDOW = int(os.getenv("OTP_MAX_REQUESTS_PER_EMAIL_WINDOW", "6"))
OTP_MAX_REQUESTS_PER_IP_WINDOW = int(os.getenv("OTP_MAX_REQUESTS_PER_IP_WINDOW", "15"))
OTP_CLEANUP_TOKEN = os.getenv("OTP_CLEANUP_TOKEN")
OTP_USED_RETENTION_HOURS = int(os.getenv("OTP_USED_RETENTION_HOURS", "24"))
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
if not GOOGLE_CLIENT_ID:
    raise RuntimeError("GOOGLE_CLIENT_ID environment variable is not set.")


def _normalize_email(email: str) -> str:
    return email.strip().lower()


def _mask_email(email: str) -> str:
    local, _, domain = email.partition("@")
    if len(local) <= 2:
        masked_local = "*" * len(local)
    else:
        masked_local = f"{local[0]}{'*' * (len(local) - 2)}{local[-1]}"
    return f"{masked_local}@{domain}"


def _hash_otp(email: str, otp: str, purpose: str) -> str:
    payload = f"{purpose}:{_normalize_email(email)}:{otp}".encode("utf-8")
    return hmac.new(OTP_HASH_SECRET.encode("utf-8"), payload, hashlib.sha256).hexdigest()


def _send_otp_email(email: str, otp: str):
    smtp_host = os.getenv("SMTP_HOST")
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_username = os.getenv("SMTP_USERNAME")
    smtp_password = os.getenv("SMTP_PASSWORD")
    smtp_from_email = os.getenv("SMTP_FROM_EMAIL")
    smtp_use_tls = os.getenv("SMTP_USE_TLS", "true").lower() == "true"
    smtp_use_ssl = os.getenv("SMTP_USE_SSL", "false").lower() == "true"

    missing = [
        name
        for name, value in {
            "SMTP_HOST": smtp_host,
            "SMTP_USERNAME": smtp_username,
            "SMTP_PASSWORD": smtp_password,
            "SMTP_FROM_EMAIL": smtp_from_email,
        }.items()
        if not value
    ]
    if missing:
        raise RuntimeError(f"Missing SMTP configuration: {', '.join(missing)}")

    message = EmailMessage()
    message["Subject"] = "Your Aura verification code"
    message["From"] = smtp_from_email
    message["To"] = email
    message.set_content(
        (
            "Your Aura verification code is:\n\n"
            f"{otp}\n\n"
            f"This code expires in {OTP_TTL_MINUTES} minutes.\n"
            "If you didn't request this, you can safely ignore this email."
        )
    )

    if smtp_use_ssl:
        with smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=20) as server:
            server.login(smtp_username, smtp_password)
            server.send_message(message)
        return

    with smtplib.SMTP(smtp_host, smtp_port, timeout=20) as server:
        if smtp_use_tls:
            server.starttls()
        server.login(smtp_username, smtp_password)
        server.send_message(message)


@router.post("/google", response_model=TokenResponse)
def google_auth(request_data: GoogleAuthRequest, db: Session = Depends(get_db)):
    try:
        idinfo = id_token.verify_oauth2_token(
            request_data.credential,
            requests.Request(),
            GOOGLE_CLIENT_ID
        )
    except Exception as e:
        raise HTTPException(
            status_code=401,
            detail=f"Invalid Google token: {str(e)}"
        )

    google_id = idinfo["sub"]
    email = idinfo["email"]
    name = idinfo.get("name")
    picture = idinfo.get("picture")
    email_verified = idinfo.get("email_verified", False)

    user = db.query(User).filter(User.google_id == google_id).first()

    if not user:
        user = db.query(User).filter(User.email == email).first()
        if user and not user.google_id:
            if not email_verified:
                raise HTTPException(
                    status_code=400,
                    detail="Email not verified by Google"
                )
            user.google_id = google_id
            if picture:
                user.picture = picture
            db.add(user)
            db.commit()
            db.refresh(user)

    if not user:
        user = User(
            google_id=google_id,
            email=email,
            name=name,
            picture=picture,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    elif picture and user.picture != picture:
        user.picture = picture
        db.add(user)
        db.commit()
        db.refresh(user)

    access_token = create_access_token(data={"sub": str(user.id)})

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user,
    }


@router.post("/email/request-otp")
def request_email_otp(payload: EmailOtpRequest, request: Request, db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    normalized_email = _normalize_email(payload.email)
    request_ip = request.client.host if request.client else "unknown"
    window_start = now - timedelta(minutes=OTP_REQUEST_WINDOW_MINUTES)

    recent_email_requests = (
        db.query(EmailOtpCode)
        .filter(
            EmailOtpCode.email == normalized_email,
            EmailOtpCode.purpose == OTP_PURPOSE_LOGIN,
            EmailOtpCode.created_at >= window_start,
        )
        .count()
    )
    if recent_email_requests >= OTP_MAX_REQUESTS_PER_EMAIL_WINDOW:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many OTP requests for this email. Try again later.",
        )

    recent_ip_requests = (
        db.query(EmailOtpCode)
        .filter(
            EmailOtpCode.request_ip == request_ip,
            EmailOtpCode.purpose == OTP_PURPOSE_LOGIN,
            EmailOtpCode.created_at >= window_start,
        )
        .count()
    )
    if recent_ip_requests >= OTP_MAX_REQUESTS_PER_IP_WINDOW:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many OTP requests from this network. Try again later.",
        )

    latest_code = (
        db.query(EmailOtpCode)
        .filter(
            EmailOtpCode.email == normalized_email,
            EmailOtpCode.purpose == OTP_PURPOSE_LOGIN,
        )
        .order_by(EmailOtpCode.created_at.desc())
        .first()
    )

    if latest_code and latest_code.created_at:
        cooldown_deadline = latest_code.created_at + timedelta(seconds=OTP_RESEND_COOLDOWN_SECONDS)
        if latest_code.used_at is None and now < cooldown_deadline:
            retry_after = int((cooldown_deadline - now).total_seconds())
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Please wait {max(1, retry_after)}s before requesting another code.",
            )

    (
        db.query(EmailOtpCode)
        .filter(
            EmailOtpCode.email == normalized_email,
            EmailOtpCode.purpose == OTP_PURPOSE_LOGIN,
            EmailOtpCode.used_at.is_(None),
            EmailOtpCode.expires_at > now,
        )
        .update({"used_at": now}, synchronize_session=False)
    )

    otp = f"{secrets.randbelow(10 ** OTP_LENGTH):0{OTP_LENGTH}d}"
    otp_row = EmailOtpCode(
        email=normalized_email,
        otp_hash=_hash_otp(normalized_email, otp, OTP_PURPOSE_LOGIN),
        purpose=OTP_PURPOSE_LOGIN,
        expires_at=now + timedelta(minutes=OTP_TTL_MINUTES),
        max_attempts=OTP_MAX_ATTEMPTS,
        request_ip=request_ip,
    )
    db.add(otp_row)
    db.commit()

    try:
        _send_otp_email(normalized_email, otp)
    except Exception as exc:
        otp_row.used_at = datetime.now(timezone.utc)
        db.add(otp_row)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Could not send OTP email: {str(exc)}",
        ) from exc

    return {
        "message": f"Verification code sent to {_mask_email(normalized_email)}",
        "expires_in_seconds": OTP_TTL_MINUTES * 60,
        "resend_after_seconds": OTP_RESEND_COOLDOWN_SECONDS,
    }


@router.post("/email/verify-otp", response_model=TokenResponse)
def verify_email_otp(payload: EmailOtpVerifyRequest, db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    normalized_email = _normalize_email(payload.email)

    otp_row = (
        db.query(EmailOtpCode)
        .filter(
            EmailOtpCode.email == normalized_email,
            EmailOtpCode.purpose == OTP_PURPOSE_LOGIN,
            EmailOtpCode.used_at.is_(None),
            EmailOtpCode.expires_at > now,
        )
        .order_by(EmailOtpCode.created_at.desc())
        .first()
    )

    if not otp_row:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Code expired or not found. Request a new OTP.",
        )

    if otp_row.attempt_count >= otp_row.max_attempts:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many invalid attempts. Request a new OTP.",
        )

    expected_hash = _hash_otp(normalized_email, payload.otp, OTP_PURPOSE_LOGIN)
    is_valid = hmac.compare_digest(expected_hash, otp_row.otp_hash)
    if not is_valid:
        otp_row.attempt_count += 1
        db.add(otp_row)
        db.commit()
        remaining_attempts = max(0, otp_row.max_attempts - otp_row.attempt_count)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid code. {remaining_attempts} attempts left.",
        )

    user = db.query(User).filter(User.email == normalized_email).first()
    if not user:
        default_name = normalized_email.split("@")[0].replace(".", " ").strip().title() or "Aura User"
        user = User(
            email=normalized_email,
            name=default_name,
            google_id=None,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    otp_row.used_at = datetime.now(timezone.utc)
    otp_row.user_id = user.id
    db.add(otp_row)
    db.commit()

    access_token = create_access_token(data={"sub": str(user.id)})

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user,
    }


@router.get("/me", response_model=UserRead)
def get_current_user_info(current_user: User = Depends(get_current_user)):
    return current_user


@router.post("/otp/cleanup")
def cleanup_otp_records(
    x_cleanup_token: str = Header(default=""),
    db: Session = Depends(get_db),
):
    if not OTP_CLEANUP_TOKEN:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Cleanup endpoint is disabled. Set OTP_CLEANUP_TOKEN to enable it.",
        )

    if not hmac.compare_digest(x_cleanup_token, OTP_CLEANUP_TOKEN):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid cleanup token.",
        )

    now = datetime.now(timezone.utc)
    used_cutoff = now - timedelta(hours=OTP_USED_RETENTION_HOURS)

    deleted_count = (
        db.query(EmailOtpCode)
        .filter(
            or_(
                EmailOtpCode.expires_at < now,
                EmailOtpCode.used_at < used_cutoff,
            )
        )
        .delete(synchronize_session=False)
    )
    db.commit()

    return {
        "deleted_records": deleted_count,
        "used_retention_hours": OTP_USED_RETENTION_HOURS,
    }
