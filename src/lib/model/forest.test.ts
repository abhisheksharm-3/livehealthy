/**
 * Guards the two places a wrong answer could appear silently: the exported forest drifting from scikit-learn,
 * and the everyday answers being coded differently from the survey.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import parity from '../../../model/parity.json' with { type: 'json' };
import { toModelRow, type Answers } from '../answers.ts';
import forestJson from './forest.json' with { type: 'json' };
import { predict, type ForestJson } from './forest.ts';

const forest = forestJson as ForestJson;

test('the browser forest gives scikit-learn’s answer on all 2,111 survey rows and 400 random inputs', () => {
  assert.deepEqual(forest.features, parity.features);
  const wrong = parity.inputs.filter((row, i) => predict(forest, row) !== parity.expected[i]);
  assert.equal(wrong.length, 0, `${wrong.length} of ${parity.inputs.length} rows disagree with scikit-learn`);
});

test('everyday answers are coded the way the survey coded them', () => {
  const answers: Answers = {
    age: 29, sex: 'male', heightCm: 176, weightKg: 84, highCalorieOften: true, vegetables: 'sometimes',
    mealsPerDay: 3, snacks: 'sometimes', waterLitres: 1.5, alcohol: 'sometimes', smokes: false,
    countsCalories: false, exerciseDaysPerWeek: 4.5, screenHoursPerDay: 4, transport: 'public', familyOverweight: true,
  };
  const row = Object.fromEntries(forest.features.map((name, i) => [name, toModelRow(answers, forest.features)[i]]));
  assert.deepEqual(row, {
    Gender: 3, Age: 29, Height: 1.76, Weight: 84, family_history_with_overweight: 3, FAVC: 3, FCVC: 2, NCP: 3,
    CAEC: 3, SMOKE: 2, CH2O: 2, SCC: 2, FAF: 3, TUE: 1, CALC: 3, MTRANS: 5,
  });
});
