import { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  SlidersHorizontal,
  TrendingUp,
  Info,
  RotateCcw,
  Loader2,
  CheckSquare,
  Square,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { ReadinessGauge, SkillStatusBadge } from '../components/UiBadges';

export default function SimulatorPage() {
  const { studentState } = useAuth();
  const [selectedTaskIds, setSelectedTaskIds] = useState([]);
  const [selectedProjectIds, setSelectedProjectIds] = useState([]);
  const [quizTargets, setQuizTargets] = useState([]);
  const [simData, setSimData] = useState(null);
  const [loading, setLoading] = useState(false);

  const runSimulation = useCallback(async (taskIds, projectIds, simulatedQuizTargets) => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/simulator', {
        method: 'POST',
        body: { taskIds, projectIds, simulatedQuizTargets },
      });
      setSimData(res.simulation);
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (studentState?.user) {
      runSimulation(selectedTaskIds, selectedProjectIds, quizTargets);
    }
  }, [studentState?.user, selectedTaskIds, selectedProjectIds, quizTargets, runSimulation]);

  if (!studentState) return null;

  const { roadmap, projects = [], readiness } = studentState;
  const pendingTasks = roadmap?.weeks?.flatMap((w) => w.tasks.filter((t) => !t.completed).map((t) => ({ ...t, weekNumber: w.weekNumber }))) || [];
  const pendingProjects = projects.filter((p) => p.isCareerMatch && p.status !== 'completed');
  const gapSkillsForQuiz = readiness.gapAnalysis.prioritizedGaps.slice(0, 6);

  const toggleTask = (id) => {
    setSelectedTaskIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleProject = (id) => {
    setSelectedProjectIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleQuizSim = (skillName) => {
    setQuizTargets((prev) => {
      const exists = prev.find((q) => q.skill === skillName);
      if (exists) return prev.filter((q) => q.skill !== skillName);
      return [...prev, { skill: skillName, score: 88 }];
    });
  };

  const resetAll = () => {
    setSelectedTaskIds([]);
    setSelectedProjectIds([]);
    setQuizTargets([]);
  };

  const chartData =
    simData?.skillComparison?.slice(0, 9).map((row) => ({
      name: row.skill.length > 12 ? `${row.skill.slice(0, 10)}…` : row.skill,
      Baseline: row.baselineScore,
      Current: row.currentScore,
      Simulated: row.simulatedScore,
    })) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">Career Readiness Simulator</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Preview before-and-after skill comparisons and project your exact readiness score using transparent criteria.
          </p>
        </div>
        <button
          type="button"
          onClick={resetAll}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer self-start"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset Simulated Actions
        </button>
      </div>

      {simData && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 flex items-center gap-4">
            <ReadinessGauge score={simData.baseline.overallScore} size={108} strokeWidth={9} label="Before" />
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Initial Resume Baseline</div>
              <div className="font-display font-bold text-base text-slate-900 mt-0.5">{simData.baseline.tier.label}</div>
              <p className="text-xs text-slate-500 mt-1">
                {simData.baseline.gapAnalysis.matchedCount}/{simData.baseline.gapAnalysis.totalRequired} skills matched initially
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-indigo-200 p-5 flex items-center gap-4 shadow-xs">
            <ReadinessGauge score={simData.current.overallScore} size={108} strokeWidth={9} label="Live Now" />
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-700">Current Progress</div>
              <div className="font-display font-bold text-base text-slate-900 mt-0.5">
                {simData.current.tier.label}
                {simData.deltas.baselineToCurrent > 0 && (
                  <span className="ml-2 text-xs font-bold text-emerald-600">
                    +{simData.deltas.baselineToCurrent} pts
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {simData.current.gapAnalysis.matchedCount}/{simData.current.gapAnalysis.totalRequired} skills matched now
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 text-white p-5 flex items-center gap-4 shadow-md">
            <div className="bg-white rounded-full p-1">
              <ReadinessGauge score={simData.simulated.overallScore} size={100} strokeWidth={9} label="Projected" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-blue-100 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Simulated Outcome
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin ml-1" />}
              </div>
              <div className="font-display font-bold text-lg mt-0.5">
                {simData.simulated.tier.label}
                {simData.deltas.currentToSimulated > 0 && (
                  <span className="ml-2 text-xs font-bold px-2 py-0.5 rounded-full bg-white/20">
                    +{simData.deltas.currentToSimulated} pts
                  </span>
                )}
              </div>
              <p className="text-xs text-blue-100 mt-1">
                {simData.simulated.gapAnalysis.missingCount} missing • {simData.simulated.gapAnalysis.weakCount} weak remaining
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4.5 h-4.5 text-indigo-600" />
            <h2 className="font-display font-bold text-base text-slate-900">Simulate Next Actions</h2>
          </div>

          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              1. Complete Upcoming Roadmap Tasks ({selectedTaskIds.length} selected)
            </div>
            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
              {pendingTasks.length > 0 ? (
                pendingTasks.slice(0, 8).map((t) => {
                  const checked = selectedTaskIds.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleTask(t.id)}
                      className={`w-full text-left p-2.5 rounded-xl border text-xs flex items-start gap-2 transition-colors cursor-pointer ${
                        checked ? 'bg-indigo-50 border-indigo-300 text-indigo-950 font-semibold' : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      {checked ? <CheckSquare className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" /> : <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />}
                      <span>
                        W{t.weekNumber}: {t.title}
                      </span>
                    </button>
                  );
                })
              ) : (
                <p className="text-xs text-slate-500">All roadmap tasks completed or no roadmap generated yet.</p>
              )}
            </div>
          </div>

          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              2. Pass Verification Quizzes (88% target)
            </div>
            <div className="flex flex-wrap gap-2">
              {gapSkillsForQuiz.map((g) => {
                const active = quizTargets.some((q) => q.skill === g.name);
                return (
                  <button
                    key={g.name}
                    type="button"
                    onClick={() => toggleQuizSim(g.name)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}
                    {g.name} Quiz
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              3. Ship Gap-Bridging Portfolio Projects
            </div>
            <div className="space-y-1.5">
              {pendingProjects.slice(0, 4).map((p) => {
                const checked = selectedProjectIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleProject(p.id)}
                    className={`w-full text-left p-2.5 rounded-xl border text-xs flex items-start gap-2 transition-colors cursor-pointer ${
                      checked ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-semibold' : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {checked ? <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" /> : <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />}
                    <span>{p.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900">Before vs. Current vs. Simulated Skills</h2>
              <p className="text-xs text-slate-500">Track exact score progression per required skill</p>
            </div>
            <TrendingUp className="w-5 h-5 text-indigo-600" />
          </div>
          <div className="h-80 min-h-[320px] w-full">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={320}>
                <BarChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} interval={0} angle={-18} textAnchor="end" height={54} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <Bar dataKey="Baseline" name="Initial Resume" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Current" name="Live Score" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Simulated" name="Simulated" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-80 flex items-center justify-center text-xs text-slate-500">
                Loading simulation comparison...
              </div>
            )}
          </div>
        </div>
      </div>

      {simData && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
            <h3 className="font-display font-bold text-base text-slate-900 mb-3">
              Remaining Gaps After Simulation ({simData.remainingGapsAfterSimulation.length})
            </h3>
            {simData.remainingGapsAfterSimulation.length > 0 ? (
              <div className="space-y-2.5">
                {simData.remainingGapsAfterSimulation.map((g) => (
                  <div key={g.name} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">{g.name}</span>
                      <SkillStatusBadge status={g.status} verified={g.verified} />
                    </div>
                    <span className="text-xs font-semibold text-slate-600 tabular-nums">
                      {g.currentScore}% / {g.targetProficiency}%
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold">
                All required career benchmarks met under this simulated plan!
              </div>
            )}
          </div>

          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
            <div className="flex items-center gap-2 mb-3">
              <Info className="w-4.5 h-4.5 text-indigo-600" />
              <h3 className="font-display font-bold text-base text-slate-900">Transparent Scoring Criteria</h3>
            </div>
            <div className="space-y-2.5">
              {simData.simulated.criteria.map((row) => (
                <div key={row.metric} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                    <span>{row.metric}</span>
                    <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-700">{row.weight}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{row.rule}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
