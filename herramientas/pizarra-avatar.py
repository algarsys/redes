#!/usr/bin/env python3
"""Mete una partida real en la pizarra digital que sale detrás del avatar (vídeo de ElevenLabs).

La pizarra del avatar sale en blanco liso: se localiza esa pantalla blanca en el primer fotograma, se pinta la
partida encima (ajustada a la pantalla, con el brillo de la escena) y la persona se vuelve a poner delante con una
máscara (segmentación de MediaPipe + clave de blanco para que el pelo y las manos queden limpios).

Uso: python3 herramientas/pizarra-avatar.py avatar.mp4 partida.mp4 desde_s velocidad modelo.tflite salida.mp4
  - desde_s: segundo de la partida por el que empieza.
  - velocidad: 1 = normal; 1.2 = la partida va un 20 % más rápida para que quepa en el vídeo.
Sale sin audio, al tamaño del avatar; el audio y los rótulos se ponen después con ffmpeg.
"""
import sys, subprocess, json
import numpy as np, cv2
import mediapipe as mp
from mediapipe.tasks import python as mpt
from mediapipe.tasks.python import vision

AV, GAME, DESDE, VEL, MODELO, OUT = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), sys.argv[5], sys.argv[6]

def info(p):
    j = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
        'stream=width,height,r_frame_rate,nb_frames', '-show_entries', 'format=duration', '-of', 'json', p]))
    s = j['streams'][0]; n, d = map(int, s['r_frame_rate'].split('/'))
    return s['width'], s['height'], n / d, float(j['format']['duration'])

W, H, FPS, DUR = info(AV)
cap = cv2.VideoCapture(AV)
ok, f0 = cap.read(); assert ok

# 1) Pantalla blanca: blanco poco saturado y muy claro, la mancha más grande de la mitad de arriba.
hsv = cv2.cvtColor(f0, cv2.COLOR_BGR2HSV)
blanco = ((hsv[..., 2] > 238) & (hsv[..., 1] < 22)).astype(np.uint8)  # la pared es más oscura (V~210)
blanco[int(H * 0.75):] = 0
blanco = cv2.morphologyEx(blanco, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(blanco)
k = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
x, y, w, h = st[k, :4]
# Recorta 2 px para no pisar el marco; si toca el borde izquierdo, la pantalla sigue fuera de plano.
x0, y0, x1, y1 = x + 2, y + 2, x + w - 2, y + h - 2
if x <= 1: x0 = 0
nivel = np.percentile(f0[y0:y1, x0:x1][blanco[y0:y1, x0:x1] > 0], 60, axis=0)  # color del blanco de la escena (BGR)
print(json.dumps({'avatar': [W, H, round(FPS, 3), DUR], 'pantalla': [int(x0), int(y0), int(x1), int(y1)],
                  'blanco': [round(float(v), 1) for v in nivel]}))

# 2) Dónde va la partida (16:10) dentro de la pantalla: a lo alto de la pantalla y pegada a su borde derecho
#    (o al izquierdo con ANCLA=izq); lo que no cabe queda fuera de plano, como en una cámara real.
gw, gh, gfps, gdur = info(GAME)
ph = y1 - y0; pw = x1 - x0
esc = ph / gh
if gw * esc < pw: esc = pw / gw  # que llene la pantalla a lo ancho
tw, th = int(round(gw * esc)), int(round(gh * esc))
# ANCLA=izq: pegada al borde izquierdo de la pantalla (lo que sobra se va por la derecha, detrás del avatar)
import os
ox = x0 if os.environ.get('ANCLA', 'der') == 'izq' else x1 - tw
oy = y0 + (ph - th) // 2

gcap = cv2.VideoCapture(GAME)
def frame_partida(t):
    gcap.set(cv2.CAP_PROP_POS_MSEC, (DESDE + t * VEL) * 1000)
    ok, g = gcap.read()
    return g if ok else None

# Tono de pantalla: los blancos de la partida pasan al blanco de la escena; un pelín de desenfoque y brillo.
tono = (nivel / 255.0).astype(np.float32)

seg = vision.ImageSegmenter.create_from_options(vision.ImageSegmenterOptions(
    base_options=mpt.BaseOptions(model_asset_path=MODELO), running_mode=vision.RunningMode.VIDEO,
    output_confidence_masks=True, output_category_mask=False))

ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}',
    '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', OUT],
    stdin=subprocess.PIPE)

cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
i = 0; ultima = None
reg = (slice(y0, y1), slice(x0, x1))
while True:
    ok, f = cap.read()
    if not ok: break
    t = i / FPS
    g = frame_partida(t)
    if g is None: g = ultima
    ultima = g
    capa = np.full((H, W, 3), nivel, np.float32)
    gs = cv2.resize(g, (tw, th), interpolation=cv2.INTER_AREA).astype(np.float32) * tono
    gs = cv2.GaussianBlur(gs, (0, 0), 0.7)
    # pega la partida recortada a lo que se ve de pantalla
    ax0, ay0 = max(ox, x0), max(oy, y0); ax1, ay1 = min(ox + tw, x1), min(oy + th, y1)
    capa[ay0:ay1, ax0:ax1] = gs[ay0 - oy:ay1 - oy, ax0 - ox:ax1 - ox]

    # máscara de la persona
    rgb = cv2.cvtColor(f, cv2.COLOR_BGR2RGB)
    r = seg.segment_for_video(mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb), int(t * 1000))
    fondo = r.confidence_masks[0].numpy_view()
    persona = cv2.resize(1.0 - fondo, (W, H), interpolation=cv2.INTER_LINEAR)
    hs = cv2.cvtColor(f, cv2.COLOR_BGR2HSV).astype(np.float32)
    # blanco de pantalla (muy claro y casi sin color); la americana beige o la piel no entran
    blancura = np.clip((hs[..., 2] - 200) / 30, 0, 1) * np.clip((30 - hs[..., 1]) / 15, 0, 1)
    # dentro de la silueta (lejos del borde) es persona seguro; en la franja del borde manda la clave de blanco,
    # que es la que recorta bien el pelo y los dedos
    nucleo = cv2.erode((persona > 0.5).astype(np.uint8), np.ones((31, 31), np.uint8)) > 0
    alfa = np.where(nucleo, 1.0, np.where(persona < 0.12, 0.0, 1.0 - blancura)).astype(np.float32)
    # el borde claro que deja el vídeo entre el pelo y el blanco: se come 2 px en la franja del borde
    alfa = np.where(nucleo, alfa, np.minimum(alfa, cv2.erode(alfa, np.ones((5, 5), np.uint8))))
    alfa = cv2.GaussianBlur(alfa, (0, 0), 0.8)[..., None]

    out = f.astype(np.float32)
    zona = out[reg]; a = alfa[reg]
    # quita el blanco que se cuela en los bordes semitransparentes (pelo) antes de mezclar
    limpio = np.clip((zona - (1 - a) * nivel) / np.maximum(a, 0.2), 0, 255)
    zona = np.where(a < 0.98, limpio, zona)
    out[reg] = a * zona + (1 - a) * capa[reg]
    ff.stdin.write(np.clip(out, 0, 255).astype(np.uint8).tobytes())
    i += 1

ff.stdin.close(); ff.wait()
print(json.dumps({'fotogramas': i, 'partida_en_pantalla': [int(ox), int(oy), tw, th]}))
