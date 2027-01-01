// шейдер — в node: текст функций GLSL ES 3.00 переводится в JS и считается числами. Проверять можно не то, что слово в шейдере есть, а то, что он делает.
//   const F = glslJs(текст функций, { uTime: 1, uLights: [[x, y, z, r], …], … }); F.oilAt([x, z], [vx, vy, vz], …)
// Понимает: функции, const, объявления со значением, if, for, return, continue, break, ?:, приведения, векторы и их буквы (v.xz), массивы, целое деление, биты. Матрицы, структуры, out-параметры, текстуры — нет.
// Вектор — массив чисел. Числа — двойной точности: где шейдеру важна его 32-битная, это увидит только видеокарта.
const TYPES = new Set(['float', 'int', 'bool', 'vec2', 'vec3', 'vec4', 'void', 'uint']);
const L = { x: 0, y: 1, z: 2, w: 3, r: 0, g: 1, b: 2, a: 3, s: 0, t: 1, p: 2, q: 3 };
const map = (f, ...A) => { const n = Math.max(...A.map(a => (Array.isArray(a) ? a.length : 0))); return n ? Array.from({ length: n }, (_, i) => f(...A.map(a => (Array.isArray(a) ? a[i] : a)))) : f(...A); };
const OPS = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => a / b, '%': (a, b) => a % b, '&': (a, b) => a & b, '|': (a, b) => a | b, '^': (a, b) => a ^ b, '>>': (a, b) => a >> b, '<<': (a, b) => a << b };
const bin = (o, a, b) => (typeof a === 'number' && typeof b === 'number' ? OPS[o](a, b) : map(OPS[o], a, b)), idiv = (a, b) => Math.trunc(a / b);
const fl = (...v) => v.flat(), vec = n => (...v) => { const q = fl(...v).map(Number); return q.length === 1 ? Array(n).fill(q[0]) : q.slice(0, n); }, dot = (a, b) => (Array.isArray(a) ? a.reduce((s, v, i) => s + v * b[i], 0) : a * b), len = a => Math.sqrt(dot(a, a));
const sst = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const LIB = { vec2: vec(2), vec3: vec(3), vec4: vec(4), float: v => +[v].flat()[0], int: v => Math.trunc(+[v].flat()[0]), bool: v => !!v, dot, length: len, distance: (a, b) => len(bin('-', a, b)), normalize: a => bin('/', a, len(a)),
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], min: (...A) => map(Math.min, ...A), max: (...A) => map(Math.max, ...A), pow: (...A) => map(Math.pow, ...A), mod: (...A) => map((a, b) => a - b * Math.floor(a / b), ...A), atan: (...A) => map((y, x) => (x === undefined ? Math.atan(y) : Math.atan2(y, x)), ...A),
  mix: (...A) => map((a, b, k) => a + (b - a) * k, ...A), clamp: (...A) => map((v, a, b) => Math.max(a, Math.min(b, v)), ...A), smoothstep: (...A) => map(sst, ...A), step: (...A) => map((e, x) => (x < e ? 0 : 1), ...A), fract: a => map(v => v - Math.floor(v), a), inversesqrt: a => map(v => 1 / Math.sqrt(v), a) };
for (const n of ['sin', 'cos', 'tan', 'asin', 'acos', 'exp', 'log', 'sqrt', 'abs', 'floor', 'ceil', 'sign', 'exp2', 'log2', 'round']) LIB[n] = a => map(n === 'exp2' ? v => 2 ** v : Math[n], a);
const swiz = (v, k) => (k.length === 1 ? v[L[k]] : [...k].map(c => v[L[c]]));

export function glslJs(src, env = {}) {
  const T = src.replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '').match(/\d+\.\d*(?:e-?\d+)?|\.\d+|\d+(?:e-?\d+)?|[A-Za-z_]\w*|<<|>>|<=|>=|==|!=|&&|\|\||\+\+|--|[-+*/%&|^]=|[-+*/%<>=!?:;,.(){}[\]&|^~]/g) || [];
  let i = 0; const ints = [new Set()], isInt = n => ints.some(s => s.has(n)), fnInt = new Set(['int']), names = []; const at = k => T[i + (k || 0)], need = t => { if (T[i] !== t) throw new Error(`GLSL: ждал «${t}», а там «${T.slice(Math.max(0, i - 6), i + 4).join(' ')}»`); i++; }, eat = t => (T[i] === t ? (i++, true) : false);
  // выражение: [js, целое ли]
  const PREC = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
  const expr = () => { const a = tern(); if (/^([-+*/%&|^]?=)$/.test(at() || '') ) { const o = T[i++], b = expr(); return [o === '=' ? `(${a[0]} = ${b[0]})` : `(${a[0]} = ${o === '/=' && a[1] && b[1] ? `$.idiv(${a[0]}, ${b[0]})` : `$.bin('${o.slice(0, -1)}', ${a[0]}, ${b[0]})`})`, a[1]]; } return a; };
  const tern = () => { const c = level(0); if (!eat('?')) return c; const a = expr(); need(':'); const b = tern0(); return [`(${c[0]} ? ${a[0]} : ${b[0]})`, a[1] && b[1]]; }, tern0 = () => tern();
  const level = k => { if (k === PREC.length) return unary(); let a = level(k + 1); while (PREC[k].includes(at())) { const o = T[i++], b = level(k + 1); a = k < 2 ? [`(${a[0]} ${o} ${b[0]})`, false] : k === 5 || k === 6 ? [`(${a[0]} ${o === '==' ? '===' : o === '!=' ? '!==' : o} ${b[0]})`, false] : o === '/' && a[1] && b[1] ? [`$.idiv(${a[0]}, ${b[0]})`, true] : [`$.bin('${o}', ${a[0]}, ${b[0]})`, a[1] && b[1]]; } return a; };
  const unary = () => { if (eat('-')) { const a = unary(); return [`$.bin('*', -1, ${a[0]})`, a[1]]; } if (eat('+')) return unary(); if (eat('!')) return [`!${unary()[0]}`, false]; if (at() === '++' || at() === '--') { const o = T[i++], a = unary(); return [`(${a[0]} ${o[0]}= 1)`, a[1]]; } return post(prim()); };
  const post = a => { for (;;) { if (eat('.')) a = [`$.swiz(${a[0]}, '${T[i++]}')`, false]; else if (eat('[')) { const k = expr(); need(']'); a = [`${a[0]}[${k[0]}]`, false]; } else if (at() === '++' || at() === '--') a = [`(${a[0]} ${T[i++][0]}= 1)`, a[1]]; else return a; } };
  const args = () => { const A = []; need('('); if (!eat(')')) { do A.push(expr()[0]); while (eat(',')); need(')'); } return A.join(', '); };
  const prim = () => { const t = T[i++]; if (t === '(') { const a = expr(); need(')'); return [`(${a[0]})`, a[1]]; } if (/^[\d.]/.test(t)) return [String(Number(t)), !/[.e]/.test(t)];
    if (TYPES.has(t) && at() === '[') { need('['); while (!eat(']')) i++; return [`[${args()}]`, false]; }
    if (at() === '(') return [`${t in LIB && !names.includes(t) ? '$.' + t : t}(${args()})`, fnInt.has(t)]; if (t === 'true' || t === 'false') return [t, false]; return [t, isInt(t)]; };
  const decl = top => { const type = T[i++], out = []; do { const n = T[i++]; if (type === 'int') ints[0].add(n); if (eat('[')) { while (!eat(']')) i++; } out.push(eat('=') ? `${n} = ${tern()[0]}` : `${n}${top ? '' : type.startsWith('vec') ? ' = []' : ' = 0'}`); } while (eat(',')); need(';'); return `let ${out.join(', ')};`; };
  const stmt = () => {
    if (eat('{')) { ints.unshift(new Set()); let s = '{'; while (!eat('}')) s += stmt(); ints.shift(); return s + '}'; }
    if (eat('if')) { need('('); const c = expr()[0]; need(')'); const a = stmt(); return `if (${c}) ${a}${eat('else') ? ' else ' + stmt() : ''}`; }
    if (eat('for')) { need('('); ints.unshift(new Set()); const a = TYPES.has(at()) ? decl() : (() => { const e = at() === ';' ? '' : expr()[0]; need(';'); return e + ';'; })(), c = at() === ';' ? '' : expr()[0]; need(';'); const S = []; if (at() !== ')') do S.push(expr()[0]); while (eat(',')); need(')'); const b = stmt(); ints.shift(); return `for (${a} ${c}; ${S.join(', ')}) ${b}`; }
    if (eat('return')) { const e = at() === ';' ? '' : expr()[0]; need(';'); return `return ${e};`; } if (at() === 'continue' || at() === 'break') { const t = T[i++]; need(';'); return t + ';'; } if (eat(';')) return ';';
    eat('const'); if (TYPES.has(at()) && /^[A-Za-z_]/.test(at(1))) return decl(); let s = expr()[0]; while (eat(',')) s += ', ' + expr()[0]; need(';'); return s + ';';
  };
  let js = '';
  while (i < T.length) {
    if (eat('uniform') || eat('in')) { while (!eat(';')) i++; continue; } eat('const'); while (['highp', 'mediump', 'lowp', 'flat'].includes(at())) i++;
    if (!TYPES.has(at())) throw new Error('GLSL: не функция и не объявление: ' + T.slice(i, i + 8).join(' '));
    if (at(2) !== '(') { js += decl(true) + '\n'; continue; }
    const type = T[i++], n = T[i++]; if (type === 'int') fnInt.add(n); names.push(n); need('('); const P = []; ints.unshift(new Set()); while (!eat(')')) { while (['in', 'const', 'highp', 'mediump'].includes(at())) i++; if (at() === 'out' || at() === 'inout') throw new Error('GLSL: out-параметров не понимает: ' + n); if (at() === 'void') { i++; continue; } const t = T[i++], p = T[i++]; if (t === 'int') ints[0].add(p); P.push(p); eat(','); }
    js += `function ${n}(${P.join(', ')}) ${stmt()}\n`; ints.shift();
  }
  const keys = Object.keys(env).filter(k => !names.includes(k)); return new Function('$', '$env', `let { ${keys.join(', ')} } = $env;\n${js}\nreturn { ${names.join(', ')}, $set: q => { ${keys.map(k => `if ('${k}' in q) ${k} = q.${k};`).join(' ')} } };`)({ ...LIB, bin, idiv, swiz }, env);
}
