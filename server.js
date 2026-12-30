// Запасной вариант без интернета: node server.js, все телефоны в том же Wi-Fi.
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8027;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp3': 'audio/mpeg' };
const PUBLIC = /^\/(?:(?:index|tv)\.html|(?:js|css|vendor|test|audio)\/[\w./-]+)$/;

function lanUrl() {
  const list = Object.entries(os.networkInterfaces())
    .flatMap(([name, a]) => (a ?? []).filter((x) => x.family === 'IPv4' && !x.internal && !x.address.startsWith('169.254.')).map((x) => ({ name, ip: x.address })))
    .sort((a, b) => rank(b) - rank(a));
  return `http://${list[0]?.ip ?? 'localhost'}:${PORT}/`;
}
const rank = ({ name, ip }) => (/wi-?fi|wlan|беспровод/i.test(name) ? 4 : 0) + (ip.startsWith('192.168.') ? 2 : 0) - (/virtual|vethernet|vpn|wsl|docker|tailscale/i.test(name) ? 5 : 0);

const server = http.createServer(async (req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (p === '/net.json') { res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify({ ws: true, url: lanUrl() })); return; }
  if (p === '/') p = '/index.html';
  if (!PUBLIC.test(p) || p.includes('..')) { res.writeHead(404).end('нет такой страницы'); return; }
  try {
    const body = await readFile(path.join(ROOT, p));
    res.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
  } catch { res.writeHead(404).end('нет такой страницы'); }
});

const rooms = new Map();
let seq = 0;
new WebSocketServer({ server, path: '/ws', maxPayload: 256 * 1024 }).on('connection', (ws, req) => {
  const q = new URL(req.url, 'http://x').searchParams;
  const name = q.get('room') ?? '';
  if (!/^[A-Z]{3,8}$/.test(name)) { ws.close(); return; }
  if (!rooms.has(name)) rooms.set(name, { host: null, clients: new Map() });
  const room = rooms.get(name);
  const toHost = (o) => { if (room.host?.readyState === 1) room.host.send(JSON.stringify(o)); };
  ws.on('error', () => ws.close());

  if (q.get('role') === 'host') {
    room.host?.close(4000, 'другая вкладка');
    room.host = ws;
    for (const cid of room.clients.keys()) toHost({ ev: 'open', cid });
    ws.on('message', (raw) => {
      let m; try { m = JSON.parse(raw); } catch { return; }
      const c = room.clients.get(m.cid);
      if (!c) return;
      if (m.close) c.close(); else c.send(m.d);
    });
    ws.on('close', () => { if (room.host === ws) room.host = null; });
    return;
  }
  const cid = ++seq;
  room.clients.set(cid, ws);
  toHost({ ev: 'open', cid });
  ws.on('message', (raw) => toHost({ ev: 'msg', cid, d: raw.toString() }));
  ws.on('close', () => { room.clients.delete(cid); toHost({ ev: 'close', cid }); });
});

server.listen(PORT, () => {
  console.log('Игра запущена.');
  console.log(`  На этом ноутбуке открой:  http://localhost:${PORT}/tv.html`);
  console.log(`  Телефоны сканируют QR с экрана (адрес ${lanUrl()}).`);
});
