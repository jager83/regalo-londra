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
