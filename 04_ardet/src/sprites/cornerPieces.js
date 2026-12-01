// ═══════════════════════════════════════
// УГЛОВЫЕ ШТУКИ — три слоя мелочи для пустых углов колец:
//   1. Каменные вехи эпох (по одной на кольцо, в дополнение к обломкам)
//   2. Следы жизни по сторонам света (юг, запад, север, восток, равнина)
//   3. Нечаянные находки — штуки, которых быть не должно (везде, редко)
// Контракт: x — середина, gy — линия земли, рисунок в w×h.
// Свет — слева, кромка пеплом справа.
// ═══════════════════════════════════════
const NI = '#0D0B0A', AS = '#8A8D8F', MG = '#3D4A3A';
const K0 = '#15100c', K1 = '#241c14', K2 = '#2a2620', K3 = '#34302a', K4 = '#3a3328';
const BR = '#3a2818', L1 = '#c8b89a', L2 = '#b0a284';
const RUST = '#4a3420', CONC = '#5a5650', CONC_D = '#3e3b36';
const q = Math.round;
function r(c, col, x, y, w, h) { c.fillStyle = col; c.fillRect(x, y, w, h); }
function ln(c, col, x0, y0, x1, y1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
  c.fillStyle = col;
  for (let i = 0; i <= n; i++) c.fillRect(q(x0 + (x1 - x0) * i / n), q(y0 + (y1 - y0) * i / n), 1, 1);
}

// ══════════ СЛОЙ 1: каменные вехи эпох ══════════

// 1 · осевое: дольмен — плита на двух камнях
function dolmen(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K3, x - 5, g - 5, 3, 5); r(c, L2, x - 5, g - 5, 1, 5);
  r(c, K3, x + 2, g - 4, 3, 4); r(c, AS, x + 4, g - 4, 1, 4);
  r(c, NI, x - 2, g - 3, 4, 2);
  r(c, K3, x - 6, g - 8, 13, 3); r(c, L2, x - 6, g - 8, 13, 1);
  r(c, AS, x + 6, g - 7, 1, 2); r(c, MG, x - 4, g - 7, 2, 1);
}

// 2 · портики: капитель на земле — завиток ионической волюты
function capital(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K3, x - 5, g - 4, 11, 4); r(c, L2, x - 5, g - 4, 11, 1); r(c, AS, x + 5, g - 4, 1, 4);
  r(c, K4, x - 6, g - 5, 13, 1); r(c, L2, x - 6, g - 5, 1, 1);
  r(c, K3, x - 4, g - 7, 4, 2); r(c, L2, x - 4, g - 7, 1, 2);
  r(c, K3, x + 1, g - 7, 4, 2); r(c, AS, x + 4, g - 7, 1, 2);
  r(c, NI, x - 2, g - 3, 2, 1); r(c, NI, x + 2, g - 3, 2, 1);
}

// 3 · сад света: каменный крест — кельтский, невысокий, кольцо в центре
function stoneCross(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K3, x - 1, g - 14, 3, 14); r(c, L2, x - 1, g - 14, 1, 14);
  r(c, K3, x - 4, g - 11, 9, 2); r(c, L2, x - 4, g - 11, 9, 1);
  r(c, NI, x, g - 11, 1, 1);
  r(c, K4, x - 3, g - 2, 7, 2); r(c, L2, x - 3, g - 2, 7, 1);
  r(c, MG, x + 1, g - 6, 1, 2);
}

// 4 · два очага: огарок минарета — основание, обломанный круглый ствол
function minaretStub(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K4, x - 4, g - 2, 8, 2); r(c, L2, x - 4, g - 2, 8, 1);
  r(c, K3, x - 3, g - 10, 6, 8); r(c, L2, x - 3, g - 10, 1, 8);
  r(c, AS, x + 2, g - 9, 1, 7);
  r(c, K3, x - 2, g - 11, 4, 1); r(c, L2, x - 2, g - 12, 3, 1);
  r(c, K0, x, g - 7, 1, 1); r(c, K0, x - 1, g - 5, 1, 1);
}

// 5 · просвещение: бюст без головы — торс на постаменте
function headlessBust(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K4, x - 3, g - 3, 7, 3); r(c, L2, x - 3, g - 3, 7, 1); r(c, AS, x + 3, g - 3, 1, 3);
  r(c, K3, x - 2, g - 10, 5, 7); r(c, L2, x - 2, g - 10, 1, 7);
  r(c, AS, x + 2, g - 9, 1, 6);
  r(c, K3, x - 3, g - 8, 1, 2); r(c, K3, x + 3, g - 8, 1, 2);
  r(c, K4, x - 1, g - 11, 3, 1); r(c, NI, x, g - 11, 1, 1);
}

// 6 · пар и тени: чугунный столбик — тумба с кольцом, ржавая
function ironBollard(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K1, x - 2, g - 2, 5, 2); r(c, AS, x + 2, g - 2, 1, 2);
  r(c, K1, x - 1, g - 9, 3, 7); r(c, AS, x + 1, g - 8, 1, 6);
  r(c, RUST, x - 2, g - 6, 5, 1);
  r(c, K1, x - 2, g - 11, 5, 2); r(c, L2, x - 2, g - 11, 5, 1);
  r(c, RUST, x + 3, g - 8, 1, 2);
}

// 7 · катастрофы: бетонный куб с арматурой
function concreteCube(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K3, x - 5, g - 8, 10, 8); r(c, L2, x - 5, g - 8, 10, 1);
  r(c, L2, x - 5, g - 7, 1, 7); r(c, AS, x + 4, g - 7, 1, 7);
  r(c, RUST, x - 2, g - 11, 1, 3); r(c, RUST, x + 1, g - 10, 1, 2);
  r(c, K0, x - 4, g - 7, 2, 2);
}

// 8 · неон: вентшахта — бетонное основание, козырёк из жести
function ventShaft(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K3, x - 4, g - 8, 8, 8); r(c, L2, x - 4, g - 8, 1, 8); r(c, AS, x + 3, g - 7, 1, 7);
  r(c, L2, x - 4, g - 8, 8, 1);
  r(c, K1, x - 5, g - 10, 10, 2); r(c, AS, x + 4, g - 10, 1, 2);
  r(c, NI, x - 2, g - 8, 4, 1);
}

// 9 · сейчас: серверный блок — стойка без дверцы, платы внутри
function serverBlock(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K1, x - 4, g - 14, 8, 14); r(c, AS, x + 3, g - 13, 1, 13);
  r(c, L2, x - 4, g - 14, 8, 1); r(c, L2, x - 4, g - 13, 1, 13);
  r(c, NI, x - 2, g - 12, 5, 10);
  for (let y = g - 11; y < g - 3; y += 2) { r(c, K3, x - 1, y, 3, 1); r(c, MG, x + 1, y, 1, 1); }
  r(c, RUST, x - 1, g - 2, 1, 1);
}

// ══════════ СЛОЙ 2: следы жизни по сторонам ══════════

// ── юг ──

// сухой колодец: каменное кольцо, пусто
function dryWell(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K3, x - 5, g - 3, 10, 3); r(c, L2, x - 5, g - 3, 10, 1); r(c, AS, x + 4, g - 3, 1, 3);
  r(c, NI, x - 3, g - 2, 6, 1);
  r(c, K4, x - 6, g - 4, 2, 2); r(c, K4, x + 4, g - 4, 2, 2);
  r(c, L2, x - 6, g - 4, 1, 2);
}

// кострище: круг камней, зола в центре
function fireRing(c, X, G) {
  const x = q(X), g = q(G);
  for (const [dx, dy] of [[-4, -1], [-3, 0], [3, 0], [4, -1], [-1, 0], [1, 0], [-4, 0], [4, 0]])
    r(c, K3, x + dx, g + dy, 2, 1);
  r(c, K0, x - 2, g - 1, 4, 1); r(c, AS, x - 1, g - 2, 2, 1);
  r(c, K1, x, g - 1, 1, 1);
}

// арык: канавка с сухим дном, два бортика
function irrigationDitch(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K4, x - 8, g - 2, 16, 1); r(c, L2, x - 8, g - 2, 16, 1);
  r(c, K3, x - 7, g - 1, 14, 1);
  r(c, K4, x - 8, g - 3, 16, 1);
  r(c, NI, x - 6, g - 2, 12, 1);
}

// ── запад ──

// поленница: дрова стопкой
function woodpile(c, X, G) {
  const x = q(X), g = q(G);
  for (let row = 0; row < 3; row++) {
    const y = g - 2 - row * 3, w = 10 - row * 2;
    r(c, BR, x - w / 2, y, w, 2); r(c, L2, x - w / 2, y, w, 1);
    r(c, K0, x - w / 2 + 2, y + 1, 1, 1); r(c, K0, x + 1, y + 1, 1, 1);
  }
  r(c, AS, x + 4, g - 2, 1, 2);
}

// пень с топором: пень широкий, топор воткнут
function stumpAxe(c, X, G) {
  const x = q(X), g = q(G);
  r(c, BR, x - 4, g - 5, 8, 5); r(c, L2, x - 4, g - 5, 1, 5);
  r(c, L2, x - 4, g - 5, 8, 1); r(c, AS, x + 3, g - 4, 1, 4);
  r(c, K1, x + 1, g - 10, 1, 5); r(c, AS, x + 1, g - 10, 1, 1);
  r(c, K3, x, g - 10, 1, 2); r(c, L2, x, g - 10, 1, 1);
}

// ведро: жестяное, помятое, на боку
function bucket(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K3, x - 3, g - 5, 7, 5); r(c, AS, x + 3, g - 5, 1, 4);
  r(c, L2, x - 3, g - 5, 7, 1); r(c, L2, x - 3, g - 4, 1, 3);
  r(c, K1, x - 3, g - 3, 7, 1); r(c, K1, x - 3, g - 1, 7, 1);
  r(c, RUST, x - 2, g - 2, 1, 1);
  r(c, K2, x - 1, g - 7, 3, 2); r(c, AS, x + 1, g - 7, 1, 1);
}

// ── север ──

// рыбная сушилка: два столба, перекладина, рыбины
function fishRack(c, X, G) {
  const x = q(X), g = q(G);
  r(c, BR, x - 6, g - 10, 1, 10); r(c, BR, x + 5, g - 10, 1, 10);
  r(c, L2, x - 6, g - 10, 1, 1); r(c, L2, x + 5, g - 10, 1, 1);
  r(c, K1, x - 6, g - 10, 12, 1);
  for (const dx of [-4, -1, 2]) { r(c, AS, x + dx, g - 9, 1, 4); r(c, L2, x + dx, g - 9, 1, 1); }
}

// нарты: деревянные полозья, дуги
function sled(c, X, G) {
  const x = q(X), g = q(G);
  r(c, BR, x - 6, g - 1, 12, 1); r(c, L2, x - 6, g - 1, 12, 1);
  r(c, BR, x - 7, g - 2, 2, 1); r(c, BR, x + 5, g - 2, 2, 1);
  r(c, K1, x - 5, g - 4, 10, 1);
  r(c, BR, x - 4, g - 3, 1, 2); r(c, BR, x + 3, g - 3, 1, 2);
  r(c, L2, x - 4, g - 4, 1, 1); r(c, L2, x + 3, g - 4, 1, 1);
}

// ледовый якорь: рогатина в лёд
function iceAnchor(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K1, x, g - 8, 1, 8); r(c, AS, x, g - 8, 1, 1);
  ln(c, K1, x, g - 3, x - 3, g); ln(c, K1, x, g - 3, x + 3, g);
  r(c, K1, x - 2, g - 9, 5, 1);
  r(c, L1, x - 1, g, 3, 1);
}

// ── восток ──

// каменный фонарь: квадратная башенка, кровелька
function stoneLantern(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K3, x - 1, g - 3, 3, 3); r(c, L2, x - 1, g - 3, 1, 3);
  r(c, K3, x - 2, g - 8, 5, 5); r(c, L2, x - 2, g - 8, 1, 5);
  r(c, NI, x - 1, g - 7, 3, 2);
  r(c, K4, x - 3, g - 10, 7, 2); r(c, L2, x - 3, g - 10, 7, 1);
  r(c, K3, x - 2, g - 11, 5, 1); r(c, K3, x - 1, g - 12, 3, 1); r(c, K3, x, g - 13, 1, 1);
}

// горбатый мостик: каменная дуга
function humpBridge(c, X, G) {
  const x = q(X), g = q(G);
  for (let i = -6; i <= 6; i++) {
    const h = q(3 * (1 - (i / 6) ** 2));
    r(c, K3, x + i, g - h - 1, 1, h + 1); if (i === -6) r(c, L2, x + i, g - h - 1, 1, h + 1);
  }
  r(c, L2, x - 6, g - 4, 13, 1); r(c, AS, x + 6, g - 1, 1, 1);
}

// бамбуковая ограда: три стебля, горизонтальная перевязь
function bambooFence(c, X, G) {
  const x = q(X), g = q(G);
  for (const dx of [-4, 0, 4]) {
    r(c, MG, x + dx, g - 10, 1, 10); r(c, '#4a5a42', x + dx, g - 10, 1, 1);
  }
  r(c, K2, x - 4, g - 7, 9, 1); r(c, K2, x - 4, g - 4, 9, 1);
}

// ── равнина ──

// межевой столб: камень с зарубкой
function boundaryPost(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K3, x - 2, g - 10, 4, 10); r(c, L2, x - 2, g - 10, 1, 10);
  r(c, AS, x + 1, g - 9, 1, 9); r(c, L2, x - 2, g - 10, 4, 1);
  r(c, K0, x - 1, g - 6, 2, 1);
}

// колея: две борозды в земле
function cartRuts(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K2, x - 6, g - 1, 12, 1); r(c, K1, x - 5, g - 2, 10, 1);
  r(c, K2, x - 4, g, 2, 1); r(c, K2, x + 2, g, 2, 1);
  r(c, L2, x - 6, g - 2, 1, 1);
}

// колышки с бечевой: три колышка, нить провисает
function stakes(c, X, G) {
  const x = q(X), g = q(G);
  for (const dx of [-5, 0, 5]) { r(c, BR, x + dx, g - 5, 1, 5); r(c, L2, x + dx, g - 5, 1, 1); }
  ln(c, L2, x - 5, g - 4, x, g - 3); ln(c, L2, x, g - 3, x + 5, g - 4);
}

// ══════════ СЛОЙ 3: нечаянные находки ══════════

// камень с отпечатком ладони
function handprintStone(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K3, x - 5, g - 7, 10, 7); r(c, L2, x - 5, g - 7, 10, 1);
  r(c, L2, x - 5, g - 6, 1, 6); r(c, AS, x + 4, g - 6, 1, 6);
  r(c, K2, x - 2, g - 5, 4, 3);
  for (const dx of [-2, -1, 0, 1]) r(c, K2, x + dx, g - 6, 1, 1);
  r(c, K2, x + 2, g - 4, 1, 1);
}

// идеальная сфера: отполированный камень
function perfectSphere(c, X, G) {
  const x = q(X), g = q(G);
  for (let dy = -4; dy <= 0; dy++) {
    const w = q(4 * Math.sqrt(1 - ((dy + 2) / 4.5) ** 2));
    if (w > 0) r(c, K3, x - w, g + dy, 2 * w + 1, 1);
  }
  r(c, L2, x - 2, g - 4, 2, 1); r(c, L2, x - 3, g - 3, 1, 2);
  r(c, AS, x + 2, g - 2, 1, 2);
}

// два камня, касающиеся друг друга
function twoStones(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K3, x - 5, g - 6, 5, 6); r(c, L2, x - 5, g - 6, 1, 6); r(c, L2, x - 5, g - 6, 5, 1);
  r(c, K4, x, g - 8, 4, 8); r(c, L2, x, g - 8, 1, 8); r(c, L2, x, g - 8, 4, 1);
  r(c, AS, x + 3, g - 7, 1, 7); r(c, AS, x - 1, g - 5, 1, 5);
}

// одинокая тонкая колонна
function loneColumn(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K4, x - 3, g - 2, 6, 2); r(c, L2, x - 3, g - 2, 6, 1);
  r(c, K3, x - 1, g - 18, 3, 16); r(c, L2, x - 1, g - 18, 1, 16);
  r(c, AS, x + 1, g - 17, 1, 15);
  r(c, MG, x, g - 10, 1, 2);
}

// лодка вверх дном на суше
function invertedBoat(c, X, G) {
  const x = q(X), g = q(G);
  for (let i = -8; i <= 8; i++) {
    const h = q(4 * (1 - (i / 8) ** 2));
    r(c, BR, x + i, g - h - 1, 1, h + 1);
  }
  r(c, L2, x - 8, g - 1, 17, 1); r(c, AS, x + 7, g - 2, 1, 1);
  r(c, K1, x, g - 5, 1, 1);
}

// якорь в поле: далеко от воды
function fieldAnchor(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K1, x, g - 14, 1, 14); r(c, AS, x, g - 14, 1, 1);
  r(c, K1, x - 1, g - 13, 3, 1); r(c, K1, x, g - 15, 1, 1);
  ln(c, K1, x, g - 3, x - 4, g - 1); ln(c, K1, x, g - 3, x + 4, g - 1);
  r(c, RUST, x - 4, g - 1, 1, 1); r(c, RUST, x + 4, g - 1, 1, 1);
  r(c, RUST, x, g - 8, 1, 2);
}

// солнечные часы: диск с гномоном
function sundial(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K4, x - 5, g - 2, 10, 2); r(c, L2, x - 5, g - 2, 10, 1);
  r(c, K3, x - 4, g - 3, 8, 1); r(c, L2, x - 4, g - 3, 1, 1);
  r(c, AS, x + 3, g - 3, 1, 1);
  r(c, K1, x, g - 7, 1, 4); r(c, AS, x, g - 7, 1, 1);
  for (const dx of [-3, 3]) r(c, K2, x + dx, g - 2, 1, 1);
}

// чаша для дождя с монетой на дне
function rainBowl(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K3, x - 4, g - 4, 2, 4); r(c, L2, x - 4, g - 4, 1, 4);
  r(c, K3, x + 2, g - 4, 2, 4); r(c, AS, x + 3, g - 4, 1, 4);
  r(c, K3, x - 4, g - 4, 8, 1); r(c, L2, x - 4, g - 4, 8, 1);
  r(c, K3, x - 2, g - 1, 4, 1);
  r(c, L1, x, g - 1, 1, 1);
}

// три ступени в никуда: каменная лестница, которая ведёт в траву
function threeSteps(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K4, x - 5, g - 2, 10, 2); r(c, L2, x - 5, g - 2, 10, 1);
  r(c, K3, x - 4, g - 5, 8, 3); r(c, L2, x - 4, g - 5, 8, 1); r(c, L2, x - 4, g - 4, 1, 2);
  r(c, K3, x - 3, g - 8, 6, 3); r(c, L2, x - 3, g - 8, 6, 1); r(c, L2, x - 3, g - 7, 1, 2);
  r(c, AS, x + 4, g - 2, 1, 2); r(c, AS, x + 3, g - 5, 1, 3); r(c, AS, x + 2, g - 8, 1, 3);
}

// дверная рама без стен
function doorframe(c, X, G) {
  const x = q(X), g = q(G);
  r(c, K3, x - 4, g - 15, 2, 15); r(c, L2, x - 4, g - 15, 1, 15);
  r(c, K3, x + 2, g - 14, 2, 14); r(c, AS, x + 3, g - 14, 1, 14);
  r(c, K3, x - 4, g - 16, 8, 2); r(c, L2, x - 4, g - 16, 8, 1);
  r(c, MG, x - 4, g - 3, 1, 2); r(c, MG, x + 3, g - 5, 1, 2);
}

// ══════════ ЭКСПОРТ ══════════

// слой 1: по одной вехе на кольцо (индекс 0 — осевое)
export const EPOCH_STONES = [
  { name: 'дольмен', w: 14, h: 8, draw: dolmen },
  { name: 'капитель', w: 14, h: 7, draw: capital },
  { name: 'каменный крест', w: 10, h: 14, draw: stoneCross },
  { name: 'огарок минарета', w: 8, h: 12, draw: minaretStub },
  { name: 'бюст без головы', w: 8, h: 11, draw: headlessBust },
  { name: 'чугунная тумба', w: 6, h: 11, draw: ironBollard },
  { name: 'бетонный куб', w: 10, h: 11, draw: concreteCube },
  { name: 'вентшахта', w: 10, h: 10, draw: ventShaft },
  { name: 'серверный блок', w: 8, h: 14, draw: serverBlock },
];

// слой 2: по стороне света
export const SIDE_PIECES = {
  south: [
    { name: 'сухой колодец', w: 12, h: 4, draw: dryWell },
    { name: 'кострище', w: 10, h: 2, draw: fireRing },
    { name: 'арык', w: 16, h: 3, draw: irrigationDitch },
  ],
  west: [
    { name: 'поленница', w: 10, h: 8, draw: woodpile },
    { name: 'пень с топором', w: 8, h: 10, draw: stumpAxe },
    { name: 'ведро', w: 8, h: 7, draw: bucket },
  ],
  north: [
    { name: 'рыбная сушилка', w: 12, h: 10, draw: fishRack },
    { name: 'нарты', w: 14, h: 4, draw: sled },
    { name: 'ледовый якорь', w: 7, h: 9, draw: iceAnchor },
  ],
  east: [
    { name: 'каменный фонарь', w: 7, h: 13, draw: stoneLantern },
    { name: 'горбатый мостик', w: 13, h: 4, draw: humpBridge },
    { name: 'бамбуковая ограда', w: 9, h: 10, draw: bambooFence },
  ],
  plain: [
    { name: 'межевой столб', w: 4, h: 10, draw: boundaryPost },
    { name: 'колея', w: 12, h: 2, draw: cartRuts },
    { name: 'колышки с бечевой', w: 11, h: 5, draw: stakes },
  ],
};

// слой 3: нечаянные находки (везде)
export const ODDITIES = [
  { name: 'камень с ладонью', w: 10, h: 7, draw: handprintStone },
  { name: 'сфера', w: 8, h: 5, draw: perfectSphere },
  { name: 'два камня', w: 8, h: 8, draw: twoStones },
  { name: 'одинокая колонна', w: 6, h: 18, draw: loneColumn },
  { name: 'лодка кверху дном', w: 17, h: 5, draw: invertedBoat },
  { name: 'якорь в поле', w: 9, h: 15, draw: fieldAnchor },
  { name: 'солнечные часы', w: 10, h: 7, draw: sundial },
  { name: 'чаша для дождя', w: 8, h: 4, draw: rainBowl },
  { name: 'три ступени', w: 10, h: 8, draw: threeSteps },
  { name: 'дверная рама', w: 8, h: 16, draw: doorframe },
];
