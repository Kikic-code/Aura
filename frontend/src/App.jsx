import { useState } from 'react';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import jwtDecode from 'jwt-decode';

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

function App() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);

  const handleSuccess = (credentialResponse) => {
    if (!credentialResponse?.credential) {
      setError('No credential returned from Google.');
      return;
    }

    try {
      const decoded = jwtDecode(credentialResponse.credential);
      setUser(decoded);
      setError(null);
    } catch (err) {
      setError('Unable to decode Google token.');
    }
  };

  return (
    <GoogleOAuthProvider clientId={clientId || ''}>
      <div className="app-shell">
        <div className="login-card">
          <h1>Aura Frontend</h1>
          <p>Sign in with Google to start your OAuth flow.</p>

          {!clientId ? (
            <div className="warning-box">
              <strong>Missing environment variable:</strong>
              <p>Copy <code>.env.example</code> to <code>.env</code> and add your <code>VITE_GOOGLE_CLIENT_ID</code>.</p>
            </div>
          ) : user ? (
            <div className="profile-card">
              <img src={user.picture} alt={user.name} />
              <h2>{user.name}</h2>
              <p>{user.email}</p>
              <button type="button" onClick={() => setUser(null)}>
                Sign Out
              </button>
            </div>
          ) : (
            <GoogleLogin onSuccess={handleSuccess} onError={() => setError('Google login failed.')} />
          )}

          {error ? <div className="error-text">{error}</div> : null}
        </div>
      </div>
    </GoogleOAuthProvider>
  );
}

export default App;
