import { fitLine, patternOf, pointsOf, type Measure } from './infoData';
import type { DemoFacts, DemoModel, ScatterSpec } from './types';

export interface ScatterState {
  days: number;
  x: Measure;
  y: Measure;
  line: boolean;
  /** Every day count and every pair of measures plotted: "days:60", "pair:burns+temp" (names A to Z). */
  tried: string[];
}

const add = (tried: string[], ...ks: string[]) => ks.reduce((t, k) => (t.includes(k) ? t : [...t, k]), tried);
export const pairKey = (a: Measure, b: Measure) => `pair:${[a, b].sort().join('+')}`;

export const scatterModel: DemoModel<ScatterSpec, ScatterState> = {
  init: (spec) => {
    const days = spec.days[0];
    return { days, x: spec.x, y: spec.y, line: false, tried: [`days:${days}`, pairKey(spec.x, spec.y)] };
  },
  apply(spec, s, input) {
    if ('days' in input) {
      if (!spec.days.includes(input.days) || input.days === s.days) return s;
      return { ...s, days: input.days, tried: add(s.tried, `days:${input.days}`) };
    }
    if ('axis' in input) {
      if (!spec.measures.includes(input.to) || s[input.axis] === input.to) return s;
      // Picking the measure the other axis shows swaps the two.
      const other = input.axis === 'x' ? 'y' : 'x';
      const next = { ...s, [input.axis]: input.to } as ScatterState;
      if (s[other] === input.to) next[other] = s[input.axis];
      return { ...next, tried: add(s.tried, pairKey(next.x, next.y)) };
    }
    if ('line' in input) return !spec.line || input.line === s.line ? s : { ...s, line: input.line };
    return s;
  },
  facts(_spec, s) {
    const fit = fitLine(pointsOf(s.days, s.x, s.y));
    const f: DemoFacts = { days: s.days, x: s.x, y: s.y, line: s.line, pattern: patternOf(fit), r: Math.round(fit.r * 100) / 100 };
    for (const k of s.tried) f[k] = true;
    return f;
  },
};
