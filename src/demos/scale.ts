import { COMPUTERS, SCALE_ORDER, scaleRun, type ScaleSet } from './infoData';
import type { DemoFacts, DemoModel, ScaleSpec } from './types';

export interface ScaleState {
  set: ScaleSet;
  computers: number;
  /** Every data set and number of computers tried, as "set:computers". */
  tried: string[];
}

const add = (tried: string[], k: string) => (tried.includes(k) ? tried : [...tried, k]);

export const scaleModel: DemoModel<ScaleSpec, ScaleState> = {
  init: () => ({ set: 'school', computers: 1, tried: ['school:1'] }),
  apply(_spec, s, input) {
    if ('dataset' in input) {
      if (!SCALE_ORDER.includes(input.dataset) || input.dataset === s.set) return s;
      return { ...s, set: input.dataset, tried: add(s.tried, `${input.dataset}:${s.computers}`) };
    }
    if ('computers' in input) {
      if (!COMPUTERS.includes(input.computers) || input.computers === s.computers) return s;
      return { ...s, computers: input.computers, tried: add(s.tried, `${s.set}:${input.computers}`) };
    }
    return s;
  },
  facts(_spec, s) {
    const r = scaleRun(s.set, s.computers);
    const f: DemoFacts = { set: s.set, computers: s.computers, fits: r.fits, minutes: Math.round(r.minutes * 100) / 100 };
    for (const k of s.tried) {
      f[`tried:${k}`] = true;
      const [set, n] = k.split(':');
      if (scaleRun(set as ScaleSet, Number(n)).fits) f[`counted:${set}`] = true;
    }
    return f;
  },
};
