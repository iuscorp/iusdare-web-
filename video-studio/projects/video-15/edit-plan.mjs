#!/usr/bin/env node
/**
 * Plan de edición — Devolución del saldo a favor, PARTE 1 (serie «Manual de supervivencia… ¡o no!, me toca tributar»).
 * node projects/video-15/edit-plan.mjs holo   → grabación de pantalla como holograma (versión 1)
 * node projects/video-15/edit-plan.mjs form   → Formulario 709 animado (versión 2)
 * Sólo motions (sin emojis ni recuadros verdes), subtítulos uniformes, todo en la zona segura de Reels, sin SFX.
 * Lee edl-draft.json (borrador) y escribe edl.json, así se puede volver a aplicar.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const variant = process.argv[2] ?? 'form';
const dir = path.dirname(fileURLToPath(import.meta.url));
const slug = path.basename(dir);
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

// ── segmentos: «tributar» y «¿Hiciste…» van seguidos (si no, se recorta el inicio de «hiciste»)
{
  const i = e.segments.findIndex((s) => s.in < 6.6 && s.out > 6.0);
  if (i >= 0 && e.segments[i + 1] && e.segments[i + 1].in - e.segments[i].out < 0.2) {
    e.segments[i].out = e.segments[i + 1].out;
    e.segments.splice(i + 1, 1);
  }
}

// ── subtítulos: corrección de transcripción
{
  const fix = {supervencia: 'supervivencia', atributar: 'tributar', zonata: 'SUNAT', unat: 'SUNAT', boson: 'buzón', teniente: 'pendiente', clavezol: 'Clave SOL', siga: 'sigue', solicito: 'solicitud', dna: 'DNI'};
  for (const c of e.captions) if (fix[norm(c.text)]) c.text = fix[norm(c.text)];
  for (const c of e.captions) if (c.text === 'las' && e.captions[e.captions.indexOf(c) + 1]?.text === 'SUNAT') c.text = 'la';
  const fav = e.captions.filter((c) => norm(c.text) === 'favor');
  for (const c of fav) {
    const prev = e.captions[e.captions.indexOf(c) - 1];
    if (prev && norm(prev.text) === 'saldo') c.text = 'a favor';
  }
  const la = e.captions.find((c) => norm(c.text) === 'la' && c.start > 5 && c.start < 6.2);
  if (la) la.text = '¿Hiciste la';
  at('pagaste').text = 'pagaste?';
  at('Eso', S('acaso')).text = '¿Eso';
  at('todo').text = 'todo?';
  at('que', S('Pero')).text = '¿qué';
  at('pasa').text = 'pasa?';
}
for (const c of e.captions) c.emphasis = false;
const until = (w, after = 0) => S(w, after) - 0.03;

// ── 1. INTRO de serie (estilo del reel: rotulador + cursiva en arco + logo SUNAT); la intro dice el texto: sin subtítulo encima
const introEnd = S('Hiciste la') - 0.03;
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

// ── 2. Planteamiento
add({type: 'textBadge', text: 'Saldo a favor', x: 0.47, y: 0.66, start: S('Puedes'), end: until('Primero')}, 'la idea clave');

// ── 3. Los pasos en SUNAT: holograma de la grabación (v1) o formulario 709 animado (v2)
const pasosIni = S('Primero') - 0.05;
const pasosFin = S('Pero', S('acaso')) - 0.05;
if (variant === 'holo') {
  add({type: 'holoScreen', src: 'footage/video-15/screen.mp4', x: 0.25, y: 0.56, w: 0.38, playbackRate: r(Math.min(1.2, 14.3 / (pasosFin - pasosIni))), start: pasosIni, end: pasosFin}, 'grabación de pantalla (sin datos personales) como holograma');
} else {
  // transición a pantalla completa sobre el fondo de la serie mientras sigue la narración
  add(
    {
      type: 'tramite709',
      bg: 'footage/video-15/bg.jpg',
      title: 'Paso a paso',
      times: {
        form: r(S('709') - pasosIni),
        presentar: r(S('presentes') - pasosIni),
        link: r(S('enlace') - pasosIni),
        categoria: r(S('primera') - pasosIni - 0.2),
        constancia: r(S('constancia', S('sistema')) - pasosIni),
        guardar: r(S('guardar') - pasosIni),
      },
      start: pasosIni,
      end: pasosFin,
    },
    'oficina SUNAT → Formulario Virtual 709 a pantalla completa',
  );
  // subtítulos abajo, fijos, mientras no se ve a la presentadora
  for (const c of e.captions) if (c.start >= pasosIni && c.start < pasosFin) c.y = 0.77;
}

// ── 4. Giro: ¿eso es todo? → NO
add({type: 'textBadge', text: '¿Eso es todo?', x: 0.47, y: 0.62, start: S('Pero', S('acaso')), end: until('No', S('todo?'))}, 'pregunta');
add({type: 'rubberStamp', lines: ['NO'], rotate: -6, x: 0.47, y: 0.6, start: S('No', S('todo?')), end: until('Luego', S('No', S('todo?')))}, 'respuesta');

// ── 5. Qué pasa después
const lu = S('Luego', S('todo?'));
add({type: 'stepList', title: 'Después de tu solicitud', steps: ['SUNAT la evalúa', 'Te notifica a tu buzón electrónico', 'Resuelve tu solicitud'], at: [lu, S('notificara'), S('resuelva')].map((t) => r(t - lu - 0.05)), x: 0.47, y: 0.63, start: lu, end: until('Pero', lu)}, 'lo que sigue');
add({type: 'lawCard', title: 'SUNAT Operaciones en Línea', subtitle: 'Revísalo siempre con tu Clave SOL', color: 'yellow', x: 0.47, y: 0.66, start: S('olvides') - 0.2, end: until('Asi')}, 'estar pendiente');

// ── flashes de transición
for (const t of [introEnd + 0.03, lu]) overlays.push({type: 'flash', opacity: 0.5, start: r(t - 0.02), end: r(t + 0.14), note: 'transición'});

// ── encuadres: slowPush continuo; cambio suave cada ~3 planos; CTA en base
const looks = ['base', 'subtleIn'];
let k = 0;
e.segments.forEach((s, i) => {
  s.framing = looks[Math.floor(i / 3) % 2];
  s.move = 'slowPush';
});
e.segments[e.segments.length - 1].framing = 'base';
e.segments[e.segments.length - 1].move = 'none';

overlays.sort((a, b) => a.start - b.start);
e.overlays = overlays;
e.sfx = [];
e.colorPreset = 'none';
fs.writeFileSync(path.join(dir, 'edl.json'), JSON.stringify(e, null, 2));
console.log(`✓ plan ${variant}: ${overlays.length} recursos`);
