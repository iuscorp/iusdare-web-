/**
 * VOCARE IURIS — tokens de identidad audiovisual.
 *
 * Todos los valores marcados como [REF] fueron medidos en los 5 videos de referencia
 * (ver references/REFERENCE_ANALYSIS.md). Los marcados como [APROX] son la mejor
 * aproximación disponible (p. ej. la tipografía exacta de CapCut no está embebida en
 * el video). Los marcados como [REC] son recomendaciones del estudio, no observadas.
 */

export const FORMAT = {
  width: 1080, // [REF] todas las referencias 1080x1920
  height: 1920,
  fps: 30, // [REF] 30 fps
} as const;

export const COLORS = {
  // [REF] amarillo del subtítulo palabra-a-palabra (muestreado: ~#FFE81A con glow amarillo)
  captionYellow: '#FFE61B',
  // [MARCA] brillo reducido para mejorar la lectura (antes 0.85)
  captionGlow: 'rgba(255, 214, 0, 0.42)',
  // [MARCA] trazo delgado del subtítulo: un tono más oscuro del amarillo
  captionStroke: '#D9A800',
  captionShadow: 'rgba(60, 40, 0, 0.55)',
  // [REF] texto de tarjetas de ley / etiquetas: blanco cálido (crema)
  cardText: '#FFFDF0',
  white: '#FFFFFF',
  // [REF] caja de selección "estilo editor" azul con tiradores
  selectionFill: 'rgba(108, 140, 230, 0.78)',
  selectionStroke: '#4C7BF2',
  selectionHandle: '#3E6FF0',
  // [REF] acento rojo de negación (✖)
  deny: '#E5252A',
  // [MARCA] rojo Vocare Iuris para palabras de impacto detrás del presentador (mismo tono que el acento de negación)
  brandRed: '#E5252A',
  // [REC] colores de apoyo para gráficos explicativos
  ink: '#121212',
  ok: '#22C55E',
} as const;

export const FONTS = {
  // [MARCA] Subtítulos: DM Sans Bold (confirmado por Vocare Iuris). Las referencias lo muestran inclinado → CAPTION.italic
  caption: "'VI Caption', 'DM Sans', sans-serif",
  // [MARCA] Textos en pantalla: Poppins (tarjetas de norma, etiquetas, badges, pasos)
  card: "'VI Card', 'Poppins', sans-serif",
  // [MARCA] Textos de impacto: Druk Wide (palabra cinética, letra gigante, sello).
  // Si no está su archivo con licencia en public/fonts/, se ve Archivo Expanded como sustituto.
  wide: "'VI Wide', 'VI Wide Fallback', 'Druk Wide', sans-serif",
  // [APROX] Título de revelación serif ("Eso es ilegal"): fuente no confirmada por el equipo.
  // Playfair Display 900 comprimida (scaleX 0.7) como equivalente libre.
  reveal: "'VI Reveal', 'Playfair Display', Georgia, serif",
  /** texto de normas impresas (lawPage) */
  serif: "'VI Serif', 'Playfair Display', Georgia, serif",
  /** serie «Manual de supervivencia»: rotulador, pincel y cursiva a mano */
  marker: "'VI Marker', 'Permanent Marker', cursive",
  brush: "'VI Brush', 'Caveat Brush', cursive",
  script: "'VI Script', 'Kaushan Script', cursive",
} as const;

export const CAPTION = {
  // [REF] una sola palabra por vez, sincronizada con la voz
  wordsPerPage: 1,
  // [REF] tamaño ≈ 58–64 px de cuerpo sobre 1080 px de ancho
  fontSize: 64,
  // [MARCA] DM Sans Bold
  fontWeight: 700,
  // [REF] en las referencias el subtítulo se ve inclinado (DM Sans Bold Italic). Poner en false para redonda.
  italic: true,
  // [MARCA] grosor del trazo exterior en px (sobre 1080 px de ancho); 0 = sin trazo
  strokeWidth: 2.5,
  // [REF] posición: espacio negativo sobre la cabeza, entre 19% y 28% de la altura
  defaultY: 0.215,
  // [MARCA] el subtítulo SIGUE LA CABEZA del presentador (headTrack del EDL):
  // centro del texto a esta distancia (fracción de la altura) por encima del borde del pelo
  headGap: 0.04,
  // límites para que el texto no se salga del cuadro ni entre en la zona de UI superior
  minY: 0.1,
  minX: 0.28,
  maxX: 0.72,
  // [REF] siempre minúsculas salvo siglas/números (SBS, 30057)
  lowercase: true,
  // [REF] sin animación de entrada perceptible: corte seco palabra-a-palabra
  // [REC] micro-pop de 2 frames opcional para palabras clave
  keywordPop: true,
} as const;

export const RHYTHM = {
  // [REF] 3.2–3.6 palabras/segundo tras la limpieza
  targetWordsPerSecond: [3.2, 3.7] as [number, number],
  // [REF] ningún hueco entre palabras > 0.3 s (máx. observado 0.58 s, 1 vez)
  maxGapSeconds: 0.3,
  // [REF] pausa dramática permitida (antes de un veredicto)
  dramaticPauseSeconds: 0.45,
  // [REF] la primera palabra suena en el frame 0
  firstWordAt: 0,
  // [REF] duración total 35–52 s
  targetDuration: [30, 55] as [number, number],
  // [REF] un cambio de escala o corte cada 1.2–2.5 s (media ≈ 1.6 s)
  reframeEverySeconds: [1.2, 2.5] as [number, number],
} as const;

export const FRAMING = {
  // [REF] plano base: plano medio-largo (rodillas a cabeza) con aire superior para el subtítulo
  base: { scale: 1.0, x: 0, y: 0 },
  // [REF] alternancia sutil entre ~0.93x y ~1.06x en jump cuts
  subtleIn: { scale: 1.08, y: -0.02 },
  subtleOut: { scale: 1.0, y: 0 },
  // [REF] punch-in en veredicto ("pero eso es ilegal") ≈ 1.10–1.17x
  punchIn: { scale: 1.16, y: -0.04 },
  // [REF] crash zoom en hook / momento sorpresa ≈ 1.3–1.45x, centrado en el rostro
  crash: { scale: 1.42, y: -0.1 },
} as const;

export const AUDIO = {
  // [REF] referencias entre -25.5 y -17.5 LUFS (inconsistente) → [REC] normalizar a -14 LUFS
  targetLufs: -14,
  truePeak: -1.0,
  // [REF] no se confirma cama musical constante; [REC] música opcional a -30 dB bajo voz
  musicDb: -30,
  sfxDb: -14,
} as const;

export const SAFE_ZONE = {
  // [REC] zonas seguras TikTok/Reels (UI de la plataforma)
  // Instagram Reels: ~220 px arriba (cabecera), ~420 px abajo (usuario, descripción, audio), ~130 px a la derecha (iconos)
  // TikTok: ~190 px arriba (Siguiendo/Para ti), ~520 px abajo (usuario, descripción, sonido),
  // ~290 px a la derecha (botones), ~100 px a la izquierda. Se usa la zona más estricta de ambas.
  top: 0.115,
  bottom: 0.27,
  right: 0.15,
  left: 0.05,
} as const;

export const BRAND = {
  name: 'Vocare Iuris',
  handle: '@vocareiuris',
  // [REF] CTA verbal fijo observado en las 5 piezas
  ctaScript: 'Sigue a Vocare Iuris y guarda este video. No sabes cuándo podrás necesitarlo.',
} as const;
