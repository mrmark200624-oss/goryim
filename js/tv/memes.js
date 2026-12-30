// Мем-вставки. Свои шаблоны, лица — самих игроков.
import { W, H, ease, pop } from './kit.js';
import { INK } from '../draw.js';
import { sfx } from '../sound.js';
const SOUND = { rip: 'bruh', hero: 'horn', wow: 'horn', wanted: 'boom', zoom: 'boom', fiasco: 'sad', news: 'honk' };

const SAY = {
  rip: ['Помянем', 'Минус один', 'Плавает как утюг', 'Ушёл в закат', 'Вода бодрит'],
  hero: ['Гордость подъезда', 'Мамина радость', 'Сотрудник месяца', 'Вот это кадр'],
  fiasco: ['Это фиаско', 'Приехали', 'Занавес', 'Ну вот и всё', 'А счастье было так близко'],
  zoom: ['Палево', 'Это не я', 'Щас бы исчезнуть', 'Меня тут нет'],
  news: ['салат сгорел', 'гусь объявил голодовку', 'на кухне никто никого не слышит', 'соседи вызвали пожарных', 'кот даёт показания'],
  wow: ['Вот это голос!', 'Машина!', 'Соседи в курсе', 'Уважаемо'],
  wanted: ['врёт и не краснеет', 'рисует как курица лапой', 'опасен с карандашом'],
};
const bag = {};
const say = (t) => { if (!bag[t]?.length) bag[t] = [...SAY[t]].sort(() => Math.random() - 0.5); return bag[t].pop(); };

export function createMemes(k) {
  const { ctx, b } = k; let list = [];
  const FULL = { zoom: 0.95, fiasco: 2.6 };
  const card = (w, h, c) => { b.r(-w / 2 + 12, -h / 2 + 14, w, h, 18, '#0006', 0); b.r(-w / 2, -h / 2, w, h, 18, c, 8); };
  const gray = (fn) => { ctx.save(); ctx.filter = 'grayscale(1) contrast(1.15)'; fn(); ctx.restore(); };

  const T = {
    rip(m) { // чёрно-белый портрет, свеча и мандарин
      card(380, 480, '#1B1826'); b.r(-140, -205, 280, 290, 8, '#C9CAD6', 7);
      ctx.save(); ctx.beginPath(); ctx.rect(-136, -201, 272, 282); ctx.clip(); gray(() => k.santa(m.p, 0, 175, 330, { noShadow: 1 })); ctx.restore();
      b.p('M-146 30 L-66 90 M146 30 L66 90', null, 26); b.r(-168, 60, 26, 70, 4, '#fff', 5); k.flame(-155, 58, 26, 50, 1); k.at(160, 100, 0.34, 0, () => k.mandarin(0, 0, 100, { calm: 1 }));
      k.text(m.text, 0, 170, 46, '#fff', { align: 'center', middle: 1, dela: 1, w: 340, lines: 2 });
    },
    hero(m) {
      card(400, 500, '#FFC83D'); b.r(-160, -170, 320, 300, 10, '#FF3B4E', 7); ctx.save(); ctx.beginPath(); ctx.rect(-156, -166, 312, 292); ctx.clip(); for (let i = 0; i < 12; i++) b.p(`M0 -20 L${(Math.cos(i * 0.52) * 400).toFixed(0)} ${(Math.sin(i * 0.52) * 400).toFixed(0)} L${(Math.cos(i * 0.52 + 0.26) * 400).toFixed(0)} ${(Math.sin(i * 0.52 + 0.26) * 400).toFixed(0)}Z`, '#FF6B5E', 0); k.santa(m.p, 0, 122, 270, { noShadow: 1, arms: 1 }); ctx.restore();
      k.text(m.p.name, 0, -206, 40, INK, { align: 'center', middle: 1, bold: 1, w: 350 }); k.text(m.text, 0, 190, 46, INK, { align: 'center', middle: 1, dela: 1, w: 360, lines: 2 });
    },
    wow(m) { card(400, 150, '#3DDC97'); k.at(-130, 62, 1, -0.1, () => k.santa(m.p, 0, 0, 170, { noShadow: 1, arms: 1 })); k.text(m.text, 60, 0, 40, INK, { align: 'center', middle: 1, dela: 1, w: 240, lines: 2 }); },
    wanted(m) {
      card(440, 600, '#F1D9A6'); b.p('M-190 -270 H190 M-190 270 H190', null, 5, '#8A6233'); k.text('Разыскивается', 0, -225, 50, '#5C3520', { align: 'center', middle: 1, dela: 1, w: 380 });
      b.r(-165, -180, 330, 320, 4, '#E3C184', 6, '#5C3520'); ctx.save(); ctx.beginPath(); ctx.rect(-161, -176, 322, 312); ctx.clip(); ctx.filter = 'sepia(.7)'; k.santa(m.p, 0, 210, 370, { noShadow: 1 }); ctx.restore();
      k.text(m.p.name, 0, 178, 44, '#5C3520', { align: 'center', middle: 1, bold: 1, w: 380 }); k.text(m.text, 0, 232, 34, '#5C3520', { align: 'center', middle: 1, w: 390, lines: 2 });
    },
  };

  const full = {
    zoom(m, u) { // резкий наезд на лицо
      const z = 900 + Math.floor(u * 3) * 520; k.fill('#1B1030'); k.rays(W / 2, H / 2, '#FF3B4E', 24, 0.5);
      k.santa(m.p, W / 2 + Math.sin(k.t * 60) * 5, H / 2 + z * 0.61, z, { noShadow: 1 });
      const g = ctx.createRadialGradient(W / 2, H / 2, 380, W / 2, H / 2, 1150); g.addColorStop(0, '#00000000'); g.addColorStop(1, '#000'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (u > 0.45) k.title(m.text, W / 2, 930, 150, '#fff', { w: 1600 });
    },
    fiasco(m, u) {
      k.fill('#26242E'); gray(() => { k.rays(W / 2, 560, '#fff', 14, 0.12); k.santa(m.p, W / 2, 960, 760, { noShadow: 1, rot: 0.12, dizzy: k.t }); });
      k.rect(0, 0, W, 130, 0, '#000'); k.rect(0, H - 130, W, 130, 0, '#000'); if (u > 0.2) k.title(m.text, W / 2, 210, 130, '#fff', { w: 1500 });
    },
  };

  return {
    clear: () => { list = []; },
    add(type, p, o = {}) {
      if (list.length > 2) return;
      const busy = FULL[type] && list.some((m) => FULL[m.type]); if (busy) return;
      list.push({ type, p, text: o.text ?? say(type), t0: k.t + (o.delay ?? 0), dur: o.dur ?? FULL[type] ?? 2.8, side: o.side ?? (Math.random() < 0.5 ? -1 : 1), y: o.y ?? 640, s: o.s ?? 1 });
    },
    draw() {
      list = list.filter((m) => k.t < m.t0 + m.dur);
      for (const m of list) {
        const e = k.t - m.t0; if (e < 0) continue; if (!m.rung) { m.rung = 1; sfx(SOUND[m.type]); } const u = e / m.dur, out = ease((m.dur - e) / 0.25);
        if (full[m.type]) { ctx.globalAlpha = Math.min(1, out + 0.01); full[m.type](m, u); ctx.globalAlpha = 1; continue; }
        if (m.type === 'news') {
          const x = (1 - pop(e / 0.4) * out) * -W; k.rect(x, 930, W, 110, 0, '#D61F45'); k.rect(x, 922, W, 10, 0, '#fff'); b.r(x + 40, 946, 250, 78, 10, '#fff', 0); k.text('Срочно', x + 165, 985, 46, '#D61F45', { align: 'center', middle: 1, dela: 1 });
          k.text(`${m.p.name}: ${m.text}`, x + 330, 985, 54, '#fff', { middle: 1, bold: 1, w: 1500 }); continue;
        }
        const x = m.side < 0 ? 240 : W - 240; k.at(x + m.side * 600 * (1 - pop(e / 0.35) * out), m.y, m.s, m.side * 0.07 + Math.sin(k.t * 2) * 0.02, () => T[m.type](m));
      }
    },
  };
}

// Звания вечера по накопленной статистике.
const TITLES = [
  ['falls', 'Поплавок', 'Ныряний'], ['booms', 'Мандарин в лицо', 'Взрывов'], ['caught', 'Палево года', 'Спалился раз'],
  ['lies', 'Врун высшей пробы', 'Обманов'], ['shout', 'Лужёная глотка', 'Команд'], ['kills', 'Гроза льдины', 'Утоплено'],
];
export function titles(players) {
  const out = {}, used = new Set();
  const all = [];
  for (const p of players) for (const [key, name, unit] of TITLES) { const n = p.st?.[key] ?? 0; if (n) { const max = Math.max(...players.map((q) => q.st?.[key] ?? 0)); all.push({ id: p.id, key, name, unit, n, w: n / max + (key === 'shout' ? -0.3 : 0) + n * 0.01 }); } }
  for (const x of all.sort((a, z) => z.w - a.w)) if (!out[x.id] && !used.has(x.key)) { out[x.id] = x; used.add(x.key); }
  for (const p of players) out[p.id] ??= { name: 'Тихий омут', unit: 'Подозрений', n: 1 };
  return out;
}
