// ═══════════════════════════════════════
// РИСОВКА КОЛЬЦА 9 · ПОДДЕЛЬНАЯ КОСТЬ (?look=plastic; weave/EPOCH_LOOKS_2026-12-29.md) — вещь отлита целиком, одной краской: растра нет, его сняли вместе с защитной плёнкой.
//   День — белый павильон: земля и небо одного листа, часа не видно. Ночь — свет по датчику (look_plastic_room.js): идёшь — над тобой потолочные светильники, один за другим;
//   встал и задумался — гаснут, и видно краску, что светится сама: кромку дороги, двери и звёзды-наклейки. Живое по-прежнему нарисовано рукой (looks.js HAND).
//   В кадре сцены: r — яркость точки (по ней же прежняя рука выбирает, чем обвести живое), g — 13 + номер краски (PAINTS), b — номер грани, a — блик: 0,51…0,74 — лоск, 0,76…1 — окно №3.
// ═══════════════════════════════════════
import { BLUR } from './look_kit.js';
import { BURN_LAG } from './burnlook.js';
import { Mesh } from './mesh.js';
import { room, roomStep, roomDrop, LAMP } from './look_plastic_room.js';
import { FILM, filmOf } from './look_plastic_film.js';
export { default as BLACK_PLASTIC } from './look_black.js';

// краски литья: одна на вещь. 0 белый (КОСТЬ), 1 ПЕПЕЛ, 2 МГЛА, 3 чёрный, 4 КИНОВАРЬ, 5 хромакей — «сюда подставят»; 6 — светящаяся краска; 7 — пол павильона; 8, 9, 10 — от огня: чёрное, бурое, жёлтое
const HUES = `
const vec3 GREEN = vec3(140.0, 198.0, 63.0) / 255.0;                                                                           // единственная чужая: зелень «выхода»
vec3 hue(int k) { return k == 1 ? ASH : k == 2 ? MIST * 1.15 : k == 3 ? vec3(0.135, 0.128, 0.122) : k == 4 ? CINN : k == 5 ? GREEN : k == 6 ? vec3(0.80, 0.80, 0.67) : k == 8 ? vec3(0.10, 0.090, 0.080) : k == 9 ? vec3(0.40, 0.25, 0.125) : k == 10 ? vec3(0.83, 0.665, 0.45) : BONE; }
`;
const PAINTS = `
const vec3 W3 = vec3(0.299, 0.587, 0.114);
float lumOfHue(int k) { return k == 1 ? 0.552 : k == 2 ? 0.304 : k == 3 ? 0.129 : k == 4 ? 0.382 : k == 5 ? 0.648 : k == 6 ? 0.785 : k == 8 ? 0.092 : k == 9 ? 0.281 : k == 10 ? 0.690 : 0.813; }
// лампа павильона: над плечом идущего от городка, одна на весь мир; снизу подсвечивает белый пол. n — нормаль
vec3 lampDir() { return normalize(vec3(uToTown.x * 0.55 - uToTown.y * 0.40, 0.85, uToTown.y * 0.55 + uToTown.x * 0.40)); }
float studio(vec3 n) { return 0.65 + 0.13 * n.y + 0.27 * dot(n, lampDir()) + 0.20 * max(-n.y, 0.0); }
`;
const INK = `
uniform vec4 uLamp[${LAMP.N}]; uniform float uLampN;                                                                                  // светильники: место в осях сцены и сколько света от каждого на полу
uniform float uDay, uHome;                                                                                                     // 1 — день павильона, 0 — ночь; окно №3 горит
uniform vec4 uBox, uGlass; uniform float uTexel;                                                                                                     // постройка: полширины, рост, полглубины, высота подошвы; кадр: tanX, tanY, мера в точках; единиц мира в точке рисунка
uniform vec2 uNF;
float SHD = -1.0, PTL = -1.0;                                                                                                   // тень и живые огни точки: шейдер сцены их уже посчитал — второй раз незачем
${PAINTS}
// свет потолка: каждый светильник держит под собой круг, круги смыкаются; выше потолка — темно
float lampsAt(vec3 p, vec3 n) {
  float dark = 1.0; if (uDay > 0.995) return 0.0;
  for (int i = 0; i < ${LAMP.N}; i++) {
    if (float(i) >= uLampN) break; if (uLamp[i].w < 0.004) continue;
    vec3 v = uLamp[i].xyz - p; float d = length(v.xz), k = uLamp[i].w * smoothstep(${LAMP.R.toFixed(1)}, ${(LAMP.R * 0.15).toFixed(1)}, d) * smoothstep(-8.0, 46.0, v.y);
    if (k > 0.0) dark *= 1.0 - 0.94 * k * (0.34 + 0.66 * max(dot(n, normalize(v)), 0.0));
  }
  return 1.0 - dark;
}
// блик — всегда одно и то же окно: №3 из городка. Переплёт крестом, в нижнем углу сидит кот. Висит в стороне городка, низко над горизонтом; обернись — его нет
float winAt(vec3 r) {
  float c = dot(r.xz, uToTown), s = r.x * uToTown.y - r.z * uToTown.x; vec2 u = vec2(atan(s, c) / 0.135, (asin(clamp(r.y, -1.0, 1.0)) - 0.215) / 0.165), w = clamp(fwidth(u) * 0.75, 0.004, 0.6);
  if (c < 0.05 || abs(u.x) > 1.0 + w.x || abs(u.y) > 1.0 + w.y) return 0.0;
  vec2 a = smoothstep(1.0 + w, 1.0 - w, abs(u)), b = smoothstep(vec2(0.055, 0.045) + w, vec2(0.055, 0.045), abs(u - vec2(0.0, 0.18)));
  vec2 q = (u - vec2(0.53, -1.0)) * vec2(1.0, 1.22); float e = max(w.x, w.y) * 1.2, k = 1e3;                                       // кот: туловище, голова, два уха, хвост
  k = min(k, length(q * vec2(1.25, 1.0) - vec2(0.0, 0.24)) - 0.29); k = min(k, length(q - vec2(-0.05, 0.62)) - 0.165);
  for (int i = 0; i < 2; i++) { vec2 z = q - vec2(i == 0 ? -0.15 : 0.05, 0.78); k = min(k, max(abs(z.x) + z.y * 0.5 - 0.05, -z.y - 0.09)); }
  k = min(k, abs(length(q - vec2(0.30, 0.13)) - 0.13) - 0.035 + step(q.y, 0.05) * step(q.x, 0.3) * 9.0);
  return a.x * a.y * (1.0 - max(max(b.x, b.y), smoothstep(e, -e, k)));
}
float seg(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, s = b - a; return length(q - s * clamp(dot(q, s) / dot(s, s), 0.0, 1.0)); }
// клеймо: треугольник из трёх стрелок и цифра 7; единица — вершина треугольника. > 0 — выпуклое
float stampH(vec2 p) {
  float h = 1e3;
  for (int i = 0; i < 3; i++) { vec2 q = p + vec2(0.0, 0.5); h = min(h, seg(q, vec2(-0.60, 0.0), vec2(0.36, 0.0)) - 0.095); float t = (0.74 - q.x) / 0.40; h = min(h, max(max(abs(q.y) - 0.27 * t, q.x - 0.74), 0.34 - q.x)); p = vec2(-0.5 * p.x + 0.8660254 * p.y, -0.8660254 * p.x - 0.5 * p.y); }
  return -min(h, min(seg(p, vec2(-0.17, 0.27), vec2(0.17, 0.27)), seg(p, vec2(0.17, 0.27), vec2(-0.04, -0.24))) - 0.065);
}
#ifdef THING
float LOD = 0.0;                                                                                                              // мелкость рисунка в точке кадра: считается до ветвей
float high(vec2 uv) { vec4 t = textureLod(uAtlas, uv, LOD); float q, c; spriteTone(t.rgb / max(t.a, 0.01), q, c); return t.a < 0.4 ? -1.0 : q; }
// что отлито на стене сверх рисунка: шов — посередине лица, кружки от выталкивателей, клеймо у подножия. c — вправо и вверх от подошвы, w — размытие в мерах мира
float mould(vec2 c, float w, bool face) {
  float h = 0.55 * smoothstep(0.42 + w, 0.42 - w, abs(c.x)); vec2 g = vec2(46.0, 38.0), q = c - (floor(c / g) + 0.5) * g; if (abs(c.x) > 6.0) h += 0.45 * smoothstep(0.35 + w, 0.35 - w, abs(length(q) - 2.7));
  if (face && uBox.x > 15.0) { float r = uBox.x > 30.0 ? 5.2 : 3.6; vec2 m = (c - vec2(uBox.x * 0.36, 7.0 + r)) / r; if (dot(m, m) < 2.0) h = max(h, smoothstep(-w / r, w / r, stampH(m))); }
  return h;
}
#endif
// кружок от выталкивателя на полу: по одному на клетку, и не на каждую
float pinAt(vec2 p, float w) { vec2 c = floor(p / 74.0), q = p - (c + 0.5 + 0.55 * (vec2(bqh(c + 2.0), bqh(c + 6.0)) - 0.5)) * 74.0; float r = length(q), h = bqh(c + 4.0); return h < 0.60 ? smoothstep(0.5 + w, 0.5 - w, abs(r - mix(2.4, 3.8, h * 1.6))) + (h < 0.2 ? 0.7 * smoothstep(0.9 + w, 0.9 - w, r) : 0.0) : 0.0; }
// краска формы — по тону детали, яркость на границах красок сходится: пёстрая вещь остаётся одной отливкой
int kindOf(float t) { return t >= 0.60 ? 0 : t >= 0.30 ? 1 : t >= 0.13 ? 2 : 3; }
float shadeOf(float t) { return t >= 0.60 ? 0.74 + 0.26 * smoothstep(0.60, 0.88, t) : t >= 0.30 ? 0.78 + 1.07 * (t - 0.30) : t >= 0.13 ? 0.82 + 2.8 * (t - 0.13) : 1.0; }

vec4 lookInk(vec4 o0, vec3 n, float tone, float l, float sh, float code, float obj) {
  // ── всё с производными — до ветвей ──
  bool land = obj < -1.5 && obj > -2.5; vec3 v = normalize(vW - uEyeB); if (!land && dot(n, v) > 0.0) n = -n;
  float far = distance(vW, uEyeB), px = far * 2.0 * uGlass.y / uGlass.w, win = winAt(reflect(v, n)), rel = 1.0, tape = 0.0, soil = 1.0, bed = 1.0, cave = 0.0; vec2 L2 = normalize(lampDir().xz);
#ifdef THING
  vec2 uv = vec2(vUV.x > 3.5 ? vUV.x - 4.0 : vUV.x > 1.5 ? vUV.x - 2.0 : vUV.x, vUV.y), sz = vec2(textureSize(uAtlas, 0)), tx = 1.0 / sz, gx = dFdx(vUV) * sz, gy = dFdy(vUV) * sz; LOD = max(0.0, 0.5 * log2(max(max(dot(gx, gx), dot(gy, gy)), 1e-6))); float h0 = high(uv), h1 = high(uv - tx);
  bool wall = abs(n.y) < 0.5, face = dot(n.xz, uPart.zw) > 0.7; vec2 c = vec2(dot(vW.xz - uPart.xy, vec2(n.z, -n.x)), vW.y - uBox.w);
  { float dh = h0 < 0.0 || h1 < 0.0 ? 0.0 : h0 - h1; rel += 0.46 * sign(dh) * max(abs(dh) - 0.07, 0.0) * smoothstep(3.0, 0.8, px); }                                               // рисунок стены стал тиснением: свет — сверху слева
  if (wall && far < 420.0) { float w = max(px * 0.7, 0.10); rel += 0.50 * (mould(c, w, face) - mould(c + vec2(-1.0, 1.0) * max(px * 0.9, 0.34), w, face)) * smoothstep(420.0, 260.0, far); }
  float low = max(c.y - 5.0, 0.0) / uTexel;                                                                                    // вокруг дверей — светящаяся полоса: дверь — тёмный проём шире четырёх точек рисунка и до самой земли
  if (face && h0 > 0.17 && c.y > -4.0 && c.y < 80.0) for (int i = 0; i < 3; i++) { vec2 g = i == 0 ? vec2(-1.0, 0.0) : i == 1 ? vec2(1.0, 0.0) : vec2(0.0, 1.0); float q0 = high(uv + tx * g * 1.4); if (q0 < 0.0 || q0 >= 0.13) continue; vec3 q = vec3(q0, high(uv + tx * g * 4.6), high(uv + tx * (g * vec2(4.6, 3.0) + vec2(0.0, low)))); vec2 e = tx * 3.0 * g.yx; if (max(high(uv + e), high(uv - e)) > 0.17 && high(uv + tx * g * 3.0) < 0.13 && all(greaterThanEqual(q, vec3(0.0))) && all(lessThan(q, vec3(0.13)))) tape = 1.0; }
#endif
#ifdef NIGHT_ROAD
  // кромка дороги — полоса светящейся краски шириной в ладонь; вдали — не тоньше точки
  vec2 kx = dFdx(vUV), ky = dFdy(vUV), wu = max(1.7, 0.8 * px) * uToneRect.zw; float big = 0.0;
  for (int i = 0; i < 8; i++) { float a = float(i) * 0.7853982; big = max(big, texture(uRoad, vUV + vec2(cos(a), sin(a)) * wu).r); }
  big = max(big, max(max(texture(uRoad, vUV + kx).r, texture(uRoad, vUV - kx).r), max(texture(uRoad, vUV + ky).r, texture(uRoad, vUV - ky).r)));
  bed = texture(uTone, vUV).r; soil = uNR.w > 0.5 ? texture(uLand, (vUV * uHN + 0.5) / (uHN + 1.0)).r : bed;                              // земля без дорог и рисунка на ней — и с ними
  if (uHasHeight > 0.5 && land && far < 1100.0 && vUV.x > 0.0 && vUV.x < 1.0 && vUV.y > 0.0 && vUV.y < 1.0) { vec2 e = 1.0 / uHN, m = 0.5 * uToneRect.zw * uHN; { vec2 r = 44.0 * uToneRect.zw, q = (vUV * uHN + 0.5) / (uHN + 1.0); cave = 0.25 * (texture(uHeight, q + vec2(r.x, 0.0)).r + texture(uHeight, q - vec2(r.x, 0.0)).r + texture(uHeight, q + vec2(0.0, r.y)).r + texture(uHeight, q - vec2(0.0, r.y)).r) - texture(uHeight, q).r; } n = normalize(vec3((heightSmooth(vUV - vec2(e.x, 0.0)) - heightSmooth(vUV + vec2(e.x, 0.0))) * m.x, 1.0, (heightSmooth(vUV - vec2(0.0, e.y)) - heightSmooth(vUV + vec2(0.0, e.y))) * m.y)); }   // нормаль — по гладкой высоте: клетка сетки не видна зубцами
  if (uNR.w > 0.5) { if (big > 0.5 && ROAD < 0.5) tape = 1.0; rel += 0.20 * (texture(uRoad, vUV + L2 * 2.6 * uToneRect.zw).r - texture(uRoad, vUV - L2 * 2.6 * uToneRect.zw).r); }
#endif
  if (!land && obj < 0.0) sh = SHD < 0.0 ? shadowAt(vW + n * 0.7 + uSunDir * 0.5) : SHD;
  if (code > 0.43 && code < 0.9) return o0;                                                                                      // тёплое, киноварь и то, что светит само, — сплошь
  int k; float body, fac = 1.0, gloss = 0.0, fire; bool flat5 = false;
  if (land) {
    vec2 wp = vW.xz + uWorld; float hill = dot(n.xz, L2) + 0.030 * (bqn(wp * 0.021) + bqn(wp * 0.052 + 9.0) - 1.0); k = 7; body = hill > 0.0 ? 0.90 + 0.09 * smoothstep(0.0, 0.30, hill) : 0.90 - 0.46 * smoothstep(0.0, 0.50, -hill) - 0.07 * smoothstep(0.05, 0.10, -hill); body *= 1.0 - 0.13 * clamp(cave / 5.0, -0.35, 1.6);
    if (far < 190.0 && ROAD < 0.02) rel += 0.28 * (pinAt(wp, max(px, 0.12)) - pinAt(wp + L2 * max(px, 0.42), max(px, 0.12))) * smoothstep(190.0, 90.0, far);
    body = body * mix(0.66, 1.0, sh) * rel; fire = PTL < 0.0 ? pointLights(vW) : PTL;
    if (bed < 1.0) body *= clamp(0.62 + 0.38 * tone / max(bed, 0.08), 0.70, 1.06); float q = soil + (0.10 * (bqn(wp * 0.09) - 0.5) + 0.05 * (bqn(wp * 0.43) - 0.5)) * smoothstep(1500.0, 700.0, far);
    bool burnt = uBurn > 0.5 && uFront > vBurn.x;
    if (burnt) { float back = uFront - vBurn.x + 26.0 * (bqn(wp * 0.11) - 0.5); k = back < 7.0 ? 10 : back < 16.0 ? 9 : 8; }
    else if (soil < 0.30) k = q < 0.18 ? 8 : q < 0.225 ? 9 : q < 0.275 ? 10 : 7;                                                    // у огня лист желтеет, буреет, чернеет
    else if (bed < 0.16 && ROAD < 0.5) { k = 2; gloss = 0.5; }                                                                                // вода — тёмная плёнка
#ifndef NIGHT_ROAD
    else { k = tone < 0.30 ? kindOf(tone) : 7; fac = k == 7 ? 0.80 + 0.20 * smoothstep(0.30, 0.80, tone) : shadeOf(tone); }                          // земля, что сложена формой (вал, дно): краской по тону
#endif
    if (k == 7) body *= 1.0 - 0.13 * ROAD; if (tape > 0.5) { k = 6; body = 0.86 * mix(0.75, 1.0, sh); } win = 0.0;
  } else {
    bool own = obj >= 0.0; k = own ? int(obj + 0.5) : code > 0.3 ? 0 : code > 0.1 ? 3 : kindOf(tone); fac = own || code > 0.1 ? 1.0 : shadeOf(tone);
#ifdef FORM
    if (vAtt.w < -0.5) { k = int(-vAtt.w - 0.5); fac = 1.0; }                                                                      // литник — краской своей вещи
#endif
    flat5 = k == 5; float nv = clamp(-dot(v, n), 0.0, 1.0); body = studio(n) * rel * mix(0.70, 1.0, max(sh, 0.45 * uDay)); fire = PTL < 0.0 ? pointLightsN(vW, n) : PTL;
    gloss = k == 0 ? 0.0 : 0.05 + 0.95 * pow(1.0 - nv, 4.0);
    if (obj > -3.5 && obj < -2.5) { k = 2; gloss = 0.5; }
    if (tape > 0.5) { k = 6; body = 0.86; win = 0.0; flat5 = false; } else if (flat5 && abs(n.y) >= 0.6) k = 0;                                   // хромакей — стены; пол и крыша — белые: заменят не всё
    if (uBurn > 0.5 && BK > 0.0 && vBurn.w > -0.5) {                                                                             // пластик не горит, а течёт: белое желтеет, буреет, чернеет — языками вниз
      float lv, left = burnLeft(vBurn, vW.xz + uWorld, lv), u = dot(vW.xz + uWorld, vec2(0.83, 1.13)), run = (0.25 + 1.5 * pow(bqn(vec2(u * 0.22, 3.0)), 2.0)) * smoothstep(0.0, 0.25, BK), H = clamp(vBurn.z, 12.0, 160.0);
      k = left < H * 0.16 * run ? 8 : left < H * 0.30 * run ? 9 : left < H * 0.52 * run ? 10 : k; win *= 1.0 - smoothstep(0.0, 0.2, BK); flat5 = false;
    }
  }
  // ── свет ── днём — павильон; ночью — потолок, живой огонь и чуть-чуть засветки, чтобы видеть, во что упрёшься
  float near = smoothstep(520.0, 60.0, far), lamp = lampsAt(vW, n), base = land ? 0.022 + 0.045 * near : 0.045 + 0.190 * near, nightL = body * (base + 0.92 * lamp + 0.75 * fire), light = mix(nightL, body, uDay);
  if (land && k == 7) light = max(light, (1.0 - uDay) * ROAD * 0.33 * (0.75 + 0.25 * near));                                       // дорога читается всегда: не темнее полутона ПЕПЛА
  if (flat5 && abs(n.y) < 0.6) { light = mix(0.34, 1.0, uDay); win = 0.0; gloss = 0.0; }                                                             // хромакей: ни тени, ни блика
  float r = clamp(light * fac * lumOfHue(k), 0.0, 1.0); win *= uHome;
  return vec4(clamp(r + (bqh(gl_FragCoord.xy) - 0.5) / 255.0, 0.0, 1.0), (13.0 + float(k)) / 255.0, o0.b, win > 0.02 ? 0.76 + 0.24 * win : 0.51 + 0.23 * clamp(gloss, 0.0, 1.0));
}
`;
// мелочь поля — вырубка из листа пластика: краска по тону рисунка, без блика. Места у карточки нет — берём его из глубины точки
const CARD = `
uniform vec4 uLamp[${LAMP.N}]; uniform float uLampN, uDay; uniform vec4 uGlass; uniform vec2 uNF;
${PAINTS}
vec4 lookCard(vec4 o0, float tone, float l, float code) {
  if (code > 0.43 && code < 0.9) return o0;
  float z = uNF.x * uNF.y / (uNF.y - gl_FragCoord.z * (uNF.y - uNF.x)), dark = 1.0; vec2 q = (gl_FragCoord.xy / uGlass.zw * 2.0 - 1.0) * uGlass.xy; vec3 P = uEyeB + (uLookR * q.x + uLookU * q.y + uLookF) * z;
  for (int i = 0; i < ${LAMP.N}; i++) { if (float(i) >= uLampN) break; dark *= 1.0 - 0.8 * uLamp[i].w * smoothstep(${LAMP.R.toFixed(1)}, ${(LAMP.R * 0.15).toFixed(1)}, distance(uLamp[i].xz, P.xz)); }
  int k = code > 0.3 ? 0 : tone < 0.13 ? 3 : tone < 0.30 ? 2 : tone < 0.60 ? 1 : 0;
  return vec4(mix(0.06 + 0.85 * (1.0 - dark), 0.86, uDay) * lumOfHue(k), (13.0 + float(k)) / 255.0, 0.0, 0.51);
}
`;
// мягкое пятно под вещью: потолок закрыт — темнее. Четверть кадра
const AO = `
uniform float uRad;
void main() {
  ivec2 p = inFrame(ivec2(gl_FragCoord.xy * 4.0)); float d = depthAt(p); o = vec4(1.0); if (d >= 1.0) return;
  float z = linZ(d); vec3 n = normalAt(p, d), P = rayOf(vec2(p) + 0.5) * z; float a = 6.2831853 * nz(ivec2(gl_FragCoord.xy)), s = 0.0;
  for (int i = 0; i < 12; i++) {
    float u = (float(i) + 0.5) / 12.0, y = 1.0 - u * 0.9, q = sqrt(1.0 - y * y), t = a + float(i) * 2.3999632; vec3 g = vec3(cos(t) * q, y, sin(t) * q); g = dot(g, n) < 0.0 ? g - 2.0 * dot(g, n) * n : g;   // пробы — от потолка: свет сверху
    vec3 Q = (P + n * 0.6 + g * uRad * (0.15 + 0.85 * u)) * uCamRot; vec2 c = Q.xy / (Q.z * uTan) * 0.5 + 0.5; if (Q.z < 1.0 || any(greaterThan(abs(c - 0.5), vec2(0.5)))) continue;
    float gz = linZ(texture(uDepth, c).r); s += step(gz, Q.z - 0.4) * smoothstep(uRad * 3.0, uRad, Q.z - gz);
  }
  o = vec4(1.0 - s / 12.0);
}
`;
const PRINT = `
uniform sampler2D uAO; uniform vec4 uLamp[${LAMP.N}]; uniform float uLampN, uDay, uGlow, uLit; uniform vec3 uPane;                       // сколько свечения осталось у краски; светло ли над странником; полумеры светильника
${HUES}${PAINTS}
// лист: днём — циклорама, у горизонта светлее всего; ночью — засвеченное небо: светло понизу, звёзд нет
vec3 pageAt(vec3 dir) {
  vec3 day = BONE * (0.90 + 0.03 * smoothstep(-0.1, 0.04, dir.y) - 0.16 * smoothstep(0.05, 0.75, dir.y)); float e = max(dir.y, 0.0), g = exp(-e * 5.5);
  return mix(NIGHT * 1.25 + BONE * (0.045 + 0.165 * g) * (0.42 + 0.58 * uLit), day, uDay);
}
float star5(vec2 p, float rf) {                                                                                                // расстояние до пятиконечной звезды (И. Килес)
  const vec2 a = vec2(0.809016994, -0.587785252), b = vec2(-0.809016994, -0.587785252); p.x = abs(p.x); p -= 2.0 * max(dot(a, p), 0.0) * a; p -= 2.0 * max(dot(b, p), 0.0) * b; p.x = abs(p.x); p.y -= 1.0;
  vec2 c = rf * vec2(-a.y, a.x) - vec2(0.0, 1.0); return length(p - c * clamp(dot(p, c) / dot(c, c), 0.0, 1.0)) * sign(p.y * c.x - p.x * c.y);
}
// звёзды — наклейки, как в детской: крупные, реденько, по одной в клетке потолка; у иных отклеился уголок
vec3 stickers(vec3 dir, vec3 sky, float k) {
  float el = asin(clamp(dir.y, -1.0, 1.0)), row = floor((el - 0.07) / 0.21), ec = 0.07 + (row + 0.5) * 0.21, n = max(3.0, floor(6.2831853 * cos(ec) / 0.235)), q = (atan(dir.x, dir.z) / 6.2831853 + 0.5) * n; vec2 c = vec2(floor(q), row * 17.0 + 3.0);
  if (row < 0.0 || h12(c) > 0.44) return sky;
  float R = mix(0.021, 0.036, h12(c + 7.7)), a = (h12(c + 3.1) - 0.5) * 1.5; vec2 u = vec2((fract(q) - 0.5 - (h12(c + 1.3) - 0.5) * 0.46) * 6.2831853 * cos(ec) / n, el - ec - (h12(c + 5.9) - 0.5) * 0.10) / R; u = vec2(u.x * cos(a) - u.y * sin(a), u.x * sin(a) + u.y * cos(a));
  float w = 0.75 * uTan.y * 2.0 / uRes.y / R, f = star5(u, 0.47); bool peel = h12(c + 11.0) < 0.34; vec3 col = sky + GREEN * 0.13 * k * exp(-max(f, 0.0) * 3.5);
  float on = smoothstep(w, -w, f); if (peel) on *= smoothstep(0.50 + w, 0.50 - w, u.y); col = mix(col, GREEN * (0.86 + 0.10 * u.y) , on * k);
  if (peel) { float b = smoothstep(w, -w, star5(vec2(u.x, 1.0 - u.y), 0.47)) * smoothstep(0.50 - w, 0.50 - w - w, u.y) * step(0.0, u.y); col = mix(col, mix(GREEN, BONE, 0.65) * 0.62, b * k); col = mix(col, NIGHT, 0.7 * k * on * smoothstep(0.10, 0.02, abs(star5(vec2(u.x, 1.0 - u.y), 0.47) - 0.06)) * step(u.y, 0.50)); }
  return col;
}
// сколько по этому лучу до кольца огня (городок — прямоугольник, кольцо — ровно uRimR от него)
float rimAt(vec2 u) { u = normalize(u); float t = 0.0; if (uRimR <= 0.0) return 1e9; for (int i = 0; i < 14; i++) { float s = uRimR - length(max(abs(u * t - uRim.xy) - uRim.zw, 0.0)); if (s < 8.0) break; t += s; } return t; }
bool floorInk(vec4 s) { int k = int(s.g * 255.0 + 0.5) - 13; return k >= 6 && k <= 10 && s.b < 0.002; }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); vec4 s = texelFetch(uScene, p, 0); float d = depthAt(p), z = linZ(d), th = nz(p) - 0.5; vec3 ray = rayOf(gl_FragCoord.xy), dir = normalize(ray), sky = pageAt(dir), col = sky; bool air = d >= 1.0;
  int k = int(s.g * 255.0 + 0.5) - 13;
  if (air) {
    int m = skyInk(p, dir); if (m == 2) col = CINN; else if (m == 1) col = CANDLE; else if (uDay < 0.98 && uLit < 0.98) col = stickers(dir, sky, (1.0 - uDay) * uGlow * (1.0 - uLit) * (1.0 - uLit));
  } else if (byHand(s)) col = sky;
  else if (warmInk(s)) col = s.g > 0.7 ? CINN : CANDLE;
  else if (puff(s)) col = mix(sky, ASH, 0.5 * s.r * mix(0.4, 1.0, uDay));                                                              // пыль и пар
  else if (k < 0 || k > 10) col = s.g > 0.3 ? BONE : NIGHT;                                                                          // то, что светит само
  else {
    float ao = texture(uAO, gl_FragCoord.xy / uRes).r, win = clamp((s.a - 0.76) / 0.24, 0.0, 1.0), gloss = s.a < 0.75 ? clamp((s.a - 0.51) / 0.23, 0.0, 1.0) : 0.0, q = s.r / lumOfHue(k); bool ground = floorInk(s); float rib = 0.0;
    float shade = k == 5 ? 1.0 : mix(ground ? 0.40 : 0.46, 1.0, smoothstep(0.10, 0.95, ao));
    // ребро литья скруглено: нормаль у кромки заваливается к соседней грани, а на краю вещи — от глаза
    if (!ground && k != 5) {
      float R = clamp(1.5 * uRes.y * 0.5 / uTan.y / z, 1.0, 5.0); int r = int(R + 0.5); vec3 n0 = normalAt(p, d), n1 = n0 * 1.6; const ivec2 N[4] = ivec2[4](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1));
      for (int i = 0; i < 4; i++) { ivec2 c = p + N[i] * r; float dc = depthAt(c), zc = linZ(dc), tol = 2.6 + z * 0.02; float up = i == 2 ? 1.0 : 0.5; if (abs(zc - z) < tol) { vec3 nc = normalAt(c, dc); n1 += nc; rib = max(rib, up * smoothstep(0.90, 0.60, dot(nc, n0))); } else if (zc > z) { n1 += uCamRot * vec3(vec2(N[i]), -0.15); rib = max(rib, up); } }
      n1 = normalize(n1); float e = clamp(studio(n1) / max(studio(n0), 0.2), 0.55, 1.6), f = exp(-z / 1100.0); q *= mix(1.0, e, f); gloss = max(gloss, 0.9 * f * smoothstep(0.93, 1.0, dot(n1, normalize(lampDir() - dir))) * smoothstep(0.999, 0.97, dot(n0, n1)));
      rib *= exp(-z / 260.0);
    }
    if (win > 0.0) {                                                                                                              // в мелких гранях окно рассыпалось бы углями: видно его там, где грань ровна
      float w = uRes.y * 0.040, same = 0.001, all8 = 0.002; vec3 a = normalAt(p, d); for (int i = 0; i < 8; i++) { ivec2 c = p + ivec2(vec2(cos(float(i) * 0.7854 + 0.3), sin(float(i) * 0.7854 + 0.3)) * w); float dc = depthAt(c); if (abs(linZ(dc) - z) < 6.0 + z * 0.08) { all8 += 1.0; same += smoothstep(0.82, 0.95, dot(normalAt(c, dc), a)); } }
      win *= smoothstep(0.34, 0.56, same / all8);
    }
    col = hue(k) * q * shade; col = max(col, BONE * 0.27 * rib * (1.0 - uDay));
    // живой огонь рядом — единственное, что здесь греет: пол и вещи под ним теплеют
    vec3 P = uEye + ray * z; float hot = 0.0; for (int i = 0; i < 8; i++) { vec3 v = uLights[i].xyz - P; float a = max(0.0, 1.0 - dot(v, v) / max(uLights[i].w * uLights[i].w, 1.0)); hot += uLightK[i] * a * a; }
    if (k != 5) col = mix(col, col * vec3(1.18, 0.86, 0.52), clamp(hot * 0.9, 0.0, 0.7) * (1.0 - 0.8 * uDay));
    vec3 lamp = mix(BONE * (0.25 + 0.60 * uLit), BONE, uDay);                                                                       // что отражает лоск: светлое небо павильона, ночью — потолок
    if (k != 5) col = mix(col, lamp, gloss * mix(0.30, 0.42, uDay)); col = mix(col, mix(CANDLE, BONE * 1.0, uDay), win * mix(0.96, 0.88, uDay));                          // окно №3: днём — светлое, ночью горит
    if (k == 6) col = mix(col, max(col, GREEN * uGlow), (1.0 - uDay) * (1.0 - 0.85 * smoothstep(0.10, 0.55, q)));                            // краска светится, когда светить больше некому
    float fog = 1.0 - exp(-pow(z / (ground ? 1000.0 : 2300.0), 1.5)); col = mix(col, mix(pageAt(vec3(dir.x, 0.0, dir.z)) * 0.80, sky, uDay), fog * mix(0.85, 1.0, uDay) * (k == 8 ? mix(0.4, 1.0, smoothstep(600.0, 1500.0, z)) : 1.0));
  }
  // огонь края виден всегда: где холм его закрыл, по гребню идёт нитка
  if (!warmInk(s) || air) {
    int g = uRes.y > 620.0 ? 3 : 2; bool hit = false; for (int i = 1; i <= g; i++) { ivec2 c = inFrame(p - ivec2(0, i)); vec4 b = texelFetch(uScene, c, 0); float db = depthAt(c), zb = linZ(db); if (db < 1.0 && floorInk(b) && zb > 90.0 && (air || z > zb * 1.4 + 60.0) && (air || floorInk(s))) { float t = rimAt(ray.xz) / max(length(ray.xz), 1e-3); if (t < 5200.0 && zb < t && (air || z > t * 0.98)) hit = true; } }
    if (hit) { int w = int(uRes.y * 0.024); for (int i = -1; i < 2; i += 2) { ivec2 c = inFrame(p + ivec2(i * w, -(w * 3) / 4 - g)); if (depthAt(c) >= 1.0 || linZ(depthAt(c)) > 1.5 * linZ(depthAt(p - ivec2(0, g)))) hit = false; } }
    if (hit) col = CANDLE;
  }
  // потолок: плоские светильники
  if (uDay < 0.95) {
    float best = air ? 1e9 : z, halo = 0.0; vec3 inv = 1.0 / (ray + vec3(1e-5)), face = vec3(-1.0);
    for (int i = 0; i < ${LAMP.N}; i++) {
      if (float(i) >= uLampN) break; vec3 C = uLamp[i].xyz - uEye, t0 = (C - uPane) * inv, t1 = (C + uPane) * inv, lo = min(t0, t1), hi = max(t0, t1); float a = max(lo.x, max(lo.y, lo.z)), b = min(hi.x, min(hi.y, hi.z)), w = uLamp[i].w;
      if (w > 0.01) { float c = max(dot(dir, normalize(C)), 0.0); halo += w * pow(c, 34.0) * 0.075; }
      if (b > a && a > 0.0 && a < best) { best = a; vec3 H = abs(ray * a - C) / uPane; bool low = lo.y >= max(lo.x, lo.z) - 1e-4; float rimW = low ? smoothstep(1.0, 0.90, max(H.x, H.z)) : 0.0; face = low ? mix(BONE * mix(0.13, 0.40, w), BONE * mix(0.20, 1.0, w), smoothstep(0.0, 0.5, rimW)) : BONE * mix(0.10, 0.42, w); }
    }
    if (air) col += BONE * halo * (1.0 - uDay); if (face.x >= 0.0) col = mix(col, mix(face, sky, 1.0 - exp(-pow(best / 1500.0, 2.0))), clamp((1.0 - uDay) * 2.2, 0.0, 1.0));
  }
  o = vec4(col + th * 0.012, 1.0);
}
`;
// сглаживание краёв (Т. Лоттс, FXAA): лесенка на гладком видна, в растре её прятала точка
const AA = `
uniform sampler2D uPrint;
float y3(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
void main() {
  vec2 x = 1.0 / uRes, q = gl_FragCoord.xy * x; vec3 m = texture(uPrint, q).rgb; float a = y3(texture(uPrint, q + vec2(-1.0, 1.0) * x).rgb), b = y3(texture(uPrint, q + vec2(1.0, 1.0) * x).rgb), c = y3(texture(uPrint, q + vec2(-1.0, -1.0) * x).rgb), d = y3(texture(uPrint, q + vec2(1.0, -1.0) * x).rgb), e = y3(m);
  float lo = min(e, min(min(a, b), min(c, d))), hi = max(e, max(max(a, b), max(c, d))); if (hi - lo < 0.018) { o = vec4(m, 1.0); return; }
  vec2 g = vec2(-((a + b) - (c + d)), (a + c) - (b + d)); g = clamp(g / (min(abs(g.x), abs(g.y)) + max((a + b + c + d) * 0.03125, 0.0078)), -8.0, 8.0) * x;
  vec3 A = 0.5 * (texture(uPrint, q - g / 6.0).rgb + texture(uPrint, q + g / 6.0).rgb), B = 0.5 * A + 0.25 * (texture(uPrint, q - g * 0.5).rgb + texture(uPrint, q + g * 0.5).rgb); float l = y3(B);
  o = vec4(l < lo || l > hi ? A : B, 1.0);
}
`;
// ── что чем отлито ── по одной постройке на сторону: КИНОВАРЬ и хромакей (её потом заменят); место — в осях мира, имён-близнецов по две-три
export const ONE = [['«Линия»', 15389, 21978, 5], ['библиотека у моря', 13783, 21870, 4], ['долгострой с краном', 18754, 2569, 5], ['серверный ангар', 11967, 1527, 4], ['стеклянная башня', 1685, 9804, 5], ['стеклянная башня', 1788, 9302, 4], ['экран-фасад', 23508, 15375, 5], ['стеклянная пагода', 23508, 8851, 4]];
const FEW = { '«огурец»': 1, 'серверный ангар': 2, 'библиотека у моря': 0, 'стеклянная башня': 0, 'стеклянная пагода': 0 };
const NAMES = new Map(), named = s => { if (NAMES.has(s)) return NAMES.get(s); let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0; h = [0, 1, 0, 2, 0, 3][h % 6]; NAMES.set(s, h); return h; };   // прочим — по имени, раз и навсегда
export function paintOf(S, W = [0, 0]) { const at = S.at || [0, 0], q = ONE.find(([n, x, z]) => n === S.name && Math.hypot(at[0] + W[0] - x, at[1] + W[1] - z) < 90); return q ? q[3] : FEW[S.name] ?? named(S.name || ''); }
const DRIP = ['n = 0.62 * bqn(vec2(u * 0.07, B.y * 0.035)) + 0.38 * bqn(vec2(u * 0.24 + 7.0, B.y * 0.1)) - 0.5', 'n = 0.55 * bqn(vec2(u * 0.05, 3.0)) + 0.9 * pow(bqn(vec2(u * 0.33, 11.0)), 3.0) - 0.5'];   // срез — каплями
const EMBER = ['return bqh(floor(vec2(p.x * 0.83 + p.y * 1.13, y) * 0.14)) < far ? vec4(1.0, 0.4, id, 1.0) : vec4(0.9, 0.6, id, 0.0);', 'return bqh(floor(vec2(p.x * 0.83 + p.y * 1.13, y) * 0.14)) < 0.55 * far ? vec4(0.6, 0.8, id, 0.0) : vec4(0.9, 0.6, id, 0.0);'];   // срез вдали тлеет КИНОВАРЬЮ: кость на белом не видна
// сплошная кость и ночь у форм — тоже отливка: со светом и тенью; своё светит только то, у чего есть свой свет
const CASTED = ['    o = vec4(t, code, id, code > 0.5 && (code < 0.7 || vAtt.w > 1.5) ? 0.0 : 1.0);\n', '    o = vec4(t, code, id, code > 0.5 && (code < 0.7 || vAtt.w > 1.5) ? 0.0 : 1.0);\n    if (code < 0.43 && vAtt.w < 0.01) o = lookInk(o, n, TONE, 1.0, 1.0, code, -1.0);\n'];
// пластик в огне кланяется: верх тяжелеет, валится набок и оседает — чем выше, тем дальше. Куда — решает место: соседние точки идут вместе, и вещь не рвётся
const BOW = `uniform float uBurn, uFront; uniform vec2 uWorld;
vec3 bow(vec3 p, vec4 B) {
  if (uBurn < 0.5 || B.w < -0.5 || B.z < 5.0) return p;
  float k = clamp((uFront - B.x) / (${BURN_LAG.toFixed(1)} + B.z), 0.0, 1.2), y = clamp(B.y / B.z, 0.0, 1.0), s = smoothstep(0.02, 0.85, k) * (1.0 - clamp(B.w / B.z, 0.0, 1.0)); vec2 q = p.xz + uWorld; float a = 3.2 * sin(q.x * 0.0031 + 1.0) + 3.2 * cos(q.y * 0.0027);
  p.xz += vec2(cos(a), sin(a)) * B.z * 0.44 * s * y * y; p.y -= B.z * 0.13 * s * y * y * y; return p;
}
void main() {`;
// счёт огней и тени — один на точку: шейдер сцены отдаёт его рисовке
const ONCE = { solid: ['  float l = uAmb + greySky(vW, n) + uSun * (0.42 + 0.98 * ndl) * sh + pointLightsS(vW, n);\n', '  PTL = pointLightsS(vW, n); float l = uAmb + greySky(vW, n) + uSun * (0.42 + 0.98 * ndl) * sh + PTL;\n'], model: ['  float l = uAmb + greySky(vW, n) + uSun * sw * shadowAt(vW + n * 0.7 + uSunDir * 0.5) + pointLightsN(vW, n);\n', '  SHD = shadowAt(vW + n * 0.7 + uSunDir * 0.5); PTL = pointLightsN(vW, n); float l = uAmb + greySky(vW, n) + uSun * sw * SHD + PTL;\n'], terrain: ['  float lum = curve(tone * (uAmb + greySky(vW, n) + uSun * direct + pointLights(vW))', '  PTL = pointLights(vW); float lum = curve(tone * (uAmb + greySky(vW, n) + uSun * direct + PTL)'] };
const PATCH = { solidVS: [['void main() { vW = aPos;', BOW + ' vec3 P = bow(aPos, aBurn); vW = P;'], ['gl_Position = uVP * vec4(aPos, 1.0); }', 'gl_Position = uVP * vec4(P, 1.0); }']], modelVS: [['void main() {', BOW.replace('uBurn, uFront;', 'uBurn;')], ['  vW = p; vN = aNrm;', '  p = bow(p, aBurn); vW = p; vN = aNrm;']],
  solid: [['uniform sampler2D uAtlas;\n', '#define THING\nuniform sampler2D uAtlas;\n'], DRIP, EMBER, ONCE.solid], model: [['uniform float uHatch;\n', '#define FORM\nuniform float uHatch;\n'], DRIP, EMBER, CASTED, ONCE.model], terrain: [['uniform vec4 uNR;\n', 'uniform vec4 uNR;\nuniform vec4 uToneRect;\n'], ONCE.terrain] };

const nightOf = F => { const q = F.now || {}; return q.night ?? (F.night ? 1 : 0); }, LIT = new Float32Array(32), LITK = new Float32Array(8);
// срезанный литник — на верхушке каждой постройки: пенёк, за который отливку вынимали из формы. Набор — один на сцену, собирается с первым её кадром; в пожаре его нет: верх течёт первым
function sprues(R, F) {
  if (R.w < 16) return; let q = R.models.get('sprue');
  if (!q) { const m = new Mesh(); for (const S of R.solids) if (S.top && S.box && S.vol && !S.memory && S.box[0] > 14) { const r = Math.max(1.5, Math.min(6.5, S.box[0] * 0.07)), [x, y, z] = S.top; m.push().move(x, y - 0.3, z).lathe([[r * 1.7, 0], [r * 1.6, r * 0.35], [r, r * 0.6], [r * 0.9, r * 2.1]], 10, { tone: 0.9, code: 0, emis: -1 - paintOf(S, F.world), cap: 'u' }).pop(); } R.setModel('sprue', m.out()); q = R.models.get('sprue'); }
  q.on = F.front === undefined;
}
const make = K => { const gl = K.gl; roomDrop(); let film = null; return {
  scene(gl, u, F, S) {
    if (!S && u.uTone) sprues(K.R, F);
    if (S) { gl.uniform1f(u.uObj, paintOf(S, F.world)); const b = S.box || [20, 40, 8, 0]; gl.uniform4f(u.uBox, b[0], b[1], b[2], b[3]); gl.uniform1f(u.uTexel, b[4] || 1); return; }
    const W = F.was || F; if (u.uLights && W.lights) { gl.uniform4fv(u.uLights, (u.uOwn && W.lightsS) || W.lights); gl.uniform1fv(u.uLightK, (u.uTone && W.lightG) || W.lightK); }            // вещам — живые огни как есть: фонари к ним приходят своим рядом
    gl.uniform4fv(u.uLamp, room.floor); gl.uniform1f(u.uLampN, room.on); gl.uniform1f(u.uDay, room.day); gl.uniform1f(u.uHome, (F.now && F.now.house) ?? 1); gl.uniform4f(u.uGlass, F.tanX, F.tanY, K.R.w, K.R.h); gl.uniform2f(u.uNF, F.near, F.far);
  },
  print(F0) {
    const W = F0.was || F0, F = W.lights ? { ...F0, lights: W.lights, lightK: W.lightK } : F0, w = K.R.w, h = K.R.h, q = [Math.ceil(w / 4), Math.ceil(h / 4)], a = K.buf('a', ...q), pic = K.buf('print', w, h);
    K.run('ao', a, F, {}, { uRad: 34 }); K.blur(F, a, K.buf('b', ...q), 1);
    const p = K.prog('print'); gl.useProgram(p.p); gl.uniform4fv(p.u.uLamp, room.seen(F)); K.run('print', pic, F, { uAO: a }, { uLampN: room.view, uDay: room.day, uGlow: room.glow, uLit: room.lit, uPane: room.half });
    film = filmOf(film, F); if (film.on || (w < 16 && F.seam)) { const to = K.buf('pic', w, h, { linear: false }); K.run('aa', to, F, { uPrint: pic }); K.done({ ...F, wake: null, glitch: 0 }, to); K.run('film', null, F, { uPic: to }, film.nums || { uSeen: 1 }); return; }
    const to = K.sheet(F); K.run('aa', to, F, { uPrint: pic }); K.done(F, to);
  },
  drop() { roomDrop(); film = null; const q = K.R.models.get('sprue'); if (q) q.on = false; },
}; };
// лампа под потолком: тени лежат под вещами, часа суток нет. Ночью живому — свет ночи и ближние светильники
const light = F => {
  const n = nightOf(F); roomStep(F, n); const G = { sunDir: [-0.176, 0.977, 0.117], amb: 0.3 + n * ((F.amb ?? 0.3) - 0.3), sun: 0.7 + n * ((F.sun ?? 0.7) - 0.7), night: n > 0.5, shadows: true };
  if (n > 0.02 && F.lights && F.lightK) { const L = LIT, k = LITK; L.set(F.lights); k.set(F.lightK); room.alive(n).forEach(([x, y, z, w], i) => { const j = 7 - i; L.set([x, y, z, 235], j * 4); k[j] = Math.max(w * 0.95, 0); }); G.lights = L; G.lightK = k; G.lightsS = null; }
  return G;
};
export const CATALOG = { key: 'plastic', page: F => 1 - nightOf(F), smooth: true, ink: INK, card: CARD, patch: PATCH, passes: { ao: AO, blur: BLUR, print: PRINT, aa: AA, film: FILM }, light, make };
