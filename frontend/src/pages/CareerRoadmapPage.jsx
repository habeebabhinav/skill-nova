import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Map,
  RefreshCw,
  CheckCircle2,
  Circle,
  Clock,
  BookOpen,
  ExternalLink,
  Sparkles,
  Loader2,
  Wrench,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function CareerRoadmapPage() {
  const { studentState, applySyncedState, showToast } = useAuth();
  const [weeklyHours, setWeeklyHours] = useState(studentState?.user?.weeklyStudyHours || 10);
  const [generating, setGenerating] = useState(false);
  const [togglingTaskId, setTogglingTaskId] = useState('');
  const [taskFilter, setTaskFilter] = useState('all'); // 'all' | 'pending' | 'completed'
  const [collapsedWeeks, setCollapsedWeeks] = useState({});
  const navigate = useNavigate();

  useEffect(() => {
    if (studentState?.user?.weeklyStudyHours) {
      setWeeklyHours(studentState.user.weeklyStudyHours);
    }
  }, [studentState?.user?.weeklyStudyHours]);

  if (!studentState) return null;

  const { career, roadmap, readiness } = studentState;
  const allTasks = roadmap?.weeks?.flatMap((w) => w.tasks || []) || [];
  const completedCount = allTasks.filter((t) => t.completed).length;
  const progressPct = allTasks.length > 0 ? Math.round((completedCount / allTasks.length) * 100) : 0;

  const handleGenerate = async () => {
    const safeHours = Math.max(2, Math.min(40, Number(weeklyHours) || 8));
    setWeeklyHours(safeHours);
    setGenerating(true);
    try {
      const updated = await apiRequest('/api/roadmap/generate', {
        method: 'POST',
        body: { weeklyHours: safeHours },
      });
      applySyncedState(updated);
      setCollapsedWeeks({});
      showToast(updated.message || 'Personalized roadmap generated!');
    } catch (err) {
      showToast(err.message || 'Could not generate roadmap.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleTask = async (task) => {
    setTogglingTaskId(task.id);
    try {
      const updated = await apiRequest(`/api/roadmap/tasks/${task.id}`, {
        method: 'PATCH',
        body: { completed: !task.completed },
      });
      applySyncedState(updated);
      showToast(updated.message);
    } catch (err) {
      showToast(err.message || 'Failed to update task.', 'error');
    } finally {
      setTogglingTaskId('');
    }
  };

  const toggleWeekCollapse = (wkNum) => {
    setCollapsedWeeks((prev) => ({ ...prev, [wkNum]: !prev[wkNum] }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">AI Personalised Career Roadmap</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Weekly structured plan targeting your missing &amp; weak skills for <strong>{career.title}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 bg-white p-2.5 rounded-2xl border border-slate-200/90 shadow-xs">
          <div className="flex items-center gap-2 px-2">
            <Clock className="w-4 h-4 text-indigo-600" />
            <label className="text-xs font-semibold text-slate-600">Study hrs/week:</label>
            <input
              type="number"
              min="2"
              max="40"
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(e.target.value)}
              className="w-16 px-2 py-1 rounded-lg border border-slate-300 text-xs font-bold text-slate-800"
            />
          </div>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-xs hover:opacity-95 cursor-pointer disabled:opacity-60"
          >
            {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            {roadmap ? 'Regenerate Roadmap' : 'Generate Roadmap'}
          </button>
        </div>
      </div>

      {roadmap ? (
        <>
          <div className="rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 text-white p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-100 uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" />
                  {roadmap.aiProvider || 'Skill Nova AI Plan'}
                </div>
                <h2 className="font-display font-bold text-lg sm:text-xl">{roadmap.summary}</h2>
                <p className="text-xs text-blue-100">
                  Checking off tasks automatically updates your synchronized skill proficiency and Career Readiness ({readiness.overallScore}%).
                </p>
              </div>
              <div className="bg-white/15 backdrop-blur-xs border border-white/20 rounded-2xl p-4 min-w-52">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Completion Progress</span>
                  <span className="tabular-nums">{progressPct}%</span>
                </div>
                <div className="mt-2 h-2.5 rounded-full bg-white/20 overflow-hidden">
                  <div className="h-full bg-white rounded-full transition-all duration-500" style={{ width: `${progressPct}%` }} />
                </div>
                <div className="mt-2 text-xs text-blue-100 tabular-nums">
                  {completedCount} of {allTasks.length} milestones completed
                </div>
              </div>
            </div>
          </div>

          {/* Filter Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex gap-1 bg-white p-1 rounded-xl border border-slate-200">
              {[
                { id: 'all', label: `All Tasks (${allTasks.length})` },
                { id: 'pending', label: `Pending (${allTasks.length - completedCount})` },
                { id: 'completed', label: `Completed (${completedCount})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTaskFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    taskFilter === tab.id ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-5">
            {roadmap.weeks.map((week) => {
              const weekDone = week.tasks.filter((t) => t.completed).length;
              const weekPct = week.tasks.length > 0 ? Math.round((weekDone / week.tasks.length) * 100) : 0;
              const visibleTasks = week.tasks.filter((t) =>
                taskFilter === 'all' ? true : taskFilter === 'completed' ? t.completed : !t.completed
              );
              if (visibleTasks.length === 0 && taskFilter !== 'all') return null;
              const isCollapsed = Boolean(collapsedWeeks[week.weekNumber]);

              return (
                <div key={week.weekNumber} className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleWeekCollapse(week.weekNumber)}
                    className="w-full text-left p-5 sm:p-6 border-b border-slate-100 bg-slate-50/70 hover:bg-slate-100/70 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-600 text-white">
                          Week {week.weekNumber}
                        </span>
                        <h3 className="font-display font-bold text-base text-slate-900">{week.title}</h3>
                      </div>
                      <p className="text-xs text-slate-600">{week.objective}</p>
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {week.focusSkills?.map((sk) => (
                          <span key={sk} className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-indigo-700">
                            {sk}
                          </span>
                        ))}
                        <span className="text-[11px] text-slate-500 ml-1 inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> ~{week.estimatedHours} hrs
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div className="text-xs font-bold text-slate-900 tabular-nums">
                          {weekDone}/{week.tasks.length} Tasks
                        </div>
                        <div className="text-[11px] text-slate-500">{weekPct}% done</div>
                      </div>
                      {isCollapsed ? (
                        <ChevronDown className="w-4 h-4 text-slate-500" />
                      ) : (
                        <ChevronUp className="w-4 h-4 text-slate-500" />
                      )}
                    </div>
                  </button>

                  {!isCollapsed && (
                    <div className="p-5 sm:p-6 space-y-3">
                      {visibleTasks.map((task) => {
                        const isBusy = togglingTaskId === task.id;
                        const primarySkill = task.targetSkills?.[0];
                        return (
                          <div
                            key={task.id}
                            className={`p-4 rounded-xl border transition-all flex items-start gap-3.5 ${
                              task.completed
                                ? 'bg-emerald-50/50 border-emerald-200/80'
                                : 'bg-white border-slate-200 hover:border-indigo-300'
                            }`}
                          >
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleToggleTask(task)}
                              className="mt-0.5 shrink-0 text-indigo-600 hover:scale-105 transition-transform cursor-pointer"
                              aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                            >
                              {isBusy ? (
                                <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                              ) : task.completed ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                              ) : (
                                <Circle className="w-5 h-5 text-slate-300 hover:text-indigo-500" />
                              )}
                            </button>

                            <div className="flex-1 min-w-0 space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span
                                  className={`text-sm font-bold ${
                                    task.completed ? 'line-through text-slate-500' : 'text-slate-900'
                                  }`}
                                >
                                  {task.title}
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className="px-2 py-0.5 rounded bg-slate-100 text-[11px] font-semibold text-slate-600">
                                    {task.type}
                                  </span>
                                  <span className="text-[11px] font-medium text-slate-500">{task.estimatedHours}h</span>
                                  {primarySkill && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => navigate(`/learn?skill=${encodeURIComponent(primarySkill)}`)}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-[11px] font-semibold text-emerald-700 cursor-pointer"
                                      >
                                        <BookOpen className="w-3 h-3" /> Learn
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => navigate(`/quiz?skill=${encodeURIComponent(primarySkill)}`)}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-[11px] font-semibold text-indigo-700 cursor-pointer"
                                      >
                                        <ClipboardCheck className="w-3 h-3" /> Quiz
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                              <p className="text-xs text-slate-600">{task.objective}</p>
                              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70 text-xs text-slate-700 flex items-start gap-2">
                                <Wrench className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                                <span>
                                  <strong>Practical Activity:</strong> {task.practicalActivity}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      {week.resources?.length > 0 && (
                        <div className="pt-2">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                            Recommended Learning Resources
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {week.resources.map((res, idx) => (
                              <a
                                key={`${res.title}-${idx}`}
                                href={res.url}
                                target="_blank"
                                rel="noreferrer"
                                className="p-3 rounded-xl bg-slate-50 hover:bg-indigo-50/70 border border-slate-200 hover:border-indigo-200 transition-colors flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-slate-900 truncate">{res.title}</div>
                                  <div className="text-[11px] text-slate-500">
                                    {res.provider} • {res.type} • ~{res.hours}h
                                  </div>
                                </div>
                                <ExternalLink className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3">
          <Map className="w-10 h-10 text-indigo-600 mx-auto" />
          <h2 className="font-display font-bold text-lg text-slate-900">No Roadmap Generated Yet for {career.title}</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Click &ldquo;Generate Roadmap&rdquo; above to create an actionable weekly learning schedule tailored to your missing skills.
          </p>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 cursor-pointer"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Generate My Personalized Roadmap
          </button>
        </div>
      )}
    </div>
  );
}
