// Monta lo stage SVG, prepara famiglia e scene, espone window.render(t) per anteprima e cattura.
import { createTimeline } from './lib/timeline.js';
import { step } from './lib/stopmotion.js';
import { el } from './lib/svg.js';
import { addGrain, addPaperDefs } from './lib/paper.js';
import { scenes } from './scene/index.js';
import { facePath } from './lib/puppet.js';

const WIDTH = 1080;
const HEIGHT = 1920;

// Visi scontornati da npm run visi; quelli che mancano diventano segnaposto.
const loadImage = (src) => new Promise((resolve) => {
  const image = new Image();
  image.onload = () => resolve(src);
  image.onerror = () => resolve(null);
  image.src = src;
});

const loadFamily = async () => {
  const famiglia = await (await fetch('./famiglia.json')).json();
  return Promise.all(famiglia.map(async (persona) => ({
    ...persona,
    visi: [
      await loadImage(`../${facePath(persona.id, 1)}`),
      persona.foto2 ? await loadImage(`../${facePath(persona.id, 2)}`) : null,
    ],
  })));
};

const start = async () => {
  const svg = el('svg', { viewBox: `0 0 ${WIDTH} ${HEIGHT}`, width: WIDTH, height: HEIGHT, role: 'img', 'aria-label': 'Animazione del regalo' }, document.getElementById('stage'));
  addPaperDefs(svg);
  const famiglia = await loadFamily();
  const timeline = createTimeline(scenes);
  const layers = timeline.scenes.map((scene) => {
    const group = el('g', { 'data-scena': scene.id, display: 'none' }, svg);
    return { group, update: scene.create(group, { famiglia, width: WIDTH, height: HEIGHT, idPrefix: scene.id }) };
  });
  addGrain(svg, WIDTH, HEIGHT);

  let current = -1;
  window.render = (t) => {
    const { scene, local } = timeline.at(t);
    const index = timeline.scenes.indexOf(scene);
    if (index !== current) {
      layers.forEach((layer, i) => layer.group.setAttribute('display', i === index ? 'inline' : 'none'));
      current = index;
    }
    layers[index].update(step(local));
    return scene.id;
  };
  window.timeline = {
    total: timeline.total,
    scenes: timeline.scenes.map(({ id, start: from, duration }) => ({ id, start: from, duration })),
  };
  window.render(0);
  await document.fonts.ready;
};

window.ready = start();
