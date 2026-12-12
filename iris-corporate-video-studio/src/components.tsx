import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, EASE, FONT, unit } from "./brand";
import type { Grade, Key, Word } from "./plan";

const ramp = (f: number, [a, b]: [number, number], ease = EASE.out) =>
  interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });

/* ───────────── FOOTAGE: cámara virtual (cover + cx/cy/z) y tratamiento de color ───────────── */
export const Footage: React.FC<{ src: string; srcW: number; srcH: number; keys: Key[]; trimBefore: number; muted?: boolean; volume: (f: number) => number; grade: Grade; fps: number }> = ({
  src, srcW, srcH, keys, trimBefore, muted, volume, grade, fps,
}) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const ks = [...keys].sort((a, b) => a.t - b.t);
  let i = 0;
  while (i < ks.length - 1 && f >= ks[i + 1].t * fps) i++;
  const a = ks[i];
  const b = ks[i + 1];
  let k = { cx: a.cx, cy: a.cy, z: a.z };
  if (b && b.move === "push" && f >= a.t * fps) {
    const p = interpolate(f, [a.t * fps, b.t * fps], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    k = { cx: a.cx + (b.cx - a.cx) * p, cy: a.cy + (b.cy - a.cy) * p, z: a.z + (b.z - a.z) * p };
  }
  const cover = Math.max(width / srcW, height / srcH);
  const s = cover * Math.min(k.z, 1.6);
  const vw = width / s;
  const vh = height / s;
  const cx = Math.min(Math.max(k.cx, vw / 2), srcW - vw / 2);
  const cy = Math.min(Math.max(k.cy, vh / 2), srcH - vh / 2);
  const filter = `brightness(${grade.brightness ?? 1}) contrast(${grade.contrast ?? 1}) saturate(${grade.saturate ?? 1})`;
  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: C.dark }}>
      <OffthreadVideo
        src={staticFile(src)}
        startFrom={trimBefore}
        muted={muted}
        volume={volume}
        style={{ position: "absolute", left: 0, top: 0, width: srcW, height: srcH, transformOrigin: "0 0", transform: `translate(${width / 2 - cx * s}px, ${height / 2 - cy * s}px) scale(${s})`, filter }}
      />
      {grade.vignette ? (
        <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,${grade.vignette}) 100%)` }} />
      ) : null}
    </AbsoluteFill>
  );
};

/* ───────────── TEXTO CINÉTICO (títulos sobre fondo blanco/claro) ───────────── */
export const Kinetic: React.FC<{ lines: Array<{ text: string; accent?: string[] }>; y?: number; size?: number; start?: number; dark?: boolean; instant?: boolean }> = ({ lines, y, size = 78, start = 0, dark, instant }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const u = unit(width, height);
  let idx = 0;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y ?? (width > height ? height / 2 : height * 0.4), transform: y === undefined && width > height ? "translateY(-50%)" : undefined, padding: `0 ${90 * u}px`, textAlign: "center", fontFamily: FONT, fontWeight: 650, fontSize: size * u, lineHeight: 1.12, letterSpacing: "-0.03em", color: dark ? "#fff" : C.ink }}>
      {lines.map((l, li) => (
        <div key={li}>
          {l.text.split(" ").map((w, wi) => {
            const p = instant ? 1 : ramp(f, [start + idx * 3, start + idx * 3 + 12]);
            idx++;
            const acc = (l.accent ?? []).includes(w);
            return (
              <span key={wi} style={{ display: "inline-block", opacity: p, transform: `translateY(${(1 - p) * 18}px)`, color: acc ? C.accent : undefined, marginRight: "0.26em" }}>
                {w}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

/* ───────────── ETIQUETA (≠ subtítulo): pastilla blanca, texto oscuro, barra azul, arriba-izquierda ───────────── */
export const Label: React.FC<{ text: string; kicker?: string; start?: number; end?: number }> = ({ text, kicker, start = 0, end }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const u = unit(width, height);
  const inn = ramp(f, [start, start + 12]);
  const out = end === undefined ? 1 : 1 - ramp(f, [end - 8, end], EASE.inOut);
  const o = Math.min(inn, out);
  const land = width > height;
  return (
    <div
      style={{
        position: "absolute", left: land ? 80 * u : 64 * u, top: land ? 64 * u : 230 * u, maxWidth: land ? width * 0.5 : width - 128 * u,
        opacity: o, transform: `translateX(${(1 - inn) * -24}px)`, display: "flex", alignItems: "stretch",
        background: "rgba(255,255,255,0.96)", borderRadius: 14 * u, boxShadow: "0 10px 30px rgba(0,0,0,0.18)", overflow: "hidden", fontFamily: FONT,
      }}
    >
      <div style={{ width: 8 * u, background: C.accent }} />
      <div style={{ padding: `${16 * u}px ${24 * u}px ${18 * u}px` }}>
        {kicker ? <div style={{ fontSize: 24 * u, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: C.accent, marginBottom: 6 * u }}>{kicker}</div> : null}
        <div style={{ fontSize: 42 * u, fontWeight: 600, lineHeight: 1.2, letterSpacing: "-0.015em", color: C.ink }}>{text}</div>
      </div>
    </div>
  );
};

/* ───────────── BARRA DE NAVEGADOR con tecleo de la URL (CTA web) ───────────── */
export const UrlBar: React.FC<{ text: string; typeFrom: number; typeTo: number; enterAt: number; y?: number }> = ({ text, typeFrom, typeTo, enterAt, y }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const u = unit(width, height);
  const n = Math.round(interpolate(f, [typeFrom, typeTo], [0, text.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const o = ramp(f, [0, 10]);
  const press = f >= enterAt ? 1 - ramp(f, [enterAt, enterAt + 8]) * 0.04 : 1;
  const caret = Math.floor(f / 15) % 2 === 0 || (f >= typeFrom && f < typeTo);
  const w = Math.min(width - 160 * u, 860 * u);
  return (
    <div style={{ position: "absolute", left: (width - w) / 2, top: y ?? height * 0.52, width: w, opacity: o, transform: `scale(${press})`, fontFamily: FONT }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 18 * u, background: "#fff", border: `2px solid ${f >= enterAt ? C.accent : C.line}`, borderRadius: 18 * u, padding: `${24 * u}px ${30 * u}px`, boxShadow: "0 18px 50px rgba(13,13,13,0.12)" }}>
        <svg width={34 * u} height={34 * u} viewBox="0 0 24 24" fill="none" stroke={C.ink2} strokeWidth={2.2}>
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-4-4" />
        </svg>
        <span style={{ fontSize: 46 * u, fontWeight: 500, color: C.ink, letterSpacing: "-0.01em" }}>
          {text.slice(0, n)}
          <span style={{ display: "inline-block", width: 4 * u, height: 48 * u, marginLeft: 4 * u, verticalAlign: "-0.15em", background: C.accent, opacity: caret ? 1 : 0 }} />
        </span>
      </div>
    </div>
  );
};

/* ───────────── CIERRE DE MARCA: logo + frase + CTA completo + URL (todo dentro de cuadro) ───────────── */
export const EndCard: React.FC<{ headline: string; cta?: string; url?: string }> = ({ headline, cta, url }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const u = unit(width, height);
  const land = width > height;
  const lo = ramp(f, [0, 14]);
  const ho = ramp(f, [10, 24]);
  const co = ramp(f, [18, 32]);
  const logoW = land ? width * 0.3 : width * 0.62;
  return (
    <AbsoluteFill style={{ background: C.paper, fontFamily: FONT, alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 44 * u }}>
      <Img src={staticFile("brand/logo-negro.png")} style={{ width: logoW, opacity: lo, transform: `scale(${0.96 + 0.04 * lo})` }} />
      <div style={{ opacity: ho, transform: `translateY(${(1 - ho) * 12}px)`, fontSize: 44 * u, fontWeight: 600, color: C.ink, letterSpacing: "-0.02em", textAlign: "center", padding: `0 ${80 * u}px` }}>{headline}</div>
      {cta ? (
        <div style={{ opacity: co, transform: `translateY(${(1 - co) * 12}px)`, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 * u }}>
          <div style={{ background: C.accent, color: "#fff", fontSize: 38 * u, fontWeight: 650, padding: `${22 * u}px ${42 * u}px`, borderRadius: 10 * u }}>{cta}</div>
          {url ? <div style={{ fontSize: 36 * u, fontWeight: 600, color: C.ink2 }}>{url}</div> : null}
        </div>
      ) : url ? (
        <div style={{ opacity: co, fontSize: 36 * u, fontWeight: 600, color: C.ink2 }}>{url}</div>
      ) : null}
    </AbsoluteFill>
  );
};

/* ───────────── SUBTÍTULOS: blancos sobre placa oscura, abajo; sin palabras en color ───────────── */
type Page = { words: Word[]; startMs: number; endMs: number; lines: string[] };
export const paginate = (words: Word[], maxChars: number): Page[] => {
  const pages: Page[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (!cur.length) return;
    const lines: string[] = [];
    let line = "";
    for (const w of cur) {
      const t = w.text.trim();
      if ((line + " " + t).trim().length > maxChars && line) {
        lines.push(line);
        line = t;
      } else line = (line + " " + t).trim();
    }
    if (line) lines.push(line);
    pages.push({ words: cur, startMs: cur[0].startMs, endMs: cur[cur.length - 1].endMs + 160, lines });
    cur = [];
  };
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const prev = cur[cur.length - 1];
    if (prev && w.startMs - prev.endMs > 450) flush();
    const len = cur.map((x) => x.text.trim()).join(" ").length;
    if (len + w.text.trim().length + 1 > maxChars * 2) flush();
    cur.push(w);
    if (/[.?!]$/.test(w.text.trim())) flush();
  }
  flush();
  for (let i = 0; i < pages.length - 1; i++) pages[i].endMs = Math.min(pages[i].endMs, pages[i + 1].startMs);
  return pages;
};

export const Subtitles: React.FC<{ words: Word[]; mute: Array<[number, number]> }> = ({ words, mute }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const u = unit(width, height);
  const land = width > height;
  const ms = (f / fps) * 1000;
  const pages = React.useMemo(() => paginate(words, land ? 44 : 28), [words, land]);
  if (mute.some(([a, b]) => ms >= a * 1000 && ms < b * 1000)) return null;
  const p = pages.find((x) => ms >= x.startMs && ms < x.endMs);
  if (!p) return null;
  const o = Math.min(ramp(f, [(p.startMs / 1000) * fps, (p.startMs / 1000) * fps + 4]), 1 - ramp(f, [(p.endMs / 1000) * fps - 4, (p.endMs / 1000) * fps]));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: land ? 70 * u : 330 * u, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ background: "rgba(10,10,10,0.62)", borderRadius: 12 * u, padding: `${12 * u}px ${24 * u}px`, textAlign: "center", fontFamily: FONT, fontSize: 44 * u, fontWeight: 600, lineHeight: 1.22, color: "#fff", letterSpacing: "-0.01em" }}>
        {p.lines.map((l, i) => (
          <div key={i}>{l}</div>
        ))}
      </div>
    </div>
  );
};
