import qrcode from '../vendor/qrcode.mjs';
import { createHost, detectNet } from './net.js';
import { BASE, LIMITS } from './cards.js';
import { Pools } from './pools.js';
import { GAMES, createMatch, applyResult, isOver, winners } from './match.js';
import { MODULES, INFO } from './games/index.js';
import { COLORS } from './draw.js';
import { cleanText, cleanStrokes, pick, shuffle } from './util.js';
import { kit, W, H, ease } from './tv/kit.js';
import { SCENES, BG, emblem } from './tv/scenes.js';
import { play, unlock, toggle } from './sound.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const ctx = $('cv').getContext('2d'), k = kit(ctx), rng = Math.random;
const speed = Number(params.get('speed')) || 1; // только для проверки
const KEY = 'goryim-tv', INTRO = 7000, SCORE = 6500, FULL = 6;

const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } })();
const newRoom = () => Array.from({ length: 5 }, () => pick([...'ABCDEFGHKLMNPRSTUVWXYZ'], rng)).join('');
const app = {
  room: /^[A-Z]{5}$/.test(params.get('r') ?? '') ? params.get('r') : saved.room ?? newRoom(),
  players: (saved.players ?? []).map((p) => ({ ...p, online: false })),
  off: saved.off ?? [], match: saved.match ?? null, pools: new Pools(BASE, saved.pools),
  phase: 'lobby', left: 0, game: null, scene: {}, paused: false, played: saved.played ?? 0,
};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ room: app.room, players: app.players, off: app.off, match: app.match, pools: app.pools.dump(), played: app.played })); } catch { /* память браузера закрыта: играем без сохранения */ } };
const P = (id) => app.players.find((p) => p.id === id) ?? { id, name: 'гость', color: '#888', face: [], taunt: 'Эй!' };
const online = () => app.players.filter((p) => p.online);
const leader = () => online()[0]?.id ?? null;
const inMatch = (id) => !!app.match?.ids.includes(id) && app.phase !== 'lobby';

// ---------- Телефоны ----------
const links = new Map(); // связь → игрок
const linkOf = (id) => [...links].filter(([, p]) => p === id).map(([c]) => c).at(-1);
const buzz = (id, ms) => linkOf(id)?.send({ t: 'buzz', ms });

function viewFor(id) {
  if (app.phase === 'lobby' || app.phase === 'final') return { screen: 'lobby', n: online().length, leader: leader() === id, lead: leader(), again: app.phase === 'final' || app.played > 0 };
  if (!inMatch(id)) return { screen: 'wait' };
  if (app.paused) return { screen: 'pause' };
  const m = app.match;
  if (app.phase === 'intro') return { screen: 'intro', game: m.order[m.idx], no: m.idx + 1, of: m.order.length };
  if (app.phase === 'score') return { screen: 'score', game: m.order[m.idx - 1], got: m.last[id] ?? 0, total: m.scores[id] ?? 0 };
  return app.game.view(id);
}
function push(force) {
  const ps = JSON.stringify(Object.fromEntries(app.players.map((p) => [p.id, { name: p.name, color: p.color }])));
  for (const [c, id] of links) {
    if (!id) continue;
    if (c.ps !== ps) { c.ps = ps; c.send({ t: 'roster', ps: JSON.parse(ps) }); }
    const v = viewFor(id), s = JSON.stringify(v);
    if (!force && c.v === s) continue;
    c.v = s;
    c.send({ t: 'view', v, ms: Math.round(app.phase === 'game' ? app.game.timer?.(id) ?? app.game.left : app.left) });
  }
}
function setOnline(p, on) {
  if (p.online === on) return;
  p.online = on;
  if (app.phase === 'game') app.game.setOnline(p.id, on);
}
function addCards(p, cards) {
  if (!cards || typeof cards !== 'object') return;
  for (const kind of ['words', 'commands', 'topics']) {
    if (!Array.isArray(cards[kind])) continue;
    for (const t of cards[kind].slice(0, 3)) app.pools.add(kind, cleanText(t, LIMITS[kind]), p.id, p.name);
  }
}
const on = {
  status: (s) => { $('net').hidden = !s; $('net').textContent = s ?? ''; },
  open: (c) => { links.set(c, null); c.send({ t: 'who' }); },
  close: (c) => { const id = links.get(c); links.delete(c); if (id && !linkOf(id)) { const p = app.players.find((x) => x.id === id); if (p) setOnline(p, false); lobbyUi(); push(); } },
  msg: (c, m) => {
    if (m.t === 'hello') {
      if (typeof m.pid !== 'string' || !/^[a-z0-9]{8,20}$/.test(m.pid)) return;
      const old = linkOf(m.pid);
      c.pid = m.pid;
      const p = app.players.find((x) => x.id === m.pid);
      if (p) { links.set(c, p.id); if (old && old !== c) old.drop(); setOnline(p, true); }
      c.ps = c.v = null; c.send({ t: 'you', known: !!p });
      lobbyUi(); push(); return;
    }
    if (!c.pid) return;
    if (m.t === 'profile') {
      const name = cleanText(m.name, LIMITS.name);
      if (!name) return;
      let p = app.players.find((x) => x.id === c.pid);
      if (!p) {
        if (app.players.length >= FULL) {
          const gone = app.players.find((x) => !x.online && !inMatch(x.id));
          if (!gone) { c.send({ t: 'view', v: { screen: 'full' } }); return; }
          app.players = app.players.filter((x) => x !== gone);
        }
        p = { id: c.pid, color: COLORS.find((x) => !app.players.some((y) => y.color === x)), wins: 0, online: false };
        app.players.push(p); play.join();
      }
      Object.assign(p, { name, face: cleanStrokes(m.face), taunt: cleanText(m.taunt, LIMITS.taunt) || 'Иди мой посуду!' });
      links.set(c, p.id); setOnline(p, true); addCards(p, m.cards);
      c.ps = c.v = null; c.send({ t: 'you', known: true, saved: true });
      save(); lobbyUi(); push(); return;
    }
    const id = links.get(c);
    if (!id) return;
    if (m.t === 'cards') { addCards(P(id), m.cards); save(); }
    else if (m.t === 'start') { if (id === leader()) startMatch(); }
    else if (app.phase === 'game' && !app.paused && inMatch(id)) { app.game.input(id, m); events(); push(); }
  },
};

// ---------- Ход партии ----------
function go(phase, ms) { app.phase = phase; app.left = ms; app.t0 = k.t; lobbyUi(); push(); }
function startMatch() {
  if (app.phase !== 'lobby' && app.phase !== 'final') return;
  const ids = online().map((p) => p.id), games = GAMES.filter((g) => !app.off.includes(g));
  if (ids.length < 3 || !games.length) return;
  app.match = createMatch(ids, games, rng); app.paused = false; save(); play.start(); intro();
}
function intro() { app.cast = shuffle(app.match.ids, rng).map(P); go('intro', INTRO); setTimeout(play.intro, 300); }
function startGame() {
  const m = app.match;
  app.scene = {};
  app.game = MODULES[m.order[m.idx]].create({ players: m.ids, rng, cards: app.pools });
  for (const id of m.ids) if (!P(id).online) app.game.setOnline(id, false);
  go('game', 0); save();
}
function endGame(skip) {
  app.prev = { ...app.match.scores };
  app.match = applyResult(app.match, skip ? {} : app.game.result());
  app.game = null; play.score(); save(); go('score', SCORE);
}
function next() {
  if (!isOver(app.match)) return intro();
  app.winners = winners(app.match);
  for (const id of app.winners) { const p = app.players.find((x) => x.id === id); if (p) p.wins = (p.wins ?? 0) + 1; }
  app.last = app.match; app.match = null; app.played++; save(); play.win(); go('final', 0);
}
function events() {
  const g = app.game; if (!g) return;
  for (const e of g.events.splice(0)) SCENES[g.id][1](e, app.scene, P, buzz, k.t);
}
function tick(dt) {
  if (app.paused || app.phase === 'lobby' || app.phase === 'final') return;
  if (app.phase === 'game') {
    const g = app.game, sec = Math.ceil(g.left / 1000);
    g.tick(dt);
    if (Math.ceil(g.left / 1000) !== sec && ((g.phase === 'ready' && g.left < 3000) || (g.id === 'bomb' && g.phase === 'live') || (['play', 'talk', 'vote', 'guess', 'draw'].includes(g.phase) && g.left < 5000 && g.left > 0))) play.tick();
    events();
    if (g.done) endGame(); else push();
    return;
  }
  app.left -= dt;
  if (app.left <= 0) app.phase === 'intro' ? startGame() : next();
}

// ---------- Экран ----------
let qr = null, joinUrl = '';
function makeQr() {
  const q = qrcode(0, 'M'); q.addData(joinUrl); q.make();
  const n = q.getModuleCount(), c = document.createElement('canvas'), z = 10; c.width = c.height = n * z;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, n * z, n * z); x.fillStyle = '#141B3C';
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect(j * z, i * z, z, z);
  qr = c;
}
function drawQr(x, y, s) {
  k.rect(x, y, s + 60, s + 160, 30, '#fff');
  ctx.imageSmoothingEnabled = false; if (qr) ctx.drawImage(qr, x + 30, y + 30, s, s); ctx.imageSmoothingEnabled = true;
  k.text(app.room, x + 30 + s / 2, y + s + 105, 78, '#141B3C', { align: 'center', dela: 1, w: s });
}
function row(ps, y, h, fn) { const w = W / Math.max(ps.length, 4), x0 = (W - w * ps.length) / 2; ps.forEach((p, i) => fn(p, x0 + w * (i + 0.5), y, h, i)); }

const draw = {
  lobby() {
    k.fill('#141B3C'); k.path('M0 800 Q480 690 960 780 T1920 750 V1080 H0Z', '#2B3358'); k.snow(); k.lights();
    k.text('Горим,', 80, 250, 150, '#fff', { dela: 1 }); k.text('гости едут!', 80, 385, 150, '#FAC775', { dela: 1, w: 1180 });
    drawQr(1370, 130, 400);
    k.text(joinUrl.replace(/^https?:\/\//, '').replace(/\?.*/, ''), 1600, 750, 28, '#CECBF6', { align: 'center', w: 560 });
    row(app.players, 1000, 215, (p, x, y, h, i) => {
      ctx.globalAlpha = p.online ? 1 : 0.35; k.santa(p, x, y, h, { bob: p.online ? Math.sin(k.t * 4 + i) * 8 : 0 }); k.name(p, x, y + 40, 32, 280); ctx.globalAlpha = 1;
      if (p.wins) { k.crown(x + 115, y - 110, 0.5); k.text(p.wins, x + 115, y - 60, 44, '#FAC775', { align: 'center', dela: 1 }); }
    });
  },
  intro() {
    const m = app.match, id = m.order[m.idx], u = ease((k.t - app.t0) / 0.5);
    k.fill(BG[id]); k.snow(40, '#ffffff66');
    k.text(`Игра ${m.idx + 1} из ${m.order.length}`, 100 - (1 - u) * 300, 260, 48, '#FAC775', { bold: 1 });
    const r = k.text(INFO[id].name, 100 - (1 - u) * 600, 400, 128, '#fff', { dela: 1, w: 900, lines: 3 });
    k.text(INFO[id].rule, 100, 400 + r.h + 10, 52, '#fff', { w: 860, lines: 4 });
    emblem(k, id, app.cast, 1440, 480 + (1 - u) * 500);
    k.rect(100, 980, 1720 * Math.max(0, app.left / INTRO), 14, 7, '#FAC775');
  },
  game() { const g = app.game; k.fill(BG[g.id]); SCENES[g.id][0](k, g, P, app.scene); },
  score() {
    const m = app.match, id = m.order[m.idx - 1], u = ease((k.t - app.t0 - 0.6) / 1.2), max = Math.max(6, ...Object.values(m.scores));
    k.fill(BG[id]); k.lights(); k.text('Счёт партии', W / 2, 210, 84, '#fff', { align: 'center', dela: 1 });
    row(m.ids.map(P), 960, 250, (p, x, y, h, i) => {
      const val = app.prev[p.id] + (m.scores[p.id] - app.prev[p.id]) * u, hh = 30 + (val / max) * 360;
      k.rect(x - 110, y - hh, 220, hh + 200, 18, p.color); k.text(Math.round(val), x, y + 70, 84, '#fff', { align: 'center', middle: 1, dela: 1 });
      k.santa(p, x, y - hh, h, { arms: m.last[p.id] ? 1 : 0, bob: m.last[p.id] ? Math.sin(k.t * 7 + i) * 10 : 0 }); k.name(p, x, y - 10, 30, 190);
      if (m.last[p.id]) k.text(`+${m.last[p.id]}`, x + 118, y - hh - 170, 64, '#FAC775', { dela: 1 });
    });
  },
  final() {
    const m = app.last, win = app.winners.map(P), rest = m.ids.filter((id) => !app.winners.includes(id)).map(P);
    k.fill('#141B3C'); k.path('M0 860 Q960 740 1920 860 V1080 H0Z', '#2B3358');
    for (let i = 0; i < 90; i++) { ctx.save(); ctx.translate((i * 173) % W, (i * 97 + k.t * (90 + (i % 5) * 30)) % H); ctx.rotate(k.t * 2 + i); ctx.fillStyle = COLORS[i % 6]; ctx.fillRect(-9, -5, 18, 10); ctx.restore(); }
    k.text(win.length > 1 ? 'Победила дружба' : `Партию забирает ${win[0].name}`, 80, 170, 96, '#FAC775', { dela: 1, w: 1250, lines: 2 });
    const cw = Math.min(420, 1250 / win.length), hh = win.length > 3 ? 330 : 520;
    win.forEach((p, i) => { const x = 700 + (i - (win.length - 1) / 2) * cw, b = Math.abs(Math.sin(k.t * 5 + i)) * 24; k.santa(p, x, 890, hh, { arms: 1, bob: b }); k.crown(x, 890 - hh * 1.03 - b, hh / 330); k.name(p, x, 945, 44, cw - 60); });
    rest.forEach((p, i) => k.santa(p, 110 + i * 150 + (i > 1 ? 780 : 0), 1040, 170, { noShadow: 1 }));
    drawQr(1430, 60, 250);
    k.text('Побед за вечер', 1430, 560, 42, '#fff', { bold: 1 });
    [...app.players].sort((a, b) => (b.wins ?? 0) - (a.wins ?? 0)).forEach((p, i) => { const y = 625 + i * 62; k.circ(1450, y, 18, p.color); k.text(p.name, 1486, y, 40, '#fff', { w: 290, middle: 1 }); k.text(p.wins ?? 0, 1840, y, 44, '#FAC775', { align: 'right', middle: 1, dela: 1 }); });
  },
};

function lobbyUi() {
  const L = app.phase === 'lobby', n = online().length, any = app.off.length < GAMES.length;
  $('lobby').hidden = !L;
  $('start').hidden = n < 3 || !any;
  $('hint').textContent = !any ? 'Включи хотя бы одну игру' : n === 0 ? 'Наведите камеру телефона на QR' : n < 3 ? `За столом ${n}. Нужно хотя бы трое` : `За столом ${n}. Можно начинать`;
  for (const b of $('games').children) b.setAttribute('aria-pressed', !app.off.includes(b.dataset.g));
  $('b-pause').hidden = $('b-skip').hidden = L || app.phase === 'final';
  $('b-pause').textContent = app.paused ? 'Продолжить' : 'Пауза';
}
for (const g of GAMES) {
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.g = g; b.textContent = INFO[g].name;
  b.onclick = () => { app.off = app.off.includes(g) ? app.off.filter((x) => x !== g) : [...app.off, g]; save(); lobbyUi(); };
  $('games').append(b);
}
$('start').onclick = startMatch;
$('b-sound').onclick = () => { $('b-sound').textContent = toggle() ? 'Звук: есть' : 'Звук: нет'; };
$('b-pause').onclick = () => { app.paused = !app.paused; lobbyUi(); push(); };
$('b-skip').onclick = () => { if (app.phase === 'game') endGame(true); else if (app.phase === 'intro' || app.phase === 'score') app.left = 0; };
$('b-full').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : $('stage').parentElement.requestFullscreen?.(); };
$('b-new').onclick = () => { if (confirm('Начать новый вечер? Игроки, карточки и счёт сотрутся.')) { localStorage.removeItem(KEY); location.replace(location.pathname); } };
let hide = 0;
addEventListener('mousemove', () => { $('bar').classList.add('show'); clearTimeout(hide); hide = setTimeout(() => $('bar').classList.remove('show'), 2500); });
addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
addEventListener('keydown', (e) => { if (e.code === 'Space' && e.target === document.body) { e.preventDefault(); if (app.phase === 'lobby' || app.phase === 'final') startMatch(); else $('b-pause').click(); } });
const awake = () => navigator.wakeLock?.request('screen').catch(() => {});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') awake(); }); awake();

let prev = performance.now();
setInterval(() => { const now = performance.now(); let dt = Math.min(1500, now - prev) * speed; prev = now; for (; dt > 0; dt -= 50) tick(Math.min(50, dt)); }, 25);
let f0 = performance.now();
(function frame(now) {
  k.t += Math.min(0.1, Math.max(0, (now - f0) / 1000)); f0 = now;
  try { draw[app.phase](); } catch (e) { console.error('кадр', app.phase, e); }
  if (app.paused) { k.rect(0, 0, W, H, 0, '#000a'); k.text('Пауза', W / 2, H / 2, 200, '#fff', { align: 'center', middle: 1, dela: 1 }); }
  requestAnimationFrame(frame);
})(performance.now());

Promise.all(['400 40px Dela', '500 40px Rubik', '800 40px Rubik'].map((f) => document.fonts.load(f, 'Аа')));
const net = await detectNet();
joinUrl = new URL((net.base ?? new URL('.', location.href).href) + '?r=' + app.room).href + (params.get('net') === 'peer' ? '&net=peer' : '');
makeQr(); lobbyUi();
createHost({ room: app.room, mode: net.mode, on });
// Страницу обновили посреди партии: прерванная игра начинается заново.
if (app.match) { app.match.ids = app.match.ids.filter((id) => app.players.some((p) => p.id === id)); if (isOver(app.match)) next(); else intro(); }
window.__app = app; // для проверки
