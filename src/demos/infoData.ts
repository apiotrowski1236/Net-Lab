/**
 * The data behind the Extracting Information from Data lesson (AP CSP 2.3,
 * src/labs/data-info): the favorite-class survey and the late-bus log to
 * clean, where the survey was posted, a summer of snack-stand days, the
 * sources for a concert estimate, a photo's metadata, and how fast computers
 * count. Everything here is fixed data or pure math, so every demo is
 * deterministic.
 */

// ---------------------------------------------------------------------------
// Surveys to clean
// ---------------------------------------------------------------------------

export type SurveyId = 'classes' | 'bus';

/** What a cleaned answer can become besides a standard name: thrown out of the count, with a reason. */
export type Flag = 'invalid' | 'incomplete';

export interface Survey {
  id: SurveyId;
  /** The question's column heading. */
  column: string;
  /** A second column shown beside each answer (grade, who wrote it). */
  extra: { name: string; values: (string | number)[] };
  /** The answers, exactly as typed. '' is a blank answer. */
  rows: string[];
  /** The standard names, in the order the clean-to menus list them. */
  names: string[];
  /** What each different answer means: a standard name, or a flag. */
  meaning: Record<string, string>;
  /** Why an answer that isn't a name can't be cleaned to one, for the note under a wrong pick. */
  why?: Record<string, string>;
  /** How the note names a standard value ("a class", "a time"). */
  noun: string;
}

const CLASSES_ROWS: [string, number][] = [
  ['APCSP', 10],
  ['Art', 11],
  ['comp sci principles', 12],
  ['Biology', 9],
  ['Art', 10],
  ['AP CSP', 11],
  ['PE', 9],
  ['asdfgh', 9],
  ['art', 12],
  ['AP CSA', 12],
  ['bio', 10],
  ['Art', 9],
  ['ap csp', 10],
  ['', 11],
  ['P.E.', 12],
  ['AP Computer Science Principles', 11],
  ['Art', 12],
  ['APCSP', 9],
  ['lunch', 10],
  ['Biology', 11],
  ['comp sci principles', 10],
  ['PE', 11],
  ['AP CSP', 12],
  ['Art', 10],
];

const MAYA = ['3:50 PM', '3:45 PM', '3:50 PM', '4:05 PM', '3:50 PM', '3:45 PM', '3:50 PM', '3:50 PM'];
const LEO = ['15:45', '16:05', '15:45', '25:10', '15:45', '', '16:05', '15:45'];

export const SURVEYS: Record<SurveyId, Survey> = {
  classes: {
    id: 'classes',
    column: 'Favorite class',
    extra: { name: 'Grade', values: CLASSES_ROWS.map(([, g]) => g) },
    rows: CLASSES_ROWS.map(([a]) => a),
    names: ['AP CSP', 'AP CSA', 'Art', 'Biology', 'PE'],
    meaning: {
      'AP CSP': 'AP CSP',
      APCSP: 'AP CSP',
      'comp sci principles': 'AP CSP',
      'ap csp': 'AP CSP',
      'AP Computer Science Principles': 'AP CSP',
      'AP CSA': 'AP CSA',
      Art: 'Art',
      art: 'Art',
      Biology: 'Biology',
      bio: 'Biology',
      PE: 'PE',
      'P.E.': 'PE',
      asdfgh: 'invalid',
      lunch: 'invalid',
      '': 'incomplete',
    },
    why: {
      asdfgh: '"asdfgh" is keyboard mashing, not a class. Nobody can tell which class this person meant.',
      lunch: '"lunch" isn\'t a class. Nobody can tell which class this person meant.',
      'AP CSA': 'AP CSA is a different class: AP Computer Science A. Cleaning can\'t change what an answer means.',
    },
    noun: 'a class',
  },
  bus: {
    id: 'bus',
    column: 'Late bus left at',
    extra: { name: 'Written by', values: MAYA.flatMap(() => ['Maya', 'Leo']) },
    rows: MAYA.flatMap((m, i) => [m, LEO[i]]),
    names: ['3:45 PM', '3:50 PM', '4:05 PM'],
    meaning: {
      '3:45 PM': '3:45 PM',
      '3:50 PM': '3:50 PM',
      '4:05 PM': '4:05 PM',
      '15:45': '3:45 PM',
      '16:05': '4:05 PM',
      '25:10': 'invalid',
      '': 'incomplete',
    },
    why: { '25:10': 'A day has no hour 25, so 25:10 isn\'t a real time. Nobody can tell what time Leo meant.' },
    noun: 'a time',
  },
};

export const FLAG_NAME: Record<Flag, string> = { invalid: 'Flag: invalid', incomplete: 'Flag: incomplete' };

export const isFlag = (v: string): v is Flag => v === 'invalid' || v === 'incomplete';

/** How a blank answer reads in a table. */
export const BLANK = '(blank)';
export const shown = (answer: string) => (answer === '' ? BLANK : answer);

/** Each different answer with how many times it was typed: most first, then A to Z. */
export function answersOf(id: SurveyId): { answer: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const a of SURVEYS[id].rows) counts.set(a, (counts.get(a) ?? 0) + 1);
  return [...counts]
    .map(([answer, count]) => ({ answer, count }))
    .sort((a, b) => b.count - a.count || a.answer.toLowerCase().localeCompare(b.answer.toLowerCase()) || a.answer.localeCompare(b.answer));
}

/** Counts of values, most first. Ties keep the order the values first appear in `order`. */
export function tally(values: string[], order: string[] = []): { value: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  const rank = (v: string) => {
    const i = order.indexOf(v);
    return i < 0 ? order.length + values.indexOf(v) : i;
  };
  return [...counts].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count || rank(a.value) - rank(b.value));
}

/**
 * What a cleaning choice says about an answer: right (it now reads as what
 * it means), open (not done yet, but nothing wrong), or wrong with a note
 * that teaches why.
 */
export function judge(id: SurveyId, answer: string, to: string): { ok: boolean; wrong?: string } {
  const s = SURVEYS[id];
  const means = s.meaning[answer];
  const value = to || answer;
  if (value === means) return { ok: true };
  if (!to) return { ok: false };
  const a = `"${answer}"`;
  if (means === 'incomplete') return { ok: false, wrong: isFlag(to) ? 'This answer is missing, not wrong. Missing data is called incomplete.' : 'Nobody can know what a blank answer meant, so cleaning can\'t fill it in.' };
  if (means === 'invalid') {
    if (to === 'incomplete') return { ok: false, wrong: `There is an answer here, so it isn't missing. But it isn't ${s.noun}, which makes it invalid.` };
    return { ok: false, wrong: s.why?.[answer] ?? `${a} isn't ${s.noun}. Nobody can tell what this person meant.` };
  }
  if (to === 'invalid') return { ok: false, wrong: `${a} is a real answer, written a different way. Clean it instead of throwing it out.` };
  if (to === 'incomplete') return { ok: false, wrong: `There is an answer here, so it isn't missing.` };
  return { ok: false, wrong: s.why?.[answer] ?? `${a} means ${means}. Cleaning changes how an answer is written, not what it means.` };
}

// ---------------------------------------------------------------------------
// Where the survey was posted (bias)
// ---------------------------------------------------------------------------

export type Place = 'csp' | 'sports' | 'homerooms';

export const PLACES: Place[] = ['csp', 'sports', 'homerooms'];
export const PLACE_NAME: Record<Place, string> = { csp: 'AP CSP class page', sports: 'Sports team group chat', homerooms: 'Every homeroom' };
export const BIAS_SIZES = [24, 240, 2400];
export const BIAS_CLASSES = ['AP CSP', 'Art', 'Biology', 'PE', 'English', 'Other'];

/** Answers for each class in BIAS_CLASSES order. 24 answers wobble; 2,400 land on the place's real mix. */
export const BIAS_COUNTS: Record<Place, Record<number, number[]>> = {
  csp: { 24: [9, 5, 4, 3, 2, 1], 240: [94, 55, 32, 29, 19, 11], 2400: [960, 528, 312, 288, 192, 120] },
  sports: { 24: [1, 2, 4, 12, 2, 3], 240: [10, 19, 30, 131, 22, 28], 2400: [96, 192, 288, 1320, 216, 288] },
  homerooms: { 24: [3, 4, 5, 4, 6, 2], 240: [26, 49, 37, 45, 47, 36], 2400: [240, 504, 384, 432, 456, 384] },
};

/** The class with the most answers (the first one listed wins a tie), and its share as a whole percent. */
export function biasTop(where: Place, size: number): { name: string; share: number } {
  const counts = BIAS_COUNTS[where][size];
  const best = counts.indexOf(Math.max(...counts));
  return { name: BIAS_CLASSES[best], share: Math.round((counts[best] / size) * 100) };
}

// ---------------------------------------------------------------------------
// A summer at the pool snack stand (trends, correlation)
// ---------------------------------------------------------------------------

export type Measure = 'temp' | 'cones' | 'burns';

export const MEASURE_NAME: Record<Measure, string> = { temp: 'High temperature (°F)', cones: 'Ice cream cones sold', burns: 'Sunburns treated' };
/** The same, in a sentence: "As the temperature goes up, ...". */
export const MEASURE_WORDS: Record<Measure, string> = { temp: 'the temperature', cones: 'ice cream sales', burns: 'sunburns' };

export interface Day {
  day: number;
  temp: number;
  cones: number;
  burns: number;
  /** Something unusual about the day. */
  note?: string;
}

/** A small seeded generator, so the 60 days are the same on every computer. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function summer(): Day[] {
  // The first three days are the ones a hasty reader would trust: a storm and a swim meet.
  const days: Day[] = [
    { day: 1, temp: 91, cones: 118, burns: 5, note: 'A storm closed the pool at 2 PM.' },
    { day: 2, temp: 74, cones: 152, burns: 1, note: 'A swim meet brought a big crowd.' },
    { day: 3, temp: 83, cones: 130, burns: 4 },
  ];
  const rand = seeded(2023);
  for (let d = 4; d <= 60; d++) {
    const temp = 68 + Math.round(rand() * 30);
    const cones = Math.max(20, Math.round(5.2 * temp - 300 + (rand() - 0.5) * 50));
    const burns = Math.max(0, Math.round((temp - 70) / 2.4 + (rand() - 0.5) * 4));
    days.push({ day: d, temp, cones, burns });
  }
  return days;
}

export const SUMMER: Day[] = summer();

export interface Fit {
  slope: number;
  intercept: number;
  /** How closely the points follow a straight line, from -1 to 1. */
  r: number;
}

/** The least-squares line through the points, and the correlation r. */
export function fitLine(points: [number, number][]): Fit {
  const n = points.length;
  const mx = points.reduce((s, [x]) => s + x, 0) / n;
  const my = points.reduce((s, [, y]) => s + y, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (const [x, y] of points) {
    sxy += (x - mx) * (y - my);
    sxx += (x - mx) ** 2;
    syy += (y - my) ** 2;
  }
  const slope = sxx ? sxy / sxx : 0;
  const r = sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
  return { slope, intercept: my - slope * mx, r };
}

export const pointsOf = (days: number, x: Measure, y: Measure): [number, number][] => SUMMER.slice(0, days).map((d) => [d[x], d[y]]);

/** What the points show, in words a student reads off a scatter plot. */
export type Pattern = 'up' | 'down' | 'none';
export function patternOf(f: Fit): Pattern {
  if (Math.abs(f.r) < 0.3) return 'none';
  return f.r > 0 ? 'up' : 'down';
}

// ---------------------------------------------------------------------------
// Predicting concert attendance (combining sources)
// ---------------------------------------------------------------------------

export type SourceId = 'signup' | 'past' | 'social';

export interface Source {
  id: SourceId;
  name: string;
  holds: string;
  rows: [string, string][];
}

export const SIGNUPS = 250;
/** The share of sign-ups who came, in each of the last three years. */
export const CAME_SHARE = 0.6;
export const ESTIMATE = Math.round(SIGNUPS * CAME_SHARE);

export const SOURCES: Source[] = [
  { id: 'signup', name: 'Sign-up form', holds: 'This year\'s form: "Will you come to the Spring Concert?"', rows: [['Said yes', String(SIGNUPS)]] },
  {
    id: 'past',
    name: 'Past concerts',
    holds: 'School records from the last three Spring Concerts.',
    rows: [
      ['2023', '200 signed up, 120 came'],
      ['2024', '180 signed up, 108 came'],
      ['2025', '220 signed up, 132 came'],
    ],
  },
  {
    id: 'social',
    name: 'Concert post',
    holds: "The music department's post about the concert.",
    rows: [
      ['Likes', '412'],
      ['Comments', '36'],
    ],
  },
];

// ---------------------------------------------------------------------------
// A photo's metadata
// ---------------------------------------------------------------------------

export type MetaEdit = 'tag' | 'name' | 'location';

export const PHOTO_META = {
  name: 'IMG_2041.jpg',
  newName: 'lake-trip.jpg',
  taken: 'May 3, 2026, 2:14 PM',
  camera: 'Phone, back camera',
  location: 'Lake Ridge State Park',
  tag: 'class trip',
};

// ---------------------------------------------------------------------------
// Counting a huge data set (parallel systems)
// ---------------------------------------------------------------------------

export type ScaleSet = 'school' | 'state' | 'country';

export const SCALE_SETS: Record<ScaleSet, { name: string; answers: number }> = {
  school: { name: 'Ridgeview High', answers: 1_200 },
  state: { name: 'Every school in the state', answers: 8_000_000 },
  country: { name: 'Every school in the country', answers: 50_000_000 },
};
export const SCALE_ORDER: ScaleSet[] = ['school', 'state', 'country'];
export const COMPUTERS = [1, 4, 16, 64];
/** Answers one computer counts in a minute. */
export const RATE = 100_000;
/** The most answers one computer can hold. */
export const HOLDS = 10_000_000;

/** Splitting `set` evenly across `computers`: each one's share, whether it fits, and how long the count takes. */
export function scaleRun(set: ScaleSet, computers: number): { each: number; fits: boolean; minutes: number } {
  const each = Math.ceil(SCALE_SETS[set].answers / computers);
  return { each, fits: each <= HOLDS, minutes: each / RATE };
}

/** "under 1 second", "45 seconds", "about 31 minutes", "80 minutes". */
export function duration(minutes: number): string {
  const seconds = minutes * 60;
  if (seconds < 1) return 'under 1 second';
  if (seconds < 90) return `${Math.round(seconds)} seconds`;
  const m = Math.round(minutes);
  return m === minutes ? `${m} minutes` : `about ${m} minutes`;
}
