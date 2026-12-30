import { pick } from './util.js';

// Колода карточек: сначала свои, потом готовые, без повторов, пока не кончатся.
export class Pools {
  constructor(base, saved) {
    this.base = base;
    this.own = saved?.own ?? { words: [], commands: [], topics: [] };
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

  // Случайная карточка без отметки «использована».
  peek(kind, rng) { return pick([...this.own[kind], ...this.base[kind]], rng); }

  // Для кухни нужно много карточек сразу: все свои и добор готовыми.
  many(kind, n, rng, maxOwn = Math.ceil(n / 2)) {
    const seen = new Set();
    const out = [];
    const take = (src, limit) => {
      const l = [...src];
      while (l.length && out.length < limit) {
        const c = l.splice(Math.floor(rng() * l.length), 1)[0];
        const k = c.text.toLowerCase();
        if (!seen.has(k)) { seen.add(k); out.push(c.text); }
      }
    };
    take(this.own[kind], maxOwn);
    take(this.base[kind], n);
    return out;
  }
}
