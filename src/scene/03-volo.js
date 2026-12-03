// Scena 3: aereo di carta con i visi a bordo, cielo a bande, nuvole e onde a strati che scorrono.
import { el, set } from '../lib/svg.js';
import { P, PAPER_SHADOW } from '../lib/paper.js';
import { nuvola, onde } from '../lib/paesaggio.js';
import { ease, jitter, lerp, progress, rand, wrap } from '../lib/stopmotion.js';
import { createFaceBadge } from '../lib/puppet.js';

const BANDE = [P.sky, '#ffd6c9', P.peach, '#f9c6c9', '#f7b9c0'];

const strato = (group, count, { seed, yMin, yMax, scala, velocita, spazio, colore }) => Array.from({ length: count }, (_, i) => ({
  node: nuvola(group, colore),
  x: i * spazio,
  y: lerp(yMin, yMax, rand(seed + i)),
  scala,
  velocita,
  giro: count * spazio,
}));

export const volo = {
  id: 'volo',
  duration: 12,
  create: (group, { famiglia, width, height }) => {
    BANDE.forEach((fill, i) => el('rect', { y: i * 300, width, height: height - i * 300, fill, filter: PAPER_SHADOW }, group));
    const nuvole = [
      ...strato(group, 5, { seed: 10, yMin: 200, yMax: 1300, scala: 0.6, velocita: 120, spazio: 320, colore: '#fff4ee' }),
      ...strato(group, 4, { seed: 20, yMin: 300, yMax: 1450, scala: 1.1, velocita: 260, spazio: 420, colore: P.cream }),
    ];
    const mare = [
      onde(group, { base: 1580, color: P.sea, velocita: 160, width, height }),
      onde(group, { base: 1690, color: '#5e9fa8', velocita: 260, width, height }),
      onde(group, { base: 1800, color: P.teal, velocita: 380, width, height }),
    ];
    const aereo = el('g', { filter: PAPER_SHADOW }, group);
    el('polygon', { points: '-470,-60 470,30 -470,90', fill: P.cream }, aereo);
    el('polygon', { points: '-470,90 470,30 -300,240', fill: '#efe6dc' }, aereo);
    el('line', { x1: -470, y1: 90, x2: 470, y2: 30, stroke: '#d8c9b8', 'stroke-width': 5 }, aereo);
    famiglia.forEach((persona, i) => {
      const r = 100 - i * 5;
      createFaceBadge(aereo, persona, { r, cx: -330 + i * 205, cy: -40 - r * 1.2 + i * 12 });
    });

    return (t) => {
      nuvole.forEach((n) => {
        const x = wrap(n.x - t * n.velocita, n.giro, 200);
        set(n.node, { transform: `translate(${x}, ${n.y}) scale(${n.scala})` });
      });
      mare.forEach((onda) => onda.aggiorna(t));
      const entra = ease(progress(t, 0, 2.2));
      const esce = ease(progress(t, 9.8, 12));
      const x = lerp(-600, 540, entra) + lerp(0, 1200, esce);
      set(aereo, { transform: `translate(${x}, ${940 + Math.sin(t * 3) * 30 + jitter('aereo', t, 4)}) rotate(${-6 + Math.sin(t * 2) * 4 - esce * 8})` });
    };
  },
};
