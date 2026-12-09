import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { AuraWaveCanvas } from '../components/AuraWaveCanvas';
import { PublicNav } from '../components/PublicNav';
import { SpotlightCard } from '../components/MotionPrimitives';

function NotFound() {
  return (
    <div className="pub-page-shell">
      <AuraWaveCanvas mood="mixed" intensity={0.85} />
      <PublicNav />

      <main
        className="pub-content"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '120px 24px 60px',
        }}
      >
        <SpotlightCard
          hoverLift={false}
          style={{
            maxWidth: '520px',
            width: '100%',
            borderRadius: '26px',
            padding: '42px 32px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '16px',
          }}
        >
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '16px',
              background: 'rgba(245, 158, 11, 0.14)',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              color: 'var(--color-primary-bright)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Compass size={26} />
          </div>
          <span className="land-section-tag" style={{ marginBottom: 0 }}>Error 404</span>
          <h1 style={{ fontSize: '2.1rem' }}>Signal Not Found</h1>
          <p style={{ color: 'var(--color-muted)', fontSize: '0.95rem' }}>
            That route drifted outside the Aura atmosphere. Head back to the home page or open your
            dashboard.
          </p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '8px' }}>
            <Link to="/" className="pub-btn-primary">
              <ArrowLeft size={15} />
              <span>Return Home</span>
            </Link>
            <Link to="/pricing" className="pub-btn-ghost">
              <span>View Pricing</span>
            </Link>
          </div>
        </SpotlightCard>
      </main>
    </div>
  );
}

export default NotFound;
