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
