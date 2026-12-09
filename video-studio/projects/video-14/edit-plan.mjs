#!/usr/bin/env node
/**
 * Plan editorial de video-14 (¿Sigue siendo flagrancia si ya no estaba robando?).
 * Se aplica sobre el EDL borrador: node projects/video-14/edit-plan.mjs
 *
 * Mismo estilo que los anteriores: silencios cortados, emojis nuevos a 160 px, textos de
 * retención y apoyo al hook, tarjetas de norma, lista que sale ítem por ítem, subtítulos con
 * seguimiento facial del mismo tamaño (formato Reels), todo en la zona segura, voz limpia, sin SFX.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const slug = path.basename(dir);
const f = path.join(dir, 'edl.json');
const e = JSON.parse(fs.readFileSync(f, 'utf8'));
const PUB = path.join(dir, '..', '..', 'public');
const credits = fs.existsSync(path.join(dir, 'photo-credits.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'photo-credits.json'), 'utf8')) : {};
const norm = (w) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ]/g, '');
const at = (word, after = 0) => {
  const c = e.captions.find((x) => norm(x.text) === norm(word) && x.start >= after);
  if (!c) throw new Error(`palabra no encontrada: ${word} (después de ${after})`);
  return c;
};
const r = (x) => Math.round(x * 1000) / 1000;
const overlays = [];
const sfx = [];
const add = (o, note) => overlays.push({...o, start: r(o.start), end: r(o.end), note});
const fx = (name, t, volumeDb = -16) => sfx.push({name, at: r(Math.max(0, t)), volumeDb});
const sticker = (emoji, t, dur, x, y = 0.62, note = '') => {
  add({type: 'sticker', emoji, size: 175, x, y, start: t, end: t + dur}, note);
  fx('pop', t, -17);
};
const photo = (name, t, dur, {x = 0.5, y = 0.64, w = 500, h = 380, rotate = -3, label, emoji, note, cw}) => {
  const dirRel = `footage/${path.basename(dir)}/photos`;
  const png = `${dirRel}/${name}.png`;
  const jpg = `${dirRel}/${name}.jpg`;
  if (fs.existsSync(path.join(PUB, png))) {
    // foto SIN FONDO (scripts/cutout.py): estilo sticker
    add({type: 'cutout', image: png, x, y, w: cw ?? 430, rotate, label, credit: credits[name]?.credit, start: t, end: t + dur}, note);
    fx('pop', t - 0.02, -10);
    fx('whoosh', t - 0.08, -15);
  } else if (fs.existsSync(path.join(PUB, jpg))) {
    add({type: 'photoCard', image: jpg, x, y, w, h, rotate, label, credit: credits[name]?.credit, start: t, end: t + dur}, note);
    fx('shutter', t - 0.02, -9);
    fx('whoosh', t - 0.08, -15);
  } else if (emoji) sticker(emoji, t, dur, x, 0.62, `${note} (sin foto: emoji)`);
};

// ── HOOK para bajar la omisión (pedido: omisión ≤ 49 %): lo que decide si se queda son los 1–3 primeros s.
//    1) frame 0 con movimiento y la pregunta escrita arriba (bucle abierto: promete la respuesta);
//    2) la historia se ACTÚA con emojis mientras ella la cuenta (persecución 😈📱 → 🚓 → ¡ATRAPADO!);
//    3) primera palabra en el frame 0, encuadre ya cerrado y empujando; subtítulos desde el inicio;
//    4) la respuesta llega rápido («Sí») con sello + destello (recompensa a los ~6 s).
function S(w, after = 0) {
  return at(w, after).start;
}
const dropCap = (c) => {
  const i = e.captions.indexOf(c);
  if (i > 0) e.captions[i - 1].end = c.end;
  e.captions.splice(i, 1);
};
{
  const fix = {roba: 'robó', atrapan: 'atrapa', flanancia: 'flagrancia', pierna: 'tienda'};
  for (const c of e.captions) if (fix[norm(c.text)]) c.text = fix[norm(c.text)];
  at('5').text = 'cinco';
  const lv = at('llevando');
  lv.text = 'llevándote';
  dropCap(at('te', lv.start + 0.01));
  // «y» duplicado al final de la toma de «corre cinco cuadras»
  const ys = e.captions.filter((c) => norm(c.text) === 'y' && c.start < S('atrapa') + 0.01);
  if (ys.length > 1) dropCap(ys[1]);
}
for (const c of e.captions) c.emphasis = false;

const until = (w, after = 0) => S(w, after) - 0.03;
const st = (emoji, t, end, x, note) => sticker(emoji, t, end - t, x, 0.6, note);
const si = at('Si', S('robando'));

// ── 1. HOOK: título-pregunta arriba + persecución animada
add({type: 'hookTitle', top: '¿Sigue siendo', main: 'FLAGRANCIA?', y: 0.15, start: 0, end: si.start - 0.03}, 'pregunta escrita desde el frame 0');
add(
  {type: 'chaseScene', x: 0.47, y: 0.7, times: {steal: r(S('robo') - 0.05), run: r(S('Corre')), catchAt: r(S('atrapa')), blocks: 5}, start: 0, end: si.start - 0.03},
  'persecución: robo → 5 cuadras → patrulla → ¡atrapado!',
);
add({type: 'verdictStamp', text: '¡SÍ!', tone: 'ok', x: 0.47, y: 0.6, start: si.start, end: until('De')}, 'respuesta rápida (recompensa)');

// ── 2. BASE
add({type: 'lawCard', title: 'Flagrancia', subtitle: 'Art. 259 · Código Procesal Penal', color: 'yellow', x: 0.47, y: 0.66, start: S('De'), end: until('Primero')}, 'normativa (verificar)');
add({type: 'selectionLabel', text: '1 · Flagrancia propiamente dicha', cursor: true, x: 0.47, y: 0.66, start: S('Primero') - 0.05, end: until('es', S('dicha'))}, 'tipo 1');
st('⚡', S('es', S('dicha')), until('Por'), 0.64, 'te sorprenden en el mismo momento');
st('🚓', S('Por'), until('llevandote'), 0.32, 'un policía te sorprende');
st('🏬', S('llevandote'), e.captions[e.captions.length - 1].end, 0.64, 'llevándote productos sin pagar de una tienda');

// ── Encuadres: arranca ya cerrado y empujando (movimiento en el frame 0); crash en «Sí»
const hits = [si.start];
const looks = ['subtleIn', 'base', 'subtleIn', 'punchIn'];
let look = 0;
let sinceChange = 0;
let outT = 0;
for (const s of e.segments) {
  const t = outT;
  outT += s.out - s.in;
  if (hits.some((x) => x >= t - 0.05 && x < outT)) {
    s.framing = 'punchIn';
    s.move = 'crash';
    sinceChange = 0;
    continue;
  }
  if (sinceChange >= 5) {
    look = (look + 1) % looks.length;
    sinceChange = 0;
  }
  s.framing = looks[look];
  s.move = 'slowPush';
  sinceChange += s.out - s.in;
}
e.segments[0].framing = 'subtleIn';
e.segments[0].move = 'slowPush';

overlays.sort((a, b) => a.start - b.start);
overlays.push({type: 'flash', opacity: 0.6, start: r(S('atrapa') - 0.02), end: r(S('atrapa') + 0.14), note: '¡atrapado!'});
overlays.push({type: 'flash', opacity: 0.6, start: r(si.start - 0.02), end: r(si.start + 0.16), note: 'respuesta'});
overlays.sort((a, b) => a.start - b.start);
e.overlays = overlays;
e.sfx = []; // sin SFX: el equipo los pone en su edición
e.colorPreset = 'none';
fs.writeFileSync(f, JSON.stringify(e, null, 2));
console.log(`✓ plan aplicado: ${overlays.length} recursos`);
const bad = overlays.filter((o) => o.end <= o.start);
if (bad.length) console.log('  ⚠️ recursos con tiempos inválidos:', bad.map((o) => o.note).join(', '));
