import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ease, jitter, pop, progress, rand, step, wrap } from '../src/lib/stopmotion.js';

test('step tiene la posa per tutto il passo', () => {
  assert.equal(step(0), 0);
  assert.equal(step(1 / 30), 0);
  assert.equal(step(2 / 30), 0);
  assert.equal(step(3 / 30), 1 / 12);
  assert.equal(step(1 / 12), 1 / 12);
  assert.equal(step(1), 1);
});

test('due fotogrammi a 30 fps nello stesso passo danno lo stesso tempo', () => {
  for (let i = 0; i < 300; i += 1) {
    const a = step(i / 30);
    const b = step((i + 1) / 30);
    assert.ok(b === a || b - a > 0.08, `fotogrammi ${i} e ${i + 1}`);
  }
});

test('rand resta tra 0 e 1', () => {
  for (let seed = -500; seed < 500; seed += 1) {
    const value = rand(seed);
    assert.ok(value >= 0 && value < 1, `seed ${seed}`);
  }
});

test('jitter è deterministico, limitato e varia tra le pose', () => {
  const first = jitter('roberto-testa', 0.5, 3);
  assert.equal(jitter('roberto-testa', 0.5, 3), first);
  const values = Array.from({ length: 24 }, (_, i) => jitter('roberto-testa', i / 12, 3));
  values.forEach((value) => assert.ok(Math.abs(value) <= 3));
  assert.ok(new Set(values).size > 20);
  assert.notEqual(jitter('lorella-testa', 0.5, 3), first);
});

test('progress, ease e pop', () => {
  assert.equal(progress(5, 0, 10), 0.5);
  assert.equal(progress(-1, 0, 10), 0);
  assert.equal(progress(11, 0, 10), 1);
  assert.equal(ease(0), 0);
  assert.equal(ease(0.5), 0.5);
  assert.equal(ease(1), 1);
  assert.equal(pop(0.9, 1), 0);
  assert.equal(pop(2, 1), 1);
  assert.ok(pop(1.3, 1) > 0.5);
});

test('wrap riporta il valore nel giro', () => {
  assert.equal(wrap(5, 10), 5);
  assert.equal(wrap(-3, 10), 7);
  assert.equal(wrap(23, 10, 2), 1);
});
