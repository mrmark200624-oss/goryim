import test from 'node:test';
import assert from 'node:assert/strict';
import { MODULES } from '../js/games/index.js';
import { Pools } from '../js/pools.js';
import { BASE } from '../js/cards.js';
import { seeded, pick, cleanText, cleanStrokes } from '../js/util.js';
import { steer, iceBot, hordeBot } from './brain.js';
import { ROOMS } from '../js/games/rooms.js';
import { TWISTS } from '../js/games/run.js';
import { TOGETHER, createMatch, applyResult, isOver, winners, placePoints, GAMES } from '../js/match.js';

const ids = (n) => Array.from({ length: n }, (_, i) => 'p' + i);
const make = (id, n, seed, pools = new Pools(BASE)) => {
  const rng = seeded(seed);
  return { g: MODULES[id].create({ players: ids(n), rng, cards: pools }), rng };
};

// Игрок-бот делает случайные, но осмысленные ходы.
function bot(g, p, rng) {
  const v = g.view(p);
  if (g.coop) {
    if (v.screen === 'write' && v.ask && rng() < 0.05) g.input(p, { t: 'write', i: v.i, text: 'Слово ' + p, art: [{ c: 1, p: [10, 10, 900, 900] }], trait: 'fat' });
    if (v.screen === 'pick' && v.mine && !v.took && rng() < 0.05) g.input(p, { t: 'pick', id: pick(v.opts, rng).id });
    if (g.id === 'run') steer(g, p); if (g.id === 'ice') iceBot(g, p, 0.7); if (g.id === 'horde') hordeBot(g, p, 0.6); return;
  }
  if (g.id === 'grandpa' && rng() < 0.05) g.input(p, { t: 'hold', on: g.phase === 'awake' ? rng() < 0.1 : rng() < 0.8 });
  if (g.id === 'aura') {
    if (v.phase === 'farm' && rng() < 0.022) g.input(p, { t: 'pose', q: rng() < 0.2 ? 0 : 1 + Math.floor(rng() * 2) });
    if (v.duel && rng() < 0.05) g.input(p, { t: 'side', to: rng() < 0.5 ? v.duel.a : v.duel.b });
    if (v.ready && rng() < 0.03) g.input(p, { t: 'mog', to: pick(v.targets, rng) ?? p });
    if (v.phase === 'mash' && rng() < 0.4) g.input(p, { t: 'mash' });
  }
  if (g.id === 'bomb' && v.mine && rng() < 0.03) g.input(p, { t: 'toss', to: pick(v.targets, rng) });
  if (g.id === 'bomb' && v.canObject && rng() < 0.002) g.input(p, { t: 'object' });
  if (g.id === 'draw') {
    if (v.words && rng() < 0.02) g.input(p, { t: 'word', i: Math.floor(rng() * 2) });
    if (v.mine && v.phase === 'draw' && rng() < 0.05) g.input(p, { t: 'stroke', n: v.n, c: 1, p: [1, 2, 500, 600], end: true });
    if (v.opts?.length && !v.got && !v.cold && rng() < 0.012) g.input(p, { t: 'guess', word: pick(v.opts, rng) });
  }
  if (g.id === 'kitchen' && v.phase === 'play' && rng() < 0.1) g.input(p, { t: 'x', x: pick(g.items, rng)?.x ?? rng() });
  if (g.id === 'battle' && rng() < 0.2) {
    const f = g.f[p];
    g.input(p, { t: 'joy', x: -f.x + rng() - 0.5, y: -f.y + rng() - 0.5 });
    g.input(p, { t: rng() < 0.5 ? 'ball' : 'push' });
  }
}
function play(g, rng, hook = () => {}) {
  let t = 0;
  while (!g.done) {
    for (const p of g.players) if (g.online[p]) bot(g, p, rng);
    g.tick(50); t += 50; hook(t);
    g.events.length = 0;
    assert.ok(t < 1300000, g.id + ' зависла');
  }
  return t;
}

test('места и равенство', () => {
  assert.deepEqual(placePoints({ a: 5, b: 5, c: 1, d: 0 }), { a: 3, b: 3, c: 1, d: 0 });
});

for (const id of GAMES) for (const n of [2, 3, 4, 5, 6]) test(`${id}, игроков ${n}: доходит до конца, очки 0…3`, () => {
  for (let s = 1; s <= 15; s++) {
    const { g, rng } = make(id, n, s * 77);
    play(g, rng);
    const r = g.result();
    assert.equal(Object.keys(r).length, n);
    for (const v of Object.values(r)) assert.ok(Number.isInteger(v) && v >= 0 && v <= 3);
    assert.ok(Math.max(...Object.values(r)) > 0 || g.coop);
  }
});

for (const id of GAMES) test(`${id}: все молчат, один пропал — не зависает`, () => {
  const { g } = make(id, 4, 5);
  let t = 0;
  while (!g.done) { g.tick(50); t += 50; if (t === 6000) g.setOnline('p1', false); assert.ok(t < 1300000); }
  assert.equal(Object.keys(g.result()).length, 4);
});

for (const id of GAMES) test(`${id}: пропажи и возвраты посреди игры`, () => {
  for (let s = 1; s <= 10; s++) {
    const { g, rng } = make(id, 5, s);
    play(g, rng, (t) => { if (t % 3000 === 0) g.setOnline(pick(g.players, rng), rng() < 0.6); });
  }
});

test('рисование: слово видит только художник, пока не угадали', () => {
  for (let s = 1; s <= 30; s++) {
    const { g, rng } = make('draw', 4, s);
    play(g, rng, () => { for (const p of g.players) { const v = g.view(p); if (!v.mine && g.phase !== 'show') { assert.equal(v.word, undefined); assert.equal(v.words, undefined); if (g.word && !g.opts.length) assert.ok(!JSON.stringify(v).includes(g.word)); } } });
  }
});

test('рисование: очки, заморозка за промах, один ответ', () => {
  const { g } = make('draw', 4, 9);
  while (g.phase !== 'choose') g.tick(50);
  const a = g.turns[0], [b, c, d] = g.players.filter((p) => p !== a);
  g.input(b, { t: 'word', i: 0 }); assert.equal(g.phase, 'choose'); g.input(a, { t: 'word', i: 1 }); assert.equal(g.word, g.words[1]);
  g.input(b, { t: 'guess', word: g.word }); assert.equal(g.got.length, 0, 'рано, вариантов ещё нет');
  g.input(a, { t: 'stroke', n: 0, c: 2, p: [1, 1, 5, 5], end: true }); g.input(a, { t: 'stroke', n: 0, p: [9, 9] }); assert.equal(g.strokes.length, 1); assert.equal(g.live, null);
  while (!g.opts.length) g.tick(50);
  assert.ok(g.opts.includes(g.word)); assert.equal(new Set(g.opts).size, 8);
  const bad = g.opts.find((w) => w !== g.word); g.input(b, { t: 'guess', word: bad }); g.input(b, { t: 'guess', word: g.word }); assert.equal(g.got.length, 0);
  g.input(c, { t: 'guess', word: g.word }); g.input(a, { t: 'guess', word: g.word }); g.tick(4100); g.input(b, { t: 'guess', word: g.word }); assert.equal(g.phase, 'draw'); g.input(d, { t: 'guess', word: g.word });
  assert.equal(g.phase, 'show'); assert.deepEqual([g.sum[a], g.sum[c], g.sum[b], g.sum[d]], [3, 3, 2, 1]);
});

test('оливье: еда даёт очко, труба оглушает', () => {
  const { g } = make('kitchen', 3, 2); while (g.phase !== 'play') g.tick(50);
  const f = g.f.p0, drop = (k, x = f.x) => { g.items = [{ id: 1, k, x, y: 0.8, v: 1, r: 0 }]; g.next = 9999; g.tick(50); };
  drop('egg'); assert.equal(f.score, 1); drop('gold'); assert.equal(f.score, 6); drop('pipe'); assert.equal(f.score, 3); assert.ok(f.stun > 0);
  g.input('p0', { t: 'x', x: 0.9 }); const x = f.x; g.tick(50); assert.equal(f.x, x, 'оглушённый стоит'); drop('egg'); assert.equal(f.score, 3);
});

test('бомба: пропавший не держит, «не считается» возвращает', () => {
  const { g } = make('bomb', 4, 3);
  while (g.phase !== 'live') g.tick(50);
  const a = g.holder; g.tick(800);
  const b = g.players.find((p) => p !== a);
  g.input(a, { t: 'toss', to: b });
  assert.equal(g.holder, b);
  const jury = g.players.filter((p) => p !== a);
  g.input(a, { t: 'object' }); g.input(jury[0], { t: 'object' }); assert.equal(g.holder, b);
  g.input(jury[1], { t: 'object' }); assert.equal(g.holder, a);
  g.setOnline(a, false); for (let i = 0; i < 40; i++) g.tick(50);
  assert.notEqual(g.holder, a);
});

test('дед: кто идёт при открытых глазах, откатывается, кто замер — остаётся', () => {
  const { g } = make('grandpa', 3, 4);
  while (g.phase === 'ready') g.tick(50);
  g.input('p0', { t: 'hold', on: true }); g.input('p1', { t: 'hold', on: true });
  while (g.phase !== 'awake') g.tick(50);
  const at = g.pos.p1; g.tick(200); g.input('p1', { t: 'hold', on: false }); g.tick(200); g.tick(200); g.tick(100);
  assert.equal(g.pos.p0, Math.max(0, at - 0.35)); assert.equal(g.pos.p1, at);
});

test('битва: стоящего без связи не сносит само, уход со льда = вылет', () => {
  const { g } = make('battle', 3, 4);
  while (g.phase !== 'fight') g.tick(50);
  for (let i = 0; i < 60; i++) { const f = g.f.p0; g.input('p0', { t: 'joy', x: f.x, y: f.y }); g.tick(50); }
  assert.equal(g.f.p0.alive, false); assert.equal(g.f.p1.alive, true);
});

test('аура: заряд, один голос, дуэль, кража и Тру Адам', () => {
  const { g } = make('aura', 4, 1);
  while (g.phase !== 'farm') g.tick(50);
  const pose = (p, q = 2) => { g.input(p, { t: 'pose', q }); g.tick(850); };
  g.input('p0', { t: 'mog', to: 'p1' }); assert.equal(g.phase, 'farm', 'без заряда нельзя');
  g.input('p0', { t: 'pose', q: 2 }); g.input('p0', { t: 'pose', q: 2 }); assert.equal(g.aura.p0, 15, 'частые нажатия не считаются'); g.tick(850);
  g.input('p0', { t: 'pose', q: 99 }); assert.equal(g.aura.p0, 15);
  for (let i = 0; i < 8; i++) { pose('p0'); pose('p1'); }
  const a = g.aura.p0, b = g.aura.p1;
  g.input('p0', { t: 'mog', to: 'p1' }); assert.equal(g.phase, 'duel');
  for (let i = 0; i < 20; i++) { g.input('p2', { t: 'side', to: 'p1' }); g.input('p2', { t: 'side', to: 'p0' }); g.input('p3', { t: 'side', to: 'p0' }); }
  assert.deepEqual(g.duel.n, { p0: 4, p1: 4 }, 'голос один, сколько ни жми');
  while (g.phase !== 'mash') g.tick(50);
  for (let i = 0; i < 20; i++) { g.input('p0', { t: 'mash' }); g.input('p2', { t: 'mash', to: 'p1' }); g.tick(120); }
  assert.deepEqual(g.duel.n, { p0: 24, p1: 4 });
  while (g.phase !== 'mogged') g.tick(50);
  assert.equal(g.duel.win, 'p0'); assert.equal(g.aura.p0 + g.aura.p1, a + b); assert.equal(g.aura.p3, 20); assert.equal(g.aura.p2, 0);
  while (g.phase !== 'farm') g.tick(50);
  while (g.phase === 'farm') pose('p0');
  assert.equal(g.champ, 'p0'); assert.equal(g.aura.p0, 1000);
  assert.equal(g.result().p0, 3);
});

test('фонк: колода без повторов подряд', async () => {
  const { draw } = await import('../js/sound.js'); let deck, last; const all = [];
  for (let i = 0; i < 60; i++) { [last, deck] = draw(deck, last, 3); all.push(last); }
  for (let i = 0; i < 60; i += 3) assert.equal(new Set(all.slice(i, i + 3)).size, 3);
  for (let i = 1; i < 60; i++) assert.notEqual(all[i], all[i - 1]);
});

test('партия из трёх: сначала те игры, что были реже', () => {
  const seen = {}; for (let s = 1; s <= 10; s++) { const m = createMatch(ids(3), GAMES, seeded(s), 3, seen); assert.equal(m.order.length, 3); for (const g of m.order) seen[g] = (seen[g] ?? 0) + 1; }
  const n = (l) => l.map((x) => seen[x] ?? 0); assert.deepEqual(n(TOGETHER).sort(), [6, 7, 7]); assert.ok(Math.max(...n(GAMES.filter((x) => !TOGETHER.includes(x)))) <= 2);
  for (let s = 1; s <= 20; s++) { const m = createMatch(ids(3), ['run', 'ice', 'horde', 'battle', 'draw'], seeded(s), 3); assert.equal(m.order[0], 'run'); assert.ok(!TOGETHER.includes(m.order[1])); }
});

test('дроп находится там, где стало громко', async () => {
  const { findDrop } = await import('../js/sound.js');
  const rate = 8000, d = new Float32Array(rate * 40).map((_, i) => Math.sin(i * 0.3) * (i > rate * 17 ? 0.9 : 0.15));
  assert.ok(Math.abs(findDrop(d, rate) - 17) <= 0.5);
});

test('чистка чужого ввода', () => {
  assert.equal(cleanText('  а\u0000\u202eб   в ', 10), 'а б в');
  assert.equal(cleanText({}, 5), '');
  assert.deepEqual(cleanStrokes([{ c: 99, p: [-5, 2000, NaN, 3] }, 'x']), [{ c: 5, p: [0, 1000] }]);
  for (const id of GAMES) { const { g } = make(id, 3, 1); for (const t of ['hold', 'toss', 'stroke', 'vote', 'press', 'joy', 'guess', 'object', 'pose', 'mog', 'mash', 'side', 'x', 'word', 'undo', 'clear', 'zzz']) { g.input('p0', { t }); g.input('чужой', { t, to: 'p1' }); } }
});

test('60 партий целиком', () => {
  const times = {}; let total = 0;
  for (let s = 1; s <= 60; s++) {
    const rng = seeded(s), n = 3 + (s % 4), pools = new Pools(BASE);
    let m = createMatch(ids(n), GAMES, rng);
    while (!isOver(m)) {
      const g = MODULES[m.order[m.idx]].create({ players: m.ids, rng, cards: pools });
      const t = play(g, rng); (times[g.id] ??= []).push(t / 1000); total += t / 1000;
      m = applyResult(m, g.result());
    }
    assert.ok(winners(m).length >= 1);
  }
  const avg = (a) => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
  console.log('среднее, с:', Object.fromEntries(Object.entries(times).map(([k, v]) => [k, avg(v)])), 'партия без заставок, мин:', (total / 60 / 60).toFixed(1));
});

for (const id of Object.keys(ROOMS)) test(`комната «${ROOMS[id].name}»: проходится вдвоём, втроём, вчетвером, впятером и вшестером`, () => {
  for (const n of [2, 3, 4, 5, 6]) {
    let ok = 0;
    for (let s = 1; s <= 8; s++) {
      const g = MODULES.run.create({ players: ids(n), rng: seeded(s * 31), only: [id] }); g.tick(61000);
      while (g.phase === 'ready' || g.phase === 'play') { for (const p of g.players) steer(g, p); g.tick(25); } ok += g.ok ? 1 : 0;
    }
    assert.ok(ok >= 7, `${id} n=${n}: ${ok} из 8`);
  }
});

test('платформер: игроки не проваливаются друг в друга и в стены', () => {
  for (const id of ['tower', 'box', 'lift', 'rope', 'bridge']) for (const n of [3, 6]) {
    const g = MODULES.run.create({ players: ids(n), rng: seeded(7), only: [id] }); g.tick(61000); const rng = seeded(3);
    while (g.phase === 'ready') g.tick(50);
    for (let t = 0; t < 1200 && g.phase === 'play'; t++) {
      for (const p of g.players) if (rng() < 0.08) { g.input(p, { t: 'joy', x: Math.floor(rng() * 3) - 1 }); g.input(p, { t: 'btn', on: rng() < 0.5 }); } g.tick(25);
      for (const p of g.players) { const f = g.f[p]; if (f.st === 'live') for (const o of g.room.solids) if (o.on && !o.gate && !o.bridge && !o.lift) assert.ok(!(f.x < o.x + o.w - 1 && f.x + f.w > o.x + 1 && f.y < o.y + o.h - 1 && f.y + f.h > o.y + 1), `${id}: ${p} в стене`); }
    }
  }
});

test('свои шутки доходят до игры', () => {
  const g = MODULES.horde.create({ players: ids(3), rng: seeded(2) });
  for (const p of g.players) for (let i = 0; i < 2; i++) g.input(p, { t: 'write', i, text: `Имя ${p}`, art: [{ c: 2, p: [1, 1, 500, 500] }], trait: 'spit' });
  assert.equal(g.phase, 'ready'); assert.ok(g.cast.some((m) => m.name.startsWith('Имя') && m.trait === 'spit' && m.art.length)); assert.ok(g.star.by, 'сначала монстры игроков');
  const r = MODULES.run.create({ players: ids(4), rng: seeded(2) }); for (const p of r.players) for (let i = 0; i < 2; i++) r.input(p, { t: 'write', i, text: 'моё' }); assert.equal(r.phase, 'ready'); assert.ok([r.text.stuff, r.text.key, r.text.sign.text].every((x) => x === 'моё'));
});

test('комнаты за вечер не повторяются, пока не кончатся', () => {
  const pools = new Pools(BASE), rng = seeded(4), a = pools.turn('room', Object.keys(ROOMS), 5, rng), b = pools.turn('room', Object.keys(ROOMS), 5, rng); assert.equal(new Set([...a, ...b]).size, 10);
});
