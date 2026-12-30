import { shuffle } from './util.js';

export const GAMES = ['battle', 'draw', 'kitchen', 'bomb', 'grandpa', 'aura'];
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

// seen — сколько раз игра уже была за вечер: сначала идут те, что были реже.
export function createMatch(ids, enabled, rng, size = Infinity, seen = {}) {
  const all = shuffle(enabled.filter((g) => GAMES.includes(g)), rng).sort((a, b) => (seen[a] ?? 0) - (seen[b] ?? 0));
  return {
    ids: [...ids],
    order: shuffle(all.slice(0, size), rng),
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
