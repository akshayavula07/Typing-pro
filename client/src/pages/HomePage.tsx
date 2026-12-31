import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Brain,
  ChevronDown,
  Gamepad2,
  Gauge,
  Keyboard,
  ShieldCheck,
  Sparkles,
  Timer,
  TrendingUp,
} from 'lucide-react';
import { api } from '../lib/api';
import { TypingEngine } from '../components/TypingEngine';
import { DEMO_PASSAGE } from '../lib/wordBanks';
import { TypingStats } from '../types';

interface FaqItem {
  q: string;
  a: string;
}

const FEATURES = [
  {
    icon: Keyboard,
    title: 'Interactive Finger Guidance',
    desc: 'Learn A–Z, home/top/bottom rows, numbers, and punctuation with a color-coded virtual keyboard and dual-hand guide.',
    color: 'from-sky-500 to-indigo-600',
  },
  {
    icon: Timer,
    title: 'Precision Timed Assessments',
    desc: 'Test across 15s to 10m or custom durations with real-time Gross/Net WPM, CPM, consistency graphs, and full reports.',
    color: 'from-brand-indigo to-brand-purple',
  },
  {
    icon: Gamepad2,
    title: '8 Playable Typing Games',
    desc: 'Build reflexes in Word Rain, Typing Racer, Word Shooter, Speed Challenge, Word Survival, Alphabet Challenge, Word Puzzle, and Multiplayer Race.',
    color: 'from-violet-500 to-fuchsia-600',
  },
  {
    icon: Brain,
    title: 'AI-Powered Personal Coach',
    desc: 'Automatically detects your most mistyped keys, adapts difficulty, and builds personalized daily practice routines.',
    color: 'from-emerald-500 to-teal-600',
  },
  {
    icon: ShieldCheck,
    title: 'Anti-Cheating Certification',
    desc: 'Proctored Bronze to Diamond exams with copy/paste blocking, tab-switch detection, bot analysis, and server validation.',
    color: 'from-amber-500 to-orange-600',
  },
  {
    icon: Award,
    title: 'Verifiable PDF Certificates',
    desc: 'Download executive navy-and-gold PDF certificates complete with unique IDs and QR codes employers can verify instantly.',
    color: 'from-navy-600 to-brand-purple',
  },
];

const ROADMAP_PREVIEW = [
  { level: 1, title: 'Keyboard Introduction', desc: 'Home row anchors ASDF JKL;' },
  { level: 2, title: 'Alphabet Mastery', desc: 'A–Z, numbers & symbols' },
  { level: 3, title: 'Basic Word Typing', desc: 'Short fluent vocabulary' },
  { level: 4, title: 'Sentence Typing', desc: 'Punctuation & Shift rhythm' },
  { level: 5, title: 'Paragraph Typing', desc: 'Stories & reading ahead' },
  { level: 6, title: 'Speed Development', desc: 'Breaking 40+ WPM' },
  { level: 7, title: 'Accuracy Mastery', desc: '95%+ precision drills' },
  { level: 8, title: 'Advanced Typing', desc: 'Complex prose & code syntax' },
  { level: 9, title: 'Professional Typing', desc: 'Business emails & velocity' },
  { level: 10, title: 'Typing Expert', desc: '90+ WPM & Diamond tier' },
];

export function HomePage() {
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [demoResult, setDemoResult] = useState<TypingStats | null>(null);
  const [demoKey, setDemoKey] = useState(0);
  const [lessonCount, setLessonCount] = useState<number | null>(null);
  const [gameCount, setGameCount] = useState<number | null>(null);

  useEffect(() => {
    api<{ settings: { faqs?: FaqItem[] }; platformCounts: { lessonCount: number; gameCount: number } }>('/content/public')
      .then((res) => {
        if (Array.isArray(res.settings?.faqs)) setFaqs(res.settings.faqs);
        setLessonCount(res.platformCounts.lessonCount);
        setGameCount(res.platformCounts.gameCount);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="overflow-hidden">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-navy-950 via-navy-900 to-[#1f1347] text-white">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand-purple/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-brand-indigo/25 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-brand-violet/40 bg-brand-purple/15 px-3.5 py-1.5 text-xs font-semibold text-violet-200">
                <Sparkles className="h-3.5 w-3.5 text-brand-violet" /> From Complete Beginner to Certified Pro
              </span>

              <h1 className="mt-5 font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                Master Your Keyboard.{' '}
                <span className="bg-gradient-to-r from-violet-300 via-brand-violet to-sky-300 bg-clip-text text-transparent">
                  Unlock Your Potential.
                </span>
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Build effortless touch-typing speed and 98% accuracy with guided finger placement, a 10-level learning
                roadmap, interactive arcade & multiplayer games, AI-powered weak-key coaching, and verifiable PDF
                certificates.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/practice"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-indigo to-brand-purple px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-brand-purple/30 transition hover:-translate-y-0.5 hover:brightness-110"
                >
                  Start Learning <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/tests"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"
                >
                  <Gauge className="h-4 w-4" /> Take Typing Test
                </Link>
              </div>

              <div className="mt-9 flex flex-wrap gap-6 border-t border-white/10 pt-6 text-sm text-slate-300">
                <div>
                  <p className="font-display text-2xl font-bold text-white">{lessonCount ?? '—'}</p>
                  <p className="text-xs text-slate-400">Structured Lessons</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-bold text-white">{gameCount ?? '—'}</p>
                  <p className="text-xs text-slate-400">Playable Typing Games</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-bold text-white">10</p>
                  <p className="text-xs text-slate-400">Progressive Levels</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-bold text-white">5</p>
                  <p className="text-xs text-slate-400">Certification Tiers</p>
                </div>
              </div>
            </motion.div>

            {/* Right highlight card */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="lg:col-span-5"
            >
              <div className="rounded-3xl border border-white/15 bg-white/5 p-6 backdrop-blur-xl shadow-2xl">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-widest text-violet-300">
                    Certification Path
                  </span>
                  <span className="rounded-full bg-brand-gold/20 px-2.5 py-0.5 text-[11px] font-bold text-brand-gold">
                    Anti-Cheat Verified
                  </span>
                </div>
                <div className="space-y-2.5">
                  {[
                    { tier: 'Bronze', req: '25+ WPM · 90% Acc', color: 'bg-amber-600' },
                    { tier: 'Silver', req: '40+ WPM · 93% Acc', color: 'bg-slate-400' },
                    { tier: 'Gold', req: '60+ WPM · 95% Acc', color: 'bg-brand-gold' },
                    { tier: 'Platinum', req: '80+ WPM · 97% Acc', color: 'bg-sky-400' },
                    { tier: 'Diamond', req: '100+ WPM · 98% Acc', color: 'bg-violet-400' },
                  ].map((item) => (
                    <div
                      key={item.tier}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-navy-950/60 px-4 py-2.5"
                    >
                      <span className="flex items-center gap-2.5 text-sm font-semibold">
                        <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} /> {item.tier}
                      </span>
                      <span className="font-mono text-xs text-slate-300">{item.req}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex items-center justify-between gap-3">
                  <Link to="/certificates" className="text-xs font-semibold text-violet-300 hover:text-white">
                    Explore Certifications →
                  </Link>
                  <Link to="/verify" className="text-xs font-semibold text-slate-300 hover:text-white">
                    Verify a Certificate
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Interactive Live Typing Demonstration */}
      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <span className="tm-pill bg-brand-purple/10 text-brand-purple dark:bg-brand-violet/20 dark:text-brand-violet">
            Try It Live
          </span>
          <h2 className="mt-3 font-display text-3xl font-bold text-navy-900 dark:text-white">
            Interactive Typing Demonstration
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Start typing below to experience real-time WPM, CPM, accuracy tracking, and responsive key feedback.
          </p>
        </div>

        <TypingEngine
          key={demoKey}
          targetText={DEMO_PASSAGE}
          compact
          autoFocus={false}
          onComplete={(payload) => setDemoResult(payload.stats)}
          onReset={() => {
            setDemoResult(null);
            setDemoKey((k) => k + 1);
          }}
        />

        {demoResult && (
          <div className="tm-card mt-5 flex flex-wrap items-center justify-between gap-4 border-emerald-200 bg-emerald-50/70 p-5 dark:border-emerald-800/70 dark:bg-emerald-950/30">
            <div className="flex flex-wrap items-center gap-6">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Your Demo Speed</p>
                <p className="font-mono text-2xl font-bold text-brand-purple dark:text-brand-violet">
                  {demoResult.netWpm} WPM
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Accuracy</p>
                <p className="font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  {demoResult.accuracy}%
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Gross WPM</p>
                <p className="font-mono text-lg font-semibold text-navy-900 dark:text-white">{demoResult.grossWpm}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setDemoResult(null);
                  setDemoKey((k) => k + 1);
                }}
                className="tm-btn-secondary"
              >
                Try Again
              </button>
              <Link to="/register" className="tm-btn-primary">
                Save Progress Free
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Platform Features */}
      <section className="bg-slate-100/70 py-16 dark:bg-navy-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <span className="tm-pill bg-navy-100 text-navy-700 dark:bg-navy-800 dark:text-slate-200">
              Platform Features
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold text-navy-900 dark:text-white">
              Everything You Need to Become a Faster, Cleaner Typist
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="tm-card group p-6 hover:-translate-y-1 hover:border-brand-purple/40">
                <div
                  className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${f.color} text-white shadow-md`}
                >
                  <f.icon className="h-6 w-6" />
                </div>
                <h3 className="font-display text-lg font-bold text-navy-900 dark:text-white">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Roadmap Preview */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="tm-pill bg-brand-purple/10 text-brand-purple dark:bg-brand-violet/20 dark:text-brand-violet">
              <TrendingUp className="h-3.5 w-3.5" /> Structured Curriculum
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold text-navy-900 dark:text-white">
              Beginner-to-Pro Learning Roadmap
            </h2>
          </div>
          <Link to="/roadmap" className="tm-btn-secondary">
            View Full Roadmap <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {ROADMAP_PREVIEW.map((item) => (
            <div key={item.level} className="tm-card p-4 hover:border-brand-purple/40">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-navy-700 to-brand-purple text-xs font-bold text-white">
                {item.level}
              </span>
              <h4 className="mt-3 font-display text-sm font-bold text-navy-900 dark:text-white">{item.title}</h4>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-slate-100/70 py-16 dark:bg-navy-900/40">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="mb-8 text-center">
            <h2 className="font-display text-3xl font-bold text-navy-900 dark:text-white">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Clear answers about scoring, lessons, anti-cheating exams, and certificates.
            </p>
          </div>
          <div className="space-y-3">
            {faqs.map((item, idx) => (
              <div key={idx} className="tm-card overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-navy-900 dark:text-white"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${openFaq === idx ? 'rotate-180 text-brand-purple' : ''}`}
                  />
                </button>
                {openFaq === idx && (
                  <div className="border-t border-slate-100 px-5 pb-4 pt-3 text-sm leading-relaxed text-slate-600 dark:border-navy-800 dark:text-slate-300">
                    {item.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto max-w-5xl px-4 pt-16 sm:px-6">
        <div className="rounded-3xl bg-gradient-to-r from-navy-900 via-brand-indigo to-brand-purple p-10 text-center text-white shadow-2xl">
          <h2 className="font-display text-3xl font-bold sm:text-4xl">Ready to Track Your Real Progress?</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-200 sm:text-base">
            Create a free Typing Pro account to save your lessons, monitor speed trends, unlock achievements, and
            earn downloadable certificates.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-navy-900 shadow-lg transition hover:-translate-y-0.5">
              Create Free Account
            </Link>
            <Link to="/login" className="rounded-xl border border-white/30 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/10">
              Sign In
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
