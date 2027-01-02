import React from 'react';
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, FONTS} from '../brand/tokens';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const INK = '#1E2530';
const RED = '#E5484D';
const shadow = '0 14px 34px rgba(0,0,0,0.35)';

const useOut = (durationInFrames: number) => {
  const frame = useCurrentFrame();
  return interpolate(frame, [durationInFrames - 6, durationInFrames], [1, 0], clamp);
};

/**
 * Línea de tiempo con hitos que aparecen uno a uno (times.at[i], segundos relativos).
 * span: tramo resaltado entre dos hitos con una etiqueta («8 años»).
 */
export const Timeline: React.FC<{
  points: {label: string; sub?: string}[];
  at?: number[];
  span?: {from: number; to: number; label: string; at?: number};
  x?: number;
  y?: number;
  scale?: number;
  width?: number;
  durationInFrames: number;
}> = ({points, at = [], span, x = 0.47, y = 0.66, scale = 1, width: W = 520, durationInFrames}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const out = useOut(durationInFrames);
  const n = points.length;
  const px = (i: number) => (n === 1 ? W / 2 : (i * W) / (n - 1));
  const inP = spring({frame, fps, config: {damping: 14, stiffness: 170}});
  const pop = (i: number) => spring({frame: frame - (at[i] ?? i * 0.5) * fps, fps, config: {damping: 11, stiffness: 190}});
  const last = Math.max(0, ...points.map((_, i) => (pop(i) > 0.05 ? i : 0)));
  // la línea avanza hasta el último hito visible (los hitos futuros pueden tener «at» lejano y no aparecer)
  const reach = spring({frame: frame - (at[last] ?? last * 0.5) * fps, fps, config: {damping: 16, stiffness: 120}});
  const lineP = n === 1 ? 1 : (px(Math.max(0, last - 1)) + (px(last) - px(Math.max(0, last - 1))) * reach) / W;
  const spanP = span ? spring({frame: frame - (span.at ?? at[span.to] ?? 0) * fps, fps, config: {damping: 12, stiffness: 160}}) : 0;
  return (
    <div style={{position: 'absolute', left: x * width, top: y * height, transform: `translate(-50%, -50%) scale(${scale * (0.85 + 0.15 * inP)})`, opacity: out * Math.min(1, inP * 1.4), width: W, height: 220}}>
      <div style={{position: 'absolute', left: 0, top: 96, width: W, height: 10, borderRadius: 5, background: 'rgba(255,255,255,0.35)'}} />
      <div style={{position: 'absolute', left: 0, top: 96, width: W * lineP, height: 10, borderRadius: 5, background: COLORS.captionYellow, boxShadow: '0 0 18px rgba(255,230,0,0.5)'}} />
      {span && (
        <div style={{position: 'absolute', left: px(span.from), top: 20, width: px(span.to) - px(span.from), height: 60, opacity: spanP, transform: `translateY(${(1 - spanP) * 16}px)`}}>
          <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 26, borderTop: `5px solid ${RED}`, borderLeft: `5px solid ${RED}`, borderRight: `5px solid ${RED}`, borderRadius: '14px 14px 0 0'}} />
          <div style={{position: 'absolute', left: '50%', top: -26, transform: 'translateX(-50%)', background: RED, color: '#fff', fontFamily: FONTS.card, fontWeight: 800, fontSize: 46, padding: '4px 24px', borderRadius: 14, whiteSpace: 'nowrap', boxShadow: shadow}}>{span.label}</div>
        </div>
      )}
      {points.map((p, i) => {
        const s = pop(i);
        const hot = i === last;
        return (
          <div key={i} style={{position: 'absolute', left: px(i), top: 101, transform: `translate(-50%, -50%) scale(${s})`, opacity: Math.min(1, s * 1.5)}}>
            <div style={{width: 40, height: 40, borderRadius: 20, background: hot ? COLORS.captionYellow : '#fff', border: `6px solid ${INK}`, boxShadow: shadow, margin: '0 auto'}} />
            <div style={{position: 'absolute', left: '50%', top: 52, transform: 'translateX(-50%)', textAlign: 'center', whiteSpace: 'nowrap'}}>
              <div style={{fontFamily: FONTS.card, fontWeight: 800, fontSize: 62, color: '#fff', textShadow: '0 3px 12px rgba(0,0,0,0.65)'}}>{p.label}</div>
              {p.sub && <div style={{fontFamily: FONTS.card, fontWeight: 700, fontSize: 40, color: hot ? COLORS.captionYellow : '#fff', textShadow: '0 3px 10px rgba(0,0,0,0.65)', marginTop: -4}}>{p.sub}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Firma manuscrita que se dibuja (p = 0…1). */
const Scribble: React.FC<{p: number; color?: string}> = ({p, color = '#1D3F8F'}) => (
  <svg width={230} height={70} viewBox="0 0 230 70">
    <path
      d="M6 48 C 20 10, 34 10, 30 44 S 52 60, 62 30 S 80 8, 84 40 C 88 62, 104 22, 118 34 S 140 54, 150 28 C 158 12, 170 50, 184 38 S 210 24, 224 30"
      fill="none"
      stroke={color}
      strokeWidth={5}
      strokeLinecap="round"
      pathLength={1}
      strokeDasharray={1}
      strokeDashoffset={1 - p}
    />
  </svg>
);

/**
 * Acta de divorcio con dos firmas: una se firma (times.sign) y la otra se niega (times.refuse):
 * el bolígrafo duda y aparece una ✗ roja con «Se niega a firmar».
 */
export const SignRefusal: React.FC<{
  title?: string;
  left?: string;
  right?: string;
  refuseLabel?: string;
  times?: {sign?: number; refuse?: number};
  x?: number;
  y?: number;
  scale?: number;
  durationInFrames: number;
}> = ({title = 'Solicitud de divorcio', left = 'Angelina', right = 'Brad', refuseLabel = 'Se niega a firmar', times = {}, x = 0.47, y = 0.665, scale = 1, durationInFrames}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const out = useOut(durationInFrames);
  const inP = spring({frame, fps, config: {damping: 14, stiffness: 170}});
  const tSign = (times.sign ?? 0.4) * fps;
  const tRef = (times.refuse ?? 1.6) * fps;
  const signP = interpolate(frame, [tSign, tSign + 0.7 * fps], [0, 1], {...clamp, easing: Easing.inOut(Easing.quad)});
  const penIn = interpolate(frame, [tRef - 0.9 * fps, tRef - 0.5 * fps], [0, 1], clamp);
  const wobble = Math.sin(frame / 2.2) * 10 * penIn * (frame < tRef ? 1 : 0);
  const penOut = interpolate(frame, [tRef, tRef + 0.25 * fps], [1, 0], clamp);
  const xP = spring({frame: frame - tRef, fps, config: {damping: 9, stiffness: 220}});
  const shake = frame > tRef && frame < tRef + 8 ? Math.sin(frame * 3) * 6 : 0;
  const Line: React.FC<{name: string; children?: React.ReactNode}> = ({name, children}) => (
    <div style={{position: 'relative', width: 250, height: 120}}>
      <div style={{position: 'absolute', left: 10, top: 18}}>{children}</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 86, height: 3, background: '#9AA1AA'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 92, textAlign: 'center', fontFamily: FONTS.card, fontWeight: 700, fontSize: 26, color: '#59616C'}}>{name}</div>
    </div>
  );
  return (
    <div style={{position: 'absolute', left: x * width, top: y * height, transform: `translate(-50%, -50%) translateX(${shake}px) scale(${scale * (0.8 + 0.2 * inP)}) rotate(${-2 * (1 - inP)}deg)`, opacity: out * Math.min(1, inP * 1.4)}}>
      <div style={{width: 620, padding: '28px 34px 22px', background: '#FBFAF6', borderRadius: 22, boxShadow: shadow}}>
        <div style={{fontFamily: FONTS.card, fontWeight: 800, fontSize: 40, color: INK, textAlign: 'center'}}>{title}</div>
        <div style={{display: 'flex', flexDirection: 'column', gap: 12, margin: '16px 0 8px'}}>
          {[0.92, 0.78, 0.86].map((w, i) => (
            <div key={i} style={{height: 10, width: `${w * 100}%`, borderRadius: 5, background: '#E1E3E6'}} />
          ))}
        </div>
        <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 10}}>
          <Line name={left}>
            <Scribble p={signP} />
          </Line>
          <Line name={right}>
            {/* bolígrafo que duda */}
            <div style={{position: 'absolute', left: 120 + wobble, top: -40, opacity: penIn * penOut, transform: 'rotate(35deg)'}}>
              <div style={{width: 16, height: 110, borderRadius: 8, background: 'linear-gradient(90deg,#2B2F36,#59616C,#2B2F36)'}} />
              <div style={{width: 0, height: 0, margin: '0 auto', borderLeft: '8px solid transparent', borderRight: '8px solid transparent', borderTop: `20px solid #C9CED5`}} />
            </div>
            <svg width={180} height={110} viewBox="0 0 180 110" style={{position: 'absolute', left: 30, top: -14, opacity: Math.min(1, xP * 1.5), transform: `scale(${0.4 + 0.6 * xP})`}}>
              <path d="M30 18 L150 92 M150 18 L30 92" stroke={RED} strokeWidth={16} strokeLinecap="round" />
            </svg>
          </Line>
        </div>
      </div>
      <div style={{position: 'absolute', right: -6, bottom: -34, background: RED, color: '#fff', fontFamily: FONTS.card, fontWeight: 800, fontSize: 34, padding: '6px 20px', borderRadius: 14, whiteSpace: 'nowrap', boxShadow: shadow, opacity: xP, transform: `scale(${0.5 + 0.5 * xP}) rotate(-3deg)`}}>{refuseLabel}</div>
    </div>
  );
};
