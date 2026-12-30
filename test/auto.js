// Автоигрок для своего телефона: проходит задания ауры настоящими касаниями, считает, что зачлось. Запуск из консоли solo.html.
export function auto(frame) {
  const w = frame.contentWindow, d = w.document, log = {}, turned = () => w.innerHeight > w.innerWidth;
  const ev = (el, type, x, y) => el.dispatchEvent(new w.PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 5, clientX: x, clientY: y, pointerType: 'touch', isPrimary: true }));
  const mid = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  let busy = false, seen = null, t0 = 0;
  setInterval(() => {
    const a = d.querySelector('.arena'), ask = a?.querySelector('.ask')?.textContent; if (!a) return;
    const v = a.querySelector('.verdict'); if (v) { if (!v.done) { v.done = 1; (log[ask] ??= []).push(v.textContent); } busy = false; seen = null; return; }
    if (seen !== a.children[1]) { seen = a.children[1]; t0 = Date.now(); busy = false; } if (busy || Date.now() - t0 < 500) return; busy = true;
    const [x, y] = mid(a);
    if (ask === 'Жми в зелёном') { const cv = a.querySelector('canvas'), c = cv.getContext('2d'); const f = () => { if (!cv.isConnected || a.querySelector('.verdict')) return; const m = c.getImageData(cv.width / 2, 34, 1, 1).data; if (m[0] > 240 && m[1] > 240 && m[2] > 240) ev(a, 'pointerdown', x, y); else w.requestAnimationFrame(f); }; f(); }
    if (ask === 'Смахни туда') { // наконечник там, где стрелка шире всего
      const cv = a.querySelector('canvas'), W = cv.width, H = cv.height, px = cv.getContext('2d').getImageData(0, 0, W, H).data, col = Array(W).fill(0), row = Array(H).fill(0);
      for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) if (px[(yy * W + xx) * 4 + 3] > 128) { col[xx]++; row[yy]++; }
      const at = (l) => { const f = l.findIndex((q) => q), e = l.findLastIndex((q) => q); return [e - f, Math.sign(l.indexOf(Math.max(...l)) - (f + e) / 2)]; }, [w1, s1] = at(col), [h1, s2] = at(row);
      let v2 = w1 > h1 ? [s1 * 90, 0] : [0, s2 * 90]; if (turned()) v2 = [-v2[1], v2[0]];
      ev(a, 'pointerdown', x, y); ev(a, 'pointermove', x + v2[0], y + v2[1]); ev(a, 'pointerup', x + v2[0], y + v2[1]);
    }
    if (ask?.startsWith('Держи')) { ev(a, 'pointerdown', x, y); setTimeout(() => ev(a, 'pointerup', x, y), 1420); }
    if (ask === 'Повтори позу') { const sum = (cv) => { const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d'); g.drawImage(cv, 0, 0, 24, 24); return g.getImageData(0, 0, 24, 24).data; }, m = sum(a.querySelector('.model canvas')), l = [...a.querySelectorAll('.three button')], dist = (b) => { const s = sum(b.querySelector('canvas')); let q = 0; for (let i = 0; i < s.length; i++) q += Math.abs(s[i] - m[i]); return q; }; const b = l.sort((p, q) => dist(p) - dist(q))[0]; ev(b, 'pointerdown', ...mid(b)); }
    if (ask === 'Собери ауру') [...a.querySelectorAll('.orb')].forEach((o, i) => setTimeout(() => ev(o, 'pointerdown', ...mid(o)), i * 150));
  }, 60);
  return log;
}
