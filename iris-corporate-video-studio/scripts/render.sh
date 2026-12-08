#!/usr/bin/env bash
# Render final: Remotion → máster ProRes HQ + PCM → loudnorm 2 pasadas (−14 LUFS, −1,5 dBTP) → H.264 High 20 Mb/s.
# Uso: bash scripts/render.sh <slug>   (plan en public/plans/<slug>.json) → exports/<slug>.mp4
set -euo pipefail
cd "$(dirname "$0")/.."
SLUG="${1:?slug}"
TMP="exports/.tmp-$SLUG"; mkdir -p "$TMP"
npx remotion render src/index.ts Edit "$TMP/master.mov" --props="{\"plan\":\"plans/$SLUG.json\"}" --codec=prores --prores-profile=hq --audio-codec=pcm-16 --timeout=180000 --log=error
J=$(ffmpeg -hide_banner -nostats -i "$TMP/master.mov" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
read -r I TP LRA TH OFF <<< "$(echo "$J" | python3 -c "import sys,json;d=json.load(sys.stdin);print(d['input_i'],d['input_tp'],d['input_lra'],d['input_thresh'],d['target_offset'])")"
AF="loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$I:measured_TP=$TP:measured_LRA=$LRA:measured_thresh=$TH:offset=$OFF:linear=true,aresample=48000,alimiter=limit=0.84:level=false"
X=(-c:v libx264 -profile:v high -level 4.2 -preset slower -tune film -x264-params "aq-mode=3:aq-strength=0.9:deblock=-1,-1" -b:v 20M -maxrate 30M -bufsize 40M -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv)
VF="scale=in_range=full:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p"
ffmpeg -v error -y -i "$TMP/master.mov" -vf "$VF" "${X[@]}" -pass 1 -passlogfile "$TMP/x264" -an -f mp4 /dev/null
ffmpeg -v error -y -i "$TMP/master.mov" -vf "$VF" "${X[@]}" -pass 2 -passlogfile "$TMP/x264" -af "$AF" -c:a aac -b:a 256k -ar 48000 -ac 2 -movflags +faststart "exports/$SLUG.mp4"
rm -rf "$TMP"
echo "OK → exports/$SLUG.mp4"
