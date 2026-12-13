/**
 * FreshnessEstimate — estimates remaining consumable time based on
 * freshness score, result classification, and product type.
 *
 * Props:
 *   score       {number}  0–100
 *   result      {string}  'Fresh' | 'Overripe' | 'Spoiled' | 'Questionable'
 *   productType {string}  'fruit' | 'meat'
 */

function getEstimate(score, result, productType) {
  const isMeat = productType === 'meat';

  if (result === 'Spoiled') {
    return {
      range: 'Not safe to consume',
      detail: 'This item shows clear signs of spoilage and should be discarded immediately.',
      icon: '🚫',
      color: 'text-rose-700',
      bg: 'bg-rose-50',
      border: 'border-rose-200',
    };
  }

  if (isMeat) {
    if (score >= 85) return { range: '2–3 days',  detail: 'Meat appears very fresh. Store refrigerated and use within 2–3 days.',       icon: '🥩', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200' };
    if (score >= 70) return { range: '1–2 days',  detail: 'Meat is acceptable but approaching its limit. Cook or freeze soon.',          icon: '🥩', color: 'text-amber-700',   bg: 'bg-amber-50',   border: 'border-amber-200'   };
    if (score >= 55) return { range: 'Use today', detail: 'Meat is borderline. Cook thoroughly today or discard.',                       icon: '⚠️', color: 'text-orange-700',  bg: 'bg-orange-50',  border: 'border-orange-200'  };
    return                   { range: 'Discard',  detail: 'The meat has deteriorated and is not safe for consumption.',                   icon: '🚫', color: 'text-rose-700',   bg: 'bg-rose-50',    border: 'border-rose-200'    };
  }

  // fruit
  if (score >= 85) return { range: '3–5 days',  detail: 'Fruit is in excellent condition. Refrigerate to extend shelf life.',          icon: '🍎', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200' };
  if (score >= 70) return { range: '1–3 days',  detail: 'Fruit is good but ripening. Best consumed within the next couple of days.',   icon: '🍊', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200' };
  if (score >= 55) return { range: '1–2 days',  detail: 'Fruit is overripe. Consume soon or use in cooking/smoothies.',               icon: '⚠️', color: 'text-amber-700',   bg: 'bg-amber-50',   border: 'border-amber-200'   };
  return                   { range: 'Use today or discard', detail: 'Fruit is in poor condition. Use immediately in cooking or discard.', icon: '🚫', color: 'text-rose-700', bg: 'bg-rose-50', border: 'border-rose-200' };
}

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
