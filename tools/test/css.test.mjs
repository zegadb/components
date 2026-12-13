// css/components.css: rectangular chrome adopts progressive native CSS squircles
// inside @supports (corner-shape: squircle) with 1.5x scaled radii; true circles,
// full pills and the 8 px pain-square swatch stay round / crisp.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const CSS = readFileSync(new URL('../../css/components.css', import.meta.url), 'utf8');

test('components.css: rectangular surfaces use progressive squircles with scaled radii; circles and pills stay round', () => {
  const start = CSS.indexOf('@supports (corner-shape: squircle)');
  assert.ok(start >= 0, 'components.css has an @supports (corner-shape: squircle) block');
  const block = CSS.slice(start);

  const mdRule = block.match(/([^@{}]+)\{\s*corner-shape:\s*squircle;\s*border-radius:\s*9px;\s*\}/);
  assert.ok(mdRule, '6 px rectangular surfaces scale to 9 px squircles');
  for (const sel of [
    '.zc-legend',
    '.zc-view-toggle',
    '.zc-map-type-toggle',
    '.zc-imagery-cap-note',
    '.zc-body-label',
    '.zc-body-key',
    '.zc-body-controls',
  ]) {
    assert.ok(mdRule[1].includes(sel), `${sel} adopts 9 px squircle`);
  }

  const smRule = block.match(/([^@{}]+)\{\s*corner-shape:\s*squircle;\s*border-radius:\s*6px;\s*\}/);
  assert.ok(smRule, '4 px rectangular surfaces scale to 6 px squircles');
  for (const sel of ['.zc-imagery-cap-note-map', '.zc-imagery-credit:not([data-compact="true"])']) {
    assert.ok(smRule[1].includes(sel), `${sel} adopts 6 px squircle`);
  }

  // True circles (50%), full pills (.zc-legend-bar, compact .zc-imagery-credit), and the
  // 8 px pain-square swatch must not be blunted by corner-shape: squircle.
  for (const keepRound of [
    '.zc-legend-bar',
    '.zc-imagery-credit-toggle',
    '.zc-body-swatch',
    '.zc-body-loading-ring',
  ]) {
    assert.ok(!block.includes(keepRound), `${keepRound} stays out of @supports (corner-shape: squircle)`);
  }
  assert.ok(
    !block.match(/\.zc-imagery-credit(?!:not\(\[data-compact="true"\]\))(?![\w-])/),
    '.zc-imagery-credit rule excludes [data-compact="true"] so the compact pill stays round',
  );
});
