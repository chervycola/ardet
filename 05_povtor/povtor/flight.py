"""Повтор с пролётом за мячом: общий план → камера влетает в мяч → кольцо в замедлении.

В середине пролёта виден только мяч, тёмный зал и огни. От самого броска там ничего нет,
поэтому мяч рисуется заранее, до матча, а в эфире остаётся подогнать начало и конец под
настоящий мяч на двух камерах. Кадры отдаются по одному: показывать повтор можно сразу,
пока его конец ещё считается.
"""
import pathlib

import cv2
import numpy as np

TEXT = pathlib.Path(__file__).with_name("nadpis.png")
PLATE = pathlib.Path(__file__).with_name("plashka.png")

LEAD = 2.0         # живой ход до пролёта, с
DIVE = 0.55        # камера влетает в мяч, с
SPIN = 1.5         # мяч крупно, с
LAND = 0.6         # камера вылетает к кольцу, с
DRIFT = 0.25       # скорость игры, пока камера летит
SPEED = 0.4        # скорость замедления у кольца
AFTER = 0.8        # сколько показать после гола, с
BALL = 720         # поперечник заготовленного мяча, точек
PAINT = ("#1f9a9e", "#c65a22")


def smooth(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


def rgb(code):
    return np.array([int(code[i:i + 2], 16) for i in (5, 3, 1)], np.float32)


# ---------- мяч: заготовка до матча ----------

def skin(paint=PAINT, text=TEXT):
    """Развёртка мяча 2048×1024: восемь долей двух цветов, швы, пупырышки и надпись."""
    W, H = 2048, 1024
    lon = (np.arange(W, dtype=np.float32) + 0.5) / W * 2 * np.pi - np.pi
    lat = np.pi / 2 - (np.arange(H, dtype=np.float32) + 0.5) / H * np.pi
    lon, lat = np.meshgrid(lon, lat)
    # полюс шара смотрит на зрителя: ось y — на нас, x — вверх, z — вбок
    x, y, z = np.sin(lat), np.cos(lat) * np.cos(lon), np.cos(lat) * np.sin(lon)
    loop = np.abs(x) - (0.52 + 0.33 * y * y)
    a, b = map(rgb, paint)
    part = (x > 0) ^ ((loop > 0) & (y > 0))
    out = np.where(part[..., None], a, b)
    rng = np.random.default_rng(3)
    bumps = cv2.GaussianBlur(rng.normal(size=(H, W)).astype(np.float32), (0, 0), 1.6)
    out *= 1 + 0.10 * (bumps / bumps.std())[..., None].clip(-1.5, 1.5)
    if text and pathlib.Path(text).exists():
        im = cv2.imdecode(np.fromfile(str(text), np.uint8), cv2.IMREAD_UNCHANGED)
        th, tw = im.shape[:2]
        # надпись лежит на обращённой к нам стороне: 1 радиан поперёк — вся высота картинки
        u = np.arctan2(z, y) / 1.9 + 0.5
        v = 0.5 - np.arcsin(x) / (1.9 * th / tw)
        layer = cv2.remap(im, (u * tw).astype(np.float32), (v * th).astype(np.float32), cv2.INTER_LINEAR,
                          borderMode=cv2.BORDER_CONSTANT, borderValue=0)
        alpha = layer[..., 3:].astype(np.float32) / 255
        out = out * (1 - alpha) + layer[..., :3] * alpha
    seam = np.minimum(np.abs(x), np.abs(loop) * 0.8)
    seam = np.minimum(seam, np.where(np.abs(y) < 0.5, np.abs(y), 1))
    dark = np.clip((seam - 0.012) / 0.010, 0, 1)[..., None]
    return np.clip(out * (0.12 + 0.88 * dark), 0, 255).astype(np.uint8)


def turn(ax, ay, az):
    cx, sx, cy, sy, cz, sz = np.cos(ax), np.sin(ax), np.cos(ay), np.sin(ay), np.cos(az), np.sin(az)
    return (np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
            @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]))


def ball_frames(count, paint=PAINT, text=TEXT, pool=map):
    """Мяч в count положениях: BGR, умноженный на прозрачность, и сама прозрачность."""
    tex = skin(paint, text)
    TH, TW = tex.shape[:2]
    r = BALL / 2
    yy, xx = np.mgrid[0:BALL, 0:BALL].astype(np.float32)
    px, py = (xx + 0.5 - r) / (r - 2), (r - yy - 0.5) / (r - 2)
    d2 = px * px + py * py
    pz = np.sqrt(np.clip(1 - d2, 0, 1))
    alpha = np.clip((1 - np.sqrt(d2)) * (r - 2) + 0.5, 0, 1)[..., None].astype(np.float32)
    normal = np.stack([px, py, pz], -1)

    def light(x, y, z):
        v = np.array([x, y, z], np.float32)
        return normal @ (v / np.linalg.norm(v))

    key, side = np.clip(light(-0.55, 0.8, 0.75), 0, 1), np.clip(light(0.95, -0.15, -0.35), 0, 1)
    half = np.clip(light(-0.32, 0.5, 1.0), 0, 1)
    shade = (0.17 + 0.90 * key)[..., None] * np.array([1.0, 0.98, 0.96], np.float32)
    shade = shade + (side ** 2.0 * 0.9)[..., None] * np.array([1.0, 0.72, 0.55], np.float32)
    shine = ((half ** 26) * 46 + (half ** 6) * 14)[..., None]

    def one(i):
        s = i / max(1, count - 1)
        # быстро на входе, медленно, пока читается надпись, быстро на выходе
        a = 2.3 * np.sign(s - 0.5) * abs(2 * s - 1) ** 2.2
        R = turn(0.25 + 0.9 * a, -0.02 + 0.35 * a, 0.12 + 0.10 * a)
        n = normal @ R.astype(np.float32)               # точка шара, которую видим в этом месте
        # экран: x вправо, y вверх, z на нас → шар: z вбок, x вверх, y на нас
        bx, by, bz = n[..., 1], n[..., 2], n[..., 0]
        u = (cv2.phase(by, bz) / (2 * np.pi) + 0.5) % 1.0 * TW - 0.5
        v = (0.5 - np.arcsin(np.clip(bx, -1, 1)) / np.pi) * TH - 0.5
        face = cv2.remap(tex, u.astype(np.float32), v.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
        return (np.clip(face * shade + shine, 0, 255) * alpha).astype(np.uint8), (alpha[..., 0] * 255).astype(np.uint8)

    return list(pool(one, range(count)))


# ---------- тёмный зал с огнями ----------

LIGHTS = ("#ffffff", "#dfe9ff", "#fff1d6", "#ffffff", "#ff7a3a", "#4f86ff")


def lamp(size, soft):
    """Огонь не в фокусе: мягкий скруглённый квадрат со светлой кромкой и ореолом."""
    n = int(size * 2.2)
    y, x = np.mgrid[-n:n + 1, -n:n + 1].astype(np.float32) / size
    d = (np.abs(x) ** 3.4 + np.abs(y) ** 3.4) ** (1 / 3.4)
    body = np.clip((1 - d) / soft + 0.5, 0, 1)
    body *= 0.72 + 0.28 * np.clip((d - 0.6) / 0.4, 0, 1)
    far = np.hypot(x, y)
    return body + 0.16 * np.clip(1 - far / 2.2, 0, 1) ** 2


class Hall:
    """Огни вокруг мяча. Камера облетает его, и они уезжают вбок."""

    def __init__(self, size, colours=LIGHTS, seed=11):
        self.w, self.h = size[0] // 2, size[1] // 2
        rng = np.random.default_rng(seed)
        self.items = []
        for i in range(30):
            near = rng.uniform(0, 1) ** 1.6              # крупных и размытых мало, мелких много
            size_ = self.h * (0.022 + 0.075 * near)
            self.items.append((rng.uniform(-1.6, 3.0), rng.uniform(-0.50, 0.46), 0.45 + 0.65 * near,
                               rgb(colours[i % len(colours)]) / 255 * rng.uniform(0.45, 1.0) * (1 - 0.45 * near),
                               lamp(max(5, size_), 0.16 + 0.35 * near)))
        y, x = np.mgrid[0:self.h, 0:self.w].astype(np.float32)
        d = np.hypot((x - self.w / 2) / self.h, (y - self.h * 0.42) / self.h)
        self.glow = np.exp(-(d / 0.62) ** 2)[..., None]  # дымка за мячом

    @staticmethod
    def yaw(s):
        """Поворот камеры: рывок, плавный облёт, рывок."""
        return 0.62 * s + 0.42 * np.sign(s - 0.5) * abs(2 * s - 1) ** 3

    def draw(self, s, step, tint):
        out = tint * (0.45 + 1.0 * self.glow)
        a0, a1 = self.yaw(s), self.yaw(s + step * 0.6)
        for x, y, near, colour, img in self.items:
            cx = (x - a0 * 1.7 * near) * self.w * 0.75 + self.w / 2
            run = abs(a1 - a0) * 1.7 * near * self.w * 0.75   # смаз за время выдержки
            if run > 1.5:
                img = cv2.copyMakeBorder(img, 0, 0, int(run) + 1, int(run) + 1, cv2.BORDER_CONSTANT)
                img = cv2.blur(img, (int(run) + 1, 1))
            h, w = img.shape
            left, top = int(cx - w / 2), int(y * self.h + self.h / 2 - h / 2)
            x0, y0, x1, y1 = max(0, left), max(0, top), min(self.w, left + w), min(self.h, top + h)
            if x0 < x1 and y0 < y1:
                out[y0:y1, x0:x1] += img[y0 - top:y1 - top, x0 - left:x1 - left, None] * colour * 215
        return out


def soften(im, sigma):
    """Сильное размытие быстро: через уменьшенную копию."""
    if sigma < 0.6:
        return im
    k = max(1, int(sigma / 3))
    h, w = im.shape[:2]
    small = cv2.resize(im, (max(2, w // k), max(2, h // k)), interpolation=cv2.INTER_AREA) if k > 1 else im
    small = cv2.GaussianBlur(small, (0, 0), sigma / k)
    return cv2.resize(small, (w, h), interpolation=cv2.INTER_LINEAR) if k > 1 else small


# ---------- повтор ----------

class Kit:
    """Всё, что готовится до матча один раз."""

    def __init__(self, size=(1920, 1080), fps=25, paint=PAINT, text=TEXT, colours=LIGHTS, pool=map):
        self.size, self.fps = size, fps
        self.count = round((DIVE * 0.6 + SPIN + LAND) * fps)
        self.balls = ball_frames(self.count, paint, text, pool)
        self.hall = Hall(size, colours)
        plate = cv2.imdecode(np.fromfile(str(PLATE), np.uint8), cv2.IMREAD_UNCHANGED)
        k = size[1] / 720
        self.plate = cv2.resize(plate, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC if k > 1 else cv2.INTER_AREA)
        self.margin = int(40 * k)


class Replay:
    """a, b — источники кадров с методами at(t), mix(t, часть кадра) и snap(t) в общем времени;
    snap — точное время кадра, который отдаст at.

    leave — миг, когда камера уходит в пролёт, goal — гол. spots_a, spots_b — функции t → (x, y, радиус)
    мяча в точках источника. view_a, view_b — какую часть кадра показывать: (x, y, ширина, высота).
    """

    def __init__(self, kit, a, b, leave, arrive, goal, spots_a, spots_b, view_a, view_b):
        self.kit, self.a, self.b = kit, a, b
        self.leave, self.arrive, self.goal = leave, arrive, goal
        self.spots_a, self.spots_b = spots_a, spots_b
        self.view_a, self.view_b = view_a, view_b
        f = kit.fps
        self.n = [round(v * f) for v in (LEAD, DIVE, SPIN, LAND)]
        # живой ход: под конец время подтормаживает
        v = np.array([1 - (1 - DRIFT) * smooth((i / f - LEAD + 0.35) / 0.35) for i in range(self.n[0])])
        self.run = leave - (np.cumsum(v[::-1])[::-1]) / f
        begin = arrive + LAND * DRIFT
        length = max(0.6, goal + AFTER - begin)
        self.speed = max(SPEED, length / 5.5)
        self.begin = begin
        self.n.append(round(length / self.speed * f))
        self.total = sum(self.n)
        self.r1, self.r2 = 0.15 * kit.size[1], 0.20 * kit.size[1]

    # --- геометрия ---

    def base(self, view):
        """Масштаб и начало координат, при которых view занимает весь экран."""
        W, H = self.kit.size
        s = max(W / view[2], H / view[3])
        return s, W / 2 - s * (view[0] + view[2] / 2), H / 2 - s * (view[1] + view[3] / 2)

    def pose(self, view, spot, radius, e):
        """Камера между общим видом (e = 0) и крупным мячом в центре (e = 1)."""
        W, H = self.kit.size
        s0, ox, oy = self.base(view)
        x, y, r = spot
        s = np.exp((1 - e) * np.log(s0) + e * np.log(max(s0, radius / r)))
        px, py = (1 - e) * (s0 * x + ox) + e * W / 2, (1 - e) * (s0 * y + oy) + e * H / 2
        return s, px, py, x, y, r

    def shoot(self, src, t, poses, blur):
        """Кадр источника в одном или нескольких положениях камеры: несколько дают смаз."""
        im, out = src.at(t), None
        W, H = self.kit.size
        # что смазано, то не теряет от половинного размера, зато считается вчетверо быстрее
        k = 1 if len(poses) == 1 else 0.5
        if k < 1 and poses[0][0] < 2:
            im = cv2.resize(im, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
        z = im.shape[1] / src.at(t).shape[1]
        for s, px, py, x, y, _ in poses:
            M = np.float32([[s * k / z, 0, k * (px - s * x)], [0, s * k / z, k * (py - s * y)]])
            w = cv2.warpAffine(im, M, (int(W * k), int(H * k)), flags=cv2.INTER_CUBIC if k == 1 and s < 3 else cv2.INTER_LINEAR,
                               borderMode=cv2.BORDER_REPLICATE)
            out = w.astype(np.float32) if out is None else cv2.accumulate(w, out)
        out = soften(out / len(poses), blur * H / 1080 * k)
        return out if k == 1 else cv2.resize(out, (W, H), interpolation=cv2.INTER_LINEAR)

    def sweep(self, view, spot, radius, curve, i, n):
        """Положения камеры за время выдержки. Чем быстрее наезд, тем их больше."""
        a, b = (self.pose(view, spot, radius, curve(min(1, (i + q) / n))) for q in (0, 0.7))
        count = int(np.clip(abs(np.log(b[0] / a[0])) * 130, 1, 16))
        if count < 2:
            return [a]
        return [self.pose(view, spot, radius, curve(min(1, (i + 0.7 * k / (count - 1)) / n))) for k in range(count)]

    def put_ball(self, bg, k, x, y, r, alpha):
        if alpha <= 0:
            return bg
        face, mask = self.kit.balls[min(max(0, k), self.kit.count - 1)]
        W, H = self.kit.size
        s = r / (BALL / 2)
        # сначала уменьшаем, потом сдвигаем на доли точки, иначе край мяча рябит
        if s < 0.5:
            d = max(8, int(BALL * s * 1.4))
            face, mask = (cv2.resize(m, (d, d), interpolation=cv2.INTER_AREA) for m in (face, mask))
            s = 2 * r / d
        half = face.shape[0] / 2
        x0, y0, x1, y1 = (int(max(0, x - r - 2)), int(max(0, y - r - 2)), int(min(W, x + r + 3)), int(min(H, y + r + 3)))
        if x0 >= x1 or y0 >= y1:
            return bg
        M = np.float32([[s, 0, x - s * half - x0], [0, s, y - s * half - y0]])
        box = (x1 - x0, y1 - y0)
        c = cv2.warpAffine(face, M, box, flags=cv2.INTER_LINEAR).astype(np.float32)
        a = cv2.warpAffine(mask, M, box, flags=cv2.INTER_LINEAR).astype(np.float32)[..., None] / 255
        bg[y0:y1, x0:x1] = bg[y0:y1, x0:x1] * (1 - a * alpha) + c * alpha
        return bg

    def stamp(self, im, alpha=1.0):
        p, m = self.kit.plate, self.kit.margin
        h, w = p.shape[:2]
        a = p[..., 3:].astype(np.float32) / 255 * alpha
        im[m:m + h, m:m + w] = im[m:m + h, m:m + w] * (1 - a) + p[..., :3] * a
        return im

    # --- части повтора ---

    def frame(self, i):
        for part, n in zip((self.live, self.dive, self.spin, self.land, self.slow), self.n):
            if i < n:
                return np.clip(part(i), 0, 255).astype(np.uint8)
            i -= n
        raise IndexError(i)

    def live(self, i):
        s, ox, oy = self.base(self.view_a)
        return self.stamp(self.shoot(self.a, self.run[i], [(s, ox, oy, 0, 0, 0)], 0))

    def dive(self, i):
        n, f = self.n[1], self.kit.fps
        t = self.leave + DRIFT * i / f
        spot = self.spots_a(self.a.snap(t))
        poses = self.sweep(self.view_a, spot, self.r1, lambda q: smooth(q) ** 1.35, i, n)
        e = (i + 0.4) / n
        out = self.shoot(self.a, t, poses, 26 * smooth((e - 0.35) / 0.65))
        s, px, py, *_, r = poses[len(poses) // 2]
        out = self.stamp(out, 1 - smooth(e / 0.4)) if e < 0.4 else out
        return self.put_ball(out, i - (n - round(DIVE * 0.6 * f)), px, py, s * r * 1.04, smooth((e - 0.42) / 0.3))

    def edge(self, which):
        """Размытый фон на стыке пролёта с настоящим кадром."""
        name = "_edge" + which
        if not hasattr(self, name):
            if which == "a":
                t = self.leave + DRIFT * DIVE
                im = self.shoot(self.a, t, [self.pose(self.view_a, self.spots_a(self.a.snap(t)), self.r1, 1)], 26)
            else:
                im = self.shoot(self.b, self.arrive, [self.pose(self.view_b, self.spots_b(self.b.snap(self.arrive)), self.r2, 1)], 26)
            setattr(self, name, im)
        return getattr(self, name)

    def spin(self, i):
        n, f = self.n[2], self.kit.fps
        W, H = self.kit.size
        s = (i + 0.5) / n
        tint = np.minimum(self.edge("a").mean((0, 1)), 60) * 0.25 + np.array([40, 17, 8], np.float32)
        out = cv2.resize(self.kit.hall.draw(s, 1 / n, tint), (W, H), interpolation=cv2.INTER_LINEAR)
        a, b = 1 - smooth(s / 0.28), smooth((s - 0.74) / 0.26)
        if a > 0:
            out = out * (1 - a) + self.edge("a") * a
        if b > 0:
            out = out * (1 - b) + self.edge("b") * b
        big = 0.36 * H
        r = self.r1 * 1.04 + (big - self.r1) * smooth(s / 0.5) if s < 0.5 else self.r2 + (big - self.r2) * (1 - smooth((s - 0.55) / 0.45))
        x = W / 2 + 0.035 * W * np.sin(2 * np.pi * s)
        y = H / 2 - 0.03 * H * np.sin(np.pi * s) ** 2
        return self.put_ball(out, round(DIVE * 0.6 * f) + i, x, y, r, 1)

    def land(self, i):
        n, f = self.n[3], self.kit.fps
        t = self.arrive + DRIFT * i / f
        spot = self.spots_b(self.b.snap(t))
        poses = self.sweep(self.view_b, spot, self.r2, lambda q: 1 - smooth(q) ** 0.8, i, n)
        e = (i + 0.4) / n
        out = self.shoot(self.b, t, poses, 26 * (1 - smooth(e / 0.6)))
        s, px, py, *_, r = poses[len(poses) // 2]
        out = self.stamp(out, smooth((e - 0.6) / 0.4)) if e > 0.6 else out
        return self.put_ball(out, round(DIVE * 0.6 * f) + self.n[2] + i, px, py, s * r * 1.02, 1 - smooth((e - 0.3) / 0.4))

    def slow(self, i):
        t = self.begin + i / self.kit.fps * self.speed
        box = tuple(int(v) for v in self.view_b)
        im = self.b.mix(t, box)
        if im.shape[1::-1] != self.kit.size:
            im = cv2.resize(im, self.kit.size, interpolation=cv2.INTER_CUBIC)
        return self.stamp(im.astype(np.float32))


def motion(a, b):
    """Куда едут точки из кадра a в кадр b и обратно. Считается на уменьшенных кадрах."""
    h, w = a.shape[:2]
    k = max(1, w // 640)
    ga, gb = (cv2.cvtColor(cv2.resize(m, (w // k, h // k), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY) for m in (a, b))
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_FAST)
    return tuple(cv2.resize(m, (w, h), interpolation=cv2.INTER_LINEAR) * k for m in (dis.calc(ga, gb, None), dis.calc(gb, ga, None)))


def blend(a, b, k, maps=None):
    """Промежуточный кадр: точки едут вдоль движения, а не растворяются."""
    there, back = maps or motion(a, b)
    h, w = a.shape[:2]
    grid = np.empty((h, w, 2), np.float32)
    grid[..., 0], grid[..., 1] = np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)[:, None]
    wa = cv2.remap(a, cv2.scaleAdd(there, -k, grid), None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    wb = cv2.remap(b, cv2.scaleAdd(back, k - 1, grid), None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return cv2.addWeighted(wa, 1 - k, wb, k, 0)
