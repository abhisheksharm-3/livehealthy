/**
 * Guards the what-if advice: a change only counts when it moves trees to a lighter category, never a heavier one.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Answers } from './answers.ts';
import { scoreLevers } from './levers.ts';

const today: Answers = {
  age: 29, sex: 'male', heightCm: 176, weightKg: 84, highCalorieOften: true, vegetables: 'sometimes',
  mealsPerDay: 3, snacks: 'sometimes', waterLitres: 1.5, alcohol: 'sometimes', smokes: false,
  countsCalories: false, exerciseDaysPerWeek: 2, screenHoursPerDay: 4, transport: 'public', familyOverweight: true,
};

const votesFor = (a: Answers): number[] => {
  if (a.exerciseDaysPerWeek > 4 && a.waterLitres > 2) return [0, 9, 4, 20, 12, 1, 0];
  if (a.exerciseDaysPerWeek > 4) return [0, 13, 6, 21, 5, 1, 0];
  if (a.waterLitres > 2) return [0, 6, 5, 20, 14, 1, 0];
  if (a.weightKg < 84) return [0, 11, 5, 24, 5, 1, 0];
  return [0, 8, 5, 27, 5, 1, 0];
};

test('levers rank changes by trees moving to a lighter category and drop ones that only push heavier', () => {
  const levers = scoreLevers(today, 3, votesFor);
  assert.deepEqual(
    levers.map((l) => [l.title, l.gain]),
    [
      ['Exercise 4 to 5 days a week', 6],
      ['Weigh 5 kg less', 3],
    ],
  );
});
