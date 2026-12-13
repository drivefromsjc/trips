#!/usr/bin/env node
// `npm run preview` — serve dist/ the way GitHub Pages does (so the PWA and deep links can be tested locally):
//   BASE_PATH=/repo/ npm run build && BASE_PATH=/repo/ npm run preview      (PORT=4173 by default)
// Unknown paths get dist/404.html with status 404, exactly like Pages.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const dist = path.resolve('dist');
const port = Number(process.env.PORT) || 4173;
const base = '/' + String(process.env.BASE_PATH || '/').replace(/^\/+|\/+$/g, '');
const prefix = base === '/' ? '' : base;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.yaml': 'text/yaml; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff',
};

async function send(res, status, file) {
  res.writeHead(status, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  res.end(await readFile(file));
}

createServer(async (req, res) => {
  try {
    let pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (prefix && !(pathname === prefix || pathname.startsWith(prefix + '/'))) return send(res, 404, path.join(dist, '404.html'));
    pathname = pathname.slice(prefix.length) || '/';
    let file = path.join(dist, pathname);
    if (!file.startsWith(dist)) return send(res, 404, path.join(dist, '404.html'));
    const s = await stat(file).catch(() => null);
    if (s?.isDirectory()) file = path.join(file, 'index.html');
    if (s || await stat(file).catch(() => null)) return await send(res, 200, file);
    return await send(res, 404, path.join(dist, '404.html'));
  } catch (e) {
    res.writeHead(500); res.end(String(e));
  }
}).listen(port, () => console.log(`Serving dist/ at http://localhost:${port}${base === '/' ? '/' : base + '/'}`));
