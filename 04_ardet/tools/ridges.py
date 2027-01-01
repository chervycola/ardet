# Узоры кожи для дыма над котлом (proto3d/way3_kettle.js): ничьи. Ни одного настоящего отпечатка здесь нет — узор вырастает счётом из шума вдоль поля направлений
# (поле — нули и полюса по Шерлоку — Монро, рост — полосовыми зёрнами Габора, как в SFinGe), потом гребни стягиваются в линии и пишутся шагами ровной длины.
#   python3 -I tools/ridges.py выход.js [просмотр.png]
# Мера: лист 80 × 104 единицы, гребень — 4,4; строка узора: линии через «!», у линии два числа по два знака (место начала, десятые доли единицы) и дальше по знаку на шаг — куда: 64 стороны.
import sys, numpy as np
W, H, K = 80, 104, 3; P = 4.4 * K; w, h = W * K, H * K; R = np.random.default_rng
y, x = np.mgrid[0:h, 0:w].astype(float); X, Y = x / K - W / 2, H / 2 - y / K                                # середина листа — ноль, вверх — плюс

def field(cores, deltas, arch=0.0):
    t = np.zeros((h, w))
    for cx, cy in cores: t += 0.5 * np.arctan2(Y - cy, X - cx)
    for dx, dy in deltas: t -= 0.5 * np.arctan2(Y - dy, X - dx)
    if arch: t = np.arctan(np.clip(arch * (1.05 - (Y + H / 2) / (H * 0.98)), 0, 9) * -np.sin(np.pi * X / (W * 0.62)) * (np.abs(X) < W * 0.62))
    return t
def mask(seed):
    r = R(seed); a = np.arctan2(Y + 4, X); k = 1 + 0.018 * np.sin(5 * a + seed) + 0.012 * np.sin(9 * a + 2 * seed)
    up = Y > -4; e = np.where(up, 2.15, 3.4); top = (np.abs(X) / (37.6 * k)) ** e + (np.abs(Y + 4) / np.where(up, 51 * k, 46 * k)) ** e                 # подушечка: верх круглый, низ — по сгибу, почти ровный
    return top < 1
def grow(theta, seed, it=26):
    r = R(seed); img = r.normal(0, 1, (h, w)); nb = 40; F = [np.fft.rfft2] ; s = P * 0.62; L = int(P * 1.6); yy, xx = np.mgrid[-L:L + 1, -L:L + 1].astype(float); ker = []
    for b in range(nb):
        a = b / nb * np.pi; v = -xx * np.sin(a) - yy * np.cos(a)                                            # поперёк гребня; ось y листа — вниз
        g = np.exp(-(xx ** 2 + yy ** 2) / (2 * s * s)) * np.cos(2 * np.pi * v / P); g -= g.mean(); g /= np.abs(g).sum(); q = np.zeros((h, w)); q[:2 * L + 1, :2 * L + 1] = g; ker.append(np.fft.rfft2(np.roll(q, (-L, -L), (0, 1))))
    idx = np.round((theta % np.pi) / np.pi * nb).astype(int) % nb
    for i in range(it):
        f = np.fft.rfft2(img); out = np.zeros((h, w))
        for b in range(nb): m = idx == b; out[m] = np.fft.irfft2(f * ker[b], (h, w))[m]
        img = np.tanh(out * 6) if i < it - 1 else out
    return img
def thin(B):
    B = B.copy().astype(np.uint8)
    while True:
        ch = 0
        for step in (0, 1):
            q = np.pad(B, 1); n = [q[:-2, 1:-1], q[:-2, 2:], q[1:-1, 2:], q[2:, 2:], q[2:, 1:-1], q[2:, :-2], q[1:-1, :-2], q[:-2, :-2]]; s = sum(v.astype(int) for v in n); a = sum(((n[i] == 0) & (n[(i + 1) % 8] == 1)).astype(int) for i in range(8))
            c = (n[0] * n[2] * n[4] == 0) & (n[2] * n[4] * n[6] == 0) if step == 0 else (n[0] * n[2] * n[6] == 0) & (n[0] * n[4] * n[6] == 0); d = (B == 1) & (s >= 2) & (s <= 6) & (a == 1) & c; ch += d.sum(); B[d] = 0
        if not ch: return B
def lines(S):
    pts = set(zip(*[v.tolist() for v in np.nonzero(S)])); nb = lambda p: [q for q in ((p[0] + i, p[1] + j) for i in (-1, 0, 1) for j in (-1, 0, 1) if i or j) if q in pts]; deg = {p: len(nb(p)) for p in pts}; used, out = set(), []
    def walk(p, q):
        L = [p, q]; used.add(frozenset((p, q)))
        while True:
            a, b = L[-2], L[-1]; best, bd = None, -0.2
            k = L[max(0, len(L) - 9)]; d = np.array([b[0] - k[0], b[1] - k[1]], float); d /= np.hypot(*d) or 1
            for c in nb(b):
                if c == a or frozenset((b, c)) in used or c in L[-4:]: continue
                e = np.array([c[0] - b[0], c[1] - b[1]], float); e /= np.hypot(*e); v = float(d @ e)
                if v > bd: best, bd = c, v
            if best is None: return L
            used.add(frozenset((b, best))); L.append(best)
            if len(L) > 4000: return L
    for p in sorted(pts, key=lambda p: (deg[p] != 1, p)):
        for q in nb(p):
            if frozenset((p, q)) not in used: out.append(walk(p, q))
    return out
A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'; ST = 2.5
def code(L, M):
    out = []
    for l in L:
        q = np.array(l, float); 
        if len(q) < 5: continue
        for _ in range(3): q[1:-1] = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4
        q = np.stack([q[:, 1] / K, H - q[:, 0] / K], 1); s = np.concatenate([[0], np.cumsum(np.hypot(*(q[1:] - q[:-1]).T))]); n = int(s[-1] // ST)
        if n < 1: continue
        u = np.arange(n + 1) * ST; t = np.stack([np.interp(u, s, q[:, 0]), np.interp(u, s, q[:, 1])], 1); p = np.round(t[0] * 10) / 10; c = A[int(p[0] * 10) // 64] + A[int(p[0] * 10) % 64] + A[int(p[1] * 10) // 64] + A[int(p[1] * 10) % 64]
        for k in range(1, n + 1): d = t[k] - p; a = int(np.round(np.arctan2(d[1], d[0]) / (2 * np.pi) * 64)) % 64; p = p + ST * np.array([np.cos(a * np.pi / 32), np.sin(a * np.pi / 32)]); c += A[a]
        out.append(c)
    return '!'.join(sorted(out, key=lambda c: -len(c)))
# пять пальцев пяти разных людей, которых не было: петля влево, завиток, петля вправо, дуга, двойная петля
SET = [('петля', [(4, 6)], [(-27, -30)], 0, 11), ('завиток', [(0, 9), (1.5, -3)], [(-30, -27), (31, -29)], 0, 23), ('петля', [(-5, 3)], [(26, -32)], 0, 37), ('дуга', [], [], 1.5, 41), ('двойная петля', [(-8, 8), (9, -4)], [(-31, -31), (30, -24)], 0, 59)]
if __name__ == '__main__':
    rows, pics = [], []
    for name, c, d, arch, seed in SET:
        t = field(c, d, arch); img = grow(t, seed); M = mask(seed); S = thin((img > 0) & M); L = lines(S); s = code(L, M); rows.append((name, s)); n = sum(len(q) - 4 for q in s.split('!')); print(name, 'линий', s.count('!') + 1, 'шагов', n, 'знаков', len(s)); pics.append((img > 0) & M); pics.append(S)
    open(sys.argv[1], 'w', encoding='utf8').write('\n'.join(f"  '{s}',   // {n}" for n, s in rows) + '\n')
    if len(sys.argv) > 2:
        from PIL import Image, ImageDraw
        o = Image.new('L', (w * len(SET), h * 2)); dr = ImageDraw.Draw(o)
        for i, (n, s) in enumerate(rows):
            o.paste(Image.fromarray((pics[2 * i] * 255).astype(np.uint8)), (i * w, 0))
            for c in s.split('!'):
                p = [(A.index(c[0]) * 64 + A.index(c[1])) / 10, (A.index(c[2]) * 64 + A.index(c[3])) / 10]; Q = [tuple(p)]
                for ch in c[4:]: a = A.index(ch) * np.pi / 32; p = [p[0] + ST * np.cos(a), p[1] + ST * np.sin(a)]; Q.append(tuple(p))
                dr.line([(i * w + X_ * K, h + (H - Y_) * K) for X_, Y_ in Q], fill=255, width=3)
        o.save(sys.argv[2])
