import React from 'react';
import {Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, FONTS} from '../brand/tokens';
import {emojiFile} from './anim';

/**
 * Hook animado con emojis para «un ladrón robó un celular, corre cinco cuadras y lo atrapan»:
 * el ladrón 😈 le quita el 📱 a la tienda 🏪 → corre (la calle y los edificios pasan, contador de
 * cuadras 1→5) → la patrulla 🚓 lo alcanza → ¡ATRAPADO! Tiempos en segundos desde el inicio del recurso.
 */
export type ChaseTimes = {steal?: number; run?: number; catchAt?: number; blocks?: number};

const W = 900;
const H = 600;
const ROAD_Y = 450;

export const ChaseScene: React.FC<{times?: ChaseTimes; x?: number; y?: number; scale?: number}> = ({times = {}, x = 0.47, y = 0.66, scale = 0.95}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const T = {steal: 0.5, run: 1.6, catchAt: 3.4, blocks: 5, ...times};
  const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
  // visible desde el frame 0 (la primera impresión decide si se queda): sólo un leve «respiro» de escala
  const appear = spring({frame, fps, config: {damping: 14, stiffness: 220}, durationInFrames: 8});
  const running = t >= T.run && t < T.catchAt;
  const runP = interpolate(t, [T.run, T.catchAt], [0, 1], clamp);

  // mundo que se desplaza: edificios y líneas de la pista corren hacia la izquierda mientras huye
  const scroll = interpolate(t, [T.run, T.catchAt], [0, 1500], {...clamp, easing: Easing.inOut(Easing.quad)});
  const block = Math.min(T.blocks, Math.max(running || t >= T.catchAt ? 1 : 0, Math.ceil(runP * T.blocks)));

  // ladrón: junto a la tienda → arrebata el celular → corre (rebote) → atrapado (sacudida)
  const stealP = interpolate(t, [T.steal, T.steal + 0.35], [0, 1], {...clamp, easing: Easing.out(Easing.back(2))});
  const thiefX = interpolate(t, [T.run - 0.2, T.run + 0.3], [300, 560], {...clamp, easing: Easing.out(Easing.quad)});
  const hop = running ? -Math.abs(Math.sin(frame * 0.9)) * 26 : 0;
  const caught = t >= T.catchAt;
  const shake = caught ? Math.sin(frame * 2.2) * interpolate(t, [T.catchAt, T.catchAt + 0.5], [10, 0], clamp) : 0;

  // patrulla: entra por la izquierda al empezar la huida y lo alcanza en «atrapa»
  const copX = interpolate(t, [T.run + 0.1, T.catchAt], [-260, 440], {...clamp, easing: Easing.in(Easing.quad)});
  const siren = Math.floor(frame / 4) % 2 === 0;

  // tienda: se queda atrás cuando empieza a correr
  const storeX = 140 - scroll * 0.6;

  // celular: de la tienda a la mano del ladrón
  const phoneX = interpolate(stealP, [0, 1], [170, thiefX + 70]);
  const phoneY = interpolate(stealP, [0, 1], [ROAD_Y - 120, ROAD_Y - 150]) - Math.sin(stealP * Math.PI) * 90;

  const caughtP = spring({frame: frame - Math.round(T.catchAt * fps), fps, config: {damping: 10, stiffness: 260}, durationInFrames: 8});

  const em = (e: string, size: number, style: React.CSSProperties) => (
    <Img src={staticFile(emojiFile(e))} style={{position: 'absolute', width: size, height: size, ...style}} />
  );
  const buildings = ['🏢', '🏬', '🏢', '🏬', '🏢', '🏬', '🏢', '🏬'];

  return (
    <div
      style={{
        position: 'absolute',
        left: x * width,
        top: y * height,
        width: W,
        height: H,
        transform: `translate(-50%, -50%) scale(${scale * interpolate(appear, [0, 1], [0.94, 1])})`,
        // nada sale por los lados de la escena (márgenes de Reels); arriba/abajo libre para sirena y sello
        clipPath: 'inset(-600px 0px -600px 0px)',
      }}
    >
      {/* edificios del fondo */}
      <div style={{position: 'absolute', left: 0, top: 0, width: W, height: ROAD_Y, overflow: 'hidden'}}>
        {buildings.map((b, i) => em(b, 150, {left: 700 + i * 230 - scroll, top: ROAD_Y - 175, opacity: 0.85}))}
      </div>
      {/* pista */}
      <div style={{position: 'absolute', left: 0, right: 0, top: ROAD_Y, height: 96, borderRadius: 26, background: '#3A3D44', boxShadow: '0 10px 24px rgba(0,0,0,0.35)', overflow: 'hidden'}}>
        <div style={{position: 'absolute', left: -(scroll * 1.4) % 80 - 80, right: -80, top: 44, height: 8, backgroundImage: 'repeating-linear-gradient(90deg, #F4F4F4 0 44px, transparent 44px 80px)'}} />
      </div>
      {/* tienda */}
      {storeX > -200 ? em('🏪', 190, {left: storeX - 95, top: ROAD_Y - 200}) : null}
      {/* patrulla */}
      {t > T.run ? (
        <>
          {em('🚓', 230, {left: copX - 115, top: ROAD_Y - 175})}
          <div
            style={{
              position: 'absolute',
              left: copX - 40,
              top: ROAD_Y - 205,
              width: 80,
              height: 26,
              borderRadius: 13,
              background: siren ? 'rgba(255,40,40,0.9)' : 'rgba(40,110,255,0.9)',
              boxShadow: `0 0 40px 14px ${siren ? 'rgba(255,40,40,0.55)' : 'rgba(40,110,255,0.55)'}`,
            }}
          />
        </>
      ) : null}
      {/* ladrón + celular + polvo */}
      {running ? em('💨', 90, {left: thiefX - 140, top: ROAD_Y - 110, transform: 'scaleX(-1)', opacity: 0.9}) : null}
      {em('😈', 150, {left: thiefX - 75 + shake, top: ROAD_Y - 165 + hop})}
      {em('📱', 78, {left: phoneX - 39 + shake, top: phoneY - 39 + hop, transform: `rotate(${stealP * 340}deg)`, opacity: t >= T.steal ? 1 : 0})}
      {/* contador de cuadras */}
      {t >= T.run ? (
        <div
          style={{
            position: 'absolute',
            left: W / 2,
            top: 8,
            transform: 'translateX(-50%)',
            background: 'rgba(18,18,18,0.78)',
            color: COLORS.white,
            fontFamily: FONTS.card,
            fontWeight: 800,
            fontSize: 46,
            padding: '8px 28px',
            borderRadius: 40,
            whiteSpace: 'nowrap',
          }}
        >
          <span style={{color: COLORS.captionYellow, fontSize: 60}}>{block}</span> {block === 1 ? 'cuadra' : 'cuadras'}
        </div>
      ) : null}
      {/* ¡ATRAPADO! */}
      {caught ? (
        <div
          style={{
            position: 'absolute',
            left: W / 2,
            top: 300,
            transform: `translate(-50%, -50%) rotate(-7deg) scale(${interpolate(caughtP, [0, 1], [2.2, 1])})`,
            opacity: caughtP,
            border: `8px solid ${COLORS.deny}`,
            borderRadius: 14,
            padding: '6px 26px',
            color: COLORS.deny,
            background: 'rgba(255,255,255,0.88)',
            fontFamily: FONTS.wide,
            fontWeight: 900,
            fontSize: 74,
            whiteSpace: 'nowrap',
          }}
        >
          ¡ATRAPADO!
        </div>
      ) : null}
    </div>
  );
};

/** Título-gancho fijo arriba desde el frame 0: plantea la pregunta (bucle abierto) antes de que se diga. */
export const HookTitle: React.FC<{top: string; main: string; bottom?: string; y?: number}> = ({top, main, bottom, y = 0.15}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const p = spring({frame, fps, config: {damping: 12, stiffness: 260}, durationInFrames: 7});
  const pulse = 1 + Math.sin(frame / 6) * 0.018;
  const fsMain = Math.min(118, (width * 0.74) / (main.length * 0.86));
  const fsTop = Math.min(64, (width * 0.7) / (top.length * 0.62));
  const fsBottom = bottom ? Math.min(60, (width * 0.74) / (Math.max(...bottom.split('\n').map((l) => l.length)) * 0.56)) : 0;
  return (
    <div
      style={{
        position: 'absolute',
        left: width * 0.47,
        top: y * height,
        transform: `translate(-50%, -50%) scale(${interpolate(p, [0, 1], [1.12, 1]) * pulse})`,
        textAlign: 'center',
        whiteSpace: 'nowrap',
        lineHeight: 1,
      }}
    >
      <div style={{fontFamily: FONTS.card, fontWeight: 800, fontSize: fsTop, color: COLORS.white, textShadow: '0 4px 0 rgba(0,0,0,0.55), 0 0 18px rgba(0,0,0,0.35)'}}>{top}</div>
      <div
        style={{
          fontFamily: FONTS.wide,
          fontWeight: 900,
          fontSize: fsMain,
          color: COLORS.captionYellow,
          marginTop: 6,
          textShadow: `0 6px 0 rgba(0,0,0,0.45), 0 0 22px ${COLORS.captionGlow}`,
        }}
      >
        {main}
      </div>
      {bottom ? (
        <div style={{fontFamily: FONTS.card, fontWeight: 800, fontSize: fsBottom, color: COLORS.white, marginTop: 8, whiteSpace: 'pre', lineHeight: 1.08, textShadow: '0 4px 0 rgba(0,0,0,0.55), 0 0 18px rgba(0,0,0,0.35)'}}>{bottom}</div>
      ) : null}
    </div>
  );
};
