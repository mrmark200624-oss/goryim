// Боты играют за телефоны стенда через настоящие кнопки. Запуск: table.html?bots=1
const NAMES = ['Саня', 'Ленка Гроза Льда', 'Дима', 'Оля', 'Холодец', 'Гусь'];
const ev = (w, el, type, x, y) => el.dispatchEvent(new w.PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, clientX: x, clientY: y, isPrimary: true }));
const mid = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
const press = (w, el) => { if (!el) return; const [x, y] = mid(el); ev(w, el, 'pointerdown', x, y); ev(w, el, 'pointerup', x, y); };
const line = (w, cv, pts) => { const r = cv.getBoundingClientRect(), q = ([a, b]) => [r.left + a * r.width, r.top + b * r.height]; ev(w, cv, 'pointerdown', ...q(pts[0])); for (const p of pts.slice(1)) ev(w, cv, 'pointermove', ...q(p)); ev(w, cv, 'pointerup', ...q(pts.at(-1))); };
const arc = (cx, cy, r, a, b, n = 14) => Array.from({ length: n }, (_, i) => { const t = a + ((b - a) * i) / (n - 1); return [cx + Math.cos(t) * r, cy + Math.sin(t) * r]; });
export const muted = new Set();

export function bot(frame, i, tvw, soft = false) { // soft — боты послабее, чтобы человек мог выиграть
  let hold = false;
  setInterval(() => {
    if (muted.has(i)) return;
    const w = frame.contentWindow, d = w?.document, app = tvw()?.__app;
    if (!d?.body || !app) return;
    const $ = (s) => d.querySelector(s), all = (s) => [...d.querySelectorAll(s)], rnd = Math.random, g = app.game;
    const next = $('.next');
    if (next) { // мастер: ник, случайный наряд, шутки
      if (next.dataset.done) return; next.dataset.done = 1;
      const f = $('.face'), n = $('.wiz input');
      if (f) { line(w, f, arc(0.33, 0.42, 0.07, 0, 6.3)); line(w, f, arc(0.67, 0.42, 0.11, 0, 6.3)); line(w, f, arc(0.5, 0.6, 0.2, 0.3, 2.8)); }
      else if ($('.rnd')) { n.value = NAMES[i]; n.dispatchEvent(new w.Event('input')); $('.rnd').click(); if (i === 0 && !w.drew) { w.drew = 1; setTimeout(() => { all('.tab')[1].click(); all('.thing')[0].click(); }, 500); return; } }
      else $('.dice').click();
      setTimeout(() => next.isConnected && next.click(), 900); return;
    }
    if (rnd() < 0.006 && $('.board')) { press(w, all('.board .btn')[Math.floor(rnd() * 6)]); return; }
    const met = $('.meter');
    if (met) { if (Math.abs(met.dataset.pos - 0.5) < 0.16 && rnd() < (soft ? 0.25 : 0.55) || rnd() < 0.02) press(w, $('.pose')); if (!$('.mogs.off') && rnd() < 0.05) { const l = all('.mog'); press(w, l[Math.floor(rnd() * l.length)]); } return; }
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
    if (pap) { if (rnd() < 0.06) line(w, pap, arc(0.25 + rnd() * 0.5, 0.25 + rnd() * 0.5, 0.1 + rnd() * 0.15, rnd() * 6, 7 + rnd() * 3, 20)); return; }
    if ($('.keys') && g?.order) { const want = g.players.map((p) => g.order[p]?.text), b = all('.keys .btn').find((x) => want.includes(x.textContent)); if (b && rnd() < 0.07) press(w, b); else if (rnd() < 0.004) press(w, $('.keys .btn')); return; }
    const who = all('.who'); if (who.length && rnd() < (g?.id === 'bomb' ? 0.08 : 0.04)) { press(w, who[Math.floor(rnd() * who.length)]); return; }
    if (g?.phase === 'guess' && rnd() < 0.03) press(w, all('.list .btn')[Math.floor(rnd() * 6)]);
  }, 100);
}
