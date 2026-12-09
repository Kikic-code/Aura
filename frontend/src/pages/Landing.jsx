import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { AuraWaveCanvas } from '../components/AuraWaveCanvas';
import { PublicNav } from '../components/PublicNav';
import { PublicFooter } from '../components/PublicFooter';
import { HeroCoinStage } from '../components/HeroCoinStage';
import { ScrollStoryStage } from '../components/ScrollStoryStage';
import '../styles/landing.css';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Tell Aura what to watch',
    desc: 'Add your brand name, the product topics you care about, and your competitors. Pick YouTube, Reddit, News, or blogs in under a minute.',
    signalLabel: 'Workspace Setup',
    signalHeadline: 'NovaTech · YouTube, Reddit & News',
    signalNote: 'Watching Battery, Camera, Pricing, and Support against 2 competitors.',
  },
  {
    step: '02',
    title: 'Understand how people feel',
    desc: 'Aura reads thousands of real conversations and shows whether customers feel excited, happy, unsure, or frustrated—topic by topic.',
    signalLabel: 'Live Mood Snapshot',
    signalHeadline: '86% Positive · Mostly Happy',
    signalNote: 'Customers love the Camera and Battery, while Pricing draws mixed feedback.',
  },
  {
    step: '03',
    title: 'Catch issues & respond fast',
    desc: 'Spot sudden negative waves early before they turn into PR headaches, and get clear, ready-to-use response ideas for your team.',
    signalLabel: 'Early Warning',
    signalHeadline: 'Support sentiment dipped today',
    signalNote: 'Suggested action: Post a quick status update and prioritize open mobile tickets.',
  },
];

function Landing() {
  const workflowRef = useRef(null);
  const { scrollYProgress: wfProgress } = useScroll({
    target: workflowRef,
    offset: ['start 75%', 'end 65%'],
  });
  const spineScaleY = useTransform(wfProgress, [0, 1], [0, 1]);

  return (
    <div className="pub-page-shell">
      <AuraWaveCanvas mood="amber" intensity={1} />
      <PublicNav />

      <main className="pub-content">
        {/* ── HERO SECTION ── */}
        <section className="land-hero">
          <HeroCoinStage />

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="land-hero-center"
          >
            <h1 className="land-hero-title">
              Reveal the Emotional
              <br />
              <span className="land-gradient-text">Atmosphere Around Brands</span>
            </h1>

            <p className="land-hero-subtitle">
              Real-time brand sentiment, customer emotions, and topic insights across YouTube,
              Reddit, News, and blogs.
            </p>

            <div className="land-hero-ctas">
              <Link to="/register" className="land-hero-cta-btn">
                <span>Start Monitoring</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </motion.div>
        </section>

        {/* ── MIDDLE SECTIONS (Scroll-Driven Story + Vertical Spine + Open CTA) ── */}
        <div className="land-middle-flow">
          {/* 1. Scroll-Driven Horizontal Story Showcase */}
          <ScrollStoryStage />

          {/* 2. Scroll-Animated Vertical Step Timeline */}
          <section id="workflow" ref={workflowRef} className="land-section">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.55 }}
              className="land-section-head"
            >
              <h2>From quiet chatter to clear action.</h2>
            </motion.div>

            <div className="wf-timeline">
              <div className="wf-spine-track" aria-hidden="true">
                <motion.div
                  className="wf-spine-fill"
                  style={{ scaleY: spineScaleY, transformOrigin: '50% 0%' }}
                />
              </div>

              <div className="wf-timeline-items">
                {WORKFLOW_STEPS.map((item, idx) => (
                  <motion.div
                    key={item.step}
                    className="wf-timeline-row"
                    initial={{ opacity: 0, x: -18 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, margin: '-80px' }}
                    transition={{ duration: 0.5, delay: idx * 0.08 }}
                  >
                    <div className="wf-node-col">
                      <span className="wf-node-num">{item.step}</span>
                    </div>

                    <div className="wf-text-col">
                      <h3>{item.title}</h3>
                      <p>{item.desc}</p>
                    </div>

                    <div className="wf-outcome-col">
                      <span className="wf-outcome-label">{item.signalLabel}</span>
                      <strong className="wf-outcome-headline">{item.signalHeadline}</strong>
                      <p className="wf-outcome-note">{item.signalNote}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>

          {/* 3. Open-Air Final CTA */}
          <section className="land-section land-cta-open">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.6 }}
              className="land-cta-open-inner"
            >
              <h2>Ready to see what the internet actually feels about your brand?</h2>
              <p>
                Start tracking Reddit, YouTube, News, and blogs for free—or compare plans built for
                growing teams.
              </p>
              <div className="land-cta-actions">
                <Link to="/register" className="pub-btn-primary large">
                  <span>Launch Free Workspace</span>
                  <ArrowRight size={16} />
                </Link>
                <Link to="/pricing" className="pub-btn-ghost large">
                  <span>View Pricing</span>
                </Link>
              </div>
            </motion.div>
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}

export default Landing;
