import React from 'react';
import {Easing, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {emojiFile} from './anim';
import {COLORS, FONTS} from '../brand/tokens';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/* ───────────── Serie «Manual de supervivencia para adultos chiquitos» ───────────── */

const YELLOW = '#F4C20D';
const ORANGE = '#E2560B';
const INK = '#3A302C';

/** Logo SUNAT (rombo rojo/azul con la S blanca + palabra SUNAT). mono = versión blanca para el letrero. */
export const SunatLogo: React.FC<{size?: number; mono?: boolean; word?: boolean; color?: string}> = ({size = 120, mono = false, word = true, color = '#1D5EAD'}) => {
  const red = mono ? '#fff' : '#A3123A';
  const blue = mono ? '#fff' : '#1D5EAD';
  const band = mono ? color : '#fff';
  const id = mono ? 'sunat-d-m' : 'sunat-d';
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: size * 0.1}}>
      <svg width={size} height={size} viewBox="0 0 100 100" style={{overflow: 'visible'}}>
        <defs>
          <clipPath id={id}>
            <path d="M50 3 L97 50 L50 97 L3 50 Z" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${id})`}>
          <rect x="0" y="0" width="100" height="100" fill={blue} />
          <path d="M0 0 H100 V40 C78 36 62 46 50 52 C36 59 20 66 0 60 Z" fill={red} />
          <path d="M-2 62 C20 68 36 60 50 53 C64 46 80 37 102 42" stroke={band} strokeWidth={13} fill="none" />
        </g>
      </svg>
      {word ? (
        <div style={{fontFamily: FONTS.card, fontWeight: 800, fontSize: size * 0.82, color: mono ? '#fff' : '#1D5EAD', letterSpacing: '0.02em', lineHeight: 1}}>SUNAT</div>
      ) : null}
    </div>
  );
};

/** Texto escrito a mano con sombra desplazada oscura (como el reel de referencia). */
const Hand: React.FC<{text: string; font: string; size: number; color: string; shadow?: number; style?: React.CSSProperties}> = ({text, font, size, color, shadow = 0.05, style}) => (
  <div style={{position: 'relative', fontFamily: font, fontSize: size, lineHeight: 1, whiteSpace: 'nowrap', ...style}}>
    <span style={{position: 'absolute', left: size * shadow, top: size * shadow, color: INK}}>{text}</span>
    <span style={{position: 'relative', color}}>{text}</span>
  </div>
);

/** Texto en arco (SVG textPath) con sombra y revelado de izquierda a derecha, como se escribe. */
const ArcText: React.FC<{id: string; d: string; text: string; font: string; size: number; color: string; reveal: number; w: number; h: number}> = ({id, d, text, font, size, color, reveal, w, h}) => (
  <g>
    <defs>
      <path id={id} d={d} />
      <clipPath id={`${id}-c`}>
        <rect x={0} y={0} width={w * reveal} height={h} />
      </clipPath>
    </defs>
    <g clipPath={`url(#${id}-c)`}>
      <text fontFamily={font} fontSize={size} fill={INK} transform={`translate(${size * 0.06} ${size * 0.06})`}>
        <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
          {text}
        </textPath>
      </text>
      <text fontFamily={font} fontSize={size} fill={color}>
        <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
          {text}
        </textPath>
      </text>
    </g>
  </g>
);

type IntroTimes = {manual?: number; sup?: number; para?: number; chiq?: number; edicion?: number; ono?: number; tributar?: number};

/**
 * Intro de serie, estilo del reel de Vocare Iuris:
 * 1) «Manual» (rotulador amarillo) / «de supervivencia» (amarillo) / «para adultos chiquitos» (naranja) + 🤏 sobre el torso
 * 2) «Edición…» y «Ups me toca tributar» en cursiva y en arco arriba
 * 3) logo de SUNAT al centro al decir «tributar».
 */
export const SeriesIntro: React.FC<{times?: IntroTimes; durationInFrames: number}> = ({times = {}, durationInFrames}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const T = {manual: 1.3, sup: 1.7, para: 2.5, chiq: 3.0, edicion: 3.5, ono: 4.3, tributar: 5.0, ...times};
  const pop = (s: number, cfg = {damping: 12, stiffness: 210}) => spring({frame: frame - s * fps, fps, config: cfg});
  // «hervor» del trazo a mano: micro-giro que cambia cada 4 frames
  const boil = (seed: number) => (((Math.floor(frame / 4) * 7 + seed * 13) % 5) - 2) * 0.5;
  const out1 = interpolate(t, [T.edicion - 0.05, T.edicion + 0.2], [1, 0], {...clamp, easing: Easing.in(Easing.cubic)});
  const endF = durationInFrames;
  const outAll = interpolate(frame, [endF - 6, endF], [1, 0], clamp);
  const cx = width * 0.47;

  const word = (s: number, seed: number, node: React.ReactNode, top: number, extra: React.CSSProperties = {}) => {
    const p = pop(s);
    if (t < s - 0.02) return null;
    return (
      <div
        style={{
          position: 'absolute',
          left: cx,
          top: height * top,
          transform: `translate(-50%, -50%) translateY(${(1 - out1) * -60}px) scale(${(0.4 + 0.6 * p) * (0.7 + 0.3 * out1)}) rotate(${boil(seed) + (1 - p) * -8}deg)`,
          opacity: Math.min(1, p * 1.4) * out1,
          ...extra,
        }}
      >
        {node}
      </div>
    );
  };

  // fase 2: arcos arriba
  const W = width;
  const H = 560;
  const r1 = interpolate(t, [T.edicion, T.edicion + 0.5], [0, 1], {...clamp, easing: Easing.out(Easing.quad)});
  const r2 = interpolate(t, [T.ono, T.ono + 0.6], [0, 1], {...clamp, easing: Easing.out(Easing.quad)});
  const logo = pop(T.tributar, {damping: 10, stiffness: 230});
  const pinch = pop(T.chiq + 0.08, {damping: 9, stiffness: 200});
  const pinchClose = t > T.chiq + 0.35 ? Math.abs(Math.sin((t - T.chiq) * 9)) * 8 : 0;

  return (
    <div style={{position: 'absolute', inset: 0, opacity: outAll}}>
      {word(T.manual, 1, <Hand text="Manual" font={FONTS.brush} size={230} color={YELLOW} shadow={0.045} style={{WebkitTextStroke: `3px ${YELLOW}`}} />, 0.51)}
      {word(T.sup, 2, <Hand text="de supervivencia" font={FONTS.brush} size={92} color={YELLOW} shadow={0.04} />, 0.578)}
      {word(T.para, 3, <Hand text="para adultos" font={FONTS.brush} size={92} color={ORANGE} shadow={0.04} />, 0.628, {left: cx + 40})}
      {word(T.chiq, 4, <Hand text="Chiquitos" font={FONTS.brush} size={108} color={ORANGE} shadow={0.04} />, 0.683, {left: cx + 60})}
      {t >= T.chiq && out1 > 0 ? (
        <Img
          src={staticFile(emojiFile('🤏'))}
          style={{
            position: 'absolute',
            left: width * 0.2,
            top: height * 0.665,
            width: 150,
            height: 150,
            transform: `translate(-50%, -50%) scale(${pinch * out1}) rotate(${-12 + pinchClose}deg)`,
          }}
        />
      ) : null}
      {t >= T.edicion ? (
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', left: 0, top: height * 0.455, filter: 'drop-shadow(0 0 10px rgba(255,255,255,0.55))'}}>
          <ArcText id="arc-ed" d="M 90 230 Q 470 0 880 200" text="Edición…" font={FONTS.script} size={140} color={YELLOW} reveal={r1} w={W} h={H} />
          {t >= T.ono ? <ArcText id="arc-ups" d="M 70 400 Q 500 170 950 380" text="Ups me toca tributar" font={FONTS.script} size={92} color={ORANGE} reveal={r2} w={W} h={H} /> : null}
        </svg>
      ) : null}
      {t >= T.tributar ? (
        <div
          style={{
            position: 'absolute',
            left: cx,
            top: height * 0.715,
            transform: `translate(-50%, -50%) scale(${logo}) rotate(${(1 - logo) * -10}deg)`,
            filter: 'drop-shadow(0 0 14px rgba(255,255,255,0.75))',
          }}
        >
          <SunatLogo size={130} />
        </div>
      ) : null}
    </div>
  );
};

/* ───────────── Transición a pantalla completa: oficina SUNAT → Formulario 709 ───────────── */

/** Fachada ilustrada de un Centro de Servicios al Contribuyente de SUNAT (letrero azul con logo, puertas de vidrio que se abren). */
export const SunatOffice: React.FC<{open: number; glow: number}> = ({open, glow}) => {
  const W = 820;
  const H = 700;
  const door = 120 * open;
  return (
    <div style={{position: 'relative', width: W, height: H}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', inset: 0}}>
        {/* sombra en el piso */}
        <ellipse cx={410} cy={662} rx={400} ry={26} fill="rgba(60,45,35,0.16)" />
        {/* volumen gris */}
        <rect x={30} y={150} width={560} height={500} rx={6} fill="#C9CDD3" />
        {/* lamas superiores */}
        {Array.from({length: 7}).map((_, i) => (
          <rect key={i} x={30} y={60 + i * 14} width={420} height={8} fill="#E4E7EB" />
        ))}
        <rect x={30} y={150} width={560} height={12} fill="#B3B8BF" />
        {/* marco azul a la derecha */}
        <rect x={560} y={40} width={230} height={610} rx={6} fill="#1B4DA0" />
        <rect x={600} y={90} width={150} height={560} fill="#9FC3E6" />
        {Array.from({length: 6}).map((_, i) => (
          <rect key={i} x={600} y={90 + i * 93} width={150} height={4} fill="#7AA8D6" />
        ))}
        {/* ventanas */}
        {[70, 175].map((x) => (
          <g key={x}>
            <rect x={x} y={360} width={80} height={90} fill="#EDEFF2" stroke="#8D949C" strokeWidth={4} />
            {Array.from({length: 6}).map((_, i) => (
              <rect key={i} x={x + 4} y={366 + i * 14} width={72} height={6} fill="#C9CED5" />
            ))}
          </g>
        ))}
        {/* puertas de vidrio */}
        <rect x={290} y={420} width={250} height={230} fill="#2E3A48" />
        <rect x={296} y={426} width={238} height={224} fill="#F5E7C8" opacity={0.75 + 0.25 * open} />
        <rect x={296 - door} y={426} width={119} height={224} fill="rgba(170,205,235,0.85)" stroke="#5E6E80" strokeWidth={4} />
        <rect x={415 + door} y={426} width={119} height={224} fill="rgba(170,205,235,0.85)" stroke="#5E6E80" strokeWidth={4} />
        <rect x={290} y={414} width={250} height={10} fill="#5E6E80" />
        {/* lámparas */}
        {[255, 560].map((x) => (
          <g key={x}>
            <rect x={x - 4} y={380} width={8} height={26} fill="#3B3F45" />
            <circle cx={x} cy={372} r={16} fill={`rgba(255,240,190,${0.6 + 0.4 * glow})`} stroke="#8D949C" strokeWidth={3} />
          </g>
        ))}
        {/* vereda */}
        <rect x={0} y={648} width={W} height={16} rx={4} fill="#B9AFA6" />
      </svg>
      {/* letrero azul con el logo */}
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 182,
          width: 470,
          height: 132,
          borderRadius: 8,
          background: '#1D4FB0',
          boxShadow: `0 0 ${30 * glow}px rgba(80,150,255,${0.7 * glow}), 0 8px 18px rgba(0,0,0,0.25)`,
          display: 'flex',
          alignItems: 'center',
          padding: '0 22px',
          gap: 16,
        }}
      >
        <SunatLogo size={66} mono color="#1D4FB0" />
        <div style={{marginLeft: 'auto', fontFamily: FONTS.card, fontWeight: 700, fontSize: 17, color: '#fff', lineHeight: 1.2, textAlign: 'right', whiteSpace: 'nowrap'}}>
          CENTRO DE SERVICIOS
          <br />
          AL CONTRIBUYENTE
        </div>
      </div>
    </div>
  );
};

/**
 * Transición a pantalla completa sobre el fondo crema de la serie mientras sigue la narración:
 * la oficina de SUNAT entra, se abren las puertas, la cámara entra y aparece el teléfono con el Formulario 709.
 * times: relativos al inicio de la escena (form/presentar/link/categoria/constancia/guardar como Form709).
 */
export const Tramite709Scene: React.FC<{bg: string; times: F709Times & {phone?: number}; durationInFrames: number; title?: string}> = ({bg, times, durationInFrames, title = 'Paso a paso'}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const phoneT = times.phone ?? Math.max(0.9, (times.form ?? 2) - 0.6);
  // entrada/salida en iris circular
  const R = Math.hypot(width, height) / 2;
  const inP = interpolate(frame, [0, 12], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const outP = interpolate(frame, [durationInFrames - 11, durationInFrames], [1, 0], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const rad = R * Math.min(inP, outP);
  // oficina
  const officeIn = spring({frame: frame - 4, fps, config: {damping: 15, stiffness: 140}});
  const open = interpolate(t, [phoneT - 0.75, phoneT - 0.35], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const dive = interpolate(t, [phoneT - 0.4, phoneT + 0.15], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});
  const glow = 0.5 + 0.5 * Math.sin(frame / 6);
  const titleP = spring({frame: frame - 8, fps, config: {damping: 12, stiffness: 180}});
  const rel = (k: keyof F709Times) => (times[k] ?? 0) - phoneT;
  return (
    <div style={{position: 'absolute', inset: 0, clipPath: `circle(${rad}px at 50% 46%)`}}>
      <Img src={staticFile(bg)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} />
      {/* título manuscrito de la serie */}
      <div style={{position: 'absolute', left: width * 0.47, top: height * 0.15, transform: `translate(-50%, -50%) scale(${titleP}) rotate(-3deg)`}}>
        <Hand text={title} font={FONTS.script} size={78} color={ORANGE} shadow={0.05} />
      </div>
      {dive < 1 ? (
        <div
          style={{
            position: 'absolute',
            left: width * 0.47,
            top: height * 0.44,
            // la «cámara» entra por las puertas (centro de las puertas ≈ 50 % / 77 % del dibujo)
            transform: `translate(-50%, -50%) translateY(${(1 - officeIn) * 500}px) scale(${0.98 * (1 + dive * 5)})`,
            transformOrigin: '50.6% 77%',
            opacity: officeIn * (1 - interpolate(dive, [0.6, 1], [0, 1], clamp)),
          }}
        >
          <SunatOffice open={open} glow={glow} />
        </div>
      ) : null}
      {t >= phoneT - 0.1 ? (
        <Sequence from={Math.round(phoneT * fps)} layout="none">
          <Form709
            x={0.47}
            y={0.455}
            w={0.49}
            times={{login: -0.4, form: rel('form'), presentar: rel('presentar'), link: rel('link'), categoria: rel('categoria'), constancia: rel('constancia'), guardar: rel('guardar')}}
          />
        </Sequence>
      ) : null}
    </div>
  );
};

/**
 * Grabación de pantalla como HOLOGRAMA: pantalla flotante translúcida azul-cian, líneas de escaneo,
 * haz de proyección desde abajo, parpadeo al encender/apagar y leve giro 3D.
 */
export const HoloScreen: React.FC<{src: string; w?: number; x?: number; y?: number; startFrom?: number; playbackRate?: number; durationInFrames: number}> = ({
  src,
  w = 0.36,
  x = 0.26,
  y = 0.58,
  startFrom = 0,
  playbackRate = 1,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const W = width * w;
  const H = W * (1278 / 590);
  const on = interpolate(frame, [0, 10], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const off = interpolate(frame, [durationInFrames - 8, durationInFrames], [1, 0], clamp);
  const flick = frame < 10 ? (frame % 3 === 1 ? 0.35 : 1) : 0.93 + 0.07 * Math.sin(frame * 1.7) * Math.sin(frame * 0.53);
  const vis = on * off * flick;
  const scan = (frame * 3) % 12;
  const sweep = ((frame / fps) * 0.45) % 1;
  return (
    <div style={{position: 'absolute', left: x * width, top: y * height, transform: 'translate(-50%, -50%)', perspective: 1400}}>
      {/* haz de proyección */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: H * 0.5,
          width: W * 1.15,
          height: H * 0.62,
          transform: 'translateX(-50%)',
          clipPath: 'polygon(0% 0%, 100% 0%, 60% 100%, 40% 100%)',
          background: 'linear-gradient(180deg, rgba(90,220,255,0.28), rgba(90,220,255,0))',
          opacity: vis * 0.9,
          filter: 'blur(6px)',
        }}
      />
      <div
        style={{
          width: W,
          height: H,
          transform: `rotateY(${10 + Math.sin(frame / 40) * 2}deg) rotateX(4deg) scaleY(${interpolate(on, [0, 1], [0.02, 1])})`,
          transformOrigin: '50% 100%',
          borderRadius: 34,
          overflow: 'hidden',
          position: 'relative',
          opacity: vis * 0.88,
          border: '3px solid rgba(140,235,255,0.9)',
          boxShadow: '0 0 28px rgba(80,210,255,0.85), 0 0 80px rgba(80,210,255,0.45), inset 0 0 30px rgba(80,210,255,0.5)',
          background: 'rgba(10,40,70,0.35)',
        }}
      >
        <OffthreadVideo
          src={staticFile(src)}
          startFrom={Math.round(startFrom * fps)}
          playbackRate={playbackRate}
          muted
          style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'saturate(0.55) brightness(1.08) contrast(1.05)', opacity: 0.92}}
        />
        {/* tinte cian */}
        <div style={{position: 'absolute', inset: 0, background: 'rgba(60,200,255,0.22)', mixBlendMode: 'screen'}} />
        {/* líneas de escaneo */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: 'repeating-linear-gradient(0deg, rgba(120,230,255,0.22) 0px, rgba(120,230,255,0.22) 2px, transparent 2px, transparent 6px)',
            backgroundPosition: `0 ${scan}px`,
          }}
        />
        {/* barrido de luz */}
        <div style={{position: 'absolute', left: 0, right: 0, top: `${sweep * 120 - 20}%`, height: '14%', background: 'linear-gradient(180deg, transparent, rgba(180,245,255,0.35), transparent)'}} />
      </div>
    </div>
  );
};

/* ───────────── Formulario Virtual 709 animado (versión 2) ───────────── */

type F709Times = {login?: number; form?: number; presentar?: number; link?: number; categoria?: number; constancia?: number; guardar?: number};

const BLUE = '#0B4EA2';
const Field: React.FC<{label: string; value: string; active?: boolean}> = ({label, value, active}) => (
  <div style={{marginBottom: 18}}>
    <div style={{fontSize: 20, color: '#5A6472', marginBottom: 6}}>{label}</div>
    <div style={{height: 52, borderRadius: 10, border: `2px solid ${active ? BLUE : '#C9D2DE'}`, background: '#F7F9FC', display: 'flex', alignItems: 'center', padding: '0 14px', fontSize: 24, color: '#1E2530', letterSpacing: 2}}>{value}</div>
  </div>
);
const Btn: React.FC<{text: string; pressed?: number; color?: string}> = ({text, pressed = 0, color = BLUE}) => (
  <div style={{height: 58, borderRadius: 12, background: color, color: '#fff', fontWeight: 700, fontSize: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${1 - pressed * 0.06})`, boxShadow: '0 6px 14px rgba(11,78,162,0.3)'}}>{text}</div>
);
const Check: React.FC<{on: number; label: string}> = ({on, label}) => (
  <div style={{display: 'flex', alignItems: 'center', gap: 14, fontSize: 23, color: '#1E2530', margin: '12px 0'}}>
    <div style={{width: 34, height: 34, borderRadius: 8, border: `3px solid ${BLUE}`, background: on > 0.5 ? BLUE : '#fff', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, transform: `scale(${1 + Math.sin(on * Math.PI) * 0.25})`}}>{on > 0.5 ? '✓' : ''}</div>
    {label}
  </div>
);

/** Teléfono con el recorrido del Formulario Virtual 709 de SUNAT, sincronizado con lo que dice la presentadora. */
export const Form709: React.FC<{times?: F709Times; x?: number; y?: number; w?: number}> = ({times = {}, x = 0.27, y = 0.6, w = 0.4}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const T = {login: 0, form: 2, presentar: 4, link: 6, categoria: 8, constancia: 10, guardar: 12, ...times};
  const order: (keyof F709Times)[] = ['login', 'form', 'presentar', 'link', 'categoria', 'constancia', 'guardar'];
  let step = 0;
  order.forEach((k, i) => {
    if (t >= (T[k] ?? 0)) step = i;
  });
  const since = (k: keyof F709Times) => (t - (T[k] ?? 0)) * fps;
  const pr = (k: keyof F709Times, a = 0, b = 10) => interpolate(since(k), [a, b], [0, 1], clamp);
  const appear = spring({frame, fps, config: {damping: 14, stiffness: 170}});
  const PW = 470;
  const PH = 900;
  const scale = (width * w) / PW;
  // pantalla activa: 0 login, 1 form/presentar, 2 constancia+link, 3 solicitud (categoría), 4 constancia de solicitud
  const screen = step <= 0 ? 0 : step <= 2 ? 1 : step === 3 ? 2 : step === 4 ? 3 : 4;
  const screenStart = [T.login, T.form, T.link, T.categoria, T.constancia][screen] ?? 0;
  const slide = interpolate((t - screenStart) * fps, [0, 9], [1, 0], {...clamp, easing: Easing.out(Easing.cubic)});
  // dedo que toca
  const tap = (k: keyof F709Times, at: number) => {
    const f = since(k) - at;
    return f >= 0 && f < 8 ? Math.sin((f / 8) * Math.PI) : 0;
  };
  let cursor: {x: number; y: number; p: number} | null = null;
  if (screen === 0) cursor = {x: 235, y: 560, p: tap('login', 22)};
  if (screen === 1 && step === 1) cursor = {x: 300, y: 395, p: tap('form', 14)};
  if (screen === 1 && step === 2) cursor = {x: 235, y: 610, p: tap('presentar', 8)};
  if (screen === 2) cursor = {x: 235, y: 545, p: tap('link', 12)};
  if (screen === 3) cursor = {x: 70, y: 470 + (since('categoria') > 14 ? 56 : 0), p: Math.max(tap('categoria', 10), tap('categoria', 18))};
  if (screen === 4 && step === 6) cursor = {x: 235, y: 640, p: tap('guardar', 8)};

  const body = () => {
    switch (screen) {
      case 0:
        return (
          <>
            <div style={{fontSize: 34, fontWeight: 800, color: BLUE, marginBottom: 6}}>Bienvenido</div>
            <div style={{fontSize: 22, color: '#3A4555', marginBottom: 30}}>Ingresa con tu Clave SOL</div>
            <Field label="DNI / RUC" value={'•'.repeat(Math.max(0, Math.min(8, Math.floor(since('login') / 2))))} active={since('login') < 16} />
            <Field label="Contraseña" value={'•'.repeat(Math.max(0, Math.min(8, Math.floor((since('login') - 12) / 1.5))))} active={since('login') >= 16} />
            <div style={{height: 20}} />
            <Btn text="Ingresar" pressed={tap('login', 22)} />
          </>
        );
      case 1:
        return (
          <>
            <div style={{fontSize: 21, color: '#5A6472', marginBottom: 10}}>Declaraciones y pagos</div>
            <div style={{borderRadius: 14, background: '#8A8F98', color: '#fff', padding: '16px 18px', fontSize: 27, fontWeight: 700, lineHeight: 1.2, marginBottom: 22, boxShadow: step === 1 ? `0 0 0 ${4 * pr('form')}px #FFE61B` : 'none'}}>
              Formulario Virtual N° 709
              <br />
              Renta Anual · Personas
            </div>
            <Field label="Ejercicio" value={step >= 1 && since('form') > 16 ? '2025' : 'Seleccionar'} active={step === 1} />
            <Check on={pr('form', 22, 30)} label="Rentas de capital / trabajo" />
            <div style={{height: 30}} />
            <Btn text="Presentar" pressed={tap('presentar', 8)} />
            {step === 2 ? (
              <div style={{marginTop: 18, textAlign: 'center', fontSize: 22, color: '#1F8A4C', fontWeight: 700, opacity: pr('presentar', 12, 18)}}>✓ Declaración presentada</div>
            ) : null}
          </>
        );
      case 2:
        return (
          <>
            <div style={{fontSize: 30, fontWeight: 800, color: '#1E2530', marginBottom: 8}}>Constancia de presentación</div>
            <div style={{fontSize: 20, color: '#5A6472', marginBottom: 26}}>Formulario 709 · Ejercicio 2025</div>
            <div style={{borderRadius: 12, background: '#EEF3FA', padding: 18, fontSize: 21, color: '#3A4555', lineHeight: 1.5, marginBottom: 30}}>
              Saldo a favor
              <div style={{fontSize: 34, fontWeight: 800, color: '#1F8A4C'}}>S/ ●●●</div>
            </div>
            <div
              style={{
                fontSize: 25,
                fontWeight: 700,
                color: BLUE,
                textDecoration: 'underline',
                textAlign: 'center',
                padding: '12px 6px',
                borderRadius: 10,
                background: `rgba(255,230,27,${0.55 * pr('link', 4, 12)})`,
              }}
            >
              Solicitar devolución →
            </div>
          </>
        );
      case 3:
        return (
          <>
            <div style={{fontSize: 30, fontWeight: 800, color: '#1E2530', marginBottom: 8}}>Solicitud de devolución</div>
            <div style={{fontSize: 20, color: '#5A6472', marginBottom: 30}}>Elige la categoría</div>
            <div style={{marginTop: 30}}>
              <Check on={pr('categoria', 10, 16)} label="Primera categoría" />
              <Check on={pr('categoria', 18, 24)} label="Segunda categoría" />
            </div>
          </>
        );
      default:
        return (
          <>
            <div style={{textAlign: 'center', marginTop: 30}}>
              <div style={{width: 120, height: 120, margin: '0 auto', borderRadius: 60, background: '#1F8A4C', color: '#fff', fontSize: 74, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${spring({frame: since('constancia'), fps, config: {damping: 9}})})`}}>✓</div>
              <div style={{fontSize: 29, fontWeight: 800, color: '#1E2530', marginTop: 24}}>Constancia de tu solicitud</div>
              <div style={{fontSize: 21, color: '#5A6472', marginTop: 10}}>N° de orden: ●●●●●●●●</div>
            </div>
            <div style={{height: 120}} />
            <Btn text="⬇  Guardar constancia" pressed={tap('guardar', 8)} color="#1F8A4C" />
          </>
        );
    }
  };

  return (
    <div style={{position: 'absolute', left: x * width, top: y * height, transform: `translate(-50%, -50%) scale(${scale * (0.85 + 0.15 * appear)})`, opacity: appear}}>
      <div style={{width: PW, height: PH, borderRadius: 54, background: '#111', padding: 14, boxShadow: '0 24px 60px rgba(0,0,0,0.45)', position: 'relative'}}>
        <div style={{width: '100%', height: '100%', borderRadius: 42, background: '#fff', overflow: 'hidden', position: 'relative', fontFamily: FONTS.card}}>
          {/* cabecera */}
          <div style={{height: 108, background: BLUE, color: '#fff', padding: '46px 26px 0', fontSize: 26, fontWeight: 800, letterSpacing: '0.04em'}}>
            SUNAT <span style={{fontWeight: 500, fontSize: 19, opacity: 0.85}}>· Operaciones en Línea</span>
          </div>
          <div style={{padding: '34px 30px', transform: `translateX(${slide * 100}%)`, opacity: 1 - slide * 0.6}}>{body()}</div>
          {/* barra de progreso de pasos */}
          <div style={{position: 'absolute', left: 30, right: 30, bottom: 34, display: 'flex', gap: 8}}>
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} style={{flex: 1, height: 8, borderRadius: 4, background: i <= screen ? BLUE : '#D5DCE6'}} />
            ))}
          </div>
        </div>
        <div style={{position: 'absolute', top: 24, left: '50%', width: 130, height: 34, borderRadius: 17, background: '#111', transform: 'translateX(-50%)'}} />
        {cursor ? (
          <div
            style={{
              position: 'absolute',
              left: cursor.x + 14,
              top: cursor.y + 14,
              width: 64,
              height: 64,
              borderRadius: 32,
              background: `rgba(255,255,255,${0.55 + 0.3 * cursor.p})`,
              border: '4px solid rgba(30,37,48,0.55)',
              transform: `translate(-50%, -50%) scale(${1 - 0.25 * cursor.p})`,
              boxShadow: `0 0 0 ${cursor.p * 22}px rgba(255,230,27,${0.45 * cursor.p})`,
            }}
          />
        ) : null}
      </div>
    </div>
  );
};
