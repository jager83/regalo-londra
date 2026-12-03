// Monumenti di Londra in carta: base in y = 0, centro in x = 0, restituiscono { node, ...extra }.
import { el, FONT, set, text } from './svg.js';
import { PAPER_SHADOW } from './paper.js';

const paperGroup = (parent) => el('g', { filter: PAPER_SHADOW }, parent);

export const bigBen = (parent) => {
  const node = paperGroup(parent);
  el('rect', { x: -70, y: -620, width: 140, height: 620, fill: '#c9a227' }, node);
  for (let i = 0; i < 6; i += 1) el('rect', { x: -40, y: -560 + i * 90, width: 80, height: 40, fill: '#a8851d' }, node);
  el('rect', { x: -85, y: -660, width: 170, height: 50, fill: '#a8851d' }, node);
  el('rect', { x: -80, y: -820, width: 160, height: 160, fill: '#c9a227' }, node);
  el('circle', { cx: 0, cy: -740, r: 60, fill: '#fffaf0', stroke: '#2b2b3a', 'stroke-width': 6 }, node);
  el('rect', { x: -4, y: -785, width: 8, height: 45, fill: '#2b2b3a' }, node);
  el('rect', { x: -4, y: -744, width: 34, height: 8, fill: '#2b2b3a' }, node);
  el('polygon', { points: '-80,-820 0,-1000 80,-820', fill: '#3d5a40' }, node);
  return { node };
};
