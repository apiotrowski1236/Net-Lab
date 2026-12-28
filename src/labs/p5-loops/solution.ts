import type { DemoInput } from '../../demos/types';
import type { LabSolution, Move } from '../solution';

/** Answer key for p5-loops. Every move goes through the same model the editor uses. */

const on = (demo: string, ...inputs: DemoInput[]): Move[] => inputs.map((input) => ({ demo, input }));
const edit = (demo: string, code: string) => on(demo, { edit: 'sketch.js', code }, { run: true });

export const LONG_DONE = `function setup() {
  createCanvas(400, 400);
  background("navy");
  fill("gold");

  circle(200, 200, 300);
  circle(200, 200, 250);
  circle(200, 200, 200);

  // Add three more circles here. Make each one 50 smaller.
  circle(200, 200, 150);
  circle(200, 200, 100);
  circle(200, 200, 50);
}
`;

export const WHILE_DONE = `function setup() {
  createCanvas(400, 400);
  background("navy");
  fill("gold");

  let d = 300;            // start
  while (d > 0) {         // condition
    circle(200, 200, d);
    d = d - 20;           // update
  }
}
`;

export const FOR_DONE = `function setup() {
  createCanvas(400, 400);
  background("black");
  fill("tomato");

  for (let d = 300; d > 0; d = d - 50) {
    circle(200, 200, d);
  }
}
`;

export const GROW_DONE = `function setup() {
  createCanvas(400, 400);
  background("black");
  noFill();
  stroke("lime");
  strokeWeight(3);

  let d = 20;
  while (d < 400) {
    circle(200, 200, d);
    d = d + 20;
  }
}
`;

export const COLOR_DONE = `function setup() {
  createCanvas(400, 400);
  background("black");

  for (let d = 350; d >= 50; d = d - 50) {
    fill(d, 100, 200);
    circle(200, 200, d);
  }
}
`;

export const SQUARES_DONE = `function setup() {
  createCanvas(400, 400);
  background("white");
  noFill();
  strokeWeight(3);

  for (let d = 300; d > 0; d = d - 50) {
    square(200 - d / 2, 200 - d / 2, d);
  }
}
`;

export const OWN_DONE = `function setup() {
  createCanvas(400, 400);
  background("white");
  noStroke();

  // A tunnel
  for (let d = 380; d > 0; d = d - 40) {
    fill(d / 2, 60, 255 - d / 2);
    square(200 - d / 2, 200 - d / 2, d);
  }
}
`;

export const STRIPES_DONE = `function setup() {
  createCanvas(400, 400);
  background("white");
  noStroke();

  let count = 0;
  for (let d = 360; d > 0; d = d - 40) {
    if (count % 2 === 0) {
      fill("red");
    } else {
      fill("white");
    }
    circle(200, 200, d);
    count = count + 1;
  }
}
`;

export const p5LoopsSolution: LabSolution = {
  long: { moves: edit('long', LONG_DONE) },
  while: { moves: edit('rings', WHILE_DONE) },
  for: { moves: edit('for', FOR_DONE) },
  grow: { moves: edit('grow', GROW_DONE) },
  color: { moves: edit('color', COLOR_DONE) },
  squares: { moves: edit('squares', SQUARES_DONE) },
  own: { moves: edit('own', OWN_DONE) },
  reflect: {
    text: {
      'own-loop': 'My loop starts with d at 380. The condition is d > 0, and the update takes 40 away each time. It draws ten squares, because 380 goes down by 40 ten times before it gets to 0. A loop is better because I change one number to get more shapes, and I do not have to write ten lines.',
    },
  },
  stripes: { moves: edit('stripes', STRIPES_DONE) },
};
