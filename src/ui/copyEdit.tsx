import { signal } from '@preact/signals';
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Icon } from './icons';

/**
 * Copy edit mode, for whoever is writing a lab. Turn it on, click any piece of
 * lesson text (a step's title or instructions, a goal, a hint, a question, an
 * option, its feedback), fix the words, and Save writes them into the lab's
 * source file. Vite then reloads the lab with the new text.
 *
 * Only the dev server (`npm run dev`) has it: the server half is
 * src/dev/copyEditServer.ts, loaded by the copyEdit plugin in vite.config.ts.
 * It edits text that is written as one string or md`...` block in the lab's
 * files. Text built in code (joined strings, helper
 * functions) says so and has to be edited in the file.
 */
const KEY = 'netlab:copy-edit';

export const copyEditAvailable = import.meta.env.DEV;

function saved(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export const copyEditOn = signal(copyEditAvailable && saved());

export function toggleCopyEdit(): void {
  copyEditOn.value = !copyEditOn.value;
  if (!copyEditOn.value) editing.value = null;
  try {
    if (copyEditOn.value) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {
    // Storage refused: the mode lasts until the page reloads.
  }
}

/** Which piece of text is open in the editor. */
interface Target {
  lab: string;
  /** The text as the lab defines it (before hints are applied or markdown drawn). */
  value: string;
  /** The property that holds it, to tell apart equal strings: 'body', 'label', ... */
  field?: string;
  /** Ids of the step, question, goal, or option around it, outermost first. */
  ids?: string[];
  /** What it is, for the editor's heading: "Step body", "Option". */
  what: string;
}

const editing = signal<Target | null>(null);
/** The last save, shown for a few seconds. Kept for this tab, because Vite may reload the page to show the new text. */
const SAVED_KEY = 'netlab:copy-edit:saved';
const lastSaved = signal<string | null>(readSaved());

function readSaved(): string | null {
  try {
    return sessionStorage.getItem(SAVED_KEY);
  } catch {
    return null;
  }
}

function setSaved(where: string | null): void {
  lastSaved.value = where;
  try {
    if (where) sessionStorage.setItem(SAVED_KEY, where);
    else sessionStorage.removeItem(SAVED_KEY);
  } catch {
    // Storage refused: the notice only lasts until a reload.
  }
}

/** Turns copy edit mode on and off. Only the dev server shows it. */
export function CopyEditToggle() {
  if (!copyEditAvailable) return null;
  const on = copyEditOn.value;
  return (
    <button
      class={`btn small debug-toggle ${on ? 'on' : ''}`}
      onClick={toggleCopyEdit}
      aria-pressed={on}
      title={on ? 'Copy edit is on: click any lesson text to change it. Click to turn it off.' : 'Copy edit: click lesson text to change it in the source files'}
    >
      <Icon name="edit" size={14} /> Edit text{on ? ' on' : ''}
    </button>
  );
}

/**
 * Lesson text that copy edit mode can change. Outside the mode (and in a built
 * site) it draws its children and nothing else.
 */
export function Editable({
  lab,
  value,
  field,
  ids,
  what,
  block,
  children,
}: Omit<Target, 'value'> & { value: string | undefined; block?: boolean; children: ComponentChildren }) {
  if (!copyEditAvailable || !copyEditOn.value || !value) return <>{children}</>;
  const open = (e: Event) => {
    // Edit instead of what the text does when clicked (a chip, an option, a link).
    e.preventDefault();
    e.stopPropagation();
    editing.value = { lab, value, field, ids, what };
  };
  const props = {
    class: `copy-editable ${editing.value?.value === value ? 'editing' : ''}`,
    title: `Edit ${what.toLowerCase()}`,
    onClickCapture: open,
  };
  return block ? <div {...props}>{children}</div> : <span {...props}>{children}</span>;
}

async function post(path: string, body: object): Promise<Record<string, string>> {
  const r = await fetch(`/__copy-edit/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const out = await r.json().catch(() => ({ error: `The dev server answered ${r.status}.` }));
  if (!r.ok) throw new Error(out.error ?? `The dev server answered ${r.status}.`);
  return out;
}

/** The editor panel. Render once per page. */
export function CopyEditor() {
  const t = editing.value;
  const [source, setSource] = useState<string | null>(null);
  const [where, setWhere] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setSource(null);
    setError('');
    setWhere('');
    if (!t) return;
    let live = true;
    post('source', t).then(
      (r) => {
        if (!live) return;
        setSource(r.source);
        setWhere(`${r.file}:${r.line}`);
      },
      (e: Error) => live && setError(e.message),
    );
    return () => {
      live = false;
    };
  }, [t]);

  // Once the text arrives, put the cursor at its start. In the same commit that
  // draws the box, so it can't move the cursor after typing has begun.
  const loaded = source !== null;
  useLayoutEffect(() => {
    const el = box.current;
    if (!loaded || !el) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(0, 0);
    el.scrollTop = 0;
  }, [t, loaded]);

  useEffect(() => {
    if (!lastSaved.value) return;
    const id = setTimeout(() => setSaved(null), 4000);
    return () => clearTimeout(id);
  }, [lastSaved.value]);

  if (!copyEditAvailable) return null;
  if (!t) return lastSaved.value ? <div class="copy-editor-toast" role="status">Saved to {lastSaved.value}</div> : null;

  const close = () => (editing.value = null);
  const save = async () => {
    if (source === null || busy) return;
    setBusy(true);
    setError('');
    try {
      const r = await post('save', { ...t, source });
      setSaved(`${r.file}:${r.line}`);
      close();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const rows = Math.min(24, Math.max(3, (source ?? '').split('\n').length + 1));

  return (
    <div class="copy-editor" role="dialog" aria-label={`Edit ${t.what.toLowerCase()}`}>
      <div class="copy-editor-head">
        <strong>{t.what}</strong>
        {where && <code class="muted small">{where}</code>}
        <button class="btn icon ghost" onClick={close} aria-label="Close" title="Close (Esc)">
          <Icon name="x" size={16} />
        </button>
      </div>
      {source === null && !error && <div class="muted small">Finding it in the source…</div>}
      {source !== null && (
        <textarea
          ref={box}
          class="mono"
          rows={rows}
          value={source}
          spellcheck
          onInput={(e) => setSource((e.target as HTMLTextAreaElement).value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') close();
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              void save();
            }
          }}
        />
      )}
      {error && <div class="qfeedback bad">{error}</div>}
      <div class="copy-editor-foot">
        <span class="muted small">Markdown, as in the lab file. Keep {'${...}'} parts as they are. Ctrl+Enter saves.</span>
        <button class="btn ghost small" onClick={close}>
          Cancel
        </button>
        <button class="btn primary small" disabled={source === null || busy} onClick={() => void save()}>
          {busy ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}
