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
    { label: 'Business',      path: '/business-info' },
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
        <button className="icon-btn" title="Search" onClick={playSound}>
          <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
        </button>
        
        <button className="icon-btn" title="Info" onClick={playSound}>
          <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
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
        
        <button className="icon-btn settings-btn" onClick={handleLogout} title="Logout / Settings">
          <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
        </button>
      </div>
    </header>
  );
}

export default TopNav;
