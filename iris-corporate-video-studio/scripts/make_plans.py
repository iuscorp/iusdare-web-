#!/usr/bin/env python3
"""Genera los planes del Trial 3 «La llamada del cliente» en public/plans/.

Versiones:
  trial3-a-{vertical,horizontal}   hook A · CTA completo en el cierre
  trial3-b-{vertical,horizontal}   hook B · barra con www.irisapp.pe + CTA en el cierre
  trial3-reel-{vertical,horizontal} locución de marca (Jaritza): pregunta inicial, «Sin Iris», «Eso no pasaría si tuvieras Iris»
Correcciones de Jaritza (07.12): primer cuadro en fondo blanco con el hook; subtítulos sin palabras en azul;
etiquetas con diseño distinto al subtítulo; CTA completo; imagen con tono más oscuro y contraste.
Tiempos de fuente en segundos del RAW; se restan los desfases de public/media/offsets.json.
"""
import json, os

OFF = json.load(open("public/media/offsets.json"))
FPS = 30
VW, VH = 2160, 3840  # tomas verticales (coordenadas de encuadre)
HW, HH = 3840, 2160  # tomas horizontales


def W(s):
    out = []
    for tok in s.split():
        t, ts = tok.rsplit("@", 1)
        a, b = ts.split("-")
        out.append((t, float(a), float(b)))
    return out


WORDS = {
    "B": W("¿Qué@9.02-9.48 tal?@9.48-9.62 Buenas@9.76-9.84 tardes,@9.84-10.16 ¿cómo@10.20-10.32 está?@10.32-10.52 Buenas@10.94-11.12 tardes,@11.12-11.48 ¿qué@11.62-11.94 tal?@11.94-12.18 Le@12.58-13.04 preguntaba@13.04-13.52 sobre@13.52-13.86 el@13.86-13.98 expediente,@13.98-14.60 ¿cómo@14.68-14.84 está@14.84-15.10 yendo?@15.10-15.42 Ok,@16.00-16.32 un@16.38-16.60 minutito,@16.60-17.00 voy@17.00-17.16 a@17.16-17.26 entrar@17.26-17.30 aquí@17.30-17.62 a@17.62-17.70 la@17.70-17.80 página.@17.80-18.08"),
    "D": W("Seguro@2.24-2.88 se@2.88-2.96 cayó.@2.96-3.28"),
    "G": W("Para@0.28-0.48 que@0.48-0.58 notifiquen@0.58-1.12 la@1.12-2.42 sentencia@2.42-4.58 y@4.58-4.78 ver@4.78-5.02 si@5.02-5.70 se@5.70-5.86 va@5.86-5.98 a@5.98-6.06 apelar@6.06-6.38 o@6.38-6.72 no.@6.72-6.92 Habría@7.70-8.10 que@8.10-8.34 tener@8.34-9.86 en@9.86-10.04 cuenta@10.04-10.32 esto.@10.32-10.56"),
    "I": W("Siempre@15.58-15.80 puedes@15.80-15.98 confiar@15.98-16.18 en@16.18-16.26 Iris.@16.26-16.55"),
    "K": W("Sí,@43.50-43.60 justo@43.92-44.16 estoy@44.16-44.44 revisando@44.44-45.16 el@45.16-45.90 expediente@45.90-46.68 y,@46.68-47.56 bueno,@47.56-47.66 todavía@47.66-47.98 no@47.98-48.22 hay@48.22-48.30 ningún@49.68-50.46 movimiento@50.46-50.94 al@50.94-51.30 respecto.@51.30-51.48"),
    "L": W("Es@21.44-21.70 un@21.70-21.98 proceso@21.98-22.54 que@22.54-23.64 está@23.64-23.96 en@23.96-24.36 el@24.36-24.50 juzgado@24.50-24.78 civil,@24.78-26.04 es@27.60-27.78 de@27.78-27.86 daños@27.86-28.48 y@28.48-28.62 perjuicios.@28.62-29.20"),
}
VO1_WORDS = W("Si@0.05-0.25 tu@0.25-0.40 cliente@0.40-0.80 te@0.80-0.90 llama@0.90-1.25 para@1.25-1.45 consultar@1.45-2.00 por@2.00-2.15 tu@2.15-2.30 caso,@2.30-2.60 ¿qué@2.85-3.10 haces?@3.10-3.55")
# CTA de Jaritza (recursos: «Prueba gratis en www.irisapp.pe»): voz de 0,65 s a 6,6 s; «www…» ≈ 4,05–6,55 s
CTA_WORDS = W("¿Quieres@0.65-1.30 comprobarlo@1.30-1.80 con@1.80-1.95 tus@1.95-2.05 propios@2.05-2.35 expedientes?@2.35-2.95 Activa@3.10-3.45 la@3.45-3.52 prueba@3.52-3.75 gratis@3.75-4.05 www.irisapp.pe@4.05-6.60")
VO2_WORDS = W("Eso@0.05-0.30 no@0.30-0.45 pasaría@0.45-0.95 si@0.95-1.05 tuvieras@1.05-1.55 Iris.@1.55-1.95")

HOOK = {"A": ["POV: tu cliente llama", "por su caso y el CEJ", "no carga"], "B": ["POV: tu cliente pide", "noticias de su caso", "justo cuando el CEJ", "se cae"]}
GRADE = {"brightness": 0.93, "contrast": 1.12, "saturate": 0.95, "vignette": 0.32}  # «más tono oscuro» (Jaritza)
END = {"duration": 3.6, "headline": "Entérate. Entiende. Actúa a tiempo.", "cta": "Prueba Iris gratis durante 30 días", "url": "irisapp.pe"}


def src(sid, horizontal_source):
    w, h = (HW, HH) if horizontal_source else (VW, VH)
    o = OFF[sid]
    d = {"file": f"media/{sid}.mp4", "w": w, "h": h}
    if sid in WORDS:
        d["words"] = [{"text": " " + t, "startMs": round((a - o) * 1000), "endMs": round((b - o) * 1000)} for t, a, b in WORDS[sid]]
    return d


def fs(id, s, a, b, fr, muted=False):
    o = OFF[s]
    return {"id": id, "kind": "footage", "src": s, "in": round(a - o, 3), "out": round(b - o, 3), "framing": fr, **({"muted": True} if muted else {})}


def K(t, cx, cy, z, move=None):
    d = {"t": t, "cx": cx, "cy": cy, "z": z}
    if move:
        d["move"] = move
    return d


def story(fmt):
    """Segmentos del problema (antes del giro) y de la solución (después)."""
    if fmt == "reel":
        prob = [
            fs("S01", "A", 2.6, 4.6, [K(0, 1500, 2000, 1.35)], True),
            fs("S02", "B", 9.0, 18.15, [K(0, 1500, 1900, 1.3), K(3.5, 1500, 1800, 1.5, "cut"), K(7.0, 1400, 1900, 1.3, "cut")]),
            fs("S03", "C", 1.75, 4.3, [K(0, 1080, 1900, 1.0), K(2.55, 1000, 1850, 1.12, "push")], True),
            fs("S04", "D", 1.95, 3.5, [K(0, 1500, 1700, 1.6)]),
            fs("S05", "D", 18.0, 20.6, [K(0, 1500, 1750, 1.45), K(2.6, 1500, 1700, 1.55, "push")], True),
        ]
        sol = [
            fs("S07", "F", 10.3, 12.6, [K(0, 1450, 2000, 1.35)], True),
            fs("S08", "G", 0.25, 10.65, [K(0, 1080, 2000, 1.0), K(4.5, 1300, 2250, 1.45, "cut"), K(7.6, 1080, 2000, 1.05, "cut")]),
            fs("S09", "I", 15.0, 17.1, [K(0, 1080, 1650, 1.5)]),
        ]
    else:
        prob = [
            fs("S01", "M", 0.3, 2.6, [K(0, 1900, 1000, 1.15)], True),
            fs("S02", "B", 9.0, 18.15, [K(0, 1300, 1750, 1.0), K(3.5, 1450, 1650, 1.3, "cut"), K(7.0, 1300, 1750, 1.0, "cut")]),
            fs("S03", "C", 1.75, 4.3, [K(0, 1080, 1800, 1.0), K(2.55, 1000, 1800, 1.1, "push")], True),
            fs("S04", "D", 1.95, 3.5, [K(0, 1400, 1600, 1.25)]),
            fs("S05", "K", 24.4, 27.0, [K(0, 1900, 1000, 1.2), K(2.6, 1900, 980, 1.28, "push")], True),
        ]
        sol = [
            fs("S07", "K", 43.3, 51.6, [K(0, 1900, 1000, 1.15), K(4.0, 1950, 900, 1.4, "cut")]),
            fs("S08", "L", 21.3, 29.35, [K(0, 1920, 1080, 1.0), K(3.5, 2300, 1350, 1.5, "cut")]),
            fs("S09", "I", 15.0, 17.1, [K(0, 1080, 1650, 1.0)]),
        ]
    return prob, sol


def dur(s):
    return s["duration"] if s["kind"] == "card" else s["out"] - s["in"]


def build(kind, fmt):
    prob, sol = story(fmt)
    land = fmt == "landscape"
    ids = {"reel": ["A", "B", "C", "D", "F", "G", "I"], "landscape": ["M", "B", "C", "D", "K", "L", "I"]}[fmt]
    horiz_src = {"M", "K", "L"}
    sources = {i: src(i, i in horiz_src) for i in ids}
    segs, ov, sfx, vo, mute = [], [], [], [], []
    t = 0.0
    if kind in ("A", "B"):
        hook = {"id": "S00", "kind": "card", "duration": 2.4, "tone": "white"}
        segs.append(hook)
        ov.append({"type": "hook", "seg": "S00", "at": 0, "until": 2.4, "props": {"lines": [{"text": l, "accent": ["carga", "cae"]} for l in HOOK[kind]], "size": 84, "instant": True}})
        twist = [{"id": "S06", "kind": "card", "duration": 1.9, "tone": "white"}]
        ov.append({"type": "kinetic", "seg": "S06", "at": 0, "until": 1.9, "props": {"lines": [{"text": "La misma llamada."}, {"text": "Ahora, con Iris.", "accent": ["Iris."]}], "size": 80}})
    else:
        segs.append({"id": "S00", "kind": "card", "duration": 4.4, "tone": "white"})
        ov.append({"type": "hook", "seg": "S00", "at": 0, "until": 4.4, "props": {"lines": [{"text": "Si tu cliente te llama"}, {"text": "para consultar"}, {"text": "por tu caso…"}, {"text": "¿qué haces?", "accent": ["haces?"]}], "size": 80, "instant": True}})
        vo.append({"file": "voice/vo1-si-tu-cliente-te-llama.wav", "at": 0.1, "gain": 1.0})
        twist = [{"id": "S06", "kind": "card", "duration": 2.3, "tone": "white"}, {"id": "S06b", "kind": "card", "duration": 1.9, "tone": "white"}]
        ov.append({"type": "kinetic", "seg": "S06", "at": 0, "until": 2.3, "props": {"lines": [{"text": "Eso no pasaría"}, {"text": "si tuvieras Iris.", "accent": ["Iris."]}], "size": 80}})
        ov.append({"type": "kinetic", "seg": "S06b", "at": 0, "until": 1.9, "props": {"lines": [{"text": "La misma llamada…"}, {"text": "ahora con Iris.", "accent": ["Iris."]}], "size": 80}})
    segs += prob
    segs += twist
    segs += sol
    has_url = kind in ("B", "R")
    cta_voice = kind == "R"
    if has_url and not cta_voice:
        segs.append({"id": "S10", "kind": "card", "duration": 3.6, "tone": "white"})
        ov.append({"type": "ctaText", "seg": "S10", "at": 0.05, "until": 3.6, "props": {"lines": [{"text": "Prueba Iris gratis"}, {"text": "durante 30 días.", "accent": ["30", "días."]}], "size": 76, "y": 380 if land else 600}})
        ov.append({"type": "url", "seg": "S10", "at": 0, "until": 3.6, "props": {"text": "www.irisapp.pe", "typeFrom": 24, "typeTo": 72, "enterAt": 80, "y": 640 if land else 1000}})
    elif cta_voice:
        # CTA hablado por Jaritza: pregunta en pantalla y la barra teclea mientras dice «www.irisapp.pe»
        segs.append({"id": "S10", "kind": "card", "duration": 7.2, "tone": "white"})
        ov.append({"type": "ctaText", "seg": "S10", "at": 0.05, "until": 3.0, "props": {"lines": [{"text": "¿Quieres comprobarlo"}, {"text": "con tus propios"}, {"text": "expedientes?", "accent": ["expedientes?"]}], "size": 76}})
        ov.append({"type": "ctaText", "seg": "S10", "at": 3.0, "until": 7.2, "props": {"lines": [{"text": "Activa la prueba", "accent": ["prueba"]}, {"text": "gratis en", "accent": ["gratis"]}], "size": 76, "y": 380 if land else 600}})
        ov.append({"type": "url", "seg": "S10", "at": 3.0, "until": 7.2, "props": {"text": "www.irisapp.pe", "typeFrom": 32, "typeTo": 107, "enterAt": 112, "y": 640 if land else 1000}})
    # tiempos de salida
    starts, t = {}, 0.0
    for s in segs:
        starts[s["id"]] = round(t, 3)
        t += dur(s)
    total = t
    # etiquetas (diseño distinto al subtítulo)
    ov.append({"type": "label", "seg": "S03", "at": 0.15, "until": 2.5, "props": {"kicker": "CEJ", "text": "«No se puede acceder a esta página»"}})
    if kind == "R":
        ov.append({"type": "label", "at": starts["S01"] + 0.1, "until": starts["S06"], "props": {"kicker": "Sin Iris", "text": "La búsqueda tradicional"}})
        ov.append({"type": "label", "at": starts["S07"] + 0.1, "until": starts["S09"], "props": {"kicker": "Con Iris", "text": "El contexto del expediente, listo para revisar"}})
        vo.append({"file": "voice/vo2-eso-no-pasaria.wav", "at": starts["S06"] + 0.1, "gain": 1.0})
    else:
        ov.append({"type": "label", "seg": "S08", "at": 0.2, "until": 4.4, "props": {"kicker": "Con Iris", "text": "El contexto del expediente, listo para revisar"}})
    # la etiqueta de S03 se corta antes de que empiece «Sin Iris»: no se apilan en el mismo plano
    if kind == "R":
        ov = [o for o in ov if not (o["type"] == "label" and o.get("seg") == "S03")]
    # subtítulos: silenciados en tarjetas (el texto ya está en pantalla)
    for s in segs:
        if s["kind"] == "card":
            mute.append([starts[s["id"]], round(starts[s["id"]] + s["duration"], 3)])
    # sonido
    for s in segs:
        if s["kind"] == "card" and s["id"] != "S00":
            sfx.append({"t": starts[s["id"]], "name": "whoosh", "gain": 0.45})
    sfx.append({"t": starts["S03"], "name": "hit", "gain": 0.4})
    if has_url and not cta_voice:
        b = starts["S10"]
        sfx += [{"t": round(b + (24 + i * 48 / 13) / FPS, 3), "name": "tick", "gain": 0.3} for i in range(14)]
        sfx.append({"t": round(b + 80 / FPS, 3), "name": "click", "gain": 0.6})
    elif cta_voice:
        b = starts["S10"] + 3.0
        sfx += [{"t": round(b + (32 + i * 75 / 13) / FPS, 3), "name": "tick", "gain": 0.2} for i in range(14)]
        sfx.append({"t": round(b + 112 / FPS, 3), "name": "click", "gain": 0.5})
        vo.append({"file": "voice/cta-prueba-gratis.wav", "at": starts["S10"], "gain": 0.75})
    sfx.append({"t": round(total, 3), "name": "swell", "gain": 0.5})
    # palabras de la locución: solo para bajar la música debajo (los subtítulos están silenciados en tarjetas)
    for v in vo:
        ws = VO1_WORDS if "vo1" in v["file"] else CTA_WORDS if "cta" in v["file"] else VO2_WORDS
        v["words"] = [{"text": " " + t, "startMs": round(a * 1000), "endMs": round(b * 1000)} for t, a, b in ws]
    # Sin locución (Jaritza la graba aparte): se conservan los tiempos de las tarjetas para su voz en off
    vo = []
    plan = {
        "slug": "", "format": fmt, "fps": FPS, "sources": sources, "segments": segs, "overlays": ov,
        "subtitles": {"enabled": True, "mute": mute},
        "voiceover": vo, "music": {"file": "musica-fondo.mp3", "level": 0.13, "ducked": 0.045},
        "sfx": sfx, "grade": GRADE, "endCard": END,
    }
    return plan, total + END["duration"]


os.makedirs("public/plans", exist_ok=True)
for kind, name in (("A", "a"), ("B", "b"), ("R", "reel")):
    for fmt, fname in (("reel", "vertical"), ("landscape", "horizontal")):
        p, d = build(kind, fmt)
        slug = f"trial3-{name}-{fname}"
        p["slug"] = slug
        json.dump(p, open(f"public/plans/{slug}.json", "w"), ensure_ascii=False, indent=1)
        print(f"{slug}: {d:.1f} s")
