"""Нарезка: живой ракурс, затем замедленный крупный план кольца с другой камеры."""
import pathlib
import subprocess

SIZE = (1280, 720)
BEFORE, AFTER = 4.0, 1.2          # живой ракурс вокруг момента, с
SLOW_BEFORE, SLOW_AFTER = 0.9, 1.1
SPEED = 0.35                      # скорость повтора
FADE = 0.25
PLATE = pathlib.Path(__file__).with_name("plashka.png")


def ffmpeg(*args):
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", *map(str, args)], capture_output=True, encoding="utf-8", errors="replace")
    if r.returncode:
        raise SystemExit("ffmpeg: " + r.stderr.strip()[-800:])


def close_up(box, cam):
    """Окно 16:9 вокруг кольца. Не меньше 480 точек по ширине, чтобы не было каши."""
    x0, y0, x1, y1 = box
    h = min(max(270, (y1 - y0) * 8), cam["height"])
    w = min(int(h * 16 / 9), cam["width"])
    h = int(w * 9 / 16)
    x = min(max(0, (x0 + x1) // 2 - w // 2), cam["width"] - w)
    y = min(max(0, y0 - int(h * 0.42)), cam["height"] - h)
    return w // 2 * 2, h // 2 * 2, x, y


def wide(box, cam):
    """Общий план: если кольцо в кадре мелкое, подъезжаем к нему, но не теснее половины кадра."""
    x0, y0, x1, y1 = box
    W, H = cam["width"], cam["height"]
    w = int(min(max((y1 - y0) * 24, W * 0.5), W, H * 16 / 9))
    h = int(w * 9 / 16)
    cx = (x0 + x1) / 2
    # кольцо держим у своего края, чтобы осталось место для игры
    x = cx - w * (0.78 if cx > W / 2 else 0.22)
    y = y0 - h * 0.25
    return w // 2 * 2, h // 2 * 2, int(min(max(0, x), W - w)), int(min(max(0, y), H - h))


def window(cam, t, before, after):
    """Начало и длина куска вокруг момента t, не вылезая за края файла."""
    t += cam["shift"]
    start = min(max(0.0, t - before), max(0.0, cam["duration"] - 1.0))
    return start, min(t + after, cam["duration"]) - start


def replay(e, cams, boxes, out, voice=None, smooth=True):
    """e — момент; cams — камеры в порядке показа; boxes — рамка кольца на каждой из них;
    voice — камера, с которой берём звук: под замедлением он идёт дальше с обычной скоростью."""
    W, H = SIZE
    main = cams[0]
    fit = f"scale={W}:{H}:force_original_aspect_ratio=decrease:flags=lanczos,pad={W}:{H}:-1:-1,setsar=1"
    start, live = window(main, e["t"], BEFORE, AFTER)
    total = live
    inputs = ["-ss", f"{start:.3f}", "-t", f"{live:.3f}", "-i", main["file"]]
    near = "crop={}:{}:{}:{},".format(*wide(boxes[0], main)) if boxes else ""
    graph = f"[0:v]fps=30,{near}{fit},format=yuv420p[live]"
    last = "live"
    if boxes:
        i = min(1, len(cams) - 1)
        cam, (w, h, x, y) = cams[i], close_up(boxes[i], cams[i])
        s, length = window(cam, e["t"], SLOW_BEFORE, SLOW_AFTER)
        total += length / SPEED - FADE
        inputs += ["-ss", f"{s:.3f}", "-t", f"{length:.3f}", "-i", cam["file"], "-i", PLATE]
        mid = f"minterpolate=fps={30 / SPEED:.3f}:mi_mode=mci:mc_mode=aobmc:vsbmc=1," if smooth else ""
        graph += (f";[1:v]crop={w}:{h}:{x}:{y},{mid}setpts=(PTS-STARTPTS)/{SPEED},fps=30,"
                  f"scale={W}:{H}:flags=lanczos,setsar=1[slow];"
                  f"[slow][2:v]overlay=40:40,format=yuv420p[slowp];"
                  f"[live][slowp]xfade=transition=fade:duration={FADE}:offset={live - FADE:.3f}[v]")
        last = "v"
    tail = ["-an"]
    if voice:
        n = inputs.count("-i")
        s = max(0.0, start - main["shift"] + voice["shift"])
        inputs += ["-ss", f"{s:.3f}", "-t", f"{total:.3f}", "-i", voice["file"]]
        graph += (f";[{n}:a:0]aformat=sample_rates=48000:channel_layouts=stereo,"
                  f"afade=t=in:d=0.1,afade=t=out:st={total - 0.4:.3f}:d=0.4,apad=whole_dur={total:.3f}[a]")
        tail = ["-map", "[a]", "-c:a", "aac", "-b:a", "160k"]
    ffmpeg(*inputs, "-filter_complex", graph, "-map", f"[{last}]", *tail,
           "-c:v", "libx264", "-crf", "20", "-preset", "veryfast", "-movflags", "+faststart", out)


def still(cam, t, out):
    ffmpeg("-ss", f"{max(0.0, t + cam['shift']):.3f}", "-i", cam["file"], "-frames:v", 1, "-q:v", 2, out)


def reel(files, out):
    lst = pathlib.Path(out).with_suffix(".txt")
    paths = [pathlib.Path(f).resolve().as_posix().replace("'", "'\\''") for f in files]
    lst.write_text("".join(f"file '{p}'\n" for p in paths), encoding="utf-8")
    ffmpeg("-f", "concat", "-safe", 0, "-i", lst, "-c", "copy", "-movflags", "+faststart", out)
    lst.unlink()
