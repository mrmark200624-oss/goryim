import { placePoints } from '../match.js';
import { clamp, range } from '../util.js';

export const RAD = 0.085;
const LIVES = 2;
// У каждого раунда своя подлянка.
export const TWISTS = [{ name: 'Разминка' }, { name: 'Голый лёд', drag: 0.75, acc: 1.7 }, { name: 'Снежки-гиганты', big: 1.7 }, { name: 'Метель', wind: 0.75 }, { name: 'Финал: пулемёт, очки ×2', cool: 0.35, rich: 2 }];
const ROUNDS = TWISTS.length;
const ACC = 2.7, DRAG = 1.9;
const CREDIT = 4000;

export function create({ players, rng }) {
  const g = {
    id: 'battle', players, done: false, events: [], online: {}, round: 0, rounds: ROUNDS,
    phase: 'ready', left: 4000, R: 1, t: 0, balls: [], f: {}, sum: {}, lastOut: null,
  };
  for (const p of players) { g.online[p] = true; g.sum[p] = 0; }

  function spawn() {
    g.round++; g.phase = 'ready'; g.left = 4000; g.tw = TWISTS[g.round - 1]; g.wind = [0, 0]; g.R = 1; g.t = 0; g.balls = []; g.outs = 0; g.lastOut = null;
    const turn = range(rng, 0, 6.28);
    players.forEach((p, i) => {
      const a = turn + (i / players.length) * Math.PI * 2;
      const x = Math.cos(a) * 0.62, y = Math.sin(a) * 0.62;
      g.f[p] = { x, y, vx: 0, vy: 0, jx: 0, jy: 0, dx: -Math.cos(a), dy: -Math.sin(a), alive: true, lives: LIVES, back: 0, safe: 0, ball: 0, push: 0, hit: null, hitAge: 0, seen: 0, shove: 0, a };
    });
    g.events.push({ k: 'ready' });
  }
  const alive = () => players.filter((p) => g.f[p].alive);

  // Лёгкий доворот на ближайшего соперника впереди: целиться пальцем трудно.
  function aim(p, cone) {
    const f = g.f[p];
    let best = null, bd = 9;
    for (const q of alive()) {
      if (q === p) continue;
      const o = g.f[q], dx = o.x - f.x, dy = o.y - f.y, d = Math.hypot(dx, dy) || 0.001;
      if ((dx * f.dx + dy * f.dy) / d >= cone && d < bd) { bd = d; best = [dx / d, dy / d]; }
    }
    return best ?? [f.dx, f.dy];
  }
  function strike(q, by, ix, iy) {
    const o = g.f[q]; if (o.safe > 0) return;
    o.vx += ix; o.vy += iy; o.hit = by; o.hitAge = 0;
  }

  g.input = (p, m) => {
    const f = g.f[p];
    if (!f) return;
    if (m.t === 'joy') {
      let x = Number(m.x) || 0, y = Number(m.y) || 0;
      const l = Math.hypot(x, y);
      if (l > 1) { x /= l; y /= l; }
      f.jx = x; f.jy = y; f.seen = 0;
      if (l > 0.2) { const k = Math.hypot(x, y); f.dx = x / k; f.dy = y / k; }
      return;
    }
    if (g.phase !== 'fight') return;
    if (m.t === 'ball' && f.ball <= 0) {
      const [dx, dy] = f.alive ? aim(p, 0.75) : aim(p, -2);
      f.ball = (f.alive ? 850 : 2000) * (g.tw.cool ?? 1); const big = g.tw.big ?? 1;
      g.balls.push({ by: p, x: f.x + dx * (RAD + 0.05), y: f.y + dy * (RAD + 0.05), vx: dx * 1.9, vy: dy * 1.9, life: f.alive ? 900 : 1300, pow: (f.alive ? 0.95 : 0.55) * (big > 1 ? 1.45 : 1), big });
      g.events.push({ k: 'throw', p });
    } else if (m.t === 'push' && f.alive && f.push <= 0) {
      f.push = 1400; f.shove = 260;
      f.vx += f.dx * 0.55; f.vy += f.dy * 0.55;
      g.events.push({ k: 'push', p });
      for (const q of alive()) {
        if (q === p) continue;
        const o = g.f[q], dx = o.x - f.x, dy = o.y - f.y, d = Math.hypot(dx, dy) || 0.001;
        if (d < 0.34 && (dx * f.dx + dy * f.dy) / d > 0.35) { strike(q, p, (dx / d) * 1.75, (dy / d) * 1.75); g.events.push({ k: 'hit', p: q }); }
      }
    }
  };
  g.setOnline = (p, on) => { if (p in g.online) { g.online[p] = on; if (!on && g.f[p]) g.f[p].jx = g.f[p].jy = 0; } };

  function fallOut(p) {
    const f = g.f[p];
    f.alive = false; f.lives--; if (f.lives > 0) f.back = 2600;
    const by = f.hit && f.hitAge < CREDIT && f.hit !== p ? f.hit : null;
    g.lastOut = { p, by, t: 0 };
    const a = Math.atan2(f.y, f.x);
    f.a = a; f.x = Math.cos(a) * 1.32; f.y = Math.sin(a) * 1.32; f.vx = f.vy = 0;
    f.dx = -Math.cos(a); f.dy = -Math.sin(a); f.ball = 1500;
    g.events.push({ k: 'out', p, by, last: f.lives <= 0 });
  }

  function step(dt) {
    const s = dt / 1000;
    g.t += dt;
    g.R = g.t < 12000 ? 1 : Math.max(0, 1 - (g.t - 12000) / 55000);
    if (g.tw.wind) { const a = g.t / 2600; g.wind = [Math.cos(a) * g.tw.wind, Math.sin(a) * g.tw.wind]; }
    const acc = g.tw.acc ?? ACC, drag = g.tw.drag ?? DRAG;
    for (const p of players) {
      const f = g.f[p];
      f.ball -= dt; f.push -= dt; f.shove -= dt; f.hitAge += dt; f.seen += dt; f.safe -= dt;
      if (f.seen > 1000) f.jx = f.jy = 0;
      if (!f.alive) {
        if (f.lives > 0 && (f.back -= dt) <= 0) { const a = rng() * 6.28, d = g.R * 0.35; Object.assign(f, { alive: true, x: Math.cos(a) * d, y: Math.sin(a) * d, vx: 0, vy: 0, hit: null, ball: 0, push: 0, safe: 1800 }); g.events.push({ k: 'back', p }); }
        else continue;
      }
      f.vx += (f.jx * acc + g.wind[0] - f.vx * drag) * s;
      f.vy += (f.jy * acc + g.wind[1] - f.vy * drag) * s;
      f.x += f.vx * s; f.y += f.vy * s;
    }
    const a = alive();
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
      const A = g.f[a[i]], B = g.f[a[j]];
      let dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy);
      if (d >= RAD * 2) continue;
      if (d < 1e-4) { dx = 1; dy = 0; d = 1; }
      const nx = dx / d, ny = dy / d, over = Math.max(0, RAD * 2 - Math.hypot(B.x - A.x, B.y - A.y)) / 2;
      A.x -= nx * over; A.y -= ny * over; B.x += nx * over; B.y += ny * over;
      const rel = (A.vx - B.vx) * nx + (A.vy - B.vy) * ny;
      if (rel > 0) {
        A.vx -= nx * rel; A.vy -= ny * rel; B.vx += nx * rel; B.vy += ny * rel;
        if (rel > 0.35) { A.hit = a[j]; A.hitAge = 0; B.hit = a[i]; B.hitAge = 0; }
      }
    }
    for (const b of g.balls) {
      b.x += b.vx * s; b.y += b.vy * s; b.life -= dt;
      for (const q of a) {
        const o = g.f[q];
        if (q === b.by || Math.hypot(o.x - b.x, o.y - b.y) > RAD + 0.045 * b.big) continue;
        const l = Math.hypot(b.vx, b.vy);
        strike(q, b.by, (b.vx / l) * b.pow, (b.vy / l) * b.pow);
        b.life = 0; g.events.push({ k: 'hit', p: q });
        break;
      }
    }
    g.balls = g.balls.filter((b) => b.life > 0);
    const fell = a.filter((p) => Math.hypot(g.f[p].x, g.f[p].y) > g.R);
    if (fell.length) {
      const before = g.outs;
      for (const p of fell) { fallOut(p); if (g.f[p].lives <= 0) { g.sum[p] += before * (g.tw.rich ?? 1); g.outs++; } }
    }
    const rest = players.filter((p) => g.f[p].lives > 0);
    if (rest.length <= 1) {
      for (const p of rest) g.sum[p] += (players.length - 1) * (g.tw.rich ?? 1);
      g.phase = 'over'; g.left = 4500; g.champ = rest[0] ?? null;
      g.events.push({ k: 'roundover', p: g.champ });
    }
  }

  g.tick = (dt) => {
    if (g.done) return;
    if (g.lastOut) g.lastOut.t += dt;
    if (g.phase === 'fight') {
      for (let left = clamp(dt, 0, 250); left > 0 && g.phase === 'fight'; left -= 16) step(Math.min(16, left));
      return;
    }
    g.left -= dt;
    if (g.left > 0) return;
    if (g.phase === 'ready') { g.phase = 'fight'; for (const p of players) g.f[p].seen = 0; g.events.push({ k: 'fight' }); }
    else if (g.round >= ROUNDS) g.done = true;
    else spawn();
  };

  g.result = () => placePoints(g.sum);
  g.view = (p) => ({ screen: 'battle', key: 't', phase: g.phase, alive: g.f[p].alive, lives: g.f[p].lives, champ: g.phase === 'over' ? g.champ : null, dizzy: false });
  spawn();
  return g;
}
