import { strokes, face } from '../draw.js';

// Телефон держат боком. Если экран всё равно вертикальный (поворот заблокирован),
// страница сама лежит на боку, и касания пересчитываются.
export const turned = () => matchMedia('(orientation:portrait)').matches;
export const flat = (e) => (turned() ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY]);
export const inside = (el, e) => { const r = el.getBoundingClientRect(); return turned() ? [(e.clientY - r.top) / r.height, (r.right - e.clientX) / r.width] : [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
const at = (cv, e) => inside(cv, e).map((v) => Math.max(0, Math.min(1000, Math.round(v * 1000))));

function track(cv, { can = () => true, start, move, end }) {
  let id = null;
  cv.addEventListener('pointerdown', (e) => { if (id !== null || !can()) return; e.preventDefault(); id = e.pointerId; try { cv.setPointerCapture(id); } catch { /* не страшно */ } start(at(cv, e)); });
  cv.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const many = e.getCoalescedEvents?.() ?? []; for (const c of many.length ? many : [e]) move(at(cv, c)); });
  const up = (e) => { if (e.pointerId === id) { id = null; end(); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
}
const far = (p, q) => Math.hypot(p.at(-2) - q[0], p.at(-1) - q[1]) >= 8;

export function faceEditor(initial) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 600; cv.className = 'face'; cv.setAttribute('aria-label', 'Рисуй лицо пальцем');
  let list = structuredClone(initial ?? []), ink = 0;
  const redraw = () => { const c = cv.getContext('2d'); c.clearRect(0, 0, 600, 600); face(c, list.length ? list : [{ c: 5, p: [-90, -90] }], 0, 0, 600); };
  track(cv, {
    can: () => list.length < 40 && list.reduce((n, s) => n + s.p.length, 0) < 2800,
    start: (q) => { list.push({ c: ink, p: q }); redraw(); },
    move: (q) => { const s = list.at(-1); if (s && s.p.length < 400 && far(s.p, q)) { s.p.push(...q); redraw(); } },
    end: () => {},
  });
  redraw();
  return { el: cv, get: () => list, ink: (i) => { ink = i; }, undo: () => { list.pop(); redraw(); }, set: (l) => { list = l; redraw(); } };
}

// Лист художника 3:2. Линии уходят на телевизор, пока палец ещё ведёт.
export function paper(send) {
  const cv = document.createElement('canvas');
  cv.width = 900; cv.height = 600; cv.className = 'paper'; cv.setAttribute('aria-label', 'Рисуй пальцем');
  let list = [], live = null, ink = 0, sent = 0;
  const redraw = () => { const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 900, 600); strokes(c, live ? [...list, live] : list, 0, 0, 900, 11, null, 600); };
  const put = (end) => send({ t: 'stroke', n: list.length, c: live.c, p: live.p, end });
  track(cv, {
    can: () => list.length < 90,
    start: (q) => { live = { c: ink, p: q }; redraw(); put(false); },
    move: (q) => { if (!live || !far(live.p, q)) return; if (live.p.length >= 560) { put(true); list.push(live); live = { c: ink, p: [...live.p.slice(-2)] }; } live.p.push(...q); redraw(); if (Date.now() - sent > 80) { sent = Date.now(); put(false); } },
    end: () => { if (!live) return; put(true); list.push(live); live = null; },
  });
  redraw();
  return { el: cv, ink: (i) => { ink = i; }, undo: () => { list.pop(); redraw(); send({ t: 'undo' }); }, clear: () => { list = []; redraw(); send({ t: 'clear' }); } };
}

// Квадратный листок для монстра или еды.
export function sketch() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 600; cv.className = 'sketch'; cv.setAttribute('aria-label', 'Рисуй пальцем');
  let list = [], ink = 0;
  const redraw = () => { const c = cv.getContext('2d'); c.clearRect(0, 0, 600, 600); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(0, 0, 600, 600, 60); c.fill(); if (!list.length) { c.fillStyle = '#1c123055'; c.font = '800 46px Rubik, sans-serif'; c.textAlign = 'center'; c.fillText('Рисуй тут', 300, 315); } strokes(c, list, 0, 0, 600, 20); };
  track(cv, {
    can: () => list.length < 40 && list.reduce((n, s) => n + s.p.length, 0) < 1700,
    start: (q) => { list.push({ c: ink, p: q }); redraw(); }, move: (q) => { const s = list.at(-1); if (s && s.p.length < 400 && far(s.p, q)) { s.p.push(...q); redraw(); } }, end: () => {},
  });
  redraw(); return { el: cv, get: () => list, ink: (i) => { ink = i; }, undo: () => { list.pop(); redraw(); } };
}
