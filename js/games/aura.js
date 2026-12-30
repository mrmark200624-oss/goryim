import { placePoints } from '../match.js';

// Фарм ауры. Ловишь момент — растёшь, накопил заряд — могаешь соперника. Кто первым набрал GOAL, тот Тру Адам.
export const GOAL = 1000, CHARGE = 4;
const FARM = 60000, GAP = 7000, LOW = -300; // FARM считает только время фарма, без дуэлей
export const RANKS = [[-Infinity, 'Саб-3'], [120, 'Саб-5'], [280, 'Нормис'], [450, 'ХТН'], [630, 'Чадлайт'], [810, 'Чад'], [GOAL, 'Тру Адам']];
export const rankOf = (v) => RANKS.findLastIndex(([n]) => v >= n);

export function create({ players }) {
  const g = {
    id: 'aura', players, t: 0, clock: 0, gap: 3000, done: false, events: [], phase: 'ready', left: 3500,
    aura: {}, combo: {}, charge: {}, online: {}, last: {}, duel: null, champ: null,
  };
  for (const p of players) { g.aura[p] = 0; g.combo[p] = 0; g.charge[p] = 0; g.online[p] = true; g.last[p] = -1e4; }
  const go = (phase, ms, e = {}) => { g.phase = phase; g.left = ms; g.events.push({ k: phase, ...e }); };

  function give(p, d) {
    const was = rankOf(g.aura[p]);
    g.aura[p] = Math.max(LOW, Math.min(GOAL, Math.round(g.aura[p] + d)));
    const now = rankOf(g.aura[p]);
    if (now > was) g.events.push({ k: 'rank', p, r: now });
  }
  function crown() {
    const best = Math.max(...players.map((p) => g.aura[p]));
    g.champ = best > 0 ? players.find((p) => g.aura[p] === best) : null;
    go('over', best > 0 ? 9000 : 4000, { p: g.champ });
  }

  g.input = (p, m) => {
    if (!(p in g.aura) || !g.online[p]) return;
    if (m.t === 'pose' && g.phase === 'farm') {
      if (g.t - g.last[p] < 330 || ![0, 1, 2].includes(m.q)) return;
      g.last[p] = g.t;
      let d = -25;
      if (m.q) { d = Math.round((m.q === 2 ? 20 : 10) * (1 + g.combo[p] * 0.25)); g.combo[p] = Math.min(4, g.combo[p] + 1); g.charge[p] = Math.min(CHARGE, g.charge[p] + 1); } else g.combo[p] = 0;
      g.events.push({ k: 'pose', p, q: m.q, d }); give(p, d);
      if (g.aura[p] >= GOAL) crown();
    } else if (m.t === 'mog' && g.phase === 'farm') {
      if (g.charge[p] < CHARGE || g.gap > 0 || m.to === p || !players.includes(m.to) || !g.online[m.to]) return;
      g.charge[p] = 0; g.duel = { a: p, b: m.to, n: { [p]: 0, [m.to]: 0 } };
      go('duel', 2000, { a: p, b: m.to });
    } else if (m.t === 'mash' && g.phase === 'mash') {
      const { a, b, n } = g.duel, own = p === a || p === b, to = own ? p : m.to;
      if (to !== a && to !== b) return;
      if (g.t - g.last[p] < (own ? 55 : 110)) return;
      g.last[p] = g.t; n[to] += own ? 1 : 0.3; // болельщики помогают, но решает сам боец
    }
  };
  g.setOnline = (p, on) => { if (p in g.aura) g.online[p] = on; };

  g.tick = (dt) => {
    if (g.done) return;
    g.t += dt; g.left -= dt;
    if (g.phase === 'farm') {
      g.clock += dt; g.gap = Math.max(0, g.gap - dt); g.left = FARM - g.clock;
      if (g.clock >= FARM) crown();
      return;
    }
    if (g.left > 0) return;
    if (g.phase === 'ready') go('farm', FARM);
    else if (g.phase === 'duel') go('mash', 4000);
    else if (g.phase === 'mash') {
      const d = g.duel; // ничья в пользу того, на кого напали
      d.win = d.n[d.a] > d.n[d.b] ? d.a : d.b; d.lose = d.win === d.a ? d.b : d.a;
      d.steal = 60 + Math.round(Math.max(0, g.aura[d.lose]) * 0.25);
      go('mogged', 2800, { win: d.win, lose: d.lose, steal: d.steal });
      give(d.lose, -d.steal); give(d.win, d.steal);
    } else if (g.phase === 'mogged') {
      g.duel = null; g.gap = GAP;
      if (players.some((p) => g.aura[p] >= GOAL)) crown(); else go('farm', FARM - g.clock);
    } else if (g.phase === 'over') g.done = true;
  };

  g.result = () => placePoints(Object.fromEntries(players.map((p) => [p, g.aura[p] + (p === g.champ ? 1 : 0)])));
  g.view = (p) => {
    const d = g.duel;
    return {
      screen: 'aura', key: 'a', phase: g.phase, aura: g.aura[p], rank: rankOf(g.aura[p]), charge: g.charge[p], combo: g.combo[p],
      ready: g.phase === 'farm' && g.charge[p] >= CHARGE && g.gap <= 0,
      targets: players.filter((x) => x !== p && g.online[x]), champ: g.champ,
      duel: d && { a: d.a, b: d.b, win: d.win, steal: d.steal },
    };
  };
  return g;
}
