// ═══════════════════════════════════════
// СВЯЗЬ С КАНЦЕЛЯРИЕЙ — рабочая версия игры для автора (слово автора 4.12: «интерактивная версия,
// чтобы я играл и писал тебе текст, а ты принимал правки и писал ответ от терминала»).
// Игра открыта листом рядом с разговором автора и помощника. Клавиша Ё (`) или кнопка ❯ в углу —
// строка внизу кадра. Enter — записка уходит в разговор: слова автора и то, что в эту минуту перед
// ним (где стоит, у какого места, что открыто на бумаге, ключи этого текста в каталоге правки —
// ui/editor.js). Ответ приходит строкой терминала, зелёным, там же; принятая правка текста встаёт
// в мир сразу, без пересборки. Правка рукой — F2: сохранённый текст уходит той же дорогой дословно.
//
// Провода (площадка листа, window.claude.use):
//   room.sendToClaudeSession — записка в разговор; площадка сама спрашивает автора «отправить?»;
//   db notes/<id>            — та же записка целиком; shots/<id> — кадр: не теряется, если разговор закрыт;
//   db replies/<id>          — ответы помощника: { to, text, ts, patches: [{ key, text }], goto };
//   room.presence            — где странник и что открыто: площадка прикладывает к словам автора.
// Вне листа (сайт, обычная сборка) модуль спит: window.ARDET_LIAISON не задан — ни клавиши, ни кнопки.
// Чистые части (clean, payload, accept, parseLine) — без DOM: test/liaison.mjs.
// ═══════════════════════════════════════

export const NOTE_MAX = 1500;      // знаков в записке
export const SEND_MAX = 3800;      // байт JSON в разговор (площадка берёт до 4096)
export const KEEP = 40;            // строк переписки помнит лист
const LS = 'ardet_liaison';

// площадка не берёт управляющие и невидимые знаки — убираем; перенос строки и табуляция остаются
// знаки, которых площадка не берёт (класс собран из номеров: в исходнике таких знаков нет)
const BAD = new RegExp('[' + [[0, 8], [11, 12], [14, 31], [127, 159], [173, 173], [0x61c, 0x61c], [0x200b, 0x200f], [0x2028, 0x202e],
  [0x2060, 0x206f], [0xfeff, 0xfeff], [0xfff9, 0xfffb], [0xe000, 0xf8ff]]
  .map(([a, b]) => '\\u' + a.toString(16).padStart(4, '0') + (b > a ? '-\\u' + b.toString(16).padStart(4, '0') : '')).join('') + ']', 'g');
export function clean(s, max = 4000) {
  return String(s == null ? '' : s).replace(/\r\n?/g, '\n').replace(BAD, '').slice(0, max);
}
export function bytes(s) {
  let n = 0;
  for (const ch of String(s)) { const c = ch.codePointAt(0); n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; }
  return n;
}
const short = (s, n) => { const a = Array.from(String(s)); return a.length <= n ? a.join('') : a.slice(0, Math.max(0, n - 1)).join('') + '…'; };

// номер входящего → имя документа
export const noteId = (n, salt = '') => 'n' + String(n).padStart(4, '0') + (salt ? '-' + salt : '');

// записка для разговора. note: { n, id, text, kind, here, paper, key, build }
//   here  — { where, x, y, ring, side, near: { id, name, d }, thing, ens }
//   paper — { kind: 'look'|'dlg', id, title, page, keys: [...], text }
// Влезает в SEND_MAX: сперва режется приложенный текст бумаги, потом сама записка; cut — «целиком в db».
export function payload(note) {
  const h = note.here || {}, pp = note.paper || null;
  const nearName = h.near && h.near.name ? ` · у «${short(clean(h.near.name, 60), 40)}»` : '';
  const p = {
    label: clean(`Ardet · вх. № ${note.n}${nearName}`, 110),
    kind: note.kind || 'ardet-note',
    id: note.id, n: note.n,
    text: clean(note.text, NOTE_MAX),
    where: h.where || 'street',
  };
  if (Array.from(clean(note.text, 20000)).length > NOTE_MAX) p.cut = 1;
  if (Number.isFinite(h.x)) { p.x = h.x; p.y = h.y; }
  if (Number.isFinite(h.ring)) p.ring = h.ring;
  if (h.side) p.side = h.side;
  if (h.near && h.near.id) p.near = { id: clean(h.near.id, 80), name: clean(h.near.name || '', 80), d: h.near.d | 0 };
  if (h.thing) p.thing = clean(h.thing, 80);
  if (h.ens) p.ens = clean(h.ens, 40);
  if (note.key) p.key = clean(note.key, 120);
  if (pp) {
    p.open = { kind: pp.kind };
    if (pp.id) p.open.id = clean(pp.id, 80);
    if (pp.title) p.open.title = clean(pp.title, 80);
    if (pp.page) p.open.page = clean(pp.page, 12);
    if (pp.keys && pp.keys.length) p.open.keys = pp.keys.slice(0, 3).map(k => clean(k, 120));
    if (pp.text) p.open.text = clean(pp.text, 1200);
  }
  if (note.build) p.build = clean(note.build, 40);
  const size = () => bytes(JSON.stringify(p));
  let guard = 0;
  while (size() > SEND_MAX && guard++ < 60) {
    p.cut = 1;
    const ot = p.open && p.open.text ? Array.from(p.open.text) : null;
    if (ot && ot.length > 80) { p.open.text = ot.slice(0, Math.floor(ot.length * 0.8)).join('') + '…'; continue; }
    if (ot) { delete p.open.text; continue; }
    const tx = Array.from(p.text);
    if (tx.length <= 40) break;
    p.text = tx.slice(0, Math.floor(tx.length * 0.85)).join('') + '…';
  }
  return p;
}

// ответ из db: показывать ли и какие правки ставить.
//   seen    — { id: метка ответа, показанная в прошлый раз }
//   builtAt — когда собран лист (мс): правка старше сборки уже в сборке, её не трогаем
export function accept(id, r, seen = {}, builtAt = 0) {
  if (!r || typeof r !== 'object') return { show: false, patches: [], mark: 0 };
  const ts = +r.ts || 0, mark = Math.max(ts, +r.rev || 0) || 1;
  const patches = ts > builtAt && Array.isArray(r.patches)
    ? r.patches.filter(p => p && typeof p.key === 'string' && typeof p.text === 'string') : [];
  const show = typeof r.text === 'string' && !!r.text.trim() && (seen[id] || 0) < mark;
  return { show, patches, mark, goto: show ? r.goto || null : null };
}

// строка автора: «/к am_door», «/где», «/правка», «/кадр» — дела листа; прочее — записка
export function parseLine(raw) {
  const s = String(raw || '').trim();
  if (!s) return { cmd: 'empty' };
  const m = /^\/\s*([a-zа-яё?]+)\s*(.*)$/i.exec(s);
  if (!m) return { cmd: 'note', text: s };
  const w = m[1].toLowerCase(), arg = m[2].trim();
  if (['к', 'k', 'at', 'go', 'to', 'иди'].includes(w)) return { cmd: 'goto', arg };
  if (['где', 'where', 'gde'].includes(w)) return { cmd: 'where' };
  if (['правка', 'edit', 'f2'].includes(w)) return { cmd: 'edit' };
  if (['?', 'help', 'помощь', 'справка'].includes(w)) return { cmd: 'help' };
  return { cmd: 'note', text: s };
}

// ── всё ниже — лист в браузере ──
const WHO = { s: 'странник', t: 'терминал' };
const SIDE = { north: 'север', south: 'юг', east: 'восток', west: 'запад', plain: 'равнина' };
const NOTE_LIKE = /[а-яё]/i;        // в окне терминала: строка со словами по-русски или в несколько слов — записка, не команда
const TYPE_MS = 18;                 // терминал печатает: мс на знак
const HOLD_MS = 9000;               // ответ стоит в кадре, потом уходит (строка открыта — стоит)
let api = null, room = null, db = null, canSend = 'off';
let root = null, linesEl = null, field = null, hintEl = null, btn = null;
let open = false, hist = [], typing = null, hideAt = 0, idle = 0;
let atOpen = null;              // место и бумага — в миг, когда открыли строку: к ним записка и относится (пока пишут, мир идёт)
const pending = new Set();      // записки без ответа: лампа на кнопке мигает
let mem = { n: 0, seen: {}, hist: [], here: null, at: 0 };
const builtAt = () => (typeof window !== 'undefined' && +window.ARDET_BUILT_AT) || 0;
export const liaisonOn = () => typeof window !== 'undefined' && !!window.ARDET_LIAISON;
export const isLiaisonOpen = () => open;

function load() {
  try { const m = JSON.parse(localStorage.getItem(LS) || 'null'); if (m && typeof m === 'object') mem = { ...mem, ...m }; } catch (e) { /* память листа пуста */ }
  if (!mem.seen || typeof mem.seen !== 'object') mem.seen = {};
  hist = Array.isArray(mem.hist) ? mem.hist.filter(l => Array.isArray(l) && WHO[l[0]]).slice(-KEEP) : [];
}
function save() {
  mem.hist = hist.slice(-KEEP);
  try { localStorage.setItem(LS, JSON.stringify(mem)); } catch (e) { /* не записалось — живём без памяти */ }
}

function css() {
  const s = document.createElement('style');
  s.textContent = `
  #liaison{position:fixed;left:50%;bottom:max(10px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(700px,94vw);
    z-index:350;display:none}
  #liaison.on{display:block}
  #liaison .ln{display:flex;gap:12px;align-items:baseline;margin-top:2px;padding:4px 14px 5px;background:rgba(13,11,10,.88);
    color:#D9CFB8;white-space:pre-wrap;transition:opacity .35s}
  #liaison .ln.old{opacity:.5}
  #liaison .who{flex:0 0 82px;text-align:right;font:9px var(--font-pixel);letter-spacing:1px;color:#8A8D8F;text-transform:uppercase}
  #liaison .tx{flex:1;min-width:0;font:16px/1.32 Literata,'PT Serif',Georgia,serif;overflow-wrap:anywhere}
  #liaison .ln.t .tx{font:21px/1.05 'VT323',monospace;color:#3fae3f;letter-spacing:.02em}
  #liaison .ln.t .who{color:#3fae3f}
  #liaison .tx.typing::after{content:'▌';animation:dispatchCaret 1s steps(1) infinite}
  #liaison .in{display:none}
  #liaison.open .in{display:flex}
  #liaison textarea{flex:1;min-width:0;display:block;background:transparent;border:none;border-bottom:1px solid rgba(63,174,63,.45);outline:none;
    resize:none;color:#D9CFB8;caret-color:#3fae3f;font:16px/1.32 Literata,'PT Serif',Georgia,serif;padding:0 0 2px}
  #liaison .hint{display:none;margin-top:2px;padding:3px 14px 4px 108px;background:rgba(13,11,10,.88);font:15px/1.15 VT323,monospace;
    letter-spacing:.03em;color:#8A8D8F}
  #liaison.open .hint{display:block}
  #liaisonBtn{position:fixed;left:max(10px,env(safe-area-inset-left,0px));bottom:max(10px,env(safe-area-inset-bottom,0px));z-index:349;
    min-width:30px;height:26px;padding:0 7px;background:rgba(13,11,10,.72);border:1px solid rgba(63,174,63,.45);color:#3fae3f;
    font:20px/1 VT323,monospace;cursor:pointer}
  #liaisonBtn.wait{animation:liaisonLamp 1.4s steps(1) infinite}
  #txed-export{display:none}
  #liaisonBtn.off{border-color:rgba(138,141,143,.45);color:#8A8D8F}
  @keyframes liaisonLamp{50%{background:rgba(63,174,63,.35)}}
  @media (max-width:768px),(pointer:coarse){#liaison .tx,#liaison textarea{font-size:14px}#liaison .ln.t .tx{font-size:18px}}
  /* сенсорный экран: внизу слева — стик хода; кнопка — наверху, под ⋯ (У6 прогонов 21.12); подписи «кто» — не мельче 9 px */
  @media (pointer:coarse){#liaisonBtn{top:calc(60px + env(safe-area-inset-top,0px));bottom:auto}}
  @media (pointer:coarse){#liaisonBtn::after{content:'';position:absolute;inset:-5px -6px -13px}}
  @media (prefers-reduced-motion:reduce){#liaison .tx.typing::after,#liaisonBtn.wait{animation:none}}`;
  document.head.appendChild(s);
}

function build() {
  css();
  root = document.createElement('div'); root.id = 'liaison';
  linesEl = document.createElement('div');
  const row = document.createElement('div'); row.className = 'ln s in';
  const who = document.createElement('span'); who.className = 'who'; who.textContent = WHO.s;
  field = document.createElement('textarea'); field.rows = 1; field.maxLength = NOTE_MAX; field.spellcheck = false;
  field.setAttribute('aria-label', 'записка в канцелярию');
  row.append(who, field);
  hintEl = document.createElement('div'); hintEl.className = 'hint';
  root.append(linesEl, row, hintEl);
  for (const ev of ['pointerdown', 'mousedown', 'click', 'touchstart', 'contextmenu']) root.addEventListener(ev, e => e.stopPropagation());
  root.addEventListener('click', () => { if (open) focus(); else show(); });
  field.addEventListener('input', grow);
  document.body.appendChild(root);
  btn = document.createElement('button'); btn.id = 'liaisonBtn'; btn.type = 'button'; btn.textContent = '>_';
  btn.title = 'записка в канцелярию (Ё)'; btn.setAttribute('aria-label', 'записка в канцелярию');
  for (const ev of ['pointerdown', 'mousedown', 'touchstart']) btn.addEventListener(ev, e => e.stopPropagation());
  btn.addEventListener('click', e => { e.stopPropagation(); toggle(); });
  document.body.appendChild(btn);
}
function focus() { try { field.focus(); } catch (e) { /* поле не взяло фокус */ } }
function grow() { if (!field) return; field.style.height = 'auto'; field.style.height = Math.min(field.scrollHeight, 96) + 'px'; }

function render() {
  if (!root) return;
  const show = open ? hist.slice(-4) : hist.slice(-2);
  const inTerm = !open && api && api.termOpen && api.termOpen();      // окно терминала печатает переписку само
  const visible = !inTerm && (open || performance.now() < hideAt || !!typing);
  root.className = (visible && (show.length || open) ? 'on' : '') + (open ? ' open' : '');
  linesEl.textContent = '';
  if (!visible) return;
  show.forEach((l, i) => {
    const last = i === show.length - 1, row = document.createElement('div');
    row.className = 'ln ' + l[0] + (last ? '' : ' old');
    const who = document.createElement('span'); who.className = 'who'; who.textContent = WHO[l[0]];
    const tx = document.createElement('span'); tx.className = 'tx';
    const live = typing && typing.line === l;
    tx.textContent = live ? l[1].slice(0, typing.k) : l[1];
    if (live) tx.classList.add('typing');
    row.append(who, tx); linesEl.appendChild(row);
  });
}
// строка в переписку; терминал печатает
function say(who, text, typed = who === 't') {
  const line = [who, clean(text, 2000)];
  hist.push(line); if (hist.length > KEEP) hist.shift();
  save();
  hideAt = performance.now() + HOLD_MS + line[1].length * 45;
  if (typed && typeof requestAnimationFrame === 'function') {
    typing = { line, k: 0, t0: performance.now() };
    const step = () => {
      if (!typing || typing.line !== line) return;
      typing.k = Math.floor((performance.now() - typing.t0) / TYPE_MS);
      if (typing.k >= line[1].length) typing = null;
      render();
      if (typing) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  render();
  if (api && api.announce) api.announce(WHO[who] + ': ' + line[1].replace(/\n/g, ' '));
  if (who === 't' && api && api.termSay) api.termSay(line[1]);
}
function lamp() {
  if (!btn) return;
  btn.classList.toggle('wait', pending.size > 0);
  btn.classList.toggle('off', !(canSend === 'available' || canSend === 'available_if_summoned'));
}

// что приложится к записке — строкой под полем (место и бумага — те, что были, когда открыли строку)
function attached() {
  const h = atOpen ? atOpen.here : api.here(), pp = atOpen ? atOpen.pp : api.onPaper && api.onPaper();
  const bits = [];
  if (h.where === 'house') bits.push('дом'); else if (h.where === 'under') bits.push('изнанка'); else if (h.where === 'stage') bits.push('сцена');
  else if (h.near && h.near.d < 160) bits.push(`у «${short(h.near.name || h.near.id, 28)}»`);
  else if (Number.isFinite(h.ring)) bits.push(h.ring >= 1 && h.ring <= 9 ? `кольцо ${h.ring}` : h.ring === 0 ? 'городок' : 'край');
  if (pp) bits.push(pp.kind === 'dlg' ? 'реплика' : 'текст осмотра');
  bits.push('кадр');
  const link = canSend === 'available' || canSend === 'available_if_summoned' ? 'enter — в канцелярию' : 'связи нет: enter — записать';
  hintEl.textContent = `приложено: ${bits.join(' · ')}  ·  ${link} · esc — убрать · /? — справка`;
}
function recheck() {
  if (!room || !room.canSendToClaudeSession) { canSend = 'off'; lamp(); return; }
  room.canSendToClaudeSession().then(v => { canSend = v; lamp(); if (open) attached(); }, () => { canSend = 'off'; lamp(); });
}

export function toggle() { open ? shut() : show(); }
function show() {
  if (!root) return;
  if (open) { focus(); return; }
  // место и бумага — в миг открытия строки (У6 прогонов 21.12): пока пишут, бумага могла закрыться, а странник уйти —
  // записка ушла бы «у» другой вещи и без текста осмотра
  const pp = api.onPaper ? api.onPaper() : null;
  atOpen = { here: api.here(), pp, paper: paperOf(pp) };
  open = true; recheck(); attached(); render(); grow();
  setTimeout(focus, 0);
}
function shut() {
  if (!open) return;
  open = false; atOpen = null; try { field.blur(); } catch (e) { /* и так не в фокусе */ }
  hideAt = Math.max(hideAt, performance.now() + 2500); render();
}

// что на бумаге: текст и его ключи в каталоге правки
function paperOf(pp) {
  if (!pp) return null;
  const text = clean(pp.text || '', 6000);
  return { kind: pp.kind, id: pp.loc && pp.loc.id, title: pp.title || (pp.loc && pp.loc.name) || '', page: pp.page ? `${pp.page}/${pp.pages}` : '',
    keys: api.keysOf ? api.keysOf(text) : [], text };
}
function nextN() { mem.n = (mem.n | 0) + 1; return mem.n; }
function salt() { return Math.random().toString(36).slice(2, 6); }

// Enter: записка уходит. Зовётся прямо из нажатия клавиши — площадка принимает отправку только так.
function submit() {
  const p = parseLine(field.value);
  if (p.cmd === 'empty') { shut(); return; }
  if (p.cmd !== 'note') { field.value = ''; grow(); local(p); return; }
  const n = nextN(), id = noteId(n, salt());
  const at = atOpen || { here: api.here(), paper: paperOf(api.onPaper && api.onPaper()) };   // строку открыли — место и бумага того мига
  const note = { n, id, text: p.text, here: at.here, paper: at.paper, build: (typeof window !== 'undefined' && window.ARDET_BUILD) || '' };
  field.value = ''; grow();
  say('s', p.text, false);
  post(note);
  shut();                                           // записка ушла — странник идёт дальше; ответ встанет в кадр сам
}
// окно терминала: строка, не ставшая командой, — тоже записка (зовётся из нажатия Enter в терминале)
export function freeLine(raw) {
  if (!api || !root) return false;
  const s = String(raw || '').trim();
  if (!s || !(NOTE_LIKE.test(s) || /\s/.test(s))) return false;       // одно латинское слово — опечатка в команде, не записка
  const n = nextN(), id = noteId(n, salt());
  say('s', s, false);
  post({ n, id, text: s, here: api.here(), paper: null, build: (typeof window !== 'undefined' && window.ARDET_BUILD) || '' });
  return true;
}
// сохранённая в редакторе правка (ui/editor.js) — дословно, тем же ходом; зовётся из щелчка «сохранить»
export function sendEdit({ key, label, text, orig }) {
  if (!api) return;
  const n = nextN(), id = noteId(n, salt());
  const note = { n, id, kind: 'ardet-edit', key, text, here: api.here(), paper: null, build: (typeof window !== 'undefined' && window.ARDET_BUILD) || '' };
  say('s', `правка рукой: ${label || key}`, false);
  post(note, { orig });
}
function post(note, extra = null) {
  const data = payload(note), okLink = canSend === 'available' || canSend === 'available_if_summoned';
  let sent = false;
  if (room && okLink) {
    sent = true;
    const fail = () => say('t', `вх. № ${note.n}. записано. в разговор не ушло: линия занята. канцелярия прочтёт, когда её позовут.`);
    try {
      room.sendToClaudeSession(data, { deliver: 'send', attachPresence: false,
        onStatus: st => { if (st && st.state === 'failed') fail(); } })
        .then(() => {}, e => {
          // браузер не подтвердил нажатие — кладём в строку разговора: автор отправит сам
          if (e && e.code === 'claude_unavailable') return room.sendToClaudeSession(data, { attachPresence: false }).then(
            () => say('t', `вх. № ${note.n}. лежит в строке разговора: отправьте её там.`), fail);
          fail();
        });
    } catch (e) { sent = false; }
  }
  // целиком — в db: слова, место, бумага; кадр — отдельно
  if (db) {
    const full = { ...data, text: clean(note.text, 20000), ts: Date.now(), sent };
    if (note.paper) full.open = { ...(data.open || {}), text: note.paper.text, keys: note.paper.keys };
    if (extra && typeof extra.orig === 'string') full.orig = clean(extra.orig, 20000);
    delete full.cut;
    db.doc('notes/' + note.id).set(full).catch(() => {});
    const jpg = api.shot && api.shot();
    if (jpg) db.doc('shots/' + note.id).set({ jpg, ts: Date.now() }).catch(() => {});
  }
  pending.add(note.id); lamp();
  say('t', sent ? `вх. № ${note.n}. принято. ответ — по рассмотрении.`
    : db ? `вх. № ${note.n}. записано. связи нет: канцелярия прочтёт, когда её позовут в разговоре.`
      : `вх. № ${note.n}. связи нет. записка осталась в строке.`);
  save();
}
// дела листа, без канцелярии
function local(p) {
  if (p.cmd === 'goto') {
    if (!p.arg) { say('t', 'куда? /к <id места>: /к am_door, /к office. id — в описи и в ответах канцелярии.'); return; }
    const m = /^(-?\d+)[,; ]\s*(-?\d+)$/.exec(p.arg);
    const ok = api.jump(m ? { x: +m[1], y: +m[2] } : p.arg);
    say('t', ok ? `перенос: ${p.arg}.` : `места «${p.arg}» в описи нет.`);
    if (ok) shut();
    return;
  }
  if (p.cmd === 'where') {
    const h = api.here();
    say('t', `${h.where === 'street' ? `точка ${h.x}, ${h.y}` : h.where}${Number.isFinite(h.ring) ? ` · кольцо ${h.ring}${h.side ? ' · ' + (SIDE[h.side] || h.side) : ''}` : ''}${h.near ? ` · ближайшее: ${h.near.id} «${h.near.name}», ${h.near.d} т.` : ''}${h.thing ? ` · вещь: ${h.thing}` : ''}`);
    return;
  }
  if (p.cmd === 'edit') { shut(); if (api.editor) api.editor(); return; }
  say('t', 'строка — записка в канцелярию: что видите и что поправить. /к <id> — перенестись · /где — точка и ближайшее место · /правка или F2 — править текст рукой · esc — убрать строку.');
}

// ответ канцелярии. Пока странник на заглавной или просыпается, ответ ждёт: скажется, когда тот откроет глаза
const held = [];
const awake = () => !api.entered || (api.entered() && !document.getElementById('wakelids'));
function flushHeld() {
  if (!held.length || !awake()) return;
  const h = held.splice(0);
  h.forEach(([id, r], i) => onReply(id, r, i < h.length - 1));
}
function onReply(id, r, quiet = false) {
  const a = accept(id, r, mem.seen, builtAt());
  for (const p of a.patches) { try { api.applyOne(p.key, p.text); } catch (e) { /* ключа нет — правка подождёт сборки */ } }
  if (a.patches.length && api.refresh) api.refresh();
  if (!a.show) return;
  if (!quiet && !awake()) { if (!held.some(h => h[0] === id)) held.push([id, r]); return; }
  mem.seen[id] = a.mark;
  const to = Array.isArray(r.to) ? r.to : r.to ? [r.to] : null;
  if (to) to.forEach(k => pending.delete(k)); else pending.clear();
  lamp();
  if (quiet) { hist.push(['t', clean(r.text, 2000)]); if (hist.length > KEEP) hist.shift(); save(); return; }
  say('t', r.text);
  if (a.goto) api.jump(a.goto);
}

// присутствие: где странник и что открыто — раз в секунду, если переменилось
let lastSig = '';
function tick() {
  if (!api) return;
  const h = api.here(), pp = api.onPaper && api.onPaper();
  // место — в память листа: обновился лист под рукой — странник там же
  if (api.entered && api.entered()) { mem.here = h; mem.at = Date.now(); }
  const pres = { where: h.where, x: Math.round(h.x / 20) * 20, y: Math.round(h.y / 20) * 20 };
  if (Number.isFinite(h.ring)) pres.ring = h.ring;
  if (h.side) pres.side = h.side;
  if (h.near && h.near.d < 200) { pres.near = clean(h.near.id, 80); pres.nearName = clean(h.near.name || '', 80); }
  if (h.thing) pres.thing = clean(h.thing, 80);
  pres.open = pp ? clean(`${pp.kind}:${(pp.loc && pp.loc.id) || ''}`, 100) : null;
  pres.title = pp ? clean(pp.title || '', 80) : null;
  const sig = JSON.stringify(pres), moved = sig !== lastSig;
  if (moved || ++idle >= 10) { idle = 0; save(); }                 // стоит на месте — отметка времени всё равно свежая
  if (!moved) return;
  lastSig = sig;
  if (room && room.presence) room.presence(pres).catch(() => {});
}

// клавиши строки — раньше всех (capture, поставлено при загрузке модуля): пока строка открыта, мир не слышит нажатий.
// Чистая часть — keyFate: 'pass' — мимо строки (мир слышит), 'hold' — строка глотает, 'shut' — Esc, 'send' — Enter, 'open' — Ё.
// Отпускание из поля идёт миру (У6 прогонов 21.12): шёл с зажатой W, открыл строку, отпустил W — странник встаёт, а не уходит
// за время записки; нажатия в мир не попали — отпускать ему нечего
export function keyFate(e, { open: isOpen, inField, entered = true }) {
  if (isOpen && inField) {
    if (e.type === 'keyup') return 'pass';
    if (e.type !== 'keydown') return 'hold';
    if (e.key === 'Escape') return 'shut';
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) return 'send';
    return 'hold';
  }
  if (e.type !== 'keydown' || e.code !== 'Backquote' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return 'pass';
  const tg = e.target && e.target.tagName;
  if (tg === 'INPUT' || tg === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return 'pass';   // в терминале и редакторе Ё — буква
  if (!entered) return 'pass';                                                                          // заглавная: сперва войти
  return 'open';
}
function onKey(e) {
  if (!root) return;
  const fate = keyFate(e, { open, inField: e.target === field, entered: !(api && api.entered && !api.entered()) });
  if (fate === 'pass') return;
  e.stopImmediatePropagation();
  if (fate === 'shut') { e.preventDefault(); shut(); }
  else if (fate === 'send') { e.preventDefault(); submit(); }
  else if (fate === 'open') { e.preventDefault(); show(); }
}
if (typeof window !== 'undefined' && window.addEventListener) {
  for (const ev of ['keydown', 'keyup', 'keypress']) window.addEventListener(ev, onKey, true);
}

// лист обновился под рукой (или перезагружен только что) — вернуть странника на место
function resumeFrom(data) {
  const fresh = mem.here && Date.now() - (mem.at || 0) < 180e3 ? mem.here : null;
  const h = (data && data.here) || fresh;
  if (h && api.resume) api.resume(h);
}

export function initLiaison(a) {
  if (!liaisonOn() || typeof document === 'undefined' || !document.body) return false;
  api = a;
  load(); build(); lamp();
  setInterval(() => { try { tick(); flushHeld(); if (root && !open && !typing && root.className && performance.now() >= hideAt) render(); } catch (e) { /* связь не роняет игру */ } }, 1000);
  const C = typeof window !== 'undefined' && window.claude;
  const hot = C && C.hot;
  try { if (hot && typeof hot.snapshot === 'function') hot.snapshot(() => ({ v: 1, here: api.entered && api.entered() ? api.here() : null })); } catch (e) { /* площадка без подхвата */ }
  try {
    if (hot && typeof hot.ready === 'function') hot.ready(d => resumeFrom(d || {}));
    else resumeFrom((hot && hot.data) || {});
  } catch (e) { /* без подхвата — обычный вход */ }
  if (!C || typeof C.use !== 'function') return true;                // лист открыт не на площадке: строка есть, проводов нет
  C.use('room').then(r => { room = r; recheck(); }, () => {});
  C.use('db').then(d => {
    db = d;
    if (!db) return;
    let first = true;
    db.collection('replies').orderBy('ts').onSnapshot(snap => {
      const ch = snap.docChanges().filter(c => c.type !== 'removed');
      // первая выдача — всё, что было до открытия листа: правки ставим, пропущенные ответы — в переписку, вслух только последний
      const fresh = ch.filter(c => accept(c.doc.id, c.doc.data(), mem.seen, builtAt()).show);
      ch.forEach(c => onReply(c.doc.id, c.doc.data(), first && c !== fresh[fresh.length - 1]));
      first = false;
    }, () => {});
    // номер входящего — не меньше, чем уже лежит в db (лист открыт на другом устройстве)
    db.collection('notes').orderBy('n', 'desc').limit(1).get().then(s => { const d = s.docs[0] && s.docs[0].data(); if (d && d.n > mem.n) { mem.n = d.n | 0; save(); } }, () => {});
  }, () => {});
  if (typeof window !== 'undefined') window.addEventListener('focus', recheck);
  return true;
}

export const _liaison = { get hist() { return hist; }, get mem() { return mem; }, onReply, say };
