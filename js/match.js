import { shuffle } from './util.js';

export const GAMES = ['battle', 'impostor', 'kitchen', 'bomb', 'grandpa', 'aura'];
const PLACE = [3, 2, 1];

// Очки по местам. При равенстве все получают очки более высокого места.
export function placePoints(values) {
  const all = Object.values(values);
  const out = {};
  for (const [id, v] of Object.entries(values)) {
    out[id] = PLACE[all.filter((x) => x > v).length] ?? 0;
  }
  return out;
}

export function createMatch(ids, enabled, rng) {
  return {
    ids: [...ids],
    order: shuffle(enabled.filter((g) => GAMES.includes(g)), rng),
    idx: 0,
    scores: Object.fromEntries(ids.map((id) => [id, 0])),
    last: {},
  };
}

export function applyResult(match, points) {
  const scores = { ...match.scores };
  const last = {};
  for (const id of match.ids) {
    last[id] = points[id] ?? 0;
    scores[id] += last[id];
  }
  return { ...match, scores, last, idx: match.idx + 1 };
}

export const isOver = (m) => m.idx >= m.order.length;

export function winners(m) {
  const best = Math.max(...Object.values(m.scores));
  return m.ids.filter((id) => m.scores[id] === best);
}
