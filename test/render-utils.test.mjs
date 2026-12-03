import { test } from 'node:test';
import assert from 'node:assert/strict';
import { audioPlan, faceJobs, frameTimes, missingFiles, validateCut } from '../src/lib/render-utils.mjs';

test('validateCut', () => {
  assert.equal(validateCut({ inizio: 10, fine: 115 }, 200), null);
  assert.match(validateCut({ inizio: 50, fine: 40 }, 200), /audio\.fine/);
  assert.match(validateCut({ inizio: 0, fine: 250 }, 200), /durata dell'MP3/);
  assert.match(validateCut({ inizio: -1, fine: 10 }, 200), /audio\.inizio/);
});

test('missingFiles nomina persona e file', () => {
  const config = { audio: { file: 'private/a.mp3' } };
  const famiglia = [{ id: 'giulia', nome: 'Giulia', foto1: 'private/foto/giulia-1.jpg', foto2: 'private/foto/giulia-2.jpg' }];
  const nessuno = () => false;
  const errors = missingFiles({ config, famiglia, needAudio: true, needPhotos: true }, nessuno);
  assert.equal(errors.length, 3);
  assert.match(errors[0], /private\/a\.mp3/);
  assert.match(errors[1], /Giulia.*giulia-1\.jpg/);
  assert.match(errors[2], /Giulia.*private\/visi\/giulia-1\.png.*npm run visi/);
  assert.deepEqual(missingFiles({ config, famiglia, needAudio: false, needPhotos: false }, nessuno), []);
  const soloPrima = (path) => path.endsWith('-1.jpg') || path.endsWith('-1.png') || path.endsWith('.mp3');
  assert.deepEqual(missingFiles({ config, famiglia, needAudio: true, needPhotos: true }, soloPrima), []);
});

test('faceJobs: un viso per foto, con indice e uscita', () => {
  const famiglia = [
    { id: 'roberto', foto1: 'private/foto/r.jpeg', viso1: 0, foto2: 'private/foto/rl.jpeg', viso2: 1 },
    { id: 'giulia', foto1: 'private/foto/g.jpeg', viso1: 1, foto2: null },
  ];
  assert.deepEqual(faceJobs(famiglia), [
    { foto: 'private/foto/r.jpeg', uscita: 'private/visi/roberto-1.png', indice: 0 },
    { foto: 'private/foto/rl.jpeg', uscita: 'private/visi/roberto-2.png', indice: 1 },
    { foto: 'private/foto/g.jpeg', uscita: 'private/visi/giulia-1.png', indice: 1 },
  ]);
  assert.equal(faceJobs([{ id: 'x', foto1: 'a.jpg' }])[0].indice, 0);
});

test('audioPlan: taglio lungo, corto, scena oltre la fine', () => {
  const audio = { inizio: 10, fine: 115, fadeIn: 0.5, fadeOut: 3 };
  assert.deepEqual(audioPlan(audio, 0, 105, true), {
    start: 10,
    length: 105,
    filter: 'afade=t=in:st=0:d=0.5,afade=t=out:st=102:d=3',
  });
  const corto = audioPlan({ ...audio, fine: 60 }, 0, 105, true);
  assert.equal(corto.length, 50);
  assert.match(corto.filter, /st=47:d=3/);
  assert.deepEqual(audioPlan(audio, 80, 25, false), { start: 90, length: 25, filter: null });
  assert.equal(audioPlan({ ...audio, fine: 60 }, 80, 25, false), null);
});

test('frameTimes: numero esatto di fotogrammi', () => {
  assert.equal(frameTimes({ from: 0, duration: 105, fps: 30, provino: false }).length, 3150);
  const scena = frameTimes({ from: 67, duration: 25, fps: 30, provino: false });
  assert.equal(scena.length, 750);
  assert.equal(scena[0], 67);
  assert.ok(scena.at(-1) < 92);
  assert.deepEqual(frameTimes({ from: 0, duration: 3.5, fps: 30, provino: true }), [0, 1, 2, 3]);
});
