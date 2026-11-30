import type { BiasState } from '../../demos/bias';
import { BIAS_CLASSES, BIAS_COUNTS, BIAS_SIZES, biasTop, PLACE_NAME, PLACES } from '../../demos/infoData';
import type { BiasSpec } from '../../demos/types';
import { Bars } from './infoParts';
import { n } from './pictureParts';
import type { DemoViewProps } from './parts';

/** The favorite-class survey posted in three places, with 24, 240, or 2,400 answers. */
export function BiasView({ spec, state: s, send }: DemoViewProps<BiasSpec, BiasState>) {
  const counts = BIAS_COUNTS[s.where][s.size];
  const top = biasTop(s.where, s.size);
  const pct = (c: number) => Math.round((c / s.size) * 100);
  return (
    <div class="bias">
      <div class="demo-row">
        <span class="demo-label" id={`${spec.id}-where`}>
          Where it was posted
        </span>
        <div class="seg wrap" role="group" aria-labelledby={`${spec.id}-where`}>
          {PLACES.map((p) => (
            <button key={p} class={p === s.where ? 'on' : ''} aria-pressed={p === s.where} data-where={p} onClick={() => send({ where: p })}>
              {PLACE_NAME[p]}
            </button>
          ))}
        </div>
      </div>
      <div class="demo-row">
        <span class="demo-label" id={`${spec.id}-size`}>
          Answers collected
        </span>
        <div class="seg" role="group" aria-labelledby={`${spec.id}-size`}>
          {BIAS_SIZES.map((z) => (
            <button key={z} class={z === s.size ? 'on' : ''} aria-pressed={z === s.size} data-size={z} onClick={() => send({ size: z })}>
              {n(z)}
            </button>
          ))}
        </div>
      </div>
      <Bars
        caption={`${PLACE_NAME[s.where]}, ${n(s.size)} answers`}
        rows={BIAS_CLASSES.map((c, i) => ({ key: c, label: c, value: counts[i], text: `${pct(counts[i])}%` }))}
        max={s.size * 0.6}
        highlight={top.name}
      />
      <p class="bias-top" aria-live="polite">
        Most answers: <strong>{top.name}</strong>, with {top.share}%.
      </p>
    </div>
  );
}
