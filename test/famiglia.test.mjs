import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const famiglia = JSON.parse(await readFile(new URL('../src/famiglia.json', import.meta.url), 'utf8'));

test('ordine, altezze e colori come da spec', () => {
  assert.deepEqual(famiglia.map((p) => p.id), ['roberto', 'lorella', 'giulia', 'silvia']);
  assert.deepEqual(famiglia.map((p) => p.altezza), [1, 0.92, 0.72, 0.58]);
  assert.deepEqual(famiglia.map((p) => p.colore), ['#355070', '#e56b6f', '#8ecae6', '#ffafcc']);
});

test('ogni persona dice quale viso prendere dalla foto', () => {
  famiglia.forEach((p) => {
    assert.ok(Number.isInteger(p.viso1), p.id);
    if (p.foto2) assert.ok(Number.isInteger(p.viso2), p.id);
    assert.equal(p.centro, undefined, p.id);
  });
});
