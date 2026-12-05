import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toPng } from './judge.js';
import { keyFor } from './store.js';
import { sanitize } from './sanitize.js';
import { EXAMPLES } from '../src/example.js';

test('draws paths to a PNG for the judge', () => {
  const png = Buffer.from(toPng(EXAMPLES[0].paths), 'base64');
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
});

test('every worked example passes the same checks as model output', () => {
  for (const ex of EXAMPLES) assert.equal(sanitize(ex).paths.length, ex.paths.length, ex.word);
});

test('saved sketches are keyed by the word, case and spacing ignored', () => {
  assert.equal(keyFor('  Hot   Air Balloon '), keyFor('hot air balloon'));
});

test('an object tries each kind of reference once, then keeps the best-rated one', async () => {
  const { pickKind } = await import('./sketch.js');
  assert.equal(pickKind('flower', {}), 'illustration');
  assert.equal(pickKind('flower', { illustration: { n: 1, sum: 6 } }), 'handmade');
  assert.equal(pickKind('flower', { illustration: { n: 2, sum: 12 }, handmade: { n: 1, sum: 8 }, doodle: { n: 1, sum: 5 } }), 'handmade');
  assert.equal(pickKind('salt', {}), 'handmade'); // the only kind it has
  assert.equal(pickKind('poodle', {}), 'none');
});
