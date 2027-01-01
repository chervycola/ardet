// ═══════════════════════════════════════
// АВТОБЕГАЛКА · ОПИСЬ И СТРОКА — то, чем управляет автор (?auto=1; autorun.js — ход, autotracks.js — файлы; weave/AUTORUN_2027-01-01.md).
//   Строка внизу: что за место, какой файл, сколько прошло и осталось. Видна, когда двинулась мышь, в первые секунды места и после броска; потом уходит вместе с указателем — автор снимает экран. С ?ui=0 её нет совсем.
//   Опись — та же ♫, по-своему: тринадцать мест, у каждого имя файла или прочерк. Щёлкнул по месту — странник там, и трек с начала; «＋» — выбрать файл за это место, «снять» — убрать. Держат файл над окном — опись
//   встаёт сама: бросил на строку — за неё, мимо — за то место, где странник сейчас.
//   Руки: клавиша хода — ведёт автор, отпустил — через шесть секунд странник идёт сам; 1–9 — в кольцо, 0 — в городок; пробел — постоять. Прочие клавиши — игры.
// Вид — у описи ♫: бумага, сепия, без скруглений. Слов мало, и все — по делу: это инструмент, а не мир. Чистое (lineOf, keyOf) — без страницы: test/autorun.mjs.
// ═══════════════════════════════════════
import { PLACES, SIDES, sideName, deal, listText, clockOf, makeShelf, aiffToWav, isSound } from './autotracks.js';

export const SEEN = { MOUSE: 3.2, PLACE: 7, SAY: 5 };       // сколько секунд видна строка: после мыши, с начала места, после сообщения
export const HINT = 'брось сюда трек', HINT_TOUCH = '♫ — выбрать трек';        // пальцем файл в окно не бросить
const KEEP = 400e6;                                        // байт: больше — у себя не держит
// слова строки: место, файл, время. st — { id, side, name — имя файла или null, t, len, left, play, stand, hands, fall }
export function lineOf(st, hint = HINT) {
  const p = PLACES.find(q => q.id === st.id); if (!p) return { place: '', file: '', time: '' }; const ring = p.ring >= 1 && p.ring <= 9;
  return { place: (ring ? 'кольцо ' + p.ring + ' · ' : '') + p.name + (ring ? ' · ' + sideName(st.side) : ''), file: st.name || hint, empty: !st.name,
    time: st.hands ? 'ведёшь ты' : st.stand ? 'стоит · пробел — дальше' : st.more ? clockOf(st.t) + ' · ещё раз: путь длиннее трека' : st.play && st.len ? clockOf(st.t) + ' · осталось ' + clockOf(st.len - st.t) : 'осталось ' + clockOf(st.left) };
}
// чья это клавиша: { go: id } — к месту, 'stand' — постоять, 'walk' — повёл автор, 'gaze' — повернул голову, 'paper' — открывает бумагу рукой, null — не наша
export function keyOf(code, { paper = false } = {}) {
  const d = /^(?:Digit|Numpad)([0-9])$/.exec(code || ''); if (d) return { go: d[1] === '0' ? 'townlet' : PLACES[+d[1] + 1].id };
  if (code === 'Space') return paper ? null : 'stand'; if (/^(KeyW|KeyA|KeyS|KeyD|ArrowUp|ArrowDown)$/.test(code)) return 'walk'; if (/^Arrow(Left|Right)$/.test(code)) return 'gaze'; return /^(KeyE|KeyI|KeyM|KeyF|Enter)$/.test(code) ? 'paper' : null;
}

const CSS = `
#autoLine, #autoList { font: 400 14px/1.35 var(--text, Georgia, serif); color: #3A3026; background: #EEE3CB; box-shadow: 0 0 0 1px #3A3026, 6px 6px 0 rgba(13, 11, 10, 0.55); z-index: 120; }
#autoLine { position: fixed; left: 50%; bottom: calc(18px + env(safe-area-inset-bottom, 0px)); transform: translateX(-50%); display: flex; align-items: baseline; gap: 18px; max-width: calc(100vw - 48px); box-sizing: border-box; padding: 7px 14px 8px; opacity: 0; visibility: hidden; transition: opacity .5s, visibility 0s .5s; cursor: pointer; white-space: nowrap; user-select: none; -webkit-user-select: none; }
#autoLine.on { opacity: 1; visibility: visible; transition: opacity .25s; }
#autoLine b { font-weight: 400; } #autoLine i { overflow: hidden; text-overflow: ellipsis; max-width: 44vw; } #autoLine i.no { color: #C23B2B; } #autoLine span { font-variant-numeric: tabular-nums; margin-left: auto; }
#autoBtn { position: fixed; z-index: 120; top: calc(12px + env(safe-area-inset-top, 0px)); right: calc(12px + env(safe-area-inset-right, 0px)); width: 34px; height: 30px; padding: 0; border: 0; border-radius: 0; font: 16px/30px Georgia, serif; color: #C23B2B; background: #EEE3CB; box-shadow: 0 0 0 1px #3A3026; cursor: pointer; opacity: 0; visibility: hidden; transition: opacity .5s, visibility 0s .5s; }
#autoBtn.on { opacity: 1; visibility: visible; transition: opacity .25s; }
#autoList { position: fixed; top: calc(52px + env(safe-area-inset-top, 0px)); right: calc(12px + env(safe-area-inset-right, 0px)); width: min(430px, calc(100vw - 24px)); max-height: calc(100vh - 70px); overflow-y: auto; overscroll-behavior: contain; box-sizing: border-box; padding: 12px 14px 12px; user-select: none; -webkit-user-select: none; }
#autoList[hidden] { display: none; }
#autoList h4 { margin: 0 0 8px; font: 500 11px/1.3 var(--ui, sans-serif); letter-spacing: 0.16em; text-transform: uppercase; }
#autoList button { font: inherit; color: inherit; background: none; border: 0; border-radius: 0; padding: 0; margin: 0; cursor: pointer; text-align: left; letter-spacing: 0; text-transform: none; }
#autoList button:hover, #autoList button:focus-visible { text-decoration: underline; text-decoration-color: #C23B2B; outline: none; }
#autoList .sides { display: flex; flex-wrap: wrap; gap: 2px 14px; margin: 0 0 8px; } #autoList .sides button.now { border-bottom: 1px solid #C23B2B; }
#autoList .row { display: grid; grid-template-columns: 1.2em minmax(0, 9.5em) minmax(0, 1fr) auto; align-items: baseline; gap: 0 8px; padding: 5px 2px; border-top: 1px solid rgba(58, 48, 38, .22); }
#autoList .row u { text-decoration: none; color: #C23B2B; } #autoList .row i { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } #autoList .row i.no { opacity: .45; font-style: normal; } #autoList .row i.bad { color: #C23B2B; }
#autoList .row .do { font-size: 13px; opacity: .8; } #autoList .row.here { background: rgba(194, 59, 43, .13); box-shadow: inset 0 0 0 1px #C23B2B; }
#autoList .foot { display: flex; flex-wrap: wrap; gap: 6px 18px; border-top: 1px solid #3A3026; margin-top: 4px; padding-top: 9px; } #autoList .foot button { border-bottom: 1px solid #3A3026; }
#autoList .vol { display: flex; align-items: center; gap: 10px; padding: 5px 2px 0; } #autoList .vol span { flex: 0 0 82px; } #autoList .vol input { -webkit-appearance: none; appearance: none; flex: 1; min-width: 0; height: 18px; margin: 0; padding: 0; border: 0; border-radius: 0; background: transparent; outline: none; cursor: pointer; }
#autoList .vol input::-webkit-slider-runnable-track { height: 18px; border: 0; background: linear-gradient(#3A3026, #3A3026) 0 9px / 100% 1px no-repeat; } #autoList .vol input::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 10px; height: 18px; border: 0; border-radius: 0; background: #3A3026; }
#autoList .vol input::-moz-range-track { height: 1px; border: 0; background: #3A3026; } #autoList .vol input::-moz-range-thumb { width: 10px; height: 18px; border: 0; border-radius: 0; background: #3A3026; }
#autoList .tip { margin: 8px 0 0; font-size: 13px; line-height: 1.4; opacity: .8; }
html.autodrag #autoList :is(.foot, .vol, .do, .sides) { visibility: hidden; } html.autodrag #autoLine { left: calc((100vw - 454px) / 2); bottom: auto; top: 44vh; transform: translateX(-50%); max-width: calc(100vw - 500px); font-size: 19px; padding: 14px 22px 16px; pointer-events: none; } html.autodrag #autoLine i { max-width: none; white-space: normal; }
html.autodrag #p3c { filter: brightness(.6); } html.autoquiet, html.autoquiet * { cursor: none !important; }
html.auto:not(.autohand) #p3foot, html.auto #p3bMore, html.auto:not(.autohand) :is(#p3ghost, #p3swipe) { visibility: hidden !important; } html.autobare :is(#autoLine, #autoBtn) { display: none; }
html.autoquiet #liaisonBtn, html.autobare #liaisonBtn { visibility: hidden !important; }
html.autoopen:not(.autodrag) #autoLine { left: 56px; transform: none; max-width: calc(100vw - 522px); } html.autoopen:not(.autodrag) #autoLine i { max-width: 16vw; }
@media (max-height: 680px) { #autoList { font-size: 13px; padding-top: 9px; } #autoList .row { padding-top: 1px; padding-bottom: 2px; } #autoList .tip { font-size: 12px; margin-top: 4px; } #autoList .vol { padding-top: 1px; } }
@media (max-width: 920px) { html.autodrag #autoList { width: 46vw; } html.autodrag #autoLine { left: 26vw; max-width: 44vw; } }
@media (max-width: 760px) { html.autoopen :is(#liaisonBtn, .liaison-btn) { visibility: hidden !important; } html.autoopen:not(.autodrag) #autoLine { display: none; } #autoLine { flex-wrap: wrap; gap: 0 14px; width: max-content; } #autoLine i { max-width: 84vw; } }
@media (hover: none) { #autoList .row { align-items: center; padding-top: 0; padding-bottom: 0; } #autoList .row button { min-height: 42px; } #autoList .row .do { min-width: 52px; text-align: right; font-size: 15px; } #autoList .foot button, #autoList .sides button { min-height: 40px; } #autoBtn { width: 44px; height: 42px; font-size: 20px; line-height: 42px; } }`;

// h — что знает мир (main.js HOOKS), h.auto — сама автобегалка; entered() — вошли ли с заглавной
export function initAutoUi(h, { entered }) {
  const R = h.auto, doc = document, html = doc.documentElement, Q = new URLSearchParams(location.search), bare = Q.get('ui') === '0', A = () => (window.ArdetAudio && window.ArdetAudio.auto ? window.ArdetAudio : null);
  const el = (tag, id, text) => { const e = doc.createElement(tag); if (id) e.id = id; if (text) e.textContent = text; return e; }, put = (k, v) => { try { sessionStorage.setItem('ardet-auto:' + k, v); } catch (e) { /* не помнится */ } }, got = k => { try { return sessionStorage.getItem('ardet-auto:' + k); } catch (e) { return null; } };
  const names = {}, held = {}, bad = new Set(), shelf = makeShelf(), lying = new Set((window.ARDET_MUSIC || []).map(f => f.replace(/\.mp3$/, '')).filter(id => !(got('off') || '').split(',').includes(id))), touch = matchMedia('(hover: none)').matches, hint = touch ? HINT_TOUCH : HINT;      // names — брошенное автором, held — сами файлы; lying — что уже лежит в assets/music и не снято
  html.classList.add('auto'); if (bare) html.classList.add('autobare'); { const st = el('style'); st.textContent = CSS; doc.head.append(st); }
  const line = el('div', 'autoLine'), btn = el('button', 'autoBtn', '♫'), list = el('div', 'autoList'), pick = el('input'); btn.type = 'button'; btn.setAttribute('aria-label', 'опись эфира'); list.hidden = true; pick.type = 'file'; pick.multiple = true; pick.accept = 'audio/*,.mp3,.wav,.m4a,.aac,.flac,.ogg,.opus,.aif,.aiff'; pick.hidden = true;
  const lp = el('b'), lf = el('i'), lt = el('span'); line.append(lp, lf, lt); doc.body.append(line, btn, list, pick);
  let seen = SEEN.PLACE, hush = 0, said = '', saidT = 0, open = false, drag = 0, row = null, forRow = null, was = '', last = performance.now(), sig = '';
  const say = (text, sec = SEEN.SAY) => { said = text; saidT = sec; seen = Math.max(seen, sec); };
  const nameOf = id => names[id] || (lying.has(id) ? id + '.mp3' : null), here = () => (R.place && entered() ? R.spot : 'townlet'), place = () => (R.place && entered() ? R.place : 'townlet'), placeName = id => (PLACES.find(p => p.id === id) || { name: '' }).name;
  R.has = id => !!names[id] || lying.has(id); R.mine = id => !!names[id];
  // файл не читается: есть прежний — он и остаётся; нет — место стоит с красным именем
  let undo = null; R.onlost = id => { const q = held[id], old1 = undo && undo[id]; sig = ''; if (!q) return; if (!old1 && !lying.has(id)) { bad.add(id); say('браузер не читает: ' + q.name); return; } lay(id, old1); if (undo) delete undo[id]; say('не читается: ' + q.name + ' — оставил прежний', 7); setTimeout(() => R.changed(id), 0); };
  // ── ФАЙЛЫ ──
  // положить на место (q — { name, file }) или снять (null)
  function lay(id, q) {
    bad.delete(id); sig = ''; if (A()) A().auto.own(id, q ? q.file : null); if (!q) { delete names[id]; delete held[id]; shelf.drop(id).catch(() => {}); return; }
    names[id] = q.name; held[id] = q; if (id === 'title' && !entered()) R.enter(true); shelf.put(id, q.name, q.file).catch(() => say('браузер не хранит файлы: закроешь вкладку — брось заново'));
  }
  async function pin(id, file) {
    // берёт файл к себе целиком: автор пересохранит его из своей программы под тем же именем — и прежний браузер уже не отдаст. Огромный (KEEP) — читает с диска, как есть
    let f = file; try { const w = /\.(aif|aiff|aifc)$/i.test(file.name) ? aiffToWav(await file.arrayBuffer()) : null; f = w ? new Blob([w], { type: 'audio/wav' }) : file.size < KEEP ? new Blob([await file.arrayBuffer()], { type: file.type }) : file; } catch (e) { /* пусть попробует сам браузер */ }
    lay(id, { name: file.name, file: f });
  }
  async function take(files, to = null) {
    const at = here(), D = deal(files, at, to, id => !!names[id]); if (D.odd.length && !D.set.length) { say('это не звук: ' + D.odd[0].name); return; }
    const was1 = Object.fromEntries(D.set.map(([id]) => [id, held[id] || null])); for (const [id, f] of D.set) await pin(id, f); undo = was1; if (D.set.some(([id]) => id === at)) R.changed(at);
    const [id, f] = D.set[0]; say(D.left.length ? 'мест не хватило: ' + D.left.map(q => q.name).join(', ') : D.set.length === 1 ? f.name + ' → ' + placeName(id) : 'треков: ' + D.set.length + (Object.values(was1).some(Boolean) ? ' · прежние — «вернуть» в описи ♫' : ''), D.left.length ? 9 : SEEN.SAY);
  }
  // последний бросок — назад: на каждом месте снова то, что было
  function back() { const u = undo, at = here(); undo = null; if (!u) return; for (const id of Object.keys(u)) lay(id, u[id]); if (at in u) R.changed(at); say('как было'); }
  function drop(id) { const own = !!names[id]; if (own) lay(id, null); else { lying.delete(id); put('off', [...(got('off') || '').split(',').filter(Boolean), id].join()); } if (undo) delete undo[id]; if (id === here() || id === R.place) R.changed(id); sig = ''; }
  shelf.all().then(L => { for (const q of L) { if (names[q.id]) continue; names[q.id] = q.name; held[q.id] = { name: q.name, file: q.file }; if (A()) A().auto.own(q.id, q.file); if (entered() && q.id === here()) R.changed(q.id); } sig = ''; if (names.title && !entered()) R.enter(true); }).catch(() => { /* хранилища нет — скажем, когда будет что хранить */ });
  // ── ОПИСЬ ──
  function draw() {
    const now = place(), to = here(), k = [now, to, open, drag > 0, row, R.side, JSON.stringify(names), bad.size, lying.size, !!undo, said && saidT > 0].join('|'); if (k === sig) return; sig = k; const top = list.scrollTop; list.textContent = '';
    list.append(el('h4', null, drag > 0 ? 'на какое место' : 'опись эфира')); const sides = el('div'); sides.className = 'sides'; for (const [s, n] of SIDES) { const b = el('button', null, n); b.type = 'button'; b.dataset.side = s; if (s === R.side) b.className = 'now'; sides.append(b); } list.append(sides);
    for (const p of PLACES) {
      const r = el('div'), m = el('u', null, p.id === now ? '◉' : ''), b = el('button', null, (p.ring >= 1 && p.ring <= 9 ? p.ring + ' · ' : '') + p.name), f = el('i', null, nameOf(p.id) || '—'), act = el('button', null, nameOf(p.id) ? 'снять' : '＋'); r.className = 'row' + (drag > 0 && (row || to) === p.id ? ' here' : ''); r.dataset.id = p.id; b.type = act.type = 'button'; b.dataset.go = p.id; act.className = 'do'; act.dataset[nameOf(p.id) ? 'drop' : 'pick'] = p.id; if (!nameOf(p.id)) act.setAttribute('aria-label', 'выбрать файл: ' + p.name); if (!nameOf(p.id)) f.className = 'no'; if (bad.has(p.id)) f.className = 'bad'; f.title = nameOf(p.id) || ''; r.append(m, b, f, act); list.append(r); }
    const foot = el('div'); foot.className = 'foot'; for (const [t, k] of [['выбрать файлы', 'files'], ['список', 'copy'], [R.standing ? 'идти' : 'постоять', 'stand'], ...(undo && Object.keys(undo).length ? [['вернуть', 'back']] : [])]) { const b = el('button', null, t); b.type = 'button'; b.dataset.do = k; foot.append(b); } list.append(foot);
    for (const [t, get, set] of [['музыка', () => (A() ? A().music : 1), v => A() && A().setMusic(v)], ['атмосфера', () => (window.ArdetAmb ? window.ArdetAmb.get() : 1), v => window.ArdetAmb && window.ArdetAmb.set(v)]]) { const l = el('label'), i = el('input'); l.className = 'vol'; i.type = 'range'; i.min = 0; i.max = 150; i.step = 5; i.value = Math.round((get() ?? 1) * 100); i.addEventListener('input', () => set(+i.value / 100)); l.append(el('span', null, t), i); list.append(l); }
    list.append(Object.assign(el('p', null, drag > 0 ? 'мимо строк — за место, где он сейчас' : touch ? 'трек — «＋» у места или «выбрать файлы». Повёл пальцем — ведёшь ты, отпустил — через шесть секунд идёт сам' : 'треки — прямо в окно. 1–9 — в кольцо, 0 — в городок, пробел — постоять. Ход — WASD, взгляд — тянуть мышью; отпустил — через шесть секунд идёт сам'), { className: 'tip' })); list.scrollTop = top;
  }
  const show = on => { open = on; list.hidden = !(open || drag > 0); html.classList.toggle('autoopen', open); sig = ''; draw(); };
  btn.addEventListener('click', e => { e.stopPropagation(); show(!open); btn.blur(); }); line.addEventListener('click', () => show(!open));
  doc.addEventListener('pointerdown', e => { if (open && !list.contains(e.target) && !btn.contains(e.target) && !line.contains(e.target)) show(false); }, true);
  list.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; b.blur();
    if (d.go) { R.goTo(d.go); show(false); } else if (d.side) { R.setSide(d.side); sig = ''; } else if (d.drop) drop(d.drop); else if (d.pick) { forRow = d.pick; pick.click(); } else if (d.do === 'files') { forRow = null; pick.click(); } else if (d.do === 'stand') { R.stand(); sig = ''; } else if (d.do === 'back') back();
    else if (d.do === 'copy') { const t = listText(names); if (!t) { say('пока пусто: брось трек'); return; } const done = () => say('список в буфере'); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, () => old(t, done)); else old(t, done); } draw();
  });
  const old = (t, done) => { const a = el('textarea'); a.value = t; a.style.cssText = 'position:fixed;left:-99px;width:9px'; doc.body.append(a); a.select(); try { if (doc.execCommand('copy')) done(); else say('буфер закрыт'); } catch (e) { say('буфер закрыт'); } a.remove(); };
  pick.addEventListener('change', () => { const L = [...pick.files]; pick.value = ''; if (L.length) take(L, forRow); forRow = null; });
  // ── ФАЙЛ НАД ОКНОМ ── браузер не откроет его вместо игры: событие наше
  const files = e => !!e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files'), hold = on => { if ((drag > 0) === on && on) return; drag = on ? 1 : 0; html.classList.toggle('autodrag', on); list.hidden = !(open || on); row = null; sig = ''; draw(); };
  for (const t of ['dragenter', 'dragover']) window.addEventListener(t, e => { if (!files(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; hold(true); drag = 1; const r = e.target && e.target.closest ? e.target.closest('#autoList .row') : null, id = r ? r.dataset.id : null; if (id !== row) { row = id; sig = ''; draw(); } lastDrag = performance.now(); });
  // ушёл ли файл из окна: relatedTarget пуст и у Safari внутри окна (опись мигала бы) — верим краю окна, а не ему; пропал без прощания — через секунду (tick)
  let lastDrag = 0; window.addEventListener('dragleave', e => { if (!e.relatedTarget && (e.clientX <= 0 || e.clientY <= 0 || e.clientX >= innerWidth - 1 || e.clientY >= innerHeight - 1)) hold(false); });
  window.addEventListener('drop', e => { if (!files(e)) return; e.preventDefault(); const r = e.target && e.target.closest ? e.target.closest('#autoList .row') : null, id = r ? r.dataset.id : null, L = [...e.dataTransfer.files]; hold(false); if (L.length) take(L, id); });
  // ── РУКИ ── раньше игры (window, capture): свои клавиши до неё не доходят, чужие идут как шли
  const down = new Set(), gaze = new Set(), field = t => t && (t.tagName === 'INPUT' && t.type !== 'range' || t.tagName === 'TEXTAREA' || t.isContentEditable);
  window.addEventListener('keydown', e => {
    if (!entered() || e.ctrlKey || e.metaKey || e.altKey || field(e.target)) return; const k = keyOf(e.code, { paper: h.paper && !!h.paper() }); if (!k) { if (e.code === 'Escape' && open) { e.preventDefault(); show(false); } return; }
    if (k.go) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) { R.goTo(k.go); seen = SEEN.PLACE; } } else if (k === 'stand') { if (e.target && e.target.tagName === 'BUTTON') return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) { R.stand(); say(R.standing ? 'стоит · пробел — дальше' : 'идёт', 2.5); } }
    else if (k === 'walk') { down.add(e.code); R.held = true; R.touch(); } else if (k === 'gaze') { gaze.add(e.code); R.touch(true); } else { R.byHand(); R.touch(); }
  }, true);
  window.addEventListener('keyup', e => { down.delete(e.code); gaze.delete(e.code); R.held = down.size > 0 || fingers.size > 0; }, true); window.addEventListener('blur', () => { down.clear(); gaze.clear(); fingers.clear(); taps.clear(); R.held = false; });
  const fingers = new Set(); let mouse = false;
  window.addEventListener('pointerdown', e => { seen = Math.max(seen, SEEN.MOUSE); if (!entered() || e.target !== doc.querySelector('#p3c')) return; if (e.pointerType === 'touch') { const id = e.pointerId; taps.set(id, [e.clientX, e.clientY]); setTimeout(() => lead(id), 260); } else mouse = true; }, true);
  // палец ведёт, когда его повели или держат; коснулся и отпустил — показать ♫ и строку, а странник идёт, как шёл
  const taps = new Map(), lead = id => { if (!taps.delete(id)) return; fingers.add(id); R.held = true; R.touch(); };
  for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, e => { taps.delete(e.pointerId); fingers.delete(e.pointerId); if (e.pointerType !== 'touch') mouse = false; R.held = down.size > 0 || fingers.size > 0; }, true);
  let mx = -1, my = -1; window.addEventListener('pointermove', e => { if (e.pointerType !== 'touch' && Math.hypot(e.clientX - mx, e.clientY - my) > 3) { mx = e.clientX; my = e.clientY; seen = Math.max(seen, SEEN.MOUSE); } if (mouse) R.touch(true); const q = taps.get(e.pointerId); if (q && Math.hypot(e.clientX - q[0], e.clientY - q[1]) > 10) lead(e.pointerId); }, true);
  // ── СТРОКА ──
  function tick() {
    const t = performance.now(), dt = Math.min(0.5, (t - last) / 1000); last = t; seen -= dt; saidT -= dt; if (drag && t - lastDrag > 1000) hold(false); if (gaze.size) R.touch(true);
    const T = R.tape, id = place(), key = id + ':' + R.side; if (key !== was) { was = key; seen = Math.max(seen, SEEN.PLACE); sig = ''; }
    const q = drag > 0 ? { place: placeName(row || here()), file: row && row !== here() ? 'останется за этим местом' : 'бросай — заиграет сразу', time: '' } : entered() ? lineOf({ id, side: R.side, name: nameOf(id), t: T.more && A() ? A().time || 0 : T.t, len: T.len, left: T.left, more: T.more, play: T.st === 'play', stand: R.standing, hands: R.hands }, hint) : { place: 'автобегалка', file: 'нажми FALL IN — дальше идёт сам', time: saidT > 0 ? '' : Object.keys(names).length ? 'треков: ' + Object.keys(names).length : hint };
    if (lp.textContent !== q.place) lp.textContent = q.place; const ft = saidT > 0 && !(drag > 0) ? said : q.file; if (lf.textContent !== ft) lf.textContent = ft; lf.className = q.empty && !(saidT > 0) ? 'no' : ''; if (lt.textContent !== q.time) lt.textContent = q.time;
    // страница обновилась сама, а звук браузер отдаёт только по нажатию
    hush = entered() && A() && A().auto.dumb && nameOf(id) ? hush + dt : 0; if (hush > 2 && saidT <= 0) say('щёлкни в окно — и звук вернётся', 3);
    const on = !bare && (seen > 0 || open || drag > 0 || !entered()); line.classList.toggle('on', on); btn.classList.toggle('on', on || (touch && !bare)); html.classList.toggle('autoquiet', entered() && !on && !(bare && seen > 0)); html.classList.toggle('autohand', R.hands); if (!list.hidden) draw();
  }
  // мир не собрался (main.js fail): постоит и попробует ещё раз
  setInterval(() => { if (window.__p3 && window.__p3.error && !tick.gone) { tick.gone = true; setTimeout(() => { if (R.bye()) location.reload(); }, 5000); } }, 1000);
  setInterval(tick, 200); tick();
  // ── ПАМЯТЬ ХОДА ── обновилась сама — входит без нажатия (autoearly.js) и не чаще пяти раз за две минуты: чинить крутясь нельзя
  R.bye = () => { let L = []; try { L = JSON.parse(got('times') || '[]').filter(t => Date.now() - t < 120000); } catch (e) { /* счёт заново */ } if (L.length >= 5) { say('картина не держится: обнови страницу', 60); return false; } put('times', JSON.stringify([...L, Date.now()])); put('again', '1'); keep(); return true; };
  const keep = () => put('me', JSON.stringify({ side: R.me.side, loop: R.me.loop, metW: R.me.metW, ashes: R.me.ashes })); setInterval(keep, 4000); window.addEventListener('pagehide', keep);
  try { const m = JSON.parse(got('me') || 'null'); if (m && SIDES.some(s => s[0] === m.side)) { R.me.side = m.side; R.me.loop = m.loop | 0; R.me.ashes = !!m.ashes; if (h.black && h.black()) R.me.metW = m.metW; } } catch (e) { /* с юга */ }
  if (window.ARDET_AUTO_MEM === 'real') say('браузер не дал отделить память: поход запишется в твою игру', 12);
  if (h.black && h.black() && window.ArdetAudio) { try { window.ArdetAudio.unlock(); } catch (e) { /* ждёт нажатия */ } }
  if ((window.ARDET_DROP || []).length) take(window.ARDET_DROP.splice(0));      // бросили раньше, чем страница ожила
  window.__auto = R; return { say, take, drop, names };     // __auto — для проверок снаружи
}
