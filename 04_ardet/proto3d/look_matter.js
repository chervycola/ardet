// ═══════════════════════════════════════
// РИСОВКА «ВЕЩЕСТВО» — поверх прежней печати (over): мир — гравюра, как был, а ключевые постройки (matter.js) сделаны из вещества своей эпохи.
//   Вещество — файл matter_*.js: { id, ink — GLSL функция <имя>Ink (что грань кладёт в кадр), print — функция <имя>Print (краска точки), over — функция <имя>Over (что вещь бросает вокруг: ореол, отражение,
//   тень; не нужна — нет её), scene(gl, u, F, S) — свои числа шейдеру вещи (S — постройка, null — раз на программу), patch — замены строк в нём (solid; solidVS — в вершинном; HOUSE там — постройка:
//   видны лист рисунка uAtlas, vUV и как лежит часть vMat), passes и pre(K, F) — свои проходы до печати: отдаёт { pics, nums } }. Краска g у точки вещества — (12 + id)/255: прежний оттиск видит в ней растр, поэтому на шве
//   вещь печатается гравюрой, а собрался кадр — вещество проступает (uShow).
// ═══════════════════════════════════════
import STONE from './matter_stone.js';
import WOOD from './matter_wood.js';
import STEEL from './matter_steel.js';
import NEON from './matter_neon.js';
import PLASTIC from './matter_plastic.js';
export const MATTERS = [STONE, WOOD, STEEL, NEON, PLASTIC];
const INK = `
uniform float uFire0;
vec4 mcode(float r, int m, float b, float a) { return vec4(clamp(r, 0.0, 1.0), float(12 + m) / 255.0, b, a); }
float mvn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(bqh(i), bqh(i + vec2(1.0, 0.0)), f.x), mix(bqh(i + vec2(0.0, 1.0)), bqh(i + vec2(1.0, 1.0)), f.x), f.y); }
${MATTERS.map(m => m.ink).join('\n')}
vec4 lookInk(vec4 o0, vec3 n, float tone, float l, float sh, float code, float obj) {
  if (dot(n, vW - uEyeB) > 0.0) n = -n; int k = int(uMatter + 0.5);
  ${MATTERS.map(m => `if (k == ${m.id}) return ${m.name}Ink(o0, n, tone, l, sh, code, obj);`).join('\n  ')}
  return o0;
}
`;
const PRINT = `
uniform float uFogL;
// край вещи: 1 — силуэт, 0,5 — ребро между гранями; толщина — точка
float medge(ivec2 p, vec4 s, float d) {
  float e = 0.0, tol = 0.045 * (1.0 - d) + 2e-7; const ivec2 N[2] = ivec2[2](ivec2(1, 0), ivec2(0, 1));
  for (int i = 0; i < 2; i++) { float a = depthAt(p + N[i]), b = depthAt(p - N[i]); if (max(a, b) - d > tol * 40.0 || max(a, b) >= 1.0) e = 1.0; else if (abs(a + b - 2.0 * d) > tol) e = max(e, 0.5); vec4 q = texelFetch(uScene, inFrame(p + N[i]), 0); if (abs(q.b - s.b) > 0.002) e = max(e, 0.5); }
  return e;
}
uniform float uSeen;                                   // какие вещества есть в сцене — битами: без вещи нечего и бросать, а числа прошлого кадра у программы остаются
bool seen(int k) { return (int(uSeen + 0.5) & (1 << k)) != 0; }
int mof(vec4 s) { int k = int(s.g * 255.0 + 0.5) - 12; return k >= 1 && k <= ${MATTERS.length} ? k : 0; }
${MATTERS.map(m => m.print + '\n' + (m.over || '')).join('\n')}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); vec4 s = texelFetch(uScene, p, 0); float d = depthAt(p), z = linZ(d); int k = mof(s);
  if (k > 0 && d < 1.0) {
    if (uShow < 1.0 && nz(p) > uShow) discard; vec3 w = uEyeW + rayOf(vec2(p) + 0.5) * z, c = NIGHT; float e = medge(p, s, d);
    ${MATTERS.map(m => `if (k == ${m.id}) c = ${m.name}Print(p, s, d, z, w, e);`).join('\n    ')}
    o = vec4(c, 1.0); return;
  }
  vec4 v = vec4(0.0);
  ${MATTERS.filter(m => m.over).map(m => `if (seen(${m.id})) { vec4 q = ${m.name}Over(p, s, d, z); if (q.a > v.a) v = q; }`).join('\n  ')}
  if (v.a * uShow <= nz(p + ivec2(17, 31))) discard; o = vec4(v.rgb, 1.0);
}
`;
const PATCH = { solid: [['uniform sampler2D uAtlas;', 'uniform sampler2D uAtlas;\n#define HOUSE']] }; for (const m of MATTERS) for (const [k, L] of Object.entries(m.patch || {})) (PATCH[k] ||= []).push(...L);
export default { key: 'matter', over: true, ink: INK, patch: PATCH, passes: { print: PRINT, ...Object.assign({}, ...MATTERS.map(m => m.passes || {})) },
  make: K => ({ scene(gl, u, F, S) { for (const m of MATTERS) if (m.scene) m.scene(gl, u, F, S); }, print(F) { const pics = {}, nums = { uSeen: MATTERS.reduce((a, m) => a + (!F.seen || F.seen.has(m.id) ? 1 << m.id : 0), 0) }; for (const m of MATTERS) if (m.pre && (!F.seen || F.seen.has(m.id))) { const q = m.pre(K, F) || {}; Object.assign(pics, q.pics); Object.assign(nums, q.nums); } K.run('print', null, F, pics, nums); }, drop() { for (const m of MATTERS) if (m.drop) m.drop(); } }) };
