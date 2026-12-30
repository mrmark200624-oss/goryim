// Инструменты сцены 1920×1080 и крупный реквизит. Телефон пользуется ими же.
import { santa, brush, INK } from '../draw.js';
export const W = 1920, H = 1080, TAU = Math.PI * 2;
export const DELA = 'Dela, Rubik, sans-serif', RUB = 'Rubik, sans-serif';
export const ease = (u) => 1 - (1 - Math.max(0, Math.min(1, u))) ** 3;
export const pop = (u) => { u = Math.max(0, Math.min(1, u)); return 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2; };
const stills = new Map();

export function kit(ctx) {
  const b = brush(ctx), k = { ctx, b, t: 0 };
  k.fill = (c) => { ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); };
  k.grad = (x, y, w, h, c1, c2) => { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); };
  k.glow = (x, y, r, c, a = 1) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, c.slice(0, 7) + '00'); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; };
  k.at = (x, y, s, r, fn) => { ctx.save(); ctx.translate(x, y); if (r) ctx.rotate(r); ctx.scale(s, s); fn(); ctx.restore(); };
  // Неподвижный фон рисуется один раз.
  k.still = (id, fn) => { let c = stills.get(id); if (!c) { c = document.createElement('canvas'); c.width = W; c.height = H; fn(kit(c.getContext('2d'))); stills.set(id, c); } ctx.drawImage(c, 0, 0); };
  k.rect = (x, y, w, h, r, c, lw = 0) => b.r(x, y, w, h, r, c, lw);
  k.circ = (x, y, r, c, lw = 0) => b.c(x, y, r, c, lw);
  k.text = (s, x, y, size, c = '#fff', o = {}) => {
    const { w = 1700, lines = 1, align = 'left' } = o, font = o.dela ? DELA : RUB, weight = o.dela ? 400 : o.bold ? 800 : 500;
    let rows, sz = size;
    for (; ; sz -= 2) {
      ctx.font = `${weight} ${sz}px ${font}`;
      rows = []; let cur = '';
      for (const word of String(s).split(' ')) { const n = cur ? cur + ' ' + word : word; if (cur && ctx.measureText(n).width > w) { rows.push(cur); cur = word; } else cur = n; }
      rows.push(cur);
      if (sz <= 14 || (rows.length <= lines && rows.every((r) => ctx.measureText(r).width <= w))) break;
    }
    ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
    const lh = sz * 1.14, y0 = o.middle ? y - ((rows.length - 1) * lh) / 2 + sz * 0.36 : y;
    if (o.out) { ctx.strokeStyle = o.ink ?? INK; ctx.lineJoin = 'round'; for (const [d, q] of [[sz * 0.07, 1], [0, 0]]) { ctx.lineWidth = sz * 0.2; rows.forEach((r, i) => ctx.strokeText(r, x, y0 + i * lh + d)); } }
    ctx.fillStyle = c; rows.forEach((r, i) => ctx.fillText(r, x, y0 + i * lh));
    return { h: rows.length * lh, w: Math.max(...rows.map((r) => ctx.measureText(r).width)), sz };
  };
  k.title = (s, x, y, size, c = '#fff', o = {}) => k.text(s, x, y, size, c, { dela: 1, out: 1, align: 'center', middle: 1, ...o });
  k.name = (p, x, y, size = 30, max = 240) => {
    ctx.font = `800 ${size}px ${RUB}`;
    const w = Math.min(max, ctx.measureText(p.name).width) + size;
    b.r(x - w / 2, y - size * 0.8, w, size * 1.5, size * 0.75, p.color, Math.max(3, size * 0.12));
    k.text(p.name, x, y - size * 0.04, size, '#fff', { w: max, align: 'center', bold: 1, middle: 1 });
  };
  k.bubble = (s, x, y, o = {}) => {
    const size = o.size ?? 38, mw = o.w ?? 520;
    ctx.font = `800 ${size}px ${RUB}`;
    const tw = ctx.measureText(s).width, w = Math.min(mw, tw) + 60, h = tw > mw ? size * 3 : size * 1.9;
    const m = ctx.getTransform(), q = ctx.canvas.width / W, bx = Math.max((20 * q - m.e) / m.a, Math.min(((W - 20) * q - m.e) / m.a - w, x - w / 2)), by = y - h, c = o.bg ?? '#fff';
    b.r(bx, by, w, h, 24, c, 6);
    if (o.tail !== false) { b.p(`M${x - 20} ${y - 3} L${x} ${y + 30} L${x + 20} ${y - 3}`, c, 6); ctx.fillStyle = c; ctx.fillRect(x - 22, y - 10, 44, 8); }
    k.text(s, bx + w / 2, by + h / 2, size, o.c ?? INK, { w: mw, lines: 2, align: 'center', bold: 1, middle: 1 });
  };
  k.timer = (ms, total, x = 1810, y = 110, r = 68) => {
    const s = Math.max(0, Math.ceil(ms / 1000)), hot = s <= 5;
    k.at(x, y, 1 + (hot ? Math.abs(Math.sin(k.t * 6)) * 0.12 : 0), 0, () => {
      b.c(0, 0, r, INK, 0); ctx.strokeStyle = hot ? '#FF3B4E' : '#FFC83D'; ctx.lineWidth = 14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, r - 11, -TAU / 4, -TAU / 4 + TAU * Math.max(0.001, Math.min(1, ms / total))); ctx.stroke();
      k.text(s, 0, 0, 54, '#fff', { align: 'center', middle: 1, dela: 1, w: r * 1.45 });
    });
  };
  k.santa = (p, x, y, h, o) => santa(ctx, x, y, h, p, { t: k.t, ...o });
  k.snow = (n = 90, a = 1) => { ctx.globalAlpha = a; for (let i = 0; i < n; i++) k.circ((i * 211 + Math.sin(k.t * 0.6 + i) * 30) % W, (i * 137 + k.t * (30 + (i % 7) * 12)) % H, 2 + (i % 5), '#fff'); ctx.globalAlpha = 1; };
  k.lights = (y = 0) => {
    ctx.strokeStyle = INK; ctx.lineWidth = 7; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(i * 320, y); ctx.quadraticCurveTo(i * 320 + 160, y + 110, i * 320 + 320, y); ctx.stroke(); }
    for (let i = 0; i < 30; i++) { const u = (i % 5 + 0.5) / 5, x = Math.floor(i / 5) * 320 + u * 320, yy = y + 220 * u * (1 - u) + 14, c = ['#FFC83D', '#FF7A59', '#3DDC97', '#58B7FF', '#FF6FB0'][i % 5], on = Math.sin(k.t * 3 + i * 1.9) > -0.3; if (on) k.glow(x, yy, 46, c, 0.55); b.c(x, yy, 14, on ? c : '#4A4468', 5); }
  };
  k.rays = (x, y, c, n = 16, a = 0.16) => { ctx.globalAlpha = a; ctx.fillStyle = c; for (let i = 0; i < n; i++) { const q = (i / n) * TAU + k.t * 0.15; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 2200, q, q + TAU / n / 2); ctx.fill(); } ctx.globalAlpha = 1; };
  k.confetti = (n = 90) => { for (let i = 0; i < n; i++) k.at((i * 173 + Math.sin(k.t + i) * 40) % W, (i * 97 + k.t * (120 + (i % 5) * 40)) % (H + 40) - 20, 1, k.t * 3 + i, () => k.rect(-11, -6, 22, 12, 2, ['#FF3B4E', '#3DDC97', '#58B7FF', '#FF6FB0', '#FFC83D'][i % 5])); };
  k.firework = (x, y, seed, r = 170) => { const u = ((k.t * 0.45 + seed) % 1) * 1.5; if (u > 1) return; for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, d = ease(u) * r; ctx.globalAlpha = 1 - u; k.circ(x + Math.cos(a) * d, y + Math.sin(a) * d + u * u * 60, 7 * (1 - u) + 2, ['#FFC83D', '#FF6FB0', '#58B7FF', '#3DDC97'][Math.floor(seed * 10) % 4]); } ctx.globalAlpha = 1; };
  // Панелька с окнами. Рисуется в неподвижный фон, живые окна — отдельно.
  k.house = (x, y, w, h, c, lit = 0.45, seed = 1) => {
    b.r(x, y, w, h, 4, c, 6); k.rect(x + w * 0.78, y + 3, w * 0.22 - 3, h - 6, 0, '#0002');
    for (let i = 0, yy = y + 28; yy < y + h - 40; yy += 62) for (let xx = x + 22; xx < x + w - 40; xx += 58, i++) { const r = Math.abs(Math.sin(i * 12.9 + seed * 78)) % 1; b.r(xx, yy, 34, 40, 3, r < lit ? ['#FFD966', '#FFB84D', '#FFE9A8'][i % 3] : '#2A2350', 4); k.path(`M${xx + 17} ${yy} V${yy + 40}`, null, INK, 3); }
    b.r(x - 6, y - 14, w + 12, 20, 6, '#fff', 5);
  };
  k.path = (d, c, line, w = 6) => b.p(d, c, line ? w : 0, line ?? INK);

  k.mandarin = (x, y, r, o = {}) => k.at(x, y, r / 100, o.rot ?? 0, () => {
    if (!o.calm) k.glow(0, 0, 210, '#FF9F1C', 0.5);
    const g = ctx.createRadialGradient(-35, -40, 10, 0, 0, 110); g.addColorStop(0, '#FFD27A'); g.addColorStop(0.5, '#FF9F1C'); g.addColorStop(1, '#E06A00');
    b.c(0, 0, 100, g, 11); for (const [a, q] of [[-62, 34], [62, 40], [8, 76], [-34, 70], [74, -10]]) k.circ(a, q, 5, '#C65A00');
    b.p('M0 -92 Q-42 -140 -90 -112 Q-54 -68 0 -92Z', '#5FAE2E', 9); b.p('M0 -92 Q-40 -104 -72 -108', null, 5);
    b.p('M0 -92 Q14 -150 70 -138', null, 20); b.p('M0 -92 Q14 -150 70 -138', null, 9, '#F1E3C0');
    if (!o.calm) { const f = 1.15 + Math.sin(k.t * 30) * 0.25; k.at(74, -138, f, k.t * 5, () => { b.p('M0 -42 L11 -13 L42 -11 L16 7 L26 38 L0 19 L-26 38 L-16 7 L-42 -11 L-11 -13Z', '#FF3B4E', 6); k.circ(0, 0, 13, '#FFE27A'); }); }
    b.c(-34, -4, 21, '#fff', 7); b.c(34, -4, 21, '#fff', 7); const q = Math.sin(k.t * 4) * 6; k.circ(-34 + q, -2, 9, INK); k.circ(34 + q, -2, 9, INK);
    b.p('M-62 -44 L-18 -26 M62 -44 L18 -26', null, 12);
    if (o.calm) b.p('M-42 40 Q0 70 42 40', null, 11); else { b.p('M-46 58 Q0 14 46 58Z', '#7A1F2B', 9); b.p('M-26 44 H26', null, 7, '#fff'); }
  });
  k.grandpa = (x, y, s, open, stir = 0) => k.at(x + Math.sin(k.t * 40) * stir * 5, y, s, 0, () => {
    b.p('M-155 250 V-110 Q-145 -215 0 -215 Q145 -215 155 -110 V250Z', '#B0305E', 11);
    for (const [a, q] of [[-90, -130], [0, -165], [90, -130], [-110, -30], [110, -30]]) b.c(a, q, 8, '#7A1B3E', 4);
    b.p('M-200 250 V60 Q-200 15 -155 15 Q-108 15 -108 60 V250Z M200 250 V60 Q200 15 155 15 Q108 15 108 60 V250Z', '#8E2450', 11);
    b.p('M-108 250 V90 Q0 20 108 90 V250Z', '#2FA98C', 9);
    for (let i = 0; i < 3; i++) b.p(`M-104 ${125 + i * 45} L-52 ${110 + i * 45} L0 ${125 + i * 45} L52 ${110 + i * 45} L104 ${125 + i * 45}`, null, 8, '#FFC83D');
    const br = open ? 0 : Math.sin(k.t * 2.4) * 5; ctx.translate(0, br);
    b.p('M-96 -84 Q-132 -40 -100 -6 M96 -84 Q132 -40 100 -6', null, 40); b.p('M-96 -84 Q-132 -40 -100 -6 M96 -84 Q132 -40 100 -6', null, 24, '#EDEFF5');
    const g = ctx.createRadialGradient(-30, -90, 10, 0, -50, 110); g.addColorStop(0, '#FFE3CF'); g.addColorStop(1, '#F0AC86'); b.c(0, -50, 98, g, 10);
    b.p('M-94 -18 Q-100 158 0 165 Q100 158 94 -18 Q60 26 0 8 Q-60 26 -94 -18Z', '#fff', 9); b.p('M-46 60 Q-40 110 -22 130 M46 60 Q40 110 22 130 M0 80 V140', null, 6, '#C9CFDF');
    if (open) {
      for (const e of [-38, 38]) { b.c(e, -70, 32, '#fff', 8); k.circ(e - 14, -62, 13, INK); k.circ(e - 18, -67, 4, '#fff'); k.path(`M${e - 26} -84 l10 6 M${e + 22} -86 l-9 7`, null, '#FF3B4E', 3); }
      b.p('M-84 -128 L-16 -100 M84 -128 L16 -100', null, 28); b.p('M-84 -128 L-16 -100 M84 -128 L16 -100', null, 15, '#EDEFF5'); b.e(0, 48, 34, 28, '#7A1F2B', 8); b.p('M-18 32 H18', null, 9, '#fff');
    } else {
      b.p('M-64 -66 Q-38 -44 -12 -66 M64 -66 Q38 -44 12 -66', null, 9);
      const e = stir ? 'M-74 -112 L-14 -100 M74 -100 L14 -112' : 'M-72 -100 H-14 M72 -100 H14'; b.p(e, null, 26); b.p(e, null, 14, '#EDEFF5');
      b.e(0, 46, 15 + br, 11 + br, '#7A1F2B', 6);
      if (!stir) { b.c(22, -8 + br, 16 + Math.sin(k.t * 2.4) * 11, '#BFE6FF99', 4); for (let i = 0; i < 3; i++) { const u = (k.t * 0.5 + i / 3) % 1; ctx.globalAlpha = 1 - u; k.title('Z', 110 + u * 90, -120 - u * 130, 50 + u * 50, '#8FD3FF'); ctx.globalAlpha = 1; } }
    }
    b.c(0, -22, 22, '#FF8F7A', 7); k.circ(-7, -29, 5, '#fff');
  });
  k.table = (x, y, s) => k.at(x, y, s, 0, () => {
    b.p('M-130 0 V170 M130 0 V170', null, 30); b.p('M-130 0 V170 M130 0 V170', null, 18, '#A5632A'); b.p('M-185 -10 H185 V34 L160 60 L130 34 L100 60 L70 34 L40 60 L10 34 L-20 60 L-50 34 L-80 60 L-110 34 L-140 60 L-185 24Z', '#fff', 8); b.p('M-170 20 H170', null, 5, '#FF3B4E');
    b.p('M-104 -90 H104 Q94 -12 0 -12 Q-94 -12 -104 -90Z', '#CFE9FF', 8); b.p('M-98 -90 Q0 -200 98 -90Z', '#FFF3D1', 8);
    for (const [a, q, c] of [[-46, -112, '#FF8A3D'], [4, -134, '#5FAE2E'], [42, -112, '#FF8A3D'], [-14, -108, '#FF9FB5'], [-68, -100, '#5FAE2E'], [24, -102, '#FF9FB5'], [62, -100, '#5FAE2E']]) b.r(a, q, 17, 15, 4, c, 4);
    b.p('M130 -14 V-70 Q130 -86 136 -96 V-128 H150 V-96 Q156 -86 156 -70 V-14Z', '#177245', 6); b.r(131, -62, 25, 26, 2, '#FFC83D', 4);
    k.at(-150, -34, 0.24, 0, () => k.mandarin(0, 0, 100, { calm: 1 }));
  });
  k.flame = (x, y, w, h, i = 0) => { const f = h * (0.8 + 0.25 * Math.sin(k.t * 9 + i * 1.7)); for (const [q, c, l] of [[1, '#FF3B2E', 7], [0.66, '#FF9F1C', 0], [0.34, '#FFE27A', 0]]) b.p(`M${(x - w * q / 2).toFixed(0)} ${y} Q${(x - w * q * 0.62).toFixed(0)} ${(y - f * q * 0.55).toFixed(0)} ${(x + Math.sin(k.t * 7 + i) * 8).toFixed(0)} ${(y - f * q).toFixed(0)} Q${(x + w * q * 0.62).toFixed(0)} ${(y - f * q * 0.45).toFixed(0)} ${(x + w * q / 2).toFixed(0)} ${y}Z`, c, l); };
  k.goose = (x, y, s, fire = 1) => k.at(x, y, s, 0, () => {
    k.glow(0, -40, 320, '#FF7A1C', Math.min(0.9, 0.3 + fire * 0.3));
    for (let i = 0; i < 5; i++) k.flame(-116 + i * 58, 40, 92, 90 + 80 * fire, i);
    b.e(0, 92, 190, 26, '#CFE9FF', 8); const g = ctx.createLinearGradient(0, -30, 0, 90); g.addColorStop(0, '#E9A24A'); g.addColorStop(1, '#9C5416'); b.e(0, 34, 132, 60, g, 9);
    b.p('M-90 12 Q-150 -40 -132 -86', null, 42); b.p('M-90 12 Q-150 -40 -132 -86', null, 26, '#D98A3D'); b.c(-130, -98, 33, '#D98A3D', 8); b.p('M-158 -108 L-204 -92 L-156 -82Z', '#FFC83D', 6);
    b.p('M-146 -110 L-128 -94 M-128 -110 L-146 -94', null, 7); b.p('M98 44 L168 18 M98 62 L166 68', null, 26); b.p('M98 44 L168 18 M98 62 L166 68', null, 14, '#F6E7CB'); b.p('M-60 10 Q-20 -10 30 4', null, 8, '#FFE0A6');
  });
  k.livegoose = (x, y, s, o = {}) => k.at(x, y - Math.abs(o.bob ?? 0), s, o.rot ?? 0, () => {
    b.p('M-8 -4 V22 M16 -4 V22', null, 12); b.p('M-8 -4 V22 M16 -4 V22 M-8 22 H8 M16 22 H32', null, 6, '#FF9F1C');
    b.p('M-90 -60 Q-70 0 0 2 Q70 2 74 -60 L62 -150 Q60 -200 96 -198 Q130 -192 122 -160 L112 -150 Q110 -100 104 -60 Q96 30 0 22 Q-80 14 -90 -60Z', '#fff', 8);
    b.p('M118 -178 L168 -166 L116 -156Z', '#FF9F1C', 7); k.circ(100, -176, 7, INK); b.p('M86 -194 L112 -184', null, 7); b.p('M-58 -50 Q-10 -18 40 -56 Q10 -76 -58 -50Z', '#E3E9F5', 6);
    if (o.hat) { b.p('M64 -196 Q90 -262 130 -200Z', '#8A5A2B', 7); b.p('M46 -192 Q90 -216 146 -194', null, 16); b.p('M46 -192 Q90 -216 146 -194', null, 8, '#8A5A2B'); }
    if (o.lens) { b.p('M150 -96 L112 -60', null, 18); b.p('M150 -96 L112 -60', null, 9, '#8A5A2B'); b.c(178, -124, 38, '#BFE6FF99', 11); b.p('M160 -140 Q172 -152 188 -148', null, 7, '#fff'); }
    if (o.knife) { b.p('M112 -160 L178 -176 L186 -160 L118 -148Z', '#E8EEF8', 6); b.r(96, -166, 28, 18, 5, '#5C3520', 5); }
  });
  k.cat = (x, y, s, o = {}) => k.at(x, y, s, 0, () => {
    const c = '#6D6A85', w = Math.sin(k.t * 3) * 16, tl = `M60 -6 Q140 -20 118 ${(-90 + w).toFixed(0)}`; b.p(tl, null, 30); b.p(tl, null, 18, c);
    if (o.run) { const q = Math.sin(k.t * 22) * 18; b.p(`M-40 0 l${-q} 30 M-10 4 l${q} 28 M40 0 l${-q} 30 M60 -6 l${q} 34`, null, 20); b.p(`M-40 0 l${-q} 30 M-10 4 l${q} 28 M40 0 l${-q} 30 M60 -6 l${q} 34`, null, 10, c); }
    b.e(0, -30, 80, 48, c, 8); b.p('M-40 -60 V-10 M-14 -72 V-20 M14 -74 V-26', null, 8, '#4E4B66');
    b.p('M-112 -128 L-104 -66 Q-66 -20 -26 -66 L-18 -128 L-46 -106 H-84Z', c, 8); b.c(-84, -82, 13, '#D6F55A', 5); b.c(-46, -82, 13, '#D6F55A', 5); k.circ(-86, -82, 5, INK); k.circ(-48, -82, 5, INK); b.p('M-65 -68 l-5 -5 h10Z', '#FF9FB5', 3);
    if (o.fish !== false) { b.p('M-124 -50 Q-80 -78 -28 -50 L4 -68 V-32 L-28 -50 Q-80 -24 -124 -50Z', '#8FB4D6', 6); k.circ(-106, -52, 4, INK); b.p('M-86 -60 V-40', null, 4); }
  });
  k.penguin = (x, y, s, o = {}) => k.at(x, y - Math.abs(o.bob ?? 0), s, 0, () => {
    b.e(0, 4, 40, 9, '#0004', 0); b.p('M-16 0 H-34 M16 0 H34', null, 14); b.p('M-16 0 H-34 M16 0 H34', null, 8, '#FF9F1C');
    const up = o.up ? -60 : 10; b.p(`M-38 -60 L-66 ${-40 + up} M38 -60 L66 ${-40 + up}`, null, 20); b.p('M-44 -6 Q-58 -128 0 -130 Q58 -128 44 -6 Q0 8 -44 -6Z', '#2B2E4A', 7); b.p('M-28 -8 Q-38 -70 -18 -84 Q0 -76 18 -84 Q38 -70 28 -8 Q0 2 -28 -8Z', '#fff', 0);
    b.c(-13, -98, 9, '#fff', 4); b.c(13, -98, 9, '#fff', 4); k.circ(-11, -97, 4, INK); k.circ(11, -97, 4, INK); b.p('M-9 -88 H9 L0 -74Z', '#FF9F1C', 4); if (o.scarf) b.p('M-40 -68 Q0 -50 40 -68', null, 13, o.scarf);
    if (o.sign) { b.p('M62 -80 V-190', null, 9); b.p('M62 -80 V-190', null, 4, '#B77A45'); b.r(-8, -254, 140, 70, 8, '#fff', 6); k.text(o.sign, 62, -219, 32, '#FF3B4E', { align: 'center', middle: 1, dela: 1, w: 124 }); }
  });
  k.crown = (x, y, s) => k.at(x, y, s, 0, () => { b.p('M-60 0 L-76 -80 L-30 -42 L0 -98 L30 -42 L76 -80 L60 0Z', '#FFC83D', 9); b.p('M-56 -14 H56', null, 7, '#E88D00'); for (const [a, q, c] of [[-76, -82, '#FF3B4E'], [0, -100, '#58B7FF'], [76, -82, '#3DDC97']]) b.c(a, q, 13, c, 6); });
  k.phone = (x, y, s, c, fn) => k.at(x, y, s, 0, () => { b.r(-100, -180, 200, 360, 30, INK, 0); b.r(-86, -156, 172, 312, 14, c, 0); fn?.(); });
  k.fist = (x, y, s, r = 0) => k.at(x, y, s, r, () => { b.p('M-16 -90 Q0 -108 16 -90 V-10 Q46 -22 54 6 Q62 60 40 96 V170 H-36 V96 Q-66 60 -52 20 Q-40 2 -16 14Z', '#FFD0B0', 9); b.p('M-10 -88 Q0 -98 10 -88', null, 5, '#F0A080'); });
  k.taxi = (x, y, s) => k.at(x, y + Math.abs(Math.sin(k.t * 14)) * 3, s, 0, () => { b.p('M-90 0 V-36 Q-88 -46 -64 -48 L-40 -86 H40 L66 -48 Q92 -44 92 -30 V0Z', '#FFC83D', 7); b.p('M-46 -48 L-28 -76 H-4 V-48Z M6 -76 H32 L50 -48 H6Z', '#CFE9FF', 5); for (let i = 0; i < 8; i++) k.rect(-80 + i * 20, i % 2 ? -36 : -28, 10, 8, 0, INK); b.r(-18, -104, 40, 18, 4, '#fff', 5); for (const q of [-52, 52]) { b.c(q, 0, 20, '#2B2E4A', 6); k.circ(q, 0, 7, '#C8D4E2'); } });
  return k;
}
