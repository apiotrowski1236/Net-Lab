/**
 * Copy edit mode's dev-server endpoints. `npm run dev` only: the plugin in
 * vite.config.ts loads this file through Vite and passes it each request. A
 * built site has no server to write files, and the page hides the switch
 * outside dev.
 *
 *   POST /__copy-edit/source  { lab, value, field?, ids? }          -> { file, line, source }
 *   POST /__copy-edit/save    { lab, value, field?, ids?, source }  -> { file, line }
 *
 * `value` is the text as the page has it. The server finds the one literal in
 * src/labs that makes it (the lab's own folder first), and on save writes the
 * edited text back there. Vite sees the file change and reloads the lab.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { findText, replaceText, syntaxErrors, type Found, type Where } from './copyEditSource';

interface Request extends Where {
  lab?: unknown;
  value?: unknown;
  source?: unknown;
}

export interface Reply {
  status: number;
  body: { error?: string; file?: string; line?: number; source?: string; kind?: string };
}

/** The .ts files under `dir`, tests left out. */
function tsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...tsFiles(path));
    else if (name.endsWith('.ts') && !name.endsWith('.test.ts')) out.push(path);
  }
  return out;
}

/** Answer one request. `action` is 'source' or 'save'. */
export function handle(root: string, action: string, raw: string): Reply {
  let body: Request;
  try {
    body = JSON.parse(raw);
  } catch {
    return { status: 400, body: { error: 'Bad request' } };
  }
  const { lab, value } = body;
  if (typeof lab !== 'string' || !/^[a-z0-9-]+$/.test(lab) || typeof value !== 'string' || !value) return { status: 400, body: { error: 'Bad request' } };
  const where: Where = {
    field: typeof body.field === 'string' ? body.field : undefined,
    ids: Array.isArray(body.ids) ? body.ids.filter((x): x is string => typeof x === 'string') : undefined,
  };

  const labsDir = resolve(root, 'src/labs');
  const own = join(labsDir, lab);
  // The lab's own folder first, then the shared files at the top of src/labs (not other labs' folders).
  const shared = readdirSync(labsDir)
    .filter((n) => n.endsWith('.ts') && !n.endsWith('.test.ts'))
    .map((n) => join(labsDir, n));
  const groups = [tsFiles(own), shared];
  let hits: (Found & { file: string; code: string })[] = [];
  for (const files of groups) {
    for (const file of files) {
      const code = readFileSync(file, 'utf8');
      for (const f of findText(file, code, value, where)) hits.push({ ...f, file, code });
    }
    if (hits.length) break;
  }
  if (!hits.length) return { status: 404, body: { error: "Couldn't find this text in src/labs. It's probably built in code (joined strings or a helper), so edit it in the source file." } };
  const best = Math.max(...hits.map((h) => h.score));
  hits = hits.filter((h) => h.score === best);
  const at = (h: { file: string; line: number }) => `${relative(root, h.file)}:${h.line}`;
  if (hits.length > 1) return { status: 409, body: { error: `This exact text is in ${hits.length} places (${hits.slice(0, 4).map(at).join(', ')}${hits.length > 4 ? ', ...' : ''}). Edit it in the source file.` } };
  const hit = hits[0];
  const file = relative(root, hit.file);

  if (action === 'source') return { status: 200, body: { file, line: hit.line, source: hit.source, kind: hit.kind } };
  if (action !== 'save') return { status: 404, body: { error: 'Unknown copy-edit request' } };
  if (typeof body.source !== 'string' || !body.source.trim()) return { status: 400, body: { error: 'The new text is empty.' } };
  if (body.source === hit.source) return { status: 200, body: { file, line: hit.line } };
  const next = replaceText(hit.code, hit, body.source);
  const errors = syntaxErrors(hit.file, next);
  if (errors.length) return { status: 422, body: { error: `Not saved: the file wouldn't parse (${errors[0]}). Check for a broken \${...}.` } };
  writeFileSync(hit.file, next);
  return { status: 200, body: { file, line: hit.line } };
}
