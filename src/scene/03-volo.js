// Scena 3: aereo di carta con i visi ai finestrini, nuvole e mare che scorrono.
import { el, set } from '../lib/svg.js';
import { PAPER_SHADOW } from '../lib/paper.js';
import { ease, jitter, lerp, progress, rand, wrap } from '../lib/stopmotion.js';
import { createFaceBadge } from '../lib/puppet.js';

const nuvola = (parent) => {
  const node = el('g', { filter: PAPER_SHADOW }, parent);
  for (const [cx, cy, r] of [[-70, 0, 60], [0, -30, 80], [80, 0, 60]]) el('circle', { cx, cy, r, fill: '#fffaf0' }, node);
  el('rect', { x: -130, y: 0, width: 270, height: 60, rx: 30, fill: '#fffaf0' }, node);
  return node;
};

const strato = (group, count, { seed, yMin, yMax, scala, velocita, spazio }) => Array.from({ length: count }, (_, i) => ({
  node: nuvola(group),
  x: i * spazio,
  y: lerp(yMin, yMax, rand(seed + i)),
  scala,
  velocita,
  giro: count * spazio,
}));

export const volo = {
  id: 'volo',
  duration: 10,
  create: (group, { famiglia, width, height, idPrefix }) => {
    el('rect', { width, height, fill: '#8ecae6' }, group);
    const nuvole = [
      ...strato(group, 5, { seed: 10, yMin: 200, yMax: 1400, scala: 0.6, velocita: 120, spazio: 320 }),
      ...strato(group, 4, { seed: 20, yMin: 300, yMax: 1500, scala: 1.1, velocita: 260, spazio: 420 }),
    ];
    el('rect', { y: 1600, width, height: height - 1600, fill: '#219ebc' }, group);
    const onde = Array.from({ length: 10 }, (_, i) => ({
      node: el('path', { d: 'M -40 0 Q 0 -25 40 0', stroke: '#fffaf0', 'stroke-width': 8, fill: 'none' }, group),
      x: i * 140,
      y: i % 2 ? 1700 : 1830,
    }));
    const aereo = el('g', { filter: PAPER_SHADOW }, group);
    el('polygon', { points: '-430,-90 450,0 -430,40', fill: '#fffaf0' }, aereo);
    el('polygon', { points: '-430,40 450,0 -300,170', fill: '#e9ecef' }, aereo);
    el('line', { x1: -430, y1: 40, x2: 450, y2: 0, stroke: '#ced4da', 'stroke-width': 4 }, aereo);
    famiglia.forEach((persona, i) => createFaceBadge(aereo, persona, { r: 58, cx: -330 + i * 140, cy: -25, idPrefix: `${idPrefix}-finestrino-${i}` }));

    return (t) => {
      nuvole.forEach((nuvolaInCielo) => {
        const x = wrap(nuvolaInCielo.x - t * nuvolaInCielo.velocita, nuvolaInCielo.giro, 200);
        set(nuvolaInCielo.node, { transform: `translate(${x}, ${nuvolaInCielo.y}) scale(${nuvolaInCielo.scala})` });
      });
      onde.forEach((onda) => set(onda.node, { transform: `translate(${wrap(onda.x - t * 300, 1400, 100)}, ${onda.y})` }));
      const entra = ease(progress(t, 0, 2.2));
      const esce = ease(progress(t, 7.8, 10));
      const x = lerp(-600, 540, entra) + lerp(0, 1200, esce);
      set(aereo, { transform: `translate(${x}, ${900 + Math.sin(t * 3) * 30 + jitter('aereo', t, 4)}) rotate(${Math.sin(t * 2) * 4 - esce * 8}) scale(1.15)` });
    };
  },
};
