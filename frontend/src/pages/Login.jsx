import { useState, useEffect } from 'react';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import jwtDecode from 'jwt-decode';
import { useNavigate } from 'react-router-dom';
import '../styles/login.css';

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

function Login() {
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  // Check if already logged in
  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      fetch(`${API_BASE_URL}/brands/me`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }).then(res => {
        if (res.ok) navigate('/dashboard');
        else navigate('/onboarding');
      }).catch(() => {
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

    try {
      const decoded = jwtDecode(credentialResponse.credential);

      // Send user data to backend
      const response = await fetch(`${API_BASE_URL}/auth/google`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          google_id: decoded.sub,
          email: decoded.email,
          name: decoded.name,
          picture: decoded.picture
        })
      });

      if (response.ok) {
        const authData = await response.json();
        localStorage.setItem('auth_token', authData.access_token);
        localStorage.setItem('user', JSON.stringify(authData.user));
        
        try {
          const brandRes = await fetch(`${API_BASE_URL}/brands/me`, {
            headers: { 'Authorization': `Bearer ${authData.access_token}` }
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

  return (
    <GoogleOAuthProvider clientId={clientId || ''}>
      <div className="login-container">
        {/* Left Panel - Branding */}
        <div className="login-left-panel">
          <div className="branding-section">
            <h1 className="aura-logo">AURA</h1>
            <p className="aura-tagline">Revealing the emotional atmosphere around brands</p>
          </div>

          {/* Feature Pills */}
          <div className="features-section">
            <div className="feature-pill">
              <span className="feature-dot"></span>
              <span className="feature-text">Multi-source NLP</span>
            </div>
            <div className="feature-pill">
              <span className="feature-dot"></span>
              <span className="feature-text">Aspect Analysis</span>
            </div>
            <div className="feature-pill">
              <span className="feature-dot"></span>
              <span className="feature-text">Live Alerts</span>
            </div>
          </div>
        </div>

        {/* Right Panel - Login Card */}
        <div className="login-right-panel">
          <div className="login-card">
            <div className="login-header">
              <h2>Sign in to Aura</h2>
              <p>Enter your credentials to continue</p>
            </div>

            {!clientId ? (
              <div className="warning-box">
                <strong>Missing environment variable</strong>
                <p>Copy <code>.env.example</code> to <code>.env</code> and add your <code>VITE_GOOGLE_CLIENT_ID</code></p>
              </div>
            ) : (
              <div className="login-content">
                <GoogleLogin
                  onSuccess={handleSuccess}
                  onError={() => setError('Google login failed.')}
                />
                {loading && <p className="loading-text">Authenticating...</p>}
              </div>
            )}

            {error && <div className="error-box">{error}</div>}
          </div>

          {/* Prototype disclaimer */}
          <p className="prototype-note">
            For prototype: hardcoded admin@aura.com / password123. No real auth needed yet.
          </p>
        </div>
      </div>
    </GoogleOAuthProvider>
  );
}

export default Login;