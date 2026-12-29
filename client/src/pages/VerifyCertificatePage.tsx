import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import { CertificateRecord } from '../types';
import { CertificateCard } from '../components/CertificateCard';

export function VerifyCertificatePage() {
  const { certId } = useParams();
  const [inputId, setInputId] = useState(certId || '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    valid: boolean;
    certificate?: CertificateRecord;
    disclaimer?: string;
    error?: string;
  } | null>(null);

  const verify = async (id: string) => {
    const clean = id.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await api<{ valid: boolean; certificate: CertificateRecord; disclaimer: string }>(
        `/certificates/verify/${encodeURIComponent(clean)}`,
      );
      setResult(res);
    } catch (err) {
      setResult({ valid: false, error: (err as Error).message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (certId) verify(certId);
  }, [certId]);

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6">
      <div className="text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-purple/10 text-brand-purple dark:bg-brand-violet/20 dark:text-brand-violet">
          <ShieldCheck className="h-7 w-7" />
        </div>
        <h1 className="font-display text-3xl font-bold text-navy-900 dark:text-white">
          Public Certificate Verification
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Employers and institutions can verify any Typing Pro certificate using its unique Certificate ID.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          verify(inputId);
        }}
        className="tm-card flex flex-col gap-3 p-4 sm:flex-row"
      >
        <input
          value={inputId}
          onChange={(e) => setInputId(e.target.value.toUpperCase())}
          placeholder="Enter Certificate ID (e.g. TP-2026-AB12CD)"
          className="tm-input flex-1 font-mono uppercase"
        />
        <button type="submit" disabled={loading} className="tm-btn-primary shrink-0">
          <Search className="h-4 w-4" /> {loading ? 'Verifying...' : 'Verify ID'}
        </button>
      </form>

      {result && (
        <div className="space-y-4">
          {result.certificate ? (
            <>
              <div
                className={`flex items-center gap-3 rounded-2xl border p-4 text-sm font-semibold ${
                  result.valid
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
                }`}
              >
                {result.valid ? (
                  <><CheckCircle2 className="h-5 w-5 shrink-0" /> Authentic & Valid Certificate issued by Typing Pro.</>
                ) : (
                  <><ShieldAlert className="h-5 w-5 shrink-0" /> This certificate has been REVOKED. {result.certificate.revokedReason}</>
                )}
              </div>
              <CertificateCard cert={result.certificate} />
              <p className="text-center text-xs text-slate-500">{result.disclaimer}</p>
            </>
          ) : (
            <div className="tm-card border-rose-200 p-8 text-center text-rose-600 dark:border-rose-900 dark:text-rose-400">
              <ShieldAlert className="mx-auto mb-2 h-8 w-8" />
              <p className="font-semibold">{result.error}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
