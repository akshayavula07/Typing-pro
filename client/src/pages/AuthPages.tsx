import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, KeyRound, Mail, ShieldCheck, UserPlus, LogIn, ExternalLink } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import { BrandLogo } from '../components/BrandLogo';
import { GoogleSignInButton } from '../components/GoogleSignInButton';

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = params.get('redirect') || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const u = await login(email, password);
      showToast(`Welcome back, ${u.fullName}!`, 'success');
      navigate(u.role === 'ADMIN' && redirect === '/dashboard' ? '/admin' : redirect, { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[78vh] items-center justify-center px-4 py-12">
      <div className="tm-card w-full max-w-md p-8">
        <div className="mb-6 text-center">
          <div className="mb-4 flex justify-center">
            <BrandLogo />
          </div>
          <h1 className="font-display text-2xl font-bold text-navy-900 dark:text-white">Sign in to your account</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Continue your journey from beginner to pro.</p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="tm-input" placeholder="you@example.com" />
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Password</label>
              <Link to="/forgot-password" className="text-xs font-semibold text-brand-purple hover:underline">
                Forgot password?
              </Link>
            </div>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="tm-input" placeholder="••••••••" />
          </div>
          <button type="submit" disabled={submitting} className="tm-btn-primary w-full py-3">
            <LogIn className="h-4 w-4" /> {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200 dark:bg-navy-700" /> OR <div className="h-px flex-1 bg-slate-200 dark:bg-navy-700" />
        </div>

        <GoogleSignInButton mode="signin" redirect={redirect} />

        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          New here?{' '}
          <Link to="/register" className="font-semibold text-brand-purple hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await register({ fullName, username, email, password });
      showToast('Account created successfully!', 'success');
      if (res.verificationPreviewUrl) {
        setPreviewUrl(res.verificationPreviewUrl);
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (previewUrl) {
    return (
      <div className="flex min-h-[75vh] items-center justify-center px-4 py-12">
        <div className="tm-card max-w-md space-y-4 p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <Mail className="h-7 w-7" />
          </div>
          <h2 className="font-display text-2xl font-bold text-navy-900 dark:text-white">Verify Your Email</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Your account is ready! In local development mode (without SMTP configured), you can click below to verify
            your email right away:
          </p>
          <a href={previewUrl} className="tm-btn-primary w-full">
            <ExternalLink className="h-4 w-4" /> Verify Email Now
          </a>
          <button onClick={() => navigate('/dashboard')} className="tm-btn-secondary w-full">
            Continue to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4 py-12">
      <div className="tm-card w-full max-w-md p-8">
        <div className="mb-6 text-center">
          <div className="mb-4 flex justify-center">
            <BrandLogo />
          </div>
          <h1 className="font-display text-2xl font-bold text-navy-900 dark:text-white">Create your free account</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Track real WPM growth, streaks, and certificates.</p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Full Name</label>
            <input required minLength={2} value={fullName} onChange={(e) => setFullName(e.target.value)} className="tm-input" placeholder="Shown on your certificates" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Username</label>
            <input required minLength={3} value={username} onChange={(e) => setUsername(e.target.value)} className="tm-input" placeholder="e.g. alex_types" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="tm-input" placeholder="you@example.com" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Password</label>
            <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="tm-input" placeholder="Minimum 8 characters" />
          </div>
          <button type="submit" disabled={submitting} className="tm-btn-primary w-full py-3">
            <UserPlus className="h-4 w-4" /> {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200 dark:bg-navy-700" /> OR <div className="h-px flex-1 bg-slate-200 dark:bg-navy-700" />
        </div>

        <GoogleSignInButton mode="signup" />

        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-purple hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api<{ message: string; resetPreviewUrl?: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setMsg(res.message);
      setPreviewUrl(res.resetPreviewUrl || null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[75vh] items-center justify-center px-4 py-12">
      <div className="tm-card w-full max-w-md p-8">
        <div className="mb-5 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-purple/10 text-brand-purple">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-navy-900 dark:text-white">Reset Password</h1>
          <p className="mt-1 text-sm text-slate-500">Enter your account email to receive a reset link.</p>
        </div>

        {msg ? (
          <div className="space-y-4 text-center">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
              {msg}
            </div>
            {previewUrl && (
              <a href={previewUrl} className="tm-btn-primary w-full">
                Open Dev Reset Link
              </a>
            )}
            <Link to="/login" className="tm-btn-secondary w-full">
              Back to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="tm-input" placeholder="you@example.com" />
            <button type="submit" disabled={loading} className="tm-btn-primary w-full">
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
            <p className="text-center text-sm text-slate-500">
              <Link to="/login" className="hover:underline">Back to sign in</Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await api<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      });
      showToast(res.message, 'success');
      navigate('/login');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[75vh] items-center justify-center px-4 py-12">
      <div className="tm-card w-full max-w-md p-8">
        <h1 className="mb-2 text-center font-display text-2xl font-bold text-navy-900 dark:text-white">Set New Password</h1>
        <p className="mb-6 text-center text-sm text-slate-500">Choose a strong password with at least 8 characters.</p>
        {error && <div className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="tm-input" placeholder="New password" />
          <input type="password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} className="tm-input" placeholder="Confirm new password" />
          <button type="submit" disabled={loading || !token} className="tm-btn-primary w-full">
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const { refreshUser } = useAuth();
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Missing verification token.');
      return;
    }
    api<{ message: string }>('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    })
      .then((res) => {
        setStatus('ok');
        setMessage(res.message);
        refreshUser();
      })
      .catch((err) => {
        setStatus('error');
        setMessage((err as Error).message);
      });
  }, [token, refreshUser]);

  return (
    <div className="flex min-h-[75vh] items-center justify-center px-4 py-12">
      <div className="tm-card w-full max-w-md space-y-4 p-8 text-center">
        {status === 'loading' && <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-brand-purple/20 border-t-brand-purple" />}
        {status === 'ok' && <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />}
        {status === 'error' && <ShieldCheck className="mx-auto h-14 w-14 text-rose-500" />}
        <h1 className="font-display text-2xl font-bold text-navy-900 dark:text-white">
          {status === 'loading' ? 'Verifying...' : status === 'ok' ? 'Email Verified!' : 'Verification Failed'}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">{message}</p>
        <Link to="/dashboard" className="tm-btn-primary w-full">Go to Dashboard</Link>
      </div>
    </div>
  );
}
