// Paesaggio a strati di carta: colline, nuvole, sole a cerchi, onde, skyline. Tutto deterministico.
import { el, set } from './svg.js';
import { P, PAPER_SHADOW } from './paper.js';
import { rand, wrap } from './stopmotion.js';

export const colline = (parent, { base, color, amp, seed, width = 1080, height = 1920 }) => {
  let d = `M -20 ${height} L -20 ${base}`;
  for (let x = -20, i = 0; x < width + 200; x += 180, i += 1) d += ` Q ${x + 90} ${base - amp * (0.5 + rand(seed * 31 + i))} ${x + 180} ${base}`;
  d += ` L ${width + 200} ${height} Z`;
  return el('path', { d, fill: color, filter: PAPER_SHADOW }, parent);
};

export const nuvola = (parent, color = P.cream) => {
  const node = el('g', { fill: color, filter: PAPER_SHADOW }, parent);
  for (const [cx, cy, r] of [[-80, 10, 55], [-10, -25, 75], [70, 10, 55]]) el('circle', { cx, cy, r }, node);
  el('rect', { x: -135, y: 10, width: 260, height: 55, rx: 27 }, node);
  return node;
};

export const sole = (parent, scala = 1) => {
  const node = el('g', {}, parent);
  for (const [r, fill] of [[230, P.peach], [170, '#ffb5a7'], [110, P.sun]]) el('circle', { r: r * scala, fill, filter: PAPER_SHADOW }, node);
  return node;
};

// Striscia di onde larga `width` + un periodo: si fa scorrere con onde.aggiorna(t).
export const onde = (parent, { base, color, velocita, periodo = 120, width = 1080, height = 1920 }) => {
  let d = `M -20 ${height} L -20 ${base}`;
  for (let x = -20; x < width + periodo * 2; x += periodo) d += ` q ${periodo / 4} -40 ${periodo / 2} 0 q ${periodo / 4} 40 ${periodo / 2} 0`;
  d += ` L ${width + periodo * 2} ${height} Z`;
  const node = el('path', { d, fill: color, filter: PAPER_SHADOW }, parent);
  return { node, aggiorna: (t) => set(node, { transform: `translate(${-wrap(t * velocita, periodo)}, 0)` }) };
};

// Skyline di palazzi in tinta unita, ripetuto due volte per scorrere senza buchi.
export const skyline = (parent, { base, color, maxH, seed, velocita, tile = 1400, height = 1920 }) => {
  const node = el('g', { fill: color, filter: PAPER_SHADOW }, parent);
  const strip = el('g', {}, node);
  for (let x = 0, i = 0; x < tile; i += 1) {
    const w = Math.min(70 + rand(seed + i * 3) * 110, tile - x);
    const h = 100 + rand(seed + i * 3 + 1) * maxH;
    el('rect', { x, y: base - h, width: w + 1, height: height - base + h }, strip);
    if (rand(seed + i * 3 + 2) > 0.55) el('polygon', { points: `${x},${base - h} ${x + w / 2},${base - h - 50} ${x + w},${base - h}` }, strip);
    x += w;
  }
  const copy = strip.cloneNode(true);
  set(copy, { transform: `translate(${tile}, 0)` });
  node.append(copy);
  return { node, aggiorna: (moto) => set(node, { transform: `translate(${-wrap(moto * velocita, tile)}, 0)` }) };
};
