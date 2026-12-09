import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, ArrowRight } from 'lucide-react';
import '../styles/public.css';

export function PublicNav() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isAuthenticated = Boolean(localStorage.getItem('auth_token'));

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  const handleHashNav = (e, hash) => {
    if (location.pathname === '/') {
      e.preventDefault();
      const target = document.getElementById(hash);
      if (target) target.scrollIntoView({ behavior: 'smooth' });
      setMobileOpen(false);
    }
  };

  return (
    <header className={`pub-nav-wrap ${scrolled ? 'scrolled' : ''}`}>
      <div className="pub-nav-inner">
        <Link to="/" className="pub-logo">
          <span className="pub-logo-wordmark">AURA</span>
        </Link>

        <nav className="pub-nav-links" aria-label="Primary">
          <Link
            to="/#features"
            onClick={(e) => handleHashNav(e, 'features')}
            className="pub-nav-link"
          >
            Features
          </Link>
          <Link
            to="/#workflow"
            onClick={(e) => handleHashNav(e, 'workflow')}
            className="pub-nav-link"
          >
            How It Works
          </Link>
          <Link
            to="/pricing"
            className={`pub-nav-link ${location.pathname === '/pricing' ? 'active' : ''}`}
          >
            Pricing
          </Link>
        </nav>

        <div className="pub-nav-actions">
          {isAuthenticated ? (
            <button
              className="pub-btn-primary"
              onClick={() => navigate('/dashboard')}
            >
              <span>Open Dashboard</span>
              <ArrowRight size={15} />
            </button>
          ) : (
            <>
              <Link to="/login" className="pub-btn-ghost">
                Sign In
              </Link>
              <Link to="/register" className="pub-btn-primary">
                <span>Start Free</span>
                <ArrowRight size={14} />
              </Link>
            </>
          )}

          <button
            type="button"
            className="pub-mobile-toggle"
            aria-label="Toggle menu"
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="pub-mobile-drawer"
          >
            <Link to="/#features" onClick={(e) => handleHashNav(e, 'features')}>
              Features
            </Link>
            <Link to="/#workflow" onClick={(e) => handleHashNav(e, 'workflow')}>
              How It Works
            </Link>
            <Link to="/pricing">Pricing</Link>
            <div className="pub-mobile-cta">
              {isAuthenticated ? (
                <button className="pub-btn-primary full" onClick={() => navigate('/dashboard')}>
                  Open Dashboard
                </button>
              ) : (
                <>
                  <Link to="/login" className="pub-btn-ghost full">
                    Sign In
                  </Link>
                  <Link to="/register" className="pub-btn-primary full">
                    Start Free Trial
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
