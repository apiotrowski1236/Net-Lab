import type { JsCheck, JsSpec, LoopBuilderSpec, LoopProgram, LoopTraceSpec } from '../../demos/types';
import { demoFact } from '../helpers';
import { md } from '../md';
import type { GoalDef, LabDef } from '../types';
import * as code from './code';

/**
 * How Loops Work (Intro CS). The first time students see loops: a visual,
 * guided lesson with no network. Two demos draw a loop as it runs
 * (src/demos/loops.ts): loop-trace walks one loop a part at a time on code, a
 * flowchart, and a number line, and loop-builder turns a for loop's header
 * into dials. Between them, students write loops in the JavaScript editor.
 * Plan: PLAN.md.
 */

/** A goal met when one of a demo's checks passes. */
const passed = (demo: string, check: JsCheck, label: string): GoalDef => ({
  id: check.id,
  label,
  check: demoFact(demo, (f) => f[`check:${check.id}`] === true),
});

/** A goal met when a loop-trace demo has run to its end. */
const watched = (demo: string, label: string): GoalDef => ({ id: `${demo}-done`, label, check: demoFact(demo, (f) => f.done === true) });

export const LAPS: LoopProgram = { style: 'while', v: 'lap', start: 1, op: '<=', end: 5, by: 1, label: 'Lap ', after: 'Done!' };
export const DOWN_BY_3: LoopProgram = { style: 'while', v: 'n', start: 10, op: '>', end: 0, by: -3 };
export const NO_UPDATE: LoopProgram = { ...LAPS, by: 0 };
export const FOR_LAPS: LoopProgram = { style: 'for', v: 'i', start: 1, op: '<=', end: 5, by: 1, short: true, label: 'Lap ', after: 'Done!' };

const lapLine = { from: 0, to: 8 };

const lapsEditor: JsSpec = { kind: 'js', id: 'laps', title: 'Five laps, two ways', files: code.LAPS_START, step: true, checks: [code.TWENTY_LAPS] };
const watchWhile: LoopTraceSpec = { kind: 'loop-trace', id: 'watch', title: 'Watch the while loop', loop: LAPS, line: lapLine };
const predictWhile: LoopTraceSpec = { kind: 'loop-trace', id: 'predict', title: 'Predict each check', loop: DOWN_BY_3, predict: true, line: { from: -4, to: 12 } };
const countdownEditor: JsSpec = { kind: 'js', id: 'countdown', title: 'The rocket countdown', files: code.COUNTDOWN_START, step: true, report: true, checks: [code.COUNTS_DOWN, code.LIFTOFF] };
const watchForever: LoopTraceSpec = { kind: 'loop-trace', id: 'forever', title: 'The loop with no update', loop: NO_UPDATE, line: lapLine };
const raceEditor: JsSpec = { kind: 'js', id: 'race', title: 'The race that never ends', files: code.FOREVER_START, step: true, report: true, checks: [code.RACE_ENDS] };
const watchFor: LoopTraceSpec = { kind: 'loop-trace', id: 'for', title: 'Watch the for loop', loop: FOR_LAPS, twin: true, line: lapLine };

export const BUILDER: LoopBuilderSpec = {
  kind: 'loop-builder',
  id: 'builder',
  title: 'Build a for loop',
  init: { start: 0, op: '<', end: 5, by: 1 },
  bys: [1, 2, 5, -1, -2],
  line: { from: 0, to: 20 },
  targets: [{ values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }, { values: [0, 2, 4, 6, 8, 10] }, { values: [10, 9, 8, 7, 6, 5, 4, 3, 2, 1] }, { values: [5, 10, 15, 20] }],
};
const TARGET_LABELS = ['Print 1 to 10.', 'Print the even numbers from 0 to 10.', 'Count down from 10 to 1.', 'Count by 5s from 5 to 20.'];

const forEditor: JsSpec = { kind: 'js', id: 'loops', title: 'Your for loops', files: code.FOR_START, step: true, report: true, checks: [code.HOORAY, code.FIVES] };
const starsEditor: JsSpec = { kind: 'js', id: 'stars', title: 'A triangle of stars', files: code.STARS_START, step: true, report: true, checks: [code.TRIANGLE] };

export const jsLoopBasicsLab: LabDef = {
  id: 'js-loop-basics',
  version: 1,
  title: 'How Loops Work',
  tagline: 'Watch a loop run one part at a time on a flowchart and a number line, build for loops with dials, then write your first while and for loops.',
  unit: 0,
  codehs: [],
  ced: [],
  minutes: 45,
  objectives: [
    'Name the four parts of a counting loop (start, condition, body, update) and say when each one runs',
    'Trace a while loop by hand: predict each check, the number of passes, and what it prints',
    'Write while and for loops that count up, count down, and count by steps',
    'Explain why a loop with no update never ends, and fix one',
  ],
  steps: [
    // -----------------------------------------------------------------------
    {
      id: 'why',
      title: 'Do it again',
      body: md`
        A **loop** is code that runs the same lines again and again. Loops are how a computer can do a job a million times without getting tired.

        The program on the right prints five laps two ways. The top half uses one line of code for each lap. The bottom half uses a loop.

        1. Press **Run**. Both halves print the same five laps.
        2. Your coach wants 20 laps. Change one number in the loop so that it prints Lap 1 through Lap 20. Leave the top half alone.
        3. Press **Run** again.

        The top half would need 15 more lines of code for 20 laps. The loop needed one small change.
      `,
      demos: [lapsEditor],
      goals: [
        { id: 'ran', label: 'Run the program.', check: demoFact('laps', (f) => (f.runs as number) >= 1) },
        passed('laps', code.TWENTY_LAPS, 'Make the loop print Lap 1 through Lap 20.'),
      ],
      questions: [
        {
          id: 'changed',
          kind: 'choice',
          prompt: 'Which part of the loop did you change to get 20 laps?',
          options: [
            { id: 'start', text: '`let lap = 1;`', feedback: 'That line sets the lap the loop starts on. Changing it would start the count somewhere else.' },
            { id: 'condition', text: '`lap <= 5`', correct: true },
            { id: 'print', text: '`console.log("Lap " + lap);`', feedback: 'That line prints one lap. It runs once each time through the loop, but it does not decide how many times that is.' },
            { id: 'update', text: '`lap = lap + 1;`', feedback: 'That line makes `lap` 1 bigger. Changing it would skip laps, not add more.' },
          ],
          explain: '`lap <= 5` decides when the loop stops. In the next step, you will watch every part of this loop run.',
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'while',
      title: 'Watch a while loop run',
      body: md`
        Here is the loop from step 1, taken apart. It is a **while loop**, and it has four parts. Each part has its own color in the demo.

        - The **start**, \`let lap = 1;\`, makes the variable the loop counts with. It runs once, before the loop.
        - The **condition**, \`lap <= 5\`, is a true or false question, like the one in an \`if\`. The loop checks it each time, before the body runs.
        - The **body** is the code between \`{\` and \`}\`. It runs each time the condition is true. One time through the body is called a **pass**.
        - The **update**, \`lap = lap + 1;\`, changes the variable at the end of each pass.

        When the condition is false, the loop ends, and the program goes on to the code after the \`}\`.

        Press **Next** to run one part at a time. Watch the code, the flowchart, and the number line. The green part of the number line shows where \`lap <= 5\` is true. Keep going until the program is done. **Play** presses **Next** for you.
      `,
      demos: [watchWhile],
      goals: [watched('watch', 'Run the program to the end.')],
      questions: [
        {
          id: 'checks',
          kind: 'choice',
          prompt: 'How many times did the computer check the condition `lap <= 5`?',
          options: [
            { id: '5', text: '5', feedback: 'It was true 5 times. Look at the **Checks** count: there was one more check, and its answer was false.' },
            { id: '6', text: '6', correct: true },
            { id: '10', text: '10', feedback: 'The condition is checked once before each pass, not twice. Look at the **Checks** count.' },
            { id: '1', text: '1', feedback: 'An `if` checks once. A loop checks again before every pass. Look at the **Checks** count.' },
          ],
          explain: 'The condition was true 5 times, when `lap` was 1 through 5. The sixth check, with `lap` at 6, was false, and that ended the loop. A loop like this checks its condition one more time than it runs the body.',
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'predict',
      title: 'Predict the condition',
      body: md`
        This loop counts down by 3. Its update, \`n = n - 3\`, makes \`n\` 3 smaller on each pass.

        Before each check, the demo asks you whether the condition \`n > 0\` will be true or false. Look at \`n\` and decide. A wrong guess costs nothing, so guess, then read what happened.

        Keep going until the program is done.
      `,
      demos: [predictWhile],
      goals: [watched('predict', 'Predict every check, and run the program to the end.')],
      questions: [
        {
          id: 'why-not',
          kind: 'choice',
          prompt: 'The update made `n` equal -2, but -2 never printed. Why not?',
          options: [
            { id: 'false', text: 'The condition `-2 > 0` was false, so the body did not run again.', correct: true },
            { id: 'negative', text: 'A loop cannot print a negative number.', feedback: 'A loop prints whatever its body says to, negative or not. Look at the last check in the demo.' },
            { id: 'four', text: 'The loop always stops after 4 passes.', feedback: 'Nothing in the code says 4. The number of passes comes from the start, the condition, and the update.' },
            { id: 'update', text: 'The update runs after the body, so its value is never printed.', feedback: 'The update did run after the body, but the next pass would have printed -2. Something stopped that pass from happening. Look at the last check.' },
          ],
          explain: 'The loop checks the condition before every pass. When `n` was -2, `n > 0` was false, so the loop ended before the body could print it.',
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'countdown',
      title: 'Write a while loop',
      body: md`
        Now write one yourself. The rocket needs a countdown: 5, 4, 3, 2, 1, and then Liftoff!

        Every \`while\` loop has this shape:

        \`\`\`js
        while (condition) {
          // the body: code to repeat
        }
        \`\`\`

        The start, \`let count = 5;\`, is already there, and so is the \`Liftoff!\` line after the loop. Write the loop between them:

        1. The condition: keep going while \`count\` is greater than 0.
        2. In the body, print \`count\`.
        3. Also in the body, make \`count\` 1 smaller. This is the update.

        Press **Run** to test it. If something is off, press **Step through** to watch your loop one line at a time. **Hint** gives clues, one at a time. The check also tries other start values, so use \`count\` in your loop.
      `,
      demos: [countdownEditor],
      goals: [passed('countdown', code.COUNTS_DOWN, 'Count down from count to 1.'), passed('countdown', code.LIFTOFF, 'Print Liftoff! once, after the loop.')],
    },

    // -----------------------------------------------------------------------
    {
      id: 'forever',
      title: 'A loop that never ends',
      body: md`
        Here is the lap loop again, but the update line is missing. Press **Next** or **Play**, and watch \`lap\` on the number line.

        A loop that never ends is called an **infinite loop**. It happens when nothing in the body moves the variable toward making the condition false.
      `,
      demos: [watchForever],
      goals: [{ id: 'stuck', label: 'Run the loop until the demo stops it.', check: demoFact('forever', (f) => f.stuck === true) }],
      questions: [
        {
          id: 'why-forever',
          kind: 'choice',
          prompt: 'Why does this loop never end?',
          options: [
            { id: 'stays', text: '`lap` stays 1, so `lap <= 5` is true every time.', correct: true },
            { id: 'condition', text: 'The condition `lap <= 5` is wrong.', feedback: 'The same condition worked in step 2. Something else is different. Watch what happens to `lap`.' },
            { id: 'print', text: '`console.log` runs too many times.', feedback: 'The printing is a result of the problem, not the cause. Does `lap` ever move on the number line?' },
            { id: 'brace', text: 'The loop is missing its closing `}`.', feedback: 'The `}` is there. Look for what is missing inside the body.' },
          ],
          explain: 'Without an update, `lap` is 1 forever, and `1 <= 5` is always true. Every loop needs something in its body that moves it toward a false condition.',
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'fix',
      title: 'Fix an infinite loop',
      body: md`
        This program has the same bug. Press **Run**. In a real browser, this page would freeze. This editor stops the loop for you and says what went wrong.

        Fix the loop so that it prints Lap 1, Lap 2, and Lap 3, then Race over!
      `,
      demos: [raceEditor],
      goals: [passed('race', code.RACE_ENDS, 'Make the loop print three laps, then Race over!')],
    },

    // -----------------------------------------------------------------------
    {
      id: 'for',
      title: 'Meet the for loop',
      body: md`
        Counting loops are so common that JavaScript has a shorter way to write them: the **for loop**. Its first line, the **header**, holds the start, the condition, and the update, with semicolons between them:

        \`\`\`js
        for (start; condition; update) {
          // the body
        }
        \`\`\`

        The demo shows the lap loop as a \`for\` loop, with the same loop written as a \`while\` loop under it. The colors match part for part. The new piece is \`i++\`, which is short for \`i = i + 1\`. Programmers often name a counting variable \`i\`.

        Press **Next**, and watch the order the parts run in. The update sits at the top, but it still runs at the end of each pass.
      `,
      demos: [watchFor],
      goals: [watched('for', 'Run the program to the end.')],
      questions: [
        {
          id: 'once',
          kind: 'choice',
          prompt: 'Which part of the `for` header runs only once?',
          options: [
            { id: 'start', text: '`let i = 1`', correct: true },
            { id: 'condition', text: '`i <= 5`', feedback: 'The condition runs before every pass, and one more time at the end. Count how many times the diamond lit up.' },
            { id: 'update', text: '`i++`', feedback: 'The update runs at the end of every pass, even though it sits in the header.' },
            { id: 'all', text: 'All three run once on each pass.', feedback: 'Watch the start, `let i = 1`. It lights up once, before the first check, and never again.' },
          ],
          explain: 'The start runs once, before the first check. Then the loop repeats the same cycle: condition, body, update.',
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'builder',
      title: 'Build for loops',
      body: md`
        Now you control the header. Change the start, the condition, and the update, and watch which numbers the loop prints. The body is always \`console.log(i);\`, so each dot on the number line is a number that prints.

        Make the loop print each list under the number line. A list turns green when the loop prints exactly that list.

        Two more short forms: \`i += 2\` is short for \`i = i + 2\`, and \`i--\` is short for \`i = i - 1\`.
      `,
      demos: [BUILDER],
      goals: TARGET_LABELS.map((label, k) => ({ id: `target-${k}`, label, check: demoFact('builder', (f) => f[`target:${k}`] === true) })),
      questions: [
        {
          id: 'never-runs',
          kind: 'choice',
          prompt: 'Try it: set the start to 10, and the condition to `i < 5`. How many times does the body run?',
          options: [
            { id: '0', text: '0', correct: true },
            { id: '1', text: '1', feedback: 'The condition is checked before the first pass, not after it. `10 < 5` is false right away.' },
            { id: '5', text: '5', feedback: 'The 5 in the condition is where the loop stops, not how many passes it makes. Try it in the demo.' },
            { id: 'forever', text: 'It never stops.', feedback: 'The condition is false from the very start, so the loop ends at once. Try it in the demo.' },
          ],
          explain: 'The condition comes first. If it is false the first time, the body never runs, and the loop prints nothing.',
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'write-for',
      title: 'Write for loops',
      body: md`
        Your turn to write \`for\` loops. Follow the comments in the code.

        A loop that runs a set number of times often looks like this one. It prints Hi 3 times, with \`i\` set to 0, then 1, then 2:

        \`\`\`js
        for (let i = 0; i < 3; i++) {
          console.log("Hi");
        }
        \`\`\`

        The check also tries other values for \`cheers\` and \`limit\`, so use those variables in your loops.

        **for or while?** Either loop can do any job. Most programmers pick \`for\` when they know how many passes the loop needs before it starts. They pick \`while\` when the loop keeps going until something happens.
      `,
      demos: [forEditor],
      goals: [passed('loops', code.HOORAY, 'Print Hooray! as many times as cheers says.'), passed('loops', code.FIVES, 'Print 5, 10, 15, and so on, up to limit.')],
      questions: [
        {
          id: 'which-loop',
          kind: 'choice',
          prompt: 'A game keeps asking for the password until the player types the right one. Which loop fits best?',
          options: [
            { id: 'while', text: '`while`, because nobody knows how many tries it will take', correct: true },
            { id: 'for', text: '`for`, because the game counts the tries', feedback: 'Counting tries is fine, but the loop does not know ahead of time how many tries there will be. It keeps going until the player gets it right.' },
            { id: 'none', text: 'No loop. An `if` can check the password.', feedback: 'An `if` checks once. After one wrong answer, the game would stop asking.' },
          ],
          explain: 'The loop keeps going until something happens: the right password. That is a job for `while`.',
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      id: 'reflect',
      title: 'Reflection',
      body: md`
        Your answer goes to your teacher.
      `,
      questions: [
        {
          id: 'explain-loop',
          kind: 'text',
          prompt: 'A friend missed class today. Explain to them how a `while` loop runs: what happens first, what happens on each pass, and how the loop ends. Then explain what causes an infinite loop.',
          minWords: 40,
          lines: 6,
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

        Finished early? After you hand in, press **Optional extra challenge** for one more step: a triangle of stars.
      `,
    },

    // -----------------------------------------------------------------------
    {
      id: 'stars',
      title: 'Optional extra challenge: a triangle of stars',
      extra: true,
      body: md`
        Print a triangle of stars with \`rows\` lines. The first line has one star, and each line has one more star than the line before. With \`rows\` set to 4, it looks like this:

        \`\`\`
        *
        **
        ***
        ****
        \`\`\`

        Here is one way: keep a string that grows. Make it \`""\` above the loop. On each pass, add one \`"*"\` to it, then print it. The check also tries another value for \`rows\`.
      `,
      demos: [starsEditor],
      goals: [passed('stars', code.TRIANGLE, 'Print the triangle of stars.')],
    },
  ],
};
