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

// ── subtítulos
{
  replaceRun(at('ganas'), 3, ['gana', 'tu', 'alcalde,']);
  replaceRun(at('En'), 4, ['en', 'qué', 'gasta', 'tu', 'municipalidad']);
  at('O').text = 'o';
  at('licitación').text = 'licitación?';
  at('Sabías').text = '¿Sabías';
  at('Si', 5).text = 'Sí,';
  at('tú', 5).text = 'tú,';
  replaceRun(at('dos'), 5, ['2,', 'inciso', '5']);
  at('constitución').text = 'Constitución';
  at('Nos').text = 'nos';
  replaceRun(at('Antecolquencia'), 1, ['ante', 'cualquier', 'entidad']);
  replaceRun(at('Sin', 15), 4, ['sin', 'tener', 'que', 'dar', 'explicación']);
  replaceRun(at('Y', S('justificar')), 4, ['¿Y', 'qué', 'puedes', 'pedir?']);
  at('Informes').text = 'informes';
  replaceRun(at('corros'), 2, ['correos', 'institucionales']);
  replaceRun(at('Que', S('institucionales')), 7, ['que', 'sean', 'parte', 'de', 'actuaciones', 'oficiales']);
  const arr = at('arreglo');
  replaceRun(at('Bueno', arr.start), 4, ['¿Y', 'cuánto', 'cuesta', 'eso?']);
  replaceRun(at('Sigues'), 3, ['Si', 'quieres']);
  at('Nada', S('sencilla')).text = 'nada.';
  arr.text = 'regla.';
  at('Y', S('Informes')).text = 'y';
  at('Toda', S('simple')).text = 'toda';
  at('Sigue').text = 'sigue';
  replaceRun(at('Y', S('precio')), 6, ['¿Y', 'qué', 'hacer', 'si', 'se', 'niegan?']);
  at('Porque').text = 'porque';
  at('vocare').text = 'Vocare';
  replaceRun(at('Vocare', S('Iuris')), 1, ['guarda']);
  replaceRun(at('Por', S('guarda')), 2, ['porque']);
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
// efectos de sonido: PEDIDOS por el usuario para este video (excepción a la regla general sin SFX)
{
  const fx = [];
  const add = (name, at, volumeDb) => fx.push({name, at: r(at), volumeDb});
  const ov = e.overlays.filter((o) => o.type !== 'flash');
  e.overlays.filter((o) => o.type === 'flash').forEach((o) => add('whoosh', o.start, -19));
  ov.forEach((o) => {
    if (o.type === 'stepList') (o.at ?? []).forEach((t) => add('pop', (o.start > 0 ? o.start : 0) + t, -17));
    if (o.type === 'lawCard' || o.type === 'lawPage') add('swish', o.start, -19);
    if (o.type === 'textBadge') add('click', o.start, -16);
  });
  add('hit', S('negarse') + 0.05, -21);
  add('ding', S('nada', S('sencilla')), -20);
  add('boom', S('grave'), -20);
  add('pop', S('Vocare'), -17);
  // si un recurso entra junto a un whoosh, no se dobla con swish
  e.sfx = fx.filter((x) => !(x.name === 'swish' && fx.some((y) => y.name === 'whoosh' && Math.abs(y.at - x.at) < 0.15))).sort((a, b) => a.at - b.at);
}
e.colorPreset = 'none';
fs.writeFileSync(path.join(dir, 'edl.json'), JSON.stringify(e, null, 2));
console.log(`✓ plan: ${overlays.length} recursos`);
