import { placePoints } from '../match.js';
import { range } from '../util.js';

export const GRACE = 500;
export const LIMIT = 85000;
const BACK = 0.35, PLACE = [3, 2, 1]; // сколько пути теряешь, если спалился
export const NIGHTS = [{ name: 'За салатом' }, { name: 'За тортом', nerve: 0.8 }, { name: 'За шампанским', nerve: 0.65 }];
const BASE = 1 / 21000; // доля пути за мс

export function create({ players, rng }) {
  const g = {
    id: 'grandpa', players, t: 0, done: false, events: [],
    pos: {}, hold: {}, held: {}, caught: {}, finish: [], online: {},
    phase: 'ready', left: 4500, night: 0, sum: {},
  };
  for (const p of players) { g.pos[p] = 0; g.hold[p] = false; g.held[p] = 0; g.caught[p] = 0; g.online[p] = true; g.sum[p] = 0; }

  const go = (phase, ms) => { g.phase = phase; g.left = ms; g.events.push({ k: phase }); };

  function dusk() { // новая ночь: все снова у двери
    g.night++; g.t = 0; g.finish = []; for (const p of players) { g.pos[p] = 0; g.held[p] = 0; g.caught[p] = g.hold[p] ? 1 : 0; }
    go('ready', 4500);
  }
  function dawn() {
    const rest = players.filter((p) => !g.finish.includes(p)).sort((a, b) => g.pos[b] - g.pos[a]);
    g.finish.forEach((p, i) => { g.sum[p] += PLACE[i] ?? 1; }); if (!g.finish.length) for (const p of rest) if (g.pos[p] === g.pos[rest[0]]) g.sum[p] += 1;
    go('over', 4500);
  }
  function next() {
    const nerve = NIGHTS[g.night].nerve ?? 1;
    if (g.phase === 'ready' || g.phase === 'awake') go('sleep', range(rng, 2000, 5400) * nerve);
    else if (g.phase === 'sleep') go('stir', range(rng, 600, 1200));
    else if (g.phase === 'stir') {
      if (rng() < 0.3) go('sleep', range(rng, 900, 2600)); // ложная тревога
      else go('awake', range(rng, 1700, 2500));
      g.awakeFor = 0;
    } else if (g.phase === 'over') { if (g.night + 1 < NIGHTS.length) dusk(); else g.done = true; }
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
            g.caught[p] = 1; g.pos[p] = Math.max(0, g.pos[p] - BACK); g.held[p] = 0;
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
      if (g.t >= LIMIT || rest.length <= (g.finish.length ? 1 : 0)) { dawn(); return; }
    }
    if (g.left <= 0) next();
  };

  g.result = () => placePoints(Object.fromEntries(players.map((p) => [p, g.sum[p] + (g.phase === 'over' ? 0 : g.pos[p] * 0.5)])));

  g.view = (p) => ({
    screen: 'grandpa', key: 'g', night: g.night,
    st: g.phase === 'ready' ? 'ready' : g.finish.includes(p) ? 'finish' : g.phase === 'over' ? 'over' : g.caught[p] ? 'caught' : 'run',
    place: g.finish.indexOf(p) + 1,
    pct: Math.floor(g.pos[p] * 20) * 5,
  });
  return g;
}
