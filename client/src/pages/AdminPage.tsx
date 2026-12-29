import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  Gamepad2,
  MessageSquare,
  Plus,
  Settings,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { CertificateRecord, GameConfig, Lesson } from '../types';
import { Modal } from '../components/Modal';

type AdminTab = 'analytics' | 'users' | 'lessons' | 'games' | 'certs' | 'suspicious' | 'feedback' | 'content';

interface AdminUserRow {
  id: string;
  email: string;
  username: string;
  fullName: string;
  role: string;
  suspended: boolean;
  currentLevel: number;
  xp: number;
  _count: { typingResults: number; certificates: number; gameScores: number };
}

interface SuspiciousRow {
  id: string;
  eventType: string;
  severity: string;
  details: string;
  reviewed: boolean;
  createdAt: string;
  user?: { username: string; email: string } | null;
}

interface FeedbackRow {
  id: string;
  name: string;
  email: string;
  category: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

export function AdminPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<AdminTab>('analytics');
  const [analytics, setAnalytics] = useState<Record<string, number> | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [games, setGames] = useState<GameConfig[]>([]);
  const [certs, setCerts] = useState<CertificateRecord[]>([]);
  const [logs, setLogs] = useState<SuspiciousRow[]>([]);
  const [feedbacks, setFeedbacks] = useState<FeedbackRow[]>([]);
  const [announcement, setAnnouncement] = useState('');
  const [lessonModal, setLessonModal] = useState(false);

  const [newLesson, setNewLesson] = useState({
    slug: '',
    title: '',
    category: 'WORD',
    subcategory: 'custom',
    difficulty: 'INTERMEDIATE',
    levelNumber: 3,
    description: '',
    content: '',
    targetWpm: 30,
    targetAccuracy: 92,
  });

  const loadTab = async (t: AdminTab) => {
    try {
      if (t === 'analytics') {
        const res = await api<{ stats: Record<string, number> }>('/admin/analytics');
        setAnalytics(res.stats);
      } else if (t === 'users') {
        const res = await api<{ users: AdminUserRow[] }>('/admin/users');
        setUsers(res.users);
      } else if (t === 'lessons') {
        const res = await api<{ lessons: Lesson[] }>('/admin/lessons');
        setLessons(res.lessons);
      } else if (t === 'games') {
        const res = await api<{ games: GameConfig[] }>('/admin/games');
        setGames(res.games);
      } else if (t === 'certs') {
        const res = await api<{ certificates: CertificateRecord[] }>('/admin/certificates');
        setCerts(res.certificates);
      } else if (t === 'suspicious') {
        const res = await api<{ logs: SuspiciousRow[] }>('/admin/suspicious');
        setLogs(res.logs);
      } else if (t === 'feedback') {
        const res = await api<{ feedbacks: FeedbackRow[] }>('/admin/feedback');
        setFeedbacks(res.feedbacks);
      } else if (t === 'content') {
        const res = await api<{ settings: Array<{ key: string; valueJson: string }> }>('/admin/settings');
        const ann = res.settings.find((s) => s.key === 'announcement');
        if (ann) {
          const parsed = JSON.parse(ann.valueJson);
          setAnnouncement(parsed.text || '');
        }
      }
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  useEffect(() => {
    loadTab(tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const toggleSuspend = async (u: AdminUserRow) => {
    await api(`/admin/users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ suspended: !u.suspended }) });
    showToast(`User ${u.suspended ? 'restored' : 'suspended'}.`, 'success');
    loadTab('users');
  };

  const toggleRole = async (u: AdminUserRow) => {
    const nextRole = u.role === 'ADMIN' ? 'USER' : 'ADMIN';
    await api(`/admin/users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ role: nextRole }) });
    showToast(`Role updated to ${nextRole}.`, 'success');
    loadTab('users');
  };

  const createLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/admin/lessons', { method: 'POST', body: JSON.stringify(newLesson) });
      showToast('Lesson created!', 'success');
      setLessonModal(false);
      loadTab('lessons');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const deleteLesson = async (id: string) => {
    await api(`/admin/lessons/${id}`, { method: 'DELETE' });
    showToast('Lesson removed.', 'info');
    loadTab('lessons');
  };

  const toggleGame = async (g: GameConfig) => {
    await api(`/admin/games/${g.id}`, { method: 'PATCH', body: JSON.stringify({ isActive: !g.isActive }) });
    showToast(`${g.name} ${g.isActive ? 'disabled' : 'enabled'}.`, 'success');
    loadTab('games');
  };

  const toggleRevokeCert = async (c: CertificateRecord) => {
    await api(`/admin/certificates/${c.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ revoked: !c.revoked, revokedReason: c.revoked ? null : 'Revoked during admin audit.' }),
    });
    showToast(`Certificate ${c.revoked ? 'reinstated' : 'revoked'}.`, 'success');
    loadTab('certs');
  };

  const markReviewed = async (id: string) => {
    await api(`/admin/suspicious/${id}`, { method: 'PATCH', body: JSON.stringify({ reviewed: true, resolution: 'Reviewed by admin' }) });
    showToast('Flag marked reviewed.', 'success');
    loadTab('suspicious');
  };

  const updateFeedbackStatus = async (id: string, status: string) => {
    await api(`/admin/feedback/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    showToast(`Feedback marked ${status}.`, 'success');
    loadTab('feedback');
  };

  const saveAnnouncement = async () => {
    await api('/admin/settings/announcement', {
      method: 'PUT',
      body: JSON.stringify({ value: { enabled: Boolean(announcement.trim()), text: announcement } }),
    });
    showToast('Site announcement updated!', 'success');
  };

  const TABS: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'lessons', label: 'Lessons', icon: BookOpen },
    { id: 'games', label: 'Games', icon: Gamepad2 },
    { id: 'certs', label: 'Certificates', icon: Award },
    { id: 'suspicious', label: 'Anti-Cheat Logs', icon: AlertTriangle },
    { id: 'feedback', label: 'Feedback', icon: MessageSquare },
    { id: 'content', label: 'Site Content', icon: Settings },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-navy-800 to-brand-purple text-white shadow">
          <Shield className="h-6 w-6" />
        </div>
        <div>
          <h1 className="font-display text-3xl font-bold text-navy-900 dark:text-white">Admin Control Center</h1>
          <p className="text-sm text-slate-500">Manage users, lessons, games, certificates, anti-cheating reviews, and content.</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              tab === t.id
                ? 'bg-gradient-to-r from-navy-800 to-brand-purple text-white shadow'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-purple/40 dark:border-navy-700 dark:bg-navy-900 dark:text-slate-300'
            }`}
          >
            <t.icon className="h-3.5 w-3.5" /> {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'analytics' && analytics && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            { label: 'Registered Users', val: analytics.totalUsers },
            { label: 'Recorded Typing Tests', val: analytics.totalTests },
            { label: 'Active Lessons', val: analytics.totalLessons },
            { label: 'Game Rounds Played', val: analytics.totalGames },
            { label: 'Issued Certificates', val: analytics.totalCerts },
            { label: 'Revoked Certificates', val: analytics.revokedCerts },
            { label: 'Open Feedback', val: analytics.openFeedback },
            { label: 'Pending Anti-Cheat Flags', val: analytics.flaggedLogs },
            { label: 'Platform Avg WPM', val: analytics.avgWpm },
            { label: 'Platform Avg Accuracy', val: `${analytics.avgAccuracy}%` },
            { label: 'Highest Verified WPM', val: analytics.maxWpm },
          ].map((k) => (
            <div key={k.label} className="tm-card p-5">
              <p className="text-xs font-medium text-slate-500">{k.label}</p>
              <p className="mt-2 font-mono text-2xl font-extrabold text-navy-900 dark:text-white">{k.val}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'users' && (
        <div className="tm-card overflow-x-auto p-5">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 uppercase text-slate-500 dark:border-navy-700">
              <tr>
                <th className="py-2 pr-3">User</th>
                <th className="py-2 pr-3">Role</th>
                <th className="py-2 pr-3">Activity</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-3">
                    <p className="font-bold text-navy-900 dark:text-white">{u.fullName} (@{u.username})</p>
                    <p className="text-slate-500">{u.email}</p>
                  </td>
                  <td className="py-3 pr-3 font-semibold">{u.role}</td>
                  <td className="py-3 pr-3 font-mono text-slate-500">{u._count.typingResults} tests · {u._count.certificates} certs</td>
                  <td className="py-3 pr-3">
                    <span className={`tm-pill ${u.suspended ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                      {u.suspended ? 'Suspended' : 'Active'}
                    </span>
                  </td>
                  <td className="flex gap-2 py-3">
                    <button onClick={() => toggleRole(u)} className="tm-btn-secondary !px-2.5 !py-1 text-[11px]">Toggle Role</button>
                    <button onClick={() => toggleSuspend(u)} className="tm-btn-secondary !px-2.5 !py-1 text-[11px]">
                      {u.suspended ? 'Restore' : 'Suspend'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'lessons' && (
        <div className="tm-card space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold">Manage Lessons ({lessons.length})</h3>
            <button onClick={() => setLessonModal(true)} className="tm-btn-primary !py-2 text-xs">
              <Plus className="h-4 w-4" /> Add Lesson
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 uppercase text-slate-500 dark:border-navy-700">
                <tr>
                  <th className="py-2 pr-3">Title</th>
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Lvl</th>
                  <th className="py-2 pr-3">Target</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                {lessons.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2.5 pr-3 font-semibold">{l.title}</td>
                    <td className="py-2.5 pr-3">{l.category}</td>
                    <td className="py-2.5 pr-3 font-mono">{l.levelNumber}</td>
                    <td className="py-2.5 pr-3 font-mono">{l.targetWpm} WPM / {l.targetAccuracy}%</td>
                    <td className="py-2.5">
                      <button onClick={() => deleteLesson(l.id)} className="text-rose-500 hover:underline">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'games' && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {games.map((g) => (
            <div key={g.id} className="tm-card flex flex-col justify-between gap-4 p-5">
              <div>
                <h3 className="font-display text-base font-bold">{g.name}</h3>
                <p className="mt-1 text-xs text-slate-500">{g.description}</p>
              </div>
              <button onClick={() => toggleGame(g)} className={g.isActive ? 'tm-btn-secondary !py-2 text-xs' : 'tm-btn-primary !py-2 text-xs'}>
                {g.isActive ? 'Active — Click to Disable' : 'Disabled — Click to Enable'}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'certs' && (
        <div className="tm-card overflow-x-auto p-5">
          {certs.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No certificates issued yet.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 uppercase text-slate-500 dark:border-navy-700">
                <tr>
                  <th className="py-2 pr-3">Cert ID</th>
                  <th className="py-2 pr-3">Candidate</th>
                  <th className="py-2 pr-3">Tier</th>
                  <th className="py-2 pr-3">Score</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                {certs.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 pr-3 font-mono font-bold">{c.certificateId}</td>
                    <td className="py-2.5 pr-3">{c.fullName}</td>
                    <td className="py-2.5 pr-3">{c.tier}</td>
                    <td className="py-2.5 pr-3 font-mono">{c.wpm} WPM / {c.accuracy}%</td>
                    <td className="py-2.5 pr-3">
                      <span className={`tm-pill ${c.revoked ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {c.revoked ? 'Revoked' : 'Valid'}
                      </span>
                    </td>
                    <td className="py-2.5">
                      <button onClick={() => toggleRevokeCert(c)} className="tm-btn-secondary !px-2.5 !py-1 text-[11px]">
                        {c.revoked ? 'Reinstate' : 'Revoke'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'suspicious' && (
        <div className="tm-card space-y-3 p-5">
          {logs.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">Clean slate — no suspicious activities logged.</p>
          ) : (
            logs.map((l) => (
              <div key={l.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 text-xs dark:border-navy-700">
                <div>
                  <span className={`mr-2 rounded-md px-2 py-0.5 font-bold ${l.severity === 'HIGH' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'}`}>
                    {l.severity} · {l.eventType}
                  </span>
                  <span className="text-slate-400">{new Date(l.createdAt).toLocaleString()}</span>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">{l.details}</p>
                </div>
                {l.reviewed ? (
                  <span className="font-semibold text-emerald-600">Reviewed</span>
                ) : (
                  <button onClick={() => markReviewed(l.id)} className="tm-btn-secondary !py-1.5 text-xs">Mark Reviewed</button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'feedback' && (
        <div className="tm-card space-y-3 p-5">
          {feedbacks.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No feedback submissions yet.</p>
          ) : (
            feedbacks.map((f) => (
              <div key={f.id} className="rounded-xl border border-slate-200 p-4 text-xs dark:border-navy-700">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-navy-900 dark:text-white">{f.subject}</span>
                    <span className="ml-2 text-slate-400">by {f.name} ({f.email})</span>
                  </div>
                  <select
                    value={f.status}
                    onChange={(e) => updateFeedbackStatus(f.id, e.target.value)}
                    className="rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-navy-700 dark:bg-navy-950"
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="REVIEWED">REVIEWED</option>
                    <option value="RESOLVED">RESOLVED</option>
                  </select>
                </div>
                <p className="mt-2 text-slate-600 dark:text-slate-300">{f.message}</p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'content' && (
        <div className="tm-card max-w-2xl space-y-4 p-6">
          <h3 className="font-display text-lg font-bold">Site Announcement Banner</h3>
          <textarea rows={3} value={announcement} onChange={(e) => setAnnouncement(e.target.value)} className="tm-input" />
          <button onClick={saveAnnouncement} className="tm-btn-primary">Save Content</button>
        </div>
      )}

      <Modal open={lessonModal} onClose={() => setLessonModal(false)} title="Create New Lesson">
        <form onSubmit={createLesson} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="slug-lowercase-dashes" value={newLesson.slug} onChange={(e) => setNewLesson({ ...newLesson, slug: e.target.value })} className="tm-input" />
            <input required placeholder="Title" value={newLesson.title} onChange={(e) => setNewLesson({ ...newLesson, title: e.target.value })} className="tm-input" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <select value={newLesson.category} onChange={(e) => setNewLesson({ ...newLesson, category: e.target.value })} className="tm-input">
              {['ALPHABET', 'WORD', 'SENTENCE', 'PARAGRAPH', 'CODE', 'EMAIL', 'PUNCTUATION'].map((c) => <option key={c}>{c}</option>)}
            </select>
            <select value={newLesson.difficulty} onChange={(e) => setNewLesson({ ...newLesson, difficulty: e.target.value })} className="tm-input">
              {['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'PROFESSIONAL'].map((d) => <option key={d}>{d}</option>)}
            </select>
            <input type="number" min={1} max={10} value={newLesson.levelNumber} onChange={(e) => setNewLesson({ ...newLesson, levelNumber: Number(e.target.value) })} className="tm-input" />
          </div>
          <input required placeholder="Description" value={newLesson.description} onChange={(e) => setNewLesson({ ...newLesson, description: e.target.value })} className="tm-input" />
          <textarea required rows={4} placeholder="Typing content..." value={newLesson.content} onChange={(e) => setNewLesson({ ...newLesson, content: e.target.value })} className="tm-input" />
          <div className="grid grid-cols-2 gap-3">
            <input type="number" placeholder="Target WPM" value={newLesson.targetWpm} onChange={(e) => setNewLesson({ ...newLesson, targetWpm: Number(e.target.value) })} className="tm-input" />
            <input type="number" placeholder="Target Acc %" value={newLesson.targetAccuracy} onChange={(e) => setNewLesson({ ...newLesson, targetAccuracy: Number(e.target.value) })} className="tm-input" />
          </div>
          <button type="submit" className="tm-btn-primary w-full">Create Lesson</button>
        </form>
      </Modal>
    </div>
  );
}
