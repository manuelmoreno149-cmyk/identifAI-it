# identifAI-it: especificación técnica, versión 3.3 · 14. Portada nueva, modo Extremo e imagen para compartir

Parte de la especificación **3.3** (índice en `docs/ESPECIFICACION.md`) [D-252]. Recoge tres cambios pedidos por el usuario el 2026-12-10 (rama `feature/compartir-y-portada`):

1. **Portada**: se quitan el aviso del cambio de día y "Choose your case file"; encima de las tarjetas, la etiqueta del caso ("TODAY'S CASE: No. 40 · Spain") deja de ser botón y a su derecha aparece el botón "Play past cases ▾", que abre la lista de casos de siempre [D-253].
2. **Modo de 1 s**: "Bloodhound" / "Sabueso" pasa a **"Extreme" / "Extremo"** en todo lo visible; el id interno sigue siendo `perro` [D-254].
3. **Imagen para compartir**: el botón "Share result" / "Compartir resultado" genera en el navegador un PNG de 1080 x 1080 y lo comparte con la Web Share API junto al texto "Can you beat it? {url}" / "¿Puedes superarlo? {url}"; si no se pueden compartir archivos, descarga el PNG y copia el texto [D-255 a D-260].

**Sube versión (3.2 → 3.3)** [D-252]: no son ajustes pequeños (D-44): cambian reglas que ve el jugador y que fija `CLAUDE.md` (nombre del modo, forma de la portada y forma de compartir). Requisito previo **P12** (14.8): el usuario aplica en `CLAUDE.md` el texto de 14.8 antes de delegar las tareas 158 a 162.

**Manda sobre** (donde difieran): 0 (glosario: "Modo"), 1.1 (`portada`), 2.2 (`data-accion`), 2.3 (portada, botón de compartir de `resultado` y `ya-jugado`), 2.6 (R8), 3.1 (valores exactos de `portada.modo_perro`), 3.6 y 3.7 punto 7 (compartir), 7 y 4.24 (compartir), 10.5.1 (pie de la portada: desaparece `p#portada-aviso-dia`), 11.6 (`portada.pie` se retira), 12.5.1 (etiqueta y botón), 12.5.3 (R22: posición de la lista), 12.8 (compartir de archivo) y 12.11 (`casos.elegir`, `casos.aviso`). Lo que no se cita sigue igual. Las secciones 11 (qué día es hoy) y 12 (casos anteriores) siguen mandando en todo lo demás.

**Sin cambios**: reglas de los dos retos, tiempos (Extremo = 1000 ms), almacenes (`identifaiit.v3`, `identifaiit.archivo.v1`, `identifaiit.idioma`), datos (`data/calendario.json` v5 y `data/facts/` v2), estados y eventos de `transicion` (no hay eventos nuevos), ofuscación, archivo de casos publicado, anuncios.

---

## 14.1 Portada [D-253]

### 14.1.1 Qué se ve (sustituye a la fila `portada` de 1.1)

Cabecera con logo, lema y selector EN | ES (sin cambios); **una fila** con la etiqueta del caso a la izquierda y el botón "Play past cases ▾" / "Elegir casos anteriores ▾" a la derecha; en modo archivo, debajo, la fecha del caso y "Back to today" / "Volver a hoy"; las dos tarjetas de reto; hueco de anuncio (vacío); pie con la fila de enlaces (sin el aviso del cambio de día).

- **Hoy**: "TODAY'S CASE: No. 40 · Spain" / "CASO DEL DÍA: N.º 40 · España" (número y tema del día).
- **Modo archivo** (12.1): "ARCHIVED CASE: No. 12 · Theme" / "CASO DEL ARCHIVO: N.º 12 · Tema", y debajo `#portada-archivo` con la fecha y "Back to today" (como ahora).
- Solo el tipo ("TODAY'S CASE:", "CASO DEL DÍA:") va en mayúsculas, **por CSS**; el número ("No. 40", "N.º 40") y el tema se muestran tal cual (por eso "No." no se convierte en "NO.").
- **Se quitan**: `h2#portada-elige` ("Choose your case file" / "Elige tu expediente") y `p#portada-aviso-dia` ("New cases daily at midnight, Spanish time (CET)." / "Casos nuevos a medianoche, hora de España."). El cambio de día a medianoche de España **ya está** en Cómo jugar (normas) y en Preguntas frecuentes, en los dos idiomas (D-212; `herramientas/contenido/{en,es}/como_jugar.html` y `preguntas.html`): el cronista solo comprueba que sigue ahí (tarea 159).
- **Sin cambios de estados ni eventos**: el botón despacha lo mismo que la etiqueta-botón de 12.5.1 (abrir `dialog#casos`); "Back to today" sigue siendo `ELEGIR_CASO {n: nHoy}`.

### 14.1.2 Contrato HTML (sustituye a `div#portada-dia` de 12.5.1 y elimina `h2#portada-elige`)

```html
<div id="portada-dia">
  <h2 id="portada-etiqueta">
    <span id="portada-etiqueta-tipo"></span>
    <span id="portada-caso"></span>
    <span id="portada-tema"></span>
  </h2>
  <button type="button" id="portada-dia-boton" data-accion="abrir-casos"
          aria-haspopup="dialog" aria-expanded="false" aria-controls="casos">
    <span class="boton-texto" data-texto="casos.elegir">[[casos.elegir]]</span>
    <span class="portada-dia-flecha" aria-hidden="true"></span>
  </button>
  <p id="portada-archivo" hidden>
    <span id="portada-archivo-texto"></span>
    <button type="button" class="boton-hoy" data-accion="volver-hoy"><span class="boton-texto" data-texto="casos.volver_hoy">[[casos.volver_hoy]]</span></button>
  </p>
</div>
```

- `h2#portada-etiqueta` (no es botón ni enfocable): main.js pone, en cada render de `portada` y en cada `CAMBIAR_IDIOMA`,
  - `#portada-etiqueta-tipo` = `portada.caso_hoy` o, con `estado.archivo`, `portada.caso_archivo`; CSS `text-transform: uppercase` **solo en este `span`**;
  - `#portada-caso` = `rellenar(portada.numero_caso, {n})`;
  - `#portada-tema` = `estado.tema[idioma]` (CSS le antepone "· ", como ahora); vacío y `hidden` sin tema.
  - Sin caso (`estado.n === null`): `h2#portada-etiqueta` con `hidden` (como antes `#portada-caso`).
- `#portada-dia-boton`: **mismo id, misma `data-accion` y mismos `aria-*`** que en 12.5.1 (así main.js no cambia de ganchos: `aria-expanded`, foco al cerrar la lista, posición de la lista). Ahora su texto es visible: `casos.elegir` + `.portada-dia-flecha` (▾ dibujada con CSS, D-165; gira 180° con `aria-expanded="true"`). Nombre accesible = su texto ("Play past cases").
  - Aspecto **secundario y discreto** (no compite con las tarjetas): borde fino o discontinuo en ámbar, fondo transparente, letra ≥ 14 px, 44 px de alto como mínimo, foco visible. Lo concreta el perito-visual.
  - Con una sola fila en la lista (día 1) el botón sigue visible y la lista muestra `casos.vacia`, como ahora.
- `#portada-archivo-texto` = `rellenar(casos.aviso, {fecha: formatearFecha(fechaCaso, idioma)})`. `casos.aviso` cambia a "Case date: {fecha}" / "Fecha del caso: {fecha}" (ya no repite "Archive case", que ahora dice la etiqueta) [DP-131].
- Modo prueba (cerrado; si se reabriera): `#portada-dia-boton` con `hidden` y el `select#selector-prueba-dia` se inserta tras `h2#portada-etiqueta`.
- **Ids que desaparecen**: `portada-elige`, `portada-aviso-dia`. **Ids nuevos**: `portada-etiqueta`, `portada-etiqueta-tipo`. El `span.solo-lectores` con `casos.elegir` dentro del botón pasa a ser `span.boton-texto` visible. Ninguno lleva palabras prohibidas (0.1).
- `footer#portada-pie` (sustituye a 10.5.1): solo `nav#portada-enlaces` con sus cinco enlaces (y, cuando toque, el botón de consentimiento de 13); sin `p#portada-aviso-dia`.

### 14.1.3 Composición: R8 (3.3) y R22 (ajuste)

- **R8 (3.3)**: `#portada-dia` es una fila flexible que puede partirse (`display: flex; flex-wrap: wrap; align-items: center; column-gap: 16px; row-gap: 4px`). `h2#portada-etiqueta` a la izquierda (`flex: 1 1 auto`); `#portada-dia-boton` a la derecha (`flex: none; margin-left: auto`), **en la misma línea si cabe**; si no cabe (móvil estrecho), el botón baja a la línea siguiente **alineado a la derecha** (lo da `margin-left: auto`). `#portada-archivo` ocupa siempre una línea propia debajo (`flex-basis: 100%`), alineado a la izquierda, letra ≥ 14 px. El tema puede ir en dos líneas dentro del `h2`; nunca se recorta. La etiqueta no baja de su tamaño actual. Orden de compresión si algo no cupiera: la de R8 (ilustración de las tarjetas hasta 56 px).
- **Sin scroll** (`scrollHeight ≤ innerHeight`) en **360 x 640, 390 x 844, 640 x 360, 1280 x 720 y 1920 x 1080**, en los dos idiomas, hoy y en modo archivo (con el tema más largo de los datos de prueba en español). Quitar el título y el aviso del pie libera alto: no hace falta compresión nueva.
- **R22 (ajuste)**: la lista pequeña (ancho ≥ 600 **y** alto ≥ 500) se coloca justo debajo del botón, **alineada a su borde derecho** (antes, al izquierdo, porque el botón estaba a la izquierda): main.js abre el diálogo, mide su ancho `w` y pone `--casos-izquierda` = `max(16, min(rect.right − w, innerWidth − w − 16))` px y `--casos-arriba` = `rect.bottom + 4` px, al abrir y en cada `resize`. La hoja inferior (móvil) no cambia.

### 14.1.4 Textos (cronista)

| Clave | `en` | `es` | Estado |
|---|---|---|---|
| `portada.caso_hoy` | Today's case: | Caso del día: | **exacto** (usuario); mayúsculas por CSS |
| `portada.caso_archivo` | Archived case: | Caso del archivo: | **exacto** (usuario); mayúsculas por CSS |
| `portada.numero_caso` | No. {n} | N.º {n} | **exacto** (usuario) |
| `casos.elegir` | Play past cases | Elegir casos anteriores | **exacto** (usuario); límite 30 |
| `casos.aviso` | Case date: {fecha} | Fecha del caso: {fecha} | propuesta [DP-131]; límite 40 rellenado |
| `portada.pie` | — | — | **se retira** (y su límite de 48) |
| `portada.elige_reto` | — | — | **se retira** |

- `portada.etiqueta_caso` ("Case #{n}" / "Caso n.º {n}") **sigue**: la usan las filas de la lista, el resultado, `ya-jugado` y el texto compartido.
- Límites: los tres nuevos de `portada`, 30 rellenados.

---

## 14.2 Modo Extremo [D-254]

- **Nombres visibles**: Investigator / Investigador, Normal, **Extreme / Extremo** (antes Bloodhound / Sabueso). Tiempo sin cambios: **1000 ms** por imagen, con el mismo sobre sellado.
- **El id interno no cambia**: el modo sigue siendo `perro` en `MODOS` (`['investigador', 'normal', 'perro']`), en `modoValido`, en `estado.modo`, en `ajustes.modo` y `partidas[f].modo` de `identifaiit.v3` y `identifaiit.archivo.v1`, en `data-modo` de `#app`, en el radio `#modo-perro` (`value="perro"`) y en las claves de texto `portada.modo_perro` y `portada.desc_perro`. Así no se rompen partidas, ajustes ni rachas guardadas, ni hace falta migrar nada.
- **Valores exactos nuevos** (sustituyen a la fila de 3.1): `portada.modo_perro` = **"Extreme"** (`en`) y **"Extremo"** (`es`). `portada.desc_perro` no cambia ("1 second to examine" / "1 segundo para examinar").
- **Dónde cambia el texto** (todo sale de `portada.modo_perro` o de los textos de contenido):
  - Juego: casillas de `instrucciones`, `#caso-modo`, `#resultado-reto`, `#ya-jugado-modo`, texto compartido de solo texto ("Mode: Extreme" / "Modo: Extremo") y pestaña de la imagen para compartir (14.3).
  - Contenido: `herramientas/contenido/{en,es}/como_jugar.html` (única página que hoy nombra el modo); el cronista busca además "Bloodhound" y "Sabueso" en todo `herramientas/contenido/` y `js/textos.js` (también en preguntas, guías, sobre y archivo) y los cambia. Después, `npm run paginas`.
  - Las páginas del archivo de casos no nombran modos: no cambian.
- **Spec**: todos los ejemplos y criterios anteriores que dicen "Bloodhound" o "Sabueso" (7, 4.24, 12.1, 12.8, criterios 34, 262 y 377, 9b) se leen con "Extreme" / "Extremo". Los tests (`tests/compartir.test.mjs`, `tests/textos.test.mjs`, `tests/casos-anteriores.test.mjs`) se actualizan en la tarea 158.
- Anti-trampas: "extremo"/"extreme" no son palabras prohibidas.

---

## 14.3 Imagen PNG para compartir [D-255 a D-260]

### 14.3.1 Reglas

- **Un único botón** "Share result" / "Compartir resultado" (`compartir.boton`, sin cambios de texto ni de marcado: `button[data-accion="compartir"]`) en `resultado` y en `ya-jugado` [D-255, DP-127]. No hay botón aparte de "compartir texto".
- Al pulsarlo se comparte **una imagen PNG de 1080 x 1080** generada en el navegador con `<canvas>` (sin servidor, sin peticiones) y el texto:
  - `en`: `Can you beat it? {url}` · `es`: `¿Puedes superarlo? {url}` (clave `compartir.texto_png`, **exacta**).
  - `{url}` = `urlDelJuego()` (p. ej. `https://identifaiit.com/es/`); en un caso del archivo jugado desde el archivo (`origen: 'archivo'`, 12.8), `urlDeCaso(urlDelJuego(), n)` (`…/es/?caso=12`). Un caso jugado en su día y visto desde el archivo (`origen: 'dia'`) se comparte como un caso normal, sin `?caso=` (como D-233).
- **Con `navigator.canShare({files: [archivo], text})` verdadero** (móviles): `navigator.share({files: [archivo], text})`.
- **Si no** (ordenador, o si `share` falla con un error que no sea `AbortError`): se **descarga** el PNG y se **copia el texto** al portapapeles, con un aviso en `#compartir-aviso` ("Image downloaded and text copied" / "Imagen descargada y texto copiado"). Si el portapapeles falla: aviso "Image downloaded" / "Imagen descargada" y `#compartir-manual` con el texto, como ahora.
- **Reserva de solo texto** [D-256]: si no se puede generar el PNG (sin `canvas`, `toBlob` devuelve `null`, o las fuentes no cargan en 3 s), el botón hace **exactamente lo de hoy**: `textoCompartir` con las plantillas actuales (`compartir.plantilla*`, que no cambian salvo el nombre del modo), `navigator.share({text})` → portapapeles → `#compartir-manual`.
- **Qué no sale nunca en la imagen** (anti-trampas): ninguna foto ni recorte de foto (no se llama a `drawImage`), ninguna afirmación, aclaración, detalle ni prompt, ni si cada prueba era auténtica o generada (real/IA, dato/bulo). Solo **acierto o fallo por posición** (lo mismo que los cuadros 🟩🟥 del texto), el número de aciertos, el tema del día (no es secreto, D-231, D-257), el número y la fecha del caso, el reto, el modo y la racha.
- No se guarda nada: el PNG vive solo en memoria (un `Blob`) mientras la pantalla está abierta; no se escribe en `localStorage`, ni se inserta en el DOM, ni se muestra vista previa.

### 14.3.2 Cuándo se genera (activación del usuario)

`navigator.share` exige una activación reciente del usuario (en WebKit, muy corta). Por eso el PNG **se prepara al entrar** en `resultado` o en `ya-jugado`, no al pulsar:

1. Al pintar `resultado` o `ya-jugado` por primera vez (no en el bucle de 1 s), main.js llama a `crearPng(datosTarjeta(…))` y guarda la promesa en memoria (`pngPreparado`), junto con la clave `reto|n|idioma|resultados`.
2. Al pulsar Compartir: si la promesa ya se resolvió, `compartirPng` se llama sin esperas; si aún no, se espera (si `share` falla después por falta de activación, `NotAllowedError`, se pasa a descargar y copiar).
3. Al salir de la pantalla, `pngPreparado = null` (el `Blob` se libera).
4. En `resultado` y `ya-jugado` no se puede cambiar de idioma (1.1), así que la imagen siempre está en el idioma vigente.

### 14.3.3 Fuentes [D-259]

- Solo las alojadas en `fonts/` (`@font-face` de `css/base.css`): **Oswald 600** (`fonts/oswald-600.woff2`, la única Oswald del repositorio) y **Special Elite 400**. Donde el diseño dice "Oswald 700" se usa **Oswald 600** [DP-125]. No se añaden fuentes ni CDN.
- Antes de dibujar: `Promise.all([document.fonts.load('600 60px Oswald'), document.fonts.load('28px "Special Elite"')])` con un tope de **3000 ms**; después, `document.fonts.check` de las dos. Si falla o se agota el tope → `crearPng` devuelve `null` → reserva de solo texto. Nunca se dibuja con fuentes del sistema.
- Cadenas de `ctx.font`: `'600 {t}px Oswald'` y `'{t}px "Special Elite"'`.
- **Glifos dibujados, no escritos**: ✓, ✗ y ★ se dibujan con trazos y polígonos (las fuentes alojadas no los garantizan). Los demás caracteres (letras con tilde, ñ, ¿, ·, º de "N.º", dígitos, "/", "(", ")") deben estar en las dos fuentes; la tarea 158 lo comprueba y, si faltara alguno, avisa antes de cambiar nada (D-29).
- Espaciado entre letras (sello, `.12em`): se dibuja **letra a letra** (avance = `measureText(letra).width + 0.12 × tamaño`), sin depender de `ctx.letterSpacing`.

### 14.3.4 Diseño exacto (lienzo 1080 x 1080 px)

Todo el texto en **mayúsculas** (`toLocaleUpperCase(LOCALES[idioma])`) salvo la URL `identifaiit.com` y el logo `identifAI-it`, que conserva su grafía de marca [DP-126]. Coordenadas en px del lienzo; `y` hacia abajo. Las medidas de alto de línea son las que usa el cálculo de composición (`textBaseline = 'middle'` en el centro de cada línea).

| Zona | `y` | Contenido |
|---|---|---|
| Fondo | 0–1080 | `#0b0f17` |
| Cinta | 0–22 | Rayas diagonales a 45° de **30 px** (medidos en horizontal), alternando `#f2c12e` y `#0b0f17`, empezando por amarillo en `x = 0`. **Pleno**: `#f2a93b` y `#0b0f17`. |
| Cabecera | 22–158 | Relleno 36 arriba, 64 a los lados, 28 abajo; línea de 72 (centro en `y = 94`). Izquierda (`x = 64`): `identifAI-it`, Oswald 600 60 px, `#e9dcc0`. Derecha (alineado a `x = 1016`): `tarjeta.caso` o `tarjeta.caso_archivo` (p. ej. "CASO N.º 36 · 6 DIC 2026", "CASE No. 36 · DEC 6, 2026", "CASO N.º 12 (ARCHIVO) · 12 NOV 2026"), Special Elite 28 px, `#f2a93b`. Si logo + 32 + texto > 952, el texto derecho baja de 1 en 1 px hasta 22 px. |
| Carpeta | 158–934 | Ver abajo. Márgenes laterales de 64 (`x` 64–1016). |
| Pie | 934–1024 | Relleno 32 arriba, margen inferior 56. Caja de 58 de alto (`y` 966–1024, centro 995). Izquierda (`x = 64`): racha (14.3.5), Special Elite 28 px, `#e9dcc0` (**pleno** `#f2a93b`). Derecha (alineada a `x = 1016`): `identifaiit.com`, Oswald 600 30 px, `#f2a93b`, dentro de un borde de 3 px `#f2a93b` con relleno 8 x 20 (ancho = texto + 46). |

**Carpeta** (`x` 64–1016, `y` 158–934):
- **Pestaña** (`y` 158–200, alto 42): arriba a la izquierda, desde `x = 64`, ancho = texto + 36 (relleno 18 a cada lado), esquinas superiores redondeadas 6 px. Fondo `#8a6a3d`, texto Oswald 600 22 px `#e9dcc0` (centro `y = 179`). **Pleno**: fondo `#f2a93b`, texto `#0b0f17`. Texto: `tarjeta.pestana_imagenes` con `{modo}` = `portada.modo_{modo}` en mayúsculas ("EXP. 01 · IMÁGENES · MODO EXTREMO", "FILE 01 · IMAGES · EXTREME MODE"; el modo que se jugó, también Investigador o Normal) o `tarjeta.pestana_afirmaciones` ("EXP. 02 · ¿DATO O BULO?", "FILE 02 · FACT OR FAKE").
- **Marco** (`y` 200–934): rectángulo `#8a6a3d` (**pleno** `#f2a93b`); el papel va dentro con un marco de **18 px**.
- **Papel** (`x` 82–998, `y` 218–916, 916 x 698): `#e9dcc0`. Relleno 36 arriba y abajo, 48 a los lados → **caja de contenido** `x` 130–950 (820), `y` 254–880 (626). Contenido centrado en columna, separación 20 px.
- **Polaroids, al fondo**: 5 marcos de **132 x 156**, separación 32 (fila de 788, desde `x = 146`; centros en `x = 212 + 164·k`, `k` = 0..4), borde inferior en `y = 876` (`y` 720–876). Marco `#f3ead6` (**pleno** `#f6dc8c`), borde 1 px `#cdbf9f`, relleno 10 / 10 / 30 (arriba, lados, abajo) → interior de 112 x 116 (`y` 730–846, centro `y = 788`). Giro alrededor de su centro: −3°, 2°, −1°, 3°, −2° (posiciones 1 a 5, de izquierda a derecha). Interior `#1e5d3a` con ✓ blanco si la prueba fue **acierto** (`A`); `#9b1c1c` con ✗ blanco si fue **fallo** (`F` o `-`, como `cuadros`). ✓: trazo blanco de 10 px con extremos redondos por (−22, 2), (−6, 18), (24, −16) respecto al centro del interior; ✗: dos trazos iguales de (−18, −18) a (18, 18) y de (18, −18) a (−18, 18).
- **Bloque superior** (de arriba abajo, centrado en horizontal, y centrado en vertical en `y` 254–700):
  1. **Tema**: `tarjeta.tema` ("TEMA: BALONCESTO", "THEME: BASKETBALL"), Special Elite 26 px, `#625a49`, línea de 31. Sin tema, se omite (con su separación). Si no cabe en 820, baja de 1 en 1 px hasta 20 px.
  2. **Sello**, girado **−4°** alrededor de su centro: borde de **8 px** `#9b1c1c` (**pleno** `#9a6a08`), relleno 12 x 36. Dentro, en columna centrada: título `tarjeta.sello` ("CASO CERRADO" / "CASE CLOSED"), Oswald 600 40 px, espaciado `.12em`, línea de 44; debajo la nota `tarjeta.nota` ("4/5"), Oswald 600 **190 px**, línea de 171. Todo del color del sello. **Pleno**: título `tarjeta.sello_pleno` ("PLENO" / "PERFECT") con una estrella ★ de 5 puntas (polígono relleno de 30 px de diámetro) a cada lado, a 14 px del texto. Ancho = el mayor de los dos textos + 72 + 16; alto = 16 + 24 + 44 + 171 = 255.
  3. **Frase** según aciertos (14.3.5): Oswald 600 **46 px**, centrada, línea de 51, color `#2b2418` (**pleno** `#7a5406`), como mucho **2 líneas** en 820 px (corte por palabras con `partirLineas`). Si no cabe en 2 líneas, baja de 2 en 2 px hasta 36 px.
  - Alto del bloque con frase de 2 líneas: 31 + 20 + 255 + 20 + 102 = 428 ≤ 446 (`y` 254–700). **Ajuste de reserva** (si algún texto lo desbordara): primero la nota baja de 10 en 10 px hasta 150 px; después la frase, hasta 36 px. Nada se recorta ni se sale del papel.
- **Confeti** (solo **pleno**): 6 cuadrados en los márgenes laterales, en posiciones fijas (centro `x`, `y`; lado; giro; color), sin aleatoriedad para que la imagen sea reproducible: (24, 300; 16; 20°; `#f2a93b`), (40, 520; 14; −15°; `#e9dcc0`), (20, 760; 18; 35°; `#f2a93b`), (1056, 340; 18; −25°; `#e9dcc0`), (1040, 600; 14; 40°; `#f2a93b`), (1060, 820; 16; −10°; `#e9dcc0`).

### 14.3.5 Textos de la imagen (grupo nuevo `tarjeta` y claves de `compartir`)

`{tema}`, `{fecha}` y `{modo}` los pasa `datosTarjeta` ya en mayúsculas; las plantillas se escriben ya en mayúsculas (salvo "No." en inglés). `{fecha}` = `formatearFecha(fechaCaso, idioma)` ("6 dic 2026" → "6 DIC 2026"; "Dec 6, 2026" → "DEC 6, 2026").

| Clave | `en` | `es` | Estado |
|---|---|---|---|
| `tarjeta.caso` | CASE No. {n} · {fecha} | CASO N.º {n} · {fecha} | **exacto** (usuario) |
| `tarjeta.caso_archivo` | CASE No. {n} (ARCHIVE) · {fecha} | CASO N.º {n} (ARCHIVO) · {fecha} | **exacto** [D-258] |
| `tarjeta.pestana_imagenes` | FILE 01 · IMAGES · {modo} MODE | EXP. 01 · IMÁGENES · MODO {modo} | `es` exacto (usuario); `en` propuesta [DP-129] |
| `tarjeta.pestana_afirmaciones` | FILE 02 · FACT OR FAKE | EXP. 02 · ¿DATO O BULO? | `es` exacto; `en` propuesta [DP-129] |
| `tarjeta.tema` | THEME: {tema} | TEMA: {tema} | `es` exacto; `en` propuesta [DP-129] |
| `tarjeta.sello` | CASE CLOSED | CASO CERRADO | **exacto** |
| `tarjeta.sello_pleno` | PERFECT | PLENO | **exacto** (las estrellas se dibujan) |
| `tarjeta.nota` | {aciertos}/5 | {aciertos}/5 | **exacto** |
| `tarjeta.racha` | STREAK · {racha} DAYS | RACHA · {racha} DÍAS | **exacto** |
| `tarjeta.racha_uno` | STREAK · 1 DAY | RACHA · 1 DÍA | **exacto** |
| `tarjeta.racha_pleno` | PERFECT · STREAK {racha} DAYS | PLENO · RACHA {racha} DÍAS | **exacto** |
| `tarjeta.racha_pleno_uno` | PERFECT · STREAK 1 DAY | PLENO · RACHA 1 DÍA | **exacto** |
| `tarjeta.archivo` | ARCHIVED CASE | CASO DEL ARCHIVO | **exacto** [D-258] |
| `tarjeta.archivo_pleno` | PERFECT · ARCHIVED CASE | PLENO · CASO DEL ARCHIVO | **exacto** [D-258] |
| `tarjeta.web` | identifaiit.com | identifaiit.com | **exacto** |
| `tarjeta.frases_imagenes` (6) | You don't even know what AI stands for · Time to get those glasses checked · You've got a lot to work on · Not bad, but not good enough · You're close to unbeatable · Nothing gets past you | No sabes ni qué significa IA · Hay que graduar esas gafas · Tienes que mejorar mucho · No está mal, pero no es suficiente · Estás cerca de ser imbatible · Nada se te resiste | **exactas** (usuario), índice = aciertos 0..5 |
| `tarjeta.frases_afirmaciones` (6) | Looks like you did that on purpose · You're in real trouble · You've got a lot to work on · Not bad, but not good enough · You're close to unbeatable · Nothing gets past you | Parece que lo has hecho queriendo · Estás realmente mal · Tienes que mejorar mucho · No está mal, pero no es suficiente · Estás cerca de ser imbatible · Nada se te resiste | **exactas** (usuario) |
| `compartir.texto_png` | Can you beat it? {url} | ¿Puedes superarlo? {url} | **exacto** (usuario) |
| `compartir.descargado_copiado` | Image downloaded and text copied | Imagen descargada y texto copiado | propuesta; límite 60 |
| `compartir.descargado` | Image downloaded | Imagen descargada | propuesta; límite 60 |

- **Pie izquierdo** (racha): hoy (o `origen: 'dia'`): `racha_uno` si la racha es 1, si no `racha` (también con 0); pleno, `racha_pleno_uno` / `racha_pleno`. **Modo archivo** (`origen: 'archivo'`, sin racha): `archivo` / `archivo_pleno` [D-258]. La racha es la que muestra la pantalla (`calcularRacha` del reto a la fecha de la partida).
- Las frases de la imagen **no sustituyen** a los mensajes largos del resultado (`final.mensajes`, `final.mensajes_afirmaciones`, sin cambios) [DP-128]. La frase 0 de `frases_imagenes` es la única que nombra la IA; `frases_afirmaciones` no habla de IA ni de imágenes (D-134).
- `{modo}` en `tarjeta.pestana_imagenes` = `portada.modo_{modo}` en mayúsculas: "INVESTIGATOR", "NORMAL", "EXTREME" / "INVESTIGADOR", "NORMAL", "EXTREMO".
- **Límites** (3.1, medidos rellenados): `tarjeta.*` 40, salvo las frases (50 cada una); `compartir.texto_png` exento, como las plantillas. Las claves de `tarjeta` no pasan por `[data-texto]`; solo las usa main.js para `datosTarjeta`.

### 14.3.6 js/compartir.js (agente-de-campo)

Todo en `compartir.js` (no se crean archivos nuevos en `js/`; sigue sin importar nada). Las funciones puras cumplen la regla de 3 (sin DOM, `navigator`, `document`, `Date.now()`); las de efecto reciben `nav` y `doc` inyectables para probarlas en Node con objetos falsos.

| Exportación | Tipo | Parámetros → retorno | Descripción |
|---|---|---|---|
| `DISENO` | constante | | Objeto congelado en profundidad con todas las medidas y colores de 14.3.4 (lienzo, cinta, cabecera, carpeta, papel, sello, frase, polaroids con sus giros `[-3, 2, -1, 3, -2]`, pie, confeti) y las dos paletas (`normal`, `pleno`). `dibujarTarjeta` no usa ningún número fuera de `DISENO`. |
| `datosTarjeta({reto, n, fechaTexto, tema, nombreModo, resultados, racha, archivo, locale, textos})` | pura | → objeto (abajo) | `textos` = `TEXTOS[idioma].tarjeta`; `nombreModo` = `portada.modo_{modo}` (o `null` en afirmaciones); `tema` = cadena del idioma o `null`; `archivo` = `true` solo con `origen: 'archivo'`; `locale` = `LOCALES[idioma]`. Mayúsculas con `toLocaleUpperCase(locale)`. Lanza `TypeError` si `resultados` no es una cadena de 5 de `A`, `F`, `-` o `reto` no es válido. |
| `partirLineas(texto, medir, anchoMax, maxLineas = 2)` | pura | `string, (s) => number, number, number` → `string[] \| null` | Corte por espacios; `null` si no cabe en `maxLineas` (o una palabra sola no cabe). |
| `nombrePng({reto, n, archivo})` | pura | → `string` | `identifaiit-{reto}-{n}.png` o `identifaiit-{reto}-{n}-archivo.png` (`reto` = `imagenes`/`afirmaciones`; sin palabras prohibidas). |
| `dibujarTarjeta(ctx, datos)` | efecto | contexto 2D (o uno falso), objeto de `datosTarjeta` → `void` | Dibuja 14.3.4 en un lienzo de 1080 x 1080. Solo usa `fillRect`, `strokeRect`, `beginPath`/`moveTo`/`lineTo`/`closePath`/`arcTo`, `fill`, `stroke`, `fillText`, `measureText`, `save`/`restore`, `translate`/`rotate` y las propiedades de estilo. **Nunca** `drawImage`, `putImageData` ni `createPattern`. |
| `crearPng(datos, {doc = document, tope = 3000} = {})` | efecto, nunca lanza | → `Promise<Blob \| null>` | Espera las fuentes (14.3.3), crea un `canvas` de 1080 x 1080 (no se inserta en el DOM), `dibujarTarjeta`, `toBlob(…, 'image/png')`. Cualquier fallo → `null`. |
| `compartirPng({blob, nombre, texto}, nav = navigator, doc = document)` | efecto, nunca lanza | → `Promise<'compartido' \| 'cancelado' \| 'descargado-copiado' \| 'descargado' \| 'fallo'>` | 1) `archivo = new File([blob], nombre, {type: 'image/png'})`; si `nav.canShare?.({files: [archivo], text})` → `nav.share({files: [archivo], text})` → `'compartido'`; `AbortError` → `'cancelado'` (sin más); otro error → paso 2. 2) Descarga: `URL.createObjectURL(blob)`, `a` con `href` y `download = nombre`, añadido a `body`, `click()`, quitado; `revokeObjectURL` a los 10 s. 3) `nav.clipboard.writeText(texto)` → `'descargado-copiado'`; si falla → `'descargado'`. Si la descarga misma lanza → `'fallo'`. |

`datosTarjeta` devuelve (ejemplo `es`, Images, modo `perro`, caso 36 del 2026-12-06, `'AAFAA'`, racha 5, tema "Baloncesto", hoy):
```js
{
  pleno: false, aciertos: 4,
  paleta: 'normal',                                   // 'normal' | 'pleno'
  logo: 'identifAI-it',
  caso: 'CASO N.º 36 · 6 DIC 2026',
  pestana: 'EXP. 01 · IMÁGENES · MODO EXTREMO',
  tema: 'TEMA: BALONCESTO',                           // null sin tema
  sello: { titulo: 'CASO CERRADO', estrellas: false, nota: '4/5' },
  frase: 'ESTÁS CERCA DE SER IMBATIBLE',
  polaroids: [true, true, false, true, true],         // acierto por posición, nada más
  pie: { izquierda: 'RACHA · 5 DÍAS', derecha: 'identifaiit.com' }
}
```
No contiene (ni puede contener) la verdad de ninguna prueba, afirmaciones, fichas ni prompts: solo recibe `resultados`.

`textoCompartir`, `cuadros`, `rellenar`, `urlDelJuego`, `urlDeCaso` y `compartir` (solo texto) **no cambian**; `compartir` sigue siendo la reserva.

### 14.3.7 js/main.js (agente-de-campo)

- **Preparar** (14.3.2): al entrar en `resultado` o `ya-jugado`, con la partida del caso cargado (`partidaDeCaso` en modo archivo, 12.6.5): `datosTarjeta({reto, n, fechaTexto: formatearFecha(fecha, idioma), tema: estado.tema?.[idioma] ?? null, nombreModo: reto === 'imagenes' ? TEXTOS[idioma].portada['modo_' + partida.modo] : null, resultados: partida.resultados, racha, archivo: origen === 'archivo', locale: LOCALES[idioma], textos: TEXTOS[idioma].tarjeta})` → `pngPreparado = crearPng(datos)`.
- **Al pulsar `compartir`**: `blob = await pngPreparado`. Con `blob`: `texto = rellenar(TEXTOS[idioma].compartir.texto_png, {url})` y `compartirPng({blob, nombre: nombrePng({reto, n, archivo}), texto})`; según el resultado, `#compartir-aviso` con `compartir.descargado_copiado` o `compartir.descargado` (+ `#compartir-manual` con `texto`), nada con `compartido`/`cancelado`, y con `'fallo'` la reserva de solo texto. Sin `blob`: la reserva de solo texto (lo de hoy, 3.7 punto 7 y 12.8).
- Mientras se comparte, el botón lleva `aria-busy="true"` y no admite otra pulsación (evita dos hojas de compartir).
- Al salir de la pantalla: `pngPreparado = null`.
- `COMPARTIR` sigue sin cambiar el estado (1.3).

### 14.3.8 Contrato HTML, CSP y privacidad

- **Marcado**: sin cambios (el mismo `button[data-accion="compartir"]` en `resultado` y `ya-jugado`; `#compartir-aviso` y `#compartir-manual` comunes). El `canvas` y el `a` de descarga se crean fuera de la vista y no se quedan en el DOM. Ningún id, clase, `data-*` ni nombre de archivo nuevo lleva palabras prohibidas.
- **CSP sin cambios** [D-260]: dibujar en un `canvas` sin imágenes no necesita permisos; `toBlob` tampoco; la descarga con `<a download href="blob:…">` es una navegación que la CSP de `<meta>` no regula; las fuentes se cargan de `'self'`. No se muestra vista previa, así que **no** hace falta `img-src blob: data:`. Si una comprobación (14.5) demostrara que algún navegador bloquea la descarga, se añadiría solo `img-src 'self' blob:` y se registraría como decisión.
- **Privacidad**: no se envía nada a ningún servidor ni se guarda nada nuevo; privacidad y cookies no cambian. La imagen la comparte el jugador por su cuenta.

---

## 14.4 Anti-trampas (resumen)

- La imagen solo lleva acierto/fallo por posición (equivalente a los cuadros del texto), aciertos, tema, número y fecha del caso, reto, modo y racha. Nunca fotos, afirmaciones, aclaraciones, prompts ni la verdad de ninguna prueba (D-255). `datosTarjeta` no recibe nada de eso.
- El tema aparece en la imagen (excepción a D-54 solo para el PNG, D-257); el texto compartido sigue sin llevarlo.
- El modo Extremo conserva el id `perro`: no aparece ninguna palabra prohibida nueva.
- La etiqueta de la portada no lleva nada que dependa de respuestas; la lista no cambia (12.10).

## 14.5 Criterios de aceptación (8.53)

### compartir.js (node --test)

408. `datosTarjeta` con el ejemplo de 14.3.6 da exactamente ese objeto. Con `en` y los mismos datos: `caso` `'CASE No. 36 · DEC 6, 2026'`, `pestana` `'FILE 01 · IMAGES · EXTREME MODE'`, `pie.izquierda` `'STREAK · 5 DAYS'`, `frase` `"YOU'RE CLOSE TO UNBEATABLE"`.
409. Pleno (`'AAAAA'`, racha 12): `pleno: true`, `paleta: 'pleno'`, `sello.titulo` `'PLENO'` con `estrellas: true`, `pie.izquierda` `'PLENO · RACHA 12 DÍAS'` (`'PERFECT · STREAK 12 DAYS'`); racha 1 → `'RACHA · 1 DÍA'` / `'STREAK · 1 DAY'` y `'PLENO · RACHA 1 DÍA'`; racha 0 → `'RACHA · 0 DÍAS'`.
410. Archivo (`archivo: true`, caso 12): `caso` `'CASO N.º 12 (ARCHIVO) · …'` / `'CASE No. 12 (ARCHIVE) · …'`; `pie.izquierda` `'CASO DEL ARCHIVO'` / `'ARCHIVED CASE'` (pleno: `'PLENO · CASO DEL ARCHIVO'`); ninguna cadena contiene "RACHA" ni "STREAK".
411. Frases: para cada reto, idioma y aciertos 0..5, `frase` = la frase exacta de 14.3.5 de ese índice en mayúsculas; `polaroids` = `[...resultados].map(c => c === 'A')` (`'-'` cuenta como fallo). Fact or Fake: `pestana` `'EXP. 02 · ¿DATO O BULO?'` sin modo; tema `null` → `tema: null`. `resultados` no válidos (`'AAAA'`, `'AAXAA'`, `null`) → `TypeError`.
412. `JSON.stringify(datosTarjeta(…))` con un caso de prueba completo no contiene ninguna afirmación, aclaración, ficha ni prompt, ni "autentica" o "generada", ni "REAL", "IA", "AI", "FACT", "FAKE", "DATO" o "BULO" como palabra completa, salvo dentro del nombre del reto ("¿DATO O BULO?", "FACT OR FAKE") y de la frase 0 de Images ("IA" / "AI").
413. `partirLineas` con un medidor falso (10 px por carácter): `('ABC DEF GHI', m, 70)` → `['ABC DEF', 'GHI']`; una palabra más ancha que el máximo → `null`; 3 líneas necesarias con `maxLineas` 2 → `null`.
414. `nombrePng`: `({reto: 'imagenes', n: 36, archivo: false})` → `'identifaiit-imagenes-36.png'`; con `archivo: true` → `'identifaiit-imagenes-36-archivo.png'`; `contienePalabraProhibida` es falso para los dos.
415. `dibujarTarjeta` con un contexto falso que registra llamadas: nunca llama a `drawImage`, `putImageData` ni `createPattern`; las cadenas de `fillText` (unidas) son exactamente las de `datosTarjeta` (logo, caso, pestaña, tema, título del sello, nota, líneas de la frase, pie y web) y ninguna otra; hay 5 rotaciones de polaroid de −3°, 2°, −1°, 3° y −2° (en radianes, ±0,001) y una de −4° (sello); en pleno, 6 cuadrados de confeti con centro en `x < 64` o `x > 1016`.
416. `compartirPng` con objetos falsos: `canShare` → `true` y `share` resuelto → `'compartido'` y `share` recibe `{files: [File 'image/png' con el nombre], text}`; `share` rechaza con `AbortError` → `'cancelado'` y no descarga; rechaza con `NotAllowedError` → descarga y copia; sin `canShare` o `false` → se crea un `a` con `download` = nombre y `href` que empieza por `blob:`, se hace `click()`, se quita del DOM, `clipboard.writeText(texto)` → `'descargado-copiado'`; `writeText` rechaza → `'descargado'`; `createObjectURL` lanza → `'fallo'`. Nunca lanza.

### textos.js (node --test)

417. `TEXTOS.en` y `TEXTOS.es` tienen el grupo `tarjeta` y las claves de 14.3.5 y 14.1.4 con los mismos marcadores; los valores exactos lo son; `frases_imagenes` y `frases_afirmaciones` tienen 6 elementos; `portada.modo_perro` es `'Extreme'` / `'Extremo'`; no existen `portada.pie` ni `portada.elige_reto`; ningún valor de `TEXTOS` contiene "Bloodhound" ni "Sabueso". Límites de 14.3.5.

### Contenido (revisión y búsqueda)

418. `herramientas/contenido/` y las páginas generadas (`en/`, `es/`) no contienen "Bloodhound" ni "Sabueso"; `como_jugar` nombra "Extreme" / "Extremo" con 1 s; `como_jugar` y `preguntas` dicen, en los dos idiomas, que los casos cambian a medianoche, hora de España (fragmentos de D-212).

### Portada (Playwright, Chromium y WebKit, en los dos idiomas)

419. En 360 x 640, 390 x 844, 640 x 360, 1280 x 720 y 1920 x 1080, hoy y en modo archivo (`?caso=2`, tema largo en español): sin scroll de página; no existen `#portada-elige` ni `#portada-aviso-dia` ni los textos "Choose your case file", "Elige tu expediente", "midnight" o "medianoche" en la portada; `#portada-etiqueta` muestra "TODAY'S CASE: No. N · {tema}" / "CASO DEL DÍA: N.º N · {tema}" (y en archivo "ARCHIVED CASE: No. 2 · …" / "CASO DEL ARCHIVO: N.º 2 · …"), con "No." sin pasar a mayúsculas; `#portada-etiqueta` no es un botón ni es enfocable.
420. `#portada-dia-boton` muestra "Play past cases" / "Elegir casos anteriores" con la flecha, mide ≥ 44 px de alto y su borde derecho está a ≤ 1 px del borde derecho de `#portada-dia`. En 1280 x 720 y 1920 x 1080 su centro vertical está dentro de la caja de `#portada-etiqueta` (misma línea); en 360 x 640, si la etiqueta y el botón no caben juntos, el botón queda debajo (`top` ≥ `bottom` de la etiqueta) y sigue alineado a la derecha.
421. Pulsar el botón (y Enter/Espacio con el foco en él) abre `dialog#casos` como antes (criterios 368–373 con el botón nuevo); en lista pequeña, el borde derecho del diálogo está a ≤ 8 px del del botón (o recortado para caber con 16 px de margen); al cerrar, el foco vuelve al botón.
422. Cambiar de idioma con EN | ES repinta la etiqueta y el botón sin recargar.

### Modo Extremo (Playwright)

423. En `instrucciones` la tercera casilla dice "Extreme" / "Extremo" con "1 second to examine" / "1 segundo para examinar" y su `input` sigue siendo `value="perro"`; al jugarla, el caso termina entre 1000 y 1050 ms después de pintarse cada imagen y se sella con el sobre (sin fallo); `localStorage['identifaiit.v3']` guarda `modo: 'perro'`; `#caso-modo`, `#resultado-reto` y `#ya-jugado-modo` dicen "Extreme" / "Extremo".
424. Con un `identifaiit.v3` de la rama `main` que tiene `ajustes.modo: 'perro'` y partidas `modo: 'perro'`, la casilla Extremo sale marcada, la racha y los resultados se ven igual y `ya-jugado` dice "Extremo".

### Imagen para compartir (Playwright, Chromium y WebKit, en los dos idiomas)

425. En `resultado` de Images (modo Extremo, `'AAFAA'`) y de Fact or Fake (`'FAAAA'`), y en pleno (`'AAAAA'`): con `navigator.canShare`/`share` sustituidos por funciones que registran, pulsar Compartir llama a `share` una vez con un archivo `image/png` de 1080 x 1080 (decodificado con `createImageBitmap`) y el texto exacto "Can you beat it? https://…/en/" / "¿Puedes superarlo? https://…/es/". Lo mismo desde `ya-jugado`.
426. Sin `canShare` (o `false`): pulsar Compartir produce un evento `download` con nombre `identifaiit-{reto}-{n}.png`, el portapapeles contiene el texto exacto y `#compartir-aviso` muestra "Image downloaded and text copied" / "Imagen descargada y texto copiado"; con el portapapeles denegado, "Image downloaded" / "Imagen descargada" y `#compartir-manual` con el texto.
427. **Píxeles** del PNG descargado (tolerancia ±6 por canal): fondo `#0b0f17` en (40, 120); cinta `#f2c12e` (normal) o `#f2a93b` (pleno) en algún píxel de la fila `y = 11`; papel `#e9dcc0` en (100, 240); marco `#8a6a3d` (pleno `#f2a93b`) en (72, 500); interior de cada polaroid en (`212 + 164·k`, 745), lejos de la marca blanca, verde `#1e5d3a` o rojo `#9b1c1c` según la posición `k` sea acierto o fallo, y nunca otro color; en pleno, al menos un píxel `#f2a93b` o `#e9dcc0` en la franja `x` 0–63 de `y` 280–860.
428. **Archivo**: en `?caso=2` jugado desde el archivo, el texto es "Can you beat it? https://…/en/?caso=2" y el nombre `identifaiit-{reto}-2-archivo.png`; un caso jugado en su día y abierto desde el archivo (criterio 379) comparte sin `?caso=` y con racha.
429. **Fuentes**: con las peticiones a `fonts/*.woff2` bloqueadas (`page.route` con `abort`), Compartir no genera PNG y hace la reserva de solo texto con la plantilla de siempre ("identifAI-it Images #N…" con "Mode: Extreme"), como mucho 3,5 s después de entrar en la pantalla.
430. **Nada secreto**: al terminar el flujo, el `canvas` no está en el DOM, `document.body.innerHTML` no tiene ningún `img` nuevo, no se hace ninguna petición de red (salvo las fuentes de `fonts/` si no estaban en caché), y la imagen no contiene ninguna foto (415, y 427: el interior de las polaroids es de color liso).
431. **Muestras**: la tarea 163 guarda en `capturas/compartir/` los PNG `{en,es}-{imagenes,afirmaciones}-{4de5,5de5}.png`, `es-imagenes-archivo.png` y `en-afirmaciones-0de5.png` (de Chromium y de WebKit), para que el usuario revise el diseño.
432. Tras compartir, recargar o cambiar de idioma no cambia nada del almacén (las tres claves, idénticas byte a byte).

## 14.6 Plan de tareas (9.21)

Una tarea = un commit con mensaje en español, delegada de una en una y revisada antes de la siguiente.

| # | Tarea | Agente | Depende de | Commit |
|---|---|---|---|---|
| 158 | `js/compartir.js` (14.3.6): `DISENO`, `datosTarjeta`, `partirLineas`, `nombrePng`, `dibujarTarjeta`, `crearPng`, `compartirPng`; tests 408–416; cambiar en los tests "Bloodhound"/"Sabueso" por "Extreme"/"Extremo" (compartir, textos, casos anteriores). Comprobar que Oswald 600 y Special Elite tienen los glifos de 14.3.3 (sobre todo "º" y "·") y avisar si falta alguno. | agente-de-campo | P12 | `feat: imagen PNG para compartir` |
| 159 | `js/textos.js`: claves de 14.1.4 y 14.3.5, `portada.modo_perro` = Extreme / Extremo, retirar `portada.pie` y `portada.elige_reto`; contenido: "Extreme"/"Extremo" en `como_jugar` (y en cualquier otra página que nombre el modo); comprobar que la medianoche de España sigue en `como_jugar` y `preguntas`. Enseñar al usuario las propuestas (DP-129, DP-131). Tests 417–418 (parte de textos). | cronista | P12 | `docs: textos de la portada, modo Extremo e imagen para compartir` |
| 160 | `herramientas/plantillas/juego.html` (14.1.2: `#portada-dia` nuevo, sin `#portada-elige` ni `#portada-aviso-dia`) y CSS (`css/componentes.css`: fila flexible, botón secundario con flecha, mayúsculas solo en `#portada-etiqueta-tipo`, R8 3.3). Comprobar en los 5 tamaños con los textos de 159. | perito-visual | 159 | `estilo: portada con botón de casos anteriores` |
| 161 | `js/main.js`: etiqueta de la portada (14.1.2), lista alineada a la derecha (R22), preparar el PNG y el flujo de compartir (14.3.7), `aria-busy`. `npm test`, `npm run validar`, prueba con `npx serve`. | agente-de-campo | 158, 160 | `feat: portada nueva y compartir con imagen` |
| 162 | `npm run paginas` (plantilla, textos y contenido nuevos), `npm test`, `npm run validar`; commit de lo generado (`en/`, `es/`). | archivero | 159, 160, 161 | `datos: páginas con portada nueva y modo Extremo` |
| 163 | Playwright (Chromium y WebKit, con `npx`): 419–432 y repetición de 367–373; PNG de muestra en `capturas/compartir/` (431); informe al agente responsable de cada fallo. | agente-de-campo | 162 | — (solo `capturas/`) |
| 164 | Revisión de 408–432 y anti-trampas (14.4): que `datosTarjeta` y `dibujarTarjeta` no puedan recibir ni dibujar nada secreto. | asuntos-internos | 163 | — (no edita) |
| 165 | Usuario: revisar los PNG de muestra y la portada en el móvil; publicar 158–162 en `main`; comprobar en `identifaiit.com` compartir en Android, iOS y ordenador. | usuario | 164 | — |

Orden: P12 → 158 → 159 → 160 → 161 → 162 → 163 → 164 → 165. Sin cambio de datos ni migración: se puede publicar todo junto.

## 14.7 Riesgos nuevos

- **R57. Texto que se pierde**: al compartir archivos, algunas aplicaciones descartan `text` (o lo ponen como pie). La imagen lleva `identifaiit.com`, así que el enlace se puede deducir. Aceptado.
- **R58. Activación del usuario**: si el PNG no está listo al pulsar y la espera agota la activación (WebKit), `share` falla con `NotAllowedError` y se descarga en su lugar. Se mitiga preparándolo al entrar (14.3.2).
- **R59. Ordenadores con hoja de compartir**: Chrome y Edge en Windows (y Safari en macOS) devuelven `canShare` verdadero con archivos y abren la hoja del sistema en lugar de descargar. Es lo que pide la regla (`canShare` decide); aceptado [DP-130].
- **R60. Oswald 600 en lugar de 700**: el diseño pide 700; la imagen sale algo menos gruesa que el boceto [DP-125].
- **R61. Diferencias entre navegadores**: el PNG no es idéntico byte a byte entre Chromium y WebKit (suavizado del texto); los criterios miden colores en puntos, no bytes.
- **R62. Nombre del modo en textos antiguos**: lo compartido antes del cambio dice "Bloodhound"/"Sabueso"; no se puede cambiar. Aceptado.

## 14.8 Cambios fuera de docs/ (requisito P12)

**`CLAUDE.md`** (lo aplica el usuario; prevalece sobre la spec hasta entonces):

1. "Reglas del juego", línea de Images: **"modos Investigator (Investigador, sin límite, sin temporizador), Normal (3 s por imagen) y Extreme (Extremo, 1 s por imagen; su id interno sigue siendo perro)"** en lugar de "… y Bloodhound (Sabueso, 1 s por imagen)".
2. "Reglas del juego", línea de casos anteriores: **"eligiéndolos con el botón "Play past cases ▾" / "Elegir casos anteriores ▾" de la portada o con ?caso=N"** en lugar de "eligiéndolos en el desplegable de la etiqueta del caso de la portada o con ?caso=N".
3. "Reglas del juego", línea de la portada: **""Today's case: No. N · tema" / "Caso del día: N.º N · tema" (en un caso anterior, "Archived case" / "Caso del archivo", con "Volver a hoy"), que no es botón, y a su derecha el botón "Play past cases ▾" / "Elegir casos anteriores ▾" con la lista de casos: hoy y los días anteriores; dos tarjetas…"** en lugar de ""Case #N" con el tema, que es un botón desplegable (▾) con la lista de casos: hoy y los días anteriores; dos tarjetas…". El resto de la línea, igual.
4. "Reglas del juego", línea del resultado: **"…racha del reto y botón "Compartir resultado", que genera en el navegador una imagen PNG de 1080x1080 (sin fotos, afirmaciones, prompts ni la verdad de ninguna prueba: solo acierto o fallo por posición) y la comparte con "Can you beat it? URL" / "¿Puedes superarlo? URL"; si no se pueden compartir archivos, la descarga y copia el texto."** en lugar de "…racha del reto y botón Compartir."
5. "Reglas del juego", línea del texto compartido: añadir al final **"Si no se puede generar la imagen, se comparte este texto como hasta ahora."**

**`.claude/`** (usuario o agente principal, antes de delegar la tarea de cada agente):
- `agents/cronista.md`: "Bloodhound / Sabueso" → "Extreme / Extremo"; grupo `tarjeta` con valores exactos.
- `agents/agente-de-campo.md`: imagen de 14.3 en `compartir.js`; id `perro` intacto.
- `agents/perito-visual.md`: R8 (3.3) de la portada.
- `agents/asuntos-internos.md`: comprobaciones de 412, 415 y 430.

## 14.9 Decisiones

D-252 a D-260 y DP-125 a DP-131 en `docs/DECISIONES.md` (2026-12-10).
