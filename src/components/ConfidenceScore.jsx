/**
 * ConfidenceScore — displays the AI confidence level with a colour-coded
 * arc indicator and a plain-language reliability label.
 *
 * Props:
 *   score  {number}  0–100
 *   result {string}  'Fresh' | 'Overripe' | 'Spoiled' | 'Questionable'
 */
export default function ConfidenceScore({ score = 0, result = '' }) {
  const pct = Math.max(0, Math.min(100, score));

  const { color, bg, border, label } = (() => {
    if (pct >= 80) return { color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', label: 'High confidence' };
    if (pct >= 55) return { color: 'text-amber-700',   bg: 'bg-amber-50',   border: 'border-amber-200',   label: 'Moderate confidence' };
    return              { color: 'text-rose-700',   bg: 'bg-rose-50',   border: 'border-rose-200',   label: 'Low confidence' };
  })();

  // SVG arc progress (semi-circle)
  const radius = 42;
  const circumference = Math.PI * radius; // half-circle arc length
  const offset = circumference - (pct / 100) * circumference;

  const arcColor = pct >= 80 ? '#10b981' : pct >= 55 ? '#f59e0b' : '#f43f5e';

  return (
    <div className={`rounded-2xl border ${border} ${bg} p-5`}>
      <p className={`text-xs font-semibold uppercase tracking-wider ${color}`}>AI Confidence</p>

      {/* Arc gauge */}
      <div className="mt-3 flex items-end justify-center gap-4">
        <svg viewBox="0 0 100 54" className="w-32" aria-hidden="true">
          {/* track */}
          <path
            d="M 8 50 A 42 42 0 0 1 92 50"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="10"
            strokeLinecap="round"
          />
          {/* fill */}
          <path
            d="M 8 50 A 42 42 0 0 1 92 50"
            fill="none"
            stroke={arcColor}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 0.6s ease' }}
          />
          <text x="50" y="52" textAnchor="middle" fontSize="15" fontWeight="700" fill={arcColor}>
            {pct}%
          </text>
        </svg>

        <div className="pb-1">
          <p className={`text-lg font-bold ${color}`}>{result}</p>
          <p className={`text-xs ${color}`}>{label}</p>
        </div>
      </div>

      {/* Reliability bar */}
      <div className="mt-4">
        <div className="mb-1 flex justify-between text-xs text-slate-500">
          <span>Reliability</span>
          <span>{pct}%</span>
        </div>
        <div className="h-2 rounded-full bg-slate-200">
          <div
            className="h-2 rounded-full transition-all duration-500"
            style={{ width: `${pct}%`, backgroundColor: arcColor }}
          />
        </div>
      </div>
    </div>
  );
}
