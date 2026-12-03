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
