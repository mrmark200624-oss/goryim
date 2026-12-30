// Свои фонк-биты: ковбелл, 808, хлопок, хэты. Считаются кодом: 4 такта вступления и 8 тактов дропа.
// step — шестнадцатая в секундах (удар = 4 шага, под него режутся эдиты), bell — нота ковбелла, bass — 808, mel — полутоны по тактам.
export const beatOf = (n) => SONGS[n].step * 4;
export const introOf = (n) => 4 * 16 * SONGS[n].step;
const _ = null, two = (...q) => q.flatMap((x) => [x, _, x, _]); // четверть двумя восьмыми
const MEL = [ // ступени от фа-диеза, null — пауза
  [0, null, 0, 12, null, 10, null, 7, 0, null, 0, 8, null, 7, 5, null],
  [0, null, 0, 12, null, 10, null, 7, 3, null, 5, null, 7, 5, 3, 1],
  [0, null, 0, 12, null, 13, null, 12, 0, null, 0, 10, null, 8, 7, null],
  [-2, null, -2, 10, null, 8, null, 7, 1, null, 3, null, 1, null, 0, null],
];
const KICK = [[0, 0], [3, 0], [6, 0], [10, -2]];
export const SONGS = [
  { name: 'Первый', step: 0.09, bell: 554.4, ratio: 1.483, bass: 46.25, fold: 6, mel: MEL, kick: KICK, root: [0, 0, -4, -2], clap: [4, 12] },
  { name: 'Погоня', step: 0.082, bell: 587.3, ratio: 1.5, bass: 36.7, kick: [[0, 0], [2, 0], [6, 0], [8, 0], [11, 3], [14, -2]], root: [0, 3, -4, -2], clap: [4, 12], mel: [
    [0, 0, _, 0, 3, _, 0, _, 7, _, 5, 3, _, 5, 3, _], [3, 3, _, 3, 7, _, 3, _, 10, _, 8, 7, _, 5, 3, _],
    [-4, _, 0, 3, _, 0, -4, _, 8, _, 7, 5, _, 3, 0, _], [-2, _, 2, 5, _, 2, -2, _, 10, 8, 7, 5, 3, 2, -2, _]] },
  { name: 'Мороз', step: 0.102, bell: 440, ratio: 1.41, bass: 41.2, kick: [[0, 0], [7, 0], [10, 1]], root: [0, 1, 0, -2], clap: [8], long: 1, mel: [
    [0, _, _, 0, _, _, 1, _, 0, _, _, -5, _, _, _, _], [1, _, _, 1, _, _, 3, _, 1, _, _, 0, _, _, -2, _],
    [0, _, _, 7, _, _, 6, _, 0, _, _, 3, _, 1, 0, _], [-2, _, _, 5, _, _, 3, _, 1, _, 1, _, 0, 0, 0, 0]] },
  { name: 'Табуретка', step: 0.115, bell: 659.3, ratio: 1.26, bass: 49, kick: [[0, 0], [3, 0], [4, 0], [7, 0], [11, 0], [12, 0]], root: [0, 0, 3, -2], clap: [3, 6, 10, 14], mel: [
    [0, _, _, 0, _, _, 0, _, 3, _, 0, _, -2, _, 0, _], [0, _, _, 0, _, _, 0, _, 5, _, 3, _, 0, _, -2, _],
    [3, _, _, 3, _, _, 3, _, 7, _, 3, _, 2, _, 3, _], [-2, _, _, -2, _, 2, _, 5, _, 2, _, 3, 2, _, 0, _]] },
  { name: 'Ночь', step: 0.094, bell: 493.9, ratio: 1.6, bass: 30.9, kick: [[0, 0], [5, 0], [8, 0], [13, 5]], root: [0, -4, 3, -2], clap: [4, 12, 15], mel: [
    [12, _, 7, _, 3, _, 7, _, 12, _, 7, 3, _, 7, 10, _], [8, _, 3, _, 0, _, 3, _, 8, _, 3, 0, _, 3, 7, _],
    [10, _, 7, _, 3, _, 7, _, 15, _, 10, 7, _, 10, 14, _], [14, _, 10, _, 5, _, 10, _, 14, 12, 10, 8, 7, 5, 3, 2]] },
  // Jingle Bells, 1857, мелодия в общественном достоянии.
  { name: 'Бубенцы', step: 0.088, bell: 466.2, ratio: 1.5, bass: 58.3, kick: KICK, root: [0, 0, 0, 0, -7, 0, 2, -5], clap: [4, 12], mel: [
    [...two(4, 4), 4, _, 4, _, 4, _, _, _], [...two(4, 4), 4, _, 4, _, 4, _, _, _], two(4, 7, 0, 2), [4, _, 4, _, 4, _, 4, _, 4, _, _, _, 7, 7, 7, 7],
    two(5, 5, 5, 5), two(5, 4, 4, 4), two(4, 2, 2, 4), [2, _, 2, _, 2, _, 2, _, 7, _, 7, _, 7, 7, 7, 7]] },
];
export function render(n = 0, rate = 44100) {
  const { step: STEP, bell, ratio, bass, fold = 99, mel, kick, root, clap, long } = SONGS[n];
  const len = Math.round(12 * 16 * STEP * rate), out = new Float32Array(len), duck = new Float32Array(len).fill(1), low = new Float32Array(len);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 1073741824) - 1;
  const add = (buf, t, dur, fn) => { const a = Math.round(t * rate), n = Math.round(dur * rate); for (let i = 0; i < n; i++) buf[(a + i) % len] += fn(i / rate, i / n); };
  const sq = (p) => (p % 1 < 0.5 ? 1 : -1);
  for (let bar = 0; bar < 12; bar++) {
    const drop = bar >= 4, T = bar * 16 * STEP, at = drop ? bar - 4 : bar, m = mel[at % mel.length];
    m.forEach((s, i) => {
      if (s === null) return; const f = bell * 2 ** ((s < fold ? s : s - 12) / 12), v = drop ? 0.3 : 0.13; let lp = 0;
      add(out, T + i * STEP, 0.26, (t) => { const x = Math.tanh((sq(f * t) + sq(f * ratio * t)) * 0.9) * Math.exp(-t * 15) * v; lp += (x - lp) * (drop ? 0.55 : 0.12); return lp; });
      add(out, T + (i + 3) * STEP, 0.2, (t) => (sq(f * t) + sq(f * ratio * t)) * Math.exp(-t * 18) * v * 0.13); // эхо
    });
    if (!drop) { if (bar === 3) for (let i = 0; i < 16; i++) add(out, T + i * STEP, 0.08, (t) => rnd() * Math.exp(-t * 40) * (0.05 + i * 0.018)); if (bar > 1) for (let i = 0; i < 16; i += 2) add(out, T + i * STEP, 0.03, (t) => rnd() * Math.exp(-t * 160) * 0.1); continue; }
    for (const [i, o] of kick) {
      const f0 = bass * 2 ** ((root[at % root.length] + o) / 12); let p = 0;
      add(low, T + i * STEP, long ? 0.7 : 0.42, (t, u) => { p += (f0 + 190 * Math.exp(-t * 38)) / rate; return Math.tanh(Math.sin(p * Math.PI * 2) * 3.4) * Math.exp(-t * (long ? 1.8 : 3.2)) * Math.min(1, (1 - u) * 8) * 0.62; });
      const a = Math.round((T + i * STEP) * rate); for (let q = 0; q < rate * 0.16; q++) duck[(a + q) % len] = Math.min(duck[(a + q) % len], 0.35 + (0.65 * q) / (rate * 0.16));
    }
    for (const i of clap) add(out, T + i * STEP, 0.2, (t) => rnd() * (Math.exp(-t * 26) + (t < 0.03 && (t * 1000) % 11 < 5 ? 0.5 : 0)) * 0.42);
    for (let i = 0; i < 16; i++) { let last = 0; const roll = bar % 2 && i > 13; for (let q = 0; q < (roll ? 3 : 1); q++) add(out, T + i * STEP + (q * STEP) / 3, 0.05, (t) => { const n = rnd(), x = n - last; last = n; return x * Math.exp(-t * (i % 4 === 2 ? 45 : 130)) * (i % 2 ? 0.07 : 0.15); }); }
  }
  for (let i = 0; i < len; i++) out[i] = Math.tanh((out[i] * duck[i] + low[i]) * 1.25) * 0.88;
  return out;
}
