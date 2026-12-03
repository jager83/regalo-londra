// Scontorna i visi di src/famiglia.json con Vision (macOS, tutto in locale) in private/visi/.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { faceJobs } from '../src/lib/render-utils.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(ROOT);
const SORGENTE = 'tools/scontorna.swift';
const BINARIO = 'out/scontorna';

const run = (command, args) => {
  const result = spawnSync(command, args, { stdio: ['ignore', 'ignore', 'inherit'] });
  if (result.status !== 0) {
    console.error(`✖ ${command} ${args.join(' ')}`);
    process.exit(1);
  }
};

if (!existsSync(BINARIO) || statSync(BINARIO).mtimeMs < statSync(SORGENTE).mtimeMs) {
  mkdirSync('out', { recursive: true });
  run('swiftc', ['-O', SORGENTE, '-o', BINARIO]);
}
mkdirSync('private/visi', { recursive: true });
const famiglia = JSON.parse(readFileSync('src/famiglia.json', 'utf8'));
for (const { foto, uscita, indice } of faceJobs(famiglia)) {
  if (!existsSync(foto)) {
    console.error(`✖ manca la foto ${foto}`);
    process.exit(1);
  }
  run(BINARIO, [foto, uscita, String(indice)]);
  console.log(`✓ ${uscita}`);
}
