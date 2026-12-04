// ПОДСТАВНАЯ ПЛОЩАДКА для проверки рабочей версии (src/ui/liaison.js) харнессом: build/liaison-preview.html.
// Делает то, что на настоящем листе делает площадка: window.claude.use('room' | 'db' | 'user').
// Записка «уходит» в window.__sent; на записку через две с половиной секунды «канцелярия» отвечает сама:
// если в записке есть слово fix или «правь» и на бумаге открыт текст с ключом — ответ несёт правку этого текста,
// если есть «к <id>» латиницей (go am_door) — перенос. Только для проверки: в игру и на лист не идёт.
(function () {
  const docs = new Map(), subs = [];
  const snapDoc = (path, data) => ({ id: path.split('/').pop(), exists: data !== undefined, data: () => data, metadata: { fromCache: false, hasPendingWrites: false } });
  const inColl = (coll, path) => path.startsWith(coll + '/') && path.slice(coll.length + 1).indexOf('/') < 0;
  function notify(path, type) {
    for (const s of subs) if (inColl(s.coll, path)) s.fire([{ type, path }]);
  }
  function query(coll, order = null, lim = 1000) {
    const q = {
      path: coll,
      orderBy: (f, dir = 'asc') => query(coll, [f, dir], lim),
      limit: n => query(coll, order, n),
      where: () => q,
      list() {
        let all = [...docs.entries()].filter(([p]) => inColl(coll, p)).map(([p, d]) => snapDoc(p, d));
        if (order) all.sort((a, b) => ((a.data()[order[0]] > b.data()[order[0]]) - (a.data()[order[0]] < b.data()[order[0]])) * (order[1] === 'desc' ? -1 : 1));
        else all.sort((a, b) => (a.id > b.id) - (a.id < b.id));
        return all.slice(0, lim);
      },
      get: async () => { const l = q.list(); return { docs: l, size: l.length, empty: !l.length, docChanges: () => l.map(doc => ({ type: 'added', doc })) }; },
      onSnapshot(next) {
        const s = { coll, fire: ch => { const l = q.list(); next({ docs: l, size: l.length, empty: !l.length, docChanges: () => ch.map(c => ({ type: c.type, doc: snapDoc(c.path, docs.get(c.path)) })) }); } };
        subs.push(s);
        setTimeout(() => s.fire(q.list().map(d => ({ type: 'added', path: coll + '/' + d.id }))), 30);
        return () => { const i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1); };
      },
      doc: id => doc(coll + '/' + (id || 'x' + Math.random().toString(36).slice(2, 10))),
      add: async data => { const d = q.doc(); await d.set(data); return d; },
    };
    return q;
  }
  function doc(path) {
    return {
      id: path.split('/').pop(), path,
      get: async () => snapDoc(path, docs.get(path)),
      set: async data => { const was = docs.has(path); docs.set(path, JSON.parse(JSON.stringify(data))); notify(path, was ? 'modified' : 'added'); if (inColl('notes', path)) autoReply(docs.get(path)); },
      update: async data => { docs.set(path, { ...(docs.get(path) || {}), ...data }); notify(path, 'modified'); },
      delete: async () => { docs.delete(path); },
      collection: sub => query(path + '/' + sub),
    };
  }
  const db = { doc, collection: c => query(c) };
  let rn = 0;
  function autoReply(note) {
    setTimeout(() => {
      const r = { to: note.id, n: note.n, ts: Date.now(), text: `вх. № ${note.n}. рассмотрено. проверка связи: слышно.` };
      const key = note.open && note.open.keys && note.open.keys[0];
      if (/fix|правь/i.test(note.text || '') && key) {
        r.patches = [{ key, text: 'ПРОВЕРКА: текст заменён ответом канцелярии. Прежний лежит в исходниках.' }];
        r.text = `вх. № ${note.n}. исправлено: ${key}.`;
      }
      const go = /\bgo ([a-z_0-9]+)/i.exec(note.text || '');
      if (go) { r.goto = go[1]; r.text = `вх. № ${note.n}. перенос: ${go[1]}.`; }
      doc('replies/r' + String(++rn).padStart(4, '0')).set(r);
    }, 2500);
  }
  window.__sent = []; window.__presence = null; window.__docs = docs;
  // ?resume=x,y — будто лист обновился под рукой: в памяти листа свежее место странника
  const rs = /[?&]resume=(\d+),(\d+)/.exec(location.search);
  if (rs) try { localStorage.setItem('ardet_liaison', JSON.stringify({ n: 3, seen: {}, hist: [['t', 'вх. № 3. рассмотрено.']], here: { where: 'street', x: +rs[1], y: +rs[2] }, at: Date.now() })); } catch (e) {}
  // ?dbg — что ушло «в разговор» и что знает площадка о страннике: мелко в углу, чтобы видеть на снимке харнесса
  if (/[?&]dbg\b/.test(location.search)) setInterval(() => {
    let el = document.getElementById('mockdbg');
    if (!el) { el = document.createElement('pre'); el.id = 'mockdbg'; el.style.cssText = 'position:fixed;left:6px;top:6px;z-index:9999;margin:0;padding:4px 6px;max-width:560px;white-space:pre-wrap;background:rgba(0,0,0,.8);color:#9c9;font:10px/1.25 monospace;pointer-events:none'; document.body.appendChild(el); }
    const last = window.__sent[window.__sent.length - 1];
    const enc = last ? new TextEncoder().encode(JSON.stringify(last.data)).length : 0;
    const shots = [...docs.keys()].filter(k => k.startsWith('shots/')).map(k => k + ' ' + Math.round((docs.get(k).jpg || '').length / 1024) + 'K');
    el.textContent = 'sent ' + window.__sent.length + (last ? ' · ' + enc + ' b · deliver=' + last.opts.deliver + '\n' + JSON.stringify(last.data).slice(0, 700) : '')
      + '\npresence ' + JSON.stringify(window.__presence) + '\ndocs ' + [...docs.keys()].filter(k => !k.startsWith('shots/')).join(' ') + ' ' + shots.join(' ');
  }, 500);
  const room = {
    canSendToClaudeSession: async () => 'available',
    sendToClaudeSession: async (data, opts) => { window.__sent.push({ data, opts: { ...opts, onStatus: undefined } }); return { to: 'pane' }; },
    presence: async p => { window.__presence = { ...(window.__presence || {}), ...p }; },
    emit: async () => {}, on: () => () => {}, peers: () => [], onPeers: () => () => {}, connected: () => true, onConnection: () => () => {},
  };
  const user = { id: async () => 'u_mock', canEdit: async () => true, isOwner: async () => true };
  const caps = { room, db, user };
  window.claude = { use: name => new Promise(res => setTimeout(() => res(caps[name] || null), 50)) };
})();
