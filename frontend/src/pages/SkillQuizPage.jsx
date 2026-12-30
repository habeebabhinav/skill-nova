import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ClipboardCheck,
  Sparkles,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Loader2,
  ShieldCheck,
  AlertTriangle,
  History,
  RotateCcw,
  BookOpen,
  Map,
  X,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

function RichInlineText({ text }) {
  if (!text) return null;
  const tokens = String(text).split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <>
      {tokens.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <strong key={i} className="font-bold text-slate-950">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith('`') && part.endsWith('`')) {
          return (
            <code
              key={i}
              className="px-1.5 py-0.5 mx-0.5 rounded-md bg-slate-100 text-indigo-700 font-mono text-[0.88em] border border-slate-200/80"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

export default function SkillQuizPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { studentState, applySyncedState, showToast } = useAuth();

  const career = studentState?.career;
  const quizAttempts = studentState?.quizAttempts || [];

  const [focusSkill, setFocusSkill] = useState(searchParams.get('skill') || 'auto');
  const [difficulty, setDifficulty] = useState('adaptive');
  const [count, setCount] = useState(4);

  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [quizResult, setQuizResult] = useState(null);

  useEffect(() => {
    const paramSkill = searchParams.get('skill');
    if (paramSkill) setFocusSkill(paramSkill);
  }, [searchParams]);

  if (!studentState) return null;

  const availableSkills = career?.requiredSkills?.map((r) => r.name) || [];

  const handleStartQuiz = async () => {
    setGenerating(true);
    setQuizResult(null);
    setAnswers({});
    setCurrentIdx(0);
    try {
      const quiz = await apiRequest('/api/quizzes/generate', {
        method: 'POST',
        body: { focusSkill, difficulty, count },
      });
      setActiveQuiz(quiz);
    } catch (err) {
      showToast(err.message || 'Could not generate quiz.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    const unanswered = activeQuiz.questions.filter((q) => answers[q.id] === undefined);
    if (unanswered.length > 0) {
      showToast(`Please answer all ${activeQuiz.questions.length} questions (${unanswered.length} remaining).`, 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/api/quizzes/submit', {
        method: 'POST',
        body: { quizId: activeQuiz.quizId, answers },
      });
      setQuizResult(res.result);
      setActiveQuiz(null);
      applySyncedState(res);
      showToast(`Quiz graded: ${res.result.attempt.scorePercent}%! Skill assessments updated.`);
    } catch (err) {
      showToast(err.message || 'Failed to submit quiz.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const currentQuestion = activeQuiz?.questions?.[currentIdx];
  const answeredCount = activeQuiz ? Object.keys(answers).length : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">Skill Verification Quiz</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Verify your proficiency in <strong>{career.title}</strong> skills. Passing updates your Verified badges; missed areas update your priority gaps.
        </p>
      </div>

      {!activeQuiz && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4.5 h-4.5 text-indigo-600" />
              <h2 className="font-display font-bold text-base text-slate-900">Configure Verification Assessment</h2>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5" /> Non-Repeatable Question Engine
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Focus Skill</label>
              <select
                value={focusSkill}
                onChange={(e) => setFocusSkill(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-500"
              >
                <option value="auto">Adaptive (Target My Priority Gaps)</option>
                {availableSkills.map((sk) => (
                  <option key={sk} value={sk}>
                    {sk}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Proficiency Level</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-500"
              >
                <option value="adaptive">Adaptive ({studentState.user.experienceLevel})</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Questions</label>
              <select
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-indigo-500"
              >
                <option value={4}>4 Questions (Quick Check)</option>
                <option value={6}>6 Questions (Standard)</option>
                <option value={8}>8 Questions (Deep Verification)</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleStartQuiz}
            disabled={generating}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 shadow-sm hover:opacity-95 cursor-pointer disabled:opacity-60"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardCheck className="w-4 h-4" />}
            {generating ? 'Preparing Quiz...' : 'Start Skill Verification Quiz'}
          </button>
        </div>
      )}

      {activeQuiz && currentQuestion && (
        <div className="bg-white rounded-3xl border border-indigo-200/80 shadow-md p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                {activeQuiz.careerTitle} • {activeQuiz.focusSkill}
              </div>
              <div className="text-sm font-semibold text-slate-600 mt-0.5">
                Question {currentIdx + 1} of {activeQuiz.questions.length} ({answeredCount} answered)
              </div>
              {activeQuiz.skillMatchNote && (
                <div className="text-[11px] text-slate-500 mt-0.5">{activeQuiz.skillMatchNote}</div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                100% Fresh
              </span>
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                {currentQuestion.skill}
              </span>
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 capitalize">
                {currentQuestion.difficulty}
              </span>
              <button
                type="button"
                onClick={() => {
                  setActiveQuiz(null);
                  setAnswers({});
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 border border-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
            </div>
          </div>

          <div className="flex gap-1.5">
            {activeQuiz.questions.map((q, idx) => (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`h-2 flex-1 rounded-full transition-all cursor-pointer ${
                  idx === currentIdx
                    ? 'bg-indigo-600'
                    : answers[q.id] !== undefined
                      ? 'bg-emerald-500'
                      : 'bg-slate-200'
                }`}
              />
            ))}
          </div>

          <h3 className="font-display font-bold text-lg sm:text-xl text-slate-900 leading-snug">
            <RichInlineText text={currentQuestion.question} />
          </h3>

          <div className="space-y-3">
            {currentQuestion.options.map((opt, optIdx) => {
              const selected = answers[currentQuestion.id] === optIdx;
              return (
                <button
                  key={optIdx}
                  type="button"
                  onClick={() => setAnswers({ ...answers, [currentQuestion.id]: optIdx })}
                  className={`w-full text-left p-4 rounded-2xl border transition-all flex items-start gap-3 cursor-pointer ${
                    selected
                      ? 'bg-indigo-50 border-indigo-500 ring-2 ring-indigo-500/20 text-indigo-950 font-semibold'
                      : 'bg-slate-50/70 border-slate-200 hover:border-indigo-300 text-slate-800'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                      selected ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-300 text-slate-600'
                    }`}
                  >
                    {String.fromCharCode(65 + optIdx)}
                  </span>
                  <span className="text-sm leading-relaxed">
                    <RichInlineText text={opt} />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              disabled={currentIdx === 0}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-300 text-slate-700 disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>

            <div className="flex items-center gap-2">
              {currentIdx < activeQuiz.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(activeQuiz.questions.length - 1, i + 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                >
                  Next Question <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : null}

              <button
                type="button"
                onClick={handleSubmitQuiz}
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-sm hover:opacity-95 cursor-pointer disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Submit &amp; Verify Skills ({answeredCount}/{activeQuiz.questions.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {quizResult && (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">Assessment Complete</span>
              <h2 className="font-display text-2xl font-extrabold text-slate-900 mt-1">
                Score: {quizResult.attempt.scorePercent}% ({quizResult.attempt.correctCount}/{quizResult.attempt.totalQuestions} Correct)
              </h2>
              <div className="flex flex-wrap gap-2 mt-3">
                {quizResult.verifiedSkills.map((sk) => (
                  <span key={sk} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <ShieldCheck className="w-3.5 h-3.5" /> {sk} Verified
                  </span>
                ))}
                {quizResult.weakAreas.map((sk) => (
                  <span key={sk} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                    <AlertTriangle className="w-3.5 h-3.5" /> Weak Area: {sk}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              {quizResult.weakAreas.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => navigate(`/learn?skill=${encodeURIComponent(quizResult.weakAreas[0])}`)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" /> Study {quizResult.weakAreas[0]} Here
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/roadmap')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 cursor-pointer"
                  >
                    <Map className="w-3.5 h-3.5" /> Practice in Roadmap
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleStartQuiz}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Take Another Quiz
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-display font-bold text-sm text-slate-900">Question-by-Question Review &amp; Explanations</h3>
            {quizResult.review.map((item, idx) => (
              <div
                key={item.id}
                className={`p-4 rounded-2xl border ${
                  item.isCorrect ? 'bg-emerald-50/40 border-emerald-200' : 'bg-rose-50/40 border-rose-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="font-semibold text-sm text-slate-900">
                    {idx + 1}. <RichInlineText text={item.question} />
                  </div>
                  <span className="shrink-0 inline-flex items-center gap-1 text-xs font-bold">
                    {item.isCorrect ? (
                      <span className="text-emerald-700 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> Correct
                      </span>
                    ) : (
                      <span className="text-rose-700 inline-flex items-center gap-1">
                        <XCircle className="w-4 h-4" /> Incorrect
                      </span>
                    )}
                  </span>
                </div>
                <div className="mt-2 text-xs space-y-1">
                  <div className="text-slate-600">
                    Your Answer: <strong><RichInlineText text={item.options[item.selectedIndex] ?? 'None'} /></strong>
                  </div>
                  {!item.isCorrect && (
                    <div className="text-emerald-800">
                      Correct Answer: <strong><RichInlineText text={item.options[item.correctIndex]} /></strong>
                    </div>
                  )}
                  <p className="text-slate-700 pt-1 leading-relaxed">
                    <RichInlineText text={item.explanation} />
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <History className="w-4.5 h-4.5 text-indigo-600" />
          <h2 className="font-display font-bold text-base text-slate-900">Quiz Attempt History</h2>
        </div>

        {quizAttempts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {quizAttempts.map((att) => (
              <div key={att._id} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-700">{att.focusSkill}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-bold tabular-nums ${
                      att.scorePercent >= 70 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {att.scorePercent}%
                  </span>
                </div>
                <div className="text-xs text-slate-600">
                  {att.correctCount}/{att.totalQuestions} correct • {att.careerTitle}
                </div>
                <div className="text-[11px] text-slate-400">
                  {new Date(att.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">No verification attempts recorded yet.</p>
        )}
      </div>
    </div>
  );
}
