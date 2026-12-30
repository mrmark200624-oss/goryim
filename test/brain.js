// Боты, которые умеют проходить комнаты «Все к ёлке!». Нужны, чтобы доказать, что каждую комнату можно пройти, и для игры в одиночку.
const PW = 58, F = 940;
export function brain(g, p, skill = 1) { // → { x, on }
  const f = g.f[p], R = g.room, idle = { x: 0, on: false }; if (g.phase !== 'play') return idle;
  const s = g.flip ? -1 : 1, L = (o) => (g.flip ? 1920 - o.x - (o.w ?? 0) : o.x), inv = g.tw?.id === 'flip' ? -1 : 1, D = R.door, K = R.key;
  if (R.giant) return giant();
  if (f.st !== 'live') return idle;
  const live = g.players.filter((q) => g.online[q] && g.f[q].st !== 'in').reverse(), me = live.indexOf(p), x = L(f), feet = f.y + f.h, out = (d, on) => ({ x: d * s * inv, on: !!on });
  f.ai ??= { j: 0 }; const ai = f.ai, solids = R.solids.filter((o) => o.on);
  const top = (px) => { let t = 2000; for (const o of [...solids, ...R.boxes]) { const l = L(o); if (px > l && px < l + o.w && o.y >= feet - 6 && o.y < t) t = o.y; } return t; };
  const wall = (d) => [...solids, ...R.boxes].some((o) => { const l = L(o), q = d > 0 ? l - x - PW : x - l - o.w; return q > -2 && q < 46 && o.y < feet - 4 && o.y + o.h > f.y + 4; });
  const hold = () => f.vy < 0 || f.buf > 0;
  function go(tx, o = {}) {
    if (R.t - (ai.call ?? 0) > 120) ai.t = R.t; ai.call = R.t;
    const d = tx - x; if (Math.abs(d) < (o.near ?? 8)) ai.t = R.t; if (Math.abs(d) < (o.near ?? 8)) return out(0, hold()); const dir = Math.sign(d);
    if (Math.abs(x - (ai.x ?? -99)) > 6) { ai.x = x; ai.t = R.t; } if (R.t - ai.t > 700 && !R.grandpa) { if (f.ground) { ai.t = R.t - 500 - Math.random() * 200; return out(dir, !f.btn); } return out(dir, true); }
    const edge = f.ground && !o.nojump && top(dir > 0 ? x + PW + 12 : x - 12) > feet + 150, jump = f.ground && !o.nojump && (edge || wall(dir) || o.jump);
    return out(dir, jump ? !f.btn : hold());
  }
  const pal = (q) => g.f[live[q]];
  const danger = () => { // прыжок через ком, пережидание сосульки
    for (const b of R.balls) { const bx = g.flip ? 1920 - b.x : b.x; const q = bx - x - PW / 2; if (q > -40 && q < 150) return 'jump'; }
    return '';
  };
  if (danger() === 'jump' && f.ground) return out(0, !f.btn);
  if (R.grandpa && (R.grandpa.st !== 'sleep' || R.grandpa.left < 60)) { if (R.grandpa.st === 'awake' || R.grandpa.left < 780 - (f.ground ? 0 : 0)) return out(0, false); }
  const icy = R.falls.find((i) => { const l = g.flip ? 1920 - i.x - i.w : i.x; return i.wait < 420 && i.y < 900 && l + i.w > x + PW - 4 && l < x + PW + 130; });
  if (icy && f.ground) return out(0, false);

  if (R.rope && !f.ground && feet > F - 5) return out(1, !f.btn);
  if (R.rain && f.ground && Math.random() < 0.015) return out(0, false);
  // Особые комнаты
  if (R.id === 'tower') {
    const w = R.solids.find((o) => o.gate), wx = L(w), hop = R.k; if (!w.sink) {
      if (x > wx) return go(L(R.plates[0]) + 20);
      if (!hop) return go(L(R.plates[0]) + 20); if (me < hop) { const slot = wx - PW - 3; if (me === 0) return go(slot, { near: 3 }); return climb(pal(me - 1), slot); }
      if (me === hop) return climb(pal(me - 1), wx - PW - 3, true, w);
      return go(wx - 640 - me * 64, { near: 20, nojump: 1 });
    }
  }
  function climb(q, slot, over, w) {
    const qx = L(q), ready = q.ground && Math.abs(qx - slot) < 12;
    if (over && f.ground === q) { ai.j = 1; return out(1, !f.btn); }
    if (over && feet < w.y + 40 && !f.ground) return out(1, true);
    if (f.ground === q) return out(Math.abs(qx - x) > 6 ? Math.sign(qx - x) : 0, false);
    const crate = R.solids.find((o) => o.crate), step = crate && L(crate) + crate.w - PW - 4;
    if (!f.ground) return out(Math.abs(slot - x) < 10 ? 0 : feet <= q.y + 20 || x < slot - 74 || crate ? Math.sign(slot - x) : 0, true);
    const base = crate ? step : slot - 128; if (!ready) return go(slot - 260 - me * 64, { near: 20, nojump: 1 }); if (Math.abs(x - base) > 14) return go(base, { near: 12, nojump: crate && x > step - 40 }); return out(1, !f.btn);
  }
  if (R.id === 'box') { const b = R.boxes[0]; if (b.y < F - 40) { if (x > L(b) + b.w - 30) return out(-1, f.ground ? !f.btn : true); if (x > L(b) - PW && feet <= b.y + 5) return out(-1, false); return out(1, false); } }
  if (R.id === 'plates' && !R.plates.at(-1).latch) {
    if (x > L(R.solids.find((o) => o.gate)) + 20) return go(L(R.plates.at(-1)) + 20, { near: 20 });
    if (me === 0) return go(R.solids.find((o) => o.gate).y > F - 5 || g.room.n === 1 ? 1540 : 1240, { nojump: feet < F - 5 });
    if (me <= R.hold) { const q = R.plates[R.hold - me], tx = L(q) + 26, up = q.y < F - 60; if (R.t - (ai.t ?? 0) > 700) return go(tx); if (up && feet > q.y + 20) { const lo = L(q) - 28; if (!f.ground) return out(x + PW < lo + 4 && feet > q.y + 16 ? 0 : Math.sign(tx - x), true); if (x > lo - PW - 30 && x < lo + 164) return out(-1, false); if (x < lo - PW - 40 && x > lo - PW - 100) return out(1, !f.btn); return go(lo - PW - 70, { near: 12 }); } return go(tx, { near: 16 }); }
    return go(150 + me * 64, { nojump: 1, near: 20 });
  }
  if (R.id === 'bridge') {
    const [a, b] = R.plates, right = live.filter((q) => L(g.f[q]) > 1180).length; const keep = live.length - 1;
    if (live.length > 1 && !(D.open && live.every((q) => L(g.f[q]) > 1190))) {
      if (me === keep) { const helper = L(g.f[live[0]]) > 1200 && b.down; if (!helper && x < 700) return go(L(a) + 26, { near: 16 }); if (right < keep && x < 700) return go(L(a) + 26, { near: 16 }); return x < 700 && !b.down ? go(L(a) + 26, { near: 16 }) : go(L(b) + 200, { nojump: 1 }); }
      if (me === 0 && L(g.f[live[keep]]) < 1190) return x < 700 && !a.down ? go(620, { nojump: 1 }) : go(L(b) + 26, { near: 16, nojump: x > 660 && x < 1200 });
      if (x < 1200 && !a.down && !b.down && x < 720) return go(640 - me * 62, { nojump: 1, near: 20 }); if (x < 1190) return go(1260 + me * 62, { nojump: 1 });
    }
  }
  if (R.id === 'lift' && feet > R.top + 10) {
    const o = R.solids.find((q) => q.lift), l = L(o), slots = Math.floor((o.w - 6) / PW); // первые внизу, остальные к ним на головы
    if (o.y < F - 4 && f.ground !== o && !live.some((q) => g.f[q] === f.ground)) return go(l - 90 - me * 62, { nojump: 1, near: 20 });
    if (me < slots) { const tx = l + o.w - PW - 4 - me * (PW + 3); return go(tx, { near: 4 }); }
    const q = pal(me - slots), qx = L(q); if (f.ground === q || (feet < F - 40 && f.ground)) return out(0, false);
    if (!f.ground) return out(Math.abs(qx - x) < 12 ? 0 : feet < q.y + 30 || x < qx - 80 ? Math.sign(qx - x) : 0, true);
    if (o.have < me && live.slice(0, slots).some((r) => g.f[r].ground !== o)) return go(l - 100 - me * 62, { nojump: 1, near: 20 });
    if (live.slice(0, me).some((r) => g.f[r].ground === R.solids[0])) return go(l - 100 - (me - slots) * 62, { nojump: 1, near: 20 });
    return x < l - 64 ? go(l - 62, { nojump: 1 }) : out(1, !f.btn);
  }
  if (R.id === 'lift' && feet <= R.top + 10 && x < 1010) return out(1, false);

  // Общая концовка: ключ → дверь → все внутрь
  if (R.rope && !D.open) { // связанные идут кучно: передний ждёт заднего
    const last = Math.min(...live.map((q) => L(g.f[q]))), lead = Math.max(...live.map((q) => L(g.f[q])));
    if (x > last + 150 + me * 0 && x === lead && x < 1350 && f.ground && Math.random() < 0.96) return out(0, false);
  }
  if (!D.open) {
    if (K.by === p) return go(L(D) + 20);
    if (!K.by) { const seek = live.map((q) => [Math.abs(L(g.f[q]) - L(K)), q]).sort((a, b) => a[0] - b[0])[0][1]; if (seek === p || R.rope || R.thinrun) { const kx = L(K) - PW / 2, near = Math.abs(kx - x) < 24; if (near && f.ground) return out(0, !f.btn); if (near) return out(0, true); return go(kx, { near: 10 }); } }
    if (R.id === 'crumble' && x < 400) return go(320 - me * 30, { nojump: 1, near: 20 });
    if (x > L(D) - 300 && !wall(1)) return go(L(D) - 90 - me * 62, { near: 30, nojump: 1 }); return go(L(D) - 90 - me * 62, { near: 30 });
  }
  return go(L(D) + 22, { jump: Math.random() < 0.02 });

  function giant() {
    const b = g.big, r = g.role[p]; if (!b || !r) return idle; const bx = L(b), bf = b.y + b.h, tx = !K.by && !D.open ? L(K) - b.w / 2 : L(D) + 8, dir = Math.abs(tx - bx) < 16 ? 0 : Math.sign(tx - bx);
    const t = (px) => { let q = 2000; for (const o of R.solids) { const l = L(o); if (px > l && px < l + o.w && o.y >= bf - 6) q = Math.min(q, o.y); } return q; };
    const ob = R.solids.some((o) => { const l = L(o), q = dir > 0 ? l - bx - b.w : bx - l - o.w; return dir && q > -2 && q < 50 && o.y < bf - 4; }), edge = dir && t(dir > 0 ? bx + b.w + 14 : bx - 14) > bf + 100;
    const jump = b.ground ? (ob || edge || (!dir && !K.by)) && !b.was : b.vy < 0, S2 = dir * s * inv; const wantL = S2 < 0, wantR = S2 > 0;
    if (r === 'LRJ') return { x: S2, on: jump }; if (r === 'LJ') return { x: wantL ? -1 : 0, on: jump }; return { x: 0, on: r === 'L' ? wantL : r === 'R' ? wantR : jump };
  }
}
export function steer(g, p) { const a = brain(g, p); g.input(p, { t: 'joy', x: a.x, y: 0 }); g.input(p, { t: 'btn', on: a.on }); }
// Лабиринт: бежать к ближней еде, обходить врагов, размораживать своих. skill 0…1 — доля разумных решений.
export function iceBot(g, p, skill = 1) {
  if (g.phase !== 'play') return; const f = g.f[p]; if (f.ice || (f.aiAt ?? 0) > g.time && f.aiAt - g.time < 60) return; f.aiAt = g.time; const CW = 17, CH = 9, sx = Math.round(f.x), sy = Math.round(f.y), D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const cell = (x, y) => (x < 0 || y < 0 || x >= CW || y >= CH ? 2 : g.cell[y][x]), foe = (x, y) => Math.min(...g.foes.map((o) => Math.abs(o.x - x) + Math.abs(o.y - y)), 99), me = g.players.indexOf(p);
  if (Math.random() > skill * 0.5 + 0.5) { const [x, y] = D[Math.floor(Math.random() * 4)]; g.input(p, { t: 'joy', x, y }); return; }
  const dist = new Map([[sy * CW + sx, 0]]), from = new Map(), open = [[0, sx, sy]]; let best = null, bs = 1e9;
  while (open.length) { open.sort((a, b) => a[0] - b[0]); const [d, x, y] = open.shift(), id = y * CW + x; if (d > dist.get(id)) continue; const food = g.food.some((q) => q.x === x && q.y === y), ice = g.players.some((q) => g.online[q] && g.f[q].ice > 500 && Math.abs(g.f[q].x - x) + Math.abs(g.f[q].y - y) <= 1);
    if (id !== sy * CW + sx && (food || ice)) { const c = d - (ice ? 6 : 0) + ((x * 7 + y * 3 + me * 5) % 5) * 0.6; if (c < bs) { bs = c; best = id; } }
    for (const [a, b] of D) { const X = x + a, Y = y + b, v = cell(X, Y); if (v === 2) continue; const k = Y * CW + X, q = foe(X, Y), c = d + 1 + (v === 1 ? 1.5 : 0) + (q < 1.6 ? 30 : q < 2.8 ? 7 : 0); if (c < (dist.get(k) ?? 1e9)) { dist.set(k, c); from.set(k, id); open.push([c, X, Y]); } } }
  g.input(p, { t: 'btn', on: false }); let m = [0, 0]; if (foe(sx, sy) < 2.2) { m = D.filter(([a, b]) => cell(sx + a, sy + b) === 0).sort((a, b) => foe(sx + b[0], sy + b[1]) - foe(sx + a[0], sy + a[1]))[0] ?? [0, 0]; } else if (best !== null) { let c = best; while (from.get(c) !== sy * CW + sx) c = from.get(c); m = [(c % CW) - sx, Math.floor(c / CW) - sy]; }
  g.input(p, { t: 'joy', x: m[0], y: m[1] }); if (cell(sx + m[0], sy + m[1]) === 1 && f.dx === m[0] && f.dy === m[1]) g.input(p, { t: 'btn', on: true });
}
export function hordeBot(g, p, skill = 1) {
  if (g.phase === 'gift') { if (Math.random() < 0.01) g.input(p, { t: 'pick', id: g.offer[p][Math.floor(Math.random() * 3)].id }); return; } if (g.phase !== 'live') return; const f = g.f[p], i = g.players.indexOf(p), a = (i / g.players.length) * 6.28 + g.t / 9000; if (Math.random() > 0.2) return;
  let x = 960 + Math.cos(a) * 300 - f.x, y = 590 + Math.sin(a) * 210 - f.y; const fall = g.players.find((q) => q !== p && g.online[q] && g.f[q].down); if (fall && i % 2 === 0) { x = g.f[fall].x - f.x; y = g.f[fall].y - f.y; }
  for (const b of g.mobs) { const dx = f.x - b.x, dy = f.y - b.y, d = Math.hypot(dx, dy); if (d < b.r + 150) { x += (dx / d) * 500 * skill; y += (dy / d) * 500 * skill; } } const l = Math.hypot(x, y); g.input(p, { t: 'joy', x: l > 40 ? x / l : 0, y: l > 40 ? y / l : 0 }); g.input(p, { t: 'btn', on: Math.random() < 0.3 + 0.7 * skill });
}
