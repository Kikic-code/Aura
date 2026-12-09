import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Minus, Plus, Sparkles, ArrowRight, ChevronDown, ShieldCheck } from 'lucide-react';
import { AuraWaveCanvas } from '../components/AuraWaveCanvas';
import { PublicNav } from '../components/PublicNav';
import { PublicFooter } from '../components/PublicFooter';
import { SpotlightCard, AnimatedCounter } from '../components/MotionPrimitives';
import '../styles/pricing.css';

const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'For solo founders & early brand experiments',
    monthly: 0,
    annual: 0,
    cta: 'Start Free',
    popular: false,
    features: [
      '1 tracked brand workspace',
      '2,500 mentions analyzed / month',
      'YouTube, Reddit & RSS streams',
      'Overall polarity & 5-emotion radar',
      '7-day historical trend window',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    tagline: 'For product & marketing teams scaling brand intelligence',
    monthly: 49,
    annual: 39,
    cta: 'Start 14-Day Free Trial',
    popular: true,
    features: [
      'Up to 5 tracked brands',
      '25,000 mentions analyzed / month',
      'All 4 sources incl. NewsAPI',
      'Aspect-Based Sentiment (ABSA) Heatmap',
      'Competitor head-to-head radar',
      'AI Crisis Response playbooks & Slack alerts',
      'CSV & PDF executive report exports',
    ],
  },
  {
    id: 'scale',
    name: 'Scale',
    tagline: 'For multi-brand orgs, agencies & high-volume streams',
    monthly: 199,
    annual: 159,
    cta: 'Launch Scale Workspace',
    popular: false,
    features: [
      'Unlimited tracked brands',
      '250,000 mentions analyzed / month',
      'Up to 15 team seats with RBAC roles',
      'REST API keys & custom webhooks',
      '90-day & custom historical retention',
      'Priority background NLP worker queue',
      'Dedicated onboarding & SLA support',
    ],
  },
];

const COMPARISON_ROWS = [
  { label: 'Tracked Brands', starter: '1', growth: '5', scale: 'Unlimited' },
  { label: 'Monthly Mentions Quota', starter: '2,500', growth: '25,000', scale: '250,000+' },
  { label: 'Data Sources (YT, Reddit, News, RSS)', starter: '3 sources', growth: 'All 4', scale: 'All 4 + Custom' },
  { label: 'Aspect-Based Sentiment (ABSA)', starter: false, growth: true, scale: true },
  { label: 'Competitor Radar Benchmarking', starter: false, growth: true, scale: true },
  { label: 'AI Crisis Response Playbooks', starter: false, growth: true, scale: true },
  { label: 'Slack / Webhook Alert Routing', starter: false, growth: true, scale: true },
  { label: 'CSV & PDF Report Exports', starter: false, growth: true, scale: true },
  { label: 'Team Seats & Role Access', starter: '1 seat', growth: '5 seats', scale: '15+ seats' },
  { label: 'Developer API Keys', starter: false, growth: false, scale: true },
];

const FAQS = [
  {
    q: 'Do I need a credit card to start on Starter or trial Growth?',
    a: 'No. You can sign in with Google or email OTP and start monitoring your first brand on the Starter tier immediately, or unlock a 14-day Growth trial without entering payment details.',
  },
  {
    q: 'Can I bring my own YouTube, Reddit, or NewsAPI keys?',
    a: 'Yes. Aura supports both managed workspace quotas and custom API credentials configured in your backend environment or Integrations panel.',
  },
  {
    q: 'How does Aspect-Based Sentiment Analysis (ABSA) work?',
    a: 'During onboarding or in Business Info, you define aspects like "battery", "pricing", or "support". Aura scores each aspect independently inside every review—so a post praising your camera while complaining about price is tracked accurately.',
  },
  {
    q: 'Can I switch between monthly and annual billing anytime?',
    a: 'Yes. You can upgrade, downgrade, or switch billing cadence at any point with prorated adjustments.',
  },
];

function Pricing() {
  const [billing, setBilling] = useState('annual');
  const [mentionVolume, setMentionVolume] = useState(18000);
  const [openFaq, setOpenFaq] = useState(0);

  const recommendedPlan =
    mentionVolume <= 2500 ? 'Starter' : mentionVolume <= 25000 ? 'Growth' : 'Scale';

  const renderCell = (val) => {
    if (val === true) return <Check size={17} className="cmp-check" />;
    if (val === false) return <Minus size={16} className="cmp-dash" />;
    return <span>{val}</span>;
  };

  const VOLUME_PRESETS = [
    { label: '2.5K', value: 2500 },
    { label: '10K', value: 10000 },
    { label: '25K', value: 25000 },
    { label: '100K', value: 100000 },
  ];

  const adjustVolume = (delta) => {
    setMentionVolume((prev) => Math.min(250000, Math.max(1000, prev + delta)));
  };

  return (
    <div className="pub-page-shell">
      <AuraWaveCanvas mood="amber" intensity={0.9} />
      <PublicNav />

      <main className="pub-content">
        <div className="pricing-main">
        {/* Header */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="pricing-header"
        >
          <h1>
            Predictable plans for every{' '}
            <span className="land-gradient-text">brand atmosphere</span>
          </h1>
          <p>
            Start free with real-time sentiment tracking, then scale into aspect heatmaps,
            competitor radars, and automated playbooks.
          </p>

          {/* Animated Monthly / Annual Toggle */}
          <div className="pricing-toggle-wrap">
            <div className="pricing-toggle" role="tablist" aria-label="Billing cycle">
              {['monthly', 'annual'].map((cycle) => (
                <button
                  key={cycle}
                  type="button"
                  role="tab"
                  aria-selected={billing === cycle}
                  onClick={() => setBilling(cycle)}
                  className={`pricing-toggle-btn ${billing === cycle ? 'active' : ''}`}
                >
                  {billing === cycle && (
                    <motion.span
                      layoutId="billingTogglePill"
                      className="pricing-toggle-bg"
                      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    />
                  )}
                  <span className="pricing-toggle-text">
                    {cycle === 'monthly' ? 'Monthly' : 'Annual'}
                    {cycle === 'annual' && <em className="save-badge">Save 20%</em>}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </motion.section>

        {/* Pricing Tiers */}
        <section className="pricing-cards-grid">
          {PLANS.map((plan, idx) => {
            const price = billing === 'annual' ? plan.annual : plan.monthly;
            return (
              <SpotlightCard
                key={plan.id}
                delay={idx * 0.08}
                className={`pricing-card ${plan.popular ? 'popular' : ''}`}
              >
                {plan.popular && (
                  <div className="popular-ribbon">
                    <Sparkles size={13} />
                    <span>Most Popular</span>
                  </div>
                )}

                <div className="pc-top">
                  <h3>{plan.name}</h3>
                  <p className="pc-tagline">{plan.tagline}</p>
                </div>

                <div className="pc-price-row">
                  <div className="pc-price">
                    <span className="pc-currency">$</span>
                    <span className="pc-amount">
                      <AnimatedCounter value={price} duration={420} />
                    </span>
                    <span className="pc-period">/mo</span>
                  </div>
                  {billing === 'annual' && price > 0 && (
                    <span className="pc-billed-note">Billed ${price * 12}/year</span>
                  )}
                </div>

                <Link
                  to="/register"
                  className={plan.popular ? 'pub-btn-primary full' : 'pub-btn-ghost full'}
                >
                  <span>{plan.cta}</span>
                  <ArrowRight size={15} />
                </Link>

                <ul className="pc-features">
                  {plan.features.map((feat) => (
                    <li key={feat}>
                      <Check size={16} />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </SpotlightCard>
            );
          })}
        </section>

        {/* Interactive Volume Estimator */}
        <section className="pricing-estimator-wrap">
          <SpotlightCard className="pricing-estimator" hoverLift={false}>
            <div className="est-copy">
              <h3>Not sure which tier fits your mention volume?</h3>
              <p>
                Pick a monthly volume preset or step your expected mentions across Reddit, YouTube,
                News, and RSS.
              </p>
            </div>
            <div className="est-controls">
              <div className="est-presets">
                {VOLUME_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setMentionVolume(preset.value)}
                    className={`est-preset-btn ${mentionVolume === preset.value ? 'active' : ''}`}
                  >
                    {preset.label}/mo
                  </button>
                ))}
              </div>

              <div className="est-stepper-row">
                <button
                  type="button"
                  className="est-step-btn"
                  onClick={() => adjustVolume(-2500)}
                  aria-label="Decrease monthly mentions"
                >
                  <Minus size={15} />
                </button>
                <div className="est-readout">
                  <strong>{mentionVolume.toLocaleString()}</strong>
                  <span>mentions / month</span>
                </div>
                <button
                  type="button"
                  className="est-step-btn"
                  onClick={() => adjustVolume(2500)}
                  aria-label="Increase monthly mentions"
                >
                  <Plus size={15} />
                </button>
              </div>

              <div className="est-recommendation">
                <ShieldCheck size={17} />
                <span>
                  Recommended Plan: <strong>{recommendedPlan}</strong>
                </span>
              </div>
            </div>
          </SpotlightCard>
        </section>

        {/* Feature Matrix */}
        <section className="pricing-matrix-section">
          <div className="land-section-head">
            <h2>Compare capabilities across tiers</h2>
          </div>

          <SpotlightCard className="pricing-matrix-card" hoverLift={false}>
            <div className="matrix-scroll">
              <table className="pricing-matrix">
                <thead>
                  <tr>
                    <th>Capability</th>
                    <th>Starter</th>
                    <th className="highlight-col">Growth</th>
                    <th>Scale</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.label}>
                      <td className="row-label">{row.label}</td>
                      <td>{renderCell(row.starter)}</td>
                      <td className="highlight-col">{renderCell(row.growth)}</td>
                      <td>{renderCell(row.scale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SpotlightCard>
        </section>

        {/* FAQ Accordion */}
        <section className="pricing-faq-section">
          <div className="land-section-head">
            <h2>Common questions</h2>
          </div>

          <div className="faq-list">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className={`faq-item ${isOpen ? 'open' : ''}`}>
                  <button
                    type="button"
                    className="faq-trigger"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      size={18}
                      style={{
                        transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.25s ease',
                      }}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                        style={{ overflow: 'hidden' }}
                      >
                        <p className="faq-answer">{item.a}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}

export default Pricing;
