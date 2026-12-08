/**
 * EDIT PLAN — única fuente de verdad de cada edición (public/plans/<slug>.json).
 * Tiempos en SEGUNDOS. Las coordenadas de encuadre están en px de la fuente original (w × h del plan).
 */
import type { FormatId } from "./brand";

export type Word = { text: string; startMs: number; endMs: number };
export type Key = { t: number; cx: number; cy: number; z: number; move?: "cut" | "push" };
export type Grade = { brightness?: number; contrast?: number; saturate?: number; vignette?: number };

export type FootageSeg = { id: string; kind: "footage"; src: string; in: number; out: number; framing?: Key[]; muted?: boolean; grade?: Grade };
export type CardSeg = { id: string; kind: "card"; duration: number; tone?: "white" | "light" };
export type Segment = FootageSeg | CardSeg;

export type Overlay = {
  type: "hook" | "label" | "kinetic" | "url" | "ctaText";
  seg?: string; // si se indica, at/until son relativos al segmento
  at: number;
  until: number;
  props: Record<string, unknown>;
};

export type Plan = {
  slug: string;
  format: FormatId;
  fps: number;
  sources: Record<string, { file: string; w: number; h: number; words?: Word[] }>;
  segments: Segment[];
  overlays: Overlay[];
  subtitles: { enabled: boolean; mute?: Array<[number, number]> };
  voiceover?: Array<{ file: string; at: number; gain?: number; words?: Word[] }>;
  music?: { file: string; level: number; ducked: number };
  sfx?: Array<{ t: number; name: string; gain?: number }>;
  grade?: Grade;
  endCard: { duration: number; headline: string; cta?: string; url?: string };
};

export const segDur = (s: Segment) => (s.kind === "footage" ? s.out - s.in : s.duration);

export const timeline = (p: Plan) => {
  let at = 0;
  const tl = p.segments.map((seg) => {
    const dur = Math.max(1, Math.round(segDur(seg) * p.fps));
    const it = { seg, from: at, dur };
    at += dur;
    return it;
  });
  return { tl, endFrom: at, total: at + Math.round(p.endCard.duration * p.fps) };
};

/** Palabras con tiempo de SALIDA (ms): voz directa de segmentos no silenciados + locuciones. */
export const outputWords = (p: Plan): Word[] => {
  const { tl } = timeline(p);
  const out: Word[] = [];
  for (const { seg, from, dur } of tl) {
    if (seg.kind !== "footage" || seg.muted) continue;
    const ws = p.sources[seg.src].words ?? [];
    const a = seg.in * 1000;
    const b = a + (dur / p.fps) * 1000;
    const off = (from / p.fps) * 1000 - a;
    for (const w of ws) {
      const mid = (w.startMs + w.endMs) / 2;
      if (mid >= a && mid < b) out.push({ text: w.text, startMs: Math.max(w.startMs, a) + off, endMs: Math.min(w.endMs, b) + off });
    }
  }
  for (const v of p.voiceover ?? []) for (const w of v.words ?? []) out.push({ text: w.text, startMs: w.startMs + v.at * 1000, endMs: w.endMs + v.at * 1000 });
  return out.sort((x, y) => x.startMs - y.startMs);
};

/** Tramos de voz (frames) para bajar la música debajo. */
export const voiceRanges = (p: Plan): Array<[number, number]> => {
  const { tl } = timeline(p);
  const r: Array<[number, number]> = [];
  for (const { seg, from, dur } of tl) if (seg.kind === "footage" && !seg.muted && (p.sources[seg.src].words ?? []).length) r.push([from, from + dur]);
  for (const v of p.voiceover ?? []) {
    const last = (v.words ?? []).slice(-1)[0];
    r.push([Math.round(v.at * p.fps), Math.round((v.at + (last ? last.endMs / 1000 : 3)) * p.fps)]);
  }
  return r;
};
