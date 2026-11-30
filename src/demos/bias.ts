import { BIAS_SIZES, biasTop, PLACES, type Place } from './infoData';
import type { BiasSpec, DemoFacts, DemoModel } from './types';

export interface BiasState {
  where: Place;
  size: number;
  /** Every place and size looked at, as "place:size". */
  tried: string[];
}

const add = (tried: string[], k: string) => (tried.includes(k) ? tried : [...tried, k]);

export const biasModel: DemoModel<BiasSpec, BiasState> = {
  init: () => ({ where: 'csp', size: BIAS_SIZES[0], tried: [`csp:${BIAS_SIZES[0]}`] }),
  apply(_spec, s, input) {
    if ('where' in input) {
      if (!PLACES.includes(input.where) || input.where === s.where) return s;
      return { ...s, where: input.where, tried: add(s.tried, `${input.where}:${s.size}`) };
    }
    if ('size' in input) {
      if (!BIAS_SIZES.includes(input.size) || input.size === s.size) return s;
      return { ...s, size: input.size, tried: add(s.tried, `${s.where}:${input.size}`) };
    }
    return s;
  },
  facts(_spec, s) {
    const top = biasTop(s.where, s.size);
    const f: DemoFacts = { where: s.where, size: s.size, top: top.name, share: top.share };
    for (const k of s.tried) f[`tried:${k}`] = true;
    return f;
  },
};
