import type { JsCheckCtx } from '../../demos/types';
import { at, BOXES, center, differ, named, ROUND, type Rgba, type Shape, type ShapeKind, type SketchView } from '../../sketch';
import { BROKE, check, hasNote, sketch, UNKNOWN_COLOR } from '../sketch';

/**
 * Starting code and checks for p5-loops. Each check reads the shapes the
 * student's own Run drew: which ones share a middle, which ones show, and
 * whether one line of code drew them all, which is what a loop does. It reads
 * the code only to see which kind of loop is there and to name a mistake.
 */

const NO_SETUP = 'Keep your code inside `function setup() { }`. p5.js runs what is inside it when the sketch starts.';
const NEVER_ENDS = 'Your loop never stops, so the run was cut off. Look at the condition and the update. The update must make the condition false at some point.';

/** The student's own Run, or why it can't be judged. */
function own(c: JsCheckCtx): SketchView | string {
  if (c.status === 'limit') return NEVER_ENDS;
  if (!c.ok) return BROKE;
  if (!c.sketch?.started) return NO_SETUP;
  if (hasNote(c, 'color-unknown')) return UNKNOWN_COLOR;
  return c.sketch;
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** A filled shape drawn later hides `s` when all of `s` is inside it. */
function covers(t: Shape, s: Shape): boolean {
  if (!t.fill || t.fill[3] < 255) return false;
  if (BOXES.includes(t.kind)) return t.x <= s.x + 0.5 && t.y <= s.y + 0.5 && t.x + t.w >= s.x + s.w - 0.5 && t.y + t.h >= s.y + s.h - 0.5;
  if (!ROUND.includes(t.kind) || Math.abs(t.w - t.h) > 0.5) return false;
  const [tx, ty] = center(t);
  const [sx, sy] = center(s);
  const far = ROUND.includes(s.kind) ? Math.hypot(sx - tx, sy - ty) + Math.max(s.w, s.h) / 2 : Math.max(...[s.x, s.x + s.w].flatMap((x) => [s.y, s.y + s.h].map((y) => Math.hypot(x - tx, y - ty))));
  return far <= t.w / 2 + 0.5;
}

const MAX_JUDGED = 2000;

/** The concentric shapes in a picture. */
interface Rings {
  /** Every shape of the wanted kinds on the canvas, in the order drawn. */
  drawn: Shape[];
  /** The biggest set that shares one middle, in the order drawn. */
  group: Shape[];
  /** Shapes with their middle somewhere else. */
  strays: Shape[];
  /** The ones in the group a later shape covers. */
  hidden: Shape[];
  /** The ones in the group that show, one for each size. */
  seen: Shape[];
  /** The most shapes of the wanted kinds one line of code drew. A loop draws many from one line. */
  oneLine: number;
}

function ringsOf(v: SketchView, kinds: readonly ShapeKind[]): Rings {
  const all = v.visible(v.last?.n ?? 0);
  const drawn = all.filter((s) => kinds.includes(s.kind) && s.w >= 1 && s.h >= 1 && v.onCanvas(s));
  // Shapes with the same middle, to the nearest pixel. The biggest set is the design.
  const sets = new Map<string, Shape[]>();
  for (const s of drawn) {
    const key = center(s).map(Math.round).join(',');
    sets.set(key, [...(sets.get(key) ?? []), s]);
  }
  let group: Shape[] = [];
  for (const g of sets.values()) if (g.length > group.length) group = g;
  const strays = drawn.filter((s) => !group.includes(s));
  // A loop that ran away draws far more shapes than a design has. Judging those would only be slow.
  const hidden = group.length > MAX_JUDGED ? [] : group.filter((s) => all.slice(all.indexOf(s) + 1).some((t) => covers(t, s)));
  const seen: Shape[] = [];
  for (const s of group) if (!hidden.includes(s) && !seen.some((t) => Math.abs(t.w - s.w) < 0.5)) seen.push(s);
  const lines = new Map<number, number>();
  for (const s of drawn) lines.set(s.line, (lines.get(s.line) ?? 0) + 1);
  return { drawn, group, strays, hidden, seen, oneLine: Math.max(0, ...lines.values()) };
}

/** A shape off to one side, when the rest share a middle. */
function strayNote(r: Rings): string | undefined {
  if (r.group.length < 2 || !r.strays.length) return undefined;
  const s = r.strays[0];
  return `${cap(named(s))} has its middle at ${at(...center(s))}. The others have their middle at ${at(...center(r.group[0]))}. Give them all the same middle.`;
}

const hasLoop = (c: JsCheckCtx, kind?: 'for' | 'while') => c.loops().some((l) => (kind ? l.kind === kind : true));

/** The color a person sees a ring as: its fill, or its outline when it has no fill. */
const colorOf = (s: Shape): Rgba | null => (s.fill && s.fill[3] > 0 ? s.fill : s.stroke);

function colorsOf(shapes: Shape[]): Rgba[] {
  const out: Rgba[] = [];
  for (const s of shapes) {
    const col = colorOf(s);
    if (col && !out.some((o) => !differ(o, col))) out.push(col);
  }
  return out;
}

// --- step 1: the long way ----------------------------------------------------

export const LONG_START = sketch(`function setup() {
  createCanvas(400, 400);
  background("navy");
  fill("gold");

  circle(200, 200, 300);
  circle(200, 200, 250);
  circle(200, 200, 200);

  // Add three more circles here. Make each one 50 smaller.

}
`);

export const SIX = check(
  'six',
  'Draw six circles with the same middle',
  (c) => {
    const v = own(c);
    if (typeof v === 'string') return v;
    const r = ringsOf(v, ROUND);
    if (!r.drawn.length) return 'Keep the three `circle()` lines, and add three more below them.';
    if (r.seen.length >= 6) return undefined;
    const stray = strayNote(r);
    if (stray) return stray;
    if (r.hidden.length) return `${cap(named(r.hidden[0]))} does not show. A bigger circle is drawn after it and covers it. Put the smaller circles on later lines.`;
    if (r.group.length > r.seen.length) return 'Two of your circles are the same size, so they look like one. Make each circle 50 smaller than the one before it.';
    return `You have ${plural(r.seen.length, 'circle')} so far. Add ${6 - r.seen.length} more.`;
  },
  ['The last circle is 200 wide. The next one is 50 smaller: `circle(200, 200, 150);`', 'After that come the sizes 100 and 50.'],
  true,
);

// --- step 2: a while loop ----------------------------------------------------

export const WHILE_START = sketch(`function setup() {
  createCanvas(400, 400);
  background("navy");
  fill("gold");

  let d = 300;            // start
  while (d > 0) {         // condition
    circle(200, 200, d);
    d = d - 50;           // update
  }
}
`);

const MANY_RINGS = 10;

export const CLOSER = check(
  'closer',
  `Draw ${MANY_RINGS} or more circles with the loop`,
  (c) => {
    const v = own(c);
    if (typeof v === 'string') return v;
    if (!hasLoop(c, 'while')) return 'Keep the `while` loop. It draws the circles.';
    const r = ringsOf(v, ROUND);
    if (!r.group.length) return 'Keep `circle(200, 200, d);` inside the loop.';
    const stray = strayNote(r);
    if (stray) return stray;
    if (r.oneLine >= MANY_RINGS && r.seen.length >= MANY_RINGS) return undefined;
    if (r.hidden.length) return 'Some circles do not show, because a bigger circle is drawn after them. Start with a big `d`, and make `d` smaller each time.';
    return `The loop draws ${plural(r.oneLine, 'circle')}. Make \`d\` go down by less each time: change \`50\` to \`20\`.`;
  },
  ['Find the line `d = d - 50;`.', 'Change it to `d = d - 20;` and press Run.'],
  true,
);

// --- step 3: a for loop ------------------------------------------------------

export const FOR_START = sketch(`function setup() {
  createCanvas(400, 400);
  background("black");
  fill("tomato");

  let d = 300;            // start
  while (d > 0) {         // condition
    circle(200, 200, d);
    d = d - 50;           // update
  }
}
`);

export const AS_FOR = check(
  'as-for',
  'Draw the six circles with a for loop',
  (c) => {
    const v = own(c);
    if (typeof v === 'string') return v;
    const loop = c.loops().find((l) => l.kind === 'for');
    if (!loop) return 'Write a `for` loop: `for (start; condition; update) { }`. Move the three parts of the `while` loop into it.';
    if (hasLoop(c, 'while')) return 'Now delete the `while` loop. The `for` loop does its job.';
    const r = ringsOf(v, ROUND);
    if (!r.group.length) return 'Put `circle(200, 200, d);` inside the `{ }` of the `for` loop.';
    if (r.oneLine >= 6 && r.seen.length >= 6) return undefined;
    if (/\bd\s*(=[^=]|-=|\+=|--|\+\+)/.test(loop.body)) return `The loop draws ${plural(r.oneLine, 'circle')}, because the update runs twice. Delete the line that changes \`d\` inside the \`{ }\`. Keep the update in the \`for\` line.`;
    return `The loop draws ${plural(r.oneLine, 'circle')}. The \`while\` loop drew 6. Use the same start, condition, and update.`;
  },
  ['The start goes first: `for (let d = 300; ...`', 'Then the condition and the update, with `;` between the parts: `for (let d = 300; d > 0; d = d - 50) {`', 'Only `circle(200, 200, d);` stays inside the `{ }`. Delete the old `let d = 300;` line and the `while` loop.'],
);

// --- step 4: count up --------------------------------------------------------

export const GROW_START = sketch(`function setup() {
  createCanvas(400, 400);
  background("black");
  noFill();
  stroke("lime");
  strokeWeight(3);

  let d = 20;
  // Write a while loop here.

}
`);

export const GROW = check(
  'grow',
  'Draw circles from small to big with a while loop',
  (c) => {
    const v = own(c);
    if (typeof v === 'string') return v;
    if (!hasLoop(c, 'while')) return hasLoop(c) ? 'Use a `while` loop in this step: `while (d < 400) { }`.' : 'Write a `while` loop under `let d = 20;`. Start with `while (d < 400) {`.';
    const r = ringsOf(v, ROUND);
    if (!r.group.length) return 'Draw a circle inside the loop: `circle(200, 200, d);`';
    const stray = strayNote(r);
    if (stray) return stray;
    if (r.oneLine < 2) return 'The loop draws 1 circle. Put the `circle()` line and the update inside the `{ }` of the loop.';
    if (r.hidden.length) return 'Some circles do not show, because a big filled circle covers them. Keep `noFill();` above the loop.';
    const [first, last] = [r.group[0], r.group[r.group.length - 1]];
    if (first.w > last.w) return 'Your loop counts down. Start small and count up: `d = d + 20;`';
    const big = Math.max(...r.group.map((s) => s.w));
    if (big > v.canvas.w + 0.5) return `The biggest circle is ${Math.round(big)} wide, but the canvas is ${v.canvas.w} wide. Stop the loop sooner: \`while (d < 400)\`.`;
    if (r.seen.length >= MANY_RINGS) return undefined;
    return `The loop draws ${plural(r.seen.length, 'circle')}. Draw ${MANY_RINGS} or more. Add 20 to \`d\` each time, and keep going while \`d < 400\`.`;
  },
  ['The loop starts with `while (d < 400) {` and ends with `}`.', 'Inside the loop, draw one circle: `circle(200, 200, d);`', 'Below the circle, make `d` bigger: `d = d + 20;`'],
);

// --- step 5: big first, then color -------------------------------------------

export const COLOR_START = sketch(`function setup() {
  createCanvas(400, 400);
  background("black");

  for (let d = 50; d <= 350; d = d + 50) {
    fill("orange");
    circle(200, 200, d);
  }
}
`);

const SHOW = 5;

export const SHOWN = check(
  'shown',
  'Make every circle show',
  (c) => {
    const v = own(c);
    if (typeof v === 'string') return v;
    if (!hasLoop(c)) return 'Keep the `for` loop. It draws the circles.';
    const r = ringsOf(v, ROUND);
    if (!r.group.length) return 'Keep `circle(200, 200, d);` inside the loop.';
    const stray = strayNote(r);
    if (stray) return stray;
    if (r.seen.some((s) => !s.fill)) return 'Keep the `fill()` line, and take out `noFill()`. Draw the big circles first, so every circle shows.';
    if (r.oneLine >= SHOW && r.seen.length >= SHOW) return undefined;
    if (r.hidden.length) return `Only ${plural(r.seen.length, 'circle')} of ${r.group.length} ${r.seen.length === 1 ? 'shows' : 'show'}. The biggest circle is drawn last, so it covers the others. Count down: start at 350, and make \`d\` smaller each time.`;
    return `The loop draws ${plural(r.oneLine, 'circle')}. Draw ${SHOW} or more: start at 350, and keep going while \`d >= 50\`.`;
  },
  ['Change three parts of the `for` line: the start, the condition, and the update.', 'Start at 350: `let d = 350`. Make it smaller each time: `d = d - 50`.', 'The whole line: `for (let d = 350; d >= 50; d = d - 50) {`'],
);

export const SHADES = check(
  'shades',
  'Give the circles 3 or more colors',
  (c) => {
    const v = own(c);
    if (typeof v === 'string') return v;
    const r = ringsOf(v, ROUND);
    if (r.seen.length < SHOW) return SHOWN.test(c) ?? 'Make every circle show first.';
    const n = colorsOf(r.seen).length;
    if (n >= 3) return undefined;
    if (n === 1) return 'Every circle is the same color. Use `d` in the color: `fill(d, 100, 200);`. The `fill()` line must be inside the loop.';
    return 'Your circles have 2 colors so far. Use `d` in the color: `fill(d, 100, 200);`';
  },
  ['Three numbers make a color: red, green, and blue, each from 0 to 255.', 'Change `fill("orange");` to `fill(d, 100, 200);`. Now the color changes when `d` changes.'],
  true,
);

// --- step 6: squares ---------------------------------------------------------

export const SQUARES_START = sketch(`function setup() {
  createCanvas(400, 400);
  background("white");
  noFill();
  strokeWeight(3);

  for (let d = 300; d > 0; d = d - 50) {
    square(50, 50, d);
  }
}
`);

export const CENTERED = check(
  'centered',
  'Give every square the same middle',
  (c) => {
    const v = own(c);
    if (typeof v === 'string') return v;
    if (!hasLoop(c)) return 'Keep the loop. It draws the squares.';
    const r = ringsOf(v, BOXES);
    if (!r.drawn.length) return 'Keep `square()` inside the loop. This step is about squares.';
    if (r.oneLine >= SHOW && r.seen.length >= SHOW) return undefined;
    if (r.hidden.length) return 'Some squares do not show, because a bigger filled square covers them. Keep `noFill();`, or draw the big squares first.';
    const [a, b] = r.drawn;
    if (b && Math.abs(a.x - b.x) < 0.5 && Math.abs(a.y - b.y) < 0.5) return `The squares share a corner at ${at(a.x, a.y)}, not a middle. Move the corner by half of \`d\`: use \`200 - d / 2\` for x and for y.`;
    if (b && Math.abs(center(a)[0] - center(b)[0]) <= 1) return 'The squares line up left to right, but not up and down. Use `200 - d / 2` for y too.';
    if (b && Math.abs(center(a)[1] - center(b)[1]) <= 1) return 'The squares line up up and down, but not left to right. Use `200 - d / 2` for x too.';
    if (r.drawn.length < SHOW) return `The loop draws ${plural(r.drawn.length, 'square')}. Draw ${SHOW} or more.`;
    return `The squares do not share a middle yet. One has its middle at ${at(...center(a))}, and the next at ${at(...center(r.drawn[1]))}. Use \`200 - d / 2\` for x and for y.`;
  },
  ['The x and y of a square are its top-left corner. The corner is half of `d` to the left of the middle, and half of `d` above it.', 'Half of `d` is `d / 2`. So the corner is at x = `200 - d / 2`.', 'Write `square(200 - d / 2, 200 - d / 2, d);`'],
);

// --- step 7: your own design -------------------------------------------------

export const OWN_START = sketch(`function setup() {
  createCanvas(400, 400);
  background("white");

  // Write your loop here.

}
`);

const OWN_SHAPES = 8;
const ANY: readonly ShapeKind[] = [...ROUND, ...BOXES];

export const LOOPED = check(
  'looped',
  'Draw shapes with a loop',
  (c) => {
    const v = own(c);
    if (typeof v === 'string') return v;
    if (!hasLoop(c)) return 'Write a `for` loop or a `while` loop, and draw a shape inside it.';
    const r = ringsOf(v, ANY);
    if (r.oneLine >= 2) return undefined;
    return 'Your loop draws no shapes yet. Put `circle()`, `square()`, `ellipse()`, or `rect()` inside the `{ }`, and use the loop variable for the size.';
  },
  ['Start with a loop from this lab: `for (let d = 380; d > 0; d = d - 40) { }`', 'Inside the loop, draw a shape with `d`: `circle(200, 200, d);`'],
  true,
);

export const EIGHT = check(
  'eight',
  `Show ${OWN_SHAPES} or more shapes with the same middle`,
  (c) => {
    const v = own(c);
    if (typeof v === 'string') return v;
    const r = ringsOf(v, ANY);
    if (r.seen.length >= OWN_SHAPES) return undefined;
    if (r.hidden.length) return `${plural(r.hidden.length, 'shape')} in your design ${r.hidden.length === 1 ? 'does' : 'do'} not show, because a bigger shape is drawn later and covers ${r.hidden.length === 1 ? 'it' : 'them'}. Draw the biggest shape first, or use \`noFill()\`.`;
    if (r.group.length < 2 && r.drawn.length >= 2) return 'Your shapes do not share a middle yet. Circles need the same x and y. A square needs `200 - d / 2` for x and for y.';
    return `Your design shows ${plural(r.seen.length, 'shape')} with the same middle. Show ${OWN_SHAPES} or more. Make the size change by less each time, or start bigger.`;
  },
  ['A smaller update gives more shapes. `d = d - 20` draws more than `d = d - 50`.', 'This loop draws 9 circles: `for (let d = 360; d > 0; d = d - 40) { circle(200, 200, d); }`'],
  true,
);

export const OWN_COLORS = check(
  'own-colors',
  'Use 3 or more colors',
  (c) => {
    const v = own(c);
    if (typeof v === 'string') return v;
    const n = colorsOf(ringsOf(v, ANY).seen).length;
    if (n >= 3) return undefined;
    return `Your shapes have ${plural(n, 'color')} so far. Put \`fill()\` or \`stroke()\` inside the loop, and use the loop variable in it.`;
  },
  ['Inside the loop, above the shape, try `fill(d, 100, 200);`', 'With `noFill()`, color the outlines: `stroke(d, 100, 200);`'],
  true,
);

// --- optional: stripes -------------------------------------------------------

export const STRIPES_START = sketch(`function setup() {
  createCanvas(400, 400);
  background("white");
  noStroke();

  let count = 0;
  for (let d = 360; d > 0; d = d - 40) {
    fill("red");
    circle(200, 200, d);
    count = count + 1;
  }
}
`);

export const STRIPES = check(
  'stripes',
  'Make the circles take turns between two colors',
  (c) => {
    const v = own(c);
    if (typeof v === 'string') return v;
    if (!hasLoop(c)) return 'Keep the loop. It draws the circles.';
    const r = ringsOf(v, ROUND);
    if (r.oneLine < 6 && r.seen.length < 6) return 'Keep the loop that draws the circles, big to small.';
    const cols = r.group.map(colorOf);
    const n = colorsOf(r.group).length;
    if (n === 1) return 'Every circle is the same color. Put an `if` and an `else` inside the loop, with a different `fill()` in each.';
    for (let i = 1; i < cols.length; i++) {
      const [a, b] = [cols[i - 1], cols[i]];
      if (a && b && !differ(a, b)) return `Circles ${i} and ${i + 1} are the same color, so they look like one. Each circle needs a different color from the one before it. Test \`count % 2 === 0\`.`;
    }
    if (n > 2) return `Your circles have ${n} colors. Use two colors that take turns.`;
    return undefined;
  },
  ['`count % 2` is what is left when you divide `count` by 2. It is 0 for 0, 2, 4, 6, and it is 1 for 1, 3, 5, 7.', 'Write `if (count % 2 === 0) { fill("red"); } else { fill("white"); }` in place of the `fill("red");` line.'],
);
