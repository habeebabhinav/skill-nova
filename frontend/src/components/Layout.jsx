import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Target,
  BookOpen,
  Terminal,
  Map,
  ClipboardCheck,
  FolderKanban,
  SlidersHorizontal,
  UserCircle,
  LogOut,
  Menu,
  X,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Info,
  Briefcase,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/resume', label: 'Resume Analyzer', icon: FileText },
  { to: '/skill-gaps', label: 'Skill Gap Analysis', icon: Target },
  { to: '/learn', label: 'Learn Skills', icon: BookOpen },
  { to: '/practice', label: 'Practice Lab', icon: Terminal },
  { to: '/roadmap', label: 'Career Roadmap', icon: Map },
  { to: '/quiz', label: 'Skill Quiz', icon: ClipboardCheck },
  { to: '/projects', label: 'Project Recommendations', icon: FolderKanban },
  { to: '/simulator', label: 'Readiness Simulator', icon: SlidersHorizontal },
  { to: '/profile', label: 'Profile & Career', icon: UserCircle },
];

export default function Layout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { studentState, logout, toasts, dismissToast } = useAuth();
  const navigate = useNavigate();

  const user = studentState?.user;
  const career = studentState?.career;
  const readinessScore = studentState?.readiness?.overallScore ?? 0;
  const readinessTier = studentState?.readiness?.tier?.label ?? 'Emerging';

  const handleLogout = async () => {
    await logout();
    navigate('/auth');
  };

  const SidebarBody = () => (
    <div className="flex flex-col h-full bg-gradient-to-b from-white via-white to-slate-50/90 border-r border-slate-200/80 shadow-[4px_0_24px_-14px_rgba(15,23,42,0.14)]">
      <div className="px-5 py-5 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 flex items-center justify-center shadow-[0_6px_16px_-3px_rgba(79,70,229,0.45),inset_0_1px_0_rgba(255,255,255,0.3)] ring-1 ring-indigo-500/20 shrink-0">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="font-display font-extrabold text-lg tracking-tight text-slate-900 leading-tight">
              Skill <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-violet-600">Nova</span>
            </div>
            <p className="text-[11px] text-slate-500 truncate">Learn What You&apos;re Missing</p>
          </div>
        </div>
      </div>

      {career && (
        <div className="mx-4 mt-4 p-3.5 rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 text-white shadow-[0_12px_24px_-8px_rgba(79,70,229,0.55),inset_0_1px_0_rgba(255,255,255,0.28)] ring-1 ring-white/15">
          <div className="flex items-center justify-between text-[11px] font-medium text-blue-100 uppercase tracking-wider">
            <span>Target Track</span>
            <span className="px-2 py-0.5 rounded-full bg-white/15 backdrop-blur-xs border border-white/15 text-white font-semibold tabular-nums">
              {readinessScore}% Ready
            </span>
          </div>
          <div className="mt-1 font-display font-bold text-sm truncate">{career.title}</div>
          <div className="mt-2 w-full bg-black/20 rounded-full h-1.5 overflow-hidden shadow-inner">
            <div
              className="bg-gradient-to-r from-cyan-200 via-white to-white h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(4, readinessScore))}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-blue-100">
            <span>{readinessTier}</span>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigate('/profile');
              }}
              className="underline hover:text-white cursor-pointer"
            >
              Switch
            </button>
          </div>
        </div>
      )}

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-gradient-to-r from-blue-50 via-indigo-50/90 to-violet-50 text-indigo-700 font-semibold border border-indigo-200/80 shadow-[0_3px_10px_-3px_rgba(79,70,229,0.22),inset_0_1px_0_rgba(255,255,255,0.9)]'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900 hover:shadow-xs border border-transparent hover:border-slate-200/70'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={`w-4.5 h-4.5 shrink-0 ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                <span className="truncate">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-200/70 bg-slate-50/80">
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white border border-slate-200/80 shadow-xs">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-600 to-violet-600 text-white flex items-center justify-center font-bold text-sm shadow-[0_3px_8px_-2px_rgba(79,70,229,0.45),inset_0_1px_0_rgba(255,255,255,0.3)] shrink-0">
            {(user?.name || 'S').slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-800 truncate">{user?.name || 'Student'}</p>
            <p className="text-xs text-slate-500 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-2 w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200/70 border border-transparent transition-all cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex">
      <aside className="hidden lg:block w-68 shrink-0 sticky top-0 h-screen">
        <SidebarBody />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarBody />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-slate-200/80 shadow-[0_4px_20px_-10px_rgba(15,23,42,0.1)] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
              <span className="font-medium text-slate-700">&ldquo;Don&apos;t Just Learn More. Learn What You&apos;re Missing.&rdquo;</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {career && (
              <button
                type="button"
                onClick={() => navigate('/skill-gaps')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200/90 shadow-xs hover:-translate-y-px transition-all cursor-pointer"
              >
                <Briefcase className="w-3.5 h-3.5 text-indigo-600" />
                <span className="hidden sm:inline">{career.title}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/simulator')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white shadow-depth-btn hover:-translate-y-px active:translate-y-px transition-all cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="tabular-nums">{readinessScore}% Ready</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-fade-in">
          {children}
        </main>
      </div>

      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((toast) => {
          const isErr = toast.type === 'error';
          const isInfo = toast.type === 'info';
          const Icon = isErr ? AlertCircle : isInfo ? Info : CheckCircle2;
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-2.5 p-3.5 rounded-xl shadow-lg border text-sm font-medium animate-fade-in ${
                isErr
                  ? 'bg-rose-50 text-rose-900 border-rose-200'
                  : isInfo
                    ? 'bg-slate-900 text-white border-slate-800'
                    : 'bg-white text-slate-800 border-emerald-200'
              }`}
            >
              <Icon
                className={`w-4.5 h-4.5 mt-0.5 shrink-0 ${
                  isErr ? 'text-rose-600' : isInfo ? 'text-blue-400' : 'text-emerald-600'
                }`}
              />
              <span className="flex-1">{toast.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
