// Scena 6: festa davanti al Big Ben, raggi di carta, coriandoli e annuncio del viaggio.
import { el, set } from '../lib/svg.js';
import { P, PAPER_SHADOW, paperLabel, ritagli } from '../lib/paper.js';
import { jitter, pop, rand } from '../lib/stopmotion.js';
import { createFamily, jump } from '../lib/puppet.js';
import { bigBen } from '../lib/londra.js';

const COLORI = [P.coral, P.sun, '#8ecae6', '#ffafcc', P.navy, P.sage, P.plum];
const FILA = [250, 830, 620, 430]; // roberto, lorella, giulia, silvia
const SUOLO = 1700;
const RAGGI = 16;

export const festa = {
  id: 'festa',
  duration: 13,
  create: (group, { famiglia, width, height, idPrefix }) => {
    el('rect', { width, height, fill: P.peach }, group);
    const raggi = el('g', {}, group);
    for (let i = 0; i < RAGGI; i += 2) {
      const a = (i / RAGGI) * 2 * Math.PI;
      const b = ((i + 1) / RAGGI) * 2 * Math.PI;
      el('polygon', { points: `0,0 ${Math.cos(a) * 2000},${Math.sin(a) * 2000} ${Math.cos(b) * 2000},${Math.sin(b) * 2000}`, fill: P.sky }, raggi);
    }
    el('rect', { y: SUOLO - 40, width, height: height - SUOLO + 40, fill: P.sage, filter: PAPER_SHADOW }, group);
    const torre = bigBen(group);
    set(torre.node, { transform: `translate(${width / 2}, ${SUOLO - 40}) scale(0.95)` });
    const persone = createFamily(group, { famiglia, idPrefix });
    const coriandoli = Array.from({ length: 70 }, (_, i) => ({
      node: el('rect', { width: 18, height: 28, fill: COLORI[i % COLORI.length], filter: PAPER_SHADOW }, group),
      x: rand(i * 3 + 1) * width,
      y0: rand(i * 3 + 2) * height,
      velocita: 220 + rand(i * 3 + 3) * 260,
    }));
    const titoli = [
      { ...ritagli(group, 'BUON COMPLEANNO', { size: 72 }), y: 230, inizio: 1 },
      { ...ritagli(group, 'LORELLA!', { size: 130 }), y: 410, inizio: 2 },
    ];
    const annuncio = paperLabel(group, 'Nel 2027 si va a Londra', { size: 54, fill: P.navy, color: P.cream });

    return (t) => {
      set(raggi, { transform: `translate(${width / 2}, ${SUOLO - 600}) rotate(${Math.floor(t * 4) * 3})` });
      persone.forEach((persona, i) => {
        const saluto = Math.sin(t * 9 + i) * 25;
        persona.pose({ x: FILA[i], y: SUOLO + jump(t * 0.9, i * 0.8, 70), bracioSx: 150 + saluto, bracioDx: -150 - saluto, gambaSx: 10, gambaDx: -10, viso: 2 }, t);
      });
      coriandoli.forEach((coriandolo, i) => {
        const y = ((coriandolo.y0 + t * coriandolo.velocita) % (height + 80)) - 40;
        set(coriandolo.node, { transform: `translate(${coriandolo.x + Math.sin(t * 2 + i) * 30}, ${y}) rotate(${t * coriandolo.velocita * 0.8})` });
      });
      titoli.forEach((titolo) => {
        set(titolo.node, { transform: `translate(${width / 2}, ${titolo.y})` });
        titolo.lettere.forEach((lettera, i) => {
          set(lettera.node, { transform: `translate(${lettera.x}, ${jitter(`${lettera.key}-y`, t, 2)}) rotate(${lettera.rot + jitter(lettera.key, t, 2)}) scale(${pop(t, titolo.inizio + i * 0.06)})` });
        });
      });
      set(annuncio, { transform: `translate(${width / 2}, 580) rotate(${2 + jitter('annuncio', t, 1)}) scale(${pop(t, 3.5)})` });
    };
  },
};
