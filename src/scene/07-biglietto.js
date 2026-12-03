// Scena 7: carta d'imbarco con i quattro passeggeri, resta fino all'ultimo fotogramma.
import { el, FONT, set, text } from '../lib/svg.js';
import { PAPER_SHADOW } from '../lib/paper.js';
import { ease, jitter, lerp, progress, rand } from '../lib/stopmotion.js';
import { createFaceBadge } from '../lib/puppet.js';

const NAVY = '#1d3557';

export const biglietto = {
  id: 'biglietto',
  duration: 15,
  create: (group, { famiglia, width, height, idPrefix }) => {
    el('rect', { width, height, fill: '#9d0208' }, group);
    const pass = el('g', { filter: PAPER_SHADOW }, group);
    el('rect', { x: -420, y: -620, width: 840, height: 1240, rx: 28, fill: '#fffaf0' }, pass);
    el('rect', { x: -420, y: -620, width: 840, height: 170, rx: 28, fill: NAVY }, pass);
    el('rect', { x: -420, y: -480, width: 840, height: 30, fill: NAVY }, pass);
    text("CARTA D'IMBARCO", { x: -370, y: -540, 'font-size': 58, fill: '#fffaf0', 'font-family': FONT }, pass);
    text('BOARDING PASS', { x: -370, y: -490, 'font-size': 30, fill: '#a8dadc', 'font-family': FONT, 'letter-spacing': 6 }, pass);

    const field = (label, value, x, y, size = 64) => {
      text(label, { x, y, 'font-size': 26, fill: '#6c757d', 'font-family': FONT, 'letter-spacing': 3 }, pass);
      if (value) text(value, { x, y: y + size + 6, 'font-size': size, fill: NAVY, 'font-family': FONT }, pass);
    };
    field('DA', 'CASA', -370, -390);
    field('A', 'LONDON', 60, -390);
    field('PASSEGGERI', '', -370, -230);
    famiglia.forEach((persona, i) => {
      const y = -160 + i * 110;
      createFaceBadge(pass, persona, { r: 42, cx: -320, cy: y, idPrefix: `${idPrefix}-${i}` });
      text(persona.nome, { x: -255, y: y + 20, 'font-size': 56, fill: NAVY, 'font-family': FONT }, pass);
    });
    field('DATA', 'quando vuoi tu', -370, 290, 56);
    field('VOLO', 'LC 1212', 160, 290, 56);
    el('line', { x1: -420, y1: 440, x2: 420, y2: 440, stroke: '#adb5bd', 'stroke-width': 6, 'stroke-dasharray': '18 14' }, pass);
    let barX = -330;
    for (let i = 0; i < 44; i += 1) {
      const barWidth = rand(i + 100) > 0.5 ? 10 : 4;
      el('rect', { x: barX, y: 480, width: barWidth, height: 90, fill: NAVY }, pass);
      barX += barWidth + 5;
    }

    const stamp = el('g', {}, pass);
    el('rect', { x: -300, y: -60, width: 600, height: 120, rx: 16, fill: '#fffaf0', 'fill-opacity': 0.85, stroke: '#c1121f', 'stroke-width': 10 }, stamp);
    text('BUON COMPLEANNO!', { 'text-anchor': 'middle', y: 17, 'font-size': 48, fill: '#c1121f', 'font-family': FONT }, stamp);

    return (t) => {
      const entra = ease(progress(t, 0, 2));
      const y = lerp(height + 700, height / 2, entra);
      set(pass, { transform: `translate(${width / 2 + jitter('pass-x', t, 3)}, ${y}) rotate(${lerp(8, -2, entra) + jitter('pass-r', t, 0.6)})` });
      const timbro = progress(t, 5, 5.5);
      set(stamp, { transform: `translate(40, 525) rotate(-8) scale(${lerp(2.2, 1, timbro)})`, opacity: timbro > 0 ? 1 : 0 });
    };
  },
};
