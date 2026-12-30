import { useEffect, useState } from 'react';
import {
  UploadCloud,
  FileText,
  Sparkles,
  Edit3,
  Save,
  Plus,
  Trash2,
  Download,
  Loader2,
  AlertCircle,
  CheckCircle2,
  GraduationCap,
  Award,
  Briefcase,
  FolderGit2,
  Wand2,
  ClipboardPaste,
  AlertTriangle,
  X,
} from 'lucide-react';
import { apiRequest, getRuntimeAiConfig, getStoredToken } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { AiProviderBadge } from '../components/UiBadges';

export default function ResumeAnalyzerPage() {
  const { studentState, applySyncedState, showToast } = useAuth();
  const resume = studentState?.resume;
  const resumeQuality = studentState?.resumeQuality;

  const [inputMode, setInputMode] = useState('pdf'); // 'pdf' | 'paste'
  const [pastedText, setPastedText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');

  const [improving, setImproving] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [aiDraftResult, setAiDraftResult] = useState(null);

  const [draft, setDraft] = useState(null);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillScore, setNewSkillScore] = useState(70);

  const makeDraftFromResume = (res) => ({
    candidateName: res.candidateName || '',
    email: res.email || '',
    phone: res.phone || '',
    headline: res.headline || '',
    summary: res.summary || '',
    skills: (res.skills || []).map((s) => ({ ...s })),
    education: (res.education || []).map((e) => ({ ...e })),
    certifications: (res.certifications || []).map((c) => ({ ...c })),
    experience: (res.experience || []).map((x) => ({
      ...x,
      technologiesText: Array.isArray(x.technologies) ? x.technologies.join(', ') : '',
    })),
    projects: (res.projects || []).map((p) => ({
      ...p,
      technologiesText: Array.isArray(p.technologies) ? p.technologies.join(', ') : '',
    })),
  });

  useEffect(() => {
    if (resume) {
      setDraft(makeDraftFromResume(resume));
    }
  }, [resume]);

  const handleFileUpload = async (file) => {
    if (!file) return;
    setError('');
    setAiDraftResult(null);

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setError('Invalid file format. Please upload a valid PDF (.pdf) resume, or switch to the "Paste Resume Text" tab.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('File is too large (max 10 MB).');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    try {
      const updatedState = await apiRequest('/api/resume/upload', {
        method: 'POST',
        body: formData,
      });
      applySyncedState(updatedState);
      setEditing(false);
      showToast(updatedState.message || 'Resume analyzed and synced!');
    } catch (err) {
      setError(err.message || 'Failed to parse resume PDF.');
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyzePastedText = async () => {
    setError('');
    setAiDraftResult(null);
    if (pastedText.trim().length < 40) {
      setError('Please paste at least 40 characters of your resume text.');
      return;
    }
    setUploading(true);
    try {
      const updatedState = await apiRequest('/api/resume/analyze-text', {
        method: 'POST',
        body: { text: pastedText, fileName: 'Pasted_Resume.txt' },
      });
      applySyncedState(updatedState);
      setEditing(false);
      showToast(updatedState.message || 'Pasted resume analyzed and synced!');
    } catch (err) {
      setError(err.message || 'Could not analyze pasted resume text.');
    } finally {
      setUploading(false);
    }
  };

  const preparePayloadForSave = (srcDraft) => ({
    ...srcDraft,
    experience: (srcDraft.experience || []).map((x) => ({
      ...x,
      technologies:
        x.technologiesText !== undefined
          ? x.technologiesText.split(',').map((t) => t.trim()).filter(Boolean)
          : x.technologies || [],
    })),
    projects: (srcDraft.projects || []).map((p) => ({
      ...p,
      technologies:
        p.technologiesText !== undefined
          ? p.technologiesText.split(',').map((t) => t.trim()).filter(Boolean)
          : p.technologies || [],
    })),
  });

  const handleSaveEdits = async () => {
    if (!draft) return;
    setError('');
    setSaving(true);
    try {
      const updatedState = await apiRequest('/api/resume', {
        method: 'PUT',
        body: preparePayloadForSave(draft),
      });
      applySyncedState(updatedState);
      setEditing(false);
      showToast('Edited resume details saved & synchronized!');
    } catch (err) {
      setError(err.message || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleAiImproveResume = async () => {
    setError('');
    setImproving(true);
    try {
      const result = await apiRequest('/api/resume/improve', { method: 'POST', body: {} });
      setAiDraftResult(result);
      showToast('AI generated an enhanced, ATS-ready version of your resume!');
    } catch (err) {
      setError(err.message || 'Could not generate AI resume improvement.');
    } finally {
      setImproving(false);
    }
  };

  const handleApplyAiResume = async () => {
    if (!aiDraftResult?.improvedResume) return;
    setSaving(true);
    try {
      const updatedState = await apiRequest('/api/resume', {
        method: 'PUT',
        body: aiDraftResult.improvedResume,
      });
      applySyncedState(updatedState);
      setAiDraftResult(null);
      setEditing(false);
      showToast('AI-enhanced resume applied and synced across your profile!');
    } catch (err) {
      setError(err.message || 'Failed to apply AI resume.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadResumePdf = async (resumeToExport) => {
    setDownloadingPdf(true);
    try {
      const token = getStoredToken();
      const aiCfg = getRuntimeAiConfig();
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      if (aiCfg.provider && aiCfg.apiKey) {
        headers['x-ai-provider'] = aiCfg.provider;
        headers['x-ai-key'] = aiCfg.apiKey;
      }
      const res = await fetch('/api/resume/export-pdf', {
        method: 'POST',
        headers,
        body: JSON.stringify({ resume: resumeToExport || (draft ? preparePayloadForSave(draft) : resume) }),
      });
      if (!res.ok) throw new Error('Could not export PDF resume.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'SkillNova_Enhanced_Resume.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Downloaded polished PDF resume!');
    } catch (err) {
      showToast(err.message || 'Failed to download PDF.', 'error');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const addSkillToDraft = () => {
    const trimmed = newSkillName.trim();
    if (!trimmed || !draft) return;
    if (draft.skills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      showToast(`"${trimmed}" is already in your skill list.`, 'info');
      return;
    }
    setDraft({
      ...draft,
      skills: [
        ...draft.skills,
        {
          name: trimmed,
          category: 'Manual Addition',
          proficiencyScore: Number(newSkillScore) || 70,
          level: newSkillScore >= 78 ? 'advanced' : newSkillScore >= 55 ? 'intermediate' : 'beginner',
          source: 'manual',
          verified: false,
        },
      ],
    });
    setNewSkillName('');
    setNewSkillScore(70);
  };

  const currentData = draft || resume;

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">AI Resume Analyzer &amp; Builder</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Upload a PDF or paste text to extract details, edit any field, or let AI rewrite &amp; generate a stronger resume.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AiProviderBadge aiStatus={studentState?.aiStatus} />
          {currentData && !editing && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Extracted Info
            </button>
          )}
          {currentData && (
            <button
              type="button"
              onClick={() => handleDownloadResumePdf()}
              disabled={downloadingPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-60"
            >
              {downloadingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              Export PDF
            </button>
          )}
          {editing && (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  if (resume) setDraft(makeDraftFromResume(resume));
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-300 text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdits}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-xs hover:opacity-95 cursor-pointer disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                Save &amp; Sync Changes
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">Resume Processing Error</div>
              <p className="text-xs mt-0.5">{error}</p>
            </div>
          </div>
          <button type="button" onClick={() => setError('')} className="text-rose-500 hover:text-rose-700 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Upload / Paste + Sample Resumes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="inline-flex p-1 rounded-xl bg-slate-100">
            <button
              type="button"
              onClick={() => setInputMode('pdf')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                inputMode === 'pdf' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <UploadCloud className="w-3.5 h-3.5" /> Upload PDF File
            </button>
            <button
              type="button"
              onClick={() => setInputMode('paste')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                inputMode === 'paste' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <ClipboardPaste className="w-3.5 h-3.5" /> Paste Resume Text
            </button>
          </div>

          {inputMode === 'pdf' ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleFileUpload(file);
              }}
              className={`rounded-2xl border-2 border-dashed p-6 sm:p-7 text-center transition-all ${
                dragOver ? 'border-indigo-500 bg-indigo-50/40' : 'border-slate-300 hover:border-indigo-400'
              }`}
            >
              <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white flex items-center justify-center shadow-sm">
                {uploading ? <Loader2 className="w-6 h-6 animate-spin" /> : <UploadCloud className="w-6 h-6" />}
              </div>
              <h2 className="mt-3 font-display font-bold text-base text-slate-900">
                {uploading ? 'Extracting & Analyzing Resume with AI...' : 'Drop your PDF Resume here'}
              </h2>
              <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
                Supports text-based PDF resumes up to 10 MB. If your PDF is an image scan, switch to &ldquo;Paste Resume Text&rdquo;.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 cursor-pointer transition-colors">
                  <FileText className="w-4 h-4" />
                  <span>Choose PDF File</span>
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    className="hidden"
                    disabled={uploading}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(file);
                      e.target.value = '';
                    }}
                  />
                </label>
                {resume?.fileName && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Active: {resume.fileName}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <textarea
                rows={6}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Paste your resume text here (Name, Summary, Skills, Education, Experience, Projects)..."
                className="w-full p-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={handleAnalyzePastedText}
                disabled={uploading}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 cursor-pointer disabled:opacity-60"
              >
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                Analyze Pasted Resume
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 p-5 flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-indigo-700">Need a Test PDF?</div>
            <h3 className="mt-1 font-display font-bold text-sm text-slate-900">Download Sample PDF Resumes</h3>
            <p className="mt-1 text-xs text-slate-500 leading-relaxed">
              Download a real generated PDF resume and upload it back into the analyzer to test end-to-end extraction.
            </p>
          </div>
          <div className="mt-4 space-y-2">
            {[
              { key: 'data-analyst', label: 'Sample: Data Analyst PDF' },
              { key: 'full-stack', label: 'Sample: Full Stack Dev PDF' },
              { key: 'ai-engineer', label: 'Sample: AI Engineer PDF' },
            ].map((item) => (
              <a
                key={item.key}
                href={`/api/resume/sample/${item.key}`}
                download
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 transition-colors"
              >
                <span>{item.label}</span>
                <Download className="w-3.5 h-3.5" />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Resume Quality Health & AI Auto-Create/Improve Card */}
      {resumeQuality && (
        <div
          className={`rounded-2xl border p-5 sm:p-6 shadow-xs space-y-4 ${
            resumeQuality.needsAiRewrite
              ? 'bg-gradient-to-br from-amber-50/70 via-white to-indigo-50/70 border-amber-200'
              : 'bg-white border-slate-200/90'
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Resume Quality Check</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    resumeQuality.rating === 'Strong'
                      ? 'bg-emerald-100 text-emerald-700'
                      : resumeQuality.rating === 'Fair'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {resumeQuality.score}/100 • {resumeQuality.rating}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600">
                {resumeQuality.needsAiRewrite
                  ? 'Your resume has weak or missing sections for your target career. Let Skill Nova AI rewrite and create a stronger, ATS-ready version.'
                  : 'Your resume structure looks solid! You can still let AI polish phrasing or export a clean ATS PDF anytime.'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleAiImproveResume}
              disabled={improving}
              className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 shadow-sm hover:opacity-95 cursor-pointer disabled:opacity-60"
            >
              {improving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
              {improving ? 'AI Writing Better Resume...' : resumeQuality.needsAiRewrite ? 'AI Fix & Create Improved Resume' : 'AI Polish & Enhance Resume'}
            </button>
          </div>

          {(resumeQuality.issues.length > 0 || resumeQuality.strengths.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {resumeQuality.issues.length > 0 && (
                <div className="p-3.5 rounded-xl bg-white border border-amber-200/80 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" /> Areas to Strengthen
                  </div>
                  <ul className="space-y-1 text-xs text-slate-700">
                    {resumeQuality.issues.map((iss, i) => (
                      <li key={i}>• {iss}</li>
                    ))}
                  </ul>
                </div>
              )}
              {resumeQuality.strengths.length > 0 && (
                <div className="p-3.5 rounded-xl bg-white border border-emerald-200/80 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Current Strengths
                  </div>
                  <ul className="space-y-1 text-xs text-slate-700">
                    {resumeQuality.strengths.map((str, i) => (
                      <li key={i}>• {str}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* AI Generated Improved Resume Preview */}
      {aiDraftResult && (
        <div className="rounded-3xl bg-white border-2 border-indigo-400 shadow-lg p-6 sm:p-7 space-y-5 animate-fade-in">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700">
                <Wand2 className="w-4 h-4" /> AI-Generated Resume Draft ({aiDraftResult.aiProvider})
              </div>
              <h2 className="font-display text-xl font-extrabold text-slate-900 mt-1">
                Quality Score: {aiDraftResult.qualityBefore.score}% → {aiDraftResult.qualityAfter.score}% ({aiDraftResult.qualityAfter.rating})
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setAiDraftResult(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-300 text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={() => handleDownloadResumePdf(aiDraftResult.improvedResume)}
                disabled={downloadingPdf}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Download Polished PDF
              </button>
              <button
                type="button"
                onClick={handleApplyAiResume}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-xs hover:opacity-95 cursor-pointer disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                Apply AI Resume to Profile
              </button>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200/70 space-y-1">
            <div className="text-xs font-bold text-indigo-800">What AI Improved:</div>
            <ul className="text-xs text-indigo-950 space-y-0.5">
              {aiDraftResult.improvementsMade.map((m, i) => (
                <li key={i}>• {m}</li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="font-bold text-slate-900">Rewritten Headline &amp; Summary</div>
              <div className="font-semibold text-indigo-700">{aiDraftResult.improvedResume.headline}</div>
              <p className="text-slate-700 leading-relaxed">{aiDraftResult.improvedResume.summary}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="font-bold text-slate-900">Enhanced Experience &amp; Projects</div>
              {aiDraftResult.improvedResume.experience.map((e, i) => (
                <div key={i} className="text-slate-700">
                  <strong>{e.role}</strong>: {e.highlights}
                </div>
              ))}
              {aiDraftResult.improvedResume.projects.map((p, i) => (
                <div key={i} className="text-slate-700">
                  <strong>{p.title}</strong>: {p.description}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {resume?.aiInsights && (
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-blue-50 via-indigo-50 to-violet-50 border border-indigo-200/80 flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-indigo-700">AI Resume Assessment</div>
            <p className="text-sm text-slate-700 mt-0.5 leading-relaxed">{resume.aiInsights}</p>
          </div>
        </div>
      )}

      {currentData && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
            <h3 className="font-display font-bold text-base text-slate-900 mb-4">Candidate Summary &amp; Contact</h3>
            {editing ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={draft.candidateName}
                    onChange={(e) => setDraft({ ...draft, candidateName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Headline</label>
                  <input
                    type="text"
                    value={draft.headline}
                    onChange={(e) => setDraft({ ...draft, headline: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Email</label>
                  <input
                    type="email"
                    value={draft.email}
                    onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
                  <input
                    type="text"
                    value={draft.phone}
                    onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Professional Summary</label>
                  <textarea
                    rows={3}
                    value={draft.summary}
                    onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <div className="text-lg font-bold text-slate-900">{currentData.candidateName || studentState.user.name}</div>
                    {currentData.headline && <div className="text-sm text-indigo-700 font-medium">{currentData.headline}</div>}
                  </div>
                  <div className="text-xs text-slate-500">
                    {currentData.email} {currentData.phone ? `• ${currentData.phone}` : ''}
                  </div>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {currentData.summary || 'No summary extracted yet. Click "Edit Extracted Info" or use "AI Fix & Create Improved Resume".'}
                </p>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-display font-bold text-base text-slate-900">
                  Extracted &amp; Synchronized Skills ({currentData.skills?.length || 0})
                </h3>
                <p className="text-xs text-slate-500">Skills automatically synchronize with Skill Gap Detector and Career Roadmap.</p>
              </div>
            </div>

            {editing && (
              <div className="mb-5 p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Add Skill</label>
                  <input
                    type="text"
                    value={newSkillName}
                    onChange={(e) => setNewSkillName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkillToDraft())}
                    placeholder="e.g. Power BI, TypeScript, Docker, PyTorch..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  />
                </div>
                <div className="w-full sm:w-44">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Proficiency: {newSkillScore}%</label>
                  <input
                    type="range"
                    min="20"
                    max="95"
                    value={newSkillScore}
                    onChange={(e) => setNewSkillScore(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
                <button
                  type="button"
                  onClick={addSkillToDraft}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Skill
                </button>
              </div>
            )}

            {currentData.skills && currentData.skills.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {currentData.skills.map((skill, idx) => (
                  <div key={`${skill.name}-${idx}`} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-slate-900">{skill.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {skill.category} • {skill.verified ? 'Quiz Verified' : skill.source}
                        </div>
                      </div>
                      {editing ? (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              skills: draft.skills.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      ) : (
                        <span className="text-xs font-bold text-indigo-700 tabular-nums">{skill.proficiencyScore}%</span>
                      )}
                    </div>
                    {editing ? (
                      <div className="mt-2 flex items-center gap-2">
                        <input
                          type="range"
                          min="15"
                          max="100"
                          value={skill.proficiencyScore}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            const next = [...draft.skills];
                            next[idx] = {
                              ...next[idx],
                              proficiencyScore: val,
                              level: val >= 78 ? 'advanced' : val >= 55 ? 'intermediate' : 'beginner',
                            };
                            setDraft({ ...draft, skills: next });
                          }}
                          className="flex-1 accent-indigo-600"
                        />
                        <span className="text-xs font-bold text-slate-700 w-9 text-right tabular-nums">
                          {skill.proficiencyScore}%
                        </span>
                      </div>
                    ) : (
                      <div className="mt-2 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-blue-600 to-violet-600"
                          style={{ width: `${skill.proficiencyScore}%` }}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No skills extracted yet. Upload a PDF resume or add skills in Edit mode.</p>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4.5 h-4.5 text-indigo-600" />
                  <h3 className="font-display font-bold text-base text-slate-900">Education</h3>
                </div>
                {editing && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        education: [...draft.education, { id: `edu-${Date.now()}`, degree: '', institution: '', period: '', gpa: '' }],
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                )}
              </div>
              <div className="space-y-3">
                {currentData.education?.length > 0 ? (
                  currentData.education.map((edu, idx) =>
                    editing ? (
                      <div key={edu.id || idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="flex justify-between gap-2">
                          <input
                            type="text"
                            placeholder="Degree (e.g. B.S. Computer Science)"
                            value={edu.degree}
                            onChange={(e) => {
                              const next = [...draft.education];
                              next[idx] = { ...next[idx], degree: e.target.value };
                              setDraft({ ...draft, education: next });
                            }}
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => setDraft({ ...draft, education: draft.education.filter((_, i) => i !== idx) })}
                            className="text-rose-500 p-1 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            placeholder="Institution"
                            value={edu.institution}
                            onChange={(e) => {
                              const next = [...draft.education];
                              next[idx] = { ...next[idx], institution: e.target.value };
                              setDraft({ ...draft, education: next });
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                          <input
                            type="text"
                            placeholder="Period (e.g. 2023-2027)"
                            value={edu.period}
                            onChange={(e) => {
                              const next = [...draft.education];
                              next[idx] = { ...next[idx], period: e.target.value };
                              setDraft({ ...draft, education: next });
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                          <input
                            type="text"
                            placeholder="GPA (optional)"
                            value={edu.gpa || ''}
                            onChange={(e) => {
                              const next = [...draft.education];
                              next[idx] = { ...next[idx], gpa: e.target.value };
                              setDraft({ ...draft, education: next });
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                        </div>
                      </div>
                    ) : (
                      <div key={edu.id || idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                        <div className="font-semibold text-sm text-slate-900">{edu.degree}</div>
                        <div className="text-xs text-slate-600 mt-0.5">{edu.institution}</div>
                        {(edu.period || edu.gpa) && (
                          <div className="text-[11px] text-slate-500 mt-1">
                            {edu.period} {edu.gpa ? `• GPA: ${edu.gpa}` : ''}
                          </div>
                        )}
                      </div>
                    )
                  )
                ) : (
                  <p className="text-xs text-slate-500">No education records extracted.</p>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Award className="w-4.5 h-4.5 text-violet-600" />
                  <h3 className="font-display font-bold text-base text-slate-900">Certifications</h3>
                </div>
                {editing && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        certifications: [...draft.certifications, { id: `cert-${Date.now()}`, name: '', issuer: '', year: '' }],
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                )}
              </div>
              <div className="space-y-3">
                {currentData.certifications?.length > 0 ? (
                  currentData.certifications.map((cert, idx) =>
                    editing ? (
                      <div key={cert.id || idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Certificate Name"
                            value={cert.name}
                            onChange={(e) => {
                              const next = [...draft.certifications];
                              next[idx] = { ...next[idx], name: e.target.value };
                              setDraft({ ...draft, certifications: next });
                            }}
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => setDraft({ ...draft, certifications: draft.certifications.filter((_, i) => i !== idx) })}
                            className="text-rose-500 p-1 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <input
                            type="text"
                            placeholder="Issuer"
                            value={cert.issuer}
                            onChange={(e) => {
                              const next = [...draft.certifications];
                              next[idx] = { ...next[idx], issuer: e.target.value };
                              setDraft({ ...draft, certifications: next });
                            }}
                            className="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                          <input
                            type="text"
                            placeholder="Year"
                            value={cert.year}
                            onChange={(e) => {
                              const next = [...draft.certifications];
                              next[idx] = { ...next[idx], year: e.target.value };
                              setDraft({ ...draft, certifications: next });
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                        </div>
                      </div>
                    ) : (
                      <div key={cert.id || idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-semibold text-sm text-slate-900">{cert.name}</div>
                          <div className="text-xs text-slate-500">{cert.issuer}</div>
                        </div>
                        {cert.year && (
                          <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-xs font-medium text-slate-600">
                            {cert.year}
                          </span>
                        )}
                      </div>
                    )
                  )
                ) : (
                  <p className="text-xs text-slate-500">No certifications extracted.</p>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Briefcase className="w-4.5 h-4.5 text-blue-600" />
                  <h3 className="font-display font-bold text-base text-slate-900">Experience</h3>
                </div>
                {editing && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        experience: [...draft.experience, { id: `exp-${Date.now()}`, role: '', company: '', duration: '', highlights: '', technologies: [], technologiesText: '' }],
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                )}
              </div>
              <div className="space-y-3">
                {currentData.experience?.length > 0 ? (
                  currentData.experience.map((exp, idx) =>
                    editing ? (
                      <div key={exp.id || idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Role"
                            value={exp.role}
                            onChange={(e) => {
                              const next = [...draft.experience];
                              next[idx] = { ...next[idx], role: e.target.value };
                              setDraft({ ...draft, experience: next });
                            }}
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                          <input
                            type="text"
                            placeholder="Company"
                            value={exp.company}
                            onChange={(e) => {
                              const next = [...draft.experience];
                              next[idx] = { ...next[idx], company: e.target.value };
                              setDraft({ ...draft, experience: next });
                            }}
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => setDraft({ ...draft, experience: draft.experience.filter((_, i) => i !== idx) })}
                            className="text-rose-500 p-1 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            placeholder="Duration (e.g. May 2025 - Jul 2025)"
                            value={exp.duration || ''}
                            onChange={(e) => {
                              const next = [...draft.experience];
                              next[idx] = { ...next[idx], duration: e.target.value };
                              setDraft({ ...draft, experience: next });
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                          <input
                            type="text"
                            placeholder="Technologies (comma-separated)"
                            value={exp.technologiesText ?? (exp.technologies || []).join(', ')}
                            onChange={(e) => {
                              const next = [...draft.experience];
                              next[idx] = { ...next[idx], technologiesText: e.target.value };
                              setDraft({ ...draft, experience: next });
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                        </div>
                        <textarea
                          rows={2}
                          placeholder="Key highlights & achievements"
                          value={exp.highlights}
                          onChange={(e) => {
                            const next = [...draft.experience];
                            next[idx] = { ...next[idx], highlights: e.target.value };
                            setDraft({ ...draft, experience: next });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                      </div>
                    ) : (
                      <div key={exp.id || idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-semibold text-sm text-slate-900">
                            {exp.role} <span className="text-indigo-700 font-medium">@ {exp.company}</span>
                          </div>
                          {exp.duration && <span className="text-[11px] text-slate-500 shrink-0">{exp.duration}</span>}
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{exp.highlights}</p>
                      </div>
                    )
                  )
                ) : (
                  <p className="text-xs text-slate-500">No work/internship experience extracted.</p>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <FolderGit2 className="w-4.5 h-4.5 text-emerald-600" />
                  <h3 className="font-display font-bold text-base text-slate-900">Resume Projects</h3>
                </div>
                {editing && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        projects: [...draft.projects, { id: `rp-${Date.now()}`, title: '', description: '', technologies: [], technologiesText: '' }],
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                )}
              </div>
              <div className="space-y-3">
                {currentData.projects?.length > 0 ? (
                  currentData.projects.map((proj, idx) =>
                    editing ? (
                      <div key={proj.id || idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Project Title"
                            value={proj.title}
                            onChange={(e) => {
                              const next = [...draft.projects];
                              next[idx] = { ...next[idx], title: e.target.value };
                              setDraft({ ...draft, projects: next });
                            }}
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => setDraft({ ...draft, projects: draft.projects.filter((_, i) => i !== idx) })}
                            className="text-rose-500 p-1 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <input
                          type="text"
                          placeholder="Technologies (comma-separated, e.g. Python, SQL)"
                          value={proj.technologiesText ?? (proj.technologies || []).join(', ')}
                          onChange={(e) => {
                            const next = [...draft.projects];
                            next[idx] = { ...next[idx], technologiesText: e.target.value };
                            setDraft({ ...draft, projects: next });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                        <textarea
                          rows={2}
                          placeholder="Description & impact"
                          value={proj.description}
                          onChange={(e) => {
                            const next = [...draft.projects];
                            next[idx] = { ...next[idx], description: e.target.value };
                            setDraft({ ...draft, projects: next });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                      </div>
                    ) : (
                      <div key={proj.id || idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                        <div className="font-semibold text-sm text-slate-900">{proj.title}</div>
                        <p className="text-xs text-slate-600 leading-relaxed">{proj.description}</p>
                        {proj.technologies?.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {proj.technologies.map((tech) => (
                              <span key={tech} className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-medium text-slate-700">
                                {tech}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  )
                ) : (
                  <p className="text-xs text-slate-500">No projects extracted.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Save Bar while editing */}
      {editing && (
        <div className="sticky bottom-4 z-20 bg-slate-900 text-white rounded-2xl px-5 py-3.5 shadow-xl flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs sm:text-sm font-medium">
            Editing extracted resume details — save to update your Skill Gaps &amp; Career Readiness.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                if (resume) setDraft(makeDraftFromResume(resume));
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 cursor-pointer"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={handleSaveEdits}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-blue-500 to-violet-500 text-white cursor-pointer disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Save &amp; Sync
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
