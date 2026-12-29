import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Award, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import { CertificateRecord, CertTierConfig } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { TypingEngine, TypingCompletePayload } from '../components/TypingEngine';
import { CertificateCard } from '../components/CertificateCard';

export function CertificatesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [tiers, setTiers] = useState<CertTierConfig[]>([]);
  const [disclaimer, setDisclaimer] = useState('');
  const [myCerts, setMyCerts] = useState<CertificateRecord[]>([]);
  const [activeExam, setActiveExam] = useState<{
    sessionId: string;
    tier: CertTierConfig;
    targetText: string;
    durationSeconds: number;
  } | null>(null);
  const [warnings, setWarnings] = useState(0);
  const [disqualified, setDisqualified] = useState(false);
  const [examOutcome, setExamOutcome] = useState<{ message: string; qualified: boolean; certificate?: CertificateRecord | null } | null>(null);

  const loadData = async () => {
    try {
      const t = await api<{ tiers: CertTierConfig[]; disclaimer: string }>('/certificates/tiers');
      setTiers(t.tiers);
      setDisclaimer(t.disclaimer);
    } catch {
      // ignore
    }
    if (user) {
      api<{ certificates: CertificateRecord[] }>('/certificates/mine')
        .then((res) => setMyCerts(res.certificates))
        .catch(() => {});
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const startExam = async (tier: string) => {
    if (!user) {
      showToast('Please log in to take an official certification assessment.', 'info');
      return;
    }
    setWarnings(0);
    setDisqualified(false);
    setExamOutcome(null);
    try {
      const res = await api<{
        sessionId: string;
        tier: CertTierConfig;
        targetText: string;
        durationSeconds: number;
      }>('/certificates/start', {
        method: 'POST',
        body: JSON.stringify({ tier }),
      });
      setActiveExam(res);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleAntiCheatEvent = async (eventType: 'TAB_SWITCH' | 'WINDOW_BLUR' | 'PASTE_ATTEMPT') => {
    if (!activeExam || disqualified) return;
    try {
      const res = await api<{ warningsCount: number; disqualified: boolean; message: string }>('/certificates/violation', {
        method: 'POST',
        body: JSON.stringify({ sessionId: activeExam.sessionId, eventType }),
      });
      setWarnings(res.warningsCount);
      setDisqualified(res.disqualified);
      showToast(res.message, 'error');
    } catch {
      // ignore
    }
  };

  const handleSubmit = async (payload: TypingCompletePayload) => {
    if (!activeExam) return;
    try {
      const res = await api<{
        qualified: boolean;
        message: string;
        certificate: CertificateRecord | null;
        newAchievements: string[];
      }>('/certificates/submit', {
        method: 'POST',
        body: JSON.stringify({
          sessionId: activeExam.sessionId,
          typedText: payload.typedText,
          durationSeconds: payload.durationSeconds,
          totalErrors: payload.totalErrors,
          timeline: payload.timeline,
          keystrokeIntervals: payload.keystrokeIntervals,
        }),
      });
      setExamOutcome(res);
      setActiveExam(null);
      if (res.qualified) {
        showToast('Congratulations! Certificate issued.', 'success');
        res.newAchievements?.forEach((a) => showToast(`Achievement unlocked: ${a}`, 'success'));
      } else {
        showToast(res.message, 'info');
      }
      loadData();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="tm-pill bg-brand-gold/20 text-amber-700 dark:text-brand-gold">
            <ShieldCheck className="h-3.5 w-3.5" /> Anti-Cheat Proctored Exams
          </span>
          <h1 className="mt-2 font-display text-3xl font-bold text-navy-900 dark:text-white">
            Typing Pro Certification
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            Earn verifiable navy-and-gold PDF certificates with QR codes proving your typing speed and accuracy.
          </p>
        </div>
        <Link to="/verify" className="tm-btn-secondary">
          <ShieldCheck className="h-4 w-4 text-emerald-500" /> Verify a Certificate
        </Link>
      </div>

      {/* Active Exam View */}
      {activeExam && (
        <div className="tm-card border-brand-gold/60 p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
                Official {activeExam.tier.label} Exam
              </h2>
              <p className="text-xs text-slate-500">
                Required: {activeExam.tier.minWpm}+ WPM · {activeExam.tier.minAccuracy}%+ Accuracy · Copy/Paste Disabled
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  warnings === 0
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                }`}
              >
                Integrity Warnings: {warnings}/3
              </span>
              <button onClick={() => setActiveExam(null)} className="tm-btn-secondary !py-1.5 text-xs">
                Cancel Exam
              </button>
            </div>
          </div>

          {disqualified ? (
            <div className="rounded-2xl border border-rose-300 bg-rose-50 p-6 text-center text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
              <AlertTriangle className="mx-auto mb-2 h-8 w-8" />
              <p className="font-bold">Attempt Disqualified</p>
              <p className="mt-1 text-sm">You exceeded the maximum of 3 integrity warnings (tab switches, focus loss, or paste attempts).</p>
              <button onClick={() => setActiveExam(null)} className="tm-btn-secondary mt-4">Return to Tiers</button>
            </div>
          ) : (
            <TypingEngine
              key={activeExam.sessionId}
              targetText={activeExam.targetText}
              durationSeconds={activeExam.durationSeconds}
              disableCopyPaste
              onAntiCheatEvent={handleAntiCheatEvent}
              onComplete={handleSubmit}
            />
          )}
        </div>
      )}

      {/* Outcome Banner */}
      {examOutcome && (
        <div
          className={`tm-card p-6 ${
            examOutcome.qualified ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30' : 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30'
          }`}
        >
          <p className="font-display text-lg font-bold text-navy-900 dark:text-white">{examOutcome.message}</p>
          {examOutcome.certificate && (
            <div className="mt-5 max-w-2xl">
              <CertificateCard cert={examOutcome.certificate} />
            </div>
          )}
        </div>
      )}

      {/* Tiers Grid */}
      {!activeExam && (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-5">
          {tiers.map((tier) => (
            <div key={tier.tier} className="tm-card flex flex-col justify-between p-5 hover:-translate-y-1 hover:border-brand-gold/60">
              <div>
                <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-2xl text-navy-950 shadow" style={{ backgroundColor: tier.color }}>
                  <Award className="h-6 w-6" />
                </div>
                <h3 className="font-display text-lg font-bold text-navy-900 dark:text-white">{tier.tier}</h3>
                <p className="mt-1 text-xs text-slate-500">{tier.description}</p>
                <div className="mt-4 space-y-1 rounded-xl bg-slate-50 p-3 font-mono text-xs dark:bg-navy-950">
                  <p>Speed: <strong>{tier.minWpm}+ WPM</strong></p>
                  <p>Accuracy: <strong>{tier.minAccuracy}%+</strong></p>
                  <p>Duration: <strong>{tier.durationSeconds}s</strong></p>
                </div>
              </div>
              <button onClick={() => startExam(tier.tier)} className="tm-btn-primary mt-5 w-full !py-2 text-xs">
                Take {tier.tier} Exam
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Disclaimer */}
      <div className="rounded-2xl border border-slate-200 bg-slate-100/80 px-5 py-3.5 text-xs text-slate-600 dark:border-navy-700 dark:bg-navy-900/60 dark:text-slate-300">
        <strong>Assessment Disclosure:</strong>{' '}
        {disclaimer || 'Typing Pro certificates are platform-issued skill assessments and do not represent externally accredited qualifications.'}
      </div>

      {/* Earned Certificates Gallery */}
      {user && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-navy-900 dark:text-white">My Earned Certificates</h2>
          {myCerts.length === 0 ? (
            <div className="tm-card p-8 text-center text-sm text-slate-500">
              You haven’t earned any certificates yet. Pass any tier exam above to download your PDF certificate!
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              {myCerts.map((cert) => (
                <CertificateCard key={cert.id} cert={cert} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
