# Video regalo Londra: piano di implementazione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** un MP4 verticale di circa 1:55 in stile paper-cut a passo uno con la famiglia e London Calling, servito da una pagina regalo su GitHub Pages aperta da un QR.

**Architecture:** l'animazione è SVG costruito una volta e aggiornato da una funzione pura `render(t)`. Una timeline sceglie la scena e le passa il tempo locale già arrotondato al passo uno. `render.mjs` apre l'anteprima in Puppeteer, fotografa ogni fotogramma e con ffmpeg compone l'MP4 con l'estratto audio. La pagina in `docs/<slug>/` mostra solo l'MP4.

**Tech Stack:** JavaScript ES2022 Vanilla (moduli ES, nessun bundler), SVG, Node 20 (`node --test`, `http`), Puppeteer (solo sviluppo), ffmpeg/ffprobe (Homebrew).

**Spec:** `openspec/changes/video-londra/specs/` (`animazione-video`, `generazione-video`, `pagina-regalo`) e `openspec/changes/video-londra/design.md`.

## Global Constraints

- Fotogramma 1080×1920, 30 fps; durata totale tra 100 e 115 s; Londra (`londra-popup` + `londra-scorre`) almeno il 40% del totale.
- Ordine scene: `apertura`, `valigia`, `volo`, `londra-popup`, `londra-scorre`, `festa`, `biglietto`.
- Pose a 12 al secondo: le scene ricevono solo tempo già passato da `step()`. Niente `Math.random()` né `Date.now()` nel codice dell'animazione.
- Altezze: Roberto 1, Lorella 0.92, Giulia 0.72, Silvia 0.58. Colori: Roberto `#1d3557` (blu navy), Lorella `#c1121f` (rosso), Giulia `#8ecae6` (azzurro), Silvia `#ffafcc` (rosa).
- Ordine in `src/famiglia.json`: roberto, lorella, giulia, silvia. Le scene usano questo ordine per le posizioni.
- Testi esatti: «Per Lorella», «Buon compleanno Lorella!», «Nel 2027 si va a Londra», «London», «quando vuoi tu», «Tocca per aprire il tuo regalo», «Riguarda», «Riprova».
- MP4: H.264 `yuv420p`, AAC, `+faststart`, sotto i 50 MB.
- Foto originali, MP3 e `out/` mai tracciati da git. Pagina pubblicata: solo `docs/`.
- Nessuna libreria nella pagina pubblicata. JS: `const` con arrow function, early return. CSS: una dichiarazione per riga, classi, niente ID come selettori, niente `!important`.
- Slug della pagina: `173035b83cf8`. Indirizzo pubblico: `https://jager83.github.io/regalo-londra/173035b83cf8/`.
- Commit con email `bonroberto83@gmail.com` (già impostata) e riga `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

- Foto con proporzioni diverse (verticale, orizzontale) o seconda foto mancante: il viso resta centrato nell'ovale, o si usa la prima foto. Test in 3.1 (`faceLayout`, `faceSource`).
- Taglio audio più corto dell'animazione, oppure scena oltre la fine del taglio: il video dura comunque quanto l'animazione, con l'audio sfumato o assente, senza crash. Test in 4.1 (`audioPlan`).
- Doppio tocco veloce su «Tocca per aprire il tuo regalo»: un solo avvio. Test in 7.1.
- Generazione interrotta o ripetuta: nessun fotogramma vecchio finisce nel video, perché il numero di fotogrammi è esatto e la cartella viene svuotata. Test in 4.1 (`frameTimes`); svuotamento in 6.1.
- Telefono girato in orizzontale: il video resta tutto visibile. Test in 7.1.

---

## 1. Base del progetto e passo uno

**Files:**
- Create: `package.json`, `config.json`, `src/famiglia.json`, `src/lib/stopmotion.js`
- Test: `test/stopmotion.test.mjs`, `test/repo.test.mjs`

**Interfaces:**
- Produces: `step(t, fps = 12): number`, `hash(text): number`, `rand(seed): number` in [0,1), `jitter(key, tStep, amp): number` in [-amp, amp], `clamp01`, `lerp(a, b, x)`, `progress(t, from, to)`, `ease(x)`, `pop(t, at, dur = 0.5)` (0 prima, 1 dopo, rimbalzo in mezzo), `wrap(value, length, offset = 0)`.

- [x] 1.1 Creare `package.json`, `config.json` e `src/famiglia.json`, poi installare Puppeteer. Verifica: `npm ls puppeteer` mostra la versione installata.

`package.json`:
```json
{
  "name": "regalo-londra",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test",
    "serve": "node serve.mjs",
    "render": "node render.mjs",
    "provino": "node render.mjs --provino"
  }
}
```

`config.json`:
```json
{
  "slug": "173035b83cf8",
  "fps": 30,
  "larghezza": 1080,
  "altezza": 1920,
  "crf": 20,
  "audio": {
    "file": "private/london-calling.mp3",
    "inizio": 0,
    "fine": 105,
    "fadeIn": 0.5,
    "fadeOut": 3
  }
}
```

`src/famiglia.json` (centro e zoom provvisori, si regolano in 15.2):
```json
[
  { "id": "roberto", "nome": "Roberto", "foto1": "private/foto/roberto-1.jpg", "foto2": "private/foto/roberto-2.jpg", "centro": [0.5, 0.4], "zoom": 2.6, "colore": "#1d3557", "gambe": "#2b2b3a", "abito": "giacca", "altezza": 1 },
  { "id": "lorella", "nome": "Lorella", "foto1": "private/foto/lorella-1.jpg", "foto2": "private/foto/lorella-2.jpg", "centro": [0.5, 0.4], "zoom": 2.6, "colore": "#c1121f", "gambe": "#3a2e39", "abito": "vestito", "altezza": 0.92 },
  { "id": "giulia", "nome": "Giulia", "foto1": "private/foto/giulia-1.jpg", "foto2": "private/foto/giulia-2.jpg", "centro": [0.5, 0.4], "zoom": 2.6, "colore": "#8ecae6", "gambe": "#f1c7a5", "abito": "vestito", "altezza": 0.72 },
  { "id": "silvia", "nome": "Silvia", "foto1": "private/foto/silvia-1.jpg", "foto2": "private/foto/silvia-2.jpg", "centro": [0.5, 0.4], "zoom": 2.6, "colore": "#ffafcc", "gambe": "#f1c7a5", "abito": "vestito", "altezza": 0.58 }
]
```

Run: `npm install --save-dev puppeteer && npm ls puppeteer`

- [x] 1.2 Scrivere i test che falliscono. Verifica: `npm test` fallisce con `Cannot find module '../src/lib/stopmotion.js'`.

`test/stopmotion.test.mjs`:
```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ease, jitter, pop, progress, rand, step, wrap } from '../src/lib/stopmotion.js';

test('step tiene la posa per tutto il passo', () => {
  assert.equal(step(0), 0);
  assert.equal(step(1 / 30), 0);
  assert.equal(step(2 / 30), 0);
  assert.equal(step(3 / 30), 1 / 12);
  assert.equal(step(1 / 12), 1 / 12);
  assert.equal(step(1), 1);
});

test('due fotogrammi a 30 fps nello stesso passo danno lo stesso tempo', () => {
  for (let i = 0; i < 300; i += 1) {
    const a = step(i / 30);
    const b = step((i + 1) / 30);
    assert.ok(b === a || b - a > 0.08, `fotogrammi ${i} e ${i + 1}`);
  }
});

test('rand resta tra 0 e 1', () => {
  for (let seed = -500; seed < 500; seed += 1) {
    const value = rand(seed);
    assert.ok(value >= 0 && value < 1, `seed ${seed}`);
  }
});

test('jitter è deterministico, limitato e varia tra le pose', () => {
  const first = jitter('roberto-testa', 0.5, 3);
  assert.equal(jitter('roberto-testa', 0.5, 3), first);
  const values = Array.from({ length: 24 }, (_, i) => jitter('roberto-testa', i / 12, 3));
  values.forEach((value) => assert.ok(Math.abs(value) <= 3));
  assert.ok(new Set(values).size > 20);
  assert.notEqual(jitter('lorella-testa', 0.5, 3), first);
});

test('progress, ease e pop', () => {
  assert.equal(progress(5, 0, 10), 0.5);
  assert.equal(progress(-1, 0, 10), 0);
  assert.equal(progress(11, 0, 10), 1);
  assert.equal(ease(0), 0);
  assert.equal(ease(0.5), 0.5);
  assert.equal(ease(1), 1);
  assert.equal(pop(0.9, 1), 0);
  assert.equal(pop(2, 1), 1);
  assert.ok(pop(1.3, 1) > 0.5);
});

test('wrap riporta il valore nel giro', () => {
  assert.equal(wrap(5, 10), 5);
  assert.equal(wrap(-3, 10), 7);
  assert.equal(wrap(23, 10, 2), 1);
});
```

`test/repo.test.mjs`:
```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

test('foto, MP3 e out sono ignorati da git', () => {
  for (const path of ['private/foto/roberto-1.jpg', 'private/london-calling.mp3', 'out/frames/00000.png']) {
    assert.equal(spawnSync('git', ['check-ignore', '-q', path]).status, 0, path);
  }
});

test('nessun file privato è tracciato', () => {
  const tracked = spawnSync('git', ['ls-files'], { encoding: 'utf8' }).stdout.split('\n');
  assert.deepEqual(tracked.filter((file) => file.startsWith('private/') || file.endsWith('.mp3')), []);
});
```

Run: `npm test`
Expected: FAIL su `stopmotion.test.mjs` (modulo assente), PASS su `repo.test.mjs`.

- [x] 1.3 Implementare `src/lib/stopmotion.js`. Verifica: `npm test` tutto PASS.

```js
// Tempo a passo uno e rumore deterministico: usati da browser e Node.

export const POSE_FPS = 12;

// +1e-9: 1/12 * 12 in virgola mobile può dare 0.9999999.
export const step = (t, fps = POSE_FPS) => Math.floor(t * fps + 1e-9) / fps;

export const hash = (text) => {
  let h = 0x811c9dc5;
  for (const char of String(text)) {
    h ^= char.codePointAt(0);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
};

// mulberry32, un solo valore per seme.
export const rand = (seed) => {
  let a = (seed + 0x6d2b79f5) | 0;
  a = Math.imul(a ^ (a >>> 15), a | 1);
  a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
  return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
};

export const jitter = (key, tStep, amp) => (rand(hash(key) ^ Math.round(tStep * 1000)) * 2 - 1) * amp;

export const clamp01 = (x) => Math.min(1, Math.max(0, x));

export const lerp = (a, b, x) => a + (b - a) * x;

export const progress = (t, from, to) => clamp01((t - from) / (to - from));

export const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - ((-2 * x + 2) ** 2) / 2);

export const pop = (t, at, dur = 0.5) => {
  const x = progress(t, at, at + dur);
  if (x === 0) return 0;
  if (x === 1) return 1;
  return ease(x) + Math.sin(x * Math.PI) * 0.2;
};

export const wrap = (value, length, offset = 0) => (((value % length) + length) % length) - offset;
```

Run: `npm test`
Expected: PASS

- [x] 1.4 Commit. Verifica: `git log --oneline -1` mostra il commit.

```bash
git add package.json package-lock.json config.json src/famiglia.json src/lib/stopmotion.js test/
git commit -m "Base del progetto e funzioni del passo uno" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## 2. Timeline

**Files:**
- Create: `src/lib/timeline.js`
- Test: `test/timeline.test.mjs`

**Interfaces:**
- Consumes: niente.
- Produces: `createTimeline(scenes)` con `scenes: Array<{ id: string, duration: number, create: Function }>`. Restituisce `{ scenes: Array<{ id, duration, create, start }>, total: number, at(t): { scene, local } }`. `at` limita `t` a `[0, total)`. Lancia `Error` se una durata non è un numero positivo.

- [x] 2.1 Scrivere i test che falliscono. Verifica: `npm test` fallisce su `timeline.test.mjs`.

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTimeline } from '../src/lib/timeline.js';

const fake = (id, duration) => ({ id, duration, create: () => () => {} });
const timeline = createTimeline([fake('a', 2), fake('b', 3), fake('c', 5)]);

test('le scene si susseguono senza buchi', () => {
  assert.deepEqual(timeline.scenes.map((s) => s.start), [0, 2, 5]);
  assert.equal(timeline.total, 10);
});

test('at trova scena e tempo locale', () => {
  assert.deepEqual([timeline.at(0).scene.id, timeline.at(0).local], ['a', 0]);
  assert.deepEqual([timeline.at(2).scene.id, timeline.at(2).local], ['b', 0]);
  assert.equal(timeline.at(6.5).scene.id, 'c');
  assert.equal(timeline.at(6.5).local, 1.5);
});

test('tempo fuori intervallo: primo o ultimo fotogramma', () => {
  assert.deepEqual([timeline.at(-4).scene.id, timeline.at(-4).local], ['a', 0]);
  const fine = timeline.at(99);
  assert.equal(fine.scene.id, 'c');
  assert.ok(fine.local < 5 && fine.local > 4.99);
});

test('durata non valida', () => {
  assert.throws(() => createTimeline([fake('x', 0)]), /durata/);
  assert.throws(() => createTimeline([fake('x', Number.NaN)]), /durata/);
});
```

Run: `npm test`
Expected: FAIL (`Cannot find module`).

- [x] 2.2 Implementare `src/lib/timeline.js`. Verifica: `npm test` PASS.

```js
// Timeline: sceglie la scena per l'istante t e calcola il tempo locale.

export const createTimeline = (scenes) => {
  let start = 0;
  const entries = scenes.map((scene) => {
    if (!(Number.isFinite(scene.duration) && scene.duration > 0)) {
      throw new Error(`durata non valida per la scena ${scene.id}: ${scene.duration}`);
    }
    const entry = { ...scene, start };
    start += scene.duration;
    return entry;
  });
  const total = start;

  const at = (t) => {
    const clamped = Math.min(Math.max(t, 0), total - 1e-6);
    const scene = entries.find((entry) => clamped < entry.start + entry.duration) ?? entries.at(-1);
    return { scene, local: clamped - scene.start };
  };

  return { scenes: entries, total, at };
};
```

Run: `npm test`
Expected: PASS

- [x] 2.3 Commit. Verifica: `git log --oneline -1`.

```bash
git add src/lib/timeline.js test/timeline.test.mjs
git commit -m "Timeline delle scene" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## 3. SVG, carta e sagome snodate

**Files:**
- Create: `src/lib/svg.js`, `src/lib/paper.js`, `src/lib/puppet.js`
- Test: `test/puppet.test.mjs`, `test/famiglia.test.mjs`

**Interfaces:**
- Consumes: `jitter`, `rand` da `stopmotion.js`.
- Produces:
  - `svg.js`: `SVG_NS`, `FONT`, `set(node, attrs): node`, `el(tag, attrs = {}, parent = null): SVGElement`, `text(content, attrs, parent): SVGTextElement`.
  - `paper.js`: `PAPER_SHADOW` (`'url(#ombra-carta)'`), `addPaperDefs(svg)`, `addGrain(svg, width, height)`, `paperLabel(parent, content, { size, fill, color }): SVGGElement`, centrato su (0, 0).
  - `puppet.js`: `BASE_HEIGHT = 560`, `faceLayout(dims, framing, rx)`, `faceSource(persona, viso)`, `walk(t, phase = 0, amp = 22)`, `jump(t, phase = 0, height = 60)`, `createPuppet(parent, persona, idPrefix): { node, pose(p, tStep), height }`, `createFamily(parent, { famiglia, idPrefix })`, `createFaceBadge(parent, persona, { r, cx, cy, idPrefix, viso })`.
  - Una persona arricchita (preparata in `main.js`, task 5) è l'oggetto di `famiglia.json` più `dims1` e `dims2`: `{ src, w, h } | null`.
  - Posa: `{ x, y, s, rot, testa, bracioSx, bracioDx, gambaSx, gambaDx, viso }`, in gradi. Origine ai piedi. Braccio sinistro verso l'esterno = angolo positivo, braccio destro verso l'esterno = negativo, braccio alzato circa ±150.

- [x] 3.1 Scrivere i test che falliscono, per le parti pure e per i dati della famiglia. Verifica: `npm test` fallisce su `puppet.test.mjs`.

`test/puppet.test.mjs`:
```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { faceLayout, faceSource, jump, walk } from '../src/lib/puppet.js';

test('faceLayout centra il punto scelto della foto nell\'ovale', () => {
  const verticale = faceLayout({ w: 100, h: 200 }, { centro: [0.5, 0.5], zoom: 1 }, 50);
  assert.deepEqual(verticale, { x: -50, y: -100, width: 100, height: 200 });
  const orizzontale = faceLayout({ w: 400, h: 200 }, { centro: [0.25, 0.5], zoom: 2 }, 50);
  assert.deepEqual(orizzontale, { x: -50, y: -50, width: 200, height: 100 });
});

test('faceSource usa la seconda foto solo se esiste', () => {
  const base = { centro: [0.5, 0.4], zoom: 2, dims1: { src: 'a', w: 1, h: 1 }, dims2: null };
  assert.equal(faceSource(base, 2).dims.src, 'a');
  const doppia = { ...base, dims2: { src: 'b', w: 1, h: 1 }, centro2: [0.3, 0.3] };
  assert.equal(faceSource(doppia, 2).dims.src, 'b');
  assert.deepEqual(faceSource(doppia, 2).framing, { centro: [0.3, 0.3], zoom: 2 });
  assert.equal(faceSource(doppia, 1).dims.src, 'a');
});

test('walk è simmetrico e parte da fermo', () => {
  const start = walk(0);
  assert.equal(start.gambaSx, 0);
  const mid = walk(0.1, 0.5);
  assert.equal(mid.gambaSx, -mid.gambaDx);
  assert.ok(mid.y <= 0);
});

test('jump resta sopra il suolo e non supera l\'altezza', () => {
  for (let t = 0; t < 2; t += 0.05) {
    const y = jump(t, 0.3, 60);
    assert.ok(y <= 0 && y >= -60);
  }
});
```

`test/famiglia.test.mjs`:
```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const famiglia = JSON.parse(await readFile(new URL('../src/famiglia.json', import.meta.url), 'utf8'));

test('ordine, altezze e colori come da spec', () => {
  assert.deepEqual(famiglia.map((p) => p.id), ['roberto', 'lorella', 'giulia', 'silvia']);
  assert.deepEqual(famiglia.map((p) => p.altezza), [1, 0.92, 0.72, 0.58]);
  assert.deepEqual(famiglia.map((p) => p.colore), ['#1d3557', '#c1121f', '#8ecae6', '#ffafcc']);
});
```

Run: `npm test`
Expected: FAIL su `puppet.test.mjs` (modulo assente), PASS su `famiglia.test.mjs`.

- [x] 3.2 Implementare `src/lib/svg.js` e `src/lib/paper.js`. Verifica: `node -e "import('./src/lib/paper.js')"` termina senza errori.

`src/lib/svg.js`:
```js
// Creazione di elementi SVG.

export const SVG_NS = 'http://www.w3.org/2000/svg';
export const FONT = "'Arial Rounded MT Bold', 'Arial Black', Arial, sans-serif";

export const set = (node, attrs) => {
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  return node;
};

export const el = (tag, attrs = {}, parent = null) => {
  const node = set(document.createElementNS(SVG_NS, tag), attrs);
  parent?.append(node);
  return node;
};

export const text = (content, attrs, parent) => {
  const node = el('text', attrs, parent);
  node.textContent = content;
  return node;
};
```

`src/lib/paper.js`:
```js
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
```

Run: `node -e "import('./src/lib/paper.js').then(() => console.log('ok'))"`
Expected: `ok`

- [x] 3.3 Implementare `src/lib/puppet.js`. Verifica: `npm test` PASS.

```js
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
```

Run: `npm test`
Expected: PASS

- [x] 3.4 Commit. Verifica: `git log --oneline -1`.

```bash
git add src/lib/svg.js src/lib/paper.js src/lib/puppet.js test/puppet.test.mjs test/famiglia.test.mjs
git commit -m "Sagome snodate, visi e stile carta" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## 4. Server locale e funzioni della generazione

**Files:**
- Create: `src/lib/server.mjs`, `src/lib/render-utils.mjs`, `serve.mjs`
- Test: `test/server.test.mjs`, `test/render-utils.test.mjs`

**Interfaces:**
- Produces:
  - `server.mjs`: `resolveSafe(root, urlPath): string | null` e `startServer({ root, host = '127.0.0.1', port = 0 }): Promise<{ server, url }>`, con supporto `Range`.
  - `render-utils.mjs`:
    - `validateCut({ inizio, fine }, durataMp3): string | null`;
    - `missingFiles({ config, famiglia, needAudio, needPhotos }, exists): string[]`;
    - `audioPlan(audio, from, duration, withFades): { start, length, filter } | null`;
    - `frameTimes({ from, duration, fps, provino }): number[]`.

- [x] 4.1 Scrivere i test che falliscono. Verifica: `npm test` fallisce sui due file nuovi.

`test/render-utils.test.mjs`:
```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { audioPlan, frameTimes, missingFiles, validateCut } from '../src/lib/render-utils.mjs';

test('validateCut', () => {
  assert.equal(validateCut({ inizio: 10, fine: 115 }, 200), null);
  assert.match(validateCut({ inizio: 50, fine: 40 }, 200), /audio\.fine/);
  assert.match(validateCut({ inizio: 0, fine: 250 }, 200), /durata dell'MP3/);
  assert.match(validateCut({ inizio: -1, fine: 10 }, 200), /audio\.inizio/);
});

test('missingFiles nomina persona e file', () => {
  const config = { audio: { file: 'private/a.mp3' } };
  const famiglia = [{ nome: 'Giulia', foto1: 'private/foto/giulia-1.jpg', foto2: 'private/foto/giulia-2.jpg' }];
  const nessuno = () => false;
  const errors = missingFiles({ config, famiglia, needAudio: true, needPhotos: true }, nessuno);
  assert.equal(errors.length, 2);
  assert.match(errors[0], /private\/a\.mp3/);
  assert.match(errors[1], /Giulia.*giulia-1\.jpg/);
  assert.deepEqual(missingFiles({ config, famiglia, needAudio: false, needPhotos: false }, nessuno), []);
  const soloPrima = (path) => path.endsWith('-1.jpg') || path.endsWith('.mp3');
  assert.deepEqual(missingFiles({ config, famiglia, needAudio: true, needPhotos: true }, soloPrima), []);
});

test('audioPlan: taglio lungo, corto, scena oltre la fine', () => {
  const audio = { inizio: 10, fine: 115, fadeIn: 0.5, fadeOut: 3 };
  assert.deepEqual(audioPlan(audio, 0, 105, true), {
    start: 10,
    length: 105,
    filter: 'afade=t=in:st=0:d=0.5,afade=t=out:st=102:d=3',
  });
  const corto = audioPlan({ ...audio, fine: 60 }, 0, 105, true);
  assert.equal(corto.length, 50);
  assert.match(corto.filter, /st=47:d=3/);
  assert.deepEqual(audioPlan(audio, 80, 25, false), { start: 90, length: 25, filter: null });
  assert.equal(audioPlan({ ...audio, fine: 60 }, 80, 25, false), null);
});

test('frameTimes: numero esatto di fotogrammi', () => {
  assert.equal(frameTimes({ from: 0, duration: 105, fps: 30, provino: false }).length, 3150);
  const scena = frameTimes({ from: 67, duration: 25, fps: 30, provino: false });
  assert.equal(scena.length, 750);
  assert.equal(scena[0], 67);
  assert.ok(scena.at(-1) < 92);
  assert.deepEqual(frameTimes({ from: 0, duration: 3.5, fps: 30, provino: true }), [0, 1, 2, 3]);
});
```

`test/server.test.mjs`:
```js
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolveSafe, startServer } from '../src/lib/server.mjs';

let dir;
let started;

before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'regalo-server-'));
  await writeFile(join(dir, 'index.html'), '<p>ciao</p>');
  await writeFile(join(dir, 'dati.bin'), '0123456789');
  started = await startServer({ root: dir });
});

after(async () => {
  started.server.close();
  await rm(dir, { recursive: true, force: true });
});

test('resolveSafe non esce dalla radice', () => {
  assert.ok(resolveSafe(dir, '/../../etc/passwd').startsWith(dir));
  assert.ok(resolveSafe(dir, '/%2e%2e/%2e%2e/x').startsWith(dir));
  assert.equal(resolveSafe(dir, '/a/b.js?x=1'), join(dir, 'a/b.js'));
});

test('serve index.html per la cartella', async () => {
  const response = await fetch(`${started.url}/`);
  assert.equal(response.status, 200);
  assert.equal(await response.text(), '<p>ciao</p>');
});

test('Range restituisce 206 con i byte richiesti', async () => {
  const response = await fetch(`${started.url}/dati.bin`, { headers: { Range: 'bytes=2-4' } });
  assert.equal(response.status, 206);
  assert.equal(response.headers.get('content-range'), 'bytes 2-4/10');
  assert.equal(await response.text(), '234');
});

test('file mancante: 404', async () => {
  assert.equal((await fetch(`${started.url}/niente.mp4`)).status, 404);
});
```

Run: `npm test`
Expected: FAIL (moduli assenti).

- [x] 4.2 Implementare `src/lib/render-utils.mjs`. Verifica: `node --test test/render-utils.test.mjs` PASS.

```js
// Funzioni pure della generazione: controlli, taglio audio, tempi dei fotogrammi.

export const validateCut = ({ inizio, fine }, durataMp3) => {
  if (!Number.isFinite(inizio) || inizio < 0) return `audio.inizio non valido: ${inizio}`;
  if (!Number.isFinite(fine) || fine <= inizio) return `audio.fine (${fine}) deve essere dopo audio.inizio (${inizio})`;
  if (fine > durataMp3) return `audio.fine (${fine}) supera la durata dell'MP3 (${durataMp3.toFixed(2)} s)`;
  return null;
};

export const missingFiles = ({ config, famiglia, needAudio, needPhotos }, exists) => {
  const errors = [];
  if (needAudio && !exists(config.audio.file)) errors.push(`Manca l'MP3: ${config.audio.file}`);
  if (!needPhotos) return errors;
  for (const persona of famiglia) {
    if (!persona.foto1 || !exists(persona.foto1)) errors.push(`Manca la prima foto di ${persona.nome}: ${persona.foto1}`);
  }
  return errors;
};

export const audioPlan = ({ inizio, fine, fadeIn, fadeOut }, from, duration, withFades) => {
  const start = inizio + from;
  const length = Math.min(fine - start, duration);
  if (length <= 0) return null;
  const filter = withFades
    ? `afade=t=in:st=0:d=${fadeIn},afade=t=out:st=${Math.max(0, length - fadeOut)}:d=${Math.min(fadeOut, length)}`
    : null;
  return { start, length, filter };
};

export const frameTimes = ({ from, duration, fps, provino }) => (provino
  ? Array.from({ length: Math.ceil(duration) }, (_, second) => from + second)
  : Array.from({ length: Math.round(duration * fps) }, (_, i) => from + i / fps));
```

Run: `node --test test/render-utils.test.mjs`
Expected: PASS

- [x] 4.3 Implementare `src/lib/server.mjs`. Verifica: `node --test test/server.test.mjs` PASS.

```js
// Server statico minimo per anteprima, cattura e prova dal telefono. Supporta Range per i video.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
};

export const resolveSafe = (root, urlPath) => {
  const decoded = decodeURIComponent(urlPath.split('?')[0]);
  const base = resolve(root);
  const full = resolve(base, `.${normalize(`/${decoded}`)}`);
  return full === base || full.startsWith(base + sep) ? full : null;
};

const send = async (request, response, file) => {
  const target = (await stat(file)).isDirectory() ? join(file, 'index.html') : file;
  const data = await readFile(target);
  const headers = {
    'Content-Type': TYPES[extname(target)] ?? 'application/octet-stream',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-store',
  };
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range ?? '');
  if (!range) {
    response.writeHead(200, { ...headers, 'Content-Length': data.length });
    response.end(data);
    return;
  }
  const start = range[1] === '' ? Math.max(0, data.length - Number(range[2])) : Number(range[1]);
  const end = range[1] !== '' && range[2] !== '' ? Math.min(Number(range[2]), data.length - 1) : data.length - 1;
  if (start > end || start >= data.length) {
    response.writeHead(416, { 'Content-Range': `bytes */${data.length}` });
    response.end();
    return;
  }
  response.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${data.length}`, 'Content-Length': end - start + 1 });
  response.end(data.subarray(start, end + 1));
};

export const startServer = ({ root, host = '127.0.0.1', port = 0 }) => new Promise((resolveStart) => {
  const server = createServer(async (request, response) => {
    let file;
    try {
      file = resolveSafe(root, request.url);
    } catch {
      response.writeHead(400);
      response.end();
      return;
    }
    if (!file) {
      response.writeHead(403);
      response.end();
      return;
    }
    try {
      await send(request, response, file);
    } catch {
      response.writeHead(404);
      response.end();
    }
  });
  server.listen(port, host, () => {
    const shownHost = host === '0.0.0.0' ? '127.0.0.1' : host;
    resolveStart({ server, url: `http://${shownHost}:${server.address().port}` });
  });
});
```

Run: `node --test test/server.test.mjs`
Expected: PASS

- [x] 4.4 Creare `serve.mjs` (anteprima, o `docs` per il telefono). Verifica: `node serve.mjs` stampa l'indirizzo dell'anteprima; `Ctrl+C` lo chiude.

```js
// Avvio: node serve.mjs (anteprima) | node serve.mjs --docs --lan (pagina regalo dal telefono).
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './src/lib/server.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const docs = args.includes('--docs');
const lan = args.includes('--lan');
const config = JSON.parse(await readFile(join(ROOT, 'config.json'), 'utf8'));

const lanAddress = () => Object.values(networkInterfaces())
  .flat()
  .find((address) => address.family === 'IPv4' && !address.internal)?.address;

const { url } = await startServer({ root: docs ? join(ROOT, 'docs') : ROOT, host: lan ? '0.0.0.0' : '127.0.0.1', port: 4173 });
const base = lan ? `http://${lanAddress()}:4173` : url;
console.log(docs ? `Pagina regalo: ${base}/${config.slug}/` : `Anteprima: ${base}/src/anteprima.html`);
```

Run: `node serve.mjs`
Expected: `Anteprima: http://127.0.0.1:4173/src/anteprima.html`

- [x] 4.5 Commit. Verifica: `npm test` PASS e `git log --oneline -1`.

```bash
git add src/lib/server.mjs src/lib/render-utils.mjs serve.mjs test/server.test.mjs test/render-utils.test.mjs
git commit -m "Server locale e funzioni pure della generazione" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## 5. Scene, cartelli provvisori, anteprima

**Files:**
- Create: `src/scene/index.js`, `src/scene/cartello.js`, `src/main.js`, `src/anteprima.html`, `src/anteprima.js`
- Test: `test/scene.test.mjs`

**Interfaces:**
- Consumes: `createTimeline`, `step`, `jitter`, `el`, `text`, `FONT`, `addPaperDefs`, `addGrain`, `PAPER_SHADOW`.
- Produces:
  - Contratto di scena: `{ id, duration, create(group, ctx) => update(tStep) }`, con `ctx = { famiglia, width, height, idPrefix }`. `famiglia` è l'array arricchito con `dims1` e `dims2`. `idPrefix` è uguale all'`id` della scena.
  - `scenes` e `LONDRA` da `src/scene/index.js`.
  - Nel browser: `window.ready: Promise`, `window.render(t): string` (restituisce l'id della scena), `window.timeline: { total, scenes: [{ id, start, duration }] }`, `window.setEtichetta(label | null)`.
  - Le scene ricevono solo `step(local)`, quindi i fotogrammi nello stesso passo sono identici per costruzione.

- [x] 5.1 Scrivere il test che fallisce. Verifica: `npm test` fallisce su `scene.test.mjs`.

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LONDRA, scenes } from '../src/scene/index.js';

const ORDINE = ['apertura', 'valigia', 'volo', 'londra-popup', 'londra-scorre', 'festa', 'biglietto'];
const totale = scenes.reduce((sum, scene) => sum + scene.duration, 0);

test('scene nell\'ordine concordato', () => {
  assert.deepEqual(scenes.map((scene) => scene.id), ORDINE);
  scenes.forEach((scene) => assert.equal(typeof scene.create, 'function', scene.id));
});

test('durata totale tra 100 e 110 secondi', () => {
  assert.ok(totale >= 100 && totale <= 110, `totale ${totale}`);
});

test('Londra almeno il 40%', () => {
  const londra = scenes.filter((scene) => LONDRA.includes(scene.id)).reduce((sum, scene) => sum + scene.duration, 0);
  assert.ok(londra / totale >= 0.4, `${londra}/${totale}`);
});
```

Run: `npm test`
Expected: FAIL (`Cannot find module '../src/scene/index.js'`).

- [x] 5.2 Creare `cartello.js` e `index.js`. Verifica: `npm test` PASS.

`src/scene/cartello.js`:
```js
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
```

`src/scene/index.js`:
```js
// Ordine e durate delle scene. Una scena disegnata sostituisce il suo cartello.
import { cartello } from './cartello.js';

export const scenes = [
  cartello('apertura', 12, 'Apertura', '#bfe3f0'),
  cartello('valigia', 12, 'Valigia', '#f6e7d7'),
  cartello('volo', 10, 'Volo', '#8ecae6'),
  cartello('londra-popup', 18, 'Londra pop-up', '#d8e2dc'),
  cartello('londra-scorre', 25, 'Londra che scorre', '#cfe1f2'),
  cartello('festa', 13, 'Festa', '#ffe5ec'),
  cartello('biglietto', 15, 'Biglietto', '#9d0208'),
];

export const LONDRA = ['londra-popup', 'londra-scorre'];
```

Run: `npm test`
Expected: PASS

- [x] 5.3 Creare `src/main.js`, `src/anteprima.html` e `src/anteprima.js`. Verifica: con `node serve.mjs`, `http://127.0.0.1:4173/src/anteprima.html` mostra i cartelli; ▶︎ li fa scorrere (muto se l'MP3 manca); la barra porta al secondo scelto; la console è senza errori.

`src/main.js`:
```js
// Monta lo stage SVG, prepara famiglia e scene, espone window.render(t) per anteprima e cattura.
import { createTimeline } from './lib/timeline.js';
import { step } from './lib/stopmotion.js';
import { el } from './lib/svg.js';
import { addGrain, addPaperDefs } from './lib/paper.js';
import { scenes } from './scene/index.js';

const WIDTH = 1080;
const HEIGHT = 1920;

const loadImage = (src) => new Promise((resolve) => {
  if (!src) {
    resolve(null);
    return;
  }
  const image = new Image();
  image.onload = () => resolve({ src, w: image.naturalWidth, h: image.naturalHeight });
  image.onerror = () => resolve(null);
  image.src = src;
});

const loadFamily = async () => {
  const famiglia = await (await fetch('./famiglia.json')).json();
  return Promise.all(famiglia.map(async (persona) => ({
    ...persona,
    dims1: await loadImage(persona.foto1 && `../${persona.foto1}`),
    dims2: await loadImage(persona.foto2 && `../${persona.foto2}`),
  })));
};

const start = async () => {
  const svg = el('svg', { viewBox: `0 0 ${WIDTH} ${HEIGHT}`, width: WIDTH, height: HEIGHT, role: 'img', 'aria-label': 'Animazione del regalo' }, document.getElementById('stage'));
  addPaperDefs(svg);
  const famiglia = await loadFamily();
  const timeline = createTimeline(scenes);
  const layers = timeline.scenes.map((scene) => {
    const group = el('g', { 'data-scena': scene.id, display: 'none' }, svg);
    return { group, update: scene.create(group, { famiglia, width: WIDTH, height: HEIGHT, idPrefix: scene.id }) };
  });
  addGrain(svg, WIDTH, HEIGHT);

  let current = -1;
  window.render = (t) => {
    const { scene, local } = timeline.at(t);
    const index = timeline.scenes.indexOf(scene);
    if (index !== current) {
      layers.forEach((layer, i) => layer.group.setAttribute('display', i === index ? 'inline' : 'none'));
      current = index;
    }
    layers[index].update(step(local));
    return scene.id;
  };
  window.timeline = {
    total: timeline.total,
    scenes: timeline.scenes.map(({ id, start: from, duration }) => ({ id, start: from, duration })),
  };
  window.render(0);
  await document.fonts.ready;
};

window.ready = start();
```

`src/anteprima.html`:
```html
<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Anteprima regalo Londra</title>
<style>
/* base */
body {
  background: #222;
  color: #eee;
  font-family: system-ui, sans-serif;
  margin: 0;
}
/* controlli */
.controls {
  align-items: center;
  display: flex;
  gap: 12px;
  height: 56px;
  padding: 0 12px;
}
.controls__range {
  flex: 1;
}
/* stage */
.stage {
  height: 1920px;
  transform-origin: 0 0;
  width: 1080px;
}
/* cattura */
.is-cattura {
  overflow: hidden;
}
.is-cattura .controls {
  display: none;
}
.etichetta {
  background: #000;
  color: #fff;
  font-size: 64px;
  left: 0;
  padding: 8px 20px;
  position: absolute;
  top: 0;
}
</style>
</head>
<body>
<div class="controls">
  <button type="button" id="play" aria-label="Riproduci o metti in pausa">▶︎</button>
  <input type="range" class="controls__range" id="tempo" min="0" max="105" step="0.01" value="0" aria-label="Tempo">
  <output id="ora" for="tempo">0.00 s</output>
</div>
<div class="stage" id="stage"></div>
<div class="etichetta" id="etichetta" hidden></div>
<audio id="audio" preload="auto"></audio>
<script type="module" src="./anteprima.js"></script>
</body>
</html>
```

`src/anteprima.js`:
```js
// Anteprima in tempo reale con audio tagliato; in modalità ?cattura solo lo stage.
import './main.js';

const cattura = new URLSearchParams(location.search).has('cattura');
document.body.classList.toggle('is-cattura', cattura);

window.setEtichetta = (label) => {
  const node = document.getElementById('etichetta');
  node.hidden = !label;
  node.textContent = label ?? '';
};

const setupPreview = async () => {
  await window.ready;
  const config = await (await fetch('../config.json')).json();
  const audio = document.getElementById('audio');
  const play = document.getElementById('play');
  const range = document.getElementById('tempo');
  const ora = document.getElementById('ora');
  const stage = document.getElementById('stage');
  const { total } = window.timeline;
  audio.src = `../${config.audio.file}`;
  range.max = total;

  const fit = () => {
    stage.style.transform = `scale(${Math.min((innerHeight - 56) / 1920, innerWidth / 1080)})`;
  };
  fit();
  addEventListener('resize', fit);

  let playing = false;
  let audioOk = false;
  let offset = 0;
  let startedAt = 0;
  const currentTime = () => (audioOk ? audio.currentTime - config.audio.inizio : offset + (performance.now() - startedAt) / 1000);

  const show = (t) => {
    window.render(t);
    range.value = t;
    ora.value = `${t.toFixed(2)} s`;
  };

  const tick = () => {
    if (!playing) return;
    const t = currentTime();
    if (t >= total) {
      playing = false;
      audio.pause();
      return;
    }
    show(t);
    requestAnimationFrame(tick);
  };

  const startAt = async (t) => {
    offset = t;
    startedAt = performance.now();
    audio.currentTime = config.audio.inizio + t;
    audioOk = await audio.play().then(() => true, () => false);
  };

  play.addEventListener('click', async () => {
    playing = !playing;
    if (!playing) {
      audio.pause();
      return;
    }
    await startAt(Number(range.value));
    tick();
  });

  range.addEventListener('input', async () => {
    const t = Number(range.value);
    show(t);
    if (playing) await startAt(t);
  });
};

if (!cattura) await setupPreview();
```

Run: `node serve.mjs` e apri l'indirizzo stampato.
Expected: cartelli che cambiano agli istanti 0, 12, 24, 34, 52, 77, 90.

- [x] 5.4 Commit. Verifica: `npm test` PASS e `git log --oneline -1`.

```bash
git add src/scene/ src/main.js src/anteprima.html src/anteprima.js test/scene.test.mjs
git commit -m "Scene provvisorie, stage e anteprima" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## 6. Generazione dell'MP4, della scena singola e del provino

**Files:**
- Create: `render.mjs`

**Interfaces:**
- Consumes: `startServer`, `validateCut`, `missingFiles`, `audioPlan`, `frameTimes`, e `window.ready`, `window.render`, `window.timeline`, `window.setEtichetta`.
- Produces:
  - `node render.mjs`: scrive `docs/<slug>/video.mp4` e `docs/<slug>/poster.jpg`.
  - `--scena <id>`: scrive `out/scena-<id>.mp4`.
  - `--provino`: scrive `out/provino.png`.
  - `--config <file>`: usa un'altra configurazione.

- [x] 6.1 Implementare `render.mjs`. Verifica: `node render.mjs --scena inesistente` esce con codice 1 e `✖` (dopo `brew install ffmpeg`).

```js
// Generazione: node render.mjs [--scena <id>] [--provino] [--config <file>]
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, stat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer';
import { startServer } from './src/lib/server.mjs';
import { audioPlan, frameTimes, missingFiles, validateCut } from './src/lib/render-utils.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const option = (name) => {
  const index = args.indexOf(name);
  return index === -1 ? null : args[index + 1];
};

class Stop extends Error {}
const fail = (message) => {
  throw new Stop(message);
};

const run = (command, commandArgs) => {
  const result = spawnSync(command, commandArgs, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (result.status !== 0) fail(`${command} non è riuscito:\n${result.stderr}`);
  return result.stdout;
};

const capture = async ({ config, scenaId, provino, framesDir }) => {
  const { server, url } = await startServer({ root: ROOT });
  const browser = await puppeteer.launch();
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: config.larghezza, height: config.altezza, deviceScaleFactor: 1 });
    await page.goto(`${url}/src/anteprima.html?cattura`, { waitUntil: 'networkidle0' });
    await page.evaluate(() => window.ready);
    const timeline = await page.evaluate(() => window.timeline);
    const scena = scenaId ? timeline.scenes.find((s) => s.id === scenaId) : null;
    if (scenaId && !scena) fail(`Scena sconosciuta: ${scenaId}. Scene: ${timeline.scenes.map((s) => s.id).join(', ')}`);
    const from = scena ? scena.start : 0;
    const duration = scena ? scena.duration : timeline.total;
    const times = frameTimes({ from, duration, fps: config.fps, provino });

    await rm(framesDir, { recursive: true, force: true });
    await mkdir(framesDir, { recursive: true });
    let lastScene = null;
    for (const [i, t] of times.entries()) {
      const label = provino ? `${Math.round(t)} s` : null;
      const sceneId = await page.evaluate((time, text) => {
        window.setEtichetta(text);
        return window.render(time);
      }, t, label);
      // Al cambio di scena le immagini appena mostrate hanno bisogno di un attimo per la decodifica.
      if (sceneId !== lastScene) {
        await new Promise((done) => setTimeout(done, 300));
        lastScene = sceneId;
      }
      await page.screenshot({ path: join(framesDir, `${String(i).padStart(5, '0')}.png`) });
      if (i % 30 === 0) process.stdout.write(`\rfotogrammi ${i + 1}/${times.length}`);
    }
    process.stdout.write('\n');
    return { from, duration, count: times.length, scena };
  } finally {
    await browser.close();
    server.close();
  }
};

const main = async () => {
  const scenaId = option('--scena');
  const provino = args.includes('--provino');
  const config = JSON.parse(await readFile(resolve(ROOT, option('--config') ?? 'config.json'), 'utf8'));
  const famiglia = JSON.parse(await readFile(join(ROOT, 'src/famiglia.json'), 'utf8'));

  if (spawnSync('ffmpeg', ['-version']).error) fail('ffmpeg non trovato. Installalo con: brew install ffmpeg');
  const errors = missingFiles({ config, famiglia, needAudio: !provino, needPhotos: !provino }, (path) => existsSync(resolve(ROOT, path)));
  if (errors.length) fail(errors.join('\n'));
  const audioFile = resolve(ROOT, config.audio.file);
  if (!provino) {
    const durataMp3 = Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', audioFile]));
    const error = validateCut(config.audio, durataMp3);
    if (error) fail(error);
  }

  const framesDir = join(ROOT, 'out', provino ? 'provino' : 'frames');
  const { from, duration, count, scena } = await capture({ config, scenaId, provino, framesDir });

  if (provino) {
    const output = join(ROOT, 'out', 'provino.png');
    run('ffmpeg', ['-y', '-framerate', '1', '-i', join(framesDir, '%05d.png'), '-vf', `scale=216:384,tile=10x${Math.ceil(count / 10)}`, '-frames:v', '1', output]);
    console.log(`Provino: ${output}`);
    return;
  }

  const output = scena ? join(ROOT, 'out', `scena-${scena.id}.mp4`) : join(ROOT, 'docs', config.slug, 'video.mp4');
  await mkdir(dirname(output), { recursive: true });
  const plan = audioPlan(config.audio, from, duration, !scena);
  const audioInput = plan ? ['-ss', String(plan.start), '-t', String(plan.length), '-i', audioFile] : [];
  const audioOutput = plan ? [...(plan.filter ? ['-af', plan.filter] : []), '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '192k'] : ['-an'];
  run('ffmpeg', [
    '-y', '-framerate', String(config.fps), '-i', join(framesDir, '%05d.png'),
    ...audioInput,
    ...audioOutput,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', String(config.crf), '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart', output,
  ]);
  if (!scena) run('ffmpeg', ['-y', '-i', join(framesDir, '00000.png'), '-q:v', '3', join(dirname(output), 'poster.jpg')]);

  const probe = JSON.parse(run('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,width,height:format=duration', '-of', 'json', output]));
  const video = probe.streams.find((s) => s.codec_type === 'video');
  if (video.width !== config.larghezza || video.height !== config.altezza) fail(`Dimensioni sbagliate: ${video.width}×${video.height}`);
  const durata = Number(probe.format.duration);
  if (Math.abs(durata - duration) > 0.1) console.warn(`⚠ Durata ${durata.toFixed(2)} s invece di ${duration} s`);
  const megabyte = (await stat(output)).size / 1024 / 1024;
  if (megabyte > 50) console.warn(`⚠ ${megabyte.toFixed(1)} MB: oltre i 50 MB, alza "crf" in config.json`);
  console.log(`Video: ${output} (${megabyte.toFixed(1)} MB, ${durata.toFixed(2)} s)`);
};

main().catch((error) => {
  console.error(`✖ ${error instanceof Stop ? error.message : error.stack}`);
  process.exitCode = 1;
});
```

Run: `brew install ffmpeg` (se manca), poi `node render.mjs --provino --scena inesistente; echo "codice $?"`
Expected: `✖ Scena sconosciuta: inesistente. Scene: apertura, …` e `codice 1`.

- [x] 6.2 Provare provino, controlli e scena con audio finto. Verifica: `out/provino.png` ha 105 riquadri numerati; senza foto la generazione si ferma nominando la persona; `out/scena-biglietto.mp4` dura 15 s ed è 1080×1920 con audio.

Run:
```bash
node render.mjs --provino && open out/provino.png
node render.mjs --scena biglietto; echo "codice $?"   # atteso: ✖ Manca l'MP3 … / Manca la prima foto di Roberto …, codice 1
mkdir -p out/prova private/foto
ffmpeg -n -f lavfi -i sine=frequency=440:duration=200 -q:a 4 out/prova/tono.mp3
for p in roberto lorella giulia silvia; do ffmpeg -n -f lavfi -i testsrc2=s=600x800 -frames:v 1 private/foto/$p-1.jpg; done
node -e "const c=require('./config.json'); c.audio.file='out/prova/tono.mp3'; require('fs').writeFileSync('out/prova/config.json', JSON.stringify(c))"
node render.mjs --config out/prova/config.json --scena biglietto
ffprobe -v error -show_entries stream=codec_type,width,height:format=duration -of compact out/scena-biglietto.mp4
```
Expected: ultimo comando con `video|width=1080|height=1920`, `audio` e `duration=15.0…`.
Le foto `testsrc2` in `private/foto/` sono provvisorie (`-n` non sovrascrive foto vere già presenti): si sostituiscono in 15.2.

- [x] 6.3 Commit. Verifica: `git status` non mostra `private/` né `out/`.

```bash
git add render.mjs
git commit -m "Generazione di MP4, scena singola e provino" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## 7. Pagina regalo

**Files:**
- Create: `docs/173035b83cf8/index.html`, `docs/index.html`, `docs/.nojekyll`
- Test: `test/pagina.test.mjs`

**Interfaces:**
- Consumes: `startServer`. In `docs/<slug>/`: `video.mp4` e `poster.jpg` da `render.mjs`.
- Produces: pagina con `#open`, `#video`, `#status`, `#error`, `#retry`, `#again`, e le classi `is-opening` e `is-playing` su `body`.

- [x] 7.1 Scrivere il test che fallisce (richiede ffmpeg per un video di prova da 2 s). Verifica: `node --test test/pagina.test.mjs` fallisce con `ENOENT` su `docs/173035b83cf8/index.html`.

```js
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import puppeteer from 'puppeteer';
import { startServer } from '../src/lib/server.mjs';

const config = JSON.parse(await readFile(new URL('../config.json', import.meta.url), 'utf8'));
const pagina = new URL(`../docs/${config.slug}/index.html`, import.meta.url);
const dirs = {};
const servers = {};
let browser;

before(async () => {
  for (const name of ['ok', 'ko']) {
    dirs[name] = await mkdtemp(join(tmpdir(), `regalo-${name}-`));
    await copyFile(pagina, join(dirs[name], 'index.html'));
  }
  const made = spawnSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', 'color=c=red:s=108x192:d=2', '-f', 'lavfi', '-i', 'sine=d=2', '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', join(dirs.ok, 'video.mp4')]);
  assert.equal(made.status, 0, 'ffmpeg deve creare il video di prova');
  servers.ok = await startServer({ root: dirs.ok });
  servers.ko = await startServer({ root: dirs.ko });
  browser = await puppeteer.launch();
});

after(async () => {
  await browser?.close();
  Object.values(servers).forEach(({ server }) => server.close());
  await Promise.all(Object.values(dirs).map((dir) => rm(dir, { recursive: true, force: true })));
});

const openPage = async (base, viewport = { width: 412, height: 915 }) => {
  const page = await browser.newPage();
  await page.setViewport(viewport);
  await page.goto(`${base}/`);
  return page;
};

test('ingresso: lingua, noindex, bottone accessibile, niente partenza da sola', async () => {
  const page = await openPage(servers.ok.url);
  const info = await page.evaluate(() => {
    const video = document.getElementById('video');
    return {
      lang: document.documentElement.lang,
      robots: document.querySelector('meta[name="robots"]')?.content,
      label: document.getElementById('open').getAttribute('aria-label'),
      paused: video.paused,
      preload: video.preload,
      playsInline: video.playsInline,
      title: video.title,
    };
  });
  assert.equal(info.lang, 'it');
  assert.match(info.robots, /noindex/);
  assert.equal(info.label, 'Tocca per aprire il tuo regalo');
  assert.equal(info.paused, true);
  assert.equal(info.preload, 'metadata');
  assert.equal(info.playsInline, true);
  assert.ok(info.title.length > 0);
  await page.close();
});

test('doppio tocco: un solo avvio, poi Riguarda riparte da capo', async () => {
  const page = await openPage(servers.ok.url);
  await page.click('#open');
  await page.click('#open').catch(() => {});
  assert.equal(await page.$eval('#open', (button) => button.disabled), true);
  await page.waitForFunction(() => document.getElementById('video').currentTime > 0.2, { timeout: 10000 });
  await page.waitForSelector('#again:not([hidden])', { timeout: 10000 });
  await page.click('#again');
  await page.waitForFunction(() => {
    const video = document.getElementById('video');
    return !video.paused && video.currentTime < 1.5;
  }, { timeout: 5000 });
  await page.close();
});

test('video mancante: messaggio e Riprova', async () => {
  const page = await openPage(servers.ko.url);
  await page.click('#open');
  await page.waitForSelector('#error:not([hidden])', { timeout: 10000 });
  assert.equal(await page.$eval('#retry', (button) => button.textContent.trim()), 'Riprova');
  await page.close();
});

test('telefono in orizzontale: video tutto visibile', async () => {
  const page = await openPage(servers.ok.url, { width: 915, height: 412 });
  await page.click('#open');
  await page.waitForSelector('body.is-playing');
  const box = await page.$eval('#video', (video) => video.getBoundingClientRect().toJSON());
  assert.ok(box.top >= 0 && box.left >= 0 && box.bottom <= 412 && box.right <= 915);
  await page.close();
});

test('la radice del sito non porta alla pagina', async () => {
  const root = await readFile(new URL('../docs/index.html', import.meta.url), 'utf8');
  assert.match(root, /noindex/);
  assert.ok(!root.includes(config.slug));
});
```

Run: `node --test test/pagina.test.mjs`
Expected: FAIL (`ENOENT`).

- [x] 7.2 Creare `docs/173035b83cf8/index.html`. Verifica: `node --test test/pagina.test.mjs` passa tranne il test sulla radice.

```html
<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title>Un regalo per te</title>
<style>
/* base */
*,
*::before,
*::after {
  box-sizing: border-box;
}
html,
body {
  height: 100%;
  margin: 0;
}
body {
  background: #f3e9dc;
  color: #1d3557;
  font-family: "Arial Rounded MT Bold", "Arial Black", Arial, sans-serif;
  overflow: hidden;
}
/* bottoni di carta */
.paper-button {
  background: #fffaf0;
  border: 0;
  border-radius: 10px;
  box-shadow: 4px 6px 0 rgba(43, 29, 14, 0.3);
  color: #c1121f;
  font: inherit;
  font-size: 1.25rem;
  padding: 16px 28px;
  transform: rotate(-2deg);
}
.paper-button:focus-visible {
  outline: 4px solid #1d3557;
  outline-offset: 4px;
}
/* ingresso */
.gift {
  align-content: center;
  display: grid;
  gap: 56px;
  inset: 0;
  justify-items: center;
  position: fixed;
}
.gift__box {
  background: #c1121f;
  box-shadow: 8px 10px 0 rgba(43, 29, 14, 0.25);
  height: 150px;
  position: relative;
  width: 190px;
}
.gift__ribbon {
  background: #ffd166;
  height: 100%;
  left: 50%;
  position: absolute;
  transform: translateX(-50%);
  width: 28px;
}
.gift__lid {
  background: #9d0208;
  box-shadow: 4px 6px 0 rgba(43, 29, 14, 0.25);
  height: 44px;
  left: -14px;
  position: absolute;
  top: -40px;
  transition: transform 0.5s steps(4);
  width: 218px;
}
.is-opening .gift__lid {
  transform: translate(-30px, -140px) rotate(-24deg);
}
/* video */
.player {
  background: #000;
  display: none;
  inset: 0;
  position: fixed;
}
.is-playing .player {
  display: block;
}
.player__video {
  display: block;
  height: 100%;
  object-fit: contain;
  width: 100%;
}
.player__message {
  background: #fffaf0;
  border-radius: 10px;
  left: 50%;
  padding: 20px 24px;
  position: absolute;
  text-align: center;
  top: 50%;
  transform: translate(-50%, -50%) rotate(-1deg);
}
.player__again {
  bottom: 40px;
  left: 50%;
  position: absolute;
  transform: translateX(-50%) rotate(-2deg);
}
</style>
</head>
<body>
<main class="gift">
  <div class="gift__box" aria-hidden="true">
    <div class="gift__ribbon"></div>
    <div class="gift__lid"></div>
  </div>
  <button type="button" class="paper-button" id="open" aria-label="Tocca per aprire il tuo regalo">Tocca per aprire il tuo regalo</button>
</main>
<section class="player" aria-label="Video regalo">
  <video class="player__video" id="video" src="video.mp4" poster="poster.jpg" preload="metadata" playsinline title="Buon compleanno Lorella: si va a Londra"></video>
  <p class="player__message" id="status" role="status" hidden>Sto preparando il regalo…</p>
  <div class="player__message" id="error" role="alert" hidden>
    <p>Il video non si è caricato.</p>
    <button type="button" class="paper-button" id="retry" aria-label="Riprova a caricare il video">Riprova</button>
  </div>
  <button type="button" class="paper-button player__again" id="again" aria-label="Riguarda il video" hidden>Riguarda</button>
</section>
<script>
const body = document.body;
const open = document.getElementById('open');
const video = document.getElementById('video');
const status = document.getElementById('status');
const error = document.getElementById('error');
const retry = document.getElementById('retry');
const again = document.getElementById('again');

const show = (node, visible) => {
  node.hidden = !visible;
};

const showError = () => {
  show(status, false);
  show(again, false);
  show(error, true);
};

const play = () => {
  show(error, false);
  // play() aspetta da solo i dati: nessun secondo tocco se il video non è pronto.
  video.play().catch((err) => {
    if (err.name !== 'AbortError') showError();
  });
};

video.addEventListener('waiting', () => show(status, true));
video.addEventListener('playing', () => {
  show(status, false);
  show(again, false);
});
video.addEventListener('error', showError);
video.addEventListener('ended', () => {
  show(again, true);
  again.focus();
});

open.addEventListener('click', () => {
  if (open.disabled) return;
  open.disabled = true;
  body.classList.add('is-opening');
  // Chrome per Android tiene valida l'interazione dell'utente: l'audio può partire dopo l'animazione del coperchio.
  setTimeout(() => {
    body.classList.add('is-playing');
    if (video.error) {
      showError();
      return;
    }
    show(status, video.readyState < 3);
    play();
  }, 500);
});

retry.addEventListener('click', () => {
  show(status, true);
  video.load();
  play();
});

again.addEventListener('click', () => {
  video.currentTime = 0;
  play();
});
</script>
</body>
</html>
```

Run: `node --test test/pagina.test.mjs`
Expected: PASS i primi quattro, FAIL `la radice del sito…` (`ENOENT`).

- [x] 7.3 Creare la radice neutra e `.nojekyll`. Verifica: `npm test` PASS.

`docs/index.html`:
```html
<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex, nofollow">
<title>Pagina personale</title>
</head>
<body>
<p>Niente da vedere qui.</p>
</body>
</html>
```

Run: `touch docs/.nojekyll && npm test`
Expected: PASS

- [x] 7.4 Commit. Verifica: `git log --oneline -1`.

```bash
git add docs/ test/pagina.test.mjs
git commit -m "Pagina regalo con ingresso, video, errore e Riguarda" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## 8. Scena 7: biglietto

**Files:**
- Create: `src/scene/07-biglietto.js`
- Modify: `src/scene/index.js` (riga `cartello('biglietto', …)`)

**Interfaces:**
- Consumes: `el`, `set`, `text`, `FONT`, `PAPER_SHADOW`, `ease`, `jitter`, `lerp`, `progress`, `rand`, `createFaceBadge`.
- Produces: `biglietto` (contratto di scena, `duration: 15`).

- [x] 8.1 Creare la scena. Verifica: in anteprima, dal secondo 90, la carta d'imbarco entra dal basso; a 95 arriva il timbro; nell'ultimo fotogramma si leggono i quattro nomi con il viso, «LONDON» e «quando vuoi tu».

```js
// Scena 7: carta d'imbarco con i quattro passeggeri, resta fino all'ultimo fotogramma.
import { el, FONT, set, text } from '../lib/svg.js';
import { PAPER_SHADOW } from '../lib/paper.js';
import { ease, jitter, lerp, progress, rand } from '../lib/stopmotion.js';
import { createFaceBadge } from '../lib/puppet.js';

const NAVY = '#1d3557';

export const biglietto = {
  id: 'biglietto',
  duration: 15,
  create: (group, { famiglia, width, height, idPrefix }) => {
    el('rect', { width, height, fill: '#9d0208' }, group);
    const pass = el('g', { filter: PAPER_SHADOW }, group);
    el('rect', { x: -420, y: -620, width: 840, height: 1240, rx: 28, fill: '#fffaf0' }, pass);
    el('rect', { x: -420, y: -620, width: 840, height: 170, rx: 28, fill: NAVY }, pass);
    el('rect', { x: -420, y: -480, width: 840, height: 30, fill: NAVY }, pass);
    text("CARTA D'IMBARCO", { x: -370, y: -540, 'font-size': 58, fill: '#fffaf0', 'font-family': FONT }, pass);
    text('BOARDING PASS', { x: -370, y: -490, 'font-size': 30, fill: '#a8dadc', 'font-family': FONT, 'letter-spacing': 6 }, pass);

    const field = (label, value, x, y, size = 64) => {
      text(label, { x, y, 'font-size': 26, fill: '#6c757d', 'font-family': FONT, 'letter-spacing': 3 }, pass);
      if (value) text(value, { x, y: y + size + 6, 'font-size': size, fill: NAVY, 'font-family': FONT }, pass);
    };
    field('DA', 'CASA', -370, -390);
    field('A', 'LONDON', 60, -390);
    field('PASSEGGERI', '', -370, -230);
    famiglia.forEach((persona, i) => {
      const y = -160 + i * 110;
      createFaceBadge(pass, persona, { r: 42, cx: -320, cy: y, idPrefix: `${idPrefix}-${i}` });
      text(persona.nome, { x: -255, y: y + 20, 'font-size': 56, fill: NAVY, 'font-family': FONT }, pass);
    });
    field('DATA', 'quando vuoi tu', -370, 290, 56);
    field('VOLO', 'LC 1212', 160, 290, 56);
    el('line', { x1: -420, y1: 440, x2: 420, y2: 440, stroke: '#adb5bd', 'stroke-width': 6, 'stroke-dasharray': '18 14' }, pass);
    let barX = -330;
    for (let i = 0; i < 44; i += 1) {
      const barWidth = rand(i + 100) > 0.5 ? 10 : 4;
      el('rect', { x: barX, y: 480, width: barWidth, height: 90, fill: NAVY }, pass);
      barX += barWidth + 5;
    }

    const stamp = el('g', {}, pass);
    el('rect', { x: -260, y: -60, width: 520, height: 120, rx: 16, fill: 'none', stroke: '#c1121f', 'stroke-width': 10 }, stamp);
    text('BUON COMPLEANNO!', { 'text-anchor': 'middle', y: 20, 'font-size': 54, fill: '#c1121f', 'font-family': FONT }, stamp);

    return (t) => {
      const entra = ease(progress(t, 0, 2));
      const y = lerp(height + 700, height / 2, entra);
      set(pass, { transform: `translate(${width / 2 + jitter('pass-x', t, 3)}, ${y}) rotate(${lerp(8, -2, entra) + jitter('pass-r', t, 0.6)})` });
      const timbro = progress(t, 5, 5.5);
      set(stamp, { transform: `translate(110, 390) rotate(-14) scale(${lerp(2.2, 1, timbro)})`, opacity: timbro > 0 ? 1 : 0 });
    };
  },
};
```

In `src/scene/index.js` aggiungere `import { biglietto } from './07-biglietto.js';` e sostituire `cartello('biglietto', 15, 'Biglietto', '#9d0208'),` con `biglietto,`.

Run: `npm test && node serve.mjs`
Expected: test PASS; anteprima come descritto.

- [x] 8.2 Provino della scena. Verifica: in `out/scena-biglietto.mp4` testo nitido, niente tagliato ai bordi, scatti visibili.

Run: `node render.mjs --config out/prova/config.json --scena biglietto && open out/scena-biglietto.mp4`

- [x] 8.3 Commit. Verifica: `git log --oneline -1`.

```bash
git add src/scene/07-biglietto.js src/scene/index.js
git commit -m "Scena del biglietto" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## 9. Scena 6: festa e annuncio (e Big Ben)

**Files:**
- Create: `src/lib/londra.js` (solo `bigBen` per ora), `src/scene/06-festa.js`
- Modify: `src/scene/index.js`

**Interfaces:**
- Produces: `bigBen(parent): { node }`, disegnato con la base in y = 0 e centrato in x = 0. Tutti i monumenti di `londra.js` seguono questa forma e restituiscono `{ node, ...extra }`. Esporta anche `festa` (`duration: 13`).

- [x] 9.1 Creare `src/lib/londra.js` con `bigBen`. Verifica: `node -e "import('./src/lib/londra.js').then(m => console.log(typeof m.bigBen))"` stampa `function`.

```js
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
```

- [x] 9.2 Creare `src/scene/06-festa.js` e collegarla in `index.js`. Verifica: in anteprima dal secondo 77 le sagome saltano davanti al Big Ben con il secondo viso (o il primo se manca); a 78 compare «Buon compleanno Lorella!», a 80.5 «Nel 2027 si va a Londra»; cadono coriandoli; nessuna scritta esce dai bordi.

```js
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
```

In `src/scene/index.js` aggiungere `import { festa } from './06-festa.js';` e sostituire `cartello('festa', 13, 'Festa', '#ffe5ec'),` con `festa,`.

Run: `npm test && node render.mjs --config out/prova/config.json --scena festa && open out/scena-festa.mp4`
Expected: test PASS; video come descritto.

- [x] 9.3 Commit. Verifica: `git log --oneline -1`.

```bash
git add src/lib/londra.js src/scene/06-festa.js src/scene/index.js
git commit -m "Scena della festa con annuncio e Big Ben" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## 10. Scena 4: Londra pop-up

**Files:**
- Modify: `src/lib/londra.js` (aggiunge `bus`, `cabina`, `towerBridge`)
- Create: `src/scene/04-londra-popup.js`
- Modify: `src/scene/index.js`

**Interfaces:**
- Produces: `bus(parent): { node }`, `cabina(parent): { node }`, `towerBridge(parent): { node, alza(x: 0..1) }`, `londraPopup` (`duration: 18`).

- [x] 10.1 Aggiungere i monumenti a `src/lib/londra.js`. Verifica: `node -e "import('./src/lib/londra.js').then(m => console.log(Object.keys(m).join()))"` stampa `bigBen,bus,cabina,towerBridge`.

```js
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
```

- [x] 10.2 Creare `src/scene/04-londra-popup.js` e collegarla. Verifica: in anteprima dal secondo 34 il Big Ben spunta a 35, il bus con i 4 visi entra da destra tra 38 e 40.5, la cabina spunta a 40, il Tower Bridge a 42 e si alza tra 45 e 48, «LONDON» compare a 48.5.

```js
// Scena 4: Londra si apre come un libro pop-up; la famiglia arriva sul bus.
import { el, set } from '../lib/svg.js';
import { paperLabel } from '../lib/paper.js';
import { ease, jitter, lerp, pop, progress } from '../lib/stopmotion.js';
import { createFaceBadge } from '../lib/puppet.js';
import { bigBen, bus, cabina, towerBridge } from '../lib/londra.js';

export const londraPopup = {
  id: 'londra-popup',
  duration: 18,
  create: (group, { famiglia, width, height, idPrefix }) => {
    el('rect', { width, height, fill: '#d8e2dc' }, group);
    el('rect', { y: 1180, width, height: 130, fill: '#5fa8d3' }, group);
    const ponte = towerBridge(group);
    el('polygon', { points: `0,1560 ${width / 2},1620 ${width},1560 ${width},${height} 0,${height}`, fill: '#f1e3c8' }, group);
    el('line', { x1: width / 2, y1: 1620, x2: width / 2, y2: height, stroke: '#d4c4a8', 'stroke-width': 6 }, group);
    const torre = bigBen(group);
    const cabinaRossa = cabina(group);
    const autobus = bus(group);
    famiglia.forEach((persona, i) => createFaceBadge(autobus.node, persona, { r: 30, cx: -180 + i * 120, cy: -245, idPrefix: `${idPrefix}-bus-${i}` }));
    const scritta = paperLabel(group, 'LONDON', { size: 110, fill: '#c1121f', color: '#fffaf0' });

    return (t) => {
      set(torre.node, { transform: `translate(${190 + jitter('torre', t, 2)}, 1600) scale(0.72, ${0.72 * pop(t, 1, 0.7)})` });
      set(cabinaRossa.node, { transform: `translate(${930 + jitter('cabina', t, 2)}, 1600) scale(0.85, ${0.85 * pop(t, 6)})` });
      set(ponte.node, { transform: `translate(${width / 2}, 1250) scale(1.05, ${1.05 * pop(t, 8, 0.8)})` });
      ponte.alza(ease(progress(t, 11, 14)));
      const arrivo = ease(progress(t, 4, 6.5));
      set(autobus.node, { transform: `translate(${lerp(1500, 560, arrivo) + jitter('bus', t, 3)}, ${1840 + jitter('bus-y', t, 2)}) scale(0.82)` });
      set(scritta, { transform: `translate(${width / 2}, 280) rotate(${-4 + jitter('london', t, 1.5)}) scale(${pop(t, 14.5)})` });
    };
  },
};
```

In `src/scene/index.js` aggiungere `import { londraPopup } from './04-londra-popup.js';` e sostituire `cartello('londra-popup', 18, 'Londra pop-up', '#d8e2dc'),` con `londraPopup,`.

Run: `npm test && node render.mjs --config out/prova/config.json --scena londra-popup && open out/scena-londra-popup.mp4`
Expected: test PASS; video come descritto.

- [x] 10.3 Commit. Verifica: `git log --oneline -1`.

```bash
git add src/lib/londra.js src/scene/04-londra-popup.js src/scene/index.js
git commit -m "Scena di Londra pop-up" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## 11. Scena 5: Londra che scorre

**Files:**
- Modify: `src/lib/londra.js` (aggiunge `londonEye`, `buckingham`, `stPauls`, `taxi`)
- Create: `src/scene/05-londra-scorre.js`
- Modify: `src/scene/index.js`
- Test: `test/londra-scorre.test.mjs`

**Interfaces:**
- Produces: `londonEye(parent): { node, ruota(deg) }`, `buckingham`, `stPauls` e `taxi` come `{ node }`; `PAUSE`, `tempoInMoto(t)` e `londraScorre` (`duration: 25`) da `05-londra-scorre.js`.

- [x] 11.1 Scrivere il test che fallisce. Verifica: `npm test` fallisce su `londra-scorre.test.mjs`.

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAUSE, tempoInMoto } from '../src/scene/05-londra-scorre.js';

test('tempoInMoto si ferma nelle pause per le foto ricordo', () => {
  assert.deepEqual(PAUSE, [[8, 9.5], [16, 17.5]]);
  assert.equal(tempoInMoto(5), 5);
  assert.equal(tempoInMoto(9), 8);
  assert.equal(tempoInMoto(9.5), 8);
  assert.equal(tempoInMoto(12), 10.5);
  assert.equal(tempoInMoto(20), 17);
});
```

Run: `npm test`
Expected: FAIL (`Cannot find module`).

- [x] 11.2 Aggiungere i monumenti a `src/lib/londra.js`. Verifica: `node -e "import('./src/lib/londra.js').then(m => console.log(Object.keys(m).length))"` stampa `8`.

```js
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
```

- [x] 11.3 Creare `src/scene/05-londra-scorre.js` e collegarla. Verifica: `npm test` PASS; in anteprima dal secondo 52 tre piani scorrono a velocità diverse, la famiglia cammina; a 60 e 68 tutto si ferma, la famiglia saluta e scatta il flash bianco.

```js
// Scena 5: Londra scorre in parallasse dietro la famiglia; due soste per la foto ricordo.
import { el, set } from '../lib/svg.js';
import { progress, wrap } from '../lib/stopmotion.js';
import { createFamily, walk } from '../lib/puppet.js';
import { bigBen, buckingham, bus, cabina, londonEye, stPauls, taxi, towerBridge } from '../lib/londra.js';

export const PAUSE = [[8, 9.5], [16, 17.5]];

export const tempoInMoto = (t) => PAUSE.reduce((resto, [da, a]) => resto - Math.max(0, Math.min(t, a) - da), t);

const inPausa = (t) => PAUSE.some(([da, a]) => t >= da && t < a);

const FILA = [760, 330, 600, 460]; // roberto, lorella, giulia, silvia
const MARCIAPIEDE = 1760;

const piano = (group, disegni, { spazio, base, scala, velocita }) => {
  const nodo = el('g', {}, group);
  const elementi = disegni.map((disegna) => disegna(nodo));
  const giro = disegni.length * spazio;
  const aggiorna = (moto) => elementi.forEach((elemento, i) => {
    const x = wrap(i * spazio - moto * velocita, giro, spazio / 2);
    set(elemento.node, { transform: `translate(${x}, ${base}) scale(${scala})` });
  });
  return { nodo, elementi, aggiorna };
};

export const londraScorre = {
  id: 'londra-scorre',
  duration: 25,
  create: (group, { famiglia, width, height, idPrefix }) => {
    el('rect', { width, height, fill: '#cfe1f2' }, group);
    const lontano = piano(group, [stPauls, londonEye, bigBen, stPauls, londonEye, bigBen], { spazio: 520, base: 1250, scala: 0.5, velocita: 40 });
    set(lontano.nodo, { opacity: 0.55 });
    el('rect', { y: 1250, width, height: 170, fill: '#b8c0c8' }, group);
    const medio = piano(group, [buckingham, towerBridge, cabina, buckingham, towerBridge, cabina], { spazio: 900, base: 1420, scala: 0.7, velocita: 110 });
    el('rect', { y: 1420, width, height: height - 1420, fill: '#8d99ae' }, group);
    const traffico = piano(group, [bus, taxi], { spazio: 900, base: 1600, scala: 0.6, velocita: 260 });
    el('rect', { y: 1640, width, height: height - 1640, fill: '#ced4da' }, group);
    const persone = createFamily(group, { famiglia, idPrefix });
    const flash = el('rect', { width, height, fill: '#fffaf0', opacity: 0 }, group);

    return (t) => {
      const moto = tempoInMoto(t);
      lontano.aggiorna(moto);
      medio.aggiorna(moto);
      traffico.aggiorna(moto);
      lontano.elementi.forEach((elemento) => elemento.ruota?.(moto * 12));
      const fermi = inPausa(t);
      persone.forEach((persona, i) => {
        const passo = fermi ? { bracioSx: 40, bracioDx: -150, y: 0 } : walk(t, i * 0.9);
        persona.pose({ ...passo, x: FILA[i], y: MARCIAPIEDE + passo.y }, t);
      });
      const lampo = Math.max(...PAUSE.map(([da]) => (t >= da + 0.3 ? 1 - progress(t, da + 0.3, da + 0.7) : 0)));
      set(flash, { opacity: lampo });
    };
  },
};
```

In `src/scene/index.js` aggiungere `import { londraScorre } from './05-londra-scorre.js';` e sostituire `cartello('londra-scorre', 25, 'Londra che scorre', '#cfe1f2'),` con `londraScorre,`.

Run: `npm test && node render.mjs --config out/prova/config.json --scena londra-scorre && open out/scena-londra-scorre.mp4`
Expected: test PASS; video come descritto, nessun monumento che compare o sparisce di colpo dentro l'inquadratura.

- [x] 11.4 Commit. Verifica: `git log --oneline -1`.

```bash
git add src/lib/londra.js src/scene/05-londra-scorre.js src/scene/index.js test/londra-scorre.test.mjs
git commit -m "Scena di Londra che scorre in parallasse" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## 12. Scena 1: apertura

**Files:**
- Create: `src/scene/01-apertura.js`
- Modify: `src/scene/index.js`

**Interfaces:**
- Produces: `apertura` (`duration: 12`).

- [x] 12.1 Creare la scena e collegarla. Verifica: in anteprima da 0 a 12 le tessere «Per» e poi «Lorella» si incollano una alla volta, la famiglia entra da destra camminando tra 3 e 8 e si ferma davanti alla casa; Roberto e Lorella salutano, Giulia e Silvia saltano dal secondo 9.

```js
// Scena 1: titolo «Per Lorella» a tessere, casa di carta, la famiglia entra.
import { el, FONT, set, text } from '../lib/svg.js';
import { PAPER_SHADOW } from '../lib/paper.js';
import { ease, jitter, lerp, pop, progress } from '../lib/stopmotion.js';
import { createFamily, jump, walk } from '../lib/puppet.js';

const ARRIVO = [600, 960, 840, 720]; // roberto, lorella, giulia, silvia
const PRATO = 1500;

const casa = (group) => {
  const node = el('g', { filter: PAPER_SHADOW, transform: `translate(290, ${PRATO})` }, group);
  el('rect', { x: 90, y: -560, width: 60, height: 120, fill: '#9d0208' }, node);
  el('rect', { x: -200, y: -380, width: 400, height: 380, fill: '#f4d35e' }, node);
  el('polygon', { points: '-240,-370 0,-600 240,-370', fill: '#c1121f' }, node);
  el('rect', { x: -50, y: -170, width: 100, height: 170, fill: '#7f5539' }, node);
  el('rect', { x: -160, y: -310, width: 90, height: 90, fill: '#a9d6e5' }, node);
  el('rect', { x: 70, y: -310, width: 90, height: 90, fill: '#a9d6e5' }, node);
  return node;
};

const tessere = (group, parola, { y, size, inizio }) => {
  const passo = size * 0.95;
  const x0 = 540 - ((parola.length - 1) * passo) / 2;
  return [...parola].map((lettera, i) => {
    const node = el('g', { filter: PAPER_SHADOW }, group);
    el('rect', { x: -size * 0.45, y: -size * 0.6, width: size * 0.9, height: size * 1.2, rx: 8, fill: i % 2 ? '#fffaf0' : '#ffe5ec' }, node);
    text(lettera, { 'text-anchor': 'middle', y: size * 0.35, 'font-size': size, fill: '#1d3557', 'font-family': FONT }, node);
    return { node, x: x0 + i * passo, y, at: inizio + i * 0.25, key: `${parola}-${i}` };
  });
};

export const apertura = {
  id: 'apertura',
  duration: 12,
  create: (group, { famiglia, width, height, idPrefix }) => {
    el('rect', { width, height, fill: '#bfe3f0' }, group);
    const sole = el('g', { filter: PAPER_SHADOW }, group);
    el('circle', { r: 110, fill: '#ffd166' }, sole);
    for (let i = 0; i < 8; i += 1) el('rect', { x: -12, y: -180, width: 24, height: 50, fill: '#ffd166', transform: `rotate(${i * 45})` }, sole);
    el('rect', { y: PRATO, width, height: height - PRATO, fill: '#90be6d', filter: PAPER_SHADOW }, group);
    casa(group);
    const lettere = [
      ...tessere(group, 'Per', { y: 330, size: 110, inizio: 0.5 }),
      ...tessere(group, 'Lorella', { y: 520, size: 130, inizio: 1.4 }),
    ];
    const persone = createFamily(group, { famiglia, idPrefix });

    return (t) => {
      set(sole, { transform: `translate(880, 200) rotate(${t * 20})` });
      lettere.forEach((lettera) => {
        set(lettera.node, { transform: `translate(${lettera.x + jitter(lettera.key, t, 2)}, ${lettera.y + jitter(`${lettera.key}-y`, t, 2)}) rotate(${jitter(`${lettera.key}-r`, t, 5)}) scale(${pop(t, lettera.at)})` });
      });
      persone.forEach((persona, i) => {
        const arrivo = ease(progress(t, 3 + i * 0.3, 8));
        const x = lerp(1300 + i * 120, ARRIVO[i], arrivo);
        const saluto = Math.sin(t * 8 + i) * 20;
        const salta = t > 9 && i >= 2;
        const posa = arrivo < 1 ? walk(t, i) : { bracioSx: 10, bracioDx: -150 + saluto, y: salta ? jump(t, i, 50) : 0 };
        persona.pose({ ...posa, x, y: PRATO + 60 + posa.y }, t);
      });
    };
  },
};
```

In `src/scene/index.js` aggiungere `import { apertura } from './01-apertura.js';` e sostituire `cartello('apertura', 12, 'Apertura', '#bfe3f0'),` con `apertura,`.

Run: `npm test && node render.mjs --config out/prova/config.json --scena apertura && open out/scena-apertura.mp4`
Expected: test PASS; video come descritto.

- [x] 12.2 Commit. Verifica: `git log --oneline -1`.

```bash
git add src/scene/01-apertura.js src/scene/index.js
git commit -m "Scena di apertura" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## 13. Scena 3: volo

**Files:**
- Create: `src/scene/03-volo.js`
- Modify: `src/scene/index.js`

**Interfaces:**
- Produces: `volo` (`duration: 10`).

- [x] 13.1 Creare la scena e collegarla. Verifica: in anteprima da 24 a 34 l'aereo di carta con i 4 visi ai finestrini entra da sinistra, ondeggia, esce a destra; nuvole su due piani e onde del mare scorrono.

```js
// Scena 3: aereo di carta con i visi ai finestrini, nuvole e mare che scorrono.
import { el, set } from '../lib/svg.js';
import { PAPER_SHADOW } from '../lib/paper.js';
import { ease, jitter, lerp, progress, rand, wrap } from '../lib/stopmotion.js';
import { createFaceBadge } from '../lib/puppet.js';

const nuvola = (parent) => {
  const node = el('g', { filter: PAPER_SHADOW }, parent);
  for (const [cx, cy, r] of [[-70, 0, 60], [0, -30, 80], [80, 0, 60]]) el('circle', { cx, cy, r, fill: '#fffaf0' }, node);
  el('rect', { x: -130, y: 0, width: 270, height: 60, rx: 30, fill: '#fffaf0' }, node);
  return node;
};

const strato = (group, count, { seed, yMin, yMax, scala, velocita, spazio }) => Array.from({ length: count }, (_, i) => ({
  node: nuvola(group),
  x: i * spazio,
  y: lerp(yMin, yMax, rand(seed + i)),
  scala,
  velocita,
  giro: count * spazio,
}));

export const volo = {
  id: 'volo',
  duration: 10,
  create: (group, { famiglia, width, height, idPrefix }) => {
    el('rect', { width, height, fill: '#8ecae6' }, group);
    const nuvole = [
      ...strato(group, 5, { seed: 10, yMin: 200, yMax: 1400, scala: 0.6, velocita: 120, spazio: 320 }),
      ...strato(group, 4, { seed: 20, yMin: 300, yMax: 1500, scala: 1.1, velocita: 260, spazio: 420 }),
    ];
    el('rect', { y: 1600, width, height: height - 1600, fill: '#219ebc' }, group);
    const onde = Array.from({ length: 10 }, (_, i) => ({
      node: el('path', { d: 'M -40 0 Q 0 -25 40 0', stroke: '#fffaf0', 'stroke-width': 8, fill: 'none' }, group),
      x: i * 140,
      y: i % 2 ? 1700 : 1830,
    }));
    const aereo = el('g', { filter: PAPER_SHADOW }, group);
    el('polygon', { points: '-430,-90 450,0 -430,40', fill: '#fffaf0' }, aereo);
    el('polygon', { points: '-430,40 450,0 -300,170', fill: '#e9ecef' }, aereo);
    el('line', { x1: -430, y1: 40, x2: 450, y2: 0, stroke: '#ced4da', 'stroke-width': 4 }, aereo);
    famiglia.forEach((persona, i) => createFaceBadge(aereo, persona, { r: 44, cx: -300 + i * 120, cy: -20, idPrefix: `${idPrefix}-finestrino-${i}` }));

    return (t) => {
      nuvole.forEach((nuvolaInCielo) => {
        const x = wrap(nuvolaInCielo.x - t * nuvolaInCielo.velocita, nuvolaInCielo.giro, 200);
        set(nuvolaInCielo.node, { transform: `translate(${x}, ${nuvolaInCielo.y}) scale(${nuvolaInCielo.scala})` });
      });
      onde.forEach((onda) => set(onda.node, { transform: `translate(${wrap(onda.x - t * 300, 1400, 100)}, ${onda.y})` }));
      const entra = ease(progress(t, 0, 2.2));
      const esce = ease(progress(t, 7.8, 10));
      const x = lerp(-600, 540, entra) + lerp(0, 1200, esce);
      set(aereo, { transform: `translate(${x}, ${900 + Math.sin(t * 3) * 30 + jitter('aereo', t, 4)}) rotate(${Math.sin(t * 2) * 4 - esce * 8})` });
    };
  },
};
```

In `src/scene/index.js` aggiungere `import { volo } from './03-volo.js';` e sostituire `cartello('volo', 10, 'Volo', '#8ecae6'),` con `volo,`.

Run: `npm test && node render.mjs --config out/prova/config.json --scena volo && open out/scena-volo.mp4`
Expected: test PASS; video come descritto.

- [x] 13.2 Commit. Verifica: `git log --oneline -1`.

```bash
git add src/scene/03-volo.js src/scene/index.js
git commit -m "Scena del volo" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## 14. Scena 2: valigia

**Files:**
- Create: `src/scene/02-valigia.js`
- Modify: `src/scene/index.js`

**Interfaces:**
- Produces: `valigia` (`duration: 12`).

- [x] 14.1 Creare la scena e collegarla. Verifica: in anteprima da 12 a 24 ombrello (13), teiera (15), mappa (17) e bombetta (19) volano dalle mani di Roberto e Lorella dentro la valigia; Giulia e Silvia saltano; tra 21 e 22.5 il coperchio si chiude con la valigia che trema, poi tutti salutano.

```js
// Scena 2: gli oggetti londinesi volano nella valigia, che si chiude a fatica.
import { el, set } from '../lib/svg.js';
import { PAPER_SHADOW } from '../lib/paper.js';
import { ease, jitter, lerp, progress } from '../lib/stopmotion.js';
import { createFamily, jump } from '../lib/puppet.js';

const POSTI = [170, 920, 330, 760]; // roberto, lorella, giulia, silvia
const SUOLO = 1640;
const VALIGIA = { x: 540, y: 1500 };

const oggetto = (parent, disegna) => {
  const node = el('g', { filter: PAPER_SHADOW }, parent);
  disegna(node);
  return node;
};

const ombrello = (node) => {
  el('path', { d: 'M -90 0 Q 0 -110 90 0 Z', fill: '#1d3557' }, node);
  el('path', { d: 'M 0 0 L 0 110 Q 0 135 -22 128', stroke: '#2b2b3a', 'stroke-width': 10, fill: 'none' }, node);
};

const teiera = (node) => {
  el('path', { d: 'M 60 -10 L 120 -50 L 110 -30 L 65 10 Z', fill: '#ffafcc' }, node);
  el('path', { d: 'M -65 -25 Q -115 0 -65 30', stroke: '#ffafcc', 'stroke-width': 14, fill: 'none' }, node);
  el('ellipse', { rx: 70, ry: 55, fill: '#ffafcc' }, node);
  el('rect', { x: -30, y: -70, width: 60, height: 20, rx: 10, fill: '#c1121f' }, node);
};

const mappa = (node) => {
  el('polygon', { points: '-80,-55 -27,-45 27,-55 80,-45 80,55 27,45 -27,55 -80,45', fill: '#fefae0' }, node);
  el('path', { d: 'M -60 20 Q -10 -40 50 10', stroke: '#c1121f', 'stroke-width': 6, fill: 'none', 'stroke-dasharray': '12 10' }, node);
};

const bombetta = (node) => {
  el('ellipse', { rx: 95, ry: 18, fill: '#2b2b3a' }, node);
  el('path', { d: 'M -60 0 Q -60 -95 0 -95 Q 60 -95 60 0 Z', fill: '#2b2b3a' }, node);
  el('rect', { x: -60, y: -25, width: 120, height: 14, fill: '#c1121f' }, node);
};

const LANCI = [
  { disegna: ombrello, at: 1, da: POSTI[0] },
  { disegna: teiera, at: 3, da: POSTI[1] },
  { disegna: mappa, at: 5, da: POSTI[0] },
  { disegna: bombetta, at: 7, da: POSTI[1] },
];

export const valigia = {
  id: 'valigia',
  duration: 12,
  create: (group, { famiglia, width, height, idPrefix }) => {
    el('rect', { width, height, fill: '#f6e7d7' }, group);
    for (let x = 0; x < width; x += 90) el('rect', { x, width: 40, height: 1550, fill: '#efd9c3' }, group);
    el('rect', { y: 1550, width, height: height - 1550, fill: '#bc8a5f' }, group);
    const persone = createFamily(group, { famiglia, idPrefix });
    const volanti = LANCI.map((lancio) => ({ ...lancio, node: oggetto(group, lancio.disegna) }));
    const corpo = el('g', { filter: PAPER_SHADOW }, group);
    el('rect', { x: -260, y: -300, width: 520, height: 300, rx: 20, fill: '#8d5524' }, corpo);
    el('rect', { x: -160, y: -300, width: 30, height: 300, fill: '#603813' }, corpo);
    el('rect', { x: 130, y: -300, width: 30, height: 300, fill: '#603813' }, corpo);
    const coperchio = el('rect', { x: 0, y: -50, width: 520, height: 50, rx: 14, fill: '#7f4f24', filter: PAPER_SHADOW }, corpo);

    return (t) => {
      const trema = t >= 9.5 && t < 11 ? 8 : 1;
      set(corpo, { transform: `translate(${VALIGIA.x + jitter('valigia-x', t, trema)}, ${VALIGIA.y + jitter('valigia-y', t, trema)})` });
      const apertura = lerp(100, 0, ease(progress(t, 9, 10.5)));
      set(coperchio, { transform: `translate(-260, -300) rotate(${-apertura})` });
      volanti.forEach((volante) => {
        const p = progress(t, volante.at, volante.at + 1.2);
        const x = lerp(volante.da, VALIGIA.x, p);
        const y = lerp(1250, 1380, p) - Math.sin(p * Math.PI) * 520;
        set(volante.node, { transform: `translate(${x}, ${y}) rotate(${p * 360})`, opacity: p > 0 ? 1 : 0 });
      });
      persone.forEach((persona, i) => {
        const lancia = LANCI.some((lancio) => lancio.da === POSTI[i] && t >= lancio.at - 0.3 && t < lancio.at + 0.3);
        const saluto = Math.sin(t * 8 + i) * 20;
        let posa = { y: 0 };
        if (t >= 10.5) posa = { bracioSx: 10, bracioDx: -150 + saluto, y: 0 };
        else if (i === 0) posa = { bracioDx: lancia ? -130 : -10, y: 0 };
        else if (i === 1) posa = { bracioSx: lancia ? 130 : 10, y: 0 };
        else if (t < 9) posa = { bracioSx: 140, bracioDx: -140, y: jump(t, i, 60) };
        persona.pose({ ...posa, x: POSTI[i], y: SUOLO + posa.y }, t);
      });
    };
  },
};
```

In `src/scene/index.js` aggiungere `import { valigia } from './02-valigia.js';` e sostituire `cartello('valigia', 12, 'Valigia', '#f6e7d7'),` con `valigia,`.

Run: `npm test && node render.mjs --config out/prova/config.json --scena valigia && open out/scena-valigia.mp4`
Expected: test PASS; video come descritto.

- [x] 14.2 Commit. Verifica: `git log --oneline -1`.

```bash
git add src/scene/02-valigia.js src/scene/index.js
git commit -m "Scena della valigia" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## 15. Rifinitura con materiale vero e video definitivo (entro il 10/12)

**Files:**
- Delete: `src/scene/cartello.js` (se nessuna scena lo usa più)
- Modify: `src/scene/index.js`, `config.json`, `src/famiglia.json`, eventualmente le durate nelle scene
- Output: `docs/173035b83cf8/video.mp4`, `docs/173035b83cf8/poster.jpg`

- [x] 15.1 Togliere il cartello. Verifica: `grep -r cartello src/` non trova nulla e `npm test` PASS. Nota: la scena segnaposto `cartello.js` è stata tolta; `grep` trova ora solo la variabile del cartello «Alza il volume» in `01-apertura.js`, che è un'altra cosa.

Run: `git rm src/scene/cartello.js` e togliere da `src/scene/index.js` la riga `import { cartello } from './cartello.js';`.

- [x] 15.2 Foto vere. Roberto mette in `private/foto/` i file `<id>-1.jpg` e `<id>-2.jpg` (sostituendo quelli di prova); si regolano `centro` e `zoom` (eventualmente `centro2` e `zoom2`) in `src/famiglia.json`. Verifica: nel provino (`node render.mjs --provino && open out/provino.png`) ogni viso è centrato e riempie l'ovale, e nella festa compare la seconda espressione. Nota: superata dalla 15.2b (visi scontornati, `viso1`/`viso2` al posto di `centro`/`zoom`).

- [x] 15.2b Restyling (feedback di Roberto: stile troppo semplice, visi non scontornati). Stile misto: piani di carta a strati, titoli a lettere ritagliate, palette pastello, sagome a bambola snodata in tinta unita, visi scontornati con Vision (`npm run visi`, `viso1`/`viso2` in `famiglia.json` al posto di `centro`/`zoom`). Verifica: `npm test` PASS e nel provino ogni viso è scontornato e centrato sulla sagoma.

- [x] 15.3 Taglio audio insieme a Roberto. Si ascolta l'MP3 in `private/london-calling.mp3`, si fissano `audio.inizio` e `audio.fine` in `config.json` e, se serve, si spostano le durate delle scene per far cadere `londra-popup` sul primo ritornello e `londra-scorre` sul secondo. Verifica: `npm test` PASS (totale e quota di Londra ancora rispettati); in anteprima i cambi di scena cadono sugli attacchi musicali concordati.

- [x] 15.4 Video definitivo. Verifica: `node render.mjs` termina con `Video: …/docs/173035b83cf8/video.mp4 (< 50 MB, 100–115 s)` e senza `⚠`. Se compare l'avviso dei 50 MB, alzare `crf` di 2 e rigenerare.

- [x] 15.5 Prova su Android in rete di casa. Verifica: con `node serve.mjs --docs --lan`, dal telefono all'indirizzo stampato si vede l'ingresso, il tocco fa partire il video con l'audio, il biglietto resta a fine video e «Riguarda» riparte. Anche col telefono girato in orizzontale il video è tutto visibile.

- [x] 15.6 Commit del video. Verifica: `git ls-files docs/` elenca `index.html`, `.nojekyll`, `173035b83cf8/index.html`, `video.mp4` e `poster.jpg`, e `npm test` PASS.

```bash
git add -A src config.json docs
git commit -m "Video definitivo e rifiniture" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```
- [x] 15.7 Pacco d'ingresso in carta da pacchi con spago, che si apre a scatti (feedback di Roberto: niente riferimenti a Londra prima del video), e link «Scarica il video» a fine video. Verifica: `npm test` PASS e nelle catture `out/mockup/apertura.png` il pacco si apre in due metà e a fine video compaiono «Riguarda» e «Scarica il video».

## 16. Pubblicazione e QR (11/12)

- [x] 16.1 Controllo finale prima di pubblicare. Verifica: `npm test` PASS e `git ls-files | grep -E '^private/|\.mp3$'` non stampa nulla.

- [x] 16.2 Creare il repo pubblico e attivare Pages su `main:/docs`, **solo dopo il via di Roberto**. Verifica: `gh api repos/jager83/regalo-londra/pages --jq .status` restituisce `built`.

```bash
git branch -M main
gh repo create jager83/regalo-londra --public --source . --push
gh api -X POST repos/jager83/regalo-londra/pages -f "source[branch]=main" -f "source[path]=/docs"
gh api repos/jager83/regalo-londra/pages --jq .status
```

- [x] 16.3 Generare il QR. Verifica: `out/qr.svg` esiste e, inquadrato da un Android con la Wi-Fi spenta (rete mobile), apre `https://jager83.github.io/regalo-londra/173035b83cf8/`, dove il video parte con l'audio. La radice `https://jager83.github.io/regalo-londra/` mostra solo «Niente da vedere qui.».

```bash
npx --yes qrcode -t svg -o out/qr.svg "https://jager83.github.io/regalo-londra/173035b83cf8/"
open out/qr.svg
```

## Workflow follow-up

- Dopo il compleanno, quando Roberto lo chiede: `gh repo delete jager83/regalo-londra --yes`. Poi verificare che `https://jager83.github.io/regalo-londra/173035b83cf8/` non risponda più con il video. La cartella locale resta.
- Poi `/opsx:archive video-londra` per archiviare la change e portare le spec in `openspec/specs/`.
