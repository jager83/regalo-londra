// Scena 1: cartello «Alza il volume», poi colline a strati, casa di carta, titolo «Per Lorella» a lettere ritagliate, la famiglia entra.
import { el, set } from '../lib/svg.js';
import { P, PAPER_SHADOW, STRAPPO, ritagli } from '../lib/paper.js';
import { colline, nuvola, sole } from '../lib/paesaggio.js';
import { ease, jitter, lerp, pop, progress } from '../lib/stopmotion.js';
import { createFamily, jump, walk } from '../lib/puppet.js';

const ARRIVO = [520, 880, 760, 640]; // roberto, lorella, giulia, silvia
const PRATO = 1500;

const casa = (group) => {
  const node = el('g', { filter: PAPER_SHADOW, transform: 'translate(220, 1340) scale(0.85)' }, group);
  el('rect', { x: 90, y: -400, width: 60, height: 120, fill: P.plum }, node);
  el('rect', { x: -170, y: -300, width: 340, height: 300, fill: P.cream }, node);
  el('path', { d: 'M -210 -290 L 0 -470 L 210 -290 Z', fill: P.coral }, node);
  el('rect', { x: -40, y: -150, width: 80, height: 150, rx: 40, fill: P.navy }, node);
  for (const x of [-125, 65]) {
    el('rect', { x, y: -250, width: 60, height: 60, rx: 8, fill: P.sea }, node);
    el('path', { d: `M ${x} -255 h 60 l -8 18 h -44 Z`, fill: P.sun }, node);
  }
};

const albero = (group, x, scala) => {
  const node = el('g', { filter: PAPER_SHADOW, transform: `translate(${x}, 1390) scale(${scala})` }, group);
  el('rect', { x: -12, y: -160, width: 24, height: 160, fill: '#9c6644' }, node);
  el('circle', { cy: -200, r: 85, fill: P.teal }, node);
};

// Cartello iniziale: altoparlante di carta con le onde che si accendono a scatti.
const volume = (group) => {
  const node = el('g', {}, group);
  el('rect', { x: -330, y: -270, width: 660, height: 540, fill: P.cream, filter: STRAPPO }, node);
  const icona = el('g', { transform: 'translate(-40, -110)', filter: PAPER_SHADOW }, node);
  el('path', { d: 'M -110 -40 L -60 -40 L 10 -100 L 10 100 L -60 40 L -110 40 Z', fill: P.navy }, icona);
  const onde = ['M 50 -40 Q 80 0 50 40', 'M 85 -75 Q 135 0 85 75', 'M 120 -110 Q 190 0 120 110']
    .map((d) => el('path', { d, fill: 'none', stroke: P.coral, 'stroke-width': 16, 'stroke-linecap': 'round' }, icona));
  set(ritagli(node, 'ALZA IL', { size: 90 }).node, { transform: 'translate(0, 100)' });
  set(ritagli(node, 'VOLUME', { size: 110 }).node, { transform: 'translate(0, 225)' });
  return { node, onde };
};

export const apertura = {
  id: 'apertura',
  duration: 14,
  create: (group, { famiglia, width, height, idPrefix }) => {
    el('rect', { width, height, fill: P.sky }, group);
    const sun = sole(group);
    const nuvole = [[220, 700, 0.9], [900, 1000, 0.6]].map(([x, y, s]) => ({ node: nuvola(group), x, y, s }));
    colline(group, { base: 1150, color: P.mint, amp: 130, seed: 3, width, height });
    casa(group);
    colline(group, { base: 1340, color: P.sage, amp: 90, seed: 7, width, height });
    albero(group, 640, 1);
    albero(group, 990, 0.8);
    colline(group, { base: PRATO, color: P.teal, amp: 40, seed: 11, width, height });
    const titoli = [
      { ...ritagli(group, 'PER', { size: 110 }), y: 260, inizio: 3.2 },
      { ...ritagli(group, 'LORELLA', { size: 140 }), y: 440, inizio: 4.1 },
    ];
    const persone = createFamily(group, { famiglia, idPrefix });
    const cartello = volume(group);

    return (t) => {
      const scala = 1.3 * pop(t, 0.1) * (1 - ease(progress(t, 2.6, 3.1)));
      set(cartello.node, { display: scala > 0 ? 'inline' : 'none', transform: `translate(${540 + jitter('volume-x', t, 3)}, ${900 + jitter('volume-y', t, 3)}) rotate(${-3 + jitter('volume-r', t, 1.5)}) scale(${scala})` });
      cartello.onde.forEach((onda, i) => set(onda, { opacity: Math.floor(t * 4) % 4 > i ? 1 : 0.15 }));
      set(sun, { transform: `translate(820, 760) scale(${1 + Math.sin(t * 2) * 0.03})` });
      nuvole.forEach((n, i) => set(n.node, { transform: `translate(${n.x + t * (12 + i * 8)}, ${n.y + jitter(`nuvola-${i}`, t, 2)}) scale(${n.s})` }));
      titoli.forEach((titolo) => {
        set(titolo.node, { transform: `translate(540, ${titolo.y})` });
        titolo.lettere.forEach((lettera, i) => {
          set(lettera.node, { transform: `translate(${lettera.x + jitter(lettera.key, t, 2)}, ${jitter(`${lettera.key}-y`, t, 2)}) rotate(${lettera.rot + jitter(`${lettera.key}-r`, t, 2)}) scale(${pop(t, titolo.inizio + i * 0.25)})` });
        });
      });
      persone.forEach((persona, i) => {
        const arrivo = ease(progress(t, 4 + i * 0.3, 10));
        const x = lerp(1300 + i * 120, ARRIVO[i], arrivo);
        const saluto = Math.sin(t * 8 + i) * 20;
        const salta = t > 11 && i >= 2;
        const posa = arrivo < 1 ? walk(t, i) : { bracioSx: 10, bracioDx: -150 + saluto, y: salta ? jump(t, i, 50) : 0 };
        persona.pose({ ...posa, x, y: PRATO + 60 + posa.y }, t);
      });
    };
  },
};
