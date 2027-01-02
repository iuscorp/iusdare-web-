#!/usr/bin/env node
/**
 * Plan de edición — «¿Sabías que cada vez que compras una cerveza… estás pagando un impuesto extra?»
 * Impuesto Selectivo al Consumo (TUO Ley del IGV e ISC, D.S. 055-99-EF: arts. 50 y 53).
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


// ── subtítulos (reglas tolerantes: si el glosario ya corrigió la palabra, se omite)
{
  const F = (fn) => { try { fn(); } catch (err) { console.warn('  regla omitida:', err.message); } };
  const T = (w, txt, after = 0) => F(() => { at(w, after).text = txt; });
  T('Sabías', '¿Sabías');
  T('cerveza', 'cerveza,');
  F(() => replaceRun(at('Carras'), 1, ['cargas']));
  T('gasolina', 'gasolina');
  T('O', 'o');
  T('cigarros', 'cigarros,');
  F(() => replaceRun(at('Está'), 2, ['estás', 'pagando']));
  T('ticket', 'ticket?');
  T('consumo', 'consumo.');
  T('no', 'no,');
  T('IGV', 'IGV.');
  T('distintos', 'distintos.');
  T('compras', 'compras.', S('casi'));
  F(() => { for (const c of e.captions) { if (norm(c.text) === 'graba') c.text = 'grava'; if (norm(c.text) === 'icc') c.text = 'ISC'; if (norm(c.text) === 'igb') c.text = 'IGV'; } });
  T('específicos', 'específicos:');
  T('alcohol', 'alcohol,');
  T('tabaco', 'tabaco,');
  F(() => replaceRun(at('Compostibles'), 2, ['combustibles,']));
  T('Algunos', 'algunos');
  T('Y', 'y', S('vehículos'));
  F(() => replaceRun(at('el', S('hasta')), 2, ['juegos']));
  T('azar', 'azar.');
  T('Por', '¿Por', S('azar'));
  T('qué', 'qué?', S('azar'));
  T('razones', 'razones:');
  T('Y', 'y', S('Estado'));
  T('consumo', 'consumo,', S('desincentivar'));
  T('Porque', 'porque');
  T('dañen', 'dañan');
  T('ambiente', 'ambiente.');
  F(() => replaceRun(at('funciona'), 1, ['función', 'es']));
  T('regulatoria', 'regulatoria.');
  T('ojo', 'ojo,');
  T('Legalmente', 'legalmente');
  T('importador', 'importador.');
  T('asumiendo', 'asumiendo.');
  T('Tú', '¡Tú!', S('asumiendo'));
  T('preso', 'precio');
  T('final', 'final.');
  T('ves', 'veas', S('próxima'));
  T('chela', 'chela,');
  T('Ya', 'ya');
  T('hay', 'ahí', S('sabes'));
  T('Hay', 'hay', S('sabes'));
  T('ves', 'ves.', S('impuesto', S('sabes')));
  T('video', 'video.');
  T('necesitarlo', 'necesitarlo.');
}
for (const c of e.captions) c.emphasis = false;

const P = (o) => ({x: 0.47, y: 0.665, ...o});
const rel = (t0, ws) => ws.map((t) => r(t - t0 - 0.05));

// ── 1. HOOK: cada vez que compras…
{
  const hook = [['cerveza', 'cerveza', 'Cerveza', 320], ['gasolina', 'combustibles', 'Gasolina', 330], ['cigarros', 'tabaco', 'Cigarros', 260]];
  hook.forEach(([w, file, label, cw], k) => {
    const t0 = S(w) - 0.15;
    const t1 = k + 1 < hook.length ? S(hook[k + 1][0]) - 0.2 : until('estás');
    add({type: 'cutout', image: `images/video-20/${file}.png`, x: 0.47, y: 0.69, w: cw, rotate: k % 2 ? 4 : -4, label, start: t0, end: t1}, `foto ${label}`);
  });
}

// ── 2. Qué es
const se = S('Se');
add(P({type: 'lawCard', title: 'Impuesto Selectivo al Consumo', subtitle: 'ISC', color: 'yellow', y: 0.66, start: se, end: until('y', se)}), 'nombre del impuesto');
const ig = S('El', se);
add(P({type: 'lawCard', title: 'IGV', subtitle: 'Grava casi todo lo que compras', color: 'white', y: 0.66, start: ig, end: until('Pero', ig)}), 'IGV');

// ── 3. Qué grava el ISC
const pe = S('Pero', ig);
// fotos de los productos (recorte sin fondo), una por palabra
{
  const items = [['alcohol', 'Alcohol', 430], ['tabaco', 'Tabaco', 380], ['combustibles', 'Combustibles', 470], ['algunos', 'Algunos vehículos', 560], ['juegos', 'Juegos de azar', 520]];
  const files = {alcohol: 'alcohol', tabaco: 'tabaco', combustibles: 'combustibles', algunos: 'vehiculos', juegos: 'azar'};
  items.forEach(([w, label, cw], k) => {
    const t0 = S(w, pe) - 0.08;
    const t1 = k + 1 < items.length ? S(items[k + 1][0], pe) - 0.1 : until('¿Por');
    add({type: 'cutout', image: `images/video-20/${files[w]}.png`, x: 0.47, y: 0.66, w: cw, rotate: k % 2 ? 4 : -4, label, start: t0, end: t1}, `foto ${label}`);
  });
}

// ── 4. Por qué existe
const pq = S('¿Por');
add(P({type: 'stepList', title: 'Dos razones', steps: ['Recaudación del Estado', 'Desincentivar su consumo'], at: rel(pq, [S('recaudación'), S('desincentivar')]), y: 0.668, scale: 0.8, fit: true, start: pq, end: until('porque', pq)}), 'dos razones');
add(P({type: 'textBadge', text: 'Dañan tu salud o el ambiente', y: 0.66, start: S('porque', pq), end: until('Esa')}), 'motivo');
add(P({type: 'textBadge', text: 'Función regulatoria', y: 0.66, start: S('Esa'), end: until('Pero', S('Esa'))}), 'regulatoria');

// ── 5. Quién lo paga (TUO Ley del IGV e ISC, D.S. 055-99-EF, art. 53)
const oj = S('Pero', S('Esa'));
add(P({type: 'lawCard', title: 'Ley del IGV e ISC — Art. 53', subtitle: 'Contribuyente: productor o importador', color: 'yellow', y: 0.66, start: oj, end: until('Pero', oj + 0.5)}), 'contribuyente legal');
const tu = S('¡Tú!', S('asumiendo'));
add(P({type: 'textBadge', text: 'Va incluido en el precio final', y: 0.66, start: S('porque', tu), end: until('Así')}), 'traslado al precio');

for (const t of [se, pe, pq, oj, S('Así')]) overlays.push({type: 'flash', opacity: 0.45, start: r(t - 0.02), end: r(t + 0.14), note: 'transición'});

e.segments.forEach((s, i) => {
  s.framing = ['base', 'subtleIn'][Math.floor(i / 3) % 2];
  s.move = 'slowPush';
});
e.segments[e.segments.length - 1].move = 'none';
overlays.sort((a, b) => a.start - b.start);
e.overlays = overlays;

// palabras de impacto DETRÁS del presentador: fuente wide, rojo de marca
{
  const W = (syllables, start, end, note) => add({type: 'kineticWord', syllables, layout: 'rows', perRow: true, uppercase: true, color: '#E5252A', behindPerson: true, stepFrames: 4, y: syllables.length === 1 ? 0.2 : 0.115, start, end}, note);
  W(['IMPUESTO', 'EXTRA'], S('estás'), until('Se'), 'impuesto oculto');
  W(['NO ES', 'IGV'], S('y', se), until('El', se), 'no es IGV');
  W(['¡TÚ!'], tu, until('Así'), 'tú lo pagas');
  W(['UN IMPUESTO', 'QUE', 'NO VES'], S('hay', S('ahí')), until('Sigue'), 'cierre');
}

// efectos de sonido: paleta ORIGINAL; volumen de la paleta (sin atenuar), más efectos y click/shutter intercalados
{
  const fx = [];
  const add = (name, at, volumeDb) => fx.push({name, at: r(at), volumeDb: volumeDb});
  let alt = 0;
  const tick = (at) => (alt++ % 2 === 0 ? add('click', at, -12) : add('shutter', at + 0.03, -20));
  e.overlays.filter((o) => o.type === 'flash').forEach((o) => add('whoosh', o.start - 0.08, -20));
  const cues = [];
  e.overlays.forEach((o) => {
    if (o.type === 'stepList') (o.at ?? []).forEach((t) => cues.push((o.start > 0 ? o.start : 0) + t));
    if (o.type === 'lawCard') cues.push(o.start + 0.02);
    if (o.type === 'textBadge') add('tap', o.start, -9);
    if (o.type === 'cutout') add('pop', o.start, -3), add('click', o.start + 0.01, -8);
    if (o.type === 'kineticWord') add('whoosh', o.start - 0.06, -18), add('hit', o.start + 0.1, -22);
  });
  cues.sort((a, b) => a - b).forEach(tick);
  add('taco-bell', tu + 0.05, -24);
  add('gear', S('Sigue'), -13);
  add('stamp', oj + 0.05, -16);
  add('ding', S('IGV', se) , -20);
  add('digital', se + 0.05, -18);
  add('riser', S('Así') - 0.6, -22);
  e.sfx = fx.sort((a, b) => a.at - b.at);
}

e.colorPreset = 'none';
fs.writeFileSync(path.join(dir, 'edl.json'), JSON.stringify(e, null, 2));
console.log(`✓ plan: ${overlays.length} recursos`);
