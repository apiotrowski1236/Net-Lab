/**
 * Copy edit mode, the dev server's half (see src/ui/copyEdit.tsx for the
 * page's half). Node only: the Vite plugin in vite.config.ts calls these, and
 * nothing in the app imports this file.
 *
 * The page knows a piece of lesson text only by its value: a step's body, a
 * goal's label, an option's feedback. `findText` finds the string in a lab's
 * source that produces that value, and `replaceText` writes an edited version
 * back in the same form it was written: an md`...` block keeps its
 * indentation, a quoted string keeps its quotes, and `${...}` parts stay code.
 */
import ts from 'typescript';
import { md } from '../labs/md';

export interface Found {
  /** Where the literal sits in the file (for md`...`, the template after the tag). */
  start: number;
  end: number;
  /** 1-based line, for messages. */
  line: number;
  kind: 'md' | 'template' | 'string';
  /** The text to edit: what the author wrote, with `${...}` parts as written. */
  source: string;
  /** How well the place fits the field and ids the page sent. Higher is better. */
  score: number;
}

/** What the page says about the text, to pick between equal strings. */
export interface Where {
  /** The property that holds the text: 'body', 'label', 'feedback', ... */
  field?: string;
  /** Ids of the objects around it, outermost first: [stepId, questionId, optionId]. */
  ids?: string[];
}

const HOLE = (i: number) => `\u0000${i}\u0000`;
const HOLES = /\u0000(\d+)\u0000/g;

/** The value a template makes, with each `${...}` replaced by a placeholder. */
function cookedWithHoles(t: ts.TemplateLiteral): string {
  if (ts.isNoSubstitutionTemplateLiteral(t)) return t.text;
  let s = t.head.text;
  t.templateSpans.forEach((span, i) => (s += HOLE(i) + span.literal.text));
  return s;
}

/** A template's value as a test: placeholders stand for any text. Cached per node. */
const patterns = new WeakMap<ts.Node, string | RegExp>();
/** A template's own text, without its placeholders. */
const ownText = new WeakMap<ts.Node, string>();

/** Does `value` match `pattern` (see cookedWithHoles), each placeholder standing for any text? */
function matchesWithHoles(node: ts.Node, pattern: () => string, value: string): boolean {
  let p = patterns.get(node);
  if (p === undefined) {
    const s = pattern();
    p = s.includes('\u0000')
      ? new RegExp(
          '^' +
            s
              .split(HOLES)
              .map((part, i) => (i % 2 ? '[\\s\\S]*?' : part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
              .join('') +
            '$',
        )
      : s;
    patterns.set(node, p);
    if (p instanceof RegExp) ownText.set(node, s.replace(HOLES, ''));
  }
  if (typeof p === 'string') return p === value;
  // A template that is mostly `${...}` would match nearly any text. Only a
  // template whose own words make up a good part of the value counts.
  const own = ownText.get(node)!;
  if (own.trim().length < 8 || own.length * 3 < value.length) return false;
  return p.test(value);
}

/** md's own dedent, run on any string. */
const dedent = (s: string) => md(Object.assign([s], { raw: [s] }) as unknown as TemplateStringsArray);

/** A template's source between the backticks, as the author edits it: `\`` shows as a plain backtick. */
function rawSource(code: string, t: ts.TemplateLiteral): string {
  return code
    .slice(t.getStart() + 1, t.end - 1)
    .replace(/\\[\s\S]/g, (esc) => (esc === '\\`' ? '`' : esc));
}

/** The reverse of rawSource: backticks the author typed become `\``. */
function escapeTemplate(s: string): string {
  return s.replace(/\\[\s\S]|`/g, (m) => (m === '`' ? '\\`' : m));
}

function propName(node: ts.Node): string | undefined {
  const p = node.parent;
  if (p && ts.isPropertyAssignment(p) && p.initializer === node) {
    const n = p.name;
    if (ts.isIdentifier(n) || ts.isStringLiteral(n)) return n.text;
  }
  return undefined;
}

/** The `id` values of the object literals around a node, innermost first. */
function enclosingIds(node: ts.Node): string[] {
  const out: string[] = [];
  for (let n: ts.Node | undefined = node.parent; n; n = n.parent) {
    if (!ts.isObjectLiteralExpression(n)) continue;
    for (const p of n.properties) {
      if (ts.isPropertyAssignment(p) && ts.isIdentifier(p.name) && p.name.text === 'id' && ts.isStringLiteralLike(p.initializer)) out.push(p.initializer.text);
    }
  }
  return out;
}

function score(node: ts.Node, where: Where): number {
  let s = 0;
  if (where.field && propName(node) === where.field) s += 10;
  const ids = enclosingIds(node);
  for (const id of where.ids ?? []) if (ids.includes(id)) s += 1;
  // The object right around the text is the one named last (a step's title, not its demo's).
  if (where.ids?.length && ids[0] === where.ids[where.ids.length - 1]) s += 5;
  // Still a tie (a demo with its step's id and title): the shallower one is the step's.
  return s - ids.length / 100;
}

/** The last parse of each file, reused while its text is the same. */
const parsed = new Map<string, ts.SourceFile>();

function parse(fileName: string, code: string): ts.SourceFile {
  const old = parsed.get(fileName);
  if (old?.text === code) return old;
  const sf = ts.createSourceFile(fileName, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  parsed.set(fileName, sf);
  return sf;
}

/** A literal that may hold lesson text. */
interface Lit {
  node: ts.Node;
  kind: Found['kind'];
  /** The node to judge the fit by (an md`...` call, not its template). */
  outer: ts.Node;
  matches: (value: string) => boolean;
  source: () => string;
}

const literalsOf = new WeakMap<ts.SourceFile, Lit[]>();

/** Every string, template, and md`...` block in a file. */
function literals(sf: ts.SourceFile): Lit[] {
  const cached = literalsOf.get(sf);
  if (cached) return cached;
  const code = sf.text;
  const out: Lit[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isTaggedTemplateExpression(node)) {
      const t = node.template;
      if (ts.isIdentifier(node.tag) && node.tag.text === 'md') {
        out.push({
          node: t,
          kind: 'md',
          outer: node,
          matches: (v) => matchesWithHoles(node, () => dedent(cookedWithHoles(t)), v),
          source: () => dedent(rawSource(code, t)),
        });
      }
      // A different tag's text isn't lesson copy. Look inside its `${...}` parts only.
      if (ts.isTemplateExpression(t)) t.templateSpans.forEach((s) => visit(s.expression));
      return;
    }
    if (ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateExpression(node)) {
      out.push({ node, kind: 'template', outer: node, matches: (v) => matchesWithHoles(node, () => cookedWithHoles(node), v), source: () => rawSource(code, node) });
    } else if (ts.isStringLiteral(node) && !ts.isImportDeclaration(node.parent) && !ts.isExportDeclaration(node.parent)) {
      out.push({ node, kind: 'string', outer: node, matches: (v) => node.text === v, source: () => node.text });
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  literalsOf.set(sf, out);
  return out;
}

/** Every literal in `code` whose value is `value`, best fit first. */
export function findText(fileName: string, code: string, value: string, where: Where = {}): Found[] {
  const sf = parse(fileName, code);
  return literals(sf)
    .filter((l) => l.matches(value))
    .map((l) => ({
      start: l.node.getStart(sf),
      end: l.node.end,
      line: sf.getLineAndCharacterOfPosition(l.node.getStart(sf)).line + 1,
      kind: l.kind,
      source: l.source(),
      score: score(l.outer, where),
    }))
    .sort((a, b) => b.score - a.score);
}

/** `code` with the literal at `found` replaced by `edited`, written the way the original was. */
export function replaceText(code: string, found: Found, edited: string): string {
  const old = code.slice(found.start, found.end);
  let lit: string;
  if (found.kind === 'string') {
    const q0 = old[0] === '"' ? '"' : "'";
    const other = q0 === "'" ? '"' : "'";
    const q = edited.includes(q0) && !edited.includes(other) ? other : q0;
    const body = edited
      .replace(/\\/g, '\\\\')
      .replace(/\r?\n/g, '\\n')
      .split(q)
      .join('\\' + q);
    lit = q + body + q;
  } else if (found.kind === 'template') {
    lit = '`' + escapeTemplate(edited) + '`';
  } else {
    // md`...`: keep the block's layout (a newline after the backtick, the
    // indentation, and the closing line), so the diff shows only the words.
    const inner = old.slice(1, -1);
    const text = edited.replace(/\r\n/g, '\n').replace(/^\n+|\s+$/g, '');
    const lines = escapeTemplate(text).split('\n');
    const lineStart = code.lastIndexOf('\n', found.start) + 1;
    const lineIndent = /^[ \t]*/.exec(code.slice(lineStart))![0];
    if (!inner.startsWith('\n') && lines.length === 1) {
      lit = '`' + lines[0] + '`';
    } else {
      const body = inner.startsWith('\n') ? inner.slice(1) : inner;
      const indents = body
        .split('\n')
        .filter((l) => l.trim())
        .map((l) => /^ */.exec(l)![0].length);
      const indent = inner.startsWith('\n') && indents.length ? ' '.repeat(Math.min(...indents)) : lineIndent + '  ';
      const close = /\n[ \t]*$/.exec(inner)?.[0] ?? '\n' + lineIndent;
      lit = '`\n' + lines.map((l) => (l.trim() ? indent + l : '')).join('\n') + close + '`';
    }
  }
  return code.slice(0, found.start) + lit + code.slice(found.end);
}

/** Syntax errors in `code`, as "line: message". Empty when it parses. */
export function syntaxErrors(fileName: string, code: string): string[] {
  const sf = ts.createSourceFile(fileName, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const diags = (sf as unknown as { parseDiagnostics?: ts.Diagnostic[] }).parseDiagnostics ?? [];
  return diags.map((d) => `line ${sf.getLineAndCharacterOfPosition(d.start ?? 0).line + 1}: ${ts.flattenDiagnosticMessageText(d.messageText, ' ')}`);
}
