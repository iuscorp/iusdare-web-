#!/usr/bin/env node
/**
 * Render con el COLOR ORIGINAL de la cámara (HDR HLG del iPhone) y cortes suaves.
 *
 * El render normal pasa el footage por el navegador (SDR 8 bits) y el color cambia. Aquí:
 *   1. el footage se corta y reencuadra directamente del ARCHIVO ORIGINAL (HLG 10 bits) con FFmpeg,
 *      replicando el encuadre/zoom de cada plano del EDL;
 *   2. entre planos se hace un fundido corto (dissolve) en lugar de un salto seco — salvo en los
 *      golpes de zoom (`move: crash`), que siguen siendo cortes secos a propósito;
 *   3. Remotion renderiza SÓLO gráficos + subtítulos con canal alfa;
 *   4. se componen en HLG (los blancos de los gráficos a 203 nits = blanco de referencia HDR) y el
 *      audio limpio sale del preview normal.
 *
 * npm run render:hdr -- <slug>   (requiere antes `npm run render -- <slug> --preview` para el audio)
 * → previews/<slug>/<slug>-hdr.mp4
 */
import fs from 'node:fs';
import path from 'node:path';
import {run} from './lib/ff.mjs';
import {STUDIO_ROOT, parseArgs, projectPaths, readJson} from './lib/paths.mjs';
import {cleanupBundle, renderOverlayAlpha} from './lib/stills.mjs';

const args = parseArgs();
const slug = args._[0];
const P = projectPaths(slug);
const meta = readJson(P.meta);
const edl = readJson(P.edl);
const raw = path.join(STUDIO_ROOT, meta.raw);
const fps = edl.source.fps;
// blanco de los gráficos en nits: el blanco de referencia HDR es 203, pero una pared iluminada del iPhone
// queda más arriba y los textos se verían grises; 400 los iguala al fondo más claro
const WHITE = Number(args.white ?? 400);
const DISSOLVE = Number(args.dissolve ?? 6); // fotogramas de fundido en cada corte (0 = cortes secos)
const FRAMING = {base: {scale: 1, x: 0, y: 0}, subtleIn: {scale: 1.08, x: 0, y: -0.02}, subtleOut: {scale: 1, x: 0, y: 0}, punchIn: {scale: 1.16, x: 0, y: -0.04}, crash: {scale: 1.42, x: 0, y: -0.1}};

const st = JSON.parse(run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=color_transfer', '-of', 'json', raw]).stdout).streams[0];
const trc = st.color_transfer ?? 'bt709';
const hdr = /arib-std-b67|smpte2084/.test(trc);
const preview = path.join(P.previewsDir, `${slug}-preview.mp4`);
if (!fs.existsSync(preview)) throw new Error(`Falta ${preview}: renderiza antes el preview normal (se usa su audio limpio).`);

const tmp = path.join(P.previewsDir, '.hdr');
fs.rmSync(tmp, {recursive: true, force: true});
fs.mkdirSync(tmp, {recursive: true});
const out = path.join(P.previewsDir, `${slug}-hdr.mp4`);
fs.rmSync(out, {force: true});

// ── 1. planos del original con encuadre + asas para el fundido
const segs = edl.segments;
const N = segs.map((s) => Math.max(1, Math.round(s.out * fps) - Math.round(s.in * fps)));
const hard = (i) => segs[i + 1]?.move === 'crash' || DISSOLVE === 0; // golpe de zoom: corte seco
const h = Math.floor(DISSOLVE / 2);
const clips = [];
console.log(`→ ${segs.length} planos desde el original (${hdr ? 'HDR ' + trc + ', color de cámara' : 'SDR'}), fundidos de ${DISSOLVE} fotogramas…`);
segs.forEach((s, i) => {
  const pre = i > 0 && !hard(i - 1) ? h : 0;
  const post = i < segs.length - 1 && !hard(i) ? DISSOLVE - h : 0;
  const f0 = Math.round(s.in * fps) - pre;
  const len = N[i] + pre + post;
  const T = typeof s.framing === 'string' ? FRAMING[s.framing] ?? FRAMING.base : {scale: s.framing.scale, x: s.framing.x ?? 0, y: s.framing.y ?? 0};
  const D = (N[i] / fps).toFixed(4);
  const tt = `max(0,(on-${pre})/${fps})`;
  const ease = `(1-pow(1-min(1,${tt}/0.27),3))`;
  let Z = `${T.scale}`;
  let X = `${T.x}`;
  let Y = `${T.y}`;
  if (s.move === 'slowPush') Z = `${T.scale}*(1+0.04*if(lt(min(1,${tt}/${D}),0.5),2*pow(min(1,${tt}/${D}),2),1-pow(-2*min(1,${tt}/${D})+2,2)/2))`;
  if (s.move === 'crash') {
    Z = `(1+(${T.scale}-1)*${ease})`;
    X = `${T.x}*${ease}`;
    Y = `${T.y}*${ease}`;
  }
  if (s.move === 'settle') Z = `${T.scale}*(1.06-0.06*(1-pow(1-min(1,${tt}/0.33),3)))`;
  if (s.move === 'snap') Z = `${T.scale}*(1.08-0.08*min(1,${tt}/0.17))*(1+0.03*min(1,${tt}/${D}))`;
  // transform CSS del editor: translate(x,y) + scale con origen en (50 %, 32 %) → ventana visible del original
  const zx = `max(0,min(iw-iw/zoom,iw*(0.5-(0.5+${X})/zoom)))`;
  const zy = `max(0,min(ih-ih/zoom,ih*(0.32-(0.32+${Y})/zoom)))`;
  const vf = `fps=${fps},zoompan=z='${Z}':x='${zx}':y='${zy}':d=1:s=1080x1920:fps=${fps},format=yuv422p10le`;
  const file = path.join(tmp, `c${String(i).padStart(3, '0')}.mov`);
  run('ffmpeg', ['-v', 'error', '-y', '-ss', (f0 / fps).toFixed(4), '-i', raw, '-frames:v', String(len), '-an', '-vf', vf, '-c:v', 'prores_ks', '-profile:v', '3', file]);
  clips.push({file, len, pre, post});
});

// ── 2. unión con fundidos (la duración total queda igual a la del EDL: los fundidos usan las asas)
console.log('→ Uniendo planos con fundidos…');
const inputs = clips.flatMap((c) => ['-i', c.file]);
// misma base de tiempo en todas las entradas (xfade y concat la exigen)
const parts = clips.map((_, i) => `[${i}:v]settb=AVTB,setpts=PTS-STARTPTS,fps=${fps}[n${i}]`);
let label = '[n0]';
let acc = clips[0].len;
for (let i = 1; i < clips.length; i++) {
  const ov = clips[i - 1].post + clips[i].pre;
  const next = `[x${i}]`;
  if (ov > 0) {
    parts.push(`${label}[n${i}]xfade=transition=fade:duration=${(ov / fps).toFixed(4)}:offset=${((acc - ov) / fps).toFixed(4)}${next}`);
    acc += clips[i].len - ov;
  } else {
    parts.push(`${label}[n${i}]concat=n=2:v=1:a=0,settb=AVTB,fps=${fps}${next}`);
    acc += clips[i].len;
  }
  label = next;
}
const base = path.join(tmp, 'base.mov');
run('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', parts.join(';'), '-map', label, '-c:v', 'prores_ks', '-profile:v', '3', base]);

// ── 3. gráficos + subtítulos con alfa
console.log('→ Renderizando gráficos y subtítulos (alfa)…');
const ovl = path.join(tmp, 'overlay.mov');
let last = -1;
await renderOverlayAlpha(edl, ovl, {
  onProgress: (p) => {
    const pct = Math.floor(p * 10) * 10;
    if (pct !== last) {
      last = pct;
      process.stdout.write(`  ${pct}%\n`);
    }
  },
});
cleanupBundle();

// ── 4. composición en el espacio del original + audio limpio del preview
console.log('→ Componiendo y codificando…');
const ovlConv = hdr
  ? `zscale=rangein=tv:matrixin=709:transferin=iec61966-2-1:primariesin=709:range=tv:matrix=2020_ncl:transfer=${trc}:primaries=2020:npl=${WHITE}`
  : 'zscale=rangein=tv:matrixin=709:range=tv:matrix=709';
// zscale descarta el canal alfa: se separa, se convierte el color y se vuelve a unir
const fc = `[0:v]format=yuv444p10le[b];[1:v]format=yuva444p10le,split[oc][oa];[oa]alphaextract[a];[oc]${ovlConv},format=yuv444p10le[c];[c][a]alphamerge[o];[b][o]overlay=format=yuv444p10:shortest=1,format=yuv420p10le[v]`;
const enc = hdr
  ? ['-c:v', 'libx265', '-preset', 'medium', '-crf', '16', '-tag:v', 'hvc1', '-x265-params', `colorprim=bt2020:transfer=${trc}:colormatrix=bt2020nc:range=limited`, '-color_primaries', 'bt2020', '-color_trc', trc, '-colorspace', 'bt2020nc', '-color_range', 'tv']
  : ['-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p'];
run('ffmpeg', ['-v', 'error', '-y', '-i', base, '-i', ovl, '-i', preview, '-filter_complex', fc, '-map', '[v]', '-map', '2:a:0', ...enc, '-c:a', 'copy', '-shortest', '-movflags', '+faststart', out]);
if (!args.keep) fs.rmSync(tmp, {recursive: true, force: true});
console.log(`✓ ${out}`);
