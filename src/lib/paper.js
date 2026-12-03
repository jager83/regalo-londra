// Effetto cartoncino: ombra condivisa, grana statica, etichette di carta.
import { el, FONT, text } from './svg.js';
import { rand } from './stopmotion.js';

export const PAPER_SHADOW = 'url(#ombra-carta)';

export const addPaperDefs = (svg) => {
  const defs = el('defs', {}, svg);
  const filter = el('filter', { id: 'ombra-carta', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs);
  el('feDropShadow', { dx: 5, dy: 7, stdDeviation: 3, 'flood-color': '#2b1d0e', 'flood-opacity': 0.35 }, filter);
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

export const paperLabel = (parent, content, { size = 64, fill = '#fffaf0', color = '#1d3557' } = {}) => {
  const group = el('g', { filter: PAPER_SHADOW }, parent);
  const width = content.length * size * 0.6 + size;
  const height = size * 1.6;
  el('rect', { x: -width / 2, y: -height / 2, width, height, rx: 10, fill }, group);
  text(content, { 'text-anchor': 'middle', y: size * 0.35, 'font-size': size, fill: color, 'font-family': FONT }, group);
  return group;
};
