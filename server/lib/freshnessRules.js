// Rules for combining the image result with the shopper's answers.
// Follows the manuscript (Chapter II, Table 10 and the scoring procedure):
//   image score  = 100 x (1.0 P(Fresh) + 0.5 P(middle class) + 0.0 P(Spoiled))
//   sensory score = (total points / 6) x 100
//   final score  = 0.7 x image score + 0.3 x sensory score
// The answers can lower the class but never raise it above the image class.

export const SUPPORTED_PRODUCTS = {
  banana: { name: 'Banana', type: 'fruit' },
  apple: { name: 'Apple', type: 'fruit' },
  orange: { name: 'Orange', type: 'fruit' },
  mango: { name: 'Mango', type: 'fruit' },
  grapes: { name: 'Grapes', type: 'fruit' },
  pork: { name: 'Pork', type: 'meat' },
  beef: { name: 'Beef', type: 'meat' },
};

export const IMAGE_WEIGHT = 0.7;
export const SENSORY_WEIGHT = 0.3;
export const FRESH_MIN = 75;
export const MIDDLE_MIN = 40;
export const CONFIDENCE_THRESHOLD = 0.6;

export const QUESTIONS = {
  fruit: [
    { id: 'touch', text: 'How does it feel when you press it gently?', options: [
      { value: 2, label: 'Firm' }, { value: 1, label: 'Slightly soft' }, { value: 0, label: 'Very soft or mushy' },
    ] },
    { id: 'smell', text: 'How does it smell?', options: [
      { value: 2, label: 'Fresh or fruity' }, { value: 1, label: 'Strong or fermented' }, { value: 0, label: 'Sour or foul' },
    ] },
    { id: 'texture', text: 'How does the surface look and feel?', options: [
      { value: 2, label: 'Smooth and intact' }, { value: 1, label: 'Wrinkled or bruised' }, { value: 0, label: 'Slimy, leaking, or moldy' },
    ] },
  ],
  meat: [
    { id: 'touch', text: 'When you press it, does it spring back?', options: [
      { value: 2, label: 'Firm and springs back' }, { value: 1, label: 'Slightly soft or loose' }, { value: 0, label: 'Soft and stays dented' },
    ] },
    { id: 'smell', text: 'How does it smell?', options: [
      { value: 2, label: 'Mild or neutral' }, { value: 1, label: 'Slightly off' }, { value: 0, label: 'Sour or foul' },
    ] },
    { id: 'texture', text: 'How does the surface feel?', options: [
      { value: 2, label: 'Moist but not slimy' }, { value: 1, label: 'Tacky or sticky' }, { value: 0, label: 'Slimy' },
    ] },
  ],
};

// Stored labels stay the same as before so existing records and filters keep working.
// Meat's middle class is stored as "Questionable" and shown as "Less fresh".
const LABELS = {
  fruit: ['Fresh', 'Overripe', 'Spoiled'],
  meat: ['Fresh', 'Questionable', 'Spoiled'],
};

const RECOMMENDATIONS = {
  fruit: ['Good to buy', 'Buy only for immediate use', 'Do not buy'],
  meat: ['Good to buy', 'Buy with caution, or choose another piece', 'Do not buy'],
};

export function findProduct(value) {
  const key = String(value || '').trim().toLowerCase().replace(/^(ripe |red globe |fuji |carabao |lakatan )+/, '');
  if (SUPPORTED_PRODUCTS[key]) return SUPPORTED_PRODUCTS[key];
  const singular = key.replace(/s$/, '');
  return Object.values(SUPPORTED_PRODUCTS).find((p) => p.name.toLowerCase().replace(/s$/, '') === singular) || null;
}

export function rankOfLabel(label) {
  const value = String(label || '').toLowerCase();
  if (value === 'fresh') return 0;
  if (value === 'spoiled') return 2;
  return 1; // overripe, less fresh, questionable
}

export function rankOfScore(score) {
  if (score >= FRESH_MIN) return 0;
  if (score >= MIDDLE_MIN) return 1;
  return 2;
}

export function imageScoreFrom({ probabilities, score }) {
  if (probabilities) {
    const p = (k) => Number(probabilities[k] ?? 0);
    const middle = p('overripe') + p('less_fresh') + p('lessFresh') + p('questionable');
    return Math.round(100 * (p('fresh') + 0.5 * middle));
  }
  return Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
}

export function validateAnswers(type, answers) {
  const questions = QUESTIONS[type] || QUESTIONS.fruit;
  const clean = {};
  for (const q of questions) {
    const value = Number(answers?.[q.id]);
    if (![0, 1, 2].includes(value)) return { error: 'Answer all three questions before seeing the result.' };
    clean[q.id] = value;
  }
  return { answers: clean };
}

export function combine({ productType, imageRank, imageScore, answers }) {
  const type = productType === 'meat' ? 'meat' : 'fruit';
  const points = Object.values(answers).reduce((sum, v) => sum + v, 0);
  const sensoryScore = Math.round((points / 6) * 100);
  const score = Math.round(IMAGE_WEIGHT * imageScore + SENSORY_WEIGHT * sensoryScore);

  let rank = Math.max(rankOfScore(score), imageRank);
  if (type === 'meat') {
    const worstSmell = answers.smell === 0;
    const worstTexture = answers.texture === 0;
    if (worstSmell && worstTexture) rank = 2;
    else if (worstSmell || worstTexture) rank = Math.max(rank, 1);
  }

  return {
    result: LABELS[type][rank],
    recommendation: RECOMMENDATIONS[type][rank],
    score,
    sensoryScore,
  };
}
