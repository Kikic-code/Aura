import { useState, useEffect } from 'react';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import { Link, useNavigate } from 'react-router-dom';
import '../styles/login.css';
import img1 from '../../assets/aspects.png';
import img2 from '../../assets/comp.png';
import img3 from '../../assets/entity.png';
import img4 from '../../assets/growth.png';
import img5 from '../../assets/reddit.png';
import img6 from '../../assets/strategy.png';
import img7 from '../../assets/vibe.png';
import img8 from '../../assets/youtube.png';

const DIAGONAL_COLUMNS = [
  [img1, img2, img3, img4, img5, img6],
  [img4, img5, img6, img7, img8, img1],
  [img7, img8, img1, img2, img3, img4],
  [img2, img3, img4, img5, img6, img7],
  [img5, img6, img7, img8, img1, img2],
];

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

function Login({ initialMode = 'login' }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState(initialMode);
  const [error, setError] = useState(null);
  const [rateLimitError, setRateLimitError] = useState(null);
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpRequested, setOtpRequested] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);

  useEffect(() => {
    setMode(initialMode);
    setOtpRequested(false);
    setOtp('');
    setError(null);
    setRateLimitError(null);
    setInfo(null);
  }, [initialMode]);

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
      const response = await fetch(`${API_BASE_URL}/auth/google`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          credential: credentialResponse.credential,
        }),
      });

      if (response.ok) {
        const authData = await response.json();
        if (!authData?.user?.picture && credentialResponse?.credential) {
          try {
            const payloadSegment = credentialResponse.credential.split('.')[1];
            const base64 = payloadSegment.replace(/-/g, '+').replace(/_/g, '/');
            const decoded = JSON.parse(atob(base64));
            if (decoded?.picture) {
              authData.user = { ...authData.user, picture: decoded.picture };
            }
          } catch {
            // ignore token decode failure
          }
        }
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
      } else if(brandRes.status === 404){
        navigate('/onboarding');
      }else{
        throw new Error('Failed to load brand information');
      }

    } catch (e) {
      console.error(error);
      setError('Unable to complete login. Please try again.');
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
        <Link to="/" className="login-back-home">
          ← Back to Aura
        </Link>

        {/* Centered Solid Auth Card On Top */}
        <div className="login-form-panel">
          <div className="login-form-inner">
            <div className="login-header">
              <span className="login-brand-wordmark">AURA</span>
              <h1 className="login-title">
                {mode === 'register' ? 'Create your free account' : 'Sign in to your workspace'}
              </h1>
              <p className="login-subtitle">
                {mode === 'register'
                  ? 'Start tracking brand sentiment across YouTube, Reddit, News, and blogs.'
                  : 'Revealing the emotional atmosphere around brands'}
              </p>
            </div>

            {clientId ? (
              <>
                <div className="login-google-slot">
                    <GoogleLogin
                      onSuccess={handleSuccess}
                      onError={() => setError('Google login failed.')}
                      theme="outline"
                      size="large"
                      text={mode === 'register' ? 'signup_with' : 'continue_with'}
                      shape="rectangular"
                      width="340"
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
                  {mode === 'register' ? 'Create account with email' : 'Send verification code'}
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
              <Link to="/terms">Terms of Service</Link> and <Link to="/privacy">Privacy Policy</Link>.
            </p>

            <p className="login-switch-mode">
              {mode === 'register' ? (
                <>
                  Already have an account? <Link to="/login">Sign in</Link>
                </>
              ) : (
                <>
                  New to Aura? <Link to="/register">Register</Link>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Right Panel: Diagonal Motion Asset Collage */}
        <div className="login-visual-panel" aria-hidden="true">
          <div className="diag-collage-stage">
            {DIAGONAL_COLUMNS.map((colImages, colIdx) => (
              <div
                key={colIdx}
                className={`diag-col ${colIdx % 2 === 0 ? 'diag-up' : 'diag-down'}`}
              >
                {[...colImages, ...colImages].map((src, i) => (
                  <div key={i} className="canva-grid-item">
                    <img src={src} alt="" loading="lazy" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </GoogleOAuthProvider>
  );
}

export default Login;
