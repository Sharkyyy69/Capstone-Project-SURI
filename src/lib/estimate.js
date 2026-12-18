// Rough shelf-life estimate shown with each result.
export function getEstimate(score, result, productType) {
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
