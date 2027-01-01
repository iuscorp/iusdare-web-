import React from 'react';
import {Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, FONTS} from '../brand/tokens';

/**
 * Etiqueta "seleccionada en el editor" [REF: "Ley del servicio civil", "Inmediatez Temporal"]:
 * un cursor de ratón entra, el texto aparece dentro de una caja de selección azul con
 * tiradores, y al final la caja desaparece dejando el texto limpio (código nativo: rompe
 * la cuarta pared mostrando "la edición", genera novedad visual).
 * Función: fijar un concepto técnico/término jurídico como "etiqueta" memorable.
 */
export const SelectionLabel: React.FC<{text: string; cursor?: boolean; x?: number; y?: number; durationInFrames: number; keepSelected?: boolean; color?: string; mode?: 'select' | 'type' | 'drag'}> = ({
  text,
  cursor = true,
  keepSelected = false,
  color = COLORS.cardText,
  mode = 'select',
  x = 0.5,
  y = 0.66,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const lines = text.split('\n').length > 1 ? text.split('\n') : splitTwo(text);
  const selectEnd = Math.min(durationInFrames * 0.6, 24);
  const boxOpacity = keepSelected
    ? interpolate(frame, [durationInFrames - 3, durationInFrames], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
    : interpolate(frame, [selectEnd, selectEnd + 3], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  // clic del cursor al llegar (fotogramas 8–12): se encoge y suelta, con un anillo que se expande
  const press = keepSelected ? interpolate(frame, [8, 10, 13], [1, 0.8, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 1;
  const ring = keepSelected ? interpolate(frame, [9, 17], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 1;
  const cursorT = interpolate(frame, [0, 8], [0, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const textIn = interpolate(frame, [2, 5], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  // nunca más ancho que ~74 % del cuadro (zona segura de Reels)
  const longest = Math.max(...lines.map((l) => l.length));
  const fontSize = Math.min(78, (width * 0.74) / (longest * 0.52));
  if (mode === 'type') return <TypeLabel lines={lines} fontSize={fontSize} color={color} left={x * width} top={y * height} />;
  if (mode === 'drag') return <DragLabel lines={lines} fontSize={fontSize} color={color} left={x * width} top={y * height} durationInFrames={durationInFrames} />;
  return (
    <div style={{position: 'absolute', left: x * width, top: y * height, transform: 'translate(-50%, -50%)'}}>
      <div
        style={{
          position: 'relative',
          padding: '8px 14px',
          background: boxOpacity > 0 ? (color !== COLORS.cardText ? `rgba(28,62,170,${0.9 * boxOpacity})` : COLORS.selectionFill.replace(/[\d.]+\)$/, `${0.78 * boxOpacity})`)) : 'transparent',
          outline: boxOpacity > 0 ? `3px solid rgba(76,123,242,${boxOpacity})` : 'none',
          fontFamily: FONTS.card,
          fontWeight: 600,
          fontSize,
          lineHeight: 1.08,
          letterSpacing: '-0.02em',
          color,
          textAlign: 'center',
          whiteSpace: 'nowrap',
          opacity: textIn,
          textShadow: boxOpacity < 1 ? `0 4px 0 rgba(0,0,0,${0.5 * (1 - boxOpacity)})` : 'none',
        }}
      >
        {lines.map((l) => (
          <div key={l}>{l}</div>
        ))}
        {boxOpacity > 0 ? (
          <>
            <Handle style={{left: -11, top: -11}} o={boxOpacity} />
            <Handle style={{right: -11, bottom: -11}} o={boxOpacity} />
          </>
        ) : null}
      </div>
      {cursor && boxOpacity > 0 ? (
        <svg
          width={96}
          height={112}
          viewBox="-8 -8 24 28"
          style={{
            position: 'absolute',
            right: interpolate(cursorT, [0, 1], [-220, -10]),
            bottom: interpolate(cursorT, [0, 1], [-180, -30]),
            opacity: boxOpacity,
            transform: `scale(${press})`,
            transformOrigin: '37.5% 32%',
            filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.4))',
          }}
        >
          {ring > 0 && ring < 1 ? <circle cx={1} cy={1} r={1 + ring * 7} fill="none" stroke="#fff" strokeWidth={0.8} opacity={1 - ring} /> : null}
          <path d="M1 1 L1 16 L5 12 L8 19 L11 18 L8 11 L14 11 Z" fill="#fff" stroke="#000" strokeWidth={1.2} strokeLinejoin="round" />
        </svg>
      ) : null}
    </div>
  );
};

const Handle: React.FC<{style: React.CSSProperties; o: number}> = ({style, o}) => (
  <div
    style={{
      position: 'absolute',
      width: 22,
      height: 22,
      borderRadius: 11,
      background: COLORS.selectionHandle,
      border: '3px solid white',
      opacity: o,
      ...style,
    }}
  />
);

const splitTwo = (t: string) => {
  const words = t.split(' ');
  if (words.length < 2 || t.length < 14) return [t];
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
};

const textStyle = (fontSize: number, color: string): React.CSSProperties => ({
  fontFamily: FONTS.card,
  fontWeight: 700,
  fontSize,
  lineHeight: 1.08,
  letterSpacing: '-0.02em',
  color,
  textAlign: 'center',
  whiteSpace: 'nowrap',
  textShadow: '0 3px 0 rgba(0,0,0,0.55), 0 0 12px rgba(0,0,0,0.25)',
});

/** Efecto máquina de escribir: letra a letra con cursor de texto parpadeante (el bloque no se mueve). */
const TypeLabel: React.FC<{lines: string[]; fontSize: number; color: string; left: number; top: number}> = ({lines, fontSize, color, left, top}) => {
  const frame = useCurrentFrame();
  const total = lines.reduce((n, l) => n + l.length, 0);
  const cps = Math.max(1.4, total / 18); // termina de escribir en ~0,75 s como máximo
  let shown = Math.floor(frame * cps);
  const done = shown >= total;
  const caretOn = !done || Math.floor(frame / 8) % 2 === 0;
  let caretPlaced = false;
  return (
    <div style={{position: 'absolute', left, top, transform: 'translate(-50%, -50%)', ...textStyle(fontSize, color)}}>
      {lines.map((l, i) => {
        const n = Math.max(0, Math.min(l.length, shown));
        shown -= l.length;
        const caretHere = !caretPlaced && (n < l.length || i === lines.length - 1);
        if (caretHere) caretPlaced = true;
        return (
          <div key={i} style={{position: 'relative'}}>
            <span>{l.slice(0, n)}</span>
            {caretHere ? <span style={{display: 'inline-block', width: 0, position: 'relative'}}><span style={{position: 'absolute', left: 2, top: '8%', width: Math.max(4, fontSize * 0.07), height: '84%', background: color, opacity: caretOn ? 1 : 0}} /></span> : null}
            <span style={{visibility: 'hidden'}}>{l.slice(n)}</span>
          </div>
        );
      })}
    </div>
  );
};

/** El cursor agarra la caja de texto, la arrastra hasta su sitio, la suelta y se va. */
const DragLabel: React.FC<{lines: string[]; fontSize: number; color: string; left: number; top: number; durationInFrames: number}> = ({lines, fontSize, color, left, top}) => {
  const frame = useCurrentFrame();
  const move = interpolate(frame, [3, 15], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const dx = interpolate(move, [0, 1], [170, 0]);
  const dy = interpolate(move, [0, 1], [110, 0]);
  const appear = interpolate(frame, [0, 3], [0, 1], {extrapolateRight: 'clamp'});
  const frameO = interpolate(frame, [16, 20], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const grab = interpolate(frame, [1, 3, 15, 17], [1, 0.82, 0.82, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const away = interpolate(frame, [17, 26], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic)});
  return (
    <div style={{position: 'absolute', left: left + dx, top: top + dy, transform: 'translate(-50%, -50%)', opacity: appear}}>
      <div style={{position: 'relative', padding: '8px 14px', outline: `3px dashed rgba(255,255,255,${0.9 * frameO})`, ...textStyle(fontSize, color)}}>
        {lines.map((l, i) => <div key={i}>{l}</div>)}
        {frameO > 0 ? (
          <>
            <Handle style={{left: -11, top: -11}} o={frameO} />
            <Handle style={{right: -11, top: -11}} o={frameO} />
            <Handle style={{left: -11, bottom: -11}} o={frameO} />
            <Handle style={{right: -11, bottom: -11}} o={frameO} />
          </>
        ) : null}
      </div>
      {away < 1 ? (
        <svg width={64} height={80} viewBox="0 0 16 20" style={{position: 'absolute', left: 'calc(100% - 4px)', top: 'calc(100% - 4px)', transform: `translate(${away * 260}px, ${away * 220}px) scale(${grab})`, transformOrigin: '6% 5%', opacity: 1 - away, filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.4))'}}>
          <path d="M1 1 L1 16 L5 12 L8 19 L11 18 L8 11 L14 11 Z" fill="#fff" stroke="#000" strokeWidth={1.2} strokeLinejoin="round" />
        </svg>
      ) : null}
    </div>
  );
};
