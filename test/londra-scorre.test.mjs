import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAUSE, tempoInMoto } from '../src/scene/05-londra-scorre.js';

test('tempoInMoto si ferma nelle pause per le foto ricordo', () => {
  assert.deepEqual(PAUSE, [[8, 9.5], [16, 17.5]]);
  assert.equal(tempoInMoto(5), 5);
  assert.equal(tempoInMoto(9), 8);
  assert.equal(tempoInMoto(9.5), 8);
  assert.equal(tempoInMoto(12), 10.5);
  assert.equal(tempoInMoto(20), 17);
});
