// ПОД КОРПУСОМ — дирижабль у мачты: ходят под ним и по его снегу (proto3d/underhull.js). Чистым счётом
export default async function ({ test, ok, eq }) {
  const { underHull, UH } = await import('../proto3d/underhull.js');
  const box = (M, x0, y0, z0, x1, y1, z1) => { const n = M.pos.length / 3, P = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]; M.pos.push(...P.flat()); for (const [a, b, c, d] of [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]]) M.idx.push(n + a, n + b, n + c, n + a, n + c, n + d); };
  const M = { pos: [], idx: [] }; box(M, -180, 0, -90, 180, 20, 90); box(M, -150, 20, -4, -142, 180, 4); box(M, -120, 20, -10, -95, 36, 10); box(M, -130, 110, -40, 170, 190, 40);      // подушка, мачта, лебёдка, корпус
  const turn = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
  for (const a of [0, 0.7]) test(`под корпусом · по снегу под дирижаблем ходят; держат мачта, лебёдка и край подушки выше шага · поворот ${a}`, () => {
    const at = { X: 500, Z: -300, cr: Math.cos(a), sr: Math.sin(a) }, W = { pos: [], idx: M.idx }; for (let i = 0; i < M.pos.length; i += 3) { const [x, z] = turn(M.pos[i], M.pos[i + 2], a); W.pos.push(x + 500, M.pos[i + 1] + 50, z - 300); }
    const P = (x, z) => { const [u, v] = turn(x, z, a); return [u + 500, v - 300]; }, flat = () => 50, U = underHull(W, 50, at, flat);
    for (const [x, z] of [[40, 0], [100, 30], [-60, 60], [150, -70]]) { eq(U.solid(...P(x, z)), false, `под корпусом держит пустое место ${x},${z}:`); eq(Math.round(U.floor(...P(x, z))), 70, 'пол — верх подушки:'); }
    for (const [x, z, w] of [[-146, 0, 'мачта'], [-110, 9, 'лебёдка'], [178, 0, 'край подушки'], [0, 88, 'край подушки']]) eq(U.solid(...P(x, z)), true, w + ' не держит:');
    eq([U.floor(...P(260, 0)), U.solid(...P(260, 0))], [null, false], 'поодаль:');
    // земля подходит к снегу: выше шага ничего не торчит — на подушку входят; земля выше подушки — пол земля
    const V = underHull(W, 50, at, () => 50 + 20 - UH.STEP + 1); eq([V.solid(...P(178, 0)), V.solid(...P(-146, 0)), Math.round(V.floor(...P(150, 0)))], [false, true, 70]); eq(underHull(W, 50, at, () => 74).floor(...P(40, 0)), null);
  });
}
