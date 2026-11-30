import type { DemoInput } from '../../demos/types';
import type { LabSolution, Move } from '../solution';

/** Answer key for data-info. Every move goes through the same demo models the stage uses. */

const on = (demo: string, ...inputs: DemoInput[]): Move[] => inputs.map((input) => ({ demo, input }));
const clean = (demo: string, pairs: [string, string][]) => on(demo, ...pairs.map(([answer, to]) => ({ clean: answer, to })));

export const dataInfoSolution: LabSolution = {
  raw: { moves: on('survey', { tally: true }) },
  clean: {
    moves: clean('survey', [
      ['APCSP', 'AP CSP'],
      ['comp sci principles', 'AP CSP'],
      ['ap csp', 'AP CSP'],
      ['AP Computer Science Principles', 'AP CSP'],
      ['art', 'Art'],
      ['bio', 'Biology'],
      ['P.E.', 'PE'],
    ]),
  },
  flag: {
    moves: clean('survey', [
      ['asdfgh', 'invalid'],
      ['lunch', 'invalid'],
      ['', 'incomplete'],
    ]),
  },
  bias: { moves: on('bias', { size: 2400 }, { where: 'homerooms' }) },
  trend: { moves: on('scatter', { line: true }, { days: 10 }, { days: 60 }) },
  // Temperature across keeps sunburns up; then ice cream up.
  correlation: { moves: on('scatter', { axis: 'x', to: 'temp' }, { axis: 'y', to: 'cones' }) },
  combine: {
    moves: on('sources', { source: 'signup', on: true }, { source: 'past', on: true }),
    text: { 'next-year': '300 x 0.6 = 180' },
  },
  metadata: {
    moves: on('photo', { meta: 'tag' }, { meta: 'name' }, { meta: 'location' }),
    text: { pixels: '0' },
  },
  scale: {
    // The state on 1 then 4 computers; the country on 4 (too big), 1, then 16.
    moves: on('scale', { dataset: 'state' }, { computers: 4 }, { dataset: 'country' }, { computers: 1 }, { computers: 16 }),
    text: { eight: '80 / 8 = 10' },
  },
  review: {
    text: {
      q5: 'Biased data can lead to a wrong conclusion. The council posted the favorite-class survey on the AP CSP class page, so AP CSP won even with 2,400 answers. Collecting more answers from the same page would not help. I would post the survey in every homeroom so students from every class can answer.',
    },
  },
  // Optional extra challenge, after the submit step.
  bus: {
    moves: clean('bus', [
      ['15:45', '3:45 PM'],
      ['16:05', '4:05 PM'],
      ['25:10', 'invalid'],
      ['', 'incomplete'],
    ]),
    text: { most: '3:45 PM' },
  },
};
