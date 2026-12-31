// Звуки и песни лежат файлами в audio/, откуда они — audio/CREDITS.md.
import { SAY } from './sfx.js';
// Песня играет на −23 дБ, частые звуки тише неё, события чуть громче. Криков и гудков нет нарочно.
const FX = { pop: 0.3, bubble: 0.2, done: 0.36, swish: 0.22, whoosh: 0.24, xp: 0.34, nope: 0.34, thud: 0.4, impact: 0.42, riser: 0.28, boom: 0.32, explosion: 0.32, splash: 0.26, snow: 0.3, punch: 0.3, slap: 0.26, crunch: 0.24, boing: 0.24, scratch: 0.28, badumtss: 0.34, bruh: 0.38, fart: 0.32, pipe: 0.24, snore: 0.26, yawn: 0.3, cat: 0.18 };
const PHONK = [{ id: 'aura', bpm: 120, drop: 48 }, { id: 'aura2', bpm: 100, drop: 12.4 }, { id: 'aura3', bpm: 100, drop: 0 }];
const SONGS = ['lobby', 'run', 'ice', 'horde', 'battle', 'draw', 'score', 'final', ...PHONK.map((p) => p.id)];
const url = (n) => new URL(`../audio/${n}.mp3`, import.meta.url).href;

let ac = null, out = null, on = true, want = null, cur = null, quiet = false;
const bufs = new Map(), songs = new Map(), own = [];
export function unlock() {
  if (!ac) {
    ac = new AudioContext(); out = ac.createGain(); out.gain.value = on ? 0.8 : 0; 
    const lim = new DynamicsCompressorNode(ac, { threshold: -14, knee: 8, ratio: 8, attack: 0.004, release: 0.18 }); out.connect(lim).connect(ac.destination); // сразу много звуков не орут
    for (const n of Object.keys(FX)) fetch(url(n)).then((r) => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then((b) => ac.decodeAudioData(b)).then((b) => bufs.set(n, b)).catch((e) => console.warn('звук', n, e));
    (async () => { for (const n of SONGS) await song(n); })();
    for (const o of own) decode(o);
  }
  if (ac.state === 'suspended' && !quiet) ac.resume();
  ac.onstatechange = heard; heard();
  if (want) bgm(want.id, want);
}
// Браузер молчит до первого клика по экрану: говорим об этом вслух.
let onHeard = () => {};
function heard() { onHeard(ac.state === 'running' || quiet); }
export const whenHeard = (f) => { onHeard = f; };
export function toggle() { on = !on; if (out) out.gain.value = on ? 0.8 : 0; return on; }

// ---------- Короткие звуки ----------
const busy = new Map();
function hit(buf, { vol = 1, rate = 1, at = 0, max = 9 } = {}) {
  if (!ac || ac.state !== 'running' || !buf) return;
  const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + at; s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol;
  if (buf.duration > max) g.gain.setTargetAtTime(0, t + max, 0.05); s.connect(g).connect(out); s.start(t); s.stop(t + Math.min(buf.duration, max + 0.3) / Math.min(1, rate) + 0.05);
}
export function fx(n, o = {}) { // один и тот же звук не чаще шести раз в секунду
  const now = performance.now(); if (!o.at && now - (busy.get(n) ?? -999) < 160) return; if (!o.at) busy.set(n, now); hit(bufs.get(n), { ...o, vol: (FX[n] ?? 1) * (o.vol ?? 1) });
}
// Свои мемные звуки компании: файлы остаются в браузере телевизора.
const decode = (o) => ac.decodeAudioData(o.data.slice(0)).then((b) => { const d = b.getChannelData(0); let m = 0.05; for (let i = 0; i < d.length; i += 4) m = Math.max(m, Math.abs(d[i])); o.vol = 0.7 / m; o.buf = b; });
export async function setOwn(list) { own.length = 0; own.push(...list); if (ac) await Promise.all(own.map((o) => decode(o).catch((e) => console.warn('свой звук', o.name, e)))); }
export const canPlay = (n) => Object.hasOwn(SAY, n) || !!own[Number(/^own:(\d)$/.exec(n)?.[1] ?? -1)];
export const labelOf = (n) => SAY[n] ?? own[Number(n.slice(4))]?.name ?? '';
export const sfx = (n) => { if (Object.hasOwn(SAY, n)) return fx(n, { max: 3 }); const o = own[Number(n.slice(4))]; if (o?.buf) hit(o.buf, { vol: o.vol, max: 5 }); };

// ---------- Песни ----------
function song(id) {
  if (!songs.has(id)) songs.set(id, fetch(url('song-' + id)).then((r) => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(make).catch((e) => { songs.delete(id); console.warn('песня', id, e); return null; }));
  return songs.get(id);
}
function make(blob) { const el = new Audio(URL.createObjectURL(blob)), g = ac.createGain(); el.loop = true; g.gain.value = 0; ac.createMediaElementSource(el).connect(g).connect(out); return { el, g }; }
const level = (v, sec = 0.15) => { if (!cur) return; const n = ac.currentTime; cur.g.gain.cancelScheduledValues(n); cur.g.gain.setTargetAtTime(v, n, sec); };
// Включить песню; та же самая просто продолжается.
export async function bgm(id, { vol = 0.5, rate = 1, restart = false } = {}) {
  want = { id, vol, rate, restart }; if (!ac) return;
  const s = id === 'aura' && track ? track : await song(id === 'aura' ? phonk().id : id); if (want?.id !== id || !s) return;
  if (cur !== s) { fade(cur); cur = s; s.el.currentTime = 0; } else if (restart) s.el.currentTime = 0;
  want.restart = false; s.el.playbackRate = rate; if (!quiet) s.el.play().catch(() => {}); level(vol);
}
function fade(s) { if (!s) return; s.g.gain.cancelScheduledValues(ac.currentTime); s.g.gain.setTargetAtTime(0, ac.currentTime, 0.12); setTimeout(() => { if (cur !== s) s.el.pause(); }, 600); }
export const stopMusic = () => { want = null; const s = cur; cur = null; fade(s); };
export const mute = (q) => level(q ? 0 : want?.vol ?? 0.5, 0.02); // дед проснулся: музыка обрывается
export const hush = (q) => { quiet = q; if (!ac) return; if (q) { ac.suspend(); cur?.el.pause(); } else { ac.resume(); cur?.el.play().catch(() => {}); } };

// Фонк для ауры идёт колодой: пока не сыграли все, повтора нет.
export function draw(deck, last, count, rng = Math.random) {
  let d = Array.isArray(deck) ? deck.filter((n) => Number.isInteger(n) && n >= 0 && n < count) : [];
  if (!d.length) { d = [...Array(count).keys()]; for (let i = count - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } if (d[0] === last) d.push(d.shift()); }
  return [d[0], d.slice(1)];
}
let deck = null, beatNo = 0, track = null, trackDrop = 0;
const phonk = () => PHONK[beatNo];
export const nextSong = () => { [beatNo, deck] = draw(deck, beatNo, PHONK.length); };
export const beatLen = () => (track ? 0.36 : 60 / phonk().bpm);
// Дроп: место, где громкость прыгает сильнее всего.
export function findDrop(d, rate) {
  const w = Math.floor(rate / 4), e = []; for (let i = 0; i + w <= d.length; i += w) { let q = 0; for (let j = 0; j < w; j += 8) q += d[i + j] ** 2; e.push(Math.sqrt(q / (w / 8))); }
  const avg = (a, z) => { let q = 0; for (let i = a; i < z; i++) q += e[i]; return q / (z - a); };
  let best = 0, at = 0; for (let i = 8; i + 24 < e.length; i++) { const v = avg(i, i + 24) - avg(i - 8, i) + (e[i] - e[i - 1]) * 0.5; if (v > best) { best = v; at = i; } }
  return at / 4;
}
export async function setTrack(buf) {
  if (cur && cur === track) stopMusic(); track = null; if (!buf) return 0;
  if (!ac) unlock(); const a = await ac.decodeAudioData(buf.slice(0)); trackDrop = findDrop(a.getChannelData(0), a.sampleRate); track = make(new Blob([buf])); return trackDrop;
}

const any = (...l) => l[Math.floor(Math.random() * l.length)];
export const play = {
  // Громкий кусок с дропа под эдит или дуэль, потом музыка снова тише.
  drop: (sec) => { if (!ac || !cur || want?.id !== 'aura') return; cur.el.currentTime = cur === track ? trackDrop : phonk().drop; level(1, 0.03); cur.g.gain.setTargetAtTime(want.vol, ac.currentTime + sec, 0.25); },
  pose: (c) => fx('pop', { rate: 1 + c * 0.09 }), cringe: () => fx('fart'), rank: () => fx('xp'), adam: () => fx('impact'), side: () => fx('whoosh'),
  join: () => fx('pop'), start: () => fx('impact'), win: () => { fx('xp'); fx('done', { at: 0.12 }); }, intro: () => fx('riser'), score: () => fx('impact'),
  tick: () => fx('bubble'), go: () => fx('impact', { vol: 0.8 }), throw: () => fx('swish'), hit: () => { fx('snow'); fx('punch', { vol: 0.7 }); },
  splash: () => { fx('splash'); fx('thud', { vol: 0.7 }); }, fall: () => { fx('thud'); fx('punch'); fx('whoosh', { vol: 0.6, rate: 1.4 }); }, boom: () => { fx('explosion'); fx('boom', { at: 0.05 }); }, toss: () => fx('swish', { vol: 1.3, rate: 0.8 }), ok: () => fx('done'), bad: () => fx('nope'),
  snore: () => fx('snore', { max: 2.2 }), stir: () => fx('yawn'), wake: () => { fx('scratch'); fx('boom', { at: 0.12 }); }, catch: () => fx('bubble'), gold: () => fx('xp'), pipe: () => fx('pipe'), sock: () => fx('cat'), power: () => fx('pop', { rate: 1.25 }), right: () => fx('done'), wrong: () => fx('nope'), laugh: () => fx('impact', { vol: 0.8 }), sad: () => fx('nope', { rate: 0.8 }), wow: () => fx('whoosh'),
};
