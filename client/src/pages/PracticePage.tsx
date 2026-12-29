import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  Code2,
  FileText,
  Keyboard,
  Mail,
  Plus,
  Shuffle,
  Sparkles,
  Trash2,
  Type,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../lib/api';
import { Lesson, TypingStats } from '../types';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { TypingEngine, TypingCompletePayload } from '../components/TypingEngine';
import { KeyboardLayoutId } from '../lib/layouts';
import { TYPING_THEMES, WORD_BANKS } from '../lib/wordBanks';

type Tab = 'alphabet' | 'words' | 'sentences' | 'custom';

export function PracticePage() {
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const { keyboardLayout, setKeyboardLayout, typingTheme, setTypingTheme } = useTheme();
  const { showToast } = useToast();

  const initialTab = (params.get('tab') as Tab) || 'alphabet';
  const [tab, setTab] = useState<Tab>(['alphabet', 'words', 'sentences', 'custom'].includes(initialTab) ? initialTab : 'alphabet');
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [customText, setCustomText] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [savedCustoms, setSavedCustoms] = useState<Array<{ id: string; title: string; content: string }>>([]);
  const [dynamicContent, setDynamicContent] = useState<string | null>(null);
  const [dynamicLabel, setDynamicLabel] = useState<string>('');
  const [runKey, setRunKey] = useState(0);
  const [result, setResult] = useState<{ stats: TypingStats; passed?: boolean; xpEarned?: number; newAchievements?: string[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [showKeyboard, setShowKeyboard] = useState(true);
  const [showHands, setShowHands] = useState(true);

  const loadLessons = async () => {
    setLoading(true);
    try {
      const data = await api<{ lessons: Lesson[] }>('/lessons');
      setLessons(data.lessons);
      const lessonParam = params.get('lesson');
      if (lessonParam) {
        const found = data.lessons.find((l) => l.id === lessonParam || l.slug === lessonParam);
        if (found) {
          setActiveLesson(found);
          setTab(found.category === 'ALPHABET' || found.category === 'PUNCTUATION' ? 'alphabet' : found.category === 'WORD' ? 'words' : 'sentences');
          return;
        }
      }
      if (!activeLesson && data.lessons.length > 0) {
        setActiveLesson(data.lessons[0]);
      }
    } catch {
      showToast('Failed to load typing lessons.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLessons();
    if (user) {
      api<{ customTexts: Array<{ id: string; title: string; content: string }> }>('/lessons/custom-texts')
        .then((res) => setSavedCustoms(res.customTexts))
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const filteredLessons = useMemo(() => {
    if (tab === 'alphabet') return lessons.filter((l) => l.category === 'ALPHABET' || l.category === 'PUNCTUATION');
    if (tab === 'words') return lessons.filter((l) => l.category === 'WORD');
    if (tab === 'sentences') return lessons.filter((l) => ['SENTENCE', 'PARAGRAPH', 'CODE', 'EMAIL', 'PUNCTUATION'].includes(l.category));
    return [];
  }, [lessons, tab]);

  const selectTab = (t: Tab) => {
    setTab(t);
    setParams({ tab: t });
    setDynamicContent(null);
    setResult(null);
    setRunKey((k) => k + 1);
    if (t !== 'custom') {
      const pool = lessons.filter((l) =>
        t === 'alphabet'
          ? l.category === 'ALPHABET' || l.category === 'PUNCTUATION'
          : t === 'words'
            ? l.category === 'WORD'
            : ['SENTENCE', 'PARAGRAPH', 'CODE', 'EMAIL'].includes(l.category),
      );
      if (pool[0]) setActiveLesson(pool[0]);
    }
  };

  const generateRandomWords = () => {
    const all = [...WORD_BANKS.easy, ...WORD_BANKS.medium, ...WORD_BANKS.hard];
    const picked = Array.from({ length: 30 }, () => all[Math.floor(Math.random() * all.length)]).join(' ');
    setDynamicContent(picked);
    setDynamicLabel('Random Word Drill (30 words)');
    setResult(null);
    setRunKey((k) => k + 1);
  };

  const loadWeakWords = async () => {
    if (!user) {
      showToast('Log in to generate personalized drills from your mistyped keys.', 'info');
      return;
    }
    try {
      const data = await api<{ content: string; weakKeys: Array<{ key: string; errorCount: number }> }>('/lessons/weak-words');
      setDynamicContent(data.content);
      setDynamicLabel(
        data.weakKeys.length
          ? `Weak-Key Drill: ${data.weakKeys.map((k) => k.key.toUpperCase()).join(', ')}`
          : 'Adaptive Warm-Up Drill',
      );
      setResult(null);
      setRunKey((k) => k + 1);
    } catch {
      showToast('Could not load weak-key drill.', 'error');
    }
  };

  const saveCustomText = async () => {
    if (!user) {
      showToast('Log in to save custom texts to your library.', 'info');
      return;
    }
    if (customTitle.trim().length < 2 || customText.trim().length < 10) {
      showToast('Enter a title and at least 10 characters of text.', 'error');
      return;
    }
    try {
      const res = await api<{ customText: { id: string; title: string; content: string } }>('/lessons/custom-texts', {
        method: 'POST',
        body: JSON.stringify({ title: customTitle, content: customText }),
      });
      setSavedCustoms((prev) => [res.customText, ...prev]);
      setCustomTitle('');
      showToast('Custom text saved!', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const deleteCustom = async (id: string) => {
    try {
      await api(`/lessons/custom-texts/${id}`, { method: 'DELETE' });
      setSavedCustoms((prev) => prev.filter((c) => c.id !== id));
      showToast('Removed custom text.', 'info');
    } catch {
      showToast('Failed to delete custom text.', 'error');
    }
  };

  const handleComplete = async (payload: TypingCompletePayload) => {
    if (dynamicContent || tab === 'custom' || !activeLesson) {
      setResult({ stats: payload.stats });
      return;
    }

    if (!user) {
      setResult({ stats: payload.stats });
      showToast('Sign in to save lesson progress, streaks, and XP!', 'info');
      return;
    }

    try {
      const res = await api<{
        stats: TypingStats;
        passed: boolean;
        xpEarned: number;
        newAchievements: string[];
      }>(`/lessons/${activeLesson.id}/complete`, {
        method: 'POST',
        body: JSON.stringify({
          typedText: payload.typedText,
          durationSeconds: payload.durationSeconds,
          totalErrors: payload.totalErrors,
          timeline: payload.timeline,
        }),
      });
      setResult(res);
      loadLessons();
      if (res.passed) {
        showToast(`Lesson passed! +${res.xpEarned} XP`, 'success');
        res.newAchievements.forEach((a) => showToast(`Achievement Unlocked: ${a}`, 'success'));
      } else {
        showToast('Good attempt! Try again to reach the target WPM and accuracy.', 'info');
      }
    } catch {
      setResult({ stats: payload.stats });
    }
  };

  const activeText = dynamicContent || (tab === 'custom' ? customText.trim() || 'Paste or write your own custom text above, then start practicing here!' : activeLesson?.content || '');

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-navy-900 dark:text-white">Practice Studio</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Structured lessons for Alphabet, Words, Sentences, Paragraphs, Code, Business Emails, and Custom Text.
          </p>
        </div>

        {/* Studio controls */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={keyboardLayout}
            onChange={(e) => setKeyboardLayout(e.target.value as KeyboardLayoutId)}
            className="tm-input !w-auto !py-2 text-xs font-semibold"
            aria-label="Keyboard layout"
          >
            <option value="QWERTY">QWERTY</option>
            <option value="DVORAK">Dvorak</option>
            <option value="COLEMAK">Colemak</option>
            <option value="AZERTY">AZERTY</option>
          </select>

          <select
            value={typingTheme}
            onChange={(e) => setTypingTheme(e.target.value)}
            className="tm-input !w-auto !py-2 text-xs font-semibold"
            aria-label="Typing theme"
          >
            {TYPING_THEMES.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>

          <button onClick={() => setShowKeyboard((v) => !v)} className={`tm-btn-secondary !px-3 !py-2 !text-xs ${showKeyboard ? '!border-brand-purple text-brand-purple' : ''}`}>
            Keyboard {showKeyboard ? 'On' : 'Off'}
          </button>
          {showKeyboard && (
            <button onClick={() => setShowHands((v) => !v)} className={`tm-btn-secondary !px-3 !py-2 !text-xs ${showHands ? '!border-brand-purple text-brand-purple' : ''}`}>
              Hands {showHands ? 'On' : 'Off'}
            </button>
          )}
        </div>
      </div>

      {/* Category Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {[
          { id: 'alphabet' as Tab, label: 'Alphabet & Keys', icon: Keyboard },
          { id: 'words' as Tab, label: 'Word Practice', icon: Type },
          { id: 'sentences' as Tab, label: 'Sentences, Code & Email', icon: FileText },
          { id: 'custom' as Tab, label: 'Custom Text', icon: Plus },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => selectTab(item.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              tab === item.id
                ? 'bg-gradient-to-r from-navy-700 to-brand-purple text-white shadow-md'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-brand-purple/40 dark:border-navy-700 dark:bg-navy-900 dark:text-slate-200'
            }`}
          >
            <item.icon className="h-4 w-4" /> {item.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Sidebar Lessons List */}
        <aside className="space-y-4 lg:col-span-4">
          {tab === 'words' && (
            <div className="tm-card space-y-2 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Smart Word Generators</p>
              <button onClick={generateRandomWords} className="tm-btn-secondary w-full justify-start !py-2 text-xs">
                <Shuffle className="h-4 w-4 text-brand-purple" /> Generate Random Words
              </button>
              <button onClick={loadWeakWords} className="tm-btn-secondary w-full justify-start !py-2 text-xs">
                <AlertTriangle className="h-4 w-4 text-amber-500" /> Practice Mistyped Keys
              </button>
            </div>
          )}

          {tab === 'custom' ? (
            <div className="tm-card space-y-4 p-4">
              <h3 className="font-display text-sm font-bold text-navy-900 dark:text-white">Create Custom Practice</h3>
              <input value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} className="tm-input text-xs" placeholder="Title (e.g., Speech notes)" />
              <textarea
                rows={5}
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                className="tm-input text-xs"
                placeholder="Paste any paragraph, essay, or code snippet to practice..."
              />
              <button onClick={saveCustomText} className="tm-btn-primary w-full !py-2 text-xs">
                <Plus className="h-4 w-4" /> Save to Library
              </button>

              {savedCustoms.length > 0 && (
                <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-navy-800">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Saved Texts</p>
                  {savedCustoms.map((c) => (
                    <div key={c.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-navy-700">
                      <button
                        onClick={() => {
                          setCustomText(c.content);
                          setDynamicContent(null);
                          setRunKey((k) => k + 1);
                        }}
                        className="truncate text-left font-medium text-navy-900 hover:text-brand-purple dark:text-white"
                      >
                        {c.title}
                      </button>
                      <button onClick={() => deleteCustom(c.id)} className="text-slate-400 hover:text-rose-500">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="tm-card max-h-[620px] space-y-1.5 overflow-y-auto p-3">
              {loading ? (
                <p className="p-4 text-center text-sm text-slate-400">Loading lessons...</p>
              ) : (
                filteredLessons.map((lesson) => {
                  const selected = !dynamicContent && activeLesson?.id === lesson.id;
                  return (
                    <button
                      key={lesson.id}
                      onClick={() => {
                        setActiveLesson(lesson);
                        setDynamicContent(null);
                        setResult(null);
                        setRunKey((k) => k + 1);
                      }}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        selected
                          ? 'border-brand-purple bg-brand-purple/10 dark:bg-brand-violet/20'
                          : 'border-transparent hover:bg-slate-50 dark:hover:bg-navy-800/70'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-sm font-semibold text-navy-900 dark:text-white">
                          {lesson.category === 'CODE' && <Code2 className="h-3.5 w-3.5 text-sky-500" />}
                          {lesson.category === 'EMAIL' && <Mail className="h-3.5 w-3.5 text-amber-500" />}
                          {lesson.title}
                        </span>
                        {lesson.progress?.completed && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                        )}
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-semibold dark:bg-navy-800">
                          Lvl {lesson.levelNumber}
                        </span>
                        <span>{lesson.difficulty}</span>
                        <span>Target: {lesson.targetWpm} WPM / {lesson.targetAccuracy}%</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </aside>

        {/* Main Practice Workspace */}
        <section className="space-y-4 lg:col-span-8">
          <div className="tm-card p-5">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="tm-pill bg-brand-purple/10 text-brand-purple dark:bg-brand-violet/20 dark:text-brand-violet">
                  {dynamicContent
                    ? 'Adaptive Drill'
                    : tab === 'custom'
                      ? 'Custom Text'
                      : `${activeLesson?.category || 'Lesson'} · Level ${activeLesson?.levelNumber || 1}`}
                </span>
                <h2 className="mt-2 font-display text-xl font-bold text-navy-900 dark:text-white">
                  {dynamicContent ? dynamicLabel : tab === 'custom' ? 'Your Custom Practice Passage' : activeLesson?.title}
                </h2>
                {!dynamicContent && tab !== 'custom' && activeLesson && (
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{activeLesson.description}</p>
                )}
              </div>
              {!dynamicContent && tab !== 'custom' && activeLesson && (
                <div className="rounded-xl bg-slate-100 px-3 py-2 text-right text-xs dark:bg-navy-800">
                  <p className="text-slate-500">Goal</p>
                  <p className="font-mono font-bold text-navy-900 dark:text-white">
                    {activeLesson.targetWpm} WPM · {activeLesson.targetAccuracy}%
                  </p>
                </div>
              )}
            </div>

            {activeText && (
              <TypingEngine
                key={`${activeLesson?.id || 'dyn'}-${runKey}-${tab}`}
                targetText={activeText}
                showKeyboard={showKeyboard}
                showHands={showHands}
                onComplete={handleComplete}
                onReset={() => {
                  setResult(null);
                  setRunKey((k) => k + 1);
                }}
              />
            )}

            {result && (
              <div className="mt-5 rounded-2xl border border-brand-purple/30 bg-brand-purple/5 p-5 dark:bg-brand-violet/10">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-5">
                    <div>
                      <p className="text-xs text-slate-500">Net WPM</p>
                      <p className="font-mono text-2xl font-bold text-brand-purple dark:text-brand-violet">{result.stats.netWpm}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Gross WPM</p>
                      <p className="font-mono text-xl font-semibold text-navy-900 dark:text-white">{result.stats.grossWpm}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Accuracy</p>
                      <p className="font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">{result.stats.accuracy}%</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">CPM</p>
                      <p className="font-mono text-xl font-semibold text-navy-900 dark:text-white">{result.stats.cpm}</p>
                    </div>
                    {result.xpEarned ? (
                      <div className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                        <Sparkles className="h-3.5 w-3.5" /> +{result.xpEarned} XP
                      </div>
                    ) : null}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => { setResult(null); setRunKey((k) => k + 1); }} className="tm-btn-secondary">
                      Retry
                    </button>
                    {!user && (
                      <Link to="/register" className="tm-btn-primary">Save Progress</Link>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
