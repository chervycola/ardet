// ═══════════════════════════════════════
// ПУСТАЯ РИСОВКА — с неё начинают свою (?look=blank): вещь отдаёт кадру тон и краску как есть, печать — порогом синего шума, ночью и костью. Ничего своего в ней нет, но всё, что
// обязана помнить любая, есть: луна с потёками и солнце, нитка огня по краю, сплошное тепло, надписи, живое и память прежней рукой, ткань шва.
// ═══════════════════════════════════════
const INK = `
// o0 — что отдал бы прежний шейдер: r — тон на свету, g — сплошная краска (0 — тоном; 0,2 НОЧЬ, 0,4 КОСТЬ, 0,6 СВЕЧА, 0,8 КИНОВАРЬ), b — номер грани, a — вести ли контур
// n — нормаль; tone — краска до света; l — свет; sh — тень (1 — на свету); code — та же сплошная краска
// obj — что это: от 0 — постройка (её число uObj), −1 — форма, −2 — земля, −3 — вода. Своё в канале g — от 13 до 23 из 255
vec4 lookInk(vec4 o0, vec3 n, float tone, float l, float sh, float code, float obj) { return o0; }
`;
const PRINT = `
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); vec4 s = texelFetch(uScene, p, 0); float d = depthAt(p); vec3 col = NIGHT;
  if (byHand(s)) { o = vec4(NIGHT, 1.0); return; }                                                 // живое и память лягут поверх сами (K.done)
  if (d >= 1.0) { int m = skyInk(p, normalize(rayOf(gl_FragCoord.xy))); col = m == 1 ? CANDLE : m == 2 ? CINN : m == 3 ? BONE : NIGHT; }
  else if (warmInk(s)) col = s.g > 0.7 ? CINN : CANDLE;
  else if (s.g > 0.1) col = s.g > 0.3 ? BONE : NIGHT;
  else col = s.r * exp(-linZ(d) / uFogD) > nz(p) ? BONE : NIGHT;
  o = vec4(col, 1.0);
}
`;
export default { key: 'blank', ink: INK, passes: { print: PRINT }, page: 0,
  make: K => ({ print(F) { const to = K.sheet(F); K.run('print', to, F); K.done(F, to); } }) };
