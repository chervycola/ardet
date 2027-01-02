// ═══════════════════════════════════════
// ТИТУЛЬНЫЙ ЛИСТ ГОРИТ — холст и ход прожога (счёт — sheetburn.js; слово автора 02.01.2027).
//   press() — нажали, а мир ещё собирается: у кнопки тлеет. Главный поток в это время занят, кадров ему почти не достаётся (телефон — шесть за три секунды), и огонь, нарисованный по кадрам, стоял бы
//     картинкой. Поэтому тление — лента готовых кадров на самой кнопке: её двигает браузер, и при занятом потоке тоже. Заглавная под ней живая: повернули телефон — лента снимается заново.
//   enter() — мир готов, заглавную сейчас снимут. Сгорает её копия — холст поверх мира, нажатий не ловит, поэтому ни одна клавиша, ни вход, ни «подхват» листа не меняются. Гость уже на ногах
//     (awake) — догорает быстрее: лист не держит.
// Копия — картина, сбой по бокам, щит с афишей и нажатая кнопка: слова — теми же шрифтами, по буквам, на своих местах.
// Нет картины, «меньше движения» или что-то не вышло — листа нет, и всё как прежде: красота входу не помеха.
// ═══════════════════════════════════════
import { SB, REEL, burnMap, burnFrame, flames, sparks, flakes, cellOf, smoulderAt, emberBox, emberFrame } from './sheetburn.js';

export function makeTitleBurn({ doc = document, win = window, calm = false, sound = null, awake = () => false } = {}) {
  const $ = id => doc.getElementById(id), now = () => win.performance.now(), pass = 'pointer-events:none;overflow:hidden;';
  let map = null, key = '', em = null, st = null;             // em — тлеет у кнопки, st — горит весь лист
  const shown = e => !!e && e.style.display !== 'none' && e.classList.contains('art') && !calm;
  // где кнопка — там и огонь; мера клетки — по площади листа; городок нарисован в рамке картины (title.js) на одном и том же месте — TOWN, доли рамки
  const TOWN = [0.573, 0.79];
  const plan = () => { const e = $('entry'), b = $('entry-btn'); if (!shown(e) || !b) return null; const E = e.getBoundingClientRect(), B = b.getBoundingClientRect(), W = E.width, H = E.height; if (!(W > 40 && H > 40)) return null; const c = cellOf(W, H), a = $('entry-art'), A = a && a.getBoundingClientRect(); return { E, B, W, H, w: Math.round(W / c), h: Math.round(H / c), at: [(B.left + B.width / 2 - E.left) / W, (B.top + B.height / 2 - E.top) / H], keep: A && A.width > 40 ? [(A.left + A.width * TOWN[0] - E.left) / W, (A.top + A.height * TOWN[1] - E.top) / H] : null }; };
  const mapOf = p => { const k = [p.w, p.h, ...[...p.at, ...(p.keep || [])].map(v => v.toFixed(3))].join(); if (k !== key) { map = burnMap(p.w, p.h, p.at, p.W / p.H, p.W * p.H, p.keep); key = k; } return map; };
  const canvas = (w, h, css = '') => { const c = doc.createElement('canvas'); c.width = w; c.height = h; c.style.cssText = css; return c; }, drop = (...C) => { for (const c of C) c.width = c.height = 0; };      // холст — в ноль: телефон отдаёт его память сразу, а не когда-нибудь
  // слова заглавной — на холст: каждая буква там же, где стоит в разметке
  function words(g, E, root) {
    const S = win.getComputedStyle(root), R = root.getBoundingClientRect(); if (S.visibility === 'hidden' || S.display === 'none' || !R.width) return; const bw = parseFloat(S.borderTopWidth) || 0;
    if (S.backgroundColor && S.backgroundColor !== 'transparent' && !/, 0\)$/.test(S.backgroundColor)) { g.fillStyle = S.backgroundColor; g.fillRect(R.left - E.left, R.top - E.top, R.width, R.height); }
    if (bw) { g.strokeStyle = S.borderTopColor; g.lineWidth = bw; g.strokeRect(R.left - E.left + bw / 2, R.top - E.top + bw / 2, R.width - bw, R.height - bw); }
    const it = doc.createTreeWalker(root, 4); for (let n = it.nextNode(); n; n = it.nextNode()) { const P = win.getComputedStyle(n.parentElement), s = n.data, r = doc.createRange(); g.font = `${P.fontStyle} ${P.fontWeight} ${P.fontSize} ${P.fontFamily}`; g.fillStyle = P.color; g.globalAlpha = +P.opacity || 1; g.textBaseline = 'alphabetic';
      for (let i = 0; i < s.length; i++) { if (/\s/.test(s[i])) continue; r.setStart(n, i); r.setEnd(n, i + 1); const q = r.getBoundingClientRect(); if (!q.width) continue; const m = g.measureText(s[i]), up = m.fontBoundingBoxAscent ?? q.height * 0.8, dn = m.fontBoundingBoxDescent ?? q.height * 0.2; g.fillText(P.textTransform === 'uppercase' ? s[i].toUpperCase() : s[i], q.left - E.left, q.top - E.top + (q.height - up - dn) / 2 + up); } g.globalAlpha = 1; }
  }
  // копия заглавной, k точек холста на точку страницы. Цвет кнопки меняется плавно, а на копии она уже нажата: на миг снимка плавность снята
  function copy(p, k, css) {
    const c = canvas(Math.round(p.W * k), Math.round(p.H * k), css), g = c.getContext('2d'), b = $('entry-btn'); g.fillStyle = '#0D0B0A'; g.fillRect(0, 0, c.width, c.height); for (const id of ['entry-canvas', 'entry-glitch']) { const q = $(id); if (q && q.width) g.drawImage(q, 0, 0, c.width, c.height); }
    g.setTransform(k, 0, 0, k, 0, 0); b.style.transition = 'none'; for (const q of [$('entry-afisha'), b]) if (q) words(g, p.E, q); b.style.transition = ''; g.setTransform(1, 0, 0, 1, 0, 0); return c;
  }
  // рисунок клетками: огню есть что освещать. Не дали прочесть — горит без света
  const cells = (c, p) => { try { const q = canvas(p.w, p.h), g = q.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0, p.w, p.h); const d = g.getImageData(0, 0, p.w, p.h).data; drop(q); return d; } catch (e) { return null; } };
  // ── тлеет ── tau — сколько уже тлело: лента, снятая заново, идёт с того же места
  function ember(tau = 0) {
    const p = plan(); if (!p) return false; const M = mapOf(p), full = copy(p, 1); M.col = cells(full, p); drop(full);
    const B = emberBox(M), bw = B[2] - B[0], bh = B[3] - B[1], cw = p.W / p.w, ch = p.H / p.h, { GROW, LICK, COLS } = REEL, n = GROW + LICK, b = $('entry-btn'), edge = parseFloat(win.getComputedStyle(b).borderTopWidth) || 0;
    const reel = canvas(bw * COLS, bh * Math.ceil(n / COLS), `display:block;width:${bw * COLS * cw}px;height:${bh * Math.ceil(n / COLS) * ch}px;max-width:none;image-rendering:pixelated;`), g = reel.getContext('2d'), px = g.createImageData(p.w, p.h), no = new Uint8ClampedArray(px.data.length);
    for (let f = 0; f < n; f++) { emberFrame(M, f, px.data, no, B); g.putImageData(px, (f % COLS) * bw - B[0], Math.floor(f / COLS) * bh - B[1], B[0], B[1], bw, bh); }
    const box = doc.createElement('i'), film = doc.createElement('i'), at = (f, o = 0) => { const X = k => -(k % COLS) * bw * cw, Y = k => -Math.floor(k / COLS) * bh * ch; return `translate(${(X(f) - (o && X(o))).toFixed(2)}px,${(Y(f) - (o && Y(o))).toFixed(2)}px)`; };
    box.setAttribute('aria-hidden', 'true'); box.style.cssText = `position:absolute;display:block;left:${B[0] * cw + p.E.left - p.B.left - edge}px;top:${B[1] * ch + p.E.top - p.B.top - edge}px;width:${bw * cw}px;height:${bh * ch}px;${pass}`; film.style.cssText = `position:absolute;display:block;left:0;top:0;transform:${at(GROW)};`; film.append(reel); box.append(film); b.append(box);
    // Чтобы лента шла и при занятом потоке: сдвиг — точками, а не долями; ступени — парами ключей, а не steps(); на одном слое — одно движение. Поэтому наружный слой показывает, как занялось, и встаёт,
    // а внутренний гоняет по кругу, как горит (проверено на странице с занятым потоком, 02.01.2027)
    const run = (e, K, sec, delay, o) => { if (e.animate) e.animate(K.flatMap((m, i) => [{ offset: i / K.length, transform: m }, { offset: i < K.length - 1 ? (i + 1) / K.length - 1e-5 : 1, transform: m }]), { duration: sec * 1000, delay: delay * 1000, ...o }); }, seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
    run(film, seq(GROW, i => at(i)).concat(at(GROW)), SB.GROW * (GROW + 1) / GROW, -tau, { fill: 'both' }); run(reel, seq(LICK, i => at(GROW + i, GROW)), SB.LICK, SB.GROW - tau, { iterations: Infinity });
    em = { box, reel, t0: now() - tau * 1000 }; return true;
  }
  const smothered = () => { if (!em) return 0; const tau = (now() - em.t0) / 1000; em.box.remove(); drop(em.reel); em = null; return tau; };
  if (win.addEventListener) win.addEventListener('resize', () => { if (em) win.requestAnimationFrame(() => win.requestAnimationFrame(() => { if (em) safe(() => ember(smothered())); })); });      // заглавная перерисовалась под новый экран (title.js) — и лента за нею
  // ── горит ──
  function begin(tau) {
    const p = plan(); if (!p) return false; const M = mapOf(p), fit = 'position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:cover;object-position:50% 42%;', sheet = copy(p, Math.min(2, win.devicePixelRatio || 1), fit), edge = canvas(p.w, p.h, fit + 'image-rendering:pixelated;'), hole = canvas(p.w, p.h), g = sheet.getContext('2d'), ge = edge.getContext('2d'), gh = hole.getContext('2d'); M.col = cells(sheet, p);      // экран повернули посреди пожара — лист не тянется, а заполняет его своей мерой
    const box = doc.createElement('div'); box.id = 'p3title'; box.setAttribute('aria-hidden', 'true'); box.style.cssText = 'position:fixed;inset:0;z-index:60;' + pass; box.append(sheet, edge); doc.body.append(box);
    st = { M, box, sheet, edge, hole, g, ge, gh, px: ge.createImageData(p.w, p.h), no: gh.createImageData(p.w, p.h), t: smoulderAt(tau), was: 0, last: 0, snd: 0, warm: false }; draw(); win.requestAnimationFrame(step); return true;
  }
  function draw() {
    const { M, g, ge, gh, sheet, hole, px, no, t } = st, left = burnFrame(M, t, px.data, no.data); flames(M, t, px.data); sparks(M, t, px.data, no.data); flakes(M, t, px.data); ge.putImageData(px, 0, 0); gh.putImageData(no, 0, 0);
    g.globalCompositeOperation = 'destination-out'; g.imageSmoothingEnabled = false; g.drawImage(hole, 0, 0, sheet.width, sheet.height); return left;      // прожжённое стирается в самом листе: назад бумага не растёт
  }
  function step(at) {
    if (!st) return; const dt = st.last ? Math.min(0.12, (at - st.last) / 1000) : 0; st.last = at; st.t += dt * (awake() ? 2.6 : 1);
    let left = 1; try { left = draw(); } catch (e) { lost(e); return; }
    if (sound) { try { hear(); } catch (e) { /* звука нет — горит молча */ } }
    if ((left < 2e-4 && st.t > SB.T + SB.LID) || st.t > SB.T + 1.6) end(); else win.requestAnimationFrame(step);      // листа уже нет, а веки ещё смыкаются (eyeAt)
  }
  // треск — пока горит; полыхнуло — вылетели искры; каждая, где легла, там и щёлкнула. Хлопок лепится загодя, пока на листе одно пятнышко: в кадр вылета он стоил бы этого кадра
  function hear() {
    const { M, t, was } = st; if (!st.warm && t > 0.3) { st.warm = true; if (t < SB.BURST) sound('warm', 0, 0); } if (t < SB.T && t > st.snd) { st.snd = t + 0.62; sound('burn', Math.sin(Math.PI * Math.min(1, t / SB.T)), 0); } if (was < SB.BURST && t >= SB.BURST) sound('flare', 1, 0);
    for (let k = 1; k < M.S.length; k++) { const s = M.S[k]; if (was < s.land && t >= s.land) sound('spark', 0.5 + 0.5 * ((k * 7) % 5) / 4, 1.4 * (s.x / M.aspect - 0.5)); } st.was = t;
  }
  function end() { smothered(); if (!st) return; st.box.remove(); drop(st.sheet, st.edge, st.hole); st = null; map = null; key = ''; }
  const lost = e => { end(); if (win.console) win.console.warn('[титульный лист]', e); return false; }, safe = f => { try { return f(); } catch (e) { return lost(e); } };      // красота не вышла — вход цел, а причина видна в журнале
  return {
    press: () => safe(() => !em && !st && ember()),
    enter: () => safe(() => !st && begin(smothered())),
    // карта — заранее, пока гость смотрит на заглавную: это полторы десятых секунды, и нажатие их не ждёт
    warm: () => safe(() => { const p = plan(); if (p && !st) mapOf(p); return !!p; }),
    on: () => !!(em || st), end, info: () => (st ? { t: st.t, go: true, w: st.M.w, h: st.M.h } : em ? { t: smoulderAt((now() - em.t0) / 1000), go: false } : null),
  };
}
