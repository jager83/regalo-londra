// Scena 2: gli oggetti londinesi volano nella valigia, che si chiude a fatica.
import { el, set } from '../lib/svg.js';
import { P, PAPER_SHADOW } from '../lib/paper.js';
import { ease, jitter, lerp, progress } from '../lib/stopmotion.js';
import { createFamily, jump } from '../lib/puppet.js';

const POSTI = [150, 930, 300, 780]; // roberto, lorella, giulia, silvia
const SUOLI = [1640, 1640, 1740, 1740]; // le bimbe stanno davanti alla valigia
const VALIGIA = { x: 540, y: 1500 };

const oggetto = (parent, disegna) => {
  const node = el('g', { filter: PAPER_SHADOW }, parent);
  disegna(node);
  return node;
};

const ombrello = (node) => {
  el('path', { d: 'M -90 0 Q 0 -110 90 0 Z', fill: P.coral }, node);
  el('path', { d: 'M 0 0 L 0 110 Q 0 135 -22 128', stroke: P.ink, 'stroke-width': 10, fill: 'none' }, node);
};

const teiera = (node) => {
  el('path', { d: 'M 60 -10 L 120 -50 L 110 -30 L 65 10 Z', fill: P.salmon }, node);
  el('path', { d: 'M -65 -25 Q -115 0 -65 30', stroke: P.salmon, 'stroke-width': 14, fill: 'none' }, node);
  el('ellipse', { rx: 70, ry: 55, fill: P.salmon }, node);
  el('rect', { x: -30, y: -70, width: 60, height: 20, rx: 10, fill: P.navy }, node);
};

const mappa = (node) => {
  el('polygon', { points: '-80,-55 -27,-45 27,-55 80,-45 80,55 27,45 -27,55 -80,45', fill: P.cream }, node);
  el('path', { d: 'M -60 20 Q -10 -40 50 10', stroke: P.coral, 'stroke-width': 6, fill: 'none', 'stroke-dasharray': '12 10' }, node);
};

const bombetta = (node) => {
  el('ellipse', { rx: 95, ry: 18, fill: P.ink }, node);
  el('path', { d: 'M -60 0 Q -60 -95 0 -95 Q 60 -95 60 0 Z', fill: P.ink }, node);
  el('rect', { x: -60, y: -25, width: 120, height: 14, fill: P.coral }, node);
};

const LANCI = [
  { disegna: ombrello, at: 1.5, da: POSTI[0] },
  { disegna: teiera, at: 4, da: POSTI[1] },
  { disegna: mappa, at: 6.5, da: POSTI[0] },
  { disegna: bombetta, at: 9, da: POSTI[1] },
];

export const valigia = {
  id: 'valigia',
  duration: 14,
  create: (group, { famiglia, width, height, idPrefix }) => {
    el('rect', { width, height, fill: P.sky }, group);
    for (let x = 0; x < width; x += 90) el('rect', { x, width: 40, height: 1550, fill: P.peach }, group);
    el('rect', { y: 1520, width, height: 40, fill: P.cream, filter: PAPER_SHADOW }, group);
    el('rect', { y: 1550, width, height: height - 1550, fill: P.sage, filter: PAPER_SHADOW }, group);
    const persone = createFamily(group, { famiglia, idPrefix });
    const volanti = LANCI.map((lancio) => ({ ...lancio, node: oggetto(group, lancio.disegna) }));
    const corpo = el('g', { filter: PAPER_SHADOW }, group);
    el('rect', { x: -260, y: -300, width: 520, height: 300, rx: 20, fill: P.navy }, corpo);
    el('rect', { x: -160, y: -300, width: 30, height: 300, fill: P.sun }, corpo);
    el('rect', { x: 130, y: -300, width: 30, height: 300, fill: P.sun }, corpo);
    el('rect', { x: -60, y: -330, width: 120, height: 30, rx: 12, fill: P.sun }, corpo);
    const coperchio = el('rect', { x: -260, y: 0, width: 520, height: 300, rx: 20, fill: '#5a7aa0' }, corpo);
    const davanti = el('g', {}, group);
    davanti.append(persone[2].node, persone[3].node);

    return (t) => {
      const trema = t >= 11 && t < 12.5 ? 8 : 1;
      set(corpo, { transform: `translate(${VALIGIA.x + jitter('valigia-x', t, trema)}, ${VALIGIA.y + jitter('valigia-y', t, trema)})` });
      const chiusura = ease(progress(t, 10.5, 12));
      set(coperchio, { transform: `translate(0, -300) scale(1, ${lerp(-1, 1, chiusura)})` });
      volanti.forEach((volante) => {
        const p = progress(t, volante.at, volante.at + 1.2);
        const x = lerp(volante.da, VALIGIA.x, p);
        const y = lerp(1250, 1380, p) - Math.sin(p * Math.PI) * 520;
        set(volante.node, { transform: `translate(${x}, ${y}) rotate(${p * 360}) scale(1.4)`, opacity: p > 0 && p < 1 ? 1 : 0 });
      });
      persone.forEach((persona, i) => {
        const lancia = LANCI.some((lancio) => lancio.da === POSTI[i] && t >= lancio.at - 0.3 && t < lancio.at + 0.3);
        const saluto = Math.sin(t * 8 + i) * 20;
        let posa = { y: 0 };
        if (t >= 12) posa = { bracioSx: 10, bracioDx: -150 + saluto, y: 0 };
        else if (i === 0) posa = { bracioDx: lancia ? -130 : -10, y: 0 };
        else if (i === 1) posa = { bracioSx: lancia ? 130 : 10, y: 0 };
        else if (t < 10.5) posa = { bracioSx: 140, bracioDx: -140, y: jump(t, i, 60) };
        persona.pose({ ...posa, x: POSTI[i], y: SUOLI[i] + posa.y }, t);
      });
    };
  },
};
