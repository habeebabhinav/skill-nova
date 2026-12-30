import { CheckCircle2, AlertTriangle, XCircle, ShieldCheck, Sparkles } from 'lucide-react';

export function SkillStatusBadge({ status, verified = false }) {
  const styles = {
    matched: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    weak: 'bg-amber-50 text-amber-700 border-amber-200',
    missing: 'bg-rose-50 text-rose-700 border-rose-200',
  };
  const labels = {
    matched: 'Matched',
    weak: 'Weak',
    missing: 'Missing',
  };
  const Icon = status === 'matched' ? CheckCircle2 : status === 'weak' ? AlertTriangle : XCircle;

  return (
    <div className="inline-flex items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_1px_2px_rgba(15,23,42,0.04)] ${
          styles[status] || styles.missing
        }`}
      >
        <Icon className="w-3.5 h-3.5" />
        {labels[status] || 'Missing'}
      </span>
      {verified && (
        <span
          title="Verified by Skill Quiz"
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_1px_2px_rgba(79,70,229,0.08)]"
        >
          <ShieldCheck className="w-3 h-3" />
          Verified
        </span>
      )}
    </div>
  );
}

export function PriorityBadge({ importance }) {
  const map = {
    critical: 'bg-rose-100/80 text-rose-700 border-rose-200',
    high: 'bg-violet-100/80 text-violet-700 border-violet-200',
    important: 'bg-blue-100/80 text-blue-700 border-blue-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold uppercase tracking-wide border ${
        map[importance] || map.important
      }`}
    >
      {importance}
    </span>
  );
}

export function ReadinessGauge({ score = 0, size = 152, strokeWidth = 12, label = 'Readiness' }) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center rounded-full bg-white shadow-[0_8px_22px_-6px_rgba(79,70,229,0.22),inset_0_2px_5px_rgba(15,23,42,0.04)] p-1" style={{ width: size + 8, height: size + 8 }}>
      <svg className="-rotate-90 drop-shadow-[0_2px_6px_rgba(79,70,229,0.25)]" width={size} height={size}>
        <defs>
          <linearGradient id="skillnovaGaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="50%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#8b5cf6" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(226, 232, 240, 0.85)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#skillnovaGaugeGrad)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-3xl font-extrabold font-display tracking-tight text-slate-900 tabular-nums">
          {clamped}%
        </span>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</span>
      </div>
    </div>
  );
}

export function AiProviderBadge({ aiStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50/90 text-indigo-700 border border-indigo-200/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_1px_2px_rgba(79,70,229,0.06)]">
      <Sparkles className="w-3.5 h-3.5 text-violet-600" />
      <span>{aiStatus?.provider || 'Skill Nova Built-in AI Engine'}</span>
    </span>
  );
}
