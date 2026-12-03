import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { LONDRA, scenes } from '../src/scene/index.js';

const ORDINE = ['apertura', 'valigia', 'volo', 'londra-popup', 'londra-scorre', 'festa', 'biglietto'];
const totale = scenes.reduce((sum, scene) => sum + scene.duration, 0);

test('scene nell\'ordine concordato', () => {
  assert.deepEqual(scenes.map((scene) => scene.id), ORDINE);
  scenes.forEach((scene) => assert.equal(typeof scene.create, 'function', scene.id));
});

test('durata totale tra 100 e 115 secondi', () => {
  assert.ok(totale >= 100 && totale <= 115, `totale ${totale}`);
});

test('Londra almeno il 40%', () => {
  const londra = scenes.filter((scene) => LONDRA.includes(scene.id)).reduce((sum, scene) => sum + scene.duration, 0);
  assert.ok(londra / totale >= 0.4, `${londra}/${totale}`);
});

test('Londra che scorre parte sul secondo ritornello (1:05) e il biglietto dura 13 s', () => {
  const inizio = scenes.slice(0, scenes.findIndex((scene) => scene.id === 'londra-scorre')).reduce((sum, scene) => sum + scene.duration, 0);
  assert.equal(inizio, 65);
  assert.equal(scenes.at(-1).duration, 13);
});

test('la canzone copre tutto il video e sfuma negli ultimi 6 secondi', async () => {
  const { audio } = JSON.parse(await readFile(new URL('../config.json', import.meta.url), 'utf8'));
  assert.equal(audio.fine - audio.inizio, totale);
  assert.equal(audio.fadeOut, 6);
});
