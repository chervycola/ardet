// ═══════════════════════════════════════
// ВХОДЫ У ВЫСОКИХ ПОСТРОЕК — общее для четырёх (way_hotel.js, way_mast.js, way_pagoda.js, way_ostank.js; свод — way_towers.js). Меры, краски, оси — waykit.js, ровное место — way_bed.js.
// Чистый модуль.
// ═══════════════════════════════════════
// грань лицом к точке to
export const face = (m, P, ink, to) => { let nx = 0, ny = 0, nz = 0, cx = 0, cy = 0, cz = 0; P.forEach((u, i) => { const v = P[(i + 1) % P.length]; nx += (u[1] - v[1]) * (u[2] + v[2]); ny += (u[2] - v[2]) * (u[0] + v[0]); nz += (u[0] - v[0]) * (u[1] + v[1]); cx += u[0] / P.length; cy += u[1] / P.length; cz += u[2] / P.length; }); m.poly((to[0] - cx) * nx + (to[1] - cy) * ny + (to[2] - cz) * nz < 0 ? P.slice().reverse() : P, ink); };
// поднять тон граней в тени: иначе железо в шахте печатается чёрным
export const lift = (m, v0, e) => { for (let i = v0, n = m.p.length / 3; i < n; i++) if (m.a[i * 4] > 0.5 && !m.a[i * 4 + 1]) m.a[i * 4 + 3] = e; };
// события ответа — один раз, когда часы дела их проходят (снимок с остановленными часами молчит)
export function once(mem, t, list) { const was = mem.t ?? (t < 0.3 ? -1 : t); mem.t = t; if (!(t < 60)) return; const a = was < t ? was : t < was ? -1 : t; for (const [at, f] of list) if (a < at && t >= at) f(); }
// рамка по осям вещи вокруг прямоугольника в осях входа: поляна и пределы пола не поворачиваются сами
export const around = (F, x0, x1, z0, z1) => { const P = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(q => F.world(...q)), a = P.map(q => q[0]), b = P.map(q => q[1]); return [Math.min(...a), Math.max(...a), Math.min(...b), Math.max(...b)]; };
// точка карты в осях задней стены: at — её середина, out — наружу
export const spot = (at, out, x, z) => { const l = Math.hypot(...out), s = out[0] / l, c = out[1] / l; return [at[0] + x * c + z * s, at[1] - x * s + z * c].map(v => +v.toFixed(1)); };
