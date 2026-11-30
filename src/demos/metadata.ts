import { picture } from './pictures';
import type { MetaEdit } from './infoData';
import type { DemoFacts, DemoModel, MetadataSpec } from './types';

export interface MetadataState {
  tagged: boolean;
  renamed: boolean;
  /** The location was deleted. */
  noLocation: boolean;
  /** Every edit made at least once. */
  done: MetaEdit[];
}

const KEY: Record<MetaEdit, 'tagged' | 'renamed' | 'noLocation'> = { tag: 'tagged', name: 'renamed', location: 'noLocation' };

/**
 * A short fingerprint of the photo's pixels, so the view can show it staying
 * the same through every metadata edit. Metadata edits never touch the pixels,
 * so it never changes.
 */
export function pixelPrint(): string {
  let h = 2166136261;
  for (const c of picture('lake').px) for (const v of c) h = Math.imul(h ^ v, 16777619) >>> 0;
  return h.toString(16).padStart(8, '0').toUpperCase();
}

export const metadataModel: DemoModel<MetadataSpec, MetadataState> = {
  init: () => ({ tagged: false, renamed: false, noLocation: false, done: [] }),
  apply(_spec, s, input) {
    if (!('meta' in input) || !(input.meta in KEY)) return s;
    const k = KEY[input.meta];
    return { ...s, [k]: !s[k], done: s.done.includes(input.meta) ? s.done : [...s.done, input.meta] };
  },
  facts(_spec, s) {
    const f: DemoFacts = { tagged: s.tagged, renamed: s.renamed, noLocation: s.noLocation, edits: s.done.length, pixelsChanged: 0 };
    for (const e of s.done) f[`did:${e}`] = true;
    return f;
  },
};
