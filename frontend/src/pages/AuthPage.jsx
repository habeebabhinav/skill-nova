import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  FileText,
  Target,
  ClipboardCheck,
  SlidersHorizontal,
  ArrowRight,
  Loader2,
  AlertCircle,
  Zap,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    targetCareerId: 'data-analyst',
    experienceLevel: 'intermediate',
    university: '',
    weeklyStudyHours: 10,
  });
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState('');

  const { login, register, loginDemo, careers } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
      } else {
        await register(form);
      }
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    setError('');
    setDemoLoading(true);
    try {
      await loginDemo(false);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Could not sign into demo workspace.');
    } finally {
      setDemoLoading(false);
    }
  };

  const careerOptions =
    careers.length > 0
      ? careers
      : [
          { id: 'data-analyst', title: 'Data Analyst' },
          { id: 'full-stack-developer', title: 'Full Stack Developer' },
          { id: 'python-developer', title: 'Python Developer' },
          { id: 'ai-engineer', title: 'AI Engineer' },
          { id: 'software-developer', title: 'Software Developer' },
        ];

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-slate-50">
      <div className="lg:col-span-6 xl:col-span-7 bg-gradient-to-br from-blue-700 via-indigo-700 to-violet-800 text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-28 -right-24 w-96 h-96 bg-blue-400/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -left-24 w-96 h-96 bg-violet-400/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/25 flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="font-display font-extrabold text-2xl tracking-tight">Skill Nova</span>
              <div className="text-xs text-blue-100 font-medium">Personalised Learning Gap Identifier</div>
            </div>
          </div>

          <h1 className="mt-10 font-display text-3xl sm:text-4xl xl:text-5xl font-extrabold tracking-tight leading-tight">
            Don&apos;t Just Learn More.
            <br />
            <span className="text-blue-200">Learn What You&apos;re Missing.</span>
          </h1>
          <p className="mt-4 text-blue-100/90 text-base sm:text-lg max-w-xl leading-relaxed">
            Upload your PDF resume, benchmark your exact skill gaps against target tech careers, verify mastery with
            adaptive quizzes, and follow a personalized roadmap to become job-ready.
          </p>

          <div className="mt-10 grid sm:grid-cols-2 gap-4 max-w-2xl">
            {[
              {
                icon: FileText,
                title: 'AI Resume Analyzer',
                desc: 'Extract skills, experience, education & projects from PDF resumes with full editing.',
              },
              {
                icon: Target,
                title: 'Precision Skill Gap Detector',
                desc: 'Pinpoint matched, weak, and critical missing skills with weighted career benchmarks.',
              },
              {
                icon: ClipboardCheck,
                title: 'Skill Verification Quizzes',
                desc: 'Adaptive MCQs grade your real proficiency and automatically flag weak topics.',
              },
              {
                icon: SlidersHorizontal,
                title: 'Readiness Simulator',
                desc: 'Forecast exact score gains before completing roadmap weeks, quizzes, or projects.',
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 shadow-[0_10px_24px_-12px_rgba(15,23,42,0.4),inset_0_1px_0_rgba(255,255,255,0.22)]">
                <Icon className="w-5 h-5 text-blue-200" />
                <h3 className="mt-2.5 font-display font-bold text-sm">{title}</h3>
                <p className="mt-1 text-xs text-blue-100/85 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 mt-10 pt-6 border-t border-white/15 flex flex-wrap items-center justify-between gap-4 text-xs text-blue-100">
          <span>Supports 5 Career Tracks: Data Analyst • Full Stack • Python • AI Engineer • Software Dev</span>
          <span className="px-2.5 py-1 rounded-full bg-white/15 font-medium">Real Synchronized Persistence</span>
        </div>
      </div>

      <div className="lg:col-span-6 xl:col-span-5 flex items-center justify-center p-6 sm:p-10 lg:p-12">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-[0_20px_50px_-15px_rgba(30,41,59,0.16),0_2px_8px_rgba(15,23,42,0.04),inset_0_1px_0_rgba(255,255,255,0.95)] border border-slate-200/80 p-7 sm:p-8">
          <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50 via-indigo-50 to-violet-50 border border-indigo-200/70 shadow-depth-well mb-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700">
                  <Zap className="w-3.5 h-3.5" />
                  Instant Demo Account
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  Explore pre-loaded resume analysis, gaps, roadmap &amp; quizzes as <strong>Aarav Sharma</strong>.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDemo}
              disabled={demoLoading}
              className="mt-3 w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 shadow-depth-btn hover:-translate-y-px active:translate-y-px transition-all cursor-pointer disabled:opacity-60"
            >
              {demoLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {demoLoading ? 'Loading Demo Workspace...' : 'Continue as Demo Student'}
            </button>
            <p className="mt-2 text-[11px] text-center text-slate-500">
              Demo credentials: <code>aarav.sharma@skillnova.edu</code> / <code>Demo@2026</code>
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                mode === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                mode === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Register Student
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Maya Patel"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Address</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="student@university.edu"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-2.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Target Career</label>
                    <select
                      value={form.targetCareerId}
                      onChange={(e) => setForm({ ...form, targetCareerId: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {careerOptions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Current Level</label>
                    <select
                      value={form.experienceLevel}
                      onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">University / College (Optional)</label>
                  <input
                    type="text"
                    value={form.university}
                    onChange={(e) => setForm({ ...form, university: e.target.value })}
                    placeholder="e.g. Georgia Tech"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{mode === 'login' ? 'Sign In to Dashboard' : 'Create Account'}</span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
