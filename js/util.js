// Общие мелочи без DOM и сети.
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];
export const range = (rng, a, b) => a + rng() * (b - a);

export function shuffle(arr, rng) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Чистит текст игрока: без управляющих символов, без лишних пробелов, с пределом длины.
export function cleanText(v, max) {
  if (typeof v !== 'string') return '';
  const s = v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim();
  return [...s].slice(0, max).join('');
}

// Рисунок: массив линий {c, p:[x,y,x,y…]} в координатах 0…1000.
export function cleanStrokes(v, maxStrokes = 40, maxPoints = 1500) {
  if (!Array.isArray(v)) return [];
  const out = [];
  let left = maxPoints * 2;
  for (const s of v.slice(0, maxStrokes)) {
    if (!s || !Array.isArray(s.p)) continue;
    const p = [];
    for (const n of s.p) {
      if (left <= 0) break;
      if (!Number.isFinite(n)) continue;
      p.push(clamp(Math.round(n), 0, 1000));
      left--;
    }
    if (p.length % 2) p.pop();
    if (p.length) out.push({ c: clamp(Math.floor(Number(s.c) || 0), 0, 5), p });
  }
  return out;
}
