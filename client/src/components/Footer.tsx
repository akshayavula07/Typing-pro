import { Link } from 'react-router-dom';
import { Github, Mail, Globe, ShieldCheck, Twitter, Linkedin } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 border-t border-navy-800 bg-navy-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <BrandLogo light size="lg" />
            <p className="text-sm leading-relaxed text-slate-400">
              From complete beginner to confident pro typist — master touch typing with structured lessons, interactive
              games, timed assessments, AI coaching, and verifiable PDF certificates.
            </p>
            <div className="flex items-center gap-3 pt-1">
              {[
                { icon: Github, label: 'GitHub', href: 'https://github.com' },
                { icon: Linkedin, label: 'LinkedIn', href: 'https://linkedin.com' },
                { icon: Twitter, label: 'X / Twitter', href: 'https://x.com' },
                { icon: Globe, label: 'Website', href: '/' },
              ].map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target={s.href.startsWith('http') ? '_blank' : undefined}
                  rel={s.href.startsWith('http') ? 'noreferrer' : undefined}
                  aria-label={s.label}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-navy-700 bg-navy-900 text-slate-300 transition hover:border-brand-violet hover:text-white"
                >
                  <s.icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Quick Links</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li><Link to="/practice" className="hover:text-white">Practice Studio</Link></li>
              <li><Link to="/tests" className="hover:text-white">Timed Typing Tests</Link></li>
              <li><Link to="/games" className="hover:text-white">Typing Games</Link></li>
              <li><Link to="/roadmap" className="hover:text-white">Learning Roadmap</Link></li>
              <li><Link to="/leaderboard" className="hover:text-white">Leaderboards</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Learning Resources</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li><Link to="/practice?tab=alphabet" className="hover:text-white">Alphabet & Home Row</Link></li>
              <li><Link to="/practice?tab=words" className="hover:text-white">Vocabulary Drills</Link></li>
              <li><Link to="/practice?tab=sentences" className="hover:text-white">Code & Business Email</Link></li>
              <li><Link to="/certificates" className="hover:text-white">Certification Exams</Link></li>
              <li>
                <Link to="/verify" className="inline-flex items-center gap-1.5 hover:text-white">
                  <ShieldCheck className="h-3.5 w-3.5 text-brand-violet" /> Verify Certificate
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Company & Support</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li><Link to="/about" className="hover:text-white">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-white">Contact & Feedback</Link></li>
              <li><Link to="/privacy" className="hover:text-white">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-white">Terms & Conditions</Link></li>
              <li className="pt-1">
                <a href="mailto:akshavavula07@gmail.com" className="inline-flex items-center gap-2 text-brand-violet hover:text-white">
                  <Mail className="h-4 w-4" /> akshavavula07@gmail.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-2 border-t border-navy-800 pt-6 text-center text-xs text-slate-400 sm:flex-row sm:text-left">
          <p>© {year} Typing Pro. All Rights Reserved.</p>
          <p className="font-medium text-slate-300">
            Designed and Developed by <span className="text-brand-violet">Akshay Avula</span>.
          </p>
        </div>
      </div>
    </footer>
  );
}
