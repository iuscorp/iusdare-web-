import React from 'react';
import {Easing, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS, FONTS} from '../brand/tokens';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/**
 * Intro de serie «Manual de supervivencia para adultos chiquitos — edición: ¡o no!, me toca tributar».
 * Todo en tipografía animada (sin emojis), en el tercio superior dentro de la zona segura.
 */
export const SeriesIntro: React.FC<{times?: {edicion?: number; ono?: number}; y?: number}> = ({times = {}, y = 0.2}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const words = ['Manual', 'de', 'supervivencia'];
  const pop = (start: number) => spring({frame: frame - start * fps, fps, config: {damping: 13, stiffness: 190}});
  const edicionT = times.edicion ?? 2.6;
  const onoT = times.ono ?? 3.4;
  const ono = pop(onoT);
  const shake = t >= onoT && t < onoT + 0.25 ? Math.sin(frame * 2.7) * 7 : 0;
  const lineStyle: React.CSSProperties = {fontFamily: FONTS.card, fontWeight: 800, color: COLORS.white, textShadow: '0 5px 0 rgba(0,0,0,0.45), 0 0 24px rgba(0,0,0,0.25)'};
  return (
    <div style={{position: 'absolute', left: width * 0.47, top: height * y, transform: `translate(-50%, 0) translateX(${shake}px)`, width: width * 0.76, textAlign: 'center'}}>
      <div style={{...lineStyle, fontSize: 64, lineHeight: 1.05}}>
        {words.map((w, i) => {
          const p = pop(i * 0.12);
          return (
            <span key={w} style={{display: 'inline-block', margin: '0 10px', opacity: p, transform: `translateY(${(1 - p) * 40}px) scale(${0.7 + 0.3 * p})`}}>
              {w}
            </span>
          );
        })}
      </div>
      <div
        style={{
          fontFamily: FONTS.wide,
          fontSize: 56,
          color: COLORS.captionYellow,
          marginTop: 8,
          letterSpacing: '0.01em',
          textTransform: 'uppercase',
          opacity: pop(0.45),
          transform: `scale(${0.6 + 0.4 * pop(0.45)})`,
          textShadow: '0 5px 0 rgba(60,40,0,0.55)',
        }}
      >
        para adultos chiquitos
      </div>
      <div style={{marginTop: 26, height: 190, position: 'relative'}}>
        <div
          style={{
            display: 'inline-block',
            padding: '6px 22px',
            borderRadius: 14,
            background: 'rgba(20,20,24,0.82)',
            fontFamily: FONTS.card,
            fontWeight: 700,
            fontSize: 44,
            color: COLORS.white,
            opacity: pop(edicionT),
            transform: `translateY(${(1 - pop(edicionT)) * 30}px)`,
          }}
        >
          Edición:
        </div>
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 74,
            transform: `translateX(-50%) rotate(-4deg) scale(${interpolate(ono, [0, 1], [2.3, 1])})`,
            opacity: interpolate(ono, [0, 0.2], [0, 1], clamp),
            whiteSpace: 'nowrap',
            fontFamily: FONTS.wide,
            fontSize: 54,
            textTransform: 'uppercase',
            color: '#fff',
            background: '#E0312B',
            padding: '8px 26px',
            borderRadius: 12,
            boxShadow: '0 10px 26px rgba(0,0,0,0.35)',
          }}
        >
          ¡O no! me toca tributar
        </div>
      </div>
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
