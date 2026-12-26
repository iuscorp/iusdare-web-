#!/usr/bin/env node
/**
 * Plan de edición — «¿Sabías que le puedes pedir al Estado que te diga cuánto gana tu alcalde?»
 * Acceso a la información pública (Const. art. 2.5; TUO Ley 27806).
 * Sólo motions, subtítulos uniformes, zona segura de Reels, sin SFX.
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

/** Sustituye n subtítulos consecutivos (desde `first`) por `words`, repartiendo el tiempo. */
const replaceRun = (first, n, words) => {
  const i = e.captions.indexOf(first);
  const run = e.captions.slice(i, i + n);
  const t0 = run[0].start;
  const t1 = run[run.length - 1].end;
  const d = (t1 - t0) / words.length;
  const nw = words.map((w, k) => ({...run[0], text: w, start: r(t0 + k * d), end: r(t0 + (k + 1) * d)}));
  e.captions.splice(i, n, ...nw);
};

// ── subtítulos (cada regla es tolerante: si el glosario ya corrigió la palabra, se omite)
{
  const F = (fn) => { try { fn(); } catch (err) { console.warn('  regla omitida:', err.message); } };
  F(() => replaceRun(at('ganas'), 3, ['gana', 'tu', 'alcalde,']));
  F(() => { const a = at('alcalde'); if (!a.text.endsWith(',')) a.text = 'alcalde,'; });
  F(() => replaceRun(at('En'), 4, ['en', 'qué', 'gasta', 'tu', 'municipalidad']));
  F(() => { at('O').text = 'o'; });
  F(() => { at('licitación').text = 'licitación?'; });
  F(() => { at('Sabías').text = '¿Sabías'; });
  F(() => { at('Si', 5).text = 'Sí,'; });
  F(() => { at('tú', 5).text = 'tú,'; });
  F(() => replaceRun(at('dos'), 5, ['2,', 'inciso', '5']));
  F(() => { const c = at('2'); c.text = '2,'; });
  F(() => { at('constitución').text = 'Constitución'; });
  F(() => { at('Nos').text = 'nos'; });
  F(() => replaceRun(at('Antecolquencia'), 1, ['ante', 'cualquier', 'entidad']));
  F(() => replaceRun(at('Sin', 15), 4, ['sin', 'tener', 'que', 'dar', 'explicación']));
  F(() => replaceRun(at('Y', S('justificar')), 4, ['¿Y', 'qué', 'puedes', 'pedir?']));
  F(() => { at('Informes').text = 'informes'; });
  F(() => replaceRun(at('corros'), 2, ['correos', 'institucionales']));
  F(() => { at('Y', S('informes')).text = 'y'; });
  F(() => replaceRun(at('Que', S('institucionales')), 6, ['que', 'sean', 'parte', 'de', 'actuaciones', 'oficiales']));
  F(() => { at('Toda', S('simple')).text = 'toda'; });
  F(() => {
    const arr = at('arreglo');
    const nx = e.captions[e.captions.indexOf(arr) + 1];
    replaceRun(nx, 4, ['¿Y', 'cuánto', 'cuesta', 'eso?']);
    arr.text = 'regla.';
  });
  F(() => { if (e.captions.some((c) => c.text === 'Sigues')) replaceRun(at('Sigues'), 3, ['Si', 'quieres']); });
  F(() => { at('Nada', S('sencilla')).text = 'nada.'; });
  F(() => { at('Sigue').text = 'sigue'; });
  F(() => replaceRun(at('Y', S('precio')), 6, ['¿Y', 'qué', 'hacer', 'si', 'se', 'niegan?']));
  F(() => { at('Porque').text = 'porque'; });
  F(() => { at('vocare').text = 'Vocare'; });
  F(() => replaceRun(at('Vocare', S('Iuris')), 1, ['guarda']));
  F(() => replaceRun(at('Por', S('guarda')), 2, ['porque']));
}
for (const c of e.captions) c.emphasis = false;

const P = (o) => ({x: 0.47, y: 0.665, ...o});

// ── 1. HOOK: lo que puedes pedir
add(
  P({type: 'stepList', title: 'Puedes pedirle al Estado…', steps: ['Cuánto gana tu alcalde', 'En qué gasta tu municipalidad', 'Quién ganó una licitación'], at: [S('cuánto'), S('gasta'), S('quién')].map((t) => r(t - 0.05)), y: 0.668, scale: 0.8, fit: true, start: 0, end: until('Y')}),
  'qué puedes pedir',
);
const tu = S('Sí,');
add(
  P({type: 'stepList', title: 'Tú puedes pedirla', steps: ['Sin ser abogado', 'Sin ser periodista', 'Sin dar explicaciones'], at: [S('abogado', tu), S('periodista', tu), S('explicaciones', tu)].map((t) => r(t - tu - 0.3)), y: 0.668, scale: 0.84, fit: true, start: tu, end: until('El')}),
  'cualquier persona',
);

// ── 2. Base legal (texto exacto de la Constitución, art. 2 inc. 5)
add(P({type: 'lawCard', title: 'Constitución Política del Perú', subtitle: 'Artículo 2, inciso 5', color: 'yellow', y: 0.66, start: S('El'), end: until('nos')}), 'norma citada');
const nos = S('nos');
add(
  P({
    type: 'lawPage',
    source: 'Constitución Política del Perú',
    heading: 'Artículo 2, inciso 5',
    body: 'A solicitar **sin expresión de causa** la información que requiera y a recibirla de **cualquier entidad pública**, en el plazo legal, con el costo que suponga el pedido.',
    highlightAt: r(S('cualquier') - nos),
    y: 0.664,
    scale: 0.82,
    start: nos,
    end: until('O', nos),
  }),
  'texto constitucional',
);
add(P({type: 'textBadge', text: 'No tienes que justificar nada', y: 0.66, start: S('O', nos), end: until('¿Y', nos)}), 'sin expresión de causa');

// ── 3. Qué puedes pedir
const qp = S('¿Y', nos);
add(
  P({type: 'stepList', title: '¿Qué puedes pedir?', steps: ['Contratos', 'Presupuestos', 'Resoluciones', 'Informes', 'Correos institucionales'], at: [S('Contratos'), S('presupuestos'), S('resoluciones'), S('informes'), S('correos')].map((t) => r(t - qp - 0.05)), y: 0.666, scale: 0.74, fit: true, start: qp, end: until('La', S('oficiales'))}),
  'documentos que puedes pedir',
);

// ── 4. La regla
const rg = S('La', S('oficiales'));
const co = e.captions[e.captions.indexOf(at('cuánto', rg)) - 1].start;
add(P({type: 'lawCard', title: 'Principio de publicidad', subtitle: 'Se presume pública', color: 'white', y: 0.66, start: rg, end: until('El', rg)}), 'regla');

// ── 5. Costo
add(P({type: 'textBadge', text: '¿Cuánto cuesta?', y: 0.66, start: co, end: until('La', co)}), 'pregunta');
add(P({type: 'lawCard', title: 'Sólo pagas las copias', subtitle: 'El costo de reproducción', color: 'white', y: 0.66, start: S('Aunque'), end: until('Pero')}), 'copias');
add(P({type: 'textBadge', text: 'La información no tiene precio', y: 0.66, start: S('Pero'), end: until('¿Y', S('Pero'))}), 'en general');

// ── 6. Si se niegan
const ng = S('¿Y', S('Pero'));
add(P({type: 'lawCard', title: 'Ley de Transparencia', subtitle: 'Negarse sin causa legal es falta grave', color: 'yellow', y: 0.66, start: ng, end: until('porque')}), 'falta grave');

for (const t of [tu, S('El'), qp, rg, co, ng]) overlays.push({type: 'flash', opacity: 0.45, start: r(t - 0.02), end: r(t + 0.14), note: 'transición'});

e.segments.forEach((s, i) => {
  s.framing = ['base', 'subtleIn'][Math.floor(i / 3) % 2];
  s.move = 'slowPush';
});
e.segments[e.segments.length - 1].move = 'none';
overlays.sort((a, b) => a.start - b.start);
e.overlays = overlays;
// palabras de impacto DETRÁS del presentador (donde antes iban los sellos): fuente wide, rojo de marca
{
  const W = (syllables, start, end, note) => add({type: 'kineticWord', syllables, layout: 'rows', perRow: true, uppercase: true, color: '#E5252A', behindPerson: true, stepFrames: 4, y: syllables.length === 1 ? 0.2 : 0.115, start, end}, note);
  W(['NO', 'PUEDEN', 'NEGARSE'], S('Y'), until('Sí,'), 'no pueden negarse');
  W(['EL SECRETO', 'ES LA', 'EXCEPCIÓN'], S('El', rg), co - 0.03, 'excepción');
  W(['GRATIS'], S('La', co), until('Aunque'), 'nada');
  W(['VULNERAN', 'TU', 'DERECHO'], S('porque'), until('Si', S('porque')), 'derecho fundamental');
}

// efectos de sonido: paleta ORIGINAL; volumen ≈ 20 % (−14 dB) y click/shutter intercalados
{
  const fx = [];
  const add = (name, at, volumeDb) => fx.push({name, at: r(at), volumeDb: volumeDb - 14});
  // click y shutter se alternan en cada aparición (ítems de lista y tarjetas legales)
  let alt = 0;
  const tick = (at) => (alt++ % 2 === 0 ? add('click', at, -12) : add('shutter', at + 0.03, -20));
  e.overlays.filter((o) => o.type === 'flash').forEach((o) => add('whoosh', o.start - 0.08, -20));
  const cues = [];
  e.overlays.forEach((o) => {
    if (o.type === 'stepList') (o.at ?? []).forEach((t) => cues.push((o.start > 0 ? o.start : 0) + t));
    if (o.type === 'lawCard') cues.push(o.start + 0.02);
    if (o.type === 'lawPage') add('flash', o.start, -13);
    if (o.type === 'textBadge') add('tap', o.start, -9);
  });
  cues.sort((a, b) => a - b).forEach(tick);
  add('taco-bell', S('negarse') + 0.05, -24);
  add('ui-tone', S('nada', S('sencilla')), -22);
  add('undertaker', S('grave'), -24);
  add('gear', S('paso'), -13);
  e.sfx = fx.sort((a, b) => a.at - b.at);
}

e.colorPreset = 'none';
fs.writeFileSync(path.join(dir, 'edl.json'), JSON.stringify(e, null, 2));
console.log(`✓ plan: ${overlays.length} recursos`);
