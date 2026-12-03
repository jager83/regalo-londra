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
