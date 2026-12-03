// Scena 5: Londra scorre in parallasse dietro la famiglia; due soste per la foto ricordo.
import { el, set } from '../lib/svg.js';
import { P, PAPER_SHADOW } from '../lib/paper.js';
import { skyline, sole } from '../lib/paesaggio.js';
import { progress, wrap } from '../lib/stopmotion.js';
import { createFamily, walk } from '../lib/puppet.js';
import { bigBen, buckingham, bus, cabina, londonEye, stPauls, taxi, towerBridge } from '../lib/londra.js';

export const PAUSE = [[8, 9.5], [16, 17.5]];

export const tempoInMoto = (t) => PAUSE.reduce((resto, [da, a]) => resto - Math.max(0, Math.min(t, a) - da), t);

const inPausa = (t) => PAUSE.some(([da, a]) => t >= da && t < a);

const FILA = [760, 330, 600, 460]; // roberto, lorella, giulia, silvia
const MARCIAPIEDE = 1760;

const piano = (group, disegni, { spazio, base, scala, velocita }) => {
  const nodo = el('g', {}, group);
  const elementi = disegni.map((disegna) => disegna(nodo));
  const giro = disegni.length * spazio;
  const aggiorna = (moto) => elementi.forEach((elemento, i) => {
    const x = wrap(i * spazio - moto * velocita, giro, spazio / 2);
    set(elemento.node, { transform: `translate(${x}, ${base}) scale(${scala})` });
  });
  return { nodo, elementi, aggiorna };
};

export const londraScorre = {
  id: 'londra-scorre',
  duration: 25,
  create: (group, { famiglia, width, height, idPrefix }) => {
    el('rect', { width, height, fill: P.sky }, group);
    set(sole(group), { transform: 'translate(300, 520)' });
    const sfondo = skyline(group, { base: 1100, color: '#f7d08a', maxH: 260, seed: 3, velocita: 25, height });
    const lontano = piano(group, [stPauls, londonEye, bigBen, stPauls, londonEye, bigBen], { spazio: 600, base: 1100, scala: 0.8, velocita: 40 });
    const palazzi = skyline(group, { base: 1350, color: P.salmon, maxH: 160, seed: 7, velocita: 80, height });
    const medio = piano(group, [buckingham, towerBridge, cabina, buckingham, towerBridge, cabina], { spazio: 1000, base: 1350, scala: 1, velocita: 110 });
    el('rect', { y: 1350, width, height: height - 1350, fill: P.navy, filter: PAPER_SHADOW }, group);
    const traffico = piano(group, [bus, taxi], { spazio: 900, base: 1590, scala: 0.8, velocita: 260 });
    el('rect', { y: 1630, width, height: 24, fill: P.cream, filter: PAPER_SHADOW }, group);
    el('rect', { y: 1650, width, height: height - 1650, fill: P.plum, filter: PAPER_SHADOW }, group);
    const persone = createFamily(group, { famiglia, idPrefix });
    const flash = el('rect', { width, height, fill: P.cream, opacity: 0 }, group);

    return (t) => {
      const moto = tempoInMoto(t);
      sfondo.aggiorna(moto);
      lontano.aggiorna(moto);
      palazzi.aggiorna(moto);
      medio.aggiorna(moto);
      traffico.aggiorna(moto);
      lontano.elementi.forEach((elemento) => elemento.ruota?.(moto * 12));
      const fermi = inPausa(t);
      persone.forEach((persona, i) => {
        const passo = fermi ? { bracioSx: 40, bracioDx: -150, y: 0 } : walk(t, i * 0.9);
        persona.pose({ ...passo, x: FILA[i], y: MARCIAPIEDE + passo.y }, t);
      });
      const lampo = Math.max(...PAUSE.map(([da]) => (t >= da + 0.3 ? 1 - progress(t, da + 0.3, da + 0.7) : 0)));
      set(flash, { opacity: lampo });
    };
  },
};
