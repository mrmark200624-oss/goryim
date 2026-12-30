import { pick, shuffle } from './util.js';

// Колода карточек: сначала свои, потом готовые, без повторов, пока не кончатся.
export class Pools {
  constructor(base, saved) {
    this.base = base;
    this.own = saved?.own ?? { words: [], topics: [] };
    this.used = new Set(saved?.used ?? []);
  }
  dump() { return { own: this.own, used: [...this.used] }; }

  add(kind, text, author, name) {
    const list = this.own[kind];
    if (!list || !text) return false;
    const low = text.toLowerCase();
    if (list.some((c) => c.text.toLowerCase() === low)) return false;
    if (list.length >= 120) return false;
    list.push({ text, author, name });
    return true;
  }

  #key(kind, c) { return kind + ':' + c.text.toLowerCase(); }

  draw(kind, rng, ok = () => true) {
    const fresh = (l) => l.filter((c) => ok(c) && !this.used.has(this.#key(kind, c)));
    let list = fresh(this.own[kind]);
    if (!list.length) list = fresh(this.base[kind]);
    if (!list.length) {
      for (const k of [...this.used]) if (k.startsWith(kind + ':')) this.used.delete(k);
      list = fresh([...this.own[kind], ...this.base[kind]]);
    }
    const c = pick(list, rng);
    this.used.add(this.#key(kind, c));
    return c;
  }

  // Несколько вещей из списка: сначала те, которых за вечер ещё не было.
  turn(kind, list, n, rng) {
    const key = (x) => kind + '#' + x, fresh = shuffle(list.filter((x) => !this.used.has(key(x))), rng), old = shuffle(list.filter((x) => this.used.has(key(x))), rng);
    if (fresh.length < n) for (const x of list) this.used.delete(key(x));
    const out = [...fresh, ...old].slice(0, n); for (const x of out) this.used.add(key(x)); return shuffle(out, rng);
  }

  // Случайная карточка без отметки «использована».
  peek(kind, rng) { return pick([...this.own[kind], ...this.base[kind]], rng); }

}
