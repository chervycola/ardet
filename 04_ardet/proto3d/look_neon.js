// ═══════════════════════════════════════
// РИСОВКА КОЛЬЦА 8 · ТРУБКА — вещи нет, есть её вывеска: очерк — гнутое стекло с газом, тень — отражение в мокрой земле (улицу полили перед съёмкой, дождя не было).
//   Правило одно: подойди — погаснет. Газ светит только под проводами ЛЭП (Ричард Бокс, «Поле», 2004: 1301 лампа под линией горит без проводов), а тело уводит ток в землю:
//   вокруг странника — серое стекло с держателями, вся красота — поодаль. Ушёл в поле, где проводов нет, — темно, и над темнотой Млечный Путь.
//   Газ у стороны свой, по одному на кадр: юг — гелий, север — криптон, восток — неон, запад — ксенон, равнина — аргон. Каждый пятый отрезок мёртв навсегда.
//   Сплошное греет, точкой — светит, но не греет: ореол трубки — точками; огонь — сплошь и без ореола, его отсвет — только в мокром.
//   В кадре сцены: g — что это (C ниже); у земли r — насколько мокро (0,5 — кромка лужи), b — краска, a — доля дороги и свет; у вещи r — ступень дня и краска, b — грань, a — цела ли (огонь).
// ═══════════════════════════════════════
import { BLUR } from './look_kit.js';
// номера в канале g: земля, гарь, вода, катафот, постройка, форма, карточка, белое, что светит само, и стекло, что разогнулось в огне
const C = { LAND: 13, ASH: 14, WATER: 15, POST: 16, SOLID: 17, MODEL: 18, CARD: 19, WHITE: 20, SAG: 21 };
// поле линии: сколько единиц до ближнего провода. uWay — линия, какой её помнит рисовка (walkLine ниже): точки по порядку, по две в четвёрке, в осях сцены
const FIELD = `
uniform vec4 uWay[7]; uniform float uWayN;
vec2 wayAt(int i) { vec4 q = uWay[i >> 1]; return (i & 1) == 0 ? q.xy : q.zw; }
float wireD(vec2 p) {
  int n = int(uWayN + 0.5); if (n < 2) return 1e5; vec2 a = wayAt(0); float b = 1e10;
  for (int i = 1; i < 14; i++) { if (i >= n) break; vec2 q = wayAt(i), d = q - a, w = p - a; w -= d * clamp(dot(w, d) / max(dot(d, d), 1.0), 0.0, 1.0); b = min(b, dot(w, w)); a = q; }
  return sqrt(b);
}
`;
const INK = `
${FIELD}
vec4 lookInk(vec4 o0, vec3 n, float tone, float l, float sh, float code, float obj) {
  // производные — до ветвей
  vec2 w = vW.xz + uWorld, dx = dFdx(vW.xz), dy = dFdy(vW.xz); float rx = dFdx(ROAD), ry = dFdy(ROAD);
  vec2 al = normalize(vec2(-n.z, n.x) + 1e-5); float hang = 0.0, thick = 0.0, u = dot(w, al), hw = fwidth(vW.y);
  if (o0.a < 0.5 || (code > 0.5 && code < 0.9)) return o0;                                                              // пар и живое тепло — как были
  float lit = uSun > 0.03 ? step(0.5, sh) * step(0.05, dot(n, uSunDir)) : 1.0;
  if (obj < -1.5) {
    if (obj < -2.5) return vec4(1.0, ${C.WATER}.0 / 255.0, 0.0, 1.0);
    float near = wireD(vW.xz), m = 0.50 * bqn(w / 71.0) + 0.32 * bqn(w / 27.0 + 11.0) + 0.18 * bqn(w / 10.0 + 5.0);        // лужи стоят на мире: у дороги (линия идёт вдоль неё) мокро почти всё, дальше — пятнами; на склоне вода не держится
    float th = mix(mix(0.44, 0.64, smoothstep(60.0, 460.0, near)), 0.60, step(0.5, ROAD)) + 9.0 * max(0.0, 1.0 - n.y - 0.004), k = ${C.LAND}.0;
    if (uBurn > 0.5 && uFront > vBurn.x) return vec4(0.1, ${C.ASH}.0 / 255.0, clamp(tone, 0.0, 1.0), (130.0 + floor(clamp(ROAD, 0.0, 1.0) * 15.0 + 0.5) + 16.0 * lit) / 255.0);   // огонь высушил
    // катафот: точка на кромке полотна через равные шаги; вдали через шаг, чтобы не слились в черту
    float det = dx.x * dy.y - dx.y * dy.x; vec2 g = vec2(rx * dy.y - ry * dx.y, ry * dx.x - rx * dy.x) / (abs(det) > 1e-9 ? det : 1e-9); float gl = length(g);
    if (gl > 1e-4 && abs(ROAD - 0.5) < 0.49) {
      g /= gl; vec2 t = vec2(-g.y, g.x); bool ax = abs(t.x) > abs(t.y); float s = ax ? w.x : w.y, ts = ax ? t.x : t.y, fs = abs(ax ? dx.x : dx.y) + abs(ax ? dy.x : dy.y), L = 14.0 * exp2(max(0.0, ceil(log2(max(fs, 1e-4) * 6.0 / 14.0))));
      vec2 D = t * ((0.5 - fract(s / L)) * L / ts) - g * ((ROAD - 0.5) / gl), q = vec2(D.x * dy.y - D.y * dy.x, D.y * dx.x - D.x * dx.y) / (abs(det) > 1e-9 ? det : 1e-9);
      if (dot(q, q) < mix(0.8, 2.6, smoothstep(150.0, 40.0, distance(vW, uEyeB)))) k = ${C.POST}.0;
    }
    return vec4(clamp(0.5 + 2.5 * (m - th), 0.0, 1.0), k / 255.0, clamp(tone, 0.0, 1.0), (130.0 + floor(clamp(ROAD, 0.0, 1.0) * 15.0 + 0.5) + 16.0 * lit) / 255.0);
  }
  // вещь: краска — ступень 0…3, киноварь — 4; свет — ступень
  float paint = code > 0.9 ? 4.0 : code > 0.3 ? 3.0 : code > 0.1 ? 0.0 : tone < 0.2 ? 0.0 : tone < 0.45 ? 1.0 : tone < 0.75 ? 2.0 : 3.0, k = obj < 0.0 ? ${C.MODEL}.0 : ${C.SOLID}.0, id = o0.b;
  if (obj >= 0.0) { float a = atan(n.x, n.z) - atan(uPart.z, uPart.w); id = abs(n.y) > 0.75 ? 0.9 : (1.0 + mod(floor(a / 0.7853982 + 8.5), 8.0)) * 0.09; }      // у постройки номер грани — куда она смотрит
#ifdef FORM
  if (vAtt.w > 0.7) k = ${C.WHITE}.0;
#endif
  float on = uBurn > 0.5 ? smoothstep(20.0, 90.0, vBurn.x - uFront) : 1.0;
  // стекло гнули в пламени — в пламени оно и разгибается: обводка стен провисает между держателями и стекает; дом прогорел — так и застыла
  if (uBurn > 0.5 && obj >= 0.0 && BK > 0.0 && abs(n.y) < 0.5) {
    float A = smoothstep(0.0, 0.7, BK), x = u / 26.0, i = floor(x), f = x - i, r1 = bqh(vec2(i, 3.0)), r2 = bqh(vec2(i, 11.0)); hang = A * (4.0 * f * (1.0 - f) * (9.0 + 26.0 * r1) + 30.0 * r2 * r2 * exp(-pow((f - 0.35 - 0.3 * r1) * 9.0, 2.0)));
    float q = (vBurn.y + hang) / 34.0, e = abs(fract(q) - 0.5) * 34.0; thick = max(0.55, 0.8 * hw);
    if (floor(q) > 0.0 && e < thick * (1.0 + 1.5 * A * r2) && bqh(vec2(i, floor(q) + 40.0)) > 0.25) return vec4(e < thick * 0.6 ? 1.0 : 0.6, ${C.SAG}.0 / 255.0, max(id, 0.004), 1.0);
  }
  float along = abs(n.y) > 0.75 ? 0.0 : abs(n.z) > abs(n.x) ? 1.0 : 2.0;                                                 // вдоль какой оси мира идёт стена: по ней режем трубку на отрезки
  return vec4((paint * 2.0 + lit + 12.0 * along) / 40.0, k / 255.0, max(id, 0.004), 0.51 + 0.49 * on);
}
`;
const CARD = `
vec4 lookCard(vec4 o0, float tone, float l, float code) { return code > 0.5 && code < 0.9 ? o0 : vec4(clamp(tone, 0.0, 1.0), ${C.CARD}.0 / 255.0, 0.0, 1.0); }
`;
// трубки: где они и что с ними. r — горит (0 — стекло), g — что: 0,25 — трубка, 0,5 — закрашенная перемычка, 0,75 — железо под током; b — место на отрезке 0…1, a — вес (очерк, ребро)
const LINE = `
${FIELD}
uniform vec4 uIgn; uniform vec2 uAmp;                 // uIgn: зажигаются от дальних к ближним — откуда мерить (x, z мира), докуда дошло, за сколько единиц разгорается; uAmp: ток в линии, утро (доля погасших)
const float SECT = 26.0;                              // отрезок — под два метра, как режут на самом деле
float iron(vec3 q, int c) {                            // опора и провод — железо: по месту
  int n = int(uPoleN + 0.5);
  for (int i = 0; i < 6; i++) { if (i >= n) break; if (distance(q.xz, uPole[i].xz) < 25.0) return 1.0; if (i + 1 >= n) break;
    vec2 a = uPole[i].xz, d = uPole[i + 1].xz - a, w = q.xz - a; float t = clamp(dot(w, d) / max(dot(d, d), 1.0), 0.0, 1.0); if (length(w - d * t) < 26.0 && q.y > mix(uPole[i].y, uPole[i + 1].y, t) - 66.0) return 1.0; }
  int m = int(uWayN + 0.5); for (int i = 2; i < 12; i++) { if (i >= m - 2) break; if (distance(q.xz, wayAt(i)) < 25.0) return 1.0; }                      // прочие опоры линии — по памяти; по две точки с краёв — её продолжение
  return c == 102 && wireD(q.xz) < 26.0 ? 1.0 : 0.0;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); vec4 s = texelFetch(uScene, p, 0); float d = depthAt(p); o = vec4(0.0); int c = int(s.g * 255.0 + 0.5);
  if (d >= 1.0 || (c != ${C.SOLID} && c != ${C.MODEL} && c != ${C.WHITE} && !((c == 102 || c == 51) && s.b > 0.002))) return;
  float z = linZ(d), tol = 0.055 * (1.0 - d) + 2e-7, big = max(4.0, z * 0.03), k = 0.0; bvec2 ax = bvec2(false); vec2 g = vec2(0.0);
  const ivec2 N[4] = ivec2[4](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1));
  for (int i = 0; i < 4; i++) { float dn = depthAt(p + N[i]), dp = depthAt(p - N[i]); if (dn - (2.0 * d - dp) > tol && dn - d > tol && depthAt(p + N[i] * 2) - d > tol && (dn >= 1.0 || linZ(dn) - z > big)) { k = 1.0; g += vec2(N[i]); if (i < 2) ax.x = true; else ax.y = true; } }
  if (k < 0.5 && z < 700.0) for (int i = 0; i < 4; i += 2) { vec4 m = texelFetch(uScene, inFrame(p + N[i]), 0); if (abs(m.b - s.b) > 0.002 && int(m.g * 255.0 + 0.5) == c && abs(depthAt(p + N[i]) - d) < 4.0 * tol) { k = 0.6; if (i < 2) ax.x = true; else ax.y = true; } }
  if (c == ${C.WHITE}) k = 10.0; else if (c == 102) { int m = 0; for (int i = 0; i < 4; i++) if (int(texelFetch(uScene, inFrame(p + N[i] * 6), 0).g * 255.0 + 0.5) == 102) m++; if (m < 3) k = 10.0; }                // белое сплошной краской: мелкое — лампа или буква, крупное — просто побелено
  if (k < 0.1 || (c < 50 && s.a < 0.53)) return;                                                                  // дом занялся — обводка с рёбер сошла и висит на стенах (lookInk)
  vec3 P = rayOf(vec2(p) + 0.5) * z, w = uEyeW + P; float px = z * uTan.y * 2.0 / uRes.y;
  if (iron(uEye + P, c) > 0.5) { o = vec4(uAmp.x * 0.8, 0.75, 0.0, min(k, 1.0)); return; }
  if (k > 9.0) { o = vec4(uAmp.x * smoothstep(60.0, 100.0, length(P)) * smoothstep(760.0, 380.0, wireD(uEye.xz + P.xz)) * smoothstep(uIgn.z, uIgn.z + uIgn.w, distance(w.xz, uIgn.xy)), 1.0, 0.0, 1.0); return; }
  // вдоль чего идёт: на экране — поперёк скачка, в мире — по оси, что меняется быстрее; по ней и режем на отрезки
  ivec2 t = ax.x && !ax.y ? ivec2(0, 2) : ax.y && !ax.x ? ivec2(2, 0) : ivec2(-sign(g.y), sign(g.x)) * 2; if (t == ivec2(0)) t = ivec2(0, 2);
  float za = linZ(depthAt(p + t)), zb = linZ(depthAt(p - t)); vec3 T = abs(abs(za - z) < abs(zb - z) ? rayOf(vec2(p + t) + 0.5) * za - P : P - rayOf(vec2(p - t) + 0.5) * zb);
  int al = c > 50 ? 0 : int(s.r * 40.0 + 0.5) / 12; vec3 M = T.y > max(T.x, T.z) ? vec3(0.0, 1.0, 0.0) : al == 1 || (al == 0 && T.x > T.z) ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0); float q = dot(w, M) / SECT + 0.37, i0 = floor(q), f = q - i0;
  vec3 cell = mix(floor(w / 41.0 + 0.21), vec3(i0), M), mid = mix(w, vec3((i0 + 0.5 - 0.37) * SECT), M); float h = h13(cell + dot(M, vec3(0.0, 19.0, 38.0)) + 3.1), h2 = fract(h * 57.31), h3 = fract(h * 13.77);
  float body = smoothstep(54.0 + 26.0 * h2, 82.0 + 28.0 * h2, distance(mid, uEyeW - vec3(0.0, 6.0, 0.0))), field = smoothstep(760.0, 380.0, wireD(mid.xz - uEyeW.xz + uEye.xz));
  float on = step(0.2, h) * mix(0.62, 1.0, h3) * body * smoothstep(0.5 * h2, 0.5 * h2 + 0.45, field) * uAmp.x * smoothstep(uAmp.y - 0.035, uAmp.y, h2) * smoothstep(uIgn.z, uIgn.z + uIgn.w, distance(mid.xz, uIgn.xy) + 60.0 * (h3 - 0.5));
  float gap = max(1.3, 0.9 * px) / SECT; bool cut = f < gap || f > 1.0 - gap;
  o = vec4(cut ? 0.0 : on * k * (c > 50 ? 1.0 : clamp((s.a - 0.51) / 0.49, 0.0, 1.0)), cut ? 0.5 : 0.25, f, k);
}
`;
// четверть кадра: что светит — газ, киноварь, свеча, белое (железо, фары, буквы)
const DOWN = `
uniform sampler2D uLine;
void main() {
  ivec2 b = ivec2(gl_FragCoord.xy) * 4; vec4 c = vec4(0.0);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) { ivec2 p = inFrame(b + ivec2(x, y)); vec4 s = texelFetch(uScene, p, 0), L = texelFetch(uLine, p, 0); float d = depthAt(p);
    if (d >= 1.0) { if (depthAt(p - ivec2(0, 1)) < 1.0 && skyInk(p, normalize(rayOf(vec2(p) + 0.5))) == 1) c.b += 0.5; }
    else if (warmInk(s)) { if (s.g > 0.7) c.g += 1.0; else c.b += 1.0; }
    else if (L.g > 0.6) c.a += (L.g > 0.9 ? 1.6 : 0.55) * L.r; else c.r += L.r; }
  o = min(c * vec4(0.21, 0.14, 0.14, 0.16), 1.0);
}
`;
// там же: докуда это — для отражения. rg — даль того, что светит в клетке (ближнее), b — светит ли, a — есть ли в клетке трубка (1 — близкая: у неё видны держатели)
const FAR = `
uniform sampler2D uLine;
void main() {
  ivec2 b = ivec2(gl_FragCoord.xy) * 4; float z = 1e9, k = 0.0, any = 0.0;
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) { ivec2 p = inFrame(b + ivec2(x, y)); vec4 s = texelFetch(uScene, p, 0), L = texelFetch(uLine, p, 0); float d = depthAt(p); if (L.g > 0.1) any = max(any, linZ(d) < 150.0 && L.g < 0.6 ? 1.0 : 0.5);
    if (d >= 1.0 ? depthAt(p - ivec2(0, 1)) < 1.0 && skyInk(p, normalize(rayOf(vec2(p) + 0.5))) == 1 : warmInk(s) || L.r > 0.02) { z = min(z, d >= 1.0 ? 9000.0 : linZ(d)); k = 1.0; } }
  float v = clamp(log2(max(z, 1.0)) / 14.0, 0.0, 1.0) * 255.0; o = vec4(floor(v) / 255.0, fract(v), k, any);
}
`;
const FARZ = `float farOf(vec4 q) { return exp2((q.r * 255.0 + q.g) / 255.0 * 14.0); }
`;
// мокрый асфальт: свет ложится полосой к ногам — шероховатый блик, сложенный по столбцу над точкой; и зарево линии на небе (для земли — в зеркале)
const WET = `
${FARZ}
uniform sampler2D uSrc, uFarz;
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy), p = inFrame(q * 4 + 2), sz = textureSize(uSrc, 0); vec4 s = texelFetch(uScene, p, 0); float d = depthAt(p); o = vec4(0.0); int c = int(s.g * 255.0 + 0.5);
  if (d >= 1.0 || c < ${C.LAND} || c > ${C.POST}) return;
  vec3 P = rayOf(vec2(p) + 0.5) * linZ(d), V = -normalize(P); vec4 sum = vec4(0.0);
  for (int y = q.y + 1; y < sz.y; y++) {
    vec4 e = texelFetch(uSrc, ivec2(q.x, y), 0); if (e.r + e.g + e.b + e.a < 0.01) continue;
    vec3 Q = rayOf((vec2(q.x, y) + 0.5) * 4.0) * farOf(texelFetch(uFarz, ivec2(q.x, y), 0)), L = Q - P; float l2 = dot(L, L); if (dot(Q, Q) < dot(P, P)) continue;
    vec3 H = normalize(V + L * inversesqrt(l2)); float t = dot(H.xz, H.xz) / max(H.y * H.y, 1e-3); sum += e * vec4(exp(-t / 0.036), exp(-t / vec2(0.016)), exp(-t / 0.03)) * min(dot(Q, Q) / l2, 3.0);
  }
  o = sum * (0.10 + 0.55 * pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0));
}
`;
const AIR = `
${FIELD}
uniform float uGlowK;                                 // ток
void main() {
  vec3 r = normalize(rayOf(gl_FragCoord.xy * 4.0)); float el = abs(r.y), sum = 0.0; vec2 h = r.xz / max(length(r.xz), 1e-3); int n = int(uWayN + 0.5); o = vec4(0.0); if (n < 2) return;
  vec2 a = wayAt(0);
  for (int i = 1; i < 14; i++) { if (i >= n) break; vec2 q = wayAt(i); float l = length(q - a) / 400.0;                                         // светит каждый кусок линии — сколько в нём длины
    for (int j = 0; j < 2; j++) { vec2 v = mix(a, q, 0.25 + 0.5 * float(j)) - uEye.xz; float D = max(length(v), 60.0), c = dot(h, v / D); sum += l * exp(-(1.0 - c) * D / 160.0) * exp(-el * (6.0 + D / 160.0)) / (1.0 + D * D / 9e5); } a = q; }
  o = vec4(min(sum * uGlowK * 0.32, 1.0));
}
`;
const PRINT = `
${FARZ}
uniform sampler2D uLine, uGlow, uWide, uWet, uAir, uFarz;
uniform vec3 uGas; uniform float uDay; uniform vec4 uNe;                 // uNe: темно ли (0 — день, 1 — ночь), видны ли звёзды, полито ли, зажглось ли отражение
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h12(i), h12(i + vec2(1.0, 0.0)), f.x), mix(h12(i + vec2(0.0, 1.0)), h12(i + vec2(1.0, 1.0)), f.x), f.y); }
// звезда: одна точка кадра на клетку небесного куба. d — куда смотрим, flip — в луже
float stars(vec3 d, float n, float salt, float many, float flip) {
  vec3 a = abs(d); int f = a.y >= max(a.x, a.z) ? 1 : a.x > a.z ? 0 : 2; float m = f == 0 ? d.x : f == 1 ? d.y : d.z, sg = m < 0.0 ? 1.0 : 0.0; vec2 uv = (f == 0 ? d.yz : f == 1 ? d.xz : d.xy) / abs(m), q = (atan(uv) * 1.2732395 * 0.5 + 0.5) * n, i = floor(q);
  float h = h13(vec3(i, float(f) * 7.0 + sg * 3.0 + salt)); if (h > many) return 0.0;
  vec2 j = 0.25 + 0.5 * vec2(fract(h * 7919.0), fract(h * 104729.0)), t = tan(((i + j) / n * 2.0 - 1.0) * 0.7853982); vec3 s = f == 0 ? vec3(sign(m), t) : f == 1 ? vec3(t.x, sign(m), t.y) : vec3(t, sign(m));
  s.y *= flip; vec3 e = s * uCamRot; if (e.z <= 0.0) return 0.0; vec2 c = (e.xy / (e.z * uTan) * 0.5 + 0.5) * uRes; return all(lessThan(abs(c - gl_FragCoord.xy), vec2(0.5))) ? (fract(h * 6151.0) < 0.3 ? 1.0 : 0.55) : 0.0;
}
// небо без зарева: редкие звёзды и рукав — точками, с тёмной прогалиной посередине
float sky(vec3 d, float flip) {
  const vec3 G = vec3(0.6047, 0.3414, 0.7195); float b = dot(d, G), l = atan(dot(d, vec3(-0.7656, 0.0, 0.6434)), dot(d, cross(G, vec3(-0.7656, 0.0, 0.6434))));
  float w = 0.16 + 0.06 * sin(l * 2.0 + 1.0), arm = exp(-b * b / (w * w)), rift = smoothstep(0.012, 0.05, abs(b - 0.02 - 0.035 * sin(l * 3.1) - 0.015 * sin(l * 11.0 + 2.0)) * (1.0 + 0.7 * sin(l * 5.0 + 0.5)));
  float k = arm * mix(0.12, 1.0, rift) * (0.75 + 0.25 * sin(l * 7.0 + b * 9.0));
  return max(stars(d, 90.0, 1.0, 0.05 + 0.12 * arm, flip), max(stars(d, 230.0, 2.0, 0.75 * k, flip), stars(d, 300.0, 5.0, 0.9 * k * k, flip)));
}
vec3 warmStep(vec3 col, vec3 ink, float v) { return mix(col, ink, v > 0.62 ? 0.8 : v > 0.3 ? 0.46 : v > 0.12 ? 0.2 : 0.0); }          // отсвет огня в мокром — ступенями, сплошь: тепло не растрируется
// день — изнанка вывески: три плоских тона, без точки и без штриха
vec3 flat3(float k) { return k > 1.5 ? mix(ASH, BONE, 0.62) * 0.97 : k > 0.5 ? ASH * 0.70 : ASH * 0.40; }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); vec2 uv = gl_FragCoord.xy / uRes; vec4 s = texelFetch(uScene, p, 0); float d = depthAt(p), z = linZ(d), th = nz(p), px = 2.0 * uTan.y / uRes.y, N = uNe.x; int c = int(s.g * 255.0 + 0.5); bool up = d >= 1.0; vec3 ray = rayOf(vec2(p) + 0.5), dir = normalize(ray), SKYD = mix(ASH, BONE, 0.30);
  vec4 g = texture(uGlow, uv), wd = texture(uWide, uv), W = texture(uWet, uv) * uNe.w; float halo = g.r * 1.5 + wd.r * 0.9 + (g.a * 0.8 + wd.a * 0.35) * 0.4, air = texture(uAir, uv).r;                       // выборки — до ветвей
  if (byHand(s) && !up) { o = vec4(mix(SKYD, NIGHT, N), 1.0); return; }
  if (!up && warmInk(s)) { o = vec4(s.g > 0.7 ? CINN : CANDLE, 1.0); return; }
  vec3 col = NIGHT, day = SKYD; bool land = c >= ${C.LAND} && c <= ${C.POST} && !up; float far = exp(-z / 1500.0), haze = 1.0 - exp(-z / 5200.0);
  if (up) {
    int m = skyInk(p, dir); if (m > 0) { o = vec4(m == 2 ? CINN : m == 3 ? BONE : CANDLE, 1.0); return; }
    if (uNe.y > 0.01) { float q = sky(dir, 1.0); if (q > 0.0) col = mix(NIGHT, BONE, q * uNe.y); }
    if (air > th) col = mix(NIGHT, uGas, 0.42);
  } else if (land) {
    float pk = s.a * 255.0 + 0.5 - 130.0, road = c == ${C.POST} ? 0.5 : floor(mod(pk, 16.0)) / 15.0, lit = step(16.0, pk), dry = (1.0 - uNe.z) * 0.34, wet = s.r - dry, fr = pow(1.0 - clamp(-dir.y, 0.0, 1.0), 4.0); bool pool = c == ${C.WATER} || wet > 0.5;
    // матовый асфальт: точка пепла; полотно — ровнее и светлее
    float base = c == ${C.ASH} ? 0.05 + s.b * 0.75 * far : mix(0.16, 0.26, smoothstep(0.0, 0.5, wet)) * far + air * fr * 0.8; if (c == ${C.ASH}) W *= 0.12;   // гарь — хлопья по чёрному, сухая: ничего не отражает
    if (road > 0.5) col = mix(NIGHT, ASH, (0.36 + 0.16 * step(0.55, th)) * mix(0.85, 1.0, far)); else if (base > th) col = mix(NIGHT, ASH, 0.42);
    // днём земля сохнет пятнами: сухое, сырое, лужа; тень — жёсткая
    float tn = s.b > 0.72 ? 1.18 : s.b > 0.34 ? 0.84 : 0.66; if (road > 0.5) tn = 0.98; day = ASH * tn * (wet > 0.34 ? 0.74 : 1.0) * mix(1.0, 0.60, (1.0 - lit) * uDay);
    if (pool) {
      // зеркало: луч от воды идёт вверх по экрану; ищем, что светит на нём на своей дали
      float F = 0.35 + 0.65 * fr; vec2 wp = uEyeW.xz + ray.xz * z; vec3 R = vec3(dir.x, -dir.y, dir.z); R.xz += vec2(sin(wp.x * 0.61 + 1.7 * sin(wp.y * 0.23)), sin(wp.y * 0.53 + 1.9 * sin(wp.x * 0.19))) * 0.0035;
      vec3 e0 = (ray * z) * uCamRot, e1 = R * uCamRot, bed = road > 0.5 ? mix(NIGHT, ASH, 0.30) : NIGHT, hit = vec3(-1.0); vec2 a = vec2(p) + 0.5, b = (e1.xy / (max(e1.z, 0.02) * uTan) * 0.5 + 0.5) * uRes; float n = clamp(floor(abs(b.y - a.y) / 4.0), 2.0, 130.0); col = bed; bool body = false, wrm = false;
      for (float i = 0.0; i < n; i += 1.0) { float k = (i + 0.5) / n; vec2 q = mix(a, b, k); if (q.y >= uRes.y || q.x < 0.0 || q.x >= uRes.x) break; ivec2 iq = ivec2(q);
        if (texelFetch(uFarz, iq / 4, 0).b > 0.5) for (float j = 0.125; j < 1.0; j += 0.25) { float kj = (i + j) / n, zr = e0.z / max(1.0 - kj, 1e-4); ivec2 m = inFrame(ivec2(mix(a, b, kj))); float zm = linZ(depthAt(m)); if (abs(zr - zm) > zr * 0.2 / (n * max(1.0 - kj, 0.01)) + 0.4 + zm * 0.003) continue;
          vec4 L = texelFetch(uLine, m, 0), S = texelFetch(uScene, m, 0); if (warmInk(S)) { hit = S.g > 0.7 ? CINN : CANDLE; wrm = true; break; } if (L.r > 0.05) { hit = L.g > 0.6 ? mix(NIGHT, BONE, 0.62) : mix(NIGHT, mix(uGas, BONE, 0.45), 0.35 + 0.65 * L.r); break; } }
        if (hit.x >= 0.0) break; float zr = e0.z / max(1.0 - k, 1e-4), zs = linZ(depthAt(iq)); if (zs < 1e4 && zr > zs * 1.01 + 1.0 && zr < zs * 1.3 + 8.0) { body = true; break; } }
      if (!body && hit.x < 0.0) body = depthAt(ivec2(clamp(b, vec2(0.0), uRes - 1.0))) < 1.0;
      if (hit.x >= 0.0) col = mix(bed, hit, F * uNe.w);
      else if (!body) { if (air * (0.5 + 0.5 * F) > th) col = mix(bed, uGas, 0.36); if (uNe.y > 0.01) { float q = sky(dir, -1.0); if (q > 0.0) col = mix(NIGHT, BONE, q * uNe.y * 0.8); } }
      day = wrm ? mix(SKYD, hit, 0.85) : hit.x >= 0.0 ? ASH * 0.22 : body ? ASH * 0.42 : SKYD * 0.94; if (road > 0.5) day = mix(day, ASH * 0.98, 0.5);          // лужа на полотне — плёнка: дорога под ней видна
    }
    // полосы к ногам: по мокрому — точкой, тепло — сплошь
    vec2 gw = uEyeW.xz + ray.xz * z; float rut = 0.62 + 0.76 * vn(gw * 0.11) * mix(1.0, vn(gw * 0.43 + 7.0) * 2.0, 0.55 * exp(-z / 300.0)), gl = (W.r + W.a * 0.5) * (pool ? 0.5 : (0.5 + wet) * rut); if (gl > th) col = mix(col, uGas, gl > 1.0 + th ? 0.75 : 0.5);
    col = warmStep(warmStep(col, CANDLE, W.b * (0.2 + 0.6 * wet)), CINN, W.g * (0.2 + 0.6 * wet));
    if (c == ${C.POST}) { float cone = smoothstep(0.90, 0.965, dot(dir, uCamRot[2])); col = mix(max(col, ASH * 0.5), BONE, cone); day = ASH * 0.45; }
  } else {
    float code = mod(floor(s.r * 40.0 + 0.5), 12.0), paint = c > 50 ? (c > 60 ? 3.0 : 0.0) : floor(code * 0.5), lit = c > 50 ? 1.0 : mod(code, 2.0);
    if (c == ${C.SAG}) { col = mix(NIGHT, BONE, 0.16 + 0.42 * s.r); paint = 2.0; lit = 1.0; } else if (c == ${C.CARD}) { if (s.r * 0.4 > th) col = ASH * 0.4; paint = s.r > 0.6 ? 3.0 : s.r > 0.25 ? 1.0 : 0.0; lit = 1.0; } else if (puff(s)) { if (s.r * 0.5 > th) col = ASH * 0.7; paint = 2.0; lit = 1.0; }
    halo *= c == ${C.CARD} ? 0.8 : 0.5 + 0.25 * paint;                                                      // стена рядом с трубкой освещена: видно, чем она крашена
    if (c == ${C.SAG}) halo = 0.0;
    float k = paint > 3.5 ? 1.0 : paint > 1.5 ? 2.0 : paint > 0.5 ? 1.0 : 0.0; k = max(0.0, k - (1.0 - lit) * step(0.3, uDay)); day = paint > 3.5 ? CINN * (lit > 0.5 ? 0.92 : 0.6) : flat3(k);
  }
  if (!land && halo > th) col = mix(col, uGas, halo > 1.0 + th ? 0.8 : 0.52);
  day = mix(day, SKYD, up ? 0.0 : haze);
  // сама трубка: ближняя к точке в пяти на пять (вблизи — в семи на семь: там держатели); где в клетках рядом трубок нет — не ищем
  float best = 9.0, rad = 1.0; vec4 T = vec4(0.0); vec2 off = vec2(0.0);
  ivec2 c0 = inFrame(p - 2) / 4, c1 = inFrame(p + 2) / 4; float near = max(max(texelFetch(uFarz, c0, 0).a, texelFetch(uFarz, c1, 0).a), max(texelFetch(uFarz, ivec2(c0.x, c1.y), 0).a, texelFetch(uFarz, ivec2(c1.x, c0.y), 0).a)); int R = near > 0.8 ? 3 : 2;
  if (near > 0.1) for (int y = -R; y <= R; y++) for (int x = -R; x <= R; x++) { ivec2 q = inFrame(p + ivec2(x, y)); vec4 L = texelFetch(uLine, q, 0); if (L.g < 0.1) continue; float zq = linZ(depthAt(q)); if (z < zq * 0.96 - 2.0) continue;
    float r = L.g > 0.9 ? 0.72 : L.g > 0.6 ? 0.55 : clamp(0.46 * (L.a > 0.8 ? 1.0 : 0.7) / (zq * px), 0.72, 2.1); if (r > 1.2 && L.g < 0.4 && abs(abs(L.b - 0.5) - 0.26) * 26.0 < 0.55 * zq * px) r += 1.3;         // держатель — чёрточка поперёк
    float m = length(vec2(x, y)) - r; if (m < best) { best = m; T = L; rad = r; off = vec2(x, y); } }
  if (best < 0.5) { float t = length(off) / rad, cov = clamp(0.5 - best, 0.0, 1.0);
    if (T.g > 0.9) { col = mix(col, mix(ASH * 0.5, BONE, T.r), min(cov * 1.4, 1.0)); }                                                    // лампа, буква
    else if (T.g > 0.6) { col = mix(col, mix(ASH * 0.55, BONE, T.r), cov * (T.a > 0.8 ? 1.0 : 0.75)); day = mix(day, ASH * 0.24, cov); }                     // железо: тоньше стекла, горит всё, держателей нет
    else if (T.g > 0.4) { vec3 w = rad > 1.2 && t < 0.4 ? ASH * 0.42 : NIGHT; if (rad > 1.2) col = mix(col, w, cov); day = mix(day, rad > 1.2 ? w : NIGHT * 2.0, cov); }                                        // между отрезками стекло закрашено чёрным, по нему — провод
    else { bool thick = rad > 1.2; vec3 glass = thick ? (t > 0.62 ? ASH * 0.72 : ASH * 0.24) : ASH * 0.34, lit = t < 0.6 ? mix(uGas, BONE, 0.72) : uGas * 0.95; col = mix(col, mix(glass, lit, smoothstep(0.03, 0.35, T.r)), cov);
      day = mix(day, thick ? (t > 0.62 ? (off.x - off.y > 0.5 ? BONE * 0.98 : ASH * 0.42) : ASH * 0.86) : ASH * 0.52, cov * exp(-z / 1800.0)); }
  }
  o = vec4(mix(day, col, N), 1.0);
}
`;
export const GASES = [[240, 186, 160], [184, 196, 190], [235, 70, 38], [168, 186, 228], [112, 92, 206]].map(c => c.map(v => v / 255));   // по сторонам: юг, север, восток, запад, равнина (uSide)
const AIRY = [0.75, 0.8, 0.5, 0.8, 1];                                                        // зарево на небе: красному — меньше, иначе выходит пожар
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
// сутки рисовки: темно ли — от заката к сумеркам; докуда дошло зажигание; сколько погасло к утру; полито ли
export function hourOf(p) {
  return { dark: p < 0.7 ? smooth(0.398, 0.47, p) : 1 - smooth(0.968, 1, p), dusk: p < 0.7 ? clamp((p - 0.421) / 0.042, 0, 1) : 1, dawn: p > 0.9 ? clamp((p - 0.955) / 0.04, 0, 1) : p < 0.42 ? 1 : 0, wet: p < 0.4 ? 1 - 0.85 * smooth(0, 0.26, p) : smooth(0.4, 0.43, p) };
}
// что с линией. P — опоры по порядку, по четыре числа (x, крюк, z, цел ли провод до следующей), n — сколько их; ex, ez — глаз. cut — провод порван посередине: пожар; head, tail — идёт ли линия дальше
// за первую и за последнюю из известных: за последнюю — если от неё ещё есть провод, за первую — если странник не у самого начала (окно опор — две позади ближней)
export function lineOf(P, n, ex, ez) {
  let near = 0, best = Infinity, cut = false; if (n < 2) return { near: -1, cut, head: 0, tail: 0 };
  for (let k = 0; k < n; k++) { const d = (P[k * 4] - ex) ** 2 + (P[k * 4 + 2] - ez) ** 2; if (d < best) { best = d; near = k; } if (k < n - 1 && P[k * 4 + 3] < 0.5) cut = true; }
  return { near, cut, head: near >= 2 ? 1 : 0, tail: P[(n - 1) * 4 + 3] > 0.5 ? 1 : 0 };
}
const REACH = 1200, NEW = () => ({ way: [], head: 0, tail: 0, start: false, end: false, cut: false });     // на сколько линия известна дальше опор; память пуста
// память линии: опор известно шесть, и на ходу окно сдвигается — без памяти дальние трубки вспыхивали бы и гасли вместе с ним. way — опоры в осях мира: [где стоит сейчас (x, z), где она на самом деле];
// новая сперва стоит там, где её ждали, — на продолжении линии — и за секунду переходит на своё место: поле плывёт, а не прыгает. Линии рядом не видно — помнится прежняя. dt = null — с порога
export function walkLine(M, P, n, W, ex, ez, dt) {
  if (n >= 2) {
    const L = lineOf(P, n, ex, ez), at = k => [P[k * 4] + W[0], P[k * 4 + 2] + W[1]]; let off = null; for (let k = 0; k < n && off === null; k++) { const [x, z] = at(k), j = M.way.findIndex(q => Math.hypot(q[2] - x, q[3] - z) < 2); if (j >= 0) off = j - k; }
    if (off === null) { Object.assign(M, NEW()); for (let k = 0; k < n; k++) M.way.push([...at(k), ...at(k)]); off = 0; dt = null; }
    const grow = (q, end) => { const w = M.way, a = end ? w[w.length - 1] : w[0], b = end ? w[w.length - 2] : w[1], l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, d = Math.hypot(q[0] - a[2], q[1] - a[3]); q = [a[0] + (a[0] - b[0]) / l * d, a[1] + (a[1] - b[1]) / l * d, ...q]; if (end) w.push(q); else w.unshift(q); };
    for (; off < 0; off++) grow(at(-off - 1), false); for (let k = M.way.length - off; k < n; k++) grow(at(k), true);
    M.cut = L.cut; if (off === 0 && !L.head) M.start = true; if (off + n === M.way.length) M.end = !L.tail;
  }
  const to = (v, z) => (dt === null ? z : v + clamp(z - v, -dt / 1.5, dt / 1.5)), k = dt === null ? 1 : 1 - Math.exp(-dt / 0.35); M.head = to(M.head, M.start ? 0 : 1); M.tail = to(M.tail, M.end ? 0 : 1);
  for (const q of M.way) { q[0] += (q[2] - q[0]) * k; q[1] += (q[3] - q[1]) * k; } return M;
}
// линия шейдеру: до десяти опор вокруг глаза и по две точки продолжения с краёв, в осях сцены
export function wayOf(M, W, ex, ez) {
  let w = M.way; if (w.length < 2) return { n: 0, p: new Float32Array(28) }; if (w.length > 10) { const d = w.map(q => Math.hypot(q[0] - W[0] - ex, q[1] - W[1] - ez)), i = clamp(d.indexOf(Math.min(...d)) - 5, 0, w.length - 10); w = w.slice(i, i + 10); }
  const go = (a, b, k) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [a[0] + (a[0] - b[0]) / l * k, a[1] + (a[1] - b[1]) / l * k]; }, m = w.length, A = w[0], Z = w[m - 1], q = [go(A, w[1], REACH * M.head), go(A, w[1], REACH / 3 * M.head), ...w, go(Z, w[m - 2], REACH / 3 * M.tail), go(Z, w[m - 2], REACH * M.tail)];
  const p = new Float32Array(28); q.forEach((v, i) => p.set([v[0] - W[0], v[1] - W[1]], i * 2)); return { n: q.length, p };
}
// сколько от точки до линии — тот же счёт, что wireD в шейдерах
export function wireAt({ n, p }, x, z) {
  let best = Infinity; if (n < 2) return 1e5;
  for (let i = 1; i < n; i++) { const ax = p[i * 2 - 2], az = p[i * 2 - 1], dx = p[i * 2] - ax, dz = p[i * 2 + 1] - az, u = clamp(((x - ax) * dx + (z - az) * dz) / Math.max(1, dx * dx + dz * dz), 0, 1); best = Math.min(best, (x - ax - dx * u) ** 2 + (z - az - dz * u) ** 2); }
  return Math.sqrt(best);
}
// докуда дошло зажигание: дальше этого — горит. e — секунд с входа (от горизонта к ногам за две с половиной), dusk — доля заката (полминуты, от места, где он застал)
export const litFrom = (e, dusk) => [2600 * (1 - smooth(0.2, 2.6, e)) - 150, 1500 * (1 - dusk) ** 1.4 - 75 + 6000 * Math.max(0, 1 - dusk * 12)];
function make(K) {
  let S = null, seen = null, kept = null;
  const step = F => {
    if (seen === F) return S; seen = F;
    const q = F.now || {}, t = (F.tick || 0) / 60, W = F.world || [0, 0], ex = F.eye[0], ez = F.eye[2], eye = [ex + W[0], ez + W[1]], n = q.poleN || 0, P = q.poles || [];
    if (!S && kept && !F.seam && kept.w > 8 && t - kept.t < 0.5) S = kept;                         // сменилась мера окна — не новый вход (восемь точек — примерка)
    const first = !S; if (first) S = { t0: F.seam ? t : t - 9, t, amp: 1, field: 0, gas: null, at: null, line: null };   // зажигаются на шве; игру открыли посреди кольца — уже горит
    const dt = first ? 0 : clamp(t - S.t, 0, 0.1), to = (v, z, sec) => (first ? z : v + clamp(z - v, -dt / sec, dt / sec)); S.t = t; S.w = K.R.w;
    S.line = walkLine(S.line || NEW(), P, n, W, ex, ez, first ? null : dt); S.way = wayOf(S.line, W, ex, ez); const cut = S.line.cut;
    S.amp = to(S.amp, cut ? 0 : 1, cut ? 0.8 : 1.2); S.field = to(S.field, (1 - smooth(380, 760, wireAt(S.way, ex, ez))) * S.amp, 2.5);                    // ток пропал — гаснет вся сторона разом, но не рывком
    S.side = q.side || 0; const g = GASES[S.side], H = S.H = hourOf(q.phase ?? (F.night ? 0.75 : 0.25)), e = q.calm ? 9 : t - S.t0; S.gas = S.gas ? S.gas.map((v, i) => to(v, g[i], 2)) : [...g];
    if (!S.at || H.dusk <= 0 || H.dusk >= 1) S.at = eye; const [inn, dus] = litFrom(e, H.dusk); S.ign = H.dawn >= 1 ? [...eye, 1e6, 1] : H.dusk < 1 && dus > inn ? [...S.at, dus, 75] : [...eye, inn, 260];
    S.mir = smooth(2.2, 3.4, e); return S;                                                     // последним — отражение
  };
  const lay = (u, S) => { if (u.uWay) K.gl.uniform4fv(u.uWay, S.way.p); if (u.uWayN) K.gl.uniform1f(u.uWayN, S.way.n); }, run = (name, to, F, pics, nums) => { const p = K.prog(name); K.gl.useProgram(p.p); lay(p.u, S); K.run(name, to, F, pics, nums); };   // число-список набор не кладёт — кладём сами
  return {
    scene(gl, u, F, s) { if (!s) lay(u, step(F)); },
    print(F) {
      const S = step(F), H = S.H, w = K.R.w, h = K.R.h, q = [Math.ceil(w / 4), Math.ceil(h / 4)], ln = K.buf('line', w, h, { linear: false }), far = K.buf('far', ...q, { linear: false }), [src, a, b, c, wet, air] = ['src', 'a', 'b', 'c', 'wet', 'air'].map(k => K.buf(k, ...q));
      run('line', ln, F, {}, { uIgn: S.ign, uAmp: [S.amp, H.dawn < 1 ? H.dawn : 2] }); K.run('far', far, F, { uLine: ln });
      if (H.dark > 0) {                                                                         // днём ничего не светит: ни ореола, ни полос, ни зарева считать незачем
        K.run('down', src, F, { uLine: ln }); K.run('blur', b, F, { uFrom: src }, { uStep: [1 / q[0], 0] }); K.run('blur', a, F, { uFrom: b }, { uStep: [0, 1 / q[1]] }); K.blur(F, a, b, 2.6, c);   // ореол ближний и дальний
        K.run('wet', b, F, { uSrc: src, uFarz: far }); K.run('blur', wet, F, { uFrom: b }, { uStep: [0.7 / q[0], 0] });
        run('air', air, F, {}, { uGlowK: S.amp * H.dark * H.dusk * Math.min(1, S.mir + 0.3) * AIRY[S.side] });
      }
      const to = K.sheet(F); K.run('print', to, F, { uLine: ln, uGlow: a, uWide: c, uWet: wet, uAir: air, uFarz: far }, { uGas: S.gas, uDay: F.night ? 0 : clamp((F.sun ?? 0) / 0.25, 0, 1), uNe: [H.dark, H.dark * (1 - S.field), H.wet, S.mir] }); K.done(F, to);
    },
    drop() { kept = S; S = seen = null; },
  };
}
export default {
  key: 'neon', page: F => 0.62 * (1 - hourOf((F.now || {}).phase ?? (F.night ? 0.75 : 0.25)).dark), smooth: false, ink: INK, card: CARD,
  patch: { model: [['in vec3 vW; in vec3 vN; flat in vec4 vAtt; in vec4 vPat; in vec4 vBurn;\n', '#define FORM\nin vec3 vW; in vec3 vN; flat in vec4 vAtt; in vec4 vPat; in vec4 vBurn;\n']] },
  passes: { line: LINE, down: DOWN, far: FAR, blur: BLUR, wet: WET, air: AIR, print: PRINT }, make,
};
