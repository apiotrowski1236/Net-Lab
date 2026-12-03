import { guideHref, labHref } from '../routes';
import { useMemo } from 'preact/hooks';
import { shuffledOptions } from '../labs/shuffle';
import { isLesson, isWorksheet, type LabDef, type StepDef, type ToolSpec } from '../labs/types';
import { Icon } from './icons';
import { inlineMarkdown, renderMarkdown, type MdActions } from './markdown';
import { DEMO_NAME } from './demos/registry';
import { goalLabel, hasHintToggle, withHints } from '../labs/md';
import { hintsOn } from '../store/profile';
import { HintSwitch } from './HintSwitch';
import { CopyEditToggle, Editable, copyEditOn } from './copyEdit';

const TOOL_NAME: Record<ToolSpec['kind'], string> = {
  sniffer: 'Packet capture',
  capture: 'Packet capture: Start, Stop, and filters (in the Capture tab)',
  'arp-spoof': 'ARP spoofer',
  forwarding: 'IP forwarding',
  'bgp-announce': 'Route announcer',
  'bgp-validate': 'Route origin validation',
  'static-arp': 'Lock ARP entries',
  cable: 'Cables',
  ping: 'Ping',
  'ip-config': 'IP addresses (in the inspector)',
  gateway: 'Default gateway (in the inspector)',
  'static-route': 'Static routes (in the inspector)',
  logs: 'Logs (its own tab)',
  'dns-forge': 'DNS forger',
  'resolver-defense': 'Resolver defenses',
  'mac-flood': 'MAC flooder',
  'mac-change': 'MAC changer',
  'port-security': 'Port security (in the inspector)',
  'wifi-config': 'Wi-Fi settings (in the inspector)',
  'wifi-scan': 'Wi-Fi scanner',
  'wifi-crack': 'Wi-Fi cracker',
  triangulate: 'Signal triangulation',
  wids: 'Wireless alarms',
  'port-scan': 'Port scanner',
  'firewall-place': 'Place firewalls',
  'firewall-rules': 'Firewall rules (in the inspector)',
  // segmentation
  vlan: 'VLANs (in the inspector)',
  'zone-plan': 'Zone plan',
  'zone-policy': 'Zone policy (in the inspector)',
  // net-audit
  scanner: 'Vulnerability scanner',
  'risk-register': 'Risk register',
  hardening: 'Security settings (in the inspector)',
  // logs
  ids: 'Detection (in the inspector)',
  siem: 'SIEM incidents (in the inspector)',
  'ai-threshold': 'AI threshold (in the inspector)',
  bench: 'Detection bench',
  'bench-plan': 'Detection plan',
  // smurf
  'echo-tool': 'Echo tool',
  // net-tools
  terminal: 'Terminal',
  // device-analysis
  'log-files': 'Log files',
  'ssh-guard': 'Sign-in defenses',
  'directed-broadcast': 'Directed-broadcast setting (in the inspector)',
  'traffic-meter': 'Traffic meter',
  // capture-analysis
  'capture-file': 'Capture files: filters, Statistics, and Follow TCP Stream (in the Capture tab)',
};

function Md({ src, labels, actions }: { src: string; labels: Record<string, string>; actions?: MdActions }) {
  const html = useMemo(() => renderMarkdown(src, labels, actions), [src, labels, actions]);
  return <div class="prose" dangerouslySetInnerHTML={{ __html: html }} />;
}

/**
 * Every step of a lab on one page, in order: the reading, the buttons, the
 * goals, and the questions (no answers). Students keep it open in a second tab
 * for reference. Teachers print it.
 */
export function Guide({ lab }: { lab: LabDef }) {
  const labels = useMemo(() => {
    const out: Record<string, string> = {};
    for (const d of Object.values(lab.build?.().devices ?? {})) out[d.id] = d.label;
    return out;
  }, [lab]);
  const steps = lab.steps.filter((s) => s.kind !== 'submit');
  // An answer sheet's sections are lettered in their titles ("A. Examine the Recon File"), and its questions numbered like the handout.
  const sheet = isWorksheet(lab);
  // The guide follows the lesson's step-by-step hints switch, so a teacher can print either version.
  const toggle = useMemo(() => hasHintToggle(lab), [lab]);
  const hints = !toggle || hintsOn();
  // Copy edit mode also lists what the guide leaves out (feedback, explanations), so they can be fixed here.
  const editing = copyEditOn.value;
  const id = lab.id;

  return (
    <div class="guide">
      <div class="guide-bar no-print">
        <a class="btn ghost small" href={labHref(lab.id)}>
          <Icon name="chevronLeft" size={14} /> {sheet ? 'Open the answer sheet' : isLesson(lab) ? 'Open the lesson' : 'Open the lab'}
        </a>
        {toggle && <HintSwitch on={hints} />}
        <CopyEditToggle />
        <button class="btn small" onClick={() => window.print()}>
          <Icon name="print" size={14} /> Print
        </button>
      </div>

      <header class="guide-head">
        <div class="eyebrow">
          {sheet ? 'Answer sheet' : isLesson(lab) ? 'Lesson guide' : 'Lab guide'}
          {lab.unit !== 0 && ` · Unit ${lab.unit}`}
        </div>
        <h1>
          <Editable lab={id} value={lab.title} field="title" what="Lab title">
            {lab.title}
          </Editable>
        </h1>
        <p class="guide-tagline">
          <Editable lab={id} value={lab.tagline} field="tagline" what="Tagline">
            {lab.tagline}
          </Editable>
        </p>
        <div class="guide-meta">
          About {lab.minutes} minutes · {steps.length} {sheet ? 'sections' : 'steps'}
          {lab.worksheet && ` · Done on ${lab.worksheet.where}`}
          {lab.codehs.length > 0 && ` · CodeHS ${lab.codehs.join(', ')}`}
        </div>
        {lab.objectives.length > 0 && (
          <>
            <h2>By the end, you can</h2>
            <ul>
              {lab.objectives.map((o) => (
                <li key={o}>
                  <Editable lab={id} value={o} what="Objective">
                    {o}
                  </Editable>
                </li>
              ))}
            </ul>
          </>
        )}
        <nav class="guide-toc no-print" aria-label="Steps">
          <ol>
            {steps.map((s) => (
              <li key={s.id}>
                <a href={guideHref(lab.id)} onClick={(e) => (e.preventDefault(), document.getElementById(`g-${s.id}`)?.scrollIntoView({ behavior: 'smooth' }))}>
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </header>

      {steps.map((s, i) => (
        <section key={s.id} id={`g-${s.id}`} class="guide-step">
          <h2>
            {!sheet && <span class="guide-num">{i + 1}</span>}{' '}
            <Editable lab={id} value={s.title} field="title" ids={[s.id]} what="Step title">
              {s.title}
            </Editable>
          </h2>
          <Editable lab={id} value={s.body} field="body" ids={[s.id]} what="Step instructions" block>
            <Md src={withHints(s.body, hints)} labels={labels} actions={{ labels: Object.fromEntries((s.actions ?? []).map((a) => [a.id, a.label])), live: false }} />
          </Editable>

          {!!(s.actions?.length || stepTools(s).length || s.demos?.length) && (
            <div class="guide-extras">
              {s.demos?.length ? (
                <div>
                  <b>On screen in this step:</b> {s.demos.map((d) => d.title || DEMO_NAME[d.kind]).join(', ')}
                </div>
              ) : null}
              {s.actions?.length ? (
                <div>
                  <b>Buttons in this step:</b> {s.actions.map((a) => a.label).join(', ')}
                </div>
              ) : null}
              {stepTools(s).length ? (
                <div>
                  <b>Tools in this step:</b> {stepTools(s).join(', ')}
                </div>
              ) : null}
            </div>
          )}

          {s.goals && s.goals.length > 0 && (
            <div class="guide-goals">
              <h3>Goals</h3>
              <ul>
                {s.goals.map((g) => (
                  <li key={g.id}>
                    <span class="guide-box" aria-hidden="true" />
                    <div>
                      <Editable lab={id} value={goalLabel(g, hints)} field={!hints && g.objective ? 'objective' : 'label'} ids={[s.id, g.id]} what={!hints && g.objective ? 'Goal (hints off)' : 'Goal'} block>
                        <Md src={goalLabel(g, hints)} labels={labels} />
                      </Editable>
                      {hints && g.hint && (
                        <div class="guide-hint">
                          <b>Hint:</b>{' '}
                          <Editable lab={id} value={g.hint} field="hint" ids={[s.id, g.id]} what="Goal hint" block>
                            <Md src={g.hint} labels={labels} />
                          </Editable>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {s.questions?.map((q) => (
            <div key={q.id} class={`guide-q ${q.label ? 'numbered' : ''}`}>
              {q.label && <b class="guide-qnum">{q.label}.</b>}
              <Editable lab={id} value={q.prompt} field="prompt" ids={[s.id, q.id]} what="Question" block>
                <Md src={q.prompt} labels={labels} />
              </Editable>
              {q.kind === 'choice' ? (
                <>
                  {q.multi && <div class="muted small">Choose all that apply.</div>}
                  <ul class="guide-options">
                    {shuffledOptions(lab.id, s.id, q).map((o) => (
                      <li key={o.id}>
                        <span class={`guide-box ${q.multi ? '' : 'round'}`} aria-hidden="true" />{' '}
                        <Editable lab={id} value={o.text} field="text" ids={[s.id, q.id, o.id]} what="Option">
                          <span dangerouslySetInnerHTML={{ __html: inlineMarkdown(o.text) }} />
                        </Editable>
                        {editing && (o.correct ? <span class="pill good tiny">right</span> : null)}
                        {editing && o.feedback && (
                          <EditNote label="Feedback" lab={id} value={o.feedback} field="feedback" ids={[s.id, q.id, o.id]} />
                        )}
                        {editing && o.missed && <EditNote label="If left out" lab={id} value={o.missed} field="missed" ids={[s.id, q.id, o.id]} />}
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <div class="guide-lines" style={{ height: `${(q.short ? 1 : (q.lines ?? (q.expect ? 1 : 4))) * 1.9}em` }} aria-hidden="true" />
              )}
              {editing && q.kind === 'text' && q.placeholder && <EditNote label="Placeholder" lab={id} value={q.placeholder} field="placeholder" ids={[s.id, q.id]} />}
              {editing && q.kind === 'text' && q.expectHint && <EditNote label="Wrong-answer hint" lab={id} value={q.expectHint} field="expectHint" ids={[s.id, q.id]} />}
              {editing && q.kind === 'text' && q.wrong?.map((w, k) => <EditNote key={k} label={`If they write ${w.match}`} lab={id} value={w.text} field="text" ids={[s.id, q.id]} />)}
              {editing && q.explain && <EditNote label="Explanation" lab={id} value={q.explain} field="explain" ids={[s.id, q.id]} />}
            </div>
          ))}
        </section>
      ))}

      <footer class="guide-foot">
        NetLab · {lab.title} · {sheet ? 'Students type their answers into the answer sheet on NetLab.' : 'Answers are entered and checked in the lab itself.'}
      </footer>
    </div>
  );
}

/** Copy edit mode only: a line of text the printed guide leaves out, such as an option's feedback. */
function EditNote({ label, lab, value, field, ids }: { label: string; lab: string; value: string; field: string; ids: string[] }) {
  return (
    <div class="guide-edit-note no-print">
      <b>{label}:</b>{' '}
      <Editable lab={lab} value={value} field={field} ids={ids} what={label}>
        <span dangerouslySetInnerHTML={{ __html: inlineMarkdown(value) }} />
      </Editable>
    </div>
  );
}

/** The tools a step offers, by name (each kind once). */
function stepTools(s: StepDef): string[] {
  return [...new Set((s.tools ?? []).map((t) => TOOL_NAME[t.kind]))];
}
