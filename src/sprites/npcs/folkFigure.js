// ═══════════════════════════════════════
// ЖИТЕЛИ МИРА — общий крой фигуры (пул FOLK, волна III: world/folkResidents.js). Фигура в рост
// странника (≈ 11 × 25): ноги, пальто или фартук до колен или до земли, голова 5 × 5, убор.
// Лица — без черт (ART_BIBLE: крупные лица — только оттиски); рука с вещью — по работе:
// метёт, протирает стекло, стучит молоточком, пишет, гребёт граблями, толкается шестом,
// переворачивает лопаткой, перекладывает лист, марширует и отдаёт честь. Стоя дышит раз в
// шесть секунд, как странник. Рисунок — по точкам (fillRect), как прочие фигуры (sprites/npcs).
// cx — ось фигуры, gy — земля под ногами; o — крой: { coat, coat2, legs, skin, hair, head,
//   headC, len: 'long'|'short'|'apron', apronC, tool, act, dir, ph, lit }
// ═══════════════════════════════════════
export const NI = '#0D0B0A', BO = '#D9CFB8', AS = '#8A8D8F', CIN = '#C23B2B', SPARK = '#E28A3A';
export const SKIN = ['#c8b89a', '#b0a284', '#9a8468', '#7a634c'];
const q = Math.round;

function line(ctx, x0, y0, x1, y1, c) {
  ctx.fillStyle = c;
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) ctx.fillRect(q(x0 + (x1 - x0) * i / n), q(y0 + (y1 - y0) * i / n), 1, 1);
}
const r = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(q(x), q(y), w, h); };

// где рука с вещью в этот кадр: работа — петлёй своего ритма
function handOf(o, cx, top, t) {
  const d = o.dir || 1, ph = (o.ph || 0) * 97, u = (t + ph);
  const sh = { x: cx + 4 * d, y: top + 7 };                                  // плечо рабочей руки
  switch (o.act) {
    case 'sweep': { const s = Math.sin(u * 0.09); return { x: cx + d * (3 + s * 2), y: top + 12, s }; }
    case 'rake': { const s = Math.sin(u * 0.05); return { x: cx + d * (4 + s * 3), y: top + 12, s }; }
    case 'wipe': { const a = u * 0.12; return { x: cx + d * 4 + Math.cos(a) * 1.5, y: top + 1 + Math.sin(a) * 1.5, s: 0 }; }
    case 'tap': { const k = (u % 150) / 150, up = k < 0.75 ? Math.min(1, k / 0.6) : 1 - (k - 0.75) / 0.25; return { x: cx + d * 5, y: top + 6 + (1 - up) * 6, s: up, hit: k > 0.97 }; }
    case 'write': { const k = (u % 200) / 200; return { x: cx + d * (1 + (k < 0.7 ? k * 4 : 2.8 - (k - 0.7) * 9)), y: top + 11, s: k }; }
    case 'pole': { const k = Math.sin(u * 0.035); return { x: cx + d * 4, y: top + 8 + k * 2, s: k }; }
    case 'flip': { const k = (u % 240) / 240, up = k < 0.2 ? k / 0.2 : k < 0.35 ? 1 : 0; return { x: cx + d * (5 + up), y: top + 13 - up * 3, s: up }; }
    case 'leaf': { const k = (u % 300) / 300, e = k < 0.5 ? k * 2 : 1; return { x: cx + d * (-3 + e * 8), y: top + 12 - Math.sin(e * Math.PI) * 3, s: e }; }
    case 'salute': return { x: cx + d * 2, y: top + 2, s: 1 };
    case 'grease': { const a = u * 0.08; return { x: cx + d * 5 + Math.cos(a), y: top + 5 + Math.sin(a), s: 0 }; }
    default: return { x: sh.x, y: top + 14, s: 0 };
  }
}

// вещь в руке
function tool(ctx, o, h, gy, t) {
  const d = o.dir || 1, wood = '#5a4632', iron = '#6b6e70';
  switch (o.tool) {
    case 'broom': {                                                           // веник: черенок к земле, сноп по пыли
      const fx = h.x + d * 5 + (h.s || 0) * 2;
      line(ctx, h.x, h.y - 4, fx, gy - 3, wood);
      r(ctx, fx - 2, gy - 3, 5, 2, '#8a7a4a'); r(ctx, fx - 2, gy - 1, 5, 1, '#6a5a32');
      break;
    }
    case 'rake': {
      const fx = h.x + d * 7 + (h.s || 0) * 2;
      line(ctx, h.x, h.y - 3, fx, gy - 1, wood); r(ctx, fx - 3, gy - 1, 7, 1, wood);
      break;
    }
    case 'pole': line(ctx, h.x, h.y - 12, h.x + d * 2, gy + 1, wood); break;    // шест выше головы — до песка
    case 'hammer': {                                                          // молоточек на длинной ручке
      const ex = h.x + d * 6, ey = h.y + 3 + (1 - (h.s || 0)) * 3;
      line(ctx, h.x, h.y, ex, ey, wood); r(ctx, ex - 1, ey - 1, 3, 2, iron);
      break;
    }
    case 'lantern': {
      r(ctx, h.x - 1, h.y + 1, 3, 4, '#2a2620'); r(ctx, h.x, h.y + 2, 1, 2, o.lit ? SPARK : '#4a4030');
      break;
    }
    case 'board': r(ctx, h.x - d * 3 - 1, h.y - 1, 4, 5, BO); r(ctx, h.x - d * 3 - 1, h.y - 1, 4, 1, '#5a4632'); line(ctx, h.x, h.y, h.x + d, h.y - 3, NI); break;   // планшет и карандаш
    case 'book': r(ctx, h.x - d * 3 - 2, h.y, 5, 4, '#5a4632'); r(ctx, h.x - d * 3 - 1, h.y + 1, 3, 2, BO); r(ctx, h.x, h.y - 2, 1, 3, NI); break;
    case 'paddle': line(ctx, h.x, h.y, h.x + d * 5, h.y + 3, wood); r(ctx, h.x + d * 5 - 1, h.y + 3, 3, 1, '#8a6a4a'); break;
    case 'cloth': r(ctx, h.x - 1, h.y - 1, 2, 2, BO); break;
    case 'leaf': r(ctx, h.x - 1, h.y - 1, 2, 2, CIN); r(ctx, h.x, h.y - 2, 1, 1, '#9a2a1e'); break;
    case 'keys': r(ctx, h.x - d, h.y + 2, 1, 2, iron); r(ctx, h.x, h.y + 3, 1, 2, '#8a8d8f'); r(ctx, h.x + d, h.y + 2, 1, 2, iron); break;
    case 'stamp': r(ctx, h.x - 1, h.y - 2, 2, 3, wood); r(ctx, h.x - 1, h.y + 1, 3, 1, CIN); break;
    case 'oilcan': r(ctx, h.x - 1, h.y, 2, 2, iron); line(ctx, h.x + d, h.y, h.x + d * 3, h.y - 2, iron); break;
    default: break;
  }
}

// убор
function headwear(ctx, o, hx, hy) {
  const d = o.dir || 1, c = o.headC || '#3a3328';
  switch (o.head) {
    case 'kerchief': r(ctx, hx - 1, hy - 1, 7, 3, c); r(ctx, hx - d * 1 + (d < 0 ? 5 : -1), hy + 2, 2, 3, c); r(ctx, hx + (d > 0 ? -2 : 5), hy + 4, 2, 2, c); break;
    case 'cap': r(ctx, hx, hy - 1, 5, 2, c); r(ctx, d > 0 ? hx + 4 : hx - 2, hy + 1, 3, 1, NI); break;
    case 'peaked': r(ctx, hx - 1, hy - 2, 7, 3, c); r(ctx, d > 0 ? hx + 4 : hx - 3, hy + 1, 4, 1, NI); r(ctx, hx + 2, hy - 1, 1, 1, CIN); break;   // фуражка с кокардой
    case 'hat': r(ctx, hx - 2, hy, 9, 1, c); r(ctx, hx, hy - 3, 5, 3, c); break;
    case 'hood': r(ctx, hx - 1, hy - 1, 7, 7, c); r(ctx, hx + 1, hy + 1, 3, 4, NI); break;
    case 'shaven': r(ctx, hx, hy, 5, 1, o.skin || SKIN[1]); break;
    case 'bun': r(ctx, hx, hy - 1, 5, 2, o.hair || '#2a2620'); r(ctx, hx + (d > 0 ? -1 : 4), hy - 2, 2, 2, o.hair || '#2a2620'); break;
    case 'helmet': r(ctx, hx - 1, hy - 2, 7, 3, c); r(ctx, hx - 2, hy, 9, 1, c); break;               // каска ремонтника
    default: r(ctx, hx, hy, 5, 1, o.hair || '#2a2620'); break;
  }
}

// фигура; t — шаг мира
export function drawFolkFigure(ctx, cx, gy, o, t) {
  cx = q(cx); gy = q(gy);
  const d = o.dir || 1, ph = (o.ph || 0) * 131;
  const breath = ((t + ph) % 360) < 40 ? 1 : 0;                              // раз в шесть секунд — плечи на точку
  const coat = o.coat || '#3a3328', coat2 = o.coat2 || '#2a2620', legs = o.legs || '#241c14', skin = o.skin || SKIN[0];
  const top = gy - 25 - breath + (o.act === 'flip' ? 2 : 0);                // нагнулась к табличкам — на две точки ниже
  // тень у ног
  ctx.globalAlpha = 0.35; r(ctx, cx - 5, gy, 11, 1, NI); ctx.globalAlpha = 1;
  // ноги: марш — колено выше пояса, по очереди
  const march = o.act === 'march', mk = march ? Math.sin((t + ph) * 0.12) : 0;
  if (o.len !== 'long') {
    const lk = march && mk > 0.3 ? 4 : 0, rk = march && mk < -0.3 ? 4 : 0;
    r(ctx, cx - 2, gy - 6 - lk, 1, 6, legs); r(ctx, cx + 1, gy - 6 - rk, 1, 6, legs);
    r(ctx, cx - 3, gy - 1 - lk, 2, 1, NI); r(ctx, cx + 1, gy - 1 - rk, 2, 1, NI);
  } else r(ctx, cx - 3, gy - 1, 7, 1, NI);
  // пальто: от плеч к подолу шире
  const hem = o.len === 'long' ? gy - 1 : gy - 6, sh = top + 6;
  for (let y = sh; y < hem; y++) {
    const k = (y - sh) / Math.max(1, hem - sh), w = 3 + q(k * (o.len === 'long' ? 2 : 1));
    r(ctx, cx - w, y, 2 * w + 1, 1, coat);
    r(ctx, cx + (d > 0 ? -w : w), y, 1, 1, coat2);                           // тень с тыла
  }
  if (o.len === 'apron' || o.apronC) for (let y = sh + 5; y < hem + (o.len === 'long' ? 0 : 1); y++) r(ctx, cx - 2, y, 5, 1, o.apronC || '#8a7a5a');
  if (o.belt) r(ctx, cx - 3, sh + 6, 7, 1, o.belt);
  // голова
  const hx = cx - 2, hy = top;
  r(ctx, hx, hy, 5, 5, skin); r(ctx, d > 0 ? hx : hx + 4, hy + 1, 1, 3, SKIN[3]);   // щека в тени — с тыла
  r(ctx, cx, hy + 5, 1, 1, skin);                                            // шея
  headwear(ctx, o, hx, hy);
  // руки: свободная — вдоль тела; рабочая — к вещи
  const fx = cx - d * 4;
  if (o.act === 'march') { r(ctx, fx, sh + 1, 1, 6, coat2); r(ctx, fx, sh + 7, 1, 1, skin); }
  else { r(ctx, fx, sh + 1, 1, 6, coat2); r(ctx, fx, sh + 7, 1, 1, skin); }
  const h = handOf(o, cx, top, t);
  line(ctx, cx + d * 4, sh + 1, h.x, h.y, coat2);
  r(ctx, h.x, h.y, 1, 1, skin);
  if (o.act === 'salute') r(ctx, cx + d * 2, top + 1, 2, 1, skin);
  tool(ctx, o, h, gy, t);
  return h;
}
