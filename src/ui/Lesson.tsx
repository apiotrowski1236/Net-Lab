import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { LabSession } from '../runtime/session';
import { goalKey, isLesson, textCorrect, wrongFeedback, type ChoiceQuestion, type QuestionDef, type StepDef, type TextQuestion, type ToolSpec } from '../labs/types';
import type { SimEvent } from '../sim/types';
import type { Sim } from '../sim/sim';
import { targetsFor } from '../sim/malware';
import { pingFailText } from './describe';
import { connOutcomeLines, fwDenyText } from './firewallText';
import { idsOutcomeLines } from './idsText';
import { ExtraChallengeBanner, ExtraChallengeDone } from './ExtraChallenge';
import { Icon } from './icons';
import { inlineMarkdown, renderMarkdown, type MdActions } from './markdown';
import { shuffledOptions } from '../labs/shuffle';
import { hoverDevice } from './NetworkCanvas';
import { hasEndpoint } from '../store/outbox';
import { OverrideDialog } from './Override';
import { debug } from './debug';
import { guideHref } from '../routes';
import { goalLabel, hasHintToggle, withHints } from '../labs/md';
import { hintsOn } from '../store/profile';
import { HintSwitch } from './HintSwitch';
import { Editable } from './copyEdit';

// ---------------------------------------------------------------------------
// Markdown body with device chips
// ---------------------------------------------------------------------------

function Prose({
  src,
  labels,
  onDevice,
  actions,
  onAction,
}: {
  src: string;
  labels: Record<string, string>;
  onDevice: (id: string) => void;
  /** The step's lesson buttons, for [[button:id]] in the body. */
  actions?: MdActions;
  onAction?: (id: string) => void;
}) {
  const html = useMemo(() => renderMarkdown(src, labels, actions), [src, labels, actions]);
  return (
    <div
      class="prose"
      dangerouslySetInnerHTML={{ __html: html }}
      onMouseOver={(e) => {
        const chip = (e.target as HTMLElement).closest?.('.chip') as HTMLElement | null;
        hoverDevice.value = chip?.dataset.device ?? null;
      }}
      onMouseLeave={() => (hoverDevice.value = null)}
      onClick={(e) => {
        const button = (e.target as HTMLElement).closest?.('[data-action]') as HTMLElement | null;
        if (button?.dataset.action) return onAction?.(button.dataset.action);
        const chip = (e.target as HTMLElement).closest?.('.chip') as HTMLElement | null;
        if (chip?.dataset.device) onDevice(chip.dataset.device);
      }}
      onKeyDown={(e) => {
        // A chip takes keyboard focus: Enter or Space opens its device, like a click.
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const chip = (e.target as HTMLElement).closest?.('.chip') as HTMLElement | null;
        if (!chip?.dataset.device) return;
        e.preventDefault();
        onDevice(chip.dataset.device);
      }}
    />
  );
}

/** A line of feedback, with **bold** and `code` drawn the way the step body draws them. */
function Inline({ text }: { text?: string }) {
  return text ? <span dangerouslySetInnerHTML={{ __html: inlineMarkdown(text) }} /> : null;
}

// ---------------------------------------------------------------------------
// Questions
// ---------------------------------------------------------------------------

/** The id of a question's prompt, so its answer box or options are labeled by it. */
const promptId = (step: StepDef, q: QuestionDef) => `q-${step.id}-${q.id}`;

/** The handout's number for a question ("A5"), when it has one. */
function QNum({ q }: { q: QuestionDef }) {
  return q.label ? <span class="qnum">{q.label}</span> : null;
}

function ChoiceCard({ session, step, q, labels, onDevice }: { session: LabSession; step: StepDef; q: ChoiceQuestion; labels: Record<string, string>; onDevice: (id: string) => void }) {
  const lab = session.lab.id;
  const a = session.answer(step.id, q.id);
  const picked = new Set((a?.value ?? '').split(',').filter(Boolean));
  const options = useMemo(() => shuffledOptions(session.lab.id, step.id, q), [session.lab.id, step.id, q]);
  const done = !!a?.correct;
  const wrong = a?.correct === false;
  // Picking a different option clears the old verdict, so students can change
  // their answer at any time (even after it was marked correct).
  const pick = (id: string) => {
    const next = new Set(q.multi ? picked : []);
    if (q.multi && next.has(id)) next.delete(id);
    else next.add(id);
    session.setDraft(step.id, q, [...next].join(','));
  };
  const wrongPicks = q.options.filter((o) => picked.has(o.id) && !o.correct);
  const feedback = !wrong
    ? ''
    : wrongPicks.length
      ? wrongPicks
          .filter((o) => o.feedback)
          .map((o) => (q.multi && wrongPicks.length > 1 ? `"${o.text}": ${o.feedback}` : o.feedback))
          .join(' ')
      : q.options
          .filter((o) => o.correct && !picked.has(o.id) && o.missed)
          .map((o) => o.missed)
          .join(' ') || 'Everything you picked is right, but something is missing. Pick every answer that applies.';
  const fb = useVerdictInView(a?.attempts);
  return (
    <div class={`qcard ${done ? 'correct' : wrong ? 'wrong' : ''}`}>
      <div class={`qprompt ${q.label ? 'numbered' : ''}`} id={promptId(step, q)}>
        <QNum q={q} />
        <Editable lab={lab} value={q.prompt} field="prompt" ids={[step.id, q.id]} what="Question" block>
          <Prose src={q.prompt} labels={labels} onDevice={onDevice} />
        </Editable>
        {q.multi && <div class="muted small">Choose all that apply.</div>}
      </div>
      <div class="options" role={q.multi ? 'group' : 'radiogroup'} aria-labelledby={promptId(step, q)}>
        {options.map((o) => {
          const isPicked = picked.has(o.id);
          // After a wrong check, mark only the picks that are wrong.
          const nope = wrong && isPicked && !o.correct;
          return (
            <button
              key={o.id}
              class={`option ${isPicked ? 'picked' : ''} ${done && isPicked ? 'right' : ''} ${nope ? 'nope' : ''}`}
              role={q.multi ? 'checkbox' : 'radio'}
              aria-checked={isPicked}
              onClick={() => pick(o.id)}
            >
              <span class={`opt-mark ${q.multi ? 'square' : ''}`}>{isPicked ? <Icon name={nope ? 'x' : 'check'} size={14} /> : null}</span>
              {/* `code` and **bold** only, so an option can quote a line of code. */}
              <Editable lab={lab} value={o.text} field="text" ids={[step.id, q.id, o.id]} what="Option">
                <span dangerouslySetInnerHTML={{ __html: inlineMarkdown(o.text) }} />
              </Editable>
            </button>
          );
        })}
      </div>
      {!done && (
        <div class="qactions">
          <button class="btn primary" disabled={picked.size === 0 || wrong} onClick={() => session.check(step.id, q)}>
            Check
          </button>
          {a?.value && a.correct === undefined && (a.attempts ?? 0) > 0 && <span class="muted small">Changed. Check again.</span>}
        </div>
      )}
      {wrong && (
        <div class="qfeedback bad" ref={fb} tabIndex={-1}>
          <Editable lab={lab} value={feedback} field={wrongPicks.length ? 'feedback' : 'missed'} ids={[step.id, q.id, ...(wrongPicks.length === 1 ? [wrongPicks[0].id] : [])]} what="Feedback">
            <Inline text={feedback || (isLesson(session.lab) ? 'Not quite. Read the step again, then pick another answer.' : 'Not quite. Look at the network again, then pick another answer.')} />
          </Editable>
        </div>
      )}
      {done && (
        <div class="qfeedback good" ref={fb} tabIndex={-1}>
          <strong>Correct!</strong>{' '}
          <Editable lab={lab} value={q.explain} field="explain" ids={[step.id, q.id]} what="Explanation">
            <Inline text={q.explain} />
          </Editable>
          <div class="muted small change-note">You can still change your answer.</div>
        </div>
      )}
    </div>
  );
}

/**
 * After a check, bring the verdict into view (it can land below the fold). Not when revisiting a step.
 * A right answer removes the Check button; if it had the focus, the verdict takes it, so a keyboard
 * user isn't sent back to the top of the page.
 */
function useVerdictInView(attempts: number | undefined) {
  const fb = useRef<HTMLDivElement>(null);
  const checks = useRef(attempts);
  useEffect(() => {
    if (attempts === checks.current) return;
    checks.current = attempts;
    const el = fb.current;
    if (!el) return;
    if (!document.activeElement || document.activeElement === document.body) el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [attempts]);
  return fb;
}

function TextCard({ session, step, q, labels, onDevice }: { session: LabSession; step: StepDef; q: TextQuestion; labels: Record<string, string>; onDevice: (id: string) => void }) {
  const lab = session.lab.id;
  const a = session.answer(step.id, q.id);
  const [value, setValue] = useState(a?.value ?? '');
  useEffect(() => setValue(a?.value ?? ''), [step.id, q.id]);
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;
  const auto = !!q.expect;
  const done = auto ? !!a?.correct : words > 0;
  // A check that failed only because it disagreed with another answer goes stale
  // when that answer changes: drop the verdict, so Check works again.
  const stale = auto && a?.correct === false && !!q.verify && textCorrect(q, a.value, session.answerText);
  const wrong = auto && a?.correct === false && !stale;
  const fb = useVerdictInView(a?.attempts);
  return (
    <div class={`qcard ${auto && done ? 'correct' : wrong ? 'wrong' : ''}`}>
      <div class={`qprompt ${q.label ? 'numbered' : ''}`} id={promptId(step, q)}>
        <QNum q={q} />
        <Editable lab={lab} value={q.prompt} field="prompt" ids={[step.id, q.id]} what="Question" block>
          <Prose src={q.prompt} labels={labels} onDevice={onDevice} />
        </Editable>
      </div>
      <textarea
        aria-labelledby={promptId(step, q)}
        class={auto && done ? 'mono' : ''}
        rows={q.lines ?? (auto || q.short ? 1 : 4)}
        placeholder={q.placeholder ?? (auto ? 'Type your answer' : 'Write in complete sentences. Your work saves as you type.')}
        value={value}
        onInput={(e) => {
          const v = (e.target as HTMLTextAreaElement).value;
          setValue(v);
          session.setDraft(step.id, q, v);
        }}
        onKeyDown={(e) => {
          if (auto && e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (value.trim() && !done) session.check(step.id, q);
          }
        }}
        spellcheck={!auto}
      />
      {!auto && (
        <div class="qmeta">
          <span class={q.minWords && words < q.minWords ? (words ? 'warn' : 'muted') : 'ok'}>
            {words} word{words === 1 ? '' : 's'}
            {q.minWords ? (words && words < q.minWords ? ` · a bit short: your teacher is looking for ${q.minWords}+` : ` · aim for ${q.minWords}+`) : ''}
          </span>
          <span class="muted">Teacher-graded</span>
        </div>
      )}
      {auto && !done && (
        <div class="qactions">
          <button class="btn primary" disabled={!value.trim() || wrong} onClick={() => session.check(step.id, q)}>
            Check
          </button>
        </div>
      )}
      {wrong && (
        <div class="qfeedback bad" ref={fb} tabIndex={-1}>
          <Editable lab={lab} value={wrongFeedback(q, a?.value ?? '', session.answerText)} ids={[step.id, q.id]} what="Feedback">
            <Inline text={wrongFeedback(q, a?.value ?? '', session.answerText)} />
          </Editable>
        </div>
      )}
      {auto && done && (
        <div class="qfeedback good" ref={fb} tabIndex={-1}>
          <strong>Correct!</strong>{' '}
          <Editable lab={lab} value={q.explain} field="explain" ids={[step.id, q.id]} what="Explanation">
            <Inline text={q.explain} />
          </Editable>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// What the step's buttons did
// ---------------------------------------------------------------------------

/** The result of the lesson button pressed last: the ping's answer or the page's result, so nobody has to catch it on the map. */
type Drop = Extract<SimEvent, { type: 'drop' }>;

/** The drop carried part of the web request `reqId` to or from one of `ips`. */
function webTraffic(e: Drop, reqId: number, ips: (string | undefined)[]): boolean {
  const app = e.pkt?.app;
  if (!app || (app.kind !== 'http-req' && app.kind !== 'http-res') || app.reqId !== reqId) return false;
  return ips.includes(app.kind === 'http-req' ? e.pkt!.src : e.pkt!.dst);
}

function dropText(sim: LabSession['sim'], e: Drop): string {
  const at = sim.devices[e.device]?.label ?? e.device;
  const what = e.pkt?.app.kind === 'http-res' ? 'reply' : 'request';
  const dst = e.pkt?.dst;
  switch (e.reason) {
    case 'no-route':
      return `${at} has no route to ${dst}, so it dropped the ${what}.`;
    case 'arp-timeout':
      return `${at} asked "Who has ${e.nextHop ?? dst}?" and nobody answered, so it dropped the ${what}.`;
    case 'ttl':
      return `The ${what} went around in a loop until its TTL ran out at ${at}.`;
    case 'firewall':
      return fwDenyText(sim, e.device, e.t);
    case 'congestion':
      return `The link to Hilltop is full, so the ${what} was dropped. A flood is using up the link.`;
    case 'no-broadcast':
      return `${at} refused to forward the ${what} to a whole network's broadcast address.`;
    default:
      return `${at} dropped the ${what}.`;
  }
}

/** The simulated outbreak a button started (segmentation): where it runs, then how far it got. */
function outbreakLines(sim: Sim, since: number): { tone: 'good' | 'bad' | 'wait'; text: string }[] {
  const start = sim.events.find((e) => e.t >= since && e.type === 'malware-infected' && e.via === 'install');
  if (!start || start.type !== 'malware-infected') return [];
  const lines: { tone: 'good' | 'bad' | 'wait'; text: string }[] = [{ tone: 'bad', text: `The malware is running on ${sim.devices[start.device]?.label ?? start.device}.` }];
  const done = sim.events.find((e) => e.t >= start.t && e.type === 'malware-done');
  if (!done || done.type !== 'malware-done') lines.push({ tone: 'wait', text: 'It is spreading…' });
  else {
    const of = targetsFor(sim, sim.dev(start.device)).length + 1;
    lines.push({ tone: done.infected.length > of / 2 ? 'bad' : 'good', text: `The malware stopped. Infected: ${done.infected.length} of ${of} computers.` });
  }
  return lines;
}

/** The usual lines under a lesson button: ping replies, browser pages, connections, outbreaks, alerts since `t`. */
function usualOutcomeLines(sim: Sim, t: number): { tone: 'good' | 'bad' | 'wait'; text: string }[] {
  const lines: { tone: 'good' | 'bad' | 'wait'; text: string }[] = [];
  const sent: Extract<SimEvent, { type: 'ping-sent' }>[] = [];
  const drops: Drop[] = [];
  for (let i = sim.events.length - 1; i >= 0 && sim.events[i].t >= t; i--) {
    const e = sim.events[i];
    if (e.type === 'ping-sent') sent.unshift(e);
    else if (e.type === 'drop') drops.unshift(e);
  }
  for (const p of sent) {
    const end = sim.events.find((e) => (e.type === 'ping-reply' || e.type === 'ping-fail') && e.seq === p.seq);
    if (!end) lines.push({ tone: 'wait', text: 'Waiting for a reply…' });
    else if (end.type === 'ping-reply') lines.push({ tone: 'good', text: `Reply from ${sim.deviceByIp(end.from)?.label ?? end.from}.` });
    else if (end.type === 'ping-fail') lines.push({ tone: 'bad', text: pingFailText(sim, end) });
  }
  for (const d of Object.values(sim.devices)) {
    const b = d.browser;
    if (!b || b.startedAt < t) continue;
    const who = `${d.label}'s browser:`;
    // A request or reply lost on the way: say where, or the browser just looks slow.
    const lost = drops.find((e) => e.device !== d.id && webTraffic(e, b.reqId, d.ifaces.map((i) => i.ip)));
    if (lost && (b.status === 'resolving' || b.status === 'loading')) lines.push({ tone: 'bad', text: `${who} still loading. ${dropText(sim, lost)}` });
    else if (b.status === 'resolving' || b.status === 'loading') lines.push({ tone: 'wait', text: `${who} loading…` });
    else if (b.status === 'loaded') lines.push({ tone: 'good', text: `${who} loaded "${b.title}".` });
    else if (lost && lost.reason !== 'firewall' && lost.reason !== 'congestion') {
      // The browser gave up because a router dropped the traffic: keep saying where, not "the server never answered".
      lines.push({ tone: 'bad', text: `${who} no connection. ${dropText(sim, lost)}` });
    } else lines.push({ tone: 'bad', text: `${who} ${b.error ?? 'no connection.'}${lost ? ` ${dropText(sim, lost)}` : ''}` });
  }
  // A sensor's alert and block come before the connection's end, so list them first.
  lines.push(...idsOutcomeLines(sim, t));
  lines.push(...connOutcomeLines(sim, t));
  lines.push(...outbreakLines(sim, t));
  return lines;
}

function ActionOutcome({ session, step }: { session: LabSession; step: StepDef }) {
  // Shows live network state: re-render whenever the network changes.
  void session.simRev.value;
  const run = session.lastRun.value;
  const list = useRef<HTMLUListElement>(null);
  // Bring a new result into view: the button may sit near the bottom of the panel.
  useEffect(() => list.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), [run?.t, run?.action]);
  if (!run || run.step !== step.id) return null;
  const sim = session.sim;
  const def = step.actions?.find((a) => a.id === run.action);
  // A button with its own result lines (home-network) says only those.
  const lines = def?.outcome ? def.outcome(sim, run.t) : usualOutcomeLines(sim, run.t);
  if (!lines.length) return null;
  const label = def?.label;
  return (
    <ul class="action-outcome" aria-live="polite" ref={list}>
      {label && <li class="outcome-head">{label}</li>}
      {lines.map((l, i) => (
        <li key={i} class={l.tone}>
          <Icon name={l.tone === 'good' ? 'check' : l.tone === 'bad' ? 'x' : 'ping'} size={14} />
          <span>{l.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** The notice that stands in for questions still locked behind goals. */
function lockNotice(locked: QuestionDef[], step: StepDef, labels: Record<string, string>, hints: boolean): string {
  const ids = locked.flatMap((q) => (Array.isArray(q.afterGoals) ? q.afterGoals : []));
  const waits = locked.every((q) => Array.isArray(q.afterGoals)) && ids.length > 0;
  const what = locked.length > 1 ? `${locked.length} questions about what happens unlock` : 'A question about what happens unlocks';
  if (!waits) return `${what} when you finish the goals above.`;
  // Only some goals: name them, as plain text.
  const names = (step.goals ?? [])
    .filter((g) => ids.includes(g.id))
    .map((g) => `“${goalLabel(g, hints).replace(/`/g, '').replace(/\[\[([\w-]+)\]\]/g, (_, id: string) => labels[id] ?? id)}”`);
  return `${what} when you finish ${names.join(' and ')}.`;
}

export function QuestionCard(props: { session: LabSession; step: StepDef; q: QuestionDef; labels: Record<string, string>; onDevice: (id: string) => void }) {
  return props.q.kind === 'choice' ? <ChoiceCard {...props} q={props.q} /> : <TextCard {...props} q={props.q} />;
}

// ---------------------------------------------------------------------------
// Step outline
// ---------------------------------------------------------------------------

function Outline({ session, onClose }: { session: LabSession; onClose: () => void }) {
  const p = session.progress;
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [onClose]);
  return (
    <div class="outline" role="dialog" aria-label="All steps">
      <ol>
        {session.lab.steps.map((s, i) => {
          const reachable = i <= p.maxStep || debug.value;
          const overridden = session.overridden(i);
          const complete = session.missing(i).length === 0 && i < p.maxStep;
          return (
            <li key={s.id}>
              <button
                class={`outline-item ${i === p.step ? 'current' : ''}`}
                disabled={!reachable}
                onClick={() => {
                  session.goTo(i, debug.value);
                  onClose();
                }}
              >
                <span class={`outline-dot ${complete ? 'done' : overridden ? 'override' : reachable ? 'open' : ''}`}>
                  {complete ? <Icon name="check" size={12} /> : overridden ? <Icon name="unlock" size={12} /> : i + 1}
                </span>
                <span>{s.title}</span>
                {overridden && <span class="pill warn tiny">override</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Lesson panel
// ---------------------------------------------------------------------------

export function LessonPanel({
  session,
  onDevice,
  demos,
  narrow = false,
}: {
  session: LabSession;
  onDevice: (id: string) => void;
  /** A lesson's activities, shown inside the step on a narrow screen (after the goals, before the questions). */
  demos?: preact.ComponentChildren;
  narrow?: boolean;
}) {
  void session.rev.value; // re-render when the session changes
  const just = session.justCompleted.value;
  const p = session.progress;
  const step = session.step;
  const captureTool = session.tools.find((t): t is Extract<ToolSpec, { kind: 'capture' | 'capture-file' }> => t.kind === 'capture' || t.kind === 'capture-file');
  const total = session.lab.steps.length;
  const [outline, setOutline] = useState(false);
  const [overrideOpen, setOverrideOpen] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const opened = useRef(false);
  const labels = useMemo(() => {
    const out: Record<string, string> = {};
    for (const d of Object.values(session.sim.devices)) out[d.id] = d.label;
    return out;
  }, [session.sim]);
  // Step-by-step hints: what to click and in what order, or (off) the step's objective.
  const toggle = useMemo(() => hasHintToggle(session.lab), [session.lab]);
  const hints = !toggle || hintsOn();
  const body = withHints(step.body, hints);
  // The switch shows on the steps it changes: their text, a goal's wording, or a goal's Hint.
  const switchable = toggle && (body !== withHints(step.body, !hints) || !!step.goals?.some((g) => g.hint || g.objective));
  // A button the instructions already show ([[button:id]]) isn't repeated under them.
  const rowActions = (step.actions ?? []).filter((a) => !body.includes(`[[button:${a.id}]]`));
  const actionLabels = useMemo<MdActions>(() => ({ labels: Object.fromEntries((step.actions ?? []).map((a) => [a.id, a.label])), live: true }), [step]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
    if (!opened.current) {
      opened.current = true;
      return;
    }
    // A new step starts at its title. On a narrow screen the page scrolls, not the lesson,
    // and keyboard users would otherwise stay on the button at the bottom.
    window.scrollTo({ top: 0 });
    title.current?.focus({ preventScroll: true });
  }, [step.id]);

  const missing = session.missing();
  const overridden = session.overridden();
  const canContinue = session.stepComplete(p.step);
  // An override opens the step's questions too.
  const goalsDone = !!overridden || (step.goals ?? []).every((g) => session.goalDone(step.id, g.id));
  const unlocked = (q: QuestionDef) =>
    !q.afterGoals || !!overridden || (q.afterGoals === true ? goalsDone : q.afterGoals.every((id) => session.goalDone(step.id, id)));
  const lockedQs = (step.questions ?? []).filter((q) => !unlocked(q));
  const nUnlocked = (step.questions ?? []).filter((q) => q.afterGoals && unlocked(q)).length;
  // When goals unlock a question, move toward it: it can sit below the fold.
  // Keep the action's result in view on the way, since the question asks about it.
  const unlockedAt = useRef({ step: step.id, n: nUnlocked });
  useEffect(() => {
    const was = unlockedAt.current;
    unlockedAt.current = { step: step.id, n: nUnlocked };
    if (was.step !== step.id || nUnlocked <= was.n) return;
    const i = step.questions?.findIndex((q) => q.afterGoals && unlocked(q)) ?? -1;
    const el = scroller.current;
    if (i < 0 || !el) return;
    // On a narrow screen the page scrolls, not the lesson: if the student is down at the
    // map and tools, don't pull the page away from the result they're reading.
    if (matchMedia('(max-width: 900px)').matches && el.getBoundingClientRect().bottom < innerHeight * 0.5) return;
    const result = el.querySelector('.action-outcome');
    const target = result ?? el.querySelectorAll('.qcard')[i];
    if (!target) return;
    const block = result ? 'start' : 'nearest';
    if (matchMedia('(max-width: 900px)').matches) return target.scrollIntoView({ block, behavior: 'smooth' });
    // On a wide screen only the lesson scrolls: scrollIntoView would also nudge the page.
    const r = target.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    const d = block === 'start' || r.top < b.top ? r.top - b.top - 8 : r.bottom > b.bottom ? Math.min(r.bottom - b.bottom + 8, r.top - b.top - 8) : 0;
    if (d) el.scrollBy({ top: d, behavior: 'smooth' });
  }, [step.id, nUnlocked]);
  // The "Finish …" button shows what's left: the first unfinished goal or question, which may be below the fold.
  const showWhatsLeft = () => {
    const el = scroller.current;
    if (!el) return;
    const g = (step.goals ?? []).findIndex((x) => !session.goalDone(step.id, x.id));
    const q = (step.questions ?? []).findIndex((x) => !session.questionDone(step.id, x));
    const target = g >= 0 ? el.querySelectorAll('.goal')[g] : q >= 0 ? el.querySelectorAll('.qcard')[q] : null;
    if (!target) return;
    target.scrollIntoView({ block: 'center', behavior: 'smooth' });
    target.classList.remove('nudge');
    void (target as HTMLElement).offsetWidth;
    target.classList.add('nudge');
  };
  // On a narrow screen the map sits below the lesson: a button that sets packets moving
  // brings the map up, so the student sees what it did.
  const press = (id: string) => {
    session.runStepAction(id);
    if (!narrow || (session.sim.idle && !session.sim.inflight.length)) return;
    requestAnimationFrame(() => {
      const map = document.querySelector('.stage');
      if (!map) return;
      const r = map.getBoundingClientRect();
      if (r.top < 0 || r.top + r.height / 2 > innerHeight)
        map.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  };
  const reviewing = p.step < p.maxStep;
  const isLast = p.step === total - 1;
  const prev = p.step > 0 ? session.lab.steps[p.step - 1] : undefined;
  const replayingThis = session.replay.value?.stepIndex;

  return (
    <aside class="lesson">
      <div class="lesson-head">
        <button class="step-pill" onClick={() => setOutline(!outline)} aria-expanded={outline}>
          Step {p.step + 1} of {total} <Icon name="chevronDown" size={14} />
        </button>
        <div class="step-dots" aria-hidden="true">
          {session.lab.steps.map((s, i) => (
            <span key={s.id} class={`sdot ${i === p.step ? 'cur' : i < p.maxStep || (i === p.maxStep && session.stepComplete(i)) ? 'done' : i <= p.maxStep ? 'open' : ''}`} />
          ))}
        </div>
        <a class="btn ghost small guide-link" href={guideHref(session.lab.id)} target="_blank" rel="noopener" title="Every step on one page, for notes or printing">
          <Icon name="book" size={14} /> Guide
        </a>
        {outline && <Outline session={session} onClose={() => setOutline(false)} />}
      </div>

      <div class="lesson-scroll" ref={scroller}>
        {switchable && <HintSwitch on={hints} />}
        {session.replayWarning && <div class="callout warn small">{session.replayWarning}</div>}
        {reviewing && (
          <div class="callout info small review-banner">
            You're reviewing an earlier step. {isLesson(session.lab) ? 'Changes you make here are saved.' : 'The network stays the way you left it.'}
            <div class="row gap-sm">
              {session.canReplay(p.step) && (
                <button class="btn tiny" onClick={() => session.startReplay(p.step)} disabled={replayingThis === p.step}>
                  <Icon name="replay" size={12} /> Watch this step again
                </button>
              )}
              <button class="btn tiny" onClick={() => session.goTo(p.maxStep)}>
                Back to step {p.maxStep + 1}
              </button>
            </div>
          </div>
        )}
        {overridden && (
          <div class="callout warn small">
            <Icon name="unlock" size={14} /> You skipped this step with an override, so your report shows it as not completed. Finish the goals and questions to clear that.
          </div>
        )}
        {prev && !reviewing && step.kind !== 'submit' && prev.kind !== 'submit' && (
          <div class="refresher">
            <span class="refresher-text">
              Builds on step {p.step}: <strong>{prev.title}</strong>
            </span>
            <span class="row gap-sm">
              <button class="btn tiny ghost" onClick={() => session.goTo(p.step - 1)}>
                <Icon name="chevronLeft" size={12} /> Reread
              </button>
              {session.canReplay(p.step - 1) && (
                <button class="btn tiny ghost" onClick={() => session.startReplay(p.step - 1)} disabled={replayingThis === p.step - 1}>
                  <Icon name="replay" size={12} /> Watch again
                </button>
              )}
            </span>
          </div>
        )}
        <h2 class="step-title" tabIndex={-1} ref={title}>
          <Editable lab={session.lab.id} value={step.title} field="title" ids={[step.id]} what="Step title">
            {step.title}
          </Editable>
        </h2>
        {step.extra && <ExtraChallengeBanner session={session} />}
        <Editable lab={session.lab.id} value={step.body} field="body" ids={[step.id]} what="Step instructions" block>
          <Prose src={body} labels={labels} onDevice={onDevice} actions={actionLabels} onAction={press} />
        </Editable>

        {captureTool && (
          // Keyboard users: the capture controls are many Tab presses away, past the map.
          <button
            type="button"
            class="btn small skip-link"
            onClick={() => {
              onDevice(captureTool.device);
              requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-capture-tools] button:not(.skip-link)')?.focus());
            }}
          >
            Go to the capture controls
          </button>
        )}
        {rowActions.length > 0 && (
          <div class="actions">
            {rowActions.map((a) => (
              <button key={a.id} class="btn action" onClick={() => press(a.id)}>
                <Icon name="play" size={14} /> {a.label}
              </button>
            ))}
          </div>
        )}
        {step.actions && step.actions.length > 0 && <ActionOutcome session={session} step={step} />}

        {step.goals && step.goals.length > 0 && (
          <div class="goals">
            <div class="goals-title">
              <Icon name="flag" size={14} /> Goals
            </div>
            <ul>
              {step.goals.map((g) => {
                const done = session.goalDone(step.id, g.id);
                const fresh = just.includes(goalKey(step.id, g.id));
                return (
                  <li key={g.id} class={`goal ${done ? 'done' : ''} ${fresh ? 'fresh' : ''}`}>
                    <span class="goal-box">{done && <Icon name="check" size={14} />}</span>
                    <span class="goal-text">
                      <Editable
                        lab={session.lab.id}
                        value={goalLabel(g, hints)}
                        field={!hints && g.objective ? 'objective' : 'label'}
                        ids={[step.id, g.id]}
                        what={!hints && g.objective ? 'Goal (hints off)' : 'Goal'}
                        block
                      >
                        <Prose src={goalLabel(g, hints)} labels={labels} onDevice={onDevice} />
                      </Editable>
                      {!done && hints && g.hint && (
                        <details class="hint">
                          <summary>
                            <Icon name="hint" size={13} /> Hint
                          </summary>
                          <Editable lab={session.lab.id} value={g.hint} field="hint" ids={[step.id, g.id]} what="Goal hint" block>
                            <Prose src={g.hint} labels={labels} onDevice={onDevice} />
                          </Editable>
                        </details>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {demos}

        {step.questions?.map((q) =>
          !unlocked(q) ? (
            // Several locked questions share one notice.
            q === lockedQs[0] && (
              <div key={`${step.id}/${q.id}`} class="qcard locked">
                <Icon name="lock" size={14} /> {lockNotice(lockedQs, step, labels, hints)}
              </div>
            )
          ) : (
            <QuestionCard key={`${step.id}/${q.id}`} session={session} step={step} q={q} labels={labels} onDevice={onDevice} />
          ),
        )}

        {step.kind === 'submit' && (
          <div class="callout info small">
            <Icon name="trophy" size={14} /> Your summary is {narrow ? 'below' : 'on the right'}. {hasEndpoint() ? 'Submit or download it from there.' : 'Download your report from there.'}
          </div>
        )}

        {step.extra && isLast && session.stepComplete(p.step) && <ExtraChallengeDone session={session} />}

      </div>
      {overrideOpen && <OverrideDialog session={session} onClose={() => setOverrideOpen(false)} />}

      <div class="lesson-nav">
        <button class="btn ghost" disabled={p.step === 0} onClick={() => session.goTo(p.step - 1)}>
          <Icon name="chevronLeft" /> Back
        </button>
        {debug.value && !isLast && (
          <button class="btn ghost debug-skip" onClick={() => session.goTo(p.step + 1, true)} title="Debug mode: go to the next step without finishing this one">
            <Icon name="unlock" size={14} /> Skip step
          </button>
        )}
        {!isLast && step.kind === 'submit' ? (
          // The optional extra challenge comes after handing in. Handing in stays the main button, on the right.
          <button class="btn big" onClick={() => session.goTo(p.step + 1)}>
            Optional extra challenge <Icon name="chevronRight" />
          </button>
        ) : (
          !isLast && (
            <button
              class={`btn primary big ${canContinue ? 'ready' : 'todo'}`}
              aria-disabled={!canContinue}
              onClick={() => {
                if (canContinue) session.goTo(p.step + 1);
                else if (session.blockedClick()) setOverrideOpen(true);
                else showWhatsLeft();
              }}
              title={canContinue ? '' : `Still to do: ${missing.join(', ')}. Click to see what's left.`}
            >
              {canContinue ? 'Continue' : `Finish ${missing.join(' and ')}`} {canContinue && <Icon name="chevronRight" />}
            </button>
          )
        )}
      </div>
    </aside>
  );
}
