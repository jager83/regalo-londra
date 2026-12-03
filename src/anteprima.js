// Anteprima in tempo reale con audio tagliato; in modalità ?cattura solo lo stage.
import './main.js';
import { clamp01 } from './lib/stopmotion.js';

const cattura = new URLSearchParams(location.search).has('cattura');
document.body.classList.toggle('is-cattura', cattura);

window.setEtichetta = (label) => {
  const node = document.getElementById('etichetta');
  node.hidden = !label;
  node.textContent = label ?? '';
};

const setupPreview = async () => {
  await window.ready;
  const config = await (await fetch('../config.json')).json();
  const audio = document.getElementById('audio');
  const play = document.getElementById('play');
  const range = document.getElementById('tempo');
  const ora = document.getElementById('ora');
  const stage = document.getElementById('stage');
  const { total } = window.timeline;
  audio.src = `../${config.audio.file}`;
  range.max = total;

  const fit = () => {
    stage.style.transform = `scale(${Math.min((innerHeight - 56) / 1920, innerWidth / 1080)})`;
  };
  fit();
  addEventListener('resize', fit);

  let playing = false;
  let audioOk = false;
  let offset = 0;
  let startedAt = 0;
  const currentTime = () => (audioOk ? audio.currentTime - config.audio.inizio : offset + (performance.now() - startedAt) / 1000);

  const show = (t) => {
    window.render(t);
    range.value = t;
    ora.value = `${t.toFixed(2)} s`;
  };

  const tick = () => {
    if (!playing) return;
    const t = currentTime();
    if (t >= total) {
      playing = false;
      audio.pause();
      return;
    }
    // Stesse sfumate del video generato (afade in render.mjs).
    audio.volume = Math.min(clamp01(t / config.audio.fadeIn), clamp01((total - t) / config.audio.fadeOut));
    show(t);
    requestAnimationFrame(tick);
  };

  const startAt = async (t) => {
    offset = t;
    startedAt = performance.now();
    audio.currentTime = config.audio.inizio + t;
    audioOk = await audio.play().then(() => true, () => false);
  };

  play.addEventListener('click', async () => {
    playing = !playing;
    if (!playing) {
      audio.pause();
      return;
    }
    await startAt(Number(range.value));
    tick();
  });

  range.addEventListener('input', async () => {
    const t = Number(range.value);
    show(t);
    if (playing) await startAt(t);
  });
};

if (!cattura) await setupPreview();
