import { placePoints } from '../match.js';
import { range } from '../util.js';

export const GRACE = 500;
const LIMIT = 85000;
const BASE = 1 / 17000; // доля пути за мс

export function create({ players, rng }) {
  const g = {
    id: 'grandpa', players, t: 0, done: false, events: [],
    pos: {}, hold: {}, held: {}, caught: {}, finish: [], online: {},
    phase: 'ready', left: 3000,
  };
  for (const p of players) { g.pos[p] = 0; g.hold[p] = false; g.held[p] = 0; g.caught[p] = 0; g.online[p] = true; }

  const go = (phase, ms) => { g.phase = phase; g.left = ms; g.events.push({ k: phase }); };

  function next() {
    if (g.phase === 'ready' || g.phase === 'awake') go('sleep', range(rng, 1600, 4600));
    else if (g.phase === 'sleep') go('stir', range(rng, 450, 1100));
    else if (g.phase === 'stir') {
      if (rng() < 0.3) go('sleep', range(rng, 900, 2600)); // ложная тревога
      else go('awake', range(rng, 1700, 2500));
      g.awakeFor = 0;
    } else if (g.phase === 'over') g.done = true;
  }

  g.input = (p, m) => {
    if (m.t !== 'hold' || !(p in g.pos)) return;
    g.hold[p] = !!m.on && g.online[p];
    if (!g.hold[p]) { g.held[p] = 0; g.caught[p] = 0; }
  };
  g.setOnline = (p, on) => { if (p in g.pos) { g.online[p] = on; if (!on) g.hold[p] = false; } };

  g.tick = (dt) => {
    if (g.done) return;
    g.left -= dt;
    if (g.phase !== 'ready' && g.phase !== 'over') g.t += dt;
    const walking = g.phase === 'sleep' || g.phase === 'stir' || g.phase === 'awake';
    if (g.phase === 'awake') g.awakeFor += dt;
    if (walking) {
      for (const p of players) {
        if (g.finish.includes(p) || !g.hold[p] || g.caught[p]) continue;
        if (g.phase === 'awake') {
          if (g.awakeFor > GRACE) {
            g.caught[p] = 1; g.pos[p] = 0; g.held[p] = 0;
            g.events.push({ k: 'caught', p });
          }
          continue;
        }
        g.held[p] += dt;
        // Чем дольше не отпускаешь, тем быстрее идёшь. Жадность и губит.
        g.pos[p] += BASE * dt * (1 + Math.min(g.held[p] / 1000, 3) * 0.4);
        if (g.pos[p] >= 1) { g.pos[p] = 1; g.finish.push(p); g.events.push({ k: 'finish', p }); }
      }
      const rest = players.filter((p) => !g.finish.includes(p) && g.online[p]);
      if (g.t >= LIMIT || rest.length <= (g.finish.length ? 1 : 0)) { go('over', 3000); return; }
    }
    if (g.left <= 0) next();
  };

  g.result = () => placePoints(Object.fromEntries(players.map((p) => {
    const i = g.finish.indexOf(p);
    return [p, i >= 0 ? 100 - i : g.pos[p]];
  })));

  g.view = (p) => ({
    screen: 'grandpa', key: 'g',
    st: g.phase === 'ready' ? 'ready' : g.finish.includes(p) ? 'finish' : g.phase === 'over' ? 'over' : g.caught[p] ? 'caught' : 'run',
    place: g.finish.indexOf(p) + 1,
    pct: Math.floor(g.pos[p] * 20) * 5,
  });
  return g;
}
