#!/usr/bin/env python3
"""QC técnico de un export: resolución, fps, códec, audio, sonoridad, picos, negros, duración.
Uso: python3 scripts/qc.py exports/<slug>.mp4 [--format reel|landscape]"""
import json, subprocess, sys
f = sys.argv[1]
fmt = sys.argv[sys.argv.index("--format") + 1] if "--format" in sys.argv else ("landscape" if "horizontal" in f else "reel")
W, H = {"reel": (1080, 1920), "landscape": (1920, 1080)}[fmt]
pr = json.loads(subprocess.run(["ffprobe", "-v", "error", "-print_format", "json", "-show_streams", "-show_format", f], capture_output=True, text=True).stdout)
v = next(s for s in pr["streams"] if s["codec_type"] == "video"); a = next((s for s in pr["streams"] if s["codec_type"] == "audio"), None)
lo = subprocess.run(["ffmpeg", "-nostats", "-i", f, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
I = float(lo.split("I:")[-1].split("LUFS")[0]); TP = float(lo.split("Peak:")[-1].split("dBFS")[0])
bl = subprocess.run(["ffmpeg", "-nostats", "-i", f, "-vf", "blackdetect=d=0.3:pix_th=0.03", "-an", "-f", "null", "-"], capture_output=True, text=True).stderr.count("black_start")
d = float(pr["format"]["duration"])
checks = [
    ("Resolución", f"{v['width']}×{v['height']}", (v["width"], v["height"]) == (W, H)),
    ("30 fps", v["r_frame_rate"], v["r_frame_rate"] == "30/1"),
    ("H.264 High", f"{v['codec_name']} {v.get('profile')}", v["codec_name"] == "h264" and v.get("profile") == "High"),
    ("yuv420p", v["pix_fmt"], v["pix_fmt"] == "yuv420p"),
    ("Audio AAC 48 kHz", f"{a and a['codec_name']} {a and a['sample_rate']}", bool(a) and a["codec_name"] == "aac" and a["sample_rate"] == "48000"),
    ("Sonoridad −14 LUFS ±1", f"{I}", abs(I + 14) <= 1),
    ("Pico ≤ −1 dBTP", f"{TP}", TP <= -1.0),
    ("Sin negros > 0,3 s", f"{bl}", bl == 0),
    ("Duración 15–90 s", f"{d:.1f}", 15 <= d <= 90),
]
ok = sum(c[2] for c in checks)
for n, val, good in checks: print(("PASS " if good else "FAIL ") + f"{n}: {val}")
print(f"{ok}/{len(checks)}")
