import { steer, iceBot, hordeBot } from './brain.js';
const TALK = { mon: ['Тёща из Сызрани', 'Утро 1 января'], food: ['Холодец', 'Шпрота'] };
// Боты играют за телефоны стенда через настоящие кнопки. Запуск: table.html?bots=1
const NAMES = ['Саня', 'Ленка Гроза Льда', 'Дима', 'Оля', 'Холодец', 'Гусь'];
const ev = (w, el, type, x, y) => el.dispatchEvent(new w.PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, clientX: x, clientY: y, isPrimary: true }));
const mid = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
const press = (w, el) => { if (!el) return; const [x, y] = mid(el); ev(w, el, 'pointerdown', x, y); ev(w, el, 'pointerup', x, y); };
const line = (w, cv, pts) => { const r = cv.getBoundingClientRect(), q = ([a, b]) => [r.left + a * r.width, r.top + b * r.height]; ev(w, cv, 'pointerdown', ...q(pts[0])); for (const p of pts.slice(1)) ev(w, cv, 'pointermove', ...q(p)); ev(w, cv, 'pointerup', ...q(pts.at(-1))); };
const arc = (cx, cy, r, a, b, n = 14) => Array.from({ length: n }, (_, i) => { const t = a + ((b - a) * i) / (n - 1); return [cx + Math.cos(t) * r, cy + Math.sin(t) * r * (cy === 0.42 || cy === 0.6 ? 1 : 1.5)]; });
// Что боты умеют рисовать: слово → линии [цвет, точки].
export const TPL = {
  'ёлка': [[3, [[0.5, 0.12], [0.38, 0.36], [0.62, 0.36], [0.5, 0.12]]], [3, [[0.5, 0.3], [0.33, 0.6], [0.67, 0.6], [0.5, 0.3]]], [3, [[0.5, 0.5], [0.28, 0.84], [0.72, 0.84], [0.5, 0.5]]], [4, [[0.47, 0.84], [0.47, 0.95], [0.53, 0.95], [0.53, 0.84]]], [1, arc(0.46, 0.52, 0.015, 0, 6.3)], [1, arc(0.56, 0.72, 0.015, 0, 6.3)]],
  'снеговик': [[2, arc(0.5, 0.76, 0.14, 0, 6.3)], [2, arc(0.5, 0.48, 0.1, 0, 6.3)], [2, arc(0.5, 0.26, 0.07, 0, 6.3)], [0, arc(0.48, 0.24, 0.006, 0, 6.3)], [0, arc(0.525, 0.24, 0.006, 0, 6.3)], [1, [[0.5, 0.27], [0.6, 0.3], [0.5, 0.31]]], [4, [[0.41, 0.46], [0.28, 0.34]]], [4, [[0.59, 0.46], [0.72, 0.34]]]],
  'рыба': [[2, arc(0.45, 0.5, 0.2, 0.35, 5.93, 24)], [2, [[0.63, 0.57], [0.8, 0.34], [0.8, 0.68], [0.63, 0.43]]], [0, arc(0.34, 0.45, 0.012, 0, 6.3)], [2, arc(0.45, 0.5, 0.08, -1, 1)]],
  'дом': [[4, [[0.3, 0.88], [0.3, 0.45], [0.7, 0.45], [0.7, 0.88], [0.3, 0.88]]], [1, [[0.26, 0.45], [0.5, 0.16], [0.74, 0.45]]], [2, [[0.37, 0.55], [0.47, 0.55], [0.47, 0.68], [0.37, 0.68], [0.37, 0.55]]], [0, [[0.55, 0.88], [0.55, 0.62], [0.64, 0.62], [0.64, 0.88]]]],
  'солнце': [[1, arc(0.5, 0.5, 0.12, 0, 6.3)], ...Array.from({ length: 8 }, (_, i) => { const a = i * 0.785; return [1, [[0.5 + Math.cos(a) * 0.15, 0.5 + Math.sin(a) * 0.22], [0.5 + Math.cos(a) * 0.23, 0.5 + Math.sin(a) * 0.36]]]; })],
  'кот': [[0, arc(0.5, 0.52, 0.16, 0, 6.3)], [0, [[0.37, 0.4], [0.36, 0.14], [0.46, 0.3]]], [0, [[0.54, 0.3], [0.64, 0.14], [0.63, 0.4]]], [3, arc(0.44, 0.48, 0.015, 0, 6.3)], [3, arc(0.56, 0.48, 0.015, 0, 6.3)], [1, [[0.48, 0.57], [0.52, 0.57], [0.5, 0.6], [0.48, 0.57]]], [0, [[0.4, 0.6], [0.24, 0.56]]], [0, [[0.4, 0.64], [0.24, 0.68]]], [0, [[0.6, 0.6], [0.76, 0.56]]], [0, [[0.6, 0.64], [0.76, 0.68]]]],
};
export const muted = new Set();

export function bot(frame, i, tvw, soft = false) { // soft — боты послабее, чтобы человек мог выиграть
  let hold = false;
  setInterval(() => {
    if (muted.has(i)) return;
    const w = frame.contentWindow, d = w?.document, app = tvw()?.__app;
    if (!d?.body || !app) return;
    const $ = (s) => d.querySelector(s), all = (s) => [...d.querySelectorAll(s)], rnd = Math.random, g = app.game;
    const next = $('.next'), pid = app.players.findLast((p) => p.name === NAMES[i])?.id;
    if (g?.coop && pid && g.phase !== 'write') { // в общих играх боты думают сами, их телефоны только показывают
      if (g.pick?.who === pid && g.phase === 'pick') { if (rnd() < 0.04) press(w, all('.three3 .btn')[Math.floor(rnd() * 3)]); return; }
      if (!w.mind) { w.mind = 1; setInterval(() => { const a = tvw()?.__app, q = a?.game; if (!q?.coop || a.paused || muted.has(i)) return; if (q.id === 'run') steer(q, pid); else if (q.id === 'ice') iceBot(q, pid, soft ? 0.5 : 0.8); else hordeBot(q, pid, soft ? 0.4 : 0.7); }, 25); } return;
    }
    if (next) { // мастер: ник, случайный наряд, шутки
      if (next.dataset.done) return; next.dataset.done = 1;
      const sk = $('.sketch'); if (sk) { line(w, sk, arc(0.5, 0.5, 0.36, 0, 6.3, 26)); press(w, all('.ink')[1 + (i % 4)]); all('.ink')[1 + (i % 4)].click(); line(w, sk, arc(0.36, 0.4, 0.07, 0, 6.3)); line(w, sk, arc(0.64, 0.4, 0.1, 0, 6.3)); line(w, sk, arc(0.5, 0.62, 0.2, 0.3, 2.8)); }
      const f = $('.face'), n = $('.dice') && $('.row input');
      if (f) { line(w, f, arc(0.33, 0.42, 0.07, 0, 6.3)); line(w, f, arc(0.67, 0.42, 0.11, 0, 6.3)); line(w, f, arc(0.5, 0.6, 0.2, 0.3, 2.8)); }
      else if ($('.rnd')) { n.value = NAMES[i]; n.dispatchEvent(new w.Event('input')); $('.rnd').click(); if (i === 0 && !w.drew) { w.drew = 1; setTimeout(() => { all('.tab')[1].click(); all('.thing')[0].click(); }, 500); return; } }
      else $('.dice').click();
      setTimeout(() => next.isConnected && next.click(), 900); return;
    }
    if ($('.gotit')) { if (rnd() < 0.05) press(w, $('.gotit')); return; }
    if (rnd() < 0.006 && $('.board')) { press(w, all('.board .btn')[Math.floor(rnd() * 10)]); return; }
    if ($('.arena')) { if (rnd() < 0.034) w.__pose?.(rnd() < (soft ? 0.25 : 0.1) ? 0 : rnd() < 0.5 ? 1 : 2); if (!$('.mogs.off') && rnd() < (soft ? 0.02 : 0.05)) { const l = all('.mog'); press(w, l[Math.floor(rnd() * l.length)]); } return; }
    const rail = $('.rail');
    if (rail && g?.items) { const f = g.f[app.players.findLast((p) => p.name === NAMES[i])?.id]; if (!f || rnd() < (soft ? 0.7 : 0.3)) return; const l = g.items.filter((q) => q.y > 0.1 && q.y < 0.8), bad = l.find((q) => (q.k === 'pipe' || q.k === 'sock') && Math.abs(q.x - f.x) < 0.08 && q.y > 0.5), good = l.filter((q) => q.k !== 'pipe' && q.k !== 'sock').sort((a, b) => Math.abs(a.x - f.x) / 1.2 - a.y - Math.abs(b.x - f.x) / 1.2 + b.y)[i % 2], x = bad ? bad.x + (bad.x > 0.5 ? -0.2 : 0.2) : good?.x ?? rnd(), q = rail.getBoundingClientRect(); const X = q.left + (0.06 + 0.88 * x) * q.width, Y = q.top + q.height / 2; ev(w, rail, 'pointerdown', X, Y); ev(w, rail, 'pointerup', X, Y); return; }
    const words = all('.word'); if (words.length) { if (rnd() < 0.05) press(w, words.find((x) => TPL[x.textContent]) ?? words[0]); return; }
    if ($('.mash')) { if (!soft || rnd() < 0.55) press(w, $('.mash')); return; }
    const h = $('.hold');
    if (h) { const want = g?.phase === 'awake' ? (hold && rnd() < 0.75) : g?.phase === 'sleep' || g?.phase === 'stir'; if (want !== hold && rnd() < 0.5) { hold = want; ev(w, h, want ? 'pointerdown' : 'pointerup', ...mid(h)); } return; }
    hold = false;
    const joy = $('.joy');
    if (joy && g?.f) {
      const f = g.f[app.players.findLast((p) => p.name === NAMES[i])?.id]; if (!f) return;
      const [x, y] = mid(joy), r = Math.hypot(f.x, f.y), t = rnd() * 6.3;
      if (rnd() < 0.3) { ev(w, joy, 'pointerup', x, y); ev(w, joy, 'pointerdown', x, y); }
      ev(w, joy, 'pointermove', x + (r > g.R * 0.6 ? -f.x / r : Math.cos(t)) * 50, y + (r > g.R * 0.6 ? -f.y / r : Math.sin(t)) * 50);
      if (rnd() < 0.3) press(w, $(rnd() < 0.5 ? '.act.ball' : '.act:not(.ball)')); return;
    }
    const pap = $('.paper');
    if (pap) { // бот рисует заготовку по линии, незнакомое слово — каляками
      const todo = (pap.todo ??= [...(TPL[g?.word] ?? Array.from({ length: 5 }, () => [1 + Math.floor(rnd() * 4), arc(0.3 + rnd() * 0.4, 0.3 + rnd() * 0.4, 0.1 + rnd() * 0.15, rnd() * 6, 7 + rnd() * 3, 20)]))]);
      if (todo.length && rnd() < 0.09) { const [c, pts] = todo.shift(); const ink = all('.ink')[c]; ev(w, ink, 'pointerdown', ...mid(ink)); line(w, pap, pts); } return;
    }
    if ($('.keys')) { const l = all('.keys .btn'); if (!$('.keys.frozen') && rnd() < (soft ? 0.012 : 0.03)) press(w, rnd() < 0.45 ? l.find((x) => x.textContent === g?.word) : l[Math.floor(rnd() * l.length)]); return; }
    const who = all('.who'); if (who.length && rnd() < (g?.id === 'bomb' ? 0.08 : 0.04)) { press(w, who[Math.floor(rnd() * who.length)]); return; }
  }, 100);
}
