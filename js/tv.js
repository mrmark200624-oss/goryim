import qrcode from '../vendor/qrcode.mjs';
import { createHost, detectNet } from './net.js';
import { BASE, LIMITS } from './cards.js';
import { Pools } from './pools.js';
import { GAMES, RETIRED, createMatch, applyResult, isOver, winners, MIN } from './match.js';
import { MODULES, INFO } from './games/index.js';
import { COLORS, INK, santa } from './draw.js';
import { cleanText, cleanStrokes, pick, shuffle } from './util.js';
import { kit, W, H, ease, pop } from './tv/kit.js';
import { SCENES, BG, comic } from './tv/scenes.js';
import { createMemes, titles } from './tv/memes.js';
import { cleanFit, randomFit } from './fit.js';
import { play, sfx, canPlay, labelOf, unlock, toggle, bgm, nextSong, hush, setTrack, setOwn, whenHeard } from './sound.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const ctx = $('cv').getContext('2d'), k = kit(ctx), memes = createMemes(k), rng = Math.random;
const speed = Number(params.get('speed')) || 1; // только для проверки
const KEY = 'goryim-tv', INTRO = 60000, SCORE = 14000, FULL = 6;

const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } })();
const newRoom = () => Array.from({ length: 5 }, () => pick([...'ABCDEFGHKLMNPRSTUVWXYZ'], rng)).join('');
const app = {
  room: /^[A-Z]{5}$/.test(params.get('r') ?? '') ? params.get('r') : saved.room ?? newRoom(),
  players: (saved.players ?? []).map((p) => ({ ...p, online: false })),
  off: saved.v === 2 ? saved.off ?? [] : [...RETIRED], size: saved.size === 9 ? 9 : 3, seen: saved.seen ?? {}, own: [], match: Date.now() - (saved.at ?? 0) < 7.2e6 ? saved.match ?? null : null, pools: new Pools(BASE, saved.pools),
  phase: 'lobby', left: 0, game: null, scene: {}, paused: false, played: saved.played ?? 0, emote: {},
};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ v: 2, at: Date.now(), room: app.room, players: app.players, off: app.off, size: app.size, seen: app.seen, match: app.match, pools: app.pools.dump(), played: app.played })); } catch { /* память браузера закрыта: играем без сохранения */ } };
const P = (id) => app.players.find((p) => p.id === id) ?? { id, name: 'гость', color: '#888', face: [], fit: cleanFit(), taunt: 'Эй!' };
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
  if (app.phase === 'intro') return { screen: 'intro', game: m.order[m.idx], no: m.idx + 1, of: m.order.length, ok: app.got.has(id) };
  if (app.phase === 'score') return { screen: 'score', game: m.order[m.idx - 1], got: m.last[id] ?? 0, total: m.scores[id] ?? 0 };
  return app.game.view(id);
}
function push(force) {
  const ps = JSON.stringify({ ps: Object.fromEntries(app.players.map((p) => [p.id, { name: p.name, color: p.color, fit: p.fit, face: p.face }])), own: app.own });
  for (const [c, id] of links) {
    if (!id) continue;
    if (c.ps !== ps) { c.ps = ps; c.send({ t: 'roster', ...JSON.parse(ps) }); }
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
  for (const kind of ['words', 'topics']) {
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
      if (p) { p.busy = false; links.set(c, p.id); if (old && old !== c) old.drop(); setOnline(p, true); }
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
        p = { id: c.pid, color: COLORS.find((x) => !app.players.some((y) => y.color === x)), wins: 0, st: {}, online: false };
        app.players.push(p); play.join();
      }
      Object.assign(p, { name, face: cleanStrokes(m.face), fit: cleanFit(m.fit), taunt: cleanText(m.taunt, LIMITS.taunt) || 'Иди мой посуду!' });
      links.set(c, p.id); setOnline(p, true); addCards(p, m.cards);
      c.ps = c.v = null; c.send({ t: 'you', known: true, saved: true });
      save(); lobbyUi(); push(); return;
    }
    const id = links.get(c);
    if (!id) return;
    if (m.t === 'sfx') { const e = app.emote[id]; if (typeof m.n === 'string' && canPlay(m.n) && app.phase !== 'game' && !(e && k.t - e.t < 0.6)) { app.emote[id] = { n: m.n, t: k.t }; sfx(m.n); } }
    else if (m.t === 'got') { if (app.phase === 'intro' && inMatch(id)) { app.got.add(id); push(); } }
    else if (m.t === 'busy') P(id).busy = !!m.on;
    else if (m.t === 'cards') { addCards(P(id), m.cards); save(); }
    else if (m.t === 'start') { if (id === leader()) startMatch(); }
    else if (app.phase === 'game' && !app.paused && inMatch(id)) { app.game.input(id, m); events(); push(); }
  },
};

// ---------- Ход партии ----------
// Своя песня у каждой игры, звучит с заставки.
const SONG = { kitchen: 'run', bomb: 'horde', grandpa: 'ice' }; // выключенные игры берут чужую песню
const VOL = { lobby: 0.36, draw: 0.34, score: 0.34, aura: 0.32 };
function song(id) { if (id === 'aura') nextSong(); bgm(SONG[id] ?? id, { vol: VOL[id] ?? 0.4, restart: true }); }
function go(phase, ms) { memes.clear(); if (phase === 'intro') song(app.match.order[app.match.idx]); else if (phase !== 'game') song(phase); app.phase = phase; app.left = ms; app.t0 = k.t; lobbyUi(); push(); }
function startMatch() {
  if (app.phase !== 'lobby' && app.phase !== 'final') return;
  const ids = online().map((p) => p.id), games = GAMES.filter((g) => !app.off.includes(g));
  if (ids.length < MIN || !games.length) return;
  app.match = createMatch(ids, games, rng, app.size, app.seen); app.paused = false; save(); play.start(); intro();
}
const need = () => app.match.ids.filter((id) => P(id).online), ready = () => need().filter((id) => app.got.has(id)).length;
function intro() { app.got = new Set(); app.cast = shuffle(app.match.ids, rng).map(P); go('intro', INTRO); setTimeout(play.intro, 300); }
function startGame() {
  const m = app.match;
  app.scene = {};
  app.game = MODULES[m.order[m.idx]].create({ players: m.ids, rng, cards: app.pools });
  for (const id of m.ids) if (!P(id).online) app.game.setOnline(id, false);
  go('game', 0); save();
}
function endGame(skip) {
  const id = app.match.order[app.match.idx], g = app.game; app.team = g?.coop && !skip ? { stars: g.stars(), oops: g.oops, saves: g.saves ?? {}, kills: g.kills ?? {} } : null; app.seen[id] = (app.seen[id] ?? 0) + 1;
  app.prev = { ...app.match.scores };
  app.match = applyResult(app.match, skip ? {} : app.game.result());
  app.game = null; play.score(); save(); go('score', SCORE);
}
function next() {
  if (!isOver(app.match)) return intro();
  app.winners = winners(app.match);
  for (const id of app.winners) { const p = app.players.find((x) => x.id === id); if (p) p.wins = (p.wins ?? 0) + 1; }
  app.titles = titles(app.match.ids.map(P));
  app.last = app.match; app.match = null; app.played++; save(); play.win(); go('final', 0);
}
function events() {
  const g = app.game; if (!g) return;
  const x = { buzz, t: k.t, game: g, clear: () => memes.clear(), meme: (type, id, o) => memes.add(type, P(id), o), stat: (id, key) => { const p = P(id); (p.st ??= {})[key] = (p.st[key] ?? 0) + 1; } };
  for (const e of g.events.splice(0)) SCENES[g.id][1](e, app.scene, P, x);
}
let pushed = 0;
function tick(dt) {
  if (app.paused || app.phase === 'lobby' || app.phase === 'final') return;
  if (app.phase === 'game') {
    const g = app.game, sec = Math.ceil(g.left / 1000);
    g.tick(dt);
    if (Math.ceil(g.left / 1000) !== sec && ((g.phase === 'ready' && g.left < 3000) || (g.id === 'bomb' && g.phase === 'live') || (['play', 'choose', 'draw'].includes(g.phase) && g.left < 5000 && g.left > 0))) play.tick();
    events();
    if (g.done) endGame(); else if (performance.now() - pushed > 45) { pushed = performance.now(); push(); }
    return;
  }
  app.left -= dt;
  if (app.phase === 'intro' && need().length && ready() === need().length) app.left = 0;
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
  k.rect(x + 14, y + 16, s + 60, s + 150, 30, '#0006'); k.rect(x, y, s + 60, s + 150, 30, '#fff', 10);
  ctx.imageSmoothingEnabled = false; if (qr) ctx.drawImage(qr, x + 30, y + 30, s, s); ctx.imageSmoothingEnabled = true;
  k.text(app.room, x + 30 + s / 2, y + s + 100, 78, INK, { align: 'center', dela: 1, w: s });
}
const emo = (id) => { const e = app.emote[id]; return e && k.t - e.t < 1.3 ? e : null; };
function row(ps, y, h, fn) { const w = Math.min(420, W / Math.max(ps.length, 1)), x0 = (W - w * ps.length) / 2; ps.forEach((p, i) => fn(p, x0 + w * (i + 0.5), y, h, i)); }
const bgOf = (id) => { k.grad(0, 0, W, H, ...BG[id]); };
const ghosts = Array.from({ length: 6 }, () => ({ color: '#8E6CF5', face: [], fit: randomFit(rng) }));
// Силуэт считается один раз: фильтры на холсте дорогие.
function ghost(i) {
  const g = ghosts[i]; if (g.img) return g.img;
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 400;
  santa(x, 200, 380, 240, g, { noShadow: 1, t: 0 }); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#8C9CD0'; x.fillRect(0, 0, 400, 400); return (g.img = c);
}
// После общей игры — кто как себя показал.
function teamWord(id, i) {
  const t = app.team, top = (o) => { const v = o[id] ?? 0; return v > 0 && v === Math.max(...Object.values(o)) ? v : 0; };
  return top(t.saves) ? `Спас друзей: ${t.saves[id]}` : top(t.oops) ? `Самый невезучий, неудач: ${t.oops[id]}` : top(t.kills) ? `Уложил ${t.kills[id]}` : t.oops[id] ? `Неудач: ${t.oops[id]}` : ['Ни одного косяка', 'Чистая работа'][i % 2];
}
const LAST = ['Позор семьи', 'Моет посуду', 'Зато живой'], FIRST = ['Красава', 'Царь стола', 'Легенда'], MIDDLE = ['Ну такое', 'Сойдёт', 'Участие засчитано', 'Мог бы и лучше'];

function yard(q) {
  const { b } = q;
  q.grad(0, 0, W, 800, '#141046', '#7A3E9C'); for (let i = 0; i < 110; i++) q.circ((i * 193) % W, (i * 71) % 520, 1 + (i % 3), '#fff');
  q.house(-40, 420, 420, 380, '#6F62A8', 0.55, 1); q.house(400, 500, 380, 300, '#A0628C', 0.6, 2); q.house(800, 450, 420, 350, '#5F6FB0', 0.5, 3); q.house(1240, 520, 330, 280, '#8E5BA6', 0.6, 4); q.house(1590, 440, 380, 360, '#6F62A8', 0.55, 5);
  b.p('M-20 790 Q300 730 700 775 T1400 765 T1940 785 V1100 H-20Z', '#F3FAFF', 9); b.p('M-20 960 Q500 900 960 950 T1940 940 V1100 H-20Z', '#D3E6FA', 0);
}
const draw = {
  lobby() {
    k.still('home', yard); k.firework(1180, 200, 0.2, 200); k.firework(980, 330, 0.7, 150); k.snow(80, 0.9); k.lights();
    k.at(80, 210, 1, -0.03, () => { k.text('Горим,', 0, 0, 170, '#fff', { dela: 1, out: 1 }); k.text('гости едут!', 0, 160, 170, '#FFC83D', { dela: 1, out: 1 }); });
    drawQr(1410, 110, 380);
    k.taxi(((k.t * 130) % 2500) - 280, 778, 0.95);
    const ps = [...app.players]; while (ps.length < 6) ps.push(null);
    row(ps, 1000, 240, (p, x, y, h, i) => {
      if (!p) { ctx.drawImage(ghost((i + Math.floor(k.t / 2)) % 6), x - 200, y - 380); k.title('?', x, y - 130, 90, '#fff'); return; }
      ctx.globalAlpha = p.online ? 1 : 0.35; k.santa(p, x, y, h, { bob: emo(p.id) ? Math.sin(k.t * 16) * 34 : p.online ? Math.sin(k.t * 4 + i) * 9 : 0, arms: p.online && Math.sin(k.t * 1.3 + i * 2) > 0.6 ? 1 : 0, head: Math.sin(k.t * 2 + i) * 0.06 }); k.name(p, x, y + 42, 32, 270); ctx.globalAlpha = 1;
      const e = emo(p.id); if (e) k.at(x, y - h - 40, pop((k.t - e.t) / 0.2), 0, () => k.bubble(labelOf(e.n), 0, 0, { size: 40 })); else if (p.busy && p.online) k.bubble('Пишу гадости' + '.'.repeat(1 + Math.floor(k.t * 2) % 3), x, y - h - 40, { size: 28 });
      if (p.wins) { k.crown(x + 110, y - 110, 0.5); k.title(p.wins, x + 110, y - 78, 46, '#FFC83D'); }
    });
  },
  intro() {
    const m = app.match, id = m.order[m.idx];
    bgOf(id); k.rays(W / 2, 640, '#fff', 18, 0.1);
    k.at(W / 2, 170, pop((k.t - app.t0) / 0.4), -0.015, () => k.title(INFO[id].name, 0, 0, 150, '#FFC83D', { w: 1650 }));
    for (let i = 0; i < m.order.length; i++) k.circ(W / 2 + (i - (m.order.length - 1) / 2) * 52, 300, i === m.idx ? 17 : 12, i <= m.idx ? '#FFC83D' : '#ffffff55', 6);
    comic(k, id, app.cast, app.t0);
    k.text(`Прочитал — нажми «Понял» на телефоне. Готовы: ${ready()} из ${need().length}`, W / 2, 1030, 46, '#fff', { align: 'center', bold: 1 });
  },
  game() { const g = app.game; SCENES[g.id][0](k, g, P, app.scene); },
  score() {
    const m = app.match, id = m.order[m.idx - 1], e = k.t - app.t0, u = ease((e - 0.5) / 1.1), all = Object.values(m.scores), top = Math.max(...all), low = Math.min(...all), max = Math.max(6, top);
    bgOf(id); k.rays(W / 2, 500, '#fff', 18, 0.1); k.lights();
    if (app.team) for (let i = 0; i < 3; i++) k.at(W / 2 + (i - 1) * 150, 120, pop((e - 0.3 - i * 0.3) / 0.3) * 1.5, (i - 1) * 0.12, () => k.b.p('M0 -42 L11 -13 L42 -11 L16 7 L26 38 L0 19 L-26 38 L-16 7 L-42 -11 L-11 -13Z', i < app.team.stars ? '#FFC83D' : '#0006', 7));
    row(m.ids.map(P), 975, 290, (p, x, y, h, i) => {
      const now = m.scores[p.id], val = app.prev[p.id] + (now - app.prev[p.id]) * u, hh = 130 + (val / max) * 300, w = 230, got = m.last[p.id];
      if (now === top) k.glow(x, y - hh - 120, 330, '#FFE27A', 0.7);
      k.rect(x - w / 2, y - hh, w, hh + 220, 18, p.color, 9); k.rect(x - w / 2 + 12, y - hh + 12, 26, hh + 180, 13, '#ffffff44'); k.title(Math.round(val), x, y + 34, 92, '#fff');
      k.santa(p, x, y - hh, h, { arms: got ? 1 : 0, bob: got ? Math.sin(k.t * 8 + i) * 18 : 0, head: got ? 0 : 0.12, cool: now === top ? (e - 2) / 0.5 : 0 }); k.name(p, x, y - 34, 30, 200);
      if (got && e > 0.5) k.at(x + 120, y - hh - 190, pop((e - 0.5) / 0.35), 0.1, () => k.title(`+${got}`, 0, 0, 86, '#FFC83D'));
      if (e > 2.1) { const list = now === top ? FIRST : now === low ? LAST : MIDDLE, said = app.team ? teamWord(p.id, i) : list[(i + m.idx) % list.length]; k.at(x, y - hh - h - 100, pop((e - 2.1 - i * 0.15) / 0.3), i % 2 ? 0.04 : -0.04, () => k.bubble(said, 0, 0, { size: 36, w: 280, bg: now === top ? '#FFC83D' : '#fff' })); }
    });
  },
  final() { // карточки игроков со званиями вечера
    const m = app.last, e = k.t - app.t0, ids = [...m.ids].sort((a, z) => m.scores[z] - m.scores[a]), n = ids.length, cw = Math.min(400, 1860 / n), lowS = Math.min(...Object.values(m.scores)), win = new Set(app.winners);
    k.grad(0, 0, W, H, '#7A3E9C', '#1A1147'); k.rays(W / 2, 520, '#FFC83D', 20, 0.18); k.confetti(110); k.lights();
    k.at(W / 2, 170, pop(e / 0.4), -0.02, () => k.title(win.size > 1 ? 'Победила дружба!' : `${P(ids[0]).name} на троне!`, 0, 0, 130, '#FFC83D', { w: 1500 }));
    ids.forEach((id, i) => {
      const p = P(id), t = app.titles[id], u = pop((e - 0.5 - i * 0.25) / 0.4), w = win.has(id), cx = W / 2 + (i - (n - 1) / 2) * cw; if (u <= 0.02) return;
      k.at(cx, 620 + (w ? -10 : 14), u * Math.min(1, cw / 370), (i % 2 ? 0.02 : -0.02) + Math.sin(k.t * 1.5 + i) * 0.01, () => {
        k.rect(-160, -270, 340, 600, 24, '#0006'); k.rect(-172, -284, 344, 600, 24, w ? '#FFC83D' : '#fff', 10); k.rect(-150, -262, 300, 330, 14, p.color, 8); ctx.save(); ctx.beginPath(); ctx.rect(-146, -258, 292, 322); ctx.clip(); k.rays(0, -60, '#fff', 12, 0.3); k.santa(p, 0, 50, 270, { noShadow: 1, arms: w ? 1 : 0, bob: w ? Math.sin(k.t * 8) * 14 : 0, cool: w ? (e - 2.2) / 0.6 : 0, head: w ? 0 : 0.1 }); ctx.restore();
        if (w) k.crown(0, -282, 0.75); k.text(p.name, 0, 108, 40, INK, { align: 'center', middle: 1, bold: 1, w: 300 }); k.text(t.name, 0, 176, 44, '#D61F45', { align: 'center', middle: 1, dela: 1, w: 310, lines: 2 });
        k.text(`${t.unit}: ${t.n}`, 0, 246, 30, INK, { align: 'center', middle: 1, w: 300 }); k.text(`Очки ${m.scores[id]}   Победы ${p.wins ?? 0}`, 0, 288, 28, '#5B5670', { align: 'center', middle: 1, w: 310 });
        if (!w && m.scores[id] === lowS && e > 2.6) k.at(0, -110, 1 + 1.5 * (1 - ease((e - 2.6) / 0.25)), -0.3, () => { k.b.r(-160, -44, 320, 88, 12, '#ffffffdd', 10, '#D61F45'); k.text('Моет посуду', 0, 0, 44, '#D61F45', { align: 'center', middle: 1, dela: 1, w: 290 }); });
      });
    });
    k.at(W / 2, 1015, 1 + Math.sin(k.t * 4) * 0.03, 0, () => k.title(app.players.length < 6 ? `Ещё раз? Код ${app.room}` : 'Ещё раз?', 0, 0, 70, '#fff'));
  },
};

function lobbyUi() {
  const L = app.phase === 'lobby', n = online().length, any = app.off.length < GAMES.length;
  $('lobby').hidden = !L;
  $('start').hidden = n < MIN || !any;
  $('size').textContent = app.size === 3 ? 'Партия: 3 игры, минут 15' : `Партия: все включённые (${GAMES.length - app.off.length})`;
  $('credit').hidden = !L; $('hint').className = any && n >= MIN ? 'ok' : '';
  $('hint').textContent = !any ? 'Включи хотя бы одну игру' : n === 0 ? 'Камеру на QR!' : n < MIN ? `Нас ${n}. Ждём ещё ${MIN - n}` : 'Лишнее можно выключить';
  for (const b of $('games').querySelectorAll('[data-g]')) b.setAttribute('aria-pressed', !app.off.includes(b.dataset.g));
  $('b-menu').hidden = L; $('b-pause').hidden = $('b-skip').hidden = L || app.phase === 'final';
  $('b-pause').textContent = app.paused ? 'Продолжить' : 'Пауза';
}
for (const g of GAMES) {
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.g = g; b.textContent = INFO[g].name; if (INFO[g].coop) b.className = 'co';
  b.onclick = () => { app.off = app.off.includes(g) ? app.off.filter((x) => x !== g) : [...app.off, g]; save(); lobbyUi(); };
  $('games').append(b); if (RETIRED.includes(g)) b.classList.add('old');
}
{ const b = document.createElement('button'); b.type = 'button'; b.className = 'more'; b.textContent = 'Старые игры…'; b.onclick = () => $('games').classList.toggle('all'); $('games').append(b); }
$('size').onclick = () => { app.size = app.size === 3 ? 9 : 3; save(); lobbyUi(); };
$('start').textContent = 'Погнали!';
$('start').onclick = startMatch;
$('b-sound').onclick = () => { $('b-sound').textContent = toggle() ? 'Звук: есть' : 'Звук: нет'; };
$('b-pause').onclick = () => { app.paused = !app.paused; hush(app.paused); lobbyUi(); push(); };
$('b-skip').onclick = () => { if (app.phase === 'game') endGame(true); else if (app.phase === 'intro' || app.phase === 'score') app.left = 0; };
// Свой трек для эдитов. Файл лежит только в этом браузере, в сеть не уходит.
const idb = (mode, fn) => new Promise((ok, no) => { const r = indexedDB.open('goryim', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onerror = () => no(r.error); r.onsuccess = () => { const t = r.result.transaction('f', mode), q = fn(t.objectStore('f')); t.oncomplete = () => { ok(q.result); r.result.close(); }; t.onerror = () => no(t.error); }; });
let tune = null;
const tuneUi = (s) => { $('track').textContent = s ?? (tune ? `Трек: ${tune.slice(0, 26)} ✕` : 'Свой трек для эдитов'); };
async function useTrack(file) {
  tuneUi('Слушаю трек…');
  try { await setTrack(await file.arrayBuffer()); tune = file.name ?? 'мой'; tuneUi(); return true; } catch (e) { console.warn('трек', e); tune = null; await setTrack(null); tuneUi('Не открылся, выбери другой'); return false; }
}
$('track').onclick = async () => { if (!tune) { $('file').value = ''; $('file').click(); return; } tune = null; await setTrack(null); tuneUi(); idb('readwrite', (s) => s.delete('track')).catch(() => {}); };
$('file').onchange = async () => { const f = $('file').files[0]; if (f && await useTrack(f)) idb('readwrite', (s) => s.put(f, 'track')).catch(() => {}); };
idb('readonly', (s) => s.get('track')).then((f) => f && useTrack(f)).catch(() => {});
tuneUi();
// Свои мемные звуки: до восьми файлов, на телефонах появляются кнопками.
const MAXOWN = 8, ownUi = () => { $('own').textContent = app.own.length ? `Свои звуки: ${app.own.length} ✕` : 'Добавить свои мемные звуки'; push(); };
async function useOwn(files) {
  const list = []; for (const f of [...files].slice(0, MAXOWN)) if (f.size < 6e6) list.push({ name: cleanText(f.name.replace(/\.\w+$/, ''), 14) || 'звук', data: await f.arrayBuffer() });
  app.own = list.map((o) => o.name); await setOwn(list); ownUi(); return list;
}
$('own').onclick = () => { if (!app.own.length) { $('files').value = ''; $('files').click(); return; } useOwn([]); idb('readwrite', (s) => s.delete('own')).catch(() => {}); };
$('files').onchange = async () => { const l = await useOwn($('files').files); if (l.length) idb('readwrite', (s) => s.put(l.map((o) => new File([o.data], o.name + '.mp3')), 'own')).catch(() => {}); };
idb('readonly', (s) => s.get('own')).then((l) => l?.length && useOwn(l)).catch(() => {});
$('b-full').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : $('stage').parentElement.requestFullscreen?.(); };
// Партия бросается, люди и имена остаются: снова выбор игр.
$('b-menu').onclick = () => { hush(false); app.paused = false; app.game = null; app.match = null; app.scene = {}; app.team = null; save(); go('lobby', 0); };
$('b-new').onclick = () => { if (confirm('Начать новый вечер? Игроки, карточки и счёт сотрутся.')) { localStorage.removeItem(KEY); location.replace(location.pathname); } };
let hide = 0;
addEventListener('mousemove', () => { $('bar').classList.add('show'); clearTimeout(hide); hide = setTimeout(() => $('bar').classList.remove('show'), 2500); });
whenHeard((ok) => { $('loud').hidden = ok; }); addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
addEventListener('keydown', (e) => { if (e.code === 'Space' && e.target === document.body) { e.preventDefault(); if (app.phase === 'lobby' || app.phase === 'final') startMatch(); else $('b-pause').click(); } });
const awake = () => navigator.wakeLock?.request('screen').catch(() => {});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') awake(); }); awake();

let prev = performance.now();
function pump() { const now = performance.now(); let dt = Math.min(1500, now - prev) * speed; prev = now; for (; dt > 0; dt -= 50) tick(Math.min(50, dt)); }
setInterval(pump, 25); // и перед каждым кадром, чтобы движение не дёргалось
let f0 = performance.now();
// Слабый ноутбук: если картинка дёргается, рисуем в 720p.
let slow = 0, seen = 0;
function quality(ms) {
  if (document.hidden || ms > 400 || $('cv').width < W) { slow = seen = 0; return; }
  seen++; if (ms > 42) slow++;
  if (seen >= 150) { if (slow > 75) { $('cv').width = 1280; $('cv').height = 720; } slow = seen = 0; }
}
(function frame(now) {
  pump();
  quality(now - f0); const z = $('cv').width / W; ctx.setTransform(z, 0, 0, z, 0, 0);
  k.t += Math.min(0.1, Math.max(0, (now - f0) / 1000)); f0 = now;
  try { draw[app.phase](); memes.draw(); } catch (e) { console.error('кадр', app.phase, e); }
  if (app.paused) { k.rect(0, 0, W, H, 0, '#000a'); k.text('Пауза', W / 2, H / 2, 200, '#fff', { align: 'center', middle: 1, dela: 1 }); }
  requestAnimationFrame(frame);
})(performance.now());

Promise.all(['400 40px Dela', '500 40px Rubik', '800 40px Rubik'].map((f) => document.fonts.load(f, 'Аа')));
const net = await detectNet();
joinUrl = new URL((net.base ?? new URL('.', location.href).href) + '?r=' + app.room).href + (params.get('net') === 'peer' ? '&net=peer' : '');
makeQr(); lobbyUi(); if (app.phase === 'lobby') song('lobby'); ownUi();
createHost({ room: app.room, mode: net.mode, on });
// Страницу обновили посреди партии: прерванная игра начинается заново.
if (app.match?.order.some((g) => !MODULES[g])) app.match = null;
if (app.match) { app.match.ids = app.match.ids.filter((id) => app.players.some((p) => p.id === id)); if (isOver(app.match)) next(); else intro(); }
window.__app = app; // для проверки
