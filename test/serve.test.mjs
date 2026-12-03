import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

test('--lan senza --docs viene rifiutato: non espone foto e MP3 in rete', () => {
  const result = spawnSync('node', ['serve.mjs', '--lan'], { encoding: 'utf8', timeout: 5000 });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /--lan.*--docs/);
});
