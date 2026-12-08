import React from "react";
import { AbsoluteFill, Audio, CalculateMetadataFunction, Sequence, interpolate, staticFile, useVideoConfig } from "remotion";
import { C, FORMATS } from "./brand";
import { EndCard, Footage, Kinetic, Label, Subtitles, UrlBar } from "./components";
import { Plan, outputWords, timeline, voiceRanges } from "./plan";

export type EditProps = { plan: string; resolved?: Plan };

export const calcEdit: CalculateMetadataFunction<EditProps> = async ({ props }) => {
  const res = await fetch(staticFile(props.plan));
  if (!res.ok) throw new Error(`No existe ${props.plan}`);
  const plan = (await res.json()) as Plan;
  const fmt = FORMATS[plan.format];
  return { durationInFrames: timeline(plan).total, fps: plan.fps, width: fmt.w, height: fmt.h, props: { ...props, resolved: plan } };
};

/** microfundido de 2 frames en cada corte de audio (evita clics) */
const edge = (f: number, len: number) => (f >= len ? 0 : Math.min(1, (f + 1) / 2, (len - f) / 2));

const Overlays: React.FC<{ plan: Plan }> = ({ plan }) => {
  const { fps } = useVideoConfig();
  const { tl } = timeline(plan);
  const segFrom = (id?: string) => (id ? tl.find((t) => t.seg.id === id)?.from ?? 0 : 0);
  return (
    <>
      {plan.overlays.map((o, i) => {
        const from = segFrom(o.seg) + Math.round(o.at * fps);
        const dur = Math.max(1, Math.round((o.until - o.at) * fps));
        const p = o.props as never;
        const el =
          o.type === "label" ? <Label {...(p as { text: string })} end={dur} /> :
          o.type === "kinetic" || o.type === "hook" || o.type === "ctaText" ? <Kinetic {...(p as { lines: [] })} /> :
          o.type === "url" ? <UrlBar {...(p as { text: string; typeFrom: number; typeTo: number; enterAt: number })} /> : null;
        return (
          <Sequence key={i} from={from} durationInFrames={dur} layout="none" name={`${o.type} ${i}`}>
            {el}
          </Sequence>
        );
      })}
    </>
  );
};

export const Edit: React.FC<EditProps> = ({ resolved }) => {
  const { fps } = useVideoConfig();
  if (!resolved) return null;
  const plan = resolved;
  const { tl, endFrom, total } = timeline(plan);
  const words = outputWords(plan);
  const vr = voiceRanges(plan);
  const g = plan.grade ?? {};
  return (
    <AbsoluteFill style={{ backgroundColor: C.paper }}>
      {tl.map(({ seg, from, dur }) => (
        <Sequence key={seg.id} from={from} durationInFrames={dur} name={seg.id}>
          {seg.kind === "footage" ? (
            <Footage
              src={plan.sources[seg.src].file}
              srcW={plan.sources[seg.src].w}
              srcH={plan.sources[seg.src].h}
              keys={seg.framing ?? [{ t: 0, cx: plan.sources[seg.src].w / 2, cy: plan.sources[seg.src].h / 2, z: 1 }]}
              trimBefore={Math.round(seg.in * fps)}
              muted={seg.muted}
              volume={(f) => edge(f, dur)}
              grade={{ ...g, ...(seg.grade ?? {}) }}
              fps={fps}
            />
          ) : (
            <AbsoluteFill style={{ background: seg.tone === "light" ? C.light : C.paper }} />
          )}
        </Sequence>
      ))}
      <Overlays plan={plan} />
      {plan.subtitles.enabled ? <Subtitles words={words} mute={plan.subtitles.mute ?? []} /> : null}
      <Sequence from={endFrom} durationInFrames={total - endFrom} name="Cierre">
        <EndCard {...plan.endCard} />
      </Sequence>
      {(plan.voiceover ?? []).map((v, i) => (
        <Sequence key={`vo${i}`} from={Math.round(v.at * fps)} name={`VO ${i}`} layout="none">
          <Audio src={staticFile(v.file)} volume={v.gain ?? 1} />
        </Sequence>
      ))}
      {plan.music ? (
        <Audio
          src={staticFile(plan.music.file)}
          volume={(f) => {
            const m = plan.music!;
            const inVoice = vr.some(([a, b]) => f >= a - 6 && f <= b + 6);
            const fadeOut = interpolate(f, [total - 30, total], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            const fadeIn = interpolate(f, [0, 15], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            return (inVoice ? m.ducked : m.level) * fadeOut * fadeIn;
          }}
        />
      ) : null}
      {(plan.sfx ?? []).map((s, i) => (
        <Sequence key={`sfx${i}`} from={Math.round(s.t * fps)} layout="none">
          <Audio src={staticFile(`sfx/${s.name}.wav`)} volume={s.gain ?? 0.5} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
