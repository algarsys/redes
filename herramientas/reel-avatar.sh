#!/bin/bash
# Reel 1080x1920 a 30 fps con el avatar (ya con la partida en la pizarra): marca arriba, subtítulos y escena final.
# Uso: bash herramientas/reel-avatar.sh comp.mp4 audio.mp4 capas_dir salida.mp4
#   comp.mp4  vídeo del avatar con la pizarra (sin audio), de herramientas/pizarra-avatar.py
#   audio.mp4 el vídeo original de ElevenLabs (de aquí sale la voz)
#   capas_dir marca.png, sub0..subN.png, final.png y frases.json ([{"t":[desde,hasta]},...])
# Planos de juego a pantalla completa (opcional), con la voz por debajo:
#   CORTES="1.25-4.45,7.9-12" JUEGO=partida.mp4 FONDO=fondo-juego.png  (la partida ya sincronizada con la voz,
#   que va en un marco de 1000x625 en x=40, y=640)
set -e
V="$1"; A="$2"; C="$3"; O="$4"; FIN="${FIN:-2.6}"; FUNDIDO=0.4
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$A")
N=$(python3 -c "import json;print(len(json.load(open('$C/frases.json'))))")
IN="-i $V -i $A -loop 1 -framerate 30 -t $FIN -i $C/final.png -loop 1 -framerate 30 -i $C/marca.png"
F="[0:v]scale=1080:-2:flags=lanczos,crop=1080:1920,fps=30,setsar=1,trim=duration=$D[a0]"
if [ -n "$CORTES" ]; then
  IN="$IN -loop 1 -framerate 30 -i $FONDO -i $JUEGO"; NF=$((4)); NJ=$((5))
  EN=$(python3 -c "print('+'.join(f'between(t,{c.split(\"-\")[0]},{c.split(\"-\")[1]})' for c in '$CORTES'.split(',')))")
  F="$F;[$NJ:v]scale=1000:625:flags=lanczos,fps=30,setsar=1[j];[$NF:v][j]overlay=40:640:shortest=1[cj];[a0][cj]overlay=0:0:enable='$EN'[b0]"
  BASE=6
else
  F="${F/\[a0\]/[b0]}"; BASE=4
fi
F="$F;[b0][3:v]overlay=0:0:shortest=1[b1]"
P=1
for ((i=0;i<N;i++)); do
  IN="$IN -loop 1 -framerate 30 -i $C/sub$i.png"
  T=$(python3 -c "import json;t=json.load(open('$C/frases.json'))[$i]['t'];print(f'{t[0]},{t[1]}')")
  F="$F;[b$P][$((i+BASE)):v]overlay=0:0:shortest=1:enable='between(t,$T)'[b$((P+1))]"; P=$((P+1))
done
OFF=$(python3 -c "print(round($D-$FUNDIDO,3))")
F="$F;[2:v]fps=30,setsar=1,format=yuv420p[fin];[b$P]format=yuv420p[vid];[vid][fin]xfade=transition=fade:duration=$FUNDIDO:offset=$OFF[v];[1:a]apad=pad_dur=$FIN[a]"
ffmpeg -v error -y $IN -filter_complex "$F" -map "[v]" -map "[a]" -c:v libx264 -preset slow -crf 19 -profile:v high -pix_fmt yuv420p \
  -c:a aac -b:a 160k -ar 48000 -r 30 -t $(python3 -c "print(round($D-$FUNDIDO+$FIN,3))") -movflags +faststart "${O%.mp4}.tmp.mp4"
mv "${O%.mp4}.tmp.mp4" "$O"
