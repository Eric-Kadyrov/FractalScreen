#!/usr/bin/env python3
"""FRACTALSCREEN social videos, rendered from the Web Player's own fractal maths.

  reels   10-second vertical clips (1080x1920) per fractal, with music and branding,
          for Instagram Reels, Threads and Pinterest video pins:  social/fractals/<id>/reel.mp4
  long    a 1-hour 1920x1080 "fractal ambient focus" video for YouTube, cycling all five fractals.

Needs: gcc (builds fractal-video.c), ffmpeg, Python with Pillow and cairocffi, and the fonts
in social/render/fonts converted to .ttf (see FONT_DIR).

Usage (from the repo root):
  python3 social/render/make-videos.py reels [id ...]
  python3 social/render/make-videos.py long OUT.mp4
"""
import math, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
FONT_DIR = os.environ.get("FS_FONT_DIR", "/home/claude/vid")
WORK = os.environ.get("FS_WORK", "/home/claude/vid")
BIN = os.path.join(WORK, "fractal-video")
MUSIC = os.path.join(ROOT, "website", "fractalscreen-music.mp3")
LOGO = os.path.join(ROOT, "website", "logo-192.png")
SR, LOOP_START, LOOP_LEN = 44100, 22050, 2557199   # the music's seamless loop (windows/music.h)

# Same choices as the still images (render-pins.js): fractal, palette, a good moment in its animation.
FRACTALS = {
    "mandel": dict(type=0, palette="aurora", t=30, name="Mandelbrot dive", tag="Free in the Web Player"),
    "julia":  dict(type=1, palette="ocean",  t=18, name="Julia drift",     tag="Free in the Web Player"),
    "ship":   dict(type=2, palette="ember",  t=30, name="Burning ship",    tag="In FRACTALSCREEN Premium"),
    "newton": dict(type=3, palette="neon",   t=4,  name="Newton bloom",    tag="In FRACTALSCREEN Premium"),
    "tree":   dict(type="tree", palette="aurora", t=10, name="Fractal tree", tag="Free in the Web Player"),
}
PALS = {  # website/app.html palettes
    "aurora": ([.5, .5, .5], [.5, .5, .5], [1, 1, 1], [0, .33, .67]),
    "ember":  ([.5, .5, .5], [.5, .5, .5], [1, 1, .5], [.8, .9, .3]),
    "ocean":  ([.5, .5, .5], [.5, .5, .5], [1, .7, .4], [0, .15, .2]),
    "neon":   ([.8, .5, .4], [.2, .4, .2], [2, 1, 1], [0, .25, .25]),
}


def font(name, size):
    return ImageFont.truetype(os.path.join(FONT_DIR, name), size)


def build():
    if not os.path.exists(BIN):
        subprocess.check_call(["gcc", "-O3", "-march=native", "-ffast-math", "-fopenmp", "-o", BIN,
                               os.path.join(HERE, "fractal-video.c"), "-lm"])


def pal_color(p, t):
    a, b, c, d = PALS[p]
    return [min(1, max(0, a[i] + b[i] * math.cos(6.28318 * (c[i] * t + d[i])))) for i in range(3)]


def tree_frames(W, H, p, t0, secs, fps, speed):
    """The Web Player's drawTree() (app.html), drawn with cairo. Yields RGB24 frames."""
    import cairocffi as cairo
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
    ctx = cairo.Context(surf)
    D, trunks, base = 10, 6, min(W, H) * .13
    for f in range(int(round(secs * fps))):
        t = t0 + f / fps * speed
        g = cairo.RadialGradient(W / 2, H / 2, 0, W / 2, H / 2, math.hypot(W, H) / 2)
        bc = [v * .18 for v in pal_color(p, t * .03 + .5)]
        g.add_color_stop_rgb(0, *bc); g.add_color_stop_rgb(1, 0, 0, 0)
        ctx.set_operator(cairo.OPERATOR_SOURCE); ctx.set_source(g); ctx.paint()
        ctx.set_operator(cairo.OPERATOR_ADD); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        level = [(W / 2, H / 2, k * math.pi * 2 / trunks + t * .06) for k in range(trunks)]
        ln = base
        for d in range(D):
            spread = .32 + .22 * math.sin(t * .35 + d * .45)
            twist = .12 * math.sin(t * .22 + d * .8)
            nxt = []
            for (x, y, a) in level:
                ex, ey = x + math.cos(a) * ln, y + math.sin(a) * ln
                ctx.move_to(x, y); ctx.line_to(ex, ey)
                if d < D - 1:
                    nxt += [(ex, ey, a - spread + twist), (ex, ey, a + spread + twist)]
            col = pal_color(p, d / D * .9 + t * .04)
            ctx.set_source_rgba(*col, .55 + .45 * (1 - d / D))
            ctx.set_line_width(max(.6, (D - d) * base / 90))
            ctx.stroke(); level = nxt; ln *= .74
        surf.flush()
        buf = surf.get_data()
        img = Image.frombuffer("RGBA", (W, H), bytes(buf), "raw", "BGRA", 0, 1).convert("RGB")
        yield img.tobytes()


def frames_cmd(fr, W, H, t0, secs, fps, speed):
    return [BIN, str(W), str(H), str(fr["type"]), fr["palette"], str(t0), str(secs), str(fps), str(speed), "1"]


def encode(fr, W, H, t0, secs, fps, speed, out, vf, extra_in=(), extra_out=(), filter_complex=None):
    """Render frames into ffmpeg. vf: filter chain for the video stream [0:v]."""
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
           "-r", str(fps), "-i", "-", *extra_in]
    if filter_complex:
        cmd += ["-filter_complex", filter_complex, "-map", "[v]"]
    elif vf:
        cmd += ["-vf", vf]
    cmd += [*extra_out, out]
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    if fr["type"] == "tree":
        for frame in tree_frames(W, H, fr["palette"], t0, secs, fps, speed):
            ff.stdin.write(frame)
    else:
        r = subprocess.Popen(frames_cmd(fr, W, H, t0, secs, fps, speed), stdout=subprocess.PIPE)
        while True:
            chunk = r.stdout.read(W * H * 3)
            if not chunk: break
            ff.stdin.write(chunk)
        r.wait()
    ff.stdin.close()
    if ff.wait() != 0:
        raise SystemExit("ffmpeg failed for " + out)


def music(out, seconds, fade_in=1.0, fade_out=2.0):
    """The screensaver's own track, looped seamlessly to any length, as AAC."""
    a = f"atrim=start_sample={LOOP_START}:end_sample={LOOP_START + LOOP_LEN},asetpts=N/SR/TB," \
        f"aloop=loop=-1:size={LOOP_LEN},atrim=duration={seconds}," \
        f"afade=t=in:d={fade_in},afade=t=out:st={seconds - fade_out}:d={fade_out}"
    subprocess.check_call(["ffmpeg", "-v", "error", "-y", "-i", MUSIC, "-af", a,
                           "-c:a", "aac", "-b:a", "160k", out])


# ---------- overlays ----------

def reel_overlay(fr, path, W=1080, H=1920):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # soft dark bands top and bottom so white text reads on any fractal
    for y in range(360):
        d.line([(0, y), (W, y)], fill=(16, 18, 51, int(170 * (1 - y / 360) ** 1.6)))
    for y in range(H - 760, H):
        k = (y - (H - 760)) / 760
        d.line([(0, y), (W, y)], fill=(16, 18, 51, int(235 * k ** 1.2)))
    logo = Image.open(LOGO).convert("RGBA").resize((72, 72), Image.LANCZOS)
    img.alpha_composite(logo, (64, 120))
    d.text((154, 156), "FRACTALSCREEN", font=font("syne-latin-800-normal.ttf", 40), fill="#F1EEFF", anchor="lm")
    # bottom text sits above Instagram's caption area (keep clear of the lowest ~260 px and the right edge)
    d.text((64, H - 560), fr["tag"].upper(), font=font("instrument-sans-latin-600-normal.ttf", 34), fill="#FFC27A", anchor="ls")
    size = 92
    while font("syne-latin-800-normal.ttf", size).getlength(fr["name"]) > W - 128: size -= 2
    d.text((64, H - 470), fr["name"], font=font("syne-latin-800-normal.ttf", size), fill="#F1EEFF", anchor="ls")
    d.text((64, H - 400), "Drawn live, frame by frame. Watch it move.", font=font("instrument-sans-latin-400-normal.ttf", 38), fill="#CFCDEA", anchor="ls")
    d.text((64, H - 320), "fractalscreen.com", font=font("instrument-sans-latin-600-normal.ttf", 44), fill="#F1EEFF", anchor="ls")
    img.save(path)


def watermark(path, W=1920, H=1080):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    logo = Image.open(LOGO).convert("RGBA").resize((44, 44), Image.LANCZOS)
    a = logo.split()[3].point(lambda v: v * 0.55)
    logo.putalpha(a)
    img.alpha_composite(logo, (W - 330, H - 84))
    d.text((W - 276, H - 62), "fractalscreen.com", font=font("instrument-sans-latin-600-normal.ttf", 28),
           fill=(241, 238, 255, 140), anchor="lm")
    img.save(path)


def name_card(fr, path, W=1920, H=1080):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for y in range(H - 300, H):
        k = (y - (H - 300)) / 300
        d.line([(0, y), (W, y)], fill=(16, 18, 51, int(150 * k)))
    d.text((80, H - 120), fr["name"], font=font("syne-latin-700-normal.ttf", 54), fill=(241, 238, 255, 230), anchor="ls")
    d.text((80, H - 74), "FRACTALSCREEN · " + fr["tag"], font=font("instrument-sans-latin-400-normal.ttf", 28),
           fill=(207, 205, 234, 210), anchor="ls")
    img.save(path)


# ---------- jobs ----------

def reels(ids):
    build()
    secs, fps, speed = 10, 30, 3
    aud = os.path.join(WORK, "reel-music.m4a")
    music(aud, secs, 1.0, 2.0)
    for i in ids:
        fr = FRACTALS[i]
        ov = os.path.join(WORK, f"ov-{i}.png"); reel_overlay(fr, ov)
        outdir = os.path.join(ROOT, "social", "fractals", i); os.makedirs(outdir, exist_ok=True)
        out = os.path.join(outdir, "reel.mp4")
        fc = "[0:v][1:v]overlay=0:0,fade=t=in:d=0.6,fade=t=out:st=9.2:d=0.8,format=yuv420p[v]"
        encode(fr, 1080, 1920, fr["t"], secs, fps, speed, out, None,
               extra_in=["-loop", "1", "-i", ov, "-i", aud],
               extra_out=["-map", "2:a", "-c:v", "libx264", "-preset", "veryfast", "-crf", "26", "-maxrate", "14M", "-bufsize", "28M",
                          "-c:a", "copy", "-shortest", "-movflags", "+faststart"],
               filter_complex=fc)
        print("reel", out, os.path.getsize(out) // 1024, "KB", flush=True)


def long_video(out, minutes=60, per=75, render_fps=15):
    """Five fractals, `per` seconds each, crossing through black; the block repeats to fill the hour.
    Rendered at render_fps and blended up to 30 fps (the motion is slow and smooth)."""
    build()
    wm = os.path.join(WORK, "wm.png"); watermark(wm)
    parts = []
    for i in ["mandel", "julia", "ship", "newton", "tree"]:
        fr = FRACTALS[i]
        nc = os.path.join(WORK, f"nc-{i}.png"); name_card(fr, nc)
        part = os.path.join(WORK, f"long-{i}.mp4")
        if not os.path.exists(part):
            t0 = 0 if i in ("mandel", "ship") else fr["t"]
            fc = (f"[0:v]framerate=fps=30[b];[b][1:v]overlay=0:0[w];"
                  f"[2:v]format=rgba,fade=t=in:st=2:d=1.5:alpha=1,fade=t=out:st=9:d=1.5:alpha=1[n];"
                  f"[w][n]overlay=0:0:eof_action=pass,fade=t=in:d=2,fade=t=out:st={per - 2}:d=2,format=yuv420p[v]")
            encode(fr, 1920, 1080, t0, per, render_fps, 1, part, None,
                   extra_in=["-loop", "1", "-i", wm, "-loop", "1", "-t", "11", "-i", nc],
                   extra_out=["-c:v", "libx264", "-preset", "veryfast", "-crf", "24", "-r", "30", "-t", str(per)],
                   filter_complex=fc)
            print("part", part, os.path.getsize(part) // 1024, "KB", flush=True)
        parts.append(part)
    lst = os.path.join(WORK, "block.txt")
    with open(lst, "w") as f:
        for p in parts: f.write(f"file '{p}'\n")
    block = os.path.join(WORK, "block.mp4")
    subprocess.check_call(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", block])
    aud = os.path.join(WORK, "long-music.m4a")
    music(aud, minutes * 60, 4.0, 6.0)
    subprocess.check_call(["ffmpeg", "-v", "error", "-y", "-stream_loop", "-1", "-i", block, "-i", aud,
                           "-map", "0:v", "-map", "1:a", "-c", "copy", "-t", str(minutes * 60),
                           "-movflags", "+faststart", out])
    print("long", out, os.path.getsize(out) // (1024 * 1024), "MB", flush=True)


if __name__ == "__main__":
    if len(sys.argv) < 2: raise SystemExit(__doc__)
    if sys.argv[1] == "reels":
        reels(sys.argv[2:] or list(FRACTALS))
    elif sys.argv[1] == "long":
        long_video(sys.argv[2] if len(sys.argv) > 2 else os.path.join(WORK, "fractalscreen-1-hour.mp4"))
    else:
        raise SystemExit(__doc__)
