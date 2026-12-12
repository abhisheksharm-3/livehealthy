/**
 * What-if answers: rerun the forest with one answer changed and see how many trees move to a lighter category.
 */
import type { Answers } from './answers';

/** One answer someone could change, phrased the way the result page shows it. */
interface Lever {
  title: string;
  today: string;
  change: Partial<Answers>;
}

const DAYS = (n: number) => `${n} ${n === 1 ? 'day' : 'days'} a week`;

/** Changes that move toward healthier habits from these answers; changes that alter nothing are left out. */
function candidateLevers(a: Answers): Lever[] {
  const levers: (Lever | false)[] = [
    a.exerciseDaysPerWeek < 4 && { title: 'Exercise 4 to 5 days a week', today: `Today: ${DAYS(a.exerciseDaysPerWeek)}`, change: { exerciseDaysPerWeek: 4.5 } },
    a.vegetables !== 'always' && { title: 'Eat vegetables at every meal', today: `Today: ${a.vegetables}`, change: { vegetables: 'always' } },
    a.highCalorieOften && { title: 'Eat high-calorie food less often', today: 'Today: often', change: { highCalorieOften: false } },
    a.waterLitres < 2 && { title: 'Drink over 2 litres of water a day', today: `Today: ${a.waterLitres} litres`, change: { waterLitres: 2.5 } },
    a.alcohol !== 'never' && { title: 'Stop drinking alcohol', today: `Today: ${a.alcohol}`, change: { alcohol: 'never' } },
    (a.snacks === 'often' || a.snacks === 'always') && { title: 'Snack between meals less', today: `Today: ${a.snacks}`, change: { snacks: 'sometimes' } },
    a.screenHoursPerDay > 2 && { title: 'Keep screen time to 2 hours a day', today: `Today: ${a.screenHoursPerDay} hours`, change: { screenHoursPerDay: 2 } },
    a.transport !== 'walking' && a.transport !== 'bike' && { title: 'Walk for everyday trips', today: `Today: ${a.transport === 'public' ? 'public transport' : a.transport}`, change: { transport: 'walking' } },
    { title: 'Weigh 5 kg less', today: `Today: ${a.weightKg} kg`, change: { weightKg: a.weightKg - 5 } },
  ];
  return levers.filter((l): l is Lever => l !== false);
}

/** A lever with the votes it would produce, by category rank, and how many more trees pick a lighter category. */
export interface ScoredLever extends Lever {
  votes: number[];
  gain: number;
}

const lighter = (votes: readonly number[], mine: number) => votes.slice(0, mine).reduce((sum, n) => sum + n, 0);

/**
 * Scores every candidate with `votesFor`, keeps the ones that move trees to a lighter category than `mine`,
 * adds the best two habit changes together, and returns the strongest first.
 */
export function scoreLevers(answers: Answers, mine: number, votesFor: (a: Answers) => number[], limit = 5): ScoredLever[] {
  const now = lighter(votesFor(answers), mine);
  const score = (lever: Lever): ScoredLever => {
    const votes = votesFor({ ...answers, ...lever.change });
    return { ...lever, votes, gain: lighter(votes, mine) - now };
  };
  const single = candidateLevers(answers).map(score).filter((l) => l.gain > 0).sort((x, y) => y.gain - x.gain);
  const [first, second] = single.filter((l) => !('weightKg' in l.change));
  const pair = first && second
    ? [score({ title: `${first.title} and ${second.title.charAt(0).toLowerCase()}${second.title.slice(1)}`, today: 'Both changes together', change: { ...first.change, ...second.change } })]
    : [];
  return [...pair.filter((p) => p.gain > (first?.gain ?? 0)), ...single].slice(0, limit);
}
