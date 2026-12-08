#!/usr/bin/env bash
# Corrige solo el audio de un export (sin recodificar la imagen): loudnorm 2 pasadas a −14 LUFS / −2 dBTP.
set -euo pipefail
E="${1:?mp4}"
J=$(ffmpeg -hide_banner -nostats -i "$E" -af loudnorm=I=-14:TP=-2:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
read -r I TP LRA TH OFF <<< "$(echo "$J" | python3 -c "import sys,json;d=json.load(sys.stdin);print(d['input_i'],d['input_tp'],d['input_lra'],d['input_thresh'],d['target_offset'])")"
ffmpeg -v error -y -i "$E" -map 0:v -map 0:a -c:v copy -af "loudnorm=I=-14:TP=-2:LRA=11:measured_I=$I:measured_TP=$TP:measured_LRA=$LRA:measured_thresh=$TH:offset=$OFF:linear=true,aresample=48000" -c:a aac -b:a 256k -ar 48000 -movflags +faststart "$E.fix.mp4"
mv "$E.fix.mp4" "$E"
