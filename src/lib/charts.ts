/**
 * Geometry for the survey chart and the vote gauge, shared by build-time pages and the result script.
 */

/** A survey row for the charts: height in cm, weight in kg, category rank. */
export type SurveyPoint = readonly [number, number, number];

const PLOT = { left: 48, right: 620, top: 16, bottom: 400, minCm: 144, maxCm: 200, minKg: 35, maxKg: 180 };

/** Horizontal position of a height in the 680 by 440 survey chart. */
export const xOf = (cm: number) => PLOT.left + ((cm - PLOT.minCm) / (PLOT.maxCm - PLOT.minCm)) * (PLOT.right - PLOT.left);

/** Vertical position of a weight in the 680 by 440 survey chart. */
export const yOf = (kg: number) => PLOT.bottom - ((kg - PLOT.minKg) / (PLOT.maxKg - PLOT.minKg)) * (PLOT.bottom - PLOT.top);

/** Dashed BMI lines across the chart, with the label position at the right edge. */
export function bmiLines(levels: readonly number[] = [18.5, 25, 30, 35, 40]) {
  return levels.map((bmi) => {
    const points: string[] = [];
    for (let cm = PLOT.minCm; cm <= PLOT.maxCm; cm += 2) {
      points.push(`${points.length ? 'L' : 'M'}${xOf(cm).toFixed(1)} ${yOf(bmi * (cm / 100) ** 2).toFixed(1)}`);
    }
    return { bmi, d: points.join(' '), labelY: yOf(bmi * 4) + 4 };
  });
}

/** Axis tick positions and labels for heights and weights. */
export const ticks = {
  x: [150, 160, 170, 180, 190].map((cm) => ({ cm, x: xOf(cm) })),
  y: [40, 60, 80, 100, 120, 140, 160].map((kg) => ({ kg, y: yOf(kg) + 4 })),
  gridX: [150, 160, 170, 180, 190, 200].map(xOf),
  gridY: [40, 60, 80, 100, 120, 140, 160, 180].map(yOf),
};

/** People per 12px square of the chart, as square cells sized and lit by how many people fall in them. */
export function densityCells(points: readonly SurveyPoint[], cell = 12) {
  const counts = new Map<string, { col: number; row: number; n: number }>();
  for (const [cm, kg] of points) {
    const col = Math.floor((xOf(cm) - PLOT.left) / cell);
    const row = Math.floor((yOf(kg) - PLOT.top) / cell);
    const key = `${col},${row}`;
    const hit = counts.get(key) ?? { col, row, n: 0 };
    hit.n += 1;
    counts.set(key, hit);
  }
  return [...counts.values()].map(({ col, row, n }) => {
    const level = n >= 12 ? 4 : n >= 6 ? 3 : n >= 3 ? 2 : 1;
    const size = 4 + level * 2;
    return {
      x: PLOT.left + col * cell + (cell - size) / 2,
      y: PLOT.top + row * cell + (cell - size) / 2,
      size,
      level,
      col,
    };
  });
}

const GAUGE = { cx: 340, cy: 320, band: 140, labels: 296, firstRow: 162, rowGap: 13, dotGap: 12.5 };
const SECTOR = 180 / 7;
const polar = (deg: number, r: number) => ({
  x: GAUGE.cx + r * Math.cos((deg * Math.PI) / 180),
  y: GAUGE.cy + r * Math.sin((deg * Math.PI) / 180),
});

/** The 680 by 360 semicircle gauge: one band per category, each tree's vote as a dot, and a needle on `mine`. */
export function gaugeGeometry(votes: readonly number[], mine: number) {
  const bands = votes.map((_, i) => {
    const a0 = polar(180 + i * SECTOR + 1.5, GAUGE.band);
    const a1 = polar(180 + (i + 1) * SECTOR - 1.5, GAUGE.band);
    const label = polar(180 + (i + 0.5) * SECTOR, GAUGE.labels);
    return {
      d: `M${a0.x.toFixed(1)} ${a0.y.toFixed(1)} A${GAUGE.band} ${GAUGE.band} 0 0 1 ${a1.x.toFixed(1)} ${a1.y.toFixed(1)}`,
      labelX: label.x,
      labelY: label.y + 4,
      mine: i === mine,
    };
  });
  const dots: { x: number; y: number; mine: boolean; order: number }[] = [];
  votes.forEach((count, i) => {
    let placed = 0;
    for (let row = 0; placed < count; row += 1) {
      const r = GAUGE.firstRow + row * GAUGE.rowGap;
      const slots = Math.floor((r * (SECTOR - 4) * Math.PI) / 180 / GAUGE.dotGap);
      for (let s = 0; s < slots && placed < count; s += 1, placed += 1) {
        const p = polar(180 + i * SECTOR + 2 + ((s + 0.5) * (SECTOR - 4)) / slots, r);
        dots.push({ x: p.x, y: p.y, mine: i === mine, order: dots.length });
      }
    }
  });
  const needle = polar(180 + (mine + 0.5) * SECTOR, 128);
  return { bands, dots, needle, center: { x: GAUGE.cx, y: GAUGE.cy } };
}
