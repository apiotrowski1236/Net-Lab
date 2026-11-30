import { FLAG_NAME, isFlag, judge, SURVEYS, tally } from '../../demos/infoData';
import { choicesOf, cleanable, cleanTally, progressOf, type SurveyState } from '../../demos/survey';
import type { SurveySpec } from '../../demos/types';
import { Icon } from '../icons';
import { Bars, Typed } from './infoParts';
import { plural, type DemoViewProps } from './parts';

/**
 * A survey's answers as typed. 'raw' lists them with a Count button. 'clean'
 * and 'flag' put a menu beside each different answer and count the answers
 * again as they're cleaned.
 */
export function SurveyView(props: DemoViewProps<SurveySpec, SurveyState>) {
  return props.spec.mode === 'raw' ? <Raw {...props} /> : <Clean {...props} />;
}

function Raw({ spec, state: s, send }: DemoViewProps<SurveySpec, SurveyState>) {
  const sv = SURVEYS[spec.survey];
  const counts = tally(sv.rows);
  return (
    <div class="survey">
      <div class="survey-scroll" tabIndex={0} role="region" aria-label={`The ${sv.rows.length} answers`}>
        <table class="demo-table survey-rows">
          <thead>
            <tr>
              <th>#</th>
              <th>{sv.extra.name}</th>
              <th>{sv.column} (as typed)</th>
            </tr>
          </thead>
          <tbody>
            {sv.rows.map((a, i) => (
              <tr key={i}>
                <td class="muted">{i + 1}</td>
                <td>{sv.extra.values[i]}</td>
                <td>
                  <Typed text={a} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div class="demo-row survey-tools">
        <button class="btn primary survey-count" disabled={s.counted} onClick={() => send({ tally: true })}>
          <Icon name="list" size={15} /> Count the answers
        </button>
        <span class="small muted">{s.counted ? 'Counted exactly as typed.' : 'The computer counts answers that match letter for letter.'}</span>
      </div>
      {s.counted && (
        <Bars
          caption="Answers, counted as typed"
          rows={counts.map((c) => ({ key: c.value, label: <Typed text={c.value} />, value: c.count, text: String(c.count) }))}
          max={counts[0].count}
        />
      )}
    </div>
  );
}

function Clean({ spec, state: s, send }: DemoViewProps<SurveySpec, SurveyState>) {
  const sv = SURVEYS[spec.survey];
  const choices = choicesOf(spec);
  const { counts, invalid, incomplete } = cleanTally(spec.survey, s);
  const p = progressOf(spec, s);
  const flags = spec.mode === 'flag';
  const status =
    p.wrong > 0
      ? `${plural(p.wrong, 'pick')} changed what an answer means. Read the note under it.`
      : p.left > 0
        ? `${plural(p.left, 'answer')} still ${p.left === 1 ? "doesn't" : "don't"} use the standard spelling.`
        : flags && p.flagsLeft > 0
          ? `Every real answer is clean. ${plural(p.flagsLeft, 'answer')} still ${p.flagsLeft === 1 ? 'needs' : 'need'} a flag.`
          : flags
            ? 'Clean: every answer uses one spelling, and the bad ones are flagged.'
            : `Every answer that names ${sv.noun} now uses one spelling.`;
  const done = p.wrong === 0 && p.left === 0 && (!flags || p.flagsLeft === 0);
  return (
    <div class="survey">
      <table class="demo-table survey-clean">
        <thead>
          <tr>
            <th>Answer as typed</th>
            <th class="num">How many</th>
            <th>Clean to</th>
          </tr>
        </thead>
        <tbody>
          {cleanable(spec).map(({ answer, count }) => {
            const to = s.to[answer] ?? '';
            const j = judge(spec.survey, answer, to);
            return [
              <tr key={answer} class={j.wrong ? 'wrong' : to && j.ok ? 'ok' : ''}>
                <td>
                  <Typed text={answer} />
                </td>
                <td class="num">{count}</td>
                <td>
                  <span class="survey-pick">
                    <select data-answer={answer} aria-label={`Clean ${answer === '' ? 'the blank answer' : `"${answer}"`} to`} value={to} onChange={(e) => send({ clean: answer, to: (e.currentTarget as HTMLSelectElement).value })}>
                      {choices.map((c) => (
                        <option key={c} value={c}>
                          {c === '' ? 'Leave as typed' : isFlag(c) ? FLAG_NAME[c] : c}
                        </option>
                      ))}
                    </select>
                    {to && j.ok && (
                      <span class="survey-okmark" aria-label="Cleaned">
                        <Icon name="check" size={14} />
                      </span>
                    )}
                  </span>
                </td>
              </tr>,
              j.wrong && (
                <tr key={`${answer}-note`} class="survey-note">
                  <td colSpan={3}>
                    <Icon name="warn" size={14} /> {j.wrong}
                  </td>
                </tr>
              ),
            ];
          })}
        </tbody>
      </table>
      <p class={`small survey-status ${done ? 'good' : p.wrong ? 'bad' : ''}`} aria-live="polite">
        {status}
      </p>
      <Bars
        caption="Answers, counted after cleaning"
        rows={counts.map((c) => ({ key: c.value, label: sv.names.includes(c.value) ? <strong>{c.value}</strong> : <Typed text={c.value} />, value: c.count, text: String(c.count) }))}
        max={Math.max(...counts.map((c) => c.count))}
      />
      {flags && (
        <p class="small muted survey-left-out">
          Not counted: {invalid} invalid, {incomplete} incomplete.
        </p>
      )}
    </div>
  );
}
