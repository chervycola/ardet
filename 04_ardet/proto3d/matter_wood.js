// ВЕЩЕСТВО · дерево (look_matter.js) — черновик: проверить, что вещь печатается своим веществом
export default { id: 2, name: 'wood',
  ink: `vec4 woodInk(vec4 o0, vec3 n, float tone, float l, float sh, float code, float obj) { if (code > 0.5 && code < 0.9) return o0; return mcode((0.25 + 0.75 * tone) * (0.45 + 0.55 * clamp(l, 0.0, 1.0)), 2, o0.b, 1.0); }`,
  print: `vec3 woodPrint(ivec2 p, vec4 s, float d, float z, vec3 w, float e) { float t = floor(s.r * 5.0 + nz(p)) / 5.0; return mix(NIGHT, vec3(0.62, 0.50, 0.36), max(t, e)); }` };
