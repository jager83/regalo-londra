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
// In rete si serve solo docs/: la radice contiene foto, MP3 e .git.
if (lan && !docs) {
  console.error('✖ --lan si usa solo con --docs: node serve.mjs --docs --lan');
  process.exit(1);
}
const config = JSON.parse(await readFile(join(ROOT, 'config.json'), 'utf8'));

const lanAddress = () => Object.values(networkInterfaces())
  .flat()
  .find((address) => address.family === 'IPv4' && !address.internal)?.address;

const { url } = await startServer({ root: docs ? join(ROOT, 'docs') : ROOT, host: lan ? '0.0.0.0' : '127.0.0.1', port: 4173 });
const base = lan ? `http://${lanAddress()}:4173` : url;
console.log(docs ? `Pagina regalo: ${base}/${config.slug}/` : `Anteprima: ${base}/src/anteprima.html`);
