import { describe, expect, it } from 'vitest';
import { CURRICULA } from '../curricula';
import { LABS } from './index';
import { hasHintToggle, hintBlocks, md, withHints } from './md';
import { isWorksheet } from './types';

describe('withHints', () => {
  const body = md`
    The café Wi-Fi is **open**.

    :::guided
    1. Turn on packet capture for [[mallory]].
    2. Press **Alice signs in**.
    :::
    :::objective
    Catch Alice's login with [[mallory]]'s laptop.
    :::

    A **packet sniffer** keeps those frames.
  `;

  it('shows the guided blocks with hints on, and the objective blocks with hints off', () => {
    expect(withHints(body, true)).toBe(
      "The café Wi-Fi is **open**.\n\n1. Turn on packet capture for [[mallory]].\n2. Press **Alice signs in**.\n\nA **packet sniffer** keeps those frames.",
    );
    expect(withHints(body, false)).toBe("The café Wi-Fi is **open**.\n\nCatch Alice's login with [[mallory]]'s laptop.\n\nA **packet sniffer** keeps those frames.");
  });

  it('leaves a body with no blocks alone', () => {
    expect(withHints('Press **Go**.', false)).toBe('Press **Go**.');
  });

  it('lists the blocks and finds broken ones', () => {
    expect(hintBlocks(body)).toEqual({ blocks: ['guided', 'objective'] });
    expect(hintBlocks(':::guided\nPress Go.').error).toMatch(/never closes/);
    expect(hintBlocks('Press Go.\n:::').error).toMatch(/never opened/);
    expect(hintBlocks(':::guided\n:::objective\n:::').error).toMatch(/opens inside/);
    expect(hintBlocks(':::hint\nPress Go.\n:::').error).toMatch(/is not :::guided/);
  });
});

const cyber = new Set(CURRICULA.find((c) => c.id === 'cyber')!.labs);

describe.each(LABS.map((l) => [l.id, l] as const))('lab %s: step-by-step hints', (_id, lab) => {
  it('writes its hint blocks correctly, and only in step bodies', () => {
    for (const s of lab.steps) {
      expect(hintBlocks(s.body).error, s.id).toBeUndefined();
      const elsewhere = [...(s.goals ?? []).flatMap((g) => [g.label, g.hint ?? '']), ...(s.questions ?? []).map((q) => q.prompt)];
      for (const text of elsewhere) expect(text, s.id).not.toMatch(/^:::/m);
    }
  });

  it('reads the same with hints on or off outside its blocks, and never shows an empty step', () => {
    for (const s of lab.steps) {
      for (const on of [true, false]) {
        const text = withHints(s.body, on);
        expect(text, `${s.id} hints ${on ? 'on' : 'off'}`).not.toMatch(/^:::/m);
        if (s.body.trim()) expect(text.trim().length, `${s.id} hints ${on ? 'on' : 'off'}`).toBeGreaterThan(0);
      }
    }
  });

  // The cybersecurity labs all offer the switch: every step with goals says
  // how in a guided block, and what to get done in an objective block.
  if (cyber.has(lab.id) && !isWorksheet(lab)) {
    it('gives every step with goals a guided block and an objective block', () => {
      expect(hasHintToggle(lab)).toBe(true);
      for (const s of lab.steps) {
        if (!s.goals?.length) continue;
        const { blocks } = hintBlocks(s.body);
        expect(blocks, s.id).toContain('guided');
        expect(blocks, s.id).toContain('objective');
      }
    });
  }
});
