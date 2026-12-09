import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  LineChart,
  Layers,
  BellRing,
  GitCompare,
  Briefcase,
  User,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
} from 'lucide-react';
import { HeroCoinStage } from './HeroCoinStage';
import { AuraWaveCanvas } from './AuraWaveCanvas';
import '../styles/topnav.css';
import clickSoundFile from '../../assets/mixkit-modern-technology-select-3124.wav';

// Use Web Audio API for true zero-latency playback
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let clickBuffer = null;

fetch(clickSoundFile)
  .then((res) => res.arrayBuffer())
  .then((data) => audioCtx.decodeAudioData(data))
  .then((buffer) => {
    clickBuffer = buffer;
  })
  .catch(() => {});

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning,';
  if (hour < 17) return 'Good Afternoon,';
  return 'Good Evening,';
}

function getFormattedDate() {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function getNameFromEmail(email) {
  if (!email || typeof email !== 'string' || !email.includes('@')) return '';
  const local = email.split('@')[0].trim();
  const tokens = local
    .split(/[._-]+/)
    .map((part) => part.replace(/\d+/g, '').trim())
    .filter(Boolean);
  if (tokens.length === 0) return '';
  const primary = tokens[0].length === 1 && tokens[1] ? tokens[1] : tokens[0];
  return primary.charAt(0).toUpperCase() + primary.slice(1).toLowerCase();
}

function TopNav({ brandName, badges = [], rightControls = null }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user] = useState(() => JSON.parse(localStorage.getItem('user') || '{}'));
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('drawer_collapsed') === 'true');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    document.documentElement.style.setProperty('--drawer-width', collapsed ? '76px' : '244px');
    localStorage.setItem('drawer_collapsed', String(collapsed));
  }, [collapsed]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const playSound = () => {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    if (clickBuffer) {
      const source = audioCtx.createBufferSource();
      source.buffer = clickBuffer;
      source.connect(audioCtx.destination);
      source.start(0);
    }
  };

  const handleNav = (path) => {
    playSound();
    setMobileOpen(false);
    navigate(path);
  };

  const handleLogout = () => {
    playSound();
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const navLinks = [
    { label: 'Overview', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Analytics', path: '/sentiment', icon: LineChart },
    { label: 'Aspects', path: '/aspects', icon: Layers },
    { label: 'Alerts', path: '/alerts', icon: BellRing },
    { label: 'Compare', path: '/compare', icon: GitCompare },
    { label: 'Brand Info', path: '/business-info', icon: Briefcase },
  ];

  const displayName =
    getNameFromEmail(user?.email) ||
    (user?.name ? user.name.split(' ')[0] : '') ||
    brandName ||
    'Workspace';

  return (
    <>
      <AuraWaveCanvas mood="amber" intensity={0.9} />

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="drawer-mobile-overlay"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Side Navigation Drawer */}
      <aside
        className={`side-drawer ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}
        aria-label="Workspace navigation"
      >
        <div className="drawer-top">
          <button
            type="button"
            className="drawer-brand-btn"
            onClick={() => handleNav('/dashboard')}
            title="Aura Overview"
          >
            <span className="drawer-brand-mark">A</span>
            {!collapsed && <span className="drawer-brand-text">AURA</span>}
          </button>

          <button
            type="button"
            className="drawer-collapse-btn desktop-only"
            onClick={() => {
              playSound();
              setCollapsed((prev) => !prev);
            }}
            title={collapsed ? 'Expand drawer' : 'Collapse drawer'}
            aria-label={collapsed ? 'Expand navigation drawer' : 'Collapse navigation drawer'}
          >
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>

          <button
            type="button"
            className="drawer-collapse-btn mobile-only"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation drawer"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="drawer-nav">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.path;
            return (
              <button
                key={link.path}
                type="button"
                className={`drawer-item ${isActive ? 'active' : ''}`}
                onClick={() => handleNav(link.path)}
                title={collapsed ? link.label : undefined}
              >
                <Icon size={18} className="drawer-item-icon" />
                {!collapsed && <span className="drawer-item-label">{link.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="drawer-bottom">
          <button
            type="button"
            className={`drawer-item ${location.pathname === '/profile' ? 'active' : ''}`}
            onClick={() => handleNav('/profile')}
            title={collapsed ? 'Profile' : undefined}
          >
            <User size={18} className="drawer-item-icon" />
            {!collapsed && <span className="drawer-item-label">Profile</span>}
          </button>

          <button
            type="button"
            className="drawer-item drawer-logout"
            onClick={handleLogout}
            title={collapsed ? 'Logout' : undefined}
          >
            <LogOut size={18} className="drawer-item-icon" />
            {!collapsed && <span className="drawer-item-label">Logout</span>}
          </button>
        </div>
      </aside>

      {/* Top Atmospheric Pixel-Cube Banner */}
      <header className="top-banner">
        <HeroCoinStage variant="banner" />

        <div className="top-banner-inner">
          <div className="top-utility-row">
            <div className="top-date-brand">
              <button
                type="button"
                className="icon-btn mobile-menu-trigger"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
              >
                <Menu size={17} />
              </button>
              <span className="top-date-text">{getFormattedDate()}</span>
            </div>
          </div>

          <div className="top-greeting-row">
            <div className="top-greeting-main">
              <h1 className="top-greeting-title">
                <span>{getGreeting()}</span>{' '}
                <em className="top-greeting-accent">{displayName}</em>
              </h1>

              {badges.length > 0 && (
                <div className="top-status-chips">
                  {badges.map((b, i) => (
                    <span key={i} className={`top-status-chip ${b.tone || ''}`}>
                      {b.label} <strong>{b.value}</strong>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {rightControls && <div className="top-tabs-actions">{rightControls}</div>}
          </div>
        </div>
      </header>
    </>
  );
}

export default TopNav;
