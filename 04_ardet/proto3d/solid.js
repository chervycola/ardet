// ═══════════════════════════════════════
// ОБЪЁМ ИЗ РИСУНКА — рисунок выдавлен в толщину, как брусок по трафарету: лицо и изнанка —
// сам рисунок, торцы — полоски краски крайних точек рисунка. Проём в рисунке остаётся проёмом
// (в ворота пилона видно насквозь). Стоит в мире неподвижно: лицом на юг, как в игре, или повёрнут вокруг
// своей середины (at.rot) — за городком вещи стоят лицом к городку. У изнанки к u прибавлено 2: по этому её узнаёт краска.
// Это «простой объём» из трёх путей пробы: карточка — выдавленный рисунок — настоящая модель.
// ═══════════════════════════════════════

// data — точки листа (RGBA), AS — сторона листа; card — { u0, v0, u1, v1, w, h } в точках листа;
// at — { X, Y (низ рисунка), Z (лицо до поворота), depth, scale — во сколько раз крупнее рисунка, rot — поворот вокруг отвеса }
export function extrude(data, AS, card, at, minA = 102) {
  const { u0, v0, w, h } = card, zf = at.Z, zb = at.Z - at.depth;
  const pos = [], nrm = [], uv = [], idx = [];
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[((v0 + y) * AS + u0 + x) * 4 + 3] >= minA;
  const sc = at.scale ?? 1;
  const X = x => at.X + (x - w / 2) * sc, Y = y => at.Y + (h - y) * sc;   // x, y — в точках рисунка от левого верхнего угла
  const rot = at.rot ?? 0, cr = Math.cos(rot), sr = Math.sin(rot), pz = at.Z - at.depth / 2;   // ось поворота — середина толщины: след вещи остаётся на месте
  const quad = (p, n, t, back = false) => {
    const b = pos.length / 3;
    for (let i = 0; i < 4; i++) {
      const dx = p[i][0] - at.X, dz = p[i][2] - pz;
      pos.push(at.X + dx * cr + dz * sr, p[i][1], pz - dx * sr + dz * cr); nrm.push(n[0] * cr + n[2] * sr, n[1], -n[0] * sr + n[2] * cr);
      uv.push(t[i][0] / AS + (back ? 2 : 0), t[i][1] / AS);
    }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  // лицо и изнанка
  for (const [z, nz] of [[zf, 1], [zb, -1]]) {
    quad([[X(0), Y(h), z], [X(w), Y(h), z], [X(w), Y(0), z], [X(0), Y(0), z]], [0, 0, nz],
      [[u0, v0 + h], [u0 + w, v0 + h], [u0 + w, v0], [u0, v0]], nz < 0);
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
