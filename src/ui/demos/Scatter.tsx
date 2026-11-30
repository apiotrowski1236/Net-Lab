import { fitLine, MEASURE_NAME, patternOf, SUMMER, type Measure } from '../../demos/infoData';
import type { ScatterState } from '../../demos/scatter';
import type { ScatterSpec } from '../../demos/types';
import { Icon } from '../icons';
import type { DemoViewProps } from './parts';

/** Each measure's axis: its range and the ticks to label. */
const AXIS: Record<Measure, { min: number; max: number; ticks: number[] }> = {
  temp: { min: 65, max: 100, ticks: [70, 80, 90, 100] },
  cones: { min: 0, max: 240, ticks: [0, 60, 120, 180, 240] },
  burns: { min: 0, max: 14, ticks: [0, 4, 8, 12] },
};

/** How a pattern reads in a sentence, with the verb that fits each measure. */
const WORDS: Record<Measure, [string, string]> = {
  temp: ['the temperature', 'goes'],
  cones: ['ice cream sales', 'go'],
  burns: ['sunburns', 'go'],
};

const W = 560;
const H = 300;
const L = 56;
const R = 14;
const T = 14;
const B = 46;

/** A scatter plot of the snack-stand summer, one dot per day. */
export function ScatterView({ spec, state: s, send }: DemoViewProps<ScatterSpec, ScatterState>) {
  const days = SUMMER.slice(0, s.days);
  const ax = AXIS[s.x];
  const ay = AXIS[s.y];
  const px = (v: number) => L + ((v - ax.min) / (ax.max - ax.min)) * (W - L - R);
  const py = (v: number) => H - B - ((v - ay.min) / (ay.max - ay.min)) * (H - T - B);
  const fit = fitLine(days.map((d) => [d[s.x], d[s.y]]));
  const pattern = patternOf(fit);
  const [xw, xv] = WORDS[s.x];
  const [yw, yv] = WORDS[s.y];
  const sentence =
    pattern === 'none' ? "These dots don't show a clear pattern." : `As ${xw} ${xv} up, ${yw} ${yv} ${pattern === 'up' ? 'up' : 'down'}.`;
  // The trend line, clipped to the plot.
  const clipY = (v: number) => Math.max(ay.min, Math.min(ay.max, v));
  const lx1 = ax.min;
  const lx2 = ax.max;
  const tagged = s.days <= 10 && s.x === 'temp' && s.y === 'cones';
  const pickers = spec.measures.length > 2;
  return (
    <div class="scatter">
      {spec.days.length > 1 && (
        <div class="demo-row">
          <span class="demo-label" id={`${spec.id}-days`}>
            Days of data
          </span>
          <div class="seg" role="group" aria-labelledby={`${spec.id}-days`}>
            {spec.days.map((d) => (
              <button key={d} class={d === s.days ? 'on' : ''} aria-pressed={d === s.days} data-days={d} onClick={() => send({ days: d })}>
                {d === 3 ? 'First 3 days' : d === SUMMER.length ? `All ${d} days` : `First ${d} days`}
              </button>
            ))}
          </div>
        </div>
      )}
      {pickers && (
        <div class="demo-row scatter-axes">
          {(['x', 'y'] as const).map((a) => (
            <label key={a} class="scatter-axis">
              <span class="demo-label">{a === 'x' ? 'Across (x)' : 'Up (y)'}</span>
              <select data-axis={a} value={s[a]} onChange={(e) => send({ axis: a, to: (e.currentTarget as HTMLSelectElement).value as Measure })}>
                {spec.measures.map((m) => (
                  <option key={m} value={m}>
                    {MEASURE_NAME[m]}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      )}
      <svg class="scatter-plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Scatter plot of ${MEASURE_NAME[s.y]} against ${MEASURE_NAME[s.x]} for ${s.days} days. ${sentence}`}>
        {ax.ticks.map((t) => (
          <g key={`x${t}`}>
            <line class="scatter-grid" x1={px(t)} x2={px(t)} y1={T} y2={H - B} />
            <text class="scatter-tick" x={px(t)} y={H - B + 18} text-anchor="middle">
              {t}
            </text>
          </g>
        ))}
        {ay.ticks.map((t) => (
          <g key={`y${t}`}>
            <line class="scatter-grid" x1={L} x2={W - R} y1={py(t)} y2={py(t)} />
            <text class="scatter-tick" x={L - 8} y={py(t) + 4} text-anchor="end">
              {t}
            </text>
          </g>
        ))}
        <line class="scatter-axisline" x1={L} x2={W - R} y1={H - B} y2={H - B} />
        <line class="scatter-axisline" x1={L} x2={L} y1={T} y2={H - B} />
        <text class="scatter-title" x={(L + W - R) / 2} y={H - 6} text-anchor="middle">
          {MEASURE_NAME[s.x]}
        </text>
        <text class="scatter-title" transform={`translate(14 ${(T + H - B) / 2}) rotate(-90)`} text-anchor="middle">
          {MEASURE_NAME[s.y]}
        </text>
        {s.line && (
          <line class={`scatter-trend ${pattern}`} x1={px(lx1)} y1={py(clipY(fit.intercept + fit.slope * lx1))} x2={px(lx2)} y2={py(clipY(fit.intercept + fit.slope * lx2))} />
        )}
        {days.map((d) => (
          <circle key={d.day} class={`scatter-dot ${tagged && d.note ? 'noted' : ''}`} cx={px(d[s.x])} cy={py(d[s.y])} r={s.days <= 10 ? 6 : 4.5}>
            <title>
              Day {d.day}: {d.temp}°F, {d.cones} cones, {d.burns} sunburns{d.note ? `. ${d.note}` : ''}
            </title>
          </circle>
        ))}
        {tagged &&
          days
            .filter((d) => d.note)
            .map((d) => (
              <text key={`n${d.day}`} class="scatter-note" x={px(d[s.x]) + 10} y={py(d[s.y]) - 8}>
                Day {d.day}: {d.day === 1 ? 'storm' : 'swim meet'}
              </text>
            ))}
      </svg>
      <div class="scatter-foot">
        <p class={`scatter-pattern ${pattern}`} aria-live="polite">
          <strong>Pattern:</strong> {sentence}
        </p>
        {spec.line && (
          <button class={`btn small scatter-line ${s.line ? 'on' : ''}`} aria-pressed={s.line} onClick={() => send({ line: !s.line })}>
            <Icon name="eye" size={14} /> {s.line ? 'Hide trend line' : 'Show trend line'}
          </button>
        )}
      </div>
    </div>
  );
}
