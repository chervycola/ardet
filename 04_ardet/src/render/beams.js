// ═══════════════════════════════════════
// ЛУЧ ИЗ ОКНА И ПЫЛЬ В НЁМ — ART_BIBLE §09, живые образцы: «пыль в луче —
// частицы дрейфуют вверх»; «Мир дышит медленно».
// Свет окна ложится перед стеной косым пятном (как квадрат луны на полу дома,
// render/house.js); переплёт режет пятно тенями. Пылинки видны только в луче —
// между окном и концом пятна; поднимаются медленно, без рывков, у краёв жизни
// проступают и тают.
// Луч — тот же свет, что и окно: пятно начинается у стены под окном, в его же
// ореоле, и нигде не горит сплошь; нового тёплого пятна в кадре от этого не
// прибавляется (канон: не больше трёх).
// Пыль — без памяти: место пылинки считается из времени, шаг мира её не двигает
// (за бумагой время стоит — стоит и пыль).
//
// Луч B: { win: { x0, x1, y0, y1 } — окно (откуда светит);
//          y0, y1 — пятно на земле: от стены к нам;
//          a0, a1 — края пятна у стены; b0, b1 — края в конце;
//          bars — доли ширины, где стойки переплёта (тени вдоль пятна);
//          rows — доли длины, где его поперечины (тени поперёк);
//          color — [r, g, b]; dustColor — краска пылинок; dust — сколько их }
// ═══════════════════════════════════════
const hb = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const lerp = (a, b, u) => a + (b - a) * u;

export const BEAM_LIGHT = 0.6;    // доля света окна в пятне — на слое света (вошедший в луч освещён)
export const BEAM_GROUND = 0.22;  // и краской на самой земле: ночью она тёмная, одним множителем её не поднять

// пятно света: строки от стены к нам, к концу гаснет; k — сила 0…1 (темнота суток)
export function drawBeamPatch(ctx, B, camX, camY, k, strength = BEAM_LIGHT) {
  if (k <= 0.02) return;
  const [r, g, b] = B.color, n = B.y1 - B.y0;
  const cut = new Set((B.rows || []).map(f => Math.round(f * (n - 1))));
  for (let j = 0; j < n; j++) {
    if (cut.has(j)) continue;                                           // тень поперечины
    const u = j / n, xl = Math.round(lerp(B.a0, B.b0, u)), xr = Math.round(lerp(B.a1, B.b1, u));
    const a = k * strength * Math.pow(1 - u, 1.3);
    if (a < 0.006) continue;
    ctx.fillStyle = `rgba(${r},${g},${b},${a.toFixed(3)})`;
    // тени стоек расходятся вместе с пятном: строка — кусками между ними
    let x = xl;
    for (const f of [...(B.bars || []), 2]) {
      const bx = f > 1 ? xr : Math.round(xl + f * (xr - xl));
      if (bx > x) ctx.fillRect(x - camX, B.y0 + j - camY, bx - x, 1);
      x = bx + 1;
    }
  }
}

// пылинка i в мгновение t: { x, y — точки мира; a — видна 0…1; v — место вдоль луча: 0 — у окна, 1 — в конце пятна }.
// Живёт девять — восемнадцать секунд, за жизнь поднимается к окну на треть — половину луча; у краёв жизни тает
export function moteAt(B, i, t) {
  const W = B.win, life = 540 + hb(i, 2) * 540;
  const u = ((t + hb(i, 3) * life) % life) / life;
  const v = 0.5 + 0.5 * hb(i, 4) - u * (0.28 + 0.2 * hb(i, 5));
  const xl = lerp(W.x0, B.b0, v), xr = lerp(W.x1, B.b1, v);
  return {
    x: lerp(xl, xr, 0.1 + 0.8 * hb(i, 1)) + Math.sin(t * 0.011 + i * 2.1) * 0.7,
    y: lerp((W.y0 + W.y1) / 2, B.y1, v),
    a: Math.pow(Math.sin(Math.PI * u), 0.7), v,
  };
}

// пылинки в луче — на слой мира; t — время мира, k — сила 0…1
export function drawBeamDust(ctx, B, camX, camY, t, k, alpha = 0.5) {
  if (k <= 0.05) return;
  const [r, g, b] = B.dustColor || B.color, n = B.dust || 12;
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  for (let i = 0; i < n; i++) {
    const m = moteAt(B, i, t);
    if (m.v < 0.04) continue;
    ctx.globalAlpha = k * alpha * m.a;
    ctx.fillRect(Math.round(m.x - camX), Math.round(m.y - camY), 1, 1);
  }
  ctx.globalAlpha = 1;
}

// луч окна №3 канцелярии (sprites/locations/canon.js rect3: стекло 12×10 за решёткой — три просвета,
// между ними две стойки, третья — по правому краю; поперечина): свет свечи ложится на землю перед
// фасадом тремя полосами. o — место канцелярии со светом окна
export function officeBeam(o) {
  return {
    win: { x0: o.x + 7, x1: o.x + 19, y0: o.y + 17, y1: o.y + 27 },
    y0: o.y + o.h + 1, y1: o.y + o.h + 25, a0: o.x + 5, a1: o.x + 21, b0: o.x - 3, b1: o.x + 31,
    bars: [0.29, 0.62], rows: [0.6], color: o.light.color, dustColor: [226, 190, 140], dust: 12,
  };
}

// лучи мира — main.js кладёт их пятна на землю и на слой света, пылинки — после пылинок огней
export const beams = [];
export function addBeam(B) { beams.push(B); return B; }
export function beamsInView(camX, camY, vw, vh) {
  return beams.filter(B => Math.max(B.b1, B.a1) > camX && Math.min(B.b0, B.a0) < camX + vw && B.y1 > camY && B.win.y0 < camY + vh);
}
