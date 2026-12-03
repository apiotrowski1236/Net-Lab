import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { findText, replaceText, syntaxErrors, type Found, type Where } from './copyEditSource';
import { LABS } from '../labs';
import { goalLabel } from '../labs/md';

const one = (code: string, value: string, where?: Where): Found => {
  const hits = findText('x.ts', code, value, where);
  expect(hits.length).toBeGreaterThan(0);
  if (hits.length > 1) expect(hits[0].score).toBeGreaterThan(hits[1].score);
  return hits[0];
};

describe('copy edit: finding and replacing lesson text', () => {
  it('rewrites an md block in place, keeping its indentation', () => {
    const code = [
      'const steps = [',
      '  {',
      "    id: 'tour',",
      '    body: md`',
      '      Click [[alice]].',
      '',
      '      Then **look**.',
      '    `,',
      '  },',
      '];',
      '',
    ].join('\n');
    const f = one(code, 'Click [[alice]].\n\nThen **look**.', { field: 'body', ids: ['tour'] });
    expect(f.kind).toBe('md');
    expect(f.source).toBe('Click [[alice]].\n\nThen **look**.');
    const next = replaceText(code, f, 'Click [[bob]].\n\nThen **look** again.\n');
    expect(next).toBe(code.replace('[[alice]]', '[[bob]]').replace('**look**.', '**look** again.'));
  });

  it('keeps ${...} parts as code', () => {
    const code = "const SITE = 'grades.school';\nconst body = md`\n  Visit ${SITE} now.\n`;\n";
    const f = one(code, 'Visit grades.school now.');
    expect(f.source).toBe('Visit ${SITE} now.');
    expect(replaceText(code, f, 'Open ${SITE} today.')).toBe(code.replace('Visit ${SITE} now.', 'Open ${SITE} today.'));
  });

  it('round-trips backticks in markdown code', () => {
    const code = 'const b = md`\n  Type \\`ping\\` here.\n`;\n';
    const f = one(code, 'Type `ping` here.');
    expect(f.source).toBe('Type `ping` here.');
    expect(replaceText(code, f, 'Type `ping 10.0.0.1` here.')).toBe('const b = md`\n  Type \\`ping 10.0.0.1\\` here.\n`;\n');
  });

  it('switches quotes when the new text has an apostrophe', () => {
    const code = "const g = { id: 'g1', label: 'Open the map' };\n";
    const f = one(code, 'Open the map', { field: 'label' });
    expect(replaceText(code, f, "Open Alice's laptop")).toBe(`const g = { id: 'g1', label: "Open Alice's laptop" };\n`);
    expect(replaceText(code, f, `Say "it's" here`)).toBe(`const g = { id: 'g1', label: 'Say "it\\'s" here' };\n`);
  });

  it('tells equal strings apart by the ids around them', () => {
    const code = "const s = [{ id: 'a', goals: [{ id: 'x', label: 'Done' }] }, { id: 'b', goals: [{ id: 'y', label: 'Done' }] }];\n";
    const f = one(code, 'Done', { field: 'label', ids: ['b', 'y'] });
    expect(f.start).toBeGreaterThan(code.indexOf("id: 'y'"));
  });

  it('does not match a template that is mostly ${...}', () => {
    expect(findText('x.ts', 'const t = `${a} ${b}`;\n', 'anything at all here')).toEqual([]);
  });

  it('reports syntax errors', () => {
    expect(syntaxErrors('x.ts', 'const a = `${;\n')).not.toEqual([]);
    expect(syntaxErrors('x.ts', 'const a = 1;\n')).toEqual([]);
  });
});

/** Every .ts file in src/labs, tests left out. */
function labFiles(dir = 'src/labs'): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? labFiles(p) : n.endsWith('.ts') && !n.endsWith('.test.ts') ? [p] : [];
  });
}

describe('copy edit on the real labs', () => {
  const files = labFiles().map((f) => ({ f, code: readFileSync(f, 'utf8') }));

  it('finds every step body and title, and writing one back unchanged leaves the file as it was', () => {
    const missing: string[] = [];
    for (const lab of LABS) {
      const own = files.filter((x) => x.f.startsWith(`src/labs/${lab.id}/`));
      for (const s of lab.steps) {
        const texts: [string, string | undefined, string[]][] = [
          ['body', s.body, [s.id]],
          ['title', s.title, [s.id]],
          ...(s.goals ?? []).flatMap((g) => [
            ['label', goalLabel(g, true), [s.id, g.id]] as [string, string, string[]],
            ['hint', g.hint, [s.id, g.id]] as [string, string | undefined, string[]],
          ]),
          ...(s.questions ?? []).map((q) => ['prompt', q.prompt, [s.id, q.id]] as [string, string, string[]]),
        ];
        for (const [field, value, ids] of texts) {
          if (!value) continue;
          const hits = own.flatMap((x) => findText(x.f, x.code, value, { field, ids }).map((h) => ({ ...h, ...x })));
          const best = Math.max(...hits.map((h) => h.score));
          const top = hits.filter((h) => h.score === best);
          if (top.length !== 1) {
            // Text from a shared file or built in code is fine, as long as it's rare.
            missing.push(`${lab.id}/${s.id} ${field} (${top.length})`);
            continue;
          }
          const h = top[0];
          // A quoted string is rewritten from its value, so an escape like \u2019 comes back as the character.
          if (h.kind !== 'string') expect(replaceText(h.code, h, h.source), `${lab.id}/${s.id} ${field}`).toBe(h.code);
        }
      }
    }
    expect(missing.filter((m) => / (body|title) /.test(m)), missing.join('\n')).toEqual([]);
  });
});
