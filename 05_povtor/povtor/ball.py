"""Где мяч на кадре. Нужен, чтобы пролёт начинался и кончался ровно на мяче.

Нейросети нет: мяч — это круглое движущееся пятно известного цвета. Камера может
поворачиваться, поэтому соседние кадры сначала совмещаем. Из круглых пятен на каждом
кадре собираем самый правдоподобный путь: мяч не прыгает и не меняет размер рывком.
"""
import cv2
import numpy as np

GAP = 3            # движение ищем против кадров на столько раньше и позже
JUMP = 0.055       # за кадр мяч уходит не дальше этой доли ширины или своего радиуса
FAST = 0.012       # быстрее этой доли ширины за кадр бегают только мячи
MAIN_SHARE = 0.12  # столько основного цвета должно быть в круге; у крупного мяча хватит трети
MIN_SCORE = 0.42   # ниже этого пятно слишком непохоже на круг


def colour_mask(bgr, hues):
    """hues — список [от, до] в градусах 0..360. Бледное и тёмное мячом не считаем."""
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    h, ok = hsv[..., 0], (hsv[..., 1] > 85) & (hsv[..., 2] > 45)
    m = np.zeros(h.shape, bool)
    for a, b in hues:
        a, b = a / 2, b / 2
        m |= ((h >= a) & (h <= b)) if a <= b else ((h >= a) | (h <= b))
    return m & ok


def steady(frames, pool=map, size=(384, 216)):
    """Сдвиги камеры: матрица 3×3 из каждого кадра в следующий (в координатах frames)."""
    k = frames[0].shape[1] / size[0]
    small = [cv2.cvtColor(cv2.resize(f, size, interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY) for f in frames]

    def one(i):
        a, b, M = small[i], small[i + 1], np.eye(2, 3)
        p = cv2.goodFeaturesToTrack(a, 120, 0.01, 8)
        if p is not None and len(p) >= 8:
            q, ok, _ = cv2.calcOpticalFlowPyrLK(a, b, p, None, winSize=(17, 17), maxLevel=3)
            ok = ok.ravel() == 1
            if ok.sum() >= 8:
                T, _ = cv2.estimateAffinePartial2D(p[ok], q[ok], ransacReprojThreshold=1.2)
                if T is not None:
                    M = T
        M = M.astype(np.float64)
        M[:, 2] *= k
        return np.vstack([M, [0, 0, 1]])

    return list(pool(one, range(len(frames) - 1)))


def between(steps, a, b):
    """Матрица из кадра a в кадр b."""
    M = np.eye(3)
    for i in range(min(a, b), max(a, b)):
        M = steps[i] @ M
    return M if a <= b else np.linalg.inv(M)


def disc_kernel(r):
    """Плюс внутри круга, минус в кольце вокруг: отклик 1 только у отдельного круглого пятна."""
    n = int(np.ceil(r * 1.55))
    y, x = np.mgrid[-n:n + 1, -n:n + 1]
    d = np.hypot(x, y)
    inside, around = (d <= r * 0.95).astype(np.float32), ((d > r * 1.15) & (d <= r * 1.55)).astype(np.float32)
    return inside / inside.sum() - around / around.sum()


def window(mask, x, y, r):
    """Вырез вокруг круга и расстояние каждой его точки от центра."""
    x, y, n = round(x), round(y), int(np.ceil(r))
    top, left = max(0, y - n), max(0, x - n)
    part = mask[top:y + n + 1, left:x + n + 1]
    yy, xx = np.ogrid[top - y:top - y + part.shape[0], left - x:left - x + part.shape[1]]
    return part, xx, yy, xx * xx + yy * yy <= r * r


def share(mask, x, y, r):
    """Какая доля круга закрашена в маске."""
    part, _, _, inside = window(mask, x, y, r)
    return float(part[inside].mean()) if inside.any() else 0.0


def centre(mask, x, y, r):
    """Уточняет центр: середина закрашенного в круге чуть шире мяча."""
    part, xx, yy, inside = window(mask, x, y, r * 1.2)
    w = part * inside
    total = float(w.sum())
    if total < 1:
        return x, y
    return round(x) + float((w * xx).sum()) / total, round(y) + float((w * yy).sum()) / total


def candidates(mask, radii, main=None, top=6):
    """main — маска основного цвета мяча: без него круглое пятно может оказаться головой."""
    m = mask.astype(np.float32)
    H, W = m.shape
    best = []
    for r in radii:
        # ищем на уменьшенной маске, где радиус 5 точек: результат тот же, а считать в разы меньше
        k = min(1.0, 5 / r)
        low = cv2.resize(m, (round(W * k), round(H * k)), interpolation=cv2.INTER_AREA) if k < 1 else m
        s = cv2.filter2D(low, cv2.CV_32F, disc_kernel(r * k), borderType=cv2.BORDER_CONSTANT)
        for _ in range(3):
            _, v, _, p = cv2.minMaxLoc(s)
            if v < MIN_SCORE:
                break
            cv2.circle(s, p, int(np.ceil(r * k)), -1, -1)
            x, y = centre(mask, (p[0] + 0.5) / k - 0.5, (p[1] + 0.5) / k - 0.5, r)
            if main is None or share(main, x, y, r) >= MAIN_SHARE * (1 / 3 if r > W * 0.05 else 1):
                best.append((float(v), x, y, r))
    best.sort(reverse=True)
    out = []
    for c in best:
        if all(np.hypot(c[1] - o[1], c[2] - o[2]) > 0.7 * max(c[3], o[3]) for o in out):
            out.append(c)
    return out[:top]


def path(cands, steps, width, end=None, pace=1):
    """Самая правдоподобная цепочка пятен. end — точка (x, y, вес), куда мяч должен прийти."""
    n = len(cands)
    miss = -0.15
    # состояние: (сумма, предыдущее состояние, кандидат); кадр без мяча тоже допустим
    states = [[] for _ in range(n)]
    for i, cs in enumerate(cands):
        for c in cs:
            best, frm = 0.0, None
            for back in range(1, 6):
                if i - back < 0:
                    break
                M = between(steps, i - back, i)
                for j, (total, _, o) in enumerate(states[i - back]):
                    x, y = (M @ [o[1], o[2], 1])[:2]
                    away = np.hypot(c[1] - x, c[2] - y) / (width * back)
                    d = away / pace / max(JUMP, 1.1 * min(c[3], o[3]) / width)
                    if d > 1:
                        continue
                    v = total + 0.4 * min(1.0, away / pace / FAST) - 0.35 * d - 0.8 * abs(np.log(c[3] / o[3])) + miss * (back - 1)
                    if v > best:
                        best, frm = v, (i - back, j)
            states[i].append((best + c[0], frm, c))
    ends = [(s[0] - (0 if end is None else end[2] * np.hypot(s[2][1] - end[0], s[2][2] - end[1]) / width), i, j)
            for i, row in enumerate(states) for j, s in enumerate(row)]
    if not ends:
        return {}
    _, i, j = max(ends)
    out, at = {}, (i, j)
    while at is not None:
        total, frm, c = states[at[0]][at[1]]
        out[at[0]] = (c[1], c[2], c[3], c[0])
        at = frm
    return dict(sorted(out.items()))


def find(frames, radii, hues=None, pool=map, still=False, end=None, pace=1):
    """frames — кадры BGR одного размера. radii — радиусы мяча в их точках.
    hues — цвета мяча, первый из них основной. still — камера закреплена неподвижно. pace — через сколько
    кадров съёмки взяты соседние.

    Отдаёт {номер кадра: (x, y, радиус, похожесть)} только там, где мяч виден.
    """
    n, (h, w) = len(frames), frames[0].shape[:2]
    if n < 2 * GAP + 1:
        return {}
    steps = [np.eye(3)] * (n - 1) if still else steady(frames, pool)
    grey = [cv2.GaussianBlur(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY), (0, 0), 1).astype(np.int16) for f in frames]
    colour = [cv2.GaussianBlur(f, (0, 0), 1).astype(np.int16) for f in frames] if still else None
    back = np.median(np.stack(colour[::max(1, n // 25)]), 0) if still else None

    def one(i):
        if still:
            move = np.abs(colour[i] - back).max(2) > 26
        else:
            move = np.ones((h, w), bool)
            for j in (i - GAP, i + GAP):
                if not 0 <= j < n:
                    continue
                M = between(steps, j, i)[:2]
                near = cv2.warpAffine(grey[j], M, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
                move &= np.abs(grey[i] - near) > 14
        main = None
        if hues:
            move &= colour_mask(frames[i], hues)
            main = colour_mask(frames[i], hues[:1])
        m = cv2.morphologyEx(move.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8), iterations=2)
        return candidates(m, radii, main)

    return path(list(pool(one, range(n))), steps, w, end, pace)
