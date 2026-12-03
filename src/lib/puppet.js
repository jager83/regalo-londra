// Sagome di carta snodate con viso fotografico.
import { el, FONT, set, text } from './svg.js';
import { PAPER_SHADOW } from './paper.js';
import { jitter } from './stopmotion.js';

export const BASE_HEIGHT = 560;
const SKIN = '#f1c7a5';
const SHOES = '#2b2b3a';
const PAPER = '#fffaf0';

const DEFAULT_POSE = { x: 0, y: 0, s: 1, rot: 0, testa: 0, bracioSx: 8, bracioDx: -8, gambaSx: 0, gambaDx: 0, viso: 1 };

export const faceLayout = (dims, { centro, zoom }, rx) => {
  const width = 2 * rx * zoom;
  const height = width * (dims.h / dims.w);
  return { x: -centro[0] * width, y: -centro[1] * height, width, height };
};

export const faceSource = (persona, viso) => {
  if (viso === 2 && persona.dims2) {
    return {
      dims: persona.dims2,
      framing: { centro: persona.centro2 ?? persona.centro, zoom: persona.zoom2 ?? persona.zoom },
    };
  }
  return { dims: persona.dims1, framing: { centro: persona.centro, zoom: persona.zoom } };
};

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

// Viso nell'ovale; segnaposto con l'iniziale finché la foto manca.
const addFace = (parent, persona, { dims, framing }, { rx, ry, clipId }) => {
  const group = el('g', {}, parent);
  if (!dims) {
    el('ellipse', { rx, ry, fill: '#f8edeb' }, group);
    text(persona.nome[0], { 'text-anchor': 'middle', y: ry * 0.35, 'font-size': ry, fill: persona.colore, 'font-family': FONT }, group);
    return group;
  }
  const clip = el('clipPath', { id: clipId }, group);
  el('ellipse', { rx, ry }, clip);
  el('image', { href: dims.src, ...faceLayout(dims, framing, rx), preserveAspectRatio: 'none', 'clip-path': `url(#${clipId})` }, group);
  return group;
};

export const createFaceBadge = (parent, persona, { r, cx = 0, cy = 0, idPrefix, viso = 1 }) => {
  const group = el('g', { transform: `translate(${cx}, ${cy})`, filter: PAPER_SHADOW }, parent);
  el('circle', { r: r * 1.12, fill: PAPER }, group);
  addFace(group, persona, faceSource(persona, viso), { rx: r, ry: r, clipId: `${idPrefix}-badge-${persona.id}` });
  return group;
};

export const createPuppet = (parent, persona, idPrefix) => {
  const h = BASE_HEIGHT * persona.altezza;
  const legLen = 0.36 * h;
  const legW = 0.08 * h;
  const torsoH = 0.34 * h;
  const neckY = -legLen - torsoH;
  const armLen = 0.3 * h;
  const armW = 0.07 * h;
  const rx = 0.125 * h;
  const ry = 0.155 * h;
  const key = `${idPrefix}-${persona.id}`;
  const root = el('g', { filter: PAPER_SHADOW }, parent);

  const limb = (x, y, length, width, fill, end) => {
    const group = el('g', {}, root);
    el('rect', { x: -width / 2, y: 0, width, height: length, rx: width / 2, fill }, group);
    if (end === 'scarpa') el('ellipse', { cx: 0, cy: length, rx: width * 0.8, ry: width * 0.4, fill: SHOES }, group);
    if (end === 'mano') el('circle', { cx: 0, cy: length, r: width * 0.6, fill: SKIN }, group);
    return { group, x, y };
  };

  const legs = [
    limb(-0.06 * h, -legLen, legLen, legW, persona.gambe, 'scarpa'),
    limb(0.06 * h, -legLen, legLen, legW, persona.gambe, 'scarpa'),
  ];
  const skirt = persona.abito === 'vestito';
  const bottomY = skirt ? -legLen + 0.12 * h : -legLen + 0.02 * h;
  const bottomW = skirt ? 0.22 * h : 0.14 * h;
  el('path', { d: `M ${-0.13 * h} ${neckY} L ${0.13 * h} ${neckY} L ${bottomW} ${bottomY} L ${-bottomW} ${bottomY} Z`, fill: persona.colore }, root);
  el('rect', { x: -0.03 * h, y: neckY - 0.03 * h, width: 0.06 * h, height: 0.05 * h, fill: SKIN }, root);
  const arms = [
    limb(-0.13 * h, neckY + 0.04 * h, armLen, armW, persona.colore, 'mano'),
    limb(0.13 * h, neckY + 0.04 * h, armLen, armW, persona.colore, 'mano'),
  ];

  const head = el('g', {}, root);
  const face = el('g', { transform: `translate(0, ${-ry * 0.9})` }, head);
  el('ellipse', { rx: rx * 1.1, ry: ry * 1.08, fill: PAPER }, face);
  const face1 = addFace(face, persona, faceSource(persona, 1), { rx, ry, clipId: `${key}-viso-1` });
  const face2 = persona.dims2 ? addFace(face, persona, faceSource(persona, 2), { rx, ry, clipId: `${key}-viso-2` }) : null;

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
