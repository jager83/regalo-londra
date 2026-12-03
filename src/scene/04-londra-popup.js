// Scena 4: Londra si apre come un libro pop-up; la famiglia arriva sul bus.
import { el, set } from '../lib/svg.js';
import { P, PAPER_SHADOW, ritagli } from '../lib/paper.js';
import { nuvola, onde, sole } from '../lib/paesaggio.js';
import { ease, jitter, lerp, pop, progress } from '../lib/stopmotion.js';
import { createFaceBadge } from '../lib/puppet.js';
import { bigBen, bus, cabina, towerBridge } from '../lib/londra.js';

export const londraPopup = {
  id: 'londra-popup',
  duration: 25,
  create: (group, { famiglia, width, height }) => {
    el('rect', { width, height, fill: P.sky }, group);
    set(sole(group, 0.9), { transform: 'translate(820, 720)' });
    set(nuvola(group), { transform: 'translate(230, 620) scale(0.8)' });
    const ponte = towerBridge(group);
    const fiume = [
      onde(group, { base: 1190, color: P.sea, velocita: 60, width, height }),
      onde(group, { base: 1260, color: '#5e9fa8', velocita: 100, width, height }),
    ];
    el('polygon', { points: `0,1560 ${width / 2},1620 ${width},1560 ${width},${height} 0,${height}`, fill: P.sage, filter: PAPER_SHADOW }, group);
    el('line', { x1: width / 2, y1: 1620, x2: width / 2, y2: height, stroke: P.teal, 'stroke-width': 6 }, group);
    const torre = bigBen(group);
    const cabinaRossa = cabina(group);
    const autobus = bus(group);
    famiglia.forEach((persona, i) => createFaceBadge(autobus.node, persona, { r: 44, cx: -180 + i * 120, cy: -255 }));
    const titolo = ritagli(group, 'LONDON', { size: 150 });

    return (t) => {
      fiume.forEach((onda) => onda.aggiorna(t));
      set(torre.node, { transform: `translate(${150 + jitter('torre', t, 2)}, 1600) scale(1, ${pop(t, 1.5, 0.7)})` });
      set(cabinaRossa.node, { transform: `translate(${950 + jitter('cabina', t, 2)}, 1600) scale(1.15, ${1.15 * pop(t, 8)})` });
      set(ponte.node, { transform: `translate(${width / 2}, 1250) scale(1.2, ${1.2 * pop(t, 11, 0.8)})` });
      ponte.alza(ease(progress(t, 14, 18)));
      const arrivo = ease(progress(t, 5, 8.5));
      set(autobus.node, { transform: `translate(${lerp(1500, 560, arrivo) + jitter('bus', t, 3)}, ${1870 + jitter('bus-y', t, 2)}) scale(1.2)` });
      set(titolo.node, { transform: `translate(${width / 2}, 300)` });
      titolo.lettere.forEach((lettera, i) => {
        set(lettera.node, { transform: `translate(${lettera.x}, ${jitter(`${lettera.key}-y`, t, 2)}) rotate(${lettera.rot + jitter(lettera.key, t, 2)}) scale(${pop(t, 19.5 + i * 0.2)})` });
      });
    };
  },
};
