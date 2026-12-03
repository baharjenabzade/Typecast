import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanitize } from './sanitize.js';
import { EXAMPLE } from '../src/example.js';

test('keeps valid paths and defaults unknown kinds to outline', () => {
  const out = sanitize({
    name: 'Bell',
    note: 'a small bell',
    paths: [
      { kind: 'detail', d: 'M10 10 C20 20 30 20 40 10' },
      { kind: 'glow', d: 'M0 0 L5 5' },
    ],
  });
  assert.equal(out.paths.length, 2);
  assert.equal(out.paths[0].kind, 'detail');
  assert.equal(out.paths[1].kind, 'outline');
});

test('rejects path data that is not plain path commands', () => {
  const out = sanitize({
    paths: [
      { d: '<script>alert(1)</script>' },
      { d: 'M1e999 0 L5 5' },
      { d: 'L5 5 L6 6' },
      { d: 'M' },
      { d: 'M' + ' 1'.repeat(2000) },
      { d: 'M1 1 L2 2' },
    ],
  });
  assert.equal(out.name, 'Untitled');
  assert.deepEqual(out.paths, [{ kind: 'outline', d: 'M1 1 L2 2' }]);
});

test('caps the path count, rejects empty results, accepts the example', () => {
  const many = Array.from({ length: 200 }, () => ({ kind: 'outline', d: 'M1 1 L2 2' }));
  assert.equal(sanitize({ paths: many }).paths.length, 60);
  assert.throws(() => sanitize({ paths: [] }));
  assert.throws(() => sanitize(null));
  assert.equal(sanitize(EXAMPLE).paths.length, EXAMPLE.paths.length);
});
