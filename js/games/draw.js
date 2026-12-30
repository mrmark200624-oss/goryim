import { placePoints } from '../match.js';
import { pick, shuffle, cleanStrokes } from '../util.js';

// Крокодил: один рисует слово, остальные угадывают. Рисуют все по очереди.
export const DRAW = 55000, HINT = 10000; // через HINT на телефонах появляются варианты
const CHOOSE = 9000, SHOW = 7500, WAIT = 4000, OPTS = 8;

export function create({ players, rng, cards }) {
  const base = shuffle(players, rng);
  const g = {
    id: 'draw', players, done: false, events: [], online: {}, turns: players.length === 3 ? [...base, ...base] : base, turn: -1,
    phase: 'ready', left: 4500, t: 0, strokes: [], live: null, words: [], word: null, opts: [], got: [], cold: {}, sum: {}, gain: {}, miss: null,
  };
  for (const p of players) { g.online[p] = true; g.sum[p] = 0; g.cold[p] = 0; }
  const go = (phase, ms) => { g.phase = phase; g.left = ms; g.events.push({ k: phase }); };
  const artist = () => g.turns[g.turn];
  const crowd = () => players.filter((p) => p !== artist() && g.online[p]);

  function next() {
    do g.turn++; while (g.turn < g.turns.length && !g.online[artist()]);
    if (g.turn >= g.turns.length) { g.turn = g.turns.length - 1; g.done = true; return; }
    const a = cards.draw('words', rng), b = cards.draw('words', rng, (c) => c.text !== a.text);
    Object.assign(g, { strokes: [], live: null, word: null, opts: [], got: [], gain: {}, miss: null, words: [a.text, b.text] });
    for (const p of players) g.cold[p] = 0;
    go('choose', CHOOSE);
  }
  function start(word) {
    g.word = word; const set = new Set([word]);
    for (let i = 0; i < 200 && set.size < OPTS; i++) set.add(cards.peek('words', rng).text);
    g.all = shuffle([...set], rng); go('draw', DRAW);
  }
  function show() {
    const n = g.got.length;
    g.got.forEach((p, i) => { g.gain[p] = Math.max(1, 3 - i); });
    if (n) g.gain[artist()] = n >= crowd().length ? 3 : 2;
    for (const [p, v] of Object.entries(g.gain)) g.sum[p] += v;
    if (g.live) { g.strokes.push(g.live); g.live = null; }
    go('show', SHOW);
  }

  g.input = (p, m) => {
    if (!players.includes(p)) return;
    if (p === artist()) {
      if (m.t === 'word' && g.phase === 'choose' && g.words[m.i]) return start(g.words[m.i]);
      if (g.phase !== 'draw') return;
      if (m.t === 'stroke' && m.n === g.strokes.length && g.strokes.length < 90) {
        const s = cleanStrokes([{ c: m.c, p: m.p }], 1, 300)[0];
        if (s) g.live = s;
        if (m.end && g.live) { g.strokes.push(g.live); g.live = null; }
      } else if (m.t === 'undo') { g.live = null; g.strokes.pop(); } else if (m.t === 'clear') { g.live = null; g.strokes = []; }
      return;
    }
    if (m.t === 'guess' && g.phase === 'draw' && g.opts.includes(m.word) && !g.got.includes(p) && g.cold[p] <= 0) {
      if (m.word === g.word) { g.got.push(p); g.events.push({ k: 'right', p }); if (crowd().every((x) => g.got.includes(x))) show(); }
      else { g.cold[p] = WAIT; g.miss = { p, word: m.word, t: 0 }; g.events.push({ k: 'wrong', p, word: m.word }); }
    }
  };
  g.setOnline = (p, on) => { if (p in g.online) g.online[p] = on; };

  g.tick = (dt) => {
    if (g.done) return;
    g.left -= dt; if (g.miss) g.miss.t += dt;
    for (const p of players) g.cold[p] = Math.max(0, g.cold[p] - dt);
    if (g.phase === 'draw') {
      if (!g.opts.length && g.left < DRAW - HINT) { g.opts = g.all; g.events.push({ k: 'opts' }); }
      if (!g.online[artist()]) { g.gone = (g.gone ?? 0) + dt; if (g.gone > 3000) { g.gone = 0; return show(); } } else g.gone = 0;
      if (!crowd().length && g.left > 5000) g.left = 5000;
    }
    if (g.left > 0) return;
    if (g.phase === 'ready' || g.phase === 'show') next();
    else if (g.phase === 'choose') start(pick(g.words, rng));
    else show();
  };

  g.result = () => placePoints(g.sum);
  g.timer = () => g.left;
  g.view = (p) => {
    const a = artist(), mine = p === a, v = { screen: 'draw', key: 'd', phase: g.phase, turn: g.turn, who: a ?? null, mine };
    if (mine && g.phase === 'choose') v.words = g.words;
    if (mine && g.phase === 'draw') { v.word = g.word; v.n = g.strokes.length; }
    if (!mine && g.phase === 'draw') { v.opts = g.opts; v.got = g.got.indexOf(p) + 1; v.cold = g.cold[p] > 0; }
    if (g.phase === 'show') { v.word = g.word; v.gain = g.gain[p] ?? 0; }
    return v;
  };
  return g;
}
