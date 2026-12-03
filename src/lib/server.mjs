// Server statico minimo per anteprima, cattura e prova dal telefono. Supporta Range per i video.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
};

export const resolveSafe = (root, urlPath) => {
  const decoded = decodeURIComponent(urlPath.split('?')[0]);
  const base = resolve(root);
  const full = resolve(base, `.${normalize(`/${decoded}`)}`);
  return full === base || full.startsWith(base + sep) ? full : null;
};

const send = async (request, response, file) => {
  const target = (await stat(file)).isDirectory() ? join(file, 'index.html') : file;
  const data = await readFile(target);
  const headers = {
    'Content-Type': TYPES[extname(target)] ?? 'application/octet-stream',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-store',
  };
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range ?? '');
  if (!range) {
    response.writeHead(200, { ...headers, 'Content-Length': data.length });
    response.end(data);
    return;
  }
  const start = range[1] === '' ? Math.max(0, data.length - Number(range[2])) : Number(range[1]);
  const end = range[1] !== '' && range[2] !== '' ? Math.min(Number(range[2]), data.length - 1) : data.length - 1;
  if (start > end || start >= data.length) {
    response.writeHead(416, { 'Content-Range': `bytes */${data.length}` });
    response.end();
    return;
  }
  response.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${data.length}`, 'Content-Length': end - start + 1 });
  response.end(data.subarray(start, end + 1));
};

export const startServer = ({ root, host = '127.0.0.1', port = 0 }) => new Promise((resolveStart) => {
  const server = createServer(async (request, response) => {
    let file;
    try {
      file = resolveSafe(root, request.url);
    } catch {
      response.writeHead(400);
      response.end();
      return;
    }
    if (!file) {
      response.writeHead(403);
      response.end();
      return;
    }
    try {
      await send(request, response, file);
    } catch {
      response.writeHead(404);
      response.end();
    }
  });
  server.listen(port, host, () => {
    const shownHost = host === '0.0.0.0' ? '127.0.0.1' : host;
    resolveStart({ server, url: `http://${shownHost}:${server.address().port}` });
  });
});
