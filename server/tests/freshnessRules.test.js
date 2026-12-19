import { test } from 'node:test';
import assert from 'node:assert/strict';
import { combine, findProduct, imageScoreFrom, validateAnswers } from '../lib/freshnessRules.js';

test('recognises supported products by common names', () => {
  assert.equal(findProduct('Ripe carabao mango').name, 'Mango');
  assert.equal(findProduct('grape').name, 'Grapes');
  assert.equal(findProduct('chicken'), null);
});

test('image score follows the manuscript formula', () => {
  assert.equal(imageScoreFrom({ probabilities: { fresh: 0.6, overripe: 0.4, spoiled: 0 } }), 80);
});

test('answers never raise the class above the image class', () => {
  const r = combine({ productType: 'fruit', imageRank: 1, imageScore: 70, answers: { touch: 2, smell: 2, texture: 2 } });
  assert.equal(r.score, 79);
  assert.equal(r.result, 'Overripe');
});

test('meat: worst smell or texture caps at Less fresh, both makes it Spoiled', () => {
  const one = combine({ productType: 'meat', imageRank: 0, imageScore: 95, answers: { touch: 2, smell: 0, texture: 2 } });
  assert.equal(one.result, 'Questionable');
  const both = combine({ productType: 'meat', imageRank: 0, imageScore: 95, answers: { touch: 2, smell: 0, texture: 0 } });
  assert.equal(both.result, 'Spoiled');
});

test('all three answers are required', () => {
  assert.ok(validateAnswers('fruit', { touch: 2, smell: 1 }).error);
  assert.deepEqual(validateAnswers('fruit', { touch: 2, smell: 1, texture: 0 }).answers, { touch: 2, smell: 1, texture: 0 });
});
