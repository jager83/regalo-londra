// Scena 1: titolo «Per Lorella» a tessere, casa di carta, la famiglia entra.
import { el, FONT, set, text } from '../lib/svg.js';
import { PAPER_SHADOW } from '../lib/paper.js';
import { ease, jitter, lerp, pop, progress } from '../lib/stopmotion.js';
import { createFamily, jump, walk } from '../lib/puppet.js';

const ARRIVO = [520, 880, 760, 640]; // roberto, lorella, giulia, silvia
const PRATO = 1500;

const casa = (group) => {
  const node = el('g', { filter: PAPER_SHADOW, transform: `translate(230, ${PRATO}) scale(0.85)` }, group);
  el('rect', { x: 90, y: -560, width: 60, height: 120, fill: '#9d0208' }, node);
  el('rect', { x: -200, y: -380, width: 400, height: 380, fill: '#f4d35e' }, node);
  el('polygon', { points: '-240,-370 0,-600 240,-370', fill: '#c1121f' }, node);
  el('rect', { x: -50, y: -170, width: 100, height: 170, fill: '#7f5539' }, node);
  el('rect', { x: -160, y: -310, width: 90, height: 90, fill: '#a9d6e5' }, node);
  el('rect', { x: 70, y: -310, width: 90, height: 90, fill: '#a9d6e5' }, node);
  return node;
};

const tessere = (group, parola, { y, size, inizio }) => {
  const passo = size * 0.95;
  const x0 = 540 - ((parola.length - 1) * passo) / 2;
  return [...parola].map((lettera, i) => {
    const node = el('g', { filter: PAPER_SHADOW }, group);
    el('rect', { x: -size * 0.45, y: -size * 0.6, width: size * 0.9, height: size * 1.2, rx: 8, fill: i % 2 ? '#fffaf0' : '#ffe5ec' }, node);
    text(lettera, { 'text-anchor': 'middle', y: size * 0.35, 'font-size': size, fill: '#1d3557', 'font-family': FONT }, node);
    return { node, x: x0 + i * passo, y, at: inizio + i * 0.25, key: `${parola}-${i}` };
  });
};

export const apertura = {
  id: 'apertura',
  duration: 12,
  create: (group, { famiglia, width, height, idPrefix }) => {
    el('rect', { width, height, fill: '#bfe3f0' }, group);
    const sole = el('g', { filter: PAPER_SHADOW }, group);
    el('circle', { r: 110, fill: '#ffd166' }, sole);
    for (let i = 0; i < 8; i += 1) el('rect', { x: -12, y: -180, width: 24, height: 50, fill: '#ffd166', transform: `rotate(${i * 45})` }, sole);
    el('rect', { y: PRATO, width, height: height - PRATO, fill: '#90be6d', filter: PAPER_SHADOW }, group);
    casa(group);
    const lettere = [
      ...tessere(group, 'Per', { y: 420, size: 120, inizio: 0.5 }),
      ...tessere(group, 'Lorella', { y: 640, size: 150, inizio: 1.4 }),
    ];
    const persone = createFamily(group, { famiglia, idPrefix });

    return (t) => {
      set(sole, { transform: `translate(880, 200) rotate(${t * 20})` });
      lettere.forEach((lettera) => {
        set(lettera.node, { transform: `translate(${lettera.x + jitter(lettera.key, t, 2)}, ${lettera.y + jitter(`${lettera.key}-y`, t, 2)}) rotate(${jitter(`${lettera.key}-r`, t, 5)}) scale(${pop(t, lettera.at)})` });
      });
      persone.forEach((persona, i) => {
        const arrivo = ease(progress(t, 3 + i * 0.3, 8));
        const x = lerp(1300 + i * 120, ARRIVO[i], arrivo);
        const saluto = Math.sin(t * 8 + i) * 20;
        const salta = t > 9 && i >= 2;
        const posa = arrivo < 1 ? walk(t, i) : { bracioSx: 10, bracioDx: -150 + saluto, y: salta ? jump(t, i, 50) : 0 };
        persona.pose({ ...posa, x, y: PRATO + 60 + posa.y }, t);
      });
    };
  },
};
