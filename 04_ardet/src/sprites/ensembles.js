// ═══════════════════════════════════════
// СЛЕДЫ АНСАМБЛЯ — что осталось вокруг доминанты от того, чем она была окружена
// (слово автора 4.12: «около эйфелевой башни могли остаться следы величественного парка»).
// Раскладка — world/ensembles.js. Первый ансамбль — регулярный парк у башни: ось от подножия,
// партеры с бордюром, сухая чаша фонтана, ряды спиленных аллей, фонари без стёкол, статуи
// в зимних коробах, которые никто не снял, балюстрада кусками, воротные столбы. Величие читается
// по порядку: всё стоит на своих местах и на равном шаге — а того, что стояло, нет.
// Пустого пьедестала и скамьи здесь нет: это сквозные предметы канона, в кольце «пар и тени»
// у них свои клетки (content/world_cells.js THROUGH_ROUTES; второй экземпляр в кольце — брак).
// Контракт обломков (sprites/fragments.js): x — середина, gy — линия земли, рисунок строго
// в w×h; свет слева, кромка пеплом справа; краски — те же двенадцать. Тёплого нет: фонари не горят.
// Лежащее в земле (flat) — без тени касания и подошвы: дорожка, бордюр партера, чаша, ступени.
// ═══════════════════════════════════════
const NI = '#0D0B0A', AS = '#8A8D8F', MG = '#3D4A3A';
const K0 = '#15100c', K1 = '#241c14', K2 = '#2a2620', K3 = '#34302a', K4 = '#3a3328';
const BR2 = '#3a2818', L1 = '#c8b89a', L2 = '#b0a284';
const q = Math.round;
function r(c, col, x, y, w, h) { c.fillStyle = col; c.fillRect(x, y, w, h); }
function hh(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

// ── стоящее ──
// спил аллеи: срез светлый, годовое кольцо, кора; спилено ровно — пилили по описи
function stump(c, X, G) {
  const x = q(X), g = q(G);
  r(c, BR2, x - 3, g - 3, 6, 3); r(c, L2, x - 3, g - 3, 1, 2); r(c, AS, x + 2, g - 3, 1, 3);
  r(c, K1, x - 1, g - 2, 1, 2); r(c, K1, x + 1, g - 3, 1, 1);                       // кора
  r(c, K1, x - 4, g - 1, 1, 1); r(c, K1, x + 3, g - 1, 1, 1);                       // корни
  r(c, L1, x - 3, g - 4, 6, 1); r(c, L2, x - 2, g - 5, 4, 1);                       // срез
  r(c, K4, x - 1, g - 4, 1, 1); r(c, K4, x + 1, g - 4, 1, 1);
}
// спил с порослью: от корня пошли прутья — дерево не согласилось
function stumpShoots(c, X, G) {
  stump(c, X, G);
  const x = q(X), g = q(G);
  r(c, MG, x - 2, g - 7, 1, 2); r(c, MG, x + 1, g - 9, 1, 4); r(c, MG, x, g - 6, 1, 1);
  r(c, MG, x + 2, g - 8, 1, 1); r(c, MG, x - 3, g - 8, 1, 1);
}
// стриженое дерево, засохло: ствол и шар кроны одним остовом — форму оно держит до сих пор
function topiary(c, X, G) {
  const x = q(X), g = q(G), cy = g - 15;
  r(c, K4, x, g - 10, 1, 10); r(c, K1, x + 1, g - 5, 1, 5); r(c, L2, x, g - 9, 1, 3);      // ствол
  r(c, K1, x - 1, g - 1, 1, 1); r(c, K1, x + 2, g - 1, 1, 1);
  for (const [dx, dy] of [[0, 4], [0, 2], [0, 0], [0, -2], [-1, -3], [-2, -4], [1, -1], [2, -2], [3, -3], [-1, 1], [-2, 0], [-3, -1], [1, 2], [2, 2], [3, 1]])
    r(c, dx < 0 ? AS : K4, x + dx, cy + dy, 1, 1);                                   // сучья внутри: к свету — пеплом
  for (const [dx, dy, lit] of [[-5, 0, 1], [-5, -2, 1], [-4, -3, 1], [-3, -5, 1], [-1, -6, 1], [1, -6, 1], [3, -5, 0], [4, -3, 0], [5, -1, 0],
    [5, 1, 0], [4, 3, 0], [2, 4, 0], [-2, 4, 1], [-4, 3, 1], [-5, 2, 1]]) r(c, lit ? L2 : AS, x + dx, cy + dy, 1, 1);   // обвод шара — концами веток
  r(c, MG, x - 3, cy - 3, 1, 1); r(c, MG, x + 2, cy + 1, 1, 1);                       // два листа
}
// фонарь парковый: чугунный столб, перекладина под лестницу фонарщика, клетка без стёкол
function lamp(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K3, x - 2, g - 2, 5, 2); r(c, L2, x - 2, g - 2, 2, 1); r(c, AS, x + 2, g - 2, 1, 2);   // плита
  r(c, K4, x - 1, g - 4, 3, 2); r(c, L2, x - 1, g - 4, 1, 2); r(c, K1, x + 1, g - 4, 1, 2);   // база
  r(c, K4, x, g - 18, 1, 14); r(c, K1, x + 1, g - 18, 1, 14);                                 // ствол: к свету — светлее
  r(c, L2, x, g - 12, 1, 3);
  r(c, AS, x - 1, g - 9, 3, 1); r(c, AS, x - 1, g - 14, 3, 1);                                // пояски
  r(c, K4, x - 3, g - 17, 7, 1); r(c, L2, x - 3, g - 17, 2, 1);                               // перекладина
  r(c, K4, x - 2, g - 19, 5, 1); r(c, K4, x - 2, g - 23, 5, 1);                               // клетка: низ и верх
  r(c, L2, x - 2, g - 22, 1, 3); r(c, AS, x + 2, g - 22, 1, 3);
  r(c, L2, x - 2, g - 23, 3, 1);
  r(c, K4, x, g - 24, 1, 1);                                                                  // шпиль
}
// фонарь лежит: его не уронили — он лёг; трава уже через клетку
function lampDown(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K3, x - 13, g - 4, 2, 4); r(c, L2, x - 13, g - 4, 1, 3);                               // плита на ребре
  r(c, K4, x - 11, g - 3, 2, 2);
  r(c, K4, x - 9, g - 3, 17, 1); r(c, K1, x - 9, g - 2, 17, 1); r(c, L2, x - 6, g - 3, 4, 1); // ствол
  r(c, AS, x - 2, g - 3, 1, 2); r(c, AS, x + 4, g - 3, 1, 2);
  r(c, K4, x + 8, g - 4, 5, 1); r(c, K1, x + 8, g - 1, 5, 1); r(c, L2, x + 8, g - 4, 1, 4); r(c, AS, x + 12, g - 4, 1, 4);   // клетка
  r(c, MG, x + 10, g - 5, 1, 4); r(c, MG, x - 5, g - 4, 1, 2); r(c, MG, x + 1, g - 4, 1, 1);
}
// статуя в зимнем коробе: дощатый футляр под двускатной крышкой на цоколе; укрыли на зиму — и не сняли
function statueBox(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K4, x - 5, g - 3, 11, 3); r(c, L2, x - 5, g - 3, 11, 1); r(c, AS, x + 5, g - 3, 1, 3);    // цоколь
  r(c, BR2, x - 4, g - 16, 9, 13); r(c, L2, x - 4, g - 16, 1, 13); r(c, AS, x + 4, g - 16, 1, 13);   // доски
  r(c, K1, x - 1, g - 16, 1, 13); r(c, K1, x + 2, g - 16, 1, 13);                                    // щели между досками
  r(c, K4, x - 4, g - 13, 9, 1); r(c, L2, x - 4, g - 13, 3, 1); r(c, K4, x - 4, g - 7, 9, 1); r(c, L2, x - 4, g - 7, 3, 1);   // поперечины
  r(c, K4, x - 5, g - 17, 11, 1); r(c, L2, x - 5, g - 17, 5, 1); r(c, AS, x + 5, g - 17, 1, 1);      // крышка: свес и два ската
  r(c, BR2, x - 3, g - 18, 7, 1); r(c, L2, x - 3, g - 18, 2, 1); r(c, BR2, x - 1, g - 19, 3, 1);
}
// короб, доска оторвана: в щели — каменный локоть; остальное стоит заколоченным
function statueBoxOpen(c, X, G) {
  statueBox(c, X, G);
  const x = q(X), g = q(G);
  r(c, K0, x + 1, g - 12, 2, 5);                                                                      // щель на месте доски
  r(c, L1, x + 1, g - 11, 2, 2); r(c, AS, x + 2, g - 9, 1, 1);                                        // локоть
  r(c, BR2, x - 5, g - 4, 4, 1); r(c, L2, x - 5, g - 4, 1, 1);                                        // доска — на цоколе
}
// балюстрада, пролёт: цоколь, шесть балясин, поручень
function balustrade(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K4, x - 9, g - 2, 19, 2); r(c, L2, x - 9, g - 2, 19, 1); r(c, AS, x + 9, g - 2, 1, 2);
  for (const dx of [-8, -5, -2, 1, 4, 7]) { r(c, L1, x + dx, g - 6, 1, 4); r(c, K3, x + dx + 1, g - 6, 1, 4); r(c, L2, x + dx, g - 4, 2, 1); }
  r(c, K4, x - 9, g - 8, 19, 2); r(c, L1, x - 9, g - 8, 19, 1); r(c, AS, x + 9, g - 8, 1, 2);
}
// балюстрада, обрыв: три балясины стоят, поручень сломан, две лежат у цоколя
function balustradeEnd(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K4, x - 9, g - 2, 19, 2); r(c, L2, x - 9, g - 2, 12, 1); r(c, AS, x + 9, g - 2, 1, 2);
  for (const dx of [-8, -5, -2]) { r(c, L1, x + dx, g - 6, 1, 4); r(c, K3, x + dx + 1, g - 6, 1, 4); r(c, L2, x + dx, g - 4, 2, 1); }
  r(c, K4, x - 9, g - 8, 11, 2); r(c, L1, x - 9, g - 8, 11, 1); r(c, AS, x + 1, g - 7, 1, 1);
  r(c, L2, x + 3, g - 3, 3, 1); r(c, K3, x + 3, g - 3, 1, 1);                        // балясины на цоколе — лёжа
  r(c, L2, x + 6, g - 4, 1, 2);
}
// тумба с вазой: в вазе — бурьян, он и есть посадки
function urn(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K3, x - 3, g - 8, 7, 8); r(c, L2, x - 3, g - 8, 1, 8); r(c, AS, x + 3, g - 8, 1, 8);
  r(c, K1, x - 1, g - 6, 3, 4);                                                       // филёнка
  r(c, K4, x - 4, g - 9, 9, 1); r(c, L2, x - 4, g - 9, 8, 1); r(c, AS, x + 4, g - 9, 1, 1);
  r(c, K3, x - 1, g - 10, 3, 1);                                                      // ножка вазы
  r(c, K3, x - 2, g - 14, 5, 4); r(c, L2, x - 2, g - 14, 1, 4); r(c, AS, x + 2, g - 14, 1, 4); r(c, L1, x - 1, g - 13, 1, 2);
  r(c, K4, x - 3, g - 15, 7, 1); r(c, L2, x - 3, g - 15, 3, 1); r(c, AS, x + 3, g - 15, 1, 1);
  r(c, MG, x, g - 17, 1, 2); r(c, MG, x + 1, g - 16, 1, 1); r(c, MG, x - 1, g - 16, 1, 1);
}
// воротный столб: руст рядами, карниз, шар; на внутренней грани — петли без створки
function pier(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K4, x - 5, g - 3, 11, 3); r(c, L2, x - 5, g - 3, 11, 1); r(c, AS, x + 5, g - 3, 1, 3);
  r(c, K3, x - 4, g - 19, 9, 16); r(c, L2, x - 4, g - 19, 1, 16); r(c, AS, x + 4, g - 19, 1, 16);
  for (const yy of [7, 11, 15]) r(c, K2, x - 3, g - yy, 7, 1);                         // швы руста — тенью, не чернотой
  r(c, K2, x, g - 10, 1, 3); r(c, K2, x - 2, g - 14, 1, 3); r(c, K2, x + 1, g - 18, 1, 3);   // вертикальные — вразбежку
  r(c, K4, x - 5, g - 21, 11, 2); r(c, L1, x - 5, g - 21, 11, 1); r(c, AS, x + 5, g - 21, 1, 2);
  r(c, K3, x - 1, g - 24, 3, 3); r(c, L2, x - 1, g - 24, 1, 2); r(c, AS, x + 1, g - 23, 1, 2);   // шар
  r(c, K0, x + 5, g - 8, 1, 1); r(c, K0, x + 5, g - 16, 1, 1);                         // петли
}
// створка ворот, кованая: лежит у столба пиками к дороге
function gateLeaf(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K1, x - 11, g - 5, 22, 1); r(c, K1, x - 11, g - 1, 22, 1);
  for (let dx = -11; dx <= 10; dx += 3) r(c, K1, x + dx, g - 5, 1, 5);
  r(c, K4, x - 11, g - 5, 22, 1);
  for (let dx = -11; dx <= 10; dx += 6) r(c, AS, x + dx, g - 6, 1, 1);                  // пики
  r(c, MG, x - 6, g - 4, 1, 2); r(c, MG, x + 3, g - 3, 1, 2); r(c, MG, x + 8, g - 4, 1, 1);
}

// ── лежащее в земле ──
// дорожка: гравий светлой лентой между двух вросших бордюров; где трава взяла своё — просветы.
// w × h — поперёк и вдоль; свой рисунок на каждое место. hole(dx, dy) — где дорожки нет (dx — от оси,
// dy — от верха): по парку позже прошла дорога, и лежащее под ней не рисуется
export function walk(w, h, seed = 1, hole = null) {
  const dots = [], bands = [], hw = w >> 1;
  for (let y = 0; y < h; y++) {
    const gap = hh(Math.floor(y / 9), 3, seed) < 0.16;                                // трава поперёк — полосой
    let run = null;
    for (let x = -hw; x < hw; x++) {
      const cut = hole && hole(x, y), edge = x === -hw || x === hw - 1;
      if (!gap && !cut && !edge) { if (run === null) run = x; } else if (run !== null) { bands.push([run, y, x - run]); run = null; }
      if (cut) continue;
      if (edge) { if (hh(Math.floor(y / 6), x, seed + 5) < 0.8) dots.push([x, y, x < 0 ? L2 : AS]); continue; }
      const v = hh(x, y, seed);
      if (gap) { if (v < 0.06) dots.push([x, y, MG]); continue; }
      if (v < 0.06) dots.push([x, y, L2]); else if (v < 0.1) dots.push([x, y, AS]); else if (v > 0.99) dots.push([x, y, MG]);
    }
    if (run !== null) bands.push([run, y, hw - 1 - run]);
  }
  return { name: 'дорожка', w, h, flat: true,
    draw(c, X, G) {
      const bx = q(X), by = q(G) - h;
      c.globalAlpha = 0.13; for (const [x, y, n] of bands) r(c, L2, bx + x, by + y, n, 1); c.globalAlpha = 1;   // гравий — светлой лентой
      for (const [x, y, col] of dots) r(c, col, bx + x, by + y, 1, 1);
    } };
}
// партер: бордюр прямоугольником (вросший, с выпавшими камнями), угловые камни, внутри — овал клумбы
// и середина; газон давно бурьян. hole — как у дорожки
export function parterre(w, h, seed = 1, hole = null) {
  const dots = [], lawn = [], hw = w >> 1;
  const put = (x, y, col) => { if (!hole || !hole(x, y)) dots.push([x, y, col]); };
  for (let x = -hw; x < hw; x++) {
    if (hh(Math.floor(x / 6), 1, seed) < 0.82) put(x, 0, L2);
    if (hh(Math.floor(x / 6), 2, seed) < 0.78) put(x, h - 1, AS);
  }
  for (let y = 0; y < h; y++) {
    if (hh(Math.floor(y / 6), 3, seed) < 0.82) put(-hw, y, L2);
    if (hh(Math.floor(y / 6), 4, seed) < 0.78) put(hw - 1, y, AS);
  }
  for (const [cx, cy] of [[-hw, 0], [hw - 2, 0], [-hw, h - 2], [hw - 2, h - 2]]) { put(cx, cy, L1); put(cx + 1, cy, L2); put(cx, cy + 1, L2); put(cx + 1, cy + 1, AS); }
  const a = hw - 7, b = (h >> 1) - 6, my = h >> 1;                                     // овал клумбы — тёмной землёй, вразбежку
  for (let i = 0; i < 64; i++) {
    const u = i / 64 * Math.PI * 2, x = q(Math.cos(u) * a), y = my + q(Math.sin(u) * b);
    if (hh(i, 7, seed) < 0.7) put(x, y, K1);
  }
  for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-2, 1], [2, -1]]) put(dx, my + dy, K4);   // середина: где стояло главное
  for (let i = 0; i < Math.round(w * h / 90); i++) {                                   // бурьян
    const x = q((hh(i, 11, seed) - 0.5) * (w - 6)), y = 3 + Math.floor(hh(i, 13, seed) * (h - 6));
    put(x, y, MG); if (hh(i, 17, seed) < 0.5) put(x, y - 1, MG);
  }
  for (let y = 1; y < h - 1; y++) {                                                    // газон: мглой по земле — полосами между вырезами
    let run = null;
    for (let x = -hw + 1; x < hw - 1; x++) {
      if (!(hole && hole(x, y))) { if (run === null) run = x; } else if (run !== null) { lawn.push([run, y, x - run]); run = null; }
    }
    if (run !== null) lawn.push([run, y, hw - 1 - run]);
  }
  return { name: 'партер', w, h, flat: true,
    draw(c, X, G) {
      const bx = q(X), by = q(G) - h;
      c.globalAlpha = 0.16; for (const [x, y, n] of lawn) r(c, MG, bx + x, by + y, n, 1); c.globalAlpha = 1;
      for (const [x, y, col] of dots) r(c, col, bx + x, by + y, 1, 1);
    } };
}
// чаша фонтана, сухая: борт кольцом (к свету — светлый, справа — пеплом), под бортом тень, дно в трещинах,
// посередине — обрубок стояка; справа борт выбит, камни тут же
function basin(c, X, G) {
  const x = q(X), g = q(G), A = 17, B = 8, cy = g - 9;
  for (let dy = -B; dy <= B; dy++) for (let dx = -A; dx <= A; dx++) {
    const e = (dx * dx) / (A * A) + (dy * dy) / (B * B);
    if (e > 1) continue;
    const ei = (dx * dx) / ((A - 2.2) * (A - 2.2)) + (dy * dy) / ((B - 1.6) * (B - 1.6));
    if (ei > 1) {                                                                      // борт
      if (dx > 11 && dy > -3 && dy < 3) continue;                                      // выбит
      r(c, dx + dy * 1.5 < -3 ? L2 : dx + dy * 1.5 > 9 ? AS : K4, x + dx, cy + dy, 1, 1);
    } else if (dy < -B + 4.2 && ei > 0.5) r(c, K0, x + dx, cy + dy, 1, 1);             // тень под ближним к свету бортом
    else r(c, hh(dx, dy, 5) < 0.12 ? K4 : K2, x + dx, cy + dy, 1, 1);                  // дно
  }
  for (const [dx, dy] of [[-9, 1], [-8, 2], [-7, 2], [-6, 3], [-5, 3], [3, -2], [4, -1], [5, -1], [6, 0], [7, 0], [-1, 4], [0, 5], [1, 5]]) r(c, K0, x + dx, cy + dy, 1, 1);   // трещины
  r(c, K3, x - 1, cy - 3, 3, 4); r(c, L2, x - 1, cy - 3, 1, 3); r(c, AS, x + 1, cy - 2, 1, 3); r(c, K0, x, cy - 3, 1, 1);   // стояк
  for (const [dx, dy] of [[-4, 2], [6, 3], [-10, -1], [9, -3]]) r(c, BR2, x + dx, cy + dy, 2, 1);   // листья на дне
  r(c, L2, x + 15, cy + 3, 2, 1); r(c, K4, x + 16, cy + 4, 2, 1); r(c, AS, x + 14, cy + 5, 1, 1);   // камни борта
}
// ступени террасы: три, нижняя шире; проступь к свету, подступёнок в тени
function steps(c, X, G) {
  const x = q(X), g = q(G);
  for (let i = 0; i < 3; i++) {
    const hw = 11 + i * 2, y = g - 6 + i * 2;
    r(c, L2, x - hw, y, hw * 2, 1); r(c, K1, x - hw, y + 1, hw * 2, 1);
    r(c, L1, x - hw, y, 3, 1); r(c, AS, x + hw - 1, y, 1, 2);
  }
  r(c, MG, x - 6, g - 4, 1, 1); r(c, MG, x + 8, g - 2, 1, 1); r(c, K0, x + 2, g - 6, 3, 1);          // трава в шве, выбитый край
}

// вид → { name, w, h, draw, flat? }
export const PARK = {
  stump: { name: 'спил аллеи', w: 8, h: 5, draw: stump },
  stumpShoots: { name: 'спил с порослью', w: 8, h: 9, draw: stumpShoots },
  topiary: { name: 'стриженое дерево', w: 11, h: 22, draw: topiary },
  lamp: { name: 'фонарь без стёкол', w: 7, h: 24, draw: lamp },
  lampDown: { name: 'фонарь лежит', w: 26, h: 5, draw: lampDown },
  statueBox: { name: 'статуя в зимнем коробе', w: 11, h: 19, draw: statueBox },
  statueBoxOpen: { name: 'короб, доска оторвана', w: 11, h: 19, draw: statueBoxOpen },
  balustrade: { name: 'балюстрада', w: 19, h: 8, draw: balustrade },
  balustradeEnd: { name: 'балюстрада, обрыв', w: 19, h: 8, draw: balustradeEnd },
  urn: { name: 'тумба с вазой', w: 9, h: 17, draw: urn },
  pier: { name: 'воротный столб', w: 11, h: 24, draw: pier },
  gateLeaf: { name: 'створка ворот', w: 22, h: 6, draw: gateLeaf },
  basin: { name: 'чаша фонтана', w: 38, h: 18, draw: basin, flat: true },
  steps: { name: 'ступени террасы', w: 30, h: 6, draw: steps, flat: true },
};
void NI;
