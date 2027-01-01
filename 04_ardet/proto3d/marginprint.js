// ═══════════════════════════════════════
// НА ПОЛЯХ — ПЕЧАТЬ ЛИСТА (weave/MARGIN_ROT_2026-12-31.md §4.2): вместо оттиска — тетрадная страница, на которой мир рисуют карандашом.
// Один проход поверх буфера сцены (R — тон, G — краска, B — номер грани, A — контур) и глубины; сколько нарисовано в месте — поле margin.js (текстура по кругу).
//   лист       — бумага: волокно, пальцы по краям, тень клетки с оборота; сама клетка на небе и сквозь вещи — печатная, стоит вместе с кадром: небо и есть бумага;
//   земля      — та же клетка в мере мира, лежит и уходит к горизонту: с далью не рябит, а тает; горизонтали холмов — линией, рябь песка — короткими дугами;
//   построения — голубой карандаш: линия горизонта, оси и овалы вокруг масс (вещи — списком, их меры даёт margingame.js), грубый очерк мимо; под графитом остаётся бледным;
//   линия      — графит: точка чтения гуляет, нажим неровен, местами рвётся и двоится, за угол проскакивает; раз в восьмую секунды — другой из трёх рисунков;
//   штрих      — отрезки с началом и концом, наклон один — рука правша; тон спрашивают в середине отрезка: он либо проведён, либо нет;
//   правка     — киноварью, одна на кадр: вещь, которую бегущий обогнал и карандаш бросил на полуслове, обведена;
//   целиком    — W, карандаш (метка keep), огонь края и черта полей: сплошные краски, чистая кромка. Лист их не трогает.
// КРАСКИ: бумага, графит, киноварь, голубой карандаш (он же печатная клетка). Чистого белого нет.
// ═══════════════════════════════════════
import { BLUE } from './rainfall.js';
import { MG } from './margin.js';
const FULL_VS = `#version 300 es
void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
export const PRINT = {
  THINGS: 8,                                               // сколько вещей размечает за кадр
  BREATH: 8, KINDS: 3,                                     // сколько раз в секунду линия перерисована (на ходу; перед стоящим реже — margin.js BOIL) и сколько у неё рисунков
  TRAIL: 0.13,                                             // секунд держится след прежнего кадра после рывка
  RED: [2.2, 0.7],                                         // брошенную недорисованной обводят: через сколько секунд и за сколько
};
const V = (a, d = 255) => `vec3(${a.map(v => (v / d).toFixed(4)).join(', ')})`;
export const MARGIN_FS = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uScene, uField, uNoise, uGrain, uPast; uniform highp sampler2D uDepth;
uniform vec2 uRes, uTan, uAt; uniform mat3 uCam; uniform vec3 uEye; uniform float uNear, uFar;
uniform vec4 uFld;                                                    // поле: клеток, мера клетки, начало окна i0, j0
uniform vec3 uEdge;                                                   // черта полей: куда наружу и докуда лист (0 — черты нет); в окне поля — метка 1 в клетке (margin.js BLANK)
uniform vec4 uMg;                                                     // k — сколько листа, часы, секунд с рывка, спешка
uniform vec4 uPen;                                                    // рисунок за взглядом: сдвиг в целых точках кадра (x, y); который из трёх рисунков линии; точек кадра на радиан
uniform int uThN; uniform vec4 uThA[${PRINT.THINGS}], uThB[${PRINT.THINGS}];                    // вещи: середина низа и верх в точках кадра (x, y0, y1), полуширина | сила построений, сжатие овала у земли, жребий, насколько обведена красным
uniform vec4 uSlip;                                                   // спешка: на сколько съехала клетка листа (x, y — целые точки); след прежнего кадра, 0…1; —
out vec4 o;
const float MARK = ${(MG.MARK / MG.DONE).toFixed(4)}, LINE = ${(MG.LINE / MG.DONE).toFixed(4)};                    // ступени поля: до MARK — построения, до LINE — линия, дальше — штрих
const vec3 NIGHT = ${V([13, 11, 10])}, BONE = ${V([217, 207, 184])}, PAPER = ${V([232, 220, 195])}, LEAD = ${V([58, 48, 38])}, CANDLE = ${V([226, 138, 58])}, CINN = ${V([194, 59, 43])}, BLUE = ${V(BLUE)}, PENCIL = ${V(BLUE.map((v, i) => v * [0.72, 0.84, 0.97][i]))};      // клетка — печатная голубая; карандаш построений — та же краска, но с нажимом: иначе его на клетке не видно
float nz(vec2 c) { return (texelFetch(uNoise, ivec2(c) & 63, 0).r * 255.0 + 0.5) / 256.0; }
float hash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p) { return textureLod(uGrain, p / 256.0, 0.0).g; }     // пятна: один жребий на узел, между — гладко (makeGrain)
float vm(vec2 p) { return textureLod(uGrain, p / 256.0, 0.0).b; }
float lin(float d) { return uNear * uFar / (uFar - d * (uFar - uNear)); }
bool isKeep(float a) { return a > 0.6 && a < 0.9 || a > 0.1 && a < 0.4; }
bool isWarm(float g) { return g > 0.5 && g < 0.64 || g > 0.7 && g < 0.9; }
float top4(vec4 v) { vec2 a = max(v.xy, v.zw); return max(a.x, a.y); }
// сколько нарисовано в месте: 0 — одна клетка … 1 — со штрихом. Поле лежит по кругу (текстура повторяется), за окном — чистый лист
float drawn(vec2 w) { vec2 c = floor(w / uFld.y) - uFld.zw; if (min(c.x, c.y) < 0.0 || max(c.x, c.y) >= uFld.x) return 0.0; return textureLod(uField, w / (uFld.y * uFld.x), 0.0).r; }
// тон вещи: у форм штрих гравюры уже лёг красками (0,2 и 0,4), а тон под ним — в R: светлая краска — 0,3 + 0,7·тон, тёмная — 0,4·тон (render.js MODEL_FS)
float toneOf(vec4 s) { return s.g < 0.1 || s.b < 0.0015 || s.g > 0.9 ? s.r : s.r >= 0.28 ? (s.r - 0.3) / 0.7 : s.r * 2.5; }
// краска точки — как считает её оттиск (render.js lumOf)
float inkOf(vec4 s) { return s.b > 0.0015 ? s.r : s.g > 0.9 ? s.r * 0.7 : s.g > 0.7 ? 0.6 : s.g > 0.5 ? 0.9 : s.g > 0.3 ? 1.0 : s.g > 0.1 ? 0.0 : s.r; }

// ── лист ── c — точка кадра
vec3 sheet(vec2 c) {
  float b = min(min(c.x, uRes.x - c.x), min(c.y, 1.9 * (uRes.y - c.y))) + 34.0 * (vn(c / 29.0 + 5.0) - 0.5);
  float k = (0.94 + 0.12 * texelFetch(uGrain, ivec2(c) & 255, 0).r) * (1.0 + 0.022 * (vm(c / 41.0) - 0.5)) * (1.0 - 0.06 * (1.0 - smoothstep(0.0, 0.085 * uRes.y, b)));     // волокно, пятна, пальцы по краям — с боков и снизу, где тетрадь держат
  return PAPER * k * mix(vec3(1.0, 0.99, 0.97), vec3(1.0), smoothstep(0.0, 0.12 * uRes.y, b));
}
// ── штрих ── ряды под углом руки, в ряду — отрезки. q — точка рисунка, dir — куда ведут, S — шаг рядов, L — шаг отрезков; need — от какой темноты (from) до какой (to) ряды ложатся один за другим; own — темнота здесь, g — сколько штриха уже проведено.
// Тон спрашивают в середине отрезка: он проведён весь или его нет
float hatch(vec2 q, vec2 dir, float S, float L, float from, float to, float own, float lift, float g, float seed) {
  vec2 nrm = vec2(-dir.y, dir.x); float b = dot(q, nrm) / S, row = floor(b), h0 = hash(vec2(row, seed)), a = dot(q, dir) / L + h0, i = floor(a), h1 = hash(vec2(i, row + seed)), h2 = fract(h1 * 57.31 + h0 * 7.7);
  float len = 0.6 + 0.46 * h1, t0 = (1.0 - len) * h2, u = (a - i - t0) / len, need = mix(from, to, 0.5 * h2 + (fract(row * 0.5) < 0.25 ? 0.0 : 0.5));      // через ряд: сперва редкие, потом — между ними
  if (u < 0.0 || u > min(1.0, (g * 1.3 - 0.95 * fract(h1 * 31.7 + h2)) / 0.35) || own < need - 0.2) return 0.0;
  vec4 sm = texelFetch(uScene, clamp(ivec2(dir * ((i - h0 + t0 + 0.5 * len) * L) + nrm * ((row + 0.5) * S) - uPen.xy), ivec2(0), ivec2(uRes) - 1), 0);
  float D = isKeep(sm.a) || isWarm(sm.g) ? own : 1.0 - toneOf(sm) + lift; if (own > 0.85) D = max(D, own - 0.1); if (D < need) return 0.0;
  float c = (u - 0.5) * len * L, off = (b - row - 0.5 - (h1 - 0.5) * 0.5) * S - (h2 - 0.5) * 0.1 * c - 0.006 * (c * c - 0.08 * len * len * L * L), deep = min((D - need) * 2.2, 1.0);
  return clamp(1.05 + 0.4 * deep - abs(off), 0.0, 1.0) * (0.55 + 0.45 * min(1.0, deep + 0.2 * h2)) * min(1.0, 2.1 - 1.55 * u) * min(1.0, 0.35 + 9.0 * u);
}
// песок: на ровном и светлом штриховать нечего, а видно должно быть, что карандаш тут прошёл, — короткие дуги ряби, по две, по три; лежат в мере мира, поперёк хода. g — сколько проведено
float ripple(vec2 at, vec2 dx, vec2 dy, float g) {
  vec2 c = floor(at / 19.0); float h = hash(c + 0.5), h1 = fract(h * 91.7), h2 = fract(h * 57.3); if (h > 0.62 || g < 0.8 * h1) return 0.0;
  vec2 m = (fract(at / 19.0) - 0.5) * 19.0 - (vec2(h1, h2) - 0.5) * 9.0; float an = 0.5 * (h2 - 0.5), ca = cos(an), sa = sin(an), a = m.x * ca + m.y * sa, b = m.y * ca - m.x * sa + 0.05 * a * a, len = 2.4 + 3.2 * h1, to = clamp((g - 0.8 * h1) * 5.0, 0.0, 1.0);
  float px = max(length(vec2(dy.y * ca - dy.x * sa, dx.y * ca - dx.x * sa)), 1e-4), k = clamp(floor(b / 1.9 + 0.5), 0.0, h2 > 0.4 ? 2.0 : 1.0), L = len * (1.0 - 0.27 * k), u = (a + L) / (2.0 * L);
  return u < 0.0 || u > to ? 0.0 : clamp(1.15 - abs(b - 1.9 * k) / px, 0.0, 1.0) * (0.42 + 0.5 * u * (1.0 - u)) * (1.0 - smoothstep(0.35, 0.9, px));
}
// есть ли в этом месте лист с клеткой: 1 — да, 0 — за чертой полей
float paperAt(vec2 onto) { vec2 cell = floor(onto / uFld.y); bool win = all(greaterThanEqual(cell, uFld.zw)) && all(lessThan(cell, uFld.zw + uFld.x)); return (win ? floor(texelFetch(uField, ivec2(mod(cell, uFld.x)), 0).r * 255.0 + 0.5) == 1.0 : dot(uEdge.xy, uEdge.xy) > 0.5 && dot(onto, uEdge.xy) > uEdge.z) ? 0.0 : 1.0; }
float ring(vec2 m, vec2 r) { vec2 e = m / r; float l = length(e); return clamp(1.05 - abs(l - 1.0) * l / max(length(e / r), 1e-5), 0.0, 1.0); }      // овал линией в точку
void main() {
  vec2 fc = gl_FragCoord.xy, q = fc + uPen.xy; ivec2 p = ivec2(fc), mx = ivec2(uRes) - 1;
  // лист проступает сквозь ночную гравюру — пятнами, снизу вверх; под ним — прежний оттиск (render.js postPass)
  float stain = 1.0;
  if (uMg.x < 1.0) { float n = 0.5 * vn(fc / 57.0) + 0.27 * vm(fc / 23.0) + 0.15 * vn(fc / 9.0 + 9.0) + 0.08 * nz(fc), k = uMg.x * 1.3 - 0.15; n = 0.78 * (n - 0.5) * 1.5 + 0.39 + 0.22 * fc.y / uRes.y; if (n > k) discard; stain = mix(0.8, 1.0, smoothstep(0.0, 0.035, k - n)); }
  vec4 s = texelFetch(uScene, p, 0); float d = texelFetch(uDepth, p, 0).r, hs = uMg.w, v = uPen.z; bool sky = d >= 1.0, keep = isKeep(s.a), warm = isWarm(s.g) && !keep;
  vec3 dir = uCam * vec3((fc / uRes * 2.0 - 1.0) * uTan, 1.0); float z = sky ? 1e6 : lin(d); vec3 w = uEye + dir * z; vec2 at = w.xz + uAt;
  // тёплое на вещи, которую карандаш ещё не обвёл, — пока просто тон: целиком стоят огонь края (он по ту сторону, uEdge — мера), черта и W
  if (warm && s.b < 0.0015 && dot(uEdge.xy, uEdge.xy) > 0.5 && dot(at, uEdge.xy) > uEdge.z - 1010.0 && drawn(at) < LINE) { warm = false; s.g = 0.0; s.r = 0.62; }
  bool plan = s.g > 0.64 && s.g < 0.68, solid = s.g > 0.235 && s.g < 0.265 && !keep;
  float tooth = nz(q + 11.0);
  // всё, что меряется разницей с соседней точкой, — до ветвей: наклон грани, шаг клетки на земле (under — та же земля, но ровная, на высоте ног) и линия, что проскочила за угол:
  // стоячая или лежачая — где как; по обе стороны от неё те же грани и пятью точками дальше
  vec2 under = uEye.xz + dir.xz * (21.0 / max(-dir.y, 2e-3)), ux = dFdx(under), uy = dFdy(under); vec3 wx = dFdx(w), wy = dFdy(w), nr = cross(wx, wy); nr /= max(length(nr), 1e-6);
  bool land = !sky && s.b < 0.0015 && !keep && !warm && abs(nr.y) > 0.5;                         // земля — номера грани нет и лежит; постройки колец за огнём номеров тоже не имеют, но стоят
  float paper = paperAt((land ? w.xz : under) + uAt);                                            // за чертой полей лист пуст: клетки на земле нет
  float rh = hash(floor((floor(fc * 0.5) * 2.0 + uPen.xy) / 24.0) + 5.0); bool stand = fract(rh * 7.3) > 0.42; int far1 = 3 + int(9.0 * rh); ivec2 t1 = stand ? ivec2(0, far1) : ivec2(far1, 0), t2 = stand ? ivec2(0, far1 + 5) : ivec2(far1 + 5, 0);
  vec4 T = vec4(texelFetch(uScene, clamp(p - t1, ivec2(0), mx), 0).b, texelFetch(uScene, clamp(p + t1, ivec2(0), mx), 0).b, texelFetch(uScene, clamp(p - t2, ivec2(0), mx), 0).b, texelFetch(uScene, clamp(p + t2, ivec2(0), mx), 0).b), Tx = dFdx(T), Ty = dFdy(T), G = stand ? Tx : Ty;
  vec2 past = step(vec2(0.002), abs(G.xy)) * step(abs(G.xy - G.zw), vec2(0.001)) * step(abs(T.xy - T.zw), vec2(0.001));

  // ── рука ── точка чтения гуляет: ровно стоящее колебание и поверх него — своё у каждого из трёх рисунков
  vec2 w1 = keep || warm ? vec2(0.0) : (0.85 + 0.7 * hs) * (sin(q.yx * vec2(0.083, 0.077) + q * vec2(0.017, -0.019) + vec2(0.0, 4.0)) + 0.5 * sin(q.yx * vec2(0.213, 0.197) + q * vec2(-0.041, 0.037) + vec2(1.0, 2.0))) + 0.5 * sin(q.yx * vec2(0.19, 0.17) + v * vec2(2.4, 2.9) + vec2(0.0, 1.0));
  ivec2 c = clamp(ivec2(floor(fc + w1)), ivec2(1), mx - 1);
  vec4 s0 = texelFetch(uScene, c, 0), sR = texelFetch(uScene, c + ivec2(1, 0), 0), sU = texelFetch(uScene, c + ivec2(0, 1), 0), sL = texelFetch(uScene, c - ivec2(1, 0), 0), sD = texelFetch(uScene, c - ivec2(0, 1), 0);
  float d0 = texelFetch(uDepth, c, 0).r, tol = 0.055 * (1.0 - d0) + 2e-7; vec4 dn = vec4(texelFetch(uDepth, c + ivec2(1, 0), 0).r, texelFetch(uDepth, c + ivec2(0, 1), 0).r, texelFetch(uDepth, c - ivec2(1, 0), 0).r, texelFetch(uDepth, c - ivec2(0, 1), 0).r), al = vec4(sR.a, sU.a, sL.a, sD.a);
  vec4 sl = step(vec4(tol), dn + dn.zwxy - 2.0 * d0) * step(vec4(tol), dn - d0); vec2 rb = step(vec2(0.002), abs(vec2(sR.b, sU.b) - s0.b)) * step(vec2(0.1), al.xy) * step(dn.xy, vec2(0.999999)) * (1.0 - sl.xy);
  float sil = top4(sl) * step(0.1, s0.a), rib = d0 < 1.0 && s0.a > 0.1 ? max(rb.x, rb.y) : 0.0, soft = top4(step(0.18 * (1.0 - dn) + 2e-7, d0 - dn) * step(vec4(0.1), al)), near = min(d0, min(min(dn.x, dn.y), min(dn.z, dn.w)));

  vec3 col;
  // ── готовая печать ── сплошные краски, кромка чистая
  if (!sky && (keep || warm)) {
    float code = s.g, mine = inkOf(s);
    if (keep && s.a > 0.5) {
      vec4 far = vec4(isKeep(al.x) ? inkOf(sR) : 1.0, isKeep(al.y) ? inkOf(sU) : 1.0, isKeep(al.z) ? inkOf(sL) : 1.0, isKeep(al.w) ? inkOf(sD) : 1.0); vec2 it = vec2(inkOf(sR), inkOf(sU));
      if (sil > 0.5) code = top4(far * sl) < 0.5 ? 0.4 : 0.2;
      else for (int i = 0; i < 2; i++) if (rb[i] > 0.5 && abs(mine - it[i]) < 0.55) code = max(mine, it[i]) < 0.25 ? 0.4 : 0.2;
    }
    col = code > 0.9 ? (s.r > tooth ? CINN : NIGHT) : code > 0.7 ? CINN : code > 0.5 ? CANDLE : code > 0.3 ? BONE : code > 0.1 ? NIGHT : s.r > nz(fc) ? BONE : NIGHT;
    o = vec4(col * stain, 1.0); return;
  }
  bool halo = isKeep(s0.a) || top4(step(vec4(0.6), al) * step(al, vec4(0.9)) + step(vec4(0.1), al) * step(al, vec4(0.4))) > 0.5;
  col = sheet(fc);
  // ── клетка ──
  float C = floor(uRes.y / 26.0 + 0.5), f0 = sky ? 0.0 : min(drawn(at), mix(1.0, MARK, smoothstep(260.0, 520.0, z) * hs));      // спешка: вдали — одни построения
  if (!halo) {
    // на земле — в мере мира. Сквозь то, что ещё не нарисовано, тоже видно землю — ровную, на высоте ног; нарисованное её закрывает
    float up = land ? 0.0 : sky ? smoothstep(-0.004, 0.004, dir.y) : smoothstep(-0.02, 0.03, dir.y), see = land ? 1.0 : 1.0 - smoothstep(0.3 * MARK, MARK, f0);
    vec2 g = ((land ? w.xz : under) + uAt + 0.35 * uSlip.xy) / 11.0, l = (land ? vec2(length(vec2(wx.x, wy.x)), length(vec2(wx.z, wy.z))) : vec2(length(vec2(ux.x, uy.x)), length(vec2(ux.y, uy.y)))) / 11.0;
    vec2 vis = smoothstep(vec2(3.0), vec2(10.0), 1.0 / l), cov = clamp(clamp(0.012 / l, vec2(0.85), vec2(1.7)) * 0.5 + 0.5 - abs(fract(g + 0.5) - 0.5) / l, 0.0, 1.0) * vis;      // линия не тоньше точки; клетка мельче десяти точек тает и остаётся ровной дымкой — рябить нечему
    col = mix(col, BLUE, 0.62 * paper * (1.0 - up) * max(max(cov.x, cov.y) * see, 0.16 * mix(1.0 - smoothstep(3.0, 10.0, 231.0 * uPen.w / (z * z)), max(1.0 - vis.x, 1.0 - vis.y), see) * 1500.0 / (1500.0 + z)));
    vec2 k = mod(floor(fc) + uSlip.xy, C); if (min(k.x, k.y) < 0.5) col = mix(col, BLUE, 0.4 * up);                   // выше горизонта — клетка самого листа: она стоит вместе с кадром и видна сквозь вещи
    vec2 b = (0.5 - abs(fract(mat2(0.99993, 0.0117, -0.0117, 0.99993) * (fc + vec2(7.0, 12.0)) / C) - 0.5)) * C; col *= 1.0 - 0.028 * clamp(1.4 - min(b.x, b.y), 0.0, 1.0);      // тень клетки с оборота
  }
  // ── построения ── голубой карандаш
  float ln = lin(near), f1 = near < 1.0 ? drawn((uEye + dir * ln).xz + uAt) : 0.0, blue = 0.0, lead = 0.0;
  f1 = min(f1, mix(1.0, MARK, smoothstep(260.0, 520.0, ln) * hs));
  float g2 = clamp((f1 - MARK) / (LINE - MARK), 0.0, 1.0);
  vec2 off = vec2(1.6, -1.6) * w1.yx + 1.6 * sin(q.yx * vec2(0.029, 0.023) + vec2(2.0, 0.0));
  { float hz = abs(dir.y / length(dir.xz) * uPen.w + 0.8 * sin(q.x * 0.013 + 1.0)); blue = clamp(1.1 - hz, 0.0, 1.0) * (0.17 + 0.17 * vn(vec2(q.x / 40.0, 3.0))); }      // линия горизонта: с неё начинают
  float e = 0.0, red = 0.0, brim = 0.0;
  // черту заслонил гребень — красным обведён сам гребень: дальше него лист пуст. Черта — единственное предупреждение, пропадать ей нельзя
  if (land && paper > 0.5 && z < 900.0) { float n = clamp(1.5 * uPen.w / z, 1.0, 5.0); for (int k = 1; k <= 5; k++) { if (float(k) > n + 0.5) break; ivec2 a = min(p + ivec2(0, k), mx); float da = texelFetch(uDepth, a, 0).r; vec3 dr = uCam * vec3(((vec2(a) + 0.5) / uRes * 2.0 - 1.0) * uTan, 1.0);
    if (da < 1.0) { float za = lin(da); if (za > z * 1.05 + 3.0 && paperAt((uEye + dr * za).xz + uAt) < 0.5) { brim = 1.0; break; } } else if (dr.y < -0.02 && paperAt(uEye.xz + dr.xz * (21.0 / -dr.y) + uAt) < 0.5) { brim = 1.0; break; } } }
  for (int i = 0; i < ${PRINT.THINGS}; i++) {
    if (i >= uThN) break; vec4 A = uThA[i], B = uThB[i]; vec2 m = fc + off - vec2(A.x, 0.5 * (A.y + A.z)), a = abs(m); float hh = 0.5 * (A.z - A.y), wd = A.w;
    if (a.x > wd * 1.7 + 8.0 || a.y > hh * 1.6 + 14.0) continue;
    float t = max(ring(m, vec2(wd * 1.06, hh * 1.1)), max(0.6 * ring(m - vec2(0.02 * wd, 0.0), vec2(wd * 0.98, hh * 1.17)), 0.8 * ring(m + vec2(0.0, hh), vec2(wd * 1.1, max(wd * 1.1 * B.y, 1.5)))));     // овал вокруг массы, второй — мимо, след на земле
    if (abs(m.y - 0.1 * hh) < hh * 1.42) t = max(t, 1.05 - a.x);                                  // ось
    if (a.x < wd * 1.5) t = max(t, 0.75 * (1.05 - abs(m.y - hh)));                                // верх
    if (a.x < wd * 1.28) t = max(t, 0.6 * (1.05 - abs(m.y - 0.02 * m.x)));                        // поперечная ось
    e = max(e, t * B.x);
    if (B.w > 0.0) {                                                                              // брошена недорисованной: обводят киноварью, в один взмах с нахлёстом
      vec2 R = vec2(wd * 1.2 + 10.0, hh * 1.16 + 12.0), r = m / R + 1e-4; r.x += 0.1 * r.y; float an = fract(0.83 - atan(r.y, r.x) / 6.2832), l = length(r), px = length(r / R) / max(l, 1e-4);
      for (int k = 0; k < 2; k++) { float u = an + float(k); if (u < B.w * 1.19) red = max(red, clamp(0.9 + 0.75 * sin(min(u, 1.0) * 3.0) - abs(l - 0.93 - 0.11 * u - 0.035 * sin(u * 6.2832 + 0.6) - 0.025 * sin(u * 15.0 + B.z)) / px, 0.0, 1.0)); }
    }
  }
  if (e > 0.0) blue = max(blue, e * (0.55 + 0.45 * vn(q / 19.0)));
  // грубый очерк — мимо
  { ivec2 a = clamp(ivec2(floor(fc + 0.8 * off + 1.0)), ivec2(0), mx - 1); float da = lin(texelFetch(uDepth, a, 0).r), dx = lin(texelFetch(uDepth, a + ivec2(1, 0), 0).r), dy = lin(texelFetch(uDepth, a + ivec2(0, 1), 0).r), m = min(da, min(dx, dy));
    if (max(abs(da - dx), abs(da - dy)) > 0.14 * m + 3.0) { vec4 sa = texelFetch(uScene, a + (dx <= m ? ivec2(1, 0) : dy <= m ? ivec2(0, 1) : ivec2(0)), 0); float f2 = isKeep(sa.a) || sa.a < 0.1 ? 0.0 : drawn((uEye + dir * m).xz + uAt), h = vm(q / 27.0); if (f2 > 0.34 * MARK && f2 * 1.1 > h * MARK) { blue = max(blue, 0.8 * (0.6 + 0.4 * h)); if (h > 0.6 && f2 > 0.9 * LINE) lead = 0.4; } } }
  blue *= mix(1.0, 0.42, g2);
  // ── графит ── силуэт крепче, ребро слабее; за угол линия проскакивает
  if (!halo) {
    float far = mix(1.0, 0.5, smoothstep(250.0, 900.0, ln)), l = sil > 0.5 ? 1.0 : rib > 0.5 && ln < 700.0 ? 0.7 : 0.0;
    if (soft > 0.5 && ln < 500.0) l = max(l, 0.42);                                               // у ближней вещи очерк в две точки: вторая слабее
    if (s0.b < 0.0015 && s0.g > 0.1 && s0.g < 0.5 && s0.a > 0.9) l = max(l, 0.42);          // горизонталь холма
    if (l < 0.01 && max(past.x, past.y) > 0.5 && ((stand ? p.x : p.y) & 1) == 0) {                  // за угол
      ivec2 a = clamp(past.x > 0.5 ? p - t1 : p + t1, ivec2(0), mx - 1); vec2 sa = vec2(texelFetch(uScene, a, 0).a, texelFetch(uScene, a + (stand ? ivec2(1, 0) : ivec2(0, 1)), 0).a); float la = lin(texelFetch(uDepth, a, 0).r);
      if (min(sa.x, sa.y) > 0.95 && la < 420.0) { l = 0.8; g2 = clamp((drawn((uEye + dir * la).xz + uAt) - MARK) / (LINE - MARK), 0.0, 1.0); }
    }
    if (l > 0.0) {                                                                                 // проступает местами, нажим гуляет, кое-где рвётся
      float gate = clamp(1.3 * vm(q / 43.0 + 8.0) - 0.15, 0.0, 1.0), pn = vn(q / 13.0); if (g2 * 1.25 > gate + 0.1) lead = max(lead, l * far * smoothstep(0.08, 0.3, pn) * (0.55 + 0.45 * pn));
    }
    float g3 = clamp((f0 - LINE) / (1.0 - LINE), 0.0, 1.0);
    if (land && z < 420.0 && f0 > 0.5 * (MARK + LINE)) lead = max(lead, ripple(at, wx.xz, wy.xz, (f0 - 0.5 * (MARK + LINE)) / (1.0 - 0.5 * (MARK + LINE))) * (1.0 - smoothstep(200.0, 420.0, z)));
    if (g3 > 0.0 && !plan && !solid) {
      float air = mix(1.0, 0.6, smoothstep(300.0, 900.0, z)), lift = land ? 0.0 : 0.13 * dot(nr, vec3(-0.55, -0.35, 0.55)), Dk = 1.0 - toneOf(s) + lift, an = land ? 0.0 : 0.34 * (hash(vec2(s.b * 255.0, 3.0)) - 0.5);
      float hp = hash(floor((q + 13.0 * w1.yx) / 83.0)); an += 0.2 * (hp - 0.5); hp = floor(40.0 * fract(hp * 13.7)); vec2 dr = normalize(vec2(0.6294, 0.7771) + an * vec2(-0.7771, 0.6294));      // рука правша: штрих снизу слева вверх направо, у каждой грани — чуть свой
      if (Dk > 0.14) lead = max(lead, hatch(q, dr, 3.2, 21.0, 0.34, 0.72, Dk, lift, g3, 1.0 + hp) * (0.75 + 0.2 * clamp(Dk * 3.3 - 2.3, 0.0, 1.0)) * air);
      if (Dk > 0.54) lead = max(lead, hatch(q, vec2(dr.x * 0.5817 + dr.y * 0.8134, dr.y * 0.5817 - dr.x * 0.8134), 3.7, 17.0, 0.74, 0.98, Dk, lift, g3 * 2.0 - 1.0, 31.0 + hp) * 0.7 * air);
      lead = max(lead, (0.22 + 0.2 * vn(q / 31.0)) * smoothstep(0.78, 0.98, Dk) * smoothstep(0.4, 1.0, g3));                                           // глухая тень затёрта пальцем
    }
  } else blue = 0.0;
  if (plan) { blue = max(blue, 0.7 + 0.25 * vn(q / 9.0)); lead = 0.0; }                 // форма из построений (C.DAY): голубой карандаш и есть
  if (solid) lead = 0.8 + 0.16 * vn(q / 7.0);                                           // проведено самим карандашом (C.SHADE — рисунки на полях): сплошной графит
  col = mix(col, PENCIL, blue * (0.8 + 0.4 * (tooth - 0.5)));
  col = mix(col, LEAD, clamp(lead * (0.86 + 0.5 * (tooth - 0.5)), 0.0, 0.96));
  if (brim > 0.0 && !halo) col = CINN;
  if (red > 0.0) col = mix(col, CINN, red * (0.9 + 0.5 * (tooth - 0.5)) * step(0.12, vn(q / 11.0)));
  if (uSlip.z > 0.0) {                                                    // калька поверх кальки: прежний кадр — бледно-голубым, очерком, массы — едва
    vec3 t = vec3(textureLod(uPast, fc / uRes, 0.0).g, textureLod(uPast, (fc + vec2(2.0, 0.0)) / uRes, 0.0).g, textureLod(uPast, (fc + vec2(0.0, 2.0)) / uRes, 0.0).g);
    col = mix(col, PENCIL, uSlip.z * min(0.75, 0.2 * smoothstep(0.1, 0.45, PAPER.g - t.x) + 0.62 * smoothstep(0.1, 0.4, max(abs(t.x - t.y), abs(t.x - t.z)))));
  }
  o = vec4(col * stain, 1.0);
}`;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), rand = (x, y, s) => { let t = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(s + 1, 1274126177); t = Math.imul(t ^ (t >>> 13), 1103515245); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
// зерно листа: 256×256 точек по кругу. R — волокна бумаги и её зуб (0,5 — ровная бумага, ±0,5 — шесть сотых тона), G и B — по жребию на узел: из них пятна, разрывы и нажим (vn, vm)
export function makeGrain(n = 256) {
  const out = new Uint8Array(n * n * 4), R = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) R[y * n + x] = 0.5 + 0.13 * (rand(x, y, 1) - 0.5);
  for (let k = 0; k < 230; k++) {                                          // волокна: короткие, гнутые, больше тёмных
    const x0 = rand(k, 1, 2) * n, y0 = rand(k, 2, 2) * n, a = rand(k, 3, 2) * Math.PI * 2, len = 5 + 11 * rand(k, 4, 2), bow = (rand(k, 5, 2) - 0.5) * 0.12, to = rand(k, 6, 2) > 0.4 ? -0.22 : 0.1;
    for (let t = -len / 2; t < len / 2; t += 0.7) { const b = a + bow * t, x = Math.floor(x0 + Math.cos(b) * t + n) % n, y = Math.floor(y0 + Math.sin(b) * t + n) % n; R[y * n + x] = 0.5 + to * (0.7 + 0.3 * rand(x, y, 3)); }
  }
  for (let i = 0; i < n * n; i++) { out[i * 4] = Math.round(255 * R[i]); out[i * 4 + 1] = Math.floor(256 * rand(i % n, Math.floor(i / n), 4)); out[i * 4 + 2] = Math.floor(256 * rand(i % n, Math.floor(i / n), 5)); out[i * 4 + 3] = 255; }
  return out;
}
export function makeMarginPrint(gl, program) {
  let P = null, tex = null, grain = null, ver = -1, of = null, yaw = 0, yaw0 = null, past = null, pastTo = null, pw = 0, ph = 0, had = false, jump0 = 9, slip = [0, 0], n0 = 0; const left = new Map();
  const A = new Float32Array(PRINT.THINGS * 4), B = new Float32Array(PRINT.THINGS * 4), SOFT = [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]], RING = [[gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]], EDGE = [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]];
  const params = L => { for (const [k, v] of L) gl.texParameteri(gl.TEXTURE_2D, k, v); };
  let bad = false;
  const open = () => { if (!P && !bad) try { P = program(FULL_VS, MARGIN_FS); } catch (e) { bad = true; console.error('лист не напечатать:', e && e.message); } if (bad) return; if (!grain) { gl.activeTexture(gl.TEXTURE8); grain = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, grain); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, makeGrain()); params([...SOFT, ...RING]); } };
  // вещи кадра: где у каждой низ, верх и бока в точках кадра и насколько крепки построения; ту, что брошена недорисованной, обводят — одну, ближнюю
  function things(F, w, h) {
    const M = F.margin, px = (h / 2) / F.tanY; let n = 0, red = -1, rd = 1e9;
    for (const [i, q] of (M.things || []).entries()) {
      const [X, Y, Z, r, H] = q, got = q[5] ?? 0, L = left.get(i) || { got, t: M.tk, k: 0 }; if (Math.abs(L.got - got) > 0.004) { L.got = got; L.t = M.tk; } left.set(i, L);      // давно ли её не трогали
      if (n >= PRINT.THINGS) continue; const dx = X - F.eye[0], dy = Y - F.eye[1], dz = Z - F.eye[2], z = dx * F.fwd[0] + dy * F.fwd[1] + dz * F.fwd[2], far = Math.hypot(dx, dz); if (z < r * 0.6 + 6 || far > 1100) continue;
      const x = dx * F.right[0] + dy * F.right[1] + dz * F.right[2], y = dx * F.up[0] + dy * F.up[1] + dz * F.up[2], zt = z + H * F.fwd[1], yt = y + H * F.up[1], xt = x + H * F.right[1]; if (zt < 1) continue;
      const sx = w / 2 + (x / z + xt / zt) / 2 * px, y0 = h / 2 + y / z * px, y1 = h / 2 + yt / zt * px, wd = r / z * px; if (sx + wd * 1.7 < 0 || sx - wd * 1.7 > w) continue;
      const k = (got * MG.DONE < MG.MARK ? 0.95 : 0.95 - 0.5 * (got * MG.DONE - MG.MARK) / (MG.DONE - MG.MARK)) * Math.min(1, (z - r * 0.6 - 6) / (r * 0.8 + 10)) * Math.min(1, (1100 - far) / 300), lost = got > 0.12 && got < 0.9 && M.tk - L.t > PRINT.RED[0] && far > r + 60 && far < 700;
      if (lost && far < rd) { rd = far; red = n; } A.set([sx, y0, y1, wd], n * 4); B.set([k, Math.min(1, Math.max(0.02, -dy / far)), i * 7.3, lost ? (M.calm ? 1 : Math.min(1, (M.tk - L.t - PRINT.RED[0]) / PRINT.RED[1])) : 0], n * 4); n++;
    }
    for (let i = 0; i < n; i++) if (i !== red) B[i * 4 + 3] = 0; return n;
  }
  // след прежнего кадра: пока глаз прыгает, лист копится в свою текстуру в половину кадра; прыгнул — она замирает и ложится поверх голубым. Отдаёт силу следа
  function trail(M) {
    const fps = M.calm ? 0 : (MG.STEPS.find(q => M.haste <= q[0]) || [0, 0])[1], T = fps ? Math.min(PRINT.TRAIL, 0.6 / fps) : 0; if (!T) { had = false; jump0 = M.jump; return -1; }
    if (M.jump < jump0 - 1e-4) { n0++; const a = rand(n0, 1, 7) - 0.5, b = rand(n0, 2, 7) - 0.5; slip = [Math.round(a * 7 * M.haste), Math.round(b * 7 * M.haste)]; } jump0 = M.jump;
    return M.jump < T ? (had ? (1 - M.jump / T) * Math.min(1, 1.5 / fps + 0.45) : 0) : -1;                                     // −1 — следа нет, копить можно
  }
  function keep(w, h) {
    const W = Math.ceil(w / 2), H = Math.ceil(h / 2); gl.activeTexture(gl.TEXTURE7);
    if (!past || pw !== W || ph !== H) { if (past) { gl.deleteTexture(past); gl.deleteFramebuffer(pastTo); } pw = W; ph = H; past = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, past); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); params([...SOFT, ...EDGE]); pastTo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, pastTo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, past, 0); }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, pastTo); gl.blitFramebuffer(0, 0, w, h, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, null); had = true;
  }
  return {
    warm() { open(); return !bad; }, get ready() { return !!P; }, get bad() { return bad; }, drop() { if (past) { gl.deleteTexture(past); gl.deleteFramebuffer(pastTo); past = pastTo = null; had = false; } left.clear(); },
    // T: { scene, depth, noise, w, h }
    draw(F, T) {
      open(); if (bad) return false; const M = F.margin, f = M.field, u = P.u, { w, h } = T, ghost = trail(M);
      gl.activeTexture(gl.TEXTURE7);
      if (!tex) { tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, f.n, f.n, 0, gl.RED, gl.UNSIGNED_BYTE, f.data); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); params([...SOFT, ...RING]); ver = f.ver; of = f; }
      else { gl.bindTexture(gl.TEXTURE_2D, tex); if (ver !== f.ver || of !== f) { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, f.n, f.n, gl.RED, gl.UNSIGNED_BYTE, f.data); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); ver = f.ver; of = f; } }
      gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, grain);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.useProgram(P.p);
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, T.scene); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, T.depth); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, T.noise); gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, ghost > 0 ? past : grain);
      gl.uniform1i(u.uScene, 4); gl.uniform1i(u.uDepth, 5); gl.uniform1i(u.uNoise, 6); gl.uniform1i(u.uField, 7); gl.uniform1i(u.uGrain, 8); gl.uniform1i(u.uPast, 12); gl.uniform2f(u.uRes, w, h); gl.uniform2f(u.uTan, F.tanX, F.tanY); gl.uniform2f(u.uAt, M.at[0], M.at[1]); gl.uniform3fv(u.uEye, F.eye); gl.uniform1f(u.uNear, F.near); gl.uniform1f(u.uFar, F.far);
      gl.uniformMatrix3fv(u.uCam, false, new Float32Array([...F.right, ...F.up, ...F.fwd])); gl.uniform4f(u.uFld, f.n, f.cell, f.i0, f.j0); gl.uniform3fv(u.uEdge, M.edge || [0, 0, 0]); gl.uniform4f(u.uMg, M.k, M.tk % 3600, M.jump, M.haste);
      const a = Math.atan2(-F.fwd[0], F.fwd[2]), px = (h / 2) / F.tanY, s = M.calm ? 0 : Math.min(1, M.haste * 2); yaw += yaw0 === null ? a : wrap(a - yaw0); yaw0 = a; if (Math.abs(yaw) > 80) yaw %= Math.PI * 2;                 // рисунок едет за взглядом целыми точками; на севере угол перескакивает, а счёт — нет
      gl.uniform4f(u.uPen, Math.round(yaw * px), Math.round(Math.asin(Math.max(-1, Math.min(1, F.fwd[1]))) * px), M.calm ? 0 : Math.floor(M.boil ?? M.tk * PRINT.BREATH) % PRINT.KINDS, px);
      gl.uniform4f(u.uSlip, Math.round(slip[0] * s), Math.round(slip[1] * s), Math.max(0, ghost), 0);
      const n = things(F, w, h); gl.uniform1i(u.uThN, n); if (n) { gl.uniform4fv(u.uThA, A); gl.uniform4fv(u.uThB, B); }
      gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3); if (ghost < 0 && !M.calm && M.haste > MG.STEPS[0][0]) keep(w, h);
    },
  };
}
