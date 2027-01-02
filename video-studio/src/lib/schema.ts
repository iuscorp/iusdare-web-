import {z} from 'zod';

/**
 * EDL (Edit Decision List) de Vocare Iuris.
 * Es el único "contrato" entre el análisis, el canvas y el render:
 *   scripts/draft-edl.mjs  → genera  projects/<slug>/edl.json
 *   scripts/canvas.mjs     → lo visualiza para aprobación
 *   scripts/render.mjs     → lo renderiza con la composición VocareEdit
 * Tiempos de `segments` = segundos del archivo fuente.
 * Tiempos de `captions`, `overlays`, `sfx` = segundos de la línea de tiempo FINAL.
 */

export const framingPresetSchema = z.enum(['base', 'subtleIn', 'subtleOut', 'punchIn', 'crash']);

export const framingSchema = z.union([
  framingPresetSchema,
  z.object({scale: z.number(), x: z.number().default(0), y: z.number().default(0)}),
]);

export const narrativeRoleSchema = z.enum([
  'hook',
  'reveal',
  'context',
  'legal-basis',
  'translation',
  'build-up',
  'twist',
  'steps',
  'recap',
  'cta',
]);

export const segmentSchema = z.object({
  id: z.string(),
  in: z.number(),
  out: z.number(),
  role: narrativeRoleSchema.optional(),
  framing: framingSchema.default('base'),
  /** animación de cámara dentro del segmento */
  move: z.enum(['none', 'crash', 'slowPush', 'settle', 'snap']).default('none'),
  note: z.string().optional(),
});

export const captionSchema = z.object({
  text: z.string(),
  start: z.number(),
  end: z.number(),
  emphasis: z.boolean().default(false),
  /** quién habla (clave de edl.headTracks): el subtítulo sigue la cabeza de esa persona */
  who: z.string().optional(),
  /** posición vertical 0–1 (por defecto CAPTION.defaultY) */
  y: z.number().optional(),
});

const base = {
  start: z.number(),
  end: z.number(),
  x: z.number().optional(),
  y: z.number().optional(),
  /** se dibuja DETRÁS del presentador (requiere edl.personMatte, scripts/matte.mjs) */
  behindPerson: z.boolean().optional(),
  /** oculta los subtítulos mientras se ve (el recurso ya dice lo mismo y ocupa su franja) */
  hideCaptions: z.boolean().optional(),
  /** mantiene los subtítulos aunque el recurso normalmente los oculte (p. ej. kineticWord) */
  keepCaptions: z.boolean().optional(),
};

export const overlaySchema = z.discriminatedUnion('type', [
  z.object({...base, type: z.literal('sticker'), emoji: z.string(), size: z.number().default(170)}),
  z.object({
    ...base,
    type: z.literal('lawCard'),
    title: z.string(),
    subtitle: z.string().optional(),
    footnote: z.string().optional(),
    color: z.enum(['white', 'yellow']).default('white'),
  }),
  z.object({...base, type: z.literal('selectionLabel'), text: z.string(), cursor: z.boolean().default(true), /** la caja de selección queda todo el tiempo y el cursor hace clic */ keepSelected: z.boolean().optional(), /** color de la letra (p. ej. amarillo de subtítulo) */ color: z.string().optional(), /** 'select' caja de selección · 'type' se escribe letra a letra · 'drag' el cursor arrastra la caja y la deja */ mode: z.enum(['select', 'type', 'drag']).optional()}),
  z.object({...base, type: z.literal('documentCover'), image: z.string(), label: z.string().optional()}),
  z.object({...base, type: z.literal('logoBadge'), image: z.string(), label: z.string().optional()}),
  z.object({
    ...base,
    type: z.literal('photoCard'),
    image: z.string(),
    rotate: z.number().default(-4),
    w: z.number().optional(),
    h: z.number().optional(),
    label: z.string().optional(),
    /** crédito/licencia de la foto (no se muestra; va a la descripción) */
    credit: z.string().optional(),
  }),
  /** texto amarillo que una brocha «pinta mal» de verde (greenwashing) */
  z.object({...base, type: z.literal('brushPaint'), lines: z.array(z.string())}),
  /** sello de goma rojo tipo «CANCELLED» */
  z.object({...base, type: z.literal('rubberStamp'), lines: z.array(z.string()), rotate: z.number().optional()}),
  /** letrero LED (matriz de puntos) */
  z.object({...base, type: z.literal('ledSign'), text: z.string()}),
  /** tres botellas genéricas en vector (hook visual «¿cuál es ecológica?») */
  z.object({
    ...base,
    type: z.literal('bottles'),
    show: z.array(z.number()).optional(),
    focus: z.number().optional(),
    marks: z.array(z.enum(['x', 'check']).nullable()).optional(),
    numbers: z.boolean().optional(),
    w: z.number().optional(),
  }),
  /** destello blanco de 4–6 frames: ruptura de patrón al cambiar de bloque */
  z.object({...base, type: z.literal('flash'), opacity: z.number().optional()}),
  z.object({
    ...base,
    type: z.literal('cutout'),
    /** PNG con transparencia (scripts/cutout.py) */
    image: z.string(),
    w: z.number().optional(),
    rotate: z.number().optional(),
    label: z.string().optional(),
    credit: z.string().optional(),
  }),
  z.object({
    ...base,
    type: z.literal('lawPage'),
    source: z.string(),
    heading: z.string(),
    /** texto literal de la norma; **así** se resalta */
    body: z.string(),
    highlightAt: z.union([z.number(), z.array(z.number())]).optional(),
    rotate: z.number().optional(),
    scale: z.number().optional(),
  }),
  z.object({...base, type: z.literal('backgroundPlate'), image: z.string()}),
  z.object({...base, type: z.literal('bigLetter'), text: z.string()}),
  z.object({
    ...base,
    type: z.literal('kineticWord'),
    syllables: z.array(z.string()),
    stepFrames: z.number().optional(),
    /** 'stack' = una sílaba por fila [REF]; 'rows' = palabra en 2 filas grandes (ideal detrás de la persona) */
    layout: z.enum(['stack', 'rows', 'line']).optional(),
    /** 'line': en MAYÚSCULAS */
    uppercase: z.boolean().optional(),
    /** 'rows': una sílaba/palabra por fila (en vez de repartir en 2 filas) */
    perRow: z.boolean().optional(),
    /** color del texto (por defecto amarillo de subtítulo); p. ej. COLORS.brandRed */
    color: z.string().optional(),
  }),
  z.object({...base, type: z.literal('revealTitle'), lines: z.array(z.string()), stepFrames: z.number().optional()}),
  z.object({...base, type: z.literal('textBadge'), text: z.string()}),
  z.object({...base, type: z.literal('denyMark')}),
  z.object({...base, type: z.literal('verdictStamp'), text: z.string(), tone: z.enum(['deny', 'ok']).default('deny')}),
  z.object({...base, type: z.literal('stepList'), title: z.string().optional(), steps: z.array(z.string()), at: z.array(z.number()).optional(), scale: z.number().optional(), fit: z.boolean().optional()}),
  /** persecución animada con emojis (ladrón → patrulla → ¡atrapado!) */
  /** intro de serie «Manual de supervivencia… ¡o no!, me toca tributar» */
  z.object({...base, type: z.literal('seriesIntro'), times: z.record(z.string(), z.number()).optional()}),
  /** balanza productos vs marca · tipos de signo · ejemplos sonido/imagen (video de marcas) */
  z.object({...base, type: z.literal('valueScale'), times: z.record(z.string(), z.number()).optional()}),
  z.object({...base, type: z.literal('signTypes'), times: z.record(z.string(), z.number()).optional()}),
  z.object({...base, type: z.literal('timeline'), points: z.array(z.object({label: z.string(), sub: z.string().optional()})), at: z.array(z.number()).optional(), span: z.object({from: z.number(), to: z.number(), label: z.string(), at: z.number().optional()}).optional(), scale: z.number().optional(), width: z.number().optional()}),
  z.object({...base, type: z.literal('signRefusal'), title: z.string().optional(), left: z.string().optional(), right: z.string().optional(), refuseLabel: z.string().optional(), times: z.record(z.string(), z.number()).optional(), scale: z.number().optional()}),
  z.object({...base, type: z.literal('soundImage'), times: z.record(z.string(), z.number()).optional()}),
  /** transición a pantalla completa (fondo de la serie): oficina SUNAT → teléfono con el Formulario 709 */
  z.object({...base, type: z.literal('tramite709'), bg: z.string(), title: z.string().optional(), times: z.record(z.string(), z.number())}),
  /** video (grabación de pantalla) como holograma flotante */
  z.object({...base, type: z.literal('holoScreen'), src: z.string(), w: z.number().optional(), startFrom: z.number().optional(), playbackRate: z.number().optional()}),
  /** recorrido animado del Formulario Virtual 709 */
  z.object({...base, type: z.literal('form709'), w: z.number().optional(), times: z.record(z.string(), z.number()).optional()}),
  z.object({...base, type: z.literal('chaseScene'), scale: z.number().optional(), times: z.object({steal: z.number().optional(), run: z.number().optional(), catchAt: z.number().optional(), blocks: z.number().optional()}).optional()}),
  /** título-gancho arriba desde el frame 0 (pregunta / bucle abierto) */
  z.object({...base, type: z.literal('hookTitle'), top: z.string(), main: z.string(), bottom: z.string().optional()}),
  /** escena animada con emojis (carro → primo → cámara → papeleta) */
  z.object({
    ...base,
    type: z.literal('carScene'),
    times: z
      .object({key: z.number().optional(), board: z.number().optional(), drive: z.number().optional(), flash: z.number().optional(), replay: z.number().optional(), flash2: z.number().optional(), weeks: z.tuple([z.number(), z.number()]).optional()})
      .optional(),
  }),
  z.object({
    ...base,
    type: z.literal('comparison'),
    left: z.object({label: z.string(), emoji: z.string().optional()}),
    right: z.object({label: z.string(), emoji: z.string().optional()}),
  }),
  z.object({...base, type: z.literal('emojiEquation'), items: z.array(z.string())}),
]);

export const sfxSchema = z.object({
  name: z.enum(['pop', 'click', 'poi', 'kiran', 'fahhh', 'riser', 'stamp', 'whoosh', 'type', 'ding', 'boom', 'swish', 'snap', 'hit', 'drop', 'scratch', 'shutter', 'gear', 'tap', 'flicker', 'flash', 'digital', 'charge', 'charge-taps', 'shutter-clicks', 'swoosh-x2', 'click-soft', 'ui-tone', 'notification', 'taco-bell', 'undertaker', 'bruh', 'crowd-shocked', 'spongebob-sad', 'wrong-buzzer', 'bonk', 'door-knock']),
  at: z.number(),
  volumeDb: z.number().default(-14),
});

export const edlSchema = z.object({
  slug: z.string(),
  title: z.string(),
  source: z.object({
    file: z.string(),
    graded: z.string().optional(),
    width: z.number(),
    height: z.number(),
    fps: z.number(),
    duration: z.number(),
  }),
  /** 'none' = sin tratamiento de color (por defecto). Otros valores = preset de color-presets/ */
  colorPreset: z.string().default('none'),
  /** si el footage ya pasó por scripts/grade.mjs, el look no se aplica en Remotion */
  colorAppliedInSource: z.boolean().default(false),
  segments: z.array(segmentSchema),
  captions: z.array(captionSchema),
  overlays: z.array(overlaySchema).default([]),
  sfx: z.array(sfxSchema).default([]),
  music: z.object({file: z.string(), volumeDb: z.number().default(-30)}).optional(),
  /** efectos de voz por tramo (tiempo final): cambio de tono (semitonos) y eco/reverb; se aplican al mezclar en render */
  voiceFx: z.array(z.object({start: z.number(), end: z.number(), semitones: z.number().default(0), echo: z.number().optional(), note: z.string().optional()})).optional(),
  showSafeZones: z.boolean().default(false),
  /** sólo gráficos + subtítulos sobre fondo transparente (para componer sobre el original HDR) */
  overlayOnly: z.boolean().optional(),
  /**
   * Trayectoria de la cabeza del presentador en tiempo FUENTE (scripts/track-head.py).
   * cx = centro horizontal, top = borde superior del pelo; normalizados 0–1.
   * Si existe, el subtítulo sigue la cabeza fotograma a fotograma.
   */
  /** recorte del presentador con alfa (WebM VP9), tiempo FUENTE, mismo tamaño que el footage */
  personMatte: z.string().optional(),
  headTrack: z
    .object({fps: z.number(), cx: z.array(z.number()), top: z.array(z.number())})
    .optional(),
  /** escala del subtítulo (1 = tamaño de marca); p. ej. 0.7 en entrevistas */
  captionScale: z.number().optional(),
  /** varias personas (entrevistas/lives): una pista por persona; caption.who elige cuál seguir */
  headTracks: z
    .object({fps: z.number(), tracks: z.record(z.string(), z.object({cx: z.array(z.number()), top: z.array(z.number())}))})
    .optional(),
});

export type Edl = z.infer<typeof edlSchema>;
export type Segment = z.infer<typeof segmentSchema>;
export type Overlay = z.infer<typeof overlaySchema>;
export type Caption = z.infer<typeof captionSchema>;
export type Framing = z.infer<typeof framingSchema>;

export const outputDuration = (edl: Pick<Edl, 'segments'>) =>
  edl.segments.reduce((acc, s) => acc + Math.max(0, s.out - s.in), 0);

/**
 * Fotogramas de un plano. DEBE coincidir con el recorte del video (trimAfter − trimBefore):
 * ambos extremos se redondean por separado; si no, aparece un fotograma negro al final del plano.
 */
export const segmentFrames = (s: Pick<Segment, 'in' | 'out'>, fps: number) =>
  Math.max(1, Math.round(s.out * fps) - Math.round(s.in * fps));
