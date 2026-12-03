// Scena 4: Londra si apre come un libro pop-up; la famiglia arriva sul bus.
import { el, set } from '../lib/svg.js';
import { paperLabel } from '../lib/paper.js';
import { ease, jitter, lerp, pop, progress } from '../lib/stopmotion.js';
import { createFaceBadge } from '../lib/puppet.js';
import { bigBen, bus, cabina, towerBridge } from '../lib/londra.js';

export const londraPopup = {
  id: 'londra-popup',
  duration: 18,
  create: (group, { famiglia, width, height, idPrefix }) => {
    el('rect', { width, height, fill: '#d8e2dc' }, group);
    el('rect', { y: 1180, width, height: 130, fill: '#5fa8d3' }, group);
    const ponte = towerBridge(group);
    el('polygon', { points: `0,1560 ${width / 2},1620 ${width},1560 ${width},${height} 0,${height}`, fill: '#f1e3c8' }, group);
    el('line', { x1: width / 2, y1: 1620, x2: width / 2, y2: height, stroke: '#d4c4a8', 'stroke-width': 6 }, group);
    const torre = bigBen(group);
    const cabinaRossa = cabina(group);
    const autobus = bus(group);
    famiglia.forEach((persona, i) => createFaceBadge(autobus.node, persona, { r: 40, cx: -180 + i * 120, cy: -245, idPrefix: `${idPrefix}-bus-${i}` }));
    const scritta = paperLabel(group, 'LONDON', { size: 110, fill: '#c1121f', color: '#fffaf0' });

    return (t) => {
      set(torre.node, { transform: `translate(${150 + jitter('torre', t, 2)}, 1600) scale(1, ${pop(t, 1, 0.7)})` });
      set(cabinaRossa.node, { transform: `translate(${950 + jitter('cabina', t, 2)}, 1600) scale(1.15, ${1.15 * pop(t, 6)})` });
      set(ponte.node, { transform: `translate(${width / 2}, 1250) scale(1.2, ${1.2 * pop(t, 8, 0.8)})` });
      ponte.alza(ease(progress(t, 11, 14)));
      const arrivo = ease(progress(t, 4, 6.5));
      set(autobus.node, { transform: `translate(${lerp(1500, 560, arrivo) + jitter('bus', t, 3)}, ${1870 + jitter('bus-y', t, 2)}) scale(1.2)` });
      set(scritta, { transform: `translate(${width / 2}, 280) rotate(${-4 + jitter('london', t, 1.5)}) scale(${pop(t, 14.5)})` });
    };
  },
};
