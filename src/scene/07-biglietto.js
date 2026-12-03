// Scena 7: carta d'imbarco con i quattro passeggeri, resta fino all'ultimo fotogramma.
import { el, FONT, set, text } from '../lib/svg.js';
import { P, PAPER_SHADOW } from '../lib/paper.js';
import { ease, jitter, lerp, progress, rand } from '../lib/stopmotion.js';
import { createFaceBadge } from '../lib/puppet.js';

const NAVY = P.navy;

export const biglietto = {
  id: 'biglietto',
  duration: 15,
  create: (group, { famiglia, width, height }) => {
    el('rect', { width, height, fill: P.coral }, group);
    for (let y = 0; y < height; y += 80) {
      for (let x = (y / 80) % 2 ? 40 : 0; x < width + 40; x += 80) el('circle', { cx: x, cy: y, r: 12, fill: P.salmon }, group);
    }
    const pass = el('g', { filter: PAPER_SHADOW }, group);
    el('rect', { x: -420, y: -620, width: 840, height: 1240, rx: 28, fill: P.cream }, pass);
    el('rect', { x: -420, y: -620, width: 840, height: 170, rx: 28, fill: NAVY }, pass);
    el('rect', { x: -420, y: -480, width: 840, height: 30, fill: NAVY }, pass);
    text("CARTA D'IMBARCO", { x: -370, y: -540, 'font-size': 58, fill: P.cream, 'font-family': FONT }, pass);
    text('BOARDING PASS', { x: -370, y: -490, 'font-size': 30, fill: P.sea, 'font-family': FONT, 'letter-spacing': 6 }, pass);

    const field = (label, value, x, y, size = 64) => {
      text(label, { x, y, 'font-size': 26, fill: P.plum, 'font-family': FONT, 'letter-spacing': 3 }, pass);
      if (value) text(value, { x, y: y + size + 6, 'font-size': size, fill: NAVY, 'font-family': FONT }, pass);
    };
    field('DA', 'CASA', -370, -390);
    field('A', 'LONDON', 60, -390);
    field('PASSEGGERI', '', -370, -230);
    famiglia.forEach((persona, i) => {
      const y = -160 + i * 110;
      createFaceBadge(pass, persona, { r: 44, cx: -320, cy: y });
      text(persona.nome, { x: -255, y: y + 20, 'font-size': 56, fill: NAVY, 'font-family': FONT }, pass);
    });
    field('DATA', 'quando vuoi tu', -370, 290, 56);
    field('VOLO', 'LC 1212', 160, 290, 56);
    el('line', { x1: -420, y1: 440, x2: 420, y2: 440, stroke: P.sage, 'stroke-width': 6, 'stroke-dasharray': '18 14' }, pass);
    let barX = -330;
    for (let i = 0; i < 44; i += 1) {
      const barWidth = rand(i + 100) > 0.5 ? 10 : 4;
      el('rect', { x: barX, y: 480, width: barWidth, height: 90, fill: NAVY }, pass);
      barX += barWidth + 5;
    }

    const stamp = el('g', {}, pass);
    el('rect', { x: -300, y: -60, width: 600, height: 120, rx: 16, fill: P.cream, 'fill-opacity': 0.85, stroke: P.coral, 'stroke-width': 10 }, stamp);
    text('BUON COMPLEANNO!', { 'text-anchor': 'middle', y: 17, 'font-size': 48, fill: P.coral, 'font-family': FONT }, stamp);

    return (t) => {
      const entra = ease(progress(t, 0, 2));
      const y = lerp(height + 700, height / 2, entra);
      set(pass, { transform: `translate(${width / 2 + jitter('pass-x', t, 3)}, ${y}) rotate(${lerp(8, -2, entra) + jitter('pass-r', t, 0.6)})` });
      const timbro = progress(t, 5, 5.5);
      set(stamp, { transform: `translate(40, 525) rotate(-8) scale(${lerp(2.2, 1, timbro)})`, opacity: timbro > 0 ? 1 : 0 });
    };
  },
};
