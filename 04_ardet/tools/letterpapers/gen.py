# собирает блок «письма» для page.html: post.src.css + контуры ({{имя}}) → в proto3d/page.html, между метками: python3 tools/letterpapers/gen.py. Контуры — числами: считает этот файл, в страницу идёт готовое
import random, re, sys, math
import os
S = os.path.dirname(os.path.abspath(__file__)) + '/'; PG = S + '../../proto3d/page.html'
def n(v): s = f'{v:.1f}'.rstrip('0').rstrip('.'); return '0' if s in ('0', '-0') else s
def L(v): return '0' if abs(v) < 0.05 else n(v) + 'px'                       # от левого или верхнего края
def E(v): return '100%' if abs(v) < 0.05 else f'calc(100% - {n(v)}px)' if v > 0 else f'calc(100% + {n(-v)}px)'   # от правого или нижнего
def pc(v, d=0): return (n(v) + '%') if abs(d) < 0.05 else (L(d) if abs(v) < 0.05 else f'calc({n(v)}% {"+" if d > 0 else "-"} {n(abs(d))}px)')
def poly(p, rule=''): return 'polygon(' + (rule + ', ' if rule else '') + ', '.join(a + ' ' + b for a, b in p) + ')'
def curve(P, m=5, closed=False):                                              # гладкая линия через точки
    k = len(P); out = []; g = (lambda i: P[i % k]) if closed else (lambda i: P[max(0, min(k - 1, i))])
    for i in range(k if closed else k - 1):
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        for j in range(m):
            t = j / m; out.append(tuple(0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3) for q in (0, 1)))
    if not closed: out.append(P[-1])
    return out
def ribbon(P, w):                                                              # лента шириной w вдоль линии — контуром
    A, B = [], []
    for i, p in enumerate(P):
        a, b = P[max(0, i - 1)], P[min(len(P) - 1, i + 1)]; dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy) or 1; h = (w(i / (len(P) - 1)) if callable(w) else w) / 2
        A.append((p[0] - dy / l * h, p[1] + dx / l * h)); B.append((p[0] + dy / l * h, p[1] - dx / l * h))
    return A + B[::-1]
def grow(P, d):                                                                # контур, раздутый на d (обход по часовой, y вниз)
    out = []; k = len(P); ar = sum(P[i][0] * P[(i + 1) % k][1] - P[(i + 1) % k][0] * P[i][1] for i in range(k)); s = 1 if ar > 0 else -1
    for i in range(k):
        (ax, ay), (bx, by), (cx, cy) = P[i - 1], P[i], P[(i + 1) % k]; u = (bx - ax, by - ay); v = (cx - bx, cy - by); lu = math.hypot(*u) or 1; lv = math.hypot(*v) or 1
        nx = u[1] / lu + v[1] / lv; ny = -u[0] / lu - v[0] / lv; l = math.hypot(nx, ny)
        if l < 0.35: nx, ny, l = u[1] / lu, -u[0] / lu, 1
        k2 = min(1.7, 2 / l) if l > 0 else 1; out.append((bx + s * nx / l * d * k2, by + s * ny / l * d * k2))
    return out
def join(parts): a = parts[0][0]; q = list(parts[0]) + [a]; [q.extend(list(p) + [p[0], a]) for p in parts[1:]]; return q   # несколько контуров одним: мостиками нулевой ширины
Q = {}
exec(open(S + 'shapes.py', encoding='utf-8').read())
src = open(S + 'post.src.css', encoding='utf-8').read()
out = re.sub(r'\{\{(\w+)\}\}', lambda m: Q[m.group(1)], src).rstrip('\n') + '\n'
pg = open(PG, encoding='utf-8').read(); A = '/* ── ПИСЬМА: БУМАГА СВОЕГО ВРЕМЕНИ'
end = pg.index('</style>\n<div id="p3">'); start = pg.index(A) if A in pg else end
assert out.startswith(A), 'шапка блока'
open(PG, 'w', encoding='utf-8').write(pg[:start] + out + pg[end:]); print('знаков в блоке:', len(out), 'строк:', out.count('\n'))
