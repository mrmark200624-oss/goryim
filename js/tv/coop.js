// Картинка трёх игр, где все вместе: платформер, ледяной лабиринт, оборона ёлки.
import { W, H, TAU, ease, pop } from './kit.js';
import { strokes, face, INK } from '../draw.js';
import { play, fx } from '../sound.js';
import { F, PW } from '../games/rooms.js';
import { CW, CH, HEARTS } from '../games/ice.js';
import { TREE } from '../games/horde.js';
import { WRITE_MS } from '../games/write.js';

export const COOP_BG = { run: ['#2F8FF0', '#123B66'], ice: ['#1B7FA8', '#0B2C4B'], horde: ['#1D6B3E', '#0B2E1E'] };
const cx = W / 2, HEART = 'M0 26 C-50 -8 -26 -44 0 -18 C26 -44 50 -8 0 26Z';
const heart = (k, x, y, s, on = true) => k.at(x, y, s, 0, () => k.b.p(HEART, on ? '#FF3B4E' : '#00000055', 9));

// Рисунок игрока один раз превращается в наклейку.
const cut = new WeakMap(), none = [];
function sticker(art, fall) { // fall — лицо или еда, если рисунка нет
  const key = art?.length ? art : none; let c = cut.get(key); if (!c) cut.set(key, (c = {})); const id = art?.length ? 'a' : fall; if (c[id]) return c[id];
  const e = document.createElement('canvas'), x = e.getContext('2d'); e.width = e.height = 240;
  if (art?.length) { let a = 1000, b = 0, l = 1000, r = 0; for (const s of art) for (let i = 0; i < s.p.length; i += 2) { l = Math.min(l, s.p[i]); r = Math.max(r, s.p[i]); a = Math.min(a, s.p[i + 1]); b = Math.max(b, s.p[i + 1]); } const z = Math.min(2.2, 860 / Math.max(r - l, b - a, 200)); strokes(x, art, 120 - ((l + r) / 2) * 0.24 * z, 120 - ((a + b) / 2) * 0.24 * z, 240 * z, 14); } else face(x, null, 20, 20, 200, fall);
  return (c[id] = e);
}
const BODY = { fast: '#FFE27A', fat: '#FF9FC4', spit: '#B6F28A', split: '#B7A3FF' };
export function mob(k, m, x, y, r, o = {}) { // монстр: наклейка с рисунком, ножки, ручки
  const { ctx, b } = k, t = k.t * (m.trait === 'fast' ? 16 : m.trait === 'fat' ? 5 : 9) + (o.seed ?? 0), w = r * (m.trait === 'fat' ? 1.2 : 1), hop = Math.abs(Math.sin(t)) * r * 0.16;
  b.e(x, y + r * 1.12, w * 0.9, r * 0.2, '#0004', 0); const u = Math.sin(t) * r * 0.22, lw = Math.max(5, r * 0.1);
  for (const [c, q] of [[INK, lw * 2.3], [BODY[m.trait] ?? '#fff', lw * 1.1]]) { ctx.strokeStyle = c; ctx.lineWidth = q; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - w * 0.4, y + r * 0.6); ctx.lineTo(x - w * 0.42 + u, y + r * 1.1); ctx.moveTo(x + w * 0.4, y + r * 0.6); ctx.lineTo(x + w * 0.42 - u, y + r * 1.1); ctx.moveTo(x - w * 0.8, y - hop); ctx.lineTo(x - w * 1.25, y - r * 0.5 + u - hop); ctx.moveTo(x + w * 0.8, y - hop); ctx.lineTo(x + w * 1.25, y - r * 0.5 - u - hop); ctx.stroke(); }
  ctx.save(); ctx.translate(x, y - hop); ctx.rotate(Math.sin(t * 0.5) * 0.08); b.r(-w, -r, w * 2, r * 2, r * 0.6, o.hurt ? '#fff' : o.cold ? '#BFE6FF' : BODY[m.trait] ?? '#fff', Math.max(4, r * 0.09)); ctx.globalAlpha = o.hurt ? 0.5 : 1; ctx.drawImage(sticker(m.art, 2 + ((m.name?.length ?? 0) % 6)), -w * 0.92, -r * 0.92, w * 1.84, r * 1.84); ctx.restore(); ctx.globalAlpha = 1;
}
function dish(k, d, x, y, r, i = 0) {
  k.ctx.save(); k.ctx.translate(x, y + Math.sin(k.t * 3 + i) * 5); k.b.e(0, r * 0.72, r * 0.95, r * 0.24, '#0003', 0); if (d.art?.length) { k.b.c(0, 0, r, '#fff', 5); k.ctx.drawImage(sticker(d.art), -r * 0.86, -r * 0.86, r * 1.72, r * 1.72); } else k.mandarin(0, 0, r * 0.8, { calm: 1 }); k.ctx.restore();
}

// ---------- Общие экраны: «впиши своё» и выбор ----------
function writing(k, g, P, bg) {
  k.grad(0, 0, W, H, ...bg); k.rays(cx, 560, '#fff', 18, 0.12); k.lights();
  k.at(cx, 230, 1 + Math.sin(k.t * 3) * 0.02, -0.02, () => k.title('Впишите своё!', 0, 0, 170, '#FFC83D')); k.text('Всё, что вы придумаете, сейчас попадёт в игру', cx, 390, 54, '#fff', { align: 'center', bold: 1 });
  g.players.forEach((p, i) => { const n = g.players.length, x = cx + (i - (n - 1) / 2) * Math.min(330, 1800 / n), ok = g.wrote[p] >= g.per; k.santa(P(p), x, 940, 270, { arms: ok ? 1 : 0.3, bob: ok ? Math.sin(k.t * 9 + i) * 22 : 0, head: ok ? 0 : 0.16 }); k.name(P(p), x, 986, 32, 270); k.bubble(ok ? 'Готово!' : 'Пишу гадости' + '.'.repeat(1 + (Math.floor(k.t * 2 + i) % 3)), x, 610, { size: 32, bg: ok ? '#3DDC97' : '#fff' }); });
  k.timer(g.left, WRITE_MS);
}
function picking(k, g, P, title) {
  const p = P(g.pick.who); k.rect(0, 0, W, H, 0, '#0b0e1dcc'); k.rays(cx, 560, '#FF3B4E', 16, 0.2); k.at(cx, 170, 1, -0.02, () => k.title(title, 0, 0, 120, '#FFC83D', { w: 1700 })); k.santa(p, 330, 940, 560, { arms: 1, head: Math.sin(k.t * 8) * 0.1 }); k.name(p, 330, 990, 44, 460);
  g.pick.opts.forEach((o, i) => k.at(1220, 380 + i * 210, pop((9000 - g.left - i * 140) / 300), i % 2 ? 0.012 : -0.012, () => { k.rect(-520, -80, 1040, 160, 40, ['#8FD3FF', '#FF9FC4', '#FFE27A'][i], 11); k.text(o.name, 0, 0, 64, INK, { align: 'center', middle: 1, dela: 1, w: 960 }); })); k.timer(g.left, 9000);
}
const pips = (k, g) => { for (let i = 0; i < g.rounds; i++) k.circ(60 + i * 46, 60, 16, i < g.round ? '#FFC83D' : '#ffffff55', 6); };
const count = (k, g, y) => { if (g.phase !== 'ready' || g.left > 3000) return; const u = 1 - (g.left % 1000) / 1000; k.at(cx, y, 0.6 + pop(u * 3) * 0.6, 0, () => k.title(Math.ceil(g.left / 1000), 0, 0, 260, '#FFC83D')); };
const shouts = (k, s) => { s.say = (s.say ?? []).filter((q) => k.t - q.t < 2.2); for (const q of s.say) k.at(Math.max(260, Math.min(W - 260, q.x)), Math.max(200, q.y - 90 - (k.t - q.t) * 40), pop((k.t - q.t) / 0.2), 0, () => k.bubble(q.s, 0, 0, { size: 40, w: 460, bg: q.bg })); };
const bits = (k, s) => { s.bits = (s.bits ?? []).filter((q) => k.t - q.t < q.d); for (const q of s.bits) { const u = k.t - q.t; k.ctx.globalAlpha = 1 - u / q.d; k.circ(q.x + q.vx * u, q.y + q.vy * u + 700 * u * u, q.r, q.c, 4); } k.ctx.globalAlpha = 1; };
const burst = (s, t, x, y, c, n = 10, v = 320) => { (s.bits ??= []).push(...Array.from({ length: n }, () => { const a = Math.random() * TAU, q = v * (0.4 + Math.random() * 0.6); return { t, d: 0.7, x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 200, r: 6 + Math.random() * 9, c }; })); if (s.bits.length > 160) s.bits.splice(0, s.bits.length - 160); };
let shade = null; // темнота с кругами света
function night(k, spots) { shade ??= Object.assign(document.createElement('canvas'), { width: 960, height: 540 }); const c = shade.getContext('2d'); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, 960, 540); c.fillStyle = '#050816f4'; c.fillRect(0, 0, 960, 540); c.globalCompositeOperation = 'destination-out'; for (const [x, y, r] of spots) { const g = c.createRadialGradient(x / 2, y / 2, 0, x / 2, y / 2, r / 2); g.addColorStop(0, '#000'); g.addColorStop(0.6, '#000c'); g.addColorStop(1, '#0000'); c.fillStyle = g; c.fillRect(x / 2 - r, y / 2 - r, r * 2, r * 2); } k.ctx.drawImage(shade, 0, 0, W, H); }

// ---------- Все к ёлке! ----------
function sky(k) { k.grad(0, 0, W, H, '#8FD3FF', '#E8F6FF'); for (let i = 0; i < 7; i++) k.b.e(140 + i * 300, 210 + (i % 3) * 70, 150, 38, '#ffffffaa', 0); k.ctx.globalAlpha = 0.35; k.house(60, 560, 300, 400, '#8FA8D8', 0.5, 1); k.house(420, 640, 260, 320, '#9FB4E0', 0.5, 2); k.house(1180, 590, 320, 370, '#8FA8D8', 0.5, 3); k.house(1560, 660, 280, 300, '#9FB4E0', 0.5, 4); k.ctx.globalAlpha = 1; }
function pine(k, x, y, s, hp = 1) { k.at(x, y, s, Math.sin(k.t * 1.5) * 0.015, () => { const { b } = k; b.r(-20, -20, 40, 50, 6, '#7A4A2B', 8); for (const [w, q] of [[130, -10], [104, -90], [74, -165]]) b.p(`M0 ${q - 110} L${w} ${q} Q0 ${q + 26} ${-w} ${q}Z`, hp > 0.35 ? '#1F9E55' : '#8A8F3A', 9); for (let i = 0; i < 12; i++) { const a = i * 2.4, yy = -30 - i * 18, r = (1 - i / 14) * 92; b.c(Math.cos(a) * r, yy, 9, Math.sin(k.t * 4 + i) > 0 ? ['#FFC83D', '#FF3B4E', '#58B7FF'][i % 3] : '#5B5670', 4); } k.at(0, -285, 1.1 + Math.sin(k.t * 5) * 0.08, 0, () => b.p('M0 -42 L11 -13 L42 -11 L16 7 L26 38 L0 19 L-26 38 L-16 7 L-42 -11 L-11 -13Z', '#FFC83D', 7)); }); }
function block(k, o, R) {
  const { ctx, b } = k, { x, y, w, h } = o;
  if (o.thin) { if (!o.on) return; const u = o.t / 750, j = u ? Math.sin(k.t * 60) * 4 * u : 0; ctx.globalAlpha = 1 - u * 0.5; b.r(x + j, y, w, h, 12, '#DFF6FF', 6); k.path(`M${x + 20} ${y + 8} l24 14 l-10 10`, null, '#7CC4E8', 4); if (u > 0.2) k.path(`M${x + w - 50} ${y + 4} l16 12 l-12 12`, null, INK, 4); ctx.globalAlpha = 1; return; }
  if (o.bridge) { if (o.on) { b.r(x - 10, y, w + 20, h, 6, '#C98A4B', 7); for (let i = 1; i < 9; i++) k.path(`M${x + (i * w) / 9} ${y + 3} v${h - 6}`, null, INK, 4); } else { ctx.setLineDash([22, 18]); b.r(x, y, w, h, 6, null, 6, '#1C123066'); ctx.setLineDash([]); } return; }
  if (o.lift) { b.r(x, y, w, h, 8, '#FFC83D', 7); k.path(`M${x + w / 2} ${y + h} V${F + 30}`, null, INK, 14); k.path(`M${x + w / 2} ${y + h} V${F + 30}`, null, '#8C9CD0', 7); k.title(`${o.have ?? 0}/${o.need}`, x + w / 2, y + 90 < 1040 ? y + 92 : y - 40, 54, o.have >= o.need ? '#3DDC97' : '#fff'); return; }
  if (o.gate) { b.r(x, y, w, h, 8, '#E24B4A', 8); for (let i = 40; i < h; i += 56) k.path(`M${x + 6} ${y + i} l${w - 12} -26`, null, '#ffffffaa', 9); return; }
  if (o.shelf) { b.r(x, y, w, h, 10, '#C98A4B', 8); b.r(x - 5, y - 8, w + 10, 20, 10, '#fff', 6); return; } // полка: под ней проходят, поэтому не столб
  if (o.crate) { b.r(x, y, w, h, 10, '#C98A4B', 8); k.path(`M${x + 12} ${y + 12} L${x + w - 12} ${y + h - 12} M${x + w - 12} ${y + 12} L${x + 12} ${y + h - 12}`, null, '#8A5A2B', 8); b.r(x - 5, y - 8, w + 10, 22, 11, '#fff', 6); return; }
  b.r(x - 4, y, w + 8, Math.max(h, H - y + 20), 10, '#8A6A9E', 8); for (let i = 0; i * 150 + 90 < w; i++) b.r(x + 24 + i * 150, y + 62 + (i % 2) * 34, 54, 22, 8, '#745688', 0); let d = `M${x - 6} ${y + 8} Q${x - 6} ${y - 8} ${x + 12} ${y - 8} H${x + w - 12} Q${x + w + 6} ${y - 8} ${x + w + 6} ${y + 8} V${y + 22}`; for (let q = x + w + 6; q > x; q -= 60) d += ` q-15 26 ${-Math.min(60, q - x + 6)} 0`; b.p(d + 'Z', '#fff', 7);
}
function run(k, g, P, s) {
  const { ctx, b } = k; if (g.phase === 'write') return writing(k, g, P, COOP_BG.run); const R = g.room, tw = g.tw?.id;
  ctx.save(); if (tw === 'drunk') { ctx.translate(cx, H / 2); ctx.rotate(Math.sin(k.t * 0.9) * 0.05); ctx.scale(1.07 + Math.sin(k.t * 1.3) * 0.03, 1.07); ctx.translate(-cx, -H / 2); }
  // Камера: держит в кадре всех и подъезжает, когда все рядом.
  const seen = [...g.players.map((p) => g.f[p]).filter((f) => f.st === 'live'), ...(g.big && !g.big.dead ? [g.big] : [])], c = (s.cam ??= { x: cx, y: H / 2, z: 1 }); if (s.camAt !== k.t) {
    let to = { x: cx, y: H / 2, z: 1 }; if (g.phase === 'play' && seen.length) { const l = Math.min(...seen.map((f) => f.x)), r = Math.max(...seen.map((f) => f.x + f.w)), a = Math.min(...seen.map((f) => f.y)), z = Math.max(1, Math.min(1.25, W / (r - l + 900), H / (F - a + 440))); to = { z, x: (l + r) / 2 + (g.flip ? -1 : 1) * 120, y: Math.min(a + 60, F - 180) }; }
    const q = Math.min(1, (k.t - (s.camAt ?? k.t)) * 2.6); s.camAt = k.t; c.z += (to.z - c.z) * q; c.x += (to.x - c.x) * q; c.y += (to.y - c.y) * q; }
  const vw = W / c.z / 2, vh = H / c.z / 2; ctx.translate(cx, H / 2); ctx.scale(c.z, c.z); ctx.translate(-Math.max(vw, Math.min(W - vw, c.x)), -Math.max(vh, Math.min(H - vh, c.y)));
  k.still('snowday', sky); k.snow(40, 0.8);
  const D = R.door; { b.r(D.x - 10, D.y - 10, D.w + 20, D.h + 14, 16, '#7A4A2B', 8); b.r(D.x, D.y, D.w, D.h + 2, 10, D.open ? '#FFE9A8' : '#B0713A', 6); if (D.open) { k.glow(D.x + D.w / 2, D.y + D.h / 2, 190, '#FFE27A', 0.8); k.at(D.x + D.w / 2, D.y + D.h, D.h / 400, 0, () => pine(k, 0, -10, 1)); } else { b.c(D.x + D.w / 2, D.y + D.h * 0.5, 13, '#FFC83D', 5); k.path(`M${D.x + D.w / 2} ${D.y + D.h * 0.5} v22`, null, INK, 8); } }
  for (const o of R.solids) if (o.gate) block(k, o, R); for (const q of R.plates) { b.r(q.x - 8, q.y + 8, q.w + 16, 12, 5, '#5B5670', 5); b.r(q.x, q.y + (q.down ? 5 : -6), q.w, 16, 7, q.down ? '#3DDC97' : '#FF3B4E', 6); }
  for (const q of R.spikes) for (let i = 0; i < q.w - 10; i += 34) k.path(`M${q.x + i + 2} ${q.y + 27} l17 -32 l17 32Z`, '#DDE6F2', INK, 5);
  for (const o of R.solids) if (!o.gate) block(k, o, R);
  { const l = g.flip ? 1550 : 370, sg = g.text.sign; if (sg?.text && !R.giant) { k.path(`M${l} ${F} v-250`, null, INK, 20); k.path(`M${l} ${F} v-250`, null, '#A5632A', 10); b.r(l - 170, F - 420, 340, 178, 14, '#E0A25F', 8); k.text(sg.text, l, F - 341, 32, INK, { align: 'center', middle: 1, bold: 1, w: 300, lines: 3 }); if (sg.by) k.text(P(sg.by).name, l + 152, F - 256, 20, '#7A4A2B', { align: 'right', bold: 1, w: 260 }); } }
  if (R.grandpa) { const d = R.grandpa, x = g.flip ? 110 : 1810; k.grandpa(x, F - 205, 0.82, d.st === 'awake', d.st === 'stir' ? 1 : 0); }
  for (const q of R.boxes) { b.r(q.x, q.y, q.w, q.h, 12, '#C2703D', 9); b.r(q.x + 14, q.y + 14, q.w - 28, q.h - 28, 8, null, 5, '#7A3E1C'); k.text(g.text.stuff, q.x + q.w / 2, q.y + q.h / 2, 38, '#fff', { align: 'center', middle: 1, dela: 1, out: 1, w: q.w - 50, lines: 2 }); if (q.y < F - 40) k.title(`${q.have ?? 0}/${q.need}`, q.x + q.w / 2, q.y - 48, 66, q.have >= q.need ? '#3DDC97' : '#fff'); }
  const live = g.players.map((p) => g.f[p]).filter((f) => f.st === 'live');
  if (R.rope) for (let i = 1; i < live.length; i++) { const a = live[i - 1], c = live[i], x1 = a.x + PW / 2, y1 = a.y + 44, x2 = c.x + PW / 2, y2 = c.y + 44, sag = Math.max(0, 150 - Math.hypot(x2 - x1, y2 - y1)) * 0.6, d = `M${x1.toFixed(0)} ${y1.toFixed(0)} Q${((x1 + x2) / 2).toFixed(0)} ${((y1 + y2) / 2 + sag).toFixed(0)} ${x2.toFixed(0)} ${y2.toFixed(0)}`; k.path(d, null, INK, 9); k.path(d, null, '#1F9E55', 4); for (let q = 1; q < 5; q++) { const u = q / 5; b.c(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u + sag * 2 * u * (1 - u), 8, ['#FFC83D', '#FF3B4E', '#58B7FF', '#3DDC97'][q % 4], 3); } }
  for (const f of live) { const pl = P(f.p), sp = Math.abs(f.vx) > 40, land = R.t - (f.land ?? -999); k.santa(pl, f.x + PW / 2, f.y + f.h + 1, 88, { noShadow: 1, walk: sp && f.ground ? k.t * 2.2 : 0, rot: f.ground ? f.vx * 0.0002 : f.vx * 0.0004, arms: f.ground ? 0 : 1, squash: land >= 0 && land < 160 ? 0.22 * (1 - land / 160) : f.ground ? 0 : -0.06 }); if (R.t < 6000 || tw === 'dark') k.name(pl, f.x + PW / 2, f.y - 46, 22, 150); else k.path(`M${(f.x + PW / 2).toFixed(0)} ${(f.y - 26).toFixed(0)} l-11 -15 h22Z`, pl.color, INK, 4); }
  if (g.big && !g.big.dead) { const e = g.big, pl = P(g.players.find((p) => g.role?.[p]) ?? g.players[0]); k.santa(pl, e.x + e.w / 2, e.y + e.h, 205, { noShadow: 1, walk: Math.abs(e.vx) > 40 && e.ground ? k.t * 1.6 : 0, arms: e.ground ? 0 : 1, rot: e.vx * 0.0002 }); }
  for (const i of R.falls) { const j = i.wait > 0 ? Math.sin(k.t * 50) * 5 : 0; if (i.wait > 0) b.e(i.x + i.w / 2, F - 4, 46, 9, '#FF3B4E99', 0); k.path(`M${(i.x - 6 + j).toFixed(0)} ${i.y.toFixed(0)} h${i.w + 12} l${-(i.w / 2 + 6)} ${i.h}Z`, '#CFF1FF', INK, 7); }
  for (const q of R.balls) { b.c(q.x, q.y, q.r, '#fff', 8); k.at(q.x, q.y, 1, (q.x / q.r) * 1, () => { k.path('M-24 -10 q14 -14 26 0 M4 20 q12 -10 22 0', null, '#A9D8F7', 6); k.circ(-12, 16, 6, '#A9D8F7'); }); }
  if (!D.open) { const q = R.key, y = q.y + (q.by ? 0 : Math.sin(k.t * 3) * 8); k.glow(q.x, y, 80, '#FFE27A', 0.7); k.at(q.x, y, q.by ? 0.75 : 1, q.by ? 0.3 : 0, () => { b.c(0, -14, 17, '#FFC83D', 6); b.c(0, -14, 6, '#fff', 4); k.path('M0 4 V38 M0 26 H15 M0 37 H12', null, INK, 15); k.path('M0 4 V38 M0 26 H15 M0 37 H12', null, '#FFC83D', 7); }); if (!q.by) k.text(g.text.key, q.x, y - 48, 28, '#fff', { align: 'center', bold: 1, out: 1, w: 320 }); }
  bits(k, s); if (tw === 'dark') night(k, [...live.map((f) => [f.x + PW / 2, f.y + 30, 230]), ...(g.big ? [[g.big.x + 60, g.big.y + 80, 360]] : []), [D.x + 50, D.y + 60, 130], [R.key.x, R.key.y, 110]]);
  if (tw === 'wind') for (let i = 0; i < 40; i++) { const q = g.flip ? 1 : -1, x = (((i * 211 + k.t * 900 * q) % W) + W) % W; k.path(`M${x.toFixed(0)} ${(i * 137) % 900} l${-q * 80} 0`, null, '#ffffffcc', 6); }
  shouts(k, s); ctx.restore();
  if (R.giant && g.role && g.phase === 'play') { const l = g.players.filter((p) => g.role[p]), nm = { L: '◀', R: '▶', J: '▲', LJ: '◀ ▲', LRJ: '◀ ▲ ▶' }; l.forEach((p, i) => { const x = cx + (i - (l.length - 1) / 2) * 270, on = g.role[p].length > 1 ? g.f[p].btn || g.f[p].jx : g.f[p].btn; b.r(x - 120, 170, 240, 150, 26, on ? '#FFC83D' : '#ffffffdd', 9, P(p).color); k.text(nm[g.role[p]], x, 225, 66, INK, { align: 'center', middle: 1, bold: 1, w: 200 }); k.name(P(p), x, 292, 24, 190); }); if (g.roleLeft < 3000) k.title('Кнопки меняются!', cx, 400, 80, '#FF3B4E'); }
  if (R.grandpa && g.phase === 'play') { const d = R.grandpa; if (d.st === 'awake') { k.rect(0, 0, W, H, 0, '#ff3b4e22'); k.title('Замри!', cx, 330, 170, '#FF3B4E'); } else if (d.st === 'stir') k.title('Ворочается…', cx, 330, 110, '#FFC83D'); }
  pips(k, g); if (g.phase !== 'ready') k.title(R.name, cx, 74, 64, '#fff', { w: 900 }); if (g.tw && g.phase !== 'ready') k.text(g.tw.name, cx, 140, 34, '#FFC83D', { align: 'center', bold: 1, out: 1 });
  const home = g.players.filter((p) => g.f[p].st === 'in' && g.online[p]).length; if (R.door.open && g.phase === 'play') k.title(`Дома ${home} из ${g.players.filter((p) => g.online[p]).length}`, cx, 215, 60, '#3DDC97');
  if (g.phase === 'play') k.timer(g.time, 100000);
  if (g.phase === 'ready') { k.rect(0, 180, W, 470, 0, '#0b0e1d99'); k.at(cx, 290, pop((8000 - g.left) / 350), -0.02, () => k.title(R.name, 0, 0, 150, '#FFC83D', { w: 1700 })); k.text(R.rule, cx, 430, 60, '#fff', { align: 'center', bold: 1 }); if (g.tw) k.text(`И ещё: ${g.tw.name.toLowerCase()}`, cx, 500, 48, '#8FD3FF', { align: 'center', bold: 1 }); count(k, g, 780); }
  if (g.phase === 'over') { if (g.ok) k.confetti(70); k.at(cx, 420, pop((3200 - g.left) / 300), -0.03, () => k.title(g.ok ? 'Все дома!' : 'Время вышло', 0, 0, 190, g.ok ? '#3DDC97' : '#FF3B4E')); }
  if (g.phase === 'pick') picking(k, g, P, `${P(g.pick.who).name} мстит за косяки`);
}
const onRun = (e, s, P, x) => {
  if (e.k === 'wrote') play.ok(); if (e.k === 'go') play.go(); if (e.k === 'jump') fx('bubble', { vol: 0.5 }); if (e.k === 'plate') fx('pop', { rate: 0.8 }); if (e.k === 'crack') fx('crunch', { vol: 0.4, rate: 1.4 }); if (e.k === 'shatter') { fx('crunch', { vol: 0.6 }); burst(s, x.t, e.x, e.y, '#CFF1FF', 7, 220); }
  if (e.k === 'room') s.say = []; if (e.k === 'key') play.gold(); if (e.k === 'door') play.win(); if (e.k === 'in') play.join(); if (e.k === 'roles') { play.wow(); for (const p of x.game.players) x.buzz(p, 200); } if (e.k === 'twist') play.laugh();
  if (e.k === 'dad') { if (e.st === 'stir') play.stir(); if (e.st === 'awake') play.wake(); }
  if (e.k === 'die') { s.say = (s.say ?? []).filter((q) => Math.hypot(q.x - e.x, q.y - e.y) > 320).slice(-2); s.say.push({ t: x.t, x: e.x, y: e.y, s: e.text, bg: e.p ? '#fff' : '#FFC83D' }); burst(s, x.t, e.x, Math.min(e.y, 1000), '#fff', 12); play.fall(); if (e.p) { x.buzz(e.p, 300); x.stat(e.p, 'oops'); } }
  if (e.k === 'over') e.ok ? play.win() : play.sad();
};

// ---------- Ледяной лабиринт ----------
const CS = 100, OX = (W - CW * CS) / 2, OY = 150, gx = (x) => OX + (x + 0.5) * CS, gy = (y) => OY + (y + 0.5) * CS;
function rink(k) { k.grad(0, 0, W, H, '#12506E', '#0B2C4B'); k.b.r(OX - 26, OY - 26, CW * CS + 52, CH * CS + 52, 40, '#fff', 10); k.b.r(OX - 6, OY - 6, CW * CS + 12, CH * CS + 12, 20, '#CDEBFA', 6); for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if ((x + y) % 2) k.rect(OX + x * CS, OY + y * CS, CS, CS, 0, '#BCE2F5'); }
function ice(k, g, P, s) {
  const { ctx, b } = k; if (g.phase === 'write') return writing(k, g, P, COOP_BG.ice); k.still('rink', rink);
  const rows = Array.from({ length: CH + 1 }, () => []), put = (y, fn) => rows[Math.max(0, Math.min(CH, Math.round(y)))].push(fn);
  g.food.forEach((q, i) => { s.hop ??= new Map(); const o = s.hop.get(q) ?? { x: q.x, y: q.y }; o.x += (q.x - o.x) * 0.2; o.y += (q.y - o.y) * 0.2; s.hop.set(q, o); dish(k, g.dish, gx(o.x), gy(o.y), 34, i); });
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const v = g.cell[y][x]; if (v === 1) put(y, () => { ctx.globalAlpha = 0.86; b.r(gx(x) - 48, gy(y) - 62, 96, 110, 16, '#8FD3FF', 6); ctx.globalAlpha = 1; b.r(gx(x) - 48, gy(y) - 62, 96, 34, 14, '#E8F8FF', 6); k.path(`M${gx(x) - 26} ${gy(y) + 4} l20 -18`, null, '#fff', 7); }); else if (v === 2) put(y, () => { b.r(gx(x) - 48, gy(y) - 70, 96, 118, 12, '#8A5A83', 7); b.r(gx(x) - 52, gy(y) - 80, 104, 34, 14, '#fff', 6); b.r(gx(x) - 24, gy(y) - 22, 48, 38, 4, '#FFD966', 5); }); }
  for (const o of g.foes) put(o.y, () => { mob(k, { ...o, trait: { walk: 'split', hunt: 'fast', break: 'fat' }[o.kind] }, gx(o.x), gy(o.y) - 22, 38, { seed: o.x }); k.text(o.name, gx(o.x), gy(o.y) - 76, 24, '#fff', { align: 'center', bold: 1, out: 1, w: 230 }); });
  for (const p of g.players) { const f = g.f[p]; if (!g.online[p] || f.x === undefined) continue; put(f.y, () => { const x = gx(f.x), y = gy(f.y) + 38; ctx.globalAlpha = f.safe > 0 && Math.sin(k.t * 22) > 0.2 ? 0.45 : 1; k.santa(P(p), x, y, 112, { walk: f.tx !== null && !f.ice ? k.t * 2 : 0, arms: f.ice ? 1 : 0 }); ctx.globalAlpha = 1; if (f.ice) { ctx.globalAlpha = 0.62; b.r(x - 50, y - 124, 100, 130, 18, '#8FE3FF', 7); ctx.globalAlpha = 1; k.at(x, y - 150, 1 + Math.sin(k.t * 9) * 0.1, 0, () => k.bubble('Спасай!', 0, 0, { size: 30 })); } else k.path(`M${(x + f.dx * 60).toFixed(0)} ${(y - 40 + f.dy * 52).toFixed(0)} l${-f.dy * 13 - f.dx * 18} ${f.dx * 13 - f.dy * 18} l${f.dy * 26} ${-f.dx * 26}Z`, P(p).color, INK, 4); k.name(P(p), x, y + 16, 20, 130); }); }
  for (const r of rows) for (const fn of r) fn(); bits(k, s);
  if (g.extra.includes('dark')) night(k, [...g.players.filter((p) => g.online[p] && g.f[p].x !== undefined).map((p) => [gx(g.f[p].x), gy(g.f[p].y), 300]), ...g.foes.map((o) => [gx(o.x), gy(o.y), 90])]);
  pips(k, g); for (let i = 0; i < HEARTS; i++) heart(k, 330 + i * 62, 64, 0.8, i < g.hearts); dish(k, g.dish, 690, 62, 36); k.text(g.dish.text, 745, 78, 46, '#fff', { dela: 1, out: 1, w: 640 }); k.title(`${g.total - g.food.length}/${g.total}`, 1510, 64, 64, '#FFC83D'); if (g.phase === 'play') k.timer(g.time, 85000, 1810, 74, 62);
  if (g.phase === 'ready') { k.rect(0, 210, W, 420, 0, '#0b0e1daa'); k.at(cx, 320, pop((8000 - g.left) / 350), -0.02, () => k.title(`Уровень ${g.round}`, 0, 0, 140, '#FFC83D')); k.text(`Собираем: ${g.kinds.map((q) => q.text.toLowerCase()).join(', ')}`, cx, 460, 56, '#fff', { align: 'center', bold: 1, w: 1700 }); k.text(`Мешает: ${g.faces[0].text || 'кто-то'}`, cx, 545, 46, '#8FD3FF', { align: 'center', bold: 1, w: 1700 }); count(k, g, 790); }
  if (g.phase === 'over') { if (g.ok) k.confetti(70); k.at(cx, 480, pop((3000 - g.left) / 300), -0.03, () => k.title(g.ok ? 'Всё сожрали!' : g.time <= 0 ? 'Время вышло' : 'Все ледышки', 0, 0, 180, g.ok ? '#3DDC97' : '#8FD3FF')); }
  if (g.phase === 'pick') picking(k, g, P, `${P(g.pick.who).name} мстит за косяки`);
}
const onIce = (e, s, P, x) => {
  if (e.k === 'wrote') play.ok(); if (e.k === 'go') play.go(); if (e.k === 'eat') { fx('bubble'); burst(s, x.t, gx(e.x), gy(e.y), '#FFC83D', 5, 180); } if (e.k === 'blow') fx('snow'); if (e.k === 'smash') { fx('punch', { vol: 0.5 }); for (const [a, c] of e.cells) burst(s, x.t, gx(a), gy(c), '#CFF1FF', 4, 200); }
  if (e.k === 'freeze') { play.fall(); fx('crunch'); x.buzz(e.p, 400); x.stat(e.p, 'oops'); } if (e.k === 'save') { play.ok(); x.stat(e.p, 'saves'); x.buzz(e.q, 100); } if (e.k === 'serve' && x.game.wave > 1) play.wow(); if (e.k === 'twist') play.laugh(); if (e.k === 'over') e.ok ? play.win() : play.sad();
};

// ---------- Оборона ёлки ----------
function glade(k) { k.grad(0, 0, W, H, '#CFE6F7', '#F3FAFF'); for (let i = 0; i < 46; i++) k.b.e((i * 397) % W, 180 + ((i * 263) % 880), 60 + (i % 5) * 14, 13, '#DCEBF8', 0); k.b.e(TREE[0], TREE[1] + 14, 300, 150, '#E4F0FB', 0); for (let i = 0; i < 22; i++) { const x = (i * 97) % W; k.b.p(`M${x} ${150 - (i % 3) * 14} l46 0 l-46 -120 l-46 120Z`, i % 2 ? '#2C7A50' : '#256844', 6); } }
function horde(k, g, P, s) {
  const { ctx, b } = k; if (g.phase === 'write') return writing(k, g, P, COOP_BG.horde); k.still('glade', glade);
  const l = []; l.push([TREE[1] + 20, () => { const sh = k.t - (s.shake ?? -9) < 0.25 ? Math.sin(k.t * 70) * 8 : 0; pine(k, TREE[0] + sh, TREE[1] + 10, 1.05, g.tree / 100); }]);
  for (const m of g.mobs) l.push([m.y + m.r, () => { mob(k, m.m, m.x, m.y, m.r, { hurt: m.hurt > 0, cold: m.cold > 0, seed: m.id }); if (!m.small) k.text(m.m.name, Math.max(130, Math.min(W - 130, m.x)), m.y - m.r * 1.25 - 8, m.boss ? 46 : 25, '#fff', { align: 'center', bold: 1, out: 1, w: m.boss ? 600 : 230 }); if (m.say && m.age < 2600) k.bubble(m.say, Math.max(210, Math.min(W - 210, m.x)), m.y - m.r * 1.5 - 30, { size: m.boss ? 44 : 28, w: 380 }); }]);
  for (const p of g.players) { const f = g.f[p]; if (!g.online[p]) continue; l.push([f.y, () => {
    if (f.down) { k.at(f.x, f.y, 1, 0, () => k.santa(P(p), 0, -24, 130, { noShadow: 1, rot: 1.45, dizzy: k.t })); k.bubble('Подними меня!', f.x, f.y - 110, { size: 28 }); b.r(f.x - 60, f.y + 16, 120, 18, 9, '#0006', 4); if (f.help > 0) b.r(f.x - 57, f.y + 19, 114 * Math.min(1, f.help / 1200), 12, 6, '#3DDC97', 0); return; }
    const mv = Math.hypot(f.jx, f.jy) > 0.2; ctx.globalAlpha = f.safe > 0 && Math.sin(k.t * 24) > 0.2 ? 0.4 : 1; k.santa(P(p), f.x, f.y, 142, { walk: mv ? k.t * 2 : 0, arms: f.btn ? 0.7 : 0, rot: f.jx * 0.08 }); ctx.globalAlpha = 1; k.name(P(p), f.x, f.y + 22, 22, 160); for (let i = 0; i < f.max; i++) heart(k, f.x + (i - (f.max - 1) / 2) * 25, f.y + 50, 0.36, i < f.life); }]); }
  for (const [, fn] of l.sort((a, z) => a[0] - z[0])) fn();
  for (const q of g.shots) b.c(q.x, q.y - 34, q.r, q.cold ? '#8FE3FF' : '#fff', 5); for (const q of g.spits) { b.c(q.x, q.y - 20, 17, '#9BE15D', 6); k.circ(q.x - 5, q.y - 25, 5, '#fff'); } bits(k, s);
  pips(k, g); k.text('Ёлка', 420, 76, 42, '#fff', { dela: 1, out: 1 }); b.r(560, 40, 760, 46, 23, '#0006', 7); if (g.tree > 0) b.r(564, 44, 752 * (g.tree / 100), 38, 19, g.tree > 35 ? '#3DDC97' : '#FF3B4E', 0); const left = g.mobs.length + (g.queue?.length ?? 0); if (g.phase === 'live') k.title(`Врагов ${left}`, 1580, 64, 56, '#FFC83D', { w: 400 });
  if (g.boss && !g.boss.dead && g.boss.hp > 0 && g.phase === 'live') { b.r(460, 1020, 1000, 34, 17, '#0008', 7); b.r(464, 1024, Math.max(20, 992 * (g.boss.hp / g.boss.max)), 26, 13, '#FF3B4E', 0); k.text(`Босс: ${g.boss.m.name}`, cx, 1008, 38, '#fff', { align: 'center', dela: 1, out: 1, w: 900 }); }
  if (g.phase === 'ready') { const m = g.star, last = g.round === g.rounds; k.rect(0, 0, W, H, 0, '#0b0e1dbb'); k.rays(cx, 560, last ? '#FF3B4E' : '#fff', 16, 0.16); k.title(last ? 'Босс!' : `Волна ${g.round}`, cx, 150, 110, last ? '#FF3B4E' : '#fff'); mob(k, m, cx, 520, 170 + Math.sin(k.t * 5) * 6); k.at(cx, 810, pop((8000 - g.left) / 350), -0.02, () => k.title(m.name, 0, 0, 120, '#FFC83D', { w: 1700 })); if (m.by) k.text(`Нарисовал игрок ${P(m.by).name}`, cx, 930, 46, '#fff', { align: 'center', bold: 1 }); k.bubble(g.line, cx + 430, 420, { size: 46, w: 520 }); }
  if (g.phase === 'gift') { k.rect(0, 0, W, H, 0, '#0b0e1daa'); k.title('Дед Мороз принёс подарки', cx, 200, 110, '#FFC83D'); g.players.forEach((p, i) => { const n = g.players.length, x = cx + (i - (n - 1) / 2) * Math.min(330, 1800 / n), t = g.took[p]; k.santa(P(p), x, 880, 260, { arms: t ? 1 : 0.2, bob: t ? Math.sin(k.t * 8 + i) * 18 : 0 }); k.name(P(p), x, 926, 30, 260); k.bubble(t ? t.name : '?', x, 570, { size: 32, w: 250, bg: t ? '#3DDC97' : '#fff' }); }); k.timer(g.left, 9000); }
  if (g.phase === 'over') { if (g.ok) k.confetti(60); k.at(cx, 420, pop((4500 - g.left) / 300), -0.03, () => k.title(g.ok ? (g.round === g.rounds ? 'Ёлка спасена!' : 'Отбились!') : 'Ёлку сожрали', 0, 0, 180, g.ok ? '#3DDC97' : '#FF3B4E')); }
}
const onHorde = (e, s, P, x) => {
  if (e.k === 'wrote') play.ok(); if (e.k === 'go') play.go(); if (e.k === 'throw') fx('swish', { vol: 0.6 }); if (e.k === 'hit') fx('snow', { vol: 0.5 }); if (e.k === 'kill') { burst(s, x.t, e.x, e.y, ['#FFC83D', '#FF9FC4', '#B7A3FF', '#B6F28A'][e.color % 4], e.boss ? 40 : 9, e.boss ? 700 : 300); fx(e.boss ? 'explosion' : 'punch', { vol: 0.7 }); x.stat(e.p, 'mobs'); }
  if (e.k === 'ouch') { fx('punch', { vol: 0.7 }); x.buzz(e.p, 150); } if (e.k === 'down') { play.fall(); x.buzz(e.p, 500); x.stat(e.p, 'oops'); } if (e.k === 'up') play.ok(); if (e.k === 'tree') { s.shake = x.t; fx('crunch'); } if (e.k === 'wave') play.wow(); if (e.k === 'boss') { fx('riser'); play.boom(); } if (e.k === 'gifts') play.gold(); if (e.k === 'took') play.power(); if (e.k === 'over') e.ok ? play.win() : play.sad();
};
export const COOP_SCENES = { run: [run, onRun], ice: [ice, onIce], horde: [horde, onHorde] };

// ---------- Правила картинками ----------
const DEMO = [{ name: 'Гена', art: null, trait: 'fast' }, { name: 'Диета', art: null, trait: 'split' }, { name: 'Зять', art: null, trait: 'fat' }];
const keyPic = (k, x, y, s) => k.at(x, y, s, 0.2, () => { k.b.c(0, -14, 17, '#FFC83D', 6); k.b.c(0, -14, 6, '#fff', 4); k.path('M0 4 V38 M0 26 H15 M0 37 H12', null, INK, 15); k.path('M0 4 V38 M0 26 H15 M0 37 H12', null, '#FFC83D', 7); });
export const COOP_COMIC = { run: ['Помогай', 'Неси ключ', 'Все в дверь'], ice: ['Ешь', 'Морозь путь', 'Спасай'], horde: ['Рисуй монстра', 'Отбивайся', 'Береги ёлку'] };
export const COOP_FRAMES = {
  run: [
    (k, A, B, C) => { k.rect(-300, 190, 600, 200, 0, '#fff', 8); k.rect(120, -90, 90, 290, 8, '#E24B4A', 8); k.santa(A, 0, 192, 170, {}); k.santa(B, 0, 52, 170, {}); const u = Math.abs(Math.sin(k.t * 3)); k.santa(C, 10 + u * 60, -88 - u * 90, 170, { arms: 1 }); },
    (k, A) => { const d = Math.sin(k.t * 2); k.rect(-300, 190, 600, 200, 0, '#fff', 8); k.santa(A, d * 90, 192, 280, { walk: k.t * 2 }); keyPic(k, d * 90 - 110, -30, 2.4); },
    (k, A, B, C) => { k.rect(-300, 190, 600, 200, 0, '#fff', 8); k.rect(60, -90, 190, 282, 14, '#FFE27A', 12); [A, B, C].forEach((p, i) => { const u = (k.t * 0.5 + i / 3) % 1; k.santa(p, -240 + u * 400, 192, 200, { walk: k.t * 2 }); }); },
  ],
  ice: [
    (k, A) => { const u = (k.t * 0.7) % 1; for (let i = 0; i < 3; i++) if (u < 0.3 + i * 0.25) k.mandarin(-60 + i * 130, 120, 48, { calm: 1 }); k.santa(A, -220 + u * 400, 190, 260, { walk: k.t * 2 }); },
    (k, A) => { const n = Math.floor(k.t * 4) % 5; k.santa(A, -190, 190, 240, { arms: 1 }); for (let i = 0; i < Math.min(3, n); i++) k.rect(-90 + i * 95, 70, 90, 120, 16, '#8FD3FF', 7); mob(k, DEMO[0], 225, 100, 55); },
    (k, A, B) => { const u = (k.t * 0.6) % 1; k.santa(B, 120, 190, 260, { arms: 1 }); if (u < 0.7) { k.ctx.globalAlpha = 0.6; k.rect(25, -95, 190, 300, 26, '#8FE3FF', 9); k.ctx.globalAlpha = 1; } k.santa(A, -240 + Math.min(u, 0.6) * 330, 190, 260, { walk: k.t * 2 }); },
  ],
  horde: [
    (k) => { k.phone(-120, -20, 1.15, '#fff', () => { k.ctx.drawImage(sticker(null, 3), -70, -90, 140, 140); }); k.fist(-60, 90 + Math.sin(k.t * 7) * 16, 0.9, -0.2); mob(k, DEMO[1], 160, 40, 85); },
    (k, A) => { const u = (k.t * 1.6) % 1; k.santa(A, -170, 190, 280, { arms: 0.8 }); k.circ(-90 + u * 210, 20, 24, '#fff', 7); mob(k, DEMO[0], 170, 60, 75, { hurt: u > 0.85 }); },
    (k, A, B) => { pine(k, 0, 170, 1.1); k.santa(A, -190, 200, 210, { arms: 1 }); k.santa(B, 190, 200, 210, { arms: 1 }); },
  ],
};
