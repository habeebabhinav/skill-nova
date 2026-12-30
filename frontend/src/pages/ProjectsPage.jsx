import { useState } from 'react';
import {
  FolderKanban,
  Clock,
  CheckCircle2,
  Sparkles,
  ExternalLink,
  Loader2,
  Target,
  ListChecks,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function ProjectsPage() {
  const { studentState, applySyncedState, showToast } = useAuth();
  const [filterCareerOnly, setFilterCareerOnly] = useState(true);
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [savingId, setSavingId] = useState('');
  const [draftMeta, setDraftMeta] = useState({});

  if (!studentState) return null;

  const { career, projects = [] } = studentState;

  const filtered = projects.filter((p) => {
    if (filterCareerOnly && !p.isCareerMatch) return false;
    if (difficultyFilter !== 'All' && p.difficulty !== difficultyFilter) return false;
    if (statusFilter !== 'All' && p.status !== statusFilter) return false;
    return true;
  });

  const normalizeUrl = (raw) => {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  };

  const handleUpdateProject = async (projectId, statusOverride = null) => {
    setSavingId(projectId);
    const local = draftMeta[projectId] || {};
    try {
      const payload = {
        ...(statusOverride ? { status: statusOverride } : {}),
        ...(local.repoUrl !== undefined ? { repoUrl: normalizeUrl(local.repoUrl) } : {}),
        ...(local.notes !== undefined ? { notes: local.notes } : {}),
      };
      const updated = await apiRequest(`/api/projects/${projectId}`, {
        method: 'PATCH',
        body: payload,
      });
      applySyncedState(updated);
      showToast(updated.message || 'Project progress saved!');
    } catch (err) {
      showToast(err.message || 'Failed to save project update.', 'error');
    } finally {
      setSavingId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">AI Project Recommendations</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Practical portfolio builds prioritized to close your exact missing &amp; weak skills for <strong>{career.title}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterCareerOnly(!filterCareerOnly)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              filterCareerOnly
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-700 border-slate-300'
            }`}
          >
            {filterCareerOnly ? `${career.title} Matches` : 'All Careers'}
          </button>

          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-slate-300 text-slate-700"
          >
            <option value="All">All Difficulties</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-slate-300 text-slate-700"
          >
            <option value="All">All Statuses</option>
            <option value="not_started">Not Started</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-3">
          <FolderKanban className="w-8 h-8 text-indigo-500 mx-auto" />
          <h2 className="font-display font-bold text-base text-slate-900">No projects match the selected filters</h2>
          <p className="text-xs text-slate-500">Reset filters or switch to All Careers to browse additional builds.</p>
          <button
            type="button"
            onClick={() => {
              setFilterCareerOnly(true);
              setDifficultyFilter('All');
              setStatusFilter('All');
            }}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filtered.map((proj, index) => {
            const isBusy = savingId === proj.id;
            const currentDraft = draftMeta[proj.id] || {};
            const repoVal = currentDraft.repoUrl !== undefined ? currentDraft.repoUrl : proj.repoUrl || '';
            const notesVal = currentDraft.notes !== undefined ? currentDraft.notes : proj.notes || '';

            return (
              <div
                key={proj.id}
                className={`bg-white rounded-2xl border p-6 shadow-xs flex flex-col justify-between gap-4 ${
                  proj.status === 'completed'
                    ? 'border-emerald-300 bg-emerald-50/15'
                    : 'border-slate-200/90'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {index === 0 && proj.status !== 'completed' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-gradient-to-r from-blue-600 to-violet-600 text-white">
                          <Sparkles className="w-3 h-3" /> Top Gap Priority
                        </span>
                      )}
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          proj.difficulty === 'Beginner'
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : proj.difficulty === 'Intermediate'
                              ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                              : 'bg-violet-50 text-violet-700 border-violet-200'
                        }`}
                      >
                        {proj.difficulty}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <Clock className="w-3.5 h-3.5" /> ~{proj.estimatedHours}h
                      </span>
                    </div>

                    <span className="text-xs font-bold text-indigo-700 tabular-nums">
                      Gap Impact: {proj.gapImpactScore}/100
                    </span>
                  </div>

                  <h2 className="font-display font-bold text-lg text-slate-900 leading-snug">{proj.title}</h2>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{proj.description}</p>

                  <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200/70 text-xs text-indigo-950 flex items-start gap-2">
                    <Target className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    <span>{proj.whyRecommended}</span>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Required Technologies &amp; Bridged Gaps
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {proj.requiredTechnologies.map((tech) => {
                        const isMissingGap = proj.missingSkillsCovered?.includes(tech);
                        const isWeakGap = proj.weakSkillsCovered?.includes(tech);
                        return (
                          <span
                            key={tech}
                            className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                              isMissingGap
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : isWeakGap
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {tech}
                            {isMissingGap ? ' (Missing)' : isWeakGap ? ' (Weak)' : ''}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Learning Outcomes
                    </div>
                    <ul className="space-y-1">
                      {proj.learningOutcomes.map((out, i) => (
                        <li key={i} className="text-xs text-slate-600 flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{out}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {proj.milestones?.length > 0 && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1.5">
                        <ListChecks className="w-3.5 h-3.5 text-indigo-600" /> Starter Build Milestones
                      </div>
                      <ol className="space-y-1 list-decimal list-inside text-xs text-slate-600">
                        {proj.milestones.map((m, i) => (
                          <li key={i}>{m}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="GitHub / Demo URL (optional)"
                      value={repoVal}
                      onChange={(e) =>
                        setDraftMeta({
                          ...draftMeta,
                          [proj.id]: { ...currentDraft, repoUrl: e.target.value },
                        })
                      }
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Progress notes..."
                      value={notesVal}
                      onChange={(e) =>
                        setDraftMeta({
                          ...draftMeta,
                          [proj.id]: { ...currentDraft, notes: e.target.value },
                        })
                      }
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                      {[
                        { id: 'not_started', label: 'Not Started' },
                        { id: 'in_progress', label: 'In Progress' },
                        { id: 'completed', label: 'Completed' },
                      ].map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleUpdateProject(proj.id, st.id)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            proj.status === st.id
                              ? st.id === 'completed'
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : st.id === 'in_progress'
                                  ? 'bg-indigo-600 text-white shadow-xs'
                                  : 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      {repoVal && (
                        <a
                          href={normalizeUrl(repoVal)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                        >
                          Repo <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleUpdateProject(proj.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer disabled:opacity-60"
                      >
                        {isBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <FolderKanban className="w-3 h-3" />}
                        Save Notes
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
