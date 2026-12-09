import { useRef, useState } from 'react';
import { motion, useScroll, useTransform, useMotionValueEvent } from 'framer-motion';
import { Video, MessageSquare, Newspaper, Rss } from 'lucide-react';

const HEATMAP_SAMPLES = [
  { aspect: 'Battery', score: '82% Positive', width: 88, tone: 'pos', quote: '"2-day endurance even with 5G active all afternoon."' },
  { aspect: 'Camera', score: '74% Positive', width: 78, tone: 'pos', quote: '"Low-light portraits look crisp without artificial sharpening."' },
  { aspect: 'Pricing', score: 'Mixed', width: 52, tone: 'mid', quote: '"Great hardware, wish the pro bundle included a charger."' },
  { aspect: 'Support', score: 'Needs Attention', width: 34, tone: 'neg', quote: '"Live chat queue exceeded 45 minutes on launch weekend."' },
];

const CHAPTERS = [
  { id: 'ingest', num: '01', label: 'Channels' },
  { id: 'aspects', num: '02', label: 'Topics' },
  { id: 'alerts', num: '03', label: 'Alerts' },
  { id: 'compare', num: '04', label: 'Compare' },
];

export function ScrollStoryStage() {
  const runwayRef = useRef(null);
  const [activeChapter, setActiveChapter] = useState(0);
  const [hoveredAspect, setHoveredAspect] = useState(HEATMAP_SAMPLES[0]);

  const { scrollYProgress } = useScroll({
    target: runwayRef,
    offset: ['start start', 'end end'],
  });

  // Smooth horizontal glide across 4 full-width chapters (0% -> -75% of 400% track)
  const trackX = useTransform(scrollYProgress, [0, 1], ['0%', '-75%']);
  const progressScaleX = useTransform(scrollYProgress, [0, 1], [0.05, 1]);

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const idx = Math.min(3, Math.max(0, Math.round(latest * 3)));
    setActiveChapter(idx);
  });

  const jumpToChapter = (idx) => {
    const el = runwayRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const top = window.scrollY + rect.top;
    const scrollable = el.offsetHeight - window.innerHeight;
    const targetY = top + (scrollable * idx) / 3;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };

  return (
    <section id="features" ref={runwayRef} className="story-runway">
      <div className="story-sticky-viewport">
        <div className="story-intro-head">
          <h2>Features built for brand clarity.</h2>
          <p>Scroll to explore how Aura turns scattered conversations into clear decisions.</p>
        </div>

        {/* Top Chapter Navigation Rail */}
        <div className="story-rail-header">
          <div className="story-chapters-nav">
            {CHAPTERS.map((ch, idx) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => jumpToChapter(idx)}
                className={`story-ch-btn ${activeChapter === idx ? 'active' : ''}`}
              >
                <span className="story-ch-num">{ch.num}</span>
                <span>{ch.label}</span>
              </button>
            ))}
          </div>

          <div className="story-progress-track">
            <motion.div
              className="story-progress-fill"
              style={{ scaleX: progressScaleX, transformOrigin: '0% 50%' }}
            />
          </div>
        </div>

        {/* Horizontal Glide Track (Desktop scroll-driven, mobile stacked/snap) */}
        <div className="story-track-mask">
          <motion.div className="story-horizontal-track" style={{ x: trackX }}>
            {/* ── CHAPTER 01: CHANNELS ── */}
            <article className="story-slide">
              <div className="story-copy">
                <span className="story-big-num">01</span>
                <h2>Listen Everywhere People Talk</h2>
                <p>
                  Aura automatically gathers brand mentions from video comments, community
                  discussions, news articles, and blogs—all in one place.
                </p>
              </div>

              <div className="story-visual">
                <div className="story-stream-list">
                  {[
                    { icon: Video, name: 'YouTube Comments', meta: 'Creator reviews & viewer reactions' },
                    { icon: MessageSquare, name: 'Reddit Threads', meta: 'Honest community discussions' },
                    { icon: Newspaper, name: 'News Coverage', meta: 'Articles & press tone' },
                    { icon: Rss, name: 'Blogs & Forums', meta: 'Product updates & niche feeds' },
                  ].map((src, i) => {
                    const Icon = src.icon;
                    return (
                      <motion.div
                        key={src.name}
                        className="story-stream-row"
                        initial={{ opacity: 0, x: 24 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: i * 0.08 }}
                      >
                        <div className="story-stream-icon">
                          <Icon size={18} />
                        </div>
                        <div className="story-stream-text">
                          <strong>{src.name}</strong>
                          <span>{src.meta}</span>
                        </div>
                        <span className="story-stream-line" />
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </article>

            {/* ── CHAPTER 02: TOPIC SENTIMENT ── */}
            <article className="story-slide">
              <div className="story-copy">
                <span className="story-big-num">02</span>
                <h2>See What People Love or Hate</h2>
                <p>
                  Instead of one vague score, Aura breaks feedback down by topic—battery, camera,
                  pricing, or support—so you know exactly what to improve.
                </p>
              </div>

              <div className="story-visual">
                <div className="story-aspect-stage">
                  <div className="story-aspect-rows">
                    {HEATMAP_SAMPLES.map((cell) => {
                      const active = hoveredAspect.aspect === cell.aspect;
                      return (
                        <button
                          key={cell.aspect}
                          type="button"
                          onMouseEnter={() => setHoveredAspect(cell)}
                          onClick={() => setHoveredAspect(cell)}
                          className={`story-aspect-row ${active ? 'active' : ''}`}
                        >
                          <div className="story-aspect-meta">
                            <span>{cell.aspect}</span>
                            <strong className={cell.tone}>{cell.score}</strong>
                          </div>
                          <div className="story-aspect-track">
                            <div
                              className={`story-aspect-bar ${cell.tone}`}
                              style={{ width: `${cell.width}%` }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <blockquote className="story-aspect-quote">
                    {hoveredAspect.quote}
                  </blockquote>
                </div>
              </div>
            </article>

            {/* ── CHAPTER 03: EARLY ALERTS ── */}
            <article className="story-slide">
              <div className="story-copy">
                <span className="story-big-num">03</span>
                <h2>Spot Trouble Early &amp; Respond</h2>
                <p>
                  When frustration rises faster than normal, Aura alerts your team right away and
                  suggests calm, practical next steps.
                </p>
              </div>

              <div className="story-visual">
                <div className="story-alert-open">
                  <div className="story-spike-header">
                    <span className="story-spike-flag">SUDDEN MOOD SHIFT</span>
                    <span className="story-spike-title">
                      Frustration rising around &ldquo;checkout &amp; support&rdquo;
                    </span>
                  </div>

                  {/* Open-air SVG Volatility Curve */}
                  <svg className="story-spike-svg" viewBox="0 0 420 120" fill="none">
                    <defs>
                      <linearGradient id="spikeGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#fff5dc" stopOpacity="0.45" />
                        <stop offset="65%" stopColor="#f59e0b" stopOpacity="0.9" />
                        <stop offset="100%" stopColor="#ef4444" stopOpacity="1" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 10 88 Q 70 82 120 76 T 220 72 Q 260 68 295 24 T 360 36 L 410 48"
                      stroke="url(#spikeGrad)"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                    <circle cx="295" cy="24" r="6" fill="#ef4444" />
                    <circle cx="295" cy="24" r="14" stroke="rgba(239, 68, 68, 0.45)" strokeWidth="1.5" />
                  </svg>

                  <div className="story-playbook-lines">
                    <span className="story-playbook-label">AI Suggested Response</span>
                    <p>1. Post a pinned update reassuring customers about checkout fixes.</p>
                    <p>2. Route urgent Reddit &amp; YouTube mentions straight to support.</p>
                  </div>
                </div>
              </div>
            </article>

            {/* ── CHAPTER 04: COMPETITOR COMPARISON ── */}
            <article className="story-slide">
              <div className="story-copy">
                <span className="story-big-num">04</span>
                <h2>Compare Against Competitors</h2>
                <p>
                  See how customers feel about your brand compared to rivals—overall and across
                  every product feature side by side.
                </p>
              </div>

              <div className="story-visual">
                <div className="story-compare-open">
                  {[
                    { aspect: 'Build Quality', yours: 88, comp: 72 },
                    { aspect: 'Battery Life', yours: 84, comp: 66 },
                    { aspect: 'Pricing Value', yours: 61, comp: 74 },
                    { aspect: 'Customer Support', yours: 79, comp: 58 },
                  ].map((row) => (
                    <div key={row.aspect} className="story-cmp-row">
                      <div className="story-cmp-head">
                        <span>{row.aspect}</span>
                        <span className="story-cmp-nums">
                          <em>{row.yours}</em> vs {row.comp}
                        </span>
                      </div>
                      <div className="story-cmp-tracks">
                        <div className="story-cmp-fill yours" style={{ width: `${row.yours}%` }} />
                        <div className="story-cmp-fill comp" style={{ width: `${row.comp}%` }} />
                      </div>
                    </div>
                  ))}
                  <div className="story-cmp-legend">
                    <span><i className="leg-yours" /> Your Brand</span>
                    <span><i className="leg-comp" /> Competitor</span>
                  </div>
                </div>
              </div>
            </article>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export default ScrollStoryStage;
