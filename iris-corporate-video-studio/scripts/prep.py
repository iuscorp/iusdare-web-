#!/usr/bin/env python3
"""Prepara los mezzanines del Trial 3 (llamada del cliente) en public/media/.

Por cada fuente: recorta solo el tramo usado, escala Lanczos a 1620 px de lado corto (margen para
reencuadres), limpieza muy suave de ruido de imagen y realce sutil. Si `voz` es True, limpia la bulla
de fondo con reducción espectral (noisereduce) + EQ de presencia + compresión suave + puerta.
El desfase (inicio del recorte) se guarda en public/media/offsets.json: los planes restan ese valor.
Uso: python3 scripts/prep.py [--only A,B]
"""
import argparse, json, os, subprocess
import numpy as np

V = "footage/raw/v/20261029_%s000_iOS.MOV"
H = "footage/raw/h/20261029_%s000_iOS.MOV"
# id: (raw, desde, hasta, limpiar voz)
SRC = {
    "A": (V % "190037", 2.0, 5.2, False),   # contesta el teléfono
    "B": (V % "190052", 8.5, 18.46, True),  # llamada del cliente
    "C": (V % "185431", 1.2, 4.33, False),  # «no se puede acceder a esta página»
    "D": (V % "185350", 1.5, 20.6, True),   # «Seguro se cayó» + mano en el mentón
    "F": (V % "185324", 9.8, 13.0, False),  # vuelve a contestar
    "G": (V % "190238", 0.0, 11.0, True),   # responde con Iris
    "I": ("footage/raw/h/IMG_9188.mov", 14.5, 17.6, False),  # «Siempre puedes confiar en Iris» (audio limpio)
    "M": (H % "184656", 0.0, 3.2, False),   # 16:9 trabajando
    "K": (H % "184919", 24.0, 52.0, True),  # 16:9 mano en el mentón + respuesta al teléfono
    "L": (H % "190201", 20.8, 29.8, True),  # 16:9 sobre el hombro con Iris
}
SR = 48000
CURVE = "entry(0,-30);entry(80,-12);entry(120,0);entry(250,-2);entry(500,-5);entry(900,-3);entry(1500,0);entry(2500,4);entry(4000,7);entry(6000,7);entry(9000,5);entry(14000,2);entry(20000,-6)"
POST = f"highpass=f=80,firequalizer=gain_entry='{CURVE}',acompressor=threshold=-26dB:ratio=2:attack=8:release=140:makeup=3,agate=threshold=0.02:ratio=3:range=0.12:attack=5:release=180,alimiter=limit=0.9"
PLAIN = "highpass=f=70,alimiter=limit=0.95"


def levels(x):
    w = int(0.05 * SR)
    db = 20 * np.log10(np.array([np.sqrt((x[i:i + w] ** 2).mean()) + 1e-9 for i in range(0, len(x) - w, w)]))
    return np.percentile(db, 10), np.percentile(db, 90)


ap = argparse.ArgumentParser(); ap.add_argument("--only"); a = ap.parse_args()
os.makedirs("public/media", exist_ok=True)
offsets = json.load(open("public/media/offsets.json")) if os.path.exists("public/media/offsets.json") else {}
for sid, (raw, t0, t1, voz) in SRC.items():
    if a.only and sid not in a.only.split(","):
        continue
    out = f"public/media/{sid}.mp4"
    vid = out + ".v.mp4"
    vf = "fps=30,hqdn3d=1.2:1.0:4:4,scale=w='if(lt(iw,ih),1620,-2)':h='if(lt(iw,ih),-2,1620)':flags=lanczos+accurate_rnd+full_chroma_int,unsharp=5:5:0.4:5:5:0.0,format=yuv420p"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t0), "-to", str(t1), "-i", raw, "-an", "-vf", vf, "-c:v", "libx264", "-preset", "slow", "-crf", "13", "-g", "15", "-bf", "0", out + ".v.mp4"], check=True)
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(t0), "-to", str(t1), "-i", raw, "-map", "0:a:0", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(pcm, np.float32).copy()
    n0, v0 = levels(x)
    if voz:
        import noisereduce as nr
        x = nr.reduce_noise(y=x, sr=SR, stationary=False, prop_decrease=0.92, time_constant_s=1.5, freq_mask_smooth_hz=300)
    f32 = out + ".f32"; wav = out + ".wav"
    x.astype(np.float32).tofile(f32)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", f32, "-af", POST if voz else PLAIN, "-ar", "48000", "-ac", "2", wav], check=True)
    y = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", wav, "-ac", "1", "-f", "f32le", "-"], capture_output=True).stdout, np.float32)
    n1, v1 = levels(y)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", vid, "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", out], check=True)
    for t in (vid, f32, wav):
        os.remove(t)
    offsets[sid] = t0
    print(f"[{sid}] {raw} {t0}-{t1}s · ruido {n0:.0f}→{n1:.0f} dB · voz {v0:.0f}→{v1:.0f} dB")
json.dump(offsets, open("public/media/offsets.json", "w"), indent=1)
