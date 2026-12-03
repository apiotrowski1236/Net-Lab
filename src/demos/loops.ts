import type { DemoFacts, DemoModel, LoopBuilderSpec, LoopOp, LoopProgram, LoopTraceSpec } from './types';

/**
 * The two loop demos of js-loop-basics.
 *
 * loop-trace: one small counting loop, run a move at a time. Each move is one
 * part of the loop (start, check, body, change, after), so the view can light
 * up that part in the code, on a flowchart, and on a number line. In predict
 * mode the student says true or false before each check runs.
 *
 * loop-builder: a for loop header with dials for the start, the check, and the
 * change, and the numbers it prints on a number line. Targets get checked off
 * when the loop prints exactly that list.
 *
 * Neither runs student code: the loops are made from numbers, so a trace is
 * worked out here and always ends.
 */

export const LOOP_OPS: LoopOp[] = ['<', '<=', '>', '>='];

export const holds = (x: number, op: LoopOp, end: number) => (op === '<' ? x < end : op === '<=' ? x <= end : op === '>' ? x > end : x >= end);

// --- code text ---------------------------------------------------------------

/** How the change reads in code: `lap = lap + 1`, or `i++` and `i += 2` in short form. */
export function changeText(v: string, by: number, short = false): string {
  if (short) {
    if (by === 1) return `${v}++`;
    if (by === -1) return `${v}--`;
    return by > 0 ? `${v} += ${by}` : `${v} -= ${-by}`;
  }
  return by >= 0 ? `${v} = ${v} + ${by}` : `${v} = ${v} - ${-by}`;
}

export const testText = (p: { v: string; op: LoopOp; end: number }) => `${p.v} ${p.op} ${p.end}`;
export const printText = (p: LoopProgram) => (p.label ? `console.log("${p.label}" + ${p.v});` : `console.log(${p.v});`);
export const printed = (p: LoopProgram, x: number) => `${p.label ?? ''}${x}`;

export type LoopPart = 'init' | 'test' | 'body' | 'update' | 'after';

/** One line of code, split into the loop parts it holds. Text with no part is plain. */
export type CodeLine = { text: string; part?: LoopPart }[];

/** The program as lines of code, in `style` (default: the program's own). A missing change (by 0) leaves its line out. */
export function codeLines(p: LoopProgram, style: 'while' | 'for' = p.style): CodeLine[] {
  const init = `let ${p.v} = ${p.start}`;
  const change = p.by ? changeText(p.v, p.by, p.short) : '';
  const lines: CodeLine[] = [];
  if (style === 'while') {
    lines.push([{ text: `${init};`, part: 'init' }]);
    lines.push([{ text: 'while (' }, { text: testText(p), part: 'test' }, { text: ') {' }]);
    lines.push([{ text: '  ' }, { text: printText(p), part: 'body' }]);
    if (p.by) lines.push([{ text: '  ' }, { text: `${change};`, part: 'update' }]);
    lines.push([{ text: '}' }]);
  } else {
    const head: CodeLine = [{ text: 'for (' }, { text: init, part: 'init' }, { text: '; ' }, { text: testText(p), part: 'test' }, { text: '; ' }];
    if (p.by) head.push({ text: change, part: 'update' });
    head.push({ text: ') {' });
    lines.push(head);
    lines.push([{ text: '  ' }, { text: printText(p), part: 'body' }]);
    lines.push([{ text: '}' }]);
  }
  if (p.after) lines.push([{ text: `console.log("${p.after}");`, part: 'after' }]);
  return lines;
}

// --- loop-trace --------------------------------------------------------------

/** One move of a trace. `value` is the loop variable after the move. */
export interface TraceMove {
  part: LoopPart | 'stuck';
  value: number;
  /** Passes through the body so far, counting this move. */
  pass: number;
  /** Checks so far, counting this move. */
  checks: number;
  /** A check's answer. */
  result?: boolean;
  /** The line a body or after move printed. */
  out?: string;
  /** The value before a change. */
  prev?: number;
}

/** Passes a never-ending loop (by 0) gets before the demo stops it. */
export const STUCK_AFTER = 6;

const traceCache = new Map<string, TraceMove[]>();

/** Every move of the program, in order. A loop with no change stops after STUCK_AFTER passes with a 'stuck' move. */
export function traceOf(p: LoopProgram): TraceMove[] {
  const key = JSON.stringify(p);
  const hit = traceCache.get(key);
  if (hit) return hit;
  const moves: TraceMove[] = [];
  let x = p.start;
  let pass = 0;
  let checks = 0;
  moves.push({ part: 'init', value: x, pass, checks });
  // Counting loops made of small numbers end in a few dozen passes; the cap only guards a bad spec.
  for (let guard = 0; guard < 200; guard++) {
    const result = holds(x, p.op, p.end);
    checks++;
    moves.push({ part: 'test', value: x, pass, checks, result });
    if (!result) break;
    if (!p.by && pass >= STUCK_AFTER) {
      moves.push({ part: 'stuck', value: x, pass, checks, result: true });
      break;
    }
    pass++;
    moves.push({ part: 'body', value: x, pass, checks, out: printed(p, x) });
    if (p.by) {
      const prev = x;
      x += p.by;
      moves.push({ part: 'update', value: x, pass, checks, prev });
    }
  }
  const last = moves[moves.length - 1];
  if (last.part === 'test') moves.push({ part: 'after', value: x, pass, checks, out: p.after });
  traceCache.set(key, moves);
  return moves;
}

export interface LoopTraceState {
  /** Moves run so far. 0: nothing has run. */
  pos: number;
  /** In predict mode, each check's guess, in order: true if the student said the check would be true. */
  said: boolean[];
}

/** The next move waits for a guess. */
export const waitsForGuess = (spec: LoopTraceSpec, s: LoopTraceState) => !!spec.predict && traceOf(spec.loop)[s.pos]?.part === 'test';

/** Skip to the end, offered once a whole pass has run, and never while predicting. */
export const canFinish = (spec: LoopTraceSpec, s: LoopTraceState) => !spec.predict && traceOf(spec.loop).slice(0, s.pos).some((m) => m.part === 'body' || m.part === 'stuck');

export const loopTraceModel: DemoModel<LoopTraceSpec, LoopTraceState> = {
  init: () => ({ pos: 0, said: [] }),
  apply(spec, s, input) {
    const moves = traceOf(spec.loop);
    if (s.pos >= moves.length) return s;
    if ('advance' in input) return waitsForGuess(spec, s) ? s : { ...s, pos: s.pos + 1 };
    if ('predict' in input) return waitsForGuess(spec, s) ? { pos: s.pos + 1, said: [...s.said, input.predict] } : s;
    if ('finish' in input) return canFinish(spec, s) ? { ...s, pos: moves.length } : s;
    return s;
  },
  facts(spec, s) {
    const moves = traceOf(spec.loop);
    const shown = moves.slice(0, s.pos);
    const now = shown[shown.length - 1];
    const tests = moves.filter((m) => m.part === 'test');
    const right = s.said.filter((said, k) => said === tests[k].result).length;
    return {
      pos: s.pos,
      total: moves.length,
      done: s.pos === moves.length,
      passes: now?.pass ?? 0,
      checks: now?.checks ?? 0,
      stuck: now?.part === 'stuck',
      guessed: s.said.length,
      right,
      wrong: s.said.length - right,
    };
  },
};

// --- loop-builder ------------------------------------------------------------

export interface LoopHeader {
  start: number;
  op: LoopOp;
  end: number;
  by: number;
}

export interface LoopBuilderState extends LoopHeader {
  /** Targets reached, by index. They stay reached. */
  found: number[];
  /** Kinds of loops tried: 'none' (the body never ran), 'forever' (it never ends). */
  seen: string[];
}

/** A loop this long has to be one that never ends: from 0 to 20 by 1 is 21 numbers. */
const FOREVER = 200;

export interface BuilderRun {
  /** Numbers printed, in order (the first FOREVER of a loop that never ends). */
  values: number[];
  /** The first value whose check is false: where the loop stops. Undefined when it never ends. */
  stop?: number;
  forever: boolean;
}

export function builderRun(h: LoopHeader): BuilderRun {
  const values: number[] = [];
  let x = h.start;
  while (holds(x, h.op, h.end)) {
    if (values.length >= FOREVER) return { values, forever: true };
    values.push(x);
    x += h.by;
  }
  return { values, stop: x, forever: false };
}

const sameList = (a: number[], b: number[]) => a.length === b.length && a.every((x, k) => x === b[k]);

/** Which targets this header prints exactly. */
export const targetsHit = (spec: LoopBuilderSpec, h: LoopHeader) => {
  const r = builderRun(h);
  return r.forever ? [] : spec.targets.map((t, k) => (sameList(r.values, t.values) ? k : -1)).filter((k) => k >= 0);
};

function settle(spec: LoopBuilderSpec, s: LoopBuilderState): LoopBuilderState {
  const r = builderRun(s);
  const found = [...new Set([...s.found, ...targetsHit(spec, s)])].sort((a, b) => a - b);
  const seen = [...s.seen];
  if (r.forever && !seen.includes('forever')) seen.push('forever');
  if (!r.forever && !r.values.length && !seen.includes('none')) seen.push('none');
  return { ...s, found, seen };
}

export const clampTo = (spec: LoopBuilderSpec, x: number) => Math.max(spec.line.from, Math.min(spec.line.to, Math.round(x)));

export const loopBuilderModel: DemoModel<LoopBuilderSpec, LoopBuilderState> = {
  init: (spec) => settle(spec, { ...spec.init, found: [], seen: [] }),
  apply(spec, s, input) {
    if ('loopSet' in input) {
      const to = clampTo(spec, input.to);
      return to === s[input.loopSet] ? s : settle(spec, { ...s, [input.loopSet]: to });
    }
    if ('loopOp' in input) return LOOP_OPS.includes(input.loopOp) && input.loopOp !== s.op ? settle(spec, { ...s, op: input.loopOp }) : s;
    if ('loopBy' in input) return spec.bys.includes(input.loopBy) && input.loopBy !== s.by ? settle(spec, { ...s, by: input.loopBy }) : s;
    return s;
  },
  facts(spec, s) {
    const r = builderRun(s);
    const f: DemoFacts = { start: s.start, op: s.op, end: s.end, by: s.by, count: r.forever ? -1 : r.values.length, forever: r.forever, found: s.found.length, all: s.found.length === spec.targets.length };
    for (const k of s.found) f[`target:${k}`] = true;
    for (const k of s.seen) f[`seen:${k}`] = true;
    return f;
  },
};
