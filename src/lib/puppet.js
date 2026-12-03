// Sagome di carta snodate (bambola con fermacampioni) con il viso fotografico scontornato.
import { el, FONT, set, text } from './svg.js';
import { P, PEZZO, STICKER } from './paper.js';
import { jitter } from './stopmotion.js';

export const BASE_HEIGHT = 560;

const DEFAULT_POSE = { x: 0, y: 0, s: 1, rot: 0, testa: 0, bracioSx: 8, bracioDx: -8, gambaSx: 0, gambaDx: 0, viso: 1 };

export const facePath = (id, n) => `private/visi/${id}-${n}.png`;

// persona.visi = [prima, seconda] già caricate; senza seconda resta la prima.
export const faceSource = (persona, viso) => (viso === 2 && persona.visi?.[1]) || persona.visi?.[0] || null;

export const walk = (t, phase = 0, amp = 22) => {
  const swing = Math.sin(t * 2 * Math.PI * 1.6 + phase);
  return {
    gambaSx: swing * amp,
    gambaDx: -swing * amp,
    bracioSx: -swing * amp * 0.8,
    bracioDx: swing * amp * 0.8,
    y: -Math.abs(swing) * 6,
  };
};

export const jump = (t, phase = 0, height = 60) => -Math.abs(Math.sin(t * Math.PI * 2 + phase)) * height;

// Viso adesivo di lato `size`, centrato in (0, 0); segnaposto con l'iniziale finché il viso manca.
const addFace = (parent, persona, src, size) => {
  const group = el('g', { filter: STICKER }, parent);
  if (!src) {
    el('circle', { r: size * 0.36, fill: P.peach }, group);
    text(persona.nome[0], { 'text-anchor': 'middle', y: size * 0.13, 'font-size': size * 0.38, fill: persona.colore, 'font-family': FONT }, group);
    return group;
  }
  el('image', { href: src, x: -size / 2, y: -size / 2, width: size, height: size }, group);
  return group;
};

export const createFaceBadge = (parent, persona, { r, cx = 0, cy = 0, viso = 1 }) => {
  const group = el('g', { transform: `translate(${cx}, ${cy})` }, parent);
  addFace(group, persona, faceSource(persona, viso), r * 2.4);
  return group;
};

export const createPuppet = (parent, persona, idPrefix) => {
  const h = BASE_HEIGHT * persona.altezza;
  const faceSize = 0.52 * h;
  const neckY = -h + 0.78 * faceSize;
  const hipY = neckY + 0.3 * h;
  const key = `${idPrefix}-${persona.id}`;
  const root = el('g', {}, parent);

  const pin = (x, y) => el('circle', { cx: x, cy: y, r: 0.018 * h, fill: P.gold, stroke: '#9c7412', 'stroke-width': 2 }, root);

  const leg = (side) => {
    const group = el('g', { filter: PEZZO }, root);
    const length = -hipY + 0.02 * h;
    el('rect', { x: -0.045 * h, y: 0, width: 0.09 * h, height: length, rx: 0.03 * h, fill: persona.gambe }, group);
    el('path', { d: `M ${-0.06 * h + side * 0.015 * h} ${length} q ${side * 0.02 * h} ${-0.07 * h} ${0.12 * h} 0 Z`, fill: P.ink }, group);
    return { group, x: side * 0.065 * h, y: hipY - 0.02 * h };
  };

  const arm = (side) => {
    const group = el('g', { filter: PEZZO }, root);
    el('rect', { x: -0.04 * h, y: 0, width: 0.08 * h, height: 0.26 * h, rx: 0.04 * h, fill: persona.colore }, group);
    el('circle', { cx: 0, cy: 0.27 * h, r: 0.048 * h, fill: P.skin }, group);
    return { group, x: side * 0.15 * h, y: neckY + 0.04 * h };
  };

  const legs = [leg(-1), leg(1)];
  const busto = persona.abito === 'vestito'
    ? `M ${-0.12 * h} ${neckY} L ${0.12 * h} ${neckY} L ${0.13 * h} ${neckY + 0.12 * h} L ${0.24 * h} ${hipY + 0.06 * h} Q 0 ${hipY + 0.1 * h} ${-0.24 * h} ${hipY + 0.06 * h} L ${-0.13 * h} ${neckY + 0.12 * h} Z`
    : `M ${-0.16 * h} ${neckY} L ${0.16 * h} ${neckY} L ${0.18 * h} ${hipY + 0.02 * h} L ${-0.18 * h} ${hipY + 0.02 * h} Z`;
  el('path', { d: busto, fill: persona.colore, filter: PEZZO }, root);
  const arms = [arm(-1), arm(1)];
  [...legs, ...arms].forEach((part) => pin(part.x, part.y + 0.01 * h));

  // La testa ruota attorno al collo; il viso scende un po' sotto il collo, come nei ritagli veri.
  const head = el('g', {}, root);
  const face = el('g', { transform: `translate(0, ${-0.28 * faceSize})` }, head);
  const face1 = addFace(face, persona, faceSource(persona, 1), faceSize);
  const face2 = persona.visi?.[1] ? addFace(face, persona, faceSource(persona, 2), faceSize) : null;

  const pose = (p, tStep) => {
    const q = { ...DEFAULT_POSE, ...p };
    const j = (part, amp) => jitter(`${key}-${part}`, tStep, amp);
    set(root, { transform: `translate(${q.x + j('x', 3)}, ${q.y + j('y', 2)}) rotate(${q.rot + j('rot', 1.2)}) scale(${q.s})` });
    const turn = (part, angle, name) => set(part.group, { transform: `translate(${part.x}, ${part.y}) rotate(${angle + j(name, 2.5)})` });
    turn(legs[0], q.gambaSx, 'gsx');
    turn(legs[1], q.gambaDx, 'gdx');
    turn(arms[0], q.bracioSx, 'bsx');
    turn(arms[1], q.bracioDx, 'bdx');
    set(head, { transform: `translate(0, ${neckY}) rotate(${q.testa + j('testa', 3)})` });
    const second = q.viso === 2 && face2;
    set(face1, { display: second ? 'none' : 'inline' });
    if (face2) set(face2, { display: second ? 'inline' : 'none' });
  };

  return { node: root, pose, height: h };
};

export const createFamily = (parent, { famiglia, idPrefix }) => famiglia.map((persona) => createPuppet(parent, persona, idPrefix));
