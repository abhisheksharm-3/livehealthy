/**
 * The 16 answers a person gives, in everyday units, and their translation into the survey's coding.
 */

export type Frequency = 'never' | 'sometimes' | 'often' | 'always';
export type Transport = 'car' | 'motorbike' | 'bike' | 'public' | 'walking';

/** Answers as the check collects them: years, centimetres, kilograms, litres, days and hours. */
export interface Answers {
  age: number;
  sex: 'female' | 'male';
  heightCm: number;
  weightKg: number;
  highCalorieOften: boolean;
  vegetables: 'never' | 'sometimes' | 'always';
  mealsPerDay: number;
  snacks: Frequency;
  waterLitres: number;
  alcohol: Frequency;
  smokes: boolean;
  countsCalories: boolean;
  exerciseDaysPerWeek: number;
  screenHoursPerDay: number;
  transport: Transport;
  familyOverweight: boolean;
}

const YES_NO = (yes: boolean) => (yes ? 3 : 2);
const FREQUENCY: Record<Frequency, number> = { never: 2, sometimes: 3, often: 4, always: 5 };
const VEGETABLES: Record<Answers['vegetables'], number> = { never: 1, sometimes: 2, always: 3 };
const TRANSPORT: Record<Transport, number> = { car: 2, motorbike: 3, bike: 4, public: 5, walking: 6 };
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/**
 * Each survey column as a function of the answers. The survey asked bands where this check asks numbers,
 * so numbers map onto the band scale linearly through each band's midpoint:
 * water 1 to 3 (under 1 L, 1 to 2 L, over 2 L), exercise 0 to 3 (none, 1 to 2, 2 to 4, 4 to 5 days),
 * screen time 0 to 2 (0 to 2 h, 3 to 5 h, over 5 h).
 */
const COLUMNS: Record<string, (a: Answers) => number> = {
  Gender: (a) => (a.sex === 'male' ? 3 : 2),
  Age: (a) => a.age,
  Height: (a) => a.heightCm / 100,
  Weight: (a) => a.weightKg,
  family_history_with_overweight: (a) => YES_NO(a.familyOverweight),
  FAVC: (a) => YES_NO(a.highCalorieOften),
  FCVC: (a) => VEGETABLES[a.vegetables],
  NCP: (a) => clamp(a.mealsPerDay, 1, 4),
  CAEC: (a) => FREQUENCY[a.snacks],
  SMOKE: (a) => YES_NO(a.smokes),
  CH2O: (a) => clamp(a.waterLitres + 0.5, 1, 3),
  SCC: (a) => YES_NO(a.countsCalories),
  FAF: (a) => clamp(a.exerciseDaysPerWeek / 1.5, 0, 3),
  TUE: (a) => clamp((a.screenHoursPerDay - 1) / 3, 0, 2),
  CALC: (a) => FREQUENCY[a.alcohol],
  MTRANS: (a) => TRANSPORT[a.transport],
};

/** The answers as one model row, in the column order the forest was trained on. Throws on an unknown column. */
export function toModelRow(answers: Answers, features: readonly string[]): number[] {
  return features.map((name) => {
    const column = COLUMNS[name];
    if (!column) throw new Error(`No answer maps to the survey column "${name}"`);
    return column(answers);
  });
}

/** Body mass index from height and weight. */
export function bmiOf(answers: Pick<Answers, 'heightCm' | 'weightKg'>): number {
  const metres = answers.heightCm / 100;
  return answers.weightKg / (metres * metres);
}
