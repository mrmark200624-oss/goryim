// Комнаты платформера. n — сколько игроков, числа подстраиваются под компанию. Всё в пикселях экрана 1920×1080.
import { range } from '../util.js';
export const F = 940, PW = 58, PH = 72; // пол и размер игрока
const S = (x, y, w, h, o = {}) => ({ x, y, w, h, on: true, ...o });
const floor = (x1, x2) => S(x1, F, x2 - x1, 200, { ground: 1 });
const door = (x = 1740, y = F) => ({ x, y: y - 130, w: 100, h: 130, open: false });
const key = (x, y) => ({ x, y, by: null });
const plate = (x, y = F, w = 110) => ({ x, y: y - 14, w, h: 14, down: false });
const spikes = (x, w, y = F) => ({ x, y: y - 26, w, h: 26 });

export const ROOMS = {
  tower: { name: 'Живая лестница', rule: 'Встаньте друг другу на головы', build(n) {
    const k = Math.min(n - 1, n >= 5 ? 3 : 2), h = 108 + PH * k, wall = S(1100, F - h, 70, h, { gate: 1 }), solids = [floor(0, 1920), wall], p = plate(1330);
    if (k === 3) solids.push(S(820, F - 96, 210, 96, { crate: 1 })); // приступка: без неё четвёртому не залезть
    return { solids, plates: [p], key: key(1560, F - 110), door: door(), k, tick() { if (p.down) wall.sink = 1; } };
  } },
  box: { name: 'Навались!', rule: 'Толкайте все вместе', build(n, rng) {
    const x = Math.round(range(rng, 820, 900));
    return { solids: [floor(0, x), S(x, F + 100, 404, 100, { ground: 1 }), floor(x + 404, 1920)], spikes: [spikes(x, 404, F + 100)], boxes: [{ x: 440, y: F - 100, w: 396, h: 100, need: n, label: 1 }], key: key(x + 560, F - 130), door: door(), pit: x };
  } },
  plates: { name: 'Кто держит кнопки?', rule: 'Все стоят на кнопках, один бежит', build(n) {
    const c = Math.max(1, Math.min(n - 1, 4)), gate = S(1330, F - 420, 60, 420, { gate: 1 }), solids = [floor(0, 1920), gate], plates = [];
    if (n === 1) gate.on = false;
    for (let i = 0; i < c; i++) { const x = 440 + i * 215, up = i % 2; if (up) solids.push(S(x - 25, F - 128, 160, 34, { shelf: 1 })); plates.push(plate(x, up ? F - 128 : F)); }
    const last = plate(1520); plates.push(last);
    return { solids, plates, hold: c, key: key(1640, F - 130), door: door(1770), tick() { if (last.down) last.latch = true; gate.sinking = last.latch || plates.slice(0, c).every((q) => q.down); } };
  } },
  bridge: { name: 'Мост на доверии', rule: 'Мост есть, пока кто-то жмёт кнопку', build(n) {
    const br = S(720, F, 480, 30, { bridge: 1 }), a = plate(440), b = plate(1330);
    return { solids: [floor(0, 720), br, floor(1200, 1920)], plates: [a, b], key: key(1560, F - 120), door: door(), tick() { br.on = a.down || b.down || n === 1; } };
  } },
  lift: { name: 'Лифт для своих', rule: 'Поедет, только когда влезут все', build(n) {
    const w = PW * Math.ceil(n * 0.6) + 26, x = 1000 - w, top = F - 430, lift = S(x, F, w, 30, { lift: 1, need: n });
    return { solids: [floor(0, x), S(x, F + 30, w, 170, { ground: 1 }), lift, S(1000, top, 920, 640, { ground: 1 })], key: key(1330, top - 120), door: door(1740, top), top,
      tick(w2, dt) { lift.need = w2.below(top); lift.have = w2.riders(lift); w2.lift(lift, (lift.have >= lift.need ? -170 : 230) * dt, top, F); } };
  } },
  sleep: { name: 'Дед проснётся!', rule: 'Открыл глаза — замри на земле', build(n, rng) {
    const a = range(rng, 480, 560), b = range(rng, 860, 960), c = range(rng, 1240, 1300);
    return { solids: [floor(0, 1920), S(a, F - 96, 120, 96, { crate: 1 }), S(b, F - 140, 90, 140, { crate: 1 }), S(c, F - 96, 160, 96, { crate: 1 })], key: key(b + 45, F - 250), door: door(1560), grandpa: { st: 'sleep', left: 3000, t: 0 } };
  } },
  icicle: { name: 'Сосульки', rule: 'Смотри вверх, беги вперёд', build(n, rng) {
    const g1 = range(rng, 560, 640), g2 = range(rng, 1080, 1180);
    return { solids: [floor(0, g1), floor(g1 + 160, g2), floor(g2 + 170, 1920)], key: key((g1 + 170 + g2) / 2, F - 130), door: door(), rain: { x1: 340, x2: 1660, every: 900 } };
  } },
  rope: { name: 'Одна гирлянда', rule: 'Вы связаны. Упал один — летят все', build(n, rng) {
    const g1 = range(rng, 600, 680), g2 = range(rng, 1160, 1230);
    return { solids: [floor(0, g1), floor(g1 + 150, g2), floor(g2 + 170, 1920), S(g1 + 330, F - 90, 110, 90, { crate: 1 })], key: key(g1 + 385, F - 200), door: door(), rope: 200, all: 1 };
  } },
  giant: { name: 'Один на всех', rule: 'Каждому досталась одна кнопка', build(n, rng) {
    const g1 = range(rng, 560, 620), st = range(rng, 1000, 1060);
    return { solids: [floor(0, g1), floor(g1 + 170, 1400), floor(1560, 1920), S(st, F - 110, 150, 110, { crate: 1 })], key: key(st + 75, F - 300), door: { ...door(1730), y: F - 200, h: 200, w: 140 }, giant: 1 };
  } },
  crumble: { name: 'Тонкий лёд', rule: 'Не стой: льдины тают', build(n, rng) {
    const solids = [floor(0, 400), floor(1560, 1920)]; let y = F;
    for (let i = 0; i < 8; i++) { y = Math.max(F - 210, Math.min(F, y + range(rng, -80, 60))); solids.push(S(425 + i * 142, Math.round(y), 116, 34, { thin: 1, t: 0 })); }
    return { solids, key: key(425 + 4 * 142 + 58, y - 160), door: door() };
  } },
  ball: { name: 'Снежный ком', rule: 'Прыгай через ком', build(n, rng) {
    const g1 = range(rng, 760, 900);
    return { solids: [floor(0, g1), floor(g1 + 160, 1920)], key: key(g1 + 330, F - 150), door: door(1760), roll: { every: 3300, r: 46, v: 430 }, pit: g1 };
  } },
};
