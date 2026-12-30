// Стенд снимает телевизор в каждой фазе: window.shots — список [подпись, картинка].
export function watch(tvw) {
  const out = (window.shots = []), seen = {}; let frames = 0, slow = 0, last = 0;
  setInterval(() => {
    const w = tvw(), a = w?.__app; if (!a) return;
    const key = a.phase === 'game' ? `${a.game.id}:${a.game.phase}` : a.phase + (a.match?.idx ?? '');
    if (seen[key] && a.phase === 'game' && seen[key].n > 1) { seen[key].left--; if (seen[key].left > 0) return; }
    const s = (seen[key] ??= { n: 0, t: Date.now() }); if (Date.now() - s.t < (s.n ? 6000 : a.phase === 'game' ? 1200 : 4600) || s.n > 2) return;
    s.n++; s.t = Date.now();
    const cv = w.document.getElementById('cv'), c = document.createElement('canvas'); c.width = 640; c.height = 360; c.getContext('2d').drawImage(cv, 0, 0, 640, 360); out.push([key, c]);
  }, 300);
  window.sheet = (from = 0, n = 9) => { document.getElementById('sheet')?.remove(); const d = document.createElement('div'); d.id = 'sheet'; d.style = 'position:fixed;inset:0;background:#222;z-index:9;display:grid;grid-template-columns:repeat(3,1fr);gap:4px;align-content:start;color:#fff;font:14px sans-serif'; for (const [t, c] of out.slice(from, from + n)) { const b = document.createElement('div'); c.style.width = '100%'; b.append(t, c); d.append(b); } document.body.append(d); return out.length + ' ' + out.map((x) => x[0]).join(' '); };
}
