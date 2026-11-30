import { COMPUTERS, duration, HOLDS, RATE, SCALE_ORDER, SCALE_SETS, scaleRun } from '../../demos/infoData';
import type { ScaleState } from '../../demos/scale';
import type { ScaleSpec } from '../../demos/types';
import { n } from './pictureParts';
import type { DemoViewProps } from './parts';

/** Split a data set evenly across 1 to 64 computers, and see whether it fits and how long the count takes. */
export function ScaleView({ spec, state: s, send }: DemoViewProps<ScaleSpec, ScaleState>) {
  const set = SCALE_SETS[s.set];
  const r = scaleRun(s.set, s.computers);
  // How full each computer is, out of what it can hold. Past 100% it overflows.
  const full = r.each / HOLDS;
  return (
    <div class="scale">
      <div class="demo-row">
        <span class="demo-label" id={`${spec.id}-set`}>
          Data set
        </span>
        <div class="seg wrap" role="group" aria-labelledby={`${spec.id}-set`}>
          {SCALE_ORDER.map((k) => (
            <button key={k} class={k === s.set ? 'on' : ''} aria-pressed={k === s.set} data-dataset={k} onClick={() => send({ dataset: k })}>
              {SCALE_SETS[k].name}
            </button>
          ))}
        </div>
      </div>
      <div class="demo-row">
        <span class="demo-label" id={`${spec.id}-n`}>
          Computers
        </span>
        <div class="seg" role="group" aria-labelledby={`${spec.id}-n`}>
          {COMPUTERS.map((c) => (
            <button key={c} class={c === s.computers ? 'on' : ''} aria-pressed={c === s.computers} data-computers={c} onClick={() => send({ computers: c })}>
              {c}
            </button>
          ))}
        </div>
      </div>
      <p class="small muted scale-total">
        {set.name}: {n(set.answers)} answers. Each computer counts {n(RATE)} answers a minute and holds at most {n(HOLDS)}.
      </p>
      <div class={`scale-grid n${s.computers}`} role="img" aria-label={`${s.computers} ${s.computers === 1 ? 'computer' : 'computers'}, each ${r.fits ? `${Math.round(full * 100)}% full` : 'overflowing'}`}>
        {Array.from({ length: s.computers }, (_, i) => (
          <span key={i} class={`scale-pc ${r.fits ? '' : 'over'}`}>
            <span class="scale-fill" style={{ height: `${Math.max(4, Math.min(1, full) * 100)}%` }} />
          </span>
        ))}
      </div>
      <div class={`scale-result ${r.fits ? 'good' : 'bad'}`} aria-live="polite">
        {r.fits ? (
          <>
            <p>
              Each computer counts <strong>{n(r.each)}</strong> answers{s.computers > 1 ? ', all at the same time' : ''}.
            </p>
            <p>
              Time to count: <strong>{duration(r.minutes)}</strong>.
            </p>
          </>
        ) : (
          <p>
            <strong>Too big.</strong> Each computer would have to hold {n(r.each)} answers, but one computer holds at most {n(HOLDS)}. Use more computers.
          </p>
        )}
      </div>
    </div>
  );
}
