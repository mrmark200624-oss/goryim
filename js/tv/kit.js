// Инструменты сцены 1920×1080.
import { santa } from '../draw.js';
export const W = 1920, H = 1080, TAU = Math.PI * 2;
export const DELA = 'Dela, Rubik, sans-serif', RUB = 'Rubik, sans-serif';

export function kit(ctx) {
  const k = { ctx, t: 0 };
  k.fill = (c) => { ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); };
  k.rect = (x, y, w, h, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
  k.circ = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
  k.ell = (x, y, a, b, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, a, b, 0, 0, TAU); ctx.fill(); };
  k.path = (d, c, line, w = 6) => { const p = new Path2D(d); if (c) { ctx.fillStyle = c; ctx.fill(p); } if (line) { ctx.strokeStyle = line; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(p); } };
  // Текст сам переносится и уменьшается, пока не влезет в w×lines строк.
  k.text = (s, x, y, size, c = '#fff', o = {}) => {
    const { w = 1700, lines = 1, align = 'left', font = o.dela ? DELA : RUB, weight = o.dela ? 400 : o.bold ? 800 : 500 } = o;
    let rows, sz = size;
    for (; sz > 14; sz -= 2) {
      ctx.font = `${weight} ${sz}px ${font}`;
      rows = []; let cur = '';
      for (const word of String(s).split(' ')) { const n = cur ? cur + ' ' + word : word; if (cur && ctx.measureText(n).width > w) { rows.push(cur); cur = word; } else cur = n; }
      rows.push(cur);
      if (rows.length <= lines && rows.every((r) => ctx.measureText(r).width <= w)) break;
    }
    ctx.fillStyle = c; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
    const lh = sz * 1.14, y0 = o.middle ? y - ((rows.length - 1) * lh) / 2 + sz * 0.36 : y;
    rows.forEach((r, i) => ctx.fillText(r, x, y0 + i * lh));
    return { h: rows.length * lh, w: Math.max(...rows.map((r) => ctx.measureText(r).width)), y0, sz };
  };
  k.name = (p, x, y, size = 30, max = 240) => {
    ctx.font = `800 ${size}px ${RUB}`;
    const w = Math.min(max, ctx.measureText(p.name).width) + size;
    k.rect(x - w / 2, y - size * 0.8, w, size * 1.5, size * 0.75, p.color);
    k.text(p.name, x, y - size * 0.04, size, '#fff', { w: max, align: 'center', bold: 1, middle: 1 });
  };
  k.bubble = (s, x, y, o = {}) => {
    const size = o.size ?? 38, mw = o.w ?? 520;
    ctx.font = `800 ${size}px ${RUB}`;
    const w = Math.min(mw, ctx.measureText(s).width) + 60, two = ctx.measureText(s).width > mw, h = two ? size * 3 : size * 1.9;
    const bx = Math.max(20, Math.min(W - w - 20, x - w / 2)), by = y - h;
    k.rect(bx, by, w, h, 24, o.bg ?? '#fff');
    if (o.tail !== false) k.path(`M${x - 18} ${y - 4} L${x + 18} ${y - 4} L${x} ${y + 28}Z`, o.bg ?? '#fff');
    k.text(s, bx + w / 2, by + h / 2, size, o.c ?? '#141B3C', { w: mw, lines: 2, align: 'center', bold: 1, middle: 1 });
  };
  k.timer = (ms, total, x = 1800, y = 110, r = 64) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    k.circ(x, y, r, '#0006');
    ctx.strokeStyle = s <= 5 ? '#E24B4A' : '#FAC775'; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y, r - 8, -TAU / 4, -TAU / 4 + TAU * Math.max(0.001, Math.min(1, ms / total))); ctx.stroke();
    k.text(s, x, y, 52, '#fff', { align: 'center', middle: 1, dela: 1 });
  };
  k.santa = (p, x, y, h, o) => santa(ctx, x, y, h, p, o);
  k.snow = (n = 90, c = '#fff') => { for (let i = 0; i < n; i++) { const sp = 22 + (i % 7) * 9; k.circ((i * 211 + Math.sin(k.t * 0.6 + i) * 30) % W, (i * 137 + k.t * sp) % H, 2 + (i % 4), c); } };
  k.lights = (y = 0) => { ctx.strokeStyle = '#0B0E1D'; ctx.lineWidth = 5; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(i * 320, y); ctx.quadraticCurveTo(i * 320 + 160, y + 110, i * 320 + 320, y); ctx.stroke(); }
    for (let i = 0; i < 30; i++) { const u = (i % 5 + 0.5) / 5, x = Math.floor(i / 5) * 320 + u * 320, yy = y + 220 * u * (1 - u); const c = ['#FAC775', '#F0997B', '#5DCAA5', '#85B7EB', '#ED93B1'][i % 5]; ctx.globalAlpha = Math.sin(k.t * 3 + i * 1.9) > -0.3 ? 1 : 0.35; k.circ(x, yy + 12, 13, c); ctx.globalAlpha = 1; } };

  k.mandarin = (x, y, r, o = {}) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot ?? 0); ctx.scale(r / 100, r / 100);
    k.circ(0, 0, 100, '#EF9F27');
    for (const [a, b] of [[-62, 34], [62, 40], [8, 76], [-34, 70], [74, -10]]) k.circ(a, b, 5, '#BA7517');
    k.path('M0 -92 Q-42 -136 -86 -110 Q-54 -70 0 -92Z', '#639922');
    k.path('M0 -92 Q14 -150 70 -138', null, '#FAEEDA', 11);
    if (!o.calm) { const f = 1 + Math.sin(k.t * 30) * 0.2; ctx.save(); ctx.translate(72, -138); ctx.scale(f, f); ctx.rotate(k.t * 5); k.path('M0 -42 L11 -13 L42 -11 L16 7 L26 38 L0 19 L-26 38 L-16 7 L-42 -11 L-11 -13Z', '#E24B4A'); k.circ(0, 0, 13, '#FAC775'); ctx.restore(); }
    k.circ(-34, -8, 12, '#412402'); k.circ(34, -8, 12, '#412402');
    k.path('M-56 -40 L-20 -24 M56 -40 L20 -24', null, '#412402', 10);
    k.path(o.calm ? 'M-42 36 Q0 66 42 36' : 'M-44 50 Q0 14 44 50', null, '#412402', 10);
    ctx.restore();
  };
  // Дед в кресле: open 0 спит, 1 смотрит.
  k.grandpa = (x, y, s, open, stir = 0) => {
    ctx.save(); ctx.translate(x + Math.sin(k.t * 40) * stir * 5, y); ctx.scale(s, s);
    k.path('M-150 250 V-110 Q-140 -210 0 -210 Q140 -210 150 -110 V250Z', '#993556');
    k.path('M-190 250 V60 Q-190 20 -150 20 Q-110 20 -110 60 V250Z M190 250 V60 Q190 20 150 20 Q110 20 110 60 V250Z', '#72243E');
    k.path('M-110 250 V90 Q0 20 110 90 V250Z', '#5DCAA5');
    for (let i = 0; i < 3; i++) k.path(`M-110 ${120 + i * 45} H110`, null, '#1D9E75', 9);
    const b = open ? 0 : Math.sin(k.t * 2.4) * 5;
    ctx.translate(0, b);
    k.circ(0, -50, 98, '#F5C4B3');
    k.path('M-94 -20 Q-90 150 0 150 Q90 150 94 -20 Q60 20 0 6 Q-60 20 -94 -20Z', '#fff');
    k.path('M-96 -80 Q-120 -30 -96 -10 M96 -80 Q120 -30 96 -10', null, '#fff', 22);
    k.circ(0, -22, 20, '#F0997B');
    if (open) {
      for (const e of [-38, 38]) { k.circ(e, -68, 29, '#fff'); k.circ(e - 13, -60, 12, '#2C2C2C'); }
      k.path('M-78 -118 L-18 -98 M78 -118 L18 -98', null, '#B3B3B3', 16); k.ell(0, 40, 30, 22, '#501313');
    } else {
      k.path('M-62 -66 Q-38 -48 -14 -66 M62 -66 Q38 -48 14 -66', null, '#2C2C2C', 8);
      k.path(stir ? 'M-72 -104 L-14 -112 M72 -96 L14 -104' : 'M-70 -96 H-14 M70 -96 H14', null, '#B3B3B3', 15);
      k.ell(0, 38, 14 + b, 10 + b, '#501313');
      if (!stir) for (let i = 0; i < 3; i++) { const u = (k.t * 0.5 + i / 3) % 1; ctx.globalAlpha = 1 - u; k.text('Z', 90 + u * 90, -110 - u * 130, 40 + u * 40, '#fff', { dela: 1 }); ctx.globalAlpha = 1; }
    }
    ctx.restore();
  };
  k.table = (x, y, s) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    k.path('M-130 0 V170 M130 0 V170', null, '#854F0B', 22); k.rect(-170, -14, 340, 30, 8, '#BA7517');
    k.path('M-100 -86 H100 Q90 -14 0 -14 Q-90 -14 -100 -86Z', '#E6F1FB'); k.path('M-96 -86 Q0 -190 96 -86Z', '#C0DD97');
    for (const [a, b, c] of [[-40, -104, '#D85A30'], [10, -122, '#639922'], [45, -100, '#D85A30'], [-8, -98, '#fff'], [-62, -94, '#639922'], [24, -98, '#F0997B']]) k.rect(a, b, 15, 15, 3, c);
    ctx.restore();
  };
  k.goose = (x, y, s, fire = 1) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    for (let i = 0; i < 5; i++) { const f = 70 + 30 * Math.sin(k.t * 9 + i * 1.7) * fire + 40 * fire, a = -110 + i * 55; k.path(`M${a - 36} 20 Q${a - 30} ${-f * 0.6} ${a} ${-f - 40} Q${a + 34} ${-f * 0.5} ${a + 36} 20Z`, i % 2 ? '#EF9F27' : '#E24B4A'); }
    k.ell(0, 30, 130, 62, '#BA7517'); k.path('M-90 10 Q-150 -40 -132 -86', null, '#BA7517', 30); k.circ(-130, -96, 30, '#BA7517'); k.path('M-156 -100 L-192 -88 L-154 -80Z', '#FAC775');
    k.path('M-146 -106 L-130 -92 M-130 -106 L-146 -92', null, '#412402', 6); k.path('M100 40 L160 20 M100 58 L158 62', null, '#FAEEDA', 14);
    k.ell(0, 88, 180, 22, '#E6F1FB');
    ctx.restore();
  };
  k.cat = (x, y, s) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    k.path('M60 0 Q140 -20 118 ' + (-90 + Math.sin(k.t * 3) * 16), null, '#5E5E5E', 20); k.ell(0, -30, 78, 48, '#5E5E5E');
    k.path('M-110 -120 L-100 -70 L-30 -70 L-20 -120 L-46 -100 H-84Z', '#5E5E5E'); k.circ(-65, -72, 46, '#5E5E5E');
    k.circ(-82, -80, 9, '#FAC775'); k.circ(-48, -80, 9, '#FAC775'); k.circ(-82, -80, 4, '#000'); k.circ(-48, -80, 4, '#000');
    k.ell(-66, -46, 50, 13, '#85B7EB'); k.path('M-24 -46 L4 -62 V-30Z', '#85B7EB'); k.circ(-102, -48, 3, '#000');
    ctx.restore();
  };
  k.crown = (x, y, s) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); k.path('M-60 0 L-74 -80 L-30 -40 L0 -96 L30 -40 L74 -80 L60 0Z', '#FAC775'); for (const [a, b] of [[-74, -80], [0, -96], [74, -80]]) k.circ(a, b, 11, '#EF9F27'); ctx.restore(); };
  return k;
}
export const ease = (u) => 1 - (1 - Math.max(0, Math.min(1, u))) ** 3;
