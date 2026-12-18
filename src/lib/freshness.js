// One place that decides how a stored result is shown to the user.
// Every state has a shape and a word, so the meaning never rests on colour alone.

export const PRODUCTS = [
  { name: 'Banana', type: 'fruit', icon: 'noto:banana' },
  { name: 'Apple', type: 'fruit', icon: 'noto:red-apple' },
  { name: 'Orange', type: 'fruit', icon: 'noto:tangerine' },
  { name: 'Mango', type: 'fruit', icon: 'noto:mango' },
  { name: 'Grapes', type: 'fruit', icon: 'noto:grapes' },
  { name: 'Pork', type: 'meat', icon: 'noto:cut-of-meat' },
  { name: 'Beef', type: 'meat', icon: 'noto:meat-on-bone' },
];

const STATES = {
  fresh: {
    shape: 'circle',
    tone: 'leaf',
    advice: 'Good to buy.',
  },
  middle: {
    shape: 'half',
    tone: 'caution',
    advice: 'Buy only for immediate use.',
  },
  spoiled: {
    shape: 'cross',
    tone: 'plum',
    advice: 'Do not buy.',
  },
};

export function describeResult(result, productType) {
  const value = String(result || '').toLowerCase();
  if (value === 'fresh') return { ...STATES.fresh, label: 'Fresh' };
  if (value === 'spoiled') return { ...STATES.spoiled, label: 'Spoiled' };
  if (value === 'overripe' || value === 'questionable') {
    const meat = productType === 'meat' || value === 'questionable';
    return {
      ...STATES.middle,
      label: meat ? 'Less fresh' : 'Overripe',
      advice: meat ? 'Buy with caution, or choose another piece.' : STATES.middle.advice,
    };
  }
  return { shape: 'none', tone: 'muted', advice: '', label: result || 'Unknown' };
}

export const TONE_CLASSES = {
  leaf: { text: 'text-leaf', bg: 'bg-leaf-soft', border: 'border-leaf', fill: 'bg-leaf' },
  caution: { text: 'text-caution', bg: 'bg-caution-soft', border: 'border-caution', fill: 'bg-caution' },
  plum: { text: 'text-plum', bg: 'bg-plum-soft', border: 'border-plum', fill: 'bg-plum' },
  muted: { text: 'text-muted', bg: 'bg-mist', border: 'border-line', fill: 'bg-muted' },
};
