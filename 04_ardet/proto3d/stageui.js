// ═══════════════════════════════════════
// СЦЕНА · ОПИСЬ «ПУЛЬТ» И КЛАВИШИ (?stage=1; stage.js, livein.js; weave/STAGE_2027-01-01.md) — то, чем управляет музыкант, пока играет: ничем, и чуть-чуть — ногой.
//   Опись встаёт, когда двинулась мышь, и уходит через три секунды вместе с указателем: за спиной музыкантов — чистый кадр. До входа с заглавной стоит: вход настраивают заранее.
//   Слышно ли — словом: «тишина», «слышу», «громко — убавь». Ни полос, ни цифр: «под линейку нельзя натягивать сову» (слово автора 01.01.2027).
//   Клавиши те же, что шлют кликер и педаль: вперёд — Enter, PageDown, стрелки вправо и вниз; назад — PageUp, стрелки влево и вверх. Прочее — keyOf. Случайная клавиша кадра не портит: до игры доходят только свои и только пока автор ведёт сам.
//   Концерт не обрывается: экран не гаснет; закрыть страницу случайно нельзя — браузер переспросит; пропала картина — страница обновляется сама, встаёт туда же и слышит снова, без нажатия (livein.js).
// Вид — у описи автобегалки: бумага, сепия, без скруглений. Чистое (keyOf, wordOf) — без страницы: test/stage.mjs.
// ═══════════════════════════════════════
import { PLACES, SIDES } from './autotracks.js';
import { lineOf } from './autoui.js';

export const SEEN = 3;                                     // сколько секунд стоит опись после мыши
// чья это клавиша: 'next', 'back' — дальше и назад; { go } — в кольцо или в городок; 'stand' — постоять; 'black' — чёрный экран (кликер шлёт «b» или точку); 'big', 'small' — точка кадра; 'walk' — повёл автор; 'game' — дело игры:
// только когда ведёт он; 'mine' — глушим: F5 у кликера — «начать показ», а странице — обновиться посреди песни; null — браузеру
export function keyOf(code) {
  const d = /^(?:Digit|Numpad)([0-9])$/.exec(code || ''); if (d) return { go: d[1] === '0' ? 'townlet' : PLACES[+d[1] + 1].id };
  if (/^(Enter|NumpadEnter|PageDown|ArrowRight|ArrowDown)$/.test(code)) return 'next'; if (/^(PageUp|ArrowLeft|ArrowUp)$/.test(code)) return 'back';
  if (code === 'Space') return 'stand'; if (code === 'KeyB' || code === 'Period' || code === 'NumpadDecimal') return 'black'; if (code === 'Equal' || code === 'NumpadAdd') return 'big'; if (code === 'Minus' || code === 'NumpadSubtract') return 'small';
  if (/^Key[WASD]$/.test(code)) return 'walk'; if (/^Key[EFIM]$/.test(code)) return 'game'; return /^(Tab|F11|F12|Shift|Control|Alt|Meta|OS)/.test(code || '') ? null : 'mine';
}
// слово описи. I — вход (livein.js): состояние, замечание; state — что слышит ухо
export function wordOf(I, state) {
  if (I.note === 'mute') return 'там не было звука: отметь «поделиться звуком»'; if (I.note === 'busy') return 'карту держит другая программа — закрой её';
  if (I.state === 'on' && state === 'hear' && typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return 'слышу, но в системе включено «меньше движения» — картина стоит тихо';
  return { deaf: 'браузер не даёт входа: страница должна открываться по https', off: 'вход не включён', asking: 'браузер спрашивает про микрофон — разреши', denied: 'браузер не дал: разреши микрофон у адреса страницы', none: 'карты не видно', lost: 'пропал — жду, мир идёт сам' }[I.state] || { quiet: 'тишина', hear: 'слышу', loud: 'громко — убавь' }[state] || '';
}

const CSS = `
#stPanel { position: fixed; z-index: 130; top: calc(14px + env(safe-area-inset-top, 0px)); right: calc(14px + env(safe-area-inset-right, 0px)); width: min(400px, calc(100vw - 28px)); max-height: calc(100vh - 28px); overflow-y: auto; box-sizing: border-box; padding: 12px 16px 13px; font: 400 15px/1.35 var(--text, Georgia, serif); color: #3A3026; background: #EEE3CB; box-shadow: 0 0 0 1px #3A3026, 6px 6px 0 rgba(13, 11, 10, 0.55); user-select: none; -webkit-user-select: none; opacity: 0; visibility: hidden; transition: opacity .4s, visibility 0s .4s; }
#stPanel.on { opacity: 1; visibility: visible; transition: opacity .15s; }
#stPanel h4 { display: flex; justify-content: space-between; gap: 14px; margin: 0 0 9px; font: 500 11px/1.3 var(--ui, sans-serif); letter-spacing: 0.16em; text-transform: uppercase; } #stPanel h4 span { letter-spacing: 0.02em; text-transform: none; opacity: .75; }
#stPanel button { font: inherit; color: inherit; background: none; border: 0; border-radius: 0; padding: 0; margin: 0; cursor: pointer; text-align: left; letter-spacing: 0; text-transform: none; } #stPanel button:hover, #stPanel button:focus-visible { text-decoration: underline; text-decoration-color: #C23B2B; outline: none; }
#stWord { margin: 0 0 9px; font-size: 21px; line-height: 1.25; } #stWord.bad { color: #C23B2B; }
#stCards button { display: grid; grid-template-columns: 1.3em minmax(0, 1fr); width: 100%; padding: 5px 2px; border-top: 1px solid rgba(58, 48, 38, .22); } #stCards u { text-decoration: none; color: #C23B2B; } #stCards span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#stFoot { display: flex; flex-wrap: wrap; gap: 6px 20px; border-top: 1px solid #3A3026; margin-top: 4px; padding-top: 10px; } #stFoot button { border-bottom: 1px solid #3A3026; }
#stPanel label { display: flex; align-items: center; gap: 12px; padding: 7px 0 0; } #stPanel label span { flex: 0 0 auto; }
#stPanel input { -webkit-appearance: none; appearance: none; flex: 1; min-width: 0; height: 18px; margin: 0; padding: 0; border: 0; border-radius: 0; background: transparent; outline: none; cursor: pointer; } #stPanel input::-webkit-slider-runnable-track { height: 18px; border: 0; background: linear-gradient(#3A3026, #3A3026) 0 9px / 100% 1px no-repeat; } #stPanel input::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 10px; height: 18px; border: 0; border-radius: 0; background: #3A3026; } #stPanel input::-moz-range-track { height: 1px; border: 0; background: #3A3026; } #stPanel input::-moz-range-thumb { width: 10px; height: 18px; border: 0; border-radius: 0; background: #3A3026; }
#stKeys { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 2px 14px; margin: 10px 0 0; font-size: 13px; line-height: 1.4; opacity: .85; } #stKeys b { font-weight: 400; }
html:not(.p3in) :is(#stKeys, .stLater) { display: none; } html:not(.p3in) #stPanel { width: min(360px, calc(50vw - 96px)); }
@media (max-height: 560px) { #stPanel { padding-top: 9px; padding-bottom: 9px; } #stWord { font-size: 18px; margin-bottom: 5px; } #stCards button { padding: 3px 2px; } #stKeys { font-size: 12px; line-height: 1.3; margin-top: 7px; } }
#stBlack { position: fixed; inset: 0; z-index: 125; background: #000; opacity: 0; pointer-events: none; transition: opacity .7s; } #stBlack.on { opacity: 1; }
html.stquiet, html.stquiet * { cursor: none !important; }
html.stage #p3foot, html.stage #p3bMore, html.stage :is(#p3ghost, #p3swipe), html.stage #liaisonBtn, html.stage .liaison-btn { visibility: hidden !important; }`;
const KEYS = [['Enter, PageDown, →', 'дальше'], ['PageUp, ←', 'назад'], ['1–9', 'в кольцо: 1 — у городка, 9 — у края'], ['0', 'в городок'], ['пробел', 'постоять'], ['B', 'чёрный экран'], ['+ и −', 'точка крупнее и мельче'], ['WASD и мышь', 'ведёшь сам; отпустил — через шесть секунд странник идёт дальше сам']];

// h — что знает мир (main.js HOOKS): h.stage — сцена, h.auto — автобегалка; entered() — вошли ли с заглавной
export function initStageUi(h, { entered }) {
  const R = h.stage, A = h.auto, I = R.hall.input, doc = document, html = doc.documentElement, bare = new URLSearchParams(location.search).get('ui') === '0', nav = navigator;
  const put = (k, v) => { try { sessionStorage.setItem('ardet-stage:' + k, v); } catch (e) { /* не помнится */ } }, got = k => { try { return sessionStorage.getItem('ardet-stage:' + k); } catch (e) { return null; } };
  const el = (tag, id, text) => { const e = doc.createElement(tag); if (id) e.id = id; if (text) e.textContent = text; return e; }, button = (text, on) => { const b = el('button', null, text); b.type = 'button'; b.addEventListener('click', () => { b.blur(); on(); sig = ''; draw(); }); return b; };
  html.classList.add('stage'); { const st = el('style'); st.textContent = CSS; doc.head.append(st); }
  const box = el('div', 'stPanel'), head = el('h4', null, 'пульт'), place = el('span'), word = el('div', 'stWord'), cards = el('div', 'stCards'), foot = el('div', 'stFoot'), vol = el('label'), air = el('input'), tip = el('div', 'stKeys'), black = el('div', 'stBlack'); head.append(place);
  const full = button('во весь экран', () => wide(!wideOn())), dark = button('чёрный экран', () => night()), rest = button('постоять', () => R.stand()), again = button('ещё раз', () => I.open()); dark.className = rest.className = 'stLater'; foot.append(full, rest, dark, again);
  air.type = 'range'; air.min = 0; air.max = 150; air.step = 5; air.addEventListener('input', () => { if (window.ArdetAmb) window.ArdetAmb.set(+air.value / 100); }); vol.append(el('span', null, 'звуки мира'), air);
  for (const [k, t] of KEYS) tip.append(el('b', null, k), el('span', null, t)); box.append(head, word, cards, foot, vol, tip); doc.body.append(black, box);
  let seen = 0, last = performance.now(), sig = '', leave = false, lock = null, lockAt = -1e9;

  // ── ОПИСЬ ──
  function draw() {
    const w = wordOf(I, R.out.state), at = entered() && A.place ? lineOf({ id: A.spot || A.place, side: A.side }).place : ''; if (word.textContent !== w) word.textContent = w; word.className = I.state !== 'on' && I.state !== 'asking' || I.note || R.out.state === 'loud' ? 'bad' : ''; if (place.textContent !== at) place.textContent = at;
    full.textContent = wideOn() ? 'выйти из полного экрана' : 'во весь экран'; dark.textContent = black.classList.contains('on') ? 'вернуть кадр' : 'чёрный экран'; rest.textContent = A.standing ? 'идти' : 'постоять'; again.hidden = !/^(off|denied|none|lost)$/.test(I.state); again.textContent = I.state === 'off' ? 'включить вход' : 'ещё раз';
    const s = JSON.stringify([I.cards, I.state, I.kind, I.name, I.can.system]); if (s === sig) return; sig = s; cards.textContent = ''; const row = (on, name, go) => { const b = button('', go), m = el('u', null, on ? '◉' : ''), t = el('span', null, name); t.title = name; b.append(m, t); cards.append(b); };
    const mine = I.kind === 'card' ? I.name || (I.state === 'on' ? 'вход по умолчанию' : '') : ''; if (mine && !I.cards.some(c => c.name === mine)) row(true, mine, () => I.open()); for (const c of I.cards) row(c.name === mine, c.name, () => I.open(c)); if (I.can.system) row(I.kind === 'system' && I.state === 'on', 'звук этого компьютера', () => I.system());
    if (window.ArdetAmb) air.value = Math.round((window.ArdetAmb.get() ?? 0) * 100);
  }
  // ── ЭКРАН ── во весь; Esc случайно из него не выводит, где браузер это позволяет (нужно подержать); обновилась сама — вернётся с первой же клавишей
  const wideOn = () => !!(doc.fullscreenElement || doc.webkitFullscreenElement);
  function wide(on) { try { if (on) { const p = html.requestFullscreen ? html.requestFullscreen({ navigationUI: 'hide' }) : html.webkitRequestFullscreen(); if (p && p.then) p.then(() => { if (nav.keyboard && nav.keyboard.lock) nav.keyboard.lock(['Escape']).catch(() => {}); }, () => {}); } else if (doc.exitFullscreen) doc.exitFullscreen(); else doc.webkitExitFullscreen(); } catch (e) { /* не пускает */ } }
  doc.addEventListener('fullscreenchange', () => { if (!leave) put('wide', wideOn() ? '1' : ''); draw(); }); const rewide = () => { if (got('wide') === '1' && !wideOn()) wide(true); };
  const night = () => black.classList.toggle('on');
  // экран не гаснет: замок снимает и сам браузер — спрятали окно, села батарея, — ставим снова
  const awake = () => { const t = performance.now(); if (lock || doc.visibilityState !== 'visible' || !nav.wakeLock || t - lockAt < 10000) return; lockAt = t; nav.wakeLock.request('screen').then(l => { lock = l; l.addEventListener('release', () => { lock = null; }); }, () => {}); }; doc.addEventListener('visibilitychange', () => { lockAt = -1e9; awake(); });
  // закрыть или обновить страницу рукой — только с вопросом
  window.addEventListener('beforeunload', e => { if (leave || !entered()) return; e.preventDefault(); e.returnValue = ''; });

  // ── КЛАВИШИ ── раньше игры (window, capture)
  const down = new Set(), field = t => t && (t.tagName === 'INPUT' && t.type !== 'range' || t.tagName === 'TEXTAREA' || t.isContentEditable); let was = '', wasAt = 0;
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || field(e.target)) return; const k = keyOf(e.code); if (k === null) return; if (!entered()) { if (e.code === 'F5') { e.preventDefault(); e.stopImmediatePropagation(); } return; }
    if (k === 'game' && A.hands) { A.byHand(); A.touch(); return; } if (k === 'walk') { down.add(e.code); A.held = true; A.touch(); return; }
    e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat || k === 'mine' || k === 'game') return; rewide(); const now = performance.now(), id = JSON.stringify(k); if (id === was && now - wasAt < 180) return; was = id; wasAt = now;             // педаль дребезжит
    if (k === 'next') R.next(); else if (k === 'back') R.back(); else if (k.go) R.go(k.go); else if (k === 'stand') R.stand(); else if (k === 'black') night(); else if (k === 'big' || k === 'small') { R.size(k === 'big' ? 1 : -1); window.dispatchEvent(new Event('resize')); }
  }, true);
  const drop = () => { A.held = down.size > 0; }; window.addEventListener('keyup', e => { down.delete(e.code); drop(); }, true); window.addEventListener('blur', () => { down.clear(); drop(); });
  // мышь: двинулась — опись; тянут по картине — поворачивают голову
  let mx = -1, my = -1, drag = false; const show = () => { seen = SEEN; };
  window.addEventListener('pointermove', e => { if (mx >= 0 && Math.hypot(e.clientX - mx, e.clientY - my) > 2) show(); mx = e.clientX; my = e.clientY; if (drag) A.touch(true); }, true);
  window.addEventListener('pointerdown', e => { show(); rewide(); drag = entered() && e.target === doc.querySelector('#p3c'); }, true); for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, () => { drag = false; }, true);

  // ── ХОД ──
  function tick() {
    const t = performance.now(), dt = Math.min(1, (t - last) / 1000); last = t; seen -= dt; const on = !bare && (seen > 0 || !entered()); if (on || !box.classList.contains('on')) draw(); box.classList.toggle('on', on); html.classList.toggle('stquiet', entered() && !(seen > 0)); awake();
    if (entered() && I.state === 'off' && !asked) ask();
  }
  // вход открывается сам, как только браузер позволит: разрешено раньше — сразу, ещё на заглавной; нет — спросит с нажатием FALL IN
  let asked = false; const ask = () => { if (asked || I.state !== 'off') return; asked = true; I.open(); }; I.allowed().then(ok => { if (ok) ask(); else I.list().then(draw); }); { const b = doc.querySelector('#entry-btn'); if (b) b.addEventListener('click', ask); if (window.__fallIn) ask(); }
  setInterval(tick, 200); tick();
  // мир не собрался (main.js fail): постоит и попробует ещё раз
  setInterval(() => { if (window.__p3 && window.__p3.error && !tick.gone) { tick.gone = true; setTimeout(() => { if (A.bye()) location.reload(); }, 5000); } }, 1000);

  // ── ПАМЯТЬ ХОДА ── обновилась сама — входит без нажатия (autoearly.js) и не чаще пяти раз за две минуты: чинить крутясь нельзя
  const keep = () => put('me', JSON.stringify({ side: A.me.side, loop: A.me.loop, metW: A.me.metW, ashes: A.me.ashes, dot: R.dot, black: black.classList.contains('on') })); setInterval(keep, 4000); window.addEventListener('pagehide', keep);
  A.bye = () => { let L = []; try { L = JSON.parse(got('times') || '[]').filter(t => Date.now() - t < 120000); } catch (e) { /* счёт заново */ } if (L.length >= 5) return false; put('times', JSON.stringify([...L, Date.now()])); keep(); try { sessionStorage.setItem('ardet-auto:again', '1'); } catch (e) { /* войдут рукой */ } leave = true; return true; };
  try { const m = JSON.parse(got('me') || 'null'); if (m && SIDES.some(s => s[0] === m.side)) { A.me.side = m.side; A.me.loop = m.loop | 0; A.me.ashes = !!m.ashes; if (m.dot) { R.size(m.dot | 0); window.dispatchEvent(new Event('resize')); } if (h.black && h.black()) { A.me.metW = m.metW; if (m.black) night(); } } } catch (e) { /* с юга */ }
  window.__auto = A; return { show, night };                                                              // __auto — проверкам снаружи
}
