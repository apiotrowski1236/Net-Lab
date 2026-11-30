import { SOURCES } from '../../demos/infoData';
import { conclusion, type SourcesState } from '../../demos/sources';
import type { SourcesSpec } from '../../demos/types';
import { Icon } from '../icons';
import type { DemoViewProps } from './parts';

/** Three sources about the Spring Concert, each turned on or off, and what the ones in use can tell. */
export function SourcesView({ state: s, send }: DemoViewProps<SourcesSpec, SourcesState>) {
  const c = conclusion(s.on);
  return (
    <div class="sources">
      <div class="sources-grid">
        {SOURCES.map((src) => {
          const on = s.on.includes(src.id);
          return (
            <section key={src.id} class={`src-card ${on ? 'on' : ''}`} aria-label={src.name}>
              <h4>{src.name}</h4>
              <p class="small muted">{src.holds}</p>
              <table class="demo-table kv src-table">
                <tbody>
                  {src.rows.map(([k, v]) => (
                    <tr key={k}>
                      <th>{k}</th>
                      <td>{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button class={`btn small src-use ${on ? 'on' : ''}`} aria-pressed={on} data-source={src.id} onClick={() => send({ source: src.id, on: !on })}>
                {on ? <Icon name="check" size={14} /> : null} {on ? 'Using this source' : 'Use this source'}
              </button>
            </section>
          );
        })}
      </div>
      <div class={`src-result ${c.estimate ? 'good' : ''}`} aria-live="polite">
        <span class="demo-label">What the council can conclude</span>
        {c.lines.map((l) => (
          <p key={l}>{l}</p>
        ))}
        {c.estimate !== undefined && (
          <p class="src-estimate">
            Plan for about <strong>{c.estimate} people</strong>.
          </p>
        )}
      </div>
    </div>
  );
}
