#!/usr/bin/env node
/**
 * Plan de edición — «¿Cómo hacen los criminales para que el dinero sucio parezca limpio?»
 * Lavado de activos: colocación, estratificación, integración. D. Leg. 1106 (pena de 8 a 15 años),
 * sujetos obligados a reportar operaciones sospechosas a la UIF-Perú.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const e = JSON.parse(fs.readFileSync(path.join(dir, 'edl-draft.json'), 'utf8'));
const norm = (w) => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ]/g, '');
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
  const quiet = (t) => { const k = Math.floor(t / L.hop); const w = L.db.slice(Math.max(0, k - 3), k + 4).sort((x, y) => x - y); return (w[3] ?? -99) < -37; };
  const deep = (t) => { const k = Math.floor(t / L.hop); const w = L.db.slice(Math.max(0, k - 3), k + 4).sort((x, y) => x - y); return (w[3] ?? -99) < -50; };
  const medDb = (t) => { const k = Math.floor(t / L.hop); const w = L.db.slice(Math.max(0, k - 3), k + 4).sort((x, y) => x - y); return w[3] ?? -99; };
  const silent = (t) => (L.db[Math.floor(t / L.hop)] ?? -99) < -45; // bordes: no comerse finales suaves
  const PAD = 0.04, MIN_GAP = 0.12, step = L.hop;
  const old = e.segments.map((s) => ({...s}));
  const segs = [];
  // palabras en tiempo fuente: una pausa interna nunca corta dentro de una palabra (voz que baja al final)
  const os = []; { let acc = 0; for (const s of old) { os.push(acc); acc += s.out - s.in; } }
  const words = e.captions.map((c) => { let k = os.findLastIndex((x) => x <= c.start + 1e-6); if (k < 0) k = 0; const a0 = old[k].in + (c.start - os[k]); return [a0, a0 + Math.min(c.end - c.start, 0.075 * norm(c.text).length + 0.08)]; }); // whisper estira palabras sobre las pausas: se limita por su largo
  const inWord = (t, u) => words.some(([w0, w1]) => t < w1 - 0.04 && u > w0 + 0.04);
  for (const s of old) {
    let a = s.in, b = s.out;
    // bordes: fuera lo que es silencio o ruido de sala (mediana < −41 dB), pero nunca dentro de una palabra
    const edge = (t) => silent(t) || (medDb(t) < -41 && !inWord(t, t + step));
    while (a < b - 0.1 && edge(a)) a += step;
    while (b > a + 0.1 && edge(b - step)) b -= step;
    a = Math.max(s.in, a - PAD); b = Math.min(s.out, b + PAD);
    let cur = a;
    for (let t = a + PAD; t < b - PAD; ) {
      if (quiet(t)) {
        let u = t; while (u < b && quiet(u)) u += step;
        // dentro de una palabra solo se corta silencio real (< −50 dB), no una voz que baja
        if (inWord(t + PAD, u - PAD)) { let t2 = t; while (t2 < u && !deep(t2)) t2 += step; let u2 = t2; while (u2 < u && deep(u2)) u2 += step; if (u2 - t2 >= MIN_GAP && u2 < b - PAD) { if (t2 + PAD - cur >= 0.15) segs.push({...s, in: r(cur), out: r(t2 + PAD)}); cur = u2 - PAD; } t = u; continue; }
        if (u - t >= MIN_GAP && u < b - PAD) { if (t + PAD - cur >= 0.15) segs.push({...s, in: r(cur), out: r(t + PAD)}); cur = u - PAD; }
        t = u;
      } else t += step;
    }
    segs.push({...s, in: r(cur), out: r(b)});
  }
  // cortes forzados en fuente: resto de «o fraccion…» que el borrador pega antes de «haciendo»
  // «sospechosamente» y «que» sueltos sin el «exitosos» (ese lo dijo la voz fuera de cámara)
  const CUT = [[311.8, 312.2], [317.76, 318.4]];
  for (const [c0, c1] of CUT) {
    for (let i = segs.length - 1; i >= 0; i--) {
      const s = segs[i];
      if (s.in >= c0 && s.out <= c1) segs.splice(i, 1);
      else if (s.in < c1 && s.out > c1 && s.in >= c0) s.in = c1;
      else if (s.in < c0 && s.out > c0 && s.out <= c1) s.out = c0;
    }
  }
  // clips sueltos de menos de 0,19 s (restos de una palabra repetida o ruido): fuera
  // (si está pegado en fuente al plano siguiente, se une a él: es el inicio de la misma frase)
  for (let i = segs.length - 1; i >= 0; i--) {
    if (segs[i].out - segs[i].in >= 0.19) continue;
    const nx = segs[i + 1];
    if (nx && nx.in - segs[i].out >= 0 && nx.in - segs[i].out < 0.12) { nx.in = segs[i].in; nx.note = segs[i].note + ' ' + nx.note; }
    segs.splice(i, 1);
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
    let acc = 0; for (const s of segs) { if (s.id && s.note.includes(old[k].note) && src >= s.in - 1e-6 && src <= s.out + 1e-6) return acc + (src - s.in); acc += s.out - s.in; }
    return null;
  };
  // palabras de planos eliminados se descartan (no se apilan sobre el siguiente)
  e.captions = e.captions.filter((c) => { let a0 = mapT((c.start + c.end) / 2) ?? mapT(c.end - 0.02);
    if (a0 === null) { // palabra cuyo plano diminuto se quitó: si el plano siguiente empieza enseguida en fuente, la palabra está ahí
      const src = toSrc(c.end); const nx = segs.find((x) => x.in >= src - 0.3 && x.in - src < 0.5);
      if (!nx) return false; a0 = toOut(nx.in); c.start = a0; c.end = a0 + 0.2; return true;
    } const st = mapT(c.start) ?? Math.max(0, a0 - 0.1); const en = mapT(c.end) ?? st + (c.end - c.start); c.start = r(st); c.end = r(Math.max(st + 0.08, en)); return true; });
  e.segments = segs;
  console.log(`  silencios: ${before.toFixed(2)} s → ${segs.reduce((x, s) => x + s.out - s.in, 0).toFixed(2)} s, ${old.length} → ${segs.length} planos`);
}

// ── subtítulos
{
  const F = (fn) => { try { fn(); } catch (err) { console.warn('  regla omitida:', err.message); } };
  const T = (w, txt, after = 0) => F(() => { at(w, after).text = txt; });
  const DEL = (w, after = 0) => F(() => { e.captions.splice(e.captions.indexOf(at(w, after)), 1); });
  T('Cómo', '¿Cómo');
  T('limpio', 'limpio');
  T('Utilizando', 'utilizando');
  T('pasos', 'pasos?');
  T('haciendo', 'haciendo.', S('estás'));
  T('uno', '1:');
  F(() => replaceRun(at('Con', S('Paso')), 2, ['colocación.']));
  F(() => { for (const c of e.captions) { if (norm(c.text) === 'diner') c.text = 'dinero'; } });
  T('sistema', 'sistema,');
  T('Haciendo', 'haciendo', S('sistema,'));
  T('Para', 'para', S('fraccionados'));
  T('bancos', 'bancos.', S('atención'));
  T('veces', 'veces', S('sabes'));
  F(() => replaceRun(at('llegan'), 1, ['llegan', 'yapes']));
  T('numeros', 'números');
  T('desconocidos', 'desconocidos,');
  F(() => { const w = e.captions.find((c) => /^pi.*ndote$/i.test(norm(c.text)) || norm(c.text) === 'piendote'); const i = e.captions.indexOf(w); const j = e.captions.findIndex((c, k) => k > i && norm(c.text) === 'numero'); replaceRun(w, j - i + 1, ['pidiéndote', 'que', 'lo', 'devuelvas', 'a', 'otro', 'número.']); });
  F(() => { const y = at('yapes'); const n = e.captions[e.captions.indexOf(y) + 1]; if (norm(n.text) === 'ya') e.captions.splice(e.captions.indexOf(n), 1); });
  T('Ya', 'ya', S('veces,', S('mil')));
  T('dos', '2:');
  T('Estratificación', 'estratificación.');
  T('complicado', 'complicado,');
  T('sencillo', 'sencillo.');
  F(() => replaceRun(at('desintrodución'), 1, ['vez', 'introducido']));
  T('al', 'el', S('introducido'));
  T('del', 'al', S('introducido'));
  T('sistema', 'sistema,', S('introducido'));
  T('la', 'lo', S('que', S('introducido')));
  T('un', 'una', S('mil'));
  T('veces', 'veces,', S('mil'));
  F(() => replaceRun(at('transferencias'), 1, ['transferencias', 'entre']));
  T('empresas', 'empresas,');
  T('Ya', 'ya', S('veces,'));
  T('simuladas', 'simuladas');
  T('Y', 'y', S('simuladas'));
  T('criptomonedas', 'criptomonedas.');
  T('racer', 'rastrear');
  T('origen', 'origen.');
  T('3', '3:');
  T('Integración', 'integración.');
  DEL('es', S('integración.'));
  T('negocios', 'negocios,');
  T('depas', 'depas');
  T('Regresa', 'regresa');
  F(() => replaceRun(at('las', S('regresa')), 1, ['a', 'las']));
  T('ladrón', 'ladrón,');
  F(() => { const c = at('Con', S('ladrón,')); const n = e.captions[e.captions.indexOf(c) + 1]; if (norm(n.text) === 'con') e.captions.splice(e.captions.indexOf(n), 1); c.text = 'con'; });
  T('cuarta', 'coartada');
  T('estos', 'esto', S('coartada'));
  T('son', 'es', S('coartada'));
  T('frutos', 'fruto');
  T('Que', 'que', S('fruto'));
  T('visto', 'visto,', S('fruto'));
  T('O', 'o', S('fruto'));
  T('muevan', 'muevan.');
  T('Acaso', '¿Acaso');
  T('Perú', 'Perú?');
  T('Pues', 'Pues');
  T('no', 'no,', S('Pues'));
  T('Dado', 'dado');
  e.captions = e.captions.filter((c) => c.text !== '-1');
  T('Perú', 'Perú,', S('UIF'));
  T('Bancos', 'bancos,', S('UIF'));
  T('notarios', 'notarios,');
  T('casa', 'casas');
  T('cambio', 'cambio,');
  T('Inmobiliarias', 'inmobiliarias');
  T('Ya', 'y', S('inmobiliarias'));
  T('Están', 'están');
  T('sospechosas', 'sospechosas.');
  T('eso', 'eso,', S('sospechosas.'));
  F(() => replaceRun(at('aprecia'), 2, ['ofrecen']));
  T('cuenta', 'cuenta');
  F(() => replaceRun(at('Ofigurar'), 1, ['o', 'figurar']));
  F(() => replaceRun(at('ven'), 1, ['dueño', 'de']));
  T('conoces', 'conoces,');
  T('No', 'no', S('conoces,'));
  T('favor', 'favor,');
  T('Es', 'es', S('favor,'));
  F(() => replaceRun(at('lavado', S('favor,')), 1, ['lavado', 'de']));
  T('activos', 'activos.', S('favor,'));
  T('prisión', 'prisión.');
  F(() => replaceRun(at('se', S('prisión.')), 2, ['es', 'el', 'lavado', 'de']));
  T('activos', 'activos.', S('prisión.'));
  T('tengo', 'ten');
  T('piden', 'pidan', S('depositen'));
  T('cuenta', 'cuenta.', S('deposites'));
  T('vocare', 'Vocare');
  T('Para', 'para', S('Iuris'));
  T('Y', 'y', S('derechos'));
  T('obligaciones', 'obligaciones.');
}
for (const c of e.captions) c.emphasis = false;

const rel = (t0, ws) => ws.map((t) => r(t - t0 + 0.05));
const paso1 = S('Paso'), paso2 = S('Paso', paso1 + 1), paso3 = S('Paso', paso2 + 1);
// pasos como motion arriba de la presentadora (línea de tiempo que se va completando)
const PTS = [{label: '1', sub: 'Colocación'}, {label: '2', sub: 'Estratificación'}, {label: '3', sub: 'Integración'}];
[paso1, paso2, paso3].forEach((p, k) => {
  // la línea se queda mientras explica el paso, hasta la siguiente palabra roja
  const endT = [() => until('yapes'), () => until('mil'), () => until('regresa')][k]();
  add({type: 'timeline', x: 0.5, y: 0.19, scale: 1.05, width: 640, points: PTS, at: [0, 1, 2].map((j) => (j < k ? 0.05 : j === k ? r(S(['1:', '2:', '3:'][k], p) - p + 0.05) : 999)), start: p - 0.05, end: endT}, `paso ${k + 1}`);
});

const ac = S('¿Acaso');
const asi = S('Así', S('prisión.'));
for (const t of [paso1, paso2, paso3, ac, asi, S('Sigue')]) overlays.push({type: 'flash', opacity: 0.45, start: r(t - 0.02), end: r(t + 0.14), note: 'transición'});

e.segments.forEach((s, i) => { s.framing = ['base', 'subtleIn'][Math.floor(i / 3) % 2]; s.move = 'slowPush'; });
e.segments[e.segments.length - 1].move = 'none';

// palabras rojas detrás de la presentadora (grandes, centradas); los datos van aquí
{
  const W = (syllables, start, end, note) => add({type: 'kineticWord', syllables, layout: 'rows', perRow: true, uppercase: true, color: '#E5252A', behindPerson: true, keepCaptions: true, stepFrames: 4, y: syllables.length === 1 ? 0.2 : 0.15, start, end}, note);
  W(['¿DINERO', 'SUCIO?'], S('dinero'), until('utilizando'), 'gancho');
  W(['3 PASOS'], S('tres'), until('Y'), 'tres pasos');
  W(['¿YA LO', 'HACES?'], S('ya', S('vez')), until('Paso'), 'ya lo haces');
  W(['YAPES DE', 'DESCONOCIDOS'], S('yapes'), until('Paso', S('yapes')), 'yapes');
  W(['MIL Y UNA', 'VECES'], S('mil'), until('ya', S('mil')), 'mil veces');
  W(['CRIPTO'], S('criptomonedas.'), until('Todo'), 'cripto');
  W(['REGRESA', 'LIMPIO'], S('regresa'), until('a', S('regresa')), 'regresa limpio');
  W(['¿TAN', 'FÁCIL?'], S('tan', ac), until('Pues'), 'tan fácil');
  W(['UIF PERÚ'], S('UIF'), until('notarios'), 'UIF');
  W(['LAVADO DE', 'ACTIVOS'], S('es', S('favor,')), until('Y', S('favor,')), 'lavado de activos');
  W(['8 A 15 AÑOS', 'DE PRISIÓN'], S('8'), until('Así', S('8')), 'pena');
  W(['CUIDADO'], S('cuidado'), until('Sigue'), 'cuidado');
}
overlays.sort((a, b) => a.start - b.start);
e.overlays = overlays;

// efectos de sonido (paleta original)
{
  const fx = [];
  const add = (name, at, volumeDb) => fx.push({name, at: r(at), volumeDb});
  let alt = 0;
  const tick = (at) => (alt++ % 2 === 0 ? add('click', at, -12) : add('shutter', at + 0.03, -20));
  // el pop tras el whoosh solo en las palabras rojas clave; en las demás, solo el whoosh
  const POP = new Set(); // sin pop: solo el whoosh (pedido del usuario)
  const cues = [];
  e.overlays.forEach((o) => {
    if (o.type === 'flash') add('whoosh', o.start - 0.08, -20);
    if (o.type === 'timeline') cues.push(o.start + o.at[o.at.length - 1]);
    if (o.type === 'kineticWord') add('whoosh', o.start - 0.06, -18), (POP.has(o.note) && add('pop', o.start + 0.1, -20));
  });
  cues.sort((a, b) => a - b).forEach(tick);
  add('wrong-buzzer', S('Pues') + 0.05, -24);
  add('ding', S('UIF') + 0.05, -20);
  add('stamp', S('8') + 0.05, -16);
  add('riser', asi - 0.6, -22);
  add('gear', S('Sigue'), -13);
  e.sfx = fx.sort((a, b) => a.at - b.at);
}

// subtítulos siempre visibles: con palabras rojas o la línea de tiempo arriba, bajan al pecho
for (const c of e.captions) {
  if (e.overlays.some((o) => (o.type === 'kineticWord' || o.type === 'timeline') && c.start < o.end && c.end > o.start)) c.y = 0.6;
}

e.colorPreset = 'none';
fs.writeFileSync(path.join(dir, 'edl.json'), JSON.stringify(e, null, 2));
console.log(`✓ plan: ${e.overlays.length} recursos, ${e.sfx.length} sfx`);
