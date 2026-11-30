import type { ComponentChildren } from 'preact';
import { BLANK } from '../../demos/infoData';

/** An answer exactly as someone typed it, so spaces and capitals show. A blank answer reads "(blank)". */
export function Typed({ text }: { text: string }) {
  return text === '' ? <span class="typed blank">{BLANK}</span> : <span class="typed">{text}</span>;
}

export interface BarRow {
  key: string;
  label: ComponentChildren;
  value: number;
  /** What's printed after the bar: "8", "40%". */
  text: string;
}

/** A labeled bar chart, one row per value, longest bar = `max`. */
export function Bars({ caption, rows, max, highlight }: { caption: string; rows: BarRow[]; max: number; highlight?: string }) {
  return (
    <figure class="bars">
      <figcaption>{caption}</figcaption>
      <div class="bars-grid" role="list">
        {rows.map((r) => (
          <div key={r.key} class={`bars-row ${highlight === r.key ? 'hi' : ''}`} role="listitem">
            <span class="bars-label">{r.label}</span>
            <span class="bars-track" aria-hidden="true">
              <span class="bars-fill" style={{ width: `${max ? (r.value / max) * 100 : 0}%` }} />
            </span>
            <span class="bars-value">{r.text}</span>
          </div>
        ))}
      </div>
    </figure>
  );
}
