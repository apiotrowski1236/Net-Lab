# p5.js: Loops and Rings (p5-loops)

Status: built. Code: `index.ts`, `code.ts`, `solution.ts`, `lab.test.ts`. The engine is in `src/sketch/` (see p5-draw's plan).

Intro CS, the second p5.js lab: after p5-draw (shapes and color) and before p5-move (animation). Students draw concentric shapes with `while` and `for` loops. Everything happens in `setup`, so `draw` still waits for p5-move.

Students know the p5.js basics from p5-draw, plus variables, if/else, and functions. The lab does not assume they have seen loops. Steps 1 to 3 introduce the three parts of a loop with code to run and change before any step asks them to write one, so a class that already knows loops moves through those steps quickly.

## Short text

Some students read English at an intermediate level, so the step text is short on purpose:

- A step body is at most 90 words outside code, and a sentence is at most 22 words. `lab.test.ts` checks both.
- Code carries the idea where it can: the three parts of a loop are comments in the starter code, not a paragraph.
- Everyday words, and the same word each time: "middle" (not center), "show" (not visible), "take turns" (not alternate).
- Four new terms in bold, each defined in the same sentence: concentric, loop, while loop, for loop. "Diameter" and "top-left corner" come back from p5-draw.
- The loop variable is `d`, glossed once as the diameter. With `size`, the `for` line wrapped in the editor even at 1440 pixels wide.

## Steps

| # | id | Task | Practice | Scaffolding |
|---|----|------|----------|-------------|
| 1 | long | Add three circles to three, each 50 smaller | concentric, the pattern in repeated lines | Three circles, and a question on what changes from line to line |
| 2 | while | Run a `while` loop that draws the same rings, then change the update from 50 to 20 | start, condition, update | The loop, with its parts named in comments, and a question that traces a loop |
| 3 | for | Rewrite the `while` loop as a `for` loop | the same three parts on one line | The `while` loop and the shape of a `for` line, and a question on which part runs once |
| 4 | grow | Write a `while` loop that counts up, with no fill | writing a loop from nothing | `let d = 20;`, and a question on a loop with no update |
| 5 | color | A count-up loop shows one circle: flip it to count down, then use `d` in `fill()` | drawing order, the loop variable in a color | The loop that hides its own circles, and a question on drawing order |
| 6 | squares | Squares that share a corner: give them one middle | the loop variable in x and y, `200 - d / 2` | The loop and the expression, and a question on a corner |
| 7 | own | A design of their own: a loop, 8 shapes with one middle, 3 colors | choosing a loop and its numbers | A blank sketch. In the report |
| 8 | reflect | Their loop's three parts, how many shapes, why a loop | | Text question, 40 words |
| 9 | submit | Submit | | |
| 10 | stripes | Optional extra challenge: two colors that take turns | a counter, `%`, if/else in a loop | No points |

## Decisions

- **Rings by what was drawn.** `ringsOf` reads the student's own Run: the biggest set of shapes that share a middle, which of them a later filled shape covers, and how many shapes one line of code drew. One line drawing many shapes is what a loop does, so typing ten `circle()` lines does not pass a loop step. The code is read only for the kind of loop and to name a mistake.
- **Hidden shapes are named.** A ring covered by a bigger filled shape drawn later does not count, and the note says so. Step 5 is built on this: its starter draws seven circles and shows one.
- **A loop that never ends.** The editor stops it, and every check answers with one plain note about the condition and the update. The editor's own message above it says what the variable did.
- **Each step starts fresh**, so a broken earlier step cannot block the next one.
- **Squares by expression.** Step 6 teaches `200 - d / 2`. `rectMode(CENTER)` passes too, because the check reads where the squares ended up.
