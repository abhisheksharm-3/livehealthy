/**
 * The seven weight categories, ordered from lightest to heaviest, with the survey's class code for each.
 */

/** A weight category as the site names it. */
interface Category {
  code: number;
  name: string;
  short: string;
  next: string;
}

/** Index in this list is the category's rank: 0 is insufficient weight, 6 is obesity type III. */
export const CATEGORIES: readonly Category[] = [
  { code: 6, name: 'Insufficient weight', short: 'Insufficient', next: 'below the normal range' },
  { code: 2, name: 'Normal weight', short: 'Normal', next: 'the healthy range for your height' },
  { code: 3, name: 'Overweight level I', short: 'Overweight I', next: 'the first of two overweight levels' },
  { code: 4, name: 'Overweight level II', short: 'Overweight II', next: 'the second of two overweight levels, one step below obesity type I' },
  { code: 5, name: 'Obesity type I', short: 'Obesity I', next: 'the first of three obesity levels' },
  { code: 7, name: 'Obesity type II', short: 'Obesity II', next: 'the second of three obesity levels' },
  { code: 8, name: 'Obesity type III', short: 'Obesity III', next: 'the highest of the seven categories' },
];

/** The rank of a survey class code, or -1 for a code the survey never used. */
export function rankOf(code: number): number {
  return CATEGORIES.findIndex((c) => c.code === code);
}
