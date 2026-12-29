// ═══════════════════════════════════════
// НАБОР — строки свободными шрифтами (typefaces.js, печёт tools/type/bake.py): афиши, вывески, щиты, резные и литые буквы. Рука пишет иначе — ink.js.
// Мера набора — рост прописной: h единиц. at(u, v, n) — точка поверхности: u вправо для читающего, v вверх, n от неё.
// ═══════════════════════════════════════
import { FACES } from './typefaces.js';
import { SAID, spotOf } from './ink.js';
const ready = new Map(), CAP = 600;
// гарнитура по имени: знак → { w, p: точки, t: тройки, e: края } — раскрывается при первом обращении
export function faceOf(name) {
  let F = ready.get(name); if (F) return F; const [list, space, b64] = FACES[name] || [[], 300, ''], s = atob(b64), u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
  const D = new DataView(u8.buffer); F = { space, map: new Map() }; let o = 0;
  for (const ch of list) { const w = D.getInt16(o, true), n = D.getUint16(o + 2, true), k = D.getUint16(o + 4, true); o += 6; const p = new Int16Array(n * 2); for (let i = 0; i < n * 2; i++, o += 2) p[i] = D.getInt16(o, true); const t = new Uint16Array(k * 3); for (let i = 0; i < k * 3; i++) { if (n > 255) { t[i] = D.getUint16(o, true); o += 2; } else t[i] = u8[o++]; } o += o % 2; F.map.set(ch, { w, p, t, e: null }); }
  ready.set(name, F); return F;
}
// трафарет держит только середины замкнутых букв: перемычка идёт через них, прочие режутся целиком
const CLOSED = new Set('АБВДОРФЪЫЬЮЯабвдеёорфъыьюя04689ABDOPQRabdegopq№%');
// край знака — рёбра, что принадлежат одной тройке: по ним идёт стенка литой буквы и свет в резной
// знаки строки; слово связного письма (арабское) запечено одним знаком
const signsOf = (F, text) => (F.map.has(text) ? [text] : text);
const edges = g => { if (g.e) return g.e; const N = new Map(), t = g.t; for (let i = 0; i < t.length; i += 3) for (let k = 0; k < 3; k++) { const a = t[i + k], b = t[i + (k + 1) % 3], back = b * 65536 + a; if (N.has(back)) N.delete(back); else N.set(a * 65536 + b, [a, b]); } return (g.e = [...N.values()]); };
export function typeWidth(text, face, h, { track = 0, sx = 1 } = {}) { const F = faceOf(face), k = h / CAP; let u = 0; for (const ch of signsOf(F, text)) u += ((F.map.get(ch) || { w: F.space }).w * sx + track * CAP) * k; return u - track * h; }
// строка: x, y — начало и низ строки; align — l, c, r; fit — ширина, под которую строка растягивается (афиша набирается по формату); sx — сжатие; skew — наклон;
// bridge — цвет стены в перемычках трафарета; way: flat — краска или оттиск; cut — резьба: дно тёмное, нижний правый край на свету; cast — литьё: лицо вынесено на depth, есть бока; dent — буква сбита (0…1)
export function setType(m, at, text, o, { face, h, x = 0, y = 0, align = 'l', track = 0, sx = 1, fit = 0, skew = 0, n = 0.1, way = 'flat', depth = 1, lit = null, side = null, edge = 0.16, bridge = null }) {
  const F = faceOf(face), k = h / CAP; let W = typeWidth(text, face, h, { track, sx }); if (fit) { sx *= (fit + track * h) / (W + track * h); W = fit; }
  let u = x - (align === 'c' ? W / 2 : align === 'r' ? W : 0); const V = (a, b, d) => at(a, b, d), A = m.st8(o), P0 = m.V(...V(x, y, 0)), P1 = m.V(...V(x + 1, y, 0)), P2 = m.V(...V(x, y + 1, 0));
  const a = [P1[0] - P0[0], P1[1] - P0[1], P1[2] - P0[2]], b = [P2[0] - P0[0], P2[1] - P0[1], P2[2] - P0[2]], q = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ql = Math.hypot(...q) || 1, N = q.map(v => v / ql), top = way === 'cast' ? n + depth : n;
  if (SAID.on) SAID.on({ face, text, miss: [...signsOf(F, text)].filter(c => c !== ' ' && !F.map.has(c)), ...spotOf(m, at, u + W / 2, y + h / 2, W, h) });
  for (const ch of signsOf(F, text)) {
    const g = F.map.get(ch); if (g) {
      const X = i => u + (g.p[i * 2] * sx + g.p[i * 2 + 1] * skew) * k, Y = i => y + g.p[i * 2 + 1] * k, base = m.p.length / 3;
      for (let i = 0; i < g.p.length / 2; i++) m.vert(m.V(...V(X(i), Y(i), top)), N, A); for (const i of g.t) m.i.push(base + i);
      if (bridge && CLOSED.has(ch)) { const c = u + g.w * sx * k * 0.5, z = h * 0.045; m.quad(V(c - z + skew * y, y - 0.02, top + 0.015), V(c + z, y - 0.02, top + 0.015), V(c + z, y + h * 1.02, top + 0.015), V(c - z, y + h * 1.02, top + 0.015), bridge); }   // перемычка трафарета: краска там не легла
      if (way === 'cut' && lit) for (const [i, j] of edges(g)) { const dx = X(j) - X(i), dy = Y(j) - Y(i), l = Math.hypot(dx, dy) || 1, ox = dy / l, oy = -dx / l, s = 0.55 * ox - 0.83 * oy; if (s > 0.25) m.quad(V(X(i), Y(i), n + 0.02), V(X(i) + ox * edge * s, Y(i) + oy * edge * s, n + 0.02), V(X(j) + ox * edge * s, Y(j) + oy * edge * s, n + 0.02), V(X(j), Y(j), n + 0.02), lit); }
      if (way === 'cast') for (const [i, j] of edges(g)) m.quad(V(X(i), Y(i), n), V(X(j), Y(j), n), V(X(j), Y(j), top), V(X(i), Y(i), top), side || o);
    }
    u += ((g || { w: F.space }).w * sx + track * CAP) * k;
  }
  return W;
}
// столбец строк сверху вниз — афиша, табличка: rows — [строка, гарнитура, рост, { fit — во всю ширину столбца, gap — просвет под строкой, o — своя краска, align, max — не шире }]; y — верх. Вернёт низ
export function stack(m, at, o, { x, y, w, gap = 0.45 }, rows) { for (const [s, face, h, q = {}] of rows) { let k = h; const W = typeWidth(s, face, k, q), full = q.max === undefined ? w : q.max; if (!q.fit && W > full) k *= full / W; const al = q.align || 'c'; y -= k; setType(m, at, s, q.o || o, { face, h: k, x: al === 'c' ? x + w / 2 : al === 'r' ? x + w : x, y, align: q.fit ? 'l' : al, fit: q.fit ? w : 0, ...(q.fit ? { x } : {}), n: q.n ?? 0.02, skew: q.skew || 0, track: q.track || 0 }); y -= q.gap ?? gap; } return y; }
