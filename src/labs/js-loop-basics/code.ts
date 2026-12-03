import type { JsCheck, JsCheckCtx, JsFile } from '../../demos/types';

/**
 * Starting code and checks for js-loop-basics, the first loops lesson. A check
 * runs the student's code (with other data where it can), so it decides from
 * what the code does. It reads the source only after a failure, to name the
 * mistake in its note.
 */

type Run = ReturnType<JsCheckCtx['run']>;

const script = (text: string): JsFile[] => [{ name: 'script.js', text }];

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const lastOf = <T>(list: readonly T[]): T | undefined => list[list.length - 1];
const range = (from: number, to: number, by = 1) => {
  const out: number[] = [];
  for (let x = from; by > 0 ? x <= to : x >= to; x += by) out.push(x);
  return out;
};

/** Lines that are a number and nothing else. */
const numberLines = (r: Run) => r.output.filter((l) => /^\s*-?\d+\s*$/.test(l.text)).map((l) => Number(l.text));

/** The most passes any loop made. */
const passes = (r: Run) => Math.max(0, ...r.facts.loops.map((l) => l.runs));

const hasNote = (c: JsCheckCtx, rule: string) => c.notes.some((n) => n.rule === rule);

const BROKE = 'Your code stopped with an error before it finished. Fix the error under the output, then press Run.';
const keepName = (name: string) => `Keep the variable named \`${name}\`, and keep its \`let\` line at the top. Your loop has to read it.`;

/** Mistakes any loop can make, with the same note each time. */
function headerMistake(c: JsCheckCtx): string | undefined {
  if (hasNote(c, 'semicolon-after-header')) return 'There is a semicolon right after a `while` or `for` header, so the loop has no body. Delete that semicolon.';
  if (hasNote(c, 'assign-in-condition')) return 'A single `=` in a condition gives the variable a new value. To compare, use `>`, `<`, `>=`, or `<=`.';
  return undefined;
}

function check(id: string, label: string, test: JsCheck['test'], hints: string[], next = false): JsCheck {
  return { id, label, hints, test: (c) => headerMistake(c) ?? test(c), ...(next ? { next } : {}) };
}

/** A note for a loop that hit the editor's stop, from what its numbers did. */
function spun(name: string, n: number[], fix: string): string {
  if (n.length > 1 && n[1] === n[0]) return `\`${name}\` never changes, so the condition stays true and the loop never ends. ${fix}`;
  return `Your loop never ended. Read the message under the output. ${fix}`;
}

// --- step 1: the same five laps, the long way and with a loop -----------------

export const LAPS_START = script(`// The long way: one line of code for each lap
console.log("Lap 1");
console.log("Lap 2");
console.log("Lap 3");
console.log("Lap 4");
console.log("Lap 5");

console.log("--- The same thing with a loop ---");

let lap = 1;
while (lap <= 5) {
  console.log("Lap " + lap);
  lap = lap + 1;
}
`);

const lapNumbers = (r: Run) => {
  const cut = r.output.findIndex((l) => l.text.startsWith('---'));
  return r.output
    .slice(cut + 1)
    .map((l) => /^Lap (-?\d+)$/.exec(l.text.trim()))
    .filter((m) => m)
    .map((m) => Number(m![1]));
};

export const TWENTY_LAPS = check(
  'twenty',
  'Make the loop print Lap 1 through Lap 20',
  (c) => {
    const r = c.run();
    if (r.error) return BROKE;
    if (!c.loops().length) return 'Keep the `while` loop. Change one number in it, so that it prints 20 laps.';
    const n = lapNumbers(r);
    if (r.status === 'limit') return spun('lap', n, 'Put the loop back the way it was, then change only the 5.');
    if (same(n, range(1, 20))) return undefined;
    if (same(n, range(1, 5))) return 'The loop still stops at Lap 5. Change the number in the condition, `lap <= 5`.';
    if (same(n, range(1, 19))) return 'The loop stops at Lap 19. `lap < 20` is false when `lap` is 20. Use `lap <= 20`.';
    if (n.length && n[0] !== 1) return `The loop's laps start at Lap ${n[0]}. Put \`let lap = 1;\` back, and change the number in the condition instead.`;
    if (!n.length) return 'The loop prints no laps. Put the body back as `console.log("Lap " + lap);`.';
    return 'Make the loop print every lap from Lap 1 to Lap 20, one on each line. Change only the number in the condition.';
  },
  ['The number that decides when the loop stops is inside the `( )` after `while`.', 'The condition is `lap <= 5`. It stops the loop after Lap 5.', 'Change the condition to `lap <= 20`.'],
  // The starter's note is the task itself, not a mistake.
  true,
);

// --- step 4: a while loop that counts down ----------------------------------

export const COUNTDOWN_START = script(`let count = 5;

// Write your while loop here.


console.log("Liftoff!");
`);

export const COUNTS_DOWN = check(
  'counts-down',
  'Count down from count to 1, one number on each line',
  (c) => {
    const r = c.run({ data: { count: 8 } });
    if (r.dataMissing.length) return keepName('count');
    if (r.error) return BROKE;
    const loops = c.loops();
    if (!loops.length) return 'There is no loop yet. Write a `while` loop below the comment.';
    if (!loops.some((l) => l.kind === 'while')) return 'This step is for practicing `while`. Write a `while` loop here. You will write `for` loops later in this lesson.';
    const n = numberLines(r);
    if (r.status === 'limit') return spun('count', n, n.length > 1 && n[1] > n[0] ? '`count` goes up. Write `count = count - 1;` in the body to make it go down.' : 'Add `count = count - 1;` inside the loop, after the `console.log`.');
    if (!passes(r)) return 'Your loop never ran, because its condition was false the first time. The loop should keep going while `count` is greater than 0.';
    if (!n.length) return 'Print `count` inside the loop, with `console.log(count);`, so that each number shows up on its own line.';
    if (n.length > 1 && n[1] > n[0]) return 'These numbers go up. Make `count` 1 smaller on each pass: `count = count - 1;`.';
    if (n.length > 1 && n[0] - n[1] !== 1) return `Your numbers go down by ${n[0] - n[1]}. Make \`count\` 1 smaller on each pass: \`count = count - 1;\`.`;
    if (n[0] === 7 && lastOf(n) === 0) return 'Your countdown skips the first number and prints 0, because `count` goes down before it prints. In the body, print first, then subtract 1.';
    if (n[0] !== 8) return `The check set \`count\` to 8, and your countdown started at ${n[0]}. Print \`count\` itself, so that the countdown starts wherever \`count\` starts.`;
    if (lastOf(n) === 0) return 'Your countdown goes down to 0. Stop at 1: keep going while `count > 0`.';
    if (lastOf(n) === 2) return 'Your countdown stops at 2, one number early. Keep going while `count > 0`, so that 1 prints too.';
    return same(n, range(8, 1, -1)) ? undefined : 'Print every number from `count` down to 1, one on each line.';
  },
  [
    'A `while` loop looks like `while (condition) { ... }`. The body goes between the braces.',
    'The condition is `count > 0`. In the body, print `count`, then make it 1 smaller.',
    'Write `while (count > 0) {`, then `console.log(count);` and `count = count - 1;` on the next two lines, then `}`.',
  ],
);

export const LIFTOFF = check(
  'liftoff',
  'Print Liftoff! once, after the loop',
  (c) => {
    const r = c.run();
    const lift = r.output.filter((l) => /liftoff/i.test(l.text));
    if (!lift.length) return 'Keep `console.log("Liftoff!");` below the loop.';
    if (lift.length > 1) return `\`Liftoff!\` printed ${lift.length} times, because that line is inside the loop. Move it below the closing \`}\`.`;
    return lastOf(r.output) === lift[0] ? undefined : '`Liftoff!` printed before the countdown finished. Move that line below the closing `}` of the loop.';
  },
  ['Code after the closing `}` runs one time, after the loop ends.', 'Put `console.log("Liftoff!");` on the last line, below the `}`.'],
);

// --- step 6: fix an infinite loop -------------------------------------------

export const FOREVER_START = script(`let lap = 1;
while (lap <= 3) {
  console.log("Lap " + lap);
}
console.log("Race over!");
`);

const RACE = ['Lap 1', 'Lap 2', 'Lap 3', 'Race over!'];

export const RACE_ENDS = check(
  'race',
  'Print Lap 1, Lap 2, and Lap 3, then Race over!',
  (c) => {
    const r = c.run();
    if (r.error) return BROKE;
    const text = r.output.map((l) => l.text);
    if (r.status === 'limit') {
      if (hasNote(c, 'result-unused')) return '`lap + 1` works out a new number and throws it away, so `lap` stays 1. Write `lap = lap + 1;` to store it in `lap`.';
      return spun('lap', lapNumbers(r), 'Add `lap = lap + 1;` inside the loop, after the `console.log`, before the `}`.');
    }
    if (!c.loops().length) return 'Keep the `while` loop, and fix it so that it ends.';
    if (same(text, RACE)) return undefined;
    if (same(text, ['Lap 1', 'Lap 2', 'Race over!'])) return 'Only two laps printed. Did you change the condition? Put back `lap <= 3`.';
    if (text[0] === 'Lap 2') return 'Lap 1 is missing, because `lap` goes up before it prints. In the body, print first, then add 1.';
    return 'Print Lap 1, Lap 2, and Lap 3, then Race over!, one on each line.';
  },
  ['Look at `lap` while the loop runs. Does anything in the body change it?', 'The loop needs an update: a line in the body that makes `lap` 1 bigger.', 'Add `lap = lap + 1;` on its own line, right after `console.log("Lap " + lap);`.'],
);

// --- step 9: for loops --------------------------------------------------------

export const FOR_START = script(`let cheers = 3;
let limit = 50;

// Task 1: print Hooray! as many times as cheers says.


// Task 2: print 5, 10, 15, and so on, up to limit.

`);

const hoorays = (r: Run) => r.output.filter((l) => /hooray/i.test(l.text)).length;

/** The loop whose header or body mentions this text, if any. */
const loopWith = (c: JsCheckCtx, re: RegExp) => c.loops().find((l) => re.test(l.body) || re.test(l.head));

export const HOORAY = check(
  'hooray',
  'Print Hooray! as many times as cheers says, with a for loop',
  (c) => {
    const r = c.run({ data: { cheers: 4, limit: 20 } });
    if (r.dataMissing.length) return keepName(r.dataMissing[0]);
    if (r.error) return BROKE;
    const loop = loopWith(c, /hooray/i);
    if (!loop) return hoorays(r) ? 'Print `Hooray!` from inside a `for` loop, so that one line of code prints it again and again.' : 'Write a `for` loop under the Task 1 comment, and print `Hooray!` in its body.';
    if (loop.kind !== 'for') return 'This step is for practicing `for`. Write Task 1 with a `for` loop.';
    const n = hoorays(r);
    if (n === 4) return undefined;
    // The run also holds Task 2, so a stop at the limit is this loop's only when it printed too many cheers.
    if (r.status === 'limit') return n > 4 ? 'Your Hooray! loop never ends. Check the update at the end of the header: `i++` makes `i` go up by 1.' : 'Your program never ended, so the Hooray! loop never finished. Read the message under the output, and fix the loop that never ends.';
    if (n === 3) return 'The check set `cheers` to 4, and your loop still printed 3 cheers. Use `cheers` in the condition instead of a number: `i < cheers`.';
    if (n === 5) return 'The check set `cheers` to 4, and your loop printed 5 cheers, one too many. Starting at 0 with `<=` counts 0, 1, 2, 3, 4. Use `i < cheers`.';
    if (n === 0) return 'Your loop printed no cheers, because its condition was false the first time. Start at 0 and keep going while `i < cheers`.';
    return `The check set \`cheers\` to 4, and your loop printed ${n} cheers. Start \`i\` at 0 and keep going while \`i < cheers\`.`;
  },
  ['Start from the example in the lesson. It prints Hi 3 times.', 'Change the example: print `"Hooray!"`, and use `cheers` in place of the 3.', 'Write `for (let i = 0; i < cheers; i++) {`, then `console.log("Hooray!");`, then `}`.'],
);

export const FIVES = check(
  'fives',
  'Print 5, 10, 15, and so on, up to limit, with a for loop',
  (c) => {
    const r = c.run({ data: { cheers: 1, limit: 20 } });
    if (r.dataMissing.length) return keepName(r.dataMissing[0]);
    if (r.error) return BROKE;
    const n = numberLines(r);
    const loop = c.loops().find((l) => !/hooray/i.test(l.body));
    if (!loop) return 'Write a second `for` loop under the Task 2 comment, and print the loop variable in its body.';
    if (loop.kind !== 'for') return 'This step is for practicing `for`. Write Task 2 with a `for` loop.';
    if (r.status === 'limit') return spun('i', n, 'Check the update at the end of the header. To count by 5, use `i += 5`.');
    if (!n.length) return 'Print the loop variable in the body, with `console.log(i);`, so that each number shows up on its own line.';
    if (n.length > 1 && n[1] - n[0] === 1) return 'Your numbers go up by 1. Change the update at the end of the header to `i += 5`.';
    if (n.length > 1 && n[1] - n[0] !== 5) return `Your numbers go up by ${n[1] - n[0]}. Change the update to \`i += 5\`.`;
    if (n[0] === 0) return 'Your list starts at 0. Start `i` at 5.';
    if (n[0] !== 5) return `Your list starts at ${n[0]}. Start \`i\` at 5.`;
    if (lastOf(n)! > 20) return 'The check set `limit` to 20, and your list went past 20. Use `limit` in the condition, not a number.';
    if (lastOf(n) === 15) return 'The check set `limit` to 20, and your list stopped at 15. `i < limit` is false when `i` is 20. Use `i <= limit`.';
    if (lastOf(n)! < 20) return 'The check set `limit` to 20, and your list stopped early. Use `limit` in the condition: `i <= limit`.';
    return same(n, [5, 10, 15, 20]) ? undefined : 'Print each number from 5 up to `limit`, counting by 5, one on each line.';
  },
  ['Write a new `for` loop. Its start is 5, and its update counts by 5.', 'The condition keeps going while `i` is less than or equal to `limit`.', 'Write `for (let i = 5; i <= limit; i += 5) {`, then `console.log(i);`, then `}`.'],
);

// --- optional: a triangle of stars ------------------------------------------

export const STARS_START = script(`let rows = 5;

// Print a triangle of stars with rows lines.

`);

export const TRIANGLE = check(
  'triangle',
  'Print a triangle of stars with rows lines',
  (c) => {
    const r = c.run({ data: { rows: 3 } });
    if (r.dataMissing.length) return keepName('rows');
    if (r.error) return BROKE;
    if (!c.loops().length) return 'Use a loop, so that the triangle works for any number of rows.';
    if (r.status === 'limit') return 'Your loop never ended. Read the message under the output, and check the update.';
    const lines = r.output.map((l) => l.text.trim());
    if (same(lines, ['*', '**', '***'])) return undefined;
    if (lines[0] === '') return 'The first line is empty, because your code prints before it adds a star. On each pass, add the star first, then print.';
    if (lines.length && lines.every((t) => t === '*')) return 'Every line has one star. Keep a string that grows: add a `"*"` to it on each pass, then print the whole string.';
    if (lines.length !== 3) return `The check set \`rows\` to 3, and your code printed ${lines.length} lines. Use \`rows\` in the condition.`;
    return 'Print one star on the first line, and one more on each line after it.';
  },
  ['Make a string before the loop: `let line = "";`.', 'On each pass, add a star with `line = line + "*";`, then print `line`.', 'Write `for (let i = 0; i < rows; i++) {`, then `line = line + "*";` and `console.log(line);`, then `}`.'],
);
