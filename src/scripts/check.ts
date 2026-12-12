/**
 * Runs the five-step check: step navigation, the live BMI, answer collection, scoring, and history.
 */
import './dial';
import { bmiOf, toModelRow, type Answers, type Frequency, type Transport } from '../lib/answers';
import { CATEGORIES, rankOf } from '../lib/categories';
import { addToHistory, readHistory, writeHistory, type HistoryEntry } from '../lib/history';
import { scoreLevers } from '../lib/levers';
import type { ForestJson } from '../lib/model/forest';
import { predict, treeVotes } from '../lib/model/forest';
import { drawHistory, drawResult } from './result-view';

const STEPS = [
  { name: 'Your body', hint: 'Drag a dial, use the arrow keys, or tap Type it for an exact number. Height and weight matter most to the model.' },
  { name: 'Eating', hint: 'Answer for a typical week, not your best one.' },
  { name: 'Habits', hint: 'No judgement here. The model only sees the answer you tap.' },
  { name: 'Movement', hint: 'Count walks, sport and the gym. Your commute has its own question.' },
  { name: 'Family', hint: 'Parents, brothers and sisters count as close family.' },
];

const form = document.querySelector<HTMLFormElement>('#check-form')!;
const fieldsets = [...form.querySelectorAll<HTMLFieldSetElement>('fieldset[data-step]')];
const progress = [...document.querySelectorAll<HTMLButtonElement>('[data-goto]')];
const back = form.querySelector<HTMLButtonElement>('[data-back]')!;
const next = form.querySelector<HTMLButtonElement>('[data-next]')!;
const submit = form.querySelector<HTMLButtonElement>('[data-submit]')!;
const checkView = document.querySelector<HTMLElement>('#check')!;
const resultView = document.querySelector<HTMLElement>('#result')!;
const historyView = document.querySelector<HTMLElement>('#history')!;
const why = document.querySelector<HTMLDialogElement>('#why')!;
let step = 0;
let forest: Promise<ForestJson> | null = null;

const loadForest = () => (forest ??= import('../lib/model/forest.json').then((m) => m.default as ForestJson));

/** Shows a step, sliding in from the side the person is moving toward. */
function showStep(target: number) {
  const direction = target < step ? 'back' : 'next';
  step = target;
  fieldsets.forEach((f, i) => {
    f.hidden = i !== step;
    if (i === step) f.dataset['enter'] = direction;
  });
  progress.forEach((p, i) => {
    p.toggleAttribute('aria-current', i === step);
    p.dataset['state'] = i < step ? 'done' : i === step ? 'current' : 'todo';
  });
  document.querySelector('[data-step-no]')!.textContent = String(step + 1);
  document.querySelector('[data-step-title]')!.textContent = STEPS[step]!.name;
  document.querySelector('[data-step-hint]')!.textContent = STEPS[step]!.hint;
  back.hidden = step === 0;
  next.hidden = step === STEPS.length - 1;
  submit.hidden = step !== STEPS.length - 1;
  next.textContent = `Next: ${STEPS[step + 1]?.name ?? ''}`;
}

/** Marks unanswered questions in the current step and focuses the first one. Returns true when all are answered. */
function stepIsAnswered() {
  const groups = [...fieldsets[step]!.querySelectorAll<HTMLElement>('[role="radiogroup"]')];
  const missing = groups.filter((g) => !g.querySelector('input:checked'));
  groups.forEach((g) => g.toggleAttribute('data-missing', missing.includes(g)));
  missing[0]?.querySelector('input')?.focus();
  return missing.length === 0;
}

const dial = (name: string) => form.querySelector<HTMLElement & { value: number }>(`lh-dial[name="${name}"]`)!.value;
const choice = (name: string) => form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)?.value ?? '';

/** The answers as they stand in the form. */
function readAnswers(): Answers {
  return {
    age: dial('age'),
    sex: choice('sex') === 'female' ? 'female' : 'male',
    heightCm: dial('heightCm'),
    weightKg: dial('weightKg'),
    highCalorieOften: choice('highCalorieOften') === 'yes',
    vegetables: choice('vegetables') as Answers['vegetables'],
    mealsPerDay: dial('mealsPerDay'),
    snacks: choice('snacks') as Frequency,
    waterLitres: dial('waterLitres'),
    alcohol: choice('alcohol') as Frequency,
    smokes: choice('smokes') === 'yes',
    countsCalories: choice('countsCalories') === 'yes',
    exerciseDaysPerWeek: dial('exerciseDaysPerWeek'),
    screenHoursPerDay: dial('screenHoursPerDay'),
    transport: choice('transport') as Transport,
    familyOverweight: choice('familyOverweight') === 'yes',
  };
}

/** Moves the BMI marker and figure as the height and weight dials turn. */
function updateBmi() {
  const bmi = bmiOf({ heightCm: dial('heightCm'), weightKg: dial('weightKg') });
  document.querySelector('[data-bmi]')!.textContent = bmi.toFixed(1);
  const position = Math.min(100, Math.max(0, ((bmi - 15) / 30) * 100));
  document.querySelector<HTMLElement>('[data-bmi-marker]')!.style.transform = `translateX(${position}%)`;
}

/** Scores the answers, draws the result, and saves it to this browser's history. */
async function score() {
  submit.disabled = true;
  submit.textContent = 'Asking the trees…';
  const model = await loadForest();
  const answers = readAnswers();
  const votesFor = (a: Answers) => {
    const raw = treeVotes(model, toModelRow(a, model.features));
    return CATEGORIES.map((c) => raw[model.classes.indexOf(c.code)] ?? 0);
  };
  const mine = rankOf(predict(model, toModelRow(answers, model.features)));
  const bmi = bmiOf(answers);
  const votes = votesFor(answers);
  drawResult(resultView, answers, bmi, votes, mine, scoreLevers(answers, mine, votesFor));
  drawHistory(historyView, addToHistory({ at: Date.now(), rank: mine, bmi: Number(bmi.toFixed(1)) }));
  checkView.hidden = true;
  resultView.hidden = false;
  submit.disabled = false;
  submit.textContent = 'See my result';
  window.scrollTo({ top: 0 });
  resultView.querySelector<HTMLElement>('h1')?.focus();
}

/** Clears the history with a short window to undo. */
function clearHistory() {
  const before = readHistory();
  writeHistory([]);
  drawHistory(historyView, []);
  historyView.hidden = false;
  const toast = document.querySelector<HTMLElement>('[data-undo]')!;
  toast.hidden = false;
  const timer = window.setTimeout(() => (toast.hidden = true), 6000);
  toast.querySelector('button')!.onclick = () => {
    window.clearTimeout(timer);
    writeHistory(before);
    drawHistory(historyView, before);
    toast.hidden = true;
  };
}

next.addEventListener('click', () => stepIsAnswered() && showStep(step + 1));
back.addEventListener('click', () => showStep(step - 1));
progress.forEach((p, i) => p.addEventListener('click', () => (i <= step || stepIsAnswered()) && showStep(i)));
form.addEventListener('change', (e) => (e.target as HTMLElement).closest('[role="radiogroup"]')?.removeAttribute('data-missing'));
form.addEventListener('input', updateBmi);
form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (stepIsAnswered()) void score();
});
form.addEventListener('pointerenter', () => void loadForest(), { once: true });
form.addEventListener('focusin', () => void loadForest(), { once: true });
document.querySelector('[data-change]')!.addEventListener('click', () => {
  resultView.hidden = true;
  checkView.hidden = false;
  showStep(0);
  window.scrollTo({ top: 0 });
});
document.querySelector('[data-print]')!.addEventListener('click', () => window.print());
window.addEventListener('beforeprint', () => document.querySelector<HTMLDetailsElement>('#result details')?.setAttribute('open', ''));
document.querySelector('[data-open-why]')!.addEventListener('click', () => why.showModal());
why.querySelector('[data-close]')!.addEventListener('click', () => why.close());
why.addEventListener('click', (e) => e.target === why && why.close());
document.querySelector('[data-clear]')!.addEventListener('click', clearHistory);

showStep(0);
updateBmi();
drawHistory(historyView, readHistory() satisfies HistoryEntry[]);
