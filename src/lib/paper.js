// Stile carta: palette, filtri condivisi (ombra a strati, bordo adesivo, strappo), grana, lettere ritagliate, nastri.
import { el, FONT, text } from './svg.js';
import { rand } from './stopmotion.js';

export const P = {
  sky: '#fde4cf',
  peach: '#ffcfd2',
  coral: '#e56b6f',
  salmon: '#f28482',
  sun: '#f6bd60',
  sage: '#84a59d',
  teal: '#5b7b7a',
  navy: '#355070',
  plum: '#6d597a',
  cream: '#fffaf3',
  ink: '#2b2d42',
  mint: '#b5d99c',
  sea: '#7fb7be',
  skin: '#f3c9a8',
  gold: '#d4a017',
};

export const PAPER_SHADOW = 'url(#ombra-carta)';
export const STICKER = 'url(#adesivo)';
export const PEZZO = 'url(#pezzo)';
export const STRAPPO = 'url(#strappo)';

// Bordo crema pieno attorno alla forma (alpha a soglia, poi dilatata) più ombra: l'effetto ritaglio.
const outline = (defs, id, radius, shadow) => {
  const filter = el('filter', { id, x: '-25%', y: '-25%', width: '150%', height: '150%' }, defs);
  const solid = el('feComponentTransfer', { in: 'SourceAlpha', result: 'pieno' }, filter);
  el('feFuncA', { type: 'discrete', tableValues: '0 1 1 1' }, solid);
  el('feMorphology', { in: 'pieno', operator: 'dilate', radius, result: 'largo' }, filter);
  el('feFlood', { 'flood-color': P.cream }, filter);
  el('feComposite', { in2: 'largo', operator: 'in', result: 'bordo' }, filter);
  el('feDropShadow', { in: 'bordo', dx: shadow / 2, dy: shadow, stdDeviation: shadow / 1.5, 'flood-color': '#3b2417', 'flood-opacity': 0.35, result: 'ombra' }, filter);
  const merge = el('feMerge', {}, filter);
  el('feMergeNode', { in: 'ombra' }, merge);
  el('feMergeNode', { in: 'SourceGraphic' }, merge);
};

export const addPaperDefs = (svg) => {
  const defs = el('defs', {}, svg);
  const shadow = el('filter', { id: 'ombra-carta', x: '-15%', y: '-15%', width: '130%', height: '140%' }, defs);
  el('feDropShadow', { dx: 0, dy: 10, stdDeviation: 9, 'flood-color': '#3b2417', 'flood-opacity': 0.3 }, shadow);
  outline(defs, 'adesivo', 11, 9);
  outline(defs, 'pezzo', 3, 5);
  const torn = el('filter', { id: 'strappo', x: '-8%', y: '-8%', width: '116%', height: '116%' }, defs);
  el('feTurbulence', { type: 'fractalNoise', baseFrequency: 0.06, numOctaves: 2, seed: 4, result: 'rumore' }, torn);
  el('feDisplacementMap', { in: 'SourceGraphic', in2: 'rumore', scale: 10, xChannelSelector: 'R', yChannelSelector: 'G', result: 'strappato' }, torn);
  el('feDropShadow', { in: 'strappato', dx: 4, dy: 7, stdDeviation: 4, 'flood-color': '#3b2417', 'flood-opacity': 0.35 }, torn);
  return defs;
};

// Grana calcolata una volta su canvas a bassa risoluzione: non pesa sui fotogrammi né sull'MP4.
const grainDataUrl = (width, height, seed = 7) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const image = context.createImageData(width, height);
  for (let i = 0; i < image.data.length; i += 4) {
    const value = 200 + Math.floor(rand(seed + i) * 55);
    image.data[i] = value;
    image.data[i + 1] = value;
    image.data[i + 2] = value;
    image.data[i + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
};

export const addGrain = (svg, width, height) => el('image', {
  href: grainDataUrl(270, 480),
  x: 0,
  y: 0,
  width,
  height,
  preserveAspectRatio: 'none',
  opacity: 0.18,
  style: 'mix-blend-mode: multiply',
  'pointer-events': 'none',
}, svg);

const TESSERE = [P.cream, P.coral, P.sun, P.sage, P.navy, P.peach, P.plum];
const SCURE = [P.navy, P.coral, P.plum];
const FONTS = ['Impact', 'Georgia', 'Courier New', 'Arial Black', 'Didot', 'American Typewriter', 'Futura'];

// Posizioni delle lettere attorno a x = 0; lo spazio resta vuoto ma conta nel passo.
export const ritagliLayout = (word, size) => {
  const passo = size * 0.86;
  const letters = [...word];
  const x0 = -((letters.length - 1) * passo) / 2;
  return letters
    .map((ch, i) => ({ ch, i, x: x0 + i * passo, rot: ((i * 37 + word.length * 11) % 13) - 6 }))
    .filter(({ ch }) => ch !== ' ');
};

// Titolo a lettere ritagliate da riviste: ogni lettera è un pezzo strappato che la scena può animare.
export const ritagli = (parent, word, { size }) => {
  const node = el('g', {}, parent);
  const lettere = ritagliLayout(word, size).map(({ ch, i, x, rot }) => {
    const fondo = TESSERE[(i * 3 + word.length) % TESSERE.length];
    const lettera = el('g', { transform: `translate(${x}, 0) rotate(${rot})`, filter: STRAPPO }, node);
    el('rect', { x: -size * 0.42, y: -size * 0.78, width: size * 0.84, height: size * 1.02, fill: fondo }, lettera);
    text(ch, {
      'text-anchor': 'middle',
      'font-family': FONTS[i % FONTS.length],
      'font-weight': 700,
      'font-size': size * (0.8 + ((i * 7) % 4) * 0.08),
      fill: SCURE.includes(fondo) ? P.cream : P.ink,
    }, lettera);
    return { node: lettera, x, rot, key: `${word}-${i}` };
  });
  return { node, lettere };
};

// Nastro di carta strappata con una frase.
export const paperLabel = (parent, content, { size = 64, fill = P.cream, color = P.navy } = {}) => {
  const group = el('g', { filter: STRAPPO }, parent);
  const width = content.length * size * 0.56 + size * 1.4;
  const height = size * 1.7;
  el('rect', { x: -width / 2, y: -height / 2, width, height, fill }, group);
  text(content, { 'text-anchor': 'middle', y: size * 0.35, 'font-size': size, fill: color, 'font-family': "Georgia, 'Times New Roman', serif", 'font-weight': 700 }, group);
  return group;
};
