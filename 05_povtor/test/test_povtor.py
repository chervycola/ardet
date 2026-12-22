"""Проверка на выдуманном матче: python -m unittest discover test (из папки 05_povtor, нужен ffmpeg).

Две камеры, вторая включена на 1,5 с раньше. Что происходит, в секундах первой камеры:
  8,0   гол: сетка качается на обеих камерах
  14,0  мяч пролетает перед кольцом, видно только с первой камеры
  20,0  гол, через секунду ревёт зал
  29,0  зал ревёт сам по себе
  35,0  ручная отметка
  42,9  гол за секунду до конца записи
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

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from povtor import __main__ as app              # noqa: E402
from povtor import hoop, moments, sound         # noqa: E402

LONG, SHIFT = 44, 1.5
GOALS, PASS = (8.0, 20.0, 42.9), 14.0
W, H, BOX = 320, 180, (200, 40, 228, 68)


def film(path, shift, see_pass):
    rng = np.random.default_rng(1)
    net = rng.integers(0, 255, (60, 60), np.uint8)
    room = np.full((H, W), 90, np.uint8)
    rate = 16000
    noise = rng.normal(0, 0.01, int((LONG + shift) * rate))
    for t, gain in ((21.0, 6), (30.0, 8)):
        noise[int((t + shift) * rate):int((t + shift + 2.5) * rate)] *= gain
    wav = path.with_suffix(".s16")
    wav.write_bytes((np.clip(noise, -1, 1) * 32767).astype("<i2").tobytes())
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{W}x{H}",
                          "-r", "30", "-i", "-", "-f", "s16le", "-ar", str(rate), "-ac", "1", "-i", str(wav),
                          "-c:v", "libx264", "-preset", "ultrafast", "-crf", "12", "-pix_fmt", "yuv420p",
                          "-c:a", "aac", str(path)], stdin=subprocess.PIPE)
    x0, y0, x1, y1 = BOX
    for k in range(int((LONG + shift) * 30)):
        t, f, j = k / 30 - shift, room.copy(), 0
        if any(0 <= t - g < 1.0 for g in GOALS):
            j = 1 + k * 7 % 23
        f[y0:y1, x0:x1] = net[j:j + y1 - y0, j:j + x1 - x0]
        if see_pass and 0 <= t - PASS < 0.13:
            f[y0:y1, x0:x1] = 20
        p.stdin.write(f.tobytes())
    p.stdin.close()
    assert p.wait() == 0
    wav.unlink()


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,duration", "-of", "json",
                          str(path)], capture_output=True, encoding="utf-8").stdout
    return {s["codec_type"]: float(s["duration"]) for s in json.loads(out)["streams"]}


class Match(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.dir = pathlib.Path(cls.tmp.name) / "матч у 'дома'"      # пробелы, кириллица и кавычка в пути
        cls.dir.mkdir()
        film(cls.dir / "a.mp4", 0, True)
        film(cls.dir / "b.mp4", SHIFT, False)
        cls.cfg = {"title": "Проверка </script>", "cameras": {"A": {"file": "a.mp4"}, "Б": {"file": "b.mp4"}},
                   "hoops": {"левое": {"A": list(BOX), "Б": list(BOX)}}, "marks": [35.0]}
        cls.result = cls.start("игра", cls.cfg)

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    @classmethod
    def start(cls, name, cfg, **kw):
        path = cls.dir / f"{name}.json"
        path.write_text(json.dumps(cfg, ensure_ascii=False), encoding="utf-8")
        a = Namespace(config=str(path), out=None, threshold=moments.THRESHOLD, fast=True, no_cut=False)
        vars(a).update(kw)
        with contextlib.redirect_stdout(io.StringIO()):
            app.run(a)
        return json.loads((cls.dir / name / "moments.json").read_text(encoding="utf-8"))

    def test_cameras_synced(self):
        self.assertAlmostEqual(self.result["shift"]["Б"], SHIFT, delta=0.07)

    def test_goals_found_and_pass_ignored(self):
        goals = [m["t"] for m in self.result["moments"] if m["kind"] == "goal"]
        self.assertEqual(len(goals), len(GOALS), goals)
        for want, got in zip(GOALS, goals):
            self.assertAlmostEqual(want, got, delta=0.2)

    def test_crowd_and_mark(self):
        by = {m["kind"]: m for m in self.result["moments"]}
        loud = next(m for m in self.result["moments"] if abs(m["t"] - 20) < 0.3)
        self.assertEqual(loud["why"], ["goal", "crowd"])
        self.assertGreater(loud["score"], 1.0)
        self.assertAlmostEqual(by["crowd"]["t"], 29, delta=0.5)
        self.assertEqual(by["mark"]["t"], 35.0)
        self.assertEqual(sum(m["replay"] for m in self.result["moments"]), 5)

    def test_every_replay_plays_with_sound(self):
        for m in self.result["moments"]:
            d = probe(self.dir / "игра" / m["file"])
            self.assertAlmostEqual(d["video"], d["audio"], delta=0.15, msg=m["file"])
            self.assertGreater(d["video"], 5 if m["hoop"] else 4.9)
        total = sum(probe(self.dir / "игра" / m["file"])["video"] for m in self.result["moments"])
        self.assertAlmostEqual(probe(self.dir / "игра" / "vse_povtory.mp4")["video"], total, delta=0.5)

    def test_page_survives_title(self):
        html = (self.dir / "игра" / "index.html").read_text(encoding="utf-8")
        self.assertNotIn("Проверка </script>", html)

    def test_cache_notices_changes(self):
        cfg = json.loads(json.dumps(self.cfg))
        self.start("кэш", cfg, no_cut=True)
        store = self.dir / "кэш" / "signals.npz"
        first = store.stat().st_mtime_ns
        self.start("кэш", cfg, no_cut=True)
        self.assertEqual(store.stat().st_mtime_ns, first)
        cfg["sound"] = "Б"
        r = self.start("кэш", cfg, no_cut=True)
        self.assertNotEqual(store.stat().st_mtime_ns, first)
        self.assertAlmostEqual(next(m["t"] for m in r["moments"] if m["kind"] == "crowd"), 29, delta=0.5)

    def test_one_camera(self):
        r = self.start("одна", {"cameras": {"A": {"file": "a.mp4"}}, "hoops": {"левое": {"A": list(BOX)}}}, no_cut=True)
        self.assertEqual(sum(m["kind"] == "goal" for m in r["moments"]), len(GOALS))

    def test_bad_configs_explain_themselves(self):
        for change, words in (({"hoops": {"левое": {"A": [300, 40, 400, 68]}}}, "выходит за кадр"),
                              ({"hoops": {"левое": {"В": list(BOX)}}}, "нет в списке"),
                              ({"sound": "В"}, "нет в списке")):
            with self.assertRaises(SystemExit) as e:
                self.start("беда", {**self.cfg, **change}, no_cut=True)
            self.assertIn(words, str(e.exception))


class Parts(unittest.TestCase):
    def test_short_clap_is_not_a_crowd(self):
        db = np.full(300, -40.0)
        db[200:205] = -10
        self.assertEqual(sound.find(sound.rise(db)), [])

    def test_silence_does_not_become_background(self):
        db = np.r_[np.full(100, -90.0), np.full(300, -20.0)]
        self.assertEqual(sound.find(sound.rise(db)), [])

    def test_quiet_net_gives_no_shift(self):
        self.assertEqual(hoop.estimate_shift([np.zeros(900)], [np.zeros(900)], 5), (0.0, 0.0))

    def test_close_moments_give_one_replay(self):
        near = [{"t": 10.0, "kind": "goal"}, {"t": 13.0, "kind": "goal"}, {"t": 16.0, "kind": "goal"}]
        self.assertEqual([m["replay"] for m in moments.merge({"левое": near}, [], [])], [True, False, True])


if __name__ == "__main__":
    unittest.main()
