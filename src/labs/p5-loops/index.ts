import type { JsCheck, JsFile, JsSpec } from '../../demos/types';
import { demoFact } from '../helpers';
import { md } from '../md';
import type { GoalDef, LabDef } from '../types';
import * as code from './code';

/**
 * p5.js: Loops and Rings (Intro CS, p5.js). A lesson with no network: a
 * JavaScript editor whose code runs as a p5.js sketch. Students draw concentric
 * shapes with while and for loops, all inside setup(), so it comes before the
 * animation lab. The step text is kept short on purpose: some students read
 * English at an intermediate level. Plan: PLAN.md.
 */

/** A goal met when one of a demo's checks passes. */
const passed = (demo: string, check: JsCheck, label: string, hint?: string): GoalDef => ({
  id: check.id,
  label,
  hint,
  check: demoFact(demo, (f) => f[`check:${check.id}`] === true),
});

const editor = (id: string, files: JsFile[], checks: JsCheck[], more: Partial<JsSpec> = {}): JsSpec => ({
  kind: 'js',
  id,
  title: 'Your code',
  files,
  checks,
  sketch: true,
  ...more,
});

export const p5LoopsLab: LabDef = {
  id: 'p5-loops',
  version: 1,
  title: 'p5.js: Loops and Rings',
  tagline: 'Draw rings inside rings with p5.js, using while loops and for loops.',
  unit: 0,
  codehs: [],
  ced: [],
  minutes: 40,
  objectives: [
    'Name the start, the condition, and the update of a loop',
    'Draw concentric shapes with a while loop and with a for loop',
    'Explain why the order of drawing matters when shapes overlap',
    'Use the loop variable to change the size, the place, and the color of a shape',
  ],
  steps: [
    // -----------------------------------------------------------------------
    {
      id: 'long',
      title: 'Rings, the long way',
      body: md`
        **Concentric** shapes have the same middle, like the rings of a target.

        1. Press **Run**. You see three circles.
        2. Add three more circles. Make each one 50 smaller.
        3. Answer the question below.
      `,
      demos: [editor('long', code.LONG_START, [code.SIX])],
      goals: [passed('long', code.SIX, 'Draw six circles with the same middle.', 'The next circle is `circle(200, 200, 150);`')],
      questions: [
        {
          id: 'pattern',
          kind: 'choice',
          prompt: 'Look at your six `circle()` lines. What changes from one line to the next?',
          options: [
            { id: 'x', text: 'The x', feedback: 'Every line has the same x, 200. Look at the last number.' },
            { id: 'y', text: 'The y', feedback: 'Every line has the same y, 200. Look at the last number.' },
            { id: 'size', text: 'The size', correct: true },
            { id: 'color', text: 'The color', feedback: 'One `fill("gold")` colors every circle. Look at the last number in each line.' },
          ],
          explain: 'Only the size changes. It goes down by 50 each time. When lines repeat with a pattern like this, a loop can write them for you.',
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'while',
      title: 'A while loop',
      body: md`
        A **loop** runs the same code again and again. This **while loop** draws the six circles from step 1.

        The variable \`d\` is the **diameter**: how wide the circle is.

        A loop has three parts. Find them in the comments in the code.

        - **Start**: the first value of \`d\`.
        - **Condition**: the loop keeps going while this is true.
        - **Update**: changes \`d\` each time.

        1. Press **Run**.
        2. Change \`50\` to \`20\`. Press **Run** again.
        3. Answer the question below.
      `,
      demos: [editor('rings', code.WHILE_START, [code.CLOSER])],
      goals: [
        { id: 'ran', label: 'Run the code.', check: demoFact('rings', (f) => (f.runs as number) >= 1) },
        passed('rings', code.CLOSER, 'Draw 10 or more circles with the loop.', 'Change `d = d - 50;` to `d = d - 20;`'),
      ],
      questions: [
        {
          id: 'count',
          kind: 'choice',
          prompt: 'How many circles does this loop draw?\n\n```js\nlet d = 300;\nwhile (d > 0) {\n  circle(200, 200, d);\n  d = d - 100;\n}\n```',
          options: [
            { id: '2', text: '2', feedback: 'Count each size: 300, 200, 100. All three are more than 0.' },
            { id: '3', text: '3', correct: true },
            { id: '4', text: '4', feedback: 'After 100, `d` is 0. Then `d > 0` is false, so the loop stops before it draws.' },
            { id: 'forever', text: 'It never stops', feedback: '`d` gets smaller each time. When it is 0, `d > 0` is false, and the loop stops.' },
          ],
          explain: 'The loop draws circles with the sizes 300, 200, and 100. Then `d` is 0. The condition `d > 0` is false, so the loop stops.',
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'for',
      title: 'A for loop',
      body: md`
        A **for loop** does the same job. It puts the three parts on one line:

        \`\`\`js
        for (start; condition; update) {
          // the code to repeat
        }
        \`\`\`

        1. Change the while loop into a for loop.
        2. Press **Run**. The picture should look the same.
        3. Answer the question below.
      `,
      demos: [editor('for', code.FOR_START, [code.AS_FOR])],
      goals: [passed('for', code.AS_FOR, 'Draw the six circles with a for loop.', 'The line starts with `for (let d = 300;`')],
      questions: [
        {
          id: 'once',
          kind: 'choice',
          prompt: 'Which part of this loop runs only one time?\n\n```js\nfor (let d = 300; d > 0; d = d - 50) {\n  circle(200, 200, d);\n}\n```',
          options: [
            { id: 'start', text: '`let d = 300`', correct: true },
            { id: 'condition', text: '`d > 0`', feedback: 'The loop checks the condition before every circle, to see if it should keep going.' },
            { id: 'update', text: '`d = d - 50`', feedback: 'The update runs after every circle. That is how `d` gets smaller.' },
            { id: 'body', text: '`circle(200, 200, d);`', feedback: 'This line runs six times. It draws six circles.' },
          ],
          explain: 'The start runs one time, before the loop. The condition, the circle, and the update run again and again.',
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'grow',
      title: 'Count up',
      body: md`
        A loop can count up too. These circles have no fill, so you can see all of them.

        1. Under \`let d = 20;\`, write a while loop.
        2. Inside the loop, draw a circle with \`d\`. Then add 20 to \`d\`.
        3. Keep going while \`d\` is less than 400.
        4. Answer the question below.
      `,
      // The starter sets a stroke before any shape is there to use it.
      demos: [editor('grow', code.GROW_START, [code.GROW], { lintOff: ['unused-style'] })],
      goals: [passed('grow', code.GROW, 'Draw circles from small to big with a while loop.', 'Start with `while (d < 400) {`')],
      questions: [
        {
          id: 'no-update',
          kind: 'choice',
          prompt: 'This loop has no update. What happens?\n\n```js\nlet d = 20;\nwhile (d < 400) {\n  circle(200, 200, d);\n}\n```',
          options: [
            { id: 'one', text: 'It draws one circle', feedback: 'After one circle, the loop checks `d < 400` again. `d` is still 20, so it draws again.' },
            { id: 'none', text: 'It draws no circles', feedback: '`d` is 20, and 20 is less than 400. So the loop does run.' },
            { id: 'forever', text: 'It never stops', correct: true },
            { id: 'error', text: 'It stops at 400 circles', feedback: 'The loop does not count circles. It only checks `d < 400`, and `d` is always 20.' },
          ],
          explain: '`d` stays 20, so `d < 400` is always true. The loop never stops. This editor cuts the run off for you and tells you why.',
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'color',
      title: 'Big circles first',
      body: md`
        Press **Run**. The loop draws seven circles, but you see only one.

        A shape drawn later goes on top. This loop draws the biggest circle last, so it covers the others.

        1. Change the loop to count down, from 350 to 50. Now the big circles come first.
        2. Use \`d\` in the color: \`fill(d, 100, 200);\`
        3. Try other numbers in \`fill()\`.
        4. Answer the question below.
      `,
      demos: [editor('color', code.COLOR_START, [code.SHOWN, code.SHADES])],
      goals: [
        passed('color', code.SHOWN, 'Make every circle show.', 'Start at 350, and make `d` smaller each time.'),
        passed('color', code.SHADES, 'Give the circles 3 or more colors.', 'Put `d` inside `fill()`.'),
      ],
      questions: [
        {
          id: 'order',
          kind: 'choice',
          prompt: 'This code draws two filled circles. What do you see?\n\n```js\ncircle(200, 200, 100);\ncircle(200, 200, 300);\n```',
          options: [
            { id: 'both', text: 'A small circle inside a big circle', feedback: 'The big circle is drawn last, so it goes on top of the small one.' },
            { id: 'big', text: 'Only the big circle', correct: true },
            { id: 'small', text: 'Only the small circle', feedback: 'The small circle is drawn first. The big circle is drawn after it and covers it.' },
            { id: 'none', text: 'Nothing', feedback: 'Both lines draw a circle. The second one covers the first.' },
          ],
          explain: 'Code runs from top to bottom. The big circle is drawn last, so it covers the small one. Draw the big shape first.',
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'squares',
      title: 'Concentric squares',
      body: md`
        Press **Run**. These squares share a corner, not a middle.

        The x and y of a square are its **top-left corner**. To keep the middle at (200, 200), move the corner left and up by half of \`d\`:

        \`\`\`js
        200 - d / 2
        \`\`\`

        1. Change the x and the y of the square, so every square has its middle at (200, 200).
        2. Answer the question below.
      `,
      demos: [editor('squares', code.SQUARES_START, [code.CENTERED])],
      goals: [passed('squares', code.CENTERED, 'Give every square the same middle.', 'Use `200 - d / 2` for x and for y.')],
      questions: [
        {
          id: 'corner',
          kind: 'choice',
          prompt: 'A square is 100 wide. Its middle is at (200, 200). Where is its top-left corner?',
          options: [
            { id: 'full', text: '(100, 100)', feedback: 'That takes away the whole size. Take away half of it: 200 - 50.' },
            { id: 'half', text: '(150, 150)', correct: true },
            { id: 'mid', text: '(200, 200)', feedback: 'That is the middle. The corner is 50 to the left of it and 50 above it.' },
            { id: 'plus', text: '(250, 250)', feedback: 'That is the bottom-right corner. For the top-left corner, take away 50.' },
          ],
          explain: 'Half of 100 is 50. The corner is 50 left of the middle and 50 above it: 200 - 50 = 150.',
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'own',
      title: 'Your own design',
      body: md`
        Make your own concentric design. Some ideas: a target, a tunnel, a rainbow, an eye, rings in water.

        Your design needs:

        - a for loop or a while loop
        - 8 or more shapes with the same middle
        - 3 or more colors

        You can use \`circle()\`, \`square()\`, \`ellipse()\`, and \`rect()\`.
      `,
      demos: [editor('own', code.OWN_START, [code.LOOPED, code.EIGHT, code.OWN_COLORS], { report: true })],
      goals: [
        passed('own', code.LOOPED, 'Draw shapes with a loop.'),
        passed('own', code.EIGHT, 'Show 8 or more shapes with the same middle.'),
        passed('own', code.OWN_COLORS, 'Use 3 or more colors.'),
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'reflect',
      title: 'Reflection',
      body: md`
        Think about your design from step 7. Your teacher reads your answer.
      `,
      questions: [
        {
          id: 'own-loop',
          kind: 'text',
          prompt: 'Think about your design from step 7.\n\n1. What are the start, the condition, and the update of your loop?\n2. How many shapes does your loop draw? How do you know?\n3. Why is a loop better than writing one line for each shape?',
          minWords: 40,
          lines: 7,
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'submit',
      title: 'Review and submit',
      kind: 'submit',
      body: md`
        Look over your summary. You can go back to any step and change an answer, then hand in your work again.

        Finished early? After you hand in, press **Optional extra challenge** for one more step: a target with two colors that take turns.
      `,
    },

    // -----------------------------------------------------------------------
    {
      id: 'stripes',
      title: 'Optional extra challenge: stripes',
      extra: true,
      body: md`
        A real target has two colors that take turns: red, white, red, white.

        The variable \`count\` counts the circles: 0, 1, 2, 3. \`count % 2\` is what is left when you divide \`count\` by 2. It is 0 when \`count\` is even, and 1 when \`count\` is odd.

        1. Inside the loop, use \`if\` and \`else\` to pick the color. Test \`count % 2 === 0\`.
        2. Press **Run**. The colors should take turns.
      `,
      demos: [editor('stripes', code.STRIPES_START, [code.STRIPES])],
      goals: [passed('stripes', code.STRIPES, 'Make the circles take turns between two colors.', 'When `count % 2 === 0` is true, use one color. In the `else`, use the other.')],
    },
  ],
};
