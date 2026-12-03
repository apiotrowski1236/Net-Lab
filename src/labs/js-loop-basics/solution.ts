import { traceOf } from '../../demos/loops';
import type { DemoInput, LoopProgram } from '../../demos/types';
import type { LabSolution, Move } from '../solution';
import { DOWN_BY_3, FOR_LAPS, LAPS, NO_UPDATE } from './index';

/** Answer key for js-loop-basics. Every move goes through the same demo models the stage uses. */

const on = (demo: string, ...inputs: DemoInput[]): Move[] => inputs.map((input) => ({ demo, input }));
const write = (code: string): DemoInput[] => [{ edit: 'script.js', code }, { run: true }];

/** Next, once for every move of the loop. With `predict`, each check gets the right guess instead. */
const watch = (p: LoopProgram, predict = false): DemoInput[] => traceOf(p).map((m) => (predict && m.part === 'test' ? { predict: m.result! } : { advance: 1 }));

export const LAPS_20 = `// The long way: one line of code for each lap
console.log("Lap 1");
console.log("Lap 2");
console.log("Lap 3");
console.log("Lap 4");
console.log("Lap 5");

console.log("--- The same thing with a loop ---");

let lap = 1;
while (lap <= 20) {
  console.log("Lap " + lap);
  lap = lap + 1;
}
`;

export const COUNTDOWN = `let count = 5;

while (count > 0) {
  console.log(count);
  count = count - 1;
}

console.log("Liftoff!");
`;

export const RACE = `let lap = 1;
while (lap <= 3) {
  console.log("Lap " + lap);
  lap = lap + 1;
}
console.log("Race over!");
`;

export const FOR_LOOPS = `let cheers = 3;
let limit = 50;

// Task 1: print Hooray! as many times as cheers says.
for (let i = 0; i < cheers; i++) {
  console.log("Hooray!");
}

// Task 2: print 5, 10, 15, and so on, up to limit.
for (let i = 5; i <= limit; i += 5) {
  console.log(i);
}
`;

export const STARS = `let rows = 5;

// Print a triangle of stars with rows lines.
let line = "";
for (let i = 0; i < rows; i++) {
  line = line + "*";
  console.log(line);
}
`;

const set = (loopSet: 'start' | 'end', to: number): DemoInput => ({ loopSet, to });

export const jsLoopBasicsSolution: LabSolution = {
  why: { moves: [{ demo: 'laps', input: { run: true } }, ...on('laps', ...write(LAPS_20))] },
  while: { moves: on('watch', ...watch(LAPS)) },
  predict: { moves: on('predict', ...watch(DOWN_BY_3, true)) },
  countdown: { moves: on('countdown', ...write(COUNTDOWN)) },
  forever: { moves: on('forever', ...watch(NO_UPDATE)) },
  // The broken starter first, the way a student meets it: Run stops the loop.
  fix: { moves: on('race', { run: true }, ...write(RACE)) },
  for: { moves: on('for', ...watch(FOR_LAPS)) },
  builder: {
    moves: on(
      'builder',
      // 1 to 10: start 1, i <= 10
      set('start', 1),
      { loopOp: '<=' },
      set('end', 10),
      // 0 to 10 by 2
      set('start', 0),
      { loopBy: 2 },
      // 10 down to 1: start 10, i >= 1, i--
      set('start', 10),
      { loopOp: '>=' },
      set('end', 1),
      { loopBy: -1 },
      // 5 to 20 by 5: start 5, i <= 20, i += 5
      { loopBy: 5 },
      set('start', 5),
      { loopOp: '<=' },
      set('end', 20),
    ),
  },
  'write-for': { moves: on('loops', ...write(FOR_LOOPS)) },
  reflect: {
    text: {
      'explain-loop':
        'First the start line makes the variable, one time. Then the loop checks the condition. If it is true, the body runs, and the update changes the variable, and the loop goes back to check again. When the condition is false the loop ends and the code after it runs. An infinite loop happens when nothing changes the variable, so the condition stays true forever.',
    },
  },
  stars: { moves: on('stars', ...write(STARS)) },
};
