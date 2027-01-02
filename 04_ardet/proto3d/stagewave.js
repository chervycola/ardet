// ═══════════════════════════════════════
// КРУГ ПО ЗЕМЛЕ — что видно с последнего ряда, когда бьёт барабан (сцена, ?stage=1; weave/STAGE_2027-01-01.md). Вспышек нет: прибавляется рисунка, а не света — средняя яркость кадра ходит на одну–пять сотых.
//   От ног странника по земле бежит круг, как по натянутой коже: линия, за ней — тень, и в тени перо нажимает сильнее: горизонтали втрое толще, а между ними на миг встают промежуточные, через половину и через четверть, — рисунка вчетверо больше. Тот же круг проходит
//   по стенам и стволам: штрих на миг гуще, и контур вещей вдвое толще. У нас круг от ног уже есть — у Сола, на вдохе (render.js solBeam), — этот его младший брат.
//   Сами горизонтали почти не сдвигаются (LIFT). Пробовал — вздуть землю на три с лишним ступени: красиво, но линии на ходу перебегают точки, и у каждой точки выходит не одна перемена на круг, а шесть; треть кадра мигала чаще трёх раз в секунду (замер 01.01.2027).
//   Теперь у точки перемена одна: рисунок лёг — и сошёл.
//   Не чаще двух раз в секунду, какой бы дробью ни били: следующий круг выходит не раньше, чем через полсекунды с лишним. Громче играют — сильнее и нажим пера по всей земле, но медленно, за полторы секунды (HEAR.slow).
// Ставится врезкой в тексты шейдеров (weave) и только на сцене: без ключа они прежние до буквы. Считает чистый модуль; печатает render.js.
// ═══════════════════════════════════════
import { ZS } from './terrain.js';
import { once } from './looks.js';

// GAP — с чего начинается следующий, с; FROM — от ног; SPEED — ед/с; LIFE — сколько живёт, с; N — сколько разом; RIM — гребень: вперёд и назад, ед. LIFT — на столько ступеней вздувается земля; PEN — на столько точек толще горизонталь; HALF, FOURTH — полутолщина
// промежуточных, точек; RING — полутолщина самой линии круга, ед. (вдали — не тоньше двух точек); DARK, LIT — на столько темнее земля и светлая стена и светлее тёмная; PRESS — нажим пера от громкости
export const WAVE = { GAP: 0.52, FROM: 34, SPEED: 330, LIFE: 1.5, N: 3, RIM: [14, 58], LIFT: 0.12, PEN: 1.5, HALF: 1.2, FOURTH: 0.8, RING: 2.1, DARK: 0.36, LIT: 1.2, PRESS: 0.45 };
export function makeWaves() {
  const L = [], rows = new Float32Array(WAVE.N * 4), eyes = new Float32Array(WAVE.N * 4); let seen = 0, last = -9;
  return { list: L, rows, eyes, press: 0,
    // t — часы мира, с; hear — что слышит мир (heard.js); hits — счёт ударов; x, y — где ноги, в мире
    step(t, hear, hits, x, y) { while (L.length && (t - L[0].t > WAVE.LIFE || t < L[0].t)) L.shift(); if (hits !== seen) { seen = hits; if (hear.hit > 0.5 && t - last >= WAVE.GAP) { last = t; L.push({ t, x, y, k: 0.6 + 0.4 * hear.level }); if (L.length > WAVE.N) L.shift(); } } this.press = hear.slow; },
    // строки шейдерам: середина в осях сцены, радиус, сила; оттиску — то же от глаза (eyes). cx, cy — середина сцены в мире, eye — глаз в её осях
    row(t, cx, cy, eye = [0, 0, 0]) { rows.fill(0); L.forEach((w, i) => { const a = t - w.t, u = a / WAVE.LIFE; rows.set([w.x - cx, (w.y - cy) * ZS, WAVE.FROM + WAVE.SPEED * a, w.k * Math.min(1, (1 - u) * 2.2)], i * 4); }); eyes.set(rows); for (let i = 0; i < eyes.length; i += 4) { eyes[i] -= eye[0]; eyes[i + 1] -= eye[2]; } return rows; } };
}
// гребень круга в точке: 1 — на самом гребне; спереди крутой, сзади пологий
const num = v => v.toFixed(3), CREST = name => `
uniform vec4 ${name}[${WAVE.N}];
float crest(vec2 w) {
  float s = 0.0;
  for (int i = 0; i < ${WAVE.N}; i++) { float d = distance(w, ${name}[i].xy) - ${name}[i].z, u = d > 0.0 ? 1.0 - d / ${num(WAVE.RIM[0])} : 1.0 + d / ${num(WAVE.RIM[1])}; if (u > 0.0) s = max(s, ${name}[i].w * u * u * (3.0 - 2.0 * u)); }
  return s;
}
`, GLSL = 'uniform float uPress;' + CREST('uWave');
const LINE = `float ringAt(vec2 w) { float s = 0.0; for (int i = 0; i < ${WAVE.N}; i++) { float d = distance(w, uWave[i].xy), f = fwidth(d); if (uWave[i].w > 0.06 && abs(d - uWave[i].z) < max(${num(WAVE.RING)} * uWave[i].w, 1.2 * f)) s = 1.0; } return s; }
`;
// контур вещи на гребне — вдвое толще: тот же скачок глубины (render.js POST_FS), только через точку
const BOLD = `  if (uEdges > 0.5 && !sky && !edge && s.a >= 0.5) {
    vec3 at = uCamRot * vec3(ndc * uTan, 1.0) * (uNear * uFar / (uFar - d * (uFar - uNear)));
    if (crest(at.xz) > 0.3) {
      float tol2 = 0.12 * (1.0 - d) + 4e-7;
      ivec2 O[4] = ivec2[4](ivec2(2, 0), ivec2(-2, 0), ivec2(0, 2), ivec2(0, -2));
      for (int i = 0; i < 4; i++) { ivec2 pn = clamp(p + O[i], ivec2(0), mx); float dn = texelFetch(uDepth, pn, 0).r, dp = texelFetch(uDepth, clamp(p - O[i], ivec2(0), mx), 0).r; if (dn - (2.0 * d - dp) > tol2 && dn - d > tol2) { code = dn >= 1.0 || lumOf(texelFetch(uScene, pn, 0)) < 0.5 ? 0.4 : 0.2; edge = true; } }
    }
  }
`, WATER = '  // вода: тёмная гладь, отражение неба, рябь; code=0.03 — из MODEL_FS\n';
// врезка в текст шейдера: узнаёт землю, постройки и формы по их строкам; прочие проходят как есть
export function weave(s) {
  const at = (a, b) => { s = once(s, a, b); };
  if (s.includes('float hs = hh / uStep, fw = fwidth(hs);')) {
    at('void main() {\n  if (inHole', GLSL + LINE + 'void main() {\n  float cr = crest(vW.xz), ring = ringAt(vW.xz);\n  if (inHole');
    at('  o = vec4(lum, code, 0.0, code > 0.5 ? 0.0 : 1.0);\n}', `  if (ring > 0.5 && code < 0.5) code = uNight > 0.5 || lum < 0.42 ? 0.4 : 0.2; lum *= 1.0 - ${num(WAVE.DARK)} * cr;\n  o = vec4(lum, code, 0.0, code > 0.5 ? 0.0 : 1.0);\n}`);
    at('float hs = hh / uStep, fw = fwidth(hs);', `float hs = hh / uStep + cr * ${num(WAVE.LIFT)}, fw = fwidth(hs), pen = 0.5 + cr * ${num(WAVE.PEN)} + uPress * ${num(WAVE.PRESS)};`);
    at('float dist = abs(fract(hs + 0.5) - 0.5) / max(fw, 1e-6);\n', `float dist = abs(fract(hs + 0.5) - 0.5) / max(fw, 1e-6);\n    if (cr > 0.05 && ((fw < 0.20 && abs(fract(hs * 2.0 + 0.5) - 0.5) < cr * ${num(WAVE.HALF)} * 2.0 * fw) || (fw < 0.10 && abs(fract(hs * 4.0 + 0.5) - 0.5) < cr * ${num(WAVE.FOURTH)} * 4.0 * fw))) dist = 0.0;\n`);
    at('if (fw < 0.40) { if (dist < 0.5) code = 0.4; }', 'if (fw < 0.40) { if (dist < pen) code = 0.4; }'); at('} else if (lum < 0.8) {\n      if (fw < 0.40) { if (dist < 0.5) code = 0.2; }', '} else if (lum < 0.8 || cr > 0.02) {\n      if (fw < 0.40) { if (dist < pen) code = 0.2; }');
    if (s.includes('#ifdef NIGHT_ROAD\n    if (cut) {}')) at('    if (cut) {}\n', '    if (cut && cr < 0.02) {}\n');                 // ночью горизонтали на полотне дороги сходят — а круг его переходит
  } else if (s.includes('vec4 bstroke(vec4 o0')) {
    at('uniform float uBurn;\n', GLSL + 'uniform float uBurn;\n'); at('  o = vec4(curve(lum * l), code, 0.0, code > 0.5 ? 0.0 : 1.0);\n', `  { float cr = crest(vW.xz); l *= lum >= 0.28 ? 1.0 - ${num(WAVE.DARK)} * cr : 1.0 + ${num(WAVE.LIT)} * cr; }\n  o = vec4(curve(lum * l), code, 0.0, code > 0.5 ? 0.0 : 1.0);\n`);
  } else if (s.includes('void shade() {')) {
    at('void shade() {\n', GLSL + 'void shade() {\n'); at('  float lum = curve(TONE * l + (uBurn', `  { float cr = crest(vW.xz); l *= TONE >= 0.28 ? 1.0 - ${num(WAVE.DARK)} * cr : 1.0 + ${num(WAVE.LIT)} * cr; }\n  float lum = curve(TONE * l + (uBurn`);
  } else if (s.includes(WATER)) { at('void main() {\n', CREST('uWaveE') + 'void main() {\n'); at(WATER, BOLD + WATER); }
  return s;
}
