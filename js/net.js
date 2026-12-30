// Связь телевизора с телефонами. Два способа с одним интерфейсом:
// PeerJS (страница лежит в интернете) и WebSocket (игра запущена с ноутбука).
const PREFIX = 'goryim-ny27-';
const PING = 2000;
const DEAD = 7000;

export async function detectNet() {
  const forced = new URLSearchParams(location.search).get('net');
  if (forced === 'peer') return { mode: 'peer', base: null };
  try {
    const r = await fetch('net.json', { cache: 'no-store' });
    if (r.ok) { const j = await r.json(); if (j.ws) return { mode: 'ws', base: j.url }; }
  } catch { /* обычная страница в интернете */ }
  return { mode: 'peer', base: null };
}

const wsUrl = (room, role) => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?room=${room}&role=${role}`;

// on: { status(text|null), open(conn), msg(conn, data), close(conn) }
export function createHost({ room, mode, on }) {
  const conns = new Set();
  const wrap = (rawSend, rawClose) => {
    const c = {
      last: Date.now(), dead: false,
      send(o) { if (!c.dead) try { rawSend(JSON.stringify(o)); } catch { /* закроется по тишине */ } },
      drop() { if (c.dead) return; c.dead = true; conns.delete(c); try { rawClose(); } catch { /* уже закрыто */ } on.close(c); },
      feed(text) {
        c.last = Date.now();
        let d; try { d = JSON.parse(text); } catch { return; }
        if (!d || typeof d !== 'object') return;
        if (d.t === 'ping') c.send({ t: 'pong' }); else on.msg(c, d);
      },
    };
    conns.add(c); on.open(c);
    return c;
  };
  setInterval(() => { for (const c of [...conns]) if (Date.now() - c.last > DEAD) c.drop(); }, 1000);

  if (mode === 'ws') {
    const start = () => {
      const ws = new WebSocket(wsUrl(room, 'host'));
      const map = new Map();
      ws.onopen = () => on.status(null);
      ws.onmessage = (e) => {
        const m = JSON.parse(e.data);
        if (m.ev === 'open') map.set(m.cid, wrap((s) => ws.send(JSON.stringify({ cid: m.cid, d: s })), () => ws.send(JSON.stringify({ cid: m.cid, close: 1 }))));
        else if (m.ev === 'msg') map.get(m.cid)?.feed(m.d);
        else if (m.ev === 'close') { map.get(m.cid)?.drop(); map.delete(m.cid); }
      };
      ws.onclose = (e) => { if (e.code === 4000) return on.status('Игра открыта в другой вкладке. Обнови страницу, чтобы вернуть её сюда'); on.status('Связь с сервером пропала, подключаюсь…'); for (const c of map.values()) c.drop(); setTimeout(start, 1000); };
    };
    start();
    return;
  }

  let delay = 1000;
  const start = () => {
    const peer = new window.Peer(PREFIX + room, { debug: 1 });
    let again = false;
    const retry = (text) => {
      if (again) return; again = true;
      on.status(text); peer.destroy();
      setTimeout(start, delay); delay = Math.min(delay * 1.5, 6000);
    };
    peer.on('open', () => { delay = 1000; on.status(null); });
    peer.on('connection', (dc) => {
      let c = null;
      dc.on('open', () => { c = wrap((s) => dc.send(s), () => dc.close()); });
      dc.on('data', (s) => c?.feed(s));
      dc.on('close', () => c?.drop());
      dc.on('error', () => c?.drop());
    });
    // Без сервера знакомств старые соединения живут, поэтому просто возвращаемся к нему.
    peer.on('disconnected', () => { if (!peer.destroyed && !again) setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 1500); });
    peer.on('error', (e) => {
      if (e.type === 'unavailable-id') retry('Комната ещё занята прошлым запуском, жду…');
      else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) {
        if (conns.size === 0) retry('Нет связи с интернетом, пробую снова…');
      } else if (e.type === 'browser-incompatible') on.status('Этот браузер не подходит. Открой в Chrome или Edge.');
    });
  };
  start();
}

// on: { state('connecting'|'open'), msg(data) }. Сам переподключается.
export function createClient({ room, mode, on }) {
  let send = null, close = () => {}, last = 0, gen = 0, timer = 0, peer = null;

  const up = (my, s, cl) => { if (my !== gen) { cl(); return; } send = s; close = cl; last = Date.now(); on.state('open'); };
  const down = (my) => { if (my !== gen) return; again(1200); };
  const feed = (text) => { last = Date.now(); const d = JSON.parse(text); if (d.t !== 'pong') on.msg(d); };

  function again(ms) {
    gen++; send = null; try { close(); } catch { /* уже закрыто */ } close = () => {};
    on.state('connecting');
    clearTimeout(timer); timer = setTimeout(connect, ms);
  }
  function connect() {
    const my = ++gen;
    clearTimeout(timer);
    timer = setTimeout(() => { if (my === gen && !send) { peer?.destroy(); peer = null; again(300); } }, 9000);
    if (mode === 'ws') {
      const ws = new WebSocket(wsUrl(room, 'client'));
      ws.onopen = () => up(my, (s) => ws.send(s), () => ws.close());
      ws.onmessage = (e) => { if (my === gen) feed(e.data); };
      ws.onclose = () => down(my);
      return;
    }
    const dial = () => {
      if (my !== gen) return;
      const dc = peer.connect(PREFIX + room, { reliable: true });
      dc.on('open', () => up(my, (s) => dc.send(s), () => dc.close()));
      dc.on('data', (s) => { if (my === gen) feed(s); });
      dc.on('close', () => down(my));
      dc.on('error', () => down(my));
    };
    if (peer && !peer.destroyed && !peer.disconnected && peer.open) { dial(); return; }
    peer?.destroy();
    peer = new window.Peer({ debug: 1 });
    peer.on('open', dial);
    peer.on('error', () => { if (my === gen && !send) { peer?.destroy(); peer = null; again(1500); } });
  }

  setInterval(() => {
    if (!send) return;
    if (Date.now() - last > DEAD) { again(100); return; }
    try { send('{"t":"ping"}'); } catch { again(300); }
  }, PING);
  document.addEventListener('visibilitychange', () => {
    // Экран включили: соединение часто уже мёртвое, проверяем сразу.
    if (document.visibilityState !== 'visible') return;
    if (!send) again(50);
    else { last = Math.min(last, Date.now() - DEAD + 2500); try { send('{"t":"ping"}'); } catch { again(50); } }
  });
  connect();
  return { send(o) { if (!send) return false; try { send(JSON.stringify(o)); return true; } catch { return false; } } };
}
