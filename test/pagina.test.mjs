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

test('fine del video: link per scaricarlo', async () => {
  const page = await openPage(servers.ok.url);
  assert.equal(await page.$eval('#download', (link) => link.hidden), true);
  await page.click('#open');
  await page.waitForSelector('#download:not([hidden])', { timeout: 10000 });
  const link = await page.$eval('#download', (node) => ({
    tag: node.tagName,
    href: node.href,
    download: node.getAttribute('download'),
    label: node.getAttribute('aria-label'),
  }));
  assert.equal(link.tag, 'A');
  assert.match(link.href, /\/video\.mp4$/);
  assert.match(link.download, /\.mp4$/);
  assert.equal(link.label, 'Scarica il video');
  await page.close();
});
