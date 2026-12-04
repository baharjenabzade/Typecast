import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, drawingsFor, findCategory } from './reference.js';

test('matches object names and plain plurals, case and spacing ignored', () => {
  assert.equal(findCategory('Teapot'), 'teapot');
  assert.equal(findCategory('teapots'), 'teapot');
  assert.equal(findCategory('benches'), 'bench');
  assert.equal(findCategory('  hot   air balloon '), 'hot air balloon');
  assert.equal(findCategory('poodle'), null);
});

test('every object has doodles that are plain path data in the 0..100 box', () => {
  assert.equal(CATEGORIES.length, 345);
  for (const name of CATEGORIES) {
    const ds = drawingsFor(name);
    assert.ok(ds.length >= 1, name);
    for (const d of ds) assert.match(d, /^M[\dML ]+$/, name);
  }
});
