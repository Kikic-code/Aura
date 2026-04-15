import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/sidebar.css';

function Sidebar() {
  const navigate = useNavigate();
  const [user] = useState(JSON.parse(localStorage.getItem('user') || '{}'));
  const userInitial = (user?.name || 'U').trim().charAt(0).toUpperCase();

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    navigate('/');
  };

  const navLinks = [
    { label: 'Dashboard', path: '/dashboard', icon: '📊' },
    { label: 'Sentiment', path: '/sentiment', icon: '😊' },
    { label: 'Aspects', path: '/aspects', icon: '🔍' },
    { label: 'Alerts', path: '/alerts', icon: '🚨' },
    { label: 'Compare', path: '/compare', icon: '⚔️' },
    { label: 'Business Info', path: '/business-info', icon: '🏢' },
  ];

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-icon">A</div>
        <span>AURA</span>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {navLinks.map((link) => (
          <button
            key={link.path}
            className={`nav-link ${window.location.pathname === link.path ? 'active' : ''}`}
            onClick={() => navigate(link.path)}
          >
            <span className="nav-icon">{link.icon}</span>
            <span className="nav-label">{link.label}</span>
          </button>
        ))}
      </nav>

      {/* User Profile */}
      <div className="sidebar-user">
        <button className="profile-btn" onClick={() => navigate('/profile')} title="View Profile">
          {user?.picture ? (
            <img src={user.picture} alt={user.name || 'User'} className="user-avatar" />
          ) : (
            <span className="avatar-fallback">{userInitial}</span>
          )}
        </button>
        <div className="user-info" onClick={() => navigate('/profile')} style={{ cursor: 'pointer' }}>
          <p className="user-name">{user.name || 'User'}</p>
          <p className="user-email">{user.email || 'email@example.com'}</p>
        </div>
        <button className="logout-btn" onClick={handleLogout} title="Logout">
          🚪
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
