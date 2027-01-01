// ═══════════════════════════════════════
// ВЕЩЕСТВО · ПЛАСТИК (кольцо 9; look_matter.js) — постройка отлита целиком, одной краской, и растра на ней нет: гладкое стоит посреди гравюры, как вырезанное из каталога.
//   Рисунок стен — тиснение; ребро — с фаской; край сглажен, хотя мир вокруг — точка и линия. Блик на всём один и тот же: окно №3 с котом, со стороны городка; сгорел дом №7 — блика нет.
//   Под вещью — тень, пририсованная мягким пятном: всегда под ней, где бы ни стояло солнце. Ночью свет — по датчику (matter_plastic_room.js), и круг его лежит на земле.
//   Одна зелёная на сторону — хромакей: без тени и без тиснения, её потом заменят; на земле от неё — зелёный рефлекс, как на съёмке.
//   Печать своя, не точкой, а гладко: plasticCast — что вещь бросает на гравюру, plasticBody — сама вещь в свой буфер, plasticEdge — на лист, со сглаженным краем. Общий проход вещества (print) её точки не трогает.
//   В кадре сцены: r — тон прежней гравюры (по нему печатает шов и прежняя рука выбирает контур), в двух младших битах — чья точка; a — 0,51…0,75 — краска рисунка до света, 0,76…1 — сколько оплавлено.
// ═══════════════════════════════════════
import { heatAmp, fireSide } from './rotprint.js';
import { BURN_LAG } from './burnlook.js';
import { makeSense, shapeOf, gapTo } from './matter_plastic_room.js';
const BOW = `uniform float uBurn, uFront, uMatter; uniform vec2 uWorld;
vec3 bow(vec3 p, vec4 B) {
  if (uMatter < 4.5 || uBurn < 0.5 || B.w < -0.5 || B.z < 5.0) return p;
  float k = clamp((uFront - B.x) / (${BURN_LAG.toFixed(1)} + B.z), 0.0, 1.2), y = clamp(B.y / B.z, 0.0, 1.0), s = smoothstep(0.02, 0.85, k) * (1.0 - clamp(B.w / B.z, 0.0, 1.0)); vec2 q = p.xz + uWorld; float a = 3.2 * sin(q.x * 0.0031 + 1.0) + 3.2 * cos(q.y * 0.0027);
  p.xz += vec2(cos(a), sin(a)) * B.z * 0.34 * s * y * y; p.y -= B.z * 0.15 * s * y * y * y; return p;
}
void main() {`;                                                                                      // верх тяжелеет, валится набок и оседает — чем выше, тем дальше; куда — решает место: соседние точки идут вместе, и вещь не рвётся
const N = 16;                                                                                        // сколько ближних построек и литых частей знает печать: лишняя берёт чужую краску. На западе девятого их пятнадцать в виду

// общее вещи и печати. plasticOwn — чья точка: две постройки бок о бок входят друг в друга, след у них общий, а номера разные (в двух младших битах тона).
// plasticRun — потёк: насколько он длиннее соседних и где точка поперёк него (−1…1); a — вдоль грани, единиц мира
const OWN = `
int plasticOwn(vec2 at) { return int(floor(at.x / 76.0)) & 3; }
float plasticH(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec2 plasticRun(float a) {
  vec2 r = vec2(0.30, 0.0);
  for (int k = 0; k < 2; k++) { float c = k == 0 ? 15.0 : 6.5, i = floor(a / c), h = plasticH(vec2(i, 3.0 + float(k))), w = 0.24 + 0.22 * plasticH(vec2(i, 9.0)), x = (fract(a / c) - 0.5 - (0.5 - w) * (plasticH(vec2(i, 5.0)) * 2.0 - 1.0)) / w, l = 0.30 + (k == 0 ? 1.75 * h * h : 0.70 * h) * sqrt(max(0.0, 1.0 - x * x)); if (abs(x) < 1.0 && l > r.x) r = vec2(l, x); }
  return r;
}
float plasticAlong(vec3 n, vec2 d) { vec2 t = normalize(vec2(n.z, -n.x) + vec2(1e-4, 0.0)); return dot(d, t) + 60.0 * atan(n.x, n.z + 1e-4); }
`;
const INK = OWN + `
vec4 plasticInk(vec4 o0, vec3 n, float tone, float l, float sh, float code, float obj) {
  float melt = 0.0;
  if (uBurn > 0.5 && BK > 0.0 && vBurn.w > -0.5) {                                                      // не горит, а течёт: от среза вниз — потёками, у каждого своя длина и круглый конец
    float lv, left = burnLeft(vBurn, vW.xz + uWorld, lv); melt = clamp(1.0 - left / max(clamp(vBurn.z, 12.0, 190.0) * 0.40 * plasticRun(plasticAlong(n, vW.xz - uPart.xy)).x * smoothstep(0.0, 0.22, BK), 0.5), 0.0, 1.0);
  }
  if (code > 0.5 && code < 0.9) return o0;
  return mcode((floor(clamp(o0.r, 0.0, 1.0) * 63.0 + 0.5) * 4.0 + float(plasticOwn(uPart.xy + uWorld))) / 255.0, 5, o0.b, melt > 0.0 ? 0.765 + 0.235 * melt : 0.512 + 0.236 * clamp(tone, 0.0, 1.0));
}
`;
// общее своим проходам: чья точка, где она на вещи
const KNOW = OWN + `
const int PN = ${N};
uniform vec4 uPlAt[PN], uPlBox[PN], uPlSt[PN], uPlKey[PN]; uniform float uPlN;                                      // след: середина (x, z), синус и косинус поворота · полширины, рост, полглубины, подошва · краска (с четвертинкой — ничего не отражает), свет на вещи, свет на земле, светится ли полоса
const vec3 GREEN = vec3(140.0, 198.0, 63.0) / 255.0;                                                   // единственная чужая: хромакей и зелень «выхода»
bool plast(vec4 s) { return int(s.g * 255.0 + 0.5) == 17; }
vec2 inAxes(vec2 d, vec2 sc) { return vec2(d.x * sc.y - d.y * sc.x, d.x * sc.x + d.y * sc.y); }          // вправо и вперёд, как стоит вещь
float around(vec2 l, vec2 b) { float r = 0.4 * min(b.x, b.y); vec2 e = abs(l) - b + r; return length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - r; }   // до следа с круглыми углами
`;
const BODY = KNOW + `
uniform float uHomeK;
vec3 hue(int k) { return k == 1 ? ASH : k == 2 ? MIST * 1.15 : k == 3 ? vec3(0.135, 0.128, 0.122) : k == 4 ? CINN : k == 5 ? GREEN : k == 6 ? vec3(0.36, 0.265, 0.185) : BONE; }
vec3 lampDir() { return normalize(vec3(uToTown.x * 0.55 - uToTown.y * 0.40, 0.85, uToTown.y * 0.55 + uToTown.x * 0.40)); }   // лампа каталога: над плечом идущего от городка, часа суток не знает
vec2 scr(vec3 Q) { vec3 v = (Q - uEye) * uCamRot; return (v.xy / (max(v.z, 0.5) * uTan) * 0.5 + 0.5) * uRes; }
// окно №3: переплёт крестом, в нижнем углу сидит кот. r — куда отражает грань, w — точка кадра в мерах окна
float winAt(vec3 r, float px) {
  float c = dot(r.xz, uToTown), s = r.x * uToTown.y - r.z * uToTown.x; if (c < 0.05) return 0.0;
  const vec2 S = vec2(0.40, 0.48); vec2 u = vec2(atan(s, c), asin(clamp(r.y, -1.0, 1.0)) - 0.12) / S, w = clamp(px / S, 0.004, 0.6); if (any(greaterThan(abs(u), 1.0 + w))) return 0.0;
  vec2 a = smoothstep(1.0 + w, 1.0 - w, abs(u)), b = smoothstep(vec2(0.055, 0.045) + w, vec2(0.055, 0.045) - 0.3 * w, abs(u - vec2(0.0, 0.18)));
  vec2 q = (u - vec2(0.53, -1.0)) * vec2(1.0, 1.22); float e = max(w.x, w.y) * 1.2, k = 1e3;
  k = min(k, length(q * vec2(1.25, 1.0) - vec2(0.0, 0.24)) - 0.29); k = min(k, length(q - vec2(-0.05, 0.62)) - 0.165);
  for (int i = 0; i < 2; i++) { vec2 z = q - vec2(i == 0 ? -0.15 : 0.05, 0.78); k = min(k, max(abs(z.x) + z.y * 0.5 - 0.05, -z.y - 0.09)); }
  k = min(k, abs(length(q - vec2(0.30, 0.13)) - 0.13) - 0.035 + step(q.y, 0.05) * step(q.x, 0.3) * 9.0);
  return a.x * a.y * (1.0 - max(max(b.x, b.y) * smoothstep(0.6, 0.2, e), smoothstep(e, -e, k)));
}
float relief(float t) { return 0.80 * smoothstep(0.07, 0.34, t) + 0.20 * smoothstep(0.45, 0.95, t); }             // краска рисунка — высота: тёмное вдавлено, светлое меж собой почти ровно, и шум краски в рельеф не идёт
float seg(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, s = b - a; return length(q - s * clamp(dot(q, s) / dot(s, s), 0.0, 1.0)); }
// клеймо: треугольник из трёх стрелок и цифра 7 («прочее»); единица — вершина треугольника. Больше нуля — выпукло
float stampH(vec2 p) {
  float h = 1e3;
  for (int i = 0; i < 3; i++) { vec2 q = p + vec2(0.0, 0.5); h = min(h, seg(q, vec2(-0.60, 0.0), vec2(0.36, 0.0)) - 0.095); float t = (0.74 - q.x) / 0.40; h = min(h, max(max(abs(q.y) - 0.27 * t, q.x - 0.74), 0.34 - q.x)); p = vec2(-0.5 * p.x + 0.8660254 * p.y, -0.8660254 * p.x - 0.5 * p.y); }
  return -min(h, min(seg(p, vec2(-0.17, 0.27), vec2(0.17, 0.27)), seg(p, vec2(0.17, 0.27), vec2(-0.04, -0.24))) - 0.065);
}
// что отлито сверх рисунка: шов — посередине лица, кружки выталкивателей, у подножия слева — срезанный литник, справа — клеймо. c — вправо и вверх от подошвы, w — размытие в мерах мира, hw — полширины грани
float mould(vec2 c, float w, bool face, float hw) {
  float h = 0.55 * smoothstep(0.42 + w, 0.42 - w, abs(c.x)); vec2 g = vec2(46.0, 38.0), q = c - (floor(c / g) + 0.5) * g; if (abs(c.x) > 6.0 && c.y > 34.0) h += 0.45 * smoothstep(0.35 + w, 0.35 - w, abs(length(q) - 2.7));
  if (face) {
    float r = hw > 30.0 ? 5.2 : 3.6; vec2 m = (c - vec2(min(hw * 0.36, 40.0), 14.0 + r)) / r; if (dot(m, m) < 2.0) h = max(h, smoothstep(-w / r, w / r, stampH(m)));
    vec2 t = c - vec2(-min(hw * 0.30, 34.0), 21.0); float l = length(t); if (l < 9.0) { h = max(h, 0.8 * smoothstep(4.6 + w, 4.6 - w, l) * (0.62 + 0.38 * smoothstep(w, -w, sin(t.x * 1.7 + 2.0 * sin(t.y * 0.9))))); h -= 0.5 * smoothstep(0.5 + w, 0.5 - w, abs(l - 6.4)); }
  }
  return h;
}
// усадка: у толстых мест литьё чуть повело — по краю окна в блике и видно, что это не стекло. Держится за вещь
float sink(vec2 c) { vec2 i = floor(c), f = fract(c); f = f * f * (3.0 - 2.0 * f); return mix(mix(h12(i), h12(i + vec2(1.0, 0.0)), f.x), mix(h12(i + vec2(0.0, 1.0)), h12(i + vec2(1.0, 1.0)), f.x), f.y) - 0.5; }
// краска рисунка в точке мира Q, если там та же вещь; −1 — не она
float toneAt(vec3 Q) { vec3 v = (Q - uEye) * uCamRot; if (v.z < 1.0) return -1.0; vec2 c = v.xy / (v.z * uTan) * 0.5 + 0.5; if (any(greaterThan(abs(c - 0.5), vec2(0.4999)))) return -1.0; ivec2 p = ivec2(c * uRes); vec4 s = texelFetch(uScene, p, 0); if (!plast(s) || abs(linZ(depthAt(p)) - v.z) > 9.0 + v.z * 0.012) return -1.0; return clamp((s.a - 0.512) / 0.236, 0.0, 1.0); }
// не ребро ли: там нормаль случайна, и блик рассыпался бы искрами
bool evenAt(ivec2 p, float d) { float t = 0.0004 * (1.0 - d) + 4e-7; return abs(depthAt(p + ivec2(1, 0)) + depthAt(p - ivec2(1, 0)) - 2.0 * d) < t && abs(depthAt(p + ivec2(0, 1)) + depthAt(p - ivec2(0, 1)) - 2.0 * d) < t; }
// нормаль грани ровнее, чем по соседней точке: на ровном — плечо в три точки (глубина вдали груба, и край блика рвался бы)
vec3 calmN(ivec2 p, float d) {
  float a = depthAt(p + ivec2(3, 0)), b = depthAt(p - ivec2(3, 0)), c = depthAt(p + ivec2(0, 3)), e = depthAt(p - ivec2(0, 3)), tol = 0.0035 * (1.0 - d) + 4e-7; if (abs(a + b - 2.0 * d) > tol || abs(c + e - 2.0 * d) > tol) return normalAt(p, d);
  vec2 q = vec2(p) + 0.5; return normalize(cross(rayOf(q + vec2(3.0, 0.0)) * linZ(a) - rayOf(q - vec2(3.0, 0.0)) * linZ(b), rayOf(q + vec2(0.0, 3.0)) * linZ(c) - rayOf(q - vec2(0.0, 3.0)) * linZ(e)));
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); vec4 s = texelFetch(uScene, p, 0); if (!plast(s)) { o = vec4(0.0); return; }
  float d = depthAt(p), z = linZ(d), px = z * 2.0 * uTan.y / uRes.y; vec3 ray = rayOf(vec2(p) + 0.5), P = uEye + ray * z, v = normalize(ray); float far = length(ray) * z; vec3 n = calmN(p, d); if (dot(n, v) > 0.0) n = -n;
  // чья точка: ближний след
  int id = 0, mark = int(s.r * 255.0 + 0.5) & 3; float best = 1e18; vec3 q = vec3(0.0); for (int i = 0; i < PN; i++) { if (float(i) >= uPlN) break; vec2 l = inAxes(P.xz - uPlAt[i].xy, uPlAt[i].zw), e = max(abs(l) - uPlBox[i].xz, 0.0); float m = dot(e, e) + (plasticOwn(uPlKey[i].xy + uPlKey[i].zw) == mark ? 0.0 : 1e12); if (m < best) { best = m; id = i; q = vec3(l.x, P.y - uPlBox[i].w, l.y); } }
  vec4 A = uPlAt[id], B = uPlBox[id], T = uPlSt[id]; int k = int(T.x + 0.5); bool blind = fract(T.x) > 0.1; float lamp = T.y, day = 1.0 - uNightK, yy = clamp(q.y / B.y, 0.0, 1.0), th = nz(p) - 0.5;
  float melt = s.a > 0.757 ? (s.a - 0.765) / 0.235 : 0.0, tone = melt > 0.0 ? 0.6 : clamp((s.a - 0.512) / 0.236, 0.0, 1.0);
  // ── лепка ── соседи по кругу: ниже плоскости грани — ребро, и нормаль заваливается к нему (фаска); выше — вогнутый угол, там темнее
  vec3 n1 = n, RX = uCamRot[0] * (2.0 * uTan.x / uRes.x), UY = uCamRot[1] * (2.0 * uTan.y / uRes.y); float rib = 0.0, dip = 0.0; const vec2 D8[8] = vec2[8](vec2(1.0, 0.0), vec2(0.7071, 0.7071), vec2(0.0, 1.0), vec2(-0.7071, 0.7071), vec2(-1.0, 0.0), vec2(-0.7071, -0.7071), vec2(0.0, -1.0), vec2(0.7071, -0.7071));
  float r1 = clamp(2.6 / px, 1.0, 9.0), w1 = r1 * px, r2 = clamp(15.0 / px, 2.5, 34.0), w2 = r2 * px;
  bool flat5 = k == 5 && melt <= 0.0;
  if (!flat5) for (int i = 0; i < 8; i++) for (int j = 0; j < 2; j++) {
    if (j == 1 && (r1 < 2.5 || (i & 1) == 1)) break; vec2 f = round(D8[i] * (j == 0 ? r1 : r1 * 0.5)); ivec2 c = p + ivec2(f); float zc = linZ(depthAt(c)), h = dot((ray + RX * f.x + UY * f.y) * zc - ray * z, n) / w1; if (abs(h) < 0.02) continue;   // ровно — и спрашивать нечего
    bool mine = plast(texelFetch(uScene, inFrame(c), 0)); if (!mine && zc < z + 1.5) continue;           // чужое впереди или земля вплотную: ребра здесь нет
    vec3 side = uCamRot * vec3(D8[i], 0.0); side = normalize(side - n * dot(side, n) + 1e-4); float a = mine ? clamp(-h * 1.6, 0.0, 1.0) : 1.0, m = r1 < 2.5 ? 2.0 : j == 1 ? 2.0 : 1.0; n1 += side * a * 0.22 * m; rib += a * (0.35 + 0.65 * max(D8[i].y, 0.0)) * 0.125 * m; if (mine && h < 3.0) n1 -= side * clamp(h * 1.6, 0.0, 1.0) * 0.12 * m;
  }
  const vec2 D6[6] = vec2[6](vec2(1.0, 0.25), vec2(0.28, 0.97), vec2(-0.72, 0.72), vec2(-1.0, -0.25), vec2(-0.28, -0.97), vec2(0.72, -0.72));
  if (!flat5) for (int i = 0; i < 6; i++) { vec2 f = round(D6[i] * r2); ivec2 c = p + ivec2(f); float h = dot((ray + RX * f.x + UY * f.y) * linZ(depthAt(c)) - ray * z, n) / w2, a = smoothstep(0.02, 0.75, h) * smoothstep(3.5, 1.2, h); if (a > 0.0 && plast(texelFetch(uScene, inFrame(c), 0))) dip += a / 6.0; }
  n1 = normalize(n1);
  // ── тиснение ── свет сверху слева: точка светлее той, что ближе к свету, — выступ, темнее — впадина. Поперёк — точка рисунка, не мельче точки кадра; издали сводится в тон
  bool wall = abs(n.y) < 0.5; vec3 right = normalize(abs(n.y) > 0.95 ? vec3(A.w, 0.0, -A.z) : vec3(n.z, 0.0, -n.x)), upF = normalize(cross(n, right)); float rel = 1.0;
  if (px < 3.6) {
    float w = max(1.9, px), fade = smoothstep(3.6, 0.9, px), sum = 0.0, h0 = relief(tone);
    vec2 to = (scr(P + (upF - right) * 0.7071 * w) - vec2(p) - 0.5) / 3.0;
    for (int i = 1; i <= 3; i++) { ivec2 c = inFrame(p + ivec2(round(to * float(i)))); vec4 sc = texelFetch(uScene, c, 0); if (!plast(sc) || abs(linZ(texelFetch(uDepth, c, 0).r) - z) > 4.0 + 0.02 * z) continue; float h = h0 - relief(clamp((sc.a - 0.512) / 0.236, 0.0, 1.0)); sum += sign(h) * clamp(abs(h) - 0.05, 0.0, 0.6); }
    rel += (flat5 ? 0.20 : 0.30) * sum * fade;
  }
  float cx = dot(P.xz - A.xy, right.xz), hw = abs(dot(right.xz, vec2(A.w, -A.z))) * B.x + abs(dot(right.xz, A.zw)) * B.z; bool face = dot(n.xz, A.zw) > 0.85;
  if (wall && far < 420.0) { float w = max(px * 0.7, 0.10), st = max(px * 0.9, 0.34); vec2 c = vec2(cx, q.y); rel += (flat5 ? 0.16 : 0.42) * (mould(c, w, face, hw) - mould(c + vec2(-1.0, 1.0) * st, w, face, hw)) * smoothstep(420.0, 240.0, far); }
  // ── свет ── днём — лампа каталога; ночью — ровная темнота, в которой видно форму, и свет датчика сверху
  float st = 0.75 + 0.12 * n1.y + 0.26 * dot(n1, lampDir()), ink = mix(0.62, 1.0, smoothstep(0.07, 0.30, tone)), sag = 1.0 - 0.42 * dip, foot = 1.0 - 0.30 * exp(-max(q.y, 0.0) / 11.0); vec3 H = hue(k);
  // оплавлено: белое желтеет, прочее темнеет; дальше — бурое и чёрное. Потёк круглый: слева светлее, на конце — капля с бликом
  if (melt > 0.0) {
    vec2 run = plasticRun(plasticAlong(n, P.xz - uPlKey[id].xy)); H = mix(H, k == 0 ? vec3(0.83, 0.665, 0.42) : H * vec3(0.70, 0.60, 0.50), smoothstep(0.0, 0.05, melt)); H = mix(H, vec3(0.36, 0.215, 0.11), smoothstep(0.42, 0.48, melt)); H = mix(H, vec3(0.085, 0.076, 0.068), smoothstep(0.68, 0.73, melt));
    float bead = smoothstep(0.10, 0.02, melt) * step(0.45, run.x); rel += (-0.34 * run.y * step(0.31, run.x) + 0.30 * bead * smoothstep(0.75, 0.0, abs(run.y + 0.35))) * smoothstep(3.0, 0.8, px); foot = 1.0;
  }
  vec3 dayC = H * st * rel * ink * sag * foot * mix(0.86, 1.04, smoothstep(0.0, 0.75, yy));
  float amb = k == 3 ? 1.0 : k == 2 ? 0.74 : k == 4 || k == 6 ? 0.60 : 0.44; vec3 dark = H * amb * st * mix(1.0, rel, 0.8) * mix(0.75, 1.0, ink) * sag * mix(0.56, 1.10, smoothstep(0.0, 0.62, yy));
  vec3 cold = vec3(0.92, 0.975, 1.06), lit = H * cold * (0.74 + 0.22 * n1.y + 0.16 * dot(n1, lampDir())) * rel * ink * sag * foot * mix(0.74, 1.05, pow(yy, 0.7));
  vec3 col = mix(mix(dark, lit, lamp), dayC, day);
  if (flat5) {
    // хромакей: одна краска, ни тени, ни блика; окна, двери и швы — той же зеленью, темнее. Вблизи — кресты из ленты, по которым потом сведут картинку: у самой стены их вчетверо больше, иначе весь кадр — пустой лист
    vec2 g = vec2(62.0, 54.0), c = vec2(cx, q.y - 24.0) / g, m = abs(c - floor(c) - 0.5) * g; float w = max(px * 0.6, 0.12), close = smoothstep(130.0, 80.0, far); vec2 c2 = c * 2.0 + 0.5, m2 = abs(c2 - floor(c2) - 0.5) * g * 0.5; float mark = wall ? smoothstep(0.42 + w, 0.42 - w, min(m.x, m.y)) * smoothstep(3.6 + w, 3.6 - w, max(m.x, m.y)) * smoothstep(1.7, 0.8, px) : 0.0;
    if (wall && close > 0.0) mark = max(mark, close * smoothstep(0.30 + w, 0.30 - w, min(m2.x, m2.y)) * smoothstep(2.2 + w, 2.2 - w, max(m2.x, m2.y)));
    // у самой стены видно, что это ткань: нить над нитью
    float wv = smoothstep(0.17, 0.08, px); if (wv > 0.0) { vec2 wq = (wall ? vec2(cx, q.y) : P.xz) / 0.5, fw2 = fract(wq) - 0.5; bool warp = mod(floor(wq.x) + floor(wq.y), 2.0) > 0.5; float yarn = warp ? fw2.x : fw2.y, run = warp ? fw2.y : fw2.x; rel *= 1.0 + wv * (0.16 * (1.0 - 4.0 * yarn * yarn) - 0.13 - 0.10 * smoothstep(0.30, 0.5, abs(run))); }
    col = GREEN * mix(mix(0.60, 0.80, lamp), 1.0, day) * rel * mix(0.60, 1.0, smoothstep(0.07, 0.30, tone)) * mix(0.93, 1.05, smoothstep(0.45, 0.80, tone)) * (1.0 - 0.42 * mark);
    col = mix(col, NIGHT, smoothstep(1900.0, 3000.0, far));                                             // издали её уже заменили: на месте зелёной вещи — небо; зелень проступает, когда подходишь
  }
  else {
    float seen = mix(mix(0.14, 0.24, lamp), 0.20, day), nv = clamp(-dot(v, n1), 0.0, 1.0); col += BONE * rib * seen;                                                   // фаска ловит свет
    col = mix(col, BONE * mix(mix(0.30, 0.80, lamp), 1.0, day), (0.03 + 0.97 * pow(1.0 - nv, 4.0)) * mix(0.22, 0.34, day) * step(melt, 0.0));
    // блик: литьё чуть выпукло, поэтому окно на вещи одной меры — в четверть её ширины, откуда ни смотри, и сидит выше середины. Стоит оно в стороне городка: на стенах, что к нему спиной, его нет
    float m = clamp(min(hw, 0.5 * B.y), 14.0, 200.0), bend = 0.85 / m, hi = min(0.44 * B.y, 175.0); vec3 f0 = right * tan(clamp(cx * bend, -0.95, 0.95)) + upF * tan(clamp((q.y - hi) * bend, -0.95, 0.95)), r; vec2 te = normalize(uEye.xz - A.xy + 1e-3); f0 += normalize(n + vec3(te.x, 0.0, te.y) * 0.6 * smoothstep(90.0, 300.0, far)); r = reflect(v, normalize(f0)); float win = 0.0;      // издали литьё круглее своих граней, и косая грань тоже ловит окно; вблизи — честная грань
    if (uHomeK > 0.0 && !blind && melt <= 0.0 && abs(n.y) < 0.62 && dot(n.xz, uToTown) > 0.10 && dot(r.xz, uToTown) > 0.80 * length(r.xz) && abs(r.y - 0.12) < 0.62 && evenAt(p, d)) { vec2 sk = vec2(cx, q.y) * 0.045; win = winAt(reflect(v, normalize(f0 + right * (sink(sk + 40.0) * 0.030) + upF * (sink(sk + 90.0) * 0.030))), 0.75 * px * (1.0 / far + 2.0 * bend)) * uHomeK * smoothstep(0.10, 0.30, dot(n.xz, uToTown)); }
    col = mix(col, mix(CANDLE, BONE, day), win * mix(0.94, 0.90, day));
    // со спины в литье лежит другое — огонь края: тонкая нитка поперёк, где у выпуклой стены горизонт. Идёшь домой — вещи провожают ею
    if (!blind && melt <= 0.0 && day < 0.98 && dot(n.xz, uToEdge) > 0.12 && abs(r.y) < 0.12 && evenAt(p, d)) { float w = max(0.016, 0.8 * px * (1.0 / far + 2.0 * bend)), hz = r.y - 0.012 - 0.020 * sink(vec2(atan(r.x, r.z) * 26.0, uTick * 0.012 * (1.0 - uCalm))); col = mix(col, mix(CINN, CANDLE, 0.55), smoothstep(w * 1.6, w * 0.4, abs(hz)) * smoothstep(0.15, 0.55, dot(normalize(r.xz + 1e-4), uToEdge)) * smoothstep(0.12, 0.35, dot(n.xz, uToEdge)) * smoothstep(3500.0, 1200.0, uEdgeD) * (0.62 - 0.35 * lamp) * (1.0 - day)); }
    // живой огонь рядом греет
    float hot = 0.0; if (day < 0.98) for (int i = 0; i < 8; i++) { vec3 u = uLights[i].xyz - P; float a = max(0.0, 1.0 - dot(u, u) / max(uLights[i].w * uLights[i].w, 1.0)); if (a > 0.0) hot += uLightK[i] * a * a * (0.25 + 0.75 * max(dot(n1, normalize(u)), 0.0)); }
    col += H * vec3(1.05, 0.72, 0.42) * clamp(hot, 0.0, 1.0) * 0.55 * (1.0 - day) * (1.0 - 0.6 * lamp);
  }
  // ── свет погас ── по низу, где стена встречает землю, и вокруг двери — полоса, что светится сама
  float glow = T.w * (1.0 - lamp) * (1.0 - day);
  if (glow > 0.01 && wall && far < 700.0 && q.y < 110.0) {
    float tape = 0.0, a = max(1.1, px * 1.0), b = max(4.0, px * 2.6); ivec2 g0 = ivec2(scr(P - vec3(0.0, a, 0.0))), g1 = ivec2(scr(P - vec3(0.0, b, 0.0))); vec4 s0 = texelFetch(uScene, inFrame(g0), 0), s1 = texelFetch(uScene, inFrame(g1), 0);
    float d1 = depthAt(g1); if (plast(s0) && !plast(s1) && s1.b < 0.002 && d1 < 1.0 && abs(linZ(d1) - z) < 14.0 + 0.03 * z && abs(normalAt(g1, d1).y) > 0.4) tape = 1.0;
    if (face && tone > 0.17 && q.y < 80.0) for (int i = 0; i < 3; i++) { vec3 g = i == 0 ? -right : i == 1 ? right : vec3(0.0, -1.0, 0.0); float t1 = toneAt(P + g * 4.4), t2 = toneAt(P + g * 9.0), t3 = toneAt((i == 2 ? P : P + g * 9.0) - vec3(0.0, max(q.y - 16.0, i == 2 ? 14.0 : 0.0), 0.0));                                    // дверь — тёмное до самой земли, окно — нет
      if (min(t1, min(t2, t3)) >= 0.0 && max(t1, max(t2, t3)) < 0.15) tape = 1.0; }
    col = mix(col, GREEN, tape * glow);
  }
  col = mix(col, NIGHT * 1.2, (1.0 - exp(-pow(z / 5200.0, 1.6))) * 0.8);
  o = vec4(max(col + th * 0.007, 0.0), 1.0);
}
`;
// что вещь бросает на гравюру: пятно тени под собой, круг света от датчика, отсвет зелёной полосы. Тень и отсвет — гладко (с альфой); свет — точкой, как весь мир: гладкий он показывал бы грани склона.
// Тень не бывает светлее земли: на черноте (пепел, чужая тень, политое) её нет. Сгорает вещь — вместе с ней гаснет и всё, что она бросала (uPlGo): мир пересоберётся ещё не скоро
const CAST = KNOW + `
uniform float uPlGo[PN];
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); float d = depthAt(p); vec4 s = texelFetch(uScene, p, 0); int m = int(s.g * 255.0 + 0.5); if (d >= 1.0 || (m > 12 && m < 18) || byHand(s) || warmInk(s) || puff(s)) discard;
  float z = linZ(d), day = 1.0 - uNightK, as = 0.0, al = 0.0, ag = 0.0, at = 0.0, sp = 0.0; vec3 P = uEye + rayOf(vec2(p) + 0.5) * z;
  for (int i = 0; i < PN; i++) {
    if (float(i) >= uPlN) break; float own = 1.0 - uPlGo[i]; if (own < 0.004) continue; vec4 B = uPlBox[i], T = uPlSt[i]; float reach = min(190.0, 60.0 + 1.6 * B.y) + 0.25 * B.x; float sd = max(around(inAxes(P.xz - uPlAt[i].xy, uPlAt[i].zw), B.xz), 0.0), dy = abs(P.y - B.w), R = clamp(0.26 * B.y + 0.30 * max(B.x, B.z), 30.0, 240.0); if (sd > max(R, reach)) continue;
    if (T.x > 4.5 && T.x < 5.5) sp = max(sp, own * exp(-sd / 46.0) * smoothstep(130.0, 50.0, dy) * mix(mix(0.12, 0.34, T.y), 0.58, day));                  // хромакей: тени под ним нет — его ещё нет; есть зелёный рефлекс на земле
    else as = max(as, own * (1.0 - smoothstep(0.10, 1.0, sd / R)) * smoothstep(130.0, 50.0, dy)); at = max(at, own * exp(-sd / 16.0) * smoothstep(90.0, 40.0, dy)); float f = pow(clamp(1.0 - sd / reach, 0.0, 1.0), 1.6);                                                // круг света — по росту вещи: у мелкой он мал
     al = 1.0 - (1.0 - al) * (1.0 - own * T.z * f * smoothstep(200.0, 80.0, dy)); ag = max(ag, own * T.w * (1.0 - T.y) * exp(-sd / 8.0) * smoothstep(40.0, 15.0, dy));
  }
  if (as + al + ag + sp < 0.004) discard; vec3 n = normalAt(p, d); if (dot(n, P - uEye) > 0.0) n = -n; float lay = smoothstep(0.35, 0.80, n.y) * (s.b > 0.002 ? 0.35 : 1.0);                                        // номер грани — у форм: это чья-то вещь, а не земля
  float th = nz(p + ivec2(17, 31)) - 0.5; as *= lay * 0.90 * exp(-z / 6000.0) * mix(1.0, smoothstep(0.02, 0.14, s.r), day); al = step(nz(p + ivec2(5, 23)) + 0.004, al * uNightK * 0.80 * (s.b > 0.002 ? 0.35 : smoothstep(-0.1, 0.35, n.y)) * (0.86 + 0.14 * n.y) * (1.0 - 0.80 * at)); ag *= uNightK * lay * 0.30;
  vec3 cs = mix(NIGHT, vec3(0.115, 0.108, 0.100), day), cl = mix(BONE, ASH, 0.6), c = cs * as; float a = as;
  c = cl * al + c * (1.0 - al); a = al + a * (1.0 - al); sp *= mix(0.30, 1.0, lay) * exp(-z / 6000.0); c = GREEN * 0.92 * sp + c * (1.0 - sp); a = sp + a * (1.0 - sp); c = GREEN * ag + c * (1.0 - ag); a = ag + a * (1.0 - ag); if (a < 0.004) discard;
  o = vec4(max(c + th * 0.010 * min(a * 4.0, 1.0), 0.0), a) * vec4(vec3(uShow), uShow);
}
`;
// на лист: край вещи сглажен наружу — чужая точка у края берёт её краску на долю, которую край отрезал бы от точки; внутри — по светлоте (Т. Лоттс, FXAA). Передний план остаётся резким: он — гравюра
const EDGE = KNOW + `
uniform sampler2D uBody; uniform vec4 uHeat;
float y3(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
vec4 bodyAt(ivec2 p) { return texelFetch(uBody, inFrame(p), 0); }
bool on(ivec2 p) { return bodyAt(p).a > 0.5; }
void main() {
  vec2 fc = gl_FragCoord.xy;
  if (uHeat.x > 0.0) { vec3 v = rayOf(fc); float l = length(v.xz), c = dot(v.xz, uHeat.yz) / max(l, 1e-4), fr = uHeat.w / max(c, 0.05), el = v.y / max(l, 1e-4), near = c > 0.0 ? 1.0 - smoothstep(60.0, 420.0, fr) : 0.0, foot = el < 0.0 ? clamp(21.0 / (-el * fr), 0.0, 1.0) : 1.0 - smoothstep(0.12, 0.6, el), row = floor(fc.y);
    fc.x += floor(uHeat.x * (0.3 + 0.7 * near * foot) * (0.6 * sin(row * 0.21 + uTick * 0.031) + 0.4 * sin(row * 0.083 - uTick * 0.019 + 1.7)) + 0.5); }   // дрожь воздуха у огня — та же, что у оттиска
  ivec2 p = ivec2(fc); vec4 m = bodyAt(p);
  if (m.a > 0.5) {
    vec2 x = 1.0 / uRes, g0 = (vec2(p) + 0.5) * x; vec4 a4 = bodyAt(p + ivec2(-1, 1)), b4 = bodyAt(p + ivec2(1, 1)), c4 = bodyAt(p + ivec2(-1, -1)), d4 = bodyAt(p + ivec2(1, -1)); float e = y3(m.rgb), a = a4.a > 0.5 ? y3(a4.rgb) : e, b = b4.a > 0.5 ? y3(b4.rgb) : e, c = c4.a > 0.5 ? y3(c4.rgb) : e, f = d4.a > 0.5 ? y3(d4.rgb) : e, lo = min(e, min(min(a, b), min(c, f))), hi = max(e, max(max(a, b), max(c, f)));
    vec3 col = m.rgb;
    if (hi - lo > 0.02) {
      vec2 g = vec2(-((a + b) - (c + f)), (a + c) - (b + f)); g = clamp(g / (min(abs(g.x), abs(g.y)) + max((a + b + c + f) * 0.03125, 0.0078)), -8.0, 8.0) * x;
      vec4 A = 0.5 * (texture(uBody, g0 - g / 6.0) + texture(uBody, g0 + g / 6.0)), C = 0.5 * A + 0.25 * (texture(uBody, g0 - g * 0.5) + texture(uBody, g0 + g * 0.5)); A.rgb = A.a > 0.9 ? A.rgb / A.a : m.rgb; C.rgb = C.a > 0.9 ? C.rgb / C.a : A.rgb; float l = y3(C.rgb); col = l < lo || l > hi ? A.rgb : C.rgb;
    }
    o = vec4(col, 1.0) * uShow; return;
  }
  float z = linZ(depthAt(p)), cov = 0.0; vec3 col = vec3(0.0); const ivec2 N4[4] = ivec2[4](ivec2(0, -1), ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1));
  for (int i = 0; i < 4; i++) {
    ivec2 q = p + N4[i], t = ivec2(N4[i].y, N4[i].x); vec4 c = bodyAt(q); if (c.a < 0.5 || linZ(depthAt(q)) > z - 1.5) continue;
    int a = 24, b = 24; bool ra = false, rb = false;                                                     // пробег края в обе стороны: где вещь выступает в наш ряд, там край подходит к точке вплотную
    for (int k = 1; k < 24; k++) { if (on(p + t * k)) { a = k; ra = true; break; } if (!on(q + t * k)) { a = k; break; } }
    for (int k = 1; k < 24; k++) { if (on(p - t * k)) { b = k; rb = true; break; } if (!on(q - t * k)) { b = k; break; } }
    float L = float(a + b - 1), w = ra && rb ? max(1.0 - (float(min(a, b)) - 0.5) / (0.5 * L), 0.0) : ra ? 1.0 - (float(a) - 0.5) / L : rb ? 1.0 - (float(b) - 0.5) / L : 0.0; if (w > cov) { cov = w; col = c.rgb; }
  }
  if (cov < 0.02) discard; o = vec4(col, 1.0) * cov * uShow;
}
`;

// ── что чем отлито ── по одной постройке на сторону: КИНОВАРЬ и хромакей; место — в осях мира (имён-близнецов по две-три), прочим — по имени, раз и навсегда. 0 — белый (КОСТЬ), 1 — ПЕПЕЛ, 2 — МГЛА, 3 — чёрный, 4 — КИНОВАРЬ, 5 — хромакей, 6 — СЕПИЯ посветлее: бурая бутылка (только у придорожных вещей)
const ONE = [['«Линия»', 15388, 22168, 5], ['библиотека у моря', 13782, 21937, 4], ['долгострой с краном', 18753, 2649, 5], ['серверный ангар', 11966, 1625, 4], ['стеклянная башня', 1684, 9870, 5], ['стеклянная башня', 1788, 9365, 4], ['экран-фасад', 23506, 15445, 5], ['стеклянная пагода', 23509, 8890, 4], ['игла над пустыней', 19896, 20233, 3]];
const FEW = { '«огурец»': 1, 'серверный ангар': 2, 'библиотека у моря': 0, 'стеклянная башня': 0, 'стеклянная пагода': 0 };
const NAMES = new Map(), named = s => { if (NAMES.has(s)) return NAMES.get(s); let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0; h = [0, 1, 0, 2, 0, 3][h % 6]; NAMES.set(s, h); return h; };
export function paintOf(name, x, z) { const q = ONE.find(o => o[0] === name && Math.abs(x - o[1]) < 40 && Math.abs(z - o[2]) < 260); return q ? q[3] : FEW[name] ?? named(name || ''); }

// сколько придорожной вещи уже сгорело, 0…1: burn — её мера огня, H — рост (срез идёт тем же ходом: burnlook.js). Постройка не сгорает, а оплывает — у неё ноль всегда
export const goneK = (front, burn, H) => { const k = Math.max(0, Math.min(1, (front - burn) / (BURN_LAG + H))); return k > 0 ? k * k * (3 - 2 * k) : 0; };
// где литьё ничего не отражает: у ворот с факелом (way3_lighter.js). Блик стоит посреди лица, а у них посреди лица — проезд: от окна остаются обрезки по своду, от огня края — ломаная. Ночью то и другое рыжее, и погасший факел
// всё горит: осколком над свечой, полоской на самой свече. Печать узнаёт их по четвертинке к краске
const BLIND = /(^|:)path_lighter_(gate|rod)$/;
const sense = makeSense(), at = new Float32Array(N * 4), box = new Float32Array(N * 4), st = new Float32Array(N * 4), key = new Float32Array(N * 4), go = new Float32Array(N);
// где вещь на листе: рамка её ящика с запасом pad (единиц мира) в точках кадра; null — не видна
function frameOf(VP, q, pad, w, h) {
  let x0 = 1, x1 = -1, y0 = 1, y1 = -1, back = 0; const a = q.hw + pad, b = q.hd + pad;
  for (let i = 0; i < 8; i++) {
    const l = i & 1 ? a : -a, f = i & 2 ? b : -b, x = q.x + l * q.cs + f * q.sn, z = q.z - l * q.sn + f * q.cs, y = i & 4 ? q.y + q.H + 4 : q.y - pad * 0.6 - 4, W = VP[3] * x + VP[7] * y + VP[11] * z + VP[15];
    if (W < 2) { back++; continue; } const X = (VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / W, Y = (VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / W; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y);
  }
  if (back === 8) return null; if (back) return [0, 0, w, h];
  const X0 = Math.max(0, Math.floor((x0 * 0.5 + 0.5) * w) - 3), X1 = Math.min(w, Math.ceil((x1 * 0.5 + 0.5) * w) + 3), Y0 = Math.max(0, Math.floor((y0 * 0.5 + 0.5) * h) - 3), Y1 = Math.min(h, Math.ceil((y1 * 0.5 + 0.5) * h) + 3); return X1 > X0 && Y1 > Y0 ? [X0, Y0, X1, Y1] : null;
}
const join = (a, b) => (!a ? b : !b ? a : [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
// свой проход: в буфер — начисто, на лист — гладко поверх; рамка r — печатать только в ней
function lay(K, F, name, to, r, nums, pic) {
  const gl = K.gl, p = K.prog(name), u = p.u, R = K.R; gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : R.w, to ? to.h : R.h); gl.disable(gl.DEPTH_TEST); gl.useProgram(p.p); K.feed(u, F);
  gl.uniform4fv(u.uPlAt, at); gl.uniform4fv(u.uPlBox, box); gl.uniform4fv(u.uPlSt, st); if (u.uPlKey) gl.uniform4fv(u.uPlKey, key); if (u.uPlGo) gl.uniform1fv(u.uPlGo, go); if (pic && u.uBody) { gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, pic.t); gl.uniform1i(u.uBody, 12); }
  for (const [n, v] of Object.entries(nums)) if (u[n]) { if (typeof v === 'number') gl.uniform1f(u[n], v); else gl['uniform' + v.length + 'fv'](u[n], v); }
  gl.enable(gl.SCISSOR_TEST); gl.scissor(r[0], r[1], r[2] - r[0], r[3] - r[1]); if (to) gl.disable(gl.BLEND); else { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
  gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
}
export default { id: 5, name: 'plastic', ink: INK,
  print: 'vec3 plasticPrint(ivec2 p, vec4 s, float d, float z, vec3 w, float e) { discard; return vec3(0.0); }',                    // вещь уже на листе: её положил plasticEdge
  patch: { solidVS: [['void main() { vW = aPos;', BOW + ' vec3 P = bow(aPos, aBurn); vW = P;'], ['gl_Position = uVP * vec4(aPos, 1.0); }', 'gl_Position = uVP * vec4(P, 1.0); }']] },
  passes: { plasticBody: BODY, plasticCast: CAST, plasticEdge: EDGE },
  pre(K, F) {
    const R = K.R, W = F.world || [0, 0], w = R.w, h = R.h, now = F.now || {}, L = []; if (!F.VP) return null;
    for (const S of R.solids) if (S.on && S.n && S.matter === 5 && !S.memory) { const q = shapeOf(K.gl, S, W); L.push({ q, S, gap: gapTo(q, F.eye[0], F.eye[2]) }); }
    for (const m of R.models.values()) if (m.on && m.n && m.matter === 5 && m.at) { const q = shapeOf(K.gl, m, W); L.push({ q, S: m, gap: gapTo(q, F.eye[0], F.eye[2]), road: true }); }                       // литые придорожные вещи (pathways.js, строка с cast)
    if (!L.length) return null; L.sort((a, b) => a.gap - b.gap); L.length = Math.min(L.length, N);
    for (const t of L) { t.key = t.q.key; t.burn = t.q.burn; t.H = t.q.H; if (t.S.plInk === undefined) t.S.plInk = paintOf(t.S.name, t.q.cx + W[0], t.q.cz + W[1]); }
    sense.step({ t: (F.tick || 0) / 60, x: F.eye[0] + W[0], z: F.eye[2] + W[1], fwd: F.fwd, go: now.go || 0, calm: !!now.calm }, L, F.front);
    let near = null, wide = null, n = 0;
    for (const t of L) {
      const q = t.q, l = sense.lamps.get(t.key) || { k: 0, f: 0, glow: 0 }, a = frameOf(F.VP, { ...q, hw: q.ax, hd: q.az, y: q.y - q.ay, H: q.H + q.ay }, l.hot ? 0.36 * q.H : 3, w, h), b = frameOf(F.VP, q, Math.max(l.f > 0.01 ? 200 + 0.25 * q.hw : 0, Math.min(240, 0.26 * q.H + 0.30 * Math.max(q.hw, q.hd))), w, h); if (!a && !b) continue;      // не на листе — и не считаем
      at.set([q.x, q.z, q.sn, q.cs], n * 4); box.set([q.hw, q.H, q.hd, q.y], n * 4); st.set([t.S.plInk + (BLIND.test(t.S.name || '') ? 0.25 : 0), l.k, l.f, l.glow], n * 4); key.set([t.S.at[0], t.S.at[1], W[0], W[1]], n * 4); go[n] = t.road ? goneK(F.front, q.burn, q.H) : 0; near = join(near, a); wide = join(wide, b); n++;
    }
    if (!n) return null; const nums = { uPlN: n }, heat = F.heat > 0 ? heatAmp(F.heat, !!now.calm) : 0, e = heat ? fireSide(F.rim, F.rimR) : [0, 0, 0];
    if (wide) lay(K, F, 'plasticCast', null, wide, nums);
    if (near) { const body = K.buf('plastic', w, h); lay(K, F, 'plasticBody', body, near, { ...nums, uHomeK: now.house ?? 1 }); lay(K, F, 'plasticEdge', null, near, { ...nums, uHeat: [heat, e[0], e[1], e[2]] }, body); }
    return null;
  },
  drop() { sense.drop(); },
};
