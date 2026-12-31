// «Морозко и мандарины»: ледяной лабиринт по мотивам Bad Ice Cream, но спасать друг друга можно.
import { clamp, pick, shuffle } from '../util.js';
import { writer, picker } from './write.js';

export const CW = 17, CH = 9, LEVELS = 4, LIMIT = 130000, HEARTS = 3;
export const EXTRA = [{ id: 'more', name: 'Ещё один враг' }, { id: 'fast', name: 'Враги после кофе' }, { id: 'slip', name: 'Пол намылили' }, { id: 'dark', name: 'Свет вырубило' }, { id: 'run', name: 'Еда убегает' }];
export const ASKS = [
  { k: 'food', ask: 'Нарисуй еду. Её будут собирать все', ph: 'Как называется?', max: 20, draw: 1, ideas: ['Холодец', 'Вчерашний оливье', 'Мандарин с пола', 'Бабушкин пирожок', 'Шпрота', 'Последняя котлета'] },
  { k: 'foe', ask: 'Нарисуй рожу того, кто не пускает к столу', ph: 'Как его зовут?', max: 20, draw: 1, ideas: ['Тамада Валера', 'Голодный зять', 'Тётя с вопросами', 'Сосед с дрелью', 'Диета', 'Понедельник'] },
];
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function create({ players, rng }) {
  const g = { id: 'ice', coop: 1, players, done: false, events: [], online: {}, phase: '', left: 0, round: 0, rounds: LEVELS, hearts: HEARTS, won: 0, extra: [], f: {}, foes: [], food: [], cell: [], oops: {}, saves: {}, time: LIMIT, wave: 0 };
  for (const p of players) { g.online[p] = true; g.oops[p] = g.saves[p] = 0; g.f[p] = { p, jx: 0, jy: 0 }; }
  const pen = writer({ g, players, rng, asks: ASKS, per: 2, done: () => ready() }), on = () => players.filter((p) => g.online[p]);
  const at = (x, y) => (x < 0 || y < 0 || x >= CW || y >= CH ? 2 : g.cell[y][x]), has = (x, y, o) => Math.round(o.x) === x && Math.round(o.y) === y;
  const own = (k) => { const l = g.book.filter((b) => b.k === k), a = ASKS.find((q) => q.k === k); return l.length ? l : a.ideas.map((text) => ({ text, art: [], by: null })); };

  function ready(again) {
    if (!again) { g.round++; g.kinds = shuffle(own('food'), rng).slice(0, 3); for (const text of ASKS[0].ideas) if (g.kinds.length < 3 && !g.kinds.some((q) => q.text === text)) g.kinds.push({ text, art: [], by: null }); g.faces = shuffle(own('foe'), rng); }
    g.phase = 'ready'; g.left = again ? 5000 : 8000; g.wave = 0; g.time = LIMIT; build(); g.events.push({ k: 'level' });
  }
  function build() { // узор симметричный, проходы есть всегда: лёд ломается
    g.cell = Array.from({ length: CH }, () => Array(CW).fill(0)); const mid = (CW - 1) / 2;
    for (let i = 0; i < 9 + g.round * 2; i++) { const x = Math.floor(rng() * mid), y = Math.floor(rng() * CH), v = rng() < 0.3 ? 2 : 1, len = 1 + Math.floor(rng() * 3), h = rng() < 0.5; for (let j = 0; j < len; j++) { const a = x + (h ? j : 0), b = y + (h ? 0 : j); if (a <= mid && b < CH) g.cell[b][a] = g.cell[b][CW - 1 - a] = v; } }
    for (let y = 3; y <= 5; y++) for (let x = mid - 2; x <= mid + 2; x++) g.cell[y][x] = 0;
    const l = on(); l.forEach((p, i) => { const f = g.f[p]; Object.assign(f, { x: mid - 2 + (i % 5), y: 4 + (i > 4 ? 1 : 0), tx: null, ty: null, dx: 0, dy: 1, ice: 0, safe: 2500, cd: 0 }); });
    g.foes = []; const n = Math.min(6, 1 + g.round + (l.length > 4 ? 1 : 0) + g.extra.filter((e) => e === 'more').length), kinds = ['walk', 'hunt', 'break', 'walk', 'hunt', 'break'];
    const cor = shuffle([[0, 0], [CW - 1, 0], [0, CH - 1], [CW - 1, CH - 1], [mid, 0], [mid, CH - 1]], rng);
    for (let i = 0; i < n; i++) { const [x, y] = cor[i]; g.cell[y][x] = 0; const b = g.faces[i % g.faces.length]; g.foes.push({ x, y, tx: null, ty: null, dx: 0, dy: 0, kind: kinds[i], name: b.text || 'Кто-то', art: b.art, by: b.by }); }
    serve();
  }
  function serve() { // подать еду: три волны на уровень
    g.wave++; g.food = []; const n = Math.min(18, 7 + on().length + g.round), k = g.kinds[(g.wave - 1) % g.kinds.length]; g.dish = k; let guard = 0;
    while (g.food.length < n && guard++ < 900) { const x = Math.floor(rng() * CW), y = Math.floor(rng() * CH); if (at(x, y) === 2 || g.food.some((q) => q.x === x && q.y === y) || players.some((p) => g.online[p] && Math.hypot(g.f[p].x - x, g.f[p].y - y) < 2)) continue; g.food.push({ x, y, hop: 2000 + rng() * 3000 }); }
    g.total = g.food.length; g.events.push({ k: 'serve' });
  }
  const walk = (o, sp, s, ok) => { // от клетки к клетке; true — стоит ровно в клетке
    if (o.tx === null) return true; const dx = o.tx - o.x, dy = o.ty - o.y, d = Math.abs(dx) + Math.abs(dy), m = sp * s; if (d <= m) { o.x = o.tx; o.y = o.ty; o.tx = null; return true; } o.x += Math.sign(dx) * Math.min(m, Math.abs(dx)); o.y += Math.sign(dy) * Math.min(m, Math.abs(dy)); return false;
  };
  const step = (o, dx, dy) => { o.tx = Math.round(o.x) + dx; o.ty = Math.round(o.y) + dy; };
  function chase(foe, brk) { // поиск пути к ближайшему незамороженному
    const sx = Math.round(foe.x), sy = Math.round(foe.y), seen = new Map([[sy * CW + sx, null]]), q = [[sx, sy]], goal = new Set(on().filter((p) => !g.f[p].ice).map((p) => Math.round(g.f[p].y) * CW + Math.round(g.f[p].x)));
    for (let i = 0; i < q.length; i++) { const [x, y] = q[i], id = y * CW + x; if (i && goal.has(id)) { let c = id; while (seen.get(c) !== sy * CW + sx) c = seen.get(c); return [(c % CW) - sx, Math.floor(c / CW) - sy]; } for (const [a, b] of D4) { const X = x + a, Y = y + b, k = Y * CW + X, v = at(X, Y); if (v === 2 || (v === 1 && !brk) || seen.has(k)) continue; seen.set(k, id); q.push([X, Y]); } }
    return null;
  }
  function blow(p) { // кнопка: дунуть льдом или разломать его
    const f = g.f[p]; if (f.ice || f.cd > 0) return; f.cd = 260; let x = Math.round(f.x) + f.dx, y = Math.round(f.y) + f.dy; const cells = [];
    if (at(x, y) === 1) { while (at(x, y) === 1) { cells.push([x, y]); g.cell[y][x] = 0; x += f.dx; y += f.dy; } g.events.push({ k: 'smash', p, cells }); return; }
    const busy = (X, Y) => g.foes.some((o) => has(X, Y, o) || (o.tx === X && o.ty === Y)) || on().some((q) => q !== p && (has(X, Y, g.f[q]) || (g.f[q].tx === X && g.f[q].ty === Y)));
    while (at(x, y) === 0 && !busy(x, y)) { cells.push([x, y]); g.cell[y][x] = 1; x += f.dx; y += f.dy; } if (cells.length) g.events.push({ k: 'blow', p, cells });
  }
  function play(dt) {
    const s = dt / 1000, slip = g.extra.includes('slip'), fast = g.extra.includes('fast') ? 1.3 : 1;
    for (const p of on()) {
      const f = g.f[p]; f.safe -= dt; f.cd -= dt; if (f.ice) { f.ice += dt; continue; }
      if (f.want) { f.want = 0; blow(p); }
      if (walk(f, 6.2, s)) {
        let dx = 0, dy = 0; if (Math.hypot(f.jx, f.jy) > 0.35) { if (Math.abs(f.jx) > Math.abs(f.jy)) dx = Math.sign(f.jx); else dy = Math.sign(f.jy); f.slide = 1; } else if (slip && f.slide) { dx = f.dx; dy = f.dy; }
        if (dx || dy) { f.dx = dx; f.dy = dy; if (at(f.x + dx, f.y + dy) === 0) { step(f, dx, dy); walk(f, 6.2, s * 0.5); } else f.slide = 0; }
      }
      for (const q of g.food) if (Math.hypot(q.x - f.x, q.y - f.y) < 0.6 && at(q.x, q.y) !== 1) { q.got = 1; g.events.push({ k: 'eat', p, x: q.x, y: q.y }); }
      for (const o of on()) if (g.f[o].ice > 500 && Math.hypot(g.f[o].x - f.x, g.f[o].y - f.y) < 1.15) { g.f[o].ice = 0; g.f[o].safe = 2200; g.saves[p]++; g.events.push({ k: 'save', p, q: o }); }
    }
    g.food = g.food.filter((q) => !q.got);
    if (g.extra.includes('run')) for (const q of g.food) if ((q.hop -= dt) <= 0) { q.hop = 1800 + rng() * 2600; const l = D4.filter(([a, b]) => at(q.x + a, q.y + b) === 0 && !g.food.some((z) => z.x === q.x + a && z.y === q.y + b)); if (l.length && at(q.x, q.y) === 0) { const [a, b] = pick(l, rng); q.x += a; q.y += b; } }
    for (const o of g.foes) {
      const sp = ({ walk: 3.1, hunt: 2.7, break: 2.1 }[o.kind] + g.round * 0.12) * fast; o.bite = (o.bite ?? 0) - dt; if (o.bite > 0) continue;
      if (walk(o, sp, s)) {
        let d = null; if (o.kind !== 'walk' && rng() < 0.85) d = chase(o, o.kind === 'break');
        if (!d) { const l = D4.filter(([a, b]) => at(o.x + a, o.y + b) === 0), fw = l.filter(([a, b]) => a !== -o.dx || b !== -o.dy), st = l.find(([a, b]) => a === o.dx && b === o.dy); d = st && rng() < 0.7 ? st : pick(fw.length ? fw : l, rng); }
        if (d) { o.dx = d[0]; o.dy = d[1]; const X = o.x + d[0], Y = o.y + d[1]; if (at(X, Y) === 1) { g.cell[Y][X] = 0; o.bite = 420; g.events.push({ k: 'smash', cells: [[X, Y]] }); } else if (at(X, Y) === 0) { step(o, ...d); walk(o, sp, s * 0.5); } }
      }
      for (const p of on()) { const f = g.f[p]; if (!f.ice && f.safe <= 0 && Math.hypot(o.x - f.x, o.y - f.y) < 0.62) { f.ice = 1; f.tx = null; f.x = Math.round(f.x); f.y = Math.round(f.y); g.oops[p]++; g.events.push({ k: 'freeze', p, name: o.name }); } }
    }
    if (!g.food.length) { if (g.wave < 3) serve(); else return over(true); }
    if (on().length && on().every((p) => g.f[p].ice)) return over(false);
    if ((g.time -= dt) <= 0) over(false);
  }
  function over(ok) { g.ok = ok; if (ok) g.won++; else g.hearts--; g.phase = 'over'; g.left = 5000; g.events.push({ k: 'over', ok }); }
  function choose() { const l = on(); if (!l.length) return ready(); const m = Math.max(...l.map((p) => g.oops[p])); g.pick = picker(g, pick(l.filter((p) => g.oops[p] === m), rng), shuffle(EXTRA.filter((e) => e.id === 'more' || !g.extra.includes(e.id)), rng).slice(0, 3)); g.phase = 'pick'; g.left = 9000; }
  const chosen = (o) => { g.extra = [...g.extra.slice(-1), o.id]; g.events.push({ k: 'twist' }); ready(); };

  g.input = (p, m) => {
    const f = g.f[p]; if (!f) return; if (g.phase === 'write') return pen.input(p, m);
    if (g.phase === 'pick') { const o = m.t === 'pick' && p === g.pick.who && g.pick.opts.find((q) => q.id === m.id); if (o) chosen(o); return; }
    if (m.t === 'joy') { f.jx = clamp(Number(m.x) || 0, -1, 1); f.jy = clamp(Number(m.y) || 0, -1, 1); f.seen = 0; } else if (m.t === 'btn') { f.seen = 0; if (m.on && !f.btn) f.want = 1; f.btn = !!m.on; }
  };
  g.setOnline = (p, v) => {
    if (!(p in g.online) || g.online[p] === v) return; g.online[p] = v; const f = g.f[p]; f.jx = f.jy = 0;
    if (g.phase === 'write') pen.check(); else if (v && f.x !== undefined) { f.ice = 0; f.safe = 2500; f.tx = null; f.x = Math.round(f.x); f.y = Math.round(f.y); } if (v && g.phase !== 'write' && (f.x === undefined || at(Math.round(f.x), Math.round(f.y)))) Object.assign(f, { x: 8, y: 4, tx: null, ty: null, dx: 0, dy: 1, ice: 0, safe: 2500, cd: 0 }), g.cell[4] && (g.cell[4][8] = 0);
  };
  g.tick = (dt) => {
    if (g.done) return; if (g.phase === 'write') return pen.tick(dt);
    if (g.phase === 'play') { for (const p of players) { const f = g.f[p]; f.seen = (f.seen ?? 0) + dt; if (f.seen > 1200) f.jx = f.jy = 0; } for (let l = clamp(dt, 0, 250); l > 0 && g.phase === 'play'; l -= 16) play(Math.min(16, l)); return; }
    g.left -= dt; if (g.left > 0) return;
    if (g.phase === 'ready') { g.phase = 'play'; g.events.push({ k: 'go' }); }
    else if (g.phase === 'over') { if (!g.ok && g.hearts > 0) ready(true); else if (g.hearts <= 0 || g.round >= LEVELS) g.done = true; else ready(); }
    else if (g.phase === 'pick') chosen(pick(g.pick.opts, rng));
  };
  g.stars = () => (g.won >= LEVELS ? 3 : g.won >= 2 ? 2 : g.won ? 1 : 0);
  g.result = () => Object.fromEntries(players.map((p) => [p, g.stars()]));
  g.timer = () => (g.phase === 'play' ? g.time : g.left);
  g.view = (p) => (g.phase === 'write' ? pen.view(p) : g.phase === 'pick' ? g.pick.view(p) : { screen: 'ice', phase: g.phase, frozen: !!g.f[p].ice, hearts: g.hearts, ok: g.phase === 'over' ? g.ok : null });
  return g;
}
