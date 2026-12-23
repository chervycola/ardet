// ═══════════════════════════════════════
// КРАСКИ И МЕЛОЧЬ ФОРМ — общее для вещей, фигур и W: кость, ночь, киноварь, сталь, дерево; случай по месту;
// пятно на поверхности, круг, бубенец, кость.
// ═══════════════════════════════════════
import { C } from './mesh.js';

export const hh = (a, b, s) => { const v = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
export const TAU = Math.PI * 2;

// краски: кость, ночь (чернота с контуром), киноварь — сплошная для мелочи и с растром по свету для полотнищ
export const BONE = { tone: 0.95, code: 0, emis: 0 }, BONE_D = { tone: 0.72, code: 0, emis: 0 }, ASH = { tone: 0.5, code: 0, emis: 0 };
export const NIGHT = { tone: 0.04, code: 0, emis: 0 }, DARK = { tone: 0.12, code: 0, emis: 0 };
export const RED = { tone: 0.8, code: C.CINNABAR_RASTER, emis: 0.32 }, RED_S = { tone: 1, code: C.CINNABAR, emis: 0 };
export const CANDLE = { tone: 1, code: C.CANDLE, emis: 0 };
export const FLAME = { ...RED_S, emis: 2 };                   // киноварь огня: контур поверх не ложится (render.js: A = 0)
export const WOOD = { tone: 0.2, code: 0, emis: 0 }, STONE = { tone: 0.36, code: 0, emis: 0 }, SOOT = { tone: 0.09, code: 0, emis: 0 };
export const STEEL = { tone: 0.9, code: 0, emis: 0 }, STEEL_D = { tone: 0.6, code: 0, emis: 0 }, IRON = { tone: 0.3, code: 0, emis: 0 };
export const T = (tone, more) => ({ tone, code: 0, emis: 0, ...more });

export const spot = (m, pts, zf, ink) => m.poly(pts.map(([x, y]) => [x, y, zf(x, y)]), ink);
export const disc = (cx, cy, rx, ry, n) => Array.from({ length: n }, (_, k) => [cx + Math.cos(k / n * TAU) * rx, cy + Math.sin(k / n * TAU) * ry]);
export const bell = (m, x, y, z, r = 0.6) => m.push().move(x, y, z).lathe([[0, -r], [r, -r * 0.25], [r * 0.85, r * 0.55], [0, r]], 5, { smooth: true, ...BONE }).pop();
// кость (берцовая, в ладонь с лишним): ось по x; и кучка таких у места W — их он подкидывает в огонь
export function bone(m, L = 2.4) {
  const id = m.id();
  m.tube([[-L, 0, 0], [L, 0, 0]], 0.38, 4, { ...BONE, id });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.push().move(sx * L, 0, sz * 0.36).lathe([[0, -0.44], [0.46, 0], [0, 0.44]], 4, { smooth: true, ...BONE, id }).pop();
}
