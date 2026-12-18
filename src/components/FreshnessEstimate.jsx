/**
 * FreshnessEstimate — estimates remaining consumable time based on
 * freshness score, result classification, and product type.
 *
 * Props:
 *   score       {number}  0–100
 *   result      {string}  'Fresh' | 'Overripe' | 'Spoiled' | 'Questionable'
 *   productType {string}  'fruit' | 'meat'
 */

import { getEstimate } from '../lib/estimate';

export default function FreshnessEstimate({ score = 0, result = '', productType = 'fruit' }) {
  const est = getEstimate(score, result, productType);

  return (
    <div className={`rounded-2xl border ${est.border} ${est.bg} p-5`}>
      <p className={`text-xs font-semibold uppercase tracking-wider ${est.color}`}>
        ⏱ Remaining Freshness Estimate
      </p>
      <div className="mt-3 flex items-center gap-3">
        <span className="text-3xl">{est.icon}</span>
        <div>
          <p className={`text-xl font-bold ${est.color}`}>{est.range}</p>
          <p className="mt-0.5 text-sm text-slate-600">{est.detail}</p>
        </div>
      </div>
    </div>
  );
}
