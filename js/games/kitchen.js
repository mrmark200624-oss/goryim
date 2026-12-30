import { placePoints } from '../match.js';
import { clamp, range, pick } from '../util.js';

// Еда падает с неба, у каждого таз. Кто больше поймал, тот и повар.
export const LINE = 0.82, WAVES = [
  { name: 'Лови еду!' }, { name: 'Осторожно, носки', sock: 0.22 }, { name: 'Трубопад!', pipe: 0.3, sock: 0.08, fast: 1.15 },
  { name: 'Гусь угощает', gold: 0.16, pipe: 0.12, fast: 1.2 }, { name: 'Финал: всё ×2', gold: 0.07, pipe: 0.2, sock: 0.12, fast: 1.4, rich: 2 },
];
const FOOD = ['egg', 'sausage', 'pea', 'carrot', 'cucumber', 'mandarin'], WAVE = 50000, BREAK = 6000;
export const COST = { gold: 5, pipe: -3, sock: -2 };

export function create({ players, rng }) {
  const g = { id: 'kitchen', players, done: false, events: [], online: {}, phase: 'ready', left: 4500, wave: 0, waves: WAVES.length, items: [], f: {}, seq: 0, next: 0, t: 0 };
  players.forEach((p, i) => { g.online[p] = true; const x = (i + 0.5) / players.length; g.f[p] = { x, to: x, score: 0, stun: 0, big: 0, mag: 0, v: 0 }; });
  const go = (phase, ms) => { g.phase = phase; g.left = ms; g.events.push({ k: phase }); };
  const wide = (f) => (f.big > 0 ? 0.095 : 0.052);

  function spawn() {
    const w = WAVES[g.wave], r = rng(); let k = pick(FOOD, rng), a = w.pipe ?? 0.06;
    if (r < a) k = 'pipe'; else if (r < (a += w.sock ?? 0)) k = 'sock'; else if (r < (a += w.gold ?? 0.04)) k = 'gold'; else if (r < a + 0.035) k = rng() < 0.5 ? 'magnet' : 'bowl';
    g.items.push({ id: ++g.seq, k, x: range(rng, 0.05, 0.95), y: -0.12, v: range(rng, 0.3, 0.42) * (w.fast ?? 1) * (k === 'pipe' ? 1.25 : 1), r: range(rng, -3, 3) });
  }
  function take(p, it) {
    const f = g.f[p], rich = WAVES[g.wave].rich ?? 1; let d = 0;
    if (it.k === 'magnet') f.mag = 6000; else if (it.k === 'bowl') f.big = 7000; else d = (COST[it.k] ?? 1) * rich;
    if (it.k === 'pipe') f.stun = 1300;
    f.score = Math.max(0, f.score + d); g.events.push({ k: 'take', p, it: it.k, d, x: f.x });
  }

  g.input = (p, m) => { if (m.t === 'x' && g.f[p] && Number.isFinite(m.x)) g.f[p].to = clamp(m.x, 0.03, 0.97); };
  g.setOnline = (p, on) => { if (p in g.online) g.online[p] = on; };

  g.tick = (dt) => {
    if (g.done) return;
    g.left -= dt; g.t += dt; const s = dt / 1000;
    for (const p of players) {
      const f = g.f[p]; for (const k of ['stun', 'big', 'mag']) f[k] = Math.max(0, f[k] - dt);
      const d = f.stun ? 0 : clamp(f.to - f.x, -1.25 * s, 1.25 * s); f.x += d; f.v = d / s;
    }
    if (g.phase === 'play') {
      g.next -= dt;
      if (g.next <= 0 && g.left > 2500) { spawn(); g.next = (1250 / players.length + 90) / (WAVES[g.wave].fast ?? 1); }
      for (const it of g.items) {
        const was = it.y; it.y += it.v * s;
        if (COST[it.k] === undefined || it.k === 'gold') for (const p of players) { const f = g.f[p]; if (f.mag > 0 && Math.abs(f.x - it.x) < 0.2 && it.y > 0.25) it.x += clamp(f.x - it.x, -0.5 * s, 0.5 * s); }
        if (was < LINE && it.y >= LINE) {
          const near = players.filter((p) => g.online[p] && !g.f[p].stun && Math.abs(g.f[p].x - it.x) < wide(g.f[p])).sort((a, b) => Math.abs(g.f[a].x - it.x) - Math.abs(g.f[b].x - it.x) || g.f[a].score - g.f[b].score)[0]; // поровну — отстающему
          if (near) { take(near, it); it.gone = 1; }
        }
        if (it.y > 1.08) { it.gone = 1; g.events.push({ k: 'floor', it: it.k, x: it.x }); }
      }
      g.items = g.items.filter((i) => !i.gone);
    }
    if (g.left > 0) return;
    if (g.phase === 'ready') go('play', WAVE);
    else if (g.phase === 'play') { g.items = []; g.wave + 1 < WAVES.length ? go('break', BREAK) : go('over', 5000); }
    else if (g.phase === 'break') { g.wave++; g.next = 0; go('play', WAVE); }
    else g.done = true;
  };

  g.result = () => placePoints(Object.fromEntries(players.map((p) => [p, g.f[p].score])));
  g.view = (p) => { const f = g.f[p], all = players.map((q) => g.f[q].score); return { screen: 'kitchen', key: 'k', phase: g.phase, score: f.score, place: all.filter((v) => v > f.score).length + 1, stun: f.stun > 0, big: f.big > 0, mag: f.mag > 0 }; };
  return g;
}
