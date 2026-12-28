import { describe, expect, test } from 'vitest';
import { jsModel, type JsState } from '../../demos/js';
import type { JsSpec } from '../../demos/types';
import { p5LoopsLab } from './index';
import { COLOR_DONE, FOR_DONE, GROW_DONE, LONG_DONE, OWN_DONE, SQUARES_DONE, STRIPES_DONE, WHILE_DONE } from './solution';

const spec = (step: string): JsSpec => p5LoopsLab.steps.find((s) => s.id === step)!.demos!.find((d) => d.kind === 'js') as JsSpec;

/** Types `code` into sketch.js and presses Run. */
function attempt(step: string, code: string): JsState {
  const s = spec(step);
  return jsModel.apply(s, jsModel.apply(s, jsModel.init(s), { edit: 'sketch.js', code }), { run: true });
}

/** Everything the student reads about this attempt: the error's help, the notes, and the first unmet check. */
const said = (s: JsState): string[] => [...(s.last?.error?.help ? [s.last.error.help] : []), ...(s.notes ?? []).map((n) => n.text), ...(s.checks ?? []).filter((c) => !c.ok && c.note).map((c) => c.note!)];
const allPassed = (s: JsState) => (s.checks ?? []).length > 0 && s.checks!.every((c) => c.ok);

type Case = [name: string, code: string, words: string];

function wrong(step: string, cases: Case[]) {
  describe(`${step}: a wrong attempt gets a note that names it`, () => {
    for (const [name, code, words] of cases) {
      test(name, () => {
        const s = attempt(step, code);
        expect(said(s).join('\n')).toContain(words);
        expect(allPassed(s)).toBe(false);
      }, 30_000); // a loop that never ends takes the editor a few seconds to stop
    }
  });
}

function right(step: string, cases: [name: string, code: string][]) {
  describe(`${step}: correct code passes with no notes`, () => {
    for (const [name, code] of cases) {
      test(name, () => {
        const s = attempt(step, code);
        expect(s.last?.status).toBe('ok');
        expect(s.checks?.filter((c) => !c.ok).map((c) => c.note)).toEqual([]);
        expect(s.notes).toBeUndefined();
      });
    }
  });
}

const setup = (body: string) => `function setup() {\n  createCanvas(400, 400);\n${body
  .split('\n')
  .map((l) => (l ? `  ${l}` : l))
  .join('\n')}\n}\n`;

describe('every starter runs with no notes, and does not pass yet', () => {
  for (const step of p5LoopsLab.steps) {
    for (const d of step.demos ?? []) {
      test(step.id, () => {
        const sp = d as JsSpec;
        const s = jsModel.apply(sp, jsModel.init(sp), { run: true });
        expect(s.last?.status).toBe('ok');
        expect(s.notes).toBeUndefined();
        expect(allPassed(s)).toBe(false);
      });
    }
  }
});

describe('the step text stays short', () => {
  // Some students read English at an intermediate level. A long step body is the first thing to cut.
  for (const step of p5LoopsLab.steps) {
    test(step.id, () => {
      const prose = step.body.replace(/```[\s\S]*?```/g, '');
      expect(prose.split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(90);
      for (const sentence of prose.split(/[.?!:]\s|\n/)) expect(sentence.split(/\s+/).filter(Boolean).length, sentence).toBeLessThanOrEqual(22);
    });
  }
});

const C = (n: number) => `circle(200, 200, ${n});`;

right('long', [
  ['the answer key', LONG_DONE],
  ['their own sizes', setup(['background("navy");', C(380), C(300), C(220), C(140), C(90), C(30)].join('\n'))],
]);

wrong('long', [
  ['two more', setup(['background("navy");', C(300), C(250), C(200), C(150), C(100)].join('\n')), 'You have 5 circles so far. Add 1 more.'],
  ['a circle off to the side', setup(['background("navy");', C(300), C(250), C(200), C(150), C(100), 'circle(100, 200, 50);'].join('\n')), 'The circle from line 9 has its middle at (100, 200). The others have their middle at (200, 200).'],
  ['small circles first', setup(['background("navy");', C(50), C(100), C(150), C(300), C(250), C(200)].join('\n')), 'The circle from line 4 does not show.'],
  ['the same size twice', setup(['background("navy");', 'noFill();', C(300), C(250), C(200), C(150), C(150), C(100)].join('\n')), 'Two of your circles are the same size'],
]);

const WHILE = (start: number, cond: string, update: string, pre = '') => setup(`background("navy");\n${pre}let d = ${start};\nwhile (${cond}) {\n  circle(200, 200, d);\n  ${update}\n}`);

right('while', [
  ['the answer key', WHILE_DONE],
  ['a step of 25', WHILE(300, 'd > 0', 'd = d - 25;')],
  ['the short form', WHILE(300, 'd > 0', 'd -= 10;')],
]);

wrong('while', [
  ['the starter step', WHILE(300, 'd > 0', 'd = d - 50;'), 'The loop draws 6 circles.'],
  ['the update deleted', WHILE(300, 'd > 0', ''), 'Your loop never stops'],
  ['the loop deleted', setup(['background("navy");', ...[300, 280, 260, 240, 220, 200, 180, 160, 140, 120].map(C)].join('\n')), 'Keep the `while` loop.'],
  ['counting up with a fill', WHILE(20, 'd < 400', 'd = d + 20;'), 'Some circles do not show'],
]);

const FOR = (head: string, body = 'circle(200, 200, d);') => setup(`background("black");\nfor (${head}) {\n  ${body}\n}`);

right('for', [
  ['the answer key', FOR_DONE],
  ['the short form', FOR('let d = 300; d > 0; d -= 50')],
  ['the old start line left above', setup('background("black");\nlet d = 300;\nfor (d = 300; d > 0; d = d - 50) {\n  circle(200, 200, d);\n}')],
]);

wrong('for', [
  ['the starter', WHILE(300, 'd > 0', 'd = d - 50;'), 'Write a `for` loop'],
  ['both loops', `${FOR('let d = 300; d > 0; d = d - 50').slice(0, -2)}  let s = 300;\n  while (s > 0) {\n    s = s - 50;\n  }\n}\n`, 'Now delete the `while` loop.'],
  ['the update twice', FOR('let d = 300; d > 0; d = d - 50', 'circle(200, 200, d);\n  d = d - 50;'), 'The loop draws 3 circles, because the update runs twice.'],
  ['commas in the header', FOR('let d = 300, d > 0, d = d - 50'), ';'],
  ['a wrong condition', FOR('let d = 300; d > 200; d = d - 50'), 'The loop draws 2 circles. The `while` loop drew 6.'],
  ['an empty loop', FOR('let d = 300; d > 0; d = d - 50', ''), 'Put `circle(200, 200, d);` inside'],
]);

const GROW = (loop: string, pre = 'noFill();\nstroke("lime");') => setup(`background("black");\n${pre}\nlet d = 20;\n${loop}`);

right('grow', [
  ['the answer key', GROW_DONE],
  ['their own step and end', GROW('while (d <= 390) {\n  circle(200, 200, d);\n  d = d + 30;\n}')],
]);

wrong('grow', [
  ['nothing yet', GROW('// Write a while loop here.'), 'Write a `while` loop under `let d = 20;`'],
  ['a for loop', GROW('for (let s = 20; s < 400; s = s + 20) {\n  circle(200, 200, s);\n}'), 'Use a `while` loop in this step'],
  ['no update', GROW('while (d < 400) {\n  circle(200, 200, d);\n}'), 'Your loop never stops'],
  ['the update outside the loop', GROW('while (d < 400) {\n  circle(200, 200, d);\n}\nd = d + 20;'), 'Your loop never stops'],
  ['an empty loop', GROW('while (d < 400) {\n  d = d + 20;\n}'), 'Draw a circle inside the loop'],
  ['too far', GROW('while (d < 900) {\n  circle(200, 200, d);\n  d = d + 20;\n}'), 'The biggest circle is 880 wide, but the canvas is 400 wide.'],
  ['too few', GROW('while (d < 400) {\n  circle(200, 200, d);\n  d = d + 100;\n}'), 'The loop draws 4 circles. Draw 10 or more.'],
  ['noFill taken out', GROW('while (d < 400) {\n  circle(200, 200, d);\n  d = d + 20;\n}', 'fill("lime");'), 'Keep `noFill();` above the loop.'],
  ['counting down', GROW('d = 380;\nwhile (d > 0) {\n  circle(200, 200, d);\n  d = d - 20;\n}'), 'Your loop counts down.'],
]);

const COLOR = (head: string, fill = 'fill("orange");', pre = '') => setup(`background("black");\n${pre}for (${head}) {\n  ${fill}\n  circle(200, 200, d);\n}`);
const DOWN = 'let d = 350; d >= 50; d = d - 50';

right('color', [
  ['the answer key', COLOR_DONE],
  ['other numbers, and d > 0', COLOR('let d = 350; d > 0; d = d - 50', 'fill(40, d / 2, 255 - d / 2);')],
]);

wrong('color', [
  ['the starter', COLOR('let d = 50; d <= 350; d = d + 50'), 'Only 1 circle of 7 shows. The biggest circle is drawn last'],
  ['only the update flipped', COLOR('let d = 50; d <= 350; d = d - 50'), 'Your loop never stops'],
  ['noFill instead', COLOR('let d = 50; d <= 350; d = d + 50', 'noFill();\n  stroke("orange");'), 'Keep the `fill()` line'],
  ['flipped, one color', COLOR(DOWN), 'Every circle is the same color.'],
  ['fill above the loop', setup(`background("black");\nlet d = 100;\nfill(d, 100, 200);\nfor (let d = 350; d >= 50; d = d - 50) {\n  circle(200, 200, d);\n}`), 'The `fill()` line must be inside the loop.'],
  ['too few', COLOR('let d = 350; d >= 250; d = d - 50', 'fill(d, 100, 200);'), 'The loop draws 3 circles. Draw 5 or more'],
]);

const SQ = (call: string, pre = 'noFill();') => setup(`background("white");\n${pre}\nfor (let d = 300; d > 0; d = d - 50) {\n  ${call}\n}`);

right('squares', [
  ['the answer key', SQUARES_DONE],
  ['rectMode(CENTER)', SQ('square(200, 200, d);', 'noFill();\nrectMode(CENTER);')],
  ['rect, with a fill, big first', SQ('rect(200 - d / 2, 200 - d / 2, d, d);', 'fill("gold");')],
  ['another middle', SQ('square(150 - d / 2, 250 - d / 2, d);')],
]);

wrong('squares', [
  ['the starter', SQ('square(50, 50, d);'), 'The squares share a corner at (50, 50), not a middle.'],
  ['only x', SQ('square(200 - d / 2, 50, d);'), 'Use `200 - d / 2` for y too.'],
  ['only y', SQ('square(50, 200 - d / 2, d);'), 'Use `200 - d / 2` for x too.'],
  ['the whole d', SQ('square(200 - d, 200 - d, d);'), 'The squares do not share a middle yet.'],
  ['circles instead', SQ('circle(200, 200, d);'), 'This step is about squares.'],
]);

right('own', [
  ['the answer key', OWN_DONE],
  ['a while loop, outlines only', setup('background("black");\nnoFill();\nlet d = 10;\nwhile (d < 400) {\n  stroke(d, 255 - d / 2, 200);\n  ellipse(200, 200, d, d / 2);\n  d = d + 30;\n}')],
]);

wrong('own', [
  ['no loop', setup(['background("white");', ...[380, 340, 300, 260, 220, 180, 140, 100].map(C)].join('\n')), 'Write a `for` loop or a `while` loop'],
  ['an empty loop', setup('background("white");\nfor (let i = 0; i < 8; i = i + 1) {\n}'), 'Your loop draws no shapes yet.'],
  ['too few', setup('background("white");\nfor (let d = 300; d > 0; d = d - 100) {\n  fill(d, 0, 0);\n  circle(200, 200, d);\n}'), 'Your design shows 3 shapes with the same middle. Show 8 or more.'],
  ['small first', setup('background("white");\nfor (let d = 40; d < 400; d = d + 40) {\n  fill(d / 2, 0, 200);\n  circle(200, 200, d);\n}'), '8 shapes in your design do not show'],
  ['a row, not rings', setup('background("white");\nfor (let x = 20; x < 400; x = x + 40) {\n  fill(x / 2, 0, 200);\n  circle(x, 200, 30);\n}'), 'Your shapes do not share a middle yet.'],
  ['one color', setup('background("white");\nfor (let d = 380; d > 0; d = d - 40) {\n  circle(200, 200, d);\n}'), 'Your shapes have 1 color so far.'],
  ['a misspelled color', setup('background("white");\nfor (let d = 380; d > 0; d = d - 40) {\n  fill("orang");\n  circle(200, 200, d);\n}'), 'Did you mean "orange"?'],
]);

const STRIPES = (pick: string) => setup(`background("white");\nnoStroke();\nlet count = 0;\nfor (let d = 360; d > 0; d = d - 40) {\n  ${pick}\n  circle(200, 200, d);\n  count = count + 1;\n}`);

right('stripes', [
  ['the answer key', STRIPES_DONE],
  ['odd first, other colors', STRIPES('if (count % 2 === 1) {\n    fill("black");\n  } else {\n    fill("gold");\n  }')],
]);

wrong('stripes', [
  ['the starter', STRIPES('fill("red");'), 'Every circle is the same color.'],
  ['the same color in both', STRIPES('if (count % 2 === 0) {\n    fill("red");\n  } else {\n    fill("red");\n  }'), 'Every circle is the same color.'],
  ['a test that is true twice', STRIPES('if (count < 2) {\n    fill("red");\n  } else {\n    fill("white");\n  }'), 'Circles 1 and 2 are the same color'],
  ['three colors', STRIPES('if (count % 3 === 0) {\n    fill("red");\n  } else if (count % 3 === 1) {\n    fill("white");\n  } else {\n    fill("blue");\n  }'), 'Your circles have 3 colors. Use two colors that take turns.'],
]);
