// ═══════════════════════════════════════
// ПЛАН МЕСТНОСТИ — лист 1, по клавише M (Ь); на телефоне — из описи «§». Утверждён автором 24.10 (3А): кадастровый лист на бумаге, клетки диска «кольцо × сторона», пройденное ногами
// помечено карандашом и подписано от руки (src/content/cell_titles.js), непройденное пусто, огонь и «ты» — киноварью, справа ведомость, штамп «ОБМЕР — НОГАМИ». Слова — прежней игры
// (src/ui/worldmap.js drawLocal, drawLocalSide), своих здесь нет.
//   СПИЛ. В объёме лист показал, что мир — ствол: кольца — годы, середина старше всего, у коры — «сейчас», пять швов между сторонами — трещины. Поэтому карандаш идёт не косой штриховкой, а по
//   кольцу: прошёл клетку — в ней проступили годичные кольца. У каждой эпохи их поровну, а кольца к краю уже: время сжимается. Словами об этом не говорится.
//   ПРОГАР. Мир горит от середины — прогорает и лист, в том же месте, что его оборот (cartmap.js scorchDepth): сердцевина выгорает. Дыра настоящая: сквозь неё виден сам мир. Где карты больше нет, там
//   смотришь на местность. «Ты» висит и над дырой: бумаги под ним нет, а он есть. Ведомость цела: сгоревшая эпоха в ней — «ПОГАШЕНО».
//   КАРАНДАШ. Пройденное с прошлого раза дочерчивается на глазах. Точки по листу — следы: где ступал, раз в STEP единиц.
// Чистое (геометрия, ведомость, след) отдельно от холста: test/plan.mjs.
// ═══════════════════════════════════════
import { PLAN_GEO as P } from './plangeo.js';
import { faceOf } from './type.js';
import { CELL_TITLES } from '../src/content/cell_titles.js';
import { SEGMENTS } from '../src/content/ulitsa_db.js';
import { SIDE_RU } from '../src/world/placeStamp.js';
import { hasSignature, signatureSVG } from '../src/ui/signature.js';

export const SIDES5 = ['north', 'south', 'west', 'east', 'plain'], ABBR = { north: 'С', south: 'Ю', west: 'З', east: 'В', plain: 'Р' }, RINGS9 = SEGMENTS.length;
const INK = { paper: '#E8DCC3', sepia: '#3A3026', red: '#C23B2B', candle: '#E28A3A', lead: '#38332f', night: '#0D0B0A', bone: '#D9CFB8' };
const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, roll = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const wave = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return mix(roll(i, s), roll(i + 1, s), u) - 0.5; };

// ── спил: радиусы кромок и швы ──
const un = L => { let p = 0; return Float64Array.from(L, d => (p += d) * P.u); }, un2 = L => { const o = []; let x = 0, y = 0; for (let i = 0; i < L.length; i += 2) { x += L[i]; y += L[i + 1]; o.push([x * P.u, y * P.u]); } return o; };
export const RIM = P.rings.map(un), MID = P.c, LAKE_LINES = P.lake.map(un2);
// радиус внешней кромки кольца k под углом a (0 — городок, 10 — огонь)
export function rim(k, a) { const L = RIM[k], u = ((a / TAU) % 1 + 1) % 1 * P.n, i = Math.floor(u), f = u - i; return mix(L[i % P.n], L[(i + 1) % P.n], f); }
export const ringPoint = (n, f, a) => { const r = mix(rim(n - 1, a), rim(n, a), f); return [MID[0] + Math.cos(a) * r, MID[1] + Math.sin(a) * r]; };
// по часовой: шов, с которого сторона начинается, и шов, которым кончается
const FROM = { north: ['west-north', 'north-plain'], plain: ['north-plain', 'plain-east'], east: ['plain-east', 'east-south'], south: ['east-south', 'south-west'], west: ['south-west', 'west-north'] };
const SEAM = Object.fromEntries(Object.entries(P.seams).map(([k, L]) => [k, un2(L).map(([x, y]) => [Math.hypot(x - MID[0], y - MID[1]), Math.atan2(y - MID[1], x - MID[0])])]));
export const SEAM_LINES = Object.values(P.seams).map(un2);
function seamAt(name, r) { const L = SEAM[name]; if (r <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (r <= L[i][0]) { let d = L[i][1] - L[i - 1][1]; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return L[i - 1][1] + d * (r - L[i - 1][0]) / (L[i][0] - L[i - 1][0]); } return L[L.length - 1][1]; }
// где на кольце n, на доле f его ширины, лежит сторона: углы от и до, второй всегда больше
export function spanOf(n, side, f = 0.5) {
  const end = name => { let a = seamAt(name, 1e9); for (let k = 0; k < 4; k++) a = seamAt(name, mix(rim(n - 1, a), rim(n, a), f)); return a; }; const a0 = end(FROM[side][0]); let a1 = end(FROM[side][1]); while (a1 < a0) a1 += TAU; return [a0, a1];
}
// годичные кольца клетки: по одной ломаной на черту. m — сколько черт; gap — [доля от, до, угол от, до]: место, где стоит подпись, карандаш обходит
export const LINES = 8;
export function grain(n, side, m = LINES, gap = null) {
  const out = [], seed = n * 7 + SIDES5.indexOf(side);
  for (let i = 0; i < m; i++) {
    const f = 0.07 + 0.86 * (i + 0.5) / m, [a0, a1] = spanOf(n, side, f), R = (rim(n - 1, (a0 + a1) / 2) + rim(n, (a0 + a1) / 2)) / 2, w = rim(n, (a0 + a1) / 2) - rim(n - 1, (a0 + a1) / 2), s = 70 / R, b0 = a0 + (18 + 60 * roll(i, seed)) / R, b1 = a1 - (18 + 60 * roll(i, seed + 31)) / R; let L = [];
    const put = () => { if (L.length > 2) out.push({ pts: L, w: 0.8 + 0.5 * roll(i, seed + 5), a: 0.5 + 0.35 * roll(i, seed + 9), i }); L = []; };
    for (let a = b0; a < b1; a += s) {
      const g = f + (wave(a * R / 620, seed + i * 3) * 0.5) / m;
      if (gap && f > gap[0] && f < gap[1] && a > gap[2] && a < gap[3]) { put(); continue; }
      if (roll(Math.floor(a * R / 900), seed + i * 11) > 0.965) { put(); continue; }                                       // карандаш оторвали от бумаги
      L.push(ringPoint(n, cl(g, 0.02, 0.98), a));
    }
    put(); void w;
  }
  return out;
}

// ── рельеф: горы штрихом по склону, каньоны бороздой ── L: { MASSIFS, massifH, CANYONS } (src/world/landforms.js). Считается раз
export function reliefOf(L, sx = 250, sy = 175) {
  const hatch = []; for (const m of L.MASSIFS) for (let y = m.cy - m.ry; y <= m.cy + m.ry; y += sy) for (let x = m.cx - m.rx + (Math.round((y - m.cy) / sy) & 1) * sx / 2; x <= m.cx + m.rx; x += sx) { const X = x + (roll(x, y) - 0.5) * 60, Y = y + (roll(y, x) - 0.5) * 50, h = L.massifH(m, X, Y); if (h < 18) continue; const gx = L.massifH(m, X + 40, Y) - L.massifH(m, X - 40, Y), gy = L.massifH(m, X, Y + 40) - L.massifH(m, X, Y - 40), q = Math.hypot(gx, gy); if (q < 1) continue; hatch.push({ x: X, y: Y, ux: -gx / q, uy: -gy / q, k: Math.min(1, q / 26), a: Math.min(1, h / m.H) }); }
  return { hatch, cuts: L.CANYONS.map(c => c.pts) };
}

// ── подпись от руки: идёт вдоль кольца; на юге читается так же, слева направо ──
const FACE = 'pencil', CAPH = 600; export const HAND_FACE = FACE;
// всё, что карандаш может вписать: названия клеток, имена мест, «ты», цифры (tools/type/collect.mjs — какие буквы печь)
export const planWords = names => [...Object.values(CELL_TITLES), ...names.filter(Boolean), 'ты', '0123456789'];
export function wordWidth(s, h) { const F = faceOf(FACE); let w = 0; for (const ch of s) w += (F.map.get(ch) || { w: F.space }).w; return w * h / CAPH; }
// знаки вдоль дуги: [знак, x, y, наклон]; h — рост прописной в единицах мира. Ставятся по длине самой кривой, а не по углу: у городка кольцо угловатое, и буквы разъехались бы.
// WET — угол, который в кольце занимает озеро: по воде карандаш не пишет, имя встаёт рядом
const WET = new Map(); for (const L of LAKE_LINES) for (const [x, y] of L) { const a = Math.atan2(y - MID[1], x - MID[0]), r = Math.hypot(x - MID[0], y - MID[1]); for (let n = 1; n <= RINGS9; n++) { const r0 = rim(n - 1, a), r1 = rim(n, a), e = (r1 - r0) * 0.3; if (r < r0 + e || r > r1 - e) continue; const q = WET.get(n) || [a, a]; WET.set(n, [Math.min(q[0], a), Math.max(q[1], a)]); } }
const ROAD = { north: -Math.PI / 2, east: 0, south: Math.PI / 2, west: Math.PI };
// near — угол, у которого имя должно встать (вблизи — против середины вида): держится его, пока помещается в своей клетке
export function along(n, side, s, h, f = 0.5, near = null) {
  const F = faceOf(FACE), [a0, a1] = spanOf(n, side, f), up = side === 'south' ? -1 : 1, W = wordWidth(s, h), out = [], da = 0.004 * up, half = W / 2 / rim(n, (a0 + a1) / 2) * 1.08 + 0.02; let am = (a0 + a1) / 2, bad = false; if (near !== null) { let q = near; while (q < a0 - Math.PI) q += TAU; while (q > a1 + Math.PI) q -= TAU; am = a1 - a0 > half * 2 ? cl(q, a0 + half, a1 - half) : (a0 + a1) / 2; }
  // место занято: у равнины — озеро, у прочих сторон — дорога: по ней ходит «ты». Имя встаёт рядом, на одной стороне со всеми: столбцом у дороги. bad — рядом не поместилось
  const road = ROAD[side], wet = road === undefined ? WET.get(n) : [road - 250 / rim(n, road), road + 250 / rim(n, road)];
  if (wet) { const T = TAU * Math.round((am - (wet[0] + wet[1]) / 2) / TAU), w0 = wet[0] + T, w1 = wet[1] + T; if (am + half > w0 && am - half < w1) { const l = w0 - half, r = w1 + half, okL = l - half > a0, okR = r + half < a1, L1 = road === undefined || near !== null ? okL && (!okR || am - l <= r - am) : side === 'south' || side === 'north'; if (L1 ? okL : okR) am = L1 ? l : r; else if (road === undefined && okR) am = r; else bad = true; } }
  // кривая от середины в обе стороны: угол → длина; наклон — по отрезку в полтора роста, чтобы буква не качалась на каждом изгибе
  const P0 = ringPoint(n, f, am), arm = dir => { const L = [[0, am]]; let p = P0, l = 0, a = am; while (l < W / 2 + h * 3 && Math.abs(a - am) < 2.4) { a += da * dir; const q = ringPoint(n, f, a); l += Math.hypot(q[0] - p[0], q[1] - p[1]); L.push([l, a]); p = q; } return L; }, fore = arm(1), back = arm(-1);
  const angle = u => { const L = u < 0 ? back : fore, v = Math.abs(u); let lo = 0, hi = L.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m][0] <= v) lo = m; else hi = m; } const [l0, x0] = L[lo], [l1, x1] = L[hi]; return x0 + (x1 - x0) * cl((v - l0) / Math.max(1e-6, l1 - l0), 0, 1); }, at = u => ringPoint(n, f, angle(u));
  let u = -W / 2; for (const ch of s) { const g = F.map.get(ch), w = (g || { w: F.space }).w * h / CAPH, m = u + w / 2; if (g) { const [x, y] = at(m), A = at(m - h * 0.75), B = at(m + h * 0.75), r = Math.atan2(B[1] - A[1], B[0] - A[0]); out.push([ch, x - Math.sin(r) * h * 0.36 - Math.cos(r) * w / 2, y + Math.cos(r) * h * 0.36 - Math.sin(r) * w / 2, r]); } u += w; }
  const e0 = angle(-W / 2), e1 = angle(W / 2); return { out, W, am, bad, from: Math.min(e0, e1), to: Math.max(e0, e1) };
}

// ── след: где ступал ── точка раз в STEP единиц, каждое место один раз; четыре знака на точку
export const TRACE = { KEY: 'ardet3d_trace', STEP: 160, MAX: 2400, U: 8 };
const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', two = v => A64[(v >> 6) & 63] + A64[v & 63];
export function unTrace(s) { const o = []; if (typeof s !== 'string' || s.length % 4 || /[^\w-]/.test(s)) return o; for (let i = 0; i + 4 <= s.length && o.length < TRACE.MAX; i += 4) { const v = [0, 1, 2, 3].map(k => A64.indexOf(s[i + k])); o.push([(v[0] * 64 + v[1]) * TRACE.U, (v[2] * 64 + v[3]) * TRACE.U]); } return o; }
export const toTrace = L => L.map(([x, y]) => two(Math.round(x / TRACE.U)) + two(Math.round(y / TRACE.U))).join('');
export function makeTrace(store = null) {
  let raw = ''; try { raw = (store && store.getItem(TRACE.KEY)) || ''; } catch (e) { /* не помнится */ } const pts = unTrace(raw), tile = (x, y) => Math.floor(x / TRACE.STEP) + ':' + Math.floor(y / TRACE.STEP), been = new Set(pts.map(p => tile(...p)));
  return { pts, step(x, y) { const k = tile(x, y); if (!(x > 0 && y > 0 && x < 32000 && y < 32000) || been.has(k) || pts.length >= TRACE.MAX) return false; been.add(k); pts.push([x, y]); if (store) try { store.setItem(TRACE.KEY, toTrace(pts)); } catch (e) { /* не помнится */ } return true; } };
}

// ── ведомость ── слова прежней игры
export const whereName = (n, side) => (n === 0 ? 'городок · вне времени' : n <= RINGS9 ? `кольцо ${n} · ${side ? SIDE_RU[side] + ' · ' : ''}${SEGMENTS[n - 1].name}` : n === RINGS9 + 1 ? 'кольцо огня' : 'за огнём · край');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// d: { walked: Set клеток, zone: { ring, side }, seen, total, gone: Set сгоревших колец }; st: { back — есть ли оборот, touch, at — клетка под рукой }
export const known = (d, n) => n === d.zone.ring || SIDES5.some(s => d.walked.has(n + ':' + s));
export function capOf(d, id) { if (!id) return ''; if (id === 'town') return whereName(0); const [r, side] = id.split(':'), n = +r; if (!side) return whereName(n); const k = known(d, n), t = d.walked.has(id) && CELL_TITLES[SEGMENTS[n - 1].id + ':' + side]; return (k ? whereName(n, side) : `кольцо ${n} · ${SIDE_RU[side]} · · · ·`) + (t ? ` — «${t}»` : ''); }
// печать — овал, как велит набор (NEUROSTYLE §Печати); краска легла неровно
const QUENCHED = '<em><svg viewBox="0 0 86 19" width="76" height="19" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="43" cy="9.5" rx="42" ry="8.5" fill="none" stroke="#C23B2B" stroke-width="1.4" stroke-dasharray="61 1.4 38 .8 74 2.2 33 .6"/></svg><span>ПОГАШЕНО</span></em>';
export function sideHTML(d, st = {}) {
  const Z = d.zone, me = Z.side && CELL_TITLES[(SEGMENTS[Z.ring - 1] || {}).id + ':' + Z.side], filled = [...d.walked].filter(k => /^\d:\w+$/.test(k)).length;
  const rows = SEGMENTS.map((sg, i) => { const n = i + 1, k = known(d, n); return `<div class="pr${n === Z.ring ? ' here' : ''}${k ? '' : ' none'}${d.gone.has(n) ? ' gone' : ''}" data-ring="${n}"><b>${n}</b><span>${k ? esc(sg.name) : '· · ·'}</span>${SIDES5.map(s => `<i class="${d.walked.has(n + ':' + s) ? 'on' : ''}${n === Z.ring && s === Z.side ? ' me' : ''}"></i>`).join('')}${d.gone.has(n) ? QUENCHED : ''}</div>`; }).join('');
  return `<p class="pme">ты: ${esc(whereName(Z.ring, Z.side))}</p>${me ? `<p class="pcell">клетка «${esc(me)}»</p>` : ''}<p class="psum">граф заполнено: ${filled} из ${RINGS9 * 5} · мест осмотрено: ${d.seen}\u00a0из\u00a0${d.total}</p>`
    + `<div class="pr ph"><b></b><span>КОЛЬЦО · ЭПОХА</span>${SIDES5.map(s => `<i>${ABBR[s]}</i>`).join('')}</div>${rows}<p class="prim">за девятым — огонь, за огнём — край</p><div class="pin" data-town="1"></div>`
    + `<div class="psign"><span>ОБМЕР ПРОИЗВЁЛ</span>${hasSignature() ? signatureSVG(22, '#241d18') : '<em>— от подписи уклонился</em>'}</div>`
    + `<div class="pleg"><span><i class="l1"></i>пройдено ногами</span><span><i class="l2"></i>осмотрено</span><span><i class="l3"></i>ты</span></div>`;
}

// ── раскладка листа на экране ── w, h — окно, extra — сколько ведомости не хватило высоты (на телефоне); отдаёт величину листа, поле рисунка и столбец ведомости
export function layoutOf(w, h, extra = 0) {
  if (w < 620 && h > w) { const W = w - 16, fw = W - 24, short = h < 720, side = (short ? 236 : 296) + extra, fh = Math.max(180, Math.min(Math.round(fw * 0.95), Math.round(h * 0.95) - side - 98)); return { W, H: 34 + fh + 24 + side + 40, field: { x: 12, y: 34, w: fw, h: fh }, side: { x: 14, y: 34 + fh + 24, w: W - 28, h: side }, tall: true, short }; }
  const low = h < 460, most = Math.min(w - (low ? 16 : 40), 1240), H = Math.min(Math.round(h * (low ? 0.97 : 0.92)), 800), sw = low ? 252 : cl(Math.round(most * 0.25), 268, 280), top = low ? 28 : 44, bot = low ? 30 : 42, pad = low ? 34 : 60, fh = H - top - bot, fw = Math.min(most - sw - pad, Math.round(fh * 1.12)), W = fw + sw + pad; return { W, H, field: { x: low ? 12 : 20, y: top, w: fw, h: fh }, side: { x: W - sw - (low ? 10 : 20), y: top, w: sw, h: fh }, tall: false, low };
}
// весь спил в поле; z — во сколько раз ближе, c — что в середине
const REACH = Math.max(...RIM[RINGS9 + 1]), SPAN = (() => { let x = 0, y = 0; for (let i = 0; i < P.n; i++) { const a = i / P.n * TAU, r = RIM[RINGS9 + 1][i]; x = Math.max(x, Math.abs(Math.cos(a) * r)); y = Math.max(y, Math.abs(Math.sin(a) * r)); } return [x, y]; })();
export function viewOf(F, z = 1, c = MID) { const k0 = Math.min(F.w / (2 * SPAN[0] + 700), F.h / (2 * SPAN[1] + 700)), k = k0 * z, hx = F.w / 2 / k, hy = F.h / 2 / k, lx = Math.max(0, SPAN[0] + 350 - hx), ly = Math.max(0, SPAN[1] + 350 - hy); return { k, k0, z, x: cl(c[0], MID[0] - lx, MID[0] + lx), y: cl(c[1], MID[1] - ly, MID[1] + ly), F }; }
export const toPx = (V, x, y) => [V.F.x + V.F.w / 2 + (x - V.x) * V.k, V.F.y + V.F.h / 2 + (y - V.y) * V.k], toWorld = (V, X, Y) => [V.x + (X - V.F.x - V.F.w / 2) / V.k, V.y + (Y - V.F.y - V.F.h / 2) / V.k];
export { REACH };

// ═══ РИСУНОК ═══ холсты: base — печать, lead — карандаш, hole — прогар. cv(w, h) — холст
const rgba = (c, a) => { const v = parseInt(c.slice(1), 16); return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${a})`; };
const GL = new Map();
function glyph(ch) { let q = GL.get(ch); if (q !== undefined) return q; const g = faceOf(FACE).map.get(ch); if (!g) { GL.set(ch, null); return null; } q = new Path2D(); for (let i = 0; i < g.t.length; i += 3) { let [a, b, c] = [g.t[i], g.t[i + 1], g.t[i + 2]]; const X = j => g.p[j * 2] / CAPH, Y = j => -g.p[j * 2 + 1] / CAPH; if ((X(b) - X(a)) * (Y(c) - Y(a)) - (X(c) - X(a)) * (Y(b) - Y(a)) < 0) [b, c] = [c, b]; q.moveTo(X(a), Y(a)); q.lineTo(X(b), Y(b)); q.lineTo(X(c), Y(c)); q.closePath(); } GL.set(ch, q); return q; }
// строка рукой прямо на листе (не вдоль кольца): x — середина или начало, y — низ строки, h — рост прописной, точек
export function hand(g, s, x, y, h, col, { center = false, rot = 0 } = {}) { const F = faceOf(FACE); g.save(); g.translate(x, y); g.rotate(rot); let u = center ? -wordWidth(s, h) / 2 : 0; g.fillStyle = col; for (const ch of s) { const q = glyph(ch), w = (F.map.get(ch) || { w: F.space }).w * h / CAPH; if (q) { g.save(); g.translate(u, 0); g.scale(h, h); g.fill(q); g.restore(); } u += w; } g.restore(); }
const line = (g, V, pts, close = false) => { g.beginPath(); pts.forEach((p, i) => { const [X, Y] = toPx(V, p[0], p[1]); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }); if (close) g.closePath(); };

// печать: бумага, рамка, кромки колец, швы, дороги, река, горы, озеро, огонь
export function paintBase(g, L, V, D, { small = false } = {}) {
  const { W, H, field: F } = L, S = INK.sepia; g.clearRect(0, 0, W, H); g.fillStyle = INK.paper; g.fillRect(0, 0, W, H);
  // волокно, крап, побуревший край и сгибы: лист носят в кармане
  for (let i = 0, n = Math.round(W * H / 900); i < n; i++) { const x = roll(i, 1) * W, y = roll(i, 2) * H, l = 2 + 7 * roll(i, 3); g.fillStyle = rgba(roll(i, 4) > 0.5 ? '#FFF6DF' : S, 0.05 + 0.05 * roll(i, 5)); g.fillRect(x, y, roll(i, 6) > 0.5 ? l : 1, roll(i, 6) > 0.5 ? 1 : l * 0.6); }
  for (let i = 0, n = Math.round((W + H) * 2.2); i < n; i++) { const e = roll(i, 7) ** 3 * 16, s = Math.floor(roll(i, 8) * 4), t = roll(i, 9); g.fillStyle = rgba(S, 0.1 + 0.16 * roll(i, 10)); g.fillRect(s === 0 ? e : s === 1 ? W - e - 1 : t * W, s === 2 ? e : s === 3 ? H - e - 1 : t * H, 1 + roll(i, 11) * 1.6, 1); }
  for (const [x0, y0, x1, y1] of L.tall ? [[0, H / 2, W, H / 2], [W / 2, 0, W / 2, H]] : [[W / 3, 0, W / 3, H], [2 * W / 3, 0, 2 * W / 3, H], [0, H / 2, W, H / 2]]) { const n = Math.hypot(x1 - x0, y1 - y0) / 2; for (let i = 0; i < n; i++) { const t = i / n, j = (roll(i, x0 + y0) - 0.5) * 1.4; g.fillStyle = roll(i, 21) > 0.45 ? rgba('#FFF6DF', 0.5) : rgba(S, 0.16); g.fillRect(x0 + (x1 - x0) * t + (x0 === x1 ? j : 0), y0 + (y1 - y0) * t + (y0 === y1 ? j : 0), x0 === x1 ? 1 : 2, y0 === y1 ? 1 : 2); } }
  // рамка: двойная, резаная
  g.strokeStyle = rgba(S, 0.9); g.lineWidth = 1.4; g.strokeRect(F.x + 0.5, F.y + 0.5, F.w - 1, F.h - 1); g.lineWidth = 0.6; g.strokeRect(F.x + 3.5, F.y + 3.5, F.w - 7, F.h - 7);
  g.save(); g.beginPath(); g.rect(F.x + 4, F.y + 4, F.w - 8, F.h - 8); g.clip();
  const q = Math.sqrt(V.z), N = P.n, circ = (k, wob) => Array.from({ length: N + 1 }, (_, i) => { const a = i / N * TAU, r = rim(k, a) + wob; return [MID[0] + Math.cos(a) * r, MID[1] + Math.sin(a) * r]; });
  // огонь: языки вдоль девятой кромки
  const r9 = 1 / V.k; { const step = (small ? 5 : 6) * r9; let s = 0, prev = null; g.fillStyle = INK.red; for (let i = 0; i <= N * 6; i++) { const a = i / (N * 6) * TAU, r = rim(RINGS9, a), p = [MID[0] + Math.cos(a) * r, MID[1] + Math.sin(a) * r]; if (prev) s += Math.hypot(p[0] - prev[0], p[1] - prev[1]); prev = p; if (s < step) continue; s = 0; const h = (5 + 6 * roll(i, 2)) * r9 * (V.z > 1 ? 1.5 : 1) * (small ? 0.75 : 1), w = 2.1 * r9 * (V.z > 1 ? 1.5 : 1), ln = (roll(i, 3) - 0.5) * 3 * r9, c = Math.cos(a), sn = Math.sin(a), A = toPx(V, p[0] - sn * w + c * r9, p[1] + c * w + sn * r9), B = toPx(V, p[0] + sn * w + c * r9, p[1] - c * w + sn * r9), T = toPx(V, p[0] + c * h - sn * ln, p[1] + sn * h + c * ln); g.globalAlpha = 0.6 + 0.4 * roll(i, 4); g.beginPath(); g.moveTo(...A); g.lineTo(...T); g.lineTo(...B); g.closePath(); g.fill(); } g.globalAlpha = 1; }
  // горы — штрихом по склону; каньоны — бороздой
  if (D.relief) { g.lineWidth = 0.7; for (const s of D.relief.hatch) { const l = (1.6 + 2.8 * s.k) * q, [x, y] = toPx(V, s.x, s.y); g.strokeStyle = rgba(S, 0.16 + 0.34 * s.a); g.beginPath(); g.moveTo(x, y); g.lineTo(x + s.ux * l, y + s.uy * l * 0.7); g.stroke(); } for (const c of D.relief.cuts) { g.strokeStyle = rgba(S, 0.5); g.lineWidth = 2.2 * q; line(g, V, c); g.stroke(); g.strokeStyle = rgba(INK.paper, 0.95); g.lineWidth = 1.1 * q; line(g, V, c); g.stroke(); } }
  // озеро: строками
  if (P.lake.length) { g.save(); g.beginPath(); for (const R of LAKE_LINES) R.forEach((p, i) => { const [X, Y] = toPx(V, p[0], p[1]); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.clip('evenodd'); g.fillStyle = rgba(S, 0.1); g.fillRect(F.x, F.y, F.w, F.h); g.fillStyle = rgba(S, 0.45); for (let y = F.y; y < F.y + F.h; y += 3) g.fillRect(F.x, y, F.w, 0.8); g.restore(); for (const R of LAKE_LINES) { g.strokeStyle = rgba(S, 0.8); g.lineWidth = 0.9; line(g, V, R, true); g.stroke(); } }
  // река, дуги старых путей, дороги
  const walk = (pts, step, f) => { let s = 0, p0 = null; for (const p of pts) { const [X, Y] = toPx(V, p.x, p.y); if (p0) { s += Math.hypot(X - p0[0], Y - p0[1]); } p0 = [X, Y]; if (s >= step) { s = 0; f(X, Y); } } };
  for (const l of D.lines || []) {
    if (l.kind === 'river') { g.strokeStyle = rgba(S, 0.55); g.lineWidth = 1.2 * q; g.beginPath(); let i = 0; walk(l.pts, 2.5, (X, Y) => { if (i++) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.stroke(); }
    else if (l.kind === 'arc') { g.fillStyle = rgba(S, 0.34); walk(l.pts, 5, (X, Y) => g.fillRect(X - 0.5, Y - 0.5, 1, 1)); }
    else if (!l.town || V.z > 1.5) { g.fillStyle = rgba(S, 0.8); const w = l.town ? 1.1 : 1.3 * Math.min(1.5, q); walk(l.pts, l.town ? 3.2 : 3.6, (X, Y) => g.fillRect(X - w / 2, Y - w / 2, w, w)); }
  }
  // кромки колец и швы
  for (let k = 1; k <= RINGS9; k++) { g.strokeStyle = rgba(S, 0.92); g.lineWidth = 1.1; line(g, V, circ(k, 0), true); g.stroke(); }
  g.setLineDash([5, 3]); g.strokeStyle = rgba(S, 0.62); g.lineWidth = 0.8; for (const s of SEAM_LINES) { line(g, V, s); g.stroke(); } g.setLineDash([]);
  // городок: вне времени — точкой; костёр
  { const T = D.town, [x0, y0] = toPx(V, T.x0, T.y0), [x1, y1] = toPx(V, T.x1, T.y1), st = 4; g.fillStyle = rgba(S, 0.5); if (V.z < 2.5) for (let y = Math.ceil(Math.max(y0, F.y) / st) * st; y < Math.min(y1, F.y + F.h); y += st) for (let x = Math.ceil(Math.max(x0, F.x) / st) * st; x < Math.min(x1, F.x + F.w); x += st) g.fillRect(x, y, 1, 1); g.strokeStyle = S; g.lineWidth = 1.3; g.strokeRect(x0, y0, x1 - x0, y1 - y0); }
  // номера колец — по шву «запад — север», как графы
  g.font = `500 ${small ? 8 : 10}px Montserrat, 'PT Sans', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let n = 1; n <= RINGS9; n++) { const a = spanOf(n, 'north', 0.5)[0], [X, Y] = toPx(V, ...ringPoint(n, 0.5, a)); g.fillStyle = INK.paper; g.beginPath(); g.arc(X, Y, small ? 5.5 : 7.5, 0, TAU); g.fill(); g.fillStyle = n === D.zone.ring ? INK.red : rgba(S, known(D, n) ? 0.95 : 0.5); g.fillText(String(n), X, Y + 0.5); }
  g.restore();
  // стороны света — у рамки, утверждёнными буквами
  g.font = `500 ${small ? 9 : 11}px Montserrat, 'PT Sans', sans-serif`; g.fillStyle = rgba(S, 0.8); g.textAlign = 'center'; g.textBaseline = 'middle'; const e = small ? 11 : 14;
  if (V.z === 1) for (const [s, x, y] of [['north', 0.5, 0], ['south', 0.5, 1], ['west', 0, 0.5], ['east', 1, 0.5], ['plain', 1, 0]]) { const X = F.x + F.w * x + (x === 0 ? e : x === 1 ? -e : 0), Y = F.y + F.h * y + (y === 0 ? e : y === 1 ? -e : 0); g.fillStyle = INK.paper; g.fillRect(X - 7, Y - 7, 14, 14); g.fillStyle = rgba(S, 0.85); g.fillText(ABBR[s], X, Y + 0.5); }
}

// врезка в ведомости: городок крупно — рамка, улицы, ручей; прочее ложится тем же карандашом, что вблизи
export function paintTown(g, V, D) {
  const F = V.F, S = INK.sepia; g.save(); g.beginPath(); g.rect(F.x, F.y, F.w, F.h); g.clip(); const T = D.town, [x0, y0] = toPx(V, T.x0, T.y0), [x1, y1] = toPx(V, T.x1, T.y1);
  g.fillStyle = rgba(S, 0.3); for (let y = Math.ceil(y0 / 6) * 6; y < y1; y += 6) for (let x = Math.ceil(x0 / 6) * 6 + ((y / 6) & 1) * 3; x < x1; x += 6) g.fillRect(x, y, 1, 1);
  for (const l of D.lines || []) { if (!l.town && l.kind !== 'road') continue; const river = l.kind === 'river', w = river ? 1.2 : 1; let s = 0, p0 = null, i = 0; g.fillStyle = rgba(S, l.kind === 'arc' ? 0.4 : 0.8); if (river) { g.strokeStyle = rgba(S, 0.6); g.lineWidth = w; g.beginPath(); } for (const p of l.pts) { const [X, Y] = toPx(V, p.x, p.y); if (p0) s += Math.hypot(X - p0[0], Y - p0[1]); p0 = [X, Y]; if (s < 3) continue; s = 0; if (river) { if (i++) g.lineTo(X, Y); else g.moveTo(X, Y); } else g.fillRect(X - w / 2, Y - w / 2, w, w); } if (river) g.stroke(); }
  g.strokeStyle = S; g.lineWidth = 1.2; g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.restore();
}
export const townView = (F, T) => { const k = Math.min(F.w / (T.x1 - T.x0 + 60), F.h / (T.y1 - T.y0 + 60)); return { k, k0: k, z: 9, x: (T.x0 + T.x1) / 2, y: (T.y0 + T.y1) / 2, F }; };

// карандаш: годичные кольца и подписи пройденных клеток; next — [клетка, 0…1]: дочерчивается сейчас. Отдаёт, где сейчас кончик карандаша (точки листа), или null
export function paintLead(g, L, V, D, { small = false, next = null, skip = null, only = null, boxes = null, keep = null } = {}) {
  const strands = (...a) => { if (!keep) return grain(...a); const k = a.join(); let G = keep.get(k); if (!G) { if (keep.size > 160) keep.clear(); keep.set(k, G = grain(...a)); } return G; }, seen = (n, side) => { if (V.z < 1.4) return true; const [a0, a1] = spanOf(n, side), m = 160; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i <= 12; i++) for (const f of [0, 1]) { const [X, Y] = toPx(V, ...ringPoint(n, f, a0 + (a1 - a0) * i / 12)); x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } const F = V.F; return x1 > F.x - m && x0 < F.x + F.w + m && y1 > F.y - m && y0 < F.y + F.h + m; };
  const F = L.field, col = a => rgba(INK.lead, a); let tip = null; g.clearRect(0, 0, L.W, L.H); g.save(); g.beginPath(); g.rect(F.x + 4, F.y + 4, F.w - 8, F.h - 8); g.clip(); g.lineCap = 'round'; g.lineJoin = 'round';
  // след: точки, где ступал
  if (!only) { g.fillStyle = col(0.75); const d = Math.max(1, 1.1 * Math.min(2, Math.sqrt(V.z))); for (const [x, y] of D.trace || []) { const [X, Y] = toPx(V, x, y); if (X > F.x && Y > F.y && X < F.x + F.w && Y < F.y + F.h) g.fillRect(X - d / 2, Y - d / 2, d, d); } }
  const h0 = (small ? 9 : 12) * Math.min(1.7, Math.sqrt(V.z)) / V.k, words = !small || V.z > 1.4, near = V.z > 1.4 ? Math.atan2(V.y - MID[1], V.x - MID[0]) : null;
  for (const id of only ? [only] : D.walked) {
    if (skip && skip.has(id)) continue; const [r, side] = id.split(':'), n = +r, T = CELL_TITLES[(SEGMENTS[n - 1] || {}).id + ':' + side]; if (!T || !side || !seen(n, side)) continue; const pr = next && next[0] === id ? next[1] : 1, w = rim(n, 0) - rim(n - 1, 0), S2 = spanOf(n, side); let h = h0, W = null, fits = false; if (words) for (const k of [1, 0.88, 0.76, -1, -0.8]) { h = h0 * Math.abs(k); W = along(n, side, T, h, 0.5, near); if (h * 0.9 < w * 0.8 && W.from > S2[0] + 0.01 && W.to < S2[1] - 0.01 && !(W.bad && (side === 'plain' || k > 0))) { fits = true; break; } } const half = h * 0.62 / w, pad = 6 / V.k / rim(n, W ? W.am : 0);
    const A = strands(n, side, V.z > 2 ? LINES * 2 : LINES, fits ? [0.5 - half, 0.5 + half, W.from - pad, W.to + pad] : null), len = A.reduce((s, q) => s + q.pts.length, 0), upto = pr >= 1 ? Infinity : len * Math.min(1, pr / 0.62); let k = 0;
    for (const q of A) { if (k >= upto) break; const m = Math.min(q.pts.length, Math.ceil(upto - k)), pts = m === q.pts.length ? q.pts : q.pts.slice(0, m); k += q.pts.length; if (pts.length < 2) continue; g.strokeStyle = col(q.a * (small ? 0.8 : 0.9)); g.lineWidth = q.w * (small ? 0.8 : 1) * Math.min(1.5, Math.sqrt(V.z)); line(g, V, pts); g.stroke(); if (pr < 0.62) tip = toPx(V, ...pts[pts.length - 1]); }
    if (fits) { const O = W.out, m = pr >= 1 ? O.length : Math.floor(O.length * cl((pr - 0.62) / 0.38, 0, 1)); for (let i = 0; i < m; i++) { const [ch, x, y, a] = O[i], gl = glyph(ch); if (!gl) continue; const [X, Y] = toPx(V, x, y), s = h * V.k; if (boxes) { const cx = X + Math.cos(a) * s * 0.3 + Math.sin(a) * s * 0.36, cy = Y + Math.sin(a) * s * 0.3 - Math.cos(a) * s * 0.36; boxes.push([cx - s * 0.62, cy - s * 0.62, s * 1.24, s * 1.24]); } g.save(); g.translate(X, Y); g.rotate(a); g.scale(s, s); g.fillStyle = col(0.95); g.fill(gl); g.restore(); if (pr < 1) tip = [X, Y]; } }
  }
  g.restore(); return tip;
}
// бумага шершавая: карандаш ложится на её зубцы. Плитка шума, которой слой карандаша прореживается
export function toothTile(cv) { const c = cv(96, 96), g = c.getContext('2d'), im = g.createImageData(96, 96); for (let i = 0; i < 96 * 96; i++) { const v = roll(i, 77); im.data[i * 4 + 3] = v > 0.86 ? 70 : v > 0.6 ? 175 : 255; } g.putImageData(im, 0, 0); return c; }

// прогар: сколько точек листа от края огня, внутрь — плюс. depth(x, y) — единиц мира; отдаёт { out — где бумаги нет, rim — обугленный край } холстами или null
export const CHAR = { BAND: 15, RAG: 7 };
// обугленный край — не дымкой, а точкой, как печатается мир: у дыры сплошь, дальше реже
const charDot = (c, x, y) => c > 0.82 || c > 0.06 + 0.9 * roll(Math.floor(x) + Math.floor(y) * 911, 5);
export function paintHole(cv, L, V, depth, dpr = 1) {
  const F = V.F, ST = 5, gw = Math.ceil(F.w / ST) + 2, gh = Math.ceil(F.h / ST) + 2, B = new Float32Array(gw * gh); let any = false;
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const [x, y] = toWorld(V, F.x + i * ST, F.y + j * ST), d = cl(depth(x, y) * V.k, -60, 60); B[j * gw + i] = d; if (d > -CHAR.BAND - CHAR.RAG) any = true; } if (!any) return null;
  const w = Math.round(F.w * dpr), h = Math.round(F.h * dpr), out = cv(w, h), edge = cv(w, h), go = out.getContext('2d'), ge = edge.getContext('2d'), io = go.createImageData(w, h), ie = ge.createImageData(w, h), hot = [];
  const n2 = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, e = y - j, u = f * f * (3 - 2 * f), v = e * e * (3 - 2 * e), R = (a, b) => roll(a + b * 57, s); return mix(mix(R(i, j), R(i + 1, j), u), mix(R(i, j + 1), R(i + 1, j + 1), u), v); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const px = x / dpr, py = y / dpr, u = px / ST, v = py / ST, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, a = j * gw + i, d0 = mix(mix(B[a], B[a + 1], fu), mix(B[a + gw], B[a + gw + 1], fu), fv); if (d0 < -CHAR.BAND - CHAR.RAG) continue; const q = (y * w + x) * 4;
    const d = d0 > CHAR.RAG ? d0 : d0 + CHAR.RAG * (n2(px / 11, py / 11, 71) * 1.5 + n2(px / 3.6, py / 3.6, 72) * 0.9 - 1.2);
    if (d > 0) { io.data[q + 3] = 255; if (d < 1.1 && roll(x, y) > 0.982) hot.push([F.x + px, F.y + py, roll(x, y + 9)]); } else if (d > -CHAR.BAND) { if (charDot((1 + d / CHAR.BAND) ** 1.6, px, py)) { ie.data[q] = 13; ie.data[q + 1] = 11; ie.data[q + 2] = 10; ie.data[q + 3] = 255; } }
  }
  go.putImageData(io, 0, 0); ge.putImageData(ie, 0, 0); return { out, edge, hot };
}

// ── карандаш вещью: огрызок, гранёный, очинён ножом. Кончик — в (0, 0) ──
export const PENCIL = '<svg class="pp" viewBox="-6 -6 132 22" width="132" height="22" aria-hidden="true"><path d="M0 0L17 -5.5L19 5.5Z" fill="#E8DCC3" stroke="#0D0B0A" stroke-width="1"/><path d="M0 0L6 -1.9L6.6 2.1Z" fill="#0D0B0A"/><path d="M17 -5.5L112 -5.5L112 5.5L19 5.5L21 2L18.4 -1.4Z" fill="#3A3026" stroke="#0D0B0A" stroke-width="1"/><path d="M19 -1.6H112M20.4 1.9H112" stroke="#D9CFB8" stroke-width=".7" stroke-dasharray="17 2 5 3"/><path d="M112 -5.5L118 -4.6L118.6 4.4L112 5.5Z" fill="#D9CFB8" stroke="#0D0B0A" stroke-width="1"/><path d="M96 -5.5V5.5M99 -5.5V5.5" stroke="#D9CFB8" stroke-width=".8"/></svg>';

// оборот: буфер карты подземки (cartmap.js: R — тон, G — код краски) на бумаге. Без шапки, рамки и штампа; лицо чуть просвечивает, зеркалом. Где бумаги нет, нет и её: нити подземного висят костью
export function paintBack(g, L, B, { front = null } = {}) {
  const { W, H } = L; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); g.fillStyle = INK.paper; g.fillRect(0, 0, W, H); for (let i = 0, n = Math.round(W * H / 900); i < n; i++) { g.fillStyle = rgba(roll(i, 4) > 0.5 ? '#FFF6DF' : INK.sepia, 0.05 + 0.05 * roll(i, 5)); g.fillRect(roll(i, 31) * W, roll(i, 32) * H, 2 + 6 * roll(i, 33), 1); }
  if (front) { g.save(); g.globalAlpha = 0.09; g.translate(W, 0); g.scale(-1, 1); g.drawImage(front, 0, 0, W, H); g.restore(); }
  if (B) { const c = B.cv(B.w, B.h), q = c.getContext('2d'), im = q.createImageData(B.w, B.h), D = im.data, P2 = [0x38, 0x33, 0x2f], K = [0xD9, 0xCF, 0xB8]; for (let i = 0; i < B.w * B.h; i++) { const t = B.data[i * 4], k = B.data[i * 4 + 1], n = i * 4, gone = B.hole && B.hole[i] === 255; let C = null, a = 0; if (gone) { if (k === B.code.BONE) { C = K; a = 235; } } else if (k === B.code.NIGHT) { C = P2; a = 245; } else if (k === B.code.RASTER && t < 236 && roll(i, 3) > t / 255) { C = P2; a = 185; } if (C) { D[n] = C[0]; D[n + 1] = C[1]; D[n + 2] = C[2]; D[n + 3] = a; } } q.putImageData(im, 0, 0); return { ink: c, x: B.x, y: B.y }; }
  return null;
}

// ═══ ХОД ЛИСТА ═══
// env: { el, can(), data() → D, size() → [w, h], dpr(), touch(), calm, free(), sound(kind), idAt(x, y), depth() → функция глубины прогара или null, hot() — горит ли сейчас, onOpen(), onClose(), toOpis(), back() — есть ли оборот, toBack() }
export const DRAWN = { KEY: 'ardet3d_plan', CELL: 1.5, MAX: 3, STAMP: 0.34 };
const WALKS = /^(KeyW|KeyA|KeyS|KeyD)$/, OWN = /^(KeyM|KeyI|KeyE|KeyF|Escape|Backspace|Enter|Space|Equal|Minus|NumpadAdd|NumpadSubtract|Arrow(Up|Down|Left|Right))$/, CLOCK = ['north', 'plain', 'east', 'south', 'west'];
export const NEAR = 3.1, NEAR_TOWN = 5.2;
export function makePlan(env) {
  const { el } = env, st = { on: false, back: false, z: 1, c: MID, at: null, L: null, V: null }; let D = null, cv = null, g = null, base = null, lead = null, now1 = null, tooth = null, hole = null, inset = null, holeT = null, holeBack = null, small = false, dpr = 1, queue = [], nowT = 0, stamps = [], emberT = 0, cap = null, dirty = false, moved = false, picked = false, names = [], fire = null, panned = false, extra = 0, tight = 0; const kept = new Map();
  const store = env.store || null, load = () => { try { const o = JSON.parse((store && store.getItem(DRAWN.KEY)) || '{}'); return { cells: new Set(Array.isArray(o.cells) ? o.cells.filter(q => typeof q === 'string') : []), gone: new Set(Array.isArray(o.gone) ? o.gone.filter(Number.isInteger) : []) }; } catch (e) { return { cells: new Set(), gone: new Set() }; } }, mem = load();
  const keep = () => { if (store && !env.sham) try { store.setItem(DRAWN.KEY, JSON.stringify({ cells: [...mem.cells], gone: [...mem.gone] })); } catch (e) { /* не помнится */ } };
  const mk = (w, h) => { const c = env.canvas ? env.canvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }); return c; };
  // холст, который больше не нужен, отдаёт память сразу: Safari держит её до сборки мусора, а под холсты у телефона её мало
  const drop = (...L) => { for (const c of L.flat()) if (c && c.width !== undefined) c.width = c.height = 0; }, dropHoles = () => { drop(hole && [hole.out, hole.edge], holeT && [holeT.out, holeT.edge]); hole = holeT = null; }, dropAll = () => { dropHoles(); drop(cv, base && base[0], base && base.front, lead && lead[0], now1 && now1[0]); };
  const layer = () => { const c = mk(Math.round(st.L.W * dpr), Math.round(st.L.H * dpr)), q = c.getContext('2d'); q.setTransform(dpr, 0, 0, dpr, 0, 0); return [c, q]; };
  // начерченное лежит своим слоем и второй раз не рисуется; клетка под карандашом — своим: кадр стоит одной клетки, а не всех сорока пяти
  const rough = q => { q.save(); q.globalCompositeOperation = 'destination-in'; q.fillStyle = q.createPattern(tooth, 'repeat'); q.fillRect(0, 0, st.L.W, st.L.H); q.restore(); };
  const leadAll = () => { names = []; paintLead(lead[1], st.L, st.V, D, { small, skip: new Set(queue), boxes: names, keep: kept }); rough(lead[1]); };
  function leadNow(k = cl(nowT / DRAWN.CELL, 0, 1)) { const id = queue[0]; if (!id) return null; const tip = paintLead(now1[1], st.L, st.V, D, { small, next: [id, k], only: id, keep: kept }); rough(now1[1]); return tip; }
  const leadDone = () => { leadNow(1); lead[1].drawImage(now1[0], 0, 0, st.L.W, st.L.H); queue.shift(); };
  function compose() {
    if (st.back) return; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(base[0], 0, 0); g.drawImage(lead[0], 0, 0); if (queue.length) g.drawImage(now1[0], 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (st.V.z > 1.5) paintNear(g, st.V); paintFire(g, st.V); if (inset) { paintNear(g, inset); paintFire(g, inset); }
    for (const [H, F] of [[hole, st.L.field], [holeT, inset && inset.F]]) if (H) { g.save(); g.globalCompositeOperation = 'source-atop'; g.drawImage(H.edge, F.x, F.y, F.w, F.h); g.globalCompositeOperation = 'destination-out'; g.drawImage(H.out, F.x, F.y, F.w, F.h); g.restore(); if (env.hot && env.hot()) for (const [x, y, r] of H.hot) { const on = env.calm ? r > 0.5 : roll(Math.floor(emberT * 7 + r * 40), Math.round(r * 999)) > 0.45; if (on) { g.fillStyle = r > 0.6 ? INK.candle : INK.red; g.fillRect(x - 0.7, y - 0.7, 1.6, 1.6); } } }
    paintMe(g, st.V); if (inset && D.zone.ring === 0) paintMe(g, inset);
  }
  // костёр — единственное тёплое на листе; под прогаром его место — дыра
  function paintFire(q, V) { const [x, y] = toPx(V, ...D.heart), s = small ? 1.4 : 1.9 * Math.min(1.8, Math.sqrt(V.z)); q.fillStyle = INK.candle; q.beginPath(); q.moveTo(x - s, y + s); q.lineTo(x - s * 0.3, y - s * 1.9); q.lineTo(x + s * 0.2, y - s * 0.4); q.lineTo(x + s * 0.8, y - s * 1.3); q.lineTo(x + s, y + s); q.closePath(); q.fill(); }
  // ближе: осмотренное — пятном постройки и именем, найденные записки — номером, ходы вниз — ступенями
  function paintNear(q, V) {
    const F = V.F, big = V !== inset, col = rgba(INK.lead, 0.92), B = big ? [...names, ...meBox(V)] : [], free = (x, y, w, h) => { if (x < F.x + 5 || y < F.y + 5 || x + w > F.x + F.w - 5 || y + h > F.y + F.h - 5 || B.some(b => x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + h > b[1])) return false; B.push([x, y, w, h]); return true; }; q.save(); q.beginPath(); q.rect(F.x + 4, F.y + 4, F.w - 8, F.h - 8); q.clip();
    const put = (name, X, Y, h) => { const w = wordWidth(name, h); for (const [dx, dy] of [[5, h * 0.36], [-w - 5, h * 0.36], [-w / 2, -6], [-w / 2, h + 5]]) if (free(X + dx - 5, Y + dy - h - 1, w + 10, h * 1.35)) { q.fillStyle = rgba(INK.paper, 0.86); q.fillRect(X + dx - 2, Y + dy - h, w + 4, h * 1.3); hand(q, name, X + dx, Y + dy, h, col); return; } };
    for (const s of D.looked || []) { const [x, y] = toPx(V, s.x, s.y), over = big && names.some(b => x > b[0] - 6 && x < b[0] + b[2] + 6 && y > b[1] - 6 && y < b[1] + b[3] + 6), z = Math.min(1, (over ? 4 : 20) / Math.max(1, s.w * V.k, s.h * V.k)), w = Math.max(2.4, s.w * V.k * z), h = Math.max(2.4, s.h * V.k * z); if (x < F.x - 20 || y < F.y - 20 || x > F.x + F.w + 20 || y > F.y + F.h + 20) continue; q.fillStyle = col; q.fillRect(x - w / 2, y - h / 2, w, h); if (w > 7 && h > 7) { q.fillStyle = rgba(INK.paper, 0.75); for (let t = 3; t < w - 1; t += 3) q.fillRect(x - w / 2 + t, y - h / 2 + 1.5, 0.8, h - 3); } }
    if (big) for (const s of D.looked || []) if (s.name) { const [x, y] = toPx(V, s.x, s.y); if (x > F.x && y > F.y && x < F.x + F.w && y < F.y + F.h) put(s.name, x, y, small ? 9 : 11); }
    for (const s of D.ways || []) { const [x, y] = toPx(V, s[0], s[1]); q.strokeStyle = col; q.lineWidth = 1.1; q.beginPath(); for (let i = 0; i < 4; i++) { q.moveTo(x - 5 + i * 1.6, y - 4 + i * 2.6); q.lineTo(x + 5 - i * 1.6, y - 4 + i * 2.6); } q.stroke(); }
    for (const [n, wx, wy] of D.notes || []) { const [x, y] = toPx(V, wx, wy); q.fillStyle = col; q.fillRect(x - 1.2, y - 1.2, 2.4, 2.4); if (V.z > 3.6) { const s = String(n), h = small ? 6 : big ? 7.5 : 6.5, w = wordWidth(s, h); if (free(x + 2, y - h - 1, w + 2, h + 1)) hand(q, s, x + 3, y - 1, h, rgba(INK.lead, 0.8)); } }
    q.restore();
  }
  // где у клина встать слову «ты»: слева; занято именем клетки или рамкой — справа, снизу, сверху. Отдаёт левый край и строку
  function tagAt(V, x, y) {
    const h = small ? 10 : 13, w = wordWidth('ты', h), m = small ? 5 : 6.5, F = V.F, C = [[x - w - m * 1.7, y + h * 0.35], [x + m * 1.7, y + h * 0.35], [x - w / 2, y + m * 1.6 + h], [x - w / 2, y - m * 1.9]], busy = V === inset ? [] : names;
    return C.find(([X, Y]) => X > F.x - 26 && X + w < F.x + F.w + 26 && !busy.some(b => X < b[0] + b[2] && X + w > b[0] && Y - h * 0.8 < b[1] + b[3] && Y + h * 0.1 > b[1])) || C[x - F.x > 40 ? 0 : 1];
  }
  const meBox = V => { if (!D.me) return []; const [x, y] = toPx(V, D.me.x, D.me.y), h = small ? 10 : 13, m = small ? 5 : 6.5, [X, Y] = tagAt(V, x, y); return [[x - m * 1.6, y - m * 1.6, m * 3.2, m * 3.2], [X - 2, Y - h, wordWidth('ты', h) + 4, h * 1.3]]; };
  // «ты» — клином туда, куда смотрит; за огнём листа нет — метка сходит с него на край бумаги
  function paintMe(q, V) {
    if (!D.me) return; const F = V.F, m = small ? 5 : 6.5, off = D.zone.ring > RINGS9 + 1; let [x, y] = toPx(V, D.me.x, D.me.y); const X = cl(x, F.x - (off ? 7 : -9), F.x + F.w + (off ? 7 : -9)), Y = cl(y, F.y - (off ? 7 : -9), F.y + F.h + (off ? 7 : -9)), away = !off && (X !== x || Y !== y); x = X; y = Y; const a = D.me.yaw + Math.PI / 2, c = Math.cos(a), s = Math.sin(a), p = (u, v) => [x + c * u - s * v, y + s * u + c * v];
    q.fillStyle = INK.red; q.strokeStyle = rgba(INK.paper, 0.9); q.lineWidth = 2.4; q.lineJoin = 'round'; q.globalAlpha = away ? 0.55 : 1; q.beginPath(); q.moveTo(...p(m * 1.5, 0)); q.lineTo(...p(-m, m * 0.85)); q.lineTo(...p(-m * 0.45, 0)); q.lineTo(...p(-m, -m * 0.85)); q.closePath(); q.stroke(); q.fill();
    const h = small ? 10 : 13, [X1, Y1] = tagAt(V, x, y), over = !!fire && !off && fire(D.me.x, D.me.y) * V.k > 12; for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) hand(q, 'ты', X1 + dx, Y1 + dy, h, over ? INK.night : INK.paper); hand(q, 'ты', X1, Y1, h, over ? INK.bone : INK.red); q.globalAlpha = 1;
  }
  // оборот: рисунок подземки считает карта вагонетки (env.under), прогар — тот же, что на лице; «ты» — если странник внизу, у входа, которым спустился
  const BACK = env.disc || [22950, 21250];
  function paintUnder() {
    // лист один: середина оборота — против середины лица, масштаб тот же, и дыра приходится на дыру
    const { W, H, field: F } = st.L, k = viewOf(F).k, bh = Math.round(k * BACK[1] / 0.94), bw = Math.round(Math.max(k * BACK[0] / 0.94, Math.min(F.w, bh * 1.2))), px = Math.round(W - F.x - F.w / 2 - bw / 2), py = Math.round(F.y + F.h / 2 - bh / 2); if (!base.front) { const f = layer(); paintBase(f[1], st.L, viewOf(F), D, { small }); base.front = f[0]; }
    const B0 = env.under(bw, bh), B = B0 && { ...B0, x: px, y: py }, q = paintBack(base[1], st.L, B && { ...B, cv: mk }, { front: base.front || null }), D2 = B && B.at; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(base[0], 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    let hm = null; if (B && B.hole) { const o = hm = mk(B.w, B.h), z = o.getContext('2d'), im = z.createImageData(B.w, B.h); for (let i = 0; i < B.hole.length; i++) { const c = B.hole[i]; if (c === 255) im.data[i * 4 + 3] = 255; } z.putImageData(im, 0, 0); const e = mk(B.w, B.h), y = e.getContext('2d'), ie = y.createImageData(B.w, B.h); for (let i = 0; i < B.hole.length; i++) { const c = B.hole[i]; if (c && c < 255 && charDot((c / 255) ** 1.6, i % B.w, Math.floor(i / B.w))) { ie.data[i * 4] = 13; ie.data[i * 4 + 1] = 11; ie.data[i * 4 + 2] = 10; ie.data[i * 4 + 3] = 255; } } y.putImageData(ie, 0, 0); g.drawImage(e, q.x, q.y); drop(e); g.save(); g.globalCompositeOperation = 'destination-out'; g.drawImage(o, q.x, q.y); if (holeBack) { const [c, I] = holeBack; g.translate(W, 0); g.scale(-1, 1); g.drawImage(c, I.x, I.y, I.w, I.h); } g.restore(); }
    if (q) g.drawImage(q.ink, q.x, q.y);
    // пройденные трубы — карандашом, как всё, что обмерено ногами; над дырой — костью
    if (q && B.walk && B.walk.length) for (const gone of B.hole ? [false, true] : [false]) { const [c, z] = layer(); z.save(); z.translate(q.x, q.y); z.lineCap = z.lineJoin = 'round'; z.strokeStyle = gone ? INK.bone : rgba(INK.lead, 0.95); z.lineWidth = small ? 1.7 : 2.4; for (const L of B.walk) { z.beginPath(); L.forEach(([x, y], i) => { const X = x + 0.5 + (roll(i, 61) - 0.5) * 0.7, Y = y + 0.5 + (roll(i, 62) - 0.5) * 0.7; if (i) z.lineTo(X, Y); else z.moveTo(X, Y); }); z.stroke(); } z.restore(); if (hm) { z.globalCompositeOperation = gone ? 'destination-in' : 'destination-out'; z.drawImage(hm, q.x, q.y); } if (!gone) { z.globalCompositeOperation = 'destination-in'; z.fillStyle = z.createPattern(tooth, 'repeat'); z.fillRect(0, 0, W, H); } g.drawImage(c, 0, 0, W, H); drop(c); }
    drop(hm, q && q.ink); if (D2) { const [x, y] = [q.x + D2[0], q.y + D2[1]], h = small ? 10 : 13, w = wordWidth('ты', h); g.fillStyle = INK.red; g.fillRect(x - 3, y - 3, 6, 6); for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) hand(g, 'ты', x - w - 7 + dx, y + h * 0.35 + dy, h, INK.paper); hand(g, 'ты', x - w - 7, y + h * 0.35, h, INK.red); }
  }
  function paint() { if (st.back) { paintUnder(); return; } st.V = viewOf(st.L.field, st.z, st.c); paintBase(base[1], st.L, st.V, D, { small }); const f = fire = (env.depth && env.depth()) || null; dropHoles(); hole = f ? paintHole(mk, st.L, st.V, f, Math.min(dpr, 1.5)) : null; if (inset) { paintTown(base[1], inset, D); const I = inset, rimT = (x, y) => { const [X, Y] = toPx(I, x, y); return (Math.min(X - I.F.x, I.F.x + I.F.w - X, Y - I.F.y, I.F.y + I.F.h - Y) - 9) / I.k; }; holeT = f ? paintHole(mk, st.L, I, (x, y) => Math.min(f(x, y), rimT(x, y)), Math.min(dpr, 1.5)) : null; } leadAll(); pencil(leadNow()); compose(); }
  function pencil(tip) { const p = el.querySelector && el.querySelector('.pp'); if (!p) return; const R = st.L, k = R.tall ? 0.72 : R.low ? 0.62 : 1, [x, y, a] = tip ? [tip[0], tip[1], -52 + 5 * Math.sin(nowT * 23)] : R.tall ? [16, R.H - 22, 2] : [R.field.x + 4, R.H - (R.low ? 14 : 20), 2]; p.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${a.toFixed(1)}deg) scale(${k})`; p.classList.toggle('rest', !tip); }
  function caption() { const s = picked || st.z > 1 ? capOf(D, st.at) : '', c = el.querySelector && el.querySelector('.pcap'); if (!c || s === cap) return; cap = s; c.textContent = s; c.style.fontSize = ''; const k = c.clientWidth / c.scrollWidth; if (k < 1) c.style.fontSize = Math.max(10, Math.floor((st.L.tall || st.L.low ? 13 : 14) * k * 10) / 10) + 'px'; }
  function html() {
    const nav = `${env.toOpis ? '<button type="button" data-do="opis">опись</button>' : ''}${env.back && env.back() ? `<button type="button" data-do="flip">${st.touch ? '' : 'F — '}${st.back ? 'план местности' : 'изнанка'}</button>` : ''}<button type="button" data-do="close">${st.touch ? 'закрыть' : 'esc — закрыть'}</button>`;
    el.classList.toggle('verso', st.back); if (st.back) { el.innerHTML = `<canvas class="pc" role="img" aria-label="изнанка"></canvas><div class="onv">${nav}</div>`; cap = null; return; }
    el.innerHTML = `<canvas class="pc" role="img" aria-label="${esc('ты: ' + whereName(D.zone.ring, D.zone.side))}"></canvas><div class="pt"><span>ПЛАН МЕСТНОСТИ · КАДАСТРОВЫЙ · ЛИСТ 1</span><b>ОБМЕР — НОГАМИ</b></div><div class="ps">${sideHTML(D, st)}</div><div class="pcap" aria-live="polite"></div><div class="onv">${nav}</div>${PENCIL}`; cap = null;
  }
  function fit() {
    const wasFront = base && !base.front && !base.near ? base[0] : null, old = [cv, lead && lead[0], now1 && now1[0], ...(base ? [base[0], base.front] : [])]; dpr = Math.min(2, Math.max(1, env.dpr ? env.dpr() : 1)); extra = tight = 0; room(); const { W, H } = st.L;
    cv = el.querySelector('.pc'); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g = cv.getContext('2d'); base = layer(); lead = layer(); now1 = layer(); drop(old.filter(c => c && !(st.back && c === wasFront))); kept.clear(); tooth = tooth || toothTile(mk); if (st.back) { base.front = wasFront; paint(); return; }
    placeTown(); paint(); caption(); markStamps();
  }
  // раскладка по месту: ведомость не влезла — на телефоне ей уступает поле рисунка, на столе уходят строки, без которых понятно
  function place() {
    const [w, h] = env.size(); st.L = layoutOf(w, h, extra); small = st.L.tall || !!st.L.low; const { W, H, side: Q } = st.L; el.style.width = W + 'px'; el.style.height = H + 'px'; el.classList.toggle('tall', st.L.tall); el.classList.toggle('low', !!st.L.low); el.classList.toggle('short', !!st.L.short); for (const k of [1, 2, 3]) el.classList.toggle('t' + k, tight >= k); html(); if (st.back) return 0;
    const s = el.querySelector('.ps'), pc = el.querySelector('.pcap'); if (st.L.tall) pc.style.top = st.L.field.y + st.L.field.h + 4 + 'px'; Object.assign(s.style, { left: Q.x + 'px', top: Q.y + 'px', width: Q.w + 'px', height: Q.h + 'px' }); return s.scrollHeight - Q.h;
  }
  function room() { for (let k = 0; k < 6; k++) { const over = place(); if (!(over > 0)) return; if (st.L.tall && extra < 80) extra += Math.ceil(over) + 1; else if (tight < 3) tight++; else return; } }
  // врезка встаёт под ведомостью — по её настоящей высоте: шрифт догрузился, строк стало больше — меряется заново
  function placeTown() { const Q = st.L.side, p = el.querySelector('.pin'), h = p ? p.offsetHeight : 0; drop(holeT && [holeT.out, holeT.edge]); holeT = null; inset = h > 110 && !small ? townView({ x: Q.x, y: Q.y + p.offsetTop, w: Q.w, h: Math.min(h, Math.round(Q.w * 0.58)) }, D.town) : null; }
  // печать «ПОГАШЕНО» на эпохе, что выгорела с прошлого раза, ложится при тебе
  function markStamps() { for (const n of stamps) { const e = el.querySelector(`.pr[data-ring="${n}"] em`); if (e) e.classList.add('wait'); } }
  // перевернули: лист встаёт ребром — и другой стороной
  function flip() { if (!env.back || !env.back()) return; const go = () => { if (!st.on) return; if (!st.back) { holeBack = holeT && inset ? [holeT.out, inset.F] : null; base.near = st.z > 1; } st.back = !st.back; st.z = 1; st.c = MID; queue = []; fit(); }; env.sound('turn'); if (env.calm || !el.classList) { go(); return; } el.classList.remove('land', 'over'); void el.offsetWidth; el.classList.add('edge'); setTimeout(() => { el.classList.remove('edge'); go(); el.classList.add('over'); setTimeout(() => el.classList.remove('over'), 200); }, 130); }
  const zoom = (z, c) => { const T = clampView(z, c); if (T.z === st.z && T.c[0] === st.c[0] && T.c[1] === st.c[1]) return; st.z = T.z; st.c = T.c; env.sound('turn'); paint(); }, clampView = (z, c) => { const V = viewOf(st.L.field, z, c); return { z, c: [V.x, V.y] }; };
  const midOf = id => { if (id === 'town') return [(D.town.x0 + D.town.x1) / 2, (D.town.y0 + D.town.y1) / 2]; const [n, side] = id.split(':'); if (!side) return D.me ? [D.me.x, D.me.y] : MID; const [a0, a1] = spanOf(+n, side); return ringPoint(+n, 0.5, (a0 + a1) / 2); };
  const nearTo = (id, c = midOf(id)) => { st.at = id; zoom(id === 'town' ? NEAR_TOWN : NEAR, c); caption(); };
  const sideOfMe = () => { if (!D.me) return 'north'; const a = Math.atan2(D.me.y - MID[1], D.me.x - MID[0]); return CLOCK.find(s => { const [a0, a1] = spanOf(RINGS9, s); let q = a; while (q < a0) q += TAU; return q <= a1; }) || 'north'; };
  const here = () => { const Z = D.zone; return Z.ring === 0 ? 'town' : Z.side ? Z.ring + ':' + Z.side : String(Math.min(Z.ring, RINGS9 + 2)); };
  const O = {
    get on() { return st.on; }, st, get data() { return D; }, get busy() { return queue.length > 0 || stamps.length > 0; },
    open() {
      if (st.on || !env.can()) return false; D = env.data(); st.touch = !!env.touch(); st.on = true; holeBack = null; st.back = !!(env.below && env.below()); st.z = 1; st.c = MID; st.at = here(); picked = false;
      const fresh = [...D.walked].filter(k => !mem.cells.has(k)); queue = env.calm || st.back ? [] : fresh.filter(k => !D.gone.has(+k.split(':')[0])).slice(-DRAWN.MAX); /* где бумаги уже нет, чертить нечего */ for (const k of fresh) mem.cells.add(k); stamps = [...D.gone].filter(n => !mem.gone.has(n)); for (const n of stamps) mem.gone.add(n); if (env.calm || st.back) stamps = []; keep(); nowT = -0.45;
      el.hidden = false; el.classList.remove('land', 'over', 'edge'); fit(); void el.offsetWidth; el.classList.add('land'); env.free(); env.sound('open'); if (env.onOpen) env.onOpen(); if (el.focus) el.focus({ preventScroll: true });
      const F = typeof document !== 'undefined' && document.fonts; if (F && F.status !== 'loaded' && F.ready) F.ready.then(() => { if (!st.on) return; const s = !st.back && el.querySelector('.ps'); if (s && s.scrollHeight > st.L.side.h) fit(); else { if (!st.back) placeTown(); paint(); } }).catch(() => {}); return true;
    },
    close(quiet = false, swap = false) { if (!st.on) return; st.on = false; queue = []; stamps = []; el.hidden = true; el.innerHTML = ''; dropAll(); kept.clear(); cv = g = base = lead = now1 = hole = null; st.back = false; if (!quiet) env.sound('lay'); if (env.onClose) env.onClose(swap); },
    toggle() { if (st.on) O.close(); else O.open(); },
    resize() { if (st.on) { nowT = 0; queue = []; stamps = []; fit(); } },
    // шаг: дочертить пройденное, поставить печати, мерцание края. Мир под листом живёт
    tick(dt) {
      if (!st.on || st.back) return; emberT += dt; if (panned) { panned = false; paint(); }
      if (queue.length) { const was = nowT; nowT += dt; if (was < 0 && nowT >= 0) env.sound('pencil'); if (nowT >= DRAWN.CELL) { leadDone(); nowT = queue.length ? 0 : DRAWN.CELL; if (queue.length) env.sound('pencil'); } if (nowT >= 0) { pencil(leadNow()); compose(); } return; }
      if (stamps.length) { nowT = nowT > 0 && nowT < DRAWN.CELL ? nowT : 0; nowT += dt; if (nowT >= DRAWN.STAMP) { const n = stamps.shift(), e = el.querySelector(`.pr[data-ring="${n}"] em`); if (e) { e.classList.remove('wait'); e.classList.add('hit'); } env.sound('stamp'); nowT = 0; } return; }
      if (dirty || (hole && !env.calm && env.hot && env.hot() && emberT > 0.13)) { emberT = emberT > 0.13 ? 0 : emberT; dirty = false; compose(); }
    },
    // клавиша при открытом листе; true — миру её не отдавать
    key(code, repeat = false) {
      if (!st.on) return false; if (WALKS.test(code)) { O.close(); return false; } if (!OWN.test(code)) return 'mute'; if (repeat && !/^Arrow/.test(code)) return true;
      if (/^(Enter|Space)$/.test(code) && typeof document !== 'undefined') { const A = document.activeElement; if (A && A !== el && el.contains && el.contains(A) && A.dataset && A.dataset.do) return 'mute'; }
      if (code === 'KeyF') { flip(); return true; } if (st.back && !/^(KeyM|KeyI|Escape|Backspace)$/.test(code)) return true;
      if (code === 'KeyM') O.close(); else if (code === 'KeyI') { if (env.toOpis) { O.close(true, true); env.toOpis(); } } else if (code === 'Escape' || code === 'Backspace') { if (st.z > 1) { zoom(1, MID); caption(); } else O.close(); }
      else if (code === 'KeyE' || code === 'Enter' || code === 'Space') { if (st.z > 1) zoom(1, MID); else nearTo(st.at && !/^1[01]$/.test(st.at) ? st.at : here()); caption(); }
      else if (code === 'Equal' || code === 'NumpadAdd') nearTo(st.at && /:|town/.test(st.at) ? st.at : 'town'); else if (code === 'Minus' || code === 'NumpadSubtract') zoom(1, MID);
      else { let [n, side] = String(st.at || 'town').split(':'); n = n === 'town' ? 0 : +n; side = side || sideOfMe(); if (n > RINGS9) n = code === 'ArrowDown' ? RINGS9 + 1 : RINGS9; let i = CLOCK.indexOf(side); if (code === 'ArrowUp') n = Math.min(RINGS9, n + 1); else if (code === 'ArrowDown') n = Math.max(0, n - 1); else i = (i + (code === 'ArrowRight' ? 1 : 4)) % 5; st.at = n ? n + ':' + CLOCK[i] : 'town'; picked = true; if (st.z > 1) nearTo(st.at); caption(); }
      return true;
    },
    act(what) { if (what === 'close') O.close(); else if (what === 'opis') { O.close(true, true); env.toOpis(); } else if (what === 'flip') flip(); },
    // точка листа под пальцем или мышью: клетка
    pick(X, Y) { const F = st.L.field; if (st.back || X < F.x || Y < F.y || X > F.x + F.w || Y > F.y + F.h) return null; return env.idAt(...toWorld(st.V, X, Y)) || null; },
    tap(X, Y) { const id = O.pick(X, Y); if (!id) return; if (st.z > 1) { zoom(1, MID); st.at = id; } else if (id === '10' || id === '11') { st.at = id; picked = true; } else nearTo(id, toWorld(st.V, X, Y)); caption(); },
    hover(X, Y) { if (st.back) return; const id = O.pick(X, Y); if (id !== (picked ? st.at : null)) { picked = !!id; st.at = id || here(); caption(); } },
    // два пальца: развёл — ближе к тому месту, свёл — обратно. Отвечает, сработало ли
    pinch(k, X, Y) { if (st.back) return false; if (k > 1.18 && st.z === 1) { const id = O.pick(X, Y); if (!id || /^1[01]$/.test(id)) return false; nearTo(id, toWorld(st.V, X, Y)); return true; } if (k < 0.85 && st.z > 1) { zoom(1, MID); caption(); return true; } return false; },
    drag(dx, dy) { if (st.back || st.z <= 1) return; const T = clampView(st.z, [st.c[0] - dx / st.V.k, st.c[1] - dy / st.V.k]); if (T.c[0] === st.c[0] && T.c[1] === st.c[1]) return; st.c = T.c; panned = true; if (env.calm) { panned = false; paint(); } },
  };
  if (el.addEventListener) {
    let P0 = null, two = null; const down = new Map(), at = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    el.addEventListener('click', e => { e.stopPropagation(); const a = e.target.closest && e.target.closest('[data-do]'); if (a) O.act(a.dataset.do); });
    el.addEventListener('pointerdown', e => { e.stopPropagation(); if (e.button > 0 || e.target.closest && e.target.closest('[data-do]')) return; if (el.setPointerCapture) try { el.setPointerCapture(e.pointerId); } catch (x) { /* не дали */ } down.set(e.pointerId, at(e)); if (down.size === 2) { const [a, b] = [...down.values()]; two = Math.hypot(a[0] - b[0], a[1] - b[1]); P0 = null; return; } P0 = { id: e.pointerId, at: at(e), last: at(e) }; moved = false; });
    el.addEventListener('pointermove', e => { const p = at(e); if (e.pointerType === 'mouse' && e.buttons === 0 && P0) { P0 = null; down.clear(); } if (down.has(e.pointerId)) down.set(e.pointerId, p); if (down.size === 2) { const [a, b] = [...down.values()]; if (two && O.pinch(Math.hypot(a[0] - b[0], a[1] - b[1]) / two, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) two = null; return; } if (!P0 || P0.id !== e.pointerId) { if (e.pointerType !== 'touch' && st.on) O.hover(...p); return; } if (Math.hypot(p[0] - P0.at[0], p[1] - P0.at[1]) > 6) moved = true; if (moved && st.z > 1) { O.drag(p[0] - P0.last[0], p[1] - P0.last[1]); P0.last = p; } });
    const up = e => { down.delete(e.pointerId); two = null; if (!P0 || P0.id !== e.pointerId) return; const p = at(e); P0 = null; if (!moved && e.type === 'pointerup' && st.on) O.tap(...p); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); if (!st.on || st.back) return; if (e.deltaY < 0 && st.z === 1) { const id = O.pick(...at(e)); if (id && !/^1[01]$/.test(id)) nearTo(id, toWorld(st.V, ...at(e))); } else if (e.deltaY > 0 && st.z > 1) { zoom(1, MID); caption(); } }, { passive: false });
  }
  return O;
}
