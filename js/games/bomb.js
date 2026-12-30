import { placePoints } from '../match.js';
import { range, pick, shuffle } from '../util.js';

const OBJECT_MS = 4000;
const MIN_HOLD = 700;
const AWAY_MS = 1500;

export function create({ players, rng, cards }) {
  const g = {
    id: 'bomb', players, done: false, events: [], online: {}, booms: {},
    rounds: 8, round: 0, phase: 'topic', left: 6500,
    holder: pick(players, rng), held: 0, last: null, topic: null,
  };
  for (const p of players) { g.online[p] = true; g.booms[p] = 0; }

  function newRound() {
    g.round++;
    g.topic = cards.draw('topics', rng);
    g.rich = g.round > g.rounds - 2 ? 2 : 1; g.phase = 'topic'; g.left = 6500; g.last = null; g.held = 0;
    g.events.push({ k: 'topic' });
  }
  function give(p) { g.holder = p; g.held = 0; }
  const others = (p) => players.filter((x) => x !== p && g.online[x]);
  // «Не считается» жмут все, кроме бросившего.
  const jury = () => others(g.last.from);

  g.input = (p, m) => {
    if (!players.includes(p) || g.phase !== 'live') return;
    if (m.t === 'toss' && p === g.holder && g.held >= MIN_HOLD && m.to !== p && players.includes(m.to) && g.online[m.to]) {
      g.last = { from: p, to: m.to, age: 0, no: [] };
      give(m.to);
      g.events.push({ k: 'toss', from: p, to: m.to });
    } else if (m.t === 'object' && g.last && g.last.age < OBJECT_MS && jury().includes(p) && !g.last.no.includes(p)) {
      g.last.no.push(p);
      if (g.last.no.length > jury().length / 2) {
        const { from, to } = g.last;
        g.last = null;
        if (g.online[from]) { give(from); g.events.push({ k: 'back', from: to, to: from }); }
      }
    }
  };
  g.setOnline = (p, on) => { if (p in g.online) g.online[p] = on; };

  g.tick = (dt) => {
    if (g.done) return;
    g.left -= dt;
    if (g.phase === 'live') {
      g.held += dt;
      if (g.last) { g.last.age += dt; if (g.last.age >= OBJECT_MS) g.last = null; }
      if (!g.online[g.holder] && g.held > AWAY_MS && others(g.holder).length) {
        const from = g.holder;
        const to = pick(others(from), rng);
        g.last = null; give(to);
        g.events.push({ k: 'toss', from, to });
      }
    }
    if (g.left > 0) return;
    if (g.phase === 'topic') {
      g.phase = 'live'; g.left = g.fuse = range(rng, 14000, 34000); g.held = 0;
      g.events.push({ k: 'live' });
    } else if (g.phase === 'live') {
      g.booms[g.holder] += g.rich;
      g.phase = 'boom'; g.left = 4500;
      g.events.push({ k: 'boom', p: g.holder });
    } else if (g.round >= g.rounds) g.done = true;
    else newRound();
  };

  g.result = () => placePoints(Object.fromEntries(players.map((p) => [p, -g.booms[p]])));

  const order = shuffle(players, rng);
  g.view = (p) => ({
    screen: 'bomb', key: 'b' + g.round, topic: g.topic.text, by: g.topic.name ?? null, rich: g.rich,
    phase: g.phase, mine: g.holder === p, holder: g.holder,
    targets: order.filter((x) => x !== p && g.online[x]),
    canObject: g.phase === 'live' && !!g.last && jury().includes(p) && !g.last.no.includes(p),
    from: g.last?.from ?? null,
    objected: g.last?.no.length ?? 0,
  });
  newRound();
  return g;
}
