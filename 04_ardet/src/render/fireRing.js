// ═══════════════════════════════════════
// КОЛЬЦО ОГНЯ — край диска горит. Земля кольца — гарь (render/etch.js),
// по ней стоят костры: огонь сплошной (тепло не растрируется), языки
// клонятся по ветру и дрожат. Костры — не чаще одного на треть кадра:
// в кадре не больше трёх тёплых пятен. Каждый светит.
// Стоят по средней линии кольца, с разбросом поперёк — кромки кольца
// неровные сами (по рельефу), костры их не выравнивают.
// ═══════════════════════════════════════
import { RINGS_D, FIRE_W, warpedDist, rimPoint, rimPerim } from '../world/disc.js';
import { wind } from '../world/wind.js';
import { emberLit } from './breath.js';

const D0 = RINGS_D + FIRE_W * 0.5;            // средняя линия кольца
const GAP = 330, GAP_J = 110;                  // шаг костров по линии и его разброс
const C = '#C23B2B', S = '#E28A3A', N = '#0D0B0A', CHAR = '#1d0d07';

function h01(n) { const v = Math.sin(n * 127.13 + 7.7) * 43758.5453; return v - Math.floor(v); }

const PERIM = rimPerim(D0);

export const fireSites = [];
{
  let s = 40, i = 0;
  while (s < PERIM - GAP * 0.6) {
    const p = rimPoint(s, D0);
    // поперёк линии — разброс; рваную границу (warpedDist) догоняем по нормали
    const want = D0 + (h01(i * 3 + 1) - 0.5) * FIRE_W * 0.5;
    let x = p.x, y = p.y;
    for (let k = 0; k < 5; k++) { const e = want - warpedDist(x, y); x += p.nx * e; y += p.ny * e; }
    fireSites.push({ x: Math.round(x), y: Math.round(y), n: 3 + Math.floor(h01(i * 3 + 2) * 3), seed: h01(i * 7 + 5) * 100 });
    s += GAP + (h01(i * 3 + 3) - 0.5) * GAP_J * 2;
    i++;
  }
}

// дорога проходит огонь насквозь — на ней костров нет (main убирает после прокладки)
export function fireSitesAvoid(test) {
  for (let i = fireSites.length - 1; i >= 0; i--) if (test(fireSites[i].x, fireSites[i].y)) fireSites.splice(i, 1);
}

// свет костров — для освещения (main добавляет при запуске)
// вдох у каждого костра свой (ph — по зерну): свет и угли одного костра дышат вместе
const phOf = f => (f.seed % 100) / 100;
export const fireLights = () => fireSites.map(f => ({ x: f.x, y: f.y - 6, r: 70, color: [226, 138, 58], flicker: 0.22, breath: 0.3, ph: phOf(f) }));

// до ближнего костра кольца, точек (нет костров — бесконечность): треск слышен по расстоянию (audio/crackle.js)
export function fireSiteDist(x, y) {
  let best = Infinity;
  for (const f of fireSites) best = Math.min(best, Math.hypot(f.x - x, f.y - y));
  return best;
}

export function fireSitesInView(camX, camY, vw, vh) {
  return fireSites.filter(f => f.x > camX - 30 && f.x < camX + vw + 30 && f.y > camY - 10 && f.y < camY + vh + 40);
}

// костёр: угли в яме и языки — сплошным цветом; ctx — в координатах мира
export function drawFireSite(ctx, f, t) {
  const lean = Math.max(-2.5, Math.min(2.5, wind.at(f.x, f.y).x * 0.8));
  ctx.fillStyle = CHAR; ctx.fillRect(f.x - 12, f.y - 2, 24, 4);
  ctx.fillStyle = N; ctx.fillRect(f.x - 10, f.y - 1, 20, 2);
  for (let i = 0; i < 6; i++) {                                    // угли дышат: шесть секунд (render/breath.js)
    if (emberLit(t, i, f.seed, phOf(f), 0.2, 0.85)) { ctx.fillStyle = C; ctx.fillRect(f.x - 9 + i * 3 + (i & 1), f.y - (i & 1), 1, 1); }
  }
  for (let k = 0; k < f.n; k++) {
    const bx = Math.round(f.x + (k - (f.n - 1) / 2) * 5);
    const mid = 1 - Math.abs(k - (f.n - 1) / 2) / f.n;              // в середине костра языки выше
    const H = 10 + mid * 10 + h01(f.seed + k) * 6 + Math.sin(t * 0.19 + k * 1.9 + f.seed) * 2.5;
    const sway = Math.sin(t * 0.07 + k * 2.3 + f.seed) * 1.2;
    const tip = Math.round(lean + sway);
    // язык: три яруса уже кверху, верх уходит по ветру
    ctx.fillStyle = C; ctx.fillRect(bx - 2, Math.round(f.y - H * 0.55), 5, Math.round(H * 0.55));
    ctx.fillRect(bx - 1 + Math.round(tip * 0.5), Math.round(f.y - H * 0.85), 3, Math.round(H * 0.32));
    ctx.fillRect(bx + tip, Math.round(f.y - H), 1, Math.round(H * 0.2));
    ctx.fillStyle = S; ctx.fillRect(bx - 1, Math.round(f.y - H * 0.45), 3, Math.round(H * 0.42));
    ctx.fillRect(bx + Math.round(tip * 0.5), Math.round(f.y - H * 0.68), 1, Math.round(H * 0.25));
  }
}
