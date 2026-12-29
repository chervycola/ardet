// ═══════════════════════════════════════
// РИСОВКА КОЛЬЦА 9 · КАТАЛОГ (и вариант «чёрный пластик») — вещь отлита целиком, одной краской: рисунок стен стал тиснением, вместо линии — блик на фаске, тень подложена снизу.
//   В кадре сцены: r — тон, g — номер пластика (13 + краска: 0 белый, 1 серый, 2 мгла, 3 чёрный, 4 киноварь, 5 чужая; 20 — пол, 21 — пол в гари), a — блик (у пола — дорога).
// ═══════════════════════════════════════
import { BLUR } from './look_kit.js';
const INK = `
uniform float uBlack;                                                                                                          // 1 — чёрный пластик
// студия вокруг смотрящего: лампа фотографа ходит за глазом. r — куда отражает грань, в осях глаза (вправо, вверх, вперёд)
float softbox(vec3 r) {
  const vec3 C = vec3(-0.40, 0.42, -0.815), U = vec3(0.898, 0.0, -0.441), V = vec3(0.185, 0.908, 0.377);                     // к лампе: над левым плечом; её стороны
  float c = dot(r, C); vec2 q = vec2(dot(r, U), dot(r, V)) / max(c, 0.05), w = clamp(fwidth(q), 0.004, 0.2);                 // производные — до ветвей
  vec2 a = smoothstep(vec2(0.40, 0.29) + w, vec2(0.40, 0.29) - w, abs(q)), x = smoothstep(vec2(0.012) + w, vec2(0.012), abs(q - vec2(0.02, 0.0)));
  return c < 0.2 ? 0.0 : a.x * a.y * (1.0 - max(x.x, x.y));                                                                    // окно с переплётом — жёсткий край
}
vec3 emboss(vec3 n, float h) {                                                                                                  // рисунок вещи отлит, а не напечатан: тон листа — высота (Миккельсен, 2010)
  vec3 a = dFdx(vW), b = dFdy(vW), r1 = cross(b, n), r2 = cross(n, a); float t = dot(a, r1), k = 1.0 / max(length(a) + length(b), 1e-3);
  return normalize(abs(t) * n - sign(t) * (dFdx(h) * r1 + dFdy(h) * r2) * min(1.0, 1.4 * k));
}
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(bqh(i), bqh(i + vec2(1.0, 0.0)), f.x), mix(bqh(i + vec2(0.0, 1.0)), bqh(i + vec2(1.0, 1.0)), f.x), f.y); }
vec4 lookInk(vec4 o0, vec3 n, float tone, float l, float sh, float code, float obj) {
  vec3 v = normalize(vW - uEyeB); if (dot(n, v) > 0.0) n = -n;
  float hot = uBurn > 0.5 ? smoothstep(0.0, 0.35, BK) : 0.0;                                                                       // огонь подошёл — лак слепнет, краска уходит в копоть
  vec3 m = emboss(n, tone), r0 = reflect(v, n); float win = softbox(vec3(dot(r0, uLookR), dot(r0, uLookU), dot(r0, uLookF))), pa = dot(vW.xz - uPart.xy, uPart.zw), pw = max(fwidth(pa), 0.12);   // всё, что с производными, — до ветвей
  if (code > 0.5 && code < 0.9) return o0;                                                                                       // тёплое и киноварь — сплошь, без блика
  if (obj < 0.0) m = n;                                                                                     // рельеф отлит под гладким верхом: тон — по рельефу, блик — по грани
  if (obj < -1.5) return vec4(sh, (uBurn > 0.5 && uFront > vBurn.x ? 21.0 : 20.0) / 255.0, o0.b, uBlack > 0.5 ? 0.6 : 0.51 + 0.49 * ROAD);   // пол: только тень, дорога и гарь
  float idx = obj >= 0.0 ? obj : tone < 0.2 ? 3.0 : tone < 0.4 ? 2.0 : tone < 0.64 ? 1.0 : 0.0, spec, body;                      // краска — одна на вещь; у формы — на деталь, по тону
  if (uBlack > 0.5) {                                                                                                            // чёрный пластик: формы не видно, видно, что в ней отражается
    vec2 f = vW.xz + uWorld, w = vec2(dot(f, vec2(0.8, 0.6)), vW.y); vec3 k = vec3(vn(w * vec2(0.11, 0.035)), vn(w * vec2(0.05, 0.16) + 7.0), vn(w * 0.09 + 3.0)) - 0.5;   // складки плёнки стоят на вещи
    vec3 r = reflect(v, normalize(n + 0.55 * k)), e = vec3(dot(r, uLookR), dot(r, uLookU), dot(r, uLookF)); float az = dot(normalize(r.xz + 1e-4), uToEdge), fire = smoothstep(1400.0, 200.0, uEdgeD);
    spec = max(smoothstep(0.05, 0.0, abs(e.x - 0.42 * e.y + 0.30) - 0.035), smoothstep(0.03, 0.0, abs(e.x + 0.2 * e.y - 0.52) - 0.012) * 0.7) * smoothstep(0.75, -0.1, e.z);
    spec = max(spec, 0.55 * pow(1.0 - clamp(-dot(v, n), 0.0, 1.0), 4.0));                                                        // край формы, уходящий от глаза, светлеет
    body = fire * smoothstep(-0.1, 0.7, az) * step(abs(r.y - 0.02), 0.05 + 0.13 * vn(vec2(atan(r.x, r.z) * 14.0, 1.0)));          // пламя края — в складках, на той стороне, где огонь
  } else {
    vec3 r = r0, e = vec3(dot(r, uLookR), dot(r, uLookU), dot(r, uLookF)); float f = 0.04 + 0.96 * pow(1.0 - clamp(-dot(v, n), 0.0, 1.0), 5.0);
    spec = win * 0.95 + f * (0.35 + 0.65 * smoothstep(-0.2, 0.7, e.y)) * (1.0 - 0.8 * smoothstep(0.75, 0.98, abs(e.x)));    // по бокам — чёрные флаги фотографа: белое видно на белом
    body = (0.60 + 0.28 * m.y + 0.20 * dot(m, normalize(vec3(-0.4, 0.5, 0.75)))) * mix(0.8, 1.0, sh);                              // свет лавки: час суток её не касается
    if (obj >= 0.0) body *= 1.0 - 0.45 * smoothstep(pw * 1.2, pw * 0.5, abs(pa));   // шов литья: где сошлись половины формы
  }
  if (hot > 0.0) { float c = bqn(vec2(dot(vW.xz + uWorld, vec2(0.7)) * 0.16, vW.y * 0.02)); body *= 1.0 - 0.75 * hot; spec *= 1.0 - hot; if (c < 1.35 * hot) idx = 3.0; }
  return vec4(clamp(body, 0.0, 1.0), (13.0 + idx) / 255.0, o0.b, 0.51 + 0.49 * clamp(spec, 0.0, 1.0));
}
`;
// мелочь поля — вырубка из листа пластика: краска по тону рисунка, без блика
const CARD = `
uniform float uBlack;
vec4 lookCard(vec4 o0, float tone, float l, float code) {
  if (code > 0.5 && code < 0.9) return o0;
  return vec4(uBlack > 0.5 ? 0.0 : 0.62 + 0.30 * tone, (13.0 + (tone < 0.2 ? 3.0 : tone < 0.4 ? 2.0 : tone < 0.64 ? 1.0 : 0.0)) / 255.0, 0.0, 0.51 + 0.12 * uBlack * tone);
}
`;
const AO = `
uniform float uRad;
void main() {
  ivec2 p = inFrame(ivec2(gl_FragCoord.xy * 4.0)); float d = depthAt(p); o = vec4(1.0); if (d >= 1.0) return;
  float z = linZ(d); vec3 n = normalAt(p, d), P = rayOf(vec2(p) + 0.5) * z; float a = 6.2831853 * nz(ivec2(gl_FragCoord.xy)), s = 0.0;
  for (int i = 0; i < 12; i++) {
    float u = (float(i) + 0.5) / 12.0, y = 1.0 - u * 0.9, q = sqrt(1.0 - y * y), t = a + float(i) * 2.3999632; vec3 g = vec3(cos(t) * q, y, sin(t) * q); g = dot(g, n) < 0.0 ? g - 2.0 * dot(g, n) * n : g;   // пробы — от потолка: свет лавки сверху
    vec3 Q = (P + n * 0.6 + g * uRad * (0.15 + 0.85 * u)) * uCamRot; vec2 c = Q.xy / (Q.z * uTan) * 0.5 + 0.5; if (Q.z < 1.0 || any(greaterThan(abs(c - 0.5), vec2(0.5)))) continue;
    float gz = linZ(texture(uDepth, c).r); s += step(gz, Q.z - 0.4) * smoothstep(uRad * 3.0, uRad, Q.z - gz);
  }
  float a0 = 1.0 - s / 12.0; vec4 c0 = texelFetch(uScene, p, 0); int k = int(c0.g * 255.0 + 0.5); if (k == 20 || k == 21) a0 *= mix(0.5, 1.0, c0.r);   // на полу — и падающая тень: дальше её размывает тот же проход
  o = vec4(a0);
}
`;
const PRINT = `
uniform sampler2D uAO; uniform vec3 uOdd;                                                                                       // uOdd — чужая краска кольца
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); vec4 s = texelFetch(uScene, p, 0); float d = depthAt(p), z = linZ(d), th = nz(p) - 0.5; vec2 q = gl_FragCoord.xy / uRes; vec3 dir = normalize(rayOf(gl_FragCoord.xy));
  float ao = texture(uAO, q).r, sweep = 0.93 - 0.16 * smoothstep(0.05, 0.75, dir.y);                                             // циклорама: у горизонта светлее всего
  vec3 page = BONE * sweep;
  if (d >= 1.0) { int m = skyInk(p, dir); o = vec4(m == 2 ? CINN : m == 1 ? CANDLE : m == 3 ? BONE : page + th * 0.012, 1.0); return; }
  if (byHand(s)) { o = vec4(page, 1.0); return; }
  if (warmInk(s)) { o = vec4(s.g > 0.7 ? CINN : CANDLE, 1.0); return; }
  if (s.g > 0.1) { o = vec4(s.g > 0.3 ? BONE : NIGHT, 1.0); return; }                                                              // сплошная кость и ночь (фары, буквы) — наклейкой
  if (puff(s)) { o = vec4(mix(page, ASH, 0.5 * s.r), 1.0); return; }                                                               // пыль и пар на белом — серым
  int k = int(s.g * 255.0 + 0.5) - 13; float spec = clamp((s.a - 0.51) / 0.49, 0.0, 1.0), l = s.r;
  if (k == 7 || k == 8) {                                                                                                          // пол — тот же лист: от вещей на нём только тень, дорога — тоном, гарь — сажей
    float t = mix(k == 8 ? 0.10 + 0.22 * ao : mix(0.40, 0.93, smoothstep(0.25, 0.97, ao)) * (1.0 - 0.17 * spec), sweep, 1.0 - exp(-z / (k == 8 ? 2600.0 : 700.0)));
    o = vec4(BONE * floor(t * 14.0 + th + 0.5) / 14.0, 1.0); return; }
  vec3 c = k == 0 ? BONE * 0.98 : k == 1 ? ASH : k == 2 ? MIST * 1.15 : k == 3 ? vec3(0.13, 0.125, 0.12) : k == 4 ? CINN : k == 5 ? uOdd : ASH * 0.7;
  vec3 col = c * (0.30 + 0.78 * l) * mix(0.42, 1.0, smoothstep(0.1, 0.95, ao));
  // фаска: ребро литой вещи скруглено и ловит лампу — светлая нитка на тёмном, тень на белом
  float e = 0.0; const ivec2 N[2] = ivec2[2](ivec2(1, 0), ivec2(0, 1));
  for (int i = 0; i < 2; i++) { vec4 a = texelFetch(uScene, inFrame(p + N[i]), 0), b = texelFetch(uScene, inFrame(p - N[i]), 0); float da = depthAt(p + N[i]), db = depthAt(p - N[i]), tol = 0.04 * (1.0 - d) + 2e-7;
    if (abs(a.b - s.b) > 0.002 && abs(da - d) < 8.0 * tol) e = max(e, 0.6); if (abs(da + db - 2.0 * d) > tol && max(da, db) < 1.0) e = max(e, 1.0); }
  e *= exp(-z / 900.0);
  col = k == 0 ? mix(col, col * 0.62, e * 0.75) : mix(col, mix(c, BONE, 0.72), e * 0.55);
  col = mix(col, BONE, spec * (k == 0 ? 0.85 : 0.92));
  o = vec4(mix(col, page, 1.0 - exp(-z / 2600.0)) + th * 0.014, 1.0);
}
`;
const BLACK = `
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); vec4 s = texelFetch(uScene, p, 0); float d = depthAt(p), z = linZ(d), th = nz(p);
  if (d >= 1.0) { int m = skyInk(p, normalize(rayOf(gl_FragCoord.xy))); o = vec4(m == 2 ? CINN : m == 1 ? CANDLE : m == 3 ? BONE : NIGHT, 1.0); return; }
  if (byHand(s)) { o = vec4(NIGHT, 1.0); return; }
  if (warmInk(s)) { o = vec4(s.g > 0.7 ? CINN : CANDLE, 1.0); return; }
  if (s.g > 0.1) { o = vec4(s.g > 0.3 ? ASH : NIGHT, 1.0); return; }
  if (puff(s)) { o = vec4(mix(NIGHT, ASH, 0.5 * s.r), 1.0); return; }
  int k = int(s.g * 255.0 + 0.5) - 13; float spec = clamp((s.a - 0.51) / 0.49, 0.0, 1.0) * exp(-z / 2200.0);
  if (k == 7 || k == 8) { float f = pow(1.0 - clamp(-normalize(rayOf(gl_FragCoord.xy)).y, 0.0, 1.0), 6.0); o = vec4(NIGHT + ASH * floor(f * 0.55 * 4.0 + th) / 4.0 * 0.35, 1.0); return; }   // пол лоснится только вскользь
  vec3 col = NIGHT * 1.15; float v = floor(spec * 4.0 + th * 0.9) / 4.0; col = mix(col, BONE, min(v, 1.0));                         // блик — костью, края его растром
  if (s.r > 0.5) col = s.r > 0.8 ? CANDLE : CINN;                                                                                  // отражённое пламя — сплошь: тепло не растрируется
  o = vec4(col, 1.0);
}
`;
const PAINT = { 'экран-фасад': 5, '«Линия»': 0, '«огурец»': 1, 'серверный ангар': 2, 'библиотека у моря': 4 };       // пластик вещи: 0 белый, 1 серый, 2 мгла, 3 чёрный, 4 киноварь, 5 чужая — хромакей: «сюда подставят»
const HUES = new Map(), hue = s => { if (HUES.has(s)) return HUES.get(s); let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0; h = [0, 1, 0, 2, 0, 3][h % 6]; HUES.set(s, h); return h; };   // прочим — по имени, раз и навсегда
const DRIP = ['n = 0.62 * bqn(vec2(u * 0.07, B.y * 0.035)) + 0.38 * bqn(vec2(u * 0.24 + 7.0, B.y * 0.1)) - 0.5', 'n = 0.55 * bqn(vec2(u * 0.05, 3.0)) + 0.9 * pow(bqn(vec2(u * 0.33, 11.0)), 3.0) - 0.5'];   // срез — каплями
const make = black => K => ({
  scene(gl, u, F, S) { gl.uniform1f(u.uBlack, black ? 1 : 0); if (S) gl.uniform1f(u.uObj, PAINT[S.name] ?? hue(S.name || '')); },
  print(F) {
    const to = K.sheet(F), q = [Math.ceil(K.R.w / 4), Math.ceil(K.R.h / 4)];
    if (black) K.run('print', to, F);
    else { const a = K.buf('a', ...q); K.run('ao', a, F, {}, { uRad: 34 }); K.blur(F, a, K.buf('b', ...q), 1); K.run('print', to, F, { uAO: a }, { uOdd: [0, 0.69, 0.25] }); }
    K.done(F, to);
  },
});
const light = () => ({ sunDir: [-0.176, 0.977, 0.117], amb: 0.3, sun: 0.7, night: false, shadows: true });   // лампа под потолком, часа суток нет; карта теней — под неё (looks.js)
export const CATALOG = { key: 'plastic', page: 1, smooth: true, ink: INK, card: CARD, patch: { solid: [DRIP] }, passes: { ao: AO, blur: BLUR, print: PRINT }, light, make: make(false) };
export const BLACK_PLASTIC = { key: 'black', page: 0, smooth: false, ink: INK, card: CARD, patch: { solid: [DRIP] }, passes: { print: BLACK }, light, make: make(true) };
