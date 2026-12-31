import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Award, Download, ShieldCheck } from 'lucide-react';
import { CertificateRecord } from '../types';
import { apiUrl } from '../lib/api';

const TIER_STYLES: Record<string, string> = {
  BRONZE: 'from-amber-700 to-amber-500 text-amber-50',
  SILVER: 'from-slate-400 to-slate-200 text-slate-900',
  GOLD: 'from-yellow-500 via-amber-300 to-yellow-600 text-navy-950',
  PLATINUM: 'from-sky-400 to-cyan-200 text-navy-950',
  DIAMOND: 'from-violet-400 via-purple-300 to-indigo-400 text-navy-950',
};

export function CertificateCard({ cert, showDownload = true }: { cert: CertificateRecord; showDownload?: boolean }) {
  const [qrUrl, setQrUrl] = useState<string>('');

  useEffect(() => {
    const verifyUrl = `${window.location.origin}/verify/${encodeURIComponent(cert.certificateId)}`;
    QRCode.toDataURL(verifyUrl, { margin: 1, width: 120, color: { dark: '#0b1533', light: '#ffffff' } })
      .then(setQrUrl)
      .catch(() => {});
  }, [cert.certificateId]);

  return (
    <div className="relative overflow-hidden rounded-2xl border-2 border-brand-gold/80 bg-gradient-to-br from-[#070f26] via-[#0d1c45] to-[#171238] p-6 text-white shadow-2xl">
      <div className="pointer-events-none absolute inset-2 rounded-xl border border-brand-gold/30" />

      {cert.revoked && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-rose-950/50">
          <span className="-rotate-12 rounded-xl border-4 border-rose-500 px-8 py-2 font-display text-4xl font-extrabold tracking-widest text-rose-400">
            REVOKED
          </span>
        </div>
      )}

      <div className="relative z-10 flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-indigo to-brand-purple font-display text-lg font-extrabold shadow-lg">
              TP
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-brand-gold">Typing Pro</p>
              <h3 className="font-display text-lg font-bold tracking-wide">Certificate of Achievement</h3>
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider shadow ${
              TIER_STYLES[cert.tier] || TIER_STYLES.GOLD
            }`}
          >
            <Award className="h-3.5 w-3.5" /> {cert.tier}
          </span>
        </div>

        <div className="border-y border-brand-gold/25 py-4 text-center">
          <p className="text-xs uppercase tracking-widest text-slate-300">Awarded To</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#f8d97c] sm:text-3xl">{cert.fullName}</p>
          <p className="mt-1 text-xs text-slate-300">{cert.title} • Official Skill Assessment</p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Net Speed', value: `${cert.wpm.toFixed(1)} WPM` },
            { label: 'Accuracy', value: `${cert.accuracy.toFixed(1)}%` },
            { label: 'Duration', value: `${cert.durationSeconds}s` },
            { label: 'Issued', value: new Date(cert.issuedAt).toLocaleDateString() },
          ].map((m) => (
            <div key={m.label} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-center">
              <p className="text-[10px] uppercase tracking-wider text-slate-400">{m.label}</p>
              <p className="font-mono text-sm font-bold text-white">{m.value}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-brand-gold">Certificate ID</p>
            <p className="inline-flex items-center gap-1.5 rounded-lg border border-brand-gold/40 bg-navy-950/80 px-3 py-1 font-mono text-xs font-bold">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> {cert.certificateId}
            </p>
            <p className="text-[11px] italic text-slate-400">Authorized Signatory: Akshay Avula</p>
          </div>

          <div className="flex items-center gap-3">
            {qrUrl && (
              <img src={qrUrl} alt={`QR verification for ${cert.certificateId}`} className="h-16 w-16 rounded-lg bg-white p-1" />
            )}
            {showDownload && (
              <a
                href={apiUrl(`/certificates/${encodeURIComponent(cert.certificateId)}/download`)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-gold to-amber-500 px-4 py-2.5 text-xs font-extrabold text-navy-950 shadow-lg transition hover:brightness-110"
              >
                <Download className="h-4 w-4" /> PDF
              </a>
            )}
          </div>
        </div>

        <p className="text-[10px] leading-snug text-slate-400">
          Platform-issued skill assessment by Typing Pro — not an externally accredited qualification.
        </p>
      </div>
    </div>
  );
}
