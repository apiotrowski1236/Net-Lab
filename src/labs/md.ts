/** Tagged template for lesson text: strips the common indentation so lab files stay readable. */
export function md(strings: TemplateStringsArray, ...values: unknown[]): string {
  let s = strings.reduce((acc, str, i) => acc + str + (i < values.length ? String(values[i]) : ''), '');
  s = s.replace(/^\n/, '').replace(/\n\s*$/, '');
  const indents = s
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => l.match(/^ */)![0].length);
  const min = indents.length ? Math.min(...indents) : 0;
  return s
    .split('\n')
    .map((l) => l.slice(min))
    .join('\n');
}

// ---------------------------------------------------------------------------
// Step-by-step hints
// ---------------------------------------------------------------------------

/**
 * A step body can hold two kinds of block, each on lines of its own:
 *
 *     :::guided
 *     1. Open the **Toolkit** tab and turn on packet capture for [[mallory]].
 *     2. Press **Alice signs in**.
 *     :::
 *     :::objective
 *     Catch Alice's login with [[mallory]]'s laptop.
 *     :::
 *
 * With step-by-step hints on (the default), the lesson shows the guided
 * blocks: what to click, and in what order. Turned off, it shows the
 * objective blocks instead: what to get done, not how. Everything outside the
 * blocks shows either way, so the ideas and definitions stay. The goals, the
 * questions, and their checks are the same in both.
 */
const OPEN = /^:::(guided|objective)\s*$/;
const CLOSE = /^:::\s*$/;

export type HintBlock = 'guided' | 'objective';

/** The body as a student sees it with step-by-step hints on or off. */
export function withHints(src: string, on: boolean): string {
  if (!src.includes(':::')) return src;
  const out: string[] = [];
  let inside: HintBlock | null = null;
  for (const line of src.split('\n')) {
    const open = !inside && OPEN.exec(line);
    if (open) {
      inside = open[1] as HintBlock;
      continue;
    }
    if (inside && CLOSE.test(line)) {
      inside = null;
      continue;
    }
    if (inside === (on ? 'objective' : 'guided')) continue;
    out.push(line);
  }
  return out
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\n+|\n+$/g, '');
}

/** The hint blocks a body holds, in order, or a message saying what's wrong with them. */
export function hintBlocks(src: string): { blocks: HintBlock[]; error?: string } {
  const blocks: HintBlock[] = [];
  let inside: HintBlock | null = null;
  for (const [i, line] of src.split('\n').entries()) {
    const open = OPEN.exec(line);
    if (open) {
      if (inside) return { blocks, error: `line ${i + 1}: :::${open[1]} opens inside a :::${inside} block` };
      inside = open[1] as HintBlock;
      blocks.push(inside);
    } else if (CLOSE.test(line)) {
      if (!inside) return { blocks, error: `line ${i + 1}: ::: closes a block that never opened` };
      inside = null;
    } else if (/^\s*:::/.test(line)) return { blocks, error: `line ${i + 1}: "${line.trim()}" is not :::guided, :::objective, or :::` };
  }
  if (inside) return { blocks, error: `a :::${inside} block never closes` };
  return { blocks };
}

/** The lab has step-by-step text that the hints switch can hide, so the lesson shows the switch. */
export function hasHintToggle(lab: { steps: { body: string }[] }): boolean {
  return lab.steps.some((s) => hintBlocks(s.body).blocks.length > 0);
}

/** A goal's text as a student sees it with step-by-step hints on or off. */
export function goalLabel(g: { label: string; objective?: string }, on: boolean): string {
  return on ? g.label : (g.objective ?? g.label);
}
