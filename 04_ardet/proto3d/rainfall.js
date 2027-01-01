// ═══════════════════════════════════════
// ДОЖДЬ В КАДРЕ — последняя печатная форма: ложится поверх готового оттиска, в точках его же растра. Когда и сколько — weather.js.
//   Подлинник — ЛИНИЕЙ: косой офортный штрих, как у Хиросигэ, с рваными концами; падает быстро. Оттиск — вертикальный пунктир, чуть мимо самого себя (вторая
//   форма пеплом на две точки вправо), и падает втрое медленнее (слово автора 22.11): капля видна каплей (канон — world_cells.js rain-first, rain-copy).
//   Краска капли — обратная тому, что под ней: по ночи кость, по кости ночь — как режут дождь по доске. Тёплого дождь не закрывает: тепло не растрируется,
//   значит, растром и не смывается.
//   КАРТА КРЫШ — глубина мира сверху (render.js R.roofs): где капля кончится. Под навесом сухо, в отверстие купола льёт — отдельно ничего не прописано.
//   ГЛАДЬ — лужи и мокрая земля: в шейдерах сцены (WET_GLSL). У подлинника в луже голубое небо, «которого над миром больше нет» (IRONY_DEVICES И-11); отражение не
//   копируется, и у оттиска вместо неба — бензиновая плёнка (oilfilm.js; слово автора 01.01.2027: дождь токсичный).
// Записка — weave/SKY_3D_2026-12-31.md.
// ═══════════════════════════════════════
export const ROOF = { SIZE: 512, R: 360, DEEP: 2400, MOVE: 80 };       // карта крыш: точек, полуширина, глубина, на сколько отойти, чтобы перечертить
export const DRYN = 4;                                                 // сухие круги: костёр городка, костёр W, взошедший Сол
export const BLUE = [104, 156, 190];                                   // голубое дневного неба — только в луже подлинника
export const DAY_CODE = 0.66;                                          // краска кадра сцены: отражённое дневное небо (r — облако)
export const POOL = { CELL: 95, SHARE: 0.34, ROAD: 0.5 };              // лужи: клетка мира, доля клеток с лужей — на земле и на дороге

// ── что мокро ── (земля, постройки, формы). uWet: насколько мокро; сила дождя; часы, с; 1 — вода подлинника. Нужны bqh, bqn, uWorld из BURN_GLSL
export const WET_GLSL = `
uniform vec4 uWet;                                                   // w — целая часть: 1 — вода подлинника; дробная — серый свет дождя
uniform highp sampler2D uRoof;
uniform mat4 uRoofMat;
uniform vec3 uRoofY;                                                 // верх карты, её глубина, есть ли она
uniform vec4 uDryAt[${DRYN}];                                          // сухие круги: x, z, радиус, до какой высоты
float roofY(vec2 p) {
  vec2 s = (uRoofMat * vec4(p.x, 0.0, p.y, 1.0)).xy;
  if (uRoofY.z < 0.5 || s.x <= 0.0 || s.x >= 1.0 || s.y <= 0.0 || s.y >= 1.0) return -1e5;
  return uRoofY.x - textureLod(uRoof, s, 0.0).r * uRoofY.y;
}
float openSky(vec3 w) {                                              // 1 — над точкой небо, 0 — крыша или жар огня
  for (int i = 0; i < ${DRYN}; i++) if (uDryAt[i].z > 0.0 && distance(w.xz, uDryAt[i].xy) < uDryAt[i].z) return 0.0;
  return roofY(w.xz) > w.y + 2.6 ? 0.0 : 1.0;
}
// серый свет дождя — рассеянное небо: верху весь, стене треть, а под крышу и внутрь он не заходит (там не светлее, чем всухую)
float greySky(vec3 w, vec3 n) {
  float g = fract(uWet.w); if (g < 0.004) return 0.0;
  vec3 q = w + (n.y > 0.5 ? vec3(0.0) : vec3(n.x, 0.0, n.z) * 5.0);
  return roofY(q.xz) > q.y + 2.6 ? 0.0 : g * (0.34 + 0.66 * max(n.y, 0.0));
}
// насколько темнее мокрое: верх вещи — ровно, стена — потёками сверху (дождь сечёт её, если перед ней открыто). run — сколько потёков: у постройки — все, у вещи нет: на ней бывают слова.
// Потёк гуще того же штриха на одну ступень, край рваный, книзу сходит
float wetTone(vec3 w, vec3 n, float run) {
  float up = smoothstep(0.25, 0.7, n.y), k = smoothstep(0.03, 0.5, uWet.x);
  if (up > 0.5) return openSky(w) > 0.5 ? 1.0 - 0.24 * k : 1.0;
  if (n.y < -0.3) return 1.0;
  if (openSky(w + vec3(n.x, 0.0, n.z) * 4.0) < 0.5) return 1.0;
  if (run < 0.5) return 1.0 - 0.09 * k;
  float a = abs(n.z) > abs(n.x) ? w.x + uWorld.x : w.z + uWorld.y, rag = bqn(vec2(a * 2.6, w.y * 0.7)) - 0.5, s = bqn(vec2(a * 0.42 + 0.5 * rag, w.y * 0.05)), s2 = bqn(vec2(a * 0.13 + 9.0, w.y * 0.022 + 4.0));
  return 1.0 - k * (0.05 + 0.13 * smoothstep(0.38, 0.72, 0.55 * s + 0.45 * s2 + 0.28 * rag));
}
// дневное небо в воде: зеркало настоящее, неба над ним нет. Отдаёт облако, 0…1
float dayTone(vec3 w, vec3 eye) {
  vec3 v = normalize(w - eye); vec2 q = v.xz / max(-v.y, 0.05) * 1.15 + vec2(uWet.z * 0.02, 5.0);
  float n = 0.56 * bqn(q * 2.0) + 0.29 * bqn(q * 4.5 + 7.0) + 0.15 * bqn(q * 10.0 + 3.0);                    // облака мелкие, голубого — четыре пятых: лужа читается небом, а не бумагой
  return smoothstep(0.55, 0.72, n);
}
`;
// ── лужа ── клетка мира POOL.CELL: место, полуоси, поворот, порог наполнения — от номера клетки; глубокие наполняются первыми и сохнут последними. Тот же счёт —
// poolAt ниже (шаг странника по воде)
export const POOL_GLSL = `
// x — глубже нуля: в воде (доля до кромки), y — насколько полна
vec2 pool(vec2 w, float wet, float flat1) {
  vec2 c = floor(w / ${POOL.CELL.toFixed(1)}); float h = bqh(c + 1.3);
  if (h > ${POOL.SHARE}) return vec2(-1.0, 0.0);
  vec2 m = (c + 0.5 + (vec2(bqh(c + 3.1), bqh(c + 5.7)) - 0.5) * 0.44) * ${POOL.CELL.toFixed(1)};
  float rx = 9.0 + 15.0 * bqh(c + 7.9), a = bqh(c + 2.2) * 6.2832, ry = rx * (0.42 + 0.3 * bqh(c + 4.4)), th = 0.12 + 0.5 * bqh(c + 9.4), f = clamp((wet - th) / 0.3, 0.0, 1.0);
  if (f <= 0.0) return vec2(-1.0, 0.0);
  vec2 d = w - m; d = vec2(d.x * cos(a) + d.y * sin(a), d.y * cos(a) - d.x * sin(a)) / vec2(rx, ry);
  float e = length(d) + (bqn(w * 0.11) - 0.5) * 0.7 + (bqn(w * 0.37 + 5.0) - 0.5) * 0.18 + (1.0 - flat1) * 9.0;
  float q = max(0.0, 1.0 - f / 0.22);                                // высыхая, лужа сходит на нет, а не пропадает разом
  return vec2(0.42 + 0.58 * f - 0.86 * q * q - e, f);
}
`;
// то же, что pool, для проверок и ног: w — точка мира (x, y·ZS)
const fr = v => v - Math.floor(v);
export function bqh(x, y) { let a = fr(x * 0.1031), b = fr(y * 0.1030); const d = a * (b + 33.33) + b * (a + 33.33); a += d; b += d; return fr((a + b) * a); }
const bqn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v), l = (a, b, k) => a + (b - a) * k; return l(l(bqh(i, j), bqh(i + 1, j), su), l(bqh(i, j + 1), bqh(i + 1, j + 1), su), sv); };
export function poolAt(x, y, wet) {
  const C = POOL.CELL, i = Math.floor(x / C), j = Math.floor(y / C); if (bqh(i + 1.3, j + 1.3) > POOL.SHARE) return -1;
  const mx = (i + 0.5 + (bqh(i + 3.1, j + 3.1) - 0.5) * 0.44) * C, my = (j + 0.5 + (bqh(i + 5.7, j + 5.7) - 0.5) * 0.44) * C, rx = 9 + 15 * bqh(i + 7.9, j + 7.9), a = bqh(i + 2.2, j + 2.2) * 6.2832, ry = rx * (0.42 + 0.3 * bqh(i + 4.4, j + 4.4)), th = 0.12 + 0.5 * bqh(i + 9.4, j + 9.4), f = Math.max(0, Math.min(1, (wet - th) / 0.3));
  if (f <= 0) return -1;
  const dx = x - mx, dy = y - my, u = (dx * Math.cos(a) + dy * Math.sin(a)) / rx, v = (dy * Math.cos(a) - dx * Math.sin(a)) / ry;
  const q = Math.max(0, 1 - f / 0.22); return 0.42 + 0.58 * f - 0.86 * q * q - (Math.hypot(u, v) + (bqn(x * 0.11, y * 0.11) - 0.5) * 0.7 + (bqn(x * 0.37 + 5, y * 0.37 + 5) - 0.5) * 0.18);
}

// ── капли ── каждая — точка мира, а не экрана: идёшь — проходишь мимо неё. Окно ходит за глазом, капля, вышедшая снизу, возвращается сверху в другом месте
const HEAD = `#version 300 es
precision highp float; precision highp int;
uniform mat4 uVP; uniform vec3 uEye; uniform vec2 uRes, uAt;           // uAt — середина сцены в мире
uniform highp sampler2D uRoof; uniform mat4 uRoofMat; uniform vec3 uRoofY; uniform vec4 uDryAt[${DRYN}];
float roofY(vec2 p) {
  vec2 s = (uRoofMat * vec4(p.x, 0.0, p.y, 1.0)).xy;
  if (uRoofY.z < 0.5 || s.x <= 0.0 || s.x >= 1.0 || s.y <= 0.0 || s.y >= 1.0) return -1e5;
  return uRoofY.x - textureLod(uRoof, s, 0.0).r * uRoofY.y;
}
const vec4 OFF = vec4(2.0, 2.0, 2.0, 1.0);
`;
const DROP_VS = HEAD + `
layout(location=0) in vec4 aS;
uniform vec4 uBox;                                                    // полуширина окна, сколько под глазом, высота окна, длина капли
uniform vec4 uFall;                                                   // сколько пройдено, доля капель, 1 — линией, сдвиг второй формы (точек)
uniform vec4 uSlant;                                                  // снос на единицу высоты (x, z), точек на единицу длины на расстоянии 1, —
out float vA; flat out float vL; flat out float vS;
void main() {
  gl_Position = OFF; vA = 0.0; vL = 1.0; vS = aS.w;
  float pick = fract(aS.w * 7.31 + aS.x * 3.7); if (pick >= uFall.y) return;
  float B = uBox.x, H = uBox.z, y0 = uEye.y - uBox.y, q = (aS.y * H - uFall.x * (0.84 + 0.32 * aS.w) - y0) / H, cyc = floor(q), y = y0 + (q - cyc) * H;
  vec2 w = fract(vec2(aS.x, aS.z) + cyc * vec2(0.7548777, 0.5698403)) * 2.0 * B, e = uEye.xz + uAt;
  vec2 p = e + mod(w - e + B, 2.0 * B) - B - uAt - uSlant.xy * (y - uEye.y);
  float top = roofY(p); if (y < top) return;
  float L = uBox.w * (0.7 + 0.6 * fract(aS.x * 11.3 + cyc * 0.31));
  for (int i = 0; i < ${DRYN}; i++) if (uDryAt[i].z > 0.0 && distance(p, uDryAt[i].xy) < uDryAt[i].z && y < uDryAt[i].w) return;
  vec2 lean = uSlant.xy + (uFall.z > 0.5 ? (vec2(aS.z, aS.x) - 0.5) * 0.05 : vec2(0.0));       // у линии — своя рука: две доски Хиросигэ стоят чуть врозь
  vec4 a = uVP * vec4(p.x, y, p.y, 1.0), b = uVP * vec4(p.x - lean.x * L, y + L, p.y - lean.y * L, 1.0);
  if (a.w < 6.0 || b.w < 6.0) return;
  vec2 sa = (a.xy / a.w * 0.5 + 0.5) * uRes, sb = (b.xy / b.w * 0.5 + 0.5) * uRes;
  if (uFall.z < 0.5) { float x = floor(sa.x) + 0.5; sa = vec2(x, floor(sa.y)); sb = vec2(x, clamp(floor(sb.y), sa.y + 2.0, sa.y + 18.0)); }   // пунктир стоит отвесно, по точкам кадра
  vec2 d = sb - sa; float l = max(length(d), 1e-3); d /= l;
  float wide = clamp(uSlant.z * (uFall.z > 0.5 ? 0.045 : 0.05) / a.w, 1.0, uFall.z > 0.5 ? 1.6 : 2.0);
  vec2 n = vec2(-d.y, d.x), s = mix(sa, sb, float(gl_VertexID & 1)) + n * (float(gl_VertexID >> 1) - 0.5) * wide + vec2(uFall.w, -0.5 * uFall.w);
  vA = float(gl_VertexID & 1) * l; vL = l;
  gl_Position = vec4(s / uRes * 2.0 - 1.0, mix(a.z / a.w, b.z / b.w, float(gl_VertexID & 1)), 1.0);
}`;
// краска капли по тому, что под ней; тёплое и киноварь она не закрывает
const INK_GLSL = `
uniform sampler2D uScene; uniform highp sampler2D uDepth; uniform float uShut;
const vec3 NIGHT = vec3(13.0, 11.0, 10.0) / 255.0, BONE = vec3(217.0, 207.0, 184.0) / 255.0, ASH = vec3(138.0, 141.0, 143.0) / 255.0;
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
// веки закрывают и дождь (дуга — как у оттиска, render.js uWake)
bool shut() { if (uShut <= 0.001) return false; vec2 nd = gl_FragCoord.xy / vec2(textureSize(uDepth, 0)) * 2.0 - 1.0; return abs(nd.y) > (1.0 - uShut) * (1.0 - 0.2 * nd.x * nd.x); }
// светло ли под точкой: −1 — сюда не ложится
float under(ivec2 p, float z) {
  if (shut()) return -1.0;
  float d = texelFetch(uDepth, p, 0).r; if (z > d) return -1.0;
  vec4 s = texelFetch(uScene, p, 0); if (s.g > 0.5 && s.g < 0.9) return s.g > 0.64 && s.g < 0.7 ? 0.0 : -1.0;
  if (d >= 1.0) return 0.0;
  return s.g > 0.9 ? s.r * 0.5 : s.g > 0.3 ? 1.0 : s.g > 0.1 ? 0.0 : s.r;
}
`;
const DROP_FS = HEAD.replace(/const vec4 OFF[^\n]*\n/, '') + INK_GLSL + `
in float vA; flat in float vL; flat in float vS;
uniform vec4 uFall; uniform vec2 uWear; out vec4 o;
void main() {
  if (uFall.z > 0.5) { float e = min(vA, vL - vA) / vL; if (hash(vec2(floor(vA / 5.0), vS * 97.0)) > 0.35 + e * 9.0) discard; }         // линия рвётся к концам
  else if (mod(vA, 4.0) >= uWear.x || hash(vec2(vS * 61.0, 3.0)) < uWear.y) discard;              // пунктир; доска снашивается (поздние оттиски «Ливня над Син-Охаси» — почти без дождя)
  float u = under(ivec2(gl_FragCoord.xy), gl_FragCoord.z); if (u < 0.0) discard;
  o = vec4(uFall.w > 0.5 ? ASH : u > 0.5 ? NIGHT : BONE, 1.0);
}`;
// ── всплеск ── там, где капля кончилась: кольцо лёжа и брызг стоймя; место — по карте крыш: шляпка столба, край чаши, крыша, земля
const SPLASH_VS = HEAD + `
layout(location=0) in vec4 aS;
uniform vec4 uSpl;                                                    // часы, доля, полуширина, срок одного
uniform vec4 uLake;                                                   // озеро: капли лежат шариками (x, z, полуоси); полуось 0 — озера нет
uniform vec2 uWear;                                                   // x: 1 — подписчику «Дейли-Портик» капель не видно, один всплеск: брызг стоймя и кольцо толще
out vec2 vU; flat out float vAge; flat out float vBead; flat out float vUp;
void main() {
  gl_Position = OFF; vU = vec2(0.0); vAge = 0.0; vBead = 0.0; vUp = 0.0;
  if (fract(aS.w * 5.17 + aS.z * 2.9) >= uSpl.y) return;
  float c = uSpl.x / uSpl.w + aS.w * 31.0, n = floor(c), age = c - n, B = uSpl.z;
  vec2 w = fract(vec2(aS.x, aS.y) + n * vec2(0.7548777, 0.5698403)) * 2.0 * B, e = uEye.xz + uAt, p = e + mod(w - e + B, 2.0 * B) - B - uAt;
  for (int i = 0; i < ${DRYN}; i++) if (uDryAt[i].z > 0.0 && distance(p, uDryAt[i].xy) < uDryAt[i].z) return;
  float y = roofY(p); if (y < -9e4) return;
  if (uLake.z > 0.0 && length((p - uLake.xy) / uLake.zw) < 1.0) { vBead = 1.0; }
  float r = vBead > 0.5 ? 0.42 : 0.35 + 1.75 * age;
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vU = q; vAge = age;
  vec4 a = uVP * vec4(p.x + q.x * r, y + 0.14, p.y + q.y * r, 1.0);
  if (uWear.x > 0.5 && vBead < 0.5) { vUp = 1.0; if (age < 0.32) { vUp = 2.0; vec2 side = normalize(vec2(uVP[0][0], uVP[2][0])) * q.x * 1.1; a = uVP * vec4(p.x + side.x, y + 0.1 + (q.y * 0.5 + 0.5) * 2.7 * sin(age / 0.32 * 3.1416), p.y + side.y, 1.0); } }
  if (a.w < 5.0) return;
  a.z -= 0.0006 * a.w * 0.02; gl_Position = a;
}`;
const SPLASH_FS = HEAD.replace(/const vec4 OFF[^\n]*\n/, '') + INK_GLSL + `
in vec2 vU; flat in float vAge; flat in float vBead; flat in float vUp; out vec4 o;
void main() {
  float r = length(vU), f = fwidth(r);
  if (vBead > 0.5) { if (r > 0.95) discard; }
  else if (vUp > 1.5) { float h = vU.y * 0.5 + 0.5, x = abs(vU.x), w = max(fwidth(vU.x) * 0.75, 0.075), arm = step(h, 0.8) * step(abs(x - 0.82 * h * h), w); if (arm + step(length(vec2(x - 0.66, h - 0.95)), 0.08) < 0.5) discard; }
  else if (vUp > 0.5) { if (abs(r - 0.84) > max(f * 1.2, 0.09)) discard; if (hash(floor(gl_FragCoord.xy)) < vAge * vAge) discard; }
  else { if (abs(r - 0.86) > max(f * 0.75, 0.05)) discard; if (hash(floor(gl_FragCoord.xy)) < vAge * vAge) discard; }
  float u = under(ivec2(gl_FragCoord.xy), gl_FragCoord.z); if (u < 0.0) discard;
  o = vec4(u > 0.5 ? NIGHT : BONE, 1.0);
}`;
// ── завеса ── дальний дождь: три цилиндра вокруг глаза, клетками; вещь ближе цилиндра его закрывает. Крыш он не знает: он за ними
const VEIL_FS = HEAD.replace(/const vec4 OFF[^\n]*\n/, '') + INK_GLSL + `
uniform mat3 uCamRot; uniform vec2 uTan; uniform float uNear, uFar;
uniform vec4 uVeil;                                                   // часы, доля клеток, 1 — линией, кого не видно к краю (азимут пока не нужен)
uniform vec2 uLean; out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); float d = texelFetch(uDepth, p, 0).r, z = d >= 1.0 ? 1e9 : uNear * uFar / (uFar - d * (uFar - uNear));
  if (z < 250.0 || shut()) discard;
  vec2 nd = gl_FragCoord.xy / uRes * 2.0 - 1.0; vec3 v = uCamRot * vec3(nd * uTan, 1.0); float h = length(v.xz), far = z / h;
  if (h < 0.2) discard;
  vec2 az = v.xz / h; float a = atan(az.y, az.x) / 6.2831853 + 0.5, el = v.y / h, on = 0.0;
  for (int i = 0; i < 3; i++) {
    float D = i == 0 ? 270.0 : i == 1 ? 480.0 : 900.0; if (z * h < D) break;
    float N = floor(6.2831853 * D / (uVeil.z > 0.5 ? 7.0 : 6.0)), y = uEye.y + el * D, H = uVeil.z > 0.5 ? 70.0 : 26.0;
    float lean = dot(uLean, vec2(-az.y, az.x)), u = a * N - lean * y * N / (6.2831853 * D), c = floor(u), s = hash(vec2(c, float(i) * 17.0 + 3.0)), t = y / H + uVeil.x * (0.85 + 0.3 * s) + s * 9.0, r = floor(t);
    if (hash(vec2(c + 0.5, r + float(i) * 57.0)) > uVeil.y) continue;
    float f = fract(t), wide = 1.0 / max(fwidth(a * N), 1e-5);
    if (uVeil.z > 0.5) { if (f < 0.75 && abs(fract(u) - 0.5) * wide < 0.55) on = 1.0; }
    else if (f < 0.24 && abs(fract(u) - 0.5) * wide < 0.55 && mod(gl_FragCoord.y, 4.0) < 2.0) on = 1.0;
  }
  if (on < 0.5) discard;
  vec4 s = texelFetch(uScene, p, 0); if (s.g > 0.5 && s.g < 0.9) discard;
  float lit = d >= 1.0 ? 0.0 : s.g > 0.3 ? 1.0 : s.g > 0.1 ? 0.0 : s.r;
  o = vec4(lit > 0.5 ? NIGHT : BONE, 1.0);
}`;
const FULL_VS = `#version 300 es
void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
// ── молния ── ломаная из точек экрана: на негативе — чёрная (так и выходит на пластинке: эффект Клейдена), следом — кость, редеет. И двери, что она показала
const BOLT_VS = `#version 300 es
layout(location=0) in vec4 aP; uniform vec2 uRes; out float vK;
void main() { vK = aP.w; gl_Position = vec4(aP.xy / uRes * 2.0 - 1.0, aP.z, 1.0); }`;
const BOLT_FS = `#version 300 es
precision highp float; precision highp int;
` + INK_GLSL + `
in float vK; uniform vec3 uBolt; out vec4 o;                         // краска (0 — ночь, 1 — кость), сколько осталось, сквозь вещи ли
void main() {
  if (shut() || hash(floor(gl_FragCoord.xy / 2.0)) > uBolt.y * vK) discard;
  if (uBolt.z < 0.5 && gl_FragCoord.z > texelFetch(uDepth, ivec2(gl_FragCoord.xy), 0).r) discard;
  o = vec4(uBolt.x > 0.5 ? BONE : NIGHT, 1.0);
}`;

// числа окна капель: [полуширина, под глазом, высота, длина], сколько их
export const DROPS = { COPY: { SPEED: 36, SETS: [[78, 30, 96, 1.5, 900], [250, 60, 190, 2.1, 1500]] }, LINE: { SPEED: 250, SETS: [[90, 36, 130, 15, 520], [260, 70, 220, 26, 1500]] }, SPLASH: { N: 620, B: 120, COPY: 0.95, LINE: 0.42 } };

// крыша ли над головой: одна точка по карте крыш, ответ приходит через кадр-другой — кадр его не ждёт
const PROBE_FS = HEAD.replace(/const vec4 OFF[^\n]*\n/, '') + `
out vec4 o;
void main() { float n = 0.0; for (int i = 0; i < 5; i++) { vec2 d = i == 0 ? vec2(0.0) : 9.0 * vec2(float(i == 1) - float(i == 2), float(i == 3) - float(i == 4)); if (roofY(uEye.xz + d) > uEye.y + 5.0) n += 0.2; } o = vec4(n, 0.0, 0.0, 1.0); }`;
export function makeRain(gl, program) {
  let P = null, seeds = null, vao = null, boltVao = null, boltBuf = null, pr = null, cover = 0, when = -1e9; const clock = () => (typeof performance !== 'undefined' ? performance.now() : 0) / 1000;
  const MOST = Math.max(...Object.values(DROPS).flatMap(q => (q.SETS || []).map(s => s[4])), DROPS.SPLASH.N);
  const made = {}, SETS = [['drop', DROP_VS, DROP_FS], ['splash', SPLASH_VS, SPLASH_FS], ['veil', FULL_VS, VEIL_FS], ['bolt', BOLT_VS, BOLT_FS], ['probe', FULL_VS, PROBE_FS]];
  const next = () => { const q = SETS.find(([n]) => !made[n]); if (q) made[q[0]] = program(q[1], q[2]); return !q; };     // по одной за раз: кадр из-за них не встаёт. Отдаёт, все ли собраны
  const open = () => {
    if (P) return;
    while (!next()); P = made;
    const a = new Float32Array(MOST * 4); let s = 9176; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < a.length; i++) a[i] = r();
    vao = gl.createVertexArray(); gl.bindVertexArray(vao); seeds = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, seeds); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(0, 1);
    boltVao = gl.createVertexArray(); gl.bindVertexArray(boltVao); boltBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, boltBuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  };
  return {
    warm: next, get ready() { return !!P; }, get cover() { return cover; }, get coverAge() { return clock() - when; },      // coverAge — сколько секунд назад крыша ответила
    probe(F, T, now) {
      if (!P) return;
      if (!pr) {
        const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        const buf = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.bufferData(gl.PIXEL_PACK_BUFFER, 4, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        pr = { f, buf, out: new Uint8Array(4), sync: null, at: -1e9, p: P.probe };
      }
      if (pr.sync) {
        if (gl.getSyncParameter(pr.sync, gl.SYNC_STATUS) !== gl.SIGNALED) return;
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pr.buf); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, pr.out); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteSync(pr.sync); pr.sync = null; cover = pr.out[0] / 255; when = clock(); return;
      }
      if (now >= pr.at && now - pr.at < 0.25) return; pr.at = now;
      gl.bindFramebuffer(gl.FRAMEBUFFER, pr.f); gl.viewport(0, 0, 1, 1); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(pr.p.p); gl.uniform3fv(pr.p.u.uEye, F.eye); T.roof(pr.p.u, null); gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pr.buf); gl.bufferData(gl.PIXEL_PACK_BUFFER, 4, gl.STREAM_READ); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); pr.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    // F.air — что в воздухе (main.js airNow): { k — сила 0…1, line, t — часы, slant: [x, z], dry, lake, hide — капель не видно (купон), bolt }; T — { scene, depth, w, h, roof(u) }
    draw(F, T) {
      const A = F.air, sm = F.seam, wk = F.wake; if (!A) return;
      if (A.k > 0 || A.wet > 0 || A.ask) { open(); this.probe(F, T, A.t); }                                      // мокро — нога спрашивает, под крышей ли лужа; ask — вот-вот начнётся подлинник, а он идёт только над тем, кто под небом
      if (!(A.k > 0) && !A.bolt) return;
      if ((sm && sm[2] > 0.001 && sm[2] < 1.999) || (wk && (wk[1] > 1.5 || wk[2] > 1.5))) return;                 // ткань повернулась или кадр ещё собирается блоками — капель на нём нет
      open();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, T.w, T.h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, T.scene); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, T.depth);
      const px = (T.h / 2) / F.tanY, W = F.world || [0, 0], use = p => { gl.useProgram(p.p); const u = p.u; gl.uniformMatrix4fv(u.uVP, false, F.VP); gl.uniform3fv(u.uEye, F.eye); gl.uniform2f(u.uRes, T.w, T.h); gl.uniform2f(u.uAt, W[0], W[1]); gl.uniform1i(u.uScene, 4); gl.uniform1i(u.uDepth, 5); gl.uniform1f(u.uShut, wk ? wk[0] : 0); T.roof(u, A.dry); return u; };
      if (A.k > 0) {
        const D = A.line ? DROPS.LINE : DROPS.COPY, share = (A.share ?? A.k) * (sm ? 1 - sm[0] : 1), way = (A.t * D.SPEED) % 36000;
        if (!A.hide) {
          if (share > 0.06 && A.far !== 0) {
            const u = use(P.veil); gl.uniformMatrix3fv(u.uCamRot, false, new Float32Array([...F.right, ...F.up, ...F.fwd])); gl.uniform2f(u.uTan, F.tanX, F.tanY); gl.uniform1f(u.uNear, F.near); gl.uniform1f(u.uFar, F.far);
            gl.uniform4f(u.uVeil, A.t * (A.line ? 3.4 : 1.35), (A.line ? 0.34 : 0.3) * share * (A.far ?? 1), A.line ? 1 : 0, 0); gl.uniform2f(u.uLean, A.slant[0], A.slant[1]);
            gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3);
          }
          const u = use(P.drop); gl.bindVertexArray(vao); gl.uniform4f(u.uSlant, A.slant[0], A.slant[1], px, 0); { const w = A.wear || 0; gl.uniform2f(u.uWear, w < 0.25 ? 3 : w < 0.75 ? 2 : 1, 0.45 * w); }
          for (const twin of A.line ? [0] : [2, 0]) for (const [b, lo, h, l, n] of D.SETS) { gl.uniform4f(u.uBox, b, lo, h, l); gl.uniform4f(u.uFall, way, share * (twin ? 0.6 : 1), A.line ? 1 : 0, twin); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
        }
        const S = DROPS.SPLASH, u = use(P.splash); gl.bindVertexArray(vao); gl.uniform4f(u.uSpl, A.t % 3600, Math.min(1, share * 1.15), S.B, A.line ? S.LINE : S.COPY); gl.uniform4fv(u.uLake, A.lake || [0, 0, 0, 0]); gl.uniform2f(u.uWear, A.hide ? 1 : 0, 0);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, S.N);
      }
      const tris = A.bolt ? A.bolt.tris : [];                             // считаются тут: нужен взгляд этого кадра (F.VP)
      if (tris.length) {
        const u = use(P.bolt); gl.bindVertexArray(boltVao); gl.bindBuffer(gl.ARRAY_BUFFER, boltBuf);
        for (const [data, ink, left, over] of tris) { if (!data.length || !(left > 0)) continue; gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.uniform3f(u.uBolt, ink, left, over ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, data.length / 4); }
      }
      gl.bindVertexArray(null);
    },
  };
}
export const RAIN_SRC = { PROBE_FS, DROP_VS, DROP_FS, SPLASH_VS, SPLASH_FS, FULL_VS, VEIL_FS, BOLT_VS, BOLT_FS };   // проверке шейдеров
