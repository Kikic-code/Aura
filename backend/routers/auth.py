from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from models import User
from schemas import UserCreate, UserRead, TokenResponse
from auth import create_access_token, get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/google", response_model=TokenResponse)
def google_auth(user_data: UserCreate, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.google_id == user_data.google_id).first()

    if not user:
        user = User(
            google_id=user_data.google_id,
            email=user_data.email,
            name=user_data.name
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    access_token = create_access_token(data={"sub": str(user.id)})

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

@router.get("/me", response_model=UserRead)
def get_current_user_info(current_user: User = Depends(get_current_user)):
    return current_user
