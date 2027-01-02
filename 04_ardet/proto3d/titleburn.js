// ═══════════════════════════════════════
// ТИТУЛЬНЫЙ ЛИСТ ГОРИТ — холст и ход прожога (счёт — sheetburn.js; слово автора 02.01.2027).
// Заглавная (src/ui/title.js) уходит, как и раньше, сразу: горит её копия — холст поверх мира, нажатий не ловит, поэтому ни одна клавиша, ни вход, ни «подхват» листа не меняются.
//   press() — нажали: лист занялся у кнопки. Мир ещё собирается — тлеет (sheetburn.js smoulderAt); строка ожидания стоит, как стояла.
//   enter() — мир готов, заглавную сейчас снимут: копия перебирается наружу и догорает сама. Гость уже на ногах (awake) — догорает быстрее: лист не держит.
// Копия — картина, сбой по бокам, щит с афишей и нажатая кнопка: слова — теми же шрифтами, по буквам, на своих местах.
// Нет картины, «меньше движения» или что-то не вышло — листа нет, и всё как прежде: красота входу не помеха.
// ═══════════════════════════════════════
import { SB, burnMap, burnFrame, flakes, cellOf, smoulderAt } from './sheetburn.js';

export function makeTitleBurn({ doc = document, win = window, calm = false, sound = null, awake = () => false } = {}) {
  const $ = id => doc.getElementById(id), all = ['entry-canvas', 'entry-glitch'];
  let map = null, key = '', st = null;
  const shown = e => !!e && e.style.display !== 'none' && e.classList.contains('art') && !calm;
  // где кнопка — там и огонь; мера клетки — по площади листа
  const plan = () => { const e = $('entry'), b = $('entry-btn'); if (!shown(e) || !b) return null; const E = e.getBoundingClientRect(), B = b.getBoundingClientRect(), W = E.width, H = E.height; if (!(W > 40 && H > 40)) return null; const c = cellOf(W, H); return { W, H, w: Math.round(W / c), h: Math.round(H / c), at: [(B.left + B.width / 2 - E.left) / W, (B.top + B.height / 2 - E.top) / H] }; };
  const mapOf = p => { const k = [p.w, p.h, ...p.at.map(v => v.toFixed(3))].join(); if (k !== key) { map = burnMap(p.w, p.h, p.at, p.W / p.H); key = k; } return map; };
  const canvas = (w, h, css) => { const c = doc.createElement('canvas'); c.width = w; c.height = h; c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;' + css; return c; };
  // слова заглавной — на холст: каждая буква там же, где стоит в разметке
  function words(g, E, root) {
    const S = win.getComputedStyle(root), R = root.getBoundingClientRect(); if (S.visibility === 'hidden' || S.display === 'none' || !R.width) return; const bw = parseFloat(S.borderTopWidth) || 0;
    if (S.backgroundColor && S.backgroundColor !== 'transparent' && !/, 0\)$/.test(S.backgroundColor)) { g.fillStyle = S.backgroundColor; g.fillRect(R.left - E.left, R.top - E.top, R.width, R.height); }
    if (bw) { g.strokeStyle = S.borderTopColor; g.lineWidth = bw; g.strokeRect(R.left - E.left + bw / 2, R.top - E.top + bw / 2, R.width - bw, R.height - bw); }
    const it = doc.createTreeWalker(root, 4); for (let n = it.nextNode(); n; n = it.nextNode()) { const P = win.getComputedStyle(n.parentElement), s = n.data, r = doc.createRange(); g.font = `${P.fontStyle} ${P.fontWeight} ${P.fontSize} ${P.fontFamily}`; g.fillStyle = P.color; g.globalAlpha = +P.opacity || 1; g.textBaseline = 'alphabetic';
      for (let i = 0; i < s.length; i++) { if (/\s/.test(s[i])) continue; r.setStart(n, i); r.setEnd(n, i + 1); const q = r.getBoundingClientRect(); if (!q.width) continue; const m = g.measureText(s[i]), up = m.fontBoundingBoxAscent ?? q.height * 0.8, dn = m.fontBoundingBoxDescent ?? q.height * 0.2; g.fillText(P.textTransform === 'uppercase' ? s[i].toUpperCase() : s[i], q.left - E.left, q.top - E.top + (q.height - up - dn) / 2 + up); } g.globalAlpha = 1; }
  }
  function begin() {
    const p = plan(); if (!p || st) return false; const e = $('entry'), E = e.getBoundingClientRect(), dpr = Math.min(2, win.devicePixelRatio || 1), M = mapOf(p);
    const sheet = canvas(Math.round(p.W * dpr), Math.round(p.H * dpr), ''), edge = canvas(p.w, p.h, 'image-rendering:pixelated;'), hole = canvas(p.w, p.h, ''), g = sheet.getContext('2d'), ge = edge.getContext('2d'), gh = hole.getContext('2d');
    g.fillStyle = '#0D0B0A'; g.fillRect(0, 0, sheet.width, sheet.height); for (const id of all) { const c = $(id); if (c && c.width) g.drawImage(c, 0, 0, sheet.width, sheet.height); } g.setTransform(dpr, 0, 0, dpr, 0, 0); for (const id of ['entry-afisha', 'entry-btn']) { const q = $(id); if (q) words(g, E, q); } g.setTransform(1, 0, 0, 1, 0, 0);
    const box = doc.createElement('div'); box.id = 'p3title'; box.setAttribute('aria-hidden', 'true'); box.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;'; box.append(sheet, edge);
    e.insertBefore(box, $('entry-art')); e.classList.add('burning');                                   // под рамкой картины: строка ожидания стоит в ней и остаётся видна
    st = { M, box, sheet, edge, hole, g, ge, gh, px: ge.createImageData(p.w, p.h), no: gh.createImageData(p.w, p.h), tau: 0, t: 0, go: false, last: 0, snd: 0 }; win.requestAnimationFrame(step); return true;
  }
  function draw() {
    const { M, g, ge, gh, sheet, hole, px, no, t } = st, left = burnFrame(M, t, px.data, no.data); flakes(M, t, px.data); ge.putImageData(px, 0, 0); gh.putImageData(no, 0, 0);
    g.globalCompositeOperation = 'destination-out'; g.imageSmoothingEnabled = false; g.drawImage(hole, 0, 0, sheet.width, sheet.height); return left;      // прожжённое стирается в самом листе: назад бумага не растёт
  }
  function step(now) {
    if (!st) return; const dt = st.last ? Math.min(0.12, (now - st.last) / 1000) : 0; st.last = now; st.tau += dt; if (st.go) st.t += dt * (awake() ? 2.6 : 1); else st.t = Math.max(st.t, smoulderAt(st.tau));
    let left = 1; try { left = draw(); } catch (e) { end(); return; }
    if (sound && st.go && st.t < SB.T && st.t > st.snd) { st.snd = st.t + 0.62; try { sound(Math.sin(Math.PI * Math.min(1, st.t / SB.T))); } catch (e) { /* звука нет — горит молча */ } }
    if (st.go && (left < 2e-4 || st.t > SB.T + 1.6)) end(); else win.requestAnimationFrame(step);
  }
  function end() { if (!st) return; st.box.remove(); for (const c of [st.sheet, st.edge, st.hole]) c.width = c.height = 0; st = null; map = null; key = ''; const e = $('entry'); if (e) e.classList.remove('burning'); }      // холсты — в ноль: телефон отдаёт их память сразу, а не когда-нибудь
  const safe = f => { try { return f(); } catch (e) { end(); return false; } };
  return {
    press: () => safe(begin),
    enter: () => safe(() => { if (!st && !begin()) return false; st.go = true; st.box.style.position = 'fixed'; st.box.style.zIndex = '60'; doc.body.append(st.box); return true; }),
    // карта — заранее, пока гость смотрит на заглавную: это полторы десятых секунды, и нажатие их не ждёт
    warm: () => safe(() => { const p = plan(); if (p && !st) mapOf(p); return !!p; }),
    on: () => !!st, end, info: () => st && { t: st.t, go: st.go, w: st.M.w, h: st.M.h },
  };
}
