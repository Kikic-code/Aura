import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/topnav.css';
import clickSoundFile from '../../assets/mixkit-modern-technology-select-3124.wav';

import auraLogo from '../../assets/AURA LOGO.png';

// Use Web Audio API for true zero-latency playback
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let clickBuffer = null;

// Fetch and decode the audio file straight into RAM immediately when the app loads
fetch(clickSoundFile)
  .then(res => res.arrayBuffer())
  .then(data => audioCtx.decodeAudioData(data))
  .then(buffer => { clickBuffer = buffer; })
  .catch(err => console.error("Audio load failed:", err));

function TopNav() {
  const navigate = useNavigate();
  const [user] = useState(JSON.parse(localStorage.getItem('user') || '{}'));
  const userInitial = (user?.name || 'U').trim().charAt(0).toUpperCase();

  const playSound = () => {
    // Browsers suspend audio contexts until first user interaction; resume if needed
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    
    // Play from the pre-decoded RAM buffer
    if (clickBuffer) {
      const source = audioCtx.createBufferSource();
      source.buffer = clickBuffer;
      source.connect(audioCtx.destination);
      source.start(0);
    }
  };

  const handleLogout = () => {
    playSound();
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    navigate('/');
  };

  const navLinks = [
    { label: 'Dashboard',     path: '/dashboard' },
    { label: 'Analytics',     path: '/sentiment' },
    { label: 'Aspects',       path: '/aspects' },
    { label: 'Alerts',        path: '/alerts' },
    { label: 'Compare',       path: '/compare' },
  ];

  return (
    <header className="topnav">
      {/* Logo */}
      <div className="topnav-logo" style={{ display: 'flex', alignItems: 'center' }}>
        <img src={auraLogo} alt="Aura Logo" style={{ height: '60px', width: 'auto', objectFit: 'contain' }} />
      </div>

      {/* Navigation Pills */}
      <nav className="topnav-nav">
        {navLinks.map((link) => {
          const isActive = window.location.pathname === link.path;
          return (
            <button
              key={link.path}
              className={`nav-pill ${isActive ? 'active' : ''}`}
              onClick={() => {
                playSound();
                navigate(link.path);
              }}
            >
              {link.label}
            </button>
          );
        })}
      </nav>

      {/* Right Controls - Unified Pill */}
      <div className="topnav-right-pill">
        <button className="icon-btn" title="Business Info" onClick={() => { playSound(); navigate('/business-info'); }}>
          <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path></svg>
        </button>

        <div className="user-profile-group" onClick={() => { playSound(); navigate('/profile'); }}>
          {user?.picture ? (
            <img src={user.picture} alt={user.name || 'User'} className="user-avatar" />
          ) : (
            <span className="avatar-fallback">{userInitial}</span>
          )}
          <div className="user-info">
            <span className="user-name">{user.name || 'Jhontosan'}</span>
            <span className="user-email">{user.email || 'Jhontosan@mail.com'}</span>
          </div>
        </div>
        
        <button className="icon-btn settings-btn" onClick={handleLogout} title="Logout">
          <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
        </button>
      </div>
    </header>
  );
}

export default TopNav;
