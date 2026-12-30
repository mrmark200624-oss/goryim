import { strokes, face } from '../draw.js';

const at = (cv, e) => {
  const r = cv.getBoundingClientRect();
  const q = (v) => Math.max(0, Math.min(1000, Math.round(v * 1000)));
  return [q((e.clientX - r.left) / r.width), q((e.clientY - r.top) / r.height)];
};

function track(cv, { can = () => true, start, move, end }) {
  let id = null;
  cv.addEventListener('pointerdown', (e) => { if (id !== null || !can()) return; e.preventDefault(); id = e.pointerId; try { cv.setPointerCapture(id); } catch { /* не страшно */ } start(at(cv, e)); });
  cv.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const many = e.getCoalescedEvents?.() ?? []; for (const c of many.length ? many : [e]) move(at(cv, c)); });
  const up = (e) => { if (e.pointerId === id) { id = null; end(); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
}
const far = (p, q) => Math.hypot(p.at(-2) - q[0], p.at(-1) - q[1]) >= 12;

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

// Лист самозванца: чужие линии и ровно одна своя.
export function paper(old, colorOf, onStroke) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 800; cv.className = 'paper'; cv.setAttribute('aria-label', 'Проведи одну линию');
  let mine = null, sent = 0, done = false;
  const redraw = () => { const c = cv.getContext('2d'); c.clearRect(0, 0, 800, 800); strokes(c, old, 0, 0, 800, 9, (s) => colorOf(s.by)); if (mine) strokes(c, [mine], 0, 0, 800, 11, () => colorOf(null)); };
  track(cv, {
    can: () => !done,
    start: (q) => { mine = { p: q }; redraw(); },
    move: (q) => { if (done || mine.p.length >= 300 || !far(mine.p, q)) return; mine.p.push(...q); redraw(); if (Date.now() - sent > 90) { sent = Date.now(); onStroke(mine.p, false); } },
    end: () => { if (done) return; if (mine.p.length < 6) { mine = null; redraw(); return; } done = true; onStroke(mine.p, true); },
  });
  redraw();
  return cv;
}
