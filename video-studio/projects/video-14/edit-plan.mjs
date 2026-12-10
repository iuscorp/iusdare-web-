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

// ── HOOK para bajar la omisión: pregunta escrita desde el frame 0 + persecución con emojis + respuesta rápida.
//    Todo dentro de la zona segura de IG Reels (arriba 11,5 %, abajo 22 %, derecha 12 %).
function S(w, after = 0) {
  return at(w, after).start;
}
const dropCap = (c) => {
  const i = e.captions.indexOf(c);
  if (i > 0) e.captions[i - 1].end = c.end;
  e.captions.splice(i, 1);
};
{
  const fix = {tv: 'te ve', captura: 'capturan', puede: '¿Pueden', encuentro: 'encuentran'};
  for (const c of e.captions) if (fix[norm(c.text)]) c.text = fix[norm(c.text)];
  at('5').text = 'cinco';
  at('atrapan').text = 'atrapa';
  const ep = at('esplagrances');
  ep.text = 'Es flagrancia';
  at('y', ep.start).text = 'si';
  dropCap(at('un', S('encuentran')));
  at('bien', S('utilizadas')).text = 'Si bien';
  at('Si', S('supuestos')).text = 'Sí';
  const ig = at('Igual');
  ig.text = 'Y';
  at('de', ig.start).text = 'guarda';
}
for (const c of e.captions) c.emphasis = false;

const until = (w, after = 0) => S(w, after) - 0.03;
const st = (emoji, t, end, x, note) => sticker(emoji, t, end - t, x, 0.6, note);
// «Sí» = la palabra justo antes de «y hay tres momentos» (la transcripción a veces la oye «Fi»)
const si = e.captions[e.captions.indexOf(at('hay')) - (norm(e.captions[e.captions.indexOf(at('hay')) - 1].text) === 'y' ? 2 : 1)];
si.text = 'Sí';
const cta = at('Sigue', S('detencion'));

// ── 1. HOOK
add({type: 'hookTitle', top: '¿Sigue siendo', main: 'FLAGRANCIA', bottom: 'si ya no estaba cometiendo\nel delito?', y: 0.215, start: 0, end: si.start - 0.03}, 'pregunta escrita desde el frame 0');
add(
  {type: 'chaseScene', x: 0.47, y: 0.62, times: {steal: r(S('robo') - 0.05), run: r(S('Corre')), catchAt: r(S('atrapa')), blocks: 5}, start: 0, end: si.start - 0.03},
  'persecución: robo → 5 cuadras → patrulla → ¡atrapado!',
);
add({type: 'verdictStamp', text: '¡SÍ!', tone: 'ok', x: 0.47, y: 0.6, start: si.start, end: r(S('tres', si.start) - 0.03)}, 'respuesta rápida (recompensa)');
add({type: 'textBadge', text: '3 momentos', x: 0.47, y: 0.64, start: S('tres', si.start), end: until('Primero')}, 'promesa');

// ── 2. MOMENTO 1
const m1 = at('Primero');
add({type: 'selectionLabel', text: '1 · Te sorprenden en el momento', cursor: true, x: 0.47, y: 0.66, start: m1.start - 0.05, end: until('Por', m1.start)}, 'momento 1');
st('🚓', S('policia'), until('sacando'), 0.32, 'un policía');
st('🏬', S('sacando'), until('Segundo'), 0.64, 'productos sin pagar de una tienda');

// ── 3. MOMENTO 2
const m2 = at('Segundo');
add({type: 'selectionLabel', text: '2 · Huyes y te capturan', cursor: true, x: 0.47, y: 0.66, start: m2.start - 0.05, end: until('¿Pueden')}, 'momento 2');
const pq = S('¿Pueden');
add({type: 'stepList', title: '¿Quién puede perseguirte?', steps: ['Serenazgo', 'La policía', 'La propia víctima'], at: ['Serenazgo', 'policia', 'propia'].map((w) => r(S(w, pq) - pq - 0.05)), x: 0.47, y: 0.62, start: pq, end: until('Y', S('victima'))}, 'quién (cada uno cuando lo dice)');
add({type: 'verdictStamp', text: 'También es flagrancia', tone: 'ok', x: 0.47, y: 0.6, start: S('Bueno'), end: until('Tercero')}, 'cuenta como flagrancia');

// ── 4. MOMENTO 3
const m3 = at('Tercero');
add({type: 'selectionLabel', text: '3 · Te encuentran poco después', cursor: true, x: 0.47, y: 0.66, start: m3.start - 0.05, end: until('Con')}, 'momento 3');
st('🎒', S('objetos'), until('herramientas'), 0.64, 'objetos robados');
st('🔧', S('herramientas'), until('Si bien'), 0.32, 'herramientas usadas');
st('👀', S('Si bien'), until('La', S('hacerlo')), 0.64, 'no te vieron');
st('🔗', S('La', S('hacerlo')), until('Fuera'), 0.32, 'la evidencia te vincula');

// ── 5. FUERA DE ESO: orden judicial
add({type: 'textBadge', text: 'Fuera de estos 3 casos', x: 0.47, y: 0.64, start: S('Fuera'), end: until('Si', S('supuestos')) + 0.0}, 'regla general');
add({type: 'lawCard', title: 'Orden judicial', subtitle: 'Constitución, art. 2.24.f', color: 'yellow', x: 0.47, y: 0.66, start: S('Si', S('supuestos')), end: cta.start - 0.05}, 'sin flagrancia: mandato judicial (verificar cita)');

// ── Encuadres: arranca ya cerrado y empujando; crash en los choques; CTA en base
const hits = [si.start, m2.start, m3.start];
const looks = ['subtleIn', 'base', 'subtleIn', 'punchIn'];
let look = 0;
let sinceChange = 0;
let outT = 0;
for (const s of e.segments) {
  const t = outT;
  outT += s.out - s.in;
  if (t >= cta.start - 0.1) {
    s.framing = 'base';
    s.move = 'none';
    continue;
  }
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
e.segments[e.segments.length - 1].out = Math.min(e.source.duration, e.segments[e.segments.length - 1].out + 0.3);

overlays.sort((a, b) => a.start - b.start);
overlays.forEach((o, i) => {
  const next = overlays[i + 1];
  if (o.type === 'hookTitle') return;
  if (next && next.type !== 'chaseScene' && o.end > next.start - 0.03) o.end = r(Math.max(o.start + 0.35, next.start - 0.03));
});
for (const t of [S('atrapa'), si.start, m2.start, m3.start]) overlays.push({type: 'flash', opacity: 0.6, start: r(t - 0.02), end: r(t + 0.16), note: 'ruptura de patrón'});
overlays.sort((a, b) => a.start - b.start);
e.overlays = overlays;
e.sfx = []; // sin SFX: el equipo los pone en su edición
e.colorPreset = 'none';
// durante el hook el título ya dice la pregunta y la escena cuenta la historia: sin subtítulo encima del título
{
  const hookEnd = si.start - 0.03;
  e.captions = e.captions.filter((c) => c.start >= hookEnd);
}
fs.writeFileSync(f, JSON.stringify(e, null, 2));
console.log(`✓ plan aplicado: ${overlays.length} recursos`);
const bad = overlays.filter((o) => o.end <= o.start);
if (bad.length) console.log('  ⚠️ recursos con tiempos inválidos:', bad.map((o) => o.note).join(', '));
