#!/usr/bin/env node
/**
 * Plan editorial de video-12 (¿Eres CAS? Lo que nadie te dice).
 * Se aplica sobre el EDL borrador: node projects/video-12/edit-plan.mjs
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
  fx('pop', t, -10);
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
{
  at('Eso').text = 'Esto';
  // «la verdad quedaba» → «es verdad que daba»
  const lv = at('la', S('inicio'));
  lv.text = 'es';
  const qd = at('quedaba');
  qd.text = 'que daba';
  at('3131').text = '31131';
  // cierre del video 4: «Así que si evocaré Yuri si guardo este video» → «Así que sigue a Vocare Iuris y guarda este video»
  const casp = e.captions.find((c) => norm(c.text) === 'casp');
  if (casp) casp.text = 'CAS';
  const ev = at('evocare');
  const i = e.captions.indexOf(ev);
  e.captions[i - 1].text = 'sigue a';
  ev.text = 'Vocare';
  e.captions[i + 1].text = 'Iuris';
  e.captions[i + 2].text = 'y';
  e.captions[i + 3].text = 'guarda';
}
for (const c of e.captions) c.emphasis = false;
// cierre «Así que sigue a Vocare Iuris…» tomado del video 4 (misma presentadora y set), pegado al final del source

const until = (w, after = 0) => S(w, after) - 0.03;
const st = (emoji, t, end, x, note) => sticker(emoji, t, end - t, x, 0.6, note);
const cta = at('sigue a');
const ctaStart = e.captions[e.captions.indexOf(cta) - 2]?.start ?? cta.start; // «Así que»

// ── 1. HOOK
add({type: 'kineticWord', syllables: ['¿ERES', 'CAS?'], layout: 'stack', uppercase: true, stepFrames: 3, x: 0.5, y: 0.58, start: 0, end: until('A')}, 'hook: pregunta directa (se queda mientras dice «esto es lo que nadie te dice»)');

// ── 2. CASO: Luis
const luis = at('Luis');
add({type: 'emojiEquation', items: ['👨', '→', '🏢'], x: 0.47, y: 0.62, start: S('A'), end: until('Y')}, 'a Luis lo contrataron en un ministerio');
add({type: 'verdictStamp', text: '«Sin derechos»', tone: 'deny', x: 0.47, y: 0.6, start: S('Y'), end: until('Eso', S('Y'))}, 'lo que le dijeron');
add({type: 'textBadge', text: 'Eso era en 2008', x: 0.47, y: 0.64, start: S('Eso', S('Y')), end: until('pero')}, 'antes');
const hoy = at('pero');
const en = at('En', hoy.start);
add({type: 'kineticWord', syllables: ['¡HOY', 'NO!'], layout: 'stack', uppercase: true, stepFrames: 3, x: 0.5, y: 0.58, start: hoy.start, end: en.start - 0.03}, 'giro');

// ── 3. QUÉ ES EL CAS
add({type: 'selectionLabel', text: 'Contrato Administrativo de Servicios', cursor: true, x: 0.47, y: 0.66, start: en.start - 0.05, end: until('regulado')}, 'definición');
add({type: 'lawCard', title: 'D. Leg. 1057', subtitle: 'Régimen CAS', color: 'yellow', x: 0.47, y: 0.66, start: S('regulado'), end: until('Al')}, 'normativa');
st('👎', S('Al'), until('Y', S('Al')), 0.64, 'al inicio daba menos beneficios');
const pero = at('Pero', S('criticado'));
st('😠', S('Y', S('Al')), pero.start - 0.03, 0.32, 'fue muy criticado');

// ── 4. GIRO: el TC y las reformas
add({type: 'lawCard', title: 'Tribunal Constitucional', subtitle: '+ reformas: más protección', color: 'white', x: 0.47, y: 0.66, start: pero.start, end: until('Asi')}, 'jurisprudencia y reformas');

// ── 5. HOY TIENES (cada ítem cuando lo dice)
const hoy2 = S('Asi');
add({type: 'stepList', title: 'Hoy tienes', steps: ['Vacaciones', 'Salud', 'Licencias', 'Más estabilidad'], at: ['vacaciones', 'salud', 'licencias', 'mayor'].map((w) => r(S(w, hoy2) - hoy2 - 0.05)), x: 0.47, y: 0.62, start: hoy2, end: until('Sabias')}, 'derechos actuales');
st('😲', S('Sabias'), until('La', S('Sabias')), 0.64, '¿sabías esto?');

// ── 6. LEY 31131
add({type: 'lawCard', title: 'Ley N.° 31131', subtitle: 'Eliminación progresiva del CAS', color: 'yellow', x: 0.47, y: 0.66, start: S('La', S('Sabias')), end: ctaStart - 0.05}, 'normativa (verificar alcance tras el TC)');

// ── Encuadres: cambio cada ~5 s; crash sólo en los choques
const hits = [0, hoy.start, pero.start];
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

overlays.sort((a, b) => a.start - b.start);
overlays.forEach((o, i) => {
  const next = overlays[i + 1];
  if (next && o.end > next.start - 0.03) o.end = r(Math.max(o.start + 0.35, next.start - 0.03));
});
for (const t of [hoy.start, pero.start]) overlays.push({type: 'flash', opacity: 0.6, start: r(t - 0.02), end: r(t + 0.16), note: 'ruptura de patrón'});
overlays.sort((a, b) => a.start - b.start);
e.overlays = overlays;
e.sfx = []; // sin SFX: el equipo los pone en su edición
e.colorPreset = 'none';
fs.writeFileSync(f, JSON.stringify(e, null, 2));
console.log(`✓ plan aplicado: ${overlays.length} recursos`);
const bad = overlays.filter((o) => o.end <= o.start);
if (bad.length) console.log('  ⚠️ recursos con tiempos inválidos:', bad.map((o) => o.note).join(', '));
