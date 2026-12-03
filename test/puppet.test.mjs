import { test } from 'node:test';
import assert from 'node:assert/strict';
import { facePath, faceSource, jump, walk } from '../src/lib/puppet.js';

test('facePath punta al viso scontornato in private/visi', () => {
  assert.equal(facePath('giulia', 1), 'private/visi/giulia-1.png');
  assert.equal(facePath('silvia', 2), 'private/visi/silvia-2.png');
});

test('faceSource usa la seconda espressione solo se esiste', () => {
  const sola = { visi: ['a.png', null] };
  assert.equal(faceSource(sola, 1), 'a.png');
  assert.equal(faceSource(sola, 2), 'a.png');
  const doppia = { visi: ['a.png', 'b.png'] };
  assert.equal(faceSource(doppia, 2), 'b.png');
  assert.equal(faceSource({ visi: [null, null] }, 1), null);
});

test('walk è simmetrico e parte da fermo', () => {
  const start = walk(0);
  assert.equal(start.gambaSx, 0);
  const mid = walk(0.1, 0.5);
  assert.equal(mid.gambaSx, -mid.gambaDx);
  assert.ok(mid.y <= 0);
});

test('jump resta sopra il suolo e non supera l\'altezza', () => {
  for (let t = 0; t < 2; t += 0.05) {
    const y = jump(t, 0.3, 60);
    assert.ok(y <= 0 && y >= -60);
  }
});
