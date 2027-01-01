// ═══════════════════════════════════════
// БЕНЗИН — плёнка на ядовитой воде. Слово автора 01.01.2027: «дождь у нас токсичный и лужи от него „бензиновых“ отливов».
//   КРАСКИ — его же, из первой версии мира (archive/ardet_wasteland.html, «Oil slick rainbow shimmer»): охра, золото, винная, индиго, синяя; зелёная — его btoxic.
//   Порядок — Ньютонов: так они и сменяются, пока плёнка толстеет. Краски в самой плёнке нет: она бесцветна, а цвет выходит оттого, что отражение ложится на
//   собственное отражение. Поэтому он едет под взглядом: шагнул — полосы переползли.
//   ПЕЧАТЬ — плашкой, без растра, с чёрной водой в просветах: мраморная бумага. Её так и делают: краска плавает по воде, лист кладут сверху, и второго такого
//   оттиска не бывает (край двадцатидолларовых бумажек Конгресса 1775 года был мраморным — от подделки). У дождя-копии неповторимо одно: чем он отравлен.
//   ГДЕ — лужи всех дождей; у подлинника она сперва только каймой вокруг голубого неба, а кончился он — затягивает небо (front). Озеро — днём разводами, ночью на одном
//   живом скелете (src/content/relooks.js: «Ночью радуга на воде гаснет. Остаётся одна — на живом скелете»). Ночью её видно у огня и ламп: без света нет и цвета.
//   КАПЛЯ пробивает дырку и пускает кольцо, НОГА рвёт плёнку — через несколько секунд затянет. Лужа сохнет — по земле остаются разводы, где стояла вода.
// Записка — weave/SKY_3D_2026-12-31.md, §9.
// ═══════════════════════════════════════
export const OIL = {
  CODE: 0.69,                                                          // краска кадра сцены: r — какая краска и сколько её (oilPack)
  INKS: [[138, 100, 8], [218, 165, 32], [107, 15, 26], [27, 20, 100], [74, 127, 181], [90, 138, 42]],
  CUTS: [0.13, 0.27, 0.45, 0.66, 0.86],                                // доли порядка: где кончается каждая из первых пяти
  RIM: 0.08, CLOSE: 75, STEPS: 4, HEAL: 2.6, KEEP: 14,                 // кайма у подлинника; за сколько секунд затянет небо; сколько шагов помнит; за сколько срастается; сколько помнит шаг
};
const LV = 36;
// i — краска 0…5, 6 — чёрная вода без плёнки; L: у краски 0…½ — сколько её по чёрному, ½…1 — сколько по ней белого неба; у чёрной воды — сколько неба
export const oilPack = (i, L) => (i * LV + Math.round(Math.max(0, Math.min(1, L)) * (LV - 1))) / 255;
export const oilRead = r => { const v = Math.round(r * 255), i = Math.floor(v / LV); return [i, (v - i * LV) / (LV - 1)]; };
// числа кадру: o — makeFilm().now(), dark — ночь 0…1; lit — какие из восьми огней кадра тёплые (огонь, окно, лампа), по разряду на огонь: прочий «свет места» — невидимый, и воде он не светит
export const oilUniform = (o, dark, out, lit = 255) => { if (o) out.set(o); else { out.fill(0); out[0] = 2; } out[3] = (out[3] >= 1 ? 1 : 0) + 2 * lit + 0.48 * Math.max(0, Math.min(1, dark)); return out; };
const G = c => `vec3(${c.map(v => v.toFixed(1)).join(', ')}) / 255.0`;

// ── сцене ── нужны bqh, bqn, uWorld (render.js BURN_GLSL) и uLights, uLightK (LIGHT_GLSL). uOil[0]: насколько плёнка затянула лужу; как мокро было на пике; часы; нечётная ли целая часть — вода ли это подлинника, остальные её разряды — какие огни тёплые, дробная — ночь (oilUniform);
// [1…4] — шаги странника: x, z мира, сколько секунд назад, сила
export const OIL_GLSL = `
uniform vec4 uOil[${OIL.STEPS + 1}];
float oilOwn() { return float(int(uOil[0].w) & 1); }                     // вода ли это подлинника
bool oilWarm(int i) { return uLightK[i] > 0.0 && ((int(uOil[0].w) >> (i + 1)) & 1) == 1; }
// сколько на воду ложится от огня и ламп: счёт — как у земли (render.js pointLights), но без невидимого «света места»: от него ночью светилось всё озеро
float oilLamps(vec3 w) { float l = 0.0; for (int i = 0; i < 8; i++) { if (!oilWarm(i)) continue; vec3 d = uLights[i].xyz - w; float k = max(0.0, 1.0 - dot(d, d) / (uLights[i].w * uLights[i].w)); l += uLightK[i] * k * k; } return l; }
// чем освещена плёнка: небом — днём; ночью от него ни полосы («Ночью радуга на воде гаснет»), остаётся огонь и лампы
float oilLight(float sky, float lamps) { return sky * (1.0 - 2.0 * fract(uOil[0].w)) + lamps; }
// огонь в воде: полосы горят на пути от огня к глазу — идёшь, и дорожка идёт с тобой. w — точка воды, v — взгляд на неё; сила и охват — те же, чем он светит вокруг
float oilGlint(vec3 w, vec3 v) {
  float l = 0.0;
  for (int i = 0; i < 8; i++) { if (!oilWarm(i)) continue; vec3 d = uLights[i].xyz - w; float far = length(d); vec3 h = d / max(far, 1e-3) - v; l += min(uLightK[i], 1.5) * pow(max(h.y, 0.0) / max(length(h), 1e-3), 40.0) * (1.0 - smoothstep(uLights[i].w, uLights[i].w * 5.0, far)); }
  return l;
}
float oilPack(float i, float L) { return (i * ${LV}.0 + floor(clamp(L, 0.0, 1.0) * ${LV - 1}.0 + 0.5)) / 255.0; }
// q — точка мира, v — взгляд на неё, deep — глубина лужи (0 у кромки), most — сколько здесь плёнки (0…1), E — света, foot — точка кадра в единицах мира, rain — дождь
float oilAt(vec2 q, vec3 v, float deep, float most, float E, float foot, float rain) {
  float c = clamp(-v.y, 0.02, 1.0), T = uOil[0].z, bend = sqrt(1.0 - (1.0 - c * c) / 1.96), hole = 0.0;
  vec2 a = vec2(bqn(q * 0.05 + vec2(3.0 + T * 0.010, 1.0)), bqn(q * 0.05 + vec2(41.0, 7.0 - T * 0.008))), X = q * 0.07 + 3.0 * a + vec2(0.0, T * 0.006);
  float h = 0.58 * bqn(X) + 0.30 * bqn(X * 2.3 + vec2(5.0, 9.0)) + 0.12 * bqn(X * 5.1 + vec2(2.0, 3.0)), thick = 0.10 + 5.8 * h * h + 0.5 * sqrt(max(deep, 0.0));
  if (rain > 0.0) {                                                   // капля: дырка и кольцо, отжавшее плёнку
    vec2 rc = floor(q / 7.0); float rt = T / 1.3 + bqh(rc + 2.7) * 7.0, rn = floor(rt), ra = rt - rn;
    vec2 rm = (rc + 0.5 + (vec2(bqh(rc + rn * 0.71 + 5.0), bqh(rc + rn * 0.53 + 9.0)) - 0.5) * 0.5) * 7.0;
    vec2 bx = 3.5 - abs(q - (rc + 0.5) * 7.0);                         // кольцо гаснет у края своей клетки: соседняя о нём не знает, и его резало бы прямой чертой
    if (bqh(rc + rn * 0.37 + 1.9) < rain * 0.9) { float d = distance(q, rm), w = (d - ra * 3.3) / 0.5; thick += 0.9 * (1.0 - ra) * exp(-w * w) * smoothstep(0.0, 0.8, min(bx.x, bx.y)); if (d < 0.7 * (1.0 - ra * 2.2)) hole = 1.0; }
  }
  for (int i = 1; i <= ${OIL.STEPS}; i++) {                                       // нога: рваная дыра, её края сходятся
    vec4 s = uOil[i]; if (s.w <= 0.0) continue;
    float d = distance(q, s.xy), left = exp(-s.z / ${OIL.HEAL.toFixed(1)}) * s.w, R = 8.0 * (1.0 - exp(-s.z * 2.6)), w = (d - R) / 1.3; if (d > 14.0) continue;
    thick += 1.4 * left * exp(-w * w); if (d < R * smoothstep(0.06, 0.55, left) * (0.72 + 0.5 * bqn(q * 0.8 + s.xy))) hole = 1.0;
  }
  // white — сколько в воде неба; ночью вдали от огня — редкие костяные точки к дальнему краю: это вода, а не петля горизонтали. steep — смотришь под ноги: отражения меньше, чёрных просветов больше
  float white = max((0.02 + 0.98 * pow(1.0 - c, 5.0)) * min(E, 1.0) * 0.92, 0.34 * fract(uOil[0].w) * pow(1.0 - c, 3.0)), steep = smoothstep(0.42, 0.85, c), f = fract(thick * bend / 0.85), fw = 0.7 * foot;
  float isle = 0.55 * bqn(X * 1.1 + vec2(11.0, 17.0)) + 0.45 * bqn(X * 2.9 + vec2(1.0, 4.0));
  if (hole > 0.5 || thick < 0.16 || isle < mix(0.72, 0.40, most) + 0.05 * steep || f < min(0.03 + fw * 0.5, 0.3) + 0.10 * steep) return oilPack(6.0, white);
  float i = ${OIL.CUTS.map((q, k) => `f < ${q.toFixed(2)} ? ${k}.0 : `).join('')}5.0, ink = smoothstep(0.05, 0.6, E) * (1.0 - 0.8 * smoothstep(0.14, 0.5, fw));
  if (ink < 0.03) return oilPack(6.0, white);                          // света нет — нет и цвета
  return oilPack(i, white > 0.04 ? 0.5 * ink + (1.0 - 0.5 * ink) * white : 0.49 * ink);
}
`;
// ── оттиску ── th — порог растра точки: плашка по чёрной воде, небо по ней — точками
export const OIL_PRINT_GLSL = `
const vec3 OIL[6] = vec3[6](${OIL.INKS.map(G).join(', ')});
vec3 oilInk(float r, float th) {
  int v = int(r * 255.0 + 0.5), i = v / ${LV}; float L = float(v - i * ${LV}) / ${LV - 1}.0;
  if (i > 5) return L > th ? BONE : NIGHT;
  return L < 0.5 ? (L * 2.1 > th ? OIL[i] : NIGHT) : (L * 2.0 - 1.0 > th ? BONE : OIL[i]);
}
`;

// ── шаги и края ── память плёнки: где ступили, как мокро было, сколько голубого уже затянуло. now отдаёт числа кадру (uOil)
export function makeFilm() {
  const M = { steps: [], front: OIL.RIM, peak: 0, t: 0 }, out = new Float32Array((OIL.STEPS + 1) * 4);
  return {
    M,
    step(x, z, k = 1) { M.steps.push([x, z, M.t, k]); if (M.steps.length > OIL.STEPS) M.steps.shift(); },
    // dt — секунды; wet — мокро сейчас; first — идёт подлинник; blue — вода ещё его: пока идёт — плёнка каймой, кончился — ползёт к середине
    tick(dt, { wet = 0, first = false, blue = false } = {}) {
      M.t += dt; M.peak = wet > 0 ? Math.max(M.peak, wet) : 0;
      M.front = blue && !first ? Math.min(1.5, M.front + dt / OIL.CLOSE) : OIL.RIM;
      while (M.steps.length && M.t - M.steps[0][2] > OIL.KEEP) M.steps.shift();
    },
    now({ blue = false, wet = 0, front = M.front, tk = 0 } = {}) { out.fill(0); out.set([blue ? front : 2, Math.max(M.peak, wet), (M.t + tk) % 86400, blue ? 1 : 0]); M.steps.forEach(([x, z, t, k], i) => out.set([x, z, M.t - t, k], (i + 1) * 4)); return out; },
  };
}
