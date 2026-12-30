// ═══════════════════════════════════════
// ВХОДЫ В ПОДЗЕМКУ · ровное место перед порогом. Земля колец 6–9 идёт гребнями: стоять перед входом и выходить из него пришлось бы по кочкам. Здесь она стоптана: посередине ровно, к краям сходит к земле мира.
//   Лоскут лежит в вырезе (holes) и сам себе пол (floor). Печатается той же краской, что земля (C.GROUND, тон g.tone), без контура; серединой идёт тропа — чуть светлее, как протоптано.
//   yard(F, { x: [от, до], z: [от, до], B, h, path, w }) — в осях входа: B — на скольких единицах сходит к земле, h(x, z, G) — высота ровного места, path(z) — где середина тропы, w(z) — её полуширина.
//   gate — полуширина портала на переднем крае: за ним земли мира нет, и лоскут там не сходит к ней, а держит h.
// ═══════════════════════════════════════
import { C } from './mesh.js';
import { cl, mix, smooth, roll } from './waykit.js';

// где золы намело: мягкий шум
const puffs = (x, z) => { const i = Math.floor(x), j = Math.floor(z), s = smooth(x - i), t = smooth(z - j); return mix(mix(roll(i, j), roll(i + 1, j), s), mix(roll(i, j + 1), roll(i + 1, j + 1), s), t); };

export function yard(F, { x: [x0, x1], z: [z0, z1], B = 12, h, path = () => 0, w = () => 4.4, step = 5.6, lap = 3, gate = 0, side = 3 }) {
  const inset = (x, z) => Math.min(x - x0, x1 - x, z1 - z, z - z0 + Math.max(0, gate - Math.abs(x)) * 6), inside = (x, z) => x > x0 && x < x1 && z > z0 && z < z1;
  const at = (x, z, G) => { const d = inset(x, z); return d <= 0 ? G(x, z) : mix(G(x, z), h(x, z, G), smooth(d / B)); };
  return {
    at, inside, hole: ['p', ...[[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(q => F.world(...q))],
    // земля под вещами входа: на лоскуте — он, вокруг — мир
    ground: G => (x, z) => (inside(x, z) ? at(x, z, G) : G(x, z)),
    // высота под ногой: в осях вещи; вне лоскута — земля мира
    floor: (u, v, g) => { const [x, z] = F.own(u, v); return inside(x, z) ? at(x, z, (a, b) => g(...F.world(a, b))) : undefined; },
    // ash — огонь прошёл: земля в золе, как вокруг
    build(m, G, tone = 0.5, ash = false) {
      const nz = Math.max(2, Math.round((z1 - z0) / step)), Z = [z0 - lap, ...Array.from({ length: nz + 1 }, (_, i) => mix(z0, z1, i / nz)), z1 + lap], id = m.id();
      // столбцы: бок, край тропы, тропа, край, бок — тропа гнётся вместе с сеткой, ступенек по клеткам нет
      const cols = z => { const c = path(z), q = w(z), L = [x0 - lap]; for (let i = 0; i < side; i++) L.push(mix(x0, c - q - 2.6, i / side)); L.push(c - q - 2.6, c - q, c, c + q, c + q + 2.6); for (let i = 1; i <= side; i++) L.push(mix(c + q + 2.6, x1, i / side)); L.push(x1 + lap); return L; };
      const P = Z.map(z => cols(z).map(x => [x, z <= z0 && Math.abs(x) < gate ? at(x, z0 + 0.01, G) - (z < z0 ? 6 : 0) : inside(x, z) ? at(x, z, G) : G(x, z) - (x < x0 - 1 || x > x1 + 1 || z < z0 - 1 || z > z1 + 1 ? 0.6 : 0.1), z])), mid = side + 2;                     // за краем выреза лоскут уходит под землю: щели нет
      const row = [];
      // свет ложится по земле, а не по клеткам: нормаль — от самой высоты
      const H = (x, z) => (inside(x, z) ? at(x, z, G) : G(x, z)), nrm = (x, z) => m.D((H(x - 2, z) - H(x + 2, z)) / 4, 1, (H(x, z - 2) - H(x, z + 2)) / 4);
      for (let j = 0; j + 1 < Z.length; j++) for (let i = 0; i + 1 < P[j].length; i++) { const t = i === mid || i === mid + 1 ? 0.3 : i === mid - 1 || i === mid + 2 ? 0.14 : 0, ink = { tone: ash ? 0.09 : cl(tone * (1 + t * (0.8 + 0.4 * roll(j, 3)) * smooth((z1 - 3 - Z[j]) / 22)), 0, 1), code: C.GROUND, emis: 0.002, id }, A = m.st8(ink), v = [P[j][i], P[j + 1][i], P[j + 1][i + 1], P[j][i + 1]].map(p => m.vert(m.V(...p), nrm(p[0], p[2]), A)); m.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); if (i === mid) row[j] = v[0]; }
      // зола лежит хлопьями, кучно. Хлопья держатся за лоскут пустой гранью: огонь снимает отдельное плоское, будто оно сгорело (burnlook.js partsOfForm)
      if (ash) for (let k = 0; k < 260; k++) { const x = mix(x0, x1, roll(k, 11)), z = mix(z0 + 2, z1, roll(k, 12)), q = puffs(x / 12, z / 8); if (q < 0.5 || Math.abs(x) < gate && z < z0 + 6) continue; const r = 0.4 + 1.5 * roll(k, 13) * smooth((q - 0.45) / 0.3), a = m.st8({ tone: 0.24 + 0.42 * roll(k, 14), code: C.GROUND, emis: 0.002, id }), L = Array.from({ length: 5 }, (_, i) => { const w = i / 5 * 6.283 + k, u = r * (0.6 + 0.8 * roll(k, i)), X = x + Math.sin(w) * u * 1.5, Y = z + Math.cos(w) * u; return m.vert(m.V(X, H(X, Y) + 0.07, Y), nrm(X, Y), a); }); for (let i = 1; i < 4; i++) m.i.push(L[0], L[i], L[i + 1]); let j = 0; while (j + 2 < Z.length && Z[j + 1] < z) j++; m.i.push(L[0], L[0], row[j]); }
    },
  };
}
