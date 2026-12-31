// ═══════════════════════════════════════
// ОПИСЬ НАЙДЕННОГО В ОБЪЁМЕ — бланк по клавише I (Ш) и кнопке «§» (на телефоне). Слова и порядок граф — утверждённые, прежней игры (src/ui/inventory.js; проверка сверяет их слово в слово):
// «пустые графы не скрываются», «итого нужных: неизвестно», «смысл — утерян, не возвращать». Напечатано — прямым, вписано странником — курсивом.
// Здесь — место для подписи: нить П1 (weave/MOTIFS.md) — опись мира ведёт сам странник; поле росчерка (src/ui/signature.js) ждало нового места с октября. Не расписался — «составитель от подписи уклонился».
// Внесены все сто тридцать две — за последним листом есть ещё один: «ни номера, ни даты, ни подписи. Только отпечаток пальца, зелёный и ещё мокрый» (записка l51). Словами об этом не говорится.
// Мир под бланком живёт дальше. Рук ему не нужно: I, стрелки, E; пошёл (WASD) — бумага в кармане.
// ═══════════════════════════════════════
import { hasSignature, signatureSVG, initSignPad, SIGN_W, SIGN_H } from '../src/ui/signature.js';

export const num = n => '№ ' + String(n).padStart(3, '0');
// первые слова записки: обрыв по слову, без знака перед многоточием
export function firstWords(s, max = 64) {
  const one = String(s).replace(/\s+/g, ' ').trim(); if (one.length <= max) return one;
  const cut = one.lastIndexOf(' ', max); return one.slice(0, cut > max * 0.6 ? cut : max).replace(/[\s.,:;!?—–-]+$/, '') + '…';
}
const NONE = 'графа не заполнена';
// d: { notes: [{ n, text }], total, incoming: [{ text }], ways, rooms, rites, clothes: [строки] } → строки бланка: { h } — заголовок графы; { n, text, note|in, empty }
export function opisLines(d) {
  const L = [{ h: 'Записки' }], k = d.notes.length, list = (h, A) => { L.push({ h }); if (A && A.length) for (const text of A) L.push({ text }); else L.push({ text: NONE, empty: true }); };
  for (const q of d.notes) L.push({ n: num(q.n), text: firstWords(q.text), note: q.n });
  if (k < d.total) L.push({ n: k + 1 === d.total ? num(d.total) : `${num(k + 1)}–${String(d.total).padStart(3, '0')}`, text: k + 1 === d.total ? NONE : 'графы не заполнены', empty: true });
  if (d.incoming && d.incoming.length) { L.push({ h: 'Входящие' }); d.incoming.forEach((q, i) => L.push({ n: 'вх. б/н', text: firstWords(q.text), in: i + 1 })); }   // сколько их впереди — не сказано
  list('Ходы изнанки', d.ways); L.push({ h: 'Где был внизу' }); L.push(d.rooms && d.rooms.length ? { text: d.rooms.join(' · ') } : { text: NONE, empty: true });
  list('Обряды', d.rites); list('Одежда', d.clothes);
  return L;
}
// листы: заголовок графы не остаётся последней строкой листа
export function opisPages(lines, per) {
  const P = []; let cur = []; for (const l of lines) { if (cur.length >= per || (l.h && cur.length >= per - 1)) { P.push(cur); cur = []; } cur.push(l); } if (cur.length) P.push(cur); return P;
}
// строк на лист — по высоте окна; на узком экране строка записки — в две строки
export const perSheet = (w, h, touch) => (w <= 620 ? Math.max(5, Math.min(12, Math.floor((h - 300) / 47))) : Math.max(touch ? 3 : 5, Math.min(16, Math.floor((h * 0.9 - 236) / 33))));

// ── отпечаток: завиток из рваных дуг, краской МГЛА; мокрый — там, где дуга кончается, краска собралась точкой ──
export function printSVG(w = 118) {
  const R = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, out = [];
  for (let r = 0; r < 11; r++) for (let s = 0; s < 3; s++) {
    const a0 = (s + 0.12 + 0.5 * R(r, s)) / 3 * Math.PI * 2, len = (0.7 + 0.9 * R(r + 9, s)) * (r < 2 ? 1.5 : 1), P = [], rx = 3 + r * 4.4, ry = 4 + r * 5.9; if (r > 8 && R(r, s + 5) < 0.45) continue;
    for (let k = 0; k <= 9; k++) { const a = a0 + len * k / 9, w1 = 1 + 0.05 * Math.sin(a * 3 + r); P.push([60 + Math.sin(a) * rx * w1 + 2.4 * Math.sin(r * 0.7), 78 - Math.cos(a) * ry * w1 + (r > 5 ? (r - 5) * 1.3 : 0)]); }
    out.push(`<path d="M${P.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}" stroke-width="${(1.7 + 0.9 * R(r, s + 2)).toFixed(1)}"/>`); if (R(r + 3, s) > 0.62) out.push(`<path d="M${P[9].map(v => v.toFixed(1)).join(' ')}l.9 1.1" stroke-width="3.4"/>`);
  }
  return `<svg class="op" viewBox="0 0 120 156" width="${w}" height="${Math.round(w * 1.3)}" fill="none" stroke="#3D4A3A" stroke-linecap="butt" aria-hidden="true">${out.join('')}</svg>`;
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// лист бланка: st { page, pages, detail, mark, touch }, fresh — номера, вписанные с прошлого раза: чернила ещё тёмные
export function opisHTML(d, st, fresh = new Set()) {
  const shut = `<span data-do="close">${st.touch ? 'закрыть' : 'esc — закрыть'}</span>`, p = st.pages[st.page];
  if (st.detail) { const q = st.detail; return `<div class="oh"><span class="ot">${esc(q.title)}</span></div><div class="od">${esc(q.text)}</div><div class="onv"><span data-do="back">← к описи</span>${shut}</div>`; }
  const nav = `<div class="onv">${st.pages.length > 1 ? `<span data-do="prev"${st.page ? '' : ' class="off"'}>← лист</span><span data-do="next"${st.page < st.pages.length - 1 ? '' : ' class="off"'}>лист →</span>` : ''}${shut}</div>`;
  if (p === 'print') return `<div class="olast">${printSVG()}</div>${nav}`;
  const count = st.pages.filter(q => q !== 'print').length, last = st.page === count - 1; let i = 0;
  const rows = p.map(l => { if (l.h) return `<div class="oc">${esc(l.h)}</div>`; const go = l.note ? `note:${l.note}` : l.in ? `in:${l.in}` : '', k = go ? i++ : -1; return `<div class="or${l.empty ? ' none' : ''}${go ? ' go' : ''}${go && k === st.mark ? ' mark' : ''}${l.note && fresh.has(l.note) ? ' wet' : ''}"${go ? ` data-do="${go}" role="button"` : ''}>${l.n ? `<span class="ono">${esc(l.n)}</span>` : ''}<span class="ott">${esc(l.text)}</span></div>`; }).join('');
  const sign = hasSignature() ? `опись составил:${signatureSVG(22, '#3A3026')}` : 'составитель от подписи уклонился';
  return `<div class="oh"><span class="ot">Опись найденного</span><span class="os">лист ${st.page + 1} из ${count}</span></div><div class="ob">${rows}</div>`
    + `<div class="of">итого записок: ${d.notes.length} · итого нужных: неизвестно<br>смысл — утерян, не возвращать${last ? `<div class="osg"><span>опись составил:</span><canvas class="opad" aria-label="место для подписи"></canvas></div><div class="ono2">${hasSignature() ? '' : 'составитель от подписи уклонился'}</div>` : `<br>${sign}`}</div>`
    + `<div class="ost">СЧИТАТЬ ДЕЙСТВИТЕЛЬНЫМ</div>${nav}`;
}

// ── ход бланка ── env: { el, btn, data(), can(), size() → [w, h], touch(), free() — отпустить мышь, sound(kind), onOpen(), onClose() }
const WALKS = /^(KeyW|KeyA|KeyS|KeyD)$/;
export function makeOpis(env) {
  const { el, btn } = env, st = { on: false, page: 0, pages: [], detail: null, mark: -1, touch: false }; let d = null, seen = null, fresh = new Set();
  const goes = () => (st.detail || st.pages[st.page] === 'print' ? [] : (st.pages[st.page] || []).filter(l => l.note || l.in));
  const draw = () => {
    const h = el.offsetHeight || 0; el.innerHTML = opisHTML(d, st, fresh); if (el.style && h > 0) el.style.minHeight = Math.min(h, Math.floor(env.size()[1] * 0.92)) + 'px'; el.classList.toggle('bare', st.pages[st.page] === 'print' && !st.detail); el.scrollTop = 0;
    const pad = el.querySelector && el.querySelector('.opad'); if (pad) initSignPad(pad, () => { const n = el.querySelector('.ono2'); if (n) n.textContent = hasSignature() ? '' : 'составитель от подписи уклонился'; });
  };
  const read = l => { const q = l.note ? d.notes.find(x => x.n === l.note) : d.incoming[l.in - 1]; if (!q) return; st.detail = { title: l.note ? 'Записка ' + num(l.note) : 'вх. б/н', text: q.text, of: l }; env.sound('turn'); draw(); };
  const turn = k => { if (st.detail) { const G = d.notes, i = st.detail.of.note ? G.findIndex(q => q.n === st.detail.of.note) : -1, q = i >= 0 && G[i + k]; if (q) { st.page = Math.max(0, st.pages.findIndex(p => p !== 'print' && p.some(l => l.note === q.n))); read({ note: q.n }); } return; } const p = Math.max(0, Math.min(st.pages.length - 1, st.page + k)); if (p === st.page) return; st.page = p; st.mark = -1; env.sound('turn'); draw(); };
  const O = {
    get on() { return st.on; }, st,
    open() {
      if (st.on || !env.can()) return false; d = env.data(); const [w, h] = env.size(); st.touch = !!env.touch(); st.pages = opisPages(opisLines(d), perSheet(w, h, st.touch)); if (d.notes.length >= d.total) st.pages.push('print');
      if (seen === null) seen = env.known || 0; fresh = new Set(d.notes.filter(q => q.n > seen).map(q => q.n)); if (fresh.size) st.page = Math.max(0, st.pages.findIndex(p => p !== 'print' && p.some(l => l.note === d.notes.length))); st.page = Math.min(st.page, st.pages.length - 1);
      st.on = true; st.detail = null; st.mark = -1; if (el.style) el.style.minHeight = ''; el.innerHTML = ''; el.hidden = false; el.classList.remove('land'); void el.offsetWidth; el.classList.add('land'); draw(); env.free(); env.sound('open'); if (env.onOpen) env.onOpen(); return true;
    },
    close(quiet = false) { if (!st.on) return; st.on = false; st.detail = null; if (d) seen = d.notes.length; el.hidden = true; el.innerHTML = ''; if (!quiet) env.sound('lay'); if (env.onClose) env.onClose(); },
    toggle() { if (st.on) O.close(); else O.open(); },
    // клавиша при открытом бланке; true — миру её не отдавать
    key(code, repeat = false) {
      if (!st.on) return false; if (WALKS.test(code)) { O.close(); return false; } if (repeat && !/^Arrow/.test(code)) return true;
      const G = goes();
      if (code === 'KeyI') O.close(); else if (code === 'Escape' || code === 'Backspace') { if (st.detail) { st.detail = null; env.sound('turn'); draw(); } else if (code === 'Escape') O.close(); else turn(-1); }
      else if (code === 'ArrowRight' || code === 'PageDown' || code === 'Space') turn(1); else if (code === 'ArrowLeft' || code === 'PageUp') turn(-1);
      else if (code === 'ArrowDown' || code === 'ArrowUp') { if (st.detail) el.scrollTop += code === 'ArrowDown' ? 60 : -60; else if (G.length) { st.mark = st.mark < 0 ? (code === 'ArrowDown' ? 0 : G.length - 1) : Math.max(0, Math.min(G.length - 1, st.mark + (code === 'ArrowDown' ? 1 : -1))); draw(); const m = el.querySelector && el.querySelector('.mark'); if (m && m.scrollIntoView) m.scrollIntoView({ block: 'nearest' }); } }
      else if (code === 'KeyE' || code === 'Enter') { if (st.detail) { st.detail = null; env.sound('turn'); draw(); } else if (G[Math.max(0, st.mark)]) read(G[Math.max(0, st.mark)]); }
      return true;
    },
    act(what) {
      if (what === 'close') O.close(); else if (what === 'next') turn(1); else if (what === 'prev') turn(-1); else if (what === 'back') { st.detail = null; env.sound('turn'); draw(); }
      else { const [k, n] = String(what).split(':'), l = goes().find(q => (k === 'note' ? q.note === +n : q.in === +n)); if (l) read(l); }
    },
  };
  if (el.addEventListener) { el.addEventListener('click', e => { e.stopPropagation(); const a = e.target.closest && e.target.closest('[data-do]'); if (a) O.act(a.dataset.do); }); el.addEventListener('pointerdown', e => e.stopPropagation()); }
  if (btn && btn.addEventListener) btn.addEventListener('click', e => { e.stopPropagation(); O.toggle(); btn.blur && btn.blur(); });
  return O;
}
export { SIGN_W, SIGN_H };
