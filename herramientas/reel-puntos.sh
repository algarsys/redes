#!/bin/bash
# Reel de Une los puntos (u otro juego con un panel por equipo) casi a pantalla completa, sobre plantilla-reel-puntos.html.
# Uso: herramientas/reel-puntos.sh fondo.png partida.webm desde hasta salida.mp4
#   Recorta el panel azul (RECORTE=620:720:15:85 por defecto), lo escala a 960x1115 en 60:360, a velocidad normal,
#   y deja el último fotograma PARADA segundos (1.0). No pasa por encoge-reel.sh: el fondo ya deja los márgenes.
set -e
F="$1"; V="$2"; A="$3"; B="$4"; O="$5"
RECORTE="${RECORTE:-620:720:15:85}"; PARADA="${PARADA:-1.0}"
D=$(python3 -c "print(round($B-$A+$PARADA,3))")
ffmpeg -v error -y -loop 1 -framerate 30 -i "$F" -i "$V" -filter_complex \
  "[1:v]trim=$A:$B,setpts=PTS-STARTPTS,crop=$RECORTE,scale=960:1115:flags=lanczos,fps=30,tpad=stop_mode=clone:stop_duration=$PARADA[p];[0:v][p]overlay=60:360:eof_action=pass,format=yuv420p,fade=t=out:st=$(python3 -c "print($D-0.25)"):d=0.25[v]" \
  -map "[v]" -an -c:v libx264 -preset veryfast -crf 18 -profile:v high -movflags +faststart -r 30 -t "$D" "$O"
echo "$O: $D s"
