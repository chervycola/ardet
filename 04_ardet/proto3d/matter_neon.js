// ═══════════════════════════════════════
// ВЕЩЕСТВО · НЕОН (кольцо 8; look_matter.js) — ключевая вещь стоит посреди гравюры вывеской: чёрная масса, обведённая и расписанная гнутой трубкой. Сердцевина — почти КОСТЬ,
//   вокруг — газ стороны, один на кадр: юг — гелий, восток — неон, запад — ксенон, север — криптон, равнина — аргон. Каждый пятый отрезок мёртв навсегда.
//   Что она бросает на чужое: ореол — точкой (светит, но не греет), мокрая земля вокруг — лужи с зеркалом и полосы к ногам, зарево над горизонтом издалека.
//   Правило одно: подойди — погаснет. Ближе ~55 единиц к трубке — серое стекло на держателях, к ~110 свет вернулся: тело уводит ток в землю.
//   День — изнанка вывески: жесть, стекло, провода, три плоских тона. В сумерки зажигается по отрезку. Огонь: ток пропадает раньше пламени, стекло в пламени разгибается и провисает.
// В кадре сцены: r — тон, каким вещь напечатал бы растр (на шве она гравюра); b — куда смотрит грань; a — 128 + краска 0…28 (30 — провисшее стекло) + 32 · на свету + 64 · тока нет; 29 — занялось, и тогда два старших разряда — жар.
// ═══════════════════════════════════════
import { BLUR } from './look_kit.js';
import { warpedDist } from '../src/world/disc.js';
const ID = 4;
// чем меряем вещь: полуширина, полуглубина и рост в мерах мира (объём из плана, мера 2,4) — вокруг неё мокро и над ней зарево
const SIZE = { 'отель-пластина': [171, 75, 326], 'кофейня Махфуза': [113, 65, 218], 'город-соты': [130, 104, 336], 'капсульная башня': [83, 66, 334], 'щит с ковбоями': [130, 80, 211], 'колесо обозрения': [142, 42, 261], 'нефтяная платформа': [148, 82, 262], 'мебельный ангар': [171, 69, 233], 'Останкинская башня': [60, 44, 722] };
const INK = `
vec4 neonInk(vec4 o0, vec3 n, float tone, float l, float sh, float code, float obj) {
  vec2 w = vW.xz + uWorld; float u = dot(w, normalize(vec2(-n.z, n.x) + 1e-5)), hw = fwidth(vW.y);                       // производные — до ветвей
  if (code > 0.5 && code < 0.9) return o0;
  float t = floor(clamp(tone, 0.0, 1.0) * 28.0 + 0.5), lit = uSun > 0.03 ? step(0.5, sh) * step(0.05, dot(n, uSunDir)) : 1.0, off = 0.0;
  float a = atan(n.x, n.z) - atan(uPart.z, uPart.w), id = n.y > 0.75 ? 0.92 : n.y < -0.75 ? 0.84 : (1.0 + mod(floor(a / 0.7853982 + 8.5), 8.0)) * 0.09;
  if (uBurn > 0.5) {
    off = step(vBurn.x - uFront, 20.0);                                                                                 // что горит — не светит, где бы ни шёл огонь
    float live, left = burnLeft(vBurn, w, live);
    if (BK > 0.0 && left < 90.0) {
      float heat = left + 9.0 * (bqn(vec2(u * 0.13, vBurn.y * 0.09)) - 0.5); if (left < 46.0) { t = 29.0; lit = heat < 7.0 || (heat >= 14.0 && heat < 25.0) ? 1.0 : 0.0; off = heat < 14.0 ? 1.0 : 0.0; }      // у среза жесть калёная: 3 — свечой, 2 и 1 — вишнёвая, 0 — копоть
      if (abs(n.y) < 0.5) {                                                                                               // стекло гнули в пламени — в пламени оно и разгибается: обводка провисает между держателями и стекает
        float A = smoothstep(90.0, 25.0, left), x = u / 26.0, i = floor(x), f = x - i, r1 = bqh(vec2(i, 3.0)), r2 = bqh(vec2(i, 11.0)), hang = A * (4.0 * f * (1.0 - f) * (9.0 + 26.0 * r1) + 30.0 * r2 * r2 * exp(-81.0 * (f - 0.35 - 0.3 * r1) * (f - 0.35 - 0.3 * r1)));
        float q = (vBurn.y + hang) / 34.0, e = abs(fract(q) - 0.5) * 34.0, k = max(0.9, 0.9 * hw);
        if (floor(q) > 0.0 && e < k * (1.0 + 1.5 * A * r2) && bqh(vec2(i, floor(q) + 40.0)) > 0.25) { t = 30.0; lit = 1.0; off = 1.0; }
      }
    }
  }
  #ifdef HOUSE
  if (uRedNight > 0.5 && t < 29.0 && vUV.x < 1.5) { vec4 c = texture(uAtlas, vUV); float q, r; spriteTone(c.rgb / max(c.a, 0.01), q, r); if (r > 0.7) t = 31.0; }                                       // красное, что ночью печатается тоном (render.js uRedNight): буква им — светится
  #endif
  return mcode(o0.r, ${ID}, id, (128.0 + t + 32.0 * lit + 64.0 * off) / 255.0);
}
`;
const NE = `
bool neIs(vec4 s) { return int(s.g * 255.0 + 0.5) == ${12 + ID}; }
int neA(vec4 s) { return int(s.a * 255.0 + 0.5) - 128; }
bool neRed(vec4 s) { return neIs(s) && (neA(s) & 31) == 31; }
int neT(vec4 s) { int t = neA(s) & 31; return t == 31 ? 9 : t; }                                                         // тон краски; 31 — красная, её тон — девять
bool neWord(vec4 v) { int c = int(v.g * 255.0 + 0.5); return v.b > 0.002 && (c == 102 || c < 2) || neRed(v); }              // краска надписи: кость, чёрная, красная
float neZ(vec4 q) { return exp2((q.g * 255.0 + q.b) / 255.0 * 14.0); }                                                    // даль того, что светит в клетке
`;
// трубки: где они и что с ними. r — горит (0 — стекло), g — что: 0,25 — трубка, 0,5 — закрашенная перемычка, 1 — буква; b — место на отрезке 0…1, a — вес: 1 — очерк, 0,6 — ребро и окно, 0,55 — рисунок
const LINE = `
${NE}
uniform vec4 uNeOn;                                    // ток (1 — есть; огонь подходит — пропадает отрезок за отрезком); сколько зажглось в сумерки; сколько погасло к утру
const float SECT = 26.0;                               // отрезок — под два метра, как режут на самом деле
uniform vec4 uNeHush;                                  // вывеска, что по осмотру не горит (matter.js shutOf): середина (x, z), радиус и сколько её отрезков уже погасло — к чтению погасли все
float hushed(vec3 mid, float q) { return distance(mid.xz, uNeHush.xy) < uNeHush.z ? step(uNeHush.w, q + 0.002) : 1.0; }
float onAt(vec3 cell, vec3 mid, float z) {
  float h = h13(cell), h2 = fract(h * 57.31), h3 = fract(h * 13.77), q = fract(h * 91.7);
  return hushed(mid, fract(h * 31.7)) * mix(step(0.2, h) * mix(0.72, 1.0, h3), 0.85, smoothstep(800.0, 1400.0, z)) * smoothstep(0.0, 0.08, uNeOn.x * 1.08 - fract(h * 31.3)) * smoothstep(54.0 + 26.0 * h2, 82.0 + 28.0 * h2, distance(mid, uEyeW - vec3(0.0, 6.0, 0.0))) * step(uNeOn.z, h2 + 0.001) * smoothstep(0.0, 0.08, uNeOn.y * 1.08 - q) * smoothstep(0.0, 0.3, uShow * 1.3 - q);
}
bool apart(int a, int b) { return float(abs(a - b)) > 2.4 + 0.24 * float(max(a, b)); }                                       // разные ли краски: в тёмном глаз видит и малую разницу
bool like(ivec2 q, float b, int t) { vec4 v = texelFetch(uScene, inFrame(q), 0); return neIs(v) && abs(v.b - b) < 0.002 && !apart(neT(v), t); }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); vec4 s = texelFetch(uScene, p, 0); o = vec4(0.0); int c = int(s.g * 255.0 + 0.5); bool red = neRed(s), dim = c < 2 && s.b > 0.002 || red; if (c != ${12 + ID} && !(c == 102 && s.b > 0.002) && !dim) return;           // dim — буква тёмная или красная: ночью она в кадре простым тоном
  float d = depthAt(p); if (d >= 1.0) return; float z = linZ(d), px = z * uTan.y * 2.0 / uRes.y; vec3 P = rayOf(vec2(p) + 0.5) * z, w = uEyeW + P;
  if (c == 102 || dim) {                                                                                                  // буква на вещи: кость сплошной краской; крупное белое — просто побелено. Тёмная лежит на самой стене: человек перед вывеской буквой не станет
    float R = clamp(7.0 / px, 3.0, 16.0); int m = 0, k = 0, dead = 0;
    for (int i = 0; i < 8; i++) { float a = float(i) * 0.7853982; ivec2 q = inFrame(p + ivec2(round(vec2(cos(a), sin(a)) * R))); vec4 v = texelFetch(uScene, q, 0); if (red ? neRed(v) : dim ? !neIs(v) : int(v.g * 255.0 + 0.5) == 102) k++; else if (neIs(v) && abs(linZ(depthAt(q)) - z) < (dim ? 2.0 + 0.004 * z : 14.0)) { m++; if (neA(v) >= 64 || neT(v) > 28) dead++; } }
    if (m >= (dim ? 3 : 2) && k <= 5) { o = vec4(dead * 2 > m ? 0.0 : onAt(floor(w / 23.0), w, 9e3), 1.0, dim ? 1.0 : 0.0, 1.0); return; }
    if (!red) return;                                                                                                     // красное во всю стену — не буква: краска как краска
  }
  int A = neA(s), t = neT(s); if (t > 28) return;
  float tol = 0.055 * (1.0 - d) + 2e-7, big = max(4.0, z * 0.025), k = 0.0; bvec2 ax = bvec2(false); vec2 g = vec2(0.0);
  const ivec2 N[4] = ivec2[4](ivec2(-1, 0), ivec2(1, 0), ivec2(0, -1), ivec2(0, 1));
  for (int i = 0; i < 4; i++) { float dn = depthAt(p + N[i]), dp = depthAt(p - N[i]); bool e = dn - (2.0 * d - dp) > tol && dn - d > tol && depthAt(p + N[i] * 2) - d > tol && (dn >= 1.0 || linZ(dn) - z > big);
    if (e && (i & 1) == 1) { float f = depthAt(p - N[i] * 4); if (f - d > 4.0 * tol && (f >= 1.0 || linZ(f) - z > big)) e = false; }                  // спица, стойка — одной трубкой, а не двумя
    if (e) { k = 1.0; g += vec2(N[i]); if (i < 2) ax.x = true; else ax.y = true; } }
  // ребро, окно, рисунок: обводится то, что по обе стороны шире самой трубки, — рябь, решётка и тонкий откос остаются темнотой
  if (k < 0.5 && z < 2400.0) for (int i = 1; i < 4; i += 2) { vec4 m = texelFetch(uScene, inFrame(p + N[i]), 0); if (!neIs(m) || abs(depthAt(p + N[i]) - d) > 4.0 * tol) continue;
    int u = neT(m), W = i > 1 || abs(u - t) * 2 > max(u, t) ? 2 : 3;                                                              // чёрная фигура на поле — и тонкая: ноги коня, рука с поводом
    bool face = abs(m.b - s.b) > 0.002, draw = apart(u, t); if (!face && !draw) continue;
    if (!like(p - N[i] * W, s.b, t) || like(p + N[i] * (W + 1), s.b, t)) continue;
    bool run = false; for (int j = -1; j < 2 && !run; j += 2) for (int c = -1; c < 2 && !run; c++) { ivec2 q = p + N[4 - i] * 3 * j + N[i] * c; run = like(q, s.b, t) && !like(q + N[i], s.b, t); } if (!run) continue;            // короче трёх точек — не линия
    if (!face) { int R = int(clamp(8.0 / px, 3.0, 12.0)); bool word = false; for (int j = 0; j < 4 && !word; j++) { vec4 v = texelFetch(uScene, inFrame(p + N[j] * R), 0); word = neWord(v); } if (word) continue; }   // под буквами рисунок не обводится: надпись должна читаться
    k = max(k, face ? 0.6 : 0.55); if (i < 2) ax.x = true; else ax.y = true; }
  if (k < 0.1) return;
  // вдоль чего идёт: на экране — поперёк скачка, в мире — по оси, что меняется быстрее; по ней и режем на отрезки
  ivec2 q = ax.x && !ax.y ? ivec2(0, 2) : ax.y && !ax.x ? ivec2(2, 0) : ivec2(-sign(g.y), sign(g.x)) * 2; if (q == ivec2(0)) q = ivec2(0, 2);
  float za = linZ(depthAt(p + q)), zb = linZ(depthAt(p - q)); vec3 T = abs(abs(za - z) < abs(zb - z) ? rayOf(vec2(p + q) + 0.5) * za - P : P - rayOf(vec2(p - q) + 0.5) * zb);
  int a = T.y > max(T.x, T.z) ? 1 : T.x > T.z ? 0 : 2; float v = w[a] / SECT + 0.37, i0 = floor(v), f = v - i0; vec3 cell = floor(w / 41.0 + 0.21), mid = w; cell[a] = i0; mid[a] = (i0 + 0.13) * SECT;
  float gap = max(1.3, 0.9 * px) / SECT; bool cut = z < 900.0 && (f < gap || f > 1.0 - gap);
  o = vec4(cut ? 0.0 : onAt(cell + float(a) * 19.0 + 3.1, mid, z) * (A >= 64 ? 0.0 : 1.0), cut ? 0.5 : 0.25, f, k);
}
`;
// толщина трубки в точках кадра: издали она толще, чем на самом деле, — иначе не видно; вблизи — стекло в палец. uNeR — докуда её ищут
const RAD = `uniform float uNeR;
float neR(float a, float z) { float r = mix(0.42, 1.3, smoothstep(40.0, 240.0, z)) * (a > 0.8 ? 1.0 : a > 0.5 ? 0.56 : 0.45) / (z * 2.0 * uTan.y / uRes.y); return clamp(r, a > 0.8 ? 1.15 : a > 0.5 ? 0.9 : 0.8, uNeR - 0.4); }
`;
// есть ли трубка рядом с клеткой: где нет — там её и не ищут
const ANY = `
uniform sampler2D uNeSrc; uniform float uNeR;
void main() { ivec2 q = ivec2(gl_FragCoord.xy), m = textureSize(uNeSrc, 0) - 1; int R = uNeR > 4.0 ? 2 : 1; float a = 0.0; for (int y = -R; y <= R; y++) for (int x = -R; x <= R; x++) a = max(a, texelFetch(uNeSrc, clamp(q + ivec2(x, y), ivec2(0), m), 0).a); o = vec4(a); }
`;
// где ближняя трубка: сперва по строке, потом по столбцу — выходит ближняя по кругу, а чтений вдвое-вчетверо меньше
const HOR = `
uniform sampler2D uNeLine, uNeAny; uniform float uNeR;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); int R = int(uNeR), b = 99; o = vec4(0.0); if (texelFetch(uNeAny, p / 4, 0).r < 0.1) return;
  for (int k = 0; k <= R; k++) { if (texelFetch(uNeLine, inFrame(p + ivec2(k, 0)), 0).g > 0.1) { b = k; break; } if (texelFetch(uNeLine, inFrame(p - ivec2(k, 0)), 0).g > 0.1) { b = -k; break; } }
  if (b < 99) o = vec4(float(b + 128) / 255.0, 1.0, 0.0, 1.0);
}
`;
const VER = `
uniform sampler2D uNeHor, uNeAny; uniform float uNeR;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); int R = int(uNeR); float z = -1.0, best = 1e9; ivec2 off = ivec2(0); o = vec4(0.0); if (texelFetch(uNeAny, p / 4, 0).r < 0.1) return;
  for (int k = -R; k <= R; k++) { vec4 h = texelFetch(uNeHor, inFrame(p + ivec2(0, k)), 0); if (h.g < 0.5) continue; ivec2 m = ivec2(int(h.r * 255.0 + 0.5) - 128, k); float d = dot(vec2(m), vec2(m)); if (d >= best) continue;
    if (z < 0.0) z = linZ(depthAt(p)); if (z < linZ(depthAt(p + m)) * 0.96 - 2.0) continue; best = d; off = m; }                // кто стоит перед трубкой, того она не закрывает
  if (best < 1e8) o = vec4((vec2(off) + 128.0) / 255.0, 1.0, 1.0);
}
`;
// четверть кадра: сколько света в клетке и докуда до него; a — есть ли трубка (1 — близкая: видны держатели)
const SRC = `
uniform sampler2D uNeLine;
${RAD}
void main() {
  ivec2 b = ivec2(gl_FragCoord.xy) * 4; float sum = 0.0, zn = 1e9, any = 0.0;
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) { ivec2 p = inFrame(b + ivec2(x, y)); vec4 L = texelFetch(uNeLine, p, 0); if (L.g < 0.1) continue; float z = linZ(depthAt(p)); any = max(any, z < 420.0 ? 1.0 : 0.5); if (L.r > 0.02) { sum += L.r * (L.g > 0.9 ? 0.9 : neR(L.a, z) * (0.35 + 0.65 * L.a)); zn = min(zn, z); } }
  float v = clamp(log2(max(zn, 1.0)) / 14.0, 0.0, 1.0) * 255.0; o = vec4(min(sum * 0.15, 1.0), floor(v) / 255.0, fract(v), any);
}
`;
// мокрая земля: свет ложится полосой к ногам — шероховатый блик, сложенный по столбцу над точкой
const WET = `
${NE}
uniform sampler2D uNeSrc;
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy), p = inFrame(q * 4 + 2), sz = textureSize(uNeSrc, 0); float d = depthAt(p); o = vec4(0.0); if (d >= 1.0 || neIs(texelFetch(uScene, p, 0))) return;
  vec3 r = rayOf(vec2(p) + 0.5), P = r * linZ(d), V = -normalize(P); if (V.y <= 0.0) return; float sum = 0.0;
  for (int y = q.y + 1; y < sz.y; y++) {
    vec4 e = texelFetch(uNeSrc, ivec2(q.x, y), 0); if (e.r < 0.01) continue;
    vec3 Q = rayOf((vec2(q.x, y) + 0.5) * 4.0) * neZ(e), L = Q - P; float l2 = dot(L, L); if (dot(Q, Q) < dot(P, P)) continue;
    vec3 H = normalize(V + L * inversesqrt(l2)); float t = dot(H.xz, H.xz) / max(H.y * H.y, 1e-3); sum += e.r * exp(-t / 0.013) * min(dot(Q, Q) / l2, 3.0);
  }
  sum *= 0.06 + 0.34 * pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0); o = vec4(sum * sum / (sum + 0.35));
}
`;
const MIX = `
uniform sampler2D uA, uB, uC, uD;
void main() { ivec2 q = ivec2(gl_FragCoord.xy); o = vec4(texelFetch(uA, q, 0).r, texelFetch(uB, q, 0).r, texelFetch(uC, q, 0).r, texelFetch(uD, q, 0).r); }
`;
const PRINT = `
${NE}
${RAD}
uniform sampler2D uNeLine, uNeSrc, uNeMix, uNeNear; uniform vec3 uNeGas; uniform float uNeK;
uniform vec4 uNe;                                      // шаг кадра (+ 1), для которого числа даны (вещи в сцене нет — pre не зовут, и в программе лежат прежние: они уже не наши), темно ли (0 — день, 1 — ночь), полито ли, ближе чего ореол не ложится (кто стоит перед вывеской — чистый очерк)
uniform vec4 uNeT0, uNeT1, uNeT2, uNeD0, uNeD1, uNeD2;   // три ближние вещи: середина в мире (x, z), синус и косинус поворота; полуширина, полуглубина, рост, сила зарева
bool neLive() { return abs(uNe.x - 1.0 - uTick) < 0.5; }
float neN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h12(i), h12(i + vec2(1.0, 0.0)), f.x), mix(h12(i + vec2(0.0, 1.0)), h12(i + vec2(1.0, 1.0)), f.x), f.y); }
float neBox(vec2 w, vec4 T, vec4 D) { if (D.x <= 0.0) return 1e5; vec2 v = w - T.xy; v = vec2(v.x * T.w - v.y * T.z, v.x * T.z + v.y * T.w); return length(max(abs(v) - D.xy, 0.0)); }
// где луч (w, r) входит в вещь и где выходит: по её коробке с запасом; первое больше второго — мимо
vec2 neHit(vec2 w, vec2 r, vec4 T, vec4 D) {
  if (D.x <= 0.0) return vec2(1.0, 0.0); vec2 v = w - T.xy, q = vec2(r.x * T.w - r.y * T.z, r.x * T.z + r.y * T.w), h = D.xy * 1.15 + 10.0; v = vec2(v.x * T.w - v.y * T.z, v.x * T.z + v.y * T.w); q += vec2(abs(q.x) < 1e-4 ? 1e-4 : 0.0, abs(q.y) < 1e-4 ? 1e-4 : 0.0);
  vec2 a = (-h - v) / q, b = (h - v) / q, lo = min(a, b), hi = max(a, b); return vec2(max(max(lo.x, lo.y), 0.0), min(hi.x, hi.y));
}
float neNear(vec2 w) { return min(neBox(w, uNeT0, uNeD0), min(neBox(w, uNeT1, uNeD1), neBox(w, uNeT2, uNeD2))); }
// земля на пятнадцати единицах вокруг: наклон (по треугольникам сетки край лужи шёл бы пилой) и сколько её в точке кадра — вправо (dx) и вверх (dy)
float neUp(ivec2 p, vec3 P, float z, out vec2 dx, out vec2 dy) {
  float px = z * 2.0 * uTan.y / uRes.y; int a = int(clamp(15.0 / px, 2.0, 60.0)), b = int(clamp(15.0 * -P.y / max(z * px, 1.0), 1.0, 40.0)); ivec2 A = ivec2(a, 0), B = ivec2(0, b); dx = uCamRot[0].xz * px; dy = normalize(P.xz) * px;
  vec3 l = rayOf(vec2(p - A) + 0.5) * linZ(depthAt(p - A)), r = rayOf(vec2(p + A) + 0.5) * linZ(depthAt(p + A)), u = rayOf(vec2(p - B) + 0.5) * linZ(depthAt(p - B)), v = rayOf(vec2(p + B) + 0.5) * linZ(depthAt(p + B));
  if (abs(distance(l, P) - distance(r, P)) > 0.6 * distance(l, r) || distance(u, v) > 140.0) return 0.985; dx = (r - l).xz / float(2 * a); dy = (v - u).xz / float(2 * b); return abs(normalize(cross(r - l, v - u)).y);
}
float neWetN(vec2 w) { return 0.50 * neN(w / 71.0) + 0.32 * neN(w / 27.0 + 11.0) + 0.18 * neN(w / 10.0 + 5.0); }
// зарево вещи над горизонтом: видно за тысячу единиц, вблизи его нет — там ореол
float neDome(vec3 dir, vec4 T, vec4 D) { if (D.w <= 0.0) return 0.0; vec2 v = T.xy - uEyeW.xz; float l = max(length(v), 40.0), c = dot(normalize(dir.xz), v / l), W = (D.x + 0.3 * D.z + 70.0 + 0.05 * l) / l, H = (0.5 * D.z + 50.0 + 0.05 * l) / l; return D.w * exp(-2.0 * (1.0 - c) / (W * W)) * exp(-max(dir.y, 0.0) / H); }
// сама трубка: отдаёт, сколько закрыла, и краску ночью (c) и днём (q)
float neTube(ivec2 p, out vec3 c, out vec3 q) {
  c = q = NIGHT; vec4 H = texelFetch(uNeNear, p, 0); if (H.b < 0.5) return 0.0;
  vec2 off = floor(H.rg * 255.0 + 0.5) - 128.0; ivec2 m = inFrame(p + ivec2(off)); vec4 T = texelFetch(uNeLine, m, 0); float zq = linZ(depthAt(m)), len = length(off), on = smoothstep(0.03, 0.35, T.r);
  if (T.g > 0.9) { if (len > 0.1 || (T.b > 0.5 && uNe.y < 0.5)) return 0.0; bool rim = false;                                     // тёмная буква днём — своей краской
    const ivec2 N[4] = ivec2[4](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1)); for (int i = 0; i < 4; i++) if (texelFetch(uNeLine, inFrame(p + N[i]), 0).g < 0.9) rim = true; c = mix(ASH * 0.5, rim ? mix(uNeGas, BONE, 0.4) : BONE, T.r); q = BONE * 0.92; return 1.0; }
  float rad = neR(T.a, zq), px = zq * 2.0 * uTan.y / uRes.y, a = abs(T.b - 0.5) * 26.0, t = len / rad; bool thick = rad > 1.4, near = rad > 2.4;                // a — сколько единиц от середины отрезка
  if (T.g > 0.4) { if (!thick) { c = NIGHT; q = NIGHT; return clamp(0.5 + rad - len, 0.0, 1.0); } if (t > 0.45) return 0.0; c = ASH * 0.42; q = NIGHT; return 1.0; }      // между отрезками стекло закрашено чёрным, по нему — провод
  if (thick && abs(a - 6.5) * 2.0 < max(1.1 * px, 0.7) && (on < 0.5 || len > rad)) { float r = rad + (near ? 0.45 * rad + 1.0 : 1.3); if (len < r + 0.5) { bool e = near && on < 0.5 && (len > r - 0.7 || t < 0.5); c = e ? NIGHT : ASH * 0.62; q = e ? NIGHT : ASH * 0.55; return clamp(0.5 + r - len, 0.0, 1.0); } }   // держатель — поперёк: у горящей виден только по бокам
  float cov = clamp(0.5 + rad - len, 0.0, 1.0); if (cov <= 0.0) return 0.0;
  float up = dot(-off, vec2(-0.5, 0.86)) / rad;                                                                                                     // где на стекле блик: сверху слева
  if (near && a > 10.4) { c = t > 0.7 ? ASH * 0.62 : ASH * 0.3; q = t > 0.7 ? NIGHT : ASH * 0.5; return cov; }                                         // конец отрезка: стекло закрашено, в нём — электрод
  vec3 glass = near ? (up > 0.34 && up < 0.62 ? BONE * 0.8 : t > 0.72 ? ASH * 0.8 : ASH * 0.2) : thick ? (t > 0.62 ? ASH * 0.72 : ASH * 0.24) : ASH * 0.34, lit = t < 0.6 ? mix(uNeGas, BONE, T.a > 0.8 ? 0.78 : 0.6) : uNeGas;
  c = mix(glass, lit, on); q = near ? (up > 0.3 && up < 0.66 ? BONE : t > 0.72 ? ASH * 0.4 : ASH * 1.12) : thick ? (t > 0.62 ? (up > 0.0 ? BONE * 0.98 : ASH * 0.42) : ASH * 0.9) : ASH * 1.1; return cov;
}
vec3 neonPrint(ivec2 p, vec4 s, float d, float z, vec3 w, float e) {
  if (!neLive()) return NIGHT;
  int A = neA(s), t = neT(s); float paint = t > 28 ? 0.12 : float(t) / 28.0, lit = float((A >> 5) & 1), th = nz(p), fw = z * 2.0 * uTan.y / uRes.y; vec4 M = texture(uNeMix, gl_FragCoord.xy / uRes) * uNeK;
  // листы жести: шов — в точку, вблизи; издали их нет
  vec3 n = fw < 0.8 || uNe.y < 1.0 ? normalAt(p, d) : vec3(0.0); float u = abs(n.x) > abs(n.z) ? w.z : w.x; vec2 g = abs(n.y) > 0.7 ? w.xz / vec2(52.0) : vec2(u / 52.0, w.y / 39.0); bool seam = fw < 0.8 && t < 29 && paint > 0.2 && any(lessThan((0.5 - abs(fract(g) - 0.5)) * vec2(52.0, 39.0), vec2(0.55 * fw)));
  float h = (M.r * 1.5 + M.g * 1.1 + M.b * 0.9) * (0.2 + 1.1 * paint); vec3 col = h > th ? mix(NIGHT, uNeGas, h > 1.0 + th ? 0.8 : 0.5) : NIGHT;                 // стена у трубки освещена: видно, чем она крашена
  float k = (paint < 0.2 ? 0.0 : paint < 0.5 ? 1.0 : 2.0) - (1.0 - lit); vec3 day = k > 1.5 ? ASH : k > 0.5 ? mix(MIST, ASH, 0.35) : k > -0.5 ? MIST * 0.8 : NIGHT;   // день: жесть — три плоских тона, без точки и штриха
  if (k > 1.5 && fract((u + 0.7 * w.y) / 230.0) < 0.13) day = mix(ASH, BONE, 0.4);                                          // блик на листе — косой полосой
  if (col == NIGHT && t < 29 && paint * 0.2 * smoothstep(150.0, 40.0, z) > nz(p + ivec2(5, 23))) col = ASH * 0.36;                 // у самой стены видна и её краска — пеплом
  if (seam) { day = mix(day, NIGHT, 0.45); if (col == NIGHT) col = ASH * 0.3 * smoothstep(0.8, 0.3, fw) + NIGHT; }
  if (t == 29) { int f = A >> 5; col = day = f == 3 ? mix(NIGHT, CANDLE, 0.78) : f == 2 ? mix(NIGHT, CINN, 0.72) : f == 1 ? mix(NIGHT, CINN, 0.36) : NIGHT; }     // калёная жесть — сплошь, ступенями: тепло не растрируется
  if (t == 30) { col = mix(NIGHT, BONE, 0.62); day = mix(ASH, BONE, 0.5); }
  vec3 c, q; float cov = neTube(p, c, q); return mix(mix(day, q, cov), mix(col, c, cov), uNe.y);
}
`;
const OVER = `
vec4 neonOver(ivec2 p, vec4 s, float d, float z) {
  if (!neLive() || (warmInk(s) && d < 1.0)) return vec4(0.0);
  vec3 c, q, ray = rayOf(vec2(p) + 0.5), dir = normalize(ray); if (neTube(p, c, q) > 0.5) return vec4(mix(q, c, uNe.y), 1.0);
  if (uNe.y < 0.02) return vec4(0.0); vec4 M = texture(uNeMix, gl_FragCoord.xy / uRes); M.rgb *= uNeK; float halo = M.r * 1.5 + M.g * 1.3 + M.b * 1.1;
  if (d >= 1.0) {
    halo += neDome(dir, uNeT0, uNeD0) + neDome(dir, uNeT1, uNeD1) + neDome(dir, uNeT2, uNeD2); if (halo < 0.004 || skyInk(p, dir) > 0) return vec4(0.0);
    return vec4(mix(NIGHT, uNeGas, halo > 0.75 ? 0.62 : 0.46), min(halo, 0.92) * uNe.y);
  }
  if (z < uNe.w) halo = 0.0;
  vec3 w = uEyeW + ray * z; float far = neNear(w.xz);
  float road = s.b < 0.0015 ? smoothstep(mix(0.52, 0.17, uNightK), mix(0.62, 0.25, uNightK), s.r) : 0.0; if (road > 0.5) return vec4(mix(NIGHT, uNeGas, 0.5), min(halo * 0.25, 0.25) * uNe.y);      // полотно дороги (render.js, Г7) не мокнет: по нему идут
  if (dir.y < 0.0 && uNe.z > 0.01 && far < 360.0 && s.b < 0.0015) {                                                            // мокнет земля; у форм — людей, деревьев, машин — свой номер грани, их вода не трогает
    vec3 n = normalAt(p, d);
    if (n.y > 0.86) {
      // лужи стоят на мире: у стены мокро почти всё, дальше — пятнами, за 250 — сухо; на склоне вода не держится
      vec2 dx, dy; float th = mix(0.32, 0.80, smoothstep(30.0, 300.0, far + 80.0 * (neN(w.xz / 113.0 + 3.0) - 0.5))) + 4.0 * max(0.0, 1.0 - neUp(p, ray * z, z, dx, dy) - 0.012) + (1.0 - uNe.z) * 0.5, wet = neWetN(w.xz) - th;
      float W = M.a * uNe.y, tz = nz(p + ivec2(9, 40));
      if (wet > 0.0) {
        float F = 0.45 + 0.55 * pow(1.0 - clamp(-dir.y, 0.0, 1.0), 4.0); vec3 R = vec3(dir.x, -dir.y, dir.z), hit = vec3(-1.0), col = NIGHT; R.xz += vec2(sin(w.x * 0.61 + 1.7 * sin(w.z * 0.23)), sin(w.z * 0.53 + 1.9 * sin(w.x * 0.19))) * 0.0035;
        // зеркало: луч от воды идёт вверх по экрану; трубку ищем только там, где он проходит сквозь вещь (коробки её хватает), — на своей дали
        vec3 e0 = (ray * z) * uCamRot, e1 = R * uCamRot; vec2 a = vec2(p) + 0.5, b = (e1.xy / (max(e1.z, 0.02) * uTan) * 0.5 + 0.5) * uRes, at = b; float cnt = clamp(floor(abs(b.y - a.y) / 4.0), 2.0, 130.0), top = 0.0; vec2 T = vec2(1e9, -1.0); bool body = false;
        for (int i = 0; i < 3; i++) { vec4 D = i == 0 ? uNeD0 : i == 1 ? uNeD1 : uNeD2; vec2 t = neHit(w.xz, R.xz, i == 0 ? uNeT0 : i == 1 ? uNeT1 : uNeT2, D); if (t.x < t.y) { if (t.x < T.x) top = D.z; T = vec2(min(T.x, t.x), max(T.y, t.y)); } }                 // вещи-близнецы стоят вплотную: от входа в первую до выхода из последней
        if (T.y > 0.0 && e1.z > 0.02) {
          float i0 = max(floor((1.0 - e0.z / (e0.z + e1.z * T.x)) * cnt) - 4.0, 0.0), i1 = min(ceil((1.0 - e0.z / (e0.z + e1.z * T.y)) * cnt) + 4.0, cnt);
          for (float i = i0; i < i1; i += 1.0) { vec2 v = mix(a, b, (i + 0.5) / cnt); if (v.y >= uRes.y || v.x < 0.0 || v.x >= uRes.x) break; if (texelFetch(uNeSrc, ivec2(v) / 4, 0).a < 0.1) continue;
            for (float j = 0.125; j < 1.0; j += 0.25) { float kj = (i + j) / cnt, zr = e0.z / max(1.0 - kj, 1e-4); ivec2 u = inFrame(ivec2(mix(a, b, kj))); float zm = linZ(depthAt(u)); if (abs(zr - zm) > zr * 0.2 / (cnt * max(1.0 - kj, 0.01)) + 0.4 + zm * 0.003) continue;
              vec4 L = texelFetch(uNeLine, u, 0); if (L.r < 0.05) L = texelFetch(uNeLine, inFrame(u + ivec2(1, 0)), 0); if (L.r > 0.05) { hit = mix(NIGHT, mix(uNeGas, BONE, 0.45), 0.35 + 0.65 * L.r); break; } }
            if (hit.x >= 0.0) break; }
          vec3 f = e0 + e1 * (T.x + 10.0); body = R.y * T.x < top; if (body) at = (f.xy / (f.z * uTan) * 0.5 + 0.5) * uRes;
        }
        if (hit.x >= 0.0) col = mix(NIGHT, hit, F);
        else { vec4 G = all(lessThan(at, uRes)) && all(greaterThan(at, vec2(0.0))) ? texture(uNeMix, at / uRes) * uNeK : vec4(0.0); float g = max(F * (G.r * 1.5 + G.g * 1.2 + G.b * 0.9) * (body ? 0.55 : 1.0), W * 0.5); if (g > tz) col = mix(NIGHT, uNeGas, g > 0.8 + tz ? 0.62 : 0.46); }   // в луже — и ореол, и освещённая стена
        if (wet < 0.06) { if (neWetN(w.xz + dx) < th || neWetN(w.xz - dx) < th || neWetN(w.xz + dy) < th || neWetN(w.xz - dy) < th) col = max(col, mix(ASH, uNeGas, 0.6) * 0.75); }   // край лужи — нитка в точку
        return vec4(col, uNe.y);
      }
      float g = W * smoothstep(-0.22, 0.0, wet); return vec4(mix(NIGHT, uNeGas, g > 1.0 ? 0.75 : 0.5), min(max(g, halo * 0.5), 0.9));
    }
  }
  return vec4(mix(NIGHT, uNeGas, 0.5), min(halo * 0.6, 0.6) * uNe.y * (s.b < 0.0015 ? 1.0 : 0.5));
}
`;
const GASES = [[240, 186, 160], [172, 206, 190], [235, 70, 38], [168, 186, 228], [124, 104, 220]].map(c => c.map(v => v / 255));   // по сторонам: юг, север, восток, запад, равнина (uSide)
const BRIGHT = [1.15, 1.5, 1, 1.25, 1.7], DOME = [0.55, 0.6, 0.45, 0.65, 0.8];                                                             // ореол и зарево газа: тусклому — больше, красному — меньше, иначе выходит пожар
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
// сутки вывески: темно ли — от заката к сумеркам; сколько зажглось; сколько погасло к утру; полито ли
export function hourOf(p) {
  const dark = p < 0.5 ? smooth(0.398, 0.47, p) : 1 - smooth(0.968, 1.0, p), dusk = p < 0.5 ? clamp((p - 0.421) / 0.042, 0, 1) : 1, dawn = p > 0.9 ? clamp((p - 0.955) / 0.04, 0, 1) : p < 0.42 ? 1 : 0;
  return { dark: p < 0.02 ? 0 : dark, dusk, dawn, wet: p < 0.4 ? 1 - 0.85 * smooth(0.0, 0.26, p) : smooth(0.4, 0.43, p) };
}
let S = null;
// три ближние вещи: где стоят и сколько над ними зарева
// «ни один не горит»: за шестьдесят единиц до того, как откроется осмотр, вывеска гаснет вся, отрезок за отрезком
function hushOf(A) { const q = A.find(q => q.shut); return q ? [q.x, q.z, Math.hypot(q.w, q.d) * 1.25 + 40, 1.01 * clamp((q.shut + q.d + 70 - q.D) / 60, 0, 1)] : [0, 0, 0, 0]; }
function things(R, F) {
  const W = F.world || [0, 0], L = [];
  for (const q of R.solids) if (q.on && q.n && q.matter === ID && !q.memory && q.at) { const [x, z, r] = q.at, D = Math.hypot(x - F.eye[0], z - F.eye[2]), s = SIZE[q.name] || [100, 60, 240]; L.push({ grand: !!q.grand,  x: x + W[0], z: z + W[1], s: Math.sin(r), c: Math.cos(r), D, w: s[0], d: s[1], h: s[2], shut: q.shut || 0, fire: F.front === undefined ? -1e9 : F.front - warpedDist(x + W[0], z + W[1]), k: smooth(350, 1000, D) * (1 - smooth(1500, 2300, D)) }); }
  return L.sort((a, b) => a.D - b.D);
}
// где в кадре неоновые вещи: полоса кадра по их углам, с запасом; ничего не видно — null
function frameOf(L, F, w, h) {
  let x0 = 1e9, x1 = -1e9; const W = F.world || [0, 0];
  for (const q of L) { let fore = false, rear = false, X0 = 1e9, X1 = -1e9; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const u = a * (q.w * 1.25 + 14), v = b * (q.d * 1.25 + 14), x = q.x - W[0] + u * q.c + v * q.s - F.eye[0], z = q.z - W[1] - u * q.s + v * q.c - F.eye[2], f = x * F.fwd[0] + z * F.fwd[2], r = x * F.right[0] + z * F.right[2];
    for (const y of [-160, q.h + 160]) { const g = f + y * F.fwd[1]; if (g < 30) { rear = true; continue; } fore = true; const X = (r / g / F.tanX * 0.5 + 0.5) * w; X0 = Math.min(X0, X); X1 = Math.max(X1, X); }   // смотришь вверх — верх вещи ближе к середине кадра, чем низ
  } if (fore && rear && q.D < 800) return [0, 0, w, h]; if (fore) { x0 = Math.min(x0, X0); x1 = Math.max(x1, X1); } }                      // вся за спиной — считать нечего
  x0 = Math.max(0, Math.floor(x0) - 14); x1 = Math.min(w, Math.ceil(x1) + 14); return x1 > x0 ? [x0, 0, x1 - x0, h] : null;
}
// сколько от глаза до стен вещи
const wallTo = (q, x, z) => { const a = x - q.x, b = z - q.z; return Math.hypot(Math.max(0, Math.abs(a * q.c - b * q.s) - q.w), Math.max(0, Math.abs(a * q.s + b * q.c) - q.d)); };
function pre(K, F) {
  const A = things(K.R, F), L = A.slice(0, 3), q = F.now || {}, W = F.world || [0, 0], t = (F.tick || 0) / 60, first = !S, gl = K.gl; if (!L.length) return { nums: { uNe: [-1, 0, 0, 0] } };
  if (first) S = { t, gas: null }; const dt = first ? 0 : clamp(t - S.t, 0, 0.1), g = GASES[q.side || 0]; S.t = t; S.gas = S.gas ? S.gas.map((v, i) => v + clamp(g[i] - v, -dt / 2, dt / 2)) : [...g];
  const H = hourOf(q.phase ?? (F.night ? 0.75 : 0.25)), w = K.R.w, h = K.R.h, m = [Math.ceil(w / 4), Math.ceil(h / 4)], B = n => K.buf('ne' + n, ...m), full = n => K.buf('ne' + n, w, h, { linear: false }), ln = full('Line'), hor = full('Hor'), ver = full('Near'), src = B('Src'), any = B('Any'), mix = B('Mix');
  const wall = L.reduce((a, q) => Math.min(a, wallTo(q, F.eye[0] + W[0], F.eye[2] + W[1])), 1e9), R = { uNeR: wall < 170 ? 8 : 3 }, box = frameOf(A.filter(q => q.D < 3900 || q.grand), F, w, h);
  const power = A.reduce((a, q) => (q.D < 2200 ? Math.min(a, 1 - smooth(-430, -190, q.fire)) : a), 1);                      // огонь перебил линию у первой же вещи — гаснут все, и раньше, чем он до неё дошёл
  const wipe = b => { gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }; gl.disable(gl.SCISSOR_TEST); for (const b of [ln, ver]) wipe(b);
  if (box) {
    gl.enable(gl.SCISSOR_TEST); gl.scissor(...box); K.run('neLine', ln, F, {}, { uNeOn: [power, H.dusk, H.dawn, 0], uNeHush: hushOf(A) }); gl.disable(gl.SCISSOR_TEST);
    K.run('neSrc', src, F, { uNeLine: ln }, R); K.run('neAny', any, F, { uNeSrc: src }, R); wipe(hor); gl.enable(gl.SCISSOR_TEST); K.run('neHor', hor, F, { uNeLine: ln, uNeAny: any }, R); K.run('neVer', ver, F, { uNeHor: hor, uNeAny: any }, R); gl.disable(gl.SCISSOR_TEST);
  } else wipe(src);
  if (box && H.dark > 0) {
    const a = B('A'), b = B('B'), c = B('C'), e = B('E'), wet = B('W'), blur = (from, to, r) => { K.run('neBlur', e, F, { uFrom: from }, { uStep: [r / m[0], 0] }); K.run('neBlur', to, F, { uFrom: e }, { uStep: [0, r / m[1]] }); };
    blur(src, a, 1); blur(a, b, 2.6); blur(b, c, 6); K.run('neWet', e, F, { uNeSrc: src }); K.run('neBlur', wet, F, { uFrom: e }, { uStep: [0.7 / m[0], 0] }); K.run('neMix', mix, F, { uA: a, uB: b, uC: c, uD: wet });
  } else wipe(mix);
  const T = i => (L[i] ? [L[i].x, L[i].z, L[i].s, L[i].c] : [0, 0, 0, 1]), D = i => (L[i] ? [L[i].w, L[i].d, L[i].h, L[i].k * power * DOME[q.side || 0] * H.dark * H.dusk] : [0, 0, 0, 0]);
  return { pics: { uNeLine: ln, uNeSrc: src, uNeMix: mix, uNeNear: ver }, nums: { ...R, uNe: [(F.tick || 0) % 216000 + 1, H.dark, H.wet * (1 - smooth(-160, -20, L[0].fire)), 0.72 * wall], uNeGas: S.gas, uNeK: BRIGHT[q.side || 0], uNeT0: T(0), uNeT1: T(1), uNeT2: T(2), uNeD0: D(0), uNeD1: D(1), uNeD2: D(2) } };
}
export default { id: ID, name: 'neon', ink: INK, print: PRINT, over: OVER, passes: { neLine: LINE, neAny: ANY, neHor: HOR, neVer: VER, neSrc: SRC, neBlur: BLUR, neWet: WET, neMix: MIX }, pre, drop() { S = null; } };
