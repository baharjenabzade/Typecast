import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, drawingsFor, findCategory, handmadeFor, illustrationsFor } from './reference.js';

test('matches object names and plain plurals, case and spacing ignored', () => {
  assert.equal(findCategory('Teapot'), 'teapot');
  assert.equal(findCategory('teapots'), 'teapot');
  assert.equal(findCategory('benches'), 'bench');
  assert.equal(findCategory('  hot   air balloon '), 'hot air balloon');
  assert.equal(findCategory('poodle'), null);
  assert.equal(findCategory('salt'), 'salt'); // a hand-drawn object that Quick, Draw! lacks
  assert.equal(findCategory('stars'), 'star');
});

test('every object has drawings that are plain path data in the 0..100 box', () => {
  assert.equal(CATEGORIES.length, 407); // 345 doodle objects plus the hand-drawn and poster-only ones
  assert.equal(handmadeFor('flower').length, 3);
  for (const name of CATEGORIES) {
    const ds = [...drawingsFor(name), ...handmadeFor(name)];
    assert.ok(ds.length || illustrationsFor(name).length, name);
    for (const d of ds) assert.match(d, /^M[\dML ]+$/, name);
  }
});
