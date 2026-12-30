// Персонажи и рисунки, общие для телефона и телевизора. Стиль: наклейка с жирным контуром и тенью.
export const COLORS = ['#F0443E', '#17B27A', '#2F8FF0', '#F0569A', '#FF9F1C', '#8E6CF5'];
export const INKS = ['#2C2C2C', '#E24B4A', '#378ADD', '#1D9E75', '#BA7517', '#FFFFFF'];
export const SKIN = '#FFD0B0', INK = '#1C1230';
const TAU = Math.PI * 2;

// Лист может быть не квадратным: tall — его высота.
export function strokes(ctx, list, x, y, size, width, color, tall = size) {
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const s of list) {
    ctx.strokeStyle = ctx.fillStyle = color ? color(s) : INKS[s.c] ?? INKS[0];
    ctx.lineWidth = width;
    const X = (i) => x + (s.p[i] * size) / 1000, Y = (i) => y + (s.p[i] * tall) / 1000, n = s.p.length;
    ctx.beginPath();
    if (n <= 2) { ctx.arc(X(0), Y(1), width / 2, 0, TAU); ctx.fill(); continue; }
    ctx.moveTo(X(0), Y(1));
    for (let i = 2; i < n - 2; i += 2) ctx.quadraticCurveTo(X(i), Y(i + 1), (X(i) + X(i + 2)) / 2, (Y(i + 1) + Y(i + 3)) / 2);
    ctx.lineTo(X(n - 2), Y(n - 1));
    ctx.stroke();
  }
}

const paths = new Map();
const P2 = (d) => { let p = paths.get(d); if (!p) { if (paths.size > 3000) paths.clear(); p = new Path2D(d); paths.set(d, p); } return p; };
// Кисть: контур, заливка, простая тень справа внизу.
export function brush(ctx) {
  const b = {
    p(d, fill, lw = 2.4, ink = INK) { const q = P2(d); if (fill) { ctx.fillStyle = fill; ctx.fill(q); } if (lw) { ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.lineJoin = ctx.lineCap = 'round'; ctx.stroke(q); } },
    c(x, y, r, fill, lw = 2.4, ink = INK) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.stroke(); } },
    e(x, y, rx, ry, fill, lw = 2.4, ink = INK) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.stroke(); } },
    r(x, y, w, h, r, fill, lw = 2.4, ink = INK) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.stroke(); } },
    // Внутри фигуры d рисуется fn: полосы, узоры, тени не вылезают за край.
    in(d, fn) { ctx.save(); ctx.clip(P2(d)); fn(); ctx.restore(); },
  };
  return b;
}

// Готовые рожи в квадрате 100×100.
const MOODS = {
  1: (b) => { b.c(33, 43, 6, INK, 0); b.c(67, 43, 6, INK, 0); b.c(31, 41, 2, '#fff', 0); b.c(65, 41, 2, '#fff', 0); b.p('M27 60 Q50 90 73 60 Q50 68 27 60Z', '#7A1F2B', 3); b.p('M38 66 Q50 69 62 66', null, 4, '#fff'); },
  2: (b) => { b.p('M24 44 H42 M58 44 H76', null, 5); b.p('M22 33 H44 M56 33 H78', null, 5); b.p('M34 72 H66', null, 4.5); },
  3: (b) => { b.c(32, 42, 13, '#fff', 3); b.c(68, 42, 13, '#fff', 3); b.c(32, 42, 3.5, INK, 0); b.c(68, 42, 3.5, INK, 0); b.e(50, 76, 9, 13, '#7A1F2B', 3); b.p('M18 22 Q30 14 42 22 M58 22 Q70 14 82 22', null, 4); },
  4: (b) => { b.p('M20 42 Q33 30 45 42 Q33 50 20 42Z M56 42 Q68 30 80 42 Q68 50 56 42Z', '#fff', 3); b.c(38, 42, 4.5, INK, 0); b.c(74, 42, 4.5, INK, 0); b.p('M20 32 L44 34 M56 30 Q70 16 82 24', null, 5); b.p('M34 70 Q56 78 74 60', null, 4.5); },
  5: (b) => { b.p('M22 40 Q33 52 44 40 M56 40 Q67 52 78 40', null, 4.5); b.p('M27 50 Q22 90 30 100 H40 Q36 70 36 50Z M64 50 Q64 70 60 100 H70 Q78 90 73 50Z', '#6CC6FF', 2.5); b.p('M36 78 Q50 60 64 78 Q50 86 36 78Z', '#7A1F2B', 3); },
  6: (b) => { b.c(33, 43, 10, '#fff', 3); b.c(68, 45, 13, '#fff', 3); b.c(36, 47, 4, INK, 0); b.c(63, 41, 4, INK, 0); b.p('M22 40 Q33 30 44 40 M54 40 Q68 28 82 40', '#F2A98A', 3); b.p('M30 74 Q40 66 50 74 T70 72', null, 4.5); b.c(50, 58, 9, '#F0443E', 3); b.e(18, 62, 9, 6, '#F0443E88', 0); b.e(82, 62, 9, 6, '#F0443E88', 0); },
  8: (b) => { b.r(-5, -5, 110, 110, 0, '#7CC242', 0); for (let i = 0; i < 26; i++) b.p(`M${(i * 37) % 100} ${(i * 23) % 100} l-3 8`, null, 2.4, '#5A9A2B'); b.p('M12 34 Q30 16 47 44 Q28 52 12 34Z M88 34 Q70 16 53 44 Q72 52 88 34Z', '#FFE84D', 3); b.c(36, 38, 4, '#D61F45', 0); b.c(64, 38, 4, '#D61F45', 0); b.p('M6 28 Q28 8 48 38 M94 28 Q72 8 52 38', null, 7, '#3F7320'); b.p('M44 52 Q50 48 56 52 L50 57Z', '#3F7320', 2); b.p('M14 62 Q50 92 86 56 Q80 86 52 84 Q24 84 14 62Z', '#FFF3B0', 3); b.p('M30 74 V79 M42 78 V84 M56 79 V84 M70 73 V80', null, 2); },
  9: (b) => { b.p('M20 32 Q30 22 42 30 M58 30 Q70 22 80 32', null, 4.5); b.c(33, 42, 9, '#fff', 3); b.c(67, 42, 9, '#fff', 3); b.c(33, 42, 3, INK, 0); b.c(67, 42, 3, INK, 0); b.e(50, 74, 13, 19, '#7A1F2B', 3); b.p('M41 63 Q50 58 59 63', null, 4, '#fff'); for (const s of [-1, 1]) { const x = (v) => 50 + s * v; b.p(`M${x(52)} 98 Q${x(24)} 96 ${x(25)} 62 Q${x(29)} 56 ${x(32)} 66 L${x(34)} 50 Q${x(38)} 44 ${x(40)} 52 L${x(42)} 48 Q${x(46)} 44 ${x(48)} 54Z`, '#FFE3CF', 3); } },
  10: (b) => { b.r(-5, -5, 110, 110, 0, '#C9C9CF', 0); b.p('M100 0 V100 H58 Q80 70 76 30Z', '#8E8E98', 0); b.p('M20 36 L46 40 M80 36 L54 40', null, 7); b.p('M26 46 H42 M58 46 H74', null, 4.5); b.p('M50 40 V58 L44 62 H56', null, 3); b.p('M34 72 Q52 76 68 68', null, 4.5); b.p('M12 58 L24 88 L42 96 M88 58 L76 88 L58 96 M50 86 V94', null, 4); b.p('M22 62 L30 78 M78 62 L70 78', null, 2.6, '#6C6C78'); },
  11: (b) => { b.r(-5, -5, 110, 110, 0, '#E9A94B', 0); b.e(50, 74, 34, 28, '#FFF3DC', 0); b.e(24, 32, 12, 8, '#FFF3DC', 0); b.e(76, 32, 12, 8, '#FFF3DC', 0); b.p('M22 44 Q32 34 42 46 Q32 50 22 44Z M58 46 Q68 34 78 44 Q68 50 58 46Z', '#fff', 3); b.c(37, 43, 4, INK, 0); b.c(73, 42, 4, INK, 0); b.e(50, 58, 9, 6.5, INK, 0); b.p('M50 64 V72 Q42 82 32 74 M50 72 Q60 82 70 72', null, 3.5); },
  7: (b) => { b.p('M20 38 L46 46 M80 38 L54 46', null, 7); b.c(35, 50, 4.5, INK, 0); b.c(65, 50, 4.5, INK, 0); b.p('M32 76 Q50 64 68 76', null, 4.5); b.p('M44 24 V32 M56 24 V32', null, 3); },
};
export function face(ctx, list, x, y, size, mood = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 100, size / 100);
  ctx.beginPath(); ctx.arc(50, 50, 50, 0, TAU); ctx.clip();
  const g = ctx.createRadialGradient(38, 32, 8, 50, 50, 56); g.addColorStop(0, '#FFE3CF'); g.addColorStop(0.65, SKIN); g.addColorStop(1, '#EFA983');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 100, 100);
  if (mood === 0 && list?.length) strokes(ctx, list, 0, 0, 100, 3.6);
  else if (mood > 7) MOODS[mood]?.(brush(ctx));
  else {
    ctx.fillStyle = '#FF8F7A66'; ctx.beginPath(); ctx.arc(20, 60, 9, 0, TAU); ctx.arc(80, 60, 9, 0, TAU); ctx.fill();
    const b = brush(ctx); if (mood !== 6) b.p('M48 48 Q42 60 50 61', null, 3.5, '#C9704F'); (MOODS[mood] ?? MOODS[1])(b);
  }
  ctx.restore();
}
const cache = new WeakMap(), none = [];
function faceImg(list, mood) {
  let m = cache.get(list); if (!m) cache.set(list, (m = {}));
  if (!m[mood]) { const c = document.createElement('canvas'); c.width = c.height = 360; face(c.getContext('2d'), list, 0, 0, 360, mood); m[mood] = c; }
  return m[mood];
}

function goose(b, s = 1, t = 0) { // гусь стоит в точке 0,0
  b.p('M-13 -4 Q-15 -17 0 -17 Q4 -17 6 -20 L6 -33 Q7 -41 14 -40 Q21 -38 19 -31 L17 -14 Q15 0 2 0 Q-10 1 -13 -4Z', '#fff', 2);
  b.p('M19 -35 L29 -32 L19 -29Z', '#FF9F1C', 1.8); b.c(14.5, -35, 1.7, INK, 0); b.p('M10 -39 L17 -37', null, 1.8); b.p('M-9 -10 Q0 -4 8 -11', null, 1.8);
}

const HATS = {
  0: (b, c) => { b.p('M-25 -12 Q-14 -48 18 -45 Q19 -30 26 -12Z', c); b.p('M8 -42 Q12 -28 24 -14 L26 -12 H12 Q14 -26 8 -42Z', '#0003', 0); b.r(-29, -19, 58, 11, 5.5, '#fff'); b.c(20, -44, 7.5, '#fff'); },
  1: (b) => { b.p('M-27 -10 Q-28 -40 0 -40 Q28 -40 27 -10Z', '#7A4A2B'); b.p('M-31 -12 Q-36 18 -24 22 Q-16 18 -20 -12Z M31 -12 Q36 18 24 22 Q16 18 20 -12Z', '#5C3520'); b.p('M-24 -8 Q-24 -27 0 -28 Q24 -27 24 -8Z', '#9C6A42'); b.p('M0 -26 L2.6 -19 L10 -19 L4 -14.500 L6 -8 L0 -12 L-6 -8 L-4 -14.500 L-10 -19 L-2.600 -19Z', '#F0443E', 1.6); },
  2: (b) => { b.p('M-24 -14 V-40 H24 V-14Z', '#A9B7C9'); b.p('M10 -40 H24 V-14 H12Z', '#0002', 0); b.p('M-18 -36 V-20', null, 4, '#fff'); b.r(-29, -18, 58, 7, 3, '#C8D4E2'); b.p('M24 -30 H44', null, 7); b.p('M26 -30 H43', null, 3.500, '#5B6B80'); },
  3: (b) => { b.p('M-14 -20 Q-30 -34 -24 -54 M-25 -38 L-38 -44 M-26 -46 L-34 -56 M14 -20 Q30 -34 24 -54 M25 -38 L38 -44 M26 -46 L34 -56', null, 8); b.p('M-14 -20 Q-30 -34 -24 -54 M-25 -38 L-38 -44 M-26 -46 L-34 -56 M14 -20 Q30 -34 24 -54 M25 -38 L38 -44 M26 -46 L34 -56', null, 4, '#B77A45'); b.p('M-25 -11 Q0 -32 25 -11 L22 -6 Q0 -24 -22 -6Z', '#F0443E'); },
  4: (b) => { b.p('M-24 -14 Q0 -30 24 -14 Q18 -30 0 -30 Q-18 -30 -24 -14Z', '#C79A5B'); b.p('M-20 -18 L-26 -24 M20 -18 L27 -23 M-8 -24 L-12 -31', null, 2.500, '#8A6233'); b.ctx.save(); b.ctx.translate(-3, -26); b.ctx.scale(1.05, 1.05); goose(b); b.ctx.restore(); },
  5: (b) => { b.p('M-28 -8 L-20 -44 H20 L28 -8Z', '#2F8FF0'); b.p('M8 -44 H20 L28 -8 H14Z', '#0003', 0); b.r(-31, -13, 62, 8, 4, '#5FB0FF'); b.p('M-24 -30 Q0 -76 24 -30', null, 2.600); },
  6: (b) => { b.p('M-32 -8 Q-40 -46 0 -56 Q40 -46 32 -8 Q0 -30 -32 -8Z', '#D61F45'); b.p('M-26 -16 Q-30 -40 0 -48 Q30 -40 26 -16 Q0 -36 -26 -16Z', '#FFC83D', 2); for (const [x, y, c] of [[0, -40, '#2F8FF0'], [-14, -34, '#fff'], [14, -34, '#fff'], [-22, -24, '#17B27A'], [22, -24, '#17B27A']]) b.c(x, y, 3.400, c, 1.600); for (let i = -3; i < 4; i++) b.c(i * 8, -13 - (9 - i * i) * 0.75, 2.600, '#fff', 1.300); },
  7: (b) => { b.p('M-27 -11 Q-26 -42 0 -42 Q26 -42 27 -11Z', '#C8D4E2'); for (let y = 0; y < 3; y++) for (let x = -3; x < 4; x++) if (Math.abs(x) < 4 - y * 0.7) b.c(x * 7 + (y % 2) * 3, -18 - y * 7, 1.500, INK, 0); b.p('M-20 -38 Q-32 -44 -22 -50 M20 -38 Q32 -44 22 -50', null, 3); b.p('M-6 -40 Q-14 -52 -4 -56 Q6 -60 2 -48 Q12 -54 8 -42', '#FFE9A8', 2); },
  8: (b, c) => { b.p('M-20 -14 L4 -62 L24 -14 Q0 -24 -20 -14Z', '#FFC83D'); b.in('M-20 -14 L4 -62 L24 -14 Q0 -24 -20 -14Z', () => { b.p('M-24 -24 L22 -44 M-20 -8 L30 -30', null, 6, c); }); b.p('M-20 -14 L4 -62 L24 -14 Q0 -24 -20 -14Z', null); b.p('M4 -62 L-4 -70 M4 -62 L5 -73 M4 -62 L13 -69', null, 3, '#F0569A'); },
  10: (b) => { const d = 'M-19 -14 L-24 -66 Q2 -76 27 -64 L20 -14Z'; b.p(d, '#fff'); b.in(d, () => { for (let i = 0; i < 3; i++) b.p(`M-34 ${-58 + i * 19} Q2 ${-68 + i * 19} 36 ${-56 + i * 19}`, null, 9, '#E3263B'); b.p('M12 -76 L30 -70 L24 -10 H12Z', '#0002', 0); }); b.p(d, null); b.e(0, -13, 33, 6.5, '#fff'); },
  11: (b) => { b.r(-29, -31, 58, 58, 1, '#D69A72'); for (const [x, y, w, h, c] of [[-29, -31, 58, 15, '#4A2A18'], [-29, -16, 7, 8, '#4A2A18'], [22, -16, 7, 8, '#4A2A18'], [-22, -9, 7, 7, '#fff'], [-15, -9, 7, 7, '#3C5BD6'], [8, -9, 7, 7, '#3C5BD6'], [15, -9, 7, 7, '#fff'], [-7, -1, 14, 7, '#B0714C'], [-15, 7, 30, 13, '#4A2A18'], [-7, 7, 14, 6, '#C98A78'], [-29, 14, 7, 13, '#C4855D'], [8, -31, 14, 7, '#5E3822']]) b.r(x, y, w, h, 0, c, 0); b.r(-29, -31, 58, 58, 1, null, 3); },
  12: (b) => { b.p('M-31 -12 Q-24 -46 0 -46 Q24 -46 31 -12Z', '#E8F2FA'); b.p('M10 -45 Q26 -40 31 -12 H20Z', '#0002', 0); b.r(-34, -17, 68, 8, 4, '#fff'); b.p('M-30 -10 Q-26 4 -20 -8 Q-12 2 -8 -9 Q4 4 10 -9 Q18 6 24 -9 Q30 0 32 -10Z', '#FFF3C4', 2); for (let i = 0; i < 9; i++) b.c(-26 + i * 6.5, -8 + (i % 3) * 2, 2.6, ['#5FAE2E', '#FF9F1C', '#F0569A'][i % 3], 1.2); b.p('M-16 -36 Q-22 -28 -23 -22', null, 3.5, '#fff'); },
  13: (b) => { b.p('M-27 -10 L-31 -42 L-15 -28 L0 -50 L15 -28 L31 -42 L27 -10Z', '#D5DEE8'); b.p('M-22 -14 L-24 -30 L-13 -20 L-4 -36 L0 -16 L8 -32 L14 -18 L24 -30', null, 1.6, '#8F9FB3'); b.p('M-24 -14 L0 -20 L24 -14', null, 2, '#fff'); b.c(0, -26, 4, '#FF9F1C'); },
  14: (b) => { for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = 0.25 + i * 0.24, x = s * Math.cos(a) * 27, y = -Math.sin(a) * 27; b.p(`M${x.toFixed(1)} ${y.toFixed(1)} q${s * 9} -3 ${s * 5} -12 q${-s * 9} 2 ${-s * 5} 12Z`, i % 2 ? '#7BC043' : '#5FAE2E', 1.800); } b.c(0, -27, 3.500, '#FFC83D', 1.600); },
  9: (b) => { b.p('M-14 -22 Q-18 -30 -12 -32 M-4 -25 Q-4 -34 2 -34 M6 -24 Q12 -33 16 -29', null, 2.600); b.e(-9, -16, 6, 3, '#fff9', 0); },
};
const EYES = {
  1: (b) => { b.p('M-23 -9 H23 V-4 H20 V1 H17 V4 H6 V1 H3 V-4 H-3 V1 H-6 V4 H-17 V1 H-20 V-4 H-23Z', '#111', 0); b.p('M-16 -5 H-12 V-1 H-16Z M7 -5 H11 V-1 H7Z', '#fff', 0); },
  2: (b) => { for (const x of [-10, 10]) b.p(`M${x} 7 Q${x - 13} -3 ${x - 7} -9 Q${x - 2} -12 ${x} -6 Q${x + 2} -12 ${x + 7} -9 Q${x + 13} -3 ${x} 7Z`, '#FF2E63'); b.p('M-13 -6 L-11 -7 M7 -6 L9 -7', null, 2, '#fff'); },
  3: (b) => { b.c(9, -3, 9, '#BFE6FF66', 3, '#FFC83D'); b.c(9, -3, 10.500, null, 1.400); b.p('M18 0 Q26 14 20 30', null, 1.800, '#FFC83D'); },
  4: (b, c, t) => { const j = Math.sin(t * 40) * 1.500; for (const x of [-9, 9]) { b.p(`M${x} -4 L${x + 70} ${26 + j}`, null, 6, '#FF1E3C'); b.p(`M${x} -4 L${x + 70} ${26 + j}`, null, 2.200, '#fff'); b.c(x, -4, 5, '#fff', 3, '#FF1E3C'); } },
  5: (b) => { b.r(-22, -13, 44, 19, 8, '#7FD6FF99', 4, '#FFC83D'); b.r(-24, -15, 48, 23, 10, null, 1.600); b.p('M-14 -9 L-18 0 M-7 -10 L-13 2', null, 2.500, '#fff'); b.p('M24 -4 Q34 -10 32 -34', null, 6); b.p('M24 -4 Q34 -10 32 -34', null, 3, '#FF9F1C'); },
  6: (b) => { for (const x of [-10, 10]) b.p(`M${x} -14 L${x + 3} -6 L${x + 11} -5 L${x + 5} 0 L${x + 7} 8 L${x} 4 L${x - 7} 8 L${x - 5} 0 L${x - 11} -5 L${x - 3} -6Z`, '#FFC83D'); },
  7: (b) => { for (const x of [-10, 10]) { b.c(x, -4, 9, '#9BD94E'); b.c(x, -4, 6.500, '#DDF5B0', 0); for (const [a, d] of [[-2, -2], [2, -2], [0, 2]]) b.e(x + a, -4 + d, 0.900, 1.600, '#7FB53A', 0); } },
};
const BEARD_BACK = {
  0: (b) => b.p('M-27 -2 Q-36 14 -24 22 Q-22 34 -9 33 Q0 42 9 33 Q22 34 24 22 Q36 14 27 -2Z', '#fff'),
  3: (b, c, t) => { for (let i = 0; i < 26; i++) { const a = 0.05 + (i / 25) * 3.04, r = 29 + (i % 3) * 3; b.p(`M${(Math.cos(a) * 20).toFixed(1)} ${(Math.sin(a) * 20).toFixed(1)} L${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`, null, 5, ['#FFC83D', '#F0569A', '#7FD6FF'][(i + Math.floor(t * 4)) % 3]); } },
  6: (b) => { const d = 'M-26 -8 Q-37 14 -24 30 Q-20 38 -12 36 Q-8 46 0 43 Q8 46 12 36 Q20 38 24 30 Q37 14 26 -8Z'; b.p(d, '#2B2430'); b.in(d, () => b.p('M-16 20 Q-14 32 -8 40 M0 24 V44 M16 20 Q14 32 8 40 M-26 6 Q-28 18 -20 28 M26 6 Q28 18 20 28', null, 2.6, '#8C8496')); },
  5: (b) => { b.p('M-24 6 Q-24 28 0 29 Q24 28 24 6Z', '#D98A3D'); for (const x of [-10, 10]) for (let i = 0; i < 3; i++) b.e(x, 29 + i * 7, 5, 4.500, '#D98A3D'); b.c(-10, 48, 3, '#F0443E'); b.c(10, 48, 3, '#F0443E'); },
};
const BEARD_FRONT = {
  6: (b) => b.p('M0 7 Q-16 3 -24 14 Q-26 22 -18 19 Q-8 12 0 14 Q8 12 18 19 Q26 22 24 14 Q16 3 0 7Z', '#2B2430', 2),
  1: (b) => b.p('M0 8 Q-12 3 -20 11 Q-28 16 -29 6 Q-34 20 -20 21 Q-8 21 0 13 Q8 21 20 21 Q34 20 29 6 Q28 16 20 11 Q12 3 0 8Z', '#4A2A18'),
  4: (b) => { b.c(0, 15, 10, '#FF9F1C'); b.p('M0 5 Q-7 -1 -12 3 Q-7 9 0 5Z', '#5FAE2E', 1.800); b.c(-3, 13, 1.200, '#D97706', 0); b.c(4, 18, 1.200, '#D97706', 0); b.p('M-5 9 Q-2 7 1 8', null, 1.800, '#FFD58A'); },
};
const BODY = 'M-15 -40 Q0 -45 15 -40 L23 -7 Q0 -2 -23 -7Z';
const SUITS = {
  0: { arm: (c) => c, on: (b, c) => { b.p(BODY, c); b.in(BODY, () => { b.p('M6 -46 H26 V0 H12Z', '#0003', 0); b.p('M0 -44 V0', null, 6, '#fff'); b.p('M-30 -9 Q0 -3 30 -9', null, 9, '#fff'); b.p('M-24 -21 Q0 -16 24 -21', null, 6, INK); b.r(-5, -23, 10, 8, 2, '#FFC83D', 1.600); }); b.p(BODY, null); } },
  1: { arm: () => '#1F4FD8', stripe: '#fff', on: (b) => { b.p(BODY, '#1F4FD8'); b.in(BODY, () => { b.p('M6 -46 H26 V0 H12Z', '#0003', 0); b.p('M-16 -44 L-23 0 M-12.500 -44 L-19 0 M16 -44 L23 0 M12.500 -44 L19 0', null, 1.800, '#fff'); b.p('M0 -44 V-4', null, 1.800, '#fff'); b.p('M-7 -44 L0 -30 L7 -44Z', '#fff', 1.500); }); b.p('M-4 -36 Q0 -28 4 -36', null, 2.200, '#FFC83D'); b.p(BODY, null); } },
  2: { arm: () => '#F2B248', on: (b) => { b.p(BODY, '#F2B248'); b.in(BODY, () => { for (const [x, y] of [[-14, -34], [-4, -28], [10, -35], [-15, -18], [2, -14], [14, -22], [-6, -6], [12, -8]]) { b.c(x, y, 3.200, '#8A4B12', 0); b.c(x + 0.800, y, 1.300, '#F2B248', 0); } b.p('M6 -46 H26 V0 H12Z', '#0002', 0); b.p('M-8 -44 L2 -22 L8 -44', '#FFD0B0', 2); b.p('M-24 -18 L24 -15', null, 4.500, '#8A4B12'); }); b.p(BODY, null); } },
  3: { arm: () => '#1B8F5A', on: (b) => { b.p(BODY, '#1B8F5A'); b.in(BODY, () => { b.p('M-22 -36 L-17 -33 L-12 -36 L-7 -33 L-2 -36 L3 -33 L8 -36 L13 -33 L18 -36', null, 2.200, '#fff'); b.p('M-26 -10 H26', null, 4, '#F0443E'); b.e(0, -20, 6.500, 5.500, '#A56A3A', 1.600); b.c(3, -19, 2, '#F0443E', 0); b.p('M-3 -25 L-8 -30 M3 -25 L8 -30 M-6 -28 L-10 -27 M6 -28 L10 -27', null, 1.800, '#5C3520'); b.c(-2, -21, 1, INK, 0); b.c(2, -22, 1, INK, 0); b.p('M8 -46 H26 V0 H13Z', '#0002', 0); }); b.p(BODY, null); } },
  4: { arm: () => SKIN, on: (b) => { b.p(BODY, SKIN); const m = 'M-12 -44 L-8 -41 Q0 -28 8 -41 L12 -44 L18 -24 L23 -7 Q0 -2 -23 -7 L-18 -24Z'; b.p(m, '#F4F1EA', 2); b.in(BODY, () => { b.e(5, -18, 5, 3.500, '#FF9F1C88', 0); b.p('M-6 -36 Q-4 -33 -6 -31 M0 -33 V-29 M6 -36 Q4 -33 6 -31', null, 1.300, '#8A6A55'); }); b.p('M-22 -12 Q0 -6 22 -12 L23 -7 Q0 -2 -23 -7Z', '#4A5568', 2); b.p(BODY, null); } },
  5: { arm: () => '#17914F', on: (b, c, t) => { b.p('M-12 -42 H12 L18 -30 H13 L23 -18 H17 L28 -5 H-28 L-17 -18 H-23 L-13 -30 H-18Z', '#17914F'); b.p('M-15 -31 Q0 -25 15 -31 M-19 -19 Q0 -11 19 -19', null, 2.600, '#FFC83D'); for (const [x, y, q] of [[-7, -35, 0], [8, -25, 1], [-11, -23, 2], [2, -13, 0], [-17, -9, 1], [17, -9, 2]]) b.c(x, y, 2.800, ['#F0443E', '#7FD6FF', '#F0569A'][(q + Math.floor(t * 3)) % 3], 1.300); } },
  6: { arm: () => '#23233A', on: (b) => { b.p(BODY, '#23233A'); b.p('M-8 -43 L0 -14 L8 -43Z', '#fff', 1.800); b.p('M-9 -43 L-14 -30 L-1 -13 M9 -43 L14 -30 L1 -13', null, 2, '#5B5B80'); b.p('M0 -38 L-7 -42 V-34Z M0 -38 L7 -42 V-34Z', '#F0443E', 1.600); b.p('M13 -28 L18 -29', null, 2.500, '#fff'); b.p(BODY, null); } },
  7: { arm: () => '#A51C30', on: (b) => { b.p(BODY, '#A51C30'); b.in(BODY, () => { b.p('M-20 -38 H20 L26 -8 H-26Z', null, 3, '#FFC83D'); b.p('M0 -34 L9 -23 L0 -12 L-9 -23Z', '#1F3B73', 1.800, '#FFC83D'); b.p('M0 -29 L4 -23 L0 -17 L-4 -23Z', '#FFC83D', 0); for (const x of [-15, 15]) b.p(`M${x} -30 L${x + 3} -26 L${x} -22 L${x - 3} -26Z`, '#FFC83D', 0); }); b.p('M-22 -6 V0 M-15 -5 V1 M-8 -4 V2 M0 -4 V2 M8 -4 V2 M15 -5 V1 M22 -6 V0', null, 2, '#FFC83D'); b.p(BODY, null); } },
};
SUITS[8] = { arm: (c) => c, on: (b, c, t) => { // хлопушки и будильник, фитиль тлеет
  SUITS[0].on(b, c); b.p('M-25 -15 Q0 -8 25 -15', null, 7, '#4A2A18');
  for (const x of [-18, -11.500, 11.500, 18]) { b.r(x - 3, -25, 6, 17, 1.500, '#E3263B', 1.800); b.p(`M${x - 2.500} -20 h5 M${x - 2.500} -13 h5`, null, 1.800, '#FFC83D'); b.p(`M${x} -25 Q${x} -31 ${x * 0.5} -29`, null, 1.500); }
  b.r(-8, -24, 16, 13, 3, '#23233A', 1.800); b.r(-6, -21.500, 12, 7.500, 1, '#0B3B2A', 0); if (Math.sin(t * 8) > -0.4) b.p('M-3.500 -20 V-16 M-.5 -20 V-16 M3 -20 H4.500 V-16', null, 1.500, '#3DFF9A');
  b.p('M18 -25 Q24 -34 27 -30', null, 1.800); for (let i = 0; i < 6; i++) { const a = i * 1.05 + t * 12; b.p(`M27 -30 L${(27 + Math.cos(a) * 6).toFixed(1)} ${(-30 + Math.sin(a) * 6).toFixed(1)}`, null, 1.500, i % 2 ? '#FFE27A' : '#FF9F1C'); }
} };
SUITS[9] = { arm: () => '#7CC242', on: (b) => { let d = 'M-15 -42'; for (let i = 1; i <= 7; i++) d += ` L${-15 - i * 1.5 - (i % 2) * 4} ${-42 + i * 5}`; for (let i = 0; i <= 10; i++) d += ` L${-24 + i * 4.8} ${(i % 2 ? -1 : -7)}`; for (let i = 7; i >= 1; i--) d += ` L${15 + i * 1.5 + (i % 2) * 4} ${-42 + i * 5}`; b.p(d + ' L15 -42Z', '#7CC242'); b.p('M-10 -30 l-2 5 M4 -26 l-2 5 M12 -18 l-2 5 M-6 -16 l-2 5 M-15 -20 l-2 5 M6 -10 l-2 4', null, 2, '#5A9A2B'); b.p('M-15 -41 Q0 -32 15 -41 L16 -35 Q0 -26 -16 -35Z', '#E3263B', 2); b.p('M6 -32 L12 -16 L17 -20 L10 -34Z', '#E3263B', 2); } };
SUITS[10] = { arm: () => '#19A7A0', on: (b) => { b.r(-20, -43, 40, 38, 1, '#19A7A0'); for (const [x, y] of [[-20, -30], [-6, -20], [8, -36], [8, -13], [-13, -13]]) b.r(x, y, 7, 7, 0, '#128780', 0); b.r(-7, -43, 14, 7, 0, '#D69A72', 0); b.r(-20, -12, 40, 7, 0, '#3B3FA0', 0); b.r(-20, -43, 40, 38, 1, null); } };
SUITS[11] = { arm: () => SKIN, on: (b) => { b.p(BODY, SKIN); b.in(BODY, () => { b.p('M6 -46 H26 V0 H12Z', '#0001', 0); b.p('M-15 -31 Q-7 -26 0 -31 Q7 -26 15 -31 M0 -31 V-15 M-7 -24 H7 M-7 -19 H7', null, 1.800, '#C9704F'); }); b.p(BODY, null); b.p('M0 -1 Q-3 -5 -10 -4 Q-9 -8 -13 -11 Q-7 -12 -7 -17 Q-3 -15 0 -19 Q3 -15 7 -17 Q7 -12 13 -11 Q9 -8 10 -4 Q3 -5 0 -1Z', '#5FAE2E', 2); b.p('M0 -3 V-15 M0 -8 L-6 -11 M0 -8 L6 -11', null, 1.400, '#2F6B14'); } };
// Вещь рисуется от ладони (0,0).
const ITEMS = {
  1: (b) => { b.p('M0 6 L0 -24', null, 5.500); b.p('M0 6 L0 -24', null, 2.500, '#C8D4E2'); b.p('M-8 -32 Q-8 -22 0 -22 Q8 -22 8 -32Z', '#C8D4E2'); },
  2: (b, c, t) => { const s = 4 + Math.sin(t * 6) * 3; b.r(-22 - s, -10, 13, 22, 2, '#D61F45'); b.r(6, -10, 13, 22, 2, '#D61F45'); for (let i = 0; i < 4; i++) b.p(`M${-9 - s + ((15 + s) / 4) * (i + 0.5)} ${-9 + (i % 2) * 2} V${11 - (i % 2) * 2}`, null, 3, i % 2 ? '#fff' : INK); for (let i = 0; i < 4; i++) { b.c(-18 - s, -6 + i * 5, 1.300, '#fff', 0); b.r(13, -8 + i * 5, 5, 3, 1, '#fff', 0.800); } },
  3: (b, c, t) => { b.p('M-5 8 V-10 Q-5 -16 -2.500 -20 V-28 H2.500 V-20 Q5 -16 5 -10 V8Z', '#177245'); b.r(-5, -8, 10, 9, 1, '#FFC83D', 1.300); for (let i = 0; i < 5; i++) { const u = (t * 1.6 + i / 5) % 1; b.c(Math.sin(i * 2.4) * 10 * u, -30 - u * 20, 2.600 * (1 - u) + 0.500, '#FFF3C4', 0); } },
  4: (b, c, t) => { b.ctx.rotate(Math.sin(t * 7) * 0.2); b.p('M0 6 Q10 -8 4 -26 Q0 -32 -4 -26 Q-10 -8 0 6Z', '#8FB4D6'); b.p('M0 4 L-7 14 H7Z', '#8FB4D6'); b.c(1, -24, 1.500, INK, 0); b.p('M-4 -16 Q0 -13 4 -16 M-4 -8 Q0 -5 4 -8', null, 1.300, '#4C78A3'); },
  5: (b, c, t) => { b.p('M0 6 V-20', null, 3); for (let i = 0; i < 10; i++) { const a = i * 0.63 + t * 9, r = 8 + ((i * 7 + Math.floor(t * 22)) % 5) * 2.400; b.p(`M0 -22 L${(Math.cos(a) * r).toFixed(1)} ${(-22 + Math.sin(a) * r).toFixed(1)}`, null, 1.800, i % 2 ? '#FFE27A' : '#fff'); } b.c(0, -22, 3.500, '#fff', 0); },
  6: (b) => { b.p('M0 8 V-16', null, 5.500); b.p('M0 8 V-16', null, 2.600, '#B77A45'); b.p('M-4 -14 L-12 -38 Q0 -44 12 -38 L4 -14Z', '#E9B949'); b.p('M-3 -18 L-7 -36 M0 -18 V-38 M3 -18 L7 -36', null, 1.500, '#A37514'); b.p('M-6 -20 H6', null, 3, '#F0443E'); },
  9: (b) => { const px = (l, c) => { for (const [x, y] of l) b.r(x * 4 - 2, y * 4 - 2, 4.4, 4.4, 0, c, 0); }; const st = Array.from({ length: 9 }, (_, i) => [i - 3, 1 - i]), hd = [[-1, -9], [0, -9], [1, -9], [2, -9], [3, -8], [4, -8], [5, -7], [6, -6], [6, -5], [7, -4], [7, -3], [7, -2]]; for (const [x, y] of [...st, ...hd]) b.r(x * 4 - 4, y * 4 - 4, 8.4, 8.4, 0, INK, 0); px(st, '#8A5A2B'); px(hd, '#4FE3E0'); px(hd.filter((_, i) => i % 3 === 0), '#B8FFFA'); },
  10: (b) => { b.p('M6 0 L20 -26', null, 5, '#8A6233'); b.p('M20 -26 l-6 -14 M20 -26 l2 -16 M20 -26 l10 -12 M20 -26 l14 -5', null, 3, '#5FAE2E'); b.r(-14, 2, 30, 20, 3, '#6B4226'); b.p('M-5 2 V-3 H7 V2', null, 2.600); b.r(-2, 8, 6, 5, 1, '#FFC83D', 1.500); b.p('M-14 10 H-2 M4 10 H16', null, 1.500); },
  11: (b) => { b.p('M0 0 Q-20 4 -17 22 Q-12 32 4 31 Q24 30 22 14 Q18 2 0 0Z', '#C2335A'); b.p('M-6 4 Q0 -8 8 4', '#C2335A'); b.p('M-6 4 Q2 7 9 4', null, 3, '#FFC83D'); b.r(6, -9, 11, 11, 1, '#58B7FF', 1.800); b.p('M11.500 -9 V2 M6 -3.500 H17', null, 1.800, '#fff'); b.p('M-2 14 h10 v9 h-10z', '#E8A33D', 1.500); },
  12: (b, c, t) => { b.p('M-6 8 L-9 -18 H9 L6 8Z', '#8E6CF5'); b.p('M-7 -2 L8 -6 M-8 -11 L8.500 -15', null, 3, '#FFC83D'); b.e(0, -18, 9, 3, '#4B2FB0', 2); for (let i = 0; i < 12; i++) { const u = (t * 0.9 + i * 0.37) % 1; b.r(Math.sin(i * 2.1) * 22 * u, -20 - u * 34 + u * u * 16, 4, 4, 0.500, ['#FFC83D', '#F0443E', '#3DDC97', '#58B7FF'][i % 4], 0); } },
  7: (b) => { b.ctx.translate(2, 10); b.ctx.scale(0.85, 0.85); goose(b); },
  8: (b) => { b.p('M-7 -14 L-4 10 H4 L7 -14Z', '#F1D9A6'); b.p('M-8 -13 Q-9 -22 -2 -21 Q2 -26 7 -20 Q11 -16 7 -13Z', '#7BC043'); b.c(-3, -17, 2.600, '#F0443E', 1.200); b.c(4, -17, 2.300, '#A9602F', 1.200); b.p('M-5.800 -4 H5.800 L4 10 H-4Z', '#fff', 1.800); },
};

// (x,y) — точка под ногами, h — рост до макушки без шапки примерно 0.85h.
export function santa(ctx, x, y, h, pl, o = {}) {
  const f = pl.fit ?? {}, t = o.t ?? performance.now() / 1000, c = pl.color, b = brush(ctx); b.ctx = ctx;
  const step = Math.sin((o.walk ?? 0) * 10) * 4, arm = o.arms ?? 0, suit = SUITS[f.suit] ?? SUITS[0];
  ctx.save(); ctx.translate(x, y); ctx.scale(h / 100, h / 100);
  if (!o.noShadow) { ctx.fillStyle = '#0004'; ctx.beginPath(); ctx.ellipse(0, 1, 28, 6, 0, 0, TAU); ctx.fill(); }
  ctx.rotate(o.rot ?? 0);
  if (o.squash) ctx.scale(1 + o.squash, 1 - o.squash);
  const leg = f.suit === 11 ? SKIN : f.suit === 4 ? '#7FA7E0' : f.suit === 1 ? '#1F4FD8' : '#33264D';
  b.p(`M-9 -9 V${-4 - Math.max(0, step)} M9 -9 V${-4 - Math.max(0, -step)}`, null, 11); b.p(`M-9 -9 V${-4 - Math.max(0, step)} M9 -9 V${-4 - Math.max(0, -step)}`, null, 7, leg);
  for (const [s, u] of [[-1, Math.max(0, step)], [1, Math.max(0, -step)]]) b.p(`M${s * 9 - 7} ${-u} Q${s * 9 - 8} ${-8 - u} ${s * 9} ${-8 - u} Q${s * 9 + 8} ${-7 - u} ${s * 9 + 8} ${-u}Z`, f.suit === 1 ? '#fff' : '#3A2A22', 2);
  ctx.translate(0, -Math.abs((o.bob ?? 0) * 100 / h));
  const hand = (s) => [s * (27 + 6 * arm), -20 - 30 * arm];
  const limb = (s) => { const [hx, hy] = hand(s), d = `M${s * 14} -35 Q${s * 27} ${-30 - 6 * arm} ${hx} ${hy}`; b.p(d, null, 12.500); b.p(d, null, 8, suit.arm(c)); if (suit.stripe) b.p(d, null, 1.600, suit.stripe); b.c(hx, hy, 5.200, f.suit === 4 || f.suit === 11 ? SKIN : '#fff', 2); };
  limb(-1);
  suit.on(b, c, t);
  const it = ITEMS[f.item]; { const [hx, hy] = hand(1); if (it) { ctx.save(); ctx.translate(hx, hy); ctx.rotate(0.25 - arm * 0.3); ctx.scale(1.25, 1.25); it(b, c, t); ctx.restore(); } }
  limb(1);
  ctx.translate(0, -61); ctx.rotate(o.head ?? 0);
  BEARD_BACK[f.beard]?.(b, c, t);
  if (f.beard === 0) b.p('M8 34 Q22 34 24 22 Q32 15 29 4 Q24 26 8 34Z', '#0001', 0);
  ctx.drawImage(faceImg(pl.face?.length ? pl.face : none, f.mood ?? 1), -25, -25, 50, 50); b.c(0, 0, 25, null, 2.600);
  if (f.mood === 11) for (const q of [-1, 1]) b.p(`M${q * 10} -23 L${q * 23} -36 L${q * 25} -10Z`, '#E9A94B');
  BEARD_FRONT[f.beard]?.(b, c, t);
  (EYES[f.eyes])?.(b, c, t);
  (HATS[f.hat] ?? HATS[0])(b, c);
  if (o.cool) { ctx.save(); ctx.translate(0, -60 * (1 - Math.min(1, o.cool))); ctx.scale(1.1, 1.1); EYES[1](b); ctx.restore(); }
  if (o.dizzy) for (let i = 0; i < 4; i++) { const a = o.dizzy * 6 + i * 1.57, sx = Math.cos(a) * 32, sy = -34 + Math.sin(a) * 9; b.p(`M${sx.toFixed(1)} ${(sy - 6).toFixed(1)} l1.8 4 4.4 .4 -3.300 3 1 4.300 -3.900 -2.300 -3.900 2.300 1 -4.300 -3.300 -3 4.400 -.4Z`, '#FFC83D', 1.600); }
  ctx.restore();
}
