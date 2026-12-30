import { placePoints } from '../match.js';
import { pick, shuffle } from '../util.js';

const TIME = 80000;
const BTN = 4;

export function create({ players, rng, cards }) {
  const n = players.length;
  const mixed = shuffle(players, rng);
  const teams = n === 4 || n === 6 ? [mixed.slice(0, n / 2), mixed.slice(n / 2)] : [mixed];
  const texts = shuffle(cards.many('commands', n * BTN + 10, rng), rng);
  const g = {
    id: 'kitchen', players, teams, done: false, events: [], online: {}, phase: 'ready', left: 3500,
    buttons: {}, order: {}, count: {}, team: teams.map(() => 0), burnt: teams.map(() => 0), frozen: {}, spare: texts,
  };
  const ti = (p) => teams.findIndex((t) => t.includes(p));
  const mates = (t) => teams[t].filter((p) => g.online[p]);
  const life = () => 6000 + 3500 * Math.max(0, g.left / TIME);

  for (const p of players) { g.online[p] = true; g.count[p] = 0; g.frozen[p] = 0; g.buttons[p] = g.spare.splice(0, BTN); }

  function newOrder(p) {
    const t = ti(p);
    const busy = new Set(mates(t).filter((x) => x !== p).map((x) => g.order[x]?.text));
    if (g.order[p]) busy.add(g.order[p].text);
    const from = (list) => list.flatMap((x) => g.buttons[x].map((text) => ({ text, on: x }))).filter((b) => !busy.has(b.text));
    const far = from(mates(t).filter((x) => x !== p));
    const own = from([p]);
    const src = far.length && (rng() < 0.88 || !own.length) ? far : own;
    if (!src.length) { g.order[p] = null; return; }
    const b = pick(src, rng);
    const ms = life();
    g.order[p] = { ...b, left: ms, life: ms, n: (g.seq = (g.seq ?? 0) + 1) };
  }

  g.input = (p, m) => {
    if (m.t !== 'press' || g.phase !== 'play' || !players.includes(p) || g.frozen[p] > 0) return;
    const i = g.buttons[p].indexOf(m.text);
    if (i < 0) return;
    const t = ti(p);
    const owner = mates(t).find((x) => g.order[x]?.text === m.text);
    if (!owner) {
      g.frozen[p] = 1200;
      g.events.push({ k: 'wrong', p });
      return;
    }
    g.team[t]++;
    g.count[owner]++;
    if (owner !== p) g.count[p]++;
    g.events.push({ k: 'ok', p, owner, team: t, text: m.text });
    g.order[owner] = null;
    g.spare.push(m.text);
    g.buttons[p] = g.buttons[p].with(i, g.spare.shift());
    newOrder(owner);
  };

  g.setOnline = (p, on) => {
    if (!(p in g.online) || g.online[p] === on) return;
    g.online[p] = on;
    if (!on) {
      g.spare.push(...g.buttons[p]); g.buttons[p] = []; g.order[p] = null;
      if (g.phase === 'play') for (const x of mates(ti(p))) if (g.order[x]?.on === p) newOrder(x);
    } else {
      g.buttons[p] = g.spare.splice(0, BTN);
      if (g.phase === 'play') newOrder(p);
    }
  };

  g.tick = (dt) => {
    if (g.done) return;
    g.left -= dt;
    if (g.phase === 'play') {
      for (const p of players) {
        g.frozen[p] = Math.max(0, g.frozen[p] - dt);
        if (!g.online[p]) continue;
        const o = g.order[p];
        if (!o) { newOrder(p); continue; }
        o.left -= dt;
        if (o.left <= 0) {
          g.burnt[ti(p)]++;
          g.events.push({ k: 'burnt', p, text: o.text });
          newOrder(p);
        }
      }
    }
    if (g.left > 0) return;
    if (g.phase === 'ready') { g.phase = 'play'; g.left = TIME; for (const p of players) if (g.online[p]) newOrder(p); g.events.push({ k: 'play' }); }
    else if (g.phase === 'play') { g.phase = 'over'; g.left = 4500; g.events.push({ k: 'over' }); }
    else g.done = true;
  };

  g.result = () => {
    if (teams.length === 1) return placePoints(g.count);
    const [a, b] = g.team;
    return Object.fromEntries(players.map((p) => [p, a === b ? 1 : (a > b) === (ti(p) === 0) ? 3 : 0]));
  };

  g.view = (p) => {
    const o = g.order[p];
    return {
      screen: 'kitchen', key: 'k', phase: g.phase, team: teams.length > 1 ? ti(p) : -1,
      mates: teams[ti(p)].filter((x) => x !== p),
      order: o ? { text: o.text, n: o.n, life: Math.round(o.life) } : null,
      buttons: g.buttons[p], frozen: g.frozen[p] > 0,
    };
  };
  g.timer = (p) => (g.phase === 'play' && g.order[p] ? g.order[p].left : null);
  return g;
}
