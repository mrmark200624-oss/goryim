import { createClient, detectNet } from './net.js';
import { BASE, TAUNTS, NICKS, LIMITS } from './cards.js';
import { INFO } from './games/index.js';
import { INKS } from './draw.js';
import { faceEditor, paper } from './phone/pen.js';

const q = new URLSearchParams(location.search);
const app = document.getElementById('app'), netBar = document.getElementById('net');
const NS = 'goryim-phone' + (q.get('p') ?? '');
const load = () => { try { return JSON.parse(localStorage.getItem(NS)) ?? {}; } catch { return {}; } };
const mem = load();
const save = () => { try { localStorage.setItem(NS, JSON.stringify(mem)); } catch { /* приватный режим */ } };
mem.pid ??= [...crypto.getRandomValues(new Uint8Array(9))].map((b) => b.toString(36).padStart(2, '0')).join('').slice(0, 16);
save();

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

let roster = {}, view = null, mounted = null, mountKey = '', deadline = 0, client = null, known = false, editing = false;
const send = (o) => client?.send(o);

const DICE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><g fill="currentColor" stroke="none"><circle cx="8" cy="8" r="1.7"/><circle cx="16" cy="16" r="1.7"/><circle cx="16" cy="8" r="1.7"/><circle cx="8" cy="16" r="1.7"/><circle cx="12" cy="12" r="1.7"/></g></svg>';
function field(label, max, ideas, value = '', ph = '') {
  const input = h('input', { type: 'text', maxLength: max, value, placeholder: ph, autocomplete: 'off', enterKeyHint: 'done', onkeydown: (e) => { if (e.key === 'Enter') input.blur(); } });
  const dice = h('button', { type: 'button', className: 'dice', onclick: () => { input.value = rnd(ideas); input.dispatchEvent(new Event('input')); } });
  dice.innerHTML = DICE; dice.setAttribute('aria-label', 'Придумай за меня');
  return { el: h('label', { className: 'field' }, h('span', {}, label), h('div', { className: 'row' }, input, dice)), input };
}
const texts = (k) => BASE[k].map((c) => c.text);
const cardFields = (two) => ({
  words: [field('Тайное слово, которое можно нарисовать', LIMITS.words, texts('words'), '', 'сосед с дрелью'), ...(two ? [field('Ещё одно тайное слово', LIMITS.words, texts('words'))] : [])],
  commands: [field('Дурацкая команда для кухни', LIMITS.commands, texts('commands'), '', 'пылесосить кота')],
  topics: [field('Тема, на которую орать слова', LIMITS.topics, texts('topics'), '', 'отмазки не ехать к маме')],
});
const readCards = (f) => Object.fromEntries(Object.entries(f).map(([k, l]) => [k, l.map((x) => x.input.value.trim()).filter(Boolean)]));

function profile() {
  const name = field('Твой ник', LIMITS.name, NICKS, mem.name ?? '', 'любой');
  const taunt = field('Что крикнуть, когда столкнёшь кого-то в воду', LIMITS.taunt, TAUNTS, mem.taunt ?? '', 'Сходи за хлебушком!');
  const pen = faceEditor(mem.face);
  const inks = h('div', { className: 'inks' });
  const names = ['чёрный', 'красный', 'синий', 'зелёный', 'коричневый', 'белый'];
  INKS.forEach((c, i) => {
    const b = h('button', { type: 'button', className: 'ink' + (i ? '' : ' on'), style: 'background:' + c, onclick: () => { pen.ink(i); for (const x of inks.children) x.classList.toggle('on', x === b); } });
    b.setAttribute('aria-label', names[i]); inks.append(b);
  });
  const cards = editing ? null : cardFields(true);
  const err = h('p', { className: 'err', role: 'alert' });
  const ok = h('button', { type: 'button', className: 'btn hot', onclick: () => {
    const n = name.input.value.trim();
    if (!n) { err.textContent = 'Впиши ник, без него не пустят за стол'; name.input.focus(); return; }
    Object.assign(mem, { name: n, taunt: taunt.input.value.trim(), face: pen.get() }); save();
    const sent = send({ t: 'profile', name: n, taunt: mem.taunt, face: mem.face, cards: cards ? readCards(cards) : {} });
    if (!sent) { err.textContent = 'Телевизор не отвечает. Подожди пару секунд и нажми ещё раз'; return; }
    ok.textContent = 'Захожу…';
  } }, editing ? 'Сохранить' : 'За стол!');
  return scr('', h('h1', {}, editing ? 'Твой персонаж' : 'Горим, гости едут!'), name.el,
    h('div', { className: 'field' }, h('span', {}, 'Нарисуй своё лицо пальцем'), pen.el),
    inks, h('div', { className: 'row', style: 'justify-content:center' },
      h('button', { type: 'button', className: 'btn line small', onclick: pen.undo }, 'Убрать линию'),
      h('button', { type: 'button', className: 'btn line small', onclick: () => pen.set([]) }, 'Стереть всё')),
    taunt.el,
    cards && h('p', { className: 'dim' }, 'Дальше твои шутки для игр. Можно пропустить или бросить кубик.'),
    ...(cards ? Object.values(cards).flat().map((f) => f.el) : []), err, ok,
    editing && h('button', { type: 'button', className: 'btn line', onclick: () => { editing = false; render(true); } }, 'Назад'));
}

function moreCards() {
  const f = cardFields(false);
  const note = h('p', { className: 'err', role: 'status' });
  const all = Object.values(f).flat();
  return h('details', { className: 'list' }, h('summary', { className: 'btn line', style: 'list-style:none;display:grid;place-items:center' }, 'Добавить свои шутки'),
    h('div', { className: 'list', style: 'margin-top:12px' }, ...all.map((x) => x.el), h('button', { type: 'button', className: 'btn', onclick: () => {
      const c = readCards(f);
      if (!Object.values(c).flat().length) { note.textContent = 'Сначала впиши хоть одну'; return; }
      if (send({ t: 'cards', cards: c })) { all.forEach((x) => { x.input.value = ''; }); note.textContent = 'Закинул. Выпадет в следующей партии'; }
    } }, 'Закинуть в игру'), note));
}

const SCREENS = {
  lobby: { stable: 1, mount(v) {
    const line = h('p', { className: 'dim' }), go = tap('', () => send({ t: 'start' }), 'hot');
    const el = scr('mid', h('p', {}, 'Ты за столом'), h('p', { className: 'tag' }, mem.name ?? ''), line, go,
      h('div', { className: 'list' }, moreCards(), h('button', { type: 'button', className: 'btn line', onclick: () => { editing = true; render(true); } }, 'Сменить ник и лицо')));
    const update = (x) => {
      line.textContent = x.n < 3 ? `Нужно хотя бы трое. Сейчас вас ${x.n}` : x.leader ? 'Все на месте?' : `Начинает ${nick(x.lead)}`;
      go.hidden = !(x.leader && x.n >= 3); go.textContent = x.again ? 'Ещё раз' : 'Начать';
    };
    update(v); return { el, update };
  } },
  intro: { mount: (v) => scr('mid', h('p', {}, `Игра ${v.no} из ${v.of}`), h('h1', {}, INFO[v.game].name), h('p', {}, INFO[v.game].rule)) },
  wait: { mount: () => scr('mid', h('h1', {}, 'Партия уже идёт'), h('p', {}, 'Сядешь за стол, как только она закончится')) },
  full: { mount: () => scr('mid', h('h1', {}, 'Мест нет'), h('p', {}, 'За столом уже шестеро')) },
  pause: { mount: () => scr('mid', h('h1', {}, 'Пауза')) },
  score: { mount: (v) => scr('mid', h('p', {}, INFO[v.game].name), h('p', { className: 'big' }, v.got ? `+${v.got}` : 'Мимо'), h('p', {}, `Всего очков: ${v.total}`)) },

  grandpa: { stable: 1, mount(v) {
    const top = h('p', { className: 'big', style: 'min-height:2.3em' });
    let on = false, id = null;
    const set = (x) => { if (on === x) return; on = x; b.classList.toggle('on', x); send({ t: 'hold', on: x }); };
    const b = h('button', { type: 'button', className: 'hold', onpointerdown: (e) => { e.preventDefault(); id = e.pointerId; try { b.setPointerCapture(id); } catch { /* ок */ } set(true); }, onpointerup: () => set(false), onpointercancel: () => set(false), onlostpointercapture: () => set(false), oncontextmenu: (e) => e.preventDefault() });
    const update = (x) => {
      const m = { ready: ['Смотри на деда, а не сюда', 'Приготовься'], run: ['Держи и крадись. Отпусти, если дед проснулся', 'Красться'], caught: ['Дед тебя увидел! Отпусти и начни сначала', 'Попался!'], finish: [`Ты у стола, место ${x.place}`, 'Ням!'], over: ['Дед встал. Всё', 'Конец'] }[x.st];
      top.textContent = m[0]; b.textContent = m[1]; b.classList.toggle('bad', x.st === 'caught');
    };
    update(v);
    // Повтор на случай, если нажатие потерялось при переподключении.
    const t = setInterval(() => { if (on) send({ t: 'hold', on: true }); }, 400);
    return { el: scr('lock', top, b), update, off: () => clearInterval(t) };
  } },

  bomb: { mount(v) {
    const by = v.by ? h('p', { className: 'dim' }, `Тему придумал игрок ${v.by}`) : null;
    if (v.phase === 'boom') return scr('mid', h('p', { className: 'big' }, v.mine ? 'Рвануло у тебя!' : `Рвануло: ${nick(v.holder)}`));
    if (v.phase === 'topic') return scr('mid', h('p', {}, v.mine ? 'Начинаешь ты. Тема:' : 'Тема:'), h('p', { className: 'big' }, v.topic), by);
    const no = v.canObject && tap(`Не считается!${v.objected ? ' (' + v.objected + ')' : ''}`, () => send({ t: 'object' }), 'line');
    if (!v.mine) return scr('mid', h('p', { className: 'big' }, v.topic), h('p', {}, `Бомба у игрока ${nick(v.holder)}`), no);
    return scr('', h('p', { className: 'big' }, v.topic), h('p', {}, 'Крикни слово и кидай!'), h('div', { className: 'list', style: 'flex:1' },
      ...v.targets.map((t) => tap(nick(t), () => send({ t: 'toss', to: t }), 'who', { style: `--c:${color(t)};min-height:72px;height:100%` }))), no);
  }, bg: (v) => (v.phase !== 'topic' && v.mine ? '#B3261E' : '#04342C') },

  impostor: { stable: 1, key: (v) => v.phase + (v.turn ?? ''), mount(v) {
    const secret = () => (v.impostor ? h('div', {}, h('p', { className: 'big' }, 'Ты самозванец'), h('p', {}, `Тема: ${v.theme}. Не спались!`)) : h('div', {}, h('p', {}, 'Тайное слово:'), h('p', { className: 'big' }, v.word)));
    // Секрет виден, только пока держишь палец: соседи смотрят через плечо.
    const peek = () => {
      const b = h('button', { type: 'button', className: 'btn line peek', oncontextmenu: (e) => e.preventDefault() });
      const hide = () => { b.textContent = 'Подержи, чтобы подсмотреть секрет'; };
      b.onpointerdown = (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* ок */ } b.textContent = v.impostor ? `Самозванец. Тема: ${v.theme}` : `Слово: ${v.word}`; };
      b.onpointerup = b.onpointercancel = b.onlostpointercapture = hide; hide();
      return b;
    };
    const wrap = (el, update = () => {}) => ({ el, update });
    if (v.phase === 'reveal') return wrap(scr('mid', secret(), h('p', { className: 'dim' }, 'Никому не показывай экран')));
    if (v.phase === 'draw') {
      if (!v.mine) return wrap(scr('mid', h('p', { className: 'big' }, `Рисует ${nick(v.who)}`), peek()));
      const c = paper(v.strokes, (id) => (id ? color(id) : color(mem.pid)), (p, end) => send({ t: 'stroke', turn: v.turn, p, end }));
      return wrap(scr('lock', h('p', { style: 'text-align:center' }, h('b', {}, 'Твой ход: одна линия, не отрывая пальца')), bar(), c, peek()));
    }
    if (v.phase === 'talk') {
      const b = tap('Хватит болтать, голосуем', () => send({ t: 'skip' }), 'line');
      return wrap(scr('mid', h('p', { className: 'big' }, 'Спорьте вслух: кто не в теме?'), peek(), b), (x) => { if (x.skipped) b.textContent = 'Ждём остальных'; });
    }
    if (v.phase === 'vote') {
      const l = v.targets.map((t) => tap(nick(t), () => send({ t: 'vote', to: t }), 'who', { style: `--c:${color(t)}` }));
      return wrap(scr('mid', h('p', { className: 'big' }, 'Кто самозванец?'), h('div', { className: 'list' }, ...l)), (x) => l.forEach((b, i) => { b.style.opacity = !x.voted || x.voted === x.targets[i] ? 1 : 0.35; }));
    }
    if (v.phase === 'unmask') return wrap(scr('mid', h('p', { className: 'big' }, 'Смотри на телевизор')));
    if (v.phase === 'guess') return wrap(v.options ? scr('', h('p', { className: 'big' }, 'Угадай слово и спаси очко'), h('div', { className: 'list' }, ...v.options.map((o) => tap(o, () => send({ t: 'guess', word: o }))))) : scr('mid', h('p', { className: 'big' }, 'Самозванец угадывает слово')));
    return wrap(scr('mid', h('p', {}, 'Слово было:'), h('p', { className: 'big' }, v.word)));
  } },

  kitchen: { mount(v) {
    if (v.phase === 'ready') return scr('mid', v.team >= 0 ? h('p', {}, 'Твоя команда: ' + ['Плита', 'Духовка'][v.team]) : null, h('p', { className: 'big' }, v.team >= 0 ? 'С тобой ' + v.mates.map(nick).join(' и ') : 'Все вместе, но каждый за себя'), h('p', {}, 'Ори то, что написано сверху. Жми то, что орут тебе'));
    if (v.phase === 'over') return scr('mid', h('p', { className: 'big' }, 'Гости пришли!'));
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
    const update = (z) => { info.textContent = z.phase === 'over' ? (z.champ === mem.pid ? 'Ты остался на льдине!' : 'Раунд окончен') : z.alive ? 'Води пальцем слева' : 'Ты в воде! Кидай снежки с берега'; push.style.visibility = z.alive ? '' : 'hidden'; };
    update(v);
    return { el: scr('lock', info, h('div', { className: 'pad' }, joy, h('div', { className: 'acts' }, act('Снежок', 'ball', 'ball'), push))), update, off: () => clearInterval(t) };
  } },
};
const BG = { grandpa: '#26215C', bomb: '#04342C', impostor: '#3C3489', kitchen: '#712B13', battle: '#0C447C' };

function bar(life) {
  const left = Math.max(1, deadline - performance.now()), i = h('i');
  i.animate([{ transform: `scaleX(${Math.min(1, left / (life ?? left))})` }, { transform: 'scaleX(0)' }], { duration: left, fill: 'forwards' });
  return h('div', { className: 'bar' }, i);
}
// Размер букв на кнопке по самому длинному слову, чтобы слова не рвались.
const fit = (t) => `font-size:min(23px,calc((50vw - 48px)/${Math.max(...t.split(' ').map((x) => x.length)) * 0.7}))`;

function render(force) {
  const showForm = (!known && view?.screen !== 'full') || editing;
  if (!view && !showForm) return;
  const S = showForm ? null : SCREENS[view.screen];
  if (!showForm && !S) return;
  const key = showForm ? 'form' + editing : view.screen + (view.key ?? '') + (S.key?.(view) ?? '');
  if (!force && key === mountKey && (showForm || S.stable)) { mounted?.update?.(view); return; }
  mounted?.off?.(); mounted = null;
  const made = showForm ? profile() : S.mount(view);
  mounted = made instanceof Node ? { el: made } : made;
  mountKey = key;
  document.body.style.setProperty('--bg', showForm ? '#141B3C' : S.bg?.(view) ?? BG[view.screen] ?? BG[view.game] ?? '#141B3C');
  app.replaceChildren(mounted.el);
  mounted.update?.(view);
  if (key !== render.prev) scrollTo(0, 0);
  render.prev = key;
}

function onMsg(m) {
  if (m.t === 'who') send({ t: 'hello', pid: mem.pid });
  else if (m.t === 'roster') { roster = m.ps; document.body.style.setProperty('--me', color(mem.pid)); }
  else if (m.t === 'you') { if (!m.known) editing = false; else if (!known || m.saved) editing = false; known = m.known; render(m.saved); }
  else if (m.t === 'view') {
    deadline = performance.now() + (m.ms ?? 0); view = m.v;
    if (view.screen !== 'lobby' && known) editing = false;
    render();
  } else if (m.t === 'buzz') { buzz(m.ms); document.body.classList.remove('flash'); void document.body.offsetWidth; document.body.classList.add('flash'); }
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
