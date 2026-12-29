import { useState } from 'react';
import { CheckCircle2, Keyboard, Mail, Send, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6">
      <div className="tm-card p-8 sm:p-10">
        <span className="tm-pill bg-brand-purple/10 text-brand-purple">About Typing Pro</span>
        <h1 className="mt-3 font-display text-3xl font-bold text-navy-900 dark:text-white">
          Empowering Faster, More Confident Communication
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <strong>Typing Pro – From Beginner to Pro</strong> is a modern, full-stack touch-typing platform designed
          to take learners from their very first home-row keystroke to 100+ WPM professional fluency. Every feature —
          from finger-placement guides and adaptive weak-key drills to real-time multiplayer races and anti-cheating
          certification assessments — is built around measurable, authentic skill growth.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            { icon: Keyboard, title: 'Structured Mastery', desc: '10 progressive levels covering alphabet, words, prose, business emails, and code.' },
            { icon: ShieldCheck, title: 'Verified Integrity', desc: 'Server-validated WPM calculations and anti-cheating telemetry on every exam.' },
            { icon: Mail, title: 'Designed by Akshay Avula', desc: 'Crafted with modern web technologies, clean typography, and accessibility first.' },
          ].map((c) => (
            <div key={c.title} className="rounded-2xl border border-slate-100 bg-slate-50 p-4 dark:border-navy-800 dark:bg-navy-950">
              <c.icon className="h-5 w-5 text-brand-purple" />
              <h3 className="mt-2 font-display text-sm font-bold text-navy-900 dark:text-white">{c.title}</h3>
              <p className="mt-1 text-xs text-slate-500">{c.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({
    name: user?.fullName || '',
    email: user?.email || '',
    category: 'GENERAL',
    subject: '',
    message: '',
  });
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await api('/content/feedback', { method: 'POST', body: JSON.stringify(form) });
      setSent(true);
      showToast('Feedback submitted! Thank you.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="tm-card p-8">
        <h1 className="font-display text-3xl font-bold text-navy-900 dark:text-white">Contact & Feedback</h1>
        <p className="mt-1 text-sm text-slate-500">
          Share suggestions, report bugs, or ask about certification verification. Direct email:{' '}
          <a href="mailto:akshavavula07@gmail.com" className="font-semibold text-brand-purple hover:underline">
            akshavavula07@gmail.com
          </a>
        </p>

        {sent ? (
          <div className="mt-8 space-y-3 text-center">
            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />
            <h2 className="font-display text-xl font-bold">Thank You!</h2>
            <p className="text-sm text-slate-500">Your message has been logged in our admin support queue.</p>
            <button onClick={() => setSent(false)} className="tm-btn-secondary">Send Another Message</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <input required placeholder="Your Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="tm-input" />
              <input type="email" required placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="tm-input" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="tm-input">
                <option value="GENERAL">General Inquiry</option>
                <option value="FEATURE">Feature Request</option>
                <option value="BUG">Bug Report</option>
                <option value="CERTIFICATE">Certification Question</option>
                <option value="SUPPORT">Account Support</option>
              </select>
              <input required placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="tm-input" />
            </div>
            <textarea required minLength={10} rows={5} placeholder="How can we help?" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="tm-input" />
            <button type="submit" disabled={sending} className="tm-btn-primary w-full">
              <Send className="h-4 w-4" /> {sending ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="tm-card space-y-4 p-8 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <h1 className="font-display text-3xl font-bold text-navy-900 dark:text-white">Privacy Policy</h1>
        <p className="text-xs text-slate-400">Last updated: {new Date().getFullYear()}</p>
        <p>Typing Pro collects only the information necessary to provide your personalized typing experience, save lesson and test progress, power leaderboards, and issue verifiable certificates.</p>
        <h2 className="font-display text-lg font-bold text-navy-900 dark:text-white">Data We Store</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Account details (name, username, email, hashed password).</li>
          <li>Typing practice metrics (WPM, CPM, accuracy, per-key error counts, streaks, achievements).</li>
          <li>Certification records and integrity event logs for official proctored assessments.</li>
        </ul>
        <h2 className="font-display text-lg font-bold text-navy-900 dark:text-white">Security</h2>
        <p>Passwords are hashed with bcrypt, API sessions use signed JWT tokens, and official exam scores are validated server-side. We never sell personal data to third parties.</p>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="tm-card space-y-4 p-8 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <h1 className="font-display text-3xl font-bold text-navy-900 dark:text-white">Terms & Conditions</h1>
        <p className="text-xs text-slate-400">Last updated: {new Date().getFullYear()}</p>
        <p>By using Typing Pro, you agree to compete fairly, refrain from using automated scripts or macros during timed tests or certification exams, and maintain the confidentiality of your login credentials.</p>
        <h2 className="font-display text-lg font-bold text-navy-900 dark:text-white">Certification Disclaimer</h2>
        <p>Typing Pro certificates are platform-issued skill assessments verifying performance at the time of testing. They do not represent externally accredited academic or government qualifications. Typing Pro reserves the right to revoke certificates obtained via automation or policy violations.</p>
      </div>
    </div>
  );
}
