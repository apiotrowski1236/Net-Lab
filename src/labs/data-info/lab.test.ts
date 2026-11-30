import { beforeEach, describe, expect, it, vi } from 'vitest';
import { biasModel, type BiasState } from '../../demos/bias';
import {
  answersOf,
  BIAS_COUNTS,
  BIAS_SIZES,
  biasTop,
  duration,
  ESTIMATE,
  fitLine,
  judge,
  patternOf,
  PLACES,
  pointsOf,
  scaleRun,
  SUMMER,
  SURVEYS,
  tally,
} from '../../demos/infoData';
import { metadataModel, pixelPrint, type MetadataState } from '../../demos/metadata';
import { scaleModel, type ScaleState } from '../../demos/scale';
import { scatterModel, type ScatterState } from '../../demos/scatter';
import { conclusion, sourcesModel, type SourcesState } from '../../demos/sources';
import { cleanTally, surveyModel, type SurveyState } from '../../demos/survey';
import type { BiasSpec, DemoInput, DemoModel, DemoSpec, MetadataSpec, ScaleSpec, ScatterSpec, SourcesSpec, SurveySpec } from '../../demos/types';
import { LabSession } from '../../runtime/session';
import type { LabProgress } from '../../store/progress';
import { buildReport } from '../../store/report';
import { playStep } from '../solution';
import { isLesson, wrongFeedback, type ChoiceQuestion, type QuestionDef, type TextQuestion } from '../types';
import { num, QUARTER_TO_FOUR } from './answers';
import { dataInfoLab as lab } from '.';
import { dataInfoSolution as key } from './solution';

class MemoryStorage {
  private m = new Map<string, string>();
  get length() {
    return this.m.size;
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null;
  }
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, String(v));
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
  clear() {
    this.m.clear();
  }
}

beforeEach(() => {
  vi.stubGlobal('localStorage', new MemoryStorage());
});

let count = 0;
function fresh(): LabProgress {
  const now = Date.now();
  return { labId: lab.id, labVersion: lab.version, studentId: `info-${count++}`, startedAt: now, updatedAt: now, activeMs: 0, step: 0, maxStep: 0, stepStart: {}, goals: {}, answers: {}, actions: [], log: [] };
}

function run<Spec extends DemoSpec, State>(model: DemoModel<Spec, State>, spec: Spec, inputs: DemoInput[], start = model.init(spec)): State {
  return inputs.reduce((s, input) => model.apply(spec, s, input), start);
}

const step = (id: string) => {
  const s = lab.steps.find((x) => x.id === id);
  if (!s) throw new Error(`no step ${id}`);
  return s;
};
const question = (stepId: string, qId: string): QuestionDef => {
  const q = step(stepId).questions?.find((x) => x.id === qId);
  if (!q) throw new Error(`no question ${stepId}/${qId}`);
  return q;
};
const text = (stepId: string, qId: string) => question(stepId, qId) as TextQuestion;
const choice = (stepId: string, qId: string) => question(stepId, qId) as ChoiceQuestion;
const demoSpec = <T extends DemoSpec>(stepId: string, id: string) => step(stepId).demos!.find((d) => d.id === id) as T;

function strings(x: unknown, out: string[] = []): string[] {
  if (typeof x === 'string') out.push(x);
  else if (Array.isArray(x)) for (const v of x) strings(v, out);
  else if (x && typeof x === 'object' && !(x instanceof RegExp)) for (const v of Object.values(x)) strings(v, out);
  return out;
}

const CLEAN_ALL: DemoInput[] = [
  { clean: 'APCSP', to: 'AP CSP' },
  { clean: 'comp sci principles', to: 'AP CSP' },
  { clean: 'ap csp', to: 'AP CSP' },
  { clean: 'AP Computer Science Principles', to: 'AP CSP' },
  { clean: 'art', to: 'Art' },
  { clean: 'bio', to: 'Biology' },
  { clean: 'P.E.', to: 'PE' },
];
const FLAG_ALL: DemoInput[] = [
  { clean: 'asdfgh', to: 'invalid' },
  { clean: 'lunch', to: 'invalid' },
  { clean: '', to: 'incomplete' },
];

describe('data-info: lesson shape', () => {
  it('is a lesson with no network', () => {
    expect(isLesson(lab)).toBe(true);
  });

  it('has a tour first, a review before submit, and the optional extra challenge after it', () => {
    const at = lab.steps.findIndex((s) => s.kind === 'submit');
    expect(at + 1).toBeGreaterThanOrEqual(9);
    expect(at + 1).toBeLessThanOrEqual(13);
    expect(lab.steps[0].id).toBe('raw');
    expect(lab.steps[at - 1].id).toBe('review');
    expect(lab.steps.slice(at + 1).map((s) => s.id)).toEqual(['bus']);
    for (const s of lab.steps.slice(at + 1)) {
      expect(s.extra, s.id).toBe(true);
      expect(s.title, s.id).toMatch(/^Optional extra challenge: /);
    }
    expect(lab.steps.slice(0, at).some((s) => s.extra)).toBe(false);
  });

  it('gives every step except submit something to finish, and no more than 2 questions outside the review', () => {
    for (const s of lab.steps) {
      if (s.kind === 'submit') continue;
      expect((s.goals?.length ?? 0) + (s.questions?.length ?? 0), s.id).toBeGreaterThan(0);
      if (s.id !== 'review') expect(s.questions?.length ?? 0, s.id).toBeLessThanOrEqual(2);
    }
  });

  it('gives every wrong option feedback, and the right answer is not always the longest', () => {
    let longest = 0;
    let total = 0;
    for (const s of lab.steps)
      for (const q of s.questions ?? []) {
        if (q.kind !== 'choice') continue;
        total++;
        for (const o of q.options) if (!o.correct) expect(o.feedback, `${s.id}/${q.id}/${o.id}`).toBeTruthy();
        expect(q.options.filter((o) => o.correct).length, `${s.id}/${q.id}`).toBe(1);
        const right = q.options.find((o) => o.correct)!;
        if (q.options.every((o) => o === right || o.text.length < right.text.length)) longest++;
      }
    expect(longest).toBeLessThan(total / 3);
  });

  it('names each demo card in bold, the way its title reads', () => {
    for (const s of lab.steps)
      for (const d of s.demos ?? []) {
        if (s.extra) continue;
        expect(s.body, `${s.id}/${d.id}`).toContain(`**${d.title}**`);
      }
  });

  it('uses the house style in student text', () => {
    for (const t of strings(lab.steps)) {
      expect(t, t).not.toMatch(/—/);
      expect(t, t).not.toMatch(/\b(simply|just|easy|easier|obviously)\b/i);
      expect(t, t).not.toMatch(/\b(extra credit|bonus)\b/i);
      expect(t, t).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });
});

describe('data-info: the survey', () => {
  const raw = demoSpec<SurveySpec>('raw', 'survey');
  const clean = demoSpec<SurveySpec>('clean', 'survey');
  const flag = demoSpec<SurveySpec>('flag', 'survey');

  it('has the answers the plan describes', () => {
    const sv = SURVEYS.classes;
    expect(sv.rows).toHaveLength(24);
    expect(sv.extra.values).toHaveLength(24);
    const means = (m: string) => sv.rows.filter((a) => sv.meaning[a] === m).length;
    expect([means('AP CSP'), means('Art'), means('Biology'), means('PE'), means('AP CSA'), means('invalid'), means('incomplete')]).toEqual([8, 6, 3, 3, 1, 2, 1]);
    for (const a of sv.rows) expect(sv.meaning[a], a).toBeDefined();
  });

  it('counts "Art" first as typed, and AP CSP first after cleaning', () => {
    expect(tally(SURVEYS.classes.rows).slice(0, 2)).toEqual([
      { value: 'Art', count: 5 },
      { value: 'APCSP', count: 2 },
    ]);
    const s = run(surveyModel, clean, CLEAN_ALL);
    expect(cleanTally('classes', s).counts.slice(0, 5)).toEqual([
      { value: 'AP CSP', count: 8 },
      { value: 'Art', count: 6 },
      { value: 'Biology', count: 3 },
      { value: 'PE', count: 3 },
      { value: 'AP CSA', count: 1 },
    ]);
    expect(surveyModel.facts(clean, s)).toMatchObject({ uniform: true, clean: false, left: 0, flagsLeft: 3, wrong: 0, top: 'AP CSP', topCount: 8, topTyped: 'Art' });
  });

  it('lists the answers most first, and leaves the blank out until flags are offered', () => {
    expect(answersOf('classes')[0]).toEqual({ answer: 'Art', count: 5 });
    expect(surveyModel.apply(clean, surveyModel.init(clean), { clean: '', to: 'AP CSP' })).toEqual(surveyModel.init(clean));
    expect(surveyModel.apply(clean, surveyModel.init(clean), { clean: 'lunch', to: 'invalid' })).toEqual(surveyModel.init(clean));
    expect(run(surveyModel, flag, [{ clean: '', to: 'incomplete' }]).to).toEqual({ '': 'incomplete' });
  });

  it('only counts in the raw view, once', () => {
    const s = run(surveyModel, raw, [{ tally: true }]);
    expect(s.counted).toBe(true);
    expect(surveyModel.apply(raw, s, { tally: true })).toBe(s);
    expect(surveyModel.apply(raw, s, { clean: 'art', to: 'Art' })).toBe(s);
  });

  it('treats cleaning an answer to its own spelling as leaving it, and can undo', () => {
    const s = run(surveyModel, clean, [{ clean: 'Art', to: 'Art' }]);
    expect(s.to).toEqual({});
    const t = run(surveyModel, clean, [{ clean: 'bio', to: 'Biology' }, { clean: 'bio', to: '' }]);
    expect(t.to).toEqual({});
  });

  it('teaches with a note when a pick changes what an answer means', () => {
    expect(judge('classes', 'AP CSA', 'AP CSP')).toEqual({ ok: false, wrong: "AP CSA is a different class: AP Computer Science A. Cleaning can't change what an answer means." });
    expect(judge('classes', 'lunch', 'Art').wrong).toBe('"lunch" isn\'t a class. Nobody can tell which class this person meant.');
    expect(judge('classes', 'bio', 'PE').wrong).toBe('"bio" means Biology. Cleaning changes how an answer is written, not what it means.');
    expect(judge('classes', 'bio', 'invalid').wrong).toBe('"bio" is a real answer, written a different way. Clean it instead of throwing it out.');
    expect(judge('classes', '', 'invalid').wrong).toBe('This answer is missing, not wrong. Missing data is called incomplete.');
    expect(judge('classes', 'asdfgh', 'incomplete').wrong).toBe("There is an answer here, so it isn't missing. But it isn't a class, which makes it invalid.");
    expect(judge('classes', 'AP CSA', '')).toEqual({ ok: true });
    expect(judge('classes', 'art', '')).toEqual({ ok: false });
    const s = run(surveyModel, clean, [...CLEAN_ALL, { clean: 'AP CSA', to: 'AP CSP' }]);
    expect(surveyModel.facts(clean, s)).toMatchObject({ uniform: false, wrong: 1, left: 1 });
  });

  it('starts the flag step from the clean step, and is clean once the three are flagged', () => {
    const cleaned = run(surveyModel, clean, CLEAN_ALL);
    const start = surveyModel.start!(flag, (st, d) => (st === 'clean' && d === 'survey' ? cleaned : undefined));
    expect(start.to).toEqual(cleaned.to);
    expect(start.to).not.toBe(cleaned.to);
    const done = run(surveyModel, flag, FLAG_ALL, start);
    expect(surveyModel.facts(flag, done)).toMatchObject({ clean: true, flagsLeft: 0, wrong: 0 });
    expect(cleanTally('classes', done)).toMatchObject({ invalid: 2, incomplete: 1 });
    // With nothing done earlier, it starts empty.
    expect(surveyModel.start!(flag, () => undefined)).toEqual({ counted: false, to: {} });
  });

  it('cleans the late bus times to 3:45 PM most often', () => {
    const bus = demoSpec<SurveySpec>('bus', 'bus');
    expect(tally(SURVEYS.bus.rows)[0]).toEqual({ value: '3:50 PM', count: 5 });
    const s = run(
      surveyModel,
      bus,
      key.bus.moves!.map((m) => ('input' in m ? m.input : ({} as DemoInput))),
    );
    expect(surveyModel.facts(bus, s)).toMatchObject({ clean: true, top: '3:45 PM', topCount: 6 });
    expect(judge('bus', '25:10', '3:45 PM').wrong).toBe("A day has no hour 25, so 25:10 isn't a real time. Nobody can tell what time Leo meant.");
    expect(judge('bus', '16:05', '3:50 PM').wrong).toBe('"16:05" means 4:05 PM. Cleaning changes how an answer is written, not what it means.');
  });
});

describe('data-info: where the survey was posted', () => {
  const spec = demoSpec<BiasSpec>('bias', 'bias');

  it('adds every count up to its number of answers', () => {
    for (const p of PLACES) for (const n of BIAS_SIZES) expect(BIAS_COUNTS[p][n].reduce((a, b) => a + b, 0), `${p} ${n}`).toBe(n);
  });

  it('keeps the AP CSP page near 40% at every size, and every homeroom lands on Art', () => {
    expect(BIAS_SIZES.map((n) => biasTop('csp', n))).toEqual([
      { name: 'AP CSP', share: 38 },
      { name: 'AP CSP', share: 39 },
      { name: 'AP CSP', share: 40 },
    ]);
    expect(biasTop('sports', 2400)).toEqual({ name: 'PE', share: 55 });
    expect(biasTop('homerooms', 24).name).toBe('English');
    expect(biasTop('homerooms', 2400)).toEqual({ name: 'Art', share: 21 });
  });

  it('remembers each place and size tried, and ignores ones not offered', () => {
    const s: BiasState = run(biasModel, spec, [{ size: 2400 }, { where: 'homerooms' }, { size: 5 }, { where: 'mall' as never }]);
    expect(s).toEqual({ where: 'homerooms', size: 2400, tried: ['csp:24', 'csp:2400', 'homerooms:2400'] });
    expect(biasModel.facts(spec, s)).toMatchObject({ where: 'homerooms', top: 'Art', share: 21, 'tried:csp:2400': true });
  });
});

describe('data-info: the snack-stand summer', () => {
  const trend = demoSpec<ScatterSpec>('trend', 'scatter');
  const corr = demoSpec<ScatterSpec>('correlation', 'scatter');

  it('has 60 days, the same every time, inside the plot ranges', () => {
    expect(SUMMER).toHaveLength(60);
    for (const d of SUMMER) {
      expect(d.temp).toBeGreaterThanOrEqual(65);
      expect(d.temp).toBeLessThanOrEqual(100);
      expect(d.cones).toBeLessThanOrEqual(240);
      expect(d.burns).toBeLessThanOrEqual(14);
    }
    expect(SUMMER.filter((d) => d.note).map((d) => d.day)).toEqual([1, 2]);
  });

  it('slopes down for 3 days and up for 10 and 60', () => {
    const r = (n: number) => fitLine(pointsOf(n, 'temp', 'cones'));
    expect(patternOf(r(3))).toBe('down');
    expect(patternOf(r(10))).toBe('up');
    expect(patternOf(r(60))).toBe('up');
    expect(r(60).r).toBeGreaterThan(0.85);
    expect(r(10).r).toBeLessThan(r(60).r);
  });

  it('ties ice cream to sunburns, and both to the temperature', () => {
    expect(fitLine(pointsOf(60, 'cones', 'burns')).r).toBeGreaterThan(0.8);
    expect(fitLine(pointsOf(60, 'temp', 'burns')).r).toBeGreaterThan(0.85);
  });

  it('swaps the axes when one takes the other\'s measure, and records each pair', () => {
    const s: ScatterState = run(scatterModel, corr, [{ axis: 'x', to: 'burns' }]);
    expect([s.x, s.y]).toEqual(['burns', 'cones']);
    const t: ScatterState = run(scatterModel, corr, [{ axis: 'x', to: 'temp' }, { axis: 'y', to: 'cones' }]);
    expect(scatterModel.facts(corr, t)).toMatchObject({ 'pair:burns+cones': true, 'pair:burns+temp': true, 'pair:cones+temp': true, pattern: 'up' });
  });

  it('offers the trend line and the day counts only where the step does', () => {
    expect(run(scatterModel, corr, [{ line: true }, { days: 3 }]).line).toBe(false);
    const s = run(scatterModel, trend, [{ line: true }, { days: 3 }, { days: 60 }, { axis: 'x', to: 'burns' }]);
    expect(s).toMatchObject({ line: true, days: 60, x: 'temp' });
    expect(scatterModel.facts(trend, run(scatterModel, trend, []))).toMatchObject({ pattern: 'down', days: 3 });
  });
});

describe('data-info: combining sources', () => {
  const spec = demoSpec<SourcesSpec>('combine', 'sources');

  it('estimates only with sign-ups and past concerts together', () => {
    expect(ESTIMATE).toBe(150);
    expect(conclusion(['signup']).estimate).toBeUndefined();
    expect(conclusion(['past', 'social']).estimate).toBeUndefined();
    expect(conclusion(['past', 'signup'])).toEqual({ estimate: 150, lines: ['250 signed up this year. In past years, 60% of the people who signed up came.', '250 × 60% = about 150 people.'] });
    expect(conclusion(['signup', 'past', 'social']).lines).toHaveLength(3);
    expect(conclusion([]).lines).toEqual(['Turn on a source to see what it can tell the council.']);
  });

  it('turns sources on and off', () => {
    const s: SourcesState = run(sourcesModel, spec, [{ source: 'signup', on: true }, { source: 'social', on: true }, { source: 'signup', on: false }, { source: 'past', on: true }]);
    expect(s.on).toEqual(['social', 'past']);
    expect(sourcesModel.facts(spec, s)).toEqual({ count: 2, estimate: 0, 'used:social': true, 'used:past': true });
    expect(sourcesModel.apply(spec, s, { source: 'past', on: true })).toBe(s);
  });
});

describe('data-info: metadata and scale', () => {
  it('edits metadata and never the pixels', () => {
    const spec = demoSpec<MetadataSpec>('metadata', 'photo');
    const s: MetadataState = run(metadataModel, spec, [{ meta: 'tag' }, { meta: 'location' }, { meta: 'tag' }]);
    expect(s).toEqual({ tagged: false, renamed: false, noLocation: true, done: ['tag', 'location'] });
    expect(metadataModel.facts(spec, s)).toMatchObject({ pixelsChanged: 0, edits: 2, 'did:tag': true, 'did:location': true });
    expect(pixelPrint()).toBe(pixelPrint());
    expect(pixelPrint()).toMatch(/^[0-9A-F]{8}$/);
  });

  it('splits the data sets the way the lesson says', () => {
    expect(scaleRun('state', 1)).toEqual({ each: 8_000_000, fits: true, minutes: 80 });
    expect(scaleRun('state', 4).minutes).toBe(20);
    expect(scaleRun('country', 1).fits).toBe(false);
    expect(scaleRun('country', 4).fits).toBe(false);
    expect(scaleRun('country', 16).fits).toBe(true);
    expect(duration(scaleRun('school', 1).minutes)).toBe('under 1 second');
    expect(duration(scaleRun('state', 64).minutes)).toBe('75 seconds');
    expect(duration(scaleRun('state', 1).minutes)).toBe('80 minutes');
    expect(duration(scaleRun('country', 16).minutes)).toBe('about 31 minutes');
  });

  it('counts a data set only on enough computers', () => {
    const spec = demoSpec<ScaleSpec>('scale', 'scale');
    const s: ScaleState = run(scaleModel, spec, [{ dataset: 'country' }, { computers: 4 }]);
    expect(scaleModel.facts(spec, s)).toMatchObject({ fits: false, 'tried:country:1': true, 'tried:country:4': true });
    expect(scaleModel.facts(spec, s)['counted:country']).toBeUndefined();
    const t = run(scaleModel, spec, [{ computers: 16 }], s);
    expect(scaleModel.facts(spec, t)).toMatchObject({ fits: true, 'counted:country': true });
  });
});

describe('data-info: typed answers', () => {
  it('accepts the ways students write numbers and times', () => {
    for (const a of ['180', '180 people', '300 x 0.6 = 180', '300 × .6 = 180.']) expect(num(180).test(a), a).toBe(true);
    expect(num(38400).test('38,400')).toBe(true);
    for (const a of ['3:45', '3:45 PM', '3:45pm', '3:45 p.m.', '15:45']) expect(QUARTER_TO_FOUR.test(a), a).toBe(true);
    for (const a of ['3:50 PM', '4:05', '345']) expect(QUARTER_TO_FOUR.test(a), a).toBe(false);
  });

  it('answers the common mistakes', () => {
    expect(wrongFeedback(text('combine', 'next-year'), '300')).toMatch(/only 60% came/);
    expect(wrongFeedback(text('combine', 'next-year'), '120')).toMatch(/40%/);
    expect(wrongFeedback(text('metadata', 'pixels'), '38,400')).toMatch(/how many pixels the photo has/);
    expect(wrongFeedback(text('metadata', 'pixels'), 'none')).toMatch(/digits/);
    expect(wrongFeedback(text('scale', 'eight'), '640')).toMatch(/divide/);
    expect(wrongFeedback(text('bus', 'most'), '3:50 PM')).toMatch(/Leo's 15:45s/);
  });

  it("accepts the answer key's typed answers", () => {
    for (const s of lab.steps)
      for (const [id, answer] of Object.entries(key[s.id]?.text ?? {})) {
        const q = text(s.id, id);
        if (q.expect) expect(q.expect.test(answer), `${s.id}/${id}`).toBe(true);
        else expect(answer.split(/\s+/).length, `${s.id}/${id}`).toBeGreaterThanOrEqual(q.minWords ?? 0);
      }
  });

  it('asks for a real explanation in the review', () => {
    const q5 = text('review', 'q5');
    expect(q5.expect).toBeUndefined();
    expect(q5.minWords).toBeGreaterThanOrEqual(40);
    expect(choice('review', 'q1').options).toHaveLength(4);
  });
});

describe('data-info: saving and resuming', () => {
  it('carries the cleaning into the flag step, and keeps it after a reload', () => {
    const s = new LabSession(lab, fresh());
    playStep(s, key.raw);
    s.goTo(1);
    playStep(s, key.clean);
    expect(s.missing()).toEqual([]);
    s.goTo(2);
    expect(s.demoState<SurveyState>(s.demoSpec('survey')!).to).toMatchObject({ APCSP: 'AP CSP', art: 'Art' });
    s.demo('survey', { clean: 'lunch', to: 'invalid' });
    const again = new LabSession(lab, JSON.parse(JSON.stringify(s.progress)) as LabProgress);
    expect(again.replayWarning).toBe('');
    expect(again.step.id).toBe('flag');
    expect(again.demoState<SurveyState>(again.demoSpec('survey')!).to).toMatchObject({ lunch: 'invalid', bio: 'Biology' });
    again.demo('survey', { clean: 'asdfgh', to: 'invalid' });
    expect(again.goalDone('flag', 'flagged')).toBe(false);
    again.demo('survey', { clean: '', to: 'incomplete' });
    expect(again.goalDone('flag', 'flagged')).toBe(true);
  });

  it('builds a full report, and the optional extra challenge earns no points', () => {
    const s = new LabSession(lab, fresh());
    const submitAt = lab.steps.findIndex((x) => x.kind === 'submit');
    for (let i = 0; i < submitAt; i++) {
      playStep(s, key[s.step.id]);
      s.goTo(i + 1);
    }
    const who = { id: 'x', name: 'Test Student', period: '', createdAt: 0 };
    const skipped = buildReport(lab, s.progress, who, 'submitted');
    expect(skipped.score.auto).toBe(skipped.score.autoMax);
    for (const x of [...skipped.goals, ...skipped.questions]) expect(!!x.extra, x.id).toBe(x.step === 'bus');

    for (let i = submitAt; i < lab.steps.length; i++) {
      playStep(s, key[s.step.id]);
      if (i < lab.steps.length - 1) s.goTo(i + 1);
    }
    const all = buildReport(lab, s.progress, who, 'submitted');
    expect(all.goals.every((g) => g.done)).toBe(true);
    expect(all.score.autoMax).toBe(skipped.score.autoMax);
    expect(all.score.auto).toBe(skipped.score.auto);
    expect(all.questions.find((q) => q.id === 'q5')?.answer).toMatch(/homeroom/i);
  });
});
