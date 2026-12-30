import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Code2,
  Copy,
  Eye,
  EyeOff,
  Flame,
  GraduationCap,
  HelpCircle,
  Layers,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  Sparkles,
  Target,
  Terminal,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';

const GAP_BADGE = {
  missing: {
    label: 'Missing Gap',
    cls: 'bg-rose-50 text-rose-700 border-rose-200',
    bar: 'bg-rose-500',
  },
  weak: {
    label: 'Needs Strengthening',
    cls: 'bg-amber-50 text-amber-700 border-amber-200',
    bar: 'bg-amber-500',
  },
  matched: {
    label: 'Career Matched',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    bar: 'bg-emerald-500',
  },
  elective: {
    label: 'Core Skill Library',
    cls: 'bg-slate-100 text-slate-600 border-slate-200',
    bar: 'bg-indigo-500',
  },
};

function findCourseMatch(courses, skillParam) {
  if (!skillParam || !Array.isArray(courses) || courses.length === 0) return null;
  const q = skillParam.trim().toLowerCase();
  return (
    courses.find((c) => c.skill.toLowerCase() === q) ||
    courses.find((c) => c.id.toLowerCase() === q) ||
    courses.find((c) => c.skill.toLowerCase().includes(q) || q.includes(c.skill.toLowerCase())) ||
    null
  );
}

export default function LearnSkillsPage() {
  const { studentState, applySyncedState, showToast } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const courses = studentState?.courses || [];
  const career = studentState?.career;
  const readiness = studentState?.readiness;

  const [filterMode, setFilterMode] = useState('gaps'); // 'gaps' | 'career' | 'all'
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [searchText, setSearchText] = useState('');

  const [activeCourseId, setActiveCourseId] = useState(null);
  const [activeModuleIdx, setActiveModuleIdx] = useState(0);
  const [labDrafts, setLabDrafts] = useState({});
  const [showSolution, setShowSolution] = useState(false);
  const [checkpointSelections, setCheckpointSelections] = useState({});
  const [copiedModId, setCopiedModId] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [completingModId, setCompletingModId] = useState('');

  // Sync deep link `?skill=...`
  const skillQuery = searchParams.get('skill');
  useEffect(() => {
    if (!skillQuery || courses.length === 0) return;
    const match = findCourseMatch(courses, skillQuery);
    if (match) {
      setActiveCourseId(match.id);
      const firstIncomplete = match.modules.findIndex((m) => !m.completed);
      setActiveModuleIdx(firstIncomplete >= 0 ? firstIncomplete : 0);
      setShowSolution(false);
    }
  }, [skillQuery, courses.length]);

  const activeCourse = useMemo(
    () => courses.find((c) => c.id === activeCourseId) || null,
    [courses, activeCourseId]
  );

  const activeModule = activeCourse?.modules?.[activeModuleIdx] || null;

  useEffect(() => {
    if (!activeModule) return;
    setLabDrafts((prev) => {
      if (prev[activeModule.id] !== undefined) return prev;
      return { ...prev, [activeModule.id]: activeModule.labNotes || '' };
    });
    setShowSolution(false);
  }, [activeModule?.id]);

  // Stats for Skillboard header
  const totalCourses = courses.length;
  const totalModulesAll = useMemo(
    () => courses.reduce((sum, c) => sum + (c.totalModules || 0), 0),
    [courses]
  );
  const completedModulesAll = useMemo(
    () => courses.reduce((sum, c) => sum + (c.completedCount || 0), 0),
    [courses]
  );
  const careerCourses = useMemo(
    () => courses.filter((c) => c.isCareerRequired),
    [courses]
  );
  const gapCourses = useMemo(
    () => courses.filter((c) => c.gapStatus === 'missing' || c.gapStatus === 'weak'),
    [courses]
  );
  const completedCoursesCount = useMemo(
    () => courses.filter((c) => c.progressPercent === 100).length,
    [courses]
  );

  const categories = useMemo(() => {
    const cats = Array.from(new Set(courses.map((c) => c.category)));
    return ['All', ...cats];
  }, [courses]);

  const filteredCourses = useMemo(() => {
    let base = courses;
    if (filterMode === 'gaps') {
      base = gapCourses.length > 0 ? gapCourses : careerCourses;
    } else if (filterMode === 'career') {
      base = careerCourses;
    }

    if (categoryFilter !== 'All') {
      base = base.filter((c) => c.category === categoryFilter);
    }

    const q = searchText.trim().toLowerCase();
    if (q) {
      base = base.filter(
        (c) =>
          c.skill.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q) ||
          c.tagline.toLowerCase().includes(q) ||
          c.modules.some((m) => m.title.toLowerCase().includes(q))
      );
    }

    return base;
  }, [courses, gapCourses, careerCourses, filterMode, categoryFilter, searchText]);

  const openCourse = (course) => {
    setActiveCourseId(course.id);
    const firstIncomplete = course.modules.findIndex((m) => !m.completed);
    setActiveModuleIdx(firstIncomplete >= 0 ? firstIncomplete : 0);
    setShowSolution(false);
    setSearchParams({ skill: course.skill });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeCourse = () => {
    setActiveCourseId(null);
    setSearchParams({});
  };

  const handleCopyCode = async (moduleObj) => {
    try {
      await navigator.clipboard?.writeText(moduleObj.codeSnippet || '');
      setCopiedModId(moduleObj.id);
      setTimeout(() => setCopiedModId(''), 1800);
    } catch {
      showToast('Copy failed — select and copy code manually.', 'info');
    }
  };

  const handleSaveNotes = async () => {
    if (!activeModule) return;
    setSavingNotes(true);
    try {
      const res = await apiRequest(`/api/learn/modules/${activeModule.id}/notes`, {
        method: 'PUT',
        body: { labNotes: labDrafts[activeModule.id] ?? '' },
      });
      applySyncedState(res);
      showToast('Practice lab scratchpad saved!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleToggleModuleComplete = async (modObj, targetState) => {
    setCompletingModId(modObj.id);
    try {
      const res = await apiRequest(`/api/learn/modules/${modObj.id}/complete`, {
        method: 'POST',
        body: {
          completed: targetState,
          labNotes: labDrafts[modObj.id] ?? modObj.labNotes ?? '',
        },
      });
      applySyncedState(res);
      showToast(res.message);

      if (
        targetState &&
        activeCourse &&
        activeModule?.id === modObj.id &&
        activeModuleIdx < activeCourse.modules.length - 1
      ) {
        setActiveModuleIdx((i) => i + 1);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCompletingModId('');
    }
  };

  // ======================== COURSE PLAYER VIEW ========================
  if (activeCourse && activeModule) {
    const gapBadge = GAP_BADGE[activeCourse.gapStatus] || GAP_BADGE.elective;
    const selectedChoice = checkpointSelections[activeModule.id];
    const hasAnswered = selectedChoice !== undefined;
    const isCorrect = hasAnswered && selectedChoice === activeModule.checkpoint?.correctIndex;
    const labText = labDrafts[activeModule.id] ?? activeModule.labNotes ?? '';

    return (
      <div className="space-y-6">
        {/* Top Course Navigation Header */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={closeCourse}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Skill Catalog
              </button>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl font-extrabold text-slate-900">
                  {activeCourse.skill}
                </h1>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${gapBadge.cls}`}>
                  {gapBadge.label}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                  {activeCourse.level}
                </span>
                {activeCourse.verified && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-600">{activeCourse.tagline}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="px-3.5 py-2 rounded-xl bg-indigo-50/70 border border-indigo-100 text-right">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-indigo-500">
                  Course Progress
                </div>
                <div className="text-sm font-bold text-indigo-900 tabular-nums">
                  {activeCourse.completedCount} / {activeCourse.totalModules} Modules ({activeCourse.progressPercent}%)
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/quiz?skill=${encodeURIComponent(activeCourse.skill)}`)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white text-xs font-semibold shadow-depth-btn hover:-translate-y-px active:translate-y-px transition-all cursor-pointer"
              >
                <ClipboardCheck className="w-4 h-4" />
                Verify with Quiz
              </button>
            </div>
          </div>
        </div>

        {/* Cisco Skills for All–inspired Split Syllabus + Interactive Lesson Canvas */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Syllabus Rail */}
          <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-6">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-sm uppercase tracking-wider text-slate-500">
                  Course Syllabus
                </h2>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                  <Clock className="w-3.5 h-3.5" />
                  {activeCourse.estimatedMinutes} min
                </span>
              </div>

              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-600 to-violet-600 rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(4, activeCourse.progressPercent)}%` }}
                />
              </div>

              <div className="space-y-2">
                {activeCourse.modules.map((mod, idx) => {
                  const isActive = idx === activeModuleIdx;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => {
                        setActiveModuleIdx(idx);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                        isActive
                          ? 'bg-indigo-50/70 border-indigo-300 shadow-xs'
                          : 'bg-slate-50/50 border-slate-200/70 hover:bg-slate-50'
                      }`}
                    >
                      <div className="mt-0.5 shrink-0">
                        {mod.completed ? (
                          <span className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                            <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                          </span>
                        ) : (
                          <span
                            className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center border ${
                              isActive
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-white text-slate-600 border-slate-300'
                            }`}
                          >
                            {idx + 1}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div
                          className={`text-sm font-semibold leading-snug ${
                            isActive ? 'text-indigo-950' : 'text-slate-800'
                          }`}
                        >
                          {mod.title}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500">
                          <span>{mod.durationMinutes} min</span>
                          <span>•</span>
                          <span className={mod.completed ? 'text-emerald-600 font-semibold' : ''}>
                            {mod.completed ? 'Completed' : 'Interactive Lab + Check'}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Synced Skill Proficiency Impact Box */}
            <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-5 shadow-[0_14px_30px_-10px_rgba(30,27,75,0.55),inset_0_1px_0_rgba(255,255,255,0.16)] border border-indigo-500/20 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-300">
                <Sparkles className="w-4 h-4" />
                Live Skillboard Sync
              </div>
              {activeCourse.isCareerRequired ? (
                <>
                  <div className="flex items-end justify-between">
                    <div>
                      <div className="text-xs text-slate-300">Current Proficiency</div>
                      <div className="font-display text-2xl font-extrabold tabular-nums">
                        {activeCourse.currentScore ?? 0}%
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-slate-300">Target ({career?.title})</div>
                      <div className="font-display text-lg font-bold text-indigo-300 tabular-nums">
                        {activeCourse.targetProficiency}%
                      </div>
                    </div>
                  </div>
                  <div className="w-full h-2 bg-white/15 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-400 to-indigo-400 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, activeCourse.currentScore ?? 0)}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Completing each built-in module adds <span className="font-semibold text-white">+9 skill points</span> directly to your synchronized Skill Nova profile &amp; Career Readiness score.
                  </p>
                </>
              ) : (
                <p className="text-xs text-slate-300 leading-relaxed">
                  Elective library track — completing modules adds <span className="font-semibold text-white">{activeCourse.skill}</span> directly into your verified Skill Nova profile.
                </p>
              )}
            </div>
          </aside>

          {/* Right Interactive Lesson Canvas */}
          <div className="lg:col-span-8 space-y-6">
            {/* Module Header & Key Concepts */}
            <section className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                    Lesson {activeModuleIdx + 1} of {activeCourse.modules.length} • {activeModule.durationMinutes} min
                  </div>
                  <h2 className="mt-1 font-display text-xl font-extrabold text-slate-900">
                    {activeModule.title}
                  </h2>
                </div>
                {activeModule.completed && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-4 h-4" /> Module Completed
                  </span>
                )}
              </div>

              <p className="text-slate-700 text-sm leading-relaxed bg-slate-50 rounded-xl p-4 border border-slate-200/70">
                {activeModule.summary}
              </p>

              <div className="space-y-2.5">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-600" />
                  Core Concepts to Master
                </h3>
                <ul className="space-y-2.5">
                  {activeModule.concepts.map((concept, cIdx) => (
                    <li
                      key={cIdx}
                      className="flex items-start gap-3 p-3 rounded-xl bg-white border border-slate-200/80 text-sm text-slate-700"
                    >
                      <span className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-600 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {cIdx + 1}
                      </span>
                      <span className="leading-relaxed">{concept}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* Interactive Code / Pattern Walkthrough */}
            <section className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-indigo-600" />
                  Code &amp; Pattern Walkthrough: <span className="text-indigo-700">{activeModule.codeTitle}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => handleCopyCode(activeModule)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                >
                  {copiedModId === activeModule.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy Snippet
                    </>
                  )}
                </button>
              </div>

              <pre className="bg-slate-950 text-slate-100 rounded-xl p-4 text-xs sm:text-[13px] font-mono overflow-x-auto leading-relaxed border border-slate-800 shadow-[inset_0_2px_10px_rgba(0,0,0,0.45)]">
                <code>{activeModule.codeSnippet}</code>
              </pre>

              {/* Cisco-style Do & Avoid Practice Tips */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                    <Lightbulb className="w-4 h-4" />
                    Industry Best Practice (Do)
                  </div>
                  <p className="text-xs sm:text-sm text-emerald-950 leading-relaxed">{activeModule.doTip}</p>
                </div>
                <div className="p-4 rounded-xl bg-rose-50/70 border border-rose-200/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-700">
                    <ShieldAlert className="w-4 h-4" />
                    Common Pitfall (Avoid)
                  </div>
                  <p className="text-xs sm:text-sm text-rose-950 leading-relaxed">{activeModule.avoidTip}</p>
                </div>
              </div>
            </section>

            {/* Hands-On Guided Lab */}
            <section className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-indigo-600" />
                  Hands-On Mini Lab
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSolution((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200/70 transition cursor-pointer"
                  >
                    {showSolution ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {showSolution ? 'Hide Reference Solution' : 'Reveal Reference Solution'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveNotes}
                    disabled={savingNotes}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60 transition cursor-pointer"
                  >
                    {savingNotes ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    Save Lab Work
                  </button>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-100 text-sm text-indigo-950 font-medium">
                {activeModule.labPrompt}
              </div>

              <textarea
                rows={5}
                value={labText}
                onChange={(e) =>
                  setLabDrafts((prev) => ({ ...prev, [activeModule.id]: e.target.value }))
                }
                placeholder="Write your code, query, schema, or design solution directly here — it auto-saves with your progress..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 focus:bg-white px-4 py-3 text-xs sm:text-sm font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition"
              />

              {showSolution && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                      Reference Solution
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setLabDrafts((prev) => ({
                          ...prev,
                          [activeModule.id]: activeModule.labSolution,
                        }))
                      }
                      className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                    >
                      Try in Scratchpad
                    </button>
                  </div>
                  <pre className="bg-slate-900 text-emerald-100 rounded-lg p-3.5 text-xs font-mono overflow-x-auto leading-relaxed">
                    <code>{activeModule.labSolution}</code>
                  </pre>
                </div>
              )}
            </section>

            {/* Quick Interactive Checkpoint MCQ */}
            {activeModule.checkpoint && (
              <section className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-violet-600" />
                    Module Knowledge Check
                  </h3>
                  {hasAnswered && (
                    <button
                      type="button"
                      onClick={() =>
                        setCheckpointSelections((prev) => {
                          const copy = { ...prev };
                          delete copy[activeModule.id];
                          return copy;
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset Check
                    </button>
                  )}
                </div>

                <p className="text-sm font-semibold text-slate-800">
                  {activeModule.checkpoint.question}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeModule.checkpoint.options.map((opt, oIdx) => {
                    const picked = selectedChoice === oIdx;
                    const rightOpt = oIdx === activeModule.checkpoint.correctIndex;
                    let cls =
                      'bg-slate-50 border-slate-200 text-slate-700 hover:bg-indigo-50/50 hover:border-indigo-300';
                    if (hasAnswered) {
                      if (rightOpt) {
                        cls = 'bg-emerald-50 border-emerald-400 text-emerald-900 font-semibold';
                      } else if (picked) {
                        cls = 'bg-rose-50 border-rose-300 text-rose-800';
                      } else {
                        cls = 'bg-slate-50 border-slate-200 text-slate-400';
                      }
                    }

                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() =>
                          setCheckpointSelections((prev) => ({
                            ...prev,
                            [activeModule.id]: oIdx,
                          }))
                        }
                        className={`p-3.5 rounded-xl border text-left text-xs sm:text-sm transition flex items-start gap-2.5 cursor-pointer ${cls}`}
                      >
                        <span className="w-5 h-5 rounded-md bg-white border border-current/25 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {String.fromCharCode(65 + oIdx)}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {hasAnswered && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs sm:text-sm leading-relaxed ${
                      isCorrect
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-amber-50 border-amber-200 text-amber-900'
                    }`}
                  >
                    <span className="font-bold">
                      {isCorrect ? 'Correct! ' : 'Good attempt — '}
                    </span>
                    {activeModule.checkpoint.explanation}
                  </div>
                )}
              </section>
            )}

            {/* Module Footer Navigation + Sync Complete Action */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activeModuleIdx === 0}
                  onClick={() => {
                    setActiveModuleIdx((i) => Math.max(0, i - 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Previous
                </button>
                {activeModuleIdx < activeCourse.modules.length - 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveModuleIdx((i) => i + 1);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Next <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={completingModId === activeModule.id}
                  onClick={() => handleToggleModuleComplete(activeModule, !activeModule.completed)}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                    activeModule.completed
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-300 shadow-xs hover:bg-emerald-100'
                      : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white shadow-depth-btn hover:-translate-y-px active:translate-y-px'
                  }`}
                >
                  {completingModId === activeModule.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  {activeModule.completed
                    ? 'Completed (Click to Unmark)'
                    : activeModuleIdx < activeCourse.modules.length - 1
                      ? 'Complete Module (+9 Skill) & Next →'
                      : 'Finish Course & Boost Skill (+9)'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ======================== SKILLBOARD CATALOG VIEW ========================
  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-700 text-white p-6 sm:p-7 shadow-[0_16px_34px_-12px_rgba(79,70,229,0.5),inset_0_1px_0_rgba(255,255,255,0.28)]">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-xs font-semibold">
              <GraduationCap className="w-4 h-4" />
              Cisco-Style Interactive Courses • Skillboard Mastery Sync
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              Learn Every Skill Inside Skill Nova
            </h1>
            <p className="text-sm sm:text-base text-blue-100 leading-relaxed">
              Structured 3-module courses with code walkthroughs, Do/Avoid tips, practice labs, and instant knowledge checks — completing lessons boosts your synchronized skill score right here.
            </p>
          </div>

          {/* 3 Compact Skillboard Summary Cards */}
          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="bg-white/12 backdrop-blur-xs border border-white/15 rounded-xl p-3.5 text-center">
              <div className="text-2xl font-display font-extrabold tabular-nums">
                {completedModulesAll}/{totalModulesAll}
              </div>
              <div className="text-[11px] text-blue-100 font-medium mt-0.5">Modules Done</div>
            </div>
            <div className="bg-white/12 backdrop-blur-xs border border-white/15 rounded-xl p-3.5 text-center">
              <div className="text-2xl font-display font-extrabold tabular-nums">
                {gapCourses.length}
              </div>
              <div className="text-[11px] text-blue-100 font-medium mt-0.5">Priority Gaps</div>
            </div>
            <div className="bg-white/12 backdrop-blur-xs border border-white/15 rounded-xl p-3.5 text-center">
              <div className="text-2xl font-display font-extrabold tabular-nums">
                {readiness?.overallScore ?? 0}%
              </div>
              <div className="text-[11px] text-blue-100 font-medium mt-0.5">Readiness</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          {/* Primary Scope Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setFilterMode('gaps');
                setCategoryFilter('All');
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                filterMode === 'gaps'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              Priority Skill Gaps ({gapCourses.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setFilterMode('career');
                setCategoryFilter('All');
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                filterMode === 'career'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              {career?.title || 'Career'} Track ({careerCourses.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Full Library ({totalCourses})
            </button>
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search skills, SQL, React, ML..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-400"
            />
          </div>
        </div>

        {/* Category Pills */}
        {filterMode === 'all' && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/60'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Empty State */}
      {filteredCourses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <Award className="w-10 h-10 text-indigo-400 mx-auto" />
          <h3 className="font-display font-bold text-lg text-slate-900">
            No matching skill courses found
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Try clearing your search or switching to the Full Library tab to browse all {totalCourses} built-in interactive skill courses.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchText('');
              setCategoryFilter('All');
              setFilterMode('all');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
          >
            Browse Full Library
          </button>
        </div>
      ) : (
        /* Skillboard Card Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredCourses.map((course) => {
            const badge = GAP_BADGE[course.gapStatus] || GAP_BADGE.elective;
            const started = course.completedCount > 0;
            const finished = course.progressPercent === 100;

            return (
              <div
                key={course.id}
                className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-[0_16px_32px_-10px_rgba(30,41,59,0.14),inset_0_1px_0_rgba(255,255,255,0.95)] hover:-translate-y-1 hover:border-indigo-300/80 transition-all duration-200 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {course.category}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display font-extrabold text-lg text-slate-900">
                        {course.skill}
                      </h3>
                      {finished && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                          <CheckCircle2 className="w-4 h-4" />
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                      <span>{course.level}</span>
                      <span>•</span>
                      <span>{course.estimatedMinutes} min</span>
                      <span>•</span>
                      <span>{course.totalModules} modules</span>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
                    {course.tagline}
                  </p>

                  {/* Skillboard Dual Mastery & Course Progress Bars */}
                  <div className="space-y-2 pt-1">
                    {course.isCareerRequired && (
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 font-medium">
                          Your Skill: <span className="font-bold text-slate-800">{course.currentScore ?? 0}%</span>
                        </span>
                        <span className="text-slate-500">
                          Target: <span className="font-semibold text-indigo-600">{course.targetProficiency}%</span>
                        </span>
                      </div>
                    )}

                    {/* 3-Module Segmented Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                        <span>Course Progress</span>
                        <span className="tabular-nums text-indigo-700">
                          {course.completedCount}/{course.totalModules} modules ({course.progressPercent}%)
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {course.modules.map((m) => (
                          <div
                            key={m.id}
                            title={m.title}
                            className={`h-2 rounded-full transition-colors ${
                              m.completed ? 'bg-gradient-to-r from-blue-600 to-violet-600' : 'bg-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openCourse(course)}
                  className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    finished
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                      : started
                        ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs'
                        : 'bg-slate-900 text-white hover:bg-indigo-700'
                  }`}
                >
                  {finished ? (
                    <>
                      Review Course
                      <ChevronRight className="w-4 h-4" />
                    </>
                  ) : started ? (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Continue Module {Math.min(course.totalModules, course.completedCount + 1)}
                    </>
                  ) : (
                    <>
                      <BookOpen className="w-3.5 h-3.5" />
                      Start Course Inside Skill Nova
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {completedCoursesCount > 0 && (
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3 text-sm text-emerald-900">
            <Award className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>
              You have completed <span className="font-bold">{completedCoursesCount}</span> built-in course(s)! Ready to earn your verified skill badges?
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/quiz')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 shrink-0 cursor-pointer"
          >
            Open Skill Verification Quiz
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
