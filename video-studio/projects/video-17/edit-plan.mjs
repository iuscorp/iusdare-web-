#!/usr/bin/env node
/**
 * Plan de edición — «¿Sabías que tu marca puede valer más que tus propios productos?» (Esther).
 * Sólo motions (sin emojis ni recuadros verdes), subtítulos uniformes, zona segura de Reels, sin SFX.
 * Lee edl-draft.json y escribe edl.json.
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


// ── segmentos: quitar el «una marca es» repetido y no cortar dentro de «486»
const outStart = (i) => e.segments.slice(0, i).reduce((a, s) => a + (s.out - s.in), 0);
const shiftAfter = (t0, d) => {
  for (const c of e.captions) if (c.start >= t0 - 1e-6) { c.start += d; c.end += d; }
};
{
  const j = e.segments.findIndex((s, k) => s.out > 45 && s.out < 46 && e.segments[k + 1] && e.segments[k + 1].in - s.out < 0.2);
  if (j >= 0) {
    const gap = e.segments[j + 1].in - e.segments[j].out;
    const t1 = outStart(j + 1);
    e.segments[j].out = e.segments[j + 1].out;
    e.segments.splice(j + 1, 1);
    shiftAfter(t1, gap);
  }
}

// ── subtítulos: corrección de transcripción (texto legal exacto)
{
  const fix = {dina: 'Andina', vendi: 'vende', confiense: 'confianza', utilizarlo: 'utilizarla', mediente: 'mediante', controtos: 'contratos', sessiones: 'cesiones', transparencias: 'transferencias', siga: 'sigue', isis: 'merchandising', daisy: 'merchandising'};
  for (const c of e.captions) if (fix[norm(c.text)]) c.text = fix[norm(c.text)];
  for (const w of ['Más', 'Puede', 'Licencia', 'Cualquier']) for (const c of e.captions) if (c.text === w) c.text = w.toLowerCase();
  at('Sabías').text = '¿Sabías';
  for (const c of e.captions) if (c.text === 'qué' && norm(e.captions[e.captions.indexOf(c) + 1]?.text ?? '') === 'puede') c.text = 'que';
  at('productos').text = 'productos?';
  at('decision').text = 'Decisión';
  at('Recuerdas').text = '¿Recuerdas';
  at('sonido', S('¿Recuerdas')).text = 'sonido?';
  at('O', S('sonido?')).text = '¿O';
  at('imagen', S('¿O')).text = 'imagen?';
  at('que', S('sabes')).text = 'qué';
  at('Y', S('sonido?')).text = 'y';
  // entre «transferencias» y «y hasta…» va una sola palabra: «sponsorships,»
  {
    const tr = at('transferencias');
    const i0 = e.captions.indexOf(tr) + 1;
    let i1 = i0;
    while (i1 < e.captions.length && norm(e.captions[i1].text) !== 'y') i1++;
    const sp = e.captions[i0];
    if (!sp || i1 === i0) throw new Error('falta la toma de sponsorships');
    sp.text = 'sponsorships,';
    sp.end = e.captions[i1 - 1].end;
    e.captions.splice(i0 + 1, i1 - i0 - 1);
  }
  // «y esta contrato de merchant» → «y hasta contratos de merchandising»
  const y = at('Y', S('sponsorships'));
  y.text = 'y';
  const nx = e.captions[e.captions.indexOf(y) + 1];
  if (nx && ['esta', 'este'].includes(norm(nx.text))) nx.text = 'hasta';
  const ct = at('contrato', S('transferencias'));
  ct.text = 'contratos';
  const mc = at('Merchant');
  const md = e.captions[e.captions.indexOf(mc) + 1];
  mc.text = 'merchandising';
  if (md && norm(md.text) === 'merchandising') {
    mc.end = md.end;
    e.captions.splice(e.captions.indexOf(md), 1);
  }
}
for (const c of e.captions) c.emphasis = false;

// ── 1. HOOK: la balanza se inclina hacia tu marca
add({type: 'valueScale', x: 0.485, y: 0.645, times: {tip: r(S('más') - 0.1)}, start: 0, end: until('Tu', 2.8)}, 'tu marca pesa más que tus productos');

// ── 2. Revelación: activo con valor jurídico y económico
add({type: 'textBadge', text: 'Un activo de tu negocio', x: 0.47, y: 0.66, start: S('activos') - 0.3, end: until('Tiene')}, 'activo');
add({type: 'textBadge', text: 'Valor jurídico\ny económico', x: 0.47, y: 0.66, start: S('Tiene'), end: until('El')}, 'doble valor');

// ── 3. Base legal (texto exacto del art. 134, Decisión 486)
add({type: 'lawCard', title: 'Decisión 486 · Comunidad Andina', subtitle: 'Artículo 134', color: 'yellow', x: 0.47, y: 0.66, start: S('El'), end: until('Establece')}, 'norma citada');
add(
  {
    type: 'lawPage',
    source: 'Decisión 486 · Comunidad Andina',
    heading: 'Artículo 134',
    body: 'A efectos de este régimen constituirá marca **cualquier signo que sea apto para distinguir productos o servicios en el mercado**.',
    highlightAt: r(S('cualquier') - S('Establece')),
    x: 0.47,
    y: 0.668,
    scale: 0.9,
    start: S('Establece'),
    end: until('Y', S('mercado')),
  },
  'definición legal',
);

// ── 4. Qué puede ser una marca
const st = S('Y', S('mercado'));
add(
  {
    type: 'signTypes',
    x: 0.47,
    y: 0.665,
    times: {palabra: r(S('palabra') - st), imagen: r(S('imagen') - st), sonido: r(S('sonidos') - st), requisitos: r(S('requisitos') - st)},
    start: st,
    end: until('Por'),
  },
  'palabra · imagen · sonido',
);

// ── 5. Ejemplos
const ej = S('Por');
add({type: 'soundImage', x: 0.47, y: 0.665, times: {sonido: r(S('¿Recuerdas') - ej), imagen: r(S('¿O') - ej), reconoce: r(S('Ya') - ej)}, start: ej, end: until('Es', S('refiere'))}, '¿este sonido? ¿esta imagen?');

// ── 6. Qué te da tu marca
const id = S('Es', S('refiere'));
add(
  {type: 'stepList', title: 'Tu marca es…', steps: ['Identidad', 'Reputación', 'Reconocimiento', 'Confianza en el mercado'], at: [S('identidad'), S('reputacion'), S('Reconocimiento'), S('confianza')].map((t) => r(t - id - 0.05)), x: 0.47, y: 0.668, scale: 0.82, fit: true, start: id, end: until('Pero', id)},
  'valor jurídico',
);
add({type: 'textBadge', text: 'Valor económico', x: 0.47, y: 0.66, start: S('Pero', id), end: until('Ya', S('Pero', id))}, 'giro');
add({type: 'lawCard', title: 'Registro de marca', subtitle: 'La usas en tus productos y servicios', color: 'white', x: 0.47, y: 0.66, start: S('Ya', S('Pero', id)), end: until('Pero', S('registro'))}, 'uso de la marca');

// ── 7. Cómo monetizarla
const au = S('Pero', S('registro'));
add(
  {
    type: 'stepList',
    title: 'Autoriza a terceros',
    steps: ['Licencia', 'Cesión', 'Transferencia', 'Sponsorship', 'Merchandising'],
    at: [S('licencia'), S('cesiones'), S('transferencias'), S('sponsorships'), S('merchandising')].map((t) => r(t - au - 0.05)),
    x: 0.47,
    y: 0.666,
    scale: 0.74,
    fit: true,
    start: au,
    end: until('Así'),
  },
  'contratos sobre la marca',
);

for (const t of [S('Tu', 2.8), S('El'), st, id, au]) overlays.push({type: 'flash', opacity: 0.45, start: r(t - 0.02), end: r(t + 0.14), note: 'transición'});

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
