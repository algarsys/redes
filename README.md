# Redes

Imágenes y vídeos que se publican en Instagram y Facebook de las marcas de Algarsys (Tira y afloja, ReservaDeportes y PadelMagic), programados con Metricool. Este repositorio solo existe para que cada archivo tenga un enlace público: todo lo que hay aquí es contenido que se publica.

## Carpetas

- `publicaciones/AAAA-MM-DD-marca-tema/`: lo que sale ese día. Lleva las imágenes o el vídeo y `texto.txt` con el texto de la publicación.
- `marcas/<marca>/`: plantillas HTML de cada marca, sus fuentes y, en Tira y afloja, `juegos.json` (los juegos de la portada) y `capturas/` (una captura de cada juego).
- `marcas/tirayafloja/partidas/<id>.mp4`: partidas grabadas (1280x800, sin sonido) para montar Reels con `plantilla-reel-juego.html` y `herramientas/reel.sh`.
- `herramientas/`: scripts para sacar las imágenes de las plantillas (`foto.js`), la lista de juegos (`catalogo.js`) y las capturas (`capturas.js`).
- `publicado.md`: lo que ya está programado o publicado, para no repetir.

## Sacar una imagen de una plantilla

    node herramientas/foto.js marcas/tirayafloja/plantilla-juego.html salida.png 1080 1350 '{"id":"camellos","nombre":"Carrera de camellos","desc":"...","cursos":"1º a 6º de Primaria"}'

Formatos: feed 1080x1350 (4:5) o 1080x1080; carrusel de hasta 10 imágenes; Reel 1080x1920 en MP4 con portada JPG.
Instagram admite como máximo 5 hashtags por publicación (desde diciembre de 2025).

## Enlace público de un archivo

    https://raw.githubusercontent.com/algarsys/redes/main/<ruta del archivo>

## Reel con una partida

    node herramientas/foto.js marcas/tirayafloja/plantilla-reel-juego.html fondo.png 1080 1920 '{"gancho":"¿Qué equipo gana?","nombre":"Tira y afloja","linea":"...","cta":"5 partidas gratis en tirayafloja.com"}'
    herramientas/reel.sh fondo.png marcas/tirayafloja/partidas/tira-y-afloja.mp4 0 26 reel.mp4

La portada del Reel: la misma plantilla con "foto" (un fotograma de la partida) y guardada en JPG.

## Reel corto con gancho

Pregunta grande arriba ("Elige un camello. ¿Cuál gana?"), la partida acelerada y el final a velocidad normal, y abajo una
frase que cambia al final para pedir comentarios. Unos 15 segundos. La música se pone al programarlo, con la de Instagram.

    node herramientas/foto.js marcas/tirayafloja/plantilla-reel-gancho.html a.png 1080 1920 '{"gancho":"...","nombre":"...","linea":"Mira hasta el final."}'
    node herramientas/foto.js marcas/tirayafloja/plantilla-reel-gancho.html b.png 1080 1920 '{"gancho":"...","nombre":"...","linea":"¿Ha ganado el tuyo? Dinos tu color en comentarios."}'
    ESCALA=1016:635 POS=32:700 herramientas/reel-gancho.sh a.png b.png marcas/tirayafloja/partidas/camellos.mp4 0.4 34.6 36.4 2.6 reel.mp4

## Reel con vídeos de partidas reales

Para vídeos grabados en clase o en casa: cada trozo recortado a la pantalla del juego (que no salgan caras ni la barra
del navegador), con su pregunta arriba y el nombre del juego, y una escena final con el logo. Fondo de cada escena con
plantilla-reel-clase.html ("video":[x,y,ancho,alto] marca el hueco) y cada escena con ffmpeg: trim, setpts para
acelerar, crop, scale al hueco y overlay sobre el fondo; las escenas, con los mismos ajustes, se unen con el concat de
ffmpeg y -c copy. Los vídeos originales no se suben al repositorio. Ejemplo: publicaciones/2026-11-29-tirayafloja-reel-partidas-reales.

## Reel por escenas con final para seguir

Varias partidas seguidas (o una sola en tramos con distinta velocidad) sobre fondos de plantilla-reel-gancho.html, y al
final la escena fija de "Síguenos" (plantilla-reel-clase.html con "final"). La receta en JSON, como en el ejemplo de
herramientas/reel-escenas.py:

    python3 herramientas/reel-escenas.py receta.json reel.mp4

## Reel de ReservaDeportes con la demo interactiva de la web

    node herramientas/graba-demo-reservadeportes.js /tmp/vdemo     # graba el paso 1 de /demo-interactiva/ (móvil + panel)
    node herramientas/foto.js marcas/reservadeportes/plantilla-reel-demo.html a.png 1080 1920 '{"gancho":"...","linea":"...","cta":"reservadeportes.com"}'

Con ffmpeg: recorte del panel crop=730:520:486:176 escalado a 1000x712 en 40:500, y del móvil crop=306:626:147:138 en
60:1236 (los tiempos de cada toque quedan en demo.json). Ejemplo: publicaciones/2026-12-02-reservadeportes-reel-demo-panel.

## Reel de ReservaDeportes con el teclado de acceso

`herramientas/graba-teclado-reservadeportes.js` graba el paso 2 de la demo en modo teclado (código antes de hora, a su hora y al acabar) y `plantilla-reel-teclado.html` es el fondo: los recortes y posiciones están en su comentario. Ejemplo: publicaciones/2026-12-23-reservadeportes-reel-teclado.

## Reel de ReservaDeportes con las tarifas (empadronado / no empadronado)

`herramientas/graba-tarifa-reservadeportes.js` graba el paso 1 de la demo cambiando la tarifa en "Tu reserva" y `plantilla-reel-tarifa.html` es el fondo (hueco alto para el móvil y el selector; recorte y posición en su comentario). Ejemplo: publicaciones/2026-12-28-reservadeportes-reel-tarifas.

## Reel de retos con cuenta atrás (Tira y afloja)

`plantilla-reel-reloj.html` ("¿Qué hora es?", 3 rondas) se saca fotograma a fotograma, ya dentro de la zona segura (no pasa por encoge-reel.sh):

    node herramientas/reel-reloj.js marcas/tirayafloja/plantilla-reel-reloj.html datos.json reel.mp4 portada.jpg 2.19

Reto de dibujos con valor escondido: `plantilla-reto-iconos.html` (estrella, regalo, árbol).

## Reel de Une los puntos a pantalla casi completa (Tira y afloja)

El formato que mejor ha funcionado (Reel del 26 de noviembre: 50.000 personas, 20 s de visionado medio): la partida grande, una pregunta corta arriba y el dibujo que sale al final. `herramientas/graba-unepuntos.js` juega la partida en tirayafloja.com (cada ronda, un dibujo y un modo: de 2 en 2, hacia atrás, letras) y `herramientas/reel-puntos.sh` la monta sobre `plantilla-reel-puntos.html`. Este formato deja ya los márgenes (60 px a los lados, todo por encima de y=1500) y no pasa por encoge-reel.sh. Cada grabación gasta una partida gratis de la web desde esta máquina.

    node herramientas/graba-unepuntos.js /tmp/vpuntos 380 3
    herramientas/reel-puntos.sh fondo.png /tmp/vpuntos/video.webm desde hasta reel.mp4

## Zona segura de los reels (obligatorio)

En los móviles altos, Instagram y sobre todo Facebook rellenan la pantalla con el vídeo 9:16 y recortan unos 100 px
de cada lado: lo que llega al borde (logo, títulos, el marco de la partida) sale cortado. Todo reel termina con
herramientas/encoge-reel.sh, que encoge el fotograma al 80 % (860 px de ancho, centrado) y rellena con el color de
fondo. reel-gancho.sh y reel-escenas.py ya lo hacen solos; un reel montado a mano tiene que pasar por él antes de
publicarse. La portada (portada.jpg) igual: 860 px de ancho centrados sobre el color de fondo.

## PadelMagic (marcas/padelmagic/)

- `datos.md`: lo único que se puede afirmar (modelos, estructura, montaje, estilo). Leer antes de escribir nada.
- `proyectos.json` y `proyectos/<slug>.jpg`: 89 proyectos de padelmagic.es con su texto, país, modelo y enlace (las fotos ya llevan la marca de agua). Sin los de Alemania ni Liverpool.
- `cubiertas/`: renders de la cubierta ARC-TOP de la web (con marca de agua; `estructura.jpg` no la lleva).
- En el tipo dato, "tam" ajusta el tamaño de una cifra larga (por ejemplo "23.200 mm" con tam 160).
- `fabrica/` (nave, corte, soldadura, pintura, carga) y `modelos/` (renders y fotos de los modelos).
- `logo-blanco.png`: logo en blanco para fondo azul, siempre grande.
- Plantillas 1080x1350: `plantilla-proyecto.html` (foto arriba y franja azul con logo, título y una línea) y `plantilla-carrusel.html` (tipos portada, paso y final; en LinkedIn se publica como documento PDF con linkedinData.publishImagesAsPDF).

    node herramientas/foto.js marcas/padelmagic/plantilla-proyecto.html 1.jpg 1080 1350 '{"foto":"proyectos/finolhu-baa-atoll-maldives.jpg","titulo":"Finolhu Baa Atoll, Maldivas","meta":"Pista a medida en entorno marino","pos":"50% 50%"}'

LinkedIn: textos más largos y técnicos que en Instagram, con el enlace escrito (en LinkedIn sí se puede pulsar) y 3 a 5 hashtags.

Coherencia sin monotonía: todas las piezas de PadelMagic salen de estas dos plantillas y comparten azul #1E3A6B, logo blanco grande, Archivo e Inter y 1080x1350 (fotos con marca de agua). Lo que cambia es la composición: proyecto, carrusel (portada, paso, final), equipo (caras del equipo), persona (foto al lado del nombre, cargo y lo que hace, con una foto de su trabajo debajo; con "cita" solo si es una frase real suya) y dato (una cifra grande). No repetir la misma composición dos publicaciones seguidas.
- Vídeo listo sin programar: `publicaciones/sin-fecha-padelmagic-linkedin-configurator/` (reel del configurador 3D en inglés, con su texto). Úsalo en LinkedIn para el punto 9 de la serie (3D configurator) y cambia la carpeta a la fecha en que salga.
- `plantilla-reel.html` (1080x1920): Reel con intro, fotos con golpe de zoom y textos que entran, y cierre con el logo. Se saca fotograma a fotograma con window.monta(d) y window.escena(t, dur). Para fotos a pantalla completa hacen falta originales grandes (las de proyectos/ son pequeñas): se cogen de la página del proyecto en padelmagic.es; la plantilla les pone la marca de agua.
- `equipo/<nombre>.jpg`: fotos del equipo (las de padelmagic.es/quienes-somos), con el nombre y el cargo que pone la web.

Idioma en LinkedIn: en inglés, con los enlaces a la versión inglesa de padelmagic.es. En español solo lo dirigido a clubes de España. Instagram y Facebook siguen en español.
