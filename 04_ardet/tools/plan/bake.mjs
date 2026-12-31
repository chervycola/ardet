// ═══════════════════════════════════════
// ВЫПЕЧКА ЛИСТА ОБМЕРА — proto3d/plangeo.js: лист видит мир как спил ствола. Кольца эпох — радиусами по кругу от середины городка, пять швов между сторонами — ломаными, Тёплое озеро — контуром.
//   node tools/plan/bake.mjs            — испечь
//   node tools/plan/bake.mjs --check    — сверить, что печёное не отстало от мира (это же делает проверка «лист · печёное»)
// Клетки — те же, что считает игра (src/world/disc.js ringAt, relief.js sideAt): лист ничего своего о мире не говорит. Мера колец сменилась — перепечь.
// ═══════════════════════════════════════
import { writeFileSync, readFileSync } from 'node:fs';
await import('../../hunt/sheet/env.mjs');      // мир в node: место, память и холст — подставные
const D = await import('../../src/world/disc.js'), { sideAt } = await import('../../src/world/relief.js'), { lakeE, isleE, ISLES, BOX } = await import('../../src/world/lake.js'), W = await import('../../proto3d/world.js');
const { TOWN, RINGS, RINGS_D, FIRE_W, ringOfD, warpedDist, RING_EDGE } = D, OUT = new URL('../../proto3d/plangeo.js', import.meta.url);
export const U = 10, N = 480, C = [Math.round((TOWN.x0 + TOWN.x1) / 2), Math.round((TOWN.y0 + TOWN.y1) / 2)];
const ring = (x, y) => ringOfD(warpedDist(x, y)), pt = (r, i) => { const a = i / N * Math.PI * 2; return [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r]; };
// луч до кромки: где кольцо стало больше k; кромка рваная, луч её может пересечь трижды — берётся середина между первым и последним разом
export function edgeAt(k, i) { const a = i / N * Math.PI * 2, far = RINGS_D + FIRE_W + 2200, st = 12; let lo = 0, hi = 0, was = false; for (let r = 700; r < far; r += st) { const [x, y] = pt(r, i), out = ring(x, y) > k; if (out && !was && !lo) lo = r; if (!out) hi = r + st; was = out; } void a; return (lo + Math.max(lo, hi)) / 2; }
const delta = L => { let p = 0; return L.map(v => { const q = Math.round(v / U), d = q - p; p = q; return d; }); }, pack = L => { let a = [0, 0]; const o = []; for (const [x, y] of L) { const b = [Math.round(x / U), Math.round(y / U)]; if (o.length && b[0] === a[0] && b[1] === a[1]) continue; o.push(b[0] - a[0], b[1] - a[1]); a = b; } return o; };
// контур пятна на решётке: обход границы, сглаживание, прореживание
function blob(inside, x0, y0, nx, ny, st, tol) {
  const at = (i, j) => i >= 0 && j >= 0 && i < nx && j < ny && inside(x0 + (i + 0.5) * st, y0 + (j + 0.5) * st), B = new Uint8Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) B[j * nx + i] = at(i, j) ? 1 : 0; const b = (i, j) => i >= 0 && j >= 0 && i < nx && j < ny && B[j * nx + i], next = new Map(), put = (p, q) => { const k = p.join(); if (!next.has(k)) next.set(k, []); next.get(k).push(q); };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { if (!b(i, j)) continue; if (!b(i, j - 1)) put([i, j], [i + 1, j]); if (!b(i + 1, j)) put([i + 1, j], [i + 1, j + 1]); if (!b(i, j + 1)) put([i + 1, j + 1], [i, j + 1]); if (!b(i - 1, j)) put([i, j + 1], [i, j]); }
  const out = []; while (next.size) { const s = next.keys().next().value, L = []; let k = s; do { const A = next.get(k); if (!A) break; const q = A.shift(); if (!A.length) next.delete(k); L.push(k.split(',').map(Number)); k = q.join(); } while (k !== s); if (L.length > 24) out.push(L.map(([i, j]) => [x0 + i * st, y0 + j * st])); }
  return out.map(L => { let P = L; for (let k = 0; k < 3; k++) P = P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], c = P[(i + 1) % P.length]; return [(a[0] + 2 * p[0] + c[0]) / 4, (a[1] + 2 * p[1] + c[1]) / 4]; }); return P.filter((_, i) => i % tol === 0); });
}
export function bake() {
  const rings = []; for (let k = 0; k <= RINGS + 1; k++) rings.push(delta(Array.from({ length: N }, (_, i) => edgeAt(k, i))));
  // шов: от угла городка наружу — где по дуге меняется сторона
  const far = RINGS_D + 60, seams = {}, R = (d, a) => { const [x, y] = [C[0] + Math.cos(a) * d, C[1] + Math.sin(a) * d]; return ring(x, y) >= 1 ? sideAt(x, y) : ''; };
  for (const [name, a0, a1, l, r] of [['north-plain', -90, -40, 'north', 'plain'], ['plain-east', -45, 0, 'plain', 'east'], ['east-south', 0, 90, 'east', 'south'], ['south-west', 90, 180, 'south', 'west'], ['west-north', 180, 270, 'west', 'north']]) {
    const L = []; for (let d = 900; d < far + 2200; d += 70) { let lo = null, hi = null; for (let g = a0; g <= a1; g += 0.12) { const a = g * Math.PI / 180, s = R(d, a); if (s === l) lo = g; if (s === r && hi === null) hi = g; } if (lo === null || hi === null) continue; const a = (lo + hi) / 2 * Math.PI / 180, p = [C[0] + Math.cos(a) * d, C[1] + Math.sin(a) * d]; if (ring(...p) > RINGS) break; L.push(p); }
    seams[name] = pack(L.filter((_, i) => i % 3 === 0 || i === L.length - 1));
  }
  const s2 = 12, lake = blob((x, y) => lakeE(x, y) < 1 && !ISLES.some(I => isleE(I, x, y) < 1), BOX.x0 - 60, BOX.y0 - 60, Math.ceil((BOX.x1 - BOX.x0 + 120) / s2), Math.ceil((BOX.y1 - BOX.y0 + 120) / s2), s2, 4).map(pack);
  return { u: U, n: N, c: C, rings, seams, lake };
}
export const text = g => `// Печёное: спил мира для листа обмера — кромки колец (радиусы по кругу), швы сторон, озеро (tools/plan/bake.mjs). Руками не править.\n// rings[k] — внешняя кромка кольца k (0 — городок, 10 — огонь): n радиусов от c, десятками единиц, каждый прибавкой к прежнему; seams и lake — ломаные x, y, так же\nexport const PLAN_GEO = ${JSON.stringify(g)};\n`;
export const inSync = () => readFileSync(OUT, 'utf8') === text(bake());
if (process.argv[1] && process.argv[1].endsWith('tools/plan/bake.mjs')) {
  void W; if (process.argv.includes('--check')) { const ok = inSync(); console.log(ok ? 'лист не отстал от мира' : 'лист отстал: перепечь'); process.exit(ok ? 0 : 1); }
  const t = text(bake()); writeFileSync(OUT, t); console.log('plangeo.js', t.length, 'знаков'); process.exit(0);
}
