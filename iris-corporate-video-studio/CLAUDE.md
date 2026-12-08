# Iris Corporate Video Studio — instrucciones para Claude

Estudio de edición de video de **Iris Notificaciones** (Remotion 4 + React + TypeScript + FFmpeg).
Reconstruido el 08.12.2026 tras perder el entorno local: **todo el código vive en git y se sube a GitHub**
(decisión del usuario); los MP4 se entregan siempre en la conversación.

## Flujo
1. Material: `footage/raw/` (no versionado). Descarga de OneDrive con enlaces públicos (token anónimo Badger,
   ver `scripts/` y el historial del proyecto).
2. `python3 scripts/prep.py` → mezzanines en `public/media/` (tramo usado, 1620 px lado corto, voz limpia con
   noisereduce + EQ + compresión + puerta). Desfases en `public/media/offsets.json`.
3. `python3 scripts/make_plans.py` → planes en `public/plans/<slug>.json` (única fuente de verdad del montaje).
4. Revisión: `npx remotion still src/index.ts Edit out.png --frame=N --props='{"plan":"plans/<slug>.json"}' --scale=0.25`.
5. `bash scripts/render.sh <slug>` → `exports/<slug>.mp4` (−14 LUFS, H.264 High 20 Mb/s).
6. `python3 scripts/qc.py exports/<slug>.mp4` (9 controles) + revisión visual de fotogramas clave.

## Reglas de marca y de Jaritza (dirección creativa)
- Azul `#007BEE` solo como acento en títulos; **subtítulos siempre blancos, sin palabras en color**.
- **Etiquetas ≠ subtítulos**: etiqueta = pastilla blanca, texto oscuro, barra azul, arriba-izquierda (componente `Label`);
  subtítulo = texto blanco sobre placa oscura, abajo-centro (`Subtitles`).
- **Primer cuadro en fondo blanco** con el gancho (tarjeta `hook`).
- **CTA completo** en el cierre: logo + «Entérate. Entiende. Actúa a tiempo.» + «Prueba Iris gratis durante 30 días» + irisapp.pe.
- Tratamiento de color sobrio con **tono más oscuro** (brillo 0,93, contraste 1,12, viñeta suave).
- Decir **CEJ**, no «página judicial». Inter en todo. Logo oficial: `public/brand/logo-negro.png`.
- Audio: no se puede escuchar; verificar con mediciones (LUFS, ruido percentil 10, voz percentil 90) y decirlo al entregar.

## Entorno
- Navegador: `remotion.config.ts` usa el Chromium local de `/opt/pw-browsers` (no descargar Chrome).
- Remotion 4.0.290: `OffthreadVideo` usa `startFrom` (no `trimBefore`).
- `pkill -f "remotion render"` puede matar la shell: matar por PID.
