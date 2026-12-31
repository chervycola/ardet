# ═══════════════════════════════════════
# ЗАПЕЧЬ НАБОР — из свободных шрифтов (все под OFL) берутся только те буквы, что стоят в мире, и ложатся в proto3d/typefaces.js готовыми треугольниками:
# браузер не грузит ни одного файла шрифта. Что печь — faces.json (рядом): гарнитура → файл и буквы; буквы собирает node tools/type/need.mjs — по самим вещам.
#   python3 -m venv v && v/bin/pip install fonttools mapbox-earcut skia-pathops uharfbuzz numpy
#   v/bin/python tools/type/bake.py <папка с ttf>
#   v/bin/python tools/type/bake.py <папка с ttf> --only pencil   — перепечь одну гарнитуру, прочие строки typefaces.js не трогая
# Мера: 600 — рост прописной (H, Н, 國 — у кого что есть). Знак: ширина, точки, тройки. Кривые спрямлены до 1/150 роста.
# ═══════════════════════════════════════
import sys, os, json, base64, struct, glob
import numpy as np
import mapbox_earcut as earcut
import pathops, uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = sys.argv[1]; CAP = 600.0; TOL = 4.0

class Flat(BasePen):                                             # контуры — ломаными
    def __init__(s, gs, k, tol=TOL): super().__init__(gs); s.k = k; s.tol = tol; s.out = []; s.c = None
    def _moveTo(s, p): s.c = [(p[0] * s.k, p[1] * s.k)]
    def _lineTo(s, p): s.c.append((p[0] * s.k, p[1] * s.k))
    def _curveToOne(s, a, b, c):
        p0 = np.array(s.c[-1]); a, b, c = (np.array(q) * s.k for q in (a, b, c)); d = max(np.linalg.norm(p0 - 2 * a + b), np.linalg.norm(a - 2 * b + c)); n = max(1, int(np.ceil(np.sqrt(0.75 * d / s.tol))))
        for i in range(1, n + 1): t = i / n; s.c.append(tuple((1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3 * c))
    def _closePath(s): s.out.append(s.c); s.c = None
    def _endPath(s): s.c = None

area = lambda c: 0.5 * sum(c[i - 1][0] * c[i][1] - c[i][0] * c[i - 1][1] for i in range(len(c)))
def inside(p, c):
    r = False
    for i in range(len(c)):
        (x0, y0), (x1, y1) = c[i - 1], c[i]
        if (y0 > p[1]) != (y1 > p[1]) and p[0] < (x1 - x0) * (p[1] - y0) / (y1 - y0) + x0: r = not r
    return r
def clean(c):                                                    # без повторов и точек на прямой
    c = [tuple(int(round(v)) for v in p) for p in c]; c = [p for i, p in enumerate(c) if p != c[i - 1]]
    return [p for i, p in enumerate(c) if len(c) < 4 or abs((p[0] - c[i - 1][0]) * (c[(i + 1) % len(c)][1] - p[1]) - (p[1] - c[i - 1][1]) * (c[(i + 1) % len(c)][0] - p[0])) > 24]
def cut(glyphset, name, k, tol):
    path = pathops.Path(); glyphset[name].draw(path.getPen(glyphSet=glyphset)); path.simplify(fix_winding=True, keep_starting_points=False)
    pen = Flat(None, k, tol); path.draw(pen); C = [q for q in (clean(c) for c in pen.out) if len(q) > 2 and abs(area(q)) > 60]
    deep = [sum(inside(c[0], d) for d in C if d is not c) for c in C]; pts, tri = [], []
    for i, c in enumerate(C):
        if deep[i] % 2: continue
        rings = [c] + [d for j, d in enumerate(C) if deep[j] == deep[i] + 1 and inside(d[0], c)]; V = np.array([p for r in rings for p in r], dtype=np.float32); E = np.cumsum([len(r) for r in rings]).astype(np.uint32)
        base = len(pts); pts += [(int(x), int(y)) for x, y in V]; tri += [int(q) + base for q in earcut.triangulate_float32(V, E)]
    # обход троек — против часовой
    for i in range(0, len(tri), 3):
        a, b, c = (pts[q] for q in tri[i:i + 3])
        if (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0: tri[i + 1], tri[i + 2] = tri[i + 2], tri[i + 1]
    return pts, tri
# по умолчанию печётся только нужное (need.json, его пишет need.mjs); --all — всё, что перечислено в faces.json: пока надписи ещё сочиняются
need = {} if '--all' in sys.argv else json.load(open(os.path.join(HERE, 'need.json'), encoding='utf-8'))
out, tot = [], 0; ONLY = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else None; DEST = os.path.join(HERE, '..', '..', 'proto3d', 'typefaces.js')
for face, q in json.load(open(os.path.join(HERE, 'faces.json'), encoding='utf-8')).items():
    if ONLY and face != ONLY: continue
    if '--all' not in sys.argv:
        if face not in need: continue
        q = {**q, 'chars': ''.join(c for c in need[face] if not q.get('words') or c in q.get('chars', ''))}   # при связном письме отдельно пекутся только названные знаки — цифры
    f = sorted(p for p in glob.glob(os.path.join(SRC, q['file'].split('/')[0], '**', '*.ttf'), recursive=True) if os.path.basename(p) == q['file'].split('/')[1])[0]; font = TTFont(f); gs = font.getGlyphSet(); cm = font.getBestCmap()
    cap = next(c for c in ('H', 'Н', '國', '出', '𓋹', '𐡌', 'أ') if ord(c) in cm); bp = Flat(gs, 1.0); gs[cm[ord(cap)]].draw(bp); ys = [y for c in bp.out for _, y in c]; k = CAP / (max(ys) - (min(ys) if cap not in 'HН' else 0))
    items = [(ch, cm[ord(ch)], gs[cm[ord(ch)]].width) for ch in dict.fromkeys(q.get('chars', '')) if ord(ch) in cm and ch != ' ']
    miss = [ch for ch in q.get('chars', '') if ord(ch) not in cm and ch != ' ']
    for w in q.get('words', []):                                 # связное письмо (арабское): слово целиком — одним знаком
        B = hb.Buffer(); B.add_str(w); B.guess_segment_properties(); hf = hb.Font(hb.Face(hb.Blob.from_file_path(f))); hb.shape(hf, B); G = [[font.getGlyphName(i.codepoint), p.x_advance, p.x_offset, p.y_offset] for i, p in zip(B.glyph_infos, B.glyph_positions)]
        # рукъа поднимает последнюю букву слова, а её точку забывает внизу: точка едет вместе с буквой
        for z in range(len(G) - 1):
            if G[z][1] == 0 and G[z + 1][1] > 0 and G[z + 1][3]:
                I = hb.Buffer(); I.add_str(next((c for c in 'ظ' if c in w), 'ظ')); I.guess_segment_properties(); hb.shape(hf, I); one = [(font.getGlyphName(i.codepoint), p.y_offset) for i, p in zip(I.glyph_infos, I.glyph_positions)]
                if len(one) > 1 and one[0] == (G[z][0], G[z][3]) and one[1][0] == G[z + 1][0]: G[z][3] += G[z + 1][3]
        items.append((w, [tuple(q) for q in G], sum(q[1] for q in G)))
    blob, index, tol = b'', [], q.get('tol', TOL)
    for ch, name, w in items:
        if isinstance(name, str): P, T = cut(gs, name, k, tol)
        else:
            P, T, x = [], [], 0
            for nm, adv, dx, dy in name: p, t = cut(gs, nm, k, tol); base = len(P); P += [(a + round((x + dx) * k), b + round(dy * k)) for a, b in p]; T += [i + base for i in t]; x += adv
        big = len(P) > 255; blob += struct.pack('<hHH', round(w * k), len(P), len(T) // 3) + struct.pack('<%dh' % (2 * len(P)), *[v for p in P for v in p]) + struct.pack(('<%dH' if big else '<%dB') % len(T), *T); blob += b'\0' * (len(blob) % 2); index.append(ch)
    space = round((gs[cm[32]].width if 32 in cm else 300) * k); tot += len(blob)
    out.append("  %s: [%s, %d, '%s']," % (face, json.dumps(index, ensure_ascii=False), space, base64.b64encode(blob).decode())); print(face, os.path.basename(f), len(index), 'знаков', len(blob) // 1024, 'К', ('НЕТ: ' + ''.join(miss)) if miss else '')
if ONLY:
    L = [l for l in open(DEST, encoding='utf-8').read().split('\n') if not l.startswith('  %s: [' % ONLY)]; L.insert(L.index('};'), out[0]); open(DEST, 'w', encoding='utf-8').write('\n'.join(L)); print('всего', tot // 1024, 'К'); sys.exit(0)
open(DEST, 'w', encoding='utf-8').write("""// ═══════════════════════════════════════
// НАБОР — буквы свободных шрифтов (SIL OFL), запечённые треугольниками: только те, что стоят в мире. Собирает tools/type/bake.py, руками не править.
// Гарнитуры и авторы — tools/type/faces.json. Гарнитура: [знаки, пробел, данные]; мера 600 — рост прописной (type.js).
// ═══════════════════════════════════════
export const FACES = {
""" + '\n'.join(out) + '\n};\n'); print('всего', tot // 1024, 'К')
