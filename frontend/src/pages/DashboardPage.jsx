import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import {
  Target,
  ClipboardCheck,
  Map,
  FolderKanban,
  ArrowRight,
  Sparkles,
  FileText,
  SlidersHorizontal,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AiProviderBadge, ReadinessGauge, SkillStatusBadge } from '../components/UiBadges';

export default function DashboardPage() {
  const { studentState } = useAuth();
  const navigate = useNavigate();

  if (!studentState) return null;

  const { user, career, resume, quizAttempts = [], projects = [], readiness, nextSteps = [], aiStatus } = studentState;
  const { gapAnalysis, components } = readiness;

  const skillChartData = gapAnalysis.comparisons.slice(0, 8).map((c) => ({
    name: c.name.length > 14 ? `${c.name.slice(0, 12)}…` : c.name,
    fullName: c.name,
    Yours: c.currentScore,
    Target: c.targetProficiency,
  }));

  const quizChartData = [...quizAttempts]
    .reverse()
    .map((q, idx) => ({
      attempt: `#${idx + 1} ${q.focusSkill?.split(' ')[0] || 'Quiz'}`,
      Score: q.scorePercent,
      Date: new Date(q.createdAt).toLocaleDateString(),
    }));

  const completedProjectsList = projects.filter((p) => p.status === 'completed');
  const inProgressProjectsList = projects.filter((p) => p.status === 'in_progress');

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-white border border-slate-200/90 shadow-depth-card p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <AiProviderBadge aiStatus={aiStatus} />
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200/80">
              Tier: {readiness.tier.label}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Welcome back, {user.name.split(' ')[0]}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Target Role: <strong className="text-indigo-700">{career.title}</strong> — {readiness.tier.description}
          </p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => navigate('/resume')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 shadow-[0_4px_12px_-3px_rgba(15,23,42,0.35),inset_0_1px_0_rgba(255,255,255,0.18)] hover:-translate-y-px active:translate-y-px transition-all cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              {resume?.fileName ? 'Update / Edit Resume' : 'Upload PDF Resume'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/simulator')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white shadow-depth-btn hover:-translate-y-px active:translate-y-px transition-all cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Launch Readiness Simulator
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-6 self-center lg:self-auto bg-gradient-to-br from-slate-50 via-white to-indigo-50/40 border border-slate-200/90 shadow-depth-well rounded-2xl p-5">
          <ReadinessGauge score={readiness.overallScore} label="Job Ready" />
          <div className="space-y-2.5 min-w-60 sm:min-w-64">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Score Contributions</div>
            {Object.values(components).map((comp) => (
              <div key={comp.label} className="space-y-1">
                <div className="flex items-center justify-between gap-4 text-xs">
                  <span className="text-slate-600 font-medium truncate">{comp.label} ({comp.weightPercent}%)</span>
                  <span className="font-bold text-slate-900 tabular-nums shrink-0">{comp.score}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200/80 shadow-inner overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-violet-600 transition-all duration-500"
                    style={{ width: `${comp.score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {(resume?.skills || []).length === 0 && (
        <div className="rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-bold uppercase tracking-wider text-blue-100">Quick Start — 3 Steps to Job-Ready</div>
            <h2 className="font-display font-bold text-lg">Start by uploading your PDF resume or pasting your skills</h2>
            <p className="text-xs text-blue-100">
              1. Analyze your resume → 2. Review {career.title} skill gaps → 3. Verify mastery with quizzes &amp; weekly roadmap.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/resume')}
            className="shrink-0 px-4 py-2.5 rounded-xl text-xs font-bold bg-white text-indigo-700 hover:bg-blue-50 transition-colors cursor-pointer"
          >
            Analyze My Resume →
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => navigate('/skill-gaps')}
          className="text-left bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs hover:shadow-lg hover:shadow-indigo-900/5 hover:-translate-y-0.5 hover:border-indigo-300 transition-all duration-200 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Skill Match</span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 shadow-xs flex items-center justify-center">
              <Target className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold font-display text-slate-900 tabular-nums">
            {gapAnalysis.matchedCount} / {gapAnalysis.totalRequired}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            <span className="text-amber-600 font-semibold">{gapAnalysis.weakCount} weak</span> •{' '}
            <span className="text-rose-600 font-semibold">{gapAnalysis.missingCount} missing</span>
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/quiz')}
          className="text-left bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs hover:shadow-lg hover:shadow-indigo-900/5 hover:-translate-y-0.5 hover:border-indigo-300 transition-all duration-200 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Quiz Verification</span>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 shadow-xs flex items-center justify-center">
              <ClipboardCheck className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold font-display text-slate-900 tabular-nums">
            {components.quiz.attemptsCount > 0 ? `${components.quiz.avgAccuracy}% Avg` : 'No Quizzes'}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {components.quiz.verifiedSkillsCount} skill(s) verified across {components.quiz.attemptsCount} attempt(s)
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/roadmap')}
          className="text-left bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs hover:shadow-lg hover:shadow-indigo-900/5 hover:-translate-y-0.5 hover:border-indigo-300 transition-all duration-200 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Roadmap Progress</span>
            <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 border border-violet-100 shadow-xs flex items-center justify-center">
              <Map className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold font-display text-slate-900 tabular-nums">
            {components.roadmap.completedTasks} / {components.roadmap.totalTasks} Tasks
          </div>
          <div className="mt-2 w-full h-2 rounded-full bg-slate-100 shadow-inner overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-600"
              style={{ width: `${components.roadmap.score}%` }}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/projects')}
          className="text-left bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs hover:shadow-lg hover:shadow-indigo-900/5 hover:-translate-y-0.5 hover:border-indigo-300 transition-all duration-200 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Portfolio Projects</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 shadow-xs flex items-center justify-center">
              <FolderKanban className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold font-display text-slate-900 tabular-nums">
            {completedProjectsList.length} Completed
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {inProgressProjectsList.length} in progress • target {components.projects.targetProjects} core projects
          </p>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900">Skill Proficiency vs. Career Benchmark</h2>
              <p className="text-xs text-slate-500">Required {career.title} skills compared against your live profile</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/skill-gaps')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1 cursor-pointer"
            >
              Full Analysis <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={skillChartData} margin={{ top: 8, right: 12, left: -16, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} interval={0} angle={-18} textAnchor="end" height={54} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                  formatter={(value, name) => [`${value}%`, name]}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar dataKey="Yours" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Target" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900">Quiz Performance Trend</h2>
              <p className="text-xs text-slate-500">Verification scores across attempts</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/quiz')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1 cursor-pointer"
            >
              Take Quiz <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {quizChartData.length > 0 ? (
            <div className="h-56 min-h-[224px] w-full">
              <ResponsiveContainer width="100%" height={224}>
                <AreaChart data={quizChartData} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
                  <defs>
                    <linearGradient id="quizAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="attempt" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                  <Area type="monotone" dataKey="Score" stroke="#4f46e5" strokeWidth={2.5} fill="url(#quizAreaGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 rounded-xl bg-slate-50 border border-dashed border-slate-200">
              <ClipboardCheck className="w-8 h-8 text-indigo-500 mb-2" />
              <p className="text-sm font-semibold text-slate-800">No verification quizzes taken yet</p>
              <p className="text-xs text-slate-500 mt-1">Take a 4-question skill quiz to unlock verified skill badges.</p>
              <button
                type="button"
                onClick={() => navigate('/quiz')}
                className="mt-3 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
              >
                Start First Quiz
              </button>
            </div>
          )}

          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-2">
            {gapAnalysis.comparisons
              .filter((c) => c.verified)
              .slice(0, 3)
              .map((c) => (
                <span key={c.name} className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" /> {c.name} Verified
                </span>
              ))}
            {gapAnalysis.weakSkills.slice(0, 2).map((w) => (
              <span key={w.name} className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-medium">
                <AlertTriangle className="w-3.5 h-3.5" /> {w.name} ({w.currentScore}%)
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-base text-slate-900">Existing vs. Missing Skills</h2>
            <span className="text-xs font-medium text-slate-500">{gapAnalysis.coverageScore}% Weighted Coverage</span>
          </div>
          <div className="space-y-3">
            {gapAnalysis.comparisons.slice(0, 7).map((item) => (
              <div key={item.name} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-semibold text-slate-800 truncate">{item.name}</span>
                    <SkillStatusBadge status={item.status} verified={item.verified} />
                  </div>
                  <span className="font-semibold text-slate-600 tabular-nums shrink-0">
                    {item.currentScore}% / {item.targetProficiency}%
                  </span>
                </div>
                <div className="relative h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      item.status === 'matched'
                        ? 'bg-emerald-500'
                        : item.status === 'weak'
                          ? 'bg-amber-500'
                          : 'bg-rose-400'
                    }`}
                    style={{ width: `${Math.max(item.currentScore, item.status === 'missing' ? 0 : 4)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4.5 h-4.5 text-violet-600" />
              <h2 className="font-display font-bold text-base text-slate-900">Personalised AI Next Steps</h2>
            </div>
            <span className="text-xs text-slate-500">Synced with your gaps</span>
          </div>
          <div className="space-y-3">
            {nextSteps.map((step) => (
              <div
                key={step.id}
                className="p-4 rounded-xl bg-gradient-to-r from-slate-50/90 to-white border border-slate-200/85 shadow-xs hover:shadow-md hover:-translate-y-px hover:border-indigo-300 transition-all duration-150 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                        step.priority === 'Critical'
                          ? 'bg-rose-100 text-rose-700'
                          : step.priority === 'High'
                            ? 'bg-indigo-100 text-indigo-700'
                            : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {step.priority}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">{step.title}</h3>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{step.reason}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(step.route)}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_1px_2px_rgba(79,70,229,0.08)] active:translate-y-px transition-all cursor-pointer"
                >
                  {step.cta}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
