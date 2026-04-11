import { useState, useEffect } from 'react'
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google'
import jwtDecode from 'jwt-decode'

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
const API_BASE_URL = 'http://localhost:8000'

function App() {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(localStorage.getItem('auth_token'))
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (token) {
      fetchCurrentUser()
    }
  }, [token])

  const fetchCurrentUser = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      if (response.ok) {
        const userData = await response.json()
        setUser(userData)
      } else {
        handleLogout()
      }
    } catch (err) {
      console.error(err)
      handleLogout()
    }
  }

  const handleSuccess = async (credentialResponse) => {
    if (!credentialResponse?.credential) {
      setError('No credential returned from Google')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const decoded = jwtDecode(credentialResponse.credential)

      const response = await fetch(`${API_BASE_URL}/auth/google`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          google_id: decoded.sub,
          email: decoded.email,
          name: decoded.name,
          picture: decoded.picture
        })
      })

      if (response.ok) {
        const data = await response.json()
        setToken(data.access_token)
        setUser(data.user)
        localStorage.setItem('auth_token', data.access_token)
      } else {
        const errData = await response.json()
        setError(errData.detail || 'Auth failed')
      }
    } catch (err) {
      console.error(err)
      setError('Server error during login')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('auth_token')
  }

  const testArticles = async () => {
    if (!token) return

    try {
      const res = await fetch(`${API_BASE_URL}/articles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          source: 'Test Source',
          title: 'Frontend Test Article',
          description: 'Created from frontend',
          url: 'https://example.com'
        })
      })

      if (res.ok) {
        const data = await res.json()
        console.log('Created:', data)
      }
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <GoogleOAuthProvider clientId={clientId || ''}>
      <div className="app-shell">
        <div className="login-card">
          <h1>Aura Frontend</h1>

          {!clientId ? (
            <div className="warning-box">
              <p>Missing VITE_GOOGLE_CLIENT_ID</p>
            </div>
          ) : user ? (
            <div className="profile-card">
              <img src={user.picture} alt={user.name} />
              <h2>Welcome {user.name}</h2>
              <p>{user.email}</p>

              <button onClick={testArticles}>Test API</button>
              <button onClick={handleLogout}>Logout</button>
            </div>
          ) : (
            <div>
              <GoogleLogin
                onSuccess={handleSuccess}
                onError={() => setError('Google login failed')}
              />
              {loading && <p>Authenticating...</p>}
            </div>
          )}

          {error && <div className="error-text">{error}</div>}
        </div>
      </div>
    </GoogleOAuthProvider>
  )
}

export default App
