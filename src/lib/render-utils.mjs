// Funzioni pure della generazione: controlli, taglio audio, tempi dei fotogrammi, visi da scontornare.
import { facePath } from './puppet.js';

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
    if (!exists(facePath(persona.id, 1))) errors.push(`Manca il viso scontornato di ${persona.nome}: ${facePath(persona.id, 1)} (esegui npm run visi)`);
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

export const faceJobs = (famiglia) => famiglia.flatMap((persona) => [
  { foto: persona.foto1, uscita: facePath(persona.id, 1), indice: persona.viso1 ?? 0 },
  ...(persona.foto2 ? [{ foto: persona.foto2, uscita: facePath(persona.id, 2), indice: persona.viso2 ?? 0 }] : []),
]);
