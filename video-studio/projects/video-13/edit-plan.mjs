#!/usr/bin/env node
/**
 * Plan editorial de video-13 (¿Te pueden sacar de un cargo porque sí? Cargos de confianza).
 * Se aplica sobre el EDL borrador: node projects/video-13/edit-plan.mjs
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

// Subtítulos: correcciones (lo que dice la presentadora) y todos del mismo tamaño
function S(w, after = 0) {
  return at(w, after).start;
}
const dropCap = (c) => {
  const i = e.captions.indexOf(c);
  if (i > 0) e.captions[i - 1].end = c.end;
  e.captions.splice(i, 1);
};
{
  at('de', S('equipo')).text = 'del';
  at('ministro').text = 'ministros';
  // «siga abocar a Yuris» → «sigue a Vocare Iuris»
  const ab = at('abocar');
  e.captions[e.captions.indexOf(ab) - 1].text = 'sigue a';
  ab.text = 'Vocare';
  dropCap(at('a', ab.start + 0.01));
  at('Yuris').text = 'Iuris';
  // «amparás a necesitarlo» → «podrás necesitarlo»
  const am = at('amparas');
  am.text = 'podrás';
  dropCap(at('a', am.start + 0.01));
}
for (const c of e.captions) c.emphasis = false;

const until = (w, after = 0) => S(w, after) - 0.03;
const st = (emoji, t, end, x, note) => sticker(emoji, t, end - t, x, 0.6, note);
const cta = at('Asi', S('discriminatorias'));

// ── 1. HOOK
add({type: 'kineticWord', syllables: ['¿PORQUE', 'SÍ?'], layout: 'stack', uppercase: true, stepFrames: 3, x: 0.5, y: 0.58, start: 0, end: until('Hubo')}, 'hook');
st('🆕', S('Hubo'), until('todo'), 0.64, 'cambio de directivo');
st('👥', S('todo'), until('afuera'), 0.32, 'todo el equipo del asesor');
st('👋', S('afuera'), until('Seria'), 0.64, 'estaba afuera');
st('😧', S('Seria'), until('No'), 0.32, '¿despido arbitrario?');
const no = at('No');
add({type: 'verdictStamp', text: 'Es legal', tone: 'ok', x: 0.47, y: 0.6, start: no.start, end: until('pero')}, 'giro');

// ── 2. QUÉ SON LOS CARGOS DE CONFIANZA
add({type: 'selectionLabel', text: 'Cargos de confianza', cursor: true, x: 0.47, y: 0.66, start: S('pero') - 0.05, end: until('Son')}, 'término clave');
add({type: 'textBadge', text: 'No solo tu perfil\nprofesional', x: 0.47, y: 0.64, start: S('Son'), end: until('sino')}, 'definición 1');
st('🗝️', S('sino'), until('Por'), 0.64, 'la confianza de quien te designa');
const pe = S('Por');
add({type: 'stepList', title: 'Por ejemplo', steps: ['Asesores de ministros', 'Jefes de gabinete', 'Asesores municipales'], at: ['asesores', 'jefes', 'asesores'].map((w, i, arr) => r(S(w, i === 2 ? S('gabinete') : pe) - pe - 0.05)), x: 0.47, y: 0.62, start: pe, end: until('La', pe)}, 'ejemplos (cada uno cuando lo dice)');

// ── 3. LA REGLA
const regla = at('La', pe);
add({type: 'kineticWord', syllables: ['LA', 'REGLA'], layout: 'stack', uppercase: true, stepFrames: 3, x: 0.5, y: 0.58, start: regla.start, end: until('entras')}, 'la regla');
st('💺', S('entras'), until('sales'), 0.32, 'entras por designación');
st('💔', S('sales'), until('Sin'), 0.64, 'sales cuando la confianza desaparece');
add({type: 'textBadge', text: 'Sin concurso ni\nproceso disciplinario', x: 0.47, y: 0.64, start: S('Sin'), end: until('Y', S('disciplinario'))}, 'sin concurso');

// ── 4. OJO: no es sanción
const ojo = at('Y', S('disciplinario'));
add({type: 'kineticWord', syllables: ['¡OJO!'], layout: 'line', uppercase: true, stepFrames: 3, x: 0.5, y: 0.6, start: ojo.start, end: until('el', ojo.start)}, 'alerta');
add({type: 'rubberStamp', lines: ['No es', 'una sanción'], x: 0.47, y: 0.62, start: S('el', ojo.start), end: until('es', S('sancion'))}, 'retiro de confianza ≠ sanción');
const aut = S('autoridad', S('sancion'));
st('👑', S('es', S('sancion')), until('Y', aut), 0.64, 'facultad de la autoridad');
const eq2 = S('equipo', aut);
st('🔂', S('Y', aut), until('pero', eq2), 0.32, 'entra con su equipo');

// ── 5. PERO CUIDADO: límites
const cuid = at('pero', eq2);
add({type: 'verdictStamp', text: 'Libre ≠ arbitraria', tone: 'deny', x: 0.47, y: 0.6, start: cuid.start, end: until('y', S('arbitrariedad'))}, 'libre remoción no es arbitrariedad');
add({type: 'lawCard', title: 'Prohibido discriminar', subtitle: 'Remociones discriminatorias', color: 'yellow', x: 0.47, y: 0.66, start: S('y', S('arbitrariedad')), end: cta.start - 0.05}, 'la ley prohíbe remociones discriminatorias');

// ── Encuadres: cambio cada ~5 s; crash sólo en los choques; CTA en base
const hits = [0, no.start, ojo.start, cuid.start];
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
// final con aire para «necesitarlo»
e.segments[e.segments.length - 1].out = Math.min(e.source.duration, e.segments[e.segments.length - 1].out + 0.35);

overlays.sort((a, b) => a.start - b.start);
overlays.forEach((o, i) => {
  const next = overlays[i + 1];
  if (next && o.end > next.start - 0.03) o.end = r(Math.max(o.start + 0.35, next.start - 0.03));
  if (o.end > cta.start - 0.05) o.end = r(Math.max(o.start + 0.35, cta.start - 0.05));
});
for (const t of [no.start, ojo.start, cuid.start]) overlays.push({type: 'flash', opacity: 0.6, start: r(t - 0.02), end: r(t + 0.16), note: 'ruptura de patrón'});
overlays.sort((a, b) => a.start - b.start);
e.overlays = overlays;
// ── Efectos de sonido y de voz al estilo del video de referencia (pedido del equipo para este video):
//    voz aguda en la pregunta del público, voz grave con eco en el remate, riser que sube hacia el remate
//    y golpe grave en el «No»; golpes / sello en los choques; pops suaves en los emojis.
{
  const ser = at('Seria');
  const arb = at('arbitrario');
  fx('riser', no.start - 1.6, -20);
  fx('boom', no.start - 0.02, -7);
  fx('stamp', no.start + 0.55, -12);
  fx('whoosh', S('pero') - 0.32, -20);
  fx('swish', pe - 0.05, -14);
  fx('hit', regla.start - 0.02, -11);
  fx('boom', ojo.start - 0.02, -10);
  fx('stamp', S('el', ojo.start) + 0.02, -9);
  fx('hit', cuid.start - 0.02, -10);
  fx('whoosh', S('y', S('arbitrariedad')) - 0.1, -15);
  fx('swish', cta.start - 0.1, -16);
  e.voiceFx = [
    {start: r(ser.start - 0.04), end: r(arb.end + 0.06), semitones: 5, note: 'voz aguda: la pregunta del público («¿Sería un despido arbitrario?»)'},
    {start: r(no.start - 0.03), end: r(Math.min(no.end + 0.45, S('De', no.start) - 0.04)), semitones: -7, echo: 1, note: 'voz grave con eco: el remate («No.»)'},
  ];
}
e.sfx = sfx.sort((a, b) => a.at - b.at);
e.colorPreset = 'none';
fs.writeFileSync(f, JSON.stringify(e, null, 2));
console.log(`✓ plan aplicado: ${overlays.length} recursos`);
const bad = overlays.filter((o) => o.end <= o.start);
if (bad.length) console.log('  ⚠️ recursos con tiempos inválidos:', bad.map((o) => o.note).join(', '));
