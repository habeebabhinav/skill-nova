import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Briefcase, CheckCircle2, Loader2, ArrowRight, ClipboardCheck, Map, Sparkles, BookOpen, ExternalLink } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { PriorityBadge, SkillStatusBadge } from '../components/UiBadges';

export default function SkillGapPage() {
  const { careers, studentState, applySyncedState, showToast } = useAuth();
  const [switchingId, setSwitchingId] = useState('');
  const [filter, setFilter] = useState('all');
  const navigate = useNavigate();

  if (!studentState) return null;

  const { career, readiness } = studentState;
  const { gapAnalysis } = readiness;

  const handleSelectCareer = async (careerId) => {
    if (careerId === career.id) return;
    setSwitchingId(careerId);
    try {
      const updated = await apiRequest('/api/careers/select', {
        method: 'POST',
        body: { careerId, regenerateRoadmap: true },
      });
      applySyncedState(updated);
      showToast(updated.message || 'Career target updated!');
    } catch (err) {
      showToast(err.message || 'Failed to switch career.', 'error');
    } finally {
      setSwitchingId('');
    }
  };

  const filteredComparisons = gapAnalysis.comparisons.filter((c) => (filter === 'all' ? true : c.status === filter));

  const radarData = gapAnalysis.comparisons.slice(0, 8).map((c) => ({
    skill: c.name.length > 13 ? `${c.name.slice(0, 11)}…` : c.name,
    Yours: c.currentScore,
    Required: c.targetProficiency,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">Career Selection &amp; AI Skill Gap Analysis</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Select your target role to inspect essential skill benchmarks and identify matched, weak, and missing skills.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {careers.map((item) => {
          const isActive = item.id === career.id;
          const isLoading = switchingId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectCareer(item.id)}
              disabled={Boolean(switchingId)}
              className={`text-left p-4 rounded-2xl border transition-all cursor-pointer relative ${
                isActive
                  ? 'bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 text-white border-transparent shadow-md'
                  : 'bg-white text-slate-900 border-slate-200/90 hover:border-indigo-300 shadow-xs'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <Briefcase className={`w-4 h-4 ${isActive ? 'text-blue-200' : 'text-indigo-600'}`} />
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isActive ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                ) : null}
              </div>
              <div className="mt-2.5 font-display font-bold text-sm">{item.title}</div>
              <div className={`mt-1 text-[11px] ${isActive ? 'text-blue-100' : 'text-slate-500'}`}>
                {item.requiredSkills.length} essential skills • {item.demandLevel} Demand
              </div>
              <div className={`mt-2 text-[11px] font-medium ${isActive ? 'text-blue-100' : 'text-slate-600'}`}>
                {item.avgSalaryRange}
              </div>
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">Essential Technologies for {career.title}</span>
          </div>
          <p className="text-sm text-slate-600 max-w-3xl">{career.description}</p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {career.coreTools.map((tool) => (
              <span key={tool} className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/70">
                {tool}
              </span>
            ))}
          </div>
          {career.typicalRoles?.length > 0 && (
            <div className="text-xs text-slate-500 pt-1">
              <strong className="text-slate-700">Target Roles:</strong> {career.typicalRoles.join(' • ')}
            </div>
          )}
        </div>
        <div className="flex items-center gap-4 shrink-0 bg-slate-50 px-5 py-3.5 rounded-2xl border border-slate-200/80">
          <div className="text-center">
            <div className="text-2xl font-extrabold font-display text-emerald-600 tabular-nums">{gapAnalysis.matchedCount}</div>
            <div className="text-[11px] font-semibold text-slate-500">Matched</div>
          </div>
          <div className="w-px h-8 bg-slate-200" />
          <div className="text-center">
            <div className="text-2xl font-extrabold font-display text-amber-600 tabular-nums">{gapAnalysis.weakCount}</div>
            <div className="text-[11px] font-semibold text-slate-500">Weak</div>
          </div>
          <div className="w-px h-8 bg-slate-200" />
          <div className="text-center">
            <div className="text-2xl font-extrabold font-display text-rose-600 tabular-nums">{gapAnalysis.missingCount}</div>
            <div className="text-[11px] font-semibold text-slate-500">Missing</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
          <h2 className="font-display font-bold text-base text-slate-900">Competency Radar vs. Benchmark</h2>
          <p className="text-xs text-slate-500 mb-3">Visual shape of your current coverage against {career.title} requirements</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="skill" tick={{ fontSize: 11, fill: '#475569' }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <Radar name="Required" dataKey="Required" stroke="#94a3b8" fill="#cbd5e1" fillOpacity={0.35} />
                <Radar name="Your Score" dataKey="Yours" stroke="#4f46e5" fill="#6366f1" fillOpacity={0.45} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
          <h2 className="font-display font-bold text-base text-slate-900">Category Readiness Comparison</h2>
          <p className="text-xs text-slate-500 mb-3">Average proficiency per technical domain</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={gapAnalysis.categoryBreakdown} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis type="category" dataKey="category" width={125} tick={{ fontSize: 11, fill: '#334155' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="avgCurrent" name="Your Avg %" fill="#4f46e5" radius={[0, 6, 6, 0]} />
                <Bar dataKey="avgTarget" name="Benchmark %" fill="#cbd5e1" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900">Detailed Skill Comparison &amp; Priority Matrix</h2>
            <p className="text-xs text-slate-500">Prioritized by importance weight × gap magnitude</p>
          </div>
          <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl">
            {[
              { id: 'all', label: `All (${gapAnalysis.comparisons.length})` },
              { id: 'missing', label: `Missing (${gapAnalysis.missingCount})` },
              { id: 'weak', label: `Weak (${gapAnalysis.weakCount})` },
              { id: 'matched', label: `Matched (${gapAnalysis.matchedCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  filter === tab.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filteredComparisons.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-800">
                No {filter} skills in this view!
              </p>
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
              >
                Show All Skills
              </button>
            </div>
          ) : (
            filteredComparisons.map((item) => (
              <div key={item.name} className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display font-bold text-sm text-slate-900">{item.name}</span>
                    <PriorityBadge importance={item.importance} />
                    <SkillStatusBadge status={item.status} verified={item.verified} />
                    <span className="text-[11px] text-slate-500">{item.category}</span>
                  </div>
                  <p className="text-xs text-slate-600">{item.description}</p>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">
                        Current: <strong className="text-slate-800">{item.currentScore}%</strong>
                      </span>
                      <span className="text-slate-500">
                        Target Benchmark: <strong className="text-indigo-700">{item.targetProficiency}%</strong>
                        {item.gap > 0 ? ` (${item.gap}% gap)` : ' (Benchmark met)'}
                      </span>
                    </div>
                    <div className="relative h-2.5 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          item.status === 'matched'
                            ? 'bg-emerald-500'
                            : item.status === 'weak'
                              ? 'bg-amber-500'
                              : 'bg-rose-400'
                        }`}
                        style={{ width: `${item.currentScore}%` }}
                      />
                      <div
                        title={`Benchmark: ${item.targetProficiency}%`}
                        className="absolute top-0 bottom-0 w-0.5 bg-slate-900/70"
                        style={{ left: `${item.targetProficiency}%` }}
                      />
                    </div>
                  </div>
                  {item.status !== 'matched' && item.resources?.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                        <BookOpen className="w-3 h-3 text-indigo-600" /> Study:
                      </span>
                      {item.resources.slice(0, 2).map((res) => (
                        <a
                          key={res.url}
                          href={res.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 hover:underline bg-white px-2 py-0.5 rounded-md border border-indigo-200/80"
                        >
                          {res.title}
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigate(`/learn?skill=${encodeURIComponent(item.name)}`)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Learn Here
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/quiz?skill=${encodeURIComponent(item.name)}`)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 cursor-pointer"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    Verify Quiz
                  </button>
                  {item.status !== 'matched' && (
                    <button
                      type="button"
                      onClick={() => navigate('/roadmap')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
                    >
                      <Map className="w-3.5 h-3.5" />
                      Roadmap <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
