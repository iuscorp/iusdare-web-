#!/usr/bin/env node
/**
 * Corte simple, SIN edición: sólo se quitan los silencios (y las tomas fuera de cámara ya excluidas en
 * selects.json). Sin gráficos, sin subtítulos, sin zoom, sin tratamiento de audio ni de color:
 * los tramos salen del ARCHIVO ORIGINAL, así que el color es exactamente el de la cámara
 * (si el original es HDR/HLG del iPhone, la salida también: HEVC 10 bits HLG).
 *
 * npm run plain-cut -- <slug>   → previews/<slug>/<slug>-sin-silencios.mp4
 * Usa analysis/cleanup.json (los tramos que deja `npm run analyze`).
 */
import fs from 'node:fs';
import path from 'node:path';
import {run} from './lib/ff.mjs';
import {STUDIO_ROOT, parseArgs, projectPaths, readJson} from './lib/paths.mjs';

const args = parseArgs();
const slug = args._[0];
const P = projectPaths(slug);
const meta = readJson(P.meta);
const raw = path.join(STUDIO_ROOT, meta.raw);
const ranges = readJson(path.join(P.analysisDir, 'cleanup.json')).ranges.filter((r) => r.out - r.in > 0.05);
const pr = run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=color_transfer,color_primaries,color_space,r_frame_rate', '-of', 'json', raw]).stdout;
const st = JSON.parse(pr).streams[0];
const hdr = /arib-std-b67|smpte2084/.test(st.color_transfer ?? '');
const [fn, fd] = (st.r_frame_rate ?? '30/1').split('/').map(Number);
const fps = Math.round(fn / fd) || 30;

const tmp = path.join(P.previewsDir, '.cortes');
fs.rmSync(tmp, {recursive: true, force: true});
fs.mkdirSync(tmp, {recursive: true});
const out = path.join(P.previewsDir, `${slug}-sin-silencios.mp4`);
fs.rmSync(out, {force: true});

console.log(`→ ${ranges.length} tramos del original (${hdr ? 'HDR ' + st.color_transfer + ', se conserva' : 'SDR'})…`);
const list = [];
ranges.forEach((r, i) => {
  // tramos alineados a fotogramas; fundido de audio de 12 ms en cada borde para que el corte no haga clic
  const a = Math.round(r.in * fps) / fps;
  const b = Math.round(r.out * fps) / fps;
  const d = b - a;
  const f = path.join(tmp, `p${String(i).padStart(3, '0')}.mov`);
  const vf = `scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,fps=${fps},format=yuv422p10le`;
  const af = `afade=t=in:d=0.012,afade=t=out:st=${Math.max(0, d - 0.012).toFixed(3)}:d=0.012`;
  run('ffmpeg', ['-v', 'error', '-y', '-ss', a.toFixed(3), '-i', raw, '-t', d.toFixed(3), '-map', '0:v:0', '-map', '0:a:0', '-vf', vf, '-af', af, '-c:v', 'prores_ks', '-profile:v', '3', '-c:a', 'pcm_s16le', '-ar', '48000', f]);
  list.push(`file '${f}'`);
});
fs.writeFileSync(path.join(tmp, 'list.txt'), list.join('\n'));
const tags = hdr
  ? ['-c:v', 'libx265', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p10le', '-tag:v', 'hvc1', '-x265-params', `colorprim=bt2020:transfer=${st.color_transfer}:colormatrix=bt2020nc:range=limited`, '-color_primaries', 'bt2020', '-color_trc', st.color_transfer, '-colorspace', 'bt2020nc', '-color_range', 'tv']
  : ['-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709'];
console.log('→ Uniendo tramos…');
run('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'), ...tags, '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', out]);
fs.rmSync(tmp, {recursive: true, force: true});
console.log(`✓ ${out}`);
