// ВЕЩЕСТВО · неон (look_matter.js) — черновик: проверить, что вещь печатается своим веществом
export default { id: 4, name: 'neon',
  ink: `vec4 neonInk(vec4 o0, vec3 n, float tone, float l, float sh, float code, float obj) { if (code > 0.5 && code < 0.9) return o0; return mcode((0.25 + 0.75 * tone) * (0.45 + 0.55 * clamp(l, 0.0, 1.0)), 4, o0.b, 1.0); }`,
  print: `vec3 neonPrint(ivec2 p, vec4 s, float d, float z, vec3 w, float e) { float t = floor(s.r * 5.0 + nz(p)) / 5.0; return mix(NIGHT, vec3(0.92, 0.27, 0.15), max(t, e)); }` };
