// ═══════════════════════════════════════
// ДОРОГА АВТОБУСА — кусок дороги девятого кольца у «Остановки в долине» (way3_stop.js) и полотно под ней: земля там волнами круче двадцати градусов, и автобус то висел
//   задними колёсами над ложбиной, то скрёб днищем по бугру. Под колёсами земля укатана, как под южной и северной дорогами (roadbed.js): средняя по ходу на LEN единиц
//   в обе стороны; ложбина у самой остановки остаётся, в неё он и клюёт носом. Чистый модуль: его берёт мера земли (world.js)
// ═══════════════════════════════════════
export const STOP_MID = [23560, 8938];                                                          // середина очереди на карте; путь — от неё
export const ROAD = [[151, 1115], [148, 1091], [146, 1067], [144, 1043], [140, 1019], [136, 996], [134, 972], [134, 948], [135, 924], [136, 900], [135, 876], [129, 853], [122, 830], [118, 806], [115, 782], [114, 758], [118, 735], [125, 712], [133, 689], [139, 666], [139, 642], [130, 620], [120, 598], [110, 576], [102, 553], [97, 530], [92, 507], [86, 483], [79, 460], [73, 437], [68, 414], [65, 390], [64, 366], [64, 342], [63, 318], [60, 294], [54, 271], [46, 248], [38, 225], [30, 203], [23, 180], [17, 157], [18, 133], [23, 110], [29, 87], [34, 63], [39, 40], [42, 16], [44, -8], [44, -32], [43, -56], [35, -77], [13, -84], [6, -107], [2, -130], [0, -154], [-1, -178], [-4, -202], [-8, -226], [-16, -248], [-32, -266], [-51, -281], [-63, -301], [-70, -324], [-77, -347], [-83, -370], [-89, -393], [-94, -417], [-98, -440], [-102, -464], [-105, -488], [-108, -512], [-112, -535], [-116, -559], [-121, -582], [-128, -605]];
export const BUSBED = { HALF: 15, EDGE: 36, LEN: 60, STEP: 6, RAMP: 70 };
const smooth = v => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
export function busBed(base, O = BUSBED) {
  const P = ROAD.map(([x, z]) => [STOP_MID[0] + x, STOP_MID[1] + z]), S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const end = S[S.length - 1], far = O.HALF + O.EDGE, X0 = Math.min(...P.map(p => p[0])) - far, X1 = Math.max(...P.map(p => p[0])) + far, Y0 = Math.min(...P.map(p => p[1])) - far, Y1 = Math.max(...P.map(p => p[1])) + far;
  let k0 = 0; const at = s => { s = Math.max(0, Math.min(end, s)); while (k0 > 0 && S[k0] > s) k0--; while (k0 < P.length - 2 && S[k0 + 1] < s) k0++; const u = (s - S[k0]) / (S[k0 + 1] - S[k0]); return [P[k0][0] + (P[k0 + 1][0] - P[k0][0]) * u, P[k0][1] + (P[k0 + 1][1] - P[k0][1]) * u]; };
  const H = new Map(), node = i => { let h = H.get(i); if (h === undefined) { let n = 0; h = 0; for (let e = -O.LEN; e <= O.LEN; e += 4) { const w = 1 - Math.abs(e) / (O.LEN + 4); h += base(...at(i * O.STEP + e)) * w; n += w; } H.set(i, h /= n); } return h; }, bed = s => { const u = s / O.STEP, i = Math.floor(u); return node(i) + (node(i + 1) - node(i)) * (u - i); };
  return (x, y) => {
    const h = base(x, y); if (x < X0 || x > X1 || y < Y0 || y > Y1) return h;
    let best = far, s = 0; for (let i = 0; i + 1 < P.length; i++) { const [ax, ay] = P[i], bx = P[i + 1][0] - ax, by = P[i + 1][1] - ay; if (Math.abs(y - ay) > far + 30) continue; const u = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by))), d = Math.hypot(x - ax - bx * u, y - ay - by * u); if (d < best) { best = d; s = S[i] + (S[i + 1] - S[i]) * u; } }
    if (best >= far) return h; const k = (1 - smooth((best - O.HALF) / O.EDGE)) * smooth(s / O.RAMP) * smooth((end - s) / O.RAMP); return h + (bed(s) - h) * k;
  };
}
