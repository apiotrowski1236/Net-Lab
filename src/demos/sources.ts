import { CAME_SHARE, ESTIMATE, SIGNUPS, SOURCES, type SourceId } from './infoData';
import type { DemoFacts, DemoModel, SourcesSpec } from './types';

export interface SourcesState {
  /** Sources in use, in the order they were turned on. */
  on: SourceId[];
}

/** What the sources in use let the council conclude. `estimate` is set once they can give a head count. */
export function conclusion(on: SourceId[]): { estimate?: number; lines: string[] } {
  const has = (id: SourceId) => on.includes(id);
  if (!on.length) return { lines: ['Turn on a source to see what it can tell the council.'] };
  if (has('signup') && has('past')) {
    const lines = [`${SIGNUPS} signed up this year. In past years, ${CAME_SHARE * 100}% of the people who signed up came.`, `${SIGNUPS} × ${CAME_SHARE * 100}% = about ${ESTIMATE} people.`];
    if (has('social')) lines.push("The post shows people are interested, but likes can't be turned into a head count. The estimate stays the same.");
    return { estimate: ESTIMATE, lines };
  }
  const lines: string[] = [];
  if (has('signup')) lines.push(`${SIGNUPS} people said yes. But do people who sign up always come? This source can't say.`);
  if (has('past')) lines.push("In past years, about 60% of the people who signed up came. But how many signed up this year? This source can't say.");
  if (has('social')) lines.push("412 people liked the post. A like doesn't mean someone will come, and some of them don't go to Ridgeview.");
  return { lines };
}

export const sourcesModel: DemoModel<SourcesSpec, SourcesState> = {
  init: () => ({ on: [] }),
  apply(_spec, s, input) {
    if (!('source' in input) || !SOURCES.some((x) => x.id === input.source)) return s;
    const has = s.on.includes(input.source);
    if (input.on === has) return s;
    return { on: input.on ? [...s.on, input.source] : s.on.filter((x) => x !== input.source) };
  },
  facts(_spec, s) {
    const f: DemoFacts = { count: s.on.length, estimate: conclusion(s.on).estimate ?? 0 };
    for (const id of s.on) f[`used:${id}`] = true;
    return f;
  },
};
