import test from 'node:test';
import assert from 'node:assert/strict';
import { MODULES } from '../js/games/index.js';
import { Pools } from '../js/pools.js';
import { BASE } from '../js/cards.js';
import { seeded, pick, cleanText, cleanStrokes } from '../js/util.js';
import { createMatch, applyResult, isOver, winners, placePoints, GAMES } from '../js/match.js';

const ids = (n) => Array.from({ length: n }, (_, i) => 'p' + i);
const make = (id, n, seed, pools = new Pools(BASE)) => {
  const rng = seeded(seed);
  return { g: MODULES[id].create({ players: ids(n), rng, cards: pools }), rng };
};

// Игрок-бот делает случайные, но осмысленные ходы.
function bot(g, p, rng) {
  const v = g.view(p);
  if (g.id === 'grandpa' && rng() < 0.05) g.input(p, { t: 'hold', on: g.phase === 'awake' ? rng() < 0.1 : rng() < 0.8 });
  if (g.id === 'aura') {
    if (v.phase === 'farm' && rng() < 0.05) g.input(p, { t: 'pose', q: Math.floor(rng() * 2.6) });
    if (v.ready && rng() < 0.03) g.input(p, { t: 'mog', to: pick(v.targets, rng) ?? p });
    if (v.phase === 'mash' && rng() < 0.4) g.input(p, { t: 'mash', to: rng() < 0.5 ? v.duel.a : v.duel.b });
  }
  if (g.id === 'bomb' && v.mine && rng() < 0.03) g.input(p, { t: 'toss', to: pick(v.targets, rng) });
  if (g.id === 'bomb' && v.canObject && rng() < 0.002) g.input(p, { t: 'object' });
  if (g.id === 'impostor') {
    if (v.mine && rng() < 0.02) g.input(p, { t: 'stroke', turn: v.turn, p: [1, 2, 500, 600], end: true });
    if (v.phase === 'vote' && !v.voted && rng() < 0.02) g.input(p, { t: 'vote', to: pick(v.targets, rng) });
    if (v.options && rng() < 0.02) g.input(p, { t: 'guess', word: pick(v.options, rng) });
  }
  if (g.id === 'kitchen' && v.phase === 'play' && rng() < 0.02) {
    const want = g.players.map((x) => g.order[x]?.text);
    const b = v.buttons.find((x) => want.includes(x));
    if (b) g.input(p, { t: 'press', text: b });
  }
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
    assert.ok(t < 400000, g.id + ' зависла');
  }
  return t;
}

test('места и равенство', () => {
  assert.deepEqual(placePoints({ a: 5, b: 5, c: 1, d: 0 }), { a: 3, b: 3, c: 1, d: 0 });
});

for (const id of GAMES) for (const n of [3, 4, 5, 6]) test(`${id}, игроков ${n}: доходит до конца, очки 0…3`, () => {
  for (let s = 1; s <= 15; s++) {
    const { g, rng } = make(id, n, s * 77);
    play(g, rng);
    const r = g.result();
    assert.equal(Object.keys(r).length, n);
    for (const v of Object.values(r)) assert.ok(Number.isInteger(v) && v >= 0 && v <= 3);
    assert.ok(Math.max(...Object.values(r)) > 0 || id === 'impostor');
  }
});

for (const id of GAMES) test(`${id}: все молчат, один пропал — не зависает`, () => {
  const { g } = make(id, 4, 5);
  let t = 0;
  while (!g.done) { g.tick(50); t += 50; if (t === 6000) g.setOnline('p1', false); assert.ok(t < 400000); }
  assert.equal(Object.keys(g.result()).length, 4);
});

for (const id of GAMES) test(`${id}: пропажи и возвраты посреди игры`, () => {
  for (let s = 1; s <= 10; s++) {
    const { g, rng } = make(id, 5, s);
    play(g, rng, (t) => { if (t % 3000 === 0) g.setOnline(pick(g.players, rng), rng() < 0.6); });
  }
});

test('слово не утекает самозванцу до раскрытия', () => {
  for (let s = 1; s <= 40; s++) {
    const { g, rng } = make('impostor', 4, s);
    play(g, rng, () => {
      if (g.phase === 'end') return;
      const v = g.view(g.impostor);
      assert.equal(v.word, undefined);
      if (g.phase !== 'guess') assert.ok(!JSON.stringify(v).includes(g.word));
    });
  }
});

test('автор слова не самозванец', () => {
  for (let s = 1; s <= 60; s++) {
    const pools = new Pools(BASE); pools.add('words', 'мой секрет', 'p1', 'Оля');
    const { g } = make('impostor', 3, s, pools);
    assert.equal(g.word, 'мой секрет');
    assert.notEqual(g.impostor, 'p1');
  }
});

test('очки самозванца', () => {
  const { g } = make('impostor', 4, 9);
  const imp = g.impostor, rest = g.players.filter((p) => p !== imp);
  while (g.phase !== 'vote') g.tick(50);
  g.input(imp, { t: 'vote', to: rest[0] });
  for (const p of rest) g.input(p, { t: 'vote', to: imp });
  assert.equal(g.caught, true);
  while (g.phase !== 'guess') g.tick(50);
  assert.ok(g.view(imp).options.includes(g.word));
  g.input(imp, { t: 'guess', word: g.word });
  assert.equal(g.result()[imp], 1);
  for (const p of rest) assert.equal(g.result()[p], 2);
});

test('на кухне у каждой команды есть живая кнопка', () => {
  for (const n of [3, 4, 5, 6]) for (let s = 1; s <= 10; s++) {
    const { g, rng } = make('kitchen', n, s);
    play(g, rng, (t) => {
      if (t % 4000 === 0) g.setOnline(pick(g.players, rng), rng() < 0.7);
      if (g.phase !== 'play') return;
      for (const p of g.players) {
        const o = g.order[p];
        if (!o) continue;
        const team = g.teams.find((x) => x.includes(p));
        assert.ok(team.some((x) => g.online[x] && g.buttons[x].includes(o.text)), 'нет кнопки ' + o.text);
      }
      const all = g.players.flatMap((p) => g.buttons[p]);
      assert.equal(new Set(all).size, all.length);
    });
  }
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

test('дед: кто идёт при открытых глазах, едет в начало, кто замер — остаётся', () => {
  const { g } = make('grandpa', 3, 4);
  while (g.phase === 'ready') g.tick(50);
  g.input('p0', { t: 'hold', on: true }); g.input('p1', { t: 'hold', on: true });
  while (g.phase !== 'awake') g.tick(50);
  g.tick(200); g.input('p1', { t: 'hold', on: false }); g.tick(200); g.tick(200); g.tick(100);
  assert.equal(g.pos.p0, 0); assert.ok(g.pos.p1 > 0);
});

test('битва: стоящего без связи не сносит само, уход со льда = вылет', () => {
  const { g } = make('battle', 3, 4);
  while (g.phase !== 'fight') g.tick(50);
  for (let i = 0; i < 60; i++) { const f = g.f.p0; g.input('p0', { t: 'joy', x: f.x, y: f.y }); g.tick(50); }
  assert.equal(g.f.p0.alive, false); assert.equal(g.f.p1.alive, true);
});

test('аура: заряд, дуэль, кража и Тру Адам', () => {
  const { g } = make('aura', 4, 1);
  while (g.phase !== 'farm') g.tick(50);
  const pose = (p, q = 2) => { g.input(p, { t: 'pose', q }); g.tick(350); };
  g.input('p0', { t: 'mog', to: 'p1' }); assert.equal(g.phase, 'farm', 'без заряда нельзя');
  g.input('p0', { t: 'pose', q: 2 }); g.input('p0', { t: 'pose', q: 2 }); assert.equal(g.aura.p0, 20, 'частые нажатия не считаются'); g.tick(350);
  g.input('p0', { t: 'pose', q: 99 }); assert.equal(g.aura.p0, 20);
  for (let i = 0; i < 8; i++) { pose('p0'); pose('p1'); }
  const a = g.aura.p0, b = g.aura.p1;
  g.input('p0', { t: 'mog', to: 'p1' }); assert.equal(g.phase, 'duel');
  while (g.phase !== 'mash') g.tick(50);
  for (let i = 0; i < 20; i++) { g.input('p0', { t: 'mash' }); g.input('p2', { t: 'mash', to: 'p1' }); g.tick(120); }
  while (g.phase !== 'mogged') g.tick(50);
  assert.equal(g.duel.win, 'p0'); assert.equal(g.aura.p0 + g.aura.p1, a + b); assert.ok(g.aura.p1 < b);
  while (g.phase !== 'farm') g.tick(50);
  while (g.phase === 'farm') pose('p0');
  assert.equal(g.champ, 'p0'); assert.equal(g.aura.p0, 1000);
  assert.equal(g.result().p0, 3);
});

test('аура: промахи уводят в минус, но не бесконечно', () => {
  const { g } = make('aura', 3, 1);
  while (g.phase !== 'farm') g.tick(50);
  for (let i = 0; i < 40; i++) { g.input('p0', { t: 'pose', q: 0 }); g.tick(350); }
  assert.equal(g.aura.p0, -300); assert.equal(g.view('p0').rank, 0);
});

test('биты: шесть разных, без повтора подряд', async () => {
  const { SONGS, render } = await import('../js/beat.js'), { draw } = await import('../js/sound.js');
  for (let n = 0; n < SONGS.length; n++) { assert.ok(SONGS[n].mel.every((m) => m.length === 16), SONGS[n].name); const d = render(n, 8000); assert.ok(d.every(Number.isFinite)); }
  let deck, last; const all = []; for (let i = 0; i < 60; i++) { [last, deck] = draw(deck, last, SONGS.length); all.push(last); }
  for (let i = 0; i < 60; i += 6) assert.equal(new Set(all.slice(i, i + 6)).size, 6);
  for (let i = 1; i < 60; i++) assert.notEqual(all[i], all[i - 1]);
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
  for (const id of GAMES) { const { g } = make(id, 3, 1); for (const t of ['hold', 'toss', 'stroke', 'vote', 'press', 'joy', 'guess', 'object', 'pose', 'mog', 'mash', 'zzz']) { g.input('p0', { t }); g.input('чужой', { t, to: 'p1' }); } }
});

test('200 партий целиком', () => {
  const times = {}; let total = 0;
  for (let s = 1; s <= 200; s++) {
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
  console.log('среднее, с:', Object.fromEntries(Object.entries(times).map(([k, v]) => [k, avg(v)])), 'партия без заставок, мин:', (total / 200 / 60).toFixed(1));
});
