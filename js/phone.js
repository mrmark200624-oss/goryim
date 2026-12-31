import { createClient, detectNet } from './net.js';
import { BASE, TAUNTS, NICKS, LIMITS } from './cards.js';
import { INFO } from './games/index.js';
import { MIN } from './match.js';
import { INKS, santa } from './draw.js';
import { WARDROBE, SLOTS, cleanFit, randomFit } from './fit.js';
import { SAY } from './sfx.js';
import { RANKS, CHARGE } from './games/aura.js';
import { faceEditor, paper, sketch, turned, flat, inside } from './phone/pen.js';

const q = new URLSearchParams(location.search);
const app = document.getElementById('app'), netBar = document.getElementById('net');
const NS = 'goryim-phone' + (q.get('p') ?? '');
const load = () => { try { return JSON.parse(localStorage.getItem(NS)) ?? {}; } catch { return {}; } };
const mem = load();
const save = () => { try { localStorage.setItem(NS, JSON.stringify(mem)); } catch { /* приватный режим */ } };
mem.pid ??= [...crypto.getRandomValues(new Uint8Array(9))].map((b) => b.toString(36).padStart(2, '0')).join('').slice(0, 16);
mem.fit = cleanFit(mem.fit ?? randomFit()); save();

const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v);
  }
  e.append(...kids.filter((x) => x !== null && x !== false && x !== undefined));
  return e;
};
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const nick = (id) => roster[id]?.name ?? 'кто-то';
const color = (id) => roster[id]?.color ?? '#888';
const buzz = (ms) => { try { if (navigator.userActivation?.hasBeenActive ?? true) navigator.vibrate?.(ms); } catch { /* нет вибрации */ } };
// Срабатывает в момент касания: экран может перерисоваться раньше, чем палец отпустят.
const tap = (text, fn, cls = '', extra = {}) => h('button', { type: 'button', className: 'btn ' + cls, onpointerdown: (e) => { e.preventDefault(); buzz(15); fn(e); }, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(e); } }, ...extra }, text);
// Экран лежит на боку: персонаж слева, остальное справа.
const scr = (cls, ...kids) => {
  const l = kids.filter(Boolean), i = l.findIndex((x) => x.classList?.contains('hero'));
  return cls.includes('mid') && i >= 0 && l.length > 1 ? h('section', { className: 'scr two ' + cls }, h('div', { className: 'lft' }, l[i]), h('div', { className: 'rgt' }, ...l.filter((_, n) => n !== i))) : h('section', { className: 'scr ' + cls }, ...l);
};

let own = [], roster = {}, view = null, mounted = null, mountKey = '', deadline = 0, client = null, known = null, step = null; // step: шаг мастера, null — мастер закрыт
const send = (o) => client?.send(o);

// Живая картинка: рисуется, пока элемент на экране.
function live(w, hh, draw, cls = '') {
  const cv = h('canvas', { width: w * 2, height: hh * 2, className: 'live ' + cls }), c = cv.getContext('2d'), t0 = performance.now(); let seen = false;
  const f = () => {
    if (cv.isConnected) seen = true; else if (seen || performance.now() - t0 > 3000) return;
    c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, w, hh); draw(c, (performance.now() - t0) / 1000); requestAnimationFrame(f);
  };
  f(); return cv;
}
const me = () => ({ color: color(mem.pid) === '#888' ? '#F0443E' : color(mem.pid), face: mem.face ?? [], fit: mem.fit, name: mem.name });
const who = (id) => (id === mem.pid ? me() : roster[id] ?? { color: '#888', face: [], fit: cleanFit() });
const POSE = {
  idle: (t) => ({ bob: Math.abs(Math.sin(t * 3)) * 6, head: Math.sin(t * 2) * 0.07 }), party: (t) => ({ arms: 1, bob: Math.abs(Math.sin(t * 8)) * 26 }),
  sad: (t) => ({ head: 0.22, squash: 0.05 + Math.sin(t * 2) * 0.01 }), dizzy: (t) => ({ arms: 1, dizzy: t, rot: Math.sin(t * 5) * 0.12 }), creep: (t) => ({ walk: t * 1.3, rot: 0.12, arms: 0.4 }),
  freeze: (t) => ({ rot: Math.sin(t * 40) * 0.012 }), cool: (t) => ({ arms: 1, bob: Math.abs(Math.sin(t * 6)) * 14, cool: t / 0.5 }), yell: (t) => ({ arms: 1, squash: Math.sin(t * 14) * 0.05, head: Math.sin(t * 9) * 0.1 }),
};
const hero = (id, pose = 'idle', size = 260) => live(320, size * 1.5, (c, t) => {
  const p = who(id); c.fillStyle = '#ffffff12'; for (let i = 0; i < 14; i++) { const a = i * 0.449 + t * 0.12; c.beginPath(); c.moveTo(160, size * 0.9); c.arc(160, size * 0.9, 420, a, a + 0.22); c.fill(); }
  santa(c, 160, size * 1.46, size, p, { t, ...POSE[typeof pose === 'function' ? pose() : pose](t) });
}, 'hero');
// Кнопка с портретом игрока.
const face = (id, fn) => { const b = tap('', fn, 'who', { style: `--c:${color(id)}` }); b.dataset.id = id; b.append(live(130, 104, (c, t) => santa(c, 60, 116, 88, who(id), { t, noShadow: 1, head: Math.sin(t * 3) * 0.08 })), h('span', {}, nick(id))); return b; };

const huge = (t) => h('p', { className: 'huge', style: `font-size:min(17cqh,calc(54cqw/${Math.max(...t.split(' ').map((x) => x.length)) * 0.8}))` }, t);

const DICE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><g fill="currentColor" stroke="none"><circle cx="8" cy="8" r="1.7"/><circle cx="16" cy="16" r="1.7"/><circle cx="16" cy="8" r="1.7"/><circle cx="8" cy="16" r="1.7"/><circle cx="12" cy="12" r="1.7"/></g></svg>';
function field(label, max, ideas, value = '', ph = '') {
  const input = h('input', { type: 'text', maxLength: max, value, placeholder: ph, autocomplete: 'off', enterKeyHint: 'done', onkeydown: (e) => { if (e.key === 'Enter') input.blur(); } });
  // Клавиатура выезжает вертикально, поэтому на повёрнутой странице спрашиваем системным окном.
  input.addEventListener('pointerdown', (e) => { if (!turned()) return; e.preventDefault(); setTimeout(() => { const v = prompt(label, input.value); if (v !== null) { input.value = v.trim().slice(0, max); input.dispatchEvent(new Event('input')); } }, 0); });
  input.setAttribute('aria-label', label);
  const dice = h('button', { type: 'button', className: 'dice', onclick: () => { input.value = made = rnd(ideas); input.dispatchEvent(new Event('input')); } });
  // Кубик стоит рядом с полем и легко задевается пальцем: пока вписано своё, он спрятан.
  let made = ''; const guard = () => { dice.hidden = !!input.value.trim() && input.value !== made; };
  input.addEventListener('input', guard); guard();
  dice.innerHTML = DICE; dice.setAttribute('aria-label', 'Придумай за меня');
  return { el: h('div', { className: 'row' }, input, dice), input };
}
const texts = (k) => BASE[k].map((c) => c.text);
// Шутки: одна карточка на экран.
const JOKES = [
  { k: 'taunt', ask: 'Что крикнешь утопленнику?', max: LIMITS.taunt, ideas: TAUNTS, ph: 'Сходи за хлебушком!', pose: 'party' },
  { k: 'words', ask: 'Что пусть рисуют другие?', max: LIMITS.words, ideas: texts('words'), ph: 'сосед с дрелью', pose: 'idle' },
  { k: 'topics', ask: 'О чём орать с бомбой?', max: LIMITS.topics, ideas: texts('topics'), ph: 'отмазки не ехать к маме', pose: 'dizzy' },
];
let tab = 'hat', editOnly = false, joining = false;
const go = (s) => { step = s; if (known) send({ t: 'busy', on: s !== null }); render(true); };
const sendProfile = () => send({ t: 'profile', name: mem.name, taunt: mem.taunt ?? '', face: mem.face ?? [], fit: mem.fit, cards: {} });

const STEPS = {
  me() {
    const name = field('Твой ник', LIMITS.name, NICKS, mem.name ?? '', 'Твой ник');
    name.input.addEventListener('input', () => { mem.name = name.input.value.trim(); });
    const grid = h('div', { className: 'grid' }), tabs = h('div', { className: 'tabs', role: 'tablist' }), err = h('p', { className: 'err', role: 'alert' });
    const thumb = (i) => { const cv = h('canvas', { width: 180, height: 190 }), fit = { ...mem.fit, [tab]: i }; santa(cv.getContext('2d'), 90, tab === 'suit' ? 172 : tab === 'item' ? 176 : tab === 'hat' ? 208 : 222, tab === 'suit' ? 168 : tab === 'item' ? 140 : tab === 'hat' ? 154 : 190, { ...me(), fit }, { t: 1.3, noShadow: 1 }); return cv; };
    const fill = () => {
      grid.replaceChildren(...WARDROBE[tab].items.map((n, i) => { const b = h('button', { type: 'button', className: 'thing' + (mem.fit[tab] === i ? ' on' : ''), onclick: () => { mem.fit = { ...mem.fit, [tab]: i }; save(); buzz(10); if (tab === 'mood' && i === 0) go('face'); else for (const [j, x] of [...grid.children].entries()) x.classList.toggle('on', j === i); } }, thumb(i), h('span', {}, tab === 'mood' && i === 0 ? 'нарисовать' : n)); return b; }));
      for (const x of tabs.children) x.classList.toggle('on', x.dataset.s === tab);
    };
    tabs.append(...SLOTS.map((sl) => { const b = h('button', { type: 'button', className: 'tab', onclick: () => { tab = sl; fill(); grid.scrollTop = 0; } }, WARDROBE[sl].name); b.dataset.s = sl; return b; })); fill();
    const ok = h('button', { type: 'button', className: 'btn hot next', onclick: () => {
      mem.name = name.input.value.trim(); save();
      if (!mem.name) { err.textContent = 'Сначала ник'; name.input.focus(); return; }
      if (!sendProfile()) { err.textContent = 'Телевизор не отвечает, жми ещё раз'; return; }
      if (editOnly) { editOnly = false; go(null); } else joining = true;
    } }, editOnly ? 'Готово' : 'За стол!');
    return h('section', { className: 'scr two wiz' }, h('div', { className: 'lft' }, h('div', { className: 'stage' }, hero(mem.pid, 'idle', 190), h('button', { type: 'button', className: 'btn small rnd', onclick: () => { mem.fit = randomFit(); save(); fill(); } }, 'Рандом')), name.el), h('div', { className: 'rgt top' }, tabs, grid, err, ok));
  },
  face() {
    const pen = faceEditor(mem.face), inks = h('div', { className: 'inks' }), names = ['чёрный', 'красный', 'синий', 'зелёный', 'коричневый', 'белый'];
    INKS.forEach((c, i) => { const b = h('button', { type: 'button', className: 'ink' + (i ? '' : ' on'), style: 'background:' + c, onclick: () => { pen.ink(i); for (const x of inks.children) x.classList.toggle('on', x === b); } }); b.setAttribute('aria-label', names[i]); inks.append(b); });
    return h('section', { className: 'scr two' }, h('div', { className: 'lft half' }, pen.el), h('div', { className: 'rgt' }, h('h1', {}, 'Рисуй рожу'), inks, h('div', { className: 'row' }, h('button', { type: 'button', className: 'btn line small', onclick: pen.undo }, 'Назад на линию'), h('button', { type: 'button', className: 'btn line small', onclick: () => pen.set([]) }, 'Стереть')),
      h('button', { type: 'button', className: 'btn hot next', onclick: () => { mem.face = pen.get(); save(); go('me'); } }, 'Красота!')));
  },
};
function joke(i) {
  const j = JOKES[i], f = field(j.ask, j.max, j.ideas, j.k === 'taunt' ? mem.taunt ?? '' : '', j.ph);
  const next = () => {
    const v = f.input.value.trim();
    if (v) { if (j.k === 'taunt') { mem.taunt = v; save(); sendProfile(); } else send({ t: 'cards', cards: { [j.k]: [v] } }); }
    go(i + 1 < JOKES.length ? i + 1 : null);
  };
  return scr('mid', h('div', { className: 'dots' }, ...JOKES.map((_, n) => h('i', { className: n <= i ? 'on' : '' }))), hero(mem.pid, j.pose, 200), h('p', { className: 'big' }, j.ask), f.el,
    h('button', { type: 'button', className: 'btn hot next', onclick: next }, i + 1 < JOKES.length ? 'Дальше' : 'Погнали!'));
}
// Пульт мемных звуков: жмёшь ты, орёт телевизор.
const board = () => h('div', { className: 'board' }, ...[...Object.entries(SAY), ...own.map((t, i) => ['own:' + i, t])].map(([n, t], i) => tap(t, () => send({ t: 'sfx', n }), 'pad' + (i % 6))));

// Фарм ауры: каждый раз другое задание. Ничего не жмёшь — ничего не теряешь.
function arenaOf(done, ready) {
  const el = h('div', { className: 'arena' }), W = 420, H = 300; let end = null, timer = 0, last = -1, alive = true;
  const R = (c, x, y, w, hh, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, hh, r); c.fill(); };
  const finish = (q) => {
    if (!end) return; end = null; clearTimeout(timer); el.classList.add(q ? 'good' : q === 0 ? 'fail' : 'late');
    el.append(h('p', { className: 'verdict' }, q === null ? 'Проспал' : ['Кринж', 'Норм', 'Сигма!'][q])); if (q !== null) done(q, last); timer = setTimeout(next, 850);
  };
  const say = (t) => h('p', { className: 'ask' }, t);
  const KIND = [
    () => { // поймай зелёное
      let pos = 0; const G = 0.19, E = 0.07, s0 = Math.random() * 2;
      const cv0 = (c) => { R(c, 4, 22, W - 8, 52, 26, '#1C1230'); R(c, 10, 28, W - 20, 40, 20, '#FF6B5E'); R(c, 10 + (W - 20) * (0.5 - G), 28, (W - 20) * G * 2, 40, 8, '#3DDC97'); R(c, 10 + (W - 20) * (0.5 - E), 28, (W - 20) * E * 2, 40, 5, '#FFE27A'); const x = 16 + (W - 32) * pos; R(c, x - 9, 10, 18, 76, 9, '#1C1230'); R(c, x - 5, 14, 10, 68, 5, '#fff'); };
      const cv = live(W, 90, (c, t) => { if (end) pos = Math.abs(((s0 + t * 0.85) % 2) - 1); cv0(c); });
      return { ask: 'Жми в зелёном', kids: [cv], down: () => { const o = Math.abs(pos - 0.5); finish(o < E ? 2 : o < G ? 1 : 0); } };
    },
    () => { // смахни по стрелке
      const D = [[1, 0], [-1, 0], [0, 1], [0, -1]], d = rnd(D), t0 = performance.now(); let p = null;
      return { ask: 'Смахни туда', kids: [live(200, 170, (c, t) => { const j = Math.sin(t * 7) * 10; c.save(); c.translate(100 + d[0] * j, 85 + d[1] * j); c.rotate(Math.atan2(d[1], d[0])); c.lineJoin = 'round'; c.beginPath(); c.moveTo(-70, -22); c.lineTo(6, -22); c.lineTo(6, -56); c.lineTo(74, 0); c.lineTo(6, 56); c.lineTo(6, 22); c.lineTo(-70, 22); c.closePath(); c.fillStyle = '#FFC83D'; c.fill(); c.lineWidth = 8; c.strokeStyle = '#1C1230'; c.stroke(); c.restore(); })],
        down: (e) => { p = flat(e); }, move: (e) => { if (!p) return; const q = flat(e), x = q[0] - p[0], y = q[1] - p[1]; if (Math.hypot(x, y) < 38) return; p = null; finish((x * d[0] + y * d[1]) / Math.hypot(x, y) > 0.7 ? (performance.now() - t0 < 1700 ? 2 : 1) : 0); } };
    },
    () => { // держи и отпусти в кольце
      let r = 0, on = false, was = 0; const cv = live(220, 200, (c, t) => { if (on && end) r = Math.min(1.25, r + Math.min(0.1, t - was) * 0.68); was = t; c.lineWidth = 26; c.strokeStyle = '#3DDC97'; c.beginPath(); c.arc(110, 100, 74, 0, 7); c.stroke(); c.lineWidth = 5; c.strokeStyle = '#1C1230'; for (const q of [61, 87]) { c.beginPath(); c.arc(110, 100, q, 0, 7); c.stroke(); } c.fillStyle = r > 1.12 ? '#FF6B5E' : '#FFC83D'; c.beginPath(); c.arc(110, 100, 14 + r * 62, 0, 7); c.fill(); c.lineWidth = 6; c.stroke(); });
      return { ask: 'Держи, отпусти в зелёном', kids: [cv], down: () => { on = true; }, up: () => { if (!on) return; on = false; const R0 = 14 + r * 62, o = Math.abs(R0 - 74); if (R0 < 30) { r = 0; return; } finish(o < 6 ? 2 : o < 15 ? 1 : 0); } };
    },
    () => { // повтори позу
      const P = [{ arms: 1 }, { rot: 0.4, arms: 0.2 }, { rot: -0.4, arms: 0.2 }, { squash: 0.4 }, { arms: 1, rot: 0.35 }].map((o) => [o, Math.random()]).sort((a, b) => a[1] - b[1]).slice(0, 3).map((x) => x[0]), t0 = performance.now(), want = Math.floor(Math.random() * 3);
      const one = (o, w) => live(w, w, (c, t) => santa(c, w / 2, w * 0.93, w * 0.74, me(), { t, noShadow: 1, ...o }));
      return { ask: 'Повтори позу', kids: [h('div', { className: 'model' }, one(P[want], 130)), h('div', { className: 'three' }, ...P.map((o, i) => { const b = h('button', { type: 'button', onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); finish(i === want ? (performance.now() - t0 < 2200 ? 2 : 1) : 0); } }, one(o, 100)); return b; }))] };
    },
    () => { // собери огоньки
      const t0 = performance.now(); let n = 4;
      return { ask: 'Собери ауру', kids: [h('div', { className: 'orbs' }, ...[[12, 20], [70, 12], [36, 55], [82, 60]].map(([x, y]) => { const b = h('button', { type: 'button', className: 'orb', style: `left:${x + Math.random() * 8 - 4}%;top:${y + Math.random() * 10 - 5}%`, onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); if (b.classList.contains('got')) return; b.classList.add('got'); buzz(8); if (--n === 0) finish(performance.now() - t0 < 2600 ? 2 : 1); } }); return b; }))] };
    },
  ];
  let k = {};
  function next() {
    if (!alive) return; if (!ready()) { timer = setTimeout(next, 200); return; }
    let i; do i = Math.floor(Math.random() * KIND.length); while (i === last); last = i; end = 1; el.className = 'arena'; k = KIND[i](); el.replaceChildren(say(k.ask), ...k.kids); timer = setTimeout(() => finish(null), 7000);
  }
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!end) return; try { el.setPointerCapture(e.pointerId); } catch { /* ок */ } k.down?.(e); });
  el.addEventListener('pointermove', (e) => end && k.move?.(e)); el.addEventListener('pointerup', (e) => end && k.up?.(e)); el.addEventListener('pointercancel', (e) => end && k.up?.(e)); el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.replaceChildren(say('Готовься…')); timer = setTimeout(next, 600); window.__pose = (q) => end && finish(q); // __pose — для ботов на стенде
  return { el, off: () => { alive = false; clearTimeout(timer); } };
}

// Общий пульт: слева ходить, справа одна кнопка. mode: 'lr' — только влево-вправо, 'joy' — во все стороны.
let keysTo = null;
function gamepad(mode, label, cls = '') {
  let x = 0, y = 0, on = false, id = null, ox = 0, oy = 0, last = '', at = 0; const knob = h('i');
  const flush = (force) => { const s = `${x.toFixed(2)},${y.toFixed(2)}`; if (s !== last || force) { last = s; send({ t: 'joy', x: +x.toFixed(2), y: +y.toFixed(2) }); } };
  const L = h('span', {}, '◀'), R = h('span', {}, '▶'), show = () => { if (mode === 'lr') { L.classList.toggle('on', x < 0); R.classList.toggle('on', x > 0); } else knob.style.transform = `translate(${x * 40}px,${y * 40}px)`; };
  const zone = mode === 'lr' ? h('div', { className: 'lr' }, L, R) : h('div', { className: 'joy' }, h('b', {}, knob));
  const aim = (e) => { if (mode === 'lr') { const q = inside(zone, e)[0]; x = q < 0.5 ? -1 : 1; } else { const q = flat(e); x = (q[0] - ox) / 48; y = (q[1] - oy) / 48; const l = Math.hypot(x, y); if (l > 1) { ox += (x - x / l) * 48; oy += (y - y / l) * 48; x /= l; y /= l; } } show(); flush(); };
  const stop = (e) => { if (e && e.pointerId !== id) return; id = null; x = y = 0; show(); flush(); };
  zone.addEventListener('pointerdown', (e) => { e.preventDefault(); id = e.pointerId; try { zone.setPointerCapture(id); } catch { /* ок */ } [ox, oy] = flat(e); if (mode === 'lr') { buzz(8); aim(e); } });
  zone.addEventListener('pointermove', (e) => { if (e.pointerId === id) aim(e); }); zone.addEventListener('pointerup', stop); zone.addEventListener('pointercancel', stop);
  const press = (v) => { if (on === v) return; on = v; b.classList.toggle('on', v); if (v) buzz(12); send({ t: 'btn', on: v }); };
  const b = h('button', { type: 'button', className: 'act solo ' + cls, onpointerdown: (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* ок */ } press(true); }, onpointerup: () => press(false), onpointercancel: () => press(false), onlostpointercapture: () => press(false), oncontextmenu: (e) => e.preventDefault() }, label);
  const t = setInterval(() => { if (Date.now() - at > 380) { at = Date.now(); if (x || y) flush(true); if (on) send({ t: 'btn', on: true }); } }, 100);
  keysTo = { dir: (a, z) => { x = a; y = z; show(); flush(); }, press };
  return { el: h('div', { className: 'pad' }, zone, b), zone, btn: b, off: () => { clearInterval(t); keysTo = null; } };
}
const oneBtn = (label) => { const p = gamepad('lr', label, 'mega'); p.zone.remove(); p.el.style.gridTemplateColumns = '1fr'; return p; };
const withPad = (make, tell) => (v) => { const p = make(v), info = h('p', { className: 'info' }), upd = (z) => { info.textContent = tell(z); }; upd(v); return { el: h('section', { className: 'scr lock' }, info, p.el), update: upd, off: p.off }; };
const ROLE = { L: '◀ Влево', R: 'Вправо ▶', J: 'Прыжок' };

const SCREENS = {
  // Впиши своё: рисунок, слово и нрав монстра.
  write: { key: (v) => 'w' + v.i, mount(v) {
    const a = v.ask; if (!a) return scr('mid', hero(mem.pid, 'party', 260), h('p', { className: 'big' }, 'Записал! Ждём остальных'));
    const f = field(a.ask, a.max, a.ideas, '', a.ph), art = a.draw ? sketch() : null; let trait = a.traits ? rnd(a.traits)[0] : null, sent = false;
    const put = (text) => { if (sent) return; sent = true; send({ t: 'write', i: v.i, text, art: art?.get() ?? [], trait }); };
    const done = h('button', { type: 'button', className: 'btn hot next', onclick: () => put(f.input.value.trim() || rnd(a.ideas)) }, 'Готово'), step = h('p', { className: 'dim' }, `${v.i + 1} из ${v.of}`);
    const auto = setTimeout(() => { if (f.input.value.trim() || art?.get().length) put(f.input.value.trim() || rnd(a.ideas)); }, Math.max(500, deadline - performance.now() - 1500)), off = () => clearTimeout(auto);
    if (!art) return { el: scr('mid', step, hero(mem.pid, 'yell', 210), h('p', { className: 'big' }, a.ask), f.el, done), off };
    const inks = h('div', { className: 'inks' }); INKS.slice(0, 5).forEach((c, i) => { const b = h('button', { type: 'button', className: 'ink' + (i ? '' : ' on'), style: 'background:' + c, onclick: () => { art.ink(i); for (const x of inks.children) x.classList.toggle('on', x === b); } }); b.setAttribute('aria-label', 'Цвет ' + (i + 1)); inks.append(b); });
    inks.append(h('button', { type: 'button', className: 'btn line small', onclick: art.undo }, 'Назад'));
    const tr = a.traits && h('div', { className: 'traits' }, ...a.traits.map(([id, name]) => { const b = h('button', { type: 'button', className: 'tab' + (id === trait ? ' on' : ''), onclick: () => { trait = id; for (const x of tr.children) x.classList.toggle('on', x === b); } }, name); return b; }));
    return { el: h('section', { className: 'scr two' }, h('div', { className: 'lft half' }, art.el), h('div', { className: 'rgt' }, h('p', { className: 'big' }, a.ask), inks, f.el, tr, done)), off };
  } },
  pick: { key: (v) => (v.took ?? '') + v.who + v.mine, mount(v) {
    if (v.took) return scr('mid', hero(mem.pid, 'party', 250), h('p', { className: 'big' }, v.took), h('p', {}, 'Взял!'));
    if (!v.mine) return scr('mid', hero(v.who, 'yell', 230), h('p', { className: 'big' }, `${nick(v.who)} выбирает подлянку`), ...v.opts.map((o) => h('p', { className: 'tag' }, o.name)));
    return scr('lock', h('p', { className: 'big', style: 'text-align:center' }, v.each ? 'Бери подарок!' : 'Выбирай!'), h('div', { className: 'three3' }, ...v.opts.map((o, i) => tap(o.name, () => send({ t: 'pick', id: o.id }), 'word pad' + (i + 1), { style: fit(o.name, 24, 3) }))));
  } },
  run: { stable: 1, key: (v) => (v.role ? 'r' + v.role : 'p'), mount: withPad((v) => (ROLE[v.role] ? oneBtn(ROLE[v.role]) : gamepad('lr', 'Прыжок', 'ball')), (z) => (z.phase === 'over' ? (z.ok ? 'Прошли!' : 'Не успели…') : z.phase === 'ready' ? z.rule : z.st === 'in' ? 'Ты дома. Ори на остальных!' : z.st === 'dead' ? 'Упал! Сейчас вернёшься' : z.role ? 'Это твоя единственная кнопка' : z.oops ? `Упал раз: ${z.oops}` : z.rule)) },
  ice: { stable: 1, mount: withPad(() => gamepad('joy', 'Лёд', 'ball'), (z) => (z.phase === 'over' ? (z.ok ? 'Всё съели!' : 'Не вышло…') : z.frozen ? 'Ты ледышка! Зови на помощь' : 'Собирай еду, морозь врагам путь')) },
  horde: { stable: 1, mount: withPad(() => gamepad('joy', 'Огонь'), (z) => (z.phase === 'over' ? (z.ok ? 'Отбились!' : 'Ёлку съели…') : z.down ? 'Ты лежишь! Зови на помощь' : `Жизней: ${z.life}. Держи «Огонь»`)) },
  lobby: { stable: 1, mount(v) {
    const start = tap('', () => send({ t: 'start' }), 'hot start'), line = h('p', { className: 'dim' });
    const el = scr('mid', hero(mem.pid, 'idle', 210), h('p', { className: 'tag' }, mem.name ?? ''), board(), line, start,
      h('div', { className: 'row' }, h('button', { type: 'button', className: 'btn line small', onclick: () => { editOnly = true; go('me'); } }, 'Имя и наряд'), h('button', { type: 'button', className: 'btn line small', onclick: () => go(1) }, 'Ещё шутки')));
    const update = (x) => {
      line.textContent = x.n < MIN ? `Ждём ещё ${MIN - x.n}` : x.leader ? '' : `Запускает ${nick(x.lead)}`; line.hidden = !line.textContent;
      start.hidden = !(x.leader && x.n >= MIN); start.textContent = x.again ? 'Ещё раз!' : 'Погнали!';
    };
    update(v); return { el, update };
  } },
  intro: { mount: (v) => scr('mid', hero(mem.pid, 'party', 230), h('h1', {}, INFO[v.game].name), h('p', { className: 'rule' }, INFO[v.game].rule), v.ok ? h('p', { className: 'big' }, 'Ждём остальных…') : tap('Понял!', () => send({ t: 'got' }), 'hot gotit'), board()) },
  wait: { mount: () => scr('mid', hero(mem.pid, 'sad', 260), h('h1', {}, 'Жди следующую'), board()) },
  full: { mount: () => scr('mid', h('h1', {}, 'Мест нет'), h('p', {}, 'Уже шестеро')) },
  pause: { mount: () => scr('mid', hero(mem.pid, 'freeze', 260), h('h1', {}, 'Пауза')) },
  score: { mount: (v) => scr('mid', hero(mem.pid, v.got > 2 ? 'cool' : v.got ? 'party' : 'sad', 230), h('p', { className: 'huge' }, v.got ? `+${v.got}` : 'Ноль'), h('p', {}, `Всего ${v.total}`), board()) },

  grandpa: { stable: 1, mount(v) {
    let on = false, id = null, st = v.st; const top = hero(mem.pid, () => ({ caught: 'dizzy', finish: 'party', over: st === 'over' ? 'sad' : 'idle' }[st] ?? (on ? 'creep' : 'freeze')), 180);
    const set = (x) => { if (on === x) return; on = x; b.classList.toggle('on', x); send({ t: 'hold', on: x }); };
    const b = h('button', { type: 'button', className: 'hold', onpointerdown: (e) => { e.preventDefault(); id = e.pointerId; try { b.setPointerCapture(id); } catch { /* ок */ } set(true); }, onpointerup: () => set(false), onpointercancel: () => set(false), onlostpointercapture: () => set(false), oncontextmenu: (e) => e.preventDefault() });
    const update = (x) => {
      st = x.st; b.textContent = { ready: 'Глаза на деда!', run: 'Держи и крадись!', caught: 'Палево!', finish: `Ням! Ты ${x.place}-й`, over: 'Дед встал' }[x.st]; b.classList.toggle('bad', x.st === 'caught');
    };
    update(v);
    // Повтор на случай, если нажатие потерялось при переподключении.
    const t = setInterval(() => { if (on) send({ t: 'hold', on: true }); }, 400);
    return { el: h('section', { className: 'scr two lock' }, h('div', { className: 'lft' }, top), h('div', { className: 'rgt' }, b)), update, off: () => clearInterval(t) };
  } },

  bomb: { mount(v) {
    const by = v.by ? h('p', { className: 'dim' }, `Автор: ${v.by}`) : null;
    if (v.phase === 'boom') return scr('mid', hero(v.holder, 'dizzy', 270), h('p', { className: 'big' }, v.mine ? 'Рвануло у тебя!' : 'Бабах!'));
    if (v.phase === 'topic') return scr('mid', hero(v.holder, v.mine ? 'yell' : 'idle', 210), h('p', { className: 'big' }, v.topic), v.mine && h('p', { className: 'tag' }, 'Ты первый!'), v.rich > 1 && h('p', { className: 'tag' }, 'Взрыв за два!'), by);
    const no = v.canObject && tap(`Не считается!${v.objected ? ' (' + v.objected + ')' : ''}`, () => send({ t: 'object' }), 'line');
    if (!v.mine) return scr('mid', hero(v.holder, 'yell', 230), h('p', { className: 'big' }, v.topic), no);
    return scr('', h('p', { className: 'big', style: 'text-align:center' }, v.topic), h('p', { style: 'text-align:center;font-weight:800' }, 'Крикни слово и кидай!'), h('div', { className: 'faces grow' }, ...v.targets.map((t) => face(t, () => send({ t: 'toss', to: t })))), no);
  }, bg: (v) => (v.phase !== 'topic' && v.mine ? '#B3261E' : '#04342C') },

  draw: { stable: 1, key: (v) => v.phase + v.turn + (v.opts ? (v.opts.length ? 'o' : '') + (v.got ? 'g' : '') : ''), mount(v) {
    if (v.phase === 'ready') return scr('mid', hero(mem.pid, 'idle', 240), h('p', { className: 'big' }, 'Один рисует, остальные угадывают'), h('p', {}, 'Рисовать будут все по очереди'));
    if (v.phase === 'choose') return v.words ? scr('pickword', h('p', { className: 'big' }, 'Что нарисуешь?'), h('div', { className: 'duo' }, ...v.words.map((w, i) => tap(w, () => send({ t: 'word', i }), 'word', { style: fit(w, 42) }))), h('p', { className: 'dim' }, 'Никому не показывай!')) : scr('mid', hero(v.who, 'idle', 240), h('p', { className: 'big' }, `${nick(v.who)} сейчас рисует`), h('p', {}, 'Смотри на телевизор и угадывай'));
    if (v.phase === 'show') return scr('mid', hero(v.gain ? mem.pid : v.who, v.gain ? 'party' : 'sad', 240), huge(v.word), h('p', { className: 'big' }, v.gain ? `Тебе +${v.gain}` : 'Мимо'));
    if (v.mine) {
      const pen = paper(send), inks = h('div', { className: 'inks' }), names = ['чёрный', 'красный', 'синий', 'зелёный', 'коричневый', 'ластик'];
      INKS.forEach((c, i) => { const b = h('button', { type: 'button', className: 'ink' + (i ? '' : ' on'), style: 'background:' + c, onpointerdown: (e) => { e.preventDefault(); pen.ink(i); for (const x of inks.children) x.classList.toggle('on', x === b); } }); b.setAttribute('aria-label', names[i]); inks.append(b); });
      return h('section', { className: 'scr two lock art' }, pen.el, h('div', { className: 'tools' }, h('p', { className: 'dim' }, 'Рисуй:'), h('p', { className: 'big', style: `font-size:min(30px,calc(20cqw/${Math.max(...v.word.split(' ').map((x) => x.length)) * 0.72}))` }, v.word), inks, tap('Назад', pen.undo, 'line small'), tap('Стереть всё', pen.clear, 'line small'), bar(55000)));
    }
    if (v.got) return scr('mid', hero(mem.pid, 'party', 260), h('p', { className: 'huge' }, 'Угадал!'), h('p', { className: 'big' }, v.got === 1 ? 'Ты первый' : `Ты ${v.got}-й`));
    if (!v.opts.length) return scr('mid', hero(mem.pid, 'yell', 250), h('p', { className: 'big' }, 'Что это? Ори догадки!'), h('p', { className: 'dim' }, 'Сейчас появятся варианты'));
    const keys = h('div', { className: 'keys' }, ...v.opts.map((w) => tap(w, () => { if (!keys.classList.contains('frozen')) send({ t: 'guess', word: w }); }, '', { style: fit(w, 25, 4) }))), head = h('p', { className: 'big', style: 'text-align:center' });
    return { el: scr('lock', head, keys), update: (x) => { keys.classList.toggle('frozen', x.cold); head.textContent = x.cold ? 'Мимо! Подожди…' : 'Что рисует ' + nick(x.who) + '?'; } };
  } },

  aura: { stable: 1, key: (v) => ({ ready: 'farm', duel: 'duel', mash: 'duel' })[v.phase] ?? v.phase, mount(v) {
    if (v.phase === 'over') return scr('mid', hero(v.champ ?? mem.pid, v.champ ? 'cool' : 'sad', 270), h('p', { className: 'big' }, !v.champ ? 'Ауры нет' : v.champ === mem.pid ? 'Ты Тру Адам!' : `${nick(v.champ)}: Тру Адам`));
    const d = v.duel, inIt = d && (d.a === mem.pid || d.b === mem.pid);
    if (v.phase === 'mogged') { const win = d.win === mem.pid; return scr('mid', hero(inIt ? mem.pid : d.win, inIt && !win ? 'sad' : 'cool', 260), h('p', { className: 'huge' }, !inIt ? 'Могнул!' : win ? `+${d.steal}` : `−${d.steal}`), h('p', { className: 'big' }, !inIt ? nick(d.win) : win ? 'Ты могаешь' : 'Тебя могнули')); }
    if (d) { // боец долбит одну кнопку, остальные один раз выбирают, за кого они
      if (!inIt) {
        const vote = (id) => face(id, () => send({ t: 'side', to: id })), l = [vote(d.a), vote(d.b)], head = h('p', { className: 'big', style: 'text-align:center' });
        return { el: scr('lock', head, h('div', { className: 'faces grow' }, ...l)), update: (x) => { const s = x.duel?.side; head.textContent = s ? `Ты за ${nick(s)}. Ори!` : 'За кого ты? Голос один'; l.forEach((b) => { b.style.opacity = !s || s === b.dataset.id ? 1 : 0.25; b.style.pointerEvents = s ? 'none' : ''; }); } };
      }
      const b = h('button', { type: 'button', className: 'hold mash', onpointerdown: (e) => { e.preventDefault(); buzz(10); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 50); send({ t: 'mash' }); }, oncontextmenu: (e) => e.preventDefault() });
      return { el: h('section', { className: 'scr two lock' }, h('div', { className: 'lft' }, hero(d.a === mem.pid ? d.b : d.a, 'yell', 230)), h('div', { className: 'rgt' }, b)), update: (x) => { b.textContent = x.phase === 'mash' ? 'Долби!' : 'Готовь палец'; } };
    }
    let cur = v, pose = 'idle'; const rank = h('p', { className: 'tag' }), sum = h('p', { className: 'huge' }), pic = hero(mem.pid, () => pose, 170);
    const arena = arenaOf((q, how) => { pose = q ? 'party' : 'dizzy'; setTimeout(() => { pose = 'idle'; }, 700); buzz(q ? 20 : 120); send({ t: 'pose', q, how }); }, () => cur.phase === 'farm');
    const mogs = h('div', { className: 'mogs' }), label = h('p', { className: 'mlabel' });
    const list = v.targets.map((t) => { const b = face(t, () => { if (cur.ready) send({ t: 'mog', to: t }); }); b.classList.add('mog'); mogs.append(b); return b; });
    const update = (x) => { cur = x; rank.textContent = RANKS[x.rank][1]; sum.textContent = x.aura; mogs.classList.toggle('off', !x.ready); label.textContent = x.ready ? 'Могни!' : x.charge >= CHARGE ? 'Секунду…' : `Заряд ${x.charge}/${CHARGE}`; for (const b of list) b.hidden = !x.targets.includes(b.dataset.id); };
    update(v);
    return { el: h('section', { className: 'scr lock aura' }, h('div', { className: 'stat' }, pic, sum, rank), arena.el, h('div', { className: 'side' }, label, mogs)), update, off: arena.off };
  } },

  kitchen: { stable: 1, mount(v) {
    let x = 0.5, sx = -1, last = 0, down = false; const knob = h('i'), sum = h('p', { className: 'huge' }), note = h('p', { className: 'big' });
    const rail = h('div', { className: 'rail' }, h('b', {}, knob));
    const put = (e) => { x = Math.max(0, Math.min(1, (inside(rail, e)[0] - 0.06) / 0.88)); knob.style.left = x * 100 + '%'; };
    rail.addEventListener('pointerdown', (e) => { e.preventDefault(); down = true; try { rail.setPointerCapture(e.pointerId); } catch { /* ок */ } put(e); });
    rail.addEventListener('pointermove', (e) => { if (down || e.pointerType === 'mouse') put(e); }); rail.addEventListener('pointerup', () => { down = false; }); rail.addEventListener('pointercancel', () => { down = false; }); knob.style.left = '50%';
    const t = setInterval(() => { const now = Date.now(); if (Math.abs(x - sx) > 0.004 || now - last > 500) { sx = x; last = now; send({ t: 'x', x: +x.toFixed(3) }); } }, 45);
    const update = (z) => { sum.textContent = z.score; rail.classList.toggle('bad', z.stun); note.textContent = z.stun ? 'Труба в лоб!' : z.mag ? 'Магнит!' : z.big ? 'Тазище!' : z.phase === 'over' || z.phase === 'break' ? `Ты ${z.place}-й` : 'Води пальцем'; };
    update(v); return { el: scr('lock catch', h('div', { className: 'row' }, note, sum), rail), update, off: () => clearInterval(t) };
  } },

  battle: { stable: 1, mount(v) {
    const knob = h('i'), info = h('p', { style: 'text-align:center;min-height:1.4em' });
    let keyed = false, id = null, ox = 0, oy = 0, x = 0, y = 0, sx = 9, sy = 9, last = 0;
    const put = () => { knob.style.transform = `translate(${x * 40}px,${y * 40}px)`; };
    const joy = h('div', { className: 'joy', onpointerdown: (e) => { e.preventDefault(); id = e.pointerId; try { joy.setPointerCapture(id); } catch { /* ок */ } [ox, oy] = flat(e); },
      onpointermove: (e) => { if (e.pointerId !== id) return; const q = flat(e); x = (q[0] - ox) / 55; y = (q[1] - oy) / 55; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } put(); },
      onpointerup: () => { id = null; x = y = 0; put(); }, onpointercancel: () => { id = null; x = y = 0; put(); } }, h('b', {}, knob));
    const t = setInterval(() => {
      const now = Date.now();
      if (held.size) { x = y = 0; for (const c of held) { x += KEYS[c][0]; y += KEYS[c][1]; } put(); keyed = true; } else if (keyed) { keyed = false; x = y = 0; put(); }
      if ((Math.abs(x - sx) + Math.abs(y - sy) > 0.04) || now - last > 300) { sx = x; sy = y; last = now; send({ t: 'joy', x: +x.toFixed(2), y: +y.toFixed(2) }); }
    }, 50);
    const act = (text, m, cls) => { const b = h('button', { type: 'button', className: 'act ' + cls, onpointerdown: (e) => { e.preventDefault(); buzz(15); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 120); send({ t: m }); } }, text); return b; };
    const push = act('Толкнуть', 'push', '');
    const update = (z) => { info.textContent = z.phase === 'over' ? (z.champ === mem.pid ? 'Ты король льдины!' : 'Всё!') : z.alive ? `Жизней: ${z.lives}` : z.lives > 0 ? 'Буль! Сейчас вернёшься' : 'Утонул! Мсти снежками'; push.style.visibility = z.alive ? '' : 'hidden'; };
    update(v);
    return { el: scr('lock', info, h('div', { className: 'pad' }, joy, h('div', { className: 'acts' }, act('Снежок', 'ball', 'ball'), push))), update, off: () => clearInterval(t) };
  } },
};
const BG = { run: '#1F6FC4', ice: '#1B5E8C', horde: '#14532D', write: '#5A2A8C', pick: '#8C1F4B', aura: '#3A1280', grandpa: '#26215C', bomb: '#04342C', draw: '#3C3489', kitchen: '#712B13', battle: '#0C447C' };

function bar(life) {
  const left = Math.max(1, deadline - performance.now()), i = h('i');
  i.animate([{ transform: `scaleX(${Math.min(1, left / (life ?? left))})` }, { transform: 'scaleX(0)' }], { duration: left, fill: 'forwards' });
  return h('div', { className: 'bar' }, i);
}
// Размер букв на кнопке по самому длинному слову, чтобы слова не рвались.
const fit = (t, max = 32, cols = 2) => `font-size:min(${max}px,calc((${100 / cols}cqw - 44px)/${Math.max(...t.split(' ').map((x) => x.length)) * 0.72}))`;

function render(force) {
  if (view?.screen === 'full') step = null;
  else if (known === false && (step === null || typeof step === 'number')) step = 'me';
  else if (known && step !== null && view && view.screen !== 'lobby') { step = null; send({ t: 'busy', on: false }); }
  const form = step !== null;
  if (known === null || (!view && !form)) { if (!mountKey) app.replaceChildren(scr('mid', hero(mem.pid, 'creep', 260), h('h1', {}, 'Иду к столу'))); return; }
  const S = form ? null : SCREENS[view.screen];
  if (!form && !S) return;
  const key = form ? 'form' + step : view.screen + (view.key ?? '') + (S.key?.(view) ?? '');
  if (!force && key === mountKey && (form || S.stable)) { if (!form) mounted?.update?.(view); return; }
  mounted?.off?.(); mounted = null;
  const made = form ? (typeof step === 'number' ? joke(step) : STEPS[step]()) : S.mount(view);
  mounted = made instanceof Node ? { el: made } : made;
  mountKey = key;
  document.body.style.setProperty('--bg', form ? '#2A1F78' : S.bg?.(view) ?? BG[view.screen] ?? BG[view.game] ?? '#2A1F78');
  app.replaceChildren(mounted.el);
  if (!form) mounted.update?.(view);
  if (key !== render.prev) scrollTo(0, 0);
  render.prev = key;
}

function onMsg(m) {
  if (m.t === 'who') send({ t: 'hello', pid: mem.pid });
  else if (m.t === 'roster') { roster = m.ps; if (String(own) !== String(m.own ?? [])) { own = m.own ?? []; if (step === null) mountKey = ''; } document.body.style.setProperty('--me', color(mem.pid)); }
  else if (m.t === 'you') { const was = known; known = m.known; if (known) { if (joining && m.saved) { joining = false; step = 0; } else if (!m.saved) { if (!was) step = null; if (mem.name) sendProfile(); } if (step !== null) send({ t: 'busy', on: true }); } render(); }
  else if (m.t === 'view') { deadline = performance.now() + (m.ms ?? 0); view = m.v; render(); }
  else if (m.t === 'buzz') { buzz(m.ms); document.body.classList.remove('flash'); void document.body.offsetWidth; document.body.classList.add('flash'); }
}

async function awake() { try { await navigator.wakeLock?.request('screen'); } catch { /* не поддерживается */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') awake(); });
document.addEventListener('pointerdown', awake, { once: true });
// На андроиде разворачиваем на весь экран и кладём боком; айфон этого не умеет, там страница лежит сама.
let wide = 0;
document.addEventListener('click', () => { if (wide > 2 || document.fullscreenElement || !matchMedia('(pointer:coarse)').matches || !document.documentElement.requestFullscreen) return; wide++; document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); });
// Клавиши для игры с компьютера.
const KEYS = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }, held = new Set();
const padDir = () => { let x = 0, y = 0; for (const c of held) { x += KEYS[c][0]; y += KEYS[c][1]; } keysTo?.dir(Math.sign(x), Math.sign(y)); };
addEventListener('keydown', (e) => { if (!keysTo || step !== null || e.repeat) return; if (e.code === 'Space' || (e.code === 'ArrowUp' && view?.screen === 'run')) { e.preventDefault(); keysTo.press(true); } else if (KEYS[e.code]) { held.add(e.code); padDir(); } });
addEventListener('keyup', (e) => { if (!keysTo) return; if (e.code === 'Space' || (e.code === 'ArrowUp' && view?.screen === 'run')) keysTo.press(false); else if (held.delete(e.code)) padDir(); });
addEventListener('keydown', (e) => { if (view?.screen !== 'battle' || step !== null || e.repeat) return; if (KEYS[e.code]) held.add(e.code); else if (e.code === 'Space') { e.preventDefault(); send({ t: 'ball' }); } else if (e.code === 'ShiftLeft' || e.code === 'KeyE') send({ t: 'push' }); });
addEventListener('keyup', (e) => held.delete(e.code)); addEventListener('blur', () => held.clear());

function askRoom() {
  const f = h('input', { type: 'text', maxLength: 5, autocomplete: 'off', autocapitalize: 'characters', placeholder: 'ABCDE', style: 'text-transform:uppercase;text-align:center;font-size:28px' });
  const err = h('p', { className: 'err', role: 'alert' });
  const go = () => { const r = f.value.trim().toUpperCase(); if (!/^[A-Z]{5}$/.test(r)) { err.textContent = 'Код из пяти букв, он на телевизоре'; return; } q.set('r', r); location.search = q.toString(); };
  app.replaceChildren(scr('mid', h('h1', {}, 'Горим, гости едут!'), h('p', {}, 'Наведи камеру на QR на телевизоре или впиши код комнаты'), h('div', { className: 'row' }, f), err, h('button', { type: 'button', className: 'btn hot', onclick: go }, 'Войти'),
    h('a', { href: 'tv.html', style: 'color:#FAC775' }, 'Это телевизор или ноутбук? Открой общий экран')));
}

const room = (q.get('r') ?? '').toUpperCase();
if (!/^[A-Z]{5}$/.test(room)) askRoom();
else {
  netBar.hidden = false; render();
  const net = await detectNet();
  client = createClient({ room, mode: net.mode, on: {
    state: (s) => { netBar.hidden = s === 'open'; },
    msg: onMsg,
  } });
}
