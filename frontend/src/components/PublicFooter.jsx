import { Link } from 'react-router-dom';
import { HeroCoinStage } from './HeroCoinStage';
import '../styles/public.css';

export function PublicFooter() {
  return (
    <footer className="pub-footer">
      <HeroCoinStage variant="footer" />
      <div className="pub-footer-inner">
        <div className="pub-footer-brand">
          <div className="pub-logo">
            <span className="pub-logo-wordmark">AURA</span>
          </div>
          <p>
            Revealing the emotional atmosphere around brands across Reddit, YouTube, News, and RSS in real time.
          </p>
        </div>

        <div className="pub-footer-cols">
          <div className="pub-footer-col">
            <h4>Product</h4>
            <Link to="/#features">Aspect & Emotion AI</Link>
            <Link to="/#workflow">How It Works</Link>
            <Link to="/pricing">Pricing & Plans</Link>
            <Link to="/login">Sign In</Link>
          </div>

          <div className="pub-footer-col">
            <h4>Intelligence</h4>
            <Link to="/dashboard">Command Dashboard</Link>
            <Link to="/aspects">Aspect Heatmap</Link>
            <Link to="/alerts">Crisis Alerts</Link>
            <Link to="/compare">Competitor Radar</Link>
          </div>

          <div className="pub-footer-col">
            <h4>Legal</h4>
            <Link to="/terms">Terms of Service</Link>
            <Link to="/privacy">Privacy Policy</Link>
          </div>
        </div>
      </div>

      <div className="pub-footer-bottom">
        <span>© {new Date().getFullYear()} Aura. All rights reserved.</span>
      </div>
    </footer>
  );
}
