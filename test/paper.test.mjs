import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ritagliLayout } from '../src/lib/paper.js';

test('ritagliLayout centra la parola e salta gli spazi', () => {
  const lettere = ritagliLayout('AB C', 100);
  assert.deepEqual(lettere.map((l) => l.ch), ['A', 'B', 'C']);
  const xs = lettere.map((l) => l.x);
  assert.ok(Math.abs(xs[0] + xs[2]) < 1e-9, 'simmetrica attorno a 0');
  assert.ok(xs[2] - xs[1] > xs[1] - xs[0], 'lo spazio lascia un vuoto');
});

test('ritagliLayout è deterministica e ruota poco', () => {
  assert.deepEqual(ritagliLayout('LORELLA', 80), ritagliLayout('LORELLA', 80));
  ritagliLayout('LORELLA', 80).forEach((l) => assert.ok(Math.abs(l.rot) <= 6));
});
