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
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');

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

  const handleEmailContinue = (e) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!email.trim()) {
      setError('Enter your email to continue.');
      return;
    }
    setInfo('Aura currently signs you in with Google. Use Continue with Google above.');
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

            {!clientId ? (
              <div className="warning-box">
                <strong>Missing environment variable</strong>
                <p>
                  Copy <code>.env.example</code> to <code>.env</code> and add your{' '}
                  <code>VITE_GOOGLE_CLIENT_ID</code>
                </p>
              </div>
            ) : (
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
                  <button type="submit" className="login-continue-btn">
                    Continue
                  </button>
                </form>
              </>
            )}

            {loading && <p className="loading-text">Authenticating...</p>}
            {error && <div className="error-box">{error}</div>}
            {info && <div className="info-box">{info}</div>}

            <p className="login-legal">
              By continuing, you agree to Aura&apos;s{' '}
              <a href="#">Terms of Service</a> and <a href="#">Privacy Policy</a>.
            </p>

            <p className="login-footer-note">
              Prototype: configure Google OAuth in <code>.env</code>. Email path is visual only until
              backend support exists.
            </p>
          </div>
        </div>

        <div className="login-visual-panel">
          <LoginCollage />
        </div>
      </div>
    </GoogleOAuthProvider>
  );
}

export default Login;
