# How Loops Work

Status: built. Code: `index.ts`, `code.ts`, `solution.ts`, `lab.test.ts`, plus the two demos in `src/demos/loops.ts` (model) and `src/ui/demos/Loops.tsx` (view).

The first time Intro CS students see loops. Unlike the other Intro CS labs, this one teaches instead of practicing after a lecture: it shows how a loop runs before it asks students to write one. It sits after `js-arrays` and before `js-loops`, the practice lab, which stays as it was.

Students know variables, `console.log`, and `if`. They have not seen `while`, `for`, `++`, or `+=`.

## The two demos

- **loop-trace** runs one small counting loop a part at a time. Each **Next** runs one part (start, check, body, update, or the line after the loop). The part lights up in three places at once: the code, a flowchart, and a number line with a pin for the variable. The number line shades where the condition is true (green) and false (red), so a student can see the pin walk out of the green and the loop end. The Passes and Checks counts and the output sit under it. Options: `predict` asks true or false before each check, `twin` shows the same loop written the other way, and a loop with no update stops itself after 6 passes with a "never ends" move.
- **loop-builder** turns a `for` header into dials: a start stepper, a condition (operator and number), and an update (`i++`, `i += 2`, `i += 5`, `i--`, `i -= 2`). The number line shows every number the loop prints and where it stops. Four target lists check off when the loop prints exactly that list.

Neither runs student code. Both loops are built from numbers, so every trace ends and every step is a `DemoInput` the answer key can replay. Students write real code in the `js` editor in steps 1, 4, 6, 9, and 12.

## Steps

| # | id | What students do | Demo | Check |
|---|----|------------------|------|-------|
| 1 | why | Run five laps written out and as a loop, then change one number for 20 laps | js editor | Lap 1 to Lap 20; question: which part changed |
| 2 | while | Watch the lap `while` loop run part by part; the four parts are named and colored | loop-trace | Run to the end; question: how many checks (6) |
| 3 | predict | Predict each check of a loop that counts down by 3 from 10 | loop-trace, predict | Run to the end; question: why -2 never printed |
| 4 | countdown | Write a `while` countdown from `count` to 1, then Liftoff! | js editor | Hidden run with `count` = 8; Liftoff! once, last |
| 5 | forever | Watch the lap loop with no update until the demo stops it | loop-trace | Stuck; question: why it never ends |
| 6 | fix | Run a race loop with no update, see the stop, and fix it | js editor | Lap 1 to 3, then Race over! |
| 7 | for | Watch the lap loop as a `for` loop, with the `while` version beside it | loop-trace, twin | Run to the end; question: which header part runs once |
| 8 | builder | Set the dials to print four lists | loop-builder | All four targets; question: start 10, `i < 5` runs 0 times |
| 9 | write-for | Write two `for` loops: Hooray! `cheers` times, and 5, 10, 15 up to `limit` | js editor | Hidden runs with other `cheers` and `limit`; question: `for` or `while` for a password |
| 10 | reflect | Explain how a `while` loop runs, and what makes it infinite | | 40 words |
| 11 | submit | | | |
| 12 | stars | Optional extra challenge: a triangle of stars | js editor | Hidden run with `rows` = 3; no points |

## Decisions

- **A new lab, not a rewrite of js-loops.** js-loops is practice after a lecture, and it works. This lab is the lecture's visual half, so a teacher can run it first or in place of the lecture.
- **Watch, then write.** Each loop idea gets a demo step before the editor step that uses it: `while` (2, 3) before the countdown (4), the missing update (5) before the fix (6), and `for` (7, 8) before writing `for` (9).
- **One loop shape throughout.** Every demo is a counting loop: one variable, one comparison, one update. The four parts keep the same color in the code, the legend, the flowchart, the dials, and the step text.
- **Counts on screen.** Step 2's question asks for the number of checks, and the demo shows a Checks count, so a student who miscounts can look. The six-checks-five-passes idea is the one students most often get wrong.
- **Predicting is free.** A wrong guess in step 3 shows the right answer and moves on. The goal only needs the trace finished.
- **The infinite loop happens twice.** First in the demo, where students see the pin never move, then in the editor, where the run stops at its limit and the "something to check" note names the variable that never changes.
- **Short forms when they are needed.** `i++` arrives with the `for` loop in step 7. `i += 2` and `i--` arrive in step 8, where the update dial uses them.
- **Choice options render inline code.** Options with backticks now draw as code in the lesson and the guide (`inlineMarkdown` in `Lesson.tsx` and `Guide.tsx`), which also fixes p5-game's options.
