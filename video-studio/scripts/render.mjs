#!/usr/bin/env node
/**
 * PASO 6 — RENDER
 * npm run render -- <slug> --preview     versión de revisión (1080x1920, CRF 17) → previews/<slug>/
 * npm run render -- <slug>               versión final (requiere aprobación registrada) → exports/<slug>/
 * La versión final pasa por normalización de loudness (-14 LUFS, -1 dBTP) y QC automático.
 */
import fs from 'node:fs';
import path from 'node:path';
import {edlSchemaCheck} from './lib/validate.mjs';
import {emojisInEdl, ensureStickers} from './lib/assets.mjs';
import {ensurePersonMatte} from './lib/matte.mjs';
import {run} from './lib/ff.mjs';
import {parseArgs, projectPaths, readJson, writeJson} from './lib/paths.mjs';
import {cleanupBundle, renderVideo} from './lib/stills.mjs';

const args = parseArgs();
const slug = args._[0];
const P = projectPaths(slug);
const meta = readJson(P.meta);
const edl = readJson(P.edl);
// nunca dejar un video anterior en su lugar: se borra ANTES de validar, así si algo falla no queda nada que enviar por error
{
  const pv = Boolean(args.preview);
  const dir = pv ? P.previewsDir : P.exportsDir;
  fs.rmSync(path.join(dir, `${slug}${pv ? '-preview' : ''}.mp4`), {force: true});
}
if (ensurePersonMatte(slug, edl)) writeJson(P.edl, edl);
edlSchemaCheck(edl);
const missing = ensureStickers(emojisInEdl(edl));
if (missing.length) throw new Error(`Faltan assets de emoji: ${missing.join(' ')}`);

const preview = Boolean(args.preview);
if (!preview && !meta.approval?.approved) {
  console.error('✋ La edición definitiva requiere aprobación del canvas. Registra la aprobación con:\n   npm run approve -- ' + slug + ' "nota del director"');
  process.exit(2);
}

const outDir = preview ? P.previewsDir : P.exportsDir;
const raw = path.join(outDir, `${slug}${preview ? '-preview' : ''}.raw.mp4`);
const final = path.join(outDir, `${slug}${preview ? '-preview' : ''}.mp4`);
let last = -1;
console.log(`→ Renderizando ${preview ? 'PREVIEW' : 'FINAL'}…`);
await renderVideo(edl, raw, {
  // la revisión también va a resolución completa: se juzga la calidad real
  scale: 1,
  crf: preview ? 17 : 14,
  imageFormat: preview ? 'jpeg' : 'png',
  x264Preset: preview ? 'medium' : 'slow',
  onProgress: (p) => {
    const pct = Math.floor(p * 10) * 10;
    if (pct !== last) {
      last = pct;
      process.stdout.write(`  ${pct}%\n`);
    }
  },
});

cleanupBundle();
// limpieza de voz opcional (project.json → editing.audio.denoise): quita ruido de fondo y retumbe
// sin tocar la voz: paso alto, reducción espectral con seguimiento del ruido, compresión suave y brillo
const dn = meta.editing?.audio?.denoise;
const pre = dn
  ? [`highpass=f=${dn.highpass ?? 80}`, `afftdn=nr=${dn.nr ?? 14}:nf=${dn.nf ?? -42}:tn=1`, 'acompressor=threshold=-22dB:ratio=2.5:attack=8:release=120', 'equalizer=f=3200:t=q:w=1.2:g=2'].join(',')
  : '';
console.log(`→ ${dn ? 'Limpiando voz (ruido de fondo) y n' : 'N'}ormalizando loudness (−14 LUFS / −1 dBTP)…`);
// efectos de voz por tramo (edl.voiceFx): voz aguda / grave (rubberband, sin cambiar el tempo) y eco
const vfx = (edl.voiceFx ?? []).filter((v) => v.end > v.start).sort((a, b) => a.start - b.start);
let src = raw;
if (vfx.length) {
  console.log(`→ Efectos de voz: ${vfx.map((v) => `${v.start.toFixed(2)}–${v.end.toFixed(2)} s ${v.semitones > 0 ? '+' : ''}${v.semitones} st${v.echo ? ' + eco' : ''}`).join(', ')}`);
  const cuts = [0];
  for (const v of vfx) cuts.push(v.start, v.end);
  const parts = [];
  const chains = [];
  for (let i = 0; i < cuts.length; i++) {
    const a = cuts[i];
    const b = cuts[i + 1];
    const fx = i % 2 === 1 ? vfx[(i - 1) / 2] : null;
    const trim = b === undefined ? `atrim=start=${a}` : `atrim=start=${a}:end=${b}`;
    let ch = `[s${i}]${trim},asetpts=PTS-STARTPTS,aresample=48000`;
    if (fx) {
      // cambio de tono sin latencia (asetrate + atempo, estilo «voz aguda/grave» de CapCut) y duración exacta
      // del tramo (apad + atrim): así el audio no se desplaza respecto del video ni de los subtítulos
      const k = Math.pow(2, (fx.semitones ?? 0) / 12);
      if (fx.semitones) ch += `,asetrate=48000*${k.toFixed(5)},aresample=48000,atempo=${(1 / k).toFixed(5)}`;
      if (fx.echo) ch += `,aecho=0.8:0.7:${Math.round(60 + fx.echo * 60)}|${Math.round(120 + fx.echo * 120)}:${(0.25 * fx.echo).toFixed(2)}|${(0.15 * fx.echo).toFixed(2)}`;
      ch += `,apad,atrim=duration=${(b - a).toFixed(4)}`;
    }
    chains.push(`${ch}[p${i}]`);
    parts.push(`[p${i}]`);
  }
  const fc = `[0:a]asplit=${cuts.length}${cuts.map((_, i) => `[s${i}]`).join('')};${chains.join(';')};${parts.join('')}concat=n=${cuts.length}:v=0:a=1[a]`;
  src = raw.replace(/\.raw\.mp4$/, '.vfx.mp4');
  run('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-filter_complex', fc, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'pcm_s16le', '-f', 'mov', src]);
}
const pass1 = run('ffmpeg', ['-hide_banner', '-i', src, '-af', `${pre ? pre + ',' : ''}loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json`, '-f', 'null', '-']).stderr;
const m = JSON.parse(pass1.slice(pass1.lastIndexOf('{'), pass1.lastIndexOf('}') + 1));
const ln = `loudnorm=I=-14:TP=-1.5:LRA=9:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
run('ffmpeg', ['-v', 'error', '-y', '-i', src, '-af', pre ? `${pre},${ln}` : ln, '-ar', '48000', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', final]);
fs.rmSync(raw);
if (src !== raw) fs.rmSync(src, {force: true});

meta.status = preview ? 'preview-renderizado' : 'exportado';
meta.lastRender = {file: path.relative(path.dirname(P.dir), final), at: new Date().toISOString(), preview};
writeJson(P.meta, meta);
console.log(`✓ ${final}`);
console.log(`→ Control de calidad…`);
run(process.execPath, [path.join(path.dirname(new URL(import.meta.url).pathname), 'qc.mjs'), slug, '--file', final], {stdio: 'inherit'});
