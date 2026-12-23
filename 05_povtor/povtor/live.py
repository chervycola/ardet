"""Эфир: камеры → детектор на ходу → повтор с пролётом через пару секунд после гола.

Каждую камеру читает свой поток: держит последние секунды в памяти и сразу меряет кольцо.
Главный цикл раз в кадр решает, что в эфире: живая камера или готовый кадр повтора.
"""
import collections
import json
import pathlib
import subprocess
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor

import cv2
import numpy as np

from . import ball, cut, flight, hoop
from .video import NET_H, probe

KEEP = 16.0            # столько секунд каждой камеры держим в памяти
DELAY = 2.0            # повтор выходит не раньше, чем через столько после гола
QUIET = 2.5            # столько после гола новый гол в то же кольцо не ищем
WARM = 12              # кадров повтора готовим до выхода в эфир
SMALL = (480, 270)     # на таком кадре смотрит детектор камеры за щитом
FADE_IN, FADE_OUT = 0.16, 0.36


# ---------- детекторы: кадр за кадром, без заглядывания вперёд ----------

class NetWatch:
    """Сетка в рамке на неподвижных камерах. Правило то же, что в hoop.find: раскачка долгая и высокая."""

    def __init__(self, fps):
        self.fps, self.w = fps, round(hoop.WINDOW * fps)
        self.rows, self.quiet = collections.deque(maxlen=self.w), 0

    def push(self, n, values):
        """values — доля изменившихся точек на каждой камере. Возвращает (кадр гола, вид) или None."""
        self.rows.append(values)
        if n < self.quiet or len(self.rows) < 2:
            return None
        m = np.array(self.rows)
        if (m > hoop.ACTIVE).sum(0).min() / self.fps < hoop.GOAL["swing"] or m.max(0).min() < hoop.GOAL["peak"]:
            return None
        strong = m.max(1)
        first = int(np.argmax(strong >= strong.max() / 2))
        self.quiet = n + round(QUIET * self.fps)
        return n - len(self.rows) + 1 + first, "goal"


class RingWatch:
    """Камера за щитом: кольцо занимает полкадра, под ним ходят игроки.

    Бросок: крупное пятно цвета мяча побывало в кольце и пропало, сетка дёрнулась. Если пятно
    вместо этого оказалось рядом с кольцом, мяч отскочил: это промах.
    Данк: дужка задрожала. От обычного броска она не двигается.
    """
    INSIDE, PULL = 0.045, 0.40       # доля кольца под мячом; рывок сетки
    SHAKE = 0.0085                   # сдвиг дужки в долях её ширины
    AWAY = 0.05                      # мяч рядом с кольцом: на полу он втрое мельче и сюда не дотянет

    def __init__(self, fps):
        self.fps, self.quiet = fps, 0
        self.rows = collections.deque(maxlen=round(0.7 * fps))

    def push(self, n, values):
        self.rows.append(values[0])
        if n < self.quiet or len(self.rows) < self.rows.maxlen // 2:
            return None
        seen, pull, shake, near = np.array(self.rows).T
        half = round(0.4 * self.fps)
        if pull.max() < self.PULL:
            return None
        found = None
        moved = shake[-half:] >= self.SHAKE
        if moved.sum() >= 0.2 * self.fps:
            found = n - half + 1 + int(np.argmax(moved)), "dunk"
        elif not moved[-round(0.2 * self.fps):].any():      # дужка ещё дрожит — подождём, не данк ли это
            hit = np.flatnonzero(seen >= self.INSIDE)
            gone = round(0.08 * self.fps)
            if len(hit) >= 2 and seen[hit].sum() >= 0.15 and (seen[-gone:] < 0.012).all():
                if near[hit[-1]:].max() < self.AWAY:
                    found = n - len(self.rows) + 1 + int(hit[-1]), "goal"
        if found:
            self.quiet = n + round(QUIET * self.fps)
        return found


class NetSensor:
    """Меряет сетку в рамке [слева, сверху, справа, снизу]."""

    def __init__(self, box, fps):
        self.box, self.size = box, (max(4, round((box[2] - box[0]) * NET_H / (box[3] - box[1]))), NET_H)
        self.old = collections.deque(maxlen=max(1, round(hoop.LAG * fps / 30)))

    def __call__(self, frame, small):
        x0, y0, x1, y1 = self.box
        crop = cv2.cvtColor(cv2.resize(frame[y0:y1, x0:x1], self.size, interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
        now = crop.astype(np.int16)
        full = len(self.old) == self.old.maxlen
        v = float((np.abs(now - self.old[0]) > hoop.PIXEL).mean()) if full else 0.0
        self.old.append(now)
        return v


class RingSensor:
    """Меряет кольцо с камеры за щитом: сколько в нём мяча, как дёрнулась сетка, на сколько ушла дужка."""

    def __init__(self, ring, plate, hues, k):
        w, h = SMALL
        x0, y0, x1, y1 = (v * k for v in ring)
        def oval(k):
            m = np.zeros((h, w), np.uint8)
            cv2.ellipse(m, (round((x0 + x1) / 2), round((y0 + y1) / 2)),
                        (round((x1 - x0) * k), round((y1 - y0) * k)), 0, 0, 360, 1, -1)
            return m > 0
        self.inside, self.width, self.hues = oval(0.46), x1 - x0, hues
        self.around = oval(1.0) & ~oval(0.52)
        self.plate = [round(v * k) for v in plate]
        self.old, self.still, self.count = collections.deque(maxlen=2), None, 0

    def shift(self, grey, small):
        x0, y0, x1, y1 = self.plate
        h, w = grey.shape
        pad = 8
        ax, ay, bx, by = max(0, x0 - pad), max(0, y0 - pad), min(w, x1 + pad), min(h, y1 + pad)
        if self.still is None:
            self.still = grey[y0:y1, x0:x1].copy()
        r = cv2.matchTemplate(grey[ay:by, ax:bx], self.still, cv2.TM_CCOEFF_NORMED)
        _, best, _, p = cv2.minMaxLoc(r)
        d = float(np.hypot(p[0] + ax - x0, p[1] + ay - y0))
        if best <= 0.5:
            # таблички нет на месте: либо её закрыл мяч, либо дужку прогнули за край кадра
            hidden = ball.colour_mask(small[y0:y1, x0:x1], self.hues[:1]).mean() > 0.05
            d = 0.0 if hidden else 0.02 * self.width
        self.count += 1
        if d == 0 and self.count % 25 == 0:          # свет в зале меняется — образец тоже
            self.still = grey[y0:y1, x0:x1].copy()
        return d / self.width

    def __call__(self, frame, small):
        grey = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
        mask = ball.colour_mask(small, self.hues[:1])
        seen, near = float(mask[self.inside].mean()), float(mask[self.around].sum() / self.inside.sum())
        now = grey.astype(np.int16)
        pull = float((np.abs(now - self.old[0])[self.inside] > hoop.PIXEL).mean()) if len(self.old) == 2 else 0.0
        self.old.append(now)
        return seen, pull, self.shift(grey, small), near


# ---------- камера ----------

class Clock(threading.Event):
    """Общий ноль времени: все записи стартуют разом."""
    zero = 0.0


class Camera(threading.Thread):
    """Читает камеру, держит последние секунды и отдаёт кадры по общему времени."""

    def __init__(self, name, cam, fps, sensors, clock):
        super().__init__(daemon=True, name=name)
        self.cam, self.fps, self.sensors, self.clock = cam, fps, sensors, clock
        self.size = cam["width"], cam["height"]
        self.jpeg, self.lock = collections.OrderedDict(), threading.Condition()
        self.values = {h: {} for h in sensors}
        self.count, self.latest, self.over, self.error, self.base = 0, None, False, "", 0
        self.cache = collections.OrderedDict()
        self.opened, self.stop, self.born = threading.Event(), False, time.time()

    def command(self):
        c = self.cam
        if "file" in c:
            source = ["-ss", f"{c['skip']:.3f}", "-i", c["file"]]
        else:
            source = [*c.get("args", []), "-use_wallclock_as_timestamps", "1", "-fflags", "nobuffer",
                      "-flags", "low_delay", "-probesize", "2M", "-analyzeduration", "1M", "-i", c["url"]]
        W, H = self.size
        return ["ffmpeg", "-v", "error", "-nostdin", *source, "-an", "-vf", f"fps={self.fps},scale={W}:{H}",
                "-f", "rawvideo", "-pix_fmt", "bgr24", "-"]

    def run(self):
        while True:
            self.read()
            if "file" in self.cam or self.stop:
                break
            if self.count == 0 and time.time() - self.born > 15:
                break                                    # камера так и не появилась
            time.sleep(0.5)
        self.over = True
        self.opened.set()

    def read(self):
        W, H = self.size
        size = W * H * 3
        fresh = True
        p = subprocess.Popen(self.command(), stdout=subprocess.PIPE, stderr=subprocess.PIPE, bufsize=0)
        self.proc = p
        while True:
            buf = bytearray(size)
            view, got = memoryview(buf), 0
            while got < size:
                k = p.stdout.readinto(view[got:])
                if not k:
                    break
                got += k
            if got < size:
                break
            frame = np.frombuffer(buf, np.uint8).reshape(H, W, 3)
            if "file" in self.cam:
                # репетиция на записи: кадр появляется не раньше, чем пришёл бы с живой камеры
                self.opened.set()
                self.clock.wait()
                time.sleep(max(0.0, self.clock.zero + self.count / self.fps - time.time()))
            small = cv2.resize(frame, SMALL, interpolation=cv2.INTER_AREA)
            values = {h: s(frame, small) for h, s in self.sensors.items()}
            code = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 92])[1]
            with self.lock:
                if self.count == 0:
                    self.first = time.time()
                    self.opened.set()
                n = self.count
                if fresh and n:                          # вернулась после обрыва: пропуск остаётся пропуском
                    n = max(n, round((time.time() - self.first) * self.fps))
                fresh = False
                self.jpeg[n] = code
                while len(self.jpeg) > KEEP * self.fps:
                    self.jpeg.popitem(last=False)
                for h, v in values.items():
                    self.values[h][n] = v
                self.latest, self.count = frame, n + 1
                self.lock.notify_all()
        self.error = p.stderr.read().decode(errors="replace").strip()
        p.wait()
        p.stdout.close()
        p.stderr.close()

    # --- кадры по общему времени: t — секунды от начала эфира ---

    def number(self, t):
        with self.lock:
            lo, hi = next(iter(self.jpeg)), self.count - 1
        return min(max(lo, round(t * self.fps - self.base)), hi)

    def snap(self, t):
        return (self.number(t) + self.base) / self.fps

    def get(self, n, shrink=1):
        """Кадр n; shrink 2 или 4 — сразу уменьшенный, так JPEG раскрывается быстрее."""
        key = n, shrink
        with self.lock:
            if key in self.cache:
                return self.cache[key]
            while n not in self.jpeg and n > next(iter(self.jpeg)):
                n -= 1                                   # кадр потерян вместе со связью
            code = self.jpeg[n]
        im = cv2.imdecode(code, {1: cv2.IMREAD_COLOR, 2: cv2.IMREAD_REDUCED_COLOR_2, 4: cv2.IMREAD_REDUCED_COLOR_4}[shrink])
        if shrink > 1:
            return im
        with self.lock:
            self.cache[key] = im
            while len(self.cache) > 24:
                self.cache.popitem(last=False)
        return im

    def at(self, t):
        return self.get(self.number(t))

    def mix(self, t, box=None):
        """Кадр между кадрами. box — (x, y, ширина, высота): считать только эту часть."""
        x0, y0, w, h = box or (0, 0, *self.size)
        cut_ = lambda n: self.get(n)[y0:y0 + h, x0:x0 + w]
        x = t * self.fps - self.base
        n = int(np.floor(x))
        k = float(x - n)
        a, b = self.number((n + self.base) / self.fps), self.number((n + 1 + self.base) / self.fps)
        if a == b or k < 0.06:
            return cut_(a)
        if k > 0.94:
            return cut_(b)
        key = "flow", a, box
        with self.lock:
            maps = self.cache.get(key)
        if maps is None:
            maps = flight.motion(cut_(a), cut_(b))
            with self.lock:
                self.cache[key] = maps
        return flight.blend(cut_(a), cut_(b), k, maps)


# ---------- повтор ----------

class Track:
    """Путь мяча на одной камере: t → (x, y, радиус) в точках исходного кадра."""

    def __init__(self, times, points):
        self.t, self.p = np.array(times), np.array(points)

    def __call__(self, t):
        return tuple(float(np.interp(t, self.t, self.p[:, j])) for j in range(3))

    def near(self, t):
        return float(np.abs(self.t - t).min()) if len(self.t) else 9.0


def fixed(x, y, r):
    return lambda t: (x, y, r)


def track(cam, view, goal, hues, pool):
    """Ищет мяч перед голом. Для каждого вида камеры свой размер мяча и своё место поиска."""
    W, H = cam.size
    lo, hi = goal - 1.55, goal + 0.04
    pace = 1 if view == "moving" or isinstance(view, dict) else 2      # с закреплённой камеры хватает каждого второго кадра
    ns = list(range(cam.number(lo), cam.number(hi) + 1))[::pace]
    if isinstance(view, dict):                       # камера за щитом
        x0, y0, x1, y1 = view["ring"]
        k, box = SMALL[0] / W, (0, 0, W, H)
        radii = [(x1 - x0) * k * q for q in (0.043, 0.06, 0.08, 0.107, 0.14, 0.17, 0.213, 0.26, 0.315)]
        end, still = ((x0 + x1) / 2, (y0 + y1) / 2 + (y1 - y0) * 0.06, 6), True
    elif view == "moving":                           # камеру ведёт оператор
        k, box = 640 / W, (0, 0, W, H)
        r = cam.cam.get("ball", [W * 0.0083, W * 0.0146])
        radii = [k * q for q in np.linspace(r[0], r[1], 4)]
        end, still = None, False
    else:                                            # неподвижный общий план
        x0, y0, x1, y1 = view
        rim, cx, cy = x1 - x0, (x0 + x1) / 2, y0
        k = min(1.0, 8 / (0.265 * rim))
        w, h = min(W, rim * 24), min(H, rim * 14)
        bx, by = min(max(0, cx - w / 2), W - w), min(max(0, cy - h * 0.55), H - h)
        box = (int(bx), int(by), int(w), int(h))
        radii = [0.265 * rim * k * q for q in (0.75, 1.0, 1.3)]
        end, still = (cx, (y0 + y1) / 2, 6), True

    def load(n):
        x, y, w, h = box
        im = cam.get(n, 4 if k <= 0.26 else 2 if k <= 0.5 else 1)
        z = im.shape[1] / W
        im = im[int(y * z):int((y + h) * z), int(x * z):int((x + w) * z)]
        to = round(w * k), round(h * k)
        return im if im.shape[1::-1] == to else cv2.resize(im, to, interpolation=cv2.INTER_AREA)

    frames = list(pool.map(load, ns))
    if end:
        end = (end[0] - box[0]) * k, (end[1] - box[1]) * k, end[2]
    got = ball.find(frames, radii, hues, pool.map, still, end, pace)
    times = [(ns[i] + cam.base) / cam.fps for i in got]
    points = [(x / k + box[0], y / k + box[1], r / k) for x, y, r, _ in got.values()]
    return Track(times, points), [v[3] for v in got.values()]


def plan(kit, cams, views, goal, hues, pool):
    """Собирает повтор: где уйти в пролёт, куда прилететь, что показать."""
    a, b, va, vb = cams[0], cams[-1], views[0], views[-1]
    with ThreadPoolExecutor(2) as two:               # обе камеры сразу
        (ta, sa), (tb, sb) = two.map(lambda q: track(*q, goal, hues, pool), ((a, va), (b, vb)))
    leave, best = None, -9
    for t, s in zip(ta.t, sa):
        if goal - 1.45 <= t <= goal - 0.25 and tb.near(t) <= 0.1:
            lost = max(0, ta.near(t + flight.DRIFT * flight.DIVE) - 0.05) + max(0, tb.near(t + flight.DRIFT * flight.LAND) - 0.05)
            v = s - 0.35 * abs(t - (goal - 0.9)) - 6 * lost
            if v > best:
                leave, best = float(t), v
    how = "мяч найден на обеих камерах"
    whole = lambda c: (0, 0, *c.size)
    look = lambda c, v, near: whole(c) if isinstance(v, (dict, str)) else (
        (lambda q: (q[2], q[3], q[0], q[1]))((cut.close_up if near else cut.wide)(v, {"width": c.size[0], "height": c.size[1]})))
    view_a, view_b = look(a, va, False), look(b, vb, True)
    if leave is None:
        # мяч потерялся: летим в кольцо или в середину кадра
        leave, how = goal - 0.7, "мяч не найден, пролёт через кольцо"
        ta, tb = (fallback(c, v) for c, v in ((a, va), (b, vb)))
    return flight.Replay(kit, a, b, leave, leave, goal, ta, tb, view_a, view_b), how


def fallback(cam, view):
    if isinstance(view, dict):
        x0, y0, x1, y1 = view["ring"]
        return fixed((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) * 0.21)
    if view == "moving":
        return fixed(cam.size[0] / 2, cam.size[1] * 0.4, cam.size[0] * 0.0115)
    x0, y0, x1, y1 = view
    return fixed((x0 + x1) / 2, y0, (x1 - x0) * 0.265)


class Job(threading.Thread):
    """Готовит один повтор в стороне от эфира и копит кадры вперёд."""

    def __init__(self, kit, cams, views, event, hues, pool, workers):
        super().__init__(daemon=True)
        self.args, self.event, self.pool, self.workers = (kit, cams, views, event["t"], hues, pool), event, pool, workers
        self.ready, self.total, self.sent, self.failed = collections.deque(), None, 0, None
        self.room = threading.Semaphore(48)

    def run(self):
        try:
            t = time.time()
            replay, self.event["how"] = plan(*self.args)
            self.event["search"] = round(time.time() - t, 2)
            self.total = replay.total
            for i in range(replay.total):
                self.room.acquire()
                self.ready.append(self.workers.submit(replay.frame, i))
        except Exception as e:                       # эфир важнее повтора: ошибку пишем и живём дальше
            self.failed = f"{type(e).__name__}: {e}"

    def warm(self):
        need = min(WARM, self.total or 10 ** 9)
        return len(self.ready) >= need and all(f.done() for f in list(self.ready)[:need])

    def next(self):
        """Следующий кадр. None — повтор кончился, False — ещё не готов."""
        if self.total is not None and self.sent >= self.total:
            return None
        if not self.ready or not self.ready[0].done():
            return False
        self.sent += 1
        self.room.release()
        try:
            return self.ready.popleft().result()
        except Exception as e:
            self.failed = f"{type(e).__name__}: {e}"
            return False


# ---------- эфир ----------

def load(path, begin=0.0):
    path = pathlib.Path(path)
    cfg = json.loads(path.read_text(encoding="utf-8"))
    cfg.setdefault("fps", 25)
    cfg.setdefault("size", [1920, 1080])
    look = cfg.setdefault("ball", {})
    for name, cam in cfg["cameras"].items():
        if "file" in cam:
            cam["file"] = str((path.parent / cam["file"]).resolve())
            cam.update(probe(cam["file"]))
        elif "url" in cam:
            cam["width"], cam["height"] = cam.get("size", [1920, 1080])
        else:
            raise SystemExit(f"Камера «{name}»: нужен file или url")
    low = min(float(c.get("shift", 0)) for c in cfg["cameras"].values())
    for cam in cfg["cameras"].values():
        cam["skip"] = float(cam.get("shift", 0)) - low + begin
    for h, views in cfg["hoops"].items():
        for name, v in views.items():
            if name not in cfg["cameras"]:
                raise SystemExit(f"Кольцо «{h}»: камеры «{name}» нет в списке cameras")
            if isinstance(v, dict) and not (v.keys() >= {"ring", "plate"} and look.get("hues")):
                raise SystemExit(f"Кольцо «{h}», камера «{name}»: камере за щитом нужны рамки ring и plate, а мячу — ball.hues")
            if isinstance(v, str) and v != "moving":
                raise SystemExit(f"Кольцо «{h}», камера «{name}»: вместо рамки можно написать только \"moving\"")
        if all(v == "moving" for v in views.values()):
            raise SystemExit(f"Кольцо «{h}»: нужна хотя бы одна неподвижная камера, иначе гол не поймать")
    return cfg


def watcher(views, fps):
    """Кто решает, что был гол: камера за щитом, а если её нет — все неподвижные вместе."""
    rings = [n for n, v in views.items() if isinstance(v, dict)]
    if rings:
        return rings[:1], RingWatch(fps)
    return [n for n, v in views.items() if v != "moving"], NetWatch(fps)


def button(presses):
    for _ in sys.stdin:
        presses.append(time.time())


def run(a):
    cfg = load(a.config, a.begin)
    cv2.setNumThreads(1)
    fps, size = cfg["fps"], tuple(cfg["size"])
    look = cfg["ball"]
    hues = look.get("hues")
    workers, pool = ThreadPoolExecutor(a.workers), ThreadPoolExecutor(a.workers)
    print("Готовлю мяч и огни для пролёта…", flush=True)
    kit = flight.Kit(size, fps, look.get("paint", flight.PAINT), look.get("text", flight.TEXT), pool=workers.map)

    def sensor(cam, v):
        if isinstance(v, dict):
            return RingSensor(v["ring"], v["plate"], hues, SMALL[0] / cam["width"])
        return NetSensor(v, fps)

    clock = Clock()
    cams = {n: Camera(n, c, fps, {h: sensor(c, v[n]) for h, v in cfg["hoops"].items() if v.get(n, "moving") != "moving"}, clock)
            for n, c in cfg["cameras"].items()}
    watch = {h: watcher(v, fps) for h, v in cfg["hoops"].items()}
    main = cams[cfg.get("program", next(iter(cams)))]
    for c in cams.values():
        c.start()
    try:
        for c in cams.values():
            c.opened.wait()
    except KeyboardInterrupt:
        raise SystemExit("Камеры не дождались")
    clock.zero = time.time()
    clock.set()
    while any(c.count == 0 and not c.over for c in cams.values()):
        time.sleep(0.002)
    for n, c in cams.items():
        if c.count == 0:
            raise SystemExit(f"Камера «{n}» не даёт картинку: {c.error or 'пусто'}")
    # живые камеры стартуют в разное время: общий ноль — у первой из них
    zero = clock.zero if all("file" in c.cam for c in cams.values()) else min(c.first for c in cams.values())
    for c in cams.values():
        if "url" in c.cam:
            c.base = round((c.first - zero - float(c.cam.get("shift", 0))) * fps)

    out = output(a.out, size, fps)
    presses, events, done, job, late, tick, last = [], [], {h: 0 for h in watch}, None, 0, 0, None
    if sys.stdin and sys.stdin.isatty():
        threading.Thread(target=button, args=(presses,), daemon=True).start()
        print("Enter — повтор вручную, Ctrl+C — конец")
    start = zero
    tick = int((time.time() - start) * fps)
    seen_lag = 0.0

    def moment(t, kind, h):
        e = {"t": round(t, 2), "kind": kind, "hoop": h, "caught": round(time.time() - start - t, 2)}
        events.append(e)
        print(f"  {t:7.2f} с  {KINDS[kind]}, кольцо «{h}», пойман через {e['caught']:.2f} с", flush=True)
        nonlocal job
        if job is None:
            views = cfg["hoops"][h]
            job = Job(kit, [cams[n] for n in views], list(views.values()), e, hues, pool, workers)
            job.start()
        else:
            e["skipped"] = True
            print("           повтора не будет: предыдущий ещё на экране", flush=True)

    try:
        while True:
            wait = start + tick / fps - time.time()
            if wait > 0:
                time.sleep(wait)
            seen_lag = max(seen_lag, -wait)
            now = time.time() - start
            for h, (names, w) in watch.items():
                while all(cams[n].count > done[h] - cams[n].base for n in names):
                    vals = [cams[n].values[h].pop(done[h] - cams[n].base, None) for n in names]
                    if None not in vals:                 # пока одной из камер нет, гол не ищем
                        hit = w.push(done[h], vals)
                        if hit:
                            moment(hit[0] / fps, hit[1], h)
                    done[h] += 1
            while presses:
                moment(presses.pop(0) - start - 1.2, "mark", next(iter(watch)))
            frame = main.latest
            if frame.shape[1::-1] != size:
                frame = cv2.resize(frame, size, interpolation=cv2.INTER_AREA)
            if job:
                e = job.event
                if job.failed:
                    print("  повтор не собрался:", job.failed)
                    job = None
                elif "air" in e or (now >= e["t"] + a.delay and job.warm()):
                    im = job.next()
                    if im is None:
                        print(f"           повтор показан, вышел через {e['air']:.2f} с после гола", flush=True)
                        job = None
                    elif im is False:
                        late += 1
                        frame = last
                    else:
                        if "air" not in e:
                            e["air"] = round(now - e["t"], 2)
                        k = min(1, job.sent / (FADE_IN * fps), (job.total - job.sent) / (FADE_OUT * fps))
                        frame = im if k >= 1 else cv2.addWeighted(im, k, frame, 1 - k, 0)
            last = frame
            out.stdin.write(np.ascontiguousarray(frame).data)
            tick += 1
            if job is None and (all(c.over for c in cams.values()) or (a.time and now >= a.time)):
                break
    except KeyboardInterrupt:
        pass
    finally:
        for c in cams.values():
            c.stop = True
            c.proc.terminate()
        out.stdin.close()
        out.wait()
        workers.shutdown(wait=False, cancel_futures=True)
        pool.shutdown(wait=False, cancel_futures=True)
    report = {"seconds": round(tick / fps, 1), "late_frames": late, "worst_lag": round(seen_lag, 2), "moments": events}
    if a.log:
        pathlib.Path(a.log).write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Эфир {report['seconds']} с, моментов {len(events)}, опоздавших кадров {late}, "
          f"наибольшая задержка показа {seen_lag:.2f} с")
    return report


KINDS = {"goal": "гол", "dunk": "данк", "mark": "отметка"}


def output(to, size, fps):
    """Файл или поток: udp://, srt://, rtmp://."""
    live = "://" in to
    kind = ["-f", "flv"] if to.startswith("rtmp") else ["-f", "mpegts"] if live else ["-movflags", "+faststart"]
    tune = ["-preset", "veryfast", "-tune", "zerolatency", "-b:v", "12M", "-g", str(fps)] if live else ["-preset", "veryfast", "-crf", "19"]
    return subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{size[0]}x{size[1]}",
                             "-r", str(fps), "-i", "-", "-c:v", "libx264", *tune, "-pix_fmt", "yuv420p", *kind, to],
                            stdin=subprocess.PIPE)
