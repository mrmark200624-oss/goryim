// «Оборона ёлки»: орда идёт на ёлку, а монстров нарисовали сами игроки. По мотивам Boxhead.
import { clamp, pick, range, shuffle } from '../util.js';
import { writer } from './write.js';

export const WAVES = 6, TREE = [960, 590], LIFE = 3;
export const TRAITS = [['fast', 'Быстрый'], ['fat', 'Жирный'], ['spit', 'Плюётся'], ['split', 'Делится']];
export const ASKS = [{ k: 'mon', ask: 'Нарисуй монстра. Он нападёт на вас', ph: 'Как его зовут?', max: 20, draw: 1, traits: TRAITS, ideas: ['Тёща из Сызрани', 'Утро 1 января', 'Налоговая', 'Бывшая', 'Коллектор Гена', 'Салат с того года', 'Будильник', 'Кринж'] },
  { k: 'cry', ask: 'Что орут монстры, когда бегут?', ph: 'Где моя доля?!', max: 26, ideas: ['Где моя доля?!', 'А мы без звонка!', 'Танцуют все!', 'Ты когда женишься?', 'Отдай мандарины!', 'С наступающим!'] }];
export const GIFTS = [{ id: 'triple', name: 'Три снежка сразу' }, { id: 'big', name: 'Снежки с арбуз' }, { id: 'rate', name: 'Пулемёт' }, { id: 'boots', name: 'Быстрые валенки' }, { id: 'pierce', name: 'Снежок насквозь' }, { id: 'cold', name: 'Морозит врагов' }, { id: 'heart', name: 'Лишняя жизнь' }, { id: 'tree', name: 'Подлечить ёлку' }];

export function create({ players, rng }) {
  const g = { id: 'horde', coop: 1, players, done: false, events: [], online: {}, phase: '', left: 0, round: 0, rounds: WAVES, tree: 100, f: {}, mobs: [], shots: [], spits: [], oops: {}, kills: {}, saves: {}, won: 0, boss: null, t: 0 };
  players.forEach((p, i) => { g.online[p] = true; g.oops[p] = g.kills[p] = g.saves[p] = 0; const a = (i / players.length) * 6.28; g.f[p] = { p, jx: 0, jy: 0, dx: Math.cos(a), dy: Math.sin(a), x: TREE[0] + Math.cos(a) * 230, y: TREE[1] + Math.sin(a) * 170, life: LIFE, max: LIFE, down: 0, safe: 0, cd: 0, up: {} }; });
  const pen = writer({ g, players, rng, asks: ASKS, per: 2, done: () => { cast(); ready(); } }), on = () => players.filter((p) => g.online[p]), up = () => on().filter((p) => !g.f[p].down);
  let uid = 0;
  function cast() { const own = g.book.filter((b) => b.k === 'mon'), extra = shuffle(ASKS[0].ideas, rng).map((text, i) => ({ text, art: [], trait: TRAITS[i % 4][0], by: null })); g.cast = [...shuffle(own, rng), ...extra].slice(0, Math.max(5, own.length)).map((b) => ({ name: b.text || 'Безымянный', art: b.art, trait: b.trait, by: b.by })); g.cries = [...g.book.filter((b) => b.k === 'cry').map((b) => b.text), ...ASKS[1].ideas].filter(Boolean).slice(0, 6); }
  function ready() {
    g.round++; g.phase = 'ready'; g.left = 8000; g.shots = []; g.spits = []; g.mobs = []; const n = Math.max(1, on().length), last = g.round === WAVES;
    g.star = g.cast[(g.round - 1) % g.cast.length]; g.line = pick(g.cries, rng); g.queue = []; g.boss = null;
    const known = g.cast.slice(0, g.round), count = last ? 8 + n * 4 : 6 + n * 2.5 + g.round * (2 + n * 1.2);
    for (let i = 0; i < count; i++) g.queue.push({ m: rng() < 0.55 ? g.star : pick(known, rng), at: 600 + (i / count) * (19000 + g.round * 1500) + range(rng, 0, 500) }); if (last) g.queue.push({ m: g.star, at: 1200, boss: 1 });
    g.total = g.queue.length; g.t = 0; for (const p of on()) { const f = g.f[p]; if (f.down) { f.down = 0; f.life = Math.ceil(f.max / 2); } }
    g.events.push({ k: 'wave' });
  }
  function spawn(m, o = {}) {
    const a = range(rng, 0, 6.28), t = m.trait, n = on().length, sc = o.small ? 0.6 : o.boss ? 3 : t === 'fat' ? 1.5 : 1, hp = (o.boss ? 50 * n + 30 : o.small ? 1 : t === 'fat' ? 5 : t === 'fast' ? 1.4 : 2.4) * (1 + g.round * 0.22);
    const b = { id: ++uid, m, x: o.x ?? clamp(960 + Math.cos(a) * 1300, -70, 1990), y: o.y ?? clamp(600 + Math.sin(a) * 900, 130, 1150), hp, max: hp, sc, r: 46 * sc, sp: (o.boss ? 46 : t === 'fast' ? 168 : t === 'fat' ? 62 : 98) * (o.small ? 1.35 : 1) * (1 + g.round * 0.03), boss: !!o.boss, small: !!o.small, hurt: 0, cold: 0, cd: 1500, say: rng() < 0.22 || o.boss ? pick(g.cries, rng) : null, age: 0 };
    g.mobs.push(b); if (o.boss) g.boss = b; return b;
  }
  function hit(b, d, p) {
    b.hp -= d; b.hurt = 140; if (b.hp > 0) return; b.dead = 1; g.kills[p]++; g.events.push({ k: 'kill', p, x: b.x, y: b.y, boss: b.boss, color: b.id });
    if ((b.m.trait === 'split' || b.boss) && !b.small) for (let i = 0; i < (b.boss ? 6 : 2); i++) spawn(b.m, { small: 1, x: b.x + range(rng, -50, 50), y: b.y + range(rng, -40, 40) });
  }
  function hurt(p) { const f = g.f[p]; if (f.safe > 0 || f.down) return; f.life--; f.safe = 1300; g.events.push({ k: 'ouch', p }); if (f.life <= 0) { f.down = 1; f.help = 0; g.oops[p]++; g.events.push({ k: 'down', p }); } }
  function fire(p) {
    const f = g.f[p], u = f.up; if (f.cd > 0) return; f.cd = 330 * 0.68 ** (u.rate ?? 0); let b = null, bd = 620; // целиться помогает игра
    for (const m of g.mobs) { const d = Math.hypot(m.x - f.x, m.y - f.y) - m.r, k = d - ((m.x - f.x) * f.dx + (m.y - f.y) * f.dy) / Math.max(d, 1) * 90; if (d < 620 && k < bd) { bd = k; b = m; } }
    const a = b ? Math.atan2(b.y - f.y, b.x - f.x) : Math.atan2(f.dy, f.dx), n = 1 + 2 * (u.triple ?? 0); if (b) { f.ax = Math.cos(a); f.ay = Math.sin(a); }
    for (let i = 0; i < n; i++) { const q = a + (i - (n - 1) / 2) * 0.2; g.shots.push({ p, x: f.x + Math.cos(q) * 40, y: f.y + Math.sin(q) * 40, vx: Math.cos(q) * 900, vy: Math.sin(q) * 900, r: 14 + 13 * (u.big ?? 0), d: 1 + 0.8 * (u.big ?? 0), left: 760, pass: u.pierce ?? 0, cold: u.cold ?? 0, seen: [] }); } g.events.push({ k: 'throw', p });
  }
  function step(dt) {
    const s = dt / 1000; g.t += dt; while (g.queue.length && g.queue.some((q) => q.at <= g.t)) { const i = g.queue.findIndex((q) => q.at <= g.t), [q] = g.queue.splice(i, 1); spawn(q.m, { boss: q.boss }); if (q.boss) g.events.push({ k: 'boss' }); }
    if (!g.mobs.length && g.queue.length) { const d = Math.min(...g.queue.map((q) => q.at)) - g.t; if (d > 500) for (const q of g.queue) q.at -= d - 500; } // не стоим без дела
    for (const p of on()) {
      const f = g.f[p]; f.safe -= dt; f.cd -= dt;
      if (f.down) { f.down += dt; const pal = up().some((q) => Math.hypot(g.f[q].x - f.x, g.f[q].y - f.y) < 115); if (pal) f.help += dt; if (f.help > 1200 || f.down > 11000) { f.down = 0; f.life = f.help > 1200 ? 2 : 1; f.safe = 2000; g.events.push({ k: 'up', p }); if (f.help > 1200) { const q = up().find((z) => z !== p && Math.hypot(g.f[z].x - f.x, g.f[z].y - f.y) < 125); if (q) g.saves[q]++; } } continue; }
      const v = 330 * (1 + 0.28 * (f.up.boots ?? 0)); f.x = clamp(f.x + f.jx * v * s, 50, 1870); f.y = clamp(f.y + f.jy * v * s, 190, 1030); if (Math.hypot(f.jx, f.jy) > 0.25) { const l = Math.hypot(f.jx, f.jy); f.dx = f.jx / l; f.dy = f.jy / l; }
      const dx = f.x - TREE[0], dy = (f.y - TREE[1]) * 1.4, d = Math.hypot(dx, dy); if (d < 95 && d > 0) { f.x = TREE[0] + (dx / d) * 95; f.y = TREE[1] + (dy / d) * 95 / 1.4; }
      if (f.btn) fire(p);
    }
    for (const q of g.shots) { q.x += q.vx * s; q.y += q.vy * s; q.left -= dt; for (const b of g.mobs) { if (b.dead || q.left <= 0 || q.seen.includes(b.id) || Math.hypot(b.x - q.x, b.y - q.y) > b.r + q.r) continue; q.seen.push(b.id); if (q.cold) b.cold = 1600; if (!b.boss) { b.x += q.vx * 0.022; b.y += q.vy * 0.022; } hit(b, q.d, q.p); g.events.push({ k: 'hit' }); if (q.pass-- <= 0) q.left = 0; } }
    g.shots = g.shots.filter((q) => q.left > 0);
    for (const b of g.mobs) {
      if (b.dead) continue; b.hurt -= dt; b.cold -= dt; b.cd -= dt; b.age += dt; const near = up().map((p) => [Math.hypot(g.f[p].x - b.x, g.f[p].y - b.y), p]).sort((x, y) => x[0] - y[0])[0], aim = near && near[0] < 250 + b.r ? [g.f[near[1]].x, g.f[near[1]].y] : TREE;
      const dx = aim[0] - b.x, dy = aim[1] - b.y, d = Math.hypot(dx, dy) || 1, stop = b.m.trait === 'spit' && !b.boss && !b.small && d < 330, v = b.sp * (b.cold > 0 ? 0.45 : 1); if (!stop && d > 20) { b.x += (dx / d) * v * s; b.y += (dy / d) * v * s; }
      if ((b.m.trait === 'spit' || b.boss) && b.cd <= 0 && d < 700) { b.cd = b.boss ? 1700 : 2400; for (let i = 0; i < (b.boss ? 5 : 1); i++) { const a = Math.atan2(dy, dx) + (i - (b.boss ? 2 : 0)) * 0.32; g.spits.push({ x: b.x, y: b.y, vx: Math.cos(a) * 270, vy: Math.sin(a) * 270, left: 2600 }); } g.events.push({ k: 'spit' }); }
      if (near && near[0] < b.r + 24) hurt(near[1]);
      if (Math.hypot(b.x - TREE[0], (b.y - TREE[1]) * 1.2) < b.r + 62) { if (b.boss) { b.gnaw = (b.gnaw ?? 0) + dt; if (b.gnaw > 700) { b.gnaw = 0; g.tree -= 7; g.events.push({ k: 'tree' }); } } else { b.dead = 1; g.tree -= b.small ? 3 : b.m.trait === 'fat' ? 11 : 6; g.events.push({ k: 'tree' }); } }
    }
    for (let i = 0; i < g.mobs.length; i++) for (let j = i + 1; j < g.mobs.length; j++) { const a = g.mobs[i], b = g.mobs[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, o = (a.r + b.r) * 0.8 - d; if (o > 0) { const wa = b.boss ? 1 : a.boss ? 0 : 0.5; a.x -= (dx / d) * o * wa * 0.3; a.y -= (dy / d) * o * wa * 0.3; b.x += (dx / d) * o * (1 - wa) * 0.3; b.y += (dy / d) * o * (1 - wa) * 0.3; } }
    for (const q of g.spits) { q.x += q.vx * s; q.y += q.vy * s; q.left -= dt; for (const p of up()) if (Math.hypot(g.f[p].x - q.x, g.f[p].y - 30 - q.y) < 46) { hurt(p); q.left = 0; } if (Math.hypot(q.x - TREE[0], q.y - TREE[1]) < 70) { g.tree -= 2; q.left = 0; g.events.push({ k: 'tree' }); } }
    g.spits = g.spits.filter((q) => q.left > 0); g.mobs = g.mobs.filter((b) => !b.dead);
    if (g.tree <= 0) { g.tree = 0; return over(false); } if (!g.mobs.length && !g.queue.length) { g.won++; over(true); }
  }
  function over(ok) { g.ok = ok; g.phase = 'over'; g.left = ok && g.round < WAVES ? 4000 : 6000; g.spits = []; g.events.push({ k: 'over', ok }); }
  function gifts() { g.phase = 'gift'; g.left = 20000; g.offer = {}; g.took = {}; for (const p of players) g.offer[p] = shuffle(GIFTS.filter((q) => q.id !== 'tree' || g.tree < 80), rng).slice(0, 3); g.events.push({ k: 'gifts' }); }
  function take(p, id) { const o = g.offer[p]?.find((q) => q.id === id); if (!o || g.took[p]) return; g.took[p] = o; const f = g.f[p]; f.up[id] = (f.up[id] ?? 0) + 1; if (id === 'heart') { f.max++; f.life = f.max; } else f.life = Math.min(f.max, f.life + 1); if (id === 'tree') g.tree = Math.min(100, g.tree + 25); g.events.push({ k: 'took', p }); if (on().every((q) => g.took[q])) g.left = Math.min(g.left, 1300); }

  g.input = (p, m) => {
    const f = g.f[p]; if (!f) return; if (g.phase === 'write') return pen.input(p, m); if (g.phase === 'gift') { if (m.t === 'pick') take(p, m.id); return; }
    if (m.t === 'joy') { let x = Number(m.x) || 0, y = Number(m.y) || 0; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } f.jx = x; f.jy = y; f.seen = 0; } else if (m.t === 'btn') { f.btn = !!m.on; f.seen = 0; }
  };
  g.setOnline = (p, v) => { if (!(p in g.online) || g.online[p] === v) return; g.online[p] = v; g.f[p].jx = g.f[p].jy = 0; g.f[p].btn = false; if (g.phase === 'write') pen.check(); };
  g.tick = (dt) => {
    if (g.done) return; if (g.phase === 'write') return pen.tick(dt);
    if (g.phase === 'live') { for (const p of players) { const f = g.f[p]; f.seen = (f.seen ?? 0) + dt; if (f.seen > 1200) { f.jx = f.jy = 0; f.btn = false; } } for (let l = clamp(dt, 0, 250); l > 0 && g.phase === 'live'; l -= 16) step(Math.min(16, l)); return; }
    g.left -= dt; if (g.left > 0) return;
    if (g.phase === 'ready') { g.phase = 'live'; g.events.push({ k: 'go' }); } else if (g.phase === 'over') { if (!g.ok || g.round >= WAVES) g.done = true; else gifts(); }
    else if (g.phase === 'gift') { for (const p of on()) if (!g.took[p]) take(p, g.offer[p][0].id); ready(); }
  };
  g.stars = () => (g.won >= WAVES ? 3 : g.won >= 4 ? 2 : g.won >= 2 ? 1 : 0);
  g.result = () => Object.fromEntries(players.map((p) => [p, g.stars()]));
  g.view = (p) => { if (g.phase === 'write') return pen.view(p); if (g.phase === 'gift') return { screen: 'pick', mine: true, each: 1, who: p, took: g.took[p]?.name ?? null, opts: g.offer[p] }; const f = g.f[p]; return { screen: 'horde', phase: g.phase, life: f.life, down: !!f.down, ok: g.phase === 'over' ? g.ok : null }; };
  return g;
}
