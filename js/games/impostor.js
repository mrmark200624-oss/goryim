import { pick, shuffle, cleanStrokes } from '../util.js';

const TURN = 12000;

export function create({ players, rng, cards }) {
  const card = cards.draw('words', rng);
  const suspects = players.filter((p) => p !== card.author);
  const turns = [];
  const base = shuffle(players, rng);
  for (let i = 0; i < (players.length === 3 ? 3 : 2); i++) turns.push(...base);
  const g = {
    id: 'impostor', players, done: false, events: [], online: {},
    word: card.text, theme: card.theme ?? (card.name ? 'слово от игрока ' + card.name : 'что угодно'),
    impostor: pick(suspects, rng), turns, turn: 0, strokes: [], live: null,
    phase: 'reveal', left: 8000, votes: {}, skip: [], options: [], guess: null, caught: null,
  };
  for (const p of players) g.online[p] = true;

  const go = (phase, ms) => { g.phase = phase; g.left = ms; g.events.push({ k: phase }); };
  const active = () => players.filter((p) => g.online[p]);

  function startTurn() {
    g.live = null;
    while (g.turn < turns.length && !g.online[turns[g.turn]]) g.turn++;
    if (g.turn >= turns.length) go('talk', 45000);
    else go('draw', TURN);
  }
  function commit() {
    if (g.live) { g.strokes.push(g.live); g.live = null; }
    g.turn++;
    startTurn();
  }
  function count() {
    const n = {};
    for (const v of Object.values(g.votes)) n[v] = (n[v] ?? 0) + 1;
    return n;
  }
  function closeVote() {
    const n = count();
    const mine = n[g.impostor] ?? 0;
    g.caught = mine > 0 && players.every((p) => p === g.impostor || (n[p] ?? 0) < mine);
    go('unmask', 5000);
  }
  function afterUnmask() {
    if (!g.caught) return go('end', 6000);
    const set = new Set([g.word]);
    for (let i = 0; i < 60 && set.size < 6; i++) set.add(cards.peek('words', rng).text);
    g.options = shuffle([...set], rng);
    go('guess', 15000);
  }

  g.input = (p, m) => {
    if (!players.includes(p)) return;
    if (m.t === 'stroke' && g.phase === 'draw' && turns[g.turn] === p && m.turn === g.turn) {
      const s = cleanStrokes([{ c: 0, p: m.p }], 1, 150)[0];
      if (s) g.live = { by: p, p: s.p };
      if (m.end && g.live) commit();
    } else if (m.t === 'skip' && g.phase === 'talk' && !g.skip.includes(p)) {
      g.skip.push(p);
      if (g.skip.length > active().length / 2) go('vote', 25000);
    } else if (m.t === 'vote' && g.phase === 'vote' && m.to !== p && players.includes(m.to)) {
      g.votes[p] = m.to;
      if (active().every((x) => g.votes[x])) closeVote();
    } else if (m.t === 'guess' && g.phase === 'guess' && p === g.impostor && g.options.includes(m.word)) {
      g.guess = m.word; go('end', 6000);
    }
  };
  g.setOnline = (p, on) => { if (p in g.online) g.online[p] = on; };

  g.tick = (dt) => {
    if (g.done) return;
    g.left -= dt;
    // Пропавшему даём пару секунд вернуться и идём дальше.
    if (g.phase === 'draw' && !g.online[turns[g.turn]] && g.left < TURN - 2500) return commit();
    if (g.left > 0) return;
    if (g.phase === 'reveal') startTurn();
    else if (g.phase === 'draw') commit();
    else if (g.phase === 'talk') go('vote', 25000);
    else if (g.phase === 'vote') closeVote();
    else if (g.phase === 'unmask') afterUnmask();
    else if (g.phase === 'guess') go('end', 6000);
    else g.done = true;
  };

  g.result = () => Object.fromEntries(players.map((p) => {
    if (p === g.impostor) return [p, g.caught ? (g.guess === g.word ? 1 : 0) : 3];
    return [p, g.caught ? 2 : 0];
  }));

  g.view = (p) => {
    const imp = p === g.impostor;
    const v = { screen: 'impostor', key: 'i', phase: g.phase, impostor: imp, theme: g.theme };
    if (!imp) v.word = g.word;
    if (g.phase === 'draw') {
      v.turn = g.turn; v.who = turns[g.turn]; v.mine = v.who === p;
      if (v.mine) v.strokes = g.strokes;
    }
    if (g.phase === 'talk') v.skipped = g.skip.includes(p);
    if (g.phase === 'vote') { v.targets = players.filter((x) => x !== p); v.voted = g.votes[p] ?? null; }
    if (g.phase === 'guess' && imp) v.options = g.options;
    if (g.phase === 'end') { v.word = g.word; v.caught = g.caught; }
    return v;
  };
  return g;
}
