// 確認用サーバー。HTML を開くたびに _site/ を作り直すため、変更後はブラウザの再読み込みだけで反映される。
// 使い方: npm start（ポートを変える場合は PORT=3000 npm start）
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { build } from './build.mjs';

const PORT = Number(process.env.PORT) || 8000;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
};
const site = build();

const server = http.createServer(async (request, response) => {
  try {
    let pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (pathname.endsWith('/')) pathname += 'index.html';
    const file = path.join(site, pathname);
    if (!file.startsWith(site + path.sep)) {
      response.writeHead(403).end('Forbidden');
      return;
    }
    if (file.endsWith('.html')) build();
    const body = await readFile(file);
    response.writeHead(200, {
      'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    response.end(body);
  } catch (error) {
    if (error.code !== 'ENOENT') console.error(error.message);
    response.writeHead(404).end('Not Found');
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Shiki Tools: http://localhost:${PORT}/ （Ctrl+C で終了）`);
});
