// Картинка каждой игры. s — память сцены между кадрами, P(id) — игрок.
import { W, H, TAU, ease, pop } from './kit.js';
import { strokes, INK } from '../draw.js';
import { play, beatLen, bgm, mute } from '../sound.js';
import { clamp } from '../util.js';
import { GOAL, RANKS, FARM, CHARGE, rankOf } from '../games/aura.js';
import { DRAW, HINT } from '../games/draw.js';
import { WAVES } from '../games/kitchen.js';
import { LIMIT, NIGHTS } from '../games/grandpa.js';
import { COOP_BG, COOP_SCENES, COOP_COMIC, COOP_FRAMES } from './coop.js';

export const BG = { ...COOP_BG, battle: ['#1C5FB8', '#0B2C6B'], draw: ['#5A46C8', '#2A1F78'], kitchen: ['#B23A1E', '#5E1A12'], bomb: ['#123B66', '#0B1D3E'], grandpa: ['#5B3A8C', '#2B1B55'], aura: ['#6A1FB0', '#1B0A3C'] };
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
      if (f.safe > 0) { ctx.globalAlpha = 0.6 + 0.3 * Math.sin(k.t * 20); b.e(x, y - 90, 100, 130, null, 9, '#8FFFD0'); ctx.globalAlpha = 1; }
      k.name(pl, x, y + 36, 24, 190); for (let i = 0; i < f.lives; i++) k.at(x - 18 + i * 36, y + 72, 0.5, 0, () => b.p('M0 26 C-50 -8 -26 -44 0 -18 C26 -44 50 -8 0 26Z', '#FF3B4E', 9));
    } else {
      const yy = Math.min(H - 70, Math.max(330, y)), xx = Math.max(330, Math.min(W - 330, x));
      ctx.save(); ctx.beginPath(); ctx.rect(xx - 170, yy - 300, 340, 300); ctx.clip(); k.santa(pl, xx, yy + 76 + Math.sin(k.t * 3 + f.a) * 8, 190, { noShadow: 1, arms: 1 }); ctx.restore();
      b.e(xx, yy, 96, 20, null, 7, '#fff'); b.e(xx, yy, 66, 12, null, 5, '#BFE6FF'); k.name(pl, xx, yy + 38, 22, 180);
    }
  }
  for (const q of g.balls) { b.e(bx(q.x), by(q.y) + 8, 20, 9, '#0003', 0); k.circ(bx(q.x) - q.vx * 14, by(q.y) - 60 - q.vy * 9, 15, '#ffffff88'); b.c(bx(q.x), by(q.y) - 60, 24 * q.big, '#fff', 6); }
  if (g.tw.wind && g.phase === 'fight') for (let i = 0; i < 60; i++) { const [wx, wy] = g.wind, x = ((i * 211 + k.t * 900 * wx) % W + W) % W, y = ((i * 137 + k.t * 900 * wy) % H + H) % H; k.path(`M${x.toFixed(0)} ${y.toFixed(0)} l${(-wx * 90).toFixed(0)} ${(-wy * 90).toFixed(0)}`, null, '#ffffffbb', 7); }
  if (s.splash) { const u = (k.t - s.splash.t) / 0.7; if (u < 1) for (let i = 0; i < 14; i++) { const a = Math.PI + (i / 13) * Math.PI; b.c(s.splash.x + Math.cos(a) * u * 190, s.splash.y + Math.sin(a) * u * 210 + u * u * 230, 17 * (1 - u) + 2, '#BFE6FF', 5); } }
  for (let i = 0; i < g.rounds; i++) k.circ(60 + i * 46, 60, 16, i < g.round ? '#FFC83D' : '#ffffff44', 6);
  const lo = g.lastOut;
  if (lo && lo.t < 3000) k.bubble(lo.by ? P(lo.by).taunt : 'Я сам!', cx, 190, { tail: false, size: 58, w: 1100 });
  if (g.phase === 'over' && g.champ) { k.rays(bx(g.f[g.champ].x), by(g.f[g.champ].y) - 80, '#FFC83D', 14, 0.25); k.santa(P(g.champ), bx(g.f[g.champ].x), by(g.f[g.champ].y), 330, { arms: 1, bob: Math.sin(k.t * 9) * 30, cool: (4500 - g.left) / 700 }); }
  if (g.phase === 'ready') { k.title(`Раунд ${g.round}`, cx, 270, 84, '#fff'); k.at(cx, 390, pop((4000 - g.left) / 350), -0.03, () => k.title(g.tw.name, 0, 0, 140, '#FFC83D', { w: 1700 })); }
  count(k, g, 660);
}
const onBattle = (e, s, P, x) => {
  if (e.k === 'throw' || e.k === 'push') play.throw(); if (e.k === 'fight') { play.go(); if (x.game.round === 5) bgm('battle', { vol: 0.42, rate: 1.15 }); } if (e.k === 'back') play.toss();
  if (e.k === 'hit') { play.hit(); x.buzz(e.p, 60); }
  if (e.k === 'out') { const f = x.game.f[e.p]; s.splash = { t: x.t, x: bx(f.x * 0.86), y: by(f.y * 0.86) }; play.splash(); x.buzz(e.p, 300); x.stat(e.p, 'falls'); if (e.by) x.stat(e.by, 'kills'); if (e.last) x.meme('rip', e.p, { s: 0.62, y: 800, side: f.x > 0 ? -1 : 1, dur: 2.4 }); }
  if (e.k === 'roundover') play.score();
};

// ---------- Рисование: мольберт ----------
export const PAPER = [56, 60, 1260, 840]; // лист 3:2, как на телефоне
function studioBg(k) {
  const { b } = k, [x, y, w, h] = PAPER;
  k.grad(0, 0, W, H, '#5A46C8', '#2A1F78'); for (let i = 0; i < 26; i++) for (let j = 0; j < 14; j++) k.circ(i * 78 + (j % 2) * 39, j * 80 + 20, 9, '#6B57D8');
  b.p('M200 880 L120 1090 M1170 880 L1250 1090 M686 880 V1090', null, 44); b.p('M200 880 L120 1090 M1170 880 L1250 1090 M686 880 V1090', null, 26, '#A5632A');
  k.rect(x - 14, y - 6, w + 44, h + 44, 14, '#0004'); k.rect(x - 24, y - 24, w + 48, h + 48, 14, '#A5632A', 10); k.rect(x, y, w, h, 6, '#fff', 8);
}
const pencil = (k, x, y, s, r) => k.at(x, y, s, r, () => { k.b.p('M-16 -34 L0 0 L16 -34Z', '#F6E7CB', 7); k.b.p('M-16 -34 V-150 H16 V-34Z', '#FFC83D', 7); k.b.p('M-16 -150 V-176 H16 V-150Z', '#FF6FB0', 7); });
function drawing(k, g, P, s) {
  const [x, y, w, h] = PAPER, mx = x + w / 2, who = g.turn >= 0 ? g.turns[g.turn] : null, rx = 1610;
  k.still('studio', studioBg);
  if (g.phase === 'ready') {
    k.santa(P(g.players[0]), mx - 330, y + 760, 470, { arms: 1 }); pencil(k, mx - 150, y + 420 + Math.sin(k.t * 5) * 20, 1.3, 0.6);
    k.at(mx + 230, y + 450, 1, 0, () => { for (let i = 0; i < 3; i++) k.santa(P(g.players[(i + 1) % g.players.length]), -170 + i * 190, 300, 270, { arms: Math.sin(k.t * 6 + i * 2) > 0 ? 1 : 0.2 }); k.title('?', 20 + Math.sin(k.t * 3) * 14, -80, 170, '#FF3B4E'); });
    k.title('Один рисует, все угадывают', mx, y + 100, 84, '#FFC83D', { w: 1180 }); count(k, g, 480); return;
  }
  const pl = P(who);
  if (g.phase === 'choose') {
    k.santa(pl, mx, y + 800, 560, { head: Math.sin(k.t * 3) * 0.15, arms: 0.3 }); k.title(`${pl.name} выбирает слово`, mx, y + 110, 84, '#FFC83D', { w: 1180 }); k.bubble('Хм-м…', mx + 250, y + 270, { size: 60 });
  } else {
    strokes(k.ctx, g.strokes, x, y, w, 15, null, h); if (g.live) { strokes(k.ctx, [g.live], x, y, w, 15, null, h); pencil(k, x + g.live.p.at(-2) / 1000 * w, y + g.live.p.at(-1) / 1000 * h, 1, 0.5); }
    if (g.phase === 'draw' && !g.strokes.length && !g.live) k.text('Сейчас будет шедевр…', mx, y + h / 2, 60, '#B9B4D0', { align: 'center', middle: 1, dela: 1 });
  }
  // Внизу слово: пока рисуют, видно только сколько букв.
  if (g.phase === 'draw') k.title([...g.word].map((c) => (c === ' ' ? '  ' : '_')).join(' '), mx, 960, 76, '#fff', { w: 1200 });
  if (g.phase === 'show') k.at(mx, 965, pop((SHOWN - g.left) / 400), -0.015, () => { k.rect(-560, -66, 1120, 136, 22, '#FFC83D', 10); k.text(g.word, 0, 0, 92, INK, { align: 'center', middle: 1, dela: 1, w: 1040 }); });
  // Справа художник и угадывающие.
  k.glow(rx, 250, 330, '#FFF3A0', 0.5); k.santa(pl, rx - 90, 350, 270, { arms: g.phase === 'show' && g.got.length ? 1 : 0.4, bob: g.live ? Math.sin(k.t * 12) * 8 : 0, head: g.phase === 'show' && !g.got.length ? 0.2 : 0 }); pencil(k, rx + 50, 260, 0.9, 0.5 + Math.sin(k.t * 9) * 0.2); k.name(pl, rx - 90, 392, 36, 330);
  if (g.phase === 'show' && g.gain[who]) k.title(`+${g.gain[who]}`, rx + 170, 300, 90, '#FFC83D');
  const rest = g.players.filter((p) => p !== who), rh = Math.min(170, 570 / rest.length);
  rest.forEach((p, i) => {
    const yy = 450 + rh * (i + 1), n = g.got.indexOf(p), q = P(p), miss = g.miss?.p === p && g.miss.t < 2600;
    k.rect(rx - 260, yy - rh + 12, 540, rh - 14, 20, n >= 0 ? '#17B27A' : '#1C123066', 6); k.ctx.globalAlpha = g.online[p] ? 1 : 0.4;
    k.ctx.save(); k.ctx.beginPath(); k.ctx.rect(rx - 256, yy - rh - 30, 170, rh + 26); k.ctx.clip(); k.santa(q, rx - 180, yy + rh * 0.35, rh * 1.35, { noShadow: 1, arms: n >= 0 ? 1 : 0, bob: n >= 0 ? Math.sin(k.t * 9 + i) * 8 : 0, dizzy: miss ? k.t : 0 }); k.ctx.restore();
    k.text(q.name, rx - 80, yy - rh / 2, 36, '#fff', { middle: 1, bold: 1, w: 250, lines: 2 }); k.ctx.globalAlpha = 1;
    if (n >= 0) k.title(g.phase === 'show' ? `+${g.gain[p]}` : n + 1, rx + 220, yy - rh / 2, 70, '#FFC83D');
    if (miss) k.bubble(g.miss.word + '?', rx + 40, yy - rh * 0.55, { size: 38, bg: '#FF3B4E', c: '#fff' });
  });
  if (g.phase === 'draw') { k.timer(g.left, DRAW, 1240, 130, 62); if (g.opts.length && g.left > DRAW - HINT - 4000) k.at(mx, 500, pop((DRAW - HINT - g.left) / 300), -0.03, () => k.title('Жмите в телефонах!', 0, 0, 120, '#3DDC97', { w: 1200 })); }
  if (g.phase === 'show' && !g.got.length) k.at(mx, 480, pop((SHOWN - 700 - g.left) / 300), -0.12, () => { k.b.r(-470, -90, 940, 180, 20, '#ffffffdd', 14, '#D61F45'); k.text('Никто не понял', 0, 0, 100, '#D61F45', { align: 'center', middle: 1, dela: 1 }); });
}
const SHOWN = 7500;
const onDrawing = (e, s, P, x) => {
  const g = x.game;
  if (e.k === 'choose') play.intro(); if (e.k === 'draw') { play.go(); x.buzz(g.turns[g.turn], 200); } if (e.k === 'opts') { play.rank(); for (const p of g.players) x.buzz(p, 80); }
  if (e.k === 'right') { play.right(); x.stat(e.p, 'eye'); } if (e.k === 'wrong') { play.wrong(); x.buzz(e.p, 150); }
  if (e.k === 'show') { if (g.got.length) { play.laugh(); x.stat(g.turns[g.turn], 'art'); } else play.sad(); }
};

// ---------- Кухня: еда с неба ----------
function kitchenBg(k) {
  const { b } = k;
  k.grad(0, 0, W, 900, '#F2A65A', '#C8562B'); for (let r = 0; r < 8; r++) for (let i = 0; i < 17; i++) k.rect(i * 116 + 3, 150 + r * 86, 110, 80, 8, (i + r) % 2 ? '#F7B977' : '#EFA05A', 4);
  k.rect(0, 0, W, 150, 0, '#241A3F'); k.path('M0 150 H1920', null, INK, 9);
  for (const [x0, w] of [[60, 270], [1590, 270]]) { b.r(x0, 442, w, 20, 5, '#8A4B22', 6); [['#FF3B4E', 0], ['#5FAE2E', 1], ['#FFC83D', 2], ['#7A3E9C', 3]].forEach(([c, i]) => { b.r(x0 + 16 + i * 62, 376, 44, 64, 9, c, 6); b.r(x0 + 12 + i * 62, 364, 52, 16, 5, '#fff', 5); }); }
  b.r(760, 260, 400, 300, 12, '#0F1E55', 12, '#fff'); b.r(750, 250, 420, 320, 14, null, 6); for (let i = 0; i < 26; i++) k.circ(780 + (i * 83) % 360, 280 + (i * 47) % 260, 5, '#fff'); k.path('M960 266 V554', null, '#fff', 12);
  k.grad(0, 860, W, 220, '#9C4A2B', '#5E1A12'); k.path('M0 860 H1920', null, INK, 9); for (let i = 0; i < 12; i++) k.path(`M${i * 175} 866 L${i * 175 - 90} 1080`, null, '#7A3420', 6);
}
const FOOD = {
  egg: (b) => { b.e(0, 0, 34, 44, '#FFF8E7', 7); b.e(-10, -14, 8, 12, '#fff', 0); }, sausage: (b) => { b.r(-52, -24, 104, 48, 24, '#FF8FA3', 7); b.p('M-20 -20 L-30 18 M4 -22 L-6 20 M28 -20 L18 20', null, 5, '#D95F78'); },
  pea: (b) => { for (const [x, y] of [[-24, 10], [24, 10], [0, -22]]) { b.c(x, y, 24, '#7BC043', 7); b.c(x - 7, y - 8, 6, '#C9F29B', 0); } }, carrot: (b) => { b.p('M-26 -34 H26 L0 58Z', '#FF8A3D', 7); b.p('M0 -34 L-18 -66 M0 -34 V-72 M0 -34 L18 -66', null, 10, '#3FA34D'); b.p('M-14 -8 H4 M-2 14 H10', null, 5, '#D9641E'); },
  cucumber: (b) => { b.p('M-54 14 Q0 -46 54 14 Q40 40 0 22 Q-40 40 -54 14Z', '#4FAE4A', 7); for (const x of [-26, 0, 26]) b.c(x, 2, 4, '#D9F2B4', 0); }, sock: (b) => { b.p('M-22 -56 H22 V6 L52 30 Q52 56 22 56 L-22 30Z', '#58B7FF', 7); b.p('M-22 -38 H22 M-22 -20 H22', null, 8, '#fff'); b.c(34, 40, 8, '#FFD0B0', 5); b.p('M-46 -66 q10 -14 0 -28 M46 -60 q10 -14 0 -28', null, 6, '#9BE15D'); },
  gold: (b) => { b.r(-46, -26, 92, 62, 10, '#FFC83D', 8); b.e(0, -26, 46, 16, '#FF3B2E', 7); for (const [x, y] of [[-22, -28], [0, -24], [22, -29], [-8, -33]]) b.c(x, y, 5, '#FF9F6B', 0); b.p('M-30 14 H30', null, 7, '#B77900'); },
  pipe: (b) => { b.r(-92, -20, 184, 40, 8, '#A9B4C4', 8); b.r(-92, -20, 30, 40, 6, '#7F8A9C', 7); b.r(62, -20, 30, 40, 6, '#7F8A9C', 7); b.p('M-54 -7 H54', null, 6, '#E8EEF8'); },
  magnet: (b) => { b.p('M-40 40 V-10 A40 40 0 0 1 40 -10 V40 H14 V-8 A14 14 0 0 0 -14 -8 V40Z', '#FF3B4E', 7); b.r(-40, 26, 26, 20, 2, '#fff', 6); b.r(14, 26, 26, 20, 2, '#fff', 6); }, bowl: (b) => { b.p('M-54 -16 H54 Q48 40 0 40 Q-48 40 -54 -16Z', '#CFE9FF', 7); b.p('M0 -34 V-70 M-20 -54 L0 -74 L20 -54', null, 10, '#17B27A'); },
};
const food = (k, kind, x, y, s, r) => k.at(x, y, s, r, () => (kind === 'mandarin' ? k.mandarin(0, 6, 38, { calm: 1 }) : FOOD[kind](k.b)));
const kx = (x) => 110 + x * 1700, ky = (y) => 130 + y * 740;
function basin(k, x, y, w, c, n) { // таз с оливье: чем больше поймал, тем выше горка
  const { b } = k, h = Math.min(70, 8 + n * 1.2); b.p(`M${-w + x} ${y} Q${x} ${y - h * 2} ${x + w} ${y}Z`, '#FFF3D1', 7);
  for (let i = 0; i < Math.min(12, n); i++) k.rect(x - w * 0.6 + ((i * 37) % 100) / 100 * w * 1.2, y - 8 - ((i * 23) % 10) / 10 * h * 0.6, 13, 13, 3, ['#FF8A3D', '#5FAE2E', '#FF9FB5'][i % 3]);
  b.p(`M${x - w - 10} ${y - 6} H${x + w + 10} L${x + w - 22} ${y + 66} H${x - w + 22}Z`, c, 9); b.p(`M${x - w + 14} ${y + 16} H${x + w - 14}`, null, 8, '#ffffff77');
}
function kitchen(k, g, P, s) {
  const { ctx } = k, w = WAVES[g.wave], n = g.players.length, best = Math.max(...g.players.map((p) => g.f[p].score));
  const shake = s.shake > k.t ? Math.sin(k.t * 90) * 10 : 0; ctx.save(); ctx.translate(shake, shake * 0.6); k.still('kitchen2', kitchenBg);
  if (g.wave === 3) k.goose(960, 330, 0.8, 0.5); else k.cat(960, 556, 0.8, { fish: false });
  for (const it of g.items) { const x = kx(it.x), y = ky(it.y); if (it.k === 'gold' || it.k === 'magnet' || it.k === 'bowl') k.glow(x, y, 120, it.k === 'gold' ? '#FFE27A' : '#8FFFD0', 0.9); if (it.k === 'pipe') { ctx.globalAlpha = 0.25; k.b.e(x, 985, 80, 16, '#FF0000', 0); ctx.globalAlpha = 1; } food(k, it.k, x, y, 1.12, it.r * g.t / 1000); }
  for (const p of [...g.players].sort((a, b) => g.f[a].score - g.f[b].score)) {
    const f = g.f[p], pl = P(p), x = kx(f.x), run = Math.abs(f.v) > 0.05, wd = f.big ? 165 : 92;
    if (f.mag) { ctx.globalAlpha = 0.35 + 0.2 * Math.sin(k.t * 12); k.b.e(x, 730, 330, 170, null, 9, '#FF3B4E'); ctx.globalAlpha = 1; }
    ctx.globalAlpha = g.online[p] ? 1 : 0.4; k.santa(pl, x, 1000, 260, { arms: f.stun ? 0.3 : 1, walk: run ? k.t * 1.8 : 0, rot: f.stun ? 0.12 : clamp(f.v * 0.1, -0.14, 0.14), dizzy: f.stun ? k.t : 0, squash: f.stun ? 0.15 : 0 });
    basin(k, x, f.stun ? 780 : 738, wd, pl.color, f.score); ctx.globalAlpha = 1; k.name(pl, x, 1040, 26, 200);
  }
  s.fl = (s.fl ?? []).filter((f) => k.t - f.t < 0.9); for (const f of s.fl) { const u = (k.t - f.t) / 0.9; ctx.globalAlpha = 1 - u * u; k.title(f.s, kx(f.x), 640 - u * 110, 64, f.c); ctx.globalAlpha = 1; }
  ctx.restore();
  // Счёт всегда наверху.
  g.players.forEach((p, i) => { const x = (W - 170) * (i + 0.5) / n, v = g.f[p].score; k.santa(P(p), x - 70, 138, 118, { noShadow: 1, arms: v === best && v ? 1 : 0 }); k.title(v, x + 40, 78, 84, v === best && v ? '#FFC83D' : '#fff'); if (v === best && v) k.crown(x - 70, 30, 0.34); });
  if (g.phase === 'play') { k.timer(g.left, 50000, 1845, 76, 60); const u = 50000 - g.left; if (u < 2200) k.at(cx, 420, pop(u / 300), -0.03, () => k.title(w.name, 0, 0, 140, '#fff', { w: 1700 })); }
  if (g.phase === 'break') { const l = g.players.filter((p) => g.f[p].score === best)[0]; k.rays(cx, 560, '#FFC83D', 18, 0.3); k.santa(P(l), cx, 900, 520, { arms: 1, bob: Math.abs(Math.sin(k.t * 7)) * 24, cool: 1 }); k.title(`Впереди ${P(l).name}`, cx, 270, 110, '#FFC83D', { w: 1600 }); k.title(`Дальше: ${WAVES[g.wave + 1].name}`, cx, 1000, 80, '#fff', { w: 1700 }); }
  if (g.phase === 'over') { k.rays(cx, 500, '#FFC83D', 18, 0.35); k.confetti(70); k.title('Гости, к столу!', cx, 420, 170, '#FFC83D'); }
  if (g.phase === 'ready') { food(k, 'egg', cx - 620, 420, 2.2, k.t); food(k, 'carrot', cx - 430, 380, 2.2, -k.t); k.title('Лови', cx - 520, 580, 90, '#3DDC97'); food(k, 'pipe', cx + 410, 400, 1.7, k.t); food(k, 'sock', cx + 640, 400, 1.9, -k.t * 0.6); k.title('Беги', cx + 520, 580, 90, '#FF3B4E'); }
  count(k, g, 640);
}
const onKitchen = (e, s, P, x) => {
  s.fl ??= [];
  if (e.k === 'play') { play.go(); if (x.game.wave === 4) bgm('kitchen', { vol: 0.42, rate: 1.15 }); }
  if (e.k === 'take') {
    const t = { magnet: 'Магнит!', bowl: 'Тазище!' }[e.it]; s.fl.push({ t: x.t, x: e.x, s: t ?? (e.d > 0 ? `+${e.d}` : e.it === 'pipe' ? 'Дзынь!' : 'Фу!'), c: t ? '#8FFFD0' : e.d > 0 ? '#3DDC97' : '#FF3B4E' });
    if (t) play.power(); else if (e.it === 'pipe') { play.pipe(); s.shake = x.t + 0.35; x.buzz(e.p, 400); x.stat(e.p, 'pipe'); } else if (e.it === 'sock') { play.sock(); x.buzz(e.p, 150); } else if (e.it === 'gold') { play.gold(); x.stat(e.p, 'gold'); if (x.t - (s.w ?? -20) > 14) { s.w = x.t; x.meme('wow', e.p, { y: 330, s: 0.95, dur: 1.9 }); } } else { play.catch(); x.buzz(e.p, 15); }
  }
  if (e.k === 'floor' && e.it === 'pipe') play.pipe(); if (e.k === 'break') play.score(); if (e.k === 'over') play.win();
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
  k.at(cx, 130, g.phase === 'topic' ? 1 + 0.12 * (1 - pop((6500 - g.left) / 400)) : 1, -0.012, () => {
    k.rect(-740, -86, 1500, 196, 18, '#0005'); k.rect(-755, -100, 1510, 196, 18, '#C98B4B', 9); k.path('M-735 -40 H735 M-735 40 H735', null, '#B0733A', 5); for (const a of [-725, 725]) for (const q of [-72, 68]) k.circ(a, q, 8, '#8F98AB', 4);
    if (g.rich > 1) k.at(690, -90, 1, 0.12, () => { b.r(-110, -48, 220, 96, 16, '#FF3B4E', 8); k.text('×2', 0, 0, 72, '#fff', { align: 'center', middle: 1, dela: 1 }); }); k.title(g.topic.text, 0, -2, g.topic.text.length > 22 ? 70 : 92, '#fff', { w: 1400, lines: 2 });
  });
  for (const p of g.players) {
    const [x, y] = at(p), mine = g.holder === p, dead = g.phase === 'boom' && mine, pl = P(p);
    if (mine && hot) k.glow(x, y - 160, 330, '#FF5A2E', 0.75);
    ctx.globalAlpha = g.online[p] ? 1 : 0.4; ctx.save(); if (dead) ctx.filter = 'brightness(.35)';
    k.santa(pl, x + (mine && hot ? Math.sin(k.t * 45) * 6 : 0), y, 370, { arms: mine ? 1 : hot && s.fly ? 0.5 : 0.1, dizzy: dead ? k.t : 0, rot: dead ? 0.2 : 0, head: mine ? 0 : ((g.players.indexOf(g.holder) - g.players.indexOf(p)) * 0.05), bob: hot && !mine ? Math.sin(k.t * 5 + x) * 5 : 0 }); ctx.restore(); ctx.globalAlpha = 1;
    k.name(pl, x, y + 48, 36, W / n - 60);
    for (let i = 0; i < g.booms[p]; i++) k.mandarin(x + 125 + Math.floor(i / 6) * 46, y - 20 - (i % 6) * 48, 20, { calm: 1 });
  }
  const [tx, hy] = at(g.holder), ty = hy - 480; s.x ??= tx; s.y ??= ty;
  if (s.fly) { const u = (k.t - s.fly.t) / 0.32; if (u >= 1) s.fly = null; else { s.x = s.fly.x + (tx - s.fly.x) * u; s.y = s.fly.y + (ty - s.fly.y) * u - Math.sin(u * Math.PI) * 170; } }
  if (!s.fly) { s.x = tx; s.y = ty; }
  if (g.phase === 'boom') {
    const u = 1 - g.left / 4500; if (u < 0.05) k.fill('#fff');
    k.at(tx, ty + 60, pop(u * 7), 0, () => { let d = ''; for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, r = i % 2 ? 190 : 340; d += `${i ? 'L' : 'M'}${(Math.cos(a) * r * 1.3).toFixed(0)} ${(Math.sin(a) * r * 0.8).toFixed(0)}`; } b.p(d + 'Z', '#FF9F1C', 12); k.at(0, 0, 0.72, 0.1, () => b.p(d + 'Z', '#FFE27A', 0)); k.title('Бабах!', 0, 0, 150, '#FF3B4E'); });
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, d = ease(u * 2) * 620; b.p(`M${(tx + Math.cos(a) * d).toFixed(0)} ${(ty + Math.sin(a) * d + u * u * 600).toFixed(0)} q26 -20 44 6 q-22 22 -44 -6Z`, '#FF9F1C', 5); }
  } else k.mandarin(s.x, s.y, 92 + (hot ? Math.abs(Math.sin(k.t * 8)) * 12 : 0), { rot: s.fly ? k.t * 12 : Math.sin(k.t * 5) * 0.14 });
  if (hot && g.last?.no.length) k.at(cx, 330, 1, -0.08, () => { b.r(-240, -50, 480, 100, 14, '#fff', 9, '#D61F45'); k.text(`Не считается ${g.last.no.length}`, 0, 0, 52, '#D61F45', { align: 'center', middle: 1, dela: 1, w: 440 }); });
  for (let i = 0; i < g.rounds; i++) k.mandarin(1860, 60 + i * 50, 17, { calm: 1 }), i >= g.round && k.circ(1860, 60 + i * 50, 20, '#141046bb');
}
const onBomb = (e, s, P, x) => {
  if (e.k === 'toss' || e.k === 'back') { s.fly = { t: x.t, x: s.x, y: s.y }; play.toss(); x.buzz(e.to, 150); if (e.k === 'back') play.bad(); }
  if (e.k === 'topic') { play.intro(); s.fly = null; } if (e.k === 'live') { play.go(); bgm('bomb', { vol: 0.5, restart: true, rate: 1.1 }); }
  if (e.k === 'boom') { mute(true); play.boom(); x.buzz(e.p, 600); x.stat(e.p, 'booms'); x.meme('fiasco', e.p, { delay: 1.3, dur: 2.5 }); }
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
    k.name(pl, Math.max(x, 130), y + 20, 22, 170); if (g.night) k.title(g.sum[p], 40, y - 20, 50, '#FFC83D');
  });
  if (open) k.at(1330, 330, pop(g.awakeFor / 250) * (1 + Math.sin(k.t * 30) * 0.02), -0.06, () => k.title('Кто тут?!', 0, 0, 130, '#FF3B4E'));
  if (g.phase === 'over') k.title('Дед встал!', 760, 400, 150, '#FFC83D'); if (g.phase === 'ready') k.title(NIGHTS[g.night].name, 760, 380, 130, '#fff'); for (let i = 0; i < NIGHTS.length; i++) k.circ(560 + i * 44, 180, 14, i <= g.night ? '#FFC83D' : '#ffffff44', 6);
  if (g.phase !== 'ready' && g.phase !== 'over') k.timer(LIMIT - g.t, LIMIT, 80, 100, 58);
  count(k, g, 640);
}
const onGrandpa = (e, s, P, x) => {
  if (e.k === 'sleep') { mute(false); play.snore(); } if (e.k === 'stir') play.stir(); if (e.k === 'awake') { mute(true); play.wake(); } if (e.k === 'over') { mute(false); play.score(); } // музыка играет, только пока дед спит
  if (e.k === 'caught') { (s.shame ??= {})[e.p] = x.t + 1.8; play.bad(); x.buzz(e.p, 300); x.stat(e.p, 'caught'); if (x.t - (s.zoom ?? -20) > 9) { s.zoom = x.t; x.meme('zoom', e.p); } }
  if (e.k === 'finish') { play.ok(); x.buzz(e.p, 80); if (x.game.finish.length === 1) x.meme('hero', e.p, { s: 0.7, y: 760, side: -1, dur: 2.6 }); }
};

// ---------- Фарм ауры ----------
const RC = ['#7D7A92', '#58B7FF', '#3DDC97', '#C6E84A', '#FF9F1C', '#FF3B6B', '#FFD94A'];
const rowH = 146, rowY = (r) => 34 + (6 - r) * rowH; // строка тир-листа
const ADAM = (pl) => ({ ...pl, fit: { ...pl.fit, suit: 11, hat: 14, item: 0 } });
function auraBg(k) { // вознесение: античность и облака
  const { b } = k;
  k.grad(0, 0, W, H, '#3A1280', '#12062B'); k.glow(cx, 60, 1000, '#FFB3F2', 0.5);
  for (let i = 0; i < 90; i++) k.circ((i * 193) % W, (i * 71) % 760, 1 + (i % 3), '#fff');
  for (const x of [70, 1850]) { b.r(x - 62, 150, 124, 900, 4, '#D9CDF0', 8); for (let i = 0; i < 4; i++) b.p(`M${x - 38 + i * 25} 180 V1040`, null, 6, '#A795CC'); b.r(x - 86, 108, 172, 52, 8, '#EFE7FF', 8); b.c(x - 66, 134, 24, '#EFE7FF', 7); b.c(x + 66, 134, 24, '#EFE7FF', 7); }
  for (let i = 0; i < 15; i++) b.c(i * 140 - 20, 1070 + (i % 3) * 14, 84, i % 2 ? '#5B3AA0' : '#4A2D8A', 0);
}
function tierBg(k) {
  k.fill('#120A26');
  RANKS.forEach(([, name], r) => {
    const y = rowY(r), top = r === 6; k.rect(24, y, W - 48, rowH - 8, 10, top ? '#4A3A12' : r % 2 ? '#261B45' : '#2E2152', 6);
    if (top) for (let i = 0; i < 26; i++) k.path(`M${380 + i * 62} ${y + rowH - 12} l40 ${-rowH + 16}`, null, '#FFD94A33', 14);
    k.rect(24, y, 330, rowH - 8, 10, RC[r], 7); k.text(name, 189, y + rowH / 2 - 4, 62, INK, { align: 'center', middle: 1, dela: 1, w: 300 });
  });
}
const cloud = (k, x, y, s) => k.at(x, y, s, 0, () => { for (const [a, q, r] of [[-90, 6, 44], [-34, -14, 58], [34, -10, 62], [94, 8, 42]]) k.circ(a, q, r, '#fff', 14); for (const [a, q, r] of [[-90, 6, 44], [-34, -14, 58], [34, -10, 62], [94, 8, 42]]) k.circ(a, q, r, '#fff'); });
// Пламя ауры за спиной.
function halo(k, x, y, h, v, c) {
  if (v <= 0) return; const p = Math.min(1, v / GOAL); k.glow(x, y - h * 0.5, h * (0.7 + p * 0.9), c, 0.35 + p * 0.5);
  for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.08 + i * 0.105), l = h * (0.34 + p * 0.5) * (0.8 + 0.25 * Math.sin(k.t * 11 + i * 2.1)), X = x + Math.cos(a) * h * 0.24, Y = y - h * 0.42 + Math.sin(a) * h * 0.3; k.path(`M${(X - 16).toFixed(0)} ${Y.toFixed(0)} Q${(X + Math.cos(a) * l * 0.5).toFixed(0)} ${(Y - l * 0.3).toFixed(0)} ${(X + Math.cos(a) * l * 0.55).toFixed(0)} ${(Y + Math.sin(a) * l).toFixed(0)} Q${(X + 26).toFixed(0)} ${(Y - l * 0.3).toFixed(0)} ${(X + 16).toFixed(0)} ${Y.toFixed(0)}Z`, c + 'aa'); }
}
const HOW = [{ arms: 1, bob: 14 }, { rot: 0.28, arms: 0.7 }, { squash: 0.22, arms: 1 }, { rot: -0.26, arms: 1, bob: 10 }, { arms: 1, bob: 46 }];
function aura(k, g, P, s) {
  const { ctx, b } = k, n = g.players.length, d = g.duel;
  if (g.phase === 'over') { k.still('aura', auraBg); return ascend(k, g, P); }
  if (d) return duel(k, g, P, s);
  k.still('tiers', tierBg);
    k.crown(1810, rowY(6) + 112 + Math.sin(k.t * 3) * 4, 0.75);
  const cw = 1330 / n; s.y ??= {};
  g.players.forEach((p, i) => {
    const pl = P(p), v = g.aura[p], r = rankOf(v), x = 400 + cw * (i + 0.5), a = s.act?.[p], live = a && k.t - a.t < 0.9, up = s.up?.[p] && k.t - s.up[p] < 0.7;
    const lo = r ? RANKS[r][0] : 0, hi = RANKS[Math.min(6, r + 1)][0], part = r === 6 ? 1 : Math.max(0, (v - lo) / (hi - lo));
    const to = rowY(r) + rowH - 14; s.y[p] = (s.y[p] ?? to) + (to - (s.y[p] ?? to)) * 0.13; const y = s.y[p], h = up ? 230 : 158;
    ctx.globalAlpha = g.online[p] ? 1 : 0.4;
    halo(k, x - 40, y, h, v, RC[r]);
    k.santa(pl, x - 40, y, h, { arms: 0.15, ...(up ? { arms: 1, bob: 20 } : live ? (a.q ? HOW[a.how] ?? HOW[0] : { squash: 0.18 }) : {}), dizzy: live && !a.q ? k.t : 0, cool: r >= 4 ? 1 : 0 });
    ctx.globalAlpha = 1;
    k.name(pl, x + 66, y - 98, 27, cw - 112); k.title(v, x + 62, y - 56, 40, v < 0 ? '#FF6B5E' : '#fff');
    k.rect(x + 14, y - 26, 96, 14, 7, '#000', 4); k.rect(x + 14, y - 26, Math.max(8, 96 * part), 14, 7, RC[Math.min(6, r + 1)]);
    for (let q = 0; q < CHARGE; q++) k.circ(x + 18 + q * 22, y - 126, g.charge[p] >= CHARGE ? 8 + Math.abs(Math.sin(k.t * 7)) * 3 : 7, q < g.charge[p] ? '#FF3B4E' : '#ffffff44', 4);
  });
  s.fl = (s.fl ?? []).filter((f) => k.t - f.t < 0.9);
  for (const f of s.fl) { const i = g.players.indexOf(f.p), u = (k.t - f.t) / 0.9; ctx.globalAlpha = 1 - u * u; k.title((f.d > 0 ? '+' : '−') + Math.abs(f.d), 400 + cw * (i + 0.5) - 40, (s.y[f.p] ?? 900) - 150 - u * 90, f.q === 2 ? 70 : 50, f.d > 0 ? '#3DDC97' : '#FF6B5E'); ctx.globalAlpha = 1; }
  if (g.phase === 'farm') k.timer(g.left, FARM, 1840, 1000, 56); count(k, g, 560);
}
// Дуэль: две рожи крупно, между ними канат из ауры.
function duel(k, g, P, s) {
  const { ctx, b } = k, d = g.duel, A = P(d.a), B = P(d.b), done = g.phase === 'mogged', mash = g.phase === 'mash', u = g.phase === 'duel' ? ease((4500 - g.left) / 450) : 1;
  const sum = d.n[d.a] + d.n[d.b] + 6, raw = done ? (d.win === d.a ? 0.8 : 0.2) : (d.n[d.a] + 3) / sum; s.cut = (s.cut ?? 0.5) + (raw - (s.cut ?? 0.5)) * 0.15; const X = W * s.cut;
  const half = (pl, p, left) => {
    ctx.save(); ctx.beginPath(); if (left) { ctx.moveTo(0, 0); ctx.lineTo(X + 110, 0); ctx.lineTo(X - 110, H); ctx.lineTo(0, H); } else { ctx.moveTo(X + 110, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(X - 110, H); } ctx.clip();
    const lose = done && d.lose === p, x = (left ? X / 2 : (X + W) / 2) + (left ? -1 : 1) * 900 * (1 - u);
    k.fill(lose ? '#3A3942' : pl.color); k.rays(x, 460, '#fff', 18, 0.22); if (lose) ctx.filter = 'grayscale(1)'; else halo(k, x, 1000, 760, 700, '#FFF3B0');
    const h = lose ? 460 - Math.min(1, (3500 - g.left) / 600) * 190 : done ? 860 : 760;
    k.santa(pl, x + (mash ? Math.sin(k.t * 50 + left) * 7 : 0), 990, h, { noShadow: 1, arms: done ? (lose ? 0 : 1) : 0.2, rot: mash ? (left ? 0.05 : -0.05) : 0, dizzy: lose ? k.t : 0, bob: done && !lose ? Math.sin(k.t * 9) * 26 : 0, cool: done && !lose ? (3500 - g.left) / 400 : 0 });
    ctx.restore();
  };
  const kick = Math.max(0, 1 - ((k.t / beatLen()) % 1) * 3) * (done || mash ? 1 : 0.4); ctx.save(); ctx.translate(cx, 540); ctx.scale(1 + kick * 0.05, 1 + kick * 0.05); ctx.translate(-cx, -540);
  half(A, d.a, true); half(B, d.b, false); ctx.restore();
  k.path(`M${X + 110} -10 L${X + 30} 420 L${X + 74} 400 L${X - 40} 700 L${X + 8} 690 L${X - 110} 1090`, null, INK, 40); k.path(`M${X + 110} -10 L${X + 30} 420 L${X + 74} 400 L${X - 40} 700 L${X + 8} 690 L${X - 110} 1090`, null, '#FFF3B0', 20);
  k.name(A, 250, 1035, 46, 420); k.name(B, W - 250, 1035, 46, 420);
  const fans = { [d.a]: 0, [d.b]: 0 }; for (const [p, to] of Object.entries(d.side)) { const i = fans[to]++, l = to === d.a; k.santa(P(p), l ? 90 + i * 130 : W - 90 - i * 130, 960, 200, { arms: 1, bob: Math.abs(Math.sin(k.t * 8 + i)) * 22, noShadow: 1 }); }
  if (g.phase === 'duel') { const go = g.left > 2800; k.at(cx, go ? 480 : 200, pop((4150 - g.left) / 350), -0.05, () => k.title('Моганье!', 0, 0, go ? 210 : 130, '#FFC83D')); if (!go) k.at(cx, 420, pop((2800 - g.left) / 300), 0.03, () => k.title(g.players.length > 2 ? 'Зал, за кого вы?' : '', 0, 0, 110, '#fff')); }
  if (mash) { k.at(cx, 130, 1 + Math.abs(Math.sin(k.t * 10)) * 0.09, 0, () => k.title('Долби!', 0, 0, 150, '#fff')); k.timer(g.left, 5000, cx, 960, 74); }
  if (done) { k.at(cx, 170, pop((3500 - g.left) / 300), -0.03, () => k.title(`${P(d.win).name} могает!`, 0, 0, 130, '#FFC83D', { w: 1650 })); k.at(cx, 350, pop((3200 - g.left) / 300), 0.03, () => k.bubble(`${P(d.lose).name}: −${d.steal} ауры`, 0, 60, { size: 50, w: 1100, tail: false })); }
}
function ascend(k, g, P) { // вознесение
  const { b } = k, e = (9000 - g.left) / 1000 - (g.champ ? 2.6 : 0), u = ease(e / 1.6);
  if (!g.champ) { g.players.forEach((p, i) => k.santa(P(p), 260 + (1400 / g.players.length) * (i + 0.5), 940, 300, { head: 0.2 })); k.title('Ауры нет ни у кого', cx, 260, 120, '#fff'); return; }
  k.rays(cx, 470, '#FFF3B0', 24, 0.4); k.glow(cx, 460, 760, '#FFF3B0', 0.9); k.confetti(60);
  g.players.filter((p) => p !== g.champ).forEach((p, i, l) => { const x = l.length === 1 ? 350 : i < l.length / 2 ? 220 + i * 210 : W - 220 - (l.length - 1 - i) * 210; k.santa(P(p), x, 1020, 230, { arms: Math.sin(k.t * 5 + i) > 0 ? 1 : 0.4, squash: 0.14 * Math.abs(Math.sin(k.t * 3 + i)) }); });
  const y = 1240 - u * 330 + Math.sin(k.t * 2) * 10;
  b.e(cx, y - 640, 130, 30, null, 34); b.e(cx, y - 640, 130, 30, null, 18, '#FFE27A');
  k.santa(ADAM(P(g.champ)), cx, y, 620, { noShadow: 1, arms: e > 1.6 ? 1 : 0.2, cool: (e - 2.4) / 0.5 }); cloud(k, cx - 150, y + 62, 1.5); cloud(k, cx + 150, y + 74, 1.6);
  k.name(P(g.champ), cx, 1020, 52, 700); k.at(cx, 150, pop((e - 1) / 0.4), -0.02, () => k.title('Тру Адам', 0, -40, 150, '#FFC83D'));
}
const onAura = (e, s, P, x) => {
  s.act ??= {}; s.fl ??= [];
  if (e.k === 'pose') { s.act[e.p] = { t: x.t, q: e.q, how: e.how }; s.fl.push({ t: x.t, p: e.p, d: e.d, q: e.q }); if (e.q) play.pose(x.game.combo[e.p]); else { play.cringe(); x.stat(e.p, 'cringe'); } }
  if (e.k === 'rank') { play.rank(); (s.up ??= {})[e.p] = x.t; (s.first ??= {}); // эдит первому на каждом тире и каждому чаду
    if (x.game.phase === 'farm' && e.r < 6 && e.r > 1 && (e.r === 5 || !s.first[e.r])) { s.first[e.r] = 1; x.meme('edit', e.p, { text: RANKS[e.r][1], dur: e.r === 5 ? 2.1 : 1.45 }); } }
  if (e.k === 'duel') { x.clear(); s.cut = 0.5; play.drop(10.5); x.buzz(e.a, 200); x.buzz(e.b, 400); }
  if (e.k === 'side') play.side();
  if (e.k === 'mogged') { play.boom(); x.stat(e.win, 'mogs'); x.buzz(e.lose, 500); }
  if (e.k === 'over') { x.clear(); if (e.p) { play.drop(9); play.adam(); x.meme('edit', e.p, { text: 'Тру Адам', dur: 2.6, sound: 0 }); x.stat(e.p, 'adam'); x.buzz(e.p, 600); } else play.bad(); }
};

export const SCENES = { ...COOP_SCENES, battle: [battle, onBattle], draw: [drawing, onDrawing], kitchen: [kitchen, onKitchen], bomb: [bomb, onBomb], grandpa: [grandpa, onGrandpa], aura: [aura, onAura] };

// ---------- Правила комиксом: три кадра, по одному слову ----------
const COMIC = {
  ...COOP_COMIC,
  battle: ['Беги', 'Кидай', 'Топи'], draw: ['Выбери слово', 'Рисуй', 'Все угадывают'], kitchen: ['Води пальцем', 'Лови еду', 'Беги от трубы'], bomb: ['Крикни слово', 'Кидай', 'Бабах'], grandpa: ['Держи: крадись', 'Проснулся: замри', 'Ешь'],
  aura: ['Делай позы', 'Могай', 'Тру Адам'],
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
  ...COOP_FRAMES,
  battle: [
    (k, A) => { const d = Math.sin(k.t * 3); k.santa(A, 110 + d * 70, 170, 330, { walk: k.t * 1.5, rot: d * 0.1 }); k.phone(-160, 20, 0.95, '#2F8FF0', () => joy(k, d)); k.fist(-160 + d * 34, 130, 0.9); },
    (k, A, B) => { const u = (k.t * 1.1) % 1; k.santa(A, -150, 170, 320, { arms: u < 0.3 ? 1 : 0.2 }); k.santa(B, 160, 170, 320, { rot: u > 0.75 ? 0.3 : 0, dizzy: u > 0.75 ? k.t : 0 }); if (u < 0.78) k.circ(-90 + u * 300, 10 - Math.sin(u * 3) * 50, 30, '#fff', 7); },
    (k, A, B) => { k.rect(-300, 90, 600, 260, 0, '#2F8FF0'); k.santa(B, 0, 190 + Math.sin(k.t * 3) * 14, 340, { arms: 1, noShadow: 1 }); k.path('M-300 90 q50 -34 100 0 q50 34 100 0 q50 -34 100 0 q50 34 100 0 q50 -34 100 0 q50 34 100 0 V340 H-300Z', '#2F8FF0', INK, 9); },
  ],
  draw: [
    (k, A) => { k.phone(0, -30, 1.15, '#5A46C8', () => { k.rect(-74, -110, 148, 90, 14, '#fff', 6); k.rect(-74, 10, 148, 90, 14, '#3DDC97', 6); k.text('гусь', 0, -64, 42, INK, { align: 'center', middle: 1, dela: 1 }); k.text('тёща', 0, 56, 42, INK, { align: 'center', middle: 1, dela: 1 }); }); k.fist(70, 90 - Math.abs(Math.sin(k.t * 4)) * 20, 1, -0.2); },
    (k, A) => { k.rect(-230, -230, 460, 330, 10, '#fff', 9); const n = 2 + Math.floor(((k.t * 0.5) % 1.15) * 26); let d = ''; for (let i = 0; i < Math.min(28, n); i++) { const a = (i / 27) * TAU; d += `${i ? 'L' : 'M'}${(Math.sin(a) * 110).toFixed(0)} ${(-65 - Math.cos(a) * 110 - Math.sin(a * 3) * 14).toFixed(0)}`; } k.path(d, null, '#E24B4A', 16); const a = (Math.min(27, n - 1) / 27) * TAU; pencil(k, Math.sin(a) * 110, -65 - Math.cos(a) * 110, 1, 0.5); k.santa(A, -170, 230, 200, { arms: 1 }); },
    (k, A, B, C) => { k.santa(B, -140, 190, 310, { arms: Math.sin(k.t * 6) > 0 ? 1 : 0.3 }); k.santa(C, 150, 190, 310, { arms: Math.sin(k.t * 6) < 0 ? 1 : 0.3 }); k.bubble(Math.sin(k.t * 3) > 0 ? 'Картошка?' : 'Тёща!', 0, -180, { size: 52 }); },
  ],
  kitchen: [
    (k, A) => { const d = Math.sin(k.t * 2.4); k.santa(A, d * 120, 60, 260, { arms: 1, walk: k.t * 1.5 }); basin(k, d * 120, -205, 78, A.color, 14); k.rect(-210, 110, 420, 90, 45, '#fff', 8); k.circ(d * 150, 155, 38, '#FFC83D', 8); },
    (k, A) => { k.santa(A, 0, 210, 320, { arms: 1 }); ['egg', 'carrot', 'sausage'].forEach((q, i) => { const u = (k.t * 0.6 + i / 3) % 1; food(k, q, -110 + i * 110, -330 + u * 230, 1, k.t * 2 + i); }); basin(k, 0, -100, 120, A.color, 26); },
    (k, A) => { const u = (k.t * 0.8) % 1; k.santa(A, 120, 190, 300, { walk: k.t * 2, rot: 0.15, arms: 1 }); food(k, 'pipe', -110, -300 + u * 440, 1.4, 0.6 + u * 2); k.b.e(-110, 190, 100, 18, '#FF3B4E88', 0); },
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
  aura: [
    (k, A) => { const i = Math.floor(k.t * 1.6) % 5; k.santa(A, 0, 170, 370, HOW[i]); k.title(['✦', '➜', '●', '✦', '▲'][i], 170, -190, 110, '#fff'); k.rect(-200, 178, 400, 22, 11, '#1C1230'); k.rect(-196, 182, 392 * ((k.t * 1.6) % 1), 14, 7, '#3DDC97'); },
    (k, A, B) => { k.santa(B, 150, 190, 220, { dizzy: k.t }); k.santa(A, -90, 190, 400, { arms: 1, cool: 1, bob: Math.sin(k.t * 7) * 12 }); },
    (k, A, B, C) => { k.rays(0, -40, '#fff', 14, 0.6); k.path('M-90 -230 a90 22 0 1 0 180 0 a90 22 0 1 0 -180 0Z', null, INK, 24); k.path('M-90 -230 a90 22 0 1 0 180 0 a90 22 0 1 0 -180 0Z', null, '#FFC83D', 12); k.santa(ADAM(C), 0, 190 + Math.sin(k.t * 2) * 8, 370, { arms: 1, noShadow: 1 }); cloud(k, 0, 220, 1.3); },
  ],
};
