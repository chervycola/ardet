"""Проверка эфира на выдуманных камерах: детекторы, поиск мяча и весь путь от гола до повтора.

Общий план закреплён, вторая камера смотрит на кольцо сверху из-за щита. Мяч бирюзовый.
"""
import contextlib
import io
import json
import pathlib
import subprocess
import sys
import tempfile
import unittest
from argparse import Namespace

import cv2
import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from povtor import ball, flight, hoop, live          # noqa: E402

FPS, W, H = 25, 480, 270
RING, PLATE = [140, 110, 330, 226], [205, 236, 272, 262]
TEAL, HUES = (150, 140, 20), [[165, 205]]            # BGR
NET = [380, 60, 404, 84]
GOAL = 3.0


def shield(ball_at=None, r=40, sag=0, swing=0):
    """Кадр камеры за щитом: паркет, кольцо с сеткой, табличка на дужке. swing — на сколько ушла сетка."""
    f = np.full((H, W, 3), (120, 160, 190), np.uint8)
    cv2.rectangle(f, (110, 150), (360, 270), (40, 90, 210), -1)
    if ball_at:
        cv2.circle(f, ball_at, r, TEAL, -1)
    cx, cy = (RING[0] + RING[2]) // 2 + sag, (RING[1] + RING[3]) // 2 + sag
    cv2.ellipse(f, (cx, cy), (95, 58), 0, 0, 360, (30, 30, 200), 6)
    for a in range(0, 360, 10):
        x, y = int(cx + 92 * np.cos(np.radians(a))), int(cy + 55 * np.sin(np.radians(a)))
        cv2.line(f, (x, y), (cx + swing + (x - cx) // 4, cy + 12 + swing // 2 + (y - cy) // 4), (235, 235, 235), 3)
    x0, y0, x1, y1 = (v + sag for v in PLATE)
    cv2.rectangle(f, (x0, y0), (x1, y1), (20, 20, 20), -1)
    cv2.putText(f, "MBA", (x0 + 8, y1 - 6), 0, 0.7, (255, 255, 255), 2)
    return f


def watch(frames):
    s, w = live.RingSensor(RING, PLATE, HUES, 1.0), live.RingWatch(FPS)
    return [hit for n, f in enumerate(frames) if (hit := w.push(n, [s(f, f)]))]


def shot_frame(k):
    """Мяч летит к кольцу на камеру за щитом, падает в него и пропадает на GOAL."""
    left = GOAL - k / FPS
    if not 0 <= left <= 1.4:
        return shield(swing=(-1) ** k * 12 if -0.3 < left < 0 else 0)
    return shield((int(235 + 90 * left), int(172 - 150 * left + 40 * left * left)), int(30 + 14 * min(left, 1)), swing=(-1) ** k * 25 if left < 0.12 else 0)


def hall_frame(k, rng=np.random.default_rng(2), net=np.random.default_rng(3).integers(0, 255, (60, 60, 3), np.uint8)):
    """Общий план: тот же бросок дугой слева и сетка, которая качается после гола."""
    f = np.full((H, W, 3), (60, 60, 60), np.uint8)
    t, j = k / FPS, 0
    if 0 <= t - GOAL < 1:
        j = 1 + k * 7 % 23
    x0, y0, x1, y1 = NET
    f[y0:y1, x0:x1] = net[j:j + y1 - y0, j:j + x1 - x0]
    left = GOAL - t
    if 0 < left <= 1.4:
        cv2.circle(f, (int(392 - 180 * left), int(58 - 90 * left + 80 * left * left)), 7, TEAL, -1)
    return f


def film(path, frame, seconds):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}",
                          "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "ultrafast", "-crf", "10",
                          "-pix_fmt", "yuv420p", str(path)], stdin=subprocess.PIPE)
    for k in range(int(seconds * FPS)):
        p.stdin.write(frame(k).tobytes())
    p.stdin.close()
    assert p.wait() == 0


class Detectors(unittest.TestCase):
    def test_shot(self):
        got = watch([shot_frame(k) for k in range(100)])
        self.assertEqual([kind for _, kind in got], ["goal"])
        self.assertAlmostEqual(got[0][0] / FPS, GOAL, delta=0.15)

    def test_bounce_is_not_a_goal(self):
        """Мяч накрыл кольцо и отлетел в сторону."""
        def frame(k):
            left = (k - 60) / FPS
            return shield((int(235 + 260 * left), 160), 45, swing=(-1) ** k * 25 if abs(left) < 0.1 else 0) if abs(left) < 0.9 else shield()
        self.assertEqual(watch([frame(k) for k in range(110)]), [])

    def test_dunk(self):
        def frame(k):
            if 58 <= k < 60:
                return shield((235, 165), 36, swing=30 * (k - 58))
            return shield(sag=(0, 5, 4, 5, 3, 4)[k % 6], swing=(-1) ** k * 25) if 60 <= k < 78 else shield()
        self.assertEqual([kind for _, kind in watch([frame(k) for k in range(110)])], ["dunk"])

    def test_players_under_the_net(self):
        def frame(k):
            f = shield()
            cv2.rectangle(f, (100 + 3 * k, 130), (150 + 3 * k, 230), (230, 190, 140), -1)
            return f
        self.assertEqual(watch([frame(k) for k in range(80)]), [])

    def test_same_goals_as_in_the_recording(self):
        """На ходу находим то же, что и по готовой записи, и не позже чем через 1,2 с."""
        rng = np.random.default_rng(4)
        rows = rng.uniform(0, 0.05, (2, 1500)).astype(np.float32)
        for t, length in ((200, 30), (600, 4), (900, 28), (985, 28)):
            rows[:, t:t + length] = rng.uniform(0.3, 0.6, (2, length))
        rows[0, 1300:1330] = 0.5                      # качнулось только на одной камере
        want = [e["t"] for e in hoop.find(list(rows)) if e["kind"] == "goal"]
        w = live.NetWatch(30)
        got = [(hit[0] / 30, n / 30) for n in range(1500) if (hit := w.push(n, list(rows[:, n])))]
        self.assertEqual(len(got), len(want))
        for (t, now), t0 in zip(got, want):
            self.assertAlmostEqual(t, t0, delta=0.2)
            self.assertLess(now - t, 1.2)


class Ball(unittest.TestCase):
    def test_path_under_a_turning_camera(self):
        rng = np.random.default_rng(5)
        room = cv2.GaussianBlur(rng.integers(0, 255, (H + 200, W + 400, 3), np.uint8), (0, 0), 2)
        room = (room.astype(int) - 128).clip(-60, 60) // 2 + 70
        frames, truth = [], []
        for k in range(30):
            f = room[60:60 + H, 4 * k:4 * k + W].astype(np.uint8).copy()
            x, y = 60 + 11 * k, int(200 - 13 * k + 0.45 * k * k)
            cv2.circle(f, (x, y), 9, TEAL, -1)
            cv2.circle(f, (300 - 4 * k, 220), 9, (60, 90, 170), -1)      # голова: круглая, но не того цвета
            frames.append(f)
            truth.append((x, y))
        got = ball.find(frames, [7, 9, 12], HUES)
        self.assertGreater(len(got), 20)
        for k, (x, y, r, _) in got.items():
            self.assertLess(np.hypot(x - truth[k][0], y - truth[k][1]), 4)

    def test_nothing_to_find(self):
        self.assertEqual(ball.find([np.full((H, W, 3), 80, np.uint8)] * 12, [8], HUES), {})


class Broadcast(unittest.TestCase):
    """Один прогон в настоящем времени, около 14 секунд."""

    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.dir = pathlib.Path(cls.tmp.name)
        film(cls.dir / "зал.mp4", hall_frame, 4.6)
        film(cls.dir / "щит.mp4", shot_frame, 4.6)
        cls.cfg = {"fps": FPS, "size": [W, H], "cameras": {"зал": {"file": "зал.mp4"}, "щит": {"file": "щит.mp4"}},
                   "hoops": {"левое": {"зал": NET, "щит": {"ring": RING, "plate": PLATE}}}, "ball": {"hues": HUES}}
        cls.args = Namespace(config=cls.write(cls.cfg), out=str(cls.dir / "эфир.mp4"), delay=1.5, time=None,
                             begin=0.0, workers=3, log=str(cls.dir / "отчёт.json"))
        with contextlib.redirect_stdout(io.StringIO()):
            cls.report = live.run(cls.args)

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    @classmethod
    def write(cls, cfg):
        path = cls.dir / "эфир.json"
        path.write_text(json.dumps(cfg, ensure_ascii=False), encoding="utf-8")
        return str(path)

    def test_goal_and_replay(self):
        self.assertEqual([m["kind"] for m in self.report["moments"]], ["goal"])
        m = self.report["moments"][0]
        self.assertAlmostEqual(m["t"], GOAL, delta=0.2)
        self.assertEqual(m["how"], "мяч найден на обеих камерах")
        self.assertTrue(1.5 <= m["air"] < 3.5, m)

    def test_output_has_the_flight(self):
        out = subprocess.run(["ffmpeg", "-v", "error", "-i", self.args.out, "-f", "rawvideo", "-pix_fmt", "bgr24", "-"],
                             capture_output=True).stdout
        film_ = np.frombuffer(out, np.uint8).reshape(-1, H, W, 3)
        self.assertAlmostEqual(len(film_) / FPS, self.report["seconds"], delta=0.2)
        air = self.report["moments"][0]
        middle = round((air["t"] + air["air"] + flight.LEAD + flight.DIVE + flight.SPIN / 2) * FPS)
        # в середине пролёта в центре кадра крупный мяч: ярче, чем тёмный зал по углам
        f = film_[middle].astype(int)
        self.assertGreater(f[H // 2 - 30:H // 2 + 30, W // 2 - 30:W // 2 + 30].mean(), 2 * f[-40:, :40].mean())

    def test_clear_errors(self):
        bad = json.loads(json.dumps(self.cfg))
        bad["hoops"]["левое"] = {"зал": "moving"}
        with self.assertRaisesRegex(SystemExit, "неподвижная камера"):
            live.load(self.write(bad))
        bad = json.loads(json.dumps(self.cfg))
        del bad["ball"]
        with self.assertRaisesRegex(SystemExit, "ball.hues"):
            live.load(self.write(bad))


if __name__ == "__main__":
    unittest.main()
