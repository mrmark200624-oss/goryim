// Все звуки синтезируются на месте, файлов нет.
import { render, SONGS, beatOf, introOf } from './beat.js';
let ac = null, out = null, on = true;
export function unlock() {
  if (!ac) { ac = new AudioContext(); out = ac.createGain(); out.gain.value = on ? 0.5 : 0; out.connect(ac.destination); }
  if (ac.state === 'suspended') ac.resume();
  prepare();
}
export function toggle() { on = !on; if (out) out.gain.value = on ? 0.5 : 0; return on; }

function tone(f, at, dur, { type = 'triangle', vol = 0.3, to = f } = {}) {
  if (!ac || ac.state !== 'running') return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.03);
}
let nb = null;
function noise(at, dur, { vol = 0.4, f = 900, to = f } = {}) {
  if (!ac || ac.state !== 'running') return;
  if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ac.currentTime + at, s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = nb; s.loop = true; l.type = 'lowpass'; l.frequency.setValueAtTime(f, t); l.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(l).connect(g).connect(out); s.start(t); s.stop(t + dur);
}
// Голос: пила через две форманты гласной. Похож на человека, которому не повезло.
function voice(at, dur, f0, f1, [a, b], { vol = 0.9, end } = {}) {
  vol *= 2.2;
  if (!ac || ac.state !== 'running') return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.setValueAtTime(vol, t + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  [a, b].forEach((f, i) => { const q = ac.createBiquadFilter(), l = ac.createGain(); q.type = 'bandpass'; q.Q.value = 7; q.frequency.setValueAtTime(f, t); if (end) q.frequency.exponentialRampToValueAtTime(end[i], t + dur); l.gain.value = i ? 0.6 : 1.4; o.connect(q).connect(l).connect(g); });
  g.connect(out); o.start(t); o.stop(t + dur + 0.03);
}
// Мемные звуки, все свои. Их же жмут с телефонов.
const MEME = {
  oof: () => { voice(0, 0.24, 300, 170, [520, 950], { end: [330, 700] }); noise(0.17, 0.1, { vol: 0.12, f: 3500, to: 900 }); },
  boom: () => { tone(95, 0, 1.6, { type: 'sine', to: 34, vol: 1 }); tone(190, 0, 0.35, { to: 50, vol: 0.5 }); noise(0, 0.9, { vol: 0.35, f: 420, to: 60 }); },
  horn: () => { for (const at of [0, 0.16, 0.32, 0.48]) for (const f of [466, 470, 589]) tone(f, at, at > 0.4 ? 0.7 : 0.13, { type: 'sawtooth', vol: 0.3, to: f * 0.97 }); },
  sad: () => { [[311, 0.3], [294, 0.3], [277, 0.3], [262, 1.1]].forEach(([f, d], i) => { for (let q = 0; q < (i === 3 ? 5 : 1); q++) tone(f * (q % 2 ? 0.97 : 1), i * 0.33 + q * 0.2, i === 3 ? 0.24 : d, { type: 'sawtooth', vol: 0.45, to: f * 0.95 }); }); },
  honk: () => { voice(0, 0.17, 420, 330, [900, 1700], { vol: 1 }); voice(0.22, 0.26, 440, 300, [900, 1600], { vol: 1 }); },
  bruh: () => { noise(0, 0.05, { vol: 0.2, f: 300 }); voice(0.03, 0.55, 125, 78, [620, 1150], { vol: 1.2, end: [480, 1000] }); },
};
export const SFX = Object.keys(MEME);
export const sfx = (n) => { if (Object.hasOwn(MEME, n)) MEME[n](); };

// «Джингл беллс», народная мелодия: нота, длина в долях.
const E5 = 659, G5 = 784, C5 = 523, D5 = 587, F5 = 698;
const JINGLE = [[E5, 1], [E5, 1], [E5, 2], [E5, 1], [E5, 1], [E5, 2], [E5, 1], [G5, 1], [C5, 1.5], [D5, 0.5], [E5, 4], [F5, 1], [F5, 1], [F5, 1.5], [F5, 0.5], [F5, 1], [E5, 1], [E5, 1], [E5, 0.5], [E5, 0.5], [G5, 1], [G5, 1], [F5, 1], [D5, 1], [C5, 4]];
function jingle(n = JINGLE.length, beat = 0.19) { let t = 0; for (const [f, d] of JINGLE.slice(0, n)) { tone(f, t, d * beat * 0.95, { vol: 0.22 }); tone(f / 2, t, d * beat * 0.7, { type: 'sine', vol: 0.18 }); noise(t, 0.05, { vol: 0.05, f: 9000 }); t += d * beat; } }

let track = null, dropAt = 0, cur = null;
// Свои биты идут колодой: пока не сыграли все, повтора нет. Следующий считается заранее в отдельном потоке.
let song = -1, coming = null, mine = false;
const store = (v) => { try { if (v) localStorage.setItem('goryim-songs', JSON.stringify(v)); else return JSON.parse(localStorage.getItem('goryim-songs')); } catch { return null; } };
export function draw(deck, last, count, rng = Math.random) {
  let d = Array.isArray(deck) ? deck.filter((n) => Number.isInteger(n) && n >= 0 && n < count) : [];
  if (!d.length) { d = [...Array(count).keys()]; for (let i = count - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } if (d[0] === last) d.push(d.shift()); }
  return [d[0], d.slice(1)];
}
function prepare() {
  if (coming || mine || !ac) return;
  const was = store() ?? {}, [n, deck] = draw(was.deck, was.last, SONGS.length); coming = { n, deck, data: null };
  const me = coming; try { const w = new Worker(new URL('./beat-worker.js', import.meta.url), { type: 'module' }); w.onmessage = (e) => { me.data = e.data; w.terminate(); }; w.onerror = () => w.terminate(); w.postMessage([n, ac.sampleRate]); } catch { /* посчитаем на месте */ }
}
// Новая партия в ауру — новый бит.
export function nextSong() {
  if (mine || !ac) return; prepare(); const { n, deck, data } = coming, d = data ?? render(n, ac.sampleRate);
  stopMusic(); track = ac.createBuffer(1, d.length, ac.sampleRate); track.copyToChannel(d, 0); dropAt = introOf(n); song = n; coming = null; store({ deck, last: n }); setTimeout(prepare, 3000);
}
function ready() { if (!track) nextSong(); }
export const beatLen = () => (mine || song < 0 ? 0.36 : beatOf(song));
export function stopMusic() { cur?.stop(); cur = null; }
export const hush = (q) => { if (ac) q ? ac.suspend() : ac.resume(); };
function music(from, vol, sec) {
  stopMusic(); const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; s.buffer = track; s.loop = true; if (from && !mine) { s.loopStart = from; s.loopEnd = track.duration; }
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.04); s.connect(g).connect(out); s.start(t, from % track.duration);
  cur = { end: t + sec, stop() { const n = ac.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, 0.04); s.stop(n + 0.25); } };
}
// Дроп: место, где громкость прыгает сильнее всего.
export function findDrop(d, rate) {
  const w = Math.floor(rate / 4), e = []; for (let i = 0; i + w <= d.length; i += w) { let q = 0; for (let j = 0; j < w; j += 8) q += d[i + j] ** 2; e.push(Math.sqrt(q / (w / 8))); }
  const avg = (a, z) => { let q = 0; for (let i = a; i < z; i++) q += e[i]; return q / (z - a); };
  let best = 0, at = 0; for (let i = 8; i + 24 < e.length; i++) { const v = avg(i, i + 24) - avg(i - 8, i) + (e[i] - e[i - 1]) * 0.5; if (v > best) { best = v; at = i; } }
  return at / 4;
}
export async function setTrack(buf) {
  stopMusic(); if (!buf) { track = null; mine = false; prepare(); return 0; }
  const made = !ac; if (made) unlock(); track = await ac.decodeAudioData(buf); mine = true; dropAt = findDrop(track.getChannelData(0), track.sampleRate); return dropAt;
}
export const play = {
  song: () => nextSong(),
  beat: () => { if (!ac || ac.state !== 'running' || (cur && ac.currentTime < cur.end)) return; ready(); music(0, 0.3, 1e6); },
  // Громкий кусок под эдит или дуэль: свой трек с дропа, иначе свой бит.
  drop: (sec) => { if (!ac) return; if (ac.state === 'running') { ready(); music(dropAt, 0.95, sec); } }, pose: (c) => tone(520 * 1.12 ** c, 0, 0.12, { vol: 0.22 }), cringe: () => tone(240, 0, 0.3, { to: 90, vol: 0.25, type: 'sawtooth' }), rank: () => [392, 523, 659].forEach((f, i) => tone(f, i * 0.07, 0.2)),
  adam: () => { [262, 330, 392, 523].forEach((f, i) => { voice(i * 0.25, 3.4 - i * 0.25, f, f, [750, 1200], { vol: 0.28 }); tone(f * 2, i * 0.25, 2.6, { type: 'sine', vol: 0.1 }); }); },
  join: () => { tone(523, 0, 0.12); tone(784, 0.1, 0.2); },
  start: () => jingle(11), win: () => jingle(),
  intro: () => { tone(392, 0, 0.15); tone(523, 0.13, 0.15); tone(659, 0.26, 0.3); },
  score: () => [523, 587, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.18)),
  tick: () => tone(1100, 0, 0.05, { type: 'square', vol: 0.09 }), go: () => tone(880, 0, 0.35, { type: 'square', vol: 0.16 }),
  throw: () => noise(0, 0.16, { vol: 0.15, f: 3000, to: 500 }), hit: () => { noise(0, 0.12, { vol: 0.35, f: 1400, to: 300 }); tone(180, 0, 0.12, { to: 70, vol: 0.4 }); },
  splash: () => { MEME.oof(); noise(0, 0.6, { vol: 0.5, f: 2500, to: 200 }); tone(500, 0, 0.35, { to: 90, vol: 0.25 }); },
  boom: () => { noise(0, 1.1, { vol: 1, f: 1800, to: 60 }); tone(120, 0, 0.8, { to: 30, vol: 0.7, type: 'sawtooth' }); },
  toss: () => tone(350, 0, 0.18, { to: 800, vol: 0.25 }), ok: () => { tone(740, 0, 0.08); tone(1100, 0.07, 0.14); }, bad: () => tone(160, 0, 0.25, { type: 'sawtooth', to: 110, vol: 0.18 }),
  snore: () => noise(0, 1.1, { vol: 0.13, f: 180, to: 420 }), stir: () => tone(110, 0, 0.35, { type: 'sawtooth', to: 170, vol: 0.2 }), wake: () => { tone(200, 0, 0.5, { type: 'sawtooth', to: 420, vol: 0.4 }); tone(207, 0, 0.5, { type: 'square', to: 430, vol: 0.2 }); },
  line: () => tone(620, 0, 0.07, { vol: 0.15 }), reveal: () => { for (let i = 0; i < 14; i++) noise(i * 0.07, 0.06, { vol: 0.2, f: 700 }); tone(523, 1.05, 0.6, { vol: 0.4 }); tone(659, 1.05, 0.6, { vol: 0.3 }); },
};
