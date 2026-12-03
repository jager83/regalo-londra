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
export const bus = (parent) => {
  const node = paperGroup(parent);
  el('rect', { x: -260, y: -300, width: 520, height: 270, rx: 24, fill: '#d62828' }, node);
  el('rect', { x: -240, y: -280, width: 480, height: 70, fill: '#fffaf0' }, node);
  el('rect', { x: -240, y: -170, width: 480, height: 70, fill: '#fffaf0' }, node);
  el('rect', { x: -260, y: -195, width: 520, height: 14, fill: '#9d0208' }, node);
  for (const x of [-160, 160]) {
    el('circle', { cx: x, cy: -30, r: 40, fill: '#2b2b3a' }, node);
    el('circle', { cx: x, cy: -30, r: 16, fill: '#adb5bd' }, node);
  }
  return { node };
};

export const cabina = (parent) => {
  const node = paperGroup(parent);
  el('rect', { x: -60, y: -360, width: 120, height: 360, fill: '#d62828' }, node);
  el('rect', { x: -70, y: -390, width: 140, height: 40, rx: 12, fill: '#b51d1d' }, node);
  el('rect', { x: -45, y: -345, width: 90, height: 24, fill: '#2b2b3a' }, node);
  text('TELEPHONE', { 'text-anchor': 'middle', y: -327, 'font-size': 15, fill: '#fffaf0', 'font-family': FONT }, node);
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 3; col += 1) el('rect', { x: -42 + col * 29, y: -300 + row * 50, width: 24, height: 42, fill: '#fffaf0' }, node);
  }
  return { node };
};

export const towerBridge = (parent) => {
  const node = paperGroup(parent);
  el('rect', { x: -420, y: -470, width: 840, height: 34, fill: '#457b9d' }, node);
  for (const x of [-220, 220]) {
    el('rect', { x: x - 55, y: -520, width: 110, height: 520, fill: '#e9d8a6' }, node);
    el('polygon', { points: `${x - 65},-520 ${x},-640 ${x + 65},-520`, fill: '#264653' }, node);
    el('rect', { x: x - 25, y: -440, width: 50, height: 80, fill: '#264653' }, node);
  }
  el('rect', { x: -420, y: -150, width: 145, height: 30, fill: '#457b9d' }, node);
  el('rect', { x: 275, y: -150, width: 145, height: 30, fill: '#457b9d' }, node);
  const left = el('rect', { x: 0, y: 0, width: 165, height: 30, fill: '#457b9d' }, node);
  const right = el('rect', { x: -165, y: 0, width: 165, height: 30, fill: '#457b9d' }, node);
  const alza = (x) => {
    const angle = x * 55;
    set(left, { transform: `translate(-165, -150) rotate(${-angle})` });
    set(right, { transform: `translate(165, -150) rotate(${angle})` });
  };
  alza(0);
  return { node, alza };
};
export const londonEye = (parent) => {
  const node = paperGroup(parent);
  el('polygon', { points: '-120,0 0,-330 120,0', fill: 'none', stroke: '#6c757d', 'stroke-width': 14 }, node);
  const wheel = el('g', { transform: 'translate(0, -330)' }, node);
  el('circle', { r: 300, fill: 'none', stroke: '#adb5bd', 'stroke-width': 14 }, wheel);
  for (let i = 0; i < 16; i += 1) {
    const angle = (i / 16) * 2 * Math.PI;
    const x = Math.cos(angle) * 300;
    const y = Math.sin(angle) * 300;
    el('line', { x1: 0, y1: 0, x2: x, y2: y, stroke: '#ced4da', 'stroke-width': 4 }, wheel);
    el('ellipse', { cx: x, cy: y, rx: 22, ry: 14, fill: '#f8f9fa', stroke: '#6c757d', 'stroke-width': 3 }, wheel);
  }
  const ruota = (deg) => set(wheel, { transform: `translate(0, -330) rotate(${deg})` });
  return { node, ruota };
};

export const buckingham = (parent) => {
  const node = paperGroup(parent);
  el('rect', { x: -380, y: -220, width: 760, height: 220, fill: '#e9e4d4' }, node);
  el('rect', { x: -120, y: -280, width: 240, height: 60, fill: '#ddd5bf' }, node);
  for (let i = 0; i < 12; i += 1) {
    el('rect', { x: -350 + i * 60, y: -180, width: 30, height: 50, fill: '#8d99ae' }, node);
    el('rect', { x: -350 + i * 60, y: -100, width: 30, height: 50, fill: '#8d99ae' }, node);
  }
  el('rect', { x: -3, y: -360, width: 6, height: 80, fill: '#2b2b3a' }, node);
  el('rect', { x: 3, y: -360, width: 60, height: 36, fill: '#d62828' }, node);
  for (const x of [-200, 200]) {
    el('rect', { x: x - 14, y: -70, width: 28, height: 70, fill: '#d62828' }, node);
    el('rect', { x: x - 16, y: -120, width: 32, height: 52, rx: 14, fill: '#2b2b3a' }, node);
  }
  return { node };
};

export const stPauls = (parent) => {
  const node = paperGroup(parent);
  el('rect', { x: -220, y: -200, width: 440, height: 200, fill: '#dee2e6' }, node);
  for (let i = 0; i < 8; i += 1) el('rect', { x: -200 + i * 55, y: -180, width: 22, height: 180, fill: '#ced4da' }, node);
  el('rect', { x: -110, y: -300, width: 220, height: 100, fill: '#dee2e6' }, node);
  el('path', { d: 'M -130 -300 A 130 130 0 0 1 130 -300 Z', fill: '#adb5bd' }, node);
  el('rect', { x: -14, y: -470, width: 28, height: 50, fill: '#adb5bd' }, node);
  el('circle', { cx: 0, cy: -485, r: 14, fill: '#c9a227' }, node);
  return { node };
};

export const taxi = (parent) => {
  const node = paperGroup(parent);
  el('path', { d: 'M -200 -40 L -200 -120 L -120 -130 L -80 -200 L 90 -200 L 130 -130 L 200 -115 L 200 -40 Z', fill: '#2b2b3a' }, node);
  el('polygon', { points: '-65,-190 -5,-190 -5,-135 -100,-135', fill: '#a9d6e5' }, node);
  el('polygon', { points: '5,-190 80,-190 110,-135 5,-135', fill: '#a9d6e5' }, node);
  el('rect', { x: -25, y: -220, width: 50, height: 20, fill: '#ffd166' }, node);
  for (const x of [-120, 120]) el('circle', { cx: x, cy: -40, r: 36, fill: '#111' }, node);
  return { node };
};
