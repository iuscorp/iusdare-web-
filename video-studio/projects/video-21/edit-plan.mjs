#!/usr/bin/env node
/**
 * Plan de edición — «¿Tu casa de playa es privada? Pero la playa no.»
 * Ley 26856 (playas: bienes de uso público, inalienables e imprescriptibles; art. 1)
 * y su reglamento D.S. 050-2006-EF. Vía de acceso libre cada 1000 m (Ley 26856, art. 4).
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const e = JSON.parse(fs.readFileSync(path.join(dir, 'edl-draft.json'), 'utf8'));
const norm = (w) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ]/g, '');
const at = (word, after = 0) => {
  const c = e.captions.find((x) => norm(x.text) === norm(word) && x.start >= after);
  if (!c) throw new Error(`palabra no encontrada: ${word} (después de ${after})`);
  return c;
};
const S = (w, after = 0) => at(w, after).start;
const r = (x) => Math.round(x * 1000) / 1000;
const overlays = [];
const add = (o, note) => overlays.push({...o, start: r(o.start), end: r(o.end), note});
const until = (w, after = 0) => S(w, after) - 0.03;
const replaceRun = (first, n, words) => {
  const i = e.captions.indexOf(first);
  const run = e.captions.slice(i, i + n);
  const t0 = run[0].start, t1 = run[run.length - 1].end, d = (t1 - t0) / words.length;
  e.captions.splice(i, n, ...words.map((w, k) => ({...run[0], text: w, start: r(t0 + k * d), end: r(t0 + (k + 1) * d)})));
};

// ── subtítulos
{
  const F = (fn) => { try { fn(); } catch (err) { console.warn('  regla omitida:', err.message); } };
  const T = (w, txt, after = 0) => F(() => { at(w, after).text = txt; });
  T('Tu', '¿Tu');
  T('privada', 'privada?');
  T('no', 'no,');
  F(() => replaceRun(at('siela'), 1, ['cielo.']));
  T('año', 'Año');
  T('nuevo', 'Nuevo');
  T('frena', 'frena:');
  T('Esa', '«Esa');
  T('residentes', 'residentes».');
  T('Pero', 'Pero', S('residentes'));
  T('según', '¿según', S('residentes'));
  T('quién', 'quién?');
  T('las', '¿La', S('quién'));
  T('juntas', 'Junta');
  T('propietarios', 'Propietarios');
  T('ley', 'ley?');
  T('legislación', 'legislación,');
  T('Las', 'las', S('legislación'));
  T('de', 'del', S('playas', S('legislación')));
  T('público', 'público.');
  T('Todas', 'Todas.');
  T('compran', 'compran,');
  T('Ni', 'ni');
  T('de', 'te', S('ni'));
  T('seguidos', 'seguidos.');
  T('raro', 'raro:');
  T('acceso', 'acceso.', S('permitían'));
  T('Y', 'y', S('Asia'));
  T('emocionen', 'emocionen:');
  T('alguien', 'alguien,');
  T('En', 'en', S('alguien'));
  T('condomínio', 'condominio.');
  T('Es', 'es', S('haber'));
  T('Al', 'al', S('haber'));
  T('metros', 'metros.');
  T('Y', '¿Y', S('metros'));
  F(() => replaceRun(at('cierra'), 2, ['cierran']));
  T('paso', 'paso?');
  T('Grábalo', 'Grábalo,');
  T('Y', 'y', S('municipalidad'));
  T('Nacionales', 'Nacionales,');
  T('Quién', 'quien');
  T('playas', 'playas.', S('supervisa'));
  F(() => replaceRun(at('Fendalmar'), 1, ['frente', 'al', 'mar']));
  T('playa', 'playa.', S('incluye'));
  T('existe', 'existan');
  F(() => replaceRun(at('plagas'), 1, ['playas']));
  T('privadas', 'privadas.');
  T('sabes', 'sabes,');
  T('siga', 'sigue');
  T('derechos', 'derechos.');
}
for (const c of e.captions) c.emphasis = false;

// Motions ARRIBA de la presentadora (entre el margen superior de IG y su cabeza), estilo selección con cursor.
// Sin fotos ni sellos: nada sobre la cara.
const L = (text, start, end, note) => add({type: 'selectionLabel', text, cursor: true, x: 0.47, y: 0.175, start: start - 0.05, end}, note);
const se = S('Pero', S('residentes'));
const leg = S('Según', S('Propietarios'));
const cy = S('¿Y', S('metros'));
L('«Solo para residentes»', S('Esa'), se - 0.03, 'cita');
L('Ley 26856 · Art. 1\nBienes de uso público', leg, until('Todas'), 'ley de playas');
L('Inalienables:\nno se venden', S('No', S('Todas.')), until('ni'), 'inalienables');
L('Imprescriptibles:\nno se ganan\ncon el tiempo', S('ni'), until('No', S('sombrilla')), 'imprescriptibles');
const nr = S('No', S('sombrilla'));
L('2022 · Asia (Cañete)\n29 playas supervisadas\n18 sin libre acceso', S('Supervisaron'), until('Pero', S('Asia')), 'dato 2022 (verificar fuente)');
const pt = S('Pero', S('Asia'));
L('Sí es privado:\ncasa, club\ny condominio', S('no', pt), until('Lo'), 'propiedad privada');
L('Ley 26856 · Art. 4\nAcceso libre\ncada 1000 m', S('Lo'), cy - 0.03, 'acceso cada 1000 m');
const g = S('Grábalo,');
L('1 · Grábalo', g, until('anota'), 'paso 1');
L('2 · Anota la ubicación', S('anota'), until('avisa'), 'paso 2');
L('3 · Avisa a la municipalidad\ny a la SBN', S('avisa'), until('Comprar'), 'paso 3');
L('Frente al mar ≠ la playa', S('Comprar'), until('Así'), 'frente al mar');
const ac = S('Así');
const cta = S('Así', S('mito'));
for (const t of [se, leg, nr, pt, cy, ac, cta]) overlays.push({type: 'flash', opacity: 0.45, start: r(t - 0.02), end: r(t + 0.14), note: 'transición'});

e.segments.forEach((s, i) => { s.framing = ['base', 'subtleIn'][Math.floor(i / 3) % 2]; s.move = 'slowPush'; });
e.segments[e.segments.length - 1].move = 'none';
overlays.sort((a, b) => a.start - b.start);
e.overlays = overlays;

// palabras rojas detrás del presentador
{
  const W = (syllables, start, end, note) => add({type: 'kineticWord', syllables, layout: 'rows', perRow: true, uppercase: true, color: '#E5252A', behindPerson: true, stepFrames: 4, y: syllables.length === 1 ? 0.2 : 0.115, start, end}, note);
  W(['¿PLAYA', 'PRIVADA?'], 0.05, until('Te'), 'hook');
  W(['¿SEGÚN', 'QUIÉN?'], se, until('Según', S('Propietarios')), 'según quién');
  W(['TODAS'], S('Todas.'), until('No', S('Todas.')), 'todas');
  W(['¿TE CIERRAN', 'EL PASO?'], cy, until('Grábalo,'), 'te cierran el paso');
  W(['NO EXISTEN', 'PLAYAS', 'PRIVADAS'], ac, cta - 0.03, 'cierre');
}

// efectos de sonido (paleta original)
{
  const fx = [];
  const add = (name, at, volumeDb) => fx.push({name, at: r(at), volumeDb});
  let alt = 0;
  const tick = (at) => (alt++ % 2 === 0 ? add('click', at, -12) : add('shutter', at + 0.03, -20));
  const cues = [];
  e.overlays.forEach((o) => {
    if (o.type === 'flash') add('whoosh', o.start - 0.08, -20);
    if (o.type === 'selectionLabel') cues.push(o.start + 0.05);
    if (o.type === 'stepList') (o.at ?? []).forEach((t) => cues.push(o.start + Math.max(0, t)));
    if (o.type === 'lawCard') cues.push(o.start + 0.02);
    if (o.type === 'textBadge') add('tap', o.start, -9);
    if (o.type === 'cutout') add('pop', o.start, -3), add('click', o.start + 0.01, -8);
    if (o.type === 'kineticWord') add('whoosh', o.start - 0.06, -18), add('hit', o.start + 0.1, -22);
    if (o.type === 'rubberStamp') add('stamp', o.start + 0.05, -14);
  });
  cues.sort((a, b) => a - b).forEach(tick);
  add('ding', S('público.') - 0.1, -20);
  add('gear', S('sigue'), -13);
  add('riser', ac - 0.6, -22);
  e.sfx = fx.sort((a, b) => a.at - b.at);
}

e.colorPreset = 'none';
fs.writeFileSync(path.join(dir, 'edl.json'), JSON.stringify(e, null, 2));
console.log(`✓ plan: ${e.overlays.length} recursos, ${e.sfx.length} sfx`);
