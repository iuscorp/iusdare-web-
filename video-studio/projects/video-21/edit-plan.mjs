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

// ── recorte de silencios: colas de cada plano ≤ 0,05 s y pausas internas ≥ 0,18 s fuera
{
  const L = JSON.parse(fs.readFileSync(path.join(dir, 'analysis', 'loudness-10ms.json'), 'utf8'));
  // pausa interna: mediana de 70 ms bajo −40 dB (ignora picos sueltos de ruido de fondo)
  const quiet = (t) => { const k = Math.floor(t / L.hop); const w = L.db.slice(Math.max(0, k - 3), k + 4).sort((x, y) => x - y); return (w[3] ?? -99) < -40; };
  const silent = (t) => (L.db[Math.floor(t / L.hop)] ?? -99) < -50; // bordes: no comerse finales suaves
  const PAD = 0.05, MIN_GAP = 0.18, step = L.hop;
  const old = e.segments.map((s) => ({...s}));
  const segs = [];
  for (const s of old) {
    let a = s.in, b = s.out;
    while (a < b - 0.1 && silent(a)) a += step;
    while (b > a + 0.1 && silent(b - step)) b -= step;
    a = Math.max(s.in, a - PAD); b = Math.min(s.out, b + PAD);
    let cur = a;
    for (let t = a + PAD; t < b - PAD; ) {
      if (quiet(t)) {
        let u = t; while (u < b && quiet(u)) u += step;
        if (u - t >= MIN_GAP && u < b - PAD) { if (t + PAD - cur >= 0.15) segs.push({...s, in: r(cur), out: r(t + PAD)}); cur = u - PAD; }
        t = u;
      } else t += step;
    }
    segs.push({...s, in: r(cur), out: r(b)});
  }
  // voz fuera de cámara («¿sí o no?» tras «legislación» y un murmullo antes de «Las playas»): fuera
  const CUT = [[57.24, 57.45], [61.45, 62.08]];
  for (let i = segs.length - 1; i >= 0; i--) {
    const s = segs[i];
    for (const [c0, c1] of CUT) {
      if (s.in >= c0 && s.out <= c1) { segs.splice(i, 1); break; }
      if (s.in < c0 && s.out > c0) s.out = c0;
      else if (s.in < c1 && s.out > c1) s.in = c1;
    }
  }
  segs.forEach((s, i) => { s.id = `s${String(i + 1).padStart(2, '0')}`; });
  const toSrc = (t) => { let acc = 0; for (const s of old) { const d = s.out - s.in; if (t <= acc + d + 1e-6) return s.in + (t - acc); acc += d; } return old.at(-1).out; };
  const toOut = (src) => { let acc = 0; for (const s of segs) { if (src < s.in) return acc; if (src <= s.out) return acc + (src - s.in); acc += s.out - s.in; } return acc; };
  const before = old.reduce((x, s) => x + s.out - s.in, 0);
  // cada palabra se asigna según su fuente (los segmentos antiguos pueden solaparse en fuente → usar el índice del plano)
  const oldStarts = []; { let acc = 0; for (const s of old) { oldStarts.push(acc); acc += s.out - s.in; } }
  const mapT = (t) => {
    let k = oldStarts.findLastIndex((x) => x <= t + 1e-6); if (k < 0) k = 0;
    const src = old[k].in + (t - oldStarts[k]);
    let acc = 0; for (const s of segs) { if (s.id && s.note === old[k].note && src >= s.in - 1e-6 && src <= s.out + 1e-6) return acc + (src - s.in); acc += s.out - s.in; }
    return toOut(src);
  };
  for (const c of e.captions) { c.start = r(mapT(c.start)); c.end = r(Math.max(c.start + 0.08, mapT(c.end))); }
  e.segments = segs;
  console.log(`  silencios: ${before.toFixed(2)} s → ${segs.reduce((x, s) => x + s.out - s.in, 0).toFixed(2)} s, ${old.length} → ${segs.length} planos`);
}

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
let nL = 0;
// alterna: se escribe (typing) / el cursor arrastra la caja y la deja
const L = (text, start, end, note) => add({type: 'selectionLabel', text, cursor: true, mode: nL++ % 2 === 0 ? 'type' : 'drag', color: '#FFE61B', hideCaptions: true, x: 0.5, y: 0.2, start: start - 0.05, end}, note);
const se = S('Pero', S('residentes'));
const leg = S('Según', S('Propietarios'));
const cy = S('¿Y', S('metros'));
const nr = S('No', S('sombrilla'));
const pt = S('Pero', S('Asia'));
const g = S('Grábalo,');
const rel = (t0, ws) => ws.map((t) => r(t - t0 + 0.05));
// pasos 1-2-3 como motion (línea de tiempo) arriba de la presentadora
add({type: 'timeline', x: 0.5, y: 0.19, scale: 1.35, points: [{label: '1', sub: 'Grábalo'}, {label: '2', sub: 'Ubicación'}, {label: '3', sub: 'Muni y SBN'}], at: rel(g, [g + 0.05, S('anota'), S('avisa')]), start: g - 0.05, end: until('Comprar')}, 'qué hacer');
const ac = S('Así');
const cta = S('Así', S('mito'));
for (const t of [se, leg, nr, pt, cy, ac, cta]) overlays.push({type: 'flash', opacity: 0.45, start: r(t - 0.02), end: r(t + 0.14), note: 'transición'});

e.segments.forEach((s, i) => { s.framing = ['base', 'subtleIn'][Math.floor(i / 3) % 2]; s.move = 'slowPush'; });
e.segments[e.segments.length - 1].move = 'none';
overlays.sort((a, b) => a.start - b.start);
e.overlays = overlays;

// palabras rojas detrás del presentador
{
  const W = (syllables, start, end, note) => add({type: 'kineticWord', syllables, layout: 'rows', perRow: true, uppercase: true, color: '#E5252A', behindPerson: true, keepCaptions: true, stepFrames: 4, y: syllables.length === 1 ? 0.2 : 0.15, start, end}, note);
  W(['¿PLAYA', 'PRIVADA?'], 0.05, until('Te'), 'hook');
  W(['¿SEGÚN', 'QUIÉN?'], se, until('Según', S('Propietarios')), 'según quién');
  W(['EN 2022', '29 PLAYAS', '18 SIN ACCESO'], S('en', S('raro:')), until('Pero', S('Asia')), 'dato 2022');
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
    if (o.type === 'timeline') (o.at ?? []).forEach((t) => cues.push(o.start + Math.max(0, t)));
    if (o.type === 'selectionLabel') o.mode === 'type' ? add('type', o.start + 0.02, -20) : (add('click-soft', o.start + 0.1, -10), add('click', o.start + 0.68, -12));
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

// subtítulos siempre visibles: mientras hay palabras rojas o la línea de tiempo arriba, bajan al pecho (no tapan la cara)
for (const c of e.captions) {
  if (e.overlays.some((o) => (o.type === 'kineticWord' || o.type === 'timeline') && c.start < o.end && c.end > o.start)) c.y = 0.6;
}
e.colorPreset = 'none';
fs.writeFileSync(path.join(dir, 'edl.json'), JSON.stringify(e, null, 2));
console.log(`✓ plan: ${e.overlays.length} recursos, ${e.sfx.length} sfx`);
