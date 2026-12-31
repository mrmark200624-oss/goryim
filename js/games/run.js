// «Все к ёлке!»: добраться до двери всей компанией. По мотивам старых кооперативных платформеров.
import { clamp, pick, range, shuffle, seeded } from '../util.js';
import { writer, picker } from './write.js';
import { ROOMS, F, PW, PH } from './rooms.js';

export const N_ROOMS = 6, LIMIT = 160000;
const V = 400, G = 2600, J = 905, STEP = 1000 / 120;
// «Один на всех» (giant) в партию не идёт: на живой игре 31.12 никто не понял, почему у него одна кнопка.
export const PLAY = Object.keys(ROOMS).filter((id) => id !== 'giant');
export const TWISTS = [
  { id: 'ice', name: 'Каток вместо пола' }, { id: 'moon', name: 'Гравитация как на Луне' }, { id: 'flip', name: 'Лево и право наоборот' }, { id: 'dark', name: 'Свет вырубило' },
  { id: 'drunk', name: 'Экран после третьего тоста' }, { id: 'fast', name: 'Все на энергетиках' }, { id: 'wind', name: 'Ветер в харю' },
];
export const ASKS = [
  { k: 'shout', ask: 'Что орёт тот, кто упал?', ph: 'Мама, я в телевизоре!', max: 28, ideas: ['Скажите маме…', 'Меня толкнули!', 'Я в домике!', 'Кто выключил пол?', 'Так и задумано!', 'Ноги скользкие!', 'Это лаги!', 'Я за хлебом!'] },
  { k: 'stuff', ask: 'Что вы будете толкать всей толпой?', ph: 'холодильник тёщи', max: 20, ideas: ['Дедов сервант', 'Тёща с сумками', 'Таз оливье', 'Пьяный сосед', 'Ипотека', 'Ковёр со стены'] },
  { k: 'sign', ask: 'Напиши друзьям табличку. Врать можно', ph: 'Прыгай, там мягко', max: 34, ideas: ['Прыгай, там мягко', 'Не верь следующей табличке', 'Здесь был дед', 'Осторожно: друзья', 'Толкни того, кто слева', 'Кто последний, тот моет посуду'] },
  { k: 'key', ask: 'Что ищем вместо ключа?', ph: 'пульт от телика', max: 18, ideas: ['Пульт от телика', 'Второй носок', 'Штопор', 'Зарядка', 'Совесть', 'Последний мандарин'] },
];
const hitBox = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const xo = (a, b) => a.x < b.x + b.w - 0.01 && a.x + a.w > b.x + 0.01, yo = (a, b) => a.y < b.y + b.h - 0.01 && a.y + a.h > b.y + 0.01;

export function create({ players, rng, cards, only }) {
  const g = { id: 'run', coop: 1, players, done: false, events: [], online: {}, phase: '', left: 0, f: {}, oops: {}, round: 0, rounds: N_ROOMS, won: 0, tw: null, text: {}, time: LIMIT, room: null, saw: null };
  for (const p of players) { g.online[p] = true; g.oops[p] = 0; g.f[p] = { p, jx: 0, want: 0, btn: false }; }
  const list = only ?? cards?.turn?.('room', PLAY, N_ROOMS, rng) ?? shuffle(PLAY, rng).slice(0, N_ROOMS);
  g.list = list; g.rounds = list.length;
  const on = () => players.filter((p) => g.online[p]);
  const say = (k) => { const own = g.book.filter((b) => b.k === k), a = ASKS.find((q) => q.k === k); return own.length ? pick(own, rng) : { text: pick(a.ideas, rng), by: null }; };
  const pen = writer({ g, players, rng, asks: ASKS, per: 2, done: () => ready() });

  // ---------- Комната ----------
  let seed = 0;
  function ready() {
    g.round++; seed = Math.floor(rng() * 1e9); g.flip = rng() < 0.5; g.time = LIMIT;
    g.text = { stuff: say('stuff').text, key: say('key').text, sign: say('sign') };
    g.phase = 'ready'; g.left = 8000; load(); g.events.push({ k: 'room' });
  }
  function load() {
    const id = list[g.round - 1], n = Math.max(1, on().length), r = ROOMS[id].build(n, seeded(seed));
    g.room = { boxes: [], plates: [], spikes: [], balls: [], falls: [], ...r, id, name: ROOMS[id].name, rule: ROOMS[id].rule, t: 0, n };
    if (g.flip) { // зеркало: та же комната справа налево
      const m = (o) => { o.x = 1920 - o.x - (o.w ?? 0); };
      const R = g.room; [...R.solids, ...R.boxes, ...R.plates, ...R.spikes, R.door, R.key].forEach(m);
      if (R.rain) [R.rain.x1, R.rain.x2] = [1920 - R.rain.x2, 1920 - R.rain.x1];
    }
    g.room.home = { x: g.room.key.x, y: g.room.key.y };
    for (const b of g.room.boxes) Object.assign(b, { vx: 0, vy: 0, box: 1 });
    on().forEach((p, i) => spawn(p, i));
    for (const p of players) if (!g.online[p]) g.f[p].st = 'off';
    if (g.room.giant) { g.big = body({ x: 190, y: F - 170, w: 124, h: 170, giant: 1 }); if (g.flip) g.big.x = 1920 - 190 - 124; for (const p of on()) g.f[p].st = 'crew'; g.shift = 0; roles(); } else g.big = null;
  }
  const body = (o) => Object.assign({ vx: 0, vy: 0, ground: null, coy: 0, buf: 0, dir: g.flip ? -1 : 1 }, o);
  function spawn(p, i = players.indexOf(p)) {
    const x = 40 + i * 62; Object.assign(g.f[p], body({ x: g.flip ? 1920 - x - PW : x, y: F - PH, w: PW, h: PH, st: 'live', dead: 0, safe: 700 }));
  }
  function roles() {
    const l = on(), n = l.length; g.role = {};
    l.forEach((p, i) => { const q = (i + g.shift) % Math.max(n, 1); g.role[p] = n === 1 ? 'LRJ' : n === 2 ? ['LJ', 'R'][q] : 'LRJ'[q % 3]; });
    g.roleLeft = 15000;
  }
  const bodies = () => [...players.map((p) => g.f[p]).filter((f) => f.st === 'live'), ...g.room.boxes, ...(g.big && !g.big.dead ? [g.big] : [])];

  // ---------- Физика: никто ни в кого не входит, друг друга можно толкать и возить на голове ----------
  let all = [];
  function shove(e, d0, seen = new Set()) {
    if (!d0 || seen.has(e)) return 0; seen.add(e);
    const s = Math.sign(d0); let d = Math.abs(d0);
    const gap = (o) => (s > 0 ? o.x - e.x - e.w : e.x - o.x - o.w);
    for (const o of g.room.solids) if (o.on && yo(e, o) && gap(o) > -0.5 && !xo(e, o)) d = Math.min(d, Math.max(0, gap(o)));
    if (e.x + s * d < 0 && s < 0) d = Math.max(0, e.x); if (e.x + e.w + d > 1920 && s > 0) d = Math.max(0, 1920 - e.x - e.w);
    for (const o of all) {
      if (o === e || seen.has(o) || !yo(e, o) || xo(e, o)) continue; const q = gap(o); if (q < -0.5 || q >= d) continue;
      let need = d - Math.max(0, q);
      if (o.box) { if (o.have < o.need || e.box) need = 0; else { need = Math.min(need, o.budget); } }
      const got = need > 0 ? Math.abs(shove(o, s * need, seen)) : 0; if (o.box) o.budget -= got;
      d = Math.max(0, q) + got;
    }
    e.x += s * d; for (const o of all) if (o.ground === e) shove(o, s * d, seen);
    return s * d;
  }
  function lift(e, d0, seen = new Set()) { // по вертикали
    if (!d0 || seen.has(e)) return 0; seen.add(e);
    const s = Math.sign(d0); let d = Math.abs(d0), stop = null; const gap = (o) => (s > 0 ? o.y - e.y - e.h : e.y - o.y - o.h);
    for (const o of g.room.solids) if (o.on && xo(e, o) && gap(o) > -0.5 && gap(o) < d && !yo(e, o)) { d = Math.max(0, gap(o)); stop = o; }
    for (const o of all) {
      if (o === e || !xo(e, o) || yo(e, o)) continue; const q = gap(o); if (q < -0.5 || q >= d) continue;
      const got = s < 0 && !o.box ? Math.abs(lift(o, -(d - Math.max(0, q)), seen)) : 0, nd = Math.max(0, q) + got; if (nd < d - 0.001) { d = nd; stop = o; }
    }
    e.y += s * d; if (stop) { if (s > 0) e.ground = stop; if (!e.solid) e.vy = 0; } return s * d;
  }
  function riders(o) { const got = new Set([o]); let more = true; while (more) { more = false; for (const e of all) if (!got.has(e) && got.has(e.ground)) { got.add(e); more = true; } } return got.size - 1; }
  const api = {
    riders, below: (top) => all.filter((e) => !e.box && e.y + e.h > top + 5).length, // кому ещё надо наверх
    lift(o, d, top, bot) { // платформа везёт пассажиров и не давит тех, кто снизу
      const to = clamp(o.y + d, top, bot), dy = to - o.y; if (!dy) return;
      if (dy > 0) { if (all.some((e) => xo(e, o) && e.y >= o.y + o.h - 1 && e.y < o.y + o.h + dy)) return; o.y = to; for (const e of all.filter((q) => q.ground === o)) lift(e, dy + 0.5); return; }
      const up = all.filter((e) => e.ground === o || (xo(e, o) && Math.abs(e.y + e.h - o.y) < 1)); for (const e of up) lift(e, dy); o.y = to;
    },
  };
  function drive(e, j, jump, held, dt) {
    const s = dt / 1000, t = g.tw?.id, max = V * (e.giant ? 0.85 : 1) * (t === 'fast' ? 1.45 : 1), acc = (e.ground ? 5200 : 3400) * (t === 'ice' ? 0.16 : 1);
    if (t === 'flip') j = -j;
    const want = j * max + (t === 'wind' && !e.ground ? (g.flip ? 90 : -90) : 0); e.vx += clamp(want - e.vx, -acc * s, acc * s); if (Math.abs(j) > 0.2) e.dir = Math.sign(j);
    e.coy = e.ground ? 90 : e.coy - dt; e.buf = jump ? 130 : e.buf - dt;
    if (e.buf > 0 && e.coy > 0) { e.vy = -J * (e.giant ? 1.1 : 1); e.buf = e.coy = 0; e.jumped = 1; g.events.push({ k: 'jump', p: e.p }); }
    if (e.jumped && !held && e.vy < -350) e.vy = -350; if (e.vy >= 0) e.jumped = 0;
  }
  function step(dt) {
    const R = g.room, s = dt / 1000, grav = G * (g.tw?.id === 'moon' ? 0.55 : 1); R.t += dt; all = bodies();
    for (const b of R.boxes) { // считаем, сколько народу толкает
      b.budget = 190 * s; b.have = 0;
      for (const dir of [1, -1]) {
        const L = [b]; let more = true;
        while (more) { more = false; for (const e of all) if (!L.includes(e) && !e.box && (g.tw?.id === 'flip' ? -e.jx : e.jx) * dir > 0.2 && L.some((o) => yo(e, o) && Math.abs(dir > 0 ? o.x - e.x - e.w : e.x - o.x - o.w) < 4)) { L.push(e); more = true; } }
        b.have = Math.max(b.have, L.length - 1);
      }
    }
    for (const e of all) {
      if (e.box) continue;
      if (e.giant) { const h = (c) => on().some((p) => g.role[p]?.includes(c) && (g.role[p] === 'LRJ' || g.role[p] === 'LJ' ? (c === 'J' ? g.f[p].btn : c === 'L' ? g.f[p].jx < -0.2 : g.f[p].jx > 0.2) : g.f[p].btn)); const jp = h('J'); drive(e, (h('R') ? 1 : 0) - (h('L') ? 1 : 0), jp && !e.was, jp, dt); e.was = jp; }
      else { drive(e, e.jx, e.want > 0, e.btn, dt); e.want = 0; e.safe -= dt; }
    }
    for (const e of all) if (!e.box) { const d = shove(e, e.vx * s); if (Math.abs(d) < Math.abs(e.vx * s) * 0.3) e.vx *= 0.6; }
    if (R.rope) tie(s);
    for (const e of [...all].sort((a, b) => b.y + b.h - a.y - a.h)) { const was = e.ground, v = e.vy; e.vy = Math.min(1500, e.vy + grav * s); e.ground = null; lift(e, e.vy * s); if (e.ground && !was && v > 500) { e.land = R.t; g.events.push({ k: 'land', p: e.p, v }); } }
    for (const q of R.plates) { const d = !!q.latch || all.some((e) => e.ground && hitBox(e, { ...q, y: q.y - 4, h: q.h + 8 })); if (d && !q.down) g.events.push({ k: 'plate' }); q.down = d; }
    R.tick?.(api, s);
    for (const o of R.solids) {
      if (o.sink || o.sinking !== undefined) { const down = o.sink || o.sinking; o.y0 ??= o.y; const to = down ? F + 5 : o.y0, d = clamp(to - o.y, -900 * s, 900 * s); if (d < 0 && all.some((e) => xo(e, o) && e.y + e.h > o.y + d && e.y < o.y0 + o.h)) continue; o.y += d; }
      if (o.thin) { if (o.on && (o.t > 0 || all.some((e) => e.ground === o))) { if (!o.t) g.events.push({ k: 'crack' }); o.t += dt; if (o.t > 750) { o.on = false; o.t = 3200; } } else if (!o.on && (o.t -= dt) <= 0 && !all.some((e) => hitBox(e, o))) { o.on = true; o.t = 0; } }
    }
    hazards(dt); keys();
  }
  function tie(s) { // гирлянда: дальше длины не отойти
    const L = g.room.rope, l = players.map((p) => g.f[p]).filter((f) => f.st === 'live');
    for (let q = 0; q < 2; q++) for (let i = 1; i < l.length; i++) {
      const a = l[i - 1], b = l[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d <= L) continue;
      if (!b.ground && dy > 60) b.coy = 60; if (!a.ground && dy < -60) a.coy = 60; // повис на друге: можно подпрыгнуть и вылезти
      const o = (d - L) / 2, ux = dx / d, uy = dy / d, wa = a.ground ? 0.25 : 0.75, wb = b.ground ? 0.25 : 0.75, k = 2 * o / (wa + wb);
      shove(a, ux * k * wa); shove(b, -ux * k * wb); if (!a.ground) { lift(a, uy * k * wa); if (uy < 0) a.vy = Math.min(a.vy, 0); } if (!b.ground) { lift(b, -uy * k * wb); if (uy > 0) b.vy = Math.min(b.vy, 0); }
    }
  }
  function kill(e, how) {
    const R = g.room; if (e.giant) { if (e.dead) return; e.dead = 1100; g.events.push({ k: 'die', p: null, x: e.x + e.w / 2, y: Math.min(e.y, 900), how, big: 1, text: say('shout').text }); for (const p of on()) if (g.role[p]?.includes('J')) g.oops[p]++; return; }
    if (e.st !== 'live' || e.safe > 0) return;
    const l = R.all ? players.map((p) => g.f[p]).filter((f) => f.st === 'live') : [e]; g.oops[e.p]++;
    g.events.push({ k: 'die', p: e.p, x: e.x + e.w / 2, y: Math.min(e.y, 900), how, text: say('shout').text });
    for (const f of l) { f.st = 'dead'; f.dead = 1100; f.vx = 0; if (R.key.by === f.p && !R.door.open) { R.key.by = null; Object.assign(R.key, R.home); } }
  }
  function hazards(dt) {
    const R = g.room, s = dt / 1000;
    for (const e of all) if (!e.box && (e.y > 1080 || R.spikes.some((q) => hitBox(e, { x: q.x + 6, y: q.y + 6, w: q.w - 12, h: q.h })))) kill(e, 'pit');
    if (R.rain) {
      const q = R.rain; if ((q.next = (q.next ?? 1500) - dt) <= 0) { q.next = q.every * range(rng, 0.7, 1.3); R.falls.push({ x: range(rng, q.x1, q.x2), y: 0, vy: 0, wait: 1000, w: 34, h: 96 }); }
      for (const i of R.falls) { if ((i.wait -= dt) > 0) continue; i.vy += 1900 * s; i.y += i.vy * s; for (const e of all) if (hitBox(e, i)) { kill(e, 'ice'); i.y = 2000; } if (i.y + i.h > F && i.y < 1500 && R.solids.some((o) => xo(i, o) && o.on && i.y + i.h > o.y)) { g.events.push({ k: 'shatter', x: i.x, y: F }); i.y = 2000; } }
      R.falls = R.falls.filter((i) => i.y < 1400);
    }
    if (R.roll) {
      const q = R.roll, dir = g.flip ? 1 : -1; if ((q.next = (q.next ?? 1200) - dt) <= 0) { q.next = q.every * range(rng, 0.85, 1.25); R.balls.push({ x: g.flip ? -60 : 1980, y: F - q.r, r: q.r, vy: 0, t: 0 }); }
      for (const b of R.balls) { // ком перелетает яму сам
        b.x += dir * q.v * s; b.t += dt; const near = Math.abs(b.x - (g.flip ? 1920 - R.pit - 80 : R.pit + 80)) < 130; b.vy += 2600 * s; b.y += b.vy * s; if (b.y > F - b.r) { b.y = F - b.r; b.vy = near ? -620 : 0; }
        for (const e of all) if (Math.hypot(clamp(b.x, e.x, e.x + e.w) - b.x, clamp(b.y, e.y, e.y + e.h) - b.y) < b.r - 6) kill(e, 'ball');
      }
      R.balls = R.balls.filter((b) => b.x > -100 && b.x < 2020);
    }
    if (R.grandpa) {
      const d = R.grandpa; d.t += dt; if ((d.left -= dt) <= 0) { const nx = { sleep: ['stir', 850], stir: ['awake', range(rng, 1300, 2300)], awake: ['sleep', range(rng, 1900, 4200)] }[d.st]; [d.st, d.left] = nx; d.t = 0; g.events.push({ k: 'dad', st: d.st }); }
      if (d.st === 'awake' && d.t > 420) for (const e of all) if (!e.box && (Math.abs(e.jx ?? 0) > 0.2 || !e.ground)) kill(e, 'dad');
    }
    for (const p of players) { const f = g.f[p]; if (f.st === 'dead' && (f.dead -= dt) <= 0) spawn(p, on().indexOf(p)); }
    if (g.big?.dead && (g.big.dead -= dt) <= 0) { g.big = body({ x: g.flip ? 1920 - 190 - 124 : 190, y: F - 170, w: 124, h: 170, giant: 1, dead: 0 }); if (!g.room.door.open) { Object.assign(g.room.key, g.room.home, { by: null }); } }
    if (R.giant && (g.roleLeft -= dt) <= 0) { g.shift++; roles(); g.events.push({ k: 'roles' }); }
  }
  function keys() {
    const R = g.room, K = R.key, D = R.door;
    if (!K.by) { for (const e of all) if (!e.box && hitBox(e, { x: K.x - 46, y: K.y - 46, w: 92, h: 92 })) { K.by = e.giant ? 'big' : e.p; g.events.push({ k: 'key', p: e.p }); break; } }
    const h = K.by === 'big' ? g.big : K.by ? g.f[K.by] : null;
    if (h && !D.open) { K.x += (h.x + h.w / 2 - h.dir * 50 - K.x) * 0.12; K.y += (h.y - 40 - K.y) * 0.12; if (hitBox(h, D)) { D.open = true; g.events.push({ k: 'door' }); } }
    if (!D.open) return;
    for (const e of all) if (!e.box && !e.dead && e.x + e.w / 2 > D.x && e.x + e.w / 2 < D.x + D.w && hitBox(e, D)) {
      if (e.giant) { for (const p of on()) g.f[p].st = 'in'; g.big = null; } else if (e.st === 'live') { e.st = 'in'; } g.events.push({ k: 'in', p: e.p });
    }
    if (on().length && on().every((p) => g.f[p].st === 'in')) over(true);
  }
  function over(ok) { if (g.phase !== 'play') return; if (ok) g.won++; g.ok = ok; g.phase = 'over'; g.left = 5000; g.events.push({ k: 'over', ok }); }

  function choose() { // подлянку на следующую комнату выбирает тот, кто больше всех лажал
    const l = on(); if (!l.length) return ready(); const worst = Math.max(...l.map((p) => g.oops[p] - (g.was?.[p] ?? 0))), who = pick(l.filter((p) => g.oops[p] - (g.was?.[p] ?? 0) === worst), rng);
    g.was = { ...g.oops }; g.pick = picker(g, who, shuffle(TWISTS.filter((t) => t.id !== g.tw?.id), rng).slice(0, 3)); g.phase = 'pick'; g.left = 9000;
  }
  const chosen = (t) => { g.tw = t; g.events.push({ k: 'twist' }); ready(); };

  g.input = (p, m) => {
    const f = g.f[p]; if (!f) return;
    if (g.phase === 'write') return pen.input(p, m);
    if (g.phase === 'pick') { const t = m.t === 'pick' && p === g.pick.who && g.pick.opts.find((o) => o.id === m.id); if (t) chosen(t); return; }
    if (m.t === 'joy') { f.jx = clamp(Number(m.x) || 0, -1, 1); if (Math.abs(f.jx) < 0.2) f.jx = 0; else f.jx = Math.sign(f.jx); f.seen = 0; }
    else if (m.t === 'btn') { if (m.on && !f.btn) f.want = 1; f.btn = !!m.on; f.seen = 0; }
  };
  g.setOnline = (p, v) => {
    if (!(p in g.online) || g.online[p] === v) return; g.online[p] = v; const f = g.f[p]; f.jx = 0; f.btn = false;
    if (g.phase === 'write') pen.check(); else if ((g.phase === 'play' || g.phase === 'ready') && on().length) load(); // комната пересобирается под новое число
  };
  g.tick = (dt) => {
    if (g.done) return;
    if (g.phase === 'write') return pen.tick(dt);
    if (g.phase === 'play') {
      g.acc = (g.acc ?? 0) + clamp(dt, 0, 250); for (const p of players) { const f = g.f[p]; f.seen = (f.seen ?? 0) + dt; if (f.seen > 1200) { f.jx = 0; f.btn = false; } }
      while (g.acc >= STEP && g.phase === 'play') { g.acc -= STEP; step(STEP); }
      g.time -= dt; if (g.phase === 'play' && g.time <= 0) over(false); return;
    }
    g.left -= dt; if (g.left > 0) return;
    if (g.phase === 'ready') { g.phase = 'play'; g.acc = 0; g.events.push({ k: 'go' }); }
    else if (g.phase === 'over') { if (g.round >= g.rounds) g.done = true; else ready(); }
    else if (g.phase === 'pick') chosen(pick(g.pick.opts, rng));
  };
  g.stars = () => (g.won >= g.rounds - 1 && g.won > 0 ? 3 : g.won >= g.rounds / 2 ? 2 : g.won ? 1 : 0);
  g.result = () => Object.fromEntries(players.map((p) => [p, g.stars()]));
  g.timer = () => (g.phase === 'play' ? g.time : g.left);
  g.view = (p) => {
    if (g.phase === 'write') return pen.view(p);
    if (g.phase === 'pick') return g.pick.view(p);
    return { screen: 'run', phase: g.phase, st: g.f[p].st, role: g.room.giant ? g.role[p] ?? null : null, ok: g.phase === 'over' ? g.ok : null, oops: g.oops[p], rule: g.room.rule };
  };
  g.F = F; return g;
}
