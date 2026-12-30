import { create, TWISTS } from '../js/games/run.js'; import { ROOMS } from '../js/games/rooms.js'; import { seeded } from '../js/util.js'; import { steer } from '../test/brain.js';
const ids = (n) => Array.from({ length: n }, (_, i) => 'p' + i), pickR = process.argv[2], tw = process.argv[3], N = +(process.argv[4] ?? 10);
for (const id of Object.keys(ROOMS)) { if (pickR && pickR !== '-' && pickR !== id) continue; let line = id.padEnd(9);
  for (const n of [1, 2, 3, 4, 5, 6]) { let ok = 0, sum = 0, dead = 0; for (let s = 1; s <= N; s++) {
    const g = create({ players: ids(n), rng: seeded(s * 31), only: [id] }); g.tw = TWISTS.find((t) => t.id === tw) ?? null; g.tick(61000); let t = 0;
    while (g.phase === 'ready' || g.phase === 'play') { for (const p of g.players) steer(g, p); g.tick(25); t += 25; } if (g.ok) { ok++; sum += t; } dead += Object.values(g.oops).reduce((a, b) => a + b, 0); }
    line += `  ${n}: ${ok}/${N} ${(sum / Math.max(ok, 1) / 1000).toFixed(0)}с †${(dead / N).toFixed(1)}`; } console.log(line); }
