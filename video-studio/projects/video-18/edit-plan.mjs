#!/usr/bin/env node
/**
 * Plan de edición — «¿Te puedes divorciar de tu pareja si no quiere?» (caso Angelina Jolie y Brad Pitt).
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

// ── subtítulos: corrección de transcripción
{
  const fix = {conjugues: 'cónyuges', conyugues: 'cónyuges', allení: 'Angelina', alleni: 'Angelina', ayeni: 'Angelina', yolie: 'Jolie', yoli: 'Jolie', jodizarmente: 'judicialmente', afirmar: 'firmar', afirmarlo: 'firmarlo', tomo: 'tomó', 8: 'ocho', 6: 'seis', tenian: 'tenían', tenia: 'se niega', necesita: 'necesitas', quieres: 'quieres?', quiere: 'quiere?'};
  for (const c of e.captions) {
    const k = norm(c.text);
    if (fix[k] || fix[c.text.toLowerCase()]) c.text = fix[k] ?? fix[c.text.toLowerCase()];
  }
  // minúscula a mitad de frase (las frases empiezan en: ¿Te, Te, Después, Pero, En, Un, Así, Por, Les, Brad, Y ojo)
  const starts = new Set(['te', 'despues', 'en', 'un', 'asi', 'por', 'les', 'brad', 'angelina', 'jolie', 'pitt']);
  const midStart = [S('Pero'), S('Y', S('hijos') - 2)];
  for (const c of e.captions) {
    const k = norm(c.text);
    if (/^[A-ZÁÉÍÓÚ]/.test(c.text) && !starts.has(k) && !midStart.some((t) => Math.abs(t - c.start) < 1e-6) && c.start > 0.05) c.text = c.text[0].toLowerCase() + c.text.slice(1);
  }
  at('Te').text = '¿Te';
  at('Después').text = 'Después';
}
for (const c of e.captions) c.emphasis = false;

const P = (o) => ({x: 0.47, y: 0.665, ...o});

// ── 1. HOOK
const cuento = S('cuento');
add(P({type: 'textBadge', text: '¿Divorcio sin su firma?', y: 0.66, start: 0, end: cuento - 0.25}), 'pregunta del hook');
add(P({type: 'lawCard', title: 'Caso real', subtitle: 'Angelina Jolie y Brad Pitt', color: 'white', y: 0.66, start: cuento - 0.2, end: until('Después')}), 'caso');

// ── 2. Historia: boda → pide el divorcio → él no firma
const dp = S('Después');
add(P({type: 'timeline', scale: 0.92, points: [{label: '2014', sub: 'Se casan'}, {label: '2016', sub: 'Pide el divorcio'}], at: [0.1, r(S('Angelina', dp) - dp)], start: dp, end: until('Pero')}), 'dos años de casados');
const pe = S('Pero');
add(P({type: 'signRefusal', times: {sign: 0.15, refuse: r(S('firmarlo', pe) - pe - 0.1)}, start: pe, end: until('En', pe)}), 'él se niega a firmar');

// ── 3. Base legal
const en = S('En', pe);
add(P({type: 'lawCard', title: 'Código Civil peruano', subtitle: 'Divorcio por separación de hecho', color: 'yellow', y: 0.66, start: en, end: S('negativa') - 0.03}), 'nuestra legislación');
add(P({type: 'verdictStamp', text: 'Su «no» no lo impide', tone: 'ok', y: 0.64, start: S('negativa'), end: until('Un')}), 'la negativa no impide el divorcio');
const juez = S('Un');
add(
  P({
    type: 'lawPage',
    source: 'Código Civil · Artículo 333',
    heading: 'Inciso 12',
    body: 'La **separación de hecho** de los cónyuges durante un período ininterrumpido de **dos años**. Dicho plazo será de **cuatro años** si los cónyuges tuviesen hijos menores de edad.',
    highlightAt: r(S('separación', juez) - juez),
    y: 0.664,
    scale: 0.82,
    start: juez,
    end: until('Así'),
  }),
  'texto exacto del art. 333.12 (incluye el plazo de 4 años con hijos menores)',
);
add(P({type: 'textBadge', text: 'No necesitas su permiso', y: 0.66, start: S('Así'), end: until('Por')}), 'giro');

// ── 4. El caso en el tiempo
const pej = S('Por');
add(P({type: 'timeline', scale: 0.92, points: [{label: '2016', sub: 'Se separan'}, {label: '+2 años', sub: 'Separados'}], at: [0.1, r(S('más', pej) - pej - 0.1)], start: pej, end: until('Angelina', S('separados'))}), 'más de dos años separados');
const sol = S('Angelina', S('separados'));
add(P({type: 'lawCard', title: 'Demanda judicial', subtitle: 'Divorcio por separación de hecho', color: 'white', y: 0.66, start: sol, end: until('Les')}), 'lo pide ante el juez');
const les = S('Les');
add(
  P({type: 'timeline', scale: 0.92, points: [{label: '2016', sub: 'Separación'}, {label: '2024', sub: 'Acuerdo final'}], at: [0.05, r(S('ocho') - les)], span: {from: 0, to: 1, label: '8 años', at: r(S('ocho') - les + 0.25)}, start: les, end: until('Brad', les)}),
  'ocho años de peleas legales',
);

// ── 5. Qué puede hacer el otro
const bp = S('Brad', les);
add(P({type: 'stepList', title: 'El otro cónyuge…', steps: ['Puede defenderse', 'No puede impedirlo'], at: [0, r(S('no', bp) - bp - 0.05)], y: 0.668, scale: 0.86, fit: true, start: bp, end: until('Y', S('acuerdo', bp))}), 'defenderse sí, impedirlo no');

// ── 6. Consecuencias con hijos
const ojo = S('Y', S('acuerdo', bp));
add(P({type: 'stepList', title: 'Con 6 hijos se decide…', steps: ['Alimentos', 'Tenencia', 'Patrimonio'], at: [S('alimentos'), S('tenencia'), S('patrimonio')].map((t) => r(t - ojo - 0.05)), y: 0.668, scale: 0.86, fit: true, start: ojo, end: e.captions[e.captions.length - 1].end + 0.3}), 'consecuencias');

for (const t of [dp, en, pej, bp, ojo]) overlays.push({type: 'flash', opacity: 0.45, start: r(t - 0.02), end: r(t + 0.14), note: 'transición'});

e.segments.forEach((s, i) => {
  s.framing = ['base', 'subtleIn'][Math.floor(i / 3) % 2];
  s.move = 'slowPush';
});
e.segments[e.segments.length - 1].move = 'none';
overlays.sort((a, b) => a.start - b.start);
e.overlays = overlays;
e.sfx = [];
e.colorPreset = 'none';
fs.writeFileSync(path.join(dir, 'edl.json'), JSON.stringify(e, null, 2));
console.log(`✓ plan: ${overlays.length} recursos`);
