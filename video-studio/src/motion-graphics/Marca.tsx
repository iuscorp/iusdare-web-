import React from 'react';
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, FONTS} from '../brand/tokens';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const INK = '#1E2530';
const shadow = '0 14px 34px rgba(0,0,0,0.35)';

const useOut = (durationInFrames: number) => {
  const frame = useCurrentFrame();
  return interpolate(frame, [durationInFrames - 6, durationInFrames], [1, 0], clamp);
};

/** Caja de producto (cartón) dibujada. */
const ProductBox: React.FC<{size: number}> = ({size}) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <path d="M10 34 L50 18 L90 34 L50 50 Z" fill="#E7C08A" />
    <path d="M10 34 L50 50 L50 92 L10 76 Z" fill="#C9965A" />
    <path d="M90 34 L50 50 L50 92 L90 76 Z" fill="#B07C42" />
    <path d="M30 26 L70 42 L70 52 L30 36 Z" fill="#F3DDB8" opacity={0.8} />
  </svg>
);

/** Sello de marca registrada. */
const BrandSeal: React.FC<{size: number}> = ({size}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size / 2,
      background: `radial-gradient(circle at 35% 30%, #FFF06A, ${COLORS.captionYellow} 55%, #C9A400)`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: '0 8px 22px rgba(0,0,0,0.35), inset 0 -6px 0 rgba(0,0,0,0.12)',
      fontFamily: FONTS.card,
      fontWeight: 800,
      fontSize: size * 0.62,
      color: INK,
    }}
  >
    ®
  </div>
);

/**
 * Hook: balanza «tus productos» vs «tu marca». Empieza nivelada y, al decir «más», la marca pesa más.
 * times.tip = segundos (relativos) en que se inclina.
 */
export const ValueScale: React.FC<{times?: {tip?: number}; x?: number; y?: number; durationInFrames: number}> = ({times = {}, x = 0.47, y = 0.63, durationInFrames}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const tip = times.tip ?? 1.4;
  const inP = spring({frame, fps, config: {damping: 13, stiffness: 180}});
  const tilt = spring({frame: frame - tip * fps, fps, config: {damping: 7, stiffness: 120, mass: 0.9}});
  const ang = -11 * tilt; // negativo: baja el lado derecho (marca)
  const out = useOut(durationInFrames);
  const L = 260; // medio brazo
  const rad = (ang * Math.PI) / 180;
  const pan = (side: -1 | 1) => ({dx: side * L * Math.cos(rad), dy: -side * L * Math.sin(rad)});
  const l = pan(-1);
  const r = pan(1);
  const glow = tilt > 0.5 ? 0.5 + 0.5 * Math.sin(frame / 4) : 0;
  const Pan: React.FC<{p: {dx: number; dy: number}; label: string; children: React.ReactNode}> = ({p, label, children}) => (
    <div style={{position: 'absolute', left: p.dx, top: p.dy, transform: 'translate(-50%, 0)'}}>
      <div style={{width: 2, height: 70, background: '#3B3F45', margin: '0 auto'}} />
      <div style={{width: 200, height: 20, borderRadius: '0 0 100px 100px', background: 'linear-gradient(#D7DBE0,#9CA3AB)', boxShadow: shadow}} />
      <div style={{position: 'absolute', left: '50%', top: -10, transform: 'translate(-50%, -100%)'}}>{children}</div>
      <div style={{marginTop: 12, textAlign: 'center', fontFamily: FONTS.card, fontWeight: 800, fontSize: 34, color: '#fff', textShadow: '0 3px 10px rgba(0,0,0,0.6)', whiteSpace: 'nowrap'}}>{label}</div>
    </div>
  );
  return (
    <div style={{position: 'absolute', left: x * width, top: y * height, opacity: out * Math.min(1, inP * 1.5), transform: `scale(${1.04 * (0.6 + 0.4 * inP)})`}}>
      {/* poste */}
      <div style={{position: 'absolute', left: -9, top: 0, width: 18, height: 230, background: 'linear-gradient(90deg,#8D949C,#C9CED5,#8D949C)', borderRadius: 9}} />
      <div style={{position: 'absolute', left: -70, top: 222, width: 140, height: 22, borderRadius: 11, background: '#8D949C', boxShadow: shadow}} />
      {/* brazo */}
      <div style={{position: 'absolute', left: -L, top: -6, width: 2 * L, height: 12, borderRadius: 6, background: '#C9CED5', transform: `rotate(${ang}deg)`, boxShadow: '0 4px 10px rgba(0,0,0,0.3)'}} />
      <div style={{position: 'absolute', left: -16, top: -16, width: 32, height: 32, borderRadius: 16, background: '#6B7280'}} />
      <Pan p={l} label="Tus productos">
        <div style={{display: 'flex', gap: -10}}>
          <ProductBox size={110} />
          <ProductBox size={90} />
        </div>
      </Pan>
      <Pan p={r} label="Tu marca">
        <div style={{filter: `drop-shadow(0 0 ${24 * glow}px rgba(255,230,27,0.9))`}}>
          <BrandSeal size={130} />
        </div>
      </Pan>
    </div>
  );
};

/** Ícono de onda de sonido animada. */
const Wave: React.FC<{active: number; bars?: number; h?: number}> = ({active, bars = 9, h = 90}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 7, height: h}}>
      {Array.from({length: bars}).map((_, i) => {
        const v = 0.25 + 0.75 * active * Math.abs(Math.sin(frame / 3.2 + i * 0.9) * Math.cos(frame / 7 + i * 0.4));
        return <div key={i} style={{width: 11, height: h * v, borderRadius: 6, background: INK}} />;
      })}
    </div>
  );
};

const Card: React.FC<{p: number; children: React.ReactNode; label: string; w?: number}> = ({p, children, label, w = 220}) => (
  <div
    style={{
      width: w,
      height: 220,
      borderRadius: 30,
      background: '#fff',
      boxShadow: shadow,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      opacity: Math.min(1, p * 1.5),
      transform: `translateY(${(1 - p) * 70}px) scale(${0.5 + 0.5 * p}) rotate(${(1 - p) * -10}deg)`,
    }}
  >
    <div style={{height: 120, display: 'flex', alignItems: 'center'}}>{children}</div>
    <div style={{fontFamily: FONTS.card, fontWeight: 800, fontSize: 32, color: INK}}>{label}</div>
  </div>
);

/** «Puede tratarse de una palabra, una imagen o incluso sonidos… siempre que cumplan con los requisitos legales». */
export const SignTypes: React.FC<{times?: {palabra?: number; imagen?: number; sonido?: number; requisitos?: number}; x?: number; y?: number; durationInFrames: number}> = ({
  times = {},
  x = 0.47,
  y = 0.62,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const T = {palabra: 0, imagen: 1.5, sonido: 2.6, requisitos: 4.5, ...times};
  const pop = (s: number) => spring({frame: frame - s * fps, fps, config: {damping: 12, stiffness: 200}});
  const out = useOut(durationInFrames);
  const req = pop(T.requisitos);
  const typed = Math.max(0, Math.min(2, Math.floor((frame - T.palabra * fps) / 5)));
  return (
    <div style={{position: 'absolute', left: x * width, top: y * height, transform: 'translate(-50%, -50%) scale(1.15)', opacity: out}}>
      <div style={{display: 'flex', gap: 22}}>
        <Card p={pop(T.palabra)} label="Palabra">
          <div style={{fontFamily: FONTS.reveal, fontSize: 104, color: INK, lineHeight: 1}}>
            {'Aa'.slice(0, typed)}
            <span style={{opacity: frame % 16 < 8 ? 1 : 0, color: '#0B4EA2'}}>|</span>
          </div>
        </Card>
        <Card p={pop(T.imagen)} label="Imagen">
          <svg width={130} height={104} viewBox="0 0 130 104">
            <rect x={3} y={3} width={124} height={98} rx={14} fill="#EAF2FF" stroke={INK} strokeWidth={6} />
            <circle cx={92} cy={32} r={12} fill={COLORS.captionYellow} />
            <path d="M8 92 L46 48 L72 76 L88 60 L122 92 Z" fill="#0B4EA2" />
          </svg>
        </Card>
        <Card p={pop(T.sonido)} label="Sonido">
          <Wave active={interpolate(frame, [T.sonido * fps, T.sonido * fps + 6], [0, 1], clamp)} />
        </Card>
      </div>
      <div
        style={{
          margin: '26px auto 0',
          width: 'fit-content',
          padding: '12px 26px',
          borderRadius: 40,
          background: COLORS.captionYellow,
          color: INK,
          fontFamily: FONTS.card,
          fontWeight: 800,
          fontSize: 34,
          boxShadow: shadow,
          opacity: req,
          transform: `scale(${0.6 + 0.4 * req})`,
          whiteSpace: 'nowrap',
        }}
      >
        ✓ Cumpliendo requisitos legales
      </div>
    </div>
  );
};

/** «¿Recuerdas este sonido? ¿O esta imagen? Ya sabes qué vende y a quién se refiere». */
export const SoundImage: React.FC<{times?: {sonido?: number; imagen?: number; reconoce?: number}; x?: number; y?: number; durationInFrames: number}> = ({
  times = {},
  x = 0.47,
  y = 0.62,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const T = {sonido: 0, imagen: 1.3, reconoce: 2.3, ...times};
  const pop = (s: number) => spring({frame: frame - s * fps, fps, config: {damping: 12, stiffness: 200}});
  const out = useOut(durationInFrames);
  const rec = interpolate(frame, [T.reconoce * fps, T.reconoce * fps + 10], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const ring = (frame - T.sonido * fps) % 24;
  return (
    <div style={{position: 'absolute', left: x * width, top: y * height, transform: 'translate(-50%, -50%)', opacity: out, display: 'flex', gap: 30, alignItems: 'center'}}>
      <Card p={pop(T.sonido)} label="¿Este sonido?" w={300}>
        <div style={{display: 'flex', alignItems: 'center', gap: 16, position: 'relative'}}>
          <svg width={70} height={80} viewBox="0 0 70 80">
            <path d="M4 28 H22 L46 8 V72 L22 52 H4 Z" fill={INK} />
          </svg>
          <Wave active={1} bars={6} h={80} />
          <div style={{position: 'absolute', left: 35, top: 40, width: 30 + ring * 6, height: 30 + ring * 6, borderRadius: '50%', border: `4px solid rgba(11,78,162,${1 - ring / 24})`, transform: 'translate(-50%,-50%)'}} />
        </div>
      </Card>
      <Card p={pop(T.imagen)} label="¿Esta imagen?" w={300}>
        {/* imagen de marca reconocible: el corazón rojo de Ty */}
        <div style={{transform: `scale(${1 + 0.08 * rec * Math.sin(frame / 3)})`}}>
          <svg width={150} height={130} viewBox="0 0 150 130">
            <path d="M75 124 C30 92 4 66 4 38 C4 16 21 4 40 4 C56 4 68 13 75 25 C82 13 94 4 110 4 C129 4 146 16 146 38 C146 66 120 92 75 124 Z" fill="#E1261C" stroke="#F2C230" strokeWidth={7} />
            <text x={75} y={78} textAnchor="middle" fontFamily="'VI Card', Poppins, sans-serif" fontWeight={800} fontSize={62} fill="#fff" letterSpacing={-2}>
              ty
            </text>
          </svg>
        </div>
      </Card>
    </div>
  );
};
