import { PHOTO_META, type MetaEdit } from '../../demos/infoData';
import { pixelPrint, type MetadataState } from '../../demos/metadata';
import { picture, rawBytes } from '../../demos/pictures';
import type { MetadataSpec } from '../../demos/types';
import { Icon } from '../icons';
import { n, PictureCanvas } from './pictureParts';
import type { DemoViewProps } from './parts';

const PRINT = pixelPrint();

/** A photo with its metadata. Edit the metadata, and the picture's pixels stay the same. */
export function MetadataView({ state: s, send }: DemoViewProps<MetadataSpec, MetadataState>) {
  const p = picture('lake');
  const name = s.renamed ? PHOTO_META.newName : PHOTO_META.name;
  const edit = (k: MetaEdit, on: boolean, doLabel: string, undoLabel: string) => (
    <button class={`btn small meta-edit ${on ? 'on' : ''}`} aria-pressed={on} data-meta={k} onClick={() => send({ meta: k })}>
      {on ? undoLabel : doLabel}
    </button>
  );
  return (
    <div class="meta">
      <div class="meta-top">
        <figure class="pxfig meta-photo">
          <figcaption>The photo</figcaption>
          <PictureCanvas pic={p} label="A photo of a lake with mountains, a cabin, and a sailboat" />
        </figure>
        <table class="demo-table kv meta-table">
          <caption>Metadata</caption>
          <tbody>
            <tr class={s.renamed ? 'changed' : ''}>
              <th>File name</th>
              <td>{name}</td>
            </tr>
            <tr>
              <th>Date taken</th>
              <td>{PHOTO_META.taken}</td>
            </tr>
            <tr>
              <th>Camera</th>
              <td>{PHOTO_META.camera}</td>
            </tr>
            <tr class={s.noLocation ? 'changed' : ''}>
              <th>Location</th>
              <td>{s.noLocation ? <span class="muted">(none)</span> : PHOTO_META.location}</td>
            </tr>
            <tr class={s.tagged ? 'changed' : ''}>
              <th>Tags</th>
              <td>{s.tagged ? <span class="pill">{PHOTO_META.tag}</span> : <span class="muted">(none)</span>}</td>
            </tr>
            <tr>
              <th>Size</th>
              <td>
                {p.w} × {p.h} pixels
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="demo-row meta-edits">
        <span class="demo-label">Edit the metadata</span>
        {edit('tag', s.tagged, `Add the tag "${PHOTO_META.tag}"`, 'Remove the tag')}
        {edit('name', s.renamed, `Rename it ${PHOTO_META.newName}`, `Change the name back`)}
        {edit('location', s.noLocation, 'Delete the location', 'Put the location back')}
      </div>
      <div class="meta-checks" aria-live="polite">
        <p>
          <Icon name="check" size={14} /> <strong>The picture's data:</strong> {n(p.w * p.h)} pixels ({n(rawBytes(p))} bytes). Pixels changed by your edits: <strong>0</strong>. Pixel fingerprint: <code>{PRINT}</code>, the same as
          when you started.
        </p>
        <p>
          <Icon name="filter" size={14} /> <strong>Search your photos for "{PHOTO_META.tag}":</strong> {s.tagged ? `1 photo found, ${name}.` : 'no photos found.'}
        </p>
      </div>
    </div>
  );
}
