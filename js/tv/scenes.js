// Картинка каждой игры. s — память сцены между кадрами, P(id) — игрок.
import { W, H, TAU, ease, pop } from './kit.js';
import { strokes, INK } from '../draw.js';
import { play } from '../sound.js';

export const BG = { battle: ['#1C5FB8', '#0B2C6B'], impostor: ['#5A46C8', '#2A1F78'], kitchen: ['#B23A1E', '#5E1A12'], bomb: ['#123B66', '#0B1D3E'], grandpa: ['#5B3A8C', '#2B1B55'] };
const cx = W / 2;
const count = (k, g, y = 480) => {
  if (g.phase !== 'ready' || g.left > 3000) return;
  const n = Math.ceil(g.left / 1000), u = 1 - (g.left % 1000) / 1000;
  k.at(cx, y, 0.6 + pop(u * 3) * 0.6, 0, () => k.title(n, 0, 0, 320, '#FFC83D'));
};

// ---------- Битва ----------
const bx = (x) => cx + x * 640, by = (y) => 610 + y * 350;
const iceD = (R, dy) => { let d = ''; for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU, j = 1 + 0.018 * Math.sin(i * 5.3) + 0.012 * Math.sin(i * 11.1); d += `${i ? 'L' : 'M'}${bx(Math.cos(a) * R * j).toFixed(0)} ${(by(Math.sin(a) * R * j) + dy).toFixed(0)}`; } return d + 'Z'; };
function seaBg(k) {
  k.grad(0, 0, W, 210, '#1A1147', '#7A3E9C'); k.glow(1560, 70, 240, '#FFE9A8', 0.7); k.circ(1560, 70, 46, '#FFF3C4', 6);
  for (let i = 0; i < 50; i++) k.circ((i * 193) % W, (i * 47) % 130, 2, '#fff');
  k.house(40, 60, 330, 170, '#6B5B95', 0.5, 1); k.house(390, 100, 250, 130, '#8A5A83', 0.6, 2); k.house(1240, 90, 230, 140, '#6B5B95', 0.5, 3); k.house(1640, 50, 260, 180, '#7E6BA8', 0.6, 4);
  k.grad(0, 205, W, H - 205, '#2F8FF0', '#0B2C6B'); k.path('M0 205 H1920', null, INK, 7);
}
function battle(k, g, P, s) {
  const { ctx, b } = k;
  k.still('sea', seaBg);
  k.firework(820, 90, 0.13, 110); k.firework(1080, 70, 0.61, 120);
  for (let r = 0; r < 8; r++) for (let i = 0; i < 9; i++) k.path(`M${(i * 240 + (r % 2) * 120 + Math.sin(k.t + r) * 20 - 40).toFixed(0)} ${270 + r * 108} q22 -16 44 0 q22 16 44 0`, null, '#7CC4FF66', 6);
  // Зрители на льдинах болеют и подпрыгивают, когда кто-то падает.
  const cheer = g.lastOut && g.lastOut.t < 1600, hop = (i) => (cheer ? Math.abs(Math.sin(k.t * 11 + i)) * 40 : Math.abs(Math.sin(k.t * 2 + i)) * 5);
  for (const [x, y] of [[150, 420], [1770, 420], [150, 1015], [1770, 1015]]) { b.e(x, y + 12, 150, 38, '#8FCBF5', 7); b.e(x, y, 150, 36, '#F3FAFF', 7); }
  k.penguin(110, 415, 0.95, { bob: hop(0), up: cheer, sign: 'Топи!' }); k.penguin(215, 425, 0.7, { bob: hop(1), up: cheer, scarf: '#FF3B4E' });
  k.penguin(1700, 420, 0.75, { bob: hop(2), up: cheer, scarf: '#3DDC97' }); k.livegoose(1800, 400, 0.62, { bob: hop(3), knife: 1 });
  k.cat(170, 1005, 0.85); k.penguin(1710, 1010, 0.85, { bob: hop(5), up: cheer, sign: 'Ещё!' }); k.penguin(1830, 1015, 0.7, { bob: hop(4), up: cheer });
  if (g.R > 0.02) {
    k.path(iceD(g.R, 48), '#1F6FC4', INK, 8); k.path(iceD(g.R, 30), '#8FCBF5', null); k.path(iceD(g.R, 0), '#F3FAFF', INK, 7);
    k.at(cx, 610, g.R, 0, () => { b.e(-120, -90, 330, 130, '#fff', 0); k.path('M-300 -200 L-240 -90 L-330 30 M250 230 L190 120 L300 10 M60 -310 L20 -240 L90 -180', null, '#A9D8F7', 8); b.p('M-60 160 q40 -20 80 0 q30 20 -10 30 q-60 10 -70 -30Z', '#D3EDFC', 0); });
    if (g.phase === 'fight' && g.t > 6000 && Math.sin(k.t * 14) > 0.4) k.path(iceD(g.R, 0), null, '#FF3B4E', 6);
  }
  for (const { p, f } of g.players.map((p) => ({ p, f: g.f[p] })).sort((a, z) => a.f.y - z.f.y)) {
    const pl = P(p), x = bx(f.x), y = by(f.y);
    if (f.alive) {
      const sp = Math.hypot(f.vx, f.vy), hit = f.hit && f.hitAge < 700;
      if (f.shove > 0) { ctx.globalAlpha = f.shove / 260; k.path(`M${x + f.dx * 60} ${y - 50} l${f.dx * 90 - f.dy * 60} ${f.dy * 60 + f.dx * 40} M${x + f.dx * 60} ${y - 50} l${f.dx * 110} ${f.dy * 70} M${x + f.dx * 60} ${y - 50} l${f.dx * 90 + f.dy * 60} ${f.dy * 60 - f.dx * 40}`, null, '#FFC83D', 14); ctx.globalAlpha = 1; }
      k.path(`M${(x + f.dx * 84).toFixed(0)} ${(y + f.dy * 50).toFixed(0)} l${(-f.dy * 17 - f.dx * 28).toFixed(0)} ${(f.dx * 11 - f.dy * 17).toFixed(0)} l${(f.dy * 34).toFixed(0)} ${(-f.dx * 22).toFixed(0)}Z`, pl.color, INK, 4);
      if (sp > 0.7) for (let i = 1; i < 4; i++) k.circ(x - f.vx * 55 * i, y - f.vy * 30 * i, 12 - i * 3, '#fff');
      k.santa(pl, x, y, 215, { walk: sp > 0.12 ? k.t * 1.6 : 0, rot: hit ? Math.sin(f.hitAge / 40) * 0.25 : f.vx * 0.12, arms: f.shove > 0 || hit ? 1 : 0, dizzy: hit ? k.t : 0, squash: hit ? Math.sin(f.hitAge / 60) * 0.1 : 0 });
      k.name(pl, x, y + 36, 24, 190);
    } else {
      const yy = Math.min(H - 70, Math.max(330, y)), xx = Math.max(330, Math.min(W - 330, x));
      ctx.save(); ctx.beginPath(); ctx.rect(xx - 170, yy - 300, 340, 300); ctx.clip(); k.santa(pl, xx, yy + 76 + Math.sin(k.t * 3 + f.a) * 8, 190, { noShadow: 1, arms: 1 }); ctx.restore();
      b.e(xx, yy, 96, 20, null, 7, '#fff'); b.e(xx, yy, 66, 12, null, 5, '#BFE6FF'); k.name(pl, xx, yy + 38, 22, 180);
    }
  }
  for (const q of g.balls) { b.e(bx(q.x), by(q.y) + 8, 20, 9, '#0003', 0); k.circ(bx(q.x) - q.vx * 14, by(q.y) - 60 - q.vy * 9, 15, '#ffffff88'); b.c(bx(q.x), by(q.y) - 60, 24, '#fff', 6); }
  if (s.splash) { const u = (k.t - s.splash.t) / 0.7; if (u < 1) for (let i = 0; i < 14; i++) { const a = Math.PI + (i / 13) * Math.PI; b.c(s.splash.x + Math.cos(a) * u * 190, s.splash.y + Math.sin(a) * u * 210 + u * u * 230, 17 * (1 - u) + 2, '#BFE6FF', 5); } }
  for (let i = 0; i < g.rounds; i++) k.circ(60 + i * 46, 60, 16, i < g.round ? '#FFC83D' : '#ffffff44', 6);
  const lo = g.lastOut;
  if (lo && lo.t < 3000) k.bubble(lo.by ? P(lo.by).taunt : 'Я сам!', cx, 190, { tail: false, size: 58, w: 1100 });
  if (g.phase === 'over' && g.champ) { k.rays(bx(g.f[g.champ].x), by(g.f[g.champ].y) - 80, '#FFC83D', 14, 0.25); k.santa(P(g.champ), bx(g.f[g.champ].x), by(g.f[g.champ].y), 330, { arms: 1, bob: Math.sin(k.t * 9) * 30, cool: (3500 - g.left) / 700 }); }
  count(k, g, 560);
}
const onBattle = (e, s, P, x) => {
  if (e.k === 'throw' || e.k === 'push') play.throw(); if (e.k === 'fight') play.go();
  if (e.k === 'hit') { play.hit(); x.buzz(e.p, 60); }
  if (e.k === 'out') { const f = x.game.f[e.p]; s.splash = { t: x.t, x: bx(f.x * 0.86), y: by(f.y * 0.86) }; play.splash(); x.buzz(e.p, 300); x.stat(e.p, 'falls'); if (e.by) x.stat(e.by, 'kills'); x.meme('rip', e.p, { s: 0.62, y: 800, side: f.x > 0 ? -1 : 1, dur: 2.4 }); }
  if (e.k === 'roundover') play.score();
};

// ---------- Самозванец: доска детектива ----------
function corkBg(k) {
  k.grad(0, 0, W, H, '#3A2A6E', '#1E1546'); k.rect(24, 24, W - 48, H - 48, 20, '#8A5A2B', 10); k.rect(54, 54, W - 108, H - 108, 8, '#D9A566', 7);
  for (let i = 0; i < 900; i++) k.circ(60 + (i * 197.3) % (W - 120), 60 + (i * 91.7) % (H - 120), 1 + (i % 3), i % 2 ? '#B9824A' : '#E9BE86');
  k.rect(92, 78, 904, 904, 6, '#0004'); k.rect(76, 62, 904, 904, 6, '#fff', 8); k.rect(440, 40, 180, 44, 3, '#FFE27Acc', 0);
}
function impostor(k, g, P, s) {
  const { ctx, b } = k, x = 80, y = 66, z = 896;
  k.still('cork', corkBg);
  if (g.phase === 'reveal') { for (let i = 0; i < 4; i++) k.at(x + 190 + i * 175, y + 500, 0.62, Math.sin(k.t * 2 + i) * 0.05, () => k.phone(0, 0, 1, i === 2 ? '#FF3B4E' : '#3DDC97', () => k.text(i === 2 ? '?!' : 'слово', 0, 0, i === 2 ? 110 : 42, '#fff', { align: 'center', middle: 1, dela: 1 }))); k.title('Тс-с!', x + z / 2, y + 170, 130, '#FFC83D'); k.title('Смотри в телефон', x + z / 2, y + 790, 66); }
  strokes(ctx, g.strokes, x, y, z, 13, (q) => P(q.by).color);
  if (g.live) { strokes(ctx, [g.live], x, y, z, 15, (q) => P(q.by).color); k.at(x + (g.live.p.at(-2) / 1000) * z + 6, y + (g.live.p.at(-1) / 1000) * z + 96, 0.9, -0.3, () => k.fist(0, 0, 1)); }
  const who = g.phase === 'draw' ? g.turns[g.turn] : null, n = g.players.length, end = ['unmask', 'guess', 'end'].includes(g.phase);
  const total = { draw: 12000, talk: 45000, vote: 25000, guess: 15000 }[g.phase];
  if (end) {
    const pl = P(g.impostor), hid = g.phase === 'unmask' && g.left > 3300;
    k.rays(1440, 560, hid ? '#fff' : '#FF3B4E', 16, 0.3);
    if (hid) { k.at(1440, 520, 1 + Math.sin(k.t * 14) * 0.06, 0, () => k.title('?', 0, 0, 520, '#fff')); }
    else {
      const u = g.phase === 'unmask' ? pop((3300 - g.left) / 400) : 1;
      k.santa(pl, 1440, 900, 640 * Math.max(0.05, u), { arms: 1, bob: Math.sin(k.t * 7) * 16, cool: g.phase === 'end' && (!g.caught || g.guess === g.word) ? (6000 - g.left) / 600 : 0, dizzy: g.caught && g.phase === 'guess' ? k.t : 0 }); k.name(pl, 1440, 960, 52, 500);
      if (g.phase === 'guess') k.title('Попался! Но слово?', 1440, 150, 76, '#fff', { w: 680, lines: 2 });
      if (g.phase === 'end') { k.title(!g.caught ? 'Всех обманул!' : g.guess === g.word ? 'Выкрутился!' : 'Раскусили!', 1440, 140, 96, '#FFC83D', { w: 760 }); k.rect(x + 130, y + 740, z - 260, 130, 18, '#FFE27A', 7); k.text(g.word, x + z / 2, y + 805, 78, INK, { align: 'center', middle: 1, dela: 1, w: z - 320 }); }
    }
    if (total) k.timer(g.left, total); return;
  }
  // Подозреваемые на полароидах, между ними красная нить.
  const cols = n > 4 ? 3 : 2, cw = 800 / cols, pos = g.players.map((_, i) => [1070 + cw * (i % cols + 0.5), 330 + Math.floor(i / cols) * 360]);
  k.path(pos.map(([a, q], i) => `${i ? 'L' : 'M'}${a} ${q - 130}`).join(' '), null, '#D61F45', 6);
  g.players.forEach((p, i) => {
    const pl = P(p), me = p === who, [px, py] = pos[i], r = (i % 2 ? 0.05 : -0.05) + (me ? Math.sin(k.t * 9) * 0.03 : 0), w = Math.min(250, cw - 24);
    k.at(px, py, me ? 1.14 : 1, r, () => {
      if (me) k.glow(0, 0, 270, '#FFF3A0', 0.9);
      k.rect(-w / 2 + 8, -138, w, 300, 6, '#0004'); k.rect(-w / 2, -146, w, 300, 6, '#fff', 6); k.rect(-w / 2 + 14, -132, w - 28, 218, 3, pl.color, 5);
      ctx.save(); ctx.beginPath(); ctx.rect(-w / 2 + 16, -130, w - 32, 214); ctx.clip(); ctx.globalAlpha = g.online[p] ? 1 : 0.4; k.santa(pl, 0, 140, 250, { noShadow: 1, arms: me ? 1 : 0 }); ctx.restore();
      k.text(pl.name, 0, 122, 32, INK, { align: 'center', middle: 1, bold: 1, w: w - 24 }); b.c(0, -146, 13, '#FF3B4E', 5);
      if (me) k.at(w / 2 - 20, 60, 0.55, 0.5 + Math.sin(k.t * 8) * 0.2, () => { b.p('M-14 -110 H14 V50 L0 84 L-14 50Z', '#FFC83D', 7); b.p('M-14 50 L0 84 L14 50Z', '#F6E7CB', 6); });
      if (g.phase === 'vote' && g.votes[p]) k.at(20, -20, 1, -0.25, () => { b.r(-104, -34, 208, 68, 10, null, 9, '#D61F45'); k.text('решил', 0, 0, 46, '#D61F45', { align: 'center', middle: 1, dela: 1 }); });
      if (g.phase === 'talk' && Math.sin(k.t * 3 + i * 2.2) > 0.2) k.bubble(['Это он!', 'Не я!', 'Чего?!', 'Врёшь!', 'Ага, щас', 'Мутный'][(i + Math.floor(k.t / 2)) % 6], 0, -120, { size: 34 });
    });
  });
  const word = { reveal: '', draw: '', talk: 'Орите! Кто врёт?', vote: 'Жмите в телефоне' }[g.phase];
  if (word) k.title(word, 1440, 990, 76, '#FFC83D', { w: 780 });
  if (n < 5 && g.phase === 'draw') k.livegoose(1130, 985, 0.62, { hat: 1, lens: 1, bob: Math.sin(k.t * 3) * 6 });
  if (total) k.timer(g.left, total);
}
const onImpostor = (e, s, P, x) => {
  if (e.k === 'draw') play.line(); if (e.k === 'talk' || e.k === 'vote') play.intro(); if (e.k === 'unmask') play.reveal();
  if (e.k === 'end') { const g = x.game; play.score(); if (!g.caught) { x.stat(g.impostor, 'lies'); x.meme('wanted', g.impostor, { side: -1, y: 420, dur: 4.5, delay: 0.7 }); } else x.meme('rip', g.impostor, { side: -1, y: 420, dur: 3.5, delay: 0.7, text: 'Разведчик из него так себе' }); }
};

// ---------- Кухня ----------
function kitchenBg(k) {
  const { b } = k;
  k.grad(0, 0, W, 700, '#F2A65A', '#C8562B'); for (let r = 0; r < 6; r++) for (let i = 0; i < 17; i++) k.rect(i * 116 + 3, 130 + r * 86, 110, 80, 8, (i + r) % 2 ? '#F7B977' : '#EFA05A', 4);
  k.rect(0, 0, W, 134, 0, '#241A3F'); // дорога и такси
  for (const [x0, w] of [[40, 270], [830, 260], [1610, 270]]) { b.r(x0, 262, w, 20, 5, '#8A4B22', 6); [['#FF3B4E', 0], ['#5FAE2E', 1], ['#FFC83D', 2], ['#7A3E9C', 3]].forEach(([c, i]) => { b.r(x0 + 16 + i * 62, 196, 44, 64, 9, c, 6); b.r(x0 + 12 + i * 62, 184, 52, 16, 5, '#fff', 5); }); }
  k.grad(0, 660, W, 420, '#7A3A22', '#3F1710'); b.r(-10, 640, W + 20, 46, 6, '#F6E7CB', 8);
  for (let i = 0; i < 8; i++) { b.r(i * 242 + 10, 706, 222, 380, 10, i % 2 ? '#9C4A2B' : '#8A3F24', 7); b.r(i * 242 + 90, 730, 62, 14, 7, '#FFC83D', 5); }
}
function kitchen(k, g, P, s) {
  const { ctx, b } = k, two = g.teams.length > 1;
  k.still('kitchen', kitchenBg);
  // Такси с гостями едет к дому, это и есть таймер.
  const u = g.phase === 'play' ? 1 - g.left / 80000 : g.phase === 'over' ? 1 : 0, last = g.phase === 'play' && g.left < 15000;
  k.path('M60 112 H1860', null, '#6B5F8F', 12); k.path('M60 112 H1860', null, '#FFC83D', 3); k.house(1690, 24, 170, 90, last && Math.sin(k.t * 12) > 0 ? '#FF3B4E' : '#8E6CF5', 0.9, 5);
  k.taxi(260 + u * 1330, 98, 0.72); k.text(g.phase === 'over' ? 'Дзынь!' : `${Math.max(0, Math.ceil((g.phase === 'play' ? g.left : 80000) / 1000))}`, 60, 74, 54, last ? '#FF6B5E' : '#fff', { dela: 1 });
  const cr = (k.t * 210) % 5200; if (cr < W + 300) k.cat(W + 150 - cr, 626, 0.8, { run: 1 });
  g.teams.forEach((team, t) => {
    const x0 = two ? t * cx : 0, w = two ? cx : W, m = x0 + w / 2;
    k.goose(two ? m - 90 : m, 540, 0.95, Math.min(1.9, 0.35 + g.burnt[t] * 0.12));
    if (two) { const act = s.pop?.[t] ?? -9, z = 1 + Math.max(0, 0.3 - (k.t - act)) * 1.6; k.at(m + 300, 500, z, 0, () => k.title(g.team[t], 0, 0, 170, '#FFC83D')); }
    team.forEach((p, i) => {
      const x = x0 + (w / team.length) * (i + 0.5), pl = P(p), a = s.act?.[p], live = a && k.t - a.t < 1.3, yell = g.phase === 'play' && Math.sin(k.t * 5 + i * 2.6 + t) > 0;
      k.santa(pl, x, 968, 340, { arms: live ? 1 : yell ? 0.8 : 0.2, bob: g.phase === 'play' ? Math.sin(k.t * 9 + i) * 14 : 0, dizzy: live && a.bad ? k.t : 0, squash: yell ? 0.04 : 0, head: Math.sin(k.t * 7 + i) * 0.08 });
      if (yell && !live) k.path(`M${x + 105} 730 l52 -26 M${x + 110} 760 h60 M${x + 105} 790 l52 26 M${x - 105} 730 l-52 -26 M${x - 110} 760 h-60 M${x - 105} 790 l-52 26`, null, '#fff', 10);
      k.name(pl, x, 1015, 34, 280); if (!two) k.title(g.count[p], x + 140, 900, 96, '#FFC83D');
      if (live) k.at(x, 655, pop((k.t - a.t) / 0.25), 0, () => k.bubble(a.s, 0, 0, { size: 36, w: 380, bg: a.bad ? '#FF3B4E' : '#fff', c: a.bad ? '#fff' : INK }));
    });
  });
  if (two) { k.path(`M${cx} 140 V1080`, null, INK, 12); k.path(`M${cx} 140 V1080`, null, '#FFC83D', 4); }
  if (g.phase === 'over') { const [a, q] = g.team; k.rays(two ? (a === q ? cx : a > q ? cx / 2 : cx * 1.5) : cx, 600, '#FFC83D', 16, 0.35); k.at(cx, 470, pop((4500 - g.left) / 400), -0.04, () => k.title(two ? (a === q ? 'Ничья!' : a > q ? '← Спасли стол!' : 'Спасли стол! →') : 'Гости пришли!', 0, 0, 150, '#fff')); }
  count(k, g, 480);
}
const onKitchen = (e, s, P, x) => {
  s.act ??= {}; s.pop ??= {};
  if (e.k === 'ok') { s.act[e.p] = { t: x.t, s: e.text + '!' }; s.pop[e.team] = x.t; play.ok(); x.buzz(e.owner, 40); x.stat(e.owner, 'shout'); s.n = (s.n ?? 0) + 1; if (s.n % 9 === 0) x.meme('wow', e.owner, { y: 300, s: 0.95, dur: 1.9 }); }
  if (e.k === 'wrong') { s.act[e.p] = { t: x.t, s: 'не то!', bad: 1 }; play.bad(); x.buzz(e.p, 120); }
  if (e.k === 'burnt') { s.act[e.p] = { t: x.t, s: 'сгорело!', bad: 1 }; play.bad(); s.b = (s.b ?? 0) + 1; if (s.b % 5 === 1) x.meme('news', e.p, { dur: 3 }); }
  if (e.k === 'play') play.go(); if (e.k === 'over') play.score();
};

// ---------- Бомба: двор ----------
function yardBg(k) {
  const { b } = k;
  k.grad(0, 0, W, 760, '#141046', '#5B3A9C'); for (let i = 0; i < 90; i++) k.circ((i * 193) % W, (i * 71) % 420, 1 + (i % 3), '#fff'); k.glow(1700, 130, 260, '#FFE9A8', 0.6); k.circ(1700, 130, 62, '#FFF3C4', 7); k.circ(1722, 112, 12, '#E9D28F'); k.circ(1680, 150, 8, '#E9D28F');
  k.house(-30, 230, 470, 560, '#6F62A8', 0.5, 1); k.house(470, 330, 420, 460, '#A0628C', 0.55, 2); k.house(930, 280, 380, 510, '#5F6FB0', 0.5, 3); k.house(1350, 350, 600, 440, '#8E5BA6', 0.6, 4);
  b.p('M-20 800 Q300 730 700 780 T1400 770 T1940 790 V1100 H-20Z', '#F3FAFF', 8); b.p('M-20 900 Q500 850 960 900 T1940 890 V1100 H-20Z', '#D3E6FA', 0);
  for (const x of [250, 1650]) { b.p(`M${x} 800 V520 Q${x} 480 ${x + 50} 480`, null, 18); b.p(`M${x} 800 V520 Q${x} 480 ${x + 50} 480`, null, 8, '#7A7699'); k.glow(x + 56, 500, 210, '#FFE27A', 0.7); b.r(x + 26, 480, 60, 24, 8, '#FFE27A', 6); }
  b.p('M880 800 L960 560 L1040 800Z', '#17914F', 8); b.p('M905 720 L960 500 L1015 720Z', '#1FAE62', 8); b.p('M925 630 L960 450 L995 630Z', '#2CC574', 8); for (let i = 0; i < 9; i++) b.c(930 + (i * 41) % 70, 580 + i * 24, 9, ['#FF3B4E', '#FFC83D', '#58B7FF'][i % 3], 5);
}
function bomb(k, g, P, s) {
  const { ctx, b } = k, n = g.players.length, hot = g.phase === 'live';
  k.still('yard', yardBg); k.snow(70, 0.8);
  const nb = Math.floor(k.t / 3) % 3, nx = [92, 560, 1080][nb], ny = [320, 420, 370][nb]; k.at(nx + 40, ny + 34, 1, 0, () => { b.r(-40, -44, 80, 84, 6, '#FFE27A', 6); ctx.save(); ctx.beginPath(); ctx.rect(-36, -40, 72, 76); ctx.clip(); b.c(0, 8, 22, '#FFD0B0', 5); b.p('M-20 0 Q0 -26 20 0', '#8E6CF5', 5); k.circ(-8, 6, 3, INK); k.circ(8, 6, 3, INK); b.p('M-26 60 Q0 20 26 60', '#8E6CF5', 5); ctx.restore(); }); k.bubble(['Тише там!', 'Я полицию!', 'Дайте поспать!'][nb], nx + 40, ny - 40, { size: 30 });
  const at = (p) => { const i = g.players.indexOf(p); return [W * (i + 0.5) / n * 0.94 + W * 0.03, 960 + Math.sin(((i + 0.5) / n) * Math.PI) * 34]; };
  k.at(cx, 130, g.phase === 'topic' ? 1 + 0.12 * (1 - pop((5000 - g.left) / 400)) : 1, -0.012, () => {
    k.rect(-740, -86, 1500, 196, 18, '#0005'); k.rect(-755, -100, 1510, 196, 18, '#C98B4B', 9); k.path('M-735 -40 H735 M-735 40 H735', null, '#B0733A', 5); for (const a of [-725, 725]) for (const q of [-72, 68]) k.circ(a, q, 8, '#8F98AB', 4);
    k.title(g.topic.text, 0, -2, g.topic.text.length > 22 ? 70 : 92, '#fff', { w: 1400, lines: 2 });
  });
  for (const p of g.players) {
    const [x, y] = at(p), mine = g.holder === p, dead = g.phase === 'boom' && mine, pl = P(p);
    if (mine && hot) k.glow(x, y - 160, 330, '#FF5A2E', 0.75);
    ctx.globalAlpha = g.online[p] ? 1 : 0.4; ctx.save(); if (dead) ctx.filter = 'brightness(.35)';
    k.santa(pl, x + (mine && hot ? Math.sin(k.t * 45) * 6 : 0), y, 370, { arms: mine ? 1 : hot && s.fly ? 0.5 : 0.1, dizzy: dead ? k.t : 0, rot: dead ? 0.2 : 0, head: mine ? 0 : ((g.players.indexOf(g.holder) - g.players.indexOf(p)) * 0.05), bob: hot && !mine ? Math.sin(k.t * 5 + x) * 5 : 0 }); ctx.restore(); ctx.globalAlpha = 1;
    k.name(pl, x, y + 48, 36, W / n - 60);
    for (let i = 0; i < g.booms[p]; i++) k.mandarin(x + 125, y - 20 - i * 52, 22, { calm: 1 });
  }
  const [tx, hy] = at(g.holder), ty = hy - 480; s.x ??= tx; s.y ??= ty;
  if (s.fly) { const u = (k.t - s.fly.t) / 0.32; if (u >= 1) s.fly = null; else { s.x = s.fly.x + (tx - s.fly.x) * u; s.y = s.fly.y + (ty - s.fly.y) * u - Math.sin(u * Math.PI) * 170; } }
  if (!s.fly) { s.x = tx; s.y = ty; }
  if (g.phase === 'boom') {
    const u = 1 - g.left / 4000; if (u < 0.05) k.fill('#fff');
    k.at(tx, ty + 60, pop(u * 7), 0, () => { let d = ''; for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, r = i % 2 ? 190 : 340; d += `${i ? 'L' : 'M'}${(Math.cos(a) * r * 1.3).toFixed(0)} ${(Math.sin(a) * r * 0.8).toFixed(0)}`; } b.p(d + 'Z', '#FF9F1C', 12); k.at(0, 0, 0.72, 0.1, () => b.p(d + 'Z', '#FFE27A', 0)); k.title('Бабах!', 0, 0, 150, '#FF3B4E'); });
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, d = ease(u * 2) * 620; b.p(`M${(tx + Math.cos(a) * d).toFixed(0)} ${(ty + Math.sin(a) * d + u * u * 600).toFixed(0)} q26 -20 44 6 q-22 22 -44 -6Z`, '#FF9F1C', 5); }
  } else k.mandarin(s.x, s.y, 92 + (hot ? Math.abs(Math.sin(k.t * 8)) * 12 : 0), { rot: s.fly ? k.t * 12 : Math.sin(k.t * 5) * 0.14 });
  if (hot && g.last?.no.length) k.at(cx, 330, 1, -0.08, () => { b.r(-240, -50, 480, 100, 14, '#fff', 9, '#D61F45'); k.text(`Не считается ${g.last.no.length}`, 0, 0, 52, '#D61F45', { align: 'center', middle: 1, dela: 1, w: 440 }); });
  for (let i = 0; i < g.rounds; i++) k.mandarin(1850, 60 + i * 56, 20, { calm: 1 }), i >= g.round && k.circ(1850, 60 + i * 56, 23, '#141046bb');
}
const onBomb = (e, s, P, x) => {
  if (e.k === 'toss' || e.k === 'back') { s.fly = { t: x.t, x: s.x, y: s.y }; play.toss(); x.buzz(e.to, 150); if (e.k === 'back') play.bad(); }
  if (e.k === 'topic') { play.intro(); s.fly = null; } if (e.k === 'live') play.go();
  if (e.k === 'boom') { play.boom(); x.buzz(e.p, 600); x.stat(e.p, 'booms'); x.meme('fiasco', e.p, { delay: 1.3, dur: 2.5 }); }
};

// ---------- Дед ----------
function roomBg(k) {
  const { b } = k;
  k.grad(0, 0, W, 440, '#6B4BA8', '#4A3085'); for (let i = 0; i < 40; i++) for (let j = 0; j < 5; j++) b.p(`M${i * 50 + (j % 2) * 25} ${40 + j * 90} l9 14 l-9 14 l-9 -14Z`, '#7D5CBD', 0);
  // ковёр на стене
  b.r(940, 60, 400, 270, 6, '#A51C30', 9); b.r(964, 84, 352, 222, 4, null, 7, '#FFC83D'); b.p('M1140 100 L1250 195 L1140 290 L1030 195Z', '#1F3B73', 7, '#FFC83D'); b.p('M1140 145 L1192 195 L1140 245 L1088 195Z', '#FFC83D', 5); for (let i = 0; i < 20; i++) b.p(`M${950 + i * 20} 330 v22`, null, 6, '#FFC83D');
  b.r(140, 60, 330, 270, 10, '#0F1E55', 12, '#fff'); b.r(130, 50, 350, 290, 12, null, 6); k.house(200, 190, 210, 130, '#4F4590', 0.7, 6); k.path('M305 66 V326', null, '#fff', 12); b.r(110, 330, 390, 24, 6, '#fff', 6);
  b.r(560, 210, 270, 200, 14, '#5C3520', 9); b.r(584, 232, 180, 140, 18, '#142B4A', 7); b.c(796, 260, 12, '#FFC83D', 5); b.c(796, 300, 12, '#FFC83D', 5); b.p('M640 210 L590 130 M700 210 L760 120', null, 8); b.r(530, 408, 330, 24, 5, '#8A5A2B', 7);
  k.grad(0, 440, W, 640, '#A8623A', '#5E2E1E'); for (let r = 0; r < 10; r++) { k.path(`M0 ${440 + r * 66} H1920`, null, '#7A4128', 5); for (let i = 0; i < 8; i++) k.path(`M${i * 260 + (r % 2) * 130} ${440 + r * 66} v66`, null, '#7A4128', 5); } b.r(-10, 430, W + 20, 20, 0, '#F6E7CB', 6);
}
function grandpa(k, g, P, s) {
  const { ctx, b } = k, open = g.phase === 'awake', n = g.players.length;
  k.still('room', roomBg);
  for (let i = 0; i < 14; i++) k.circ(156 + (i * 53) % 300, 76 + ((i * 71 + k.t * 40) % 236), 5, '#fff');
  for (let i = 0; i < 26; i++) k.rect(592 + (i * 47) % 158, 240 + (i * 31 + Math.floor(k.t * 12) * 13) % 122, 14, 5, 0, ['#58B7FF', '#fff', '#FF6FB0'][i % 3]); k.lights(0);
  const x0 = 130, x1 = 1300, lane = 590 / n;
  g.players.forEach((_, i) => { const y = 486 + lane * (i + 0.8); k.rect(x0 - 50, y - 16, x1 - x0 + 130, 34, 17, i % 2 ? '#C2335A' : '#2E6FC0', 6); for (let q = 0; q < 13; q++) k.circ(x0 + q * 96, y + 1, 5, '#FFC83D'); });
  if (open) { k.glow(1665, 330, 900, '#FF3B4E', 0.55); ctx.globalAlpha = 0.3; ctx.fillStyle = '#FFE27A'; for (const e of [-52, 52]) { ctx.beginPath(); ctx.moveTo(1650 + e, 330); ctx.lineTo(-100, 480); ctx.lineTo(-100, 1300); ctx.fill(); } ctx.globalAlpha = 1; }
  k.grandpa(1690, 420, 1.15, open ? 1 : 0, g.phase === 'stir' ? 1 : 0);
  k.table(1510, 830, 1.2);
  g.players.forEach((p, i) => {
    const y = 486 + lane * (i + 0.8), pl = P(p), fin = g.finish.indexOf(p), x = x0 + (x1 - x0) * g.pos[p], sz = Math.min(250, lane * 1.4);
    s.last ??= {}; const moved = Math.abs((s.last[p] ?? 0) - g.pos[p]) > 1e-5, shame = s.shame?.[p] > k.t; s.last[p] = g.pos[p];
    if (open && !shame && fin < 0) k.at(x, y, 1, 0, () => { for (const q of [-1, 1]) b.p(`M${q * sz * 0.36} ${-sz * 0.7} q${q * 10} 14 0 22 q${-q * 10} -8 0 -22Z`, '#8FD3FF', 4); });
    k.santa(pl, x, y, sz, { walk: moved && fin < 0 ? k.t * 1.3 : 0, arms: fin >= 0 || shame ? 1 : moved ? 0.35 : 0, bob: fin >= 0 ? Math.sin(k.t * 8 + i) * 14 : 0, rot: moved ? 0.12 : open ? Math.sin(k.t * 40) * 0.012 : 0, dizzy: shame ? k.t : 0, squash: moved ? 0.05 * Math.sin(k.t * 12) : 0 });
    if (fin >= 0) k.title(fin + 1, x + sz * 0.62, y - sz * 0.4, 88, '#FFC83D');
    k.name(pl, Math.max(x, 130), y + 20, 22, 170);
  });
  if (open) k.at(1330, 330, pop(g.awakeFor / 250) * (1 + Math.sin(k.t * 30) * 0.02), -0.06, () => k.title('Кто тут?!', 0, 0, 130, '#FF3B4E'));
  if (g.phase === 'over') k.title('Дед встал!', 760, 400, 150, '#FFC83D'); if (g.phase === 'ready') k.title('Тс-с-с…', 760, 380, 130, '#fff');
  if (g.phase !== 'ready' && g.phase !== 'over') k.timer(85000 - g.t, 85000, 80, 100, 58);
  count(k, g, 640);
}
const onGrandpa = (e, s, P, x) => {
  if (e.k === 'sleep') play.snore(); if (e.k === 'stir') play.stir(); if (e.k === 'awake') play.wake();
  if (e.k === 'caught') { (s.shame ??= {})[e.p] = x.t + 1.8; play.bad(); x.buzz(e.p, 300); x.stat(e.p, 'caught'); if (x.t - (s.zoom ?? -20) > 9) { s.zoom = x.t; x.meme('zoom', e.p); } }
  if (e.k === 'finish') { play.ok(); x.buzz(e.p, 80); if (x.game.finish.length === 1) x.meme('hero', e.p, { s: 0.7, y: 760, side: -1, dur: 2.6 }); }
};

export const SCENES = { battle: [battle, onBattle], impostor: [impostor, onImpostor], kitchen: [kitchen, onKitchen], bomb: [bomb, onBomb], grandpa: [grandpa, onGrandpa] };

// ---------- Правила комиксом: три кадра, по одному слову ----------
const COMIC = {
  battle: ['Беги', 'Кидай', 'Топи'], impostor: ['Один не в теме', 'По линии', 'Кто врёт?'], kitchen: ['Ори своё', 'Жми чужое', 'Успей!'], bomb: ['Крикни слово', 'Кидай', 'Бабах'], grandpa: ['Держи: крадись', 'Отпусти: замри', 'Ешь'],
};
export function comic(k, id, ps, t0) {
  const { ctx, b } = k, A = ps[0], B = ps[1] ?? A, C = ps[2] ?? A, w = 560, h = 600;
  COMIC[id].forEach((cap, i) => {
    const u = pop((k.t - t0 - 0.35 - i * 0.55) / 0.35); if (u <= 0.02) return;
    k.at(cx + (i - 1) * 600, 640, u, [-0.02, 0.012, 0.025][i], () => {
      k.rect(-w / 2 + 14, -h / 2 + 16, w, h, 26, '#0006'); k.rect(-w / 2, -h / 2, w, h, 26, ['#FFE27A', '#8FD3FF', '#FF9FC4'][i], 11);
      ctx.save(); ctx.beginPath(); ctx.roundRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 20); ctx.clip(); for (let q = 0; q < 70; q++) k.circ(-w / 2 + (q % 10) * 60 + (Math.floor(q / 10) % 2) * 30, -h / 2 + Math.floor(q / 10) * 90, 9, '#ffffff66');
      FRAMES[id][i](k, A, B, C); ctx.restore();
      k.title(cap, 0, h / 2 - 62, 66, '#fff', { w: w - 50 });
    });
  });
}
const joy = (k, dx, btn) => { k.circ(0, 20, 56, '#ffffff44'); k.circ(dx * 34, 20, 30, '#fff', 6); if (btn) k.text(btn, 0, -80, 34, '#fff', { align: 'center', middle: 1, dela: 1, w: 160, lines: 2 }); };
const FRAMES = {
  battle: [
    (k, A) => { const d = Math.sin(k.t * 3); k.santa(A, 110 + d * 70, 170, 330, { walk: k.t * 1.5, rot: d * 0.1 }); k.phone(-160, 20, 0.95, '#2F8FF0', () => joy(k, d)); k.fist(-160 + d * 34, 130, 0.9); },
    (k, A, B) => { const u = (k.t * 1.1) % 1; k.santa(A, -150, 170, 320, { arms: u < 0.3 ? 1 : 0.2 }); k.santa(B, 160, 170, 320, { rot: u > 0.75 ? 0.3 : 0, dizzy: u > 0.75 ? k.t : 0 }); if (u < 0.78) k.circ(-90 + u * 300, 10 - Math.sin(u * 3) * 50, 30, '#fff', 7); },
    (k, A, B) => { k.rect(-300, 90, 600, 260, 0, '#2F8FF0'); k.santa(B, 0, 190 + Math.sin(k.t * 3) * 14, 340, { arms: 1, noShadow: 1 }); k.path('M-300 90 q50 -34 100 0 q50 34 100 0 q50 -34 100 0 q50 34 100 0 q50 -34 100 0 q50 34 100 0 V340 H-300Z', '#2F8FF0', INK, 9); },
  ],
  impostor: [
    (k) => { k.phone(-125, -30, 0.95, '#17B27A', () => k.text('лось', 0, 0, 58, '#fff', { align: 'center', middle: 1, dela: 1 })); k.phone(125, -10 + Math.sin(k.t * 14) * 5, 0.95, '#FF3B4E', () => k.text('???', 0, 0, 76, '#fff', { align: 'center', middle: 1, dela: 1 })); },
    (k, A) => { k.rect(-210, -250, 420, 400, 10, '#fff', 9); const u = (k.t * 0.6) % 1, n = 2 + Math.floor(u * 26); let d = ''; for (let i = 0; i < n; i++) { const a = i / 27; d += `${i ? 'L' : 'M'}${(-150 + a * 300).toFixed(0)} ${(-40 + Math.sin(a * 7) * 90).toFixed(0)}`; } k.path(d, null, A.color, 16); const a = (n - 1) / 27; k.fist(-150 + a * 300 + 6, -40 + Math.sin(a * 7) * 90 + 98, 1, -0.2); },
    (k, A, B, C) => { k.santa(A, -170, 190, 280, { arms: 1 }); k.santa(C, 170, 190, 280, { arms: 1 }); k.santa(B, 0, 170, 330, { rot: Math.sin(k.t * 20) * 0.03 }); k.title('?', -10, -210, 150, '#FF3B4E'); },
  ],
  kitchen: [
    (k, A) => { k.santa(A, 0, 200, 380, { arms: 1, bob: Math.sin(k.t * 10) * 16, squash: 0.05 }); k.bubble('Лови хомяка!', 0, -170, { size: 48 }); },
    (k) => { const d = Math.abs(Math.sin(k.t * 4)) * 26; k.phone(0, -40, 1.25, '#B23A1E', () => { k.rect(-74, -130, 148, 80, 12, '#fff', 6); k.rect(-74, -36, 148, 80, 12, '#3DDC97', 6); k.rect(-74, 58, 148, 80, 12, '#fff', 6); k.text('ловить хомяка', 0, 4, 28, INK, { align: 'center', middle: 1, bold: 1, w: 130, lines: 2 }); }); k.fist(60, 140 - d, 1, -0.2); },
    (k) => { k.goose(20, 50, 1.15, 1.3); },
  ],
  bomb: [
    (k, A) => { k.santa(A, 0, 200, 340, { arms: 1 }); k.mandarin(120, -60, 60, { rot: Math.sin(k.t * 6) * 0.2 }); k.bubble('Пробки!', -60, -170, { size: 56 }); },
    (k, A, B) => { const u = (k.t * 0.9) % 1; k.santa(A, -160, 190, 300, { arms: 0.6 }); k.santa(B, 160, 190, 300, { arms: 1 }); k.mandarin(-140 + u * 280, -90 - Math.sin(u * 3.14) * 110, 58, { rot: k.t * 9 }); },
    (k, A, B) => { let d = ''; for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, r = i % 2 ? 190 : 280 + Math.sin(k.t * 20) * 14; d += `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(0)} ${(Math.sin(a) * r - 40).toFixed(0)}`; } k.path(d + 'Z', '#FF9F1C', INK, 10); k.santa(B, 0, 170, 330, { arms: 1, dizzy: k.t }); },
  ],
  grandpa: [
    (k, A) => { k.santa(A, 100, 190, 330, { walk: k.t * 1.2, rot: 0.12, arms: 0.4 }); k.phone(-150, -10, 0.95, '#3DDC97', () => joy(k, 0)); k.fist(-150, 112, 0.9); },
    (k, A) => { k.at(100, -110, 0.78, 0, () => k.grandpa(0, 40, 1, 1)); k.santa(A, -150, 200, 280, { rot: Math.sin(k.t * 40) * 0.015 }); },
    (k, A) => { k.table(20, 60, 1.35); k.santa(A, -170, 200, 280, { arms: 1, bob: Math.sin(k.t * 8) * 14 }); },
  ],
};
