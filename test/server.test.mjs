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
