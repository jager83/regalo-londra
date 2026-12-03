import { test } from 'node:test';
import assert from 'node:assert/strict';
import { faceLayout, faceSource, jump, walk } from '../src/lib/puppet.js';

test('faceLayout centra il punto scelto della foto nell\'ovale', () => {
  const verticale = faceLayout({ w: 100, h: 200 }, { centro: [0.5, 0.5], zoom: 1 }, 50);
  assert.deepEqual(verticale, { x: -50, y: -100, width: 100, height: 200 });
  const orizzontale = faceLayout({ w: 400, h: 200 }, { centro: [0.25, 0.5], zoom: 2 }, 50);
  assert.deepEqual(orizzontale, { x: -50, y: -50, width: 200, height: 100 });
});

test('faceSource usa la seconda foto solo se esiste', () => {
  const base = { centro: [0.5, 0.4], zoom: 2, dims1: { src: 'a', w: 1, h: 1 }, dims2: null };
  assert.equal(faceSource(base, 2).dims.src, 'a');
  const doppia = { ...base, dims2: { src: 'b', w: 1, h: 1 }, centro2: [0.3, 0.3] };
  assert.equal(faceSource(doppia, 2).dims.src, 'b');
  assert.deepEqual(faceSource(doppia, 2).framing, { centro: [0.3, 0.3], zoom: 2 });
  assert.equal(faceSource(doppia, 1).dims.src, 'a');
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
