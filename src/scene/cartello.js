// Cartello provvisorio per le scene non ancora disegnate.
import { el, FONT, set, text } from '../lib/svg.js';
import { PAPER_SHADOW } from '../lib/paper.js';
import { jitter } from '../lib/stopmotion.js';

export const cartello = (id, duration, titolo, colore) => ({
  id,
  duration,
  create: (group, { width, height }) => {
    el('rect', { width, height, fill: colore }, group);
    const card = el('g', { filter: PAPER_SHADOW }, group);
    el('rect', { x: -360, y: -120, width: 720, height: 240, fill: '#fffaf0' }, card);
    text(titolo, { 'text-anchor': 'middle', y: 24, 'font-size': 72, fill: '#2b2b3a', 'font-family': FONT }, card);
    return (t) => set(card, { transform: `translate(${width / 2}, ${height / 2}) rotate(${jitter(id, t, 2)})` });
  },
});
