// «Впиши своё»: перед игрой каждый сочиняет пару штук, из них собирается сама игра.
import { cleanText, cleanStrokes, shuffle } from '../util.js';

export const WRITE_MS = 60000;
// asks — все вопросы игры, per — сколько достаётся каждому.
export function writer({ g, players, rng, asks, per, done }) {
  const deck = shuffle(asks, rng), mine = {}, at = {}, book = [];
  players.forEach((p, i) => { mine[p] = Array.from({ length: per }, (_, j) => deck[(i * per + j) % deck.length]); at[p] = 0; });
  g.phase = 'write'; g.left = WRITE_MS; g.book = book; g.wrote = at; g.per = per;
  const end = () => { if (g.phase === 'write') done(book); };
  const check = () => { if (players.every((p) => !g.online[p] || at[p] >= per)) end(); };
  return {
    check,
    tick(dt) { g.left -= dt; if (g.left <= 0) end(); },
    input(p, m) {
      if (m.t !== 'write' || !(p in at) || m.i !== at[p] || at[p] >= per) return;
      const a = mine[p][at[p]++], text = cleanText(m.text, a.max), art = a.draw ? cleanStrokes(m.art, 40, 900) : [];
      const trait = a.traits?.some(([id]) => id === m.trait) ? m.trait : a.traits?.[0][0];
      if (text || art.length) book.push({ k: a.k, text, art, trait, by: p });
      g.events.push({ k: 'wrote', p }); check();
    },
    view: (p) => ({ screen: 'write', i: at[p], of: per, ask: mine[p]?.[at[p]] ?? null }),
  };
}
// Голосует один: ему выпало решать за всех.
export const picker = (g, who, opts) => ({ who, opts, view: (p) => ({ screen: 'pick', mine: p === who, who, opts: opts.map(({ id, name }) => ({ id, name })) }) });
