import { useEffect, useState } from 'preact/hooks';
import {
  builderRun,
  canFinish,
  changeText,
  codeLines,
  LOOP_OPS,
  STUCK_AFTER,
  testText,
  traceOf,
  waitsForGuess,
  type CodeLine,
  type LoopBuilderState,
  type LoopPart,
  type LoopTraceState,
  type TraceMove,
} from '../../demos/loops';
import type { LoopBuilderSpec, LoopOp, LoopProgram, LoopTraceSpec } from '../../demos/types';
import { Icon } from '../icons';
import { plural, type DemoViewProps } from './parts';

/**
 * The loop demos of js-loop-basics. Each part of a loop has one color
 * everywhere it shows: start (green), condition (cyan), body (indigo),
 * update (amber), after the loop (gray). The model is src/demos/loops.ts.
 */

const PART_NAME: Record<LoopPart, string> = { init: 'start', test: 'condition', body: 'body', update: 'update', after: 'after the loop' };

/** The color key under the code. */
function Legend({ parts }: { parts: LoopPart[] }) {
  return (
    <ul class="lp-legend" aria-label="Colors">
      {parts.map((p) => (
        <li key={p} class={`lp-key lp-${p}`}>
          <span class="lp-dot" aria-hidden="true" />
          {PART_NAME[p]}
        </li>
      ))}
    </ul>
  );
}

/** Code with each loop part in its color. `now` lights the part that just ran; `next` outlines the part that runs next. */
function Code({ lines, now, next, small = false, label }: { lines: CodeLine[]; now?: LoopPart; next?: LoopPart; small?: boolean; label: string }) {
  return (
    <pre class={`lp-code ${small ? 'small' : ''}`} aria-label={label}>
      {lines.map((line, k) => (
        <div key={k} class="lp-line">
          {line.map((seg, j) =>
            seg.part ? (
              <span key={j} class={`lp-p lp-${seg.part} ${seg.part === now ? 'on' : ''} ${seg.part === next && seg.part !== now ? 'next' : ''}`}>
                {seg.text}
              </span>
            ) : (
              <span key={j}>{seg.text}</span>
            ),
          )}
        </div>
      ))}
    </pre>
  );
}

// --- number line -------------------------------------------------------------

const NL_W = 640;
const NL_PAD = 26;
const AXIS = 66;

interface LineProps {
  from: number;
  to: number;
  v: string;
  op: LoopOp;
  end: number;
  /** Values the variable took, in order. An arc joins each to the next. */
  path: number[];
  /** Values printed: a filled dot each. */
  dots: number[];
  /** Where the variable is now: a pin above the line. */
  pin?: number;
  /** The value whose check was false: an X. */
  stop?: number;
  /** The loop never ends, going this way. */
  forever?: 1 | -1;
}

/**
 * A number line with the condition drawn on it: green where the condition is
 * true, red where it's false. Arcs show each update, dots show what printed.
 */
function NumberLine({ from, to, v, op, end, path, dots, pin, stop, forever }: LineProps) {
  const span = to - from || 1;
  const x = (n: number) => NL_PAD + ((n - from) / span) * (NL_W - 2 * NL_PAD);
  const inside = (n: number) => n >= from && n <= to;
  const every = span <= 24 ? 1 : 5;
  const ticks: number[] = [];
  for (let n = Math.ceil(from / every) * every; n <= to; n += every) ticks.push(n);
  // The condition's edge sits at `end`. < and > leave `end` out (an open circle), <= and >= keep it.
  const up = op === '<' || op === '<=';
  const edge = Math.max(NL_PAD - 8, Math.min(NL_W - NL_PAD + 8, x(end)));
  const left = NL_PAD - 8;
  const right = NL_W - NL_PAD + 8;
  const trueBand = up ? [left, edge] : [edge, right];
  const falseBand = up ? [edge, right] : [left, edge];
  const keeps = op === '<=' || op === '>=';
  const arcs: preact.JSX.Element[] = [];
  for (let k = 1; k < path.length; k++) {
    const a = path[k - 1];
    const b = path[k];
    if (!inside(a) || !inside(b) || a === b) continue;
    const x1 = x(a);
    const x2 = x(b);
    const h = Math.min(30, 10 + Math.abs(x2 - x1) / 4);
    arcs.push(<path key={k} class="nl-hop" d={`M${x1} ${AXIS - 4} Q${(x1 + x2) / 2} ${AXIS - 4 - h * 2} ${x2} ${AXIS - 4}`} marker-end="url(#nl-arrow)" />);
  }
  const said = `${v} ${op} ${end} is true on the green part of the line.`;
  return (
    <svg class="nl" viewBox={`0 0 ${NL_W} 116`} role="img" aria-label={`Number line from ${from} to ${to}. ${said}${dots.length ? ` Printed: ${dots.join(', ')}.` : ''}`}>
      <defs>
        <marker id="nl-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" class="nl-arrowhead" />
        </marker>
      </defs>
      <rect class="nl-band true" x={trueBand[0]} y={AXIS - 5} width={Math.max(0, trueBand[1] - trueBand[0])} height={10} rx={5} />
      <rect class="nl-band false" x={falseBand[0]} y={AXIS - 5} width={Math.max(0, falseBand[1] - falseBand[0])} height={10} rx={5} />
      {inside(end) && <circle class={`nl-edge ${keeps ? 'kept' : ''}`} cx={x(end)} cy={AXIS} r={6} />}
      {ticks.map((n) => (
        <g key={n}>
          <line class="nl-tick" x1={x(n)} x2={x(n)} y1={AXIS + 7} y2={AXIS + 12} />
          <text class="nl-num" x={x(n)} y={AXIS + 26}>
            {n}
          </text>
        </g>
      ))}
      <text class="nl-zone true" x={(trueBand[0] + trueBand[1]) / 2} y={AXIS + 40}>
        {trueBand[1] - trueBand[0] > 70 ? `${v} ${op} ${end} is true` : 'true'}
      </text>
      <text class="nl-zone false" x={(falseBand[0] + falseBand[1]) / 2} y={AXIS + 40}>
        {falseBand[1] - falseBand[0] > 70 ? 'false' : ''}
      </text>
      {arcs}
      {dots.filter(inside).map((n, k) => (
        <circle key={`d${k}`} class="nl-dot" cx={x(n)} cy={AXIS} r={5} />
      ))}
      {stop !== undefined && inside(stop) && (
        <g class="nl-stop" transform={`translate(${x(stop)} ${AXIS})`}>
          <path d="M-6 -6 L6 6 M6 -6 L-6 6" />
        </g>
      )}
      {stop !== undefined && !inside(stop) && (
        <text class="nl-off" x={stop > to ? NL_W - 4 : 4} y={14} text-anchor={stop > to ? 'end' : 'start'}>
          stops at {stop}
        </text>
      )}
      {forever && (
        <text class="nl-off forever" x={forever > 0 ? NL_W - 4 : 4} y={14} text-anchor={forever > 0 ? 'end' : 'start'}>
          {forever > 0 ? 'keeps going forever →' : '← keeps going forever'}
        </text>
      )}
      {pin !== undefined && inside(pin) && (
        <g class="nl-pin" style={{ transform: `translateX(${x(pin)}px)` }}>
          <rect x={-34} y={2} width={68} height={22} rx={6} />
          <text x={0} y={17}>
            {v} = {pin}
          </text>
          <path d="M-5 24 L0 31 L5 24 z" />
        </g>
      )}
    </svg>
  );
}

// --- flowchart ---------------------------------------------------------------

type Edge = 'init' | 'true' | 'body' | 'back' | 'false';

/** The edge the loop just traveled to reach `now` from `before`. */
function edgeInto(before: TraceMove | undefined, now: TraceMove | undefined): Edge | undefined {
  if (!before || !now) return undefined;
  if (now.part === 'test') return before.part === 'init' ? 'init' : 'back';
  if (now.part === 'body') return 'true';
  if (now.part === 'update') return 'body';
  if (now.part === 'after') return 'false';
  return undefined;
}

/**
 * The loop as a flowchart: start, the condition diamond, the body, the update,
 * and the arrow back up to the condition. False leaves to the code after the loop.
 */
function Flowchart({ p, now, edge }: { p: LoopProgram; now?: TraceMove; edge?: Edge }) {
  const on = (part: LoopPart) => (now?.part === part || (part === 'test' && now?.part === 'stuck') ? 'on' : '');
  const lit = (e: Edge) => (edge === e ? 'on' : '');
  const hasUpdate = !!p.by;
  // Without an update the body loops straight back.
  const backFrom = hasUpdate ? 216 : 164;
  const backX = hasUpdate ? 70 : 46;
  const showing = now && (now.part === 'test' || now.part === 'stuck');
  const testLabel = showing ? `${now.value} ${p.op} ${p.end}` : testText(p);
  return (
    <svg class="fc" viewBox="0 0 340 292" role="img" aria-label={`Flowchart: start, then the condition ${testText(p)}. True runs the body${hasUpdate ? ' and the update' : ''}, then goes back to the condition. False goes to the code after the loop.`}>
      <defs>
        <marker id="fc-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" class="fc-arrowhead" />
        </marker>
      </defs>
      {/* edges first, so the boxes sit on top */}
      <path class={`fc-edge ${lit('init')}`} d="M170 40 V60" marker-end="url(#fc-arrow)" />
      <path class={`fc-edge ${lit('true')}`} d="M170 122 V146" marker-end="url(#fc-arrow)" />
      {hasUpdate && <path class={`fc-edge ${lit('body')}`} d="M170 180 V198" marker-end="url(#fc-arrow)" />}
      <path class={`fc-edge ${lit('back')}`} d={`M${backX} ${backFrom} H20 V92 H73`} marker-end="url(#fc-arrow)" />
      <path class={`fc-edge ${lit('false')}`} d="M265 92 H318 V268 H272" marker-end="url(#fc-arrow)" />
      <text class="fc-tag" x={178} y={138}>
        true
      </text>
      <text class="fc-tag" x={286} y={84}>
        false
      </text>
      <text class="fc-tag" x={14} y={160} transform="rotate(-90 14 160)" text-anchor="middle">
        back to the condition
      </text>

      <g class={`fc-node lp-init ${on('init')}`}>
        <rect x={70} y={8} width={200} height={32} rx={8} />
        <text x={170} y={29}>{`let ${p.v} = ${p.start}`}</text>
      </g>
      <g class={`fc-node lp-test ${on('test')}`}>
        <path d="M75 92 L170 62 L265 92 L170 122 Z" />
        <text x={170} y={97}>
          {testLabel}
        </text>
      </g>
      {showing && (
        <text class={`fc-result ${now.result ? 'yes' : 'no'}`} x={170} y={58} text-anchor="middle">
          {now.result ? 'true' : 'false'}
        </text>
      )}
      <g class={`fc-node lp-body ${on('body')}`}>
        <rect x={46} y={148} width={248} height={32} rx={8} />
        <text x={170} y={169}>
          {p.label ? `console.log("${p.label}" + ${p.v})` : `console.log(${p.v})`}
        </text>
      </g>
      {hasUpdate && (
        <g class={`fc-node lp-update ${on('update')}`}>
          <rect x={70} y={200} width={200} height={32} rx={8} />
          <text x={170} y={221}>{changeText(p.v, p.by, p.short)}</text>
        </g>
      )}
      <g class={`fc-node lp-after ${on('after')}`}>
        <rect x={70} y={252} width={200} height={32} rx={8} />
        <text x={170} y={273}>{p.after ? `console.log("${p.after}")` : 'after the loop'}</text>
      </g>
    </svg>
  );
}

// --- loop-trace --------------------------------------------------------------

const Mono = ({ children }: { children: preact.ComponentChildren }) => <code>{children}</code>;

/** What the move that just ran did, in a sentence or two. */
function Caption({ p, m, said }: { p: LoopProgram; m?: TraceMove; said?: boolean }) {
  if (!m) return <>Press <strong>Next</strong> to run the first part of the program.</>;
  const v = <Mono>{p.v}</Mono>;
  switch (m.part) {
    case 'init':
      return (
        <>
          <strong>Start:</strong> <Mono>{`let ${p.v} = ${p.start}`}</Mono> makes the variable {v} and sets it to {p.start}. This part runs only once.
        </>
      );
    case 'test': {
      const guess =
        said === undefined ? null : said === m.result ? (
          <strong class="lp-right">You said {String(said)}. Right! </strong>
        ) : (
          <strong class="lp-wrong">You said {String(said)}, but it is {String(m.result)}. </strong>
        );
      return (
        <>
          {guess}
          <strong>Condition:</strong> is <Mono>{testText(p)}</Mono>? {v} is {m.value}, and <Mono>{`${m.value} ${p.op} ${p.end}`}</Mono> is <strong>{String(m.result)}</strong>,{' '}
          {m.result ? 'so the body runs.' : <>so the loop ends. The computer jumps past the closing <Mono>{'}'}</Mono>.</>}
        </>
      );
    }
    case 'body':
      return (
        <>
          <strong>Body, pass {m.pass}:</strong> prints <Mono>{m.out}</Mono>.
        </>
      );
    case 'update':
      return (
        <>
          <strong>Update:</strong> {v} goes from {m.prev} to {m.value}. Next, the loop goes back up to the condition.
        </>
      );
    case 'after':
      return p.after ? (
        <>
          <strong>After the loop:</strong> this line runs once, after the loop ends, and prints <Mono>{p.after}</Mono>. The program is done.
        </>
      ) : (
        <>The loop is over, and so is the program.</>
      );
    case 'stuck':
      return (
        <>
          <strong>This loop never ends.</strong> Nothing in the body changes {v}, so it stays {m.value}, and <Mono>{testText(p)}</Mono> is true every time. A real browser tab would freeze. This demo stopped it after {STUCK_AFTER} passes.
        </>
      );
  }
}

const PLAY_MS = 900;

export function LoopTraceView({ spec, state: s, send }: DemoViewProps<LoopTraceSpec, LoopTraceState>) {
  const p = spec.loop;
  const moves = traceOf(p);
  const shown = moves.slice(0, s.pos);
  const now = shown[shown.length - 1];
  const before = shown[shown.length - 2];
  const next = moves[s.pos];
  const done = s.pos >= moves.length;
  const asking = waitsForGuess(spec, s);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    if (done || asking) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => send({ advance: 1 }), PLAY_MS);
    return () => clearTimeout(t);
  }, [playing, s.pos, done, asking]);
  // Start over puts pos back to 0 without remounting, so stop playing too.
  useEffect(() => {
    if (s.pos === 0) setPlaying(false);
  }, [s.pos]);

  // The guess for the check that just ran, if it was a guessed check.
  const testsShown = shown.filter((m) => m.part === 'test').length;
  const said = spec.predict && now?.part === 'test' ? s.said[testsShown - 1] : undefined;
  const printedLines = shown.filter((m) => m.out !== undefined).map((m) => m.out!);
  const started = !!now;
  // Every value the variable has had, in order: the start, then one per update.
  const path = started ? [p.start, ...shown.filter((m) => m.part === 'update').map((m) => m.value)] : [];
  const dots = shown.filter((m) => m.part === 'body').map((m) => m.value);
  const stop = shown.find((m) => m.part === 'test' && !m.result)?.value;
  const nextPart = next && next.part !== 'stuck' ? next.part : undefined;
  const parts: LoopPart[] = p.by ? ['init', 'test', 'body', 'update'] : ['init', 'test', 'body'];
  if (p.after) parts.push('after');
  const other = p.style === 'for' ? 'while' : 'for';

  return (
    <div class="lp-trace">
      <div class="lp-top">
        <div class="lp-left">
          <Code lines={codeLines(p)} now={now?.part === 'stuck' ? 'test' : (now?.part as LoopPart | undefined)} next={nextPart} label="The program" />
          {spec.twin && (
            <>
              <p class="lp-twin-head">The same loop, written with {other}:</p>
              <Code lines={codeLines({ ...p, after: undefined }, other)} now={now?.part === 'stuck' ? 'test' : (now?.part as LoopPart | undefined)} next={nextPart} small label={`The same loop written with ${other}`} />
            </>
          )}
          <Legend parts={parts} />
        </div>
        <Flowchart p={p} now={now} edge={edgeInto(before, now)} />
      </div>

      <NumberLine from={spec.line.from} to={spec.line.to} v={p.v} op={p.op} end={p.end} path={path} dots={dots} pin={started ? now.value : undefined} stop={stop} />

      <div class="lp-bottom">
        <div class="lp-state">
          <div class={`lp-var ${started ? '' : 'empty'}`} aria-label={started ? `${p.v} is ${now.value}` : `${p.v} does not exist yet`}>
            <span class="lp-var-name">{p.v}</span>
            <span class="lp-var-value" key={started ? `${now.value}-${s.pos}` : 'none'}>
              {started ? now.value : '?'}
            </span>
          </div>
          <dl class="lp-counts">
            <div>
              <dt>Passes</dt>
              <dd>{now?.pass ?? 0}</dd>
            </div>
            <div>
              <dt>Checks</dt>
              <dd>{now?.checks ?? 0}</dd>
            </div>
          </dl>
        </div>
        <div class="lp-out" aria-label="Output">
          <span class="lp-out-head">Output</span>
          {printedLines.length ? (
            <ol>
              {printedLines.map((t, k) => (
                <li key={k} class={k === printedLines.length - 1 && now?.out !== undefined ? 'new' : ''}>
                  {t}
                </li>
              ))}
            </ol>
          ) : (
            <p class="muted small">Nothing printed yet.</p>
          )}
        </div>
      </div>

      <p class={`lp-caption ${now?.part === 'stuck' ? 'bad' : ''}`} aria-live="polite">
        <Caption p={p} m={now} said={said} />
      </p>

      {asking ? (
        <div class="lp-guess" role="group" aria-label="Predict the condition">
          <span>
            {p.v} is {now?.value}. Will <code>{testText(p)}</code> be true or false?
          </span>
          <div class="row gap-sm">
            <button class="btn" data-predict="true" onClick={() => send({ predict: true })}>
              True
            </button>
            <button class="btn" data-predict="false" onClick={() => send({ predict: false })}>
              False
            </button>
          </div>
        </div>
      ) : (
        <div class="walk-controls">
          <div class="row gap-sm">
            <button class="btn primary lp-next" disabled={done || playing} onClick={() => send({ advance: 1 })}>
              <Icon name="chevronRight" size={14} /> Next
            </button>
            {!spec.predict && (
              <button class="btn lp-play" disabled={done} onClick={() => setPlaying(!playing)} aria-pressed={playing}>
                <Icon name={playing ? 'pause' : 'play'} size={14} /> {playing ? 'Pause' : 'Play'}
              </button>
            )}
            {canFinish(spec, s) && !done && (
              <button
                class="btn ghost lp-skip"
                onClick={() => {
                  setPlaying(false);
                  send({ finish: true });
                }}
              >
                Skip to the end
              </button>
            )}
          </div>
          <span class="pill info">
            Move {s.pos} of {moves.length}
          </span>
        </div>
      )}
    </div>
  );
}

// --- loop-builder ------------------------------------------------------------

function Stepper({ part, value, min, max, send, label }: { part: 'start' | 'end'; value: number; min: number; max: number; send: DemoViewProps<unknown, unknown>['send']; label: string }) {
  return (
    <span class="lp-stepper" role="group" aria-label={label}>
      <button class="btn small" data-loop-set={part} data-dir="-1" disabled={value <= min} aria-label={`${label}: one less`} onClick={() => send({ loopSet: part, to: value - 1 })}>
        −
      </button>
      <span class="lp-stepper-value" data-loop-value={part} aria-live="polite">
        {value}
      </span>
      <button class="btn small" data-loop-set={part} data-dir="1" disabled={value >= max} aria-label={`${label}: one more`} onClick={() => send({ loopSet: part, to: value + 1 })}>
        +
      </button>
    </span>
  );
}

export function LoopBuilderView({ spec, state: s, send }: DemoViewProps<LoopBuilderSpec, LoopBuilderState>) {
  const v = spec.v ?? 'i';
  const p: LoopProgram = { style: 'for', v, start: s.start, op: s.op, end: s.end, by: s.by, short: true };
  const r = builderRun(s);
  const { from, to } = spec.line;
  const path = r.forever ? r.values : r.stop !== undefined ? [...r.values, r.stop] : r.values;
  const id = (k: string) => `${spec.id}-${k}`;
  let result: preact.ComponentChildren;
  if (r.forever)
    result = (
      <p class="lp-result bad">
        <strong>This loop never ends.</strong> <code>{v}</code> keeps going {s.by > 0 ? 'up' : 'down'}, so <code>{testText(p)}</code> stays true forever.
      </p>
    );
  else if (!r.values.length)
    result = (
      <p class="lp-result warn">
        <strong>The body never runs.</strong> <code>{v}</code> starts at {s.start}, and <code>{`${s.start} ${s.op} ${s.end}`}</code> is false, so the loop ends before the first pass. It prints nothing.
      </p>
    );
  else
    result = (
      <p class="lp-result good">
        Prints {plural(r.values.length, 'number')}: <strong class="lp-values">{r.values.join(' ')}</strong>. Then <code>{v}</code> is {r.stop}, and <code>{`${r.stop} ${s.op} ${s.end}`}</code> is false, so it stops.
      </p>
    );
  return (
    <div class="lp-builder">
      <Code lines={codeLines(p)} label="The loop" />
      <div class="lp-dials">
        <div class="lp-dial lp-init">
          <span class="lp-dial-name" id={id('start')}>
            <span class="lp-dot" aria-hidden="true" /> Start: <code>{`let ${v} =`}</code>
          </span>
          <Stepper part="start" value={s.start} min={from} max={to} send={send} label="Start" />
        </div>
        <div class="lp-dial lp-test">
          <span class="lp-dial-name" id={id('op')}>
            <span class="lp-dot" aria-hidden="true" /> Condition: keep going while <code>{v}</code>
          </span>
          <div class="seg" role="group" aria-labelledby={id('op')}>
            {LOOP_OPS.map((op) => (
              <button key={op} class={op === s.op ? 'on' : ''} aria-pressed={op === s.op} data-loop-op={op} onClick={() => send({ loopOp: op })}>
                <code>{op}</code>
              </button>
            ))}
          </div>
          <Stepper part="end" value={s.end} min={from} max={to} send={send} label="Condition number" />
        </div>
        <div class="lp-dial lp-update">
          <span class="lp-dial-name" id={id('by')}>
            <span class="lp-dot" aria-hidden="true" /> Update after each pass:
          </span>
          <div class="seg wrap" role="group" aria-labelledby={id('by')}>
            {spec.bys.map((by) => (
              <button key={by} class={by === s.by ? 'on' : ''} aria-pressed={by === s.by} data-loop-by={by} onClick={() => send({ loopBy: by })}>
                <code>{changeText(v, by, true)}</code>
              </button>
            ))}
          </div>
        </div>
      </div>
      <NumberLine from={from} to={to} v={v} op={s.op} end={s.end} path={path} dots={r.values} stop={r.stop} forever={r.forever ? (s.by > 0 ? 1 : -1) : undefined} />
      <div aria-live="polite">{result}</div>
      <div class="lp-targets">
        <span class="demo-label">Make the loop print each of these:</span>
        <ul>
          {spec.targets.map((t, k) => {
            const got = s.found.includes(k);
            return (
              <li key={k} class={got ? 'got' : ''} data-target={k}>
                <span class="lp-target-mark" aria-hidden="true">
                  {got ? <Icon name="check" size={14} /> : null}
                </span>
                <span class="lp-target-values">{t.values.join(' ')}</span>
                <span class="visually-hidden">{got ? ' (done)' : ' (not yet)'}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
