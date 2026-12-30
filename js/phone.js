import { createClient, detectNet } from './net.js';
import { BASE, TAUNTS, NICKS, LIMITS } from './cards.js';
import { INFO } from './games/index.js';
import { INKS, santa } from './draw.js';
import { WARDROBE, SLOTS, cleanFit, randomFit } from './fit.js';
import { SAY } from './sfx.js';
import { RANKS, CHARGE } from './games/aura.js';
import { faceEditor, paper } from './phone/pen.js';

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
const buzz = (ms) => { try { navigator.vibrate?.(ms); } catch { /* нет вибрации */ } };
// Срабатывает в момент касания: экран может перерисоваться раньше, чем палец отпустят.
const tap = (text, fn, cls = '', extra = {}) => h('button', { type: 'button', className: 'btn ' + cls, onpointerdown: (e) => { e.preventDefault(); buzz(15); fn(e); }, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(e); } }, ...extra }, text);
const scr = (cls, ...kids) => h('section', { className: 'scr ' + cls }, ...kids);

let roster = {}, view = null, mounted = null, mountKey = '', deadline = 0, client = null, known = null, step = null; // step: шаг мастера, null — мастер закрыт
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

const huge = (t) => h('p', { className: 'huge', style: `font-size:min(52px,calc((100vw - 44px)/${Math.max(...t.split(' ').map((x) => x.length)) * 0.8}))` }, t);

const DICE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><g fill="currentColor" stroke="none"><circle cx="8" cy="8" r="1.7"/><circle cx="16" cy="16" r="1.7"/><circle cx="16" cy="8" r="1.7"/><circle cx="8" cy="16" r="1.7"/><circle cx="12" cy="12" r="1.7"/></g></svg>';
function field(label, max, ideas, value = '', ph = '') {
  const input = h('input', { type: 'text', maxLength: max, value, placeholder: ph, autocomplete: 'off', enterKeyHint: 'done', onkeydown: (e) => { if (e.key === 'Enter') input.blur(); } });
  input.setAttribute('aria-label', label);
  const dice = h('button', { type: 'button', className: 'dice', onclick: () => { input.value = rnd(ideas); } });
  dice.innerHTML = DICE; dice.setAttribute('aria-label', 'Придумай за меня');
  return { el: h('div', { className: 'row' }, input, dice), input };
}
const texts = (k) => BASE[k].map((c) => c.text);
// Шутки: одна карточка на экран.
const JOKES = [
  { k: 'taunt', ask: 'Что крикнешь утопленнику?', max: LIMITS.taunt, ideas: TAUNTS, ph: 'Сходи за хлебушком!', pose: 'party' },
  { k: 'words', ask: 'Что пусть рисуют?', max: LIMITS.words, ideas: texts('words'), ph: 'сосед с дрелью', pose: 'idle' },
  { k: 'commands', ask: 'Что орать на кухне?', max: LIMITS.commands, ideas: texts('commands'), ph: 'пылесосить кота', pose: 'yell' },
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
    return scr('wiz', h('div', { className: 'stage' }, hero(mem.pid, 'idle', 190), h('button', { type: 'button', className: 'btn small rnd', onclick: () => { mem.fit = randomFit(); save(); fill(); } }, 'Рандом')), name.el, tabs, grid, err, ok);
  },
  face() {
    const pen = faceEditor(mem.face), inks = h('div', { className: 'inks' }), names = ['чёрный', 'красный', 'синий', 'зелёный', 'коричневый', 'белый'];
    INKS.forEach((c, i) => { const b = h('button', { type: 'button', className: 'ink' + (i ? '' : ' on'), style: 'background:' + c, onclick: () => { pen.ink(i); for (const x of inks.children) x.classList.toggle('on', x === b); } }); b.setAttribute('aria-label', names[i]); inks.append(b); });
    return scr('mid', h('h1', {}, 'Рисуй рожу'), pen.el, inks, h('div', { className: 'row' }, h('button', { type: 'button', className: 'btn line small', onclick: pen.undo }, 'Назад на линию'), h('button', { type: 'button', className: 'btn line small', onclick: () => pen.set([]) }, 'Стереть')),
      h('button', { type: 'button', className: 'btn hot next', onclick: () => { mem.face = pen.get(); save(); go('me'); } }, 'Красота!'));
  },
};
function joke(i) {
  const j = JOKES[i], f = field(j.ask, j.max, j.ideas, j.k === 'taunt' ? mem.taunt ?? '' : '', j.ph);
  const next = () => {
    const v = f.input.value.trim();
    if (v) { if (j.k === 'taunt') { mem.taunt = v; save(); sendProfile(); } else send({ t: 'cards', cards: { [j.k]: [v] } }); }
    go(i + 1 < JOKES.length ? i + 1 : null);
  };
  return scr('mid wiz', h('div', { className: 'dots' }, ...JOKES.map((_, n) => h('i', { className: n <= i ? 'on' : '' }))), hero(mem.pid, j.pose, 200), h('p', { className: 'big' }, j.ask), f.el,
    h('button', { type: 'button', className: 'btn hot next', onclick: next }, i + 1 < JOKES.length ? 'Дальше' : 'Погнали!'));
}
// Пульт мемных звуков: жмёшь ты, орёт телевизор.
const board = () => h('div', { className: 'board' }, ...Object.entries(SAY).map(([n, t]) => tap(t, () => send({ t: 'sfx', n }), 'pad-' + n)));

const SCREENS = {
  lobby: { stable: 1, mount(v) {
    const start = tap('', () => send({ t: 'start' }), 'hot start'), line = h('p', { className: 'dim' });
    const el = scr('mid', hero(mem.pid, 'idle', 210), h('p', { className: 'tag' }, mem.name ?? ''), board(), line, start,
      h('div', { className: 'row', style: 'width:100%' }, h('button', { type: 'button', className: 'btn line small', onclick: () => { editOnly = true; go('me'); } }, 'Гардероб'), h('button', { type: 'button', className: 'btn line small', onclick: () => go(1) }, 'Ещё шутки')));
    const update = (x) => {
      line.textContent = x.n < 3 ? `Ждём ещё ${3 - x.n}` : x.leader ? '' : `Запускает ${nick(x.lead)}`; line.hidden = !line.textContent;
      start.hidden = !(x.leader && x.n >= 3); start.textContent = x.again ? 'Ещё раз!' : 'Погнали!';
    };
    update(v); return { el, update };
  } },
  intro: { mount: (v) => scr('mid', hero(mem.pid, 'party', 230), h('h1', {}, INFO[v.game].name), h('p', {}, 'Глянь на телевизор'), board()) },
  wait: { mount: () => scr('mid', hero(mem.pid, 'sad', 260), h('h1', {}, 'Жди следующую'), board()) },
  full: { mount: () => scr('mid', h('h1', {}, 'Мест нет'), h('p', {}, 'Уже шестеро')) },
  pause: { mount: () => scr('mid', hero(mem.pid, 'freeze', 260), h('h1', {}, 'Пауза')) },
  score: { mount: (v) => scr('mid', hero(mem.pid, v.got > 2 ? 'cool' : v.got ? 'party' : 'sad', 230), h('p', { className: 'huge' }, v.got ? `+${v.got}` : 'Ноль'), h('p', {}, `Всего ${v.total}`), board()) },

  grandpa: { stable: 1, mount(v) {
    let on = false, id = null, st = v.st; const top = hero(mem.pid, () => ({ caught: 'dizzy', finish: 'party', over: st === 'over' ? 'sad' : 'idle' }[st] ?? (on ? 'creep' : 'freeze')), 180);
    const set = (x) => { if (on === x) return; on = x; b.classList.toggle('on', x); send({ t: 'hold', on: x }); };
    const b = h('button', { type: 'button', className: 'hold', onpointerdown: (e) => { e.preventDefault(); id = e.pointerId; try { b.setPointerCapture(id); } catch { /* ок */ } set(true); }, onpointerup: () => set(false), onpointercancel: () => set(false), onlostpointercapture: () => set(false), oncontextmenu: (e) => e.preventDefault() });
    const update = (x) => {
      st = x.st; b.textContent = { ready: 'Глаза на деда!', run: 'Держи!', caught: 'Палево!', finish: `Ням! Ты ${x.place}-й`, over: 'Дед встал' }[x.st]; b.classList.toggle('bad', x.st === 'caught');
    };
    update(v);
    // Повтор на случай, если нажатие потерялось при переподключении.
    const t = setInterval(() => { if (on) send({ t: 'hold', on: true }); }, 400);
    return { el: scr('lock', top, b), update, off: () => clearInterval(t) };
  } },

  bomb: { mount(v) {
    const by = v.by ? h('p', { className: 'dim' }, `Автор: ${v.by}`) : null;
    if (v.phase === 'boom') return scr('mid', hero(v.holder, 'dizzy', 270), h('p', { className: 'big' }, v.mine ? 'Рвануло у тебя!' : 'Бабах!'));
    if (v.phase === 'topic') return scr('mid', hero(v.holder, v.mine ? 'yell' : 'idle', 210), h('p', { className: 'big' }, v.topic), v.mine && h('p', { className: 'tag' }, 'Ты первый!'), by);
    const no = v.canObject && tap(`Не считается!${v.objected ? ' (' + v.objected + ')' : ''}`, () => send({ t: 'object' }), 'line');
    if (!v.mine) return scr('mid', hero(v.holder, 'yell', 230), h('p', { className: 'big' }, v.topic), no);
    return scr('', h('p', { className: 'big', style: 'text-align:center' }, v.topic), h('p', { style: 'text-align:center;font-weight:800' }, 'Крикни и кидай!'), h('div', { className: 'faces grow' }, ...v.targets.map((t) => face(t, () => send({ t: 'toss', to: t })))), no);
  }, bg: (v) => (v.phase !== 'topic' && v.mine ? '#B3261E' : '#04342C') },

  impostor: { stable: 1, key: (v) => v.phase + (v.turn ?? ''), mount(v) {
    const secret = () => (v.impostor ? h('div', {}, huge('Самозванец'), h('p', { className: 'big' }, v.theme), h('p', {}, 'Слова не знаешь. Ври!')) : h('div', {}, h('p', {}, 'Рисуем:'), huge(v.word)));
    // Секрет виден, только пока держишь палец: соседи смотрят через плечо.
    const peek = () => {
      const b = h('button', { type: 'button', className: 'btn line peek', oncontextmenu: (e) => e.preventDefault() });
      const hide = () => { b.textContent = 'Подержи: секрет'; };
      b.onpointerdown = (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* ок */ } b.textContent = v.impostor ? `Самозванец. Тема: ${v.theme}` : `Слово: ${v.word}`; };
      b.onpointerup = b.onpointercancel = b.onlostpointercapture = hide; hide();
      return b;
    };
    const wrap = (el, update = () => {}) => ({ el, update });
    if (v.phase === 'reveal') return wrap(scr('mid', hero(mem.pid, v.impostor ? 'freeze' : 'idle', 210), secret(), h('p', { className: 'dim' }, 'Прикрой экран!')));
    if (v.phase === 'draw') {
      if (!v.mine) return wrap(scr('mid', hero(v.who, 'yell', 250), h('p', { className: 'big' }, `Рисует ${nick(v.who)}`), peek()));
      const c = paper(v.strokes, (id) => (id ? color(id) : color(mem.pid)), (p, end) => send({ t: 'stroke', turn: v.turn, p, end }));
      return wrap(scr('lock', h('p', { style: 'text-align:center' }, h('b', {}, 'Одна линия, палец не отрывай!')), bar(), c, peek()));
    }
    if (v.phase === 'talk') {
      const b = tap('Хватит, голосуем', () => send({ t: 'skip' }), 'line');
      return wrap(scr('mid', hero(mem.pid, 'yell', 250), h('p', { className: 'big' }, 'Орите! Кто врёт?'), peek(), b), (x) => { if (x.skipped) b.textContent = 'Ждём остальных'; });
    }
    if (v.phase === 'vote') {
      const l = v.targets.map((t) => face(t, () => send({ t: 'vote', to: t })));
      return wrap(scr('', h('p', { className: 'big', style: 'text-align:center' }, 'Кто врёт?'), h('div', { className: 'faces grow' }, ...l)), (x) => l.forEach((b, i) => { b.style.opacity = !x.voted || x.voted === x.targets[i] ? 1 : 0.35; }));
    }
    if (v.phase === 'unmask') return wrap(scr('mid', hero(mem.pid, 'freeze', 270), h('p', { className: 'big' }, 'На телевизор!')));
    if (v.phase === 'guess') return wrap(v.options ? scr('', h('p', { className: 'big' }, 'Какое было слово?'), h('div', { className: 'list' }, ...v.options.map((o) => tap(o, () => send({ t: 'guess', word: o }))))) : scr('mid', hero(mem.pid, 'party', 260), h('p', { className: 'big' }, 'Гадает…')));
    return wrap(scr('mid', hero(mem.pid, 'idle', 240), huge(v.word)));
  } },

  aura: { stable: 1, key: (v) => ({ ready: 'farm', duel: 'duel', mash: 'duel' })[v.phase] ?? v.phase, mount(v) {
    if (v.phase === 'over') return scr('mid', hero(v.champ ?? mem.pid, v.champ ? 'cool' : 'sad', 270), h('p', { className: 'big' }, !v.champ ? 'Ауры нет' : v.champ === mem.pid ? 'Ты Тру Адам!' : `${nick(v.champ)}: Тру Адам`));
    const d = v.duel, inIt = d && (d.a === mem.pid || d.b === mem.pid);
    if (v.phase === 'mogged') { const win = d.win === mem.pid; return scr('mid', hero(inIt ? mem.pid : d.win, inIt && !win ? 'sad' : 'cool', 260), h('p', { className: 'huge' }, !inIt ? 'Могнул!' : win ? `+${d.steal}` : `−${d.steal}`), h('p', { className: 'big' }, !inIt ? nick(d.win) : win ? 'Ты могаешь' : 'Тебя могнули')); }
    if (d) { // боец долбит одну кнопку, болельщики выбирают сторону
      const mash = (to) => (e) => { e?.preventDefault(); send({ t: 'mash', to }); };
      if (!inIt) { const el = scr('lock', h('p', { className: 'big', style: 'text-align:center' }, 'За кого долбим?'), h('div', { className: 'faces grow duo' }, face(d.a, mash(d.a)), face(d.b, mash(d.b)))); return { el, update() {} }; }
      const b = h('button', { type: 'button', className: 'hold mash', onpointerdown: (e) => { buzz(10); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 50); mash(mem.pid)(e); }, oncontextmenu: (e) => e.preventDefault() });
      return { el: scr('lock', hero(d.a === mem.pid ? d.b : d.a, 'yell', 170), b), update: (x) => { b.textContent = x.phase === 'mash' ? 'Долби!' : 'Готовь палец'; } };
    }
    let cur = v, frozen = 0, note = '', last = 0, pos = 0, ph = 0;
    const G = 0.15, E = 0.05; // зелёная и золотая зоны от середины
    let meter = null; meter = live(320, 96, (c, t) => {
      const dt = Math.min(0.05, t - last); last = t; const stop = performance.now() < frozen;
      if (!stop) { note = ''; ph += dt * (0.62 + cur.combo * 0.09); pos = Math.abs(((ph * 2) % 2) - 1); if (meter) meter.dataset.pos = pos.toFixed(3); }
      const R = (x, y, w, hh, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, hh, r); c.fill(); };
      R(6, 34, 308, 46, 23, '#1C1230'); R(11, 39, 298, 36, 18, '#FF6B5E'); R(11 + 298 * (0.5 - G), 39, 298 * G * 2, 36, 6, '#3DDC97'); R(11 + 298 * (0.5 - E), 39, 298 * E * 2, 36, 4, '#FFE27A');
      const x = 14 + 292 * pos; R(x - 8, 24, 16, 66, 8, '#1C1230'); R(x - 4, 28, 8, 58, 4, '#fff');
      if (note) { c.font = '400 24px Dela,sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(note, 160, 20); }
    }, 'meter');
    let pose = 'idle'; const rank = h('p', { className: 'tag' }), sum = h('p', { className: 'huge', style: 'text-align:center' });
    const pic = hero(mem.pid, () => (performance.now() < frozen ? pose : 'idle'), 130);
    const hit = h('button', { type: 'button', className: 'hold pose', onpointerdown: (e) => {
      e.preventDefault(); if (cur.phase !== 'farm' || performance.now() < frozen) return;
      const o = Math.abs(pos - 0.5), k = o < E ? 2 : o < G ? 1 : 0; frozen = performance.now() + 380; pose = k ? 'party' : 'dizzy'; note = ['Кринж', 'Норм', 'Сигма!'][k]; buzz(k ? 20 : 120); send({ t: 'pose', q: k });
    }, oncontextmenu: (e) => e.preventDefault() }, 'Поза!');
    const mogs = h('div', { className: 'mogs' }), label = h('p', { style: 'text-align:center;font-weight:800' });
    const list = v.targets.map((t) => { const b = face(t, () => { if (cur.ready) send({ t: 'mog', to: t }); }); b.classList.add('mog'); mogs.append(b); return b; });
    const update = (x) => { cur = x; rank.textContent = RANKS[x.rank][1]; sum.textContent = x.aura; mogs.classList.toggle('off', !x.ready); label.textContent = x.ready ? 'Могни кого-нибудь!' : x.charge >= CHARGE ? 'Заряжено, секунду…' : `Моганье: ${x.charge} из ${CHARGE}`; for (const b of list) b.hidden = !x.targets.includes(b.dataset.id); };
    update(v);
    return { el: scr('lock aura', h('div', { className: 'row', style: 'align-items:center;justify-content:center' }, pic, h('div', { style: 'text-align:center' }, sum, rank)), meter, hit, label, mogs), update };
  } },

  kitchen: { mount(v) {
    if (v.phase === 'ready') return scr('mid', h('p', { className: 'big' }, v.team >= 0 ? 'Твои:' : 'Ори своё, жми чужое'), v.team >= 0 ? h('div', { className: 'faces' }, ...v.mates.map((m) => face(m, () => {}))) : hero(mem.pid, 'yell', 260), v.team >= 0 && h('p', {}, 'Ори своё, жми чужое'));
    if (v.phase === 'over') return scr('mid', hero(mem.pid, 'party', 270), h('p', { className: 'big' }, 'Гости пришли!'));
    return scr('lock', h('div', { className: 'order' }, h('span', {}, 'Ори:'), h('span', { className: 'big' }, v.order ? v.order.text + '!' : '…'), v.order && bar(v.order.life)),
      h('div', { className: 'keys' + (v.frozen ? ' frozen' : '') }, ...v.buttons.map((t) => tap(t, () => send({ t: 'press', text: t }), '', { style: fit(t) }))));
  } },

  battle: { stable: 1, mount(v) {
    const knob = h('i'), info = h('p', { style: 'text-align:center;min-height:1.4em' });
    let id = null, ox = 0, oy = 0, x = 0, y = 0, sx = 9, sy = 9, last = 0;
    const put = () => { knob.style.transform = `translate(${x * 40}px,${y * 40}px)`; };
    const joy = h('div', { className: 'joy', onpointerdown: (e) => { e.preventDefault(); id = e.pointerId; try { joy.setPointerCapture(id); } catch { /* ок */ } ox = e.clientX; oy = e.clientY; },
      onpointermove: (e) => { if (e.pointerId !== id) return; x = (e.clientX - ox) / 55; y = (e.clientY - oy) / 55; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } put(); },
      onpointerup: () => { id = null; x = y = 0; put(); }, onpointercancel: () => { id = null; x = y = 0; put(); } }, h('b', {}, knob));
    const t = setInterval(() => {
      const now = Date.now();
      if ((Math.abs(x - sx) + Math.abs(y - sy) > 0.04) || now - last > 300) { sx = x; sy = y; last = now; send({ t: 'joy', x: +x.toFixed(2), y: +y.toFixed(2) }); }
    }, 50);
    const act = (text, m, cls) => { const b = h('button', { type: 'button', className: 'act ' + cls, onpointerdown: (e) => { e.preventDefault(); buzz(15); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 120); send({ t: m }); } }, text); return b; };
    const push = act('Толкнуть', 'push', '');
    const update = (z) => { info.textContent = z.phase === 'over' ? (z.champ === mem.pid ? 'Ты король льдины!' : 'Всё!') : z.alive ? '' : 'Буль! Мсти снежками'; push.style.visibility = z.alive ? '' : 'hidden'; };
    update(v);
    return { el: scr('lock', info, h('div', { className: 'pad' }, joy, h('div', { className: 'acts' }, act('Снежок', 'ball', 'ball'), push))), update, off: () => clearInterval(t) };
  } },
};
const BG = { aura: '#3A1280', grandpa: '#26215C', bomb: '#04342C', impostor: '#3C3489', kitchen: '#712B13', battle: '#0C447C' };

function bar(life) {
  const left = Math.max(1, deadline - performance.now()), i = h('i');
  i.animate([{ transform: `scaleX(${Math.min(1, left / (life ?? left))})` }, { transform: 'scaleX(0)' }], { duration: left, fill: 'forwards' });
  return h('div', { className: 'bar' }, i);
}
// Размер букв на кнопке по самому длинному слову, чтобы слова не рвались.
const fit = (t) => `font-size:min(32px,calc((50vw - 52px)/${Math.max(...t.split(' ').map((x) => x.length)) * 0.7}))`;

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
  else if (m.t === 'roster') { roster = m.ps; document.body.style.setProperty('--me', color(mem.pid)); }
  else if (m.t === 'you') { const was = known; known = m.known; if (known) { if (joining && m.saved) { joining = false; step = 0; } else if (!m.saved) { if (!was) step = null; if (mem.name) sendProfile(); } if (step !== null) send({ t: 'busy', on: true }); } render(); }
  else if (m.t === 'view') { deadline = performance.now() + (m.ms ?? 0); view = m.v; render(); }
  else if (m.t === 'buzz') { buzz(m.ms); document.body.classList.remove('flash'); void document.body.offsetWidth; document.body.classList.add('flash'); }
}

async function awake() { try { await navigator.wakeLock?.request('screen'); } catch { /* не поддерживается */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') awake(); });
document.addEventListener('pointerdown', awake, { once: true });

function askRoom() {
  const f = h('input', { type: 'text', maxLength: 5, autocomplete: 'off', autocapitalize: 'characters', placeholder: 'ABCDE', style: 'text-transform:uppercase;text-align:center;font-size:28px' });
  const err = h('p', { className: 'err', role: 'alert' });
  const go = () => { const r = f.value.trim().toUpperCase(); if (!/^[A-Z]{5}$/.test(r)) { err.textContent = 'Код из пяти букв, он на телевизоре'; return; } q.set('r', r); location.search = q.toString(); };
  app.replaceChildren(scr('mid', h('h1', {}, 'Горим, гости едут!'), h('p', {}, 'Наведи камеру на QR на телевизоре или впиши код комнаты'), h('div', { className: 'row', style: 'width:100%' }, f), err, h('button', { type: 'button', className: 'btn hot', onclick: go }, 'Войти'),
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
