// ═══════════════════════════════════════
// БАРЬЕРЫ КРАЯ — разнообразные преграды по периметру последнего кольца.
// Выход из городка свободен, выход к пустыням брейнрота — выдаётся:
// барьер не пускает, пока мир не решит иначе. По секторам — разное:
// стена, обрыв, скалы, ветер, заросли, вода, обвал, решётка. Дороги
// не блокируются: у южной — костёр Шута (jesterFire.js); у остальных —
// огонь держит сам (fireBlocked). Барьер — за дорогой, между щелями.
// ═══════════════════════════════════════
import { TOWN, RINGS_D, townDist, rimPerim, rimPoint, rimFrac, trailPoint } from './disc.js';

const D_INNER = RINGS_D - 12;
const D_OUTER = RINGS_D + 8;
const ROAD_GAP = 80;

const SIDES = ['south', 'north', 'east', 'west'];
function roadFracs() {
  const out = [];
  for (const side of SIDES) {
    const p = trailPoint(side, RINGS_D);
    out.push(rimFrac(p.x, p.y, RINGS_D));
  }
  return out;
}
let roads = null;

function nearRoad(frac) {
  if (!roads) roads = roadFracs();
  const gap = ROAD_GAP / rimPerim(RINGS_D);
  for (const r of roads) {
    let d = Math.abs(frac - r);
    if (d > 0.5) d = 1 - d;
    if (d < gap) return true;
  }
  return false;
}

// типы барьеров по секторам: каждый 1/16 периметра — свой тип
const TYPES = [
  'wall', 'cliff', 'thicket', 'rubble',
  'wind', 'rocks', 'water', 'fence',
  'cliff', 'wall', 'rocks', 'thicket',
  'rubble', 'wind', 'fence', 'water',
];

function typeAt(frac) {
  return TYPES[Math.floor(((frac % 1) + 1) % 1 * TYPES.length) % TYPES.length];
}

let open = false;
export function barrierOpen() { return open; }
export function setBarrierOpen(v) { open = !!v; }

// блокировка: точка ног (fx, fy) внутри полосы барьера
export function barrierBlocked(fx, fy) {
  if (open) return false;
  const d = townDist(fx, fy);
  if (d < D_INNER || d > D_OUTER) return false;
  const frac = rimFrac(fx, fy, d);
  if (nearRoad(frac)) return false;
  return true;
}

// подсказка под ногами: какой барьер тут
export function barrierHint(fx, fy) {
  if (open) return null;
  const d = townDist(fx, fy);
  if (d < D_INNER - 6 || d > D_OUTER + 6) return null;
  const frac = rimFrac(fx, fy, d);
  if (nearRoad(frac)) return null;
  const kind = typeAt(frac);
  switch (kind) {
    case 'wall': return 'Стена. Старая кладка, выше роста. Дальше ходу нет.';
    case 'cliff': return 'Обрыв. Земля кончается резко. Внизу — ничего, на что стоит смотреть.';
    case 'thicket': return 'Заросли. Густые, сухие, переплетённые. Не продраться.';
    case 'rubble': return 'Завал. Камни, балки, арматура. Не перелезть.';
    case 'wind': return 'Ветер. Навстречу, сильный, ровный. Не пускает.';
    case 'rocks': return 'Скалы. Гладкие, вертикальные, без уступов.';
    case 'water': return 'Вода. Глубокая, чёрная, холодная. Берега нет.';
    case 'fence': return 'Решётка. Железо, ржавое, частое. Между прутьями — не пролезть.';
    default: return null;
  }
}

// рисунок барьеров: мелкие штрихи по полосе, тип — по фракции; камера в main
const N = '#0D0B0A', BONE = '#D9CFB8', IRON = '#6b6e70', STONE = '#4a4640';
const BRICK = '#7a3828', WOOD = '#5a4632', WATER_C = '#1a3040';
function h01(n) { const v = Math.sin(n * 127.13 + 7.7) * 43758.5453; return v - Math.floor(v); }

export function drawBarriers(ctx, camX, camY, vw, vh) {
  if (open) return;
  const P = rimPerim(RINGS_D);
  const step = 18;
  const sx = camX - 40, ex = camX + vw + 40;
  const sy = camY - 40, ey = camY + vh + 40;

  for (let s = 0; s < P; s += step) {
    const p = rimPoint(s, RINGS_D);
    const x = Math.round(p.x), y = Math.round(p.y);
    if (x < sx || x > ex || y < sy || y > ey) continue;

    const frac = s / P;
    if (nearRoad(frac)) continue;

    const kind = typeAt(frac);
    const px = x - camX, py = y - camY;
    const seed = (s * 7 + 13) | 0;

    switch (kind) {
      case 'wall':
        ctx.fillStyle = BRICK;
        ctx.fillRect(px - 3, py - 10, 7, 10);
        ctx.fillStyle = STONE;
        for (let j = 0; j < 10; j += 3) ctx.fillRect(px - 3, py - 10 + j, 7, 1);
        break;
      case 'cliff':
        ctx.fillStyle = STONE;
        ctx.fillRect(px - 2, py - 1, 5, 2);
        ctx.fillStyle = N;
        ctx.fillRect(px - 3, py + 1, 7, 3);
        break;
      case 'thicket': {
        ctx.fillStyle = '#2a3a1a';
        for (let i = 0; i < 4; i++) {
          const ox = (h01(seed + i) - 0.5) * 6 | 0, oy = (h01(seed + i + 50) * 8) | 0;
          ctx.fillRect(px + ox, py - oy - 3, 2, 3 + oy);
        }
        break;
      }
      case 'rubble':
        ctx.fillStyle = STONE;
        for (let i = 0; i < 3; i++) {
          const ox = (h01(seed + i * 3) - 0.5) * 8 | 0;
          ctx.fillRect(px + ox, py - 2 - (h01(seed + i * 5) * 4 | 0), 3, 3);
        }
        break;
      case 'wind':
        ctx.fillStyle = `rgba(216,208,190,${0.15 + h01(seed) * 0.15})`;
        for (let i = 0; i < 3; i++) {
          const oy = -3 + i * 3;
          ctx.fillRect(px - 6, py + oy, 12 + (h01(seed + i) * 4 | 0), 1);
        }
        break;
      case 'rocks':
        ctx.fillStyle = '#5a564e';
        ctx.fillRect(px - 3, py - 8, 6, 8);
        ctx.fillStyle = '#4a463e';
        ctx.fillRect(px - 2, py - 8, 4, 2);
        break;
      case 'water':
        ctx.fillStyle = WATER_C;
        ctx.fillRect(px - 4, py - 1, 9, 3);
        ctx.fillStyle = '#0d1820';
        ctx.fillRect(px - 3, py, 7, 1);
        break;
      case 'fence':
        ctx.fillStyle = IRON;
        for (let i = -2; i <= 2; i += 2) ctx.fillRect(px + i, py - 8, 1, 8);
        ctx.fillRect(px - 3, py - 6, 7, 1);
        ctx.fillRect(px - 3, py - 2, 7, 1);
        break;
    }
  }
}

export const saveBarrier = () => ({ open });
export function loadBarrier(d) { if (d) open = !!d.open; }
export function _resetBarrier() { open = false; roads = null; }
