import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { AuraWaveCanvas } from '../components/AuraWaveCanvas';
import { PublicNav } from '../components/PublicNav';
import { PublicFooter } from '../components/PublicFooter';
import { SpotlightCard } from '../components/MotionPrimitives';

export function Legal({ type = 'terms' }) {
  const isPrivacy = type === 'privacy';
  const title = isPrivacy ? 'Privacy Policy' : 'Terms of Service';

  return (
    <div className="pub-page-shell">
      <AuraWaveCanvas mood="amber" intensity={0.75} />
      <PublicNav />

      <main className="pub-content">
        <div style={{ maxWidth: '860px', margin: '0 auto', padding: '136px 24px 80px', width: '100%', position: 'relative', zIndex: 2 }}>
        <Link
          to="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            color: 'var(--color-primary-bright)',
            fontSize: '0.88rem',
            marginBottom: '20px',
          }}
        >
          <ArrowLeft size={16} />
          <span>Back to Home</span>
        </Link>

        <SpotlightCard
          hoverLift={false}
          style={{ borderRadius: '24px', padding: '36px', display: 'flex', flexDirection: 'column', gap: '20px' }}
        >
          <div>
            <span className="land-section-tag">Aura Legal</span>
            <h1 style={{ fontSize: '2.2rem', marginBottom: '8px' }}>{title}</h1>
            <p style={{ color: 'var(--color-muted)', fontSize: '0.88rem' }}>
              Last updated: December 2026
            </p>
          </div>

          {isPrivacy ? (
            <>
              <p style={{ color: '#dbe5f1', lineHeight: 1.75 }}>
                Aura collects only the account details required to authenticate your workspace (name,
                email address, and optional Google OAuth identifier) alongside the brand keywords,
                aspects, and public mention streams you configure.
              </p>
              <h3 style={{ color: 'var(--color-primary-bright)' }}>1. Data Processing & Storage</h3>
              <p style={{ color: 'var(--color-muted)', lineHeight: 1.75 }}>
                Publicly fetched mentions from configured sources (Reddit, YouTube, NewsAPI, and
                RSS) are processed by our NLP workers to compute sentiment polarity, emotions, and
                aspect scores. We never sell workspace analytics or customer configurations.
              </p>
              <h3 style={{ color: 'var(--color-primary-bright)' }}>2. Authentication & Security</h3>
              <p style={{ color: 'var(--color-muted)', lineHeight: 1.75 }}>
                Email one-time passcodes are HMAC-hashed with short expiration windows and strict
                rate limiting. Sessions use signed JWT tokens.
              </p>
            </>
          ) : (
            <>
              <p style={{ color: '#dbe5f1', lineHeight: 1.75 }}>
                By accessing or using Aura, you agree to monitor only public streams and brand
                keywords in compliance with applicable platform terms and data regulations.
              </p>
              <h3 style={{ color: 'var(--color-primary-bright)' }}>1. Workspace Usage</h3>
              <p style={{ color: 'var(--color-muted)', lineHeight: 1.75 }}>
                Subscriptions govern monthly mention quotas, active brand limits, and team seats.
                Automated scraping jobs must respect configured API rate limits and source policies.
              </p>
              <h3 style={{ color: 'var(--color-primary-bright)' }}>2. AI Insights Disclaimer</h3>
              <p style={{ color: 'var(--color-muted)', lineHeight: 1.75 }}>
                Sentiment classifications, anomaly alerts, and AI-suggested crisis responses are
                decision-support tools and should be reviewed by your team before public release.
              </p>
            </>
          )}
        </SpotlightCard>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}

export default Legal;
