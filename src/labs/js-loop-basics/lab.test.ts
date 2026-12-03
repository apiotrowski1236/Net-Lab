import { describe, expect, test } from 'vitest';
import { findCurriculum } from '../../curricula';
import { jsModel, type JsState } from '../../demos/js';
import { builderRun, codeLines, loopBuilderModel, loopTraceModel, STUCK_AFTER, traceOf, type LoopTraceState } from '../../demos/loops';
import type { DemoInput, JsCheck, JsSpec, LoopTraceSpec } from '../../demos/types';
import { findLab } from '../index';
import { BUILDER, DOWN_BY_3, FOR_LAPS, jsLoopBasicsLab, LAPS, NO_UPDATE } from './index';
import { COUNTDOWN, FOR_LOOPS, LAPS_20, RACE, STARS } from './solution';

const editors = jsLoopBasicsLab.steps.flatMap((s) => (s.demos ?? []).filter((d): d is JsSpec => d.kind === 'js'));
const editor = (id: string) => editors.find((d) => d.id === id)!;

/** Writes the code (or keeps the starter) and presses Run, then Stop if a prompt is up. */
function attempt(s: JsSpec, code?: string): JsState {
  let state = jsModel.init(s);
  if (code !== undefined) state = jsModel.apply(s, state, { edit: 'script.js', code });
  state = jsModel.apply(s, state, { run: true });
  return jsModel.apply(s, state, { stop: true });
}
const noteFor = (s: JsSpec, code?: string) => attempt(s, code).checks?.find((c) => !c.ok)?.note;

function expectCorrect(s: JsSpec, code: string) {
  const state = attempt(s, code);
  expect(state.last?.status).toBe('ok');
  expect(state.checks?.filter((c) => !c.ok).map((c) => `${c.id}: ${c.note}`)).toEqual([]);
  expect(state.notes?.map((n) => n.text) ?? []).toEqual([]);
}

function wrong(id: string, cases: [string, string | undefined, string][]) {
  test.each(cases)(`${id}: %s`, (_, code, note) => {
    expect(noteFor(editor(id), code)).toBe(note);
  });
}

const run = <S, St>(model: { init(s: S): St; apply(s: S, st: St, i: DemoInput): St }, spec: S, inputs: DemoInput[], from?: St) => inputs.reduce((st, i) => model.apply(spec, st, i), from ?? model.init(spec));
const trace = (spec: LoopTraceSpec, inputs: DemoInput[]) => run<LoopTraceSpec, LoopTraceState>(loopTraceModel, spec, inputs);
const nexts = (n: number): DemoInput[] => Array.from({ length: n }, () => ({ advance: 1 }));

describe('the lab', () => {
  test('is a lesson with no network in Intro CS, just before the loops practice lab', () => {
    expect(jsLoopBasicsLab.build).toBeUndefined();
    expect(jsLoopBasicsLab).toMatchObject({ id: 'js-loop-basics', unit: 0, codehs: [], ced: [] });
    expect(findLab('js-loop-basics')).toBe(jsLoopBasicsLab);
    const labs = findCurriculum('intro')!.labs;
    expect(labs.indexOf('js-loop-basics')).toBe(labs.indexOf('js-loops') - 1);
  });

  test('has 11 steps through submit, then one optional challenge with no points', () => {
    const ids = jsLoopBasicsLab.steps.map((s) => s.id);
    expect(ids.indexOf('reflect')).toBe(9);
    expect(ids.indexOf('submit')).toBe(10);
    const extra = jsLoopBasicsLab.steps.slice(11);
    expect(extra.map((s) => s.title)).toEqual(['Optional extra challenge: a triangle of stars']);
    expect(extra.every((s) => s.extra)).toBe(true);
  });

  test('gives every check a hint ladder that ends in code', () => {
    for (const c of editors.flatMap((d) => d.checks as JsCheck[])) {
      expect(c.hints?.length ?? 0, c.id).toBeGreaterThanOrEqual(2);
      expect(c.hints![c.hints!.length - 1], c.id).toMatch(/`[^`]+`/);
    }
  });

  test('starters draw no "Something to check" note, except the infinite loop students fix', () => {
    for (const s of editors) {
      const notes = attempt(s).notes?.map((n) => n.rule) ?? [];
      expect(notes, s.id).toEqual(s.id === 'race' ? ['while-unchanged'] : []);
    }
  });

  test('the answer key passes every check with no notes', () => {
    expectCorrect(editor('laps'), LAPS_20);
    expectCorrect(editor('countdown'), COUNTDOWN);
    expectCorrect(editor('race'), RACE);
    expectCorrect(editor('loops'), FOR_LOOPS);
    expectCorrect(editor('stars'), STARS);
  });
});

describe('loop-trace', () => {
  test('runs start, then condition, body, update on each pass, then the false check and the code after', () => {
    expect(traceOf(LAPS).map((m) => m.part)).toEqual(['init', ...Array(5).fill(['test', 'body', 'update']).flat(), 'test', 'after']);
    const last = traceOf(LAPS).at(-1)!;
    expect(last).toMatchObject({ value: 6, pass: 5, checks: 6, out: 'Done!' });
    expect(traceOf(LAPS).filter((m) => m.out).map((m) => m.out)).toEqual(['Lap 1', 'Lap 2', 'Lap 3', 'Lap 4', 'Lap 5', 'Done!']);
  });

  test('counts down by 3 and stops at -2 without printing it', () => {
    const moves = traceOf(DOWN_BY_3);
    expect(moves.filter((m) => m.part === 'body').map((m) => m.out)).toEqual(['10', '7', '4', '1']);
    expect(moves.filter((m) => m.part === 'test').map((m) => m.result)).toEqual([true, true, true, true, false]);
    expect(moves.at(-1)).toMatchObject({ part: 'after', value: -2 });
  });

  test('a loop with no update stops itself after a few passes, with lap still 1', () => {
    const moves = traceOf(NO_UPDATE);
    expect(moves.some((m) => m.part === 'update')).toBe(false);
    expect(moves.at(-1)).toMatchObject({ part: 'stuck', value: 1, pass: STUCK_AFTER });
  });

  test('Next walks the moves, and the facts count passes and checks', () => {
    const spec = jsLoopBasicsLab.steps.find((s) => s.id === 'while')!.demos![0] as LoopTraceSpec;
    const s = trace(spec, nexts(5));
    expect(loopTraceModel.facts(spec, s)).toMatchObject({ pos: 5, passes: 1, checks: 2, done: false });
    const end = trace(spec, nexts(40));
    expect(loopTraceModel.facts(spec, end)).toMatchObject({ done: true, passes: 5, checks: 6, stuck: false });
  });

  test('Skip to the end waits for one whole pass', () => {
    const spec = jsLoopBasicsLab.steps.find((s) => s.id === 'forever')!.demos![0] as LoopTraceSpec;
    expect(trace(spec, [{ advance: 1 }, { finish: true }]).pos).toBe(1);
    const s = trace(spec, [...nexts(3), { finish: true }]);
    expect(loopTraceModel.facts(spec, s)).toMatchObject({ done: true, stuck: true });
  });

  test('predict mode waits for a guess at each check, and Next and Skip do nothing there', () => {
    const spec = jsLoopBasicsLab.steps.find((s) => s.id === 'predict')!.demos![0] as LoopTraceSpec;
    const atCheck = trace(spec, [{ advance: 1 }]);
    expect(loopTraceModel.apply(spec, atCheck, { advance: 1 })).toBe(atCheck);
    expect(loopTraceModel.apply(spec, atCheck, { finish: true })).toBe(atCheck);
    const guessed = trace(spec, [{ advance: 1 }, { predict: false }]);
    expect(guessed).toEqual({ pos: 2, said: [false] });
    expect(loopTraceModel.apply(spec, guessed, { predict: true })).toBe(guessed);
    expect(loopTraceModel.facts(spec, guessed)).toMatchObject({ guessed: 1, right: 0, wrong: 1 });
  });

  test('a for loop puts start, condition, and update on the header line, and its twin is the while loop', () => {
    const text = (style?: 'while' | 'for') => codeLines(FOR_LAPS, style).map((l) => l.map((s) => s.text).join(''));
    expect(text()).toEqual(['for (let i = 1; i <= 5; i++) {', '  console.log("Lap " + i);', '}', 'console.log("Done!");']);
    expect(text('while')).toEqual(['let i = 1;', 'while (i <= 5) {', '  console.log("Lap " + i);', '  i++;', '}', 'console.log("Done!");']);
    expect(codeLines(NO_UPDATE).map((l) => l.map((s) => s.text).join(''))).not.toContain('  lap = lap + 0;');
  });
});

describe('loop-builder', () => {
  test('prints, stops, never runs, or never ends', () => {
    expect(builderRun({ start: 0, op: '<', end: 5, by: 1 })).toEqual({ values: [0, 1, 2, 3, 4], stop: 5, forever: false });
    expect(builderRun({ start: 10, op: '<', end: 5, by: 1 })).toEqual({ values: [], stop: 10, forever: false });
    expect(builderRun({ start: 0, op: '>=', end: 0, by: 1 }).forever).toBe(true);
    expect(builderRun({ start: 20, op: '<=', end: 20, by: 5 })).toEqual({ values: [20], stop: 25, forever: false });
  });

  test('checks off each target the loop prints exactly, and keeps it checked', () => {
    const s = run(loopBuilderModel, BUILDER, [{ loopSet: 'start', to: 1 }, { loopOp: '<=' }, { loopSet: 'end', to: 10 }, { loopSet: 'start', to: 10 }, { loopSet: 'end', to: 1 }]);
    expect(s.found).toEqual([0]);
    expect(loopBuilderModel.facts(BUILDER, s)).toMatchObject({ 'target:0': true, count: 0, 'seen:none': true, all: false });
    const down = run(loopBuilderModel, BUILDER, [{ loopOp: '>=' }, { loopBy: -1 }], s);
    expect(down.found).toEqual([0, 2]);
  });

  test('keeps the start and end on the number line, and ignores updates it does not offer', () => {
    const s = run(loopBuilderModel, BUILDER, [{ loopSet: 'start', to: -3 }, { loopSet: 'end', to: 99 }, { loopBy: 3 }]);
    expect(s).toMatchObject({ start: 0, end: 20, by: 1 });
  });
});

describe('step 1: laps', () => {
  const start = editor('laps').files[0].text;
  wrong('laps', [
    ['the starter', undefined, 'The loop still stops at Lap 5. Change the number in the condition, `lap <= 5`.'],
    ['< 20', start.replace('lap <= 5', 'lap < 20'), 'The loop stops at Lap 19. `lap < 20` is false when `lap` is 20. Use `lap <= 20`.'],
    ['start changed', start.replace('let lap = 1', 'let lap = 16').replace('lap <= 5', 'lap <= 20'), "The loop's laps start at Lap 16. Put `let lap = 1;` back, and change the number in the condition instead."],
    ['update dropped', start.replace('lap = lap + 1;', 'lap + 1;'), '`lap` never changes, so the condition stays true and the loop never ends. Put the loop back the way it was, then change only the 5.'],
  ]);
});

describe('step 4: countdown', () => {
  const cd = (body: string) => `let count = 5;\n\n${body}\n\nconsole.log("Liftoff!");\n`;
  wrong('countdown', [
    ['the starter', undefined, 'There is no loop yet. Write a `while` loop below the comment.'],
    ['no update', cd('while (count > 0) {\n  console.log(count);\n}'), '`count` never changes, so the condition stays true and the loop never ends. Add `count = count - 1;` inside the loop, after the `console.log`.'],
    ['goes up', cd('while (count > 0) {\n  console.log(count);\n  count = count + 1;\n}'), 'Your loop never ended. Read the message under the output. `count` goes up. Write `count = count - 1;` in the body to make it go down.'],
    ['update first', cd('while (count > 0) {\n  count = count - 1;\n  console.log(count);\n}'), 'Your countdown skips the first number and prints 0, because `count` goes down before it prints. In the body, print first, then subtract 1.'],
    ['down to 0', cd('while (count >= 0) {\n  console.log(count);\n  count = count - 1;\n}'), 'Your countdown goes down to 0. Stop at 1: keep going while `count > 0`.'],
    ['stops at 2', cd('while (count > 1) {\n  console.log(count);\n  count = count - 1;\n}'), 'Your countdown stops at 2, one number early. Keep going while `count > 0`, so that 1 prints too.'],
    ['down by 2', cd('while (count > 0) {\n  console.log(count);\n  count = count - 2;\n}'), 'Your numbers go down by 2. Make `count` 1 smaller on each pass: `count = count - 1;`.'],
    ['never runs', cd('while (count < 0) {\n  console.log(count);\n  count = count - 1;\n}'), 'Your loop never ran, because its condition was false the first time. The loop should keep going while `count` is greater than 0.'],
    ['semicolon', cd('while (count > 0); {\n  console.log(count);\n  count--;\n}'), 'There is a semicolon right after a `while` or `for` header, so the loop has no body. Delete that semicolon.'],
    ['a for loop', cd('for (let i = count; i > 0; i--) {\n  console.log(i);\n}'), 'This step is for practicing `while`. Write a `while` loop here. You will write `for` loops later in this lesson.'],
    ['typed start', cd('let n = 5;\nwhile (n > 0) {\n  console.log(n);\n  n = n - 1;\n}'), 'The check set `count` to 8, and your countdown started at 5. Print `count` itself, so that the countdown starts wherever `count` starts.'],
    ['Liftoff in the loop', 'let count = 5;\nwhile (count > 0) {\n  console.log(count);\n  count = count - 1;\n  console.log("Liftoff!");\n}\n', '`Liftoff!` printed 5 times, because that line is inside the loop. Move it below the closing `}`.'],
  ]);
  test('count-- works too', () => expectCorrect(editor('countdown'), cd('while (count > 0) {\n  console.log(count);\n  count--;\n}')));
});

describe('step 6: the race that never ends', () => {
  const race = (body: string, after = '') => `let lap = 1;\nwhile (lap <= 3) {\n${body}\n}\n${after}console.log("Race over!");\n`;
  wrong('race', [
    ['the starter', undefined, '`lap` never changes, so the condition stays true and the loop never ends. Add `lap = lap + 1;` inside the loop, after the `console.log`, before the `}`.'],
    ['lap + 1', race('  console.log("Lap " + lap);\n  lap + 1;'), '`lap + 1` works out a new number and throws it away, so `lap` stays 1. Write `lap = lap + 1;` to store it in `lap`.'],
    ['update after the loop', race('  console.log("Lap " + lap);', 'lap = lap + 1;\n'), '`lap` never changes, so the condition stays true and the loop never ends. Add `lap = lap + 1;` inside the loop, after the `console.log`, before the `}`.'],
    ['update first', race('  lap = lap + 1;\n  console.log("Lap " + lap);'), 'Lap 1 is missing, because `lap` goes up before it prints. In the body, print first, then add 1.'],
  ]);
  test('lap++ works too', () => expectCorrect(editor('race'), race('  console.log("Lap " + lap);\n  lap++;')));
});

describe('step 9: for loops', () => {
  const fl = (a: string, b = '') => `let cheers = 3;\nlet limit = 50;\n\n${a}\n\n${b}\n`;
  const H = 'for (let i = 0; i < cheers; i++) {\n  console.log("Hooray!");\n}';
  wrong('loops', [
    ['the starter', undefined, 'Write a `for` loop under the Task 1 comment, and print `Hooray!` in its body.'],
    ['typed 3', fl('for (let i = 0; i < 3; i++) {\n  console.log("Hooray!");\n}'), 'The check set `cheers` to 4, and your loop still printed 3 cheers. Use `cheers` in the condition instead of a number: `i < cheers`.'],
    ['0 and <=', fl('for (let i = 0; i <= cheers; i++) {\n  console.log("Hooray!");\n}'), 'The check set `cheers` to 4, and your loop printed 5 cheers, one too many. Starting at 0 with `<=` counts 0, 1, 2, 3, 4. Use `i < cheers`.'],
    ['a while loop', fl('let k = 0;\nwhile (k < cheers) {\n  console.log("Hooray!");\n  k++;\n}'), 'This step is for practicing `for`. Write Task 1 with a `for` loop.'],
    ['no task 2', fl(H), 'Write a second `for` loop under the Task 2 comment, and print the loop variable in its body.'],
    ['by 1', fl(H, 'for (let i = 5; i <= limit; i++) {\n  console.log(i);\n}'), 'Your numbers go up by 1. Change the update at the end of the header to `i += 5`.'],
    ['< limit', fl(H, 'for (let i = 5; i < limit; i += 5) {\n  console.log(i);\n}'), 'The check set `limit` to 20, and your list stopped at 15. `i < limit` is false when `i` is 20. Use `i <= limit`.'],
    ['task 2 never ends', fl(H, 'for (let i = 5; i <= limit; i + 5) {\n  console.log(i);\n}'), '`i` never changes, so the condition stays true and the loop never ends. Check the update at the end of the header. To count by 5, use `i += 5`.'],
    ['from 0', fl(H, 'for (let i = 0; i <= limit; i += 5) {\n  console.log(i);\n}'), 'Your list starts at 0. Start `i` at 5.'],
    ['typed 50', fl(H, 'for (let i = 5; i <= 50; i += 5) {\n  console.log(i);\n}'), 'The check set `limit` to 20, and your list went past 20. Use `limit` in the condition, not a number.'],
  ]);
  test('1 to cheers, and i * 5, work too', () => expectCorrect(editor('loops'), fl('for (let i = 1; i <= cheers; i++) {\n  console.log("Hooray!");\n}', 'for (let i = 1; i <= limit / 5; i++) {\n  console.log(i * 5);\n}')));
});

describe('optional: stars', () => {
  wrong('stars', [
    ['the starter', undefined, 'Use a loop, so that the triangle works for any number of rows.'],
    ['one star each', 'let rows = 5;\nfor (let i = 0; i < rows; i++) {\n  console.log("*");\n}\n', 'Every line has one star. Keep a string that grows: add a `"*"` to it on each pass, then print the whole string.'],
    ['print first', 'let rows = 5;\nlet line = "";\nfor (let i = 0; i < rows; i++) {\n  console.log(line);\n  line = line + "*";\n}\n', 'The first line is empty, because your code prints before it adds a star. On each pass, add the star first, then print.'],
  ]);
  test('repeat works too', () => expectCorrect(editor('stars'), 'let rows = 5;\nfor (let i = 1; i <= rows; i++) {\n  console.log("*".repeat(i));\n}\n'));
});
