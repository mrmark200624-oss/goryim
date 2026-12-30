import { placePoints } from '../match.js';

// Фарм ауры. Делаешь позы — растёшь, накопил заряд — могаешь соперника. Кто первым набрал GOAL, тот Тру Адам.
export const GOAL = 1000, CHARGE = 5, FARM = 170000; // FARM считает только время фарма, без дуэлей
const GAP = 12000, LOW = -100, SIDE = 4; // SIDE: голос болельщика, один на дуэль
export const RANKS = [[-Infinity, 'Саб-3'], [120, 'Саб-5'], [280, 'Нормис'], [450, 'ХТН'], [630, 'Чадлайт'], [810, 'Чад'], [GOAL, 'Тру Адам']];
export const rankOf = (v) => RANKS.findLastIndex(([n]) => v >= n);

export function create({ players }) {
  const g = {
    id: 'aura', players, t: 0, clock: 0, gap: 8000, done: false, events: [], phase: 'ready', left: 4500,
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
      if (g.t - g.last[p] < 800 || ![0, 1, 2].includes(m.q)) return;
      g.last[p] = g.t;
      let d = -5;
      if (m.q) { d = Math.round((m.q === 2 ? 15 : 10) * (1 + g.combo[p] * 0.1)); g.combo[p] = Math.min(5, g.combo[p] + 1); g.charge[p] = Math.min(CHARGE, g.charge[p] + 1); } else g.combo[p] = 0;
      g.events.push({ k: 'pose', p, q: m.q, d, how: Math.floor(Number(m.how)) || 0 }); give(p, d);
      if (g.aura[p] >= GOAL) crown();
    } else if (m.t === 'mog' && g.phase === 'farm') {
      if (g.charge[p] < CHARGE || g.gap > 0 || m.to === p || !players.includes(m.to) || !g.online[m.to]) return;
      g.charge[p] = 0; g.duel = { a: p, b: m.to, n: { [p]: 0, [m.to]: 0 }, side: {} };
      go('duel', 4500, { a: p, b: m.to });
    } else if (m.t === 'side' && (g.phase === 'duel' || g.phase === 'mash')) {
      const d = g.duel; // болеть можно один раз за дуэль
      if (p === d.a || p === d.b || d.side[p] || (m.to !== d.a && m.to !== d.b)) return;
      d.side[p] = m.to; d.n[m.to] += SIDE; g.events.push({ k: 'side', p, to: m.to });
    } else if (m.t === 'mash' && g.phase === 'mash') {
      const d = g.duel;
      if ((p !== d.a && p !== d.b) || g.t - g.last[p] < 55) return;
      g.last[p] = g.t; d.n[p]++;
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
    else if (g.phase === 'duel') go('mash', 5000);
    else if (g.phase === 'mash') {
      const d = g.duel; // ничья в пользу того, на кого напали
      d.win = d.n[d.a] > d.n[d.b] ? d.a : d.b; d.lose = d.win === d.a ? d.b : d.a;
      d.steal = 30 + Math.round(Math.max(0, g.aura[d.lose]) * 0.12);
      go('mogged', 3500, { win: d.win, lose: d.lose, steal: d.steal });
      give(d.lose, -d.steal); give(d.win, d.steal);
      for (const [p, to] of Object.entries(d.side)) if (to === d.win) give(p, 20);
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
      duel: d && { a: d.a, b: d.b, win: d.win, steal: d.steal, side: d.side[p] ?? null },
    };
  };
  return g;
}
