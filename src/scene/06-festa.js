// Scena 6: festa davanti al Big Ben, coriandoli e annuncio del viaggio.
import { el, set } from '../lib/svg.js';
import { PAPER_SHADOW, paperLabel } from '../lib/paper.js';
import { jitter, pop, rand } from '../lib/stopmotion.js';
import { createFamily, jump } from '../lib/puppet.js';
import { bigBen } from '../lib/londra.js';

const COLORI = ['#c1121f', '#ffd166', '#8ecae6', '#ffafcc', '#1d3557', '#90be6d'];
const FILA = [250, 830, 620, 430]; // roberto, lorella, giulia, silvia
const SUOLO = 1700;

export const festa = {
  id: 'festa',
  duration: 13,
  create: (group, { famiglia, width, height, idPrefix }) => {
    el('rect', { width, height, fill: '#ffe5ec' }, group);
    el('rect', { y: SUOLO - 40, width, height: height - SUOLO + 40, fill: '#ced4da' }, group);
    const torre = bigBen(group);
    set(torre.node, { transform: `translate(${width / 2}, ${SUOLO - 40}) scale(1.05)` });
    const persone = createFamily(group, { famiglia, idPrefix });
    const coriandoli = Array.from({ length: 70 }, (_, i) => ({
      node: el('rect', { width: 18, height: 28, fill: COLORI[i % COLORI.length], filter: PAPER_SHADOW }, group),
      x: rand(i * 3 + 1) * width,
      y0: rand(i * 3 + 2) * height,
      velocita: 220 + rand(i * 3 + 3) * 260,
    }));
    const auguri = paperLabel(group, 'Buon compleanno Lorella!', { size: 56, color: '#c1121f' });
    const annuncio = paperLabel(group, 'Nel 2027 si va a Londra', { size: 54, fill: '#1d3557', color: '#fffaf0' });

    return (t) => {
      persone.forEach((persona, i) => {
        const saluto = Math.sin(t * 9 + i) * 25;
        persona.pose({ x: FILA[i], y: SUOLO + jump(t * 0.9, i * 0.8, 70), bracioSx: 150 + saluto, bracioDx: -150 - saluto, gambaSx: 10, gambaDx: -10, viso: 2 }, t);
      });
      coriandoli.forEach((coriandolo, i) => {
        const y = ((coriandolo.y0 + t * coriandolo.velocita) % (height + 80)) - 40;
        set(coriandolo.node, { transform: `translate(${coriandolo.x + Math.sin(t * 2 + i) * 30}, ${y}) rotate(${t * coriandolo.velocita * 0.8})` });
      });
      set(auguri, { transform: `translate(${width / 2}, 300) rotate(${-3 + jitter('auguri', t, 1)}) scale(${pop(t, 1)})` });
      set(annuncio, { transform: `translate(${width / 2}, 460) rotate(${2 + jitter('annuncio', t, 1)}) scale(${pop(t, 3.5)})` });
    };
  },
};
