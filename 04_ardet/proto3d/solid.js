// ═══════════════════════════════════════
// ОБЪЁМ ИЗ РИСУНКА — рисунок выдавлен в толщину, как брусок по трафарету: лицо и изнанка —
// сам рисунок, торцы — полоски краски крайних точек рисунка. Проём в рисунке остаётся проёмом
// (в ворота пилона видно насквозь). Стоит в мире неподвижно, лицом на юг — как в игре.
// Это «простой объём» из трёх путей пробы: карточка — выдавленный рисунок — настоящая модель.
// ═══════════════════════════════════════

// data — точки листа (RGBA), AS — сторона листа; card — { u0, v0, u1, v1, w, h } в точках листа;
// at — { X, Y (низ рисунка), Z (лицо), depth }
export function extrude(data, AS, card, at, minA = 102) {
  const { u0, v0, w, h } = card, zf = at.Z, zb = at.Z - at.depth;
  const pos = [], nrm = [], uv = [], idx = [];
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[((v0 + y) * AS + u0 + x) * 4 + 3] >= minA;
  const X = x => at.X - w / 2 + x, Y = y => at.Y + h - y;                 // x, y — в точках рисунка от левого верхнего угла
  const quad = (p, n, t) => {
    const b = pos.length / 3;
    for (let i = 0; i < 4; i++) { pos.push(p[i][0], p[i][1], p[i][2]); nrm.push(n[0], n[1], n[2]); uv.push(t[i][0] / AS, t[i][1] / AS); }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  // лицо (на юг) и изнанка (на север)
  for (const [z, nz] of [[zf, 1], [zb, -1]]) {
    quad([[X(0), Y(h), z], [X(w), Y(h), z], [X(w), Y(0), z], [X(0), Y(0), z]], [0, 0, nz],
      [[u0, v0 + h], [u0 + w, v0 + h], [u0 + w, v0], [u0, v0]]);
  }
  // торцы слева и справа: по столбцам, подряд идущие точки — одной полосой
  for (let x = 0; x < w; x++) for (const side of [-1, 1]) {
    let y = 0;
    while (y < h) {
      if (!(solid(x, y) && !solid(x + side, y))) { y++; continue; }
      const ya = y; while (y < h && solid(x, y) && !solid(x + side, y)) y++;
      const xe = side < 0 ? x : x + 1, uc = u0 + x + 0.5;
      quad([[X(xe), Y(y), zf], [X(xe), Y(y), zb], [X(xe), Y(ya), zb], [X(xe), Y(ya), zf]], [side, 0, 0],
        [[uc, v0 + y], [uc, v0 + y], [uc, v0 + ya], [uc, v0 + ya]]);
    }
  }
  // торцы сверху и снизу: по строкам
  for (let y = 0; y < h; y++) for (const side of [-1, 1]) {
    let x = 0;
    while (x < w) {
      if (!(solid(x, y) && !solid(x, y + side))) { x++; continue; }
      const xa = x; while (x < w && solid(x, y) && !solid(x, y + side)) x++;
      const ye = side < 0 ? y : y + 1, vc = v0 + y + 0.5;
      quad([[X(xa), Y(ye), zf], [X(x), Y(ye), zf], [X(x), Y(ye), zb], [X(xa), Y(ye), zb]], [0, -side, 0],
        [[u0 + xa, vc], [u0 + x, vc], [u0 + x, vc], [u0 + xa, vc]]);
    }
  }
  return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), uv: new Float32Array(uv), idx: new Uint32Array(idx), quads: idx.length / 6 };
}
