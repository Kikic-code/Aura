import { useState, useEffect, useMemo } from 'react';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import jwtDecode from 'jwt-decode';
import { useNavigate } from 'react-router-dom';
import '../styles/login.css';
import heartIcon from '../../assets/heart.png';
import upIcon from '../../assets/up.png';
import downIcon from '../../assets/down.png';
import cloudIcon from '../../assets/cloud.png';
import talkIcon from '../../assets/talk.png';
import auraHeroImage from '../../assets/aura.png';

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

function LoginCollage() {
  const floatAssets = [heartIcon, upIcon, downIcon, cloudIcon];
  const screens = [
    { kind: 'feedDark', tilt: -14, x: 6, y: 8, h: 72 },
    { kind: 'reviewsLight', tilt: 11, x: 34, y: 18, h: 68 },
    { kind: 'analysisDark', tilt: -8, x: 58, y: 6, h: 76 },
    { kind: 'likesLight', tilt: 16, x: 18, y: 46, h: 64 },
    { kind: 'complaintsDark', tilt: -18, x: 44, y: 52, h: 70 },
    { kind: 'contactsLight', tilt: 9, x: 72, y: 40, h: 66 },
    { kind: 'messagesDark', tilt: 6, x: 78, y: 10, h: 62 },
    { kind: 'tasksLight', tilt: -10, x: 10, y: 22, h: 60 },
  ];
  const floatingIcons = useMemo(() => {
    const count = 8;
    const rand = (min, max) => Number((min + Math.random() * (max - min)).toFixed(2));

    return Array.from({ length: count }, (_, i) => ({
      id: i,
      src: floatAssets[i % floatAssets.length],
      size: rand(52, 96),
      opacity: rand(0.4, 0.9),
      startX: rand(4, 92),
      startY: rand(6, 92),
      midX: rand(6, 94),
      midY: rand(4, 94),
      endX: rand(4, 92),
      endY: rand(6, 92),
      driftDuration: rand(9, 17),
      bobDuration: rand(3.5, 7),
      driftDelay: rand(-14, 0),
      bobDelay: rand(-8, 0),
      rotate: rand(-24, 24),
    }));
  }, []);

  const Screen = ({ kind }) => {
    switch (kind) {
      case 'feedDark':
        return (
          <div className="ms ms-dark">
            <div className="ms-top">
              <div className="ms-title">Care</div>
              <div className="ms-chip" />
            </div>
            <div className="ms-list">
              <div className="ms-item">
                <div className="ms-avatar" />
                <div className="ms-lines">
                  <div className="ms-line w80" />
                  <div className="ms-line w60" />
                </div>
              </div>
              <div className="ms-item">
                <div className="ms-avatar" />
                <div className="ms-lines">
                  <div className="ms-line w75" />
                  <div className="ms-line w55" />
                </div>
              </div>
              <div className="ms-item">
                <div className="ms-avatar" />
                <div className="ms-lines">
                  <div className="ms-line w70" />
                  <div className="ms-line w50" />
                </div>
              </div>
            </div>
            <div className="ms-bottom">
              <div className="ms-dot" />
              <div className="ms-dot" />
              <div className="ms-dot" />
            </div>
          </div>
        );
      case 'reviewsLight':
        return (
          <div className="ms ms-light">
            <div className="ms-top">
              <div className="ms-title">Reviews</div>
              <div className="ms-stars">
                <span className="ms-star on" />
                <span className="ms-star on" />
                <span className="ms-star on" />
                <span className="ms-star on" />
                <span className="ms-star" />
              </div>
            </div>
            <div className="ms-cards">
              <div className="ms-cardRow">
                <div className="ms-avatar sm" />
                <div className="ms-lines">
                  <div className="ms-line w65" />
                  <div className="ms-line w45" />
                </div>
                <div className="ms-pill good" />
              </div>
              <div className="ms-cardRow">
                <div className="ms-avatar sm" />
                <div className="ms-lines">
                  <div className="ms-line w70" />
                  <div className="ms-line w40" />
                </div>
                <div className="ms-pill warn" />
              </div>
              <div className="ms-cardRow">
                <div className="ms-avatar sm" />
                <div className="ms-lines">
                  <div className="ms-line w60" />
                  <div className="ms-line w38" />
                </div>
                <div className="ms-pill good" />
              </div>
            </div>
            <div className="ms-talk-fill">
              <img src={talkIcon} alt="" />
            </div>
            <div className="ms-bottom">
              <div className="ms-nav" />
            </div>
          </div>
        );
      case 'analysisDark':
        return (
          <div className="ms ms-dark">
            <div className="ms-top">
              <div className="ms-title">Analysis</div>
              <div className="ms-chip" />
            </div>
            <div className="ms-ring">
              <div className="ms-ringInner">
                <div className="ms-kpi">86%</div>
                <div className="ms-kpiSub">positive</div>
              </div>
            </div>
            <div className="ms-bars">
              <div className="ms-bar h40" />
              <div className="ms-bar h65" />
              <div className="ms-bar h50" />
              <div className="ms-bar h80" />
              <div className="ms-bar h55" />
            </div>
            <div className="ms-bottom">
              <div className="ms-dot" />
              <div className="ms-dot" />
              <div className="ms-dot" />
            </div>
          </div>
        );
      case 'likesLight':
        return (
          <div className="ms ms-light">
            <div className="ms-top">
              <div className="ms-title">Likes & Dislikes</div>
              <div className="ms-chip light" />
            </div>
            <div className="ms-cards">
              <div className="ms-cardBlock">
                <div className="ms-line w70" />
                <div className="ms-line w55" />
                <div className="ms-reactions">
                  <span className="ms-react good" />
                  <span className="ms-react bad" />
                </div>
              </div>
              <div className="ms-cardBlock">
                <div className="ms-line w65" />
                <div className="ms-line w45" />
                <div className="ms-reactions">
                  <span className="ms-react good" />
                  <span className="ms-react bad" />
                </div>
              </div>
            </div>
            <div className="ms-cta" />
          </div>
        );
      case 'complaintsDark':
        return (
          <div className="ms ms-dark">
            <div className="ms-top">
              <div className="ms-title">Complaints</div>
              <div className="ms-chip" />
            </div>
            <div className="ms-cards">
              <div className="ms-issue">
                <div className="ms-flag" />
                <div className="ms-lines">
                  <div className="ms-line w60" />
                  <div className="ms-line w75" />
                </div>
              </div>
              <div className="ms-issue">
                <div className="ms-flag" />
                <div className="ms-lines">
                  <div className="ms-line w55" />
                  <div className="ms-line w70" />
                </div>
              </div>
              <div className="ms-issue">
                <div className="ms-flag" />
                <div className="ms-lines">
                  <div className="ms-line w62" />
                  <div className="ms-line w68" />
                </div>
              </div>
            </div>
            <div className="ms-bottom">
              <div className="ms-dot" />
              <div className="ms-dot" />
              <div className="ms-dot" />
            </div>
          </div>
        );
      case 'contactsLight':
        return (
          <div className="ms ms-light">
            <div className="ms-top">
              <div className="ms-title">Dark Modes</div>
              <div className="ms-chip light" />
            </div>
            <div className="ms-list">
              <div className="ms-contact">
                <div className="ms-avatar sm" />
                <div className="ms-lines">
                  <div className="ms-line w55" />
                  <div className="ms-line w35" />
                </div>
                <div className="ms-actions">
                  <span className="ms-act" />
                  <span className="ms-act" />
                </div>
              </div>
              <div className="ms-contact">
                <div className="ms-avatar sm" />
                <div className="ms-lines">
                  <div className="ms-line w60" />
                  <div className="ms-line w32" />
                </div>
                <div className="ms-actions">
                  <span className="ms-act" />
                  <span className="ms-act" />
                </div>
              </div>
              <div className="ms-contact">
                <div className="ms-avatar sm" />
                <div className="ms-lines">
                  <div className="ms-line w52" />
                  <div className="ms-line w30" />
                </div>
                <div className="ms-actions">
                  <span className="ms-act" />
                  <span className="ms-act" />
                </div>
              </div>
            </div>
            <div className="ms-bottom">
              <div className="ms-nav" />
            </div>
          </div>
        );
      case 'messagesDark':
        return (
          <div className="ms ms-dark">
            <div className="ms-top">
              <div className="ms-title">Social</div>
              <div className="ms-chip" />
            </div>
            <div className="ms-thread">
              <div className="ms-bubble left" />
              <div className="ms-bubble right" />
              <div className="ms-bubble left short" />
              <div className="ms-bubble right short" />
            </div>
            <div className="ms-bottom">
              <div className="ms-input" />
            </div>
          </div>
        );
      case 'tasksLight':
      default:
        return (
          <div className="ms ms-light">
            <div className="ms-top">
              <div className="ms-title">Seek Mode</div>
              <div className="ms-chip light" />
            </div>
            <div className="ms-cards">
              <div className="ms-task">
                <div className="ms-check" />
                <div className="ms-lines">
                  <div className="ms-line w68" />
                  <div className="ms-line w44" />
                </div>
              </div>
              <div className="ms-task">
                <div className="ms-check" />
                <div className="ms-lines">
                  <div className="ms-line w62" />
                  <div className="ms-line w40" />
                </div>
              </div>
              <div className="ms-task">
                <div className="ms-check" />
                <div className="ms-lines">
                  <div className="ms-line w58" />
                  <div className="ms-line w38" />
                </div>
              </div>
            </div>
            <div className="ms-bottom">
              <div className="ms-nav" />
            </div>
          </div>
        );
    }
  };

  return (
    <div className="login-collage" aria-hidden="true">
      <div className="login-collage-glow" />
      {screens.map((s, i) => (
        <div
          key={i}
          className={`login-collage-card ${i % 3 === 0 ? 'shadow-strong' : ''}`}
          style={{
            '--tilt': `${s.tilt}deg`,
            '--x': `${s.x}%`,
            '--y': `${s.y}%`,
            '--h': `${s.h}%`,
          }}
        >
          <Screen kind={s.kind} />
        </div>
      ))}
      <div className="login-floating-layer">
        {floatingIcons.map((icon) => (
          <img
            key={icon.id}
            className="login-floating-icon"
            src={icon.src}
            alt=""
            style={{
              '--size': `${icon.size}px`,
              '--opacity': icon.opacity,
              '--x0': `${icon.startX}%`,
              '--y0': `${icon.startY}%`,
              '--x1': `${icon.midX}%`,
              '--y1': `${icon.midY}%`,
              '--x2': `${icon.endX}%`,
              '--y2': `${icon.endY}%`,
              '--drift-duration': `${icon.driftDuration}s`,
              '--bob-duration': `${icon.bobDuration}s`,
              '--drift-delay': `${icon.driftDelay}s`,
              '--bob-delay': `${icon.bobDelay}s`,
              '--rotate': `${icon.rotate}deg`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

function Login() {
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const [rateLimitError, setRateLimitError] = useState(null);
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpRequested, setOtpRequested] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const orbitIcons = useMemo(() => {
    const baseIcons = [
      heartIcon, upIcon, downIcon, cloudIcon, heartIcon,
      upIcon, cloudIcon, downIcon, heartIcon, upIcon,
    ];
    const randomInRange = (min, max) => Number((min + Math.random() * (max - min)).toFixed(2));

    return baseIcons.map((icon, index, arr) => ({
      icon,
      angle: Number(((360 / arr.length) * index + randomInRange(-10, 10)).toFixed(2)),
      duration: randomInRange(42, 66),
      delay: randomInRange(-18, 0),
      radiusScale: randomInRange(0.92, 1.12),
      wobbleX: randomInRange(-10, 10),
      wobbleY: randomInRange(-8, 8),
      pulseDuration: randomInRange(4.2, 7.8),
      pulseDelay: randomInRange(-5.5, 0),
      pulseMin: randomInRange(0.58, 0.72),
      pulseMax: randomInRange(0.82, 0.96),
      direction: Math.random() > 0.5 ? 'normal' : 'reverse',
    }));
  }, []);

  useEffect(() => {
    if (resendCountdown <= 0) return undefined;
    const timer = setInterval(() => {
      setResendCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCountdown]);

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      fetch(`${API_BASE_URL}/brands/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
        .then((res) => {
          if (res.ok) navigate('/dashboard');
          else navigate('/onboarding');
        })
        .catch(() => {
          navigate('/onboarding');
        });
    }
  }, [navigate]);

  const handleSuccess = async (credentialResponse) => {
    if (!credentialResponse?.credential) {
      setError('No credential returned from Google.');
      return;
    }

    setLoading(true);
    setError(null);
    setRateLimitError(null);
    setInfo(null);

    try {
      const decoded = jwtDecode(credentialResponse.credential);

      const response = await fetch(`${API_BASE_URL}/auth/google`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          google_id: decoded.sub,
          email: decoded.email,
          name: decoded.name,
          picture: decoded.picture,
        }),
      });

      if (response.ok) {
        const authData = await response.json();
        await completeLogin(authData);
      } else {
        const errorData = await response.json();
        setError(errorData.detail || 'Authentication failed');
      }
    } catch (err) {
      console.error('Authentication error:', err);
      setError('Failed to authenticate with server');
    } finally {
      setLoading(false);
    }
  };

  const completeLogin = async (authData) => {
    localStorage.setItem('auth_token', authData.access_token);
    localStorage.setItem('user', JSON.stringify(authData.user));

    try {
      const brandRes = await fetch(`${API_BASE_URL}/brands/me`, {
        headers: { Authorization: `Bearer ${authData.access_token}` },
      });
      if (brandRes.ok) {
        navigate('/dashboard');
      } else {
        navigate('/onboarding');
      }
    } catch (e) {
      navigate('/onboarding');
    }
  };

  const handleEmailContinue = async (e) => {
    e.preventDefault();
    setError(null);
    setRateLimitError(null);
    setInfo(null);
    if (!email.trim()) {
      setError('Enter your email to continue.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/auth/email/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const payload = await response.json();
      if (!response.ok) {
        if (response.status === 429) {
          setRateLimitError(payload.detail || 'Too many requests. Please try again later.');
        } else {
          setError(payload.detail || 'Could not send OTP. Try again.');
        }
        return;
      }

      setOtpRequested(true);
      setOtp('');
      setResendCountdown(payload.resend_after_seconds || 45);
      setInfo(payload.message || 'Verification code sent. Please check your inbox.');
    } catch (err) {
      setError('Network error while requesting OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError(null);
    setRateLimitError(null);
    setInfo(null);

    if (otp.trim().length !== 6) {
      setError('Enter the 6-digit code sent to your email.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/auth/email/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp }),
      });

      const payload = await response.json();
      if (!response.ok) {
        if (response.status === 429) {
          setRateLimitError(payload.detail || 'Too many attempts. Please request a new code later.');
        } else {
          setError(payload.detail || 'OTP verification failed.');
        }
        return;
      }

      await completeLogin(payload);
    } catch (err) {
      setError('Network error while verifying OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleChangeEmail = () => {
    setOtpRequested(false);
    setOtp('');
    setResendCountdown(0);
    setError(null);
    setRateLimitError(null);
    setInfo(null);
  };

  return (
    <GoogleOAuthProvider clientId={clientId || ''}>
      <div className="login-page">
        <div className="login-form-panel">
          <div className="login-form-inner">
            <div className="login-brand-mark" aria-hidden="true">
              A
            </div>
            <h1 className="login-title">Sign in to Aura</h1>
            <p className="login-subtitle">
              Explore sentiment, aspects, and alerts across your brand — no credit card required.
            </p>

            {clientId ? (
              <>
                <div className="login-google-slot">
                  <GoogleLogin
                    onSuccess={handleSuccess}
                    onError={() => setError('Google login failed.')}
                    theme="outline"
                    size="large"
                    text="continue_with"
                    shape="pill"
                    width="384"
                  />
                </div>

                <div className="login-divider">
                  <span />
                  <span>or</span>
                  <span />
                </div>
              </>
            ) : (
              <div className="warning-box">
                <strong>Google login not configured</strong>
                <p>
                  Add <code>VITE_GOOGLE_CLIENT_ID</code> in frontend <code>.env</code> to enable it.
                </p>
              </div>
            )}

            {!otpRequested ? (
              <form className="login-email-form" onSubmit={handleEmailContinue} noValidate>
                <label className="login-sr-only" htmlFor="login-email">
                  Email address
                </label>
                <input
                  id="login-email"
                  className="login-email-input"
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="Enter email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <button type="submit" className="login-continue-btn" disabled={loading}>
                  Send verification code
                </button>
              </form>
            ) : (
              <form className="login-email-form" onSubmit={handleVerifyOtp} noValidate>
                <p className="login-otp-meta">
                  Enter the 6-digit code sent to <strong>{email}</strong>.
                </p>
                <label className="login-sr-only" htmlFor="login-otp">
                  OTP code
                </label>
                <input
                  id="login-otp"
                  className="login-email-input login-otp-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  name="otp"
                  autoComplete="one-time-code"
                  placeholder="123456"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
                <button type="submit" className="login-continue-btn" disabled={loading}>
                  Verify and continue
                </button>
                <div className="login-otp-actions">
                  <button
                    type="button"
                    className="login-link-btn"
                    onClick={handleEmailContinue}
                    disabled={loading || resendCountdown > 0}
                  >
                    {resendCountdown > 0 ? `Resend in ${resendCountdown}s` : 'Resend code'}
                  </button>
                  <button type="button" className="login-link-btn" onClick={handleChangeEmail} disabled={loading}>
                    Use another email
                  </button>
                </div>
              </form>
            )}

            {loading && <p className="loading-text">Authenticating...</p>}
            {rateLimitError && <div className="warning-box">{rateLimitError}</div>}
            {error && <div className="error-box">{error}</div>}
            {info && <div className="info-box">{info}</div>}

            <p className="login-legal">
              By continuing, you agree to Aura&apos;s{' '}
              <a href="#">Terms of Service</a> and <a href="#">Privacy Policy</a>.
            </p>
          </div>
        </div>

        <div className="login-visual-panel">
          <div className="login-hero-floating-layer" aria-hidden="true">
            {orbitIcons.map((item, index) => (
              <div
                key={`hero-float-${index}`}
                className="login-hero-orbit"
                style={{
                  '--orbit-angle': `${item.angle}deg`,
                  '--orbit-duration': `${item.duration}s`,
                  '--orbit-delay': `${item.delay}s`,
                  '--orbit-direction': item.direction,
                }}
              >
                <div
                  className="login-hero-float-track"
                  style={{
                    '--orbit-scale': item.radiusScale,
                    '--wobble-x': `${item.wobbleX}px`,
                    '--wobble-y': `${item.wobbleY}px`,
                    '--pulse-duration': `${item.pulseDuration}s`,
                    '--pulse-delay': `${item.pulseDelay}s`,
                    '--pulse-min': item.pulseMin,
                    '--pulse-max': item.pulseMax,
                  }}
                >
                  <img src={item.icon} alt="" className="login-hero-float" />
                </div>
              </div>
            ))}
          </div>
          <div className="login-hero-image-wrap">
            <img
              src={auraHeroImage}
              alt="Aura brand intelligence preview"
              className="login-hero-image"
            />
          </div>
        </div>
      </div>
    </GoogleOAuthProvider>
  );
}

export default Login;
