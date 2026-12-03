import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTimeline } from '../src/lib/timeline.js';

const fake = (id, duration) => ({ id, duration, create: () => () => {} });
const timeline = createTimeline([fake('a', 2), fake('b', 3), fake('c', 5)]);

test('le scene si susseguono senza buchi', () => {
  assert.deepEqual(timeline.scenes.map((s) => s.start), [0, 2, 5]);
  assert.equal(timeline.total, 10);
});

test('at trova scena e tempo locale', () => {
  assert.deepEqual([timeline.at(0).scene.id, timeline.at(0).local], ['a', 0]);
  assert.deepEqual([timeline.at(2).scene.id, timeline.at(2).local], ['b', 0]);
  assert.equal(timeline.at(6.5).scene.id, 'c');
  assert.equal(timeline.at(6.5).local, 1.5);
});

test('tempo fuori intervallo: primo o ultimo fotogramma', () => {
  assert.deepEqual([timeline.at(-4).scene.id, timeline.at(-4).local], ['a', 0]);
  const fine = timeline.at(99);
  assert.equal(fine.scene.id, 'c');
  assert.ok(fine.local < 5 && fine.local > 4.99);
});

test('durata non valida', () => {
  assert.throws(() => createTimeline([fake('x', 0)]), /durata/);
  assert.throws(() => createTimeline([fake('x', Number.NaN)]), /durata/);
});
