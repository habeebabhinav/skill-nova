import { useEffect, useState } from 'react';
import { UserCircle, Save, Loader2, Sparkles, RotateCcw, KeyRound, Lock } from 'lucide-react';
import { apiRequest, getRuntimeAiConfig, setRuntimeAiConfig } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { studentState, careers, applySyncedState, refreshState, loginDemo, showToast } = useAuth();
  const user = studentState?.user;

  const [form, setForm] = useState({
    name: '',
    headline: '',
    university: '',
    graduationYear: '',
    location: '',
    bio: '',
    targetCareerId: 'data-analyst',
    experienceLevel: 'intermediate',
    weeklyStudyHours: 10,
  });

  const [aiCfg, setAiCfg] = useState(() => getRuntimeAiConfig());
  const [saving, setSaving] = useState(false);
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '' });
  const [changingPwd, setChangingPwd] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        headline: user.headline || '',
        university: user.university || '',
        graduationYear: user.graduationYear || '',
        location: user.location || '',
        bio: user.bio || '',
        targetCareerId: user.targetCareerId || 'data-analyst',
        experienceLevel: user.experienceLevel || 'intermediate',
        weeklyStudyHours: user.weeklyStudyHours || 10,
      });
    }
  }, [user]);

  if (!user) return null;

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const careerChanged = form.targetCareerId !== user.targetCareerId;
      const res = await apiRequest('/api/auth/profile', {
        method: 'PUT',
        body: form,
      });
      if (careerChanged) {
        const switched = await apiRequest('/api/careers/select', {
          method: 'POST',
          body: { careerId: form.targetCareerId, regenerateRoadmap: true },
        });
        applySyncedState(switched);
      } else {
        await refreshState();
      }
      showToast(res.message || 'Profile saved and synchronized!');
    } catch (err) {
      showToast(err.message || 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleApplyAiConfig = () => {
    setRuntimeAiConfig(aiCfg.provider, aiCfg.apiKey);
    refreshState();
    showToast(
      aiCfg.provider && aiCfg.apiKey
        ? `Session AI configured to use ${aiCfg.provider.toUpperCase()}.`
        : 'Switched back to Skill Nova Built-in AI Engine.'
    );
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setChangingPwd(true);
    try {
      const res = await apiRequest('/api/auth/password', {
        method: 'PUT',
        body: pwdForm,
      });
      setPwdForm({ currentPassword: '', newPassword: '' });
      showToast(res.message || 'Password updated successfully.');
    } catch (err) {
      showToast(err.message || 'Could not update password.', 'error');
    } finally {
      setChangingPwd(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">Student Profile &amp; Career Settings</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Manage your student background, weekly study pace, target career track, and optional external AI provider.
          </p>
        </div>
        {user.isDemo && (
          <button
            type="button"
            onClick={() => loginDemo(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
          </button>
        )}
      </div>

      <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-5">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <UserCircle className="w-5 h-5 text-indigo-600" />
          <h2 className="font-display font-bold text-base text-slate-900">Personal &amp; Academic Details</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Address (Read-Only)</label>
            <input
              type="email"
              disabled
              value={user.email}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Profile Headline</label>
            <input
              type="text"
              value={form.headline}
              onChange={(e) => setForm({ ...form, headline: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">University / College</label>
            <input
              type="text"
              value={form.university}
              onChange={(e) => setForm({ ...form, university: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Graduation Year</label>
              <input
                type="text"
                value={form.graduationYear}
                onChange={(e) => setForm({ ...form, graduationYear: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Location</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Target Career Track</label>
            <select
              value={form.targetCareerId}
              onChange={(e) => setForm({ ...form, targetCareerId: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {careers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Experience Level</label>
              <select
                value={form.experienceLevel}
                onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Study Hrs / Week</label>
              <input
                type="number"
                min="1"
                max="60"
                value={form.weeklyStudyHours}
                onChange={(e) => setForm({ ...form, weeklyStudyHours: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Career Goals &amp; Bio</label>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 shadow-xs hover:opacity-95 cursor-pointer disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save &amp; Synchronize Profile
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4.5 h-4.5 text-violet-600" />
            <h2 className="font-display font-bold text-base text-slate-900">AI Engine Configuration (Optional)</h2>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" /> {studentState.aiStatus?.provider}
          </span>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          Skill Nova works automatically out-of-the-box with its built-in Career Intelligence Engine. You can optionally connect a Google Gemini or OpenAI API key for live LLM resume parsing and quiz enrichment (stored only in your browser tab memory).
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={aiCfg.provider}
            onChange={(e) => setAiCfg({ ...aiCfg, provider: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="">Built-in AI Engine (Default)</option>
            <option value="gemini">Google Gemini API</option>
            <option value="openai">OpenAI API</option>
          </select>
          <input
            type="password"
            placeholder="Optional API key for this session..."
            value={aiCfg.apiKey}
            disabled={!aiCfg.provider}
            onChange={(e) => setAiCfg({ ...aiCfg, apiKey: e.target.value })}
            className="sm:col-span-2 px-3.5 py-2 rounded-xl border border-slate-300 text-sm disabled:bg-slate-50"
          />
        </div>
        <button
          type="button"
          onClick={handleApplyAiConfig}
          className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
        >
          Apply AI Mode
        </button>
      </div>

      <form onSubmit={handleChangePassword} className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Lock className="w-4.5 h-4.5 text-indigo-600" />
          <h2 className="font-display font-bold text-base text-slate-900">Account Security &amp; Password</h2>
        </div>
        {user.isDemo && (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            You are signed into the shared demo profile. Password changes apply until demo data is reset.
          </p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Current Password</label>
            <input
              type="password"
              required
              value={pwdForm.currentPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
              placeholder="Enter current password"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={pwdForm.newPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
              placeholder="Minimum 6 characters"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={changingPwd}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer disabled:opacity-60"
        >
          {changingPwd && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          Update Password
        </button>
      </form>
    </div>
  );
}
