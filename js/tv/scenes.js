// Картинка каждой игры. s — память сцены между кадрами, P(id) — игрок.
import { W, H, TAU, ease } from './kit.js';
import { strokes } from '../draw.js';
import { play } from '../sound.js';

export const BG = { battle: '#0C447C', impostor: '#3C3489', kitchen: '#712B13', bomb: '#04342C', grandpa: '#26215C' };
const cx = W / 2;
const count = (k, g, y = 430) => { if (g.phase !== 'ready' || g.left > 3000) return; const n = Math.ceil(g.left / 1000), u = 1 - (g.left % 1000) / 1000; k.ctx.globalAlpha = 1 - u * 0.7; k.text(n, cx, y, 260 + u * 60, '#fff', { align: 'center', middle: 1, dela: 1 }); k.ctx.globalAlpha = 1; };

// ---------- Битва ----------
const bx = (x) => cx + x * 640, by = (y) => 575 + y * 370;
function iceShape(ctx, R, dy, c) {
  ctx.fillStyle = c; ctx.beginPath();
  for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU, j = 1 + 0.018 * Math.sin(i * 5.3) + 0.012 * Math.sin(i * 11.1); ctx[i ? 'lineTo' : 'moveTo'](bx(Math.cos(a) * R * j), by(Math.sin(a) * R * j) + dy); }
  ctx.closePath(); ctx.fill();
}
function battle(k, g, P, s) {
  const { ctx } = k;
  for (let r = 0; r < 9; r++) for (let i = 0; i < 10; i++) k.path(`M${i * 210 + (r % 2) * 100 + Math.sin(k.t + r) * 20 - 40} ${70 + r * 125} q28 -18 56 0 q28 18 56 0`, null, '#185FA5', 6);
  if (g.R > 0.02) {
    iceShape(ctx, g.R, 38, '#378ADD'); iceShape(ctx, g.R, 26, '#85B7EB'); iceShape(ctx, g.R, 0, '#E6F1FB');
    ctx.save(); ctx.translate(cx, 575); ctx.scale(g.R, g.R); k.path('M-300 -210 L-240 -90 L-330 30 M250 240 L190 120 L300 10 M60 -330 L20 -250 L90 -190', null, '#B5D4F4', 7); ctx.restore();
  }
  const list = g.players.map((p) => ({ p, f: g.f[p] })).sort((a, b) => a.f.y - b.f.y);
  for (const { p, f } of list) {
    const pl = P(p), x = bx(f.x), y = by(f.y);
    if (f.alive) {
      const sp = Math.hypot(f.vx, f.vy), hit = f.hit && f.hitAge < 700;
      if (f.shove > 0) { ctx.globalAlpha = f.shove / 260; k.circ(x + f.dx * 80, y - 50 + f.dy * 50, 60, '#fff'); ctx.globalAlpha = 1; }
      k.path(`M${x + f.dx * 74} ${y + f.dy * 44} l${-f.dy * 13 - f.dx * 22} ${f.dx * 9 - f.dy * 13} l${f.dy * 26} ${-f.dx * 18}Z`, pl.color);
      k.santa(pl, x, y, 190, { walk: sp > 0.12 ? k.t * 1.6 : 0, rot: hit ? Math.sin(f.hitAge / 40) * 0.25 : f.vx * 0.12, arms: f.shove > 0 || hit ? 1 : 0, dizzy: hit ? k.t : 0 });
      k.name(pl, x, y + 38, 24, 180);
    } else {
      const bob = Math.sin(k.t * 3 + f.a) * 8, yy = Math.min(H - 60, Math.max(170, y));
      ctx.save(); ctx.beginPath(); ctx.rect(x - 140, yy - 230, 280, 230); ctx.clip(); k.santa(pl, x, yy + 62 + bob, 170, { noShadow: 1, arms: 1 }); ctx.restore();
      k.path(`M${x - 85} ${yy} q21 -16 42 0 q21 16 42 0 q21 -16 42 0 q21 16 42 0`, null, '#85B7EB', 9);
      k.name(pl, x, yy + 34, 22, 180);
    }
  }
  for (const b of g.balls) { k.ell(bx(b.x), by(b.y) + 8, 18, 9, '#0003'); k.circ(bx(b.x), by(b.y) - 60, 21, '#fff'); k.circ(bx(b.x) - 6, by(b.y) - 54, 12, '#E6F1FB'); }
  k.text(`Раунд ${g.round} из ${g.rounds}`, 60, 90, 46, '#fff', { bold: 1 });
  const lo = g.lastOut;
  if (lo && lo.t < 3200) k.bubble(lo.by ? `${P(lo.by).name}: ${P(lo.by).taunt}` : `${P(lo.p).name}: сам упал!`, cx, 150, { tail: false, size: 46, w: 1100 });
  if (g.phase === 'over') k.text(g.champ ? `На льдине остался ${P(g.champ).name}` : 'Утонули все!', cx, 260, 76, '#FAC775', { align: 'center', dela: 1, w: 1500 });
  count(k, g, 500);
}
const onBattle = (e, s, P, buzz) => {
  if (e.k === 'throw') play.throw(); if (e.k === 'push') play.throw(); if (e.k === 'fight') play.go();
  if (e.k === 'hit') { play.hit(); buzz(e.p, 60); } if (e.k === 'out') { play.splash(); buzz(e.p, 300); } if (e.k === 'roundover') play.score();
};

// ---------- Самозванец ----------
function impostor(k, g, P, s) {
  const { ctx } = k, x = 70, y = 90, z = 900;
  k.rect(x - 14, y - 14, z + 28, z + 28, 18, '#26215C'); k.rect(x, y, z, z, 8, '#fff');
  strokes(ctx, g.strokes, x, y, z, 11, (q) => P(q.by).color);
  if (g.live) strokes(ctx, [g.live], x, y, z, 13, (q) => P(q.by).color);
  if (!g.strokes.length && !g.live) k.text(g.phase === 'reveal' ? 'Прочитай слово на телефоне' : 'Здесь будет ваш шедевр', x + z / 2, y + z / 2, 54, '#AFA9EC', { align: 'center', middle: 1, w: 700, lines: 2 });
  const rx = 1040, rw = 820, who = g.phase === 'draw' ? g.turns[g.turn] : null;
  const head = { reveal: 'Один из вас не знает слово', draw: who ? `Рисует ${P(who).name}` : '', talk: 'Спорьте! Кто не в теме?', vote: 'Голосуем на телефонах', unmask: 'Самозванец…', guess: `Поймали! ${P(g.impostor).name} угадывает слово`, end: g.caught ? (g.guess === g.word ? 'Угадал слово и спас очко!' : 'Самозванца раскусили!') : 'Самозванец всех обманул!' }[g.phase];
  k.text(head, rx, 160, 66, '#fff', { w: rw - 150, lines: 3, dela: 1 });
  const total = { draw: 12000, talk: 45000, vote: 25000, guess: 15000 }[g.phase];
  if (total) k.timer(g.left, total);
  if (g.phase === 'unmask' || g.phase === 'guess' || g.phase === 'end') {
    const show = g.phase !== 'unmask' || g.left < 3500;
    if (show) {
      const pl = P(g.impostor), pop = g.phase === 'unmask' ? ease((3500 - g.left) / 350) : 1;
      k.santa(pl, rx + 300, 860, 480 * pop, { arms: 1, bob: Math.sin(k.t * 6) * 12 }); k.name(pl, rx + 300, 930, 48, 460);
    } else k.text('?', rx + 300, 640, 420, '#7F77DD', { align: 'center', middle: 1, dela: 1 });
    if (g.phase === 'end') { k.text('Слово:', rx + 580, 480, 40); k.text(g.word, rx + 580, 540, 56, '#FAC775', { w: 260, lines: 4, dela: 1 }); }
    if (show) { const n = Object.values(g.votes).filter((v) => v === g.impostor).length; k.text(`Голосов против: ${n}`, rx, 1010, 38); }
    return;
  }
  const row = Math.min(110, 640 / g.players.length);
  g.players.forEach((p, i) => {
    const pl = P(p), yy = 400 + i * row, me = p === who;
    if (me) k.rect(rx - 20, yy - row * 0.46, rw - 40, row * 0.92, 20, '#534AB7');
    k.circ(rx + 34, yy, 26, pl.color); k.text(pl.name, rx + 84, yy, 44, g.online[p] ? '#fff' : '#AFA9EC', { w: 440, bold: me, middle: 1 });
    const st = !g.online[p] ? 'отошёл' : g.phase === 'vote' ? (g.votes[p] ? 'голос есть' : 'думает') : g.phase === 'talk' && g.skip.includes(p) ? 'хватит болтать' : me ? 'рисует' : '';
    k.text(st, rx + rw - 80, yy, 32, '#CECBF6', { align: 'right', middle: 1, w: 260 });
  });
}
const onImpostor = (e, s, P, buzz) => { if (e.k === 'draw') play.line(); if (e.k === 'talk' || e.k === 'vote') play.intro(); if (e.k === 'unmask') play.reveal(); if (e.k === 'end') play.score(); };

// ---------- Кухня ----------
function kitchen(k, g, P, s) {
  const { ctx } = k;
  for (let r = 0; r < 6; r++) for (let i = 0; i < 17; i++) k.rect(i * 116 + 4, 130 + r * 86, 108, 78, 6, (i + r) % 2 ? '#7E331A' : '#853A1F');
  k.rect(0, 640, W, H, 0, '#4A1B0C'); k.rect(0, 640, W, 26, 0, '#BA7517');
  const u = g.phase === 'play' ? g.left / 80000 : g.phase === 'ready' ? 1 : 0;
  k.rect(cx - 620, 36, 1240, 74, 20, '#4A1B0C'); k.rect(cx - 620, 36, 1240 * u, 74, 20, u < 0.2 ? '#E24B4A' : '#D85A30');
  k.text(g.phase === 'play' ? `Гости через ${Math.ceil(g.left / 1000)}` : g.phase === 'over' ? 'Дзынь! Гости пришли' : 'Гости уже выехали', cx, 73, 42, '#fff', { align: 'center', middle: 1, bold: 1 });
  const two = g.teams.length > 1;
  g.teams.forEach((team, t) => {
    const x0 = two ? t * cx : 0, w = two ? cx : W, m = x0 + w / 2;
    k.goose(m, 430, 0.95, Math.min(1.8, 0.4 + g.burnt[t] * 0.12));
    if (two) { k.text(['Плита', 'Духовка'][t], m, 200, 52, '#FAC775', { align: 'center', dela: 1 }); k.text(g.team[t], m + 340, 470, 170, '#fff', { align: 'center', middle: 1, dela: 1 }); }
    team.forEach((p, i) => {
      const x = x0 + (w / team.length) * (i + 0.5), pl = P(p), a = s.act?.[p], live = a && k.t - a.t < 1.3;
      k.santa(pl, x, 935, 280, { arms: live ? 1 : 0.25 + 0.25 * Math.sin(k.t * 7 + i * 2), bob: g.phase === 'play' ? Math.sin(k.t * 8 + i) * 9 : 0, dizzy: live && a.bad ? k.t : 0 });
      k.name(pl, x, 985, 32, 260);
      if (!two) k.text(g.count[p], x + 120, 800, 74, '#FAC775', { dela: 1 });
      if (live) k.bubble(a.s, x, 620, { size: 32, w: 360, bg: a.bad ? '#E24B4A' : '#fff', c: a.bad ? '#fff' : '#712B13' });
    });
  });
  if (two) k.rect(cx - 4, 130, 8, 950, 0, '#4A1B0C');
  if (g.phase === 'over') { k.rect(cx - 560, 420, 1120, 190, 40, '#FAC775'); const [a, b] = g.team; k.text(two ? (a === b ? 'Ничья, все молодцы' : `Победила ${a > b ? 'Плита' : 'Духовка'}`) : 'Стол почти не сгорел', cx, 515, 78, '#412402', { align: 'center', middle: 1, dela: 1, w: 1040 }); }
  count(k, g, 420);
}
const onKitchen = (e, s, P, buzz, t) => {
  s.act ??= {};
  if (e.k === 'ok') { s.act[e.p] = { t, s: e.text + '!' }; play.ok(); buzz(e.owner, 40); }
  if (e.k === 'wrong') { s.act[e.p] = { t, s: 'не то!', bad: 1 }; play.bad(); buzz(e.p, 120); }
  if (e.k === 'burnt') { s.act[e.p] = { t, s: 'не успели: ' + e.text, bad: 1 }; play.bad(); }
  if (e.k === 'play') play.go(); if (e.k === 'over') play.score();
};

// ---------- Бомба ----------
function bomb(k, g, P, s) {
  const { ctx } = k, n = g.players.length, hot = g.phase === 'live';
  k.ell(cx, 1010, 900, 150, '#085041');
  const at = (p) => { const i = g.players.indexOf(p); return [W * (i + 0.5) / n * 0.94 + W * 0.03, 930 + Math.sin(((i + 0.5) / n) * Math.PI) * 40]; };
  k.rect(cx - 760, 50, 1520, 210, 34, '#9FE1CB');
  k.text(g.topic.name ? `Тему придумал игрок ${g.topic.name}` : 'Тема', cx, 105, 34, '#085041', { align: 'center' });
  k.text(g.topic.text, cx, 185, 76, '#04342C', { align: 'center', middle: 1, dela: 1, w: 1420, lines: 2 });
  for (const p of g.players) {
    const [x, y] = at(p), mine = g.holder === p, dead = g.phase === 'boom' && mine;
    ctx.globalAlpha = g.online[p] ? 1 : 0.4;
    k.santa(P(p), x + (mine && hot ? Math.sin(k.t * 45) * 4 : 0), y, 330, { arms: mine ? 1 : 0, dizzy: dead ? k.t : 0, rot: dead ? 0.25 : 0 });
    ctx.globalAlpha = 1;
    k.name(P(p), x, y + 46, 34, W / n - 60);
    for (let i = 0; i < g.booms[p]; i++) k.mandarin(x - (g.booms[p] - 1) * 24 + i * 48, y + 104, 19, { calm: 1 });
  }
  const [hx, hy] = at(g.holder), tx = hx, ty = hy - 420;
  s.x ??= tx; s.y ??= ty;
  if (s.fly) { const u = (k.t - s.fly.t) / 0.32; if (u >= 1) s.fly = null; else { s.x = s.fly.x + (tx - s.fly.x) * u; s.y = s.fly.y + (ty - s.fly.y) * u - Math.sin(u * Math.PI) * 170; } }
  if (!s.fly) { s.x = tx; s.y = ty; }
  if (g.phase === 'boom') {
    const u = 1 - g.left / 4000;
    if (u < 0.12) k.fill('#fff');
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, d = ease(u * 2) * 520; k.circ(tx + Math.cos(a) * d, ty + Math.sin(a) * d + u * u * 500, 34 * (1 - u), i % 2 ? '#EF9F27' : '#FAC775'); }
    k.text('Бабах!', cx, 420, 190, '#FAC775', { align: 'center', middle: 1, dela: 1 });
  } else k.mandarin(s.x, s.y, 74 + (hot ? Math.sin(k.t * 12) * 5 : 0), { rot: s.fly ? k.t * 12 : Math.sin(k.t * 5) * 0.12 });
  if (hot && g.last && g.last.age < 4000) k.text(g.last.no.length ? `«Не считается»: ${g.last.no.length}` : '', cx, 330, 44, '#FFC9BC', { align: 'center', bold: 1 });
  k.text(`Взрыв ${g.round} из ${g.rounds}`, 60, H - 30, 34, '#9FE1CB');
}
const onBomb = (e, s, P, buzz, t) => {
  if (e.k === 'toss' || e.k === 'back') { s.fly = { t, x: s.x, y: s.y }; play.toss(); buzz(e.to, 150); if (e.k === 'back') play.bad(); }
  if (e.k === 'topic') { play.intro(); s.fly = null; } if (e.k === 'live') play.go(); if (e.k === 'boom') { play.boom(); buzz(e.p, 600); }
};

// ---------- Дед ----------
function grandpa(k, g, P, s) {
  const { ctx } = k, open = g.phase === 'awake', n = g.players.length;
  if (open) k.fill('#4A2440');
  k.rect(0, 420, W, 700, 0, open ? '#5A2A22' : '#4A1B0C');
  k.rect(150, 90, 300, 260, 12, '#0C447C'); k.path('M300 90 V350 M150 220 H450', null, '#fff', 12);
  for (let i = 0; i < 12; i++) k.circ(165 + (i * 53) % 270, 105 + ((i * 71 + k.t * 40) % 235), 5, '#fff');
  k.path('M620 420 L760 150 L900 420Z M650 300 L760 80 L870 300Z', '#0F6E56'); for (let i = 0; i < 7; i++) k.circ(690 + (i * 47) % 150, 230 + i * 26, 10, ['#FAC775', '#E24B4A', '#ED93B1'][i % 3]);
  const x0 = 120, x1 = 1320, lane = 600 / n;
  k.table(1480, 740, 1.15);
  k.grandpa(1690, 400, 1.1, open ? 1 : 0, g.phase === 'stir' ? 1 : 0);
  g.players.forEach((p, i) => {
    const y = 490 + lane * (i + 0.78), pl = P(p), fin = g.finish.indexOf(p), x = x0 + (x1 - x0) * g.pos[p], sz = Math.min(230, lane * 1.35);
    k.path(`M${x0} ${y} H${x1}`, null, '#ffffff22', 6);
    s.last ??= {}; const moved = Math.abs((s.last[p] ?? 0) - g.pos[p]) > 1e-5; s.last[p] = g.pos[p];
    k.santa(pl, x, y, sz, { walk: moved && fin < 0 ? k.t * 1.3 : 0, arms: fin >= 0 || s.shame?.[p] > k.t ? 1 : 0, bob: fin >= 0 ? Math.sin(k.t * 8 + i) * 12 : 0, rot: moved ? 0.1 : 0 });
    if (fin >= 0) k.text(['1', '2', '3', '4', '5', '6'][fin], x + sz * 0.42, y - 20, 70, '#FAC775', { dela: 1 });
    k.name(pl, Math.max(x, 130), y + 14, 22, 170);
    if (s.shame?.[p] > k.t) k.bubble('Ой!', x + 110, y - sz * 0.6, { size: 36 });
  });
  if (open) k.bubble('Кто тут?!', 1500, 200, { size: 60 });
  const txt = g.phase === 'over' ? 'Всё, дед встал!' : g.phase === 'ready' ? 'Крадись к салату, пока дед спит' : '';
  if (txt) k.text(txt, cx - 60, 420, 74, '#fff', { align: 'center', dela: 1, w: 1300 });
  if (g.phase !== 'ready' && g.phase !== 'over') k.text(`${Math.max(0, Math.ceil((85000 - g.t) / 1000))}`, 60, 80, 54, '#fff', { dela: 1 });
  count(k, g, 620);
}
const onGrandpa = (e, s, P, buzz, t) => {
  if (e.k === 'sleep') play.snore(); if (e.k === 'stir') play.stir(); if (e.k === 'awake') play.wake();
  if (e.k === 'caught') { (s.shame ??= {})[e.p] = t + 1.6; play.bad(); buzz(e.p, 300); } if (e.k === 'finish') { play.ok(); buzz(e.p, 80); }
};

export const SCENES = { battle: [battle, onBattle], impostor: [impostor, onImpostor], kitchen: [kitchen, onKitchen], bomb: [bomb, onBomb], grandpa: [grandpa, onGrandpa] };

// Картинка на заставке перед игрой.
export function emblem(k, id, ps, x, y) {
  const a = ps[0], b = ps[1] ?? ps[0], w = Math.sin(k.t * 5);
  if (id === 'battle') { k.ell(x, y + 220, 420, 110, '#85B7EB'); k.ell(x, y + 200, 420, 110, '#E6F1FB'); k.santa(a, x - 150, y + 220, 420, { arms: 1, rot: 0.1 + w * 0.05 }); k.santa(b, x + 210, y + 200, 420, { rot: 0.4 + w * 0.1, arms: 1, dizzy: k.t }); }
  if (id === 'impostor') { k.rect(x - 300, y - 260, 600, 560, 16, '#fff'); k.path(`M${x - 200} ${y + 180} q200 60 400 0 q-10 -200 -200 -200 q-190 0 -200 200`, null, a.color, 16); k.path(`M${x - 40} ${y - 20} l-60 -120 M${x + 40} ${y - 20} l60 -130`, null, b.color, 16); k.text('?', x, y + 120, 200, '#7F77DD', { align: 'center', middle: 1, dela: 1 }); }
  if (id === 'kitchen') { k.goose(x, y + 40, 1.9); k.cat(x + 190, y + 380, 1.5); }
  if (id === 'bomb') k.mandarin(x, y + 40, 230 + w * 10, { rot: w * 0.08 });
  if (id === 'grandpa') k.grandpa(x, y + 20, 1.5, Math.sin(k.t * 1.3) > 0.6 ? 1 : 0);
}
