#!/usr/bin/env node
/**
 * Plan de edición — Devolución del saldo a favor, PARTE 2: contexto del saldo a favor (sin paso a paso) → «Pero, ¿puedo solicitar la devolución a mi cuenta?».
 * Intro de serie con motions + motions de texto (sin emojis ni recuadros verdes), subtítulos uniformes,
 * zona segura de Reels, sin SFX. Lee edl-draft.json y escribe edl.json.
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

{
  const fix = {supervencia: 'supervivencia', atributar: 'tributar', dna: 'DNI', siga: 'sigue', condicion: 'comisión'};
  for (const c of e.captions) if (fix[norm(c.text)]) c.text = fix[norm(c.text)];
  at('hiciste').text = '¿Hiciste';
  at('pagaste').text = 'pagaste?';
  at('no', S('pagaste?')).text = 'No';
  for (const c of e.captions) if (norm(c.text) === 'favor' && norm(e.captions[e.captions.indexOf(c) - 1]?.text ?? '') === 'a') c.text = 'favor.';
  at('pero').text = 'Pero…';
  at('puedo').text = '¿puedo';
  at('cuenta').text = 'cuenta?';
  at('si', S('comision')).text = 'si';
}
for (const c of e.captions) c.emphasis = false;

// ── 1. intro de serie (estilo del reel) y contexto del saldo a favor
const introEnd = S('¿Hiciste') - 0.03;
add(
  {
    type: 'seriesIntro',
    times: {manual: r(S('Manual')), sup: r(S('supervivencia')), para: r(S('para')), chiq: r(S('chiquitos')), edicion: r(S('edicion', 3)), ono: r(S('o', 4)), tributar: r(S('tributar'))},
    start: 0,
    end: introEnd,
  },
  'intro de la serie',
);
e.captions = e.captions.filter((c) => c.start >= introEnd);
add({type: 'textBadge', text: 'Saldo a favor', x: 0.47, y: 0.66, start: S('puedes'), end: until('Pero…')}, 'contexto');
const y0 = S('Pero…');

// ── 2. pregunta y respuesta
add({type: 'selectionLabel', text: '¿Devolución\na tu cuenta?', cursor: true, x: 0.47, y: 0.64, start: S('Pero…'), end: until('Claro')}, 'la pregunta');
add({type: 'rubberStamp', lines: ['¡CLARO!'], rotate: -5, x: 0.47, y: 0.6, start: S('Claro'), end: until('en', S('Claro'))}, 'respuesta');
add({type: 'lawCard', title: 'Abono en soles', subtitle: 'directo a tu cuenta', color: 'yellow', x: 0.47, y: 0.66, start: S('abone') - 0.3, end: until('Ojo')}, 'cómo pedirlo');
add({type: 'textBadge', text: 'Sin comisión', x: 0.47, y: 0.64, start: S('Ojo'), end: until('Y', S('comision'))}, 'ojo');

// ── 3. orden de pago financiero
add({type: 'selectionLabel', text: '¿No quieres\nen tu cuenta?', cursor: true, x: 0.47, y: 0.64, start: S('Y', S('comision')), end: until('pues')}, 'alternativa');
const p0 = S('pues');
add({type: 'stepList', title: 'Orden de pago financiero', steps: ['Banco de la Nación', 'Tu DNI', 'N° de orden de la solicitud'], at: [S('Banco'), S('DNI'), S('numero')].map((t) => r(t - p0 - 0.05)), x: 0.47, y: 0.62, start: p0, end: until('Asi')}, 'dónde y qué llevar');

for (const t of [introEnd + 0.03, y0, S('Claro'), S('Y', S('comision'))]) overlays.push({type: 'flash', opacity: 0.5, start: r(t - 0.02), end: r(t + 0.14), note: 'transición'});

e.segments.forEach((s, i) => {
  s.framing = ['base', 'subtleIn'][Math.floor(i / 3) % 2];
  s.move = 'slowPush';
});
e.segments[e.segments.length - 1].framing = 'base';
e.segments[e.segments.length - 1].move = 'none';
overlays.sort((a, b) => a.start - b.start);
e.overlays = overlays;
e.sfx = [];
e.colorPreset = 'none';
fs.writeFileSync(path.join(dir, 'edl.json'), JSON.stringify(e, null, 2));
console.log(`✓ plan: ${overlays.length} recursos`);
