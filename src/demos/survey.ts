import { answersOf, isFlag, judge, SURVEYS, tally, type SurveyId } from './infoData';
import type { DemoFacts, DemoModel, SurveySpec } from './types';

export interface SurveyState {
  /** The Count button was pressed ('raw'). */
  counted: boolean;
  /** What each answer was cleaned to: a standard name or a flag. Missing means left as typed. */
  to: Record<string, string>;
}

/** The different answers a mode lists for cleaning: every one but the blank, and the blank too once flags are offered. */
export function cleanable(spec: SurveySpec): { answer: string; count: number }[] {
  if (spec.mode === 'raw') return [];
  return answersOf(spec.survey).filter((a) => spec.mode === 'flag' || a.answer !== '');
}

/** What a mode's menus offer: '' (leave as typed), the standard names, and in 'flag' the two flags. */
export function choicesOf(spec: SurveySpec): string[] {
  if (spec.mode === 'raw') return [];
  const names = SURVEYS[spec.survey].names;
  return ['', ...names, ...(spec.mode === 'flag' ? ['invalid', 'incomplete'] : [])];
}

/** Each row's answer after cleaning. */
export const cleanedRows = (id: SurveyId, s: SurveyState) => SURVEYS[id].rows.map((a) => s.to[a] || a);

/** The count after cleaning, flagged answers left out. */
export function cleanTally(id: SurveyId, s: SurveyState) {
  const values = cleanedRows(id, s);
  return {
    counts: tally(
      values.filter((v) => !isFlag(v)),
      SURVEYS[id].names,
    ),
    invalid: values.filter((v) => v === 'invalid').length,
    incomplete: values.filter((v) => v === 'incomplete').length,
  };
}

/** How the cleaning stands: answers still to clean to a name, flags still to set, and wrong picks. */
export function progressOf(spec: SurveySpec, s: SurveyState) {
  const sv = SURVEYS[spec.survey];
  let left = 0;
  let flagsLeft = 0;
  let wrong = 0;
  for (const { answer } of answersOf(spec.survey)) {
    const to = s.to[answer] ?? '';
    const j = judge(spec.survey, answer, to);
    if (j.wrong) wrong++;
    if (j.ok) continue;
    if (isFlag(sv.meaning[answer])) flagsLeft++;
    else left++;
  }
  return { left, flagsLeft, wrong };
}

export const surveyModel: DemoModel<SurveySpec, SurveyState> = {
  init: () => ({ counted: false, to: {} }),
  start(spec, earlier) {
    const from = spec.from && (earlier(spec.from.step, spec.from.demo) as SurveyState | undefined);
    return from ? { counted: from.counted, to: { ...from.to } } : { counted: false, to: {} };
  },
  apply(spec, s, input) {
    if ('tally' in input) return spec.mode === 'raw' && !s.counted ? { ...s, counted: true } : s;
    if ('clean' in input) {
      if (!cleanable(spec).some((a) => a.answer === input.clean) || !choicesOf(spec).includes(input.to)) return s;
      const before = s.to[input.clean] ?? '';
      // Cleaning an answer to the way it's already written is the same as leaving it.
      const to = input.to === input.clean ? '' : input.to;
      if (to === before) return s;
      const next = { ...s.to };
      if (to) next[input.clean] = to;
      else delete next[input.clean];
      return { ...s, to: next };
    }
    return s;
  },
  facts(spec, s) {
    const raw = tally(SURVEYS[spec.survey].rows);
    const { counts } = cleanTally(spec.survey, s);
    const p = progressOf(spec, s);
    const f: DemoFacts = {
      counted: s.counted,
      topTyped: raw[0].value,
      top: counts[0]?.value ?? '',
      topCount: counts[0]?.count ?? 0,
      left: p.left,
      flagsLeft: p.flagsLeft,
      wrong: p.wrong,
      uniform: p.left === 0 && p.wrong === 0,
      clean: p.left === 0 && p.wrong === 0 && p.flagsLeft === 0,
    };
    return f;
  },
};
