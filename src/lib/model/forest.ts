/**
 * Runs the exported random forest in the browser, matching scikit-learn's RandomForestClassifier.predict.
 */

/** One decision tree as parallel arrays; the left child of node n is always n + 1. */
interface TreeJson {
  f: number[];
  t: number[];
  r: number[];
  v: (number | number[])[];
}

/** The forest written by model/export.py: feature order, scaler, class codes and trees. */
export interface ForestJson {
  features: string[];
  mean: number[];
  scale: number[];
  classes: number[];
  trees: TreeJson[];
}

/**
 * Scales a row the way the training data was scaled, then stores it as float32,
 * because scikit-learn's trees compare float32 features against float64 thresholds.
 */
function scaleRow(forest: ForestJson, row: readonly number[]): Float32Array {
  return Float32Array.from(row, (value, i) => (value - (forest.mean[i] ?? 0)) / (forest.scale[i] ?? 1));
}

/** The leaf a scaled row lands in: a class index when the leaf is pure, otherwise class probabilities. */
function leafOf(tree: TreeJson, x: Float32Array): number | number[] {
  let node = 0;
  while ((tree.f[node] ?? -1) !== -1) {
    const value = x[tree.f[node] ?? 0] ?? 0;
    node = value <= (tree.t[node] ?? 0) ? node + 1 : tree.r[node] ?? 0;
  }
  return tree.v[node] ?? 0;
}

/** How many trees pick each class, in the order of forest.classes. */
export function treeVotes(forest: ForestJson, row: readonly number[]): number[] {
  const x = scaleRow(forest, row);
  const votes = forest.classes.map(() => 0);
  for (const tree of forest.trees) {
    const leaf = leafOf(tree, x);
    const pick = typeof leaf === 'number' ? leaf : leaf.indexOf(Math.max(...leaf));
    votes[pick] = (votes[pick] ?? 0) + 1;
  }
  return votes;
}

/**
 * The class code scikit-learn predicts: the class with the highest mean probability across trees,
 * the first one on a tie, as numpy's argmax does.
 */
export function predict(forest: ForestJson, row: readonly number[]): number {
  const x = scaleRow(forest, row);
  const totals = forest.classes.map(() => 0);
  for (const tree of forest.trees) {
    const leaf = leafOf(tree, x);
    if (typeof leaf === 'number') totals[leaf] = (totals[leaf] ?? 0) + 1;
    else leaf.forEach((p, i) => (totals[i] = (totals[i] ?? 0) + p));
  }
  const best = totals.indexOf(Math.max(...totals));
  return forest.classes[best] ?? 0;
}
