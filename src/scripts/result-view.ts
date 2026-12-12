/**
 * Draws a result into the check page: verdict, vote gauge, what-if levers, answers, and history.
 */
import type { Answers } from '../lib/answers';
import { CATEGORIES } from '../lib/categories';
import { gaugeGeometry, xOf, yOf } from '../lib/charts';
import type { HistoryEntry } from '../lib/history';
import type { ScoredLever } from '../lib/levers';

const BANDS = [
  { below: 18.5, name: 'underweight band, under 18.5' },
  { below: 25, name: 'normal band, 18.5 to 25' },
  { below: 30, name: 'overweight band, 25 to 30' },
  { below: 35, name: 'obesity I band, 30 to 35' },
  { below: 40, name: 'obesity II band, 35 to 40' },
  { below: Infinity, name: 'obesity III band, 40 and over' },
];
const dateFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const timeFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

const lower = (name: string) => name.charAt(0).toLowerCase() + name.slice(1);

const el = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document) => root.querySelector<T>(selector)!;

const text = (tag: string, content: string, className?: string) => {
  const node = document.createElement(tag);
  node.textContent = content;
  if (className) node.className = className;
  return node;
};

/** The 46 votes as a semicircle gauge, each vote dropping in on a short stagger. */
function drawGauge(svg: SVGSVGElement, votes: number[], mine: number) {
  const g = gaugeGeometry(votes, mine);
  const bands = g.bands
    .map((b, i) => `<path d="${b.d}" class="band${b.mine ? ' mine' : ''}"></path><text x="${b.labelX.toFixed(1)}" y="${b.labelY.toFixed(1)}" text-anchor="middle" class="label${b.mine ? ' mine' : ''}">${CATEGORIES[i]?.short ?? ''}</text>`)
    .join('');
  const dots = g.dots
    .map((d) => `<circle cx="${d.x.toFixed(1)}" cy="${d.y.toFixed(1)}" r="4.6" class="vote${d.mine ? ' mine' : ''}" style="animation-delay:${d.order * 28}ms"></circle>`)
    .join('');
  svg.innerHTML = `${bands}${dots}<line x1="${g.center.x}" y1="${g.center.y}" x2="${g.needle.x.toFixed(1)}" y2="${g.needle.y.toFixed(1)}" class="needle"></line><circle cx="${g.center.x}" cy="${g.center.y}" r="9" class="hub"></circle>`;
  svg.setAttribute('aria-label', `A gauge of the seven categories. ${votes.map((v, i) => `${v} ${lower(CATEGORIES[i]?.name ?? '')}`).join(', ')}.`);
}

/** One strip of 46 votes split by category, yours in the accent. */
function voteStrip(votes: number[], mine: number) {
  const strip = document.createElement('span');
  strip.className = 'strip';
  votes.forEach((n, i) => {
    if (!n) return;
    const part = document.createElement('span');
    part.style.flexGrow = String(n);
    part.className = i === mine ? 'mine' : i % 2 ? 'alt' : '';
    strip.append(part);
  });
  return strip;
}

const lighterTop = (votes: number[], mine: number) => {
  const [n, i] = votes.slice(0, mine).map((v, k) => [v, k] as const).filter(([v]) => v > 0).sort((a, b) => b[0] - a[0])[0] ?? [0, -1];
  return n ? `, ${n} say ${lower(CATEGORIES[i]?.name ?? '')}` : '';
};

/** The what-if list, or a note when the result is already in or below the healthy range. */
function drawLevers(root: HTMLElement, levers: ScoredLever[], now: number[], mine: number) {
  const list = el('[data-levers]', root);
  const intro = el('[data-levers-intro]', root);
  const today = el('[data-levers-today]', root);
  list.replaceChildren();
  if (mine <= 1) {
    intro.textContent = mine === 1
      ? 'Your answers sit in the healthy range. The habits that got you here are the ones to keep.'
      : 'The model puts you below the normal range. A doctor or dietitian can help you gain weight safely; a survey can’t tell you why.';
    today.hidden = true;
    return;
  }
  intro.textContent = 'We asked the same 46 trees again with one answer changed. Each bar is the new vote; the number is how many more trees then pick a lighter category.';
  today.hidden = false;
  el('[data-strip-now]', root).replaceChildren(voteStrip(now, mine));
  el('[data-now-count]', root).textContent = String(now.slice(0, mine).reduce((sum, n) => sum + n, 0));
  for (const lever of levers) {
    const row = document.createElement('li');
    const what = document.createElement('span');
    what.append(text('span', lever.title, 'lever-title'), text('span', lever.today, 'lever-today'));
    const bar = document.createElement('span');
    bar.className = 'lever-bar';
    bar.append(voteStrip(lever.votes, mine), text('span', `${lever.votes[mine]} still say ${lower(CATEGORIES[mine]?.name ?? '')}${lighterTop(lever.votes, mine)}`, 'lever-note'));
    const delta = text('span', '', 'lever-delta');
    delta.append(text('span', `+${lever.gain}`, 'figure'), document.createTextNode(' lighter'));
    row.append(what, bar, delta);
    list.append(row);
  }
  if (!levers.length) list.append(text('li', 'No single answer change moves the vote. Talk it through with a doctor.', 'lever-empty'));
}

const ANSWER_ROWS: [string, (a: Answers) => string][] = [
  ['Age', (a) => `${a.age} years`],
  ['Sex', (a) => (a.sex === 'male' ? 'Male' : 'Female')],
  ['Height', (a) => `${a.heightCm} cm`],
  ['Weight', (a) => `${a.weightKg} kg`],
  ['High-calorie food often', (a) => (a.highCalorieOften ? 'Yes' : 'No')],
  ['Vegetables with meals', (a) => a.vegetables],
  ['Main meals a day', (a) => String(a.mealsPerDay)],
  ['Snacks between meals', (a) => a.snacks],
  ['Water a day', (a) => `${a.waterLitres} litres`],
  ['Alcohol', (a) => (a.alcohol === 'always' ? 'almost daily' : a.alcohol)],
  ['Smoking', (a) => (a.smokes ? 'Yes' : 'No')],
  ['Count calories', (a) => (a.countsCalories ? 'Yes' : 'No')],
  ['Exercise', (a) => `${a.exerciseDaysPerWeek} days a week`],
  ['Screen time', (a) => `${a.screenHoursPerDay} hours a day`],
  ['Usual way around', (a) => (a.transport === 'public' ? 'public transport' : a.transport)],
  ['Overweight in close family', (a) => (a.familyOverweight ? 'Yes' : 'No')],
];

/** Fills the result section for these answers and votes, and places your dot on the survey chart. */
export function drawResult(root: HTMLElement, answers: Answers, bmi: number, votes: number[], mine: number, levers: ScoredLever[]) {
  const category = CATEGORIES[mine]!;
  const band = BANDS.find((b) => bmi < b.below)!;
  el('[data-when]', root).textContent = `Your result, ${timeFormat.format(new Date())}`;
  el('[data-category]', root).textContent = category.name;
  el('[data-meaning]', root).textContent = `${category.name} is ${category.next}. ${votes[mine]} of the 46 trees voted for it, and your BMI is ${bmi.toFixed(1)}.`;
  drawGauge(el<SVGSVGElement>('[data-gauge]', root), votes, mine);
  drawLevers(root, levers, votes, mine);
  el('[data-why-text]').textContent = `Your BMI of ${bmi.toFixed(1)} sits in the ${band.name}. ${votes[mine]} of the 46 trees chose ${lower(category.name)} once they had read your other 14 answers too.`;
  el('[data-you]').setAttribute('transform', `translate(${xOf(answers.heightCm).toFixed(1)} ${yOf(answers.weightKg).toFixed(1)})`);
  el('[data-you-label]').textContent = `You, ${answers.heightCm} cm · ${answers.weightKg} kg`;
  const list = el('[data-answers]', root);
  list.replaceChildren(
    ...ANSWER_ROWS.map(([q, value]) => {
      const row = document.createElement('div');
      row.append(text('dt', q), text('dd', value(answers)));
      return row;
    }),
  );
}

/** Lists past results with a small marker on the seven-step scale, newest first. */
export function drawHistory(root: HTMLElement, entries: readonly HistoryEntry[]) {
  root.hidden = entries.length === 0;
  const list = el('[data-history]', root);
  list.replaceChildren(
    ...entries.map((entry, index) => {
      const row = document.createElement('li');
      const scale = document.createElement('span');
      scale.className = 'scale';
      scale.setAttribute('aria-hidden', 'true');
      CATEGORIES.forEach((_, i) => {
        const tick = document.createElement('span');
        if (i === entry.rank) tick.className = index === 0 ? 'on latest' : 'on';
        scale.append(tick);
      });
      const bmi = text('span', '', 'bmi');
      bmi.append(document.createTextNode('BMI '), text('span', entry.bmi.toFixed(1), 'figure'));
      row.append(text('span', dateFormat.format(entry.at), 'figure when'), text('span', CATEGORIES[entry.rank]?.name ?? '', index === 0 ? 'name latest' : 'name'), scale, bmi);
      return row;
    }),
  );
}
