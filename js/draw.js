// Рисование, общее для телефона и телевизора.
export const COLORS = ['#E24B4A', '#1D9E75', '#378ADD', '#D4537E', '#EF9F27', '#7F77DD'];
export const INKS = ['#2C2C2C', '#E24B4A', '#378ADD', '#1D9E75', '#BA7517', '#FFFFFF'];
export const SKIN = '#F9CFB4';
const TAU = Math.PI * 2;

export function strokes(ctx, list, x, y, size, width, color) {
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const s of list) {
    ctx.strokeStyle = ctx.fillStyle = color ? color(s) : INKS[s.c] ?? INKS[0];
    ctx.lineWidth = width;
    const k = size / 1000, p = s.p;
    ctx.beginPath();
    if (p.length <= 2) { ctx.arc(x + p[0] * k, y + p[1] * k, width / 2, 0, TAU); ctx.fill(); continue; }
    ctx.moveTo(x + p[0] * k, y + p[1] * k);
    for (let i = 2; i < p.length - 2; i += 2) {
      const mx = (p[i] + p[i + 2]) / 2, my = (p[i + 1] + p[i + 3]) / 2;
      ctx.quadraticCurveTo(x + p[i] * k, y + p[i + 1] * k, x + mx * k, y + my * k);
    }
    ctx.lineTo(x + p.at(-2) * k, y + p.at(-1) * k);
    ctx.stroke();
  }
}

// Лицо в квадрате size×size. Если игрок ничего не нарисовал, рожица по умолчанию.
export function face(ctx, list, x, y, size) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x + size / 2, y + size / 2, size / 2, 0, TAU); ctx.clip();
  ctx.fillStyle = SKIN; ctx.fillRect(x, y, size, size);
  if (list?.length) strokes(ctx, list, x, y, size, size * 0.035);
  else {
    const c = '#2C2C2C', k = size / 100;
    ctx.fillStyle = '#F0997B'; ctx.beginPath(); ctx.arc(x + 50 * k, y + 56 * k, 8 * k, 0, TAU); ctx.fill();
    ctx.fillStyle = c; for (const ex of [33, 67]) { ctx.beginPath(); ctx.arc(x + ex * k, y + 42 * k, 6 * k, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = c; ctx.lineWidth = 5 * k; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x + 50 * k, y + 58 * k, 20 * k, 0.5, 2.64); ctx.stroke();
  }
  ctx.restore();
}

export function hat(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(cx - r * 1.02, cy - r * 0.5);
  ctx.quadraticCurveTo(cx - r * 0.5, cy - r * 2, cx + r * 0.75, cy - r * 1.75);
  ctx.quadraticCurveTo(cx + r * 0.75, cy - r * 1.2, cx + r * 1.02, cy - r * 0.5); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.roundRect(cx - r * 1.12, cy - r * 0.86, r * 2.24, r * 0.4, r * 0.2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + r * 0.85, cy - r * 1.68, r * 0.27, 0, TAU); ctx.fill();
}

const cache = new WeakMap();
function faceImg(list) {
  let c = cache.get(list);
  if (!c) { c = document.createElement('canvas'); c.width = c.height = 320; face(c.getContext('2d'), list, 0, 0, 320); cache.set(list, c); }
  return c;
}
const NOFACE = [];

// Персонаж. (x,y) — точка под ногами, h — рост.
export function santa(ctx, x, y, h, pl, o = {}) {
  const r = h * 0.25, step = Math.sin((o.walk ?? 0) * 10) * h * 0.05, bob = o.bob ?? 0;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(o.rot ?? 0);
  if (!o.noShadow) { ctx.fillStyle = '#0003'; ctx.beginPath(); ctx.ellipse(0, 0, h * 0.27, h * 0.07, 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#2C2C2C';
  ctx.beginPath(); ctx.roundRect(-h * 0.19, -h * 0.1 - Math.max(0, step), h * 0.16, h * 0.1, h * 0.03); ctx.fill();
  ctx.beginPath(); ctx.roundRect(h * 0.03, -h * 0.1 - Math.max(0, -step), h * 0.16, h * 0.1, h * 0.03); ctx.fill();
  ctx.translate(0, -Math.abs(bob));
  ctx.strokeStyle = pl.color; ctx.lineWidth = h * 0.1; ctx.lineCap = 'round';
  const arm = o.arms ?? 0; // 0 вниз, 1 вверх
  for (const s of [-1, 1]) {
    const hx = s * h * (0.3 + 0.06 * arm), hy = -h * (0.2 + 0.32 * arm);
    ctx.beginPath(); ctx.moveTo(s * h * 0.15, -h * 0.36); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx, hy, h * 0.06, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = pl.color;
  ctx.beginPath(); ctx.moveTo(-h * 0.14, -h * 0.45); ctx.lineTo(h * 0.14, -h * 0.45); ctx.lineTo(h * 0.24, -h * 0.07); ctx.lineTo(-h * 0.24, -h * 0.07); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillRect(-h * 0.25, -h * 0.12, h * 0.5, h * 0.06);
  const cy = -h * 0.62;
  ctx.fillStyle = '#fff'; // борода выглядывает из-за лица
  for (const [bx, by, br] of [[-0.8, 0.35, 0.42], [0.8, 0.35, 0.42], [-0.45, 0.85, 0.45], [0.45, 0.85, 0.45], [0, 1.02, 0.5]]) { ctx.beginPath(); ctx.arc(bx * r, cy + by * r, br * r, 0, TAU); ctx.fill(); }
  ctx.drawImage(faceImg(pl.face?.length ? pl.face : NOFACE), -r, cy - r, r * 2, r * 2);
  hat(ctx, 0, cy, r, pl.color);
  if (o.dizzy) { ctx.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { const a = o.dizzy * 6 + i * 2.1; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 1.3, cy - r * 1.3 + Math.sin(a) * r * 0.35, r * 0.15, 0, TAU); ctx.fill(); } }
  ctx.restore();
}
