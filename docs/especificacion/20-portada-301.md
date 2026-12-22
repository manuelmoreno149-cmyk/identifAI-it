# identifAI-it: especificación técnica, versión 3.10 · 20. Portada con scroll (estilo 301juegodiario.com)

Parte de la especificación **3.10** (índice en `docs/ESPECIFICACION.md`) [D-396]. Encargo del usuario del 2026-12-22, rama `feature/portada-301` (sin merge a `main`). Rediseña la portada de `/en/` y `/es/` con la estructura de 301juegodiario.com: parte superior con las cuatro tarjetas apiladas y, al desplazar, cuenta atrás, fila de enlaces y un texto estático para buscadores y para la revisión de AdSense.

**Sube versión (3.9 → 3.10)** [D-396]. No es un ajuste pequeño (D-44 y criterio de la memoria): cambia una regla de `CLAUDE.md` («Todas las pantallas del juego caben en la ventana sin scroll»), la forma de la portada que describe `CLAUDE.md` (cuadrícula 2x2, «ni botón de casos anteriores», «un hueco vacío en la portada»), añade enlaces que `CLAUDE.md` y `validar` prohíben hoy dentro del juego (guía de bulos, sitios externos) y cambia lo que ve el jugador. Precedente: la 3.3 subió versión por cambiar la forma de la portada (D-252). No cambian reglas de ningún reto, estados ni eventos de `transicion`, datos, almacenes, ofuscación ni compartir.

**Requisito previo P21** (20.16): el usuario aplica en `CLAUDE.md` el texto de 20.16 y decide DP-202, DP-203 y DP-204 antes de delegar las tareas 253 a 258. Hasta entonces `CLAUDE.md` prevalece y **nadie implementa** las partes marcadas «(P21)».

**Manda sobre** (donde difieran): 1.1 (`portada`), 2.3 (portada), 2.6 y todas las versiones de **R8** (3.0, 3.3, 3.4, 3.5 y 18), 10.1.1 (guías en el juego, amplía D-216), 10.4.1 (`<noscript>` y la portada oculta), 10.5.1 y 14.1.2 (pie de la portada), 10.5.2 (huecos de anuncio de la portada), 10.6.3 y 10.6.4 (contenido de tipo `bloque`, `comprobarSitio`), 13.8 (posición del botón de consentimiento), 13.9 (exigencias 1 y 2 para la portada), 15.7.1, 16.4 y 18 (contrato de las tarjetas, incluida 18.5 de la tarjeta 04) y R81 de 18 (enlaces externos del juego). Lo que no se cita sigue igual. Las secciones 11 (qué día es hoy), 12 y 16 (casos anteriores) siguen mandando en todo lo demás.

---

## 20.1 Regla nueva: la portada desliza, el juego no [D-397]

- **La portada (`data-pantalla="portada"`) puede deslizar**: es una página larga. Desliza el **documento** (`document.scrollingElement`), nunca un contenedor interior.
- **Las demás pantallas del juego siguen sin scroll** (instrucciones, cargando, cuenta atrás, caso, caja, mensaje, resultado, ya jugado, sin casos, error), con R1–R24 tal cual, desde 360x640 y 640x360.
- **Primera pantalla** (sin desplazar, `scrollY = 0`): cinta, cabecera (logo, lema, EN | ES) y tarjetas:
  - 1280x720 y 1920x1080: las **cuatro** tarjetas enteras (y en 1920x1080 también la cuenta atrás).
  - 390x844: al menos las **dos primeras** tarjetas enteras.
  - 360x640 y 640x360: al menos la **primera** tarjeta entera.
- Nunca scroll horizontal (`scrollWidth ≤ innerWidth`) en ningún tamaño.
- Al salir de la portada (cualquier render de otra pantalla) main.js hace `window.scrollTo(0, 0)` antes de pintar; al volver a la portada, también (el foco va al `h1`, D-41).
- Con `dialog#casos` abierto sobre la portada, el documento no desliza (CSS `html:has(#casos[open]) { overflow: hidden; }`), para que la lista no se separe de su botón (R22) [D-409].

## 20.2 Estructura y orden del DOM [D-398]

```
section#pantalla-portada            (sin hidden en el HTML generado, 20.3.8)
├─ div.cinta-peligro                 (cinta policial amarilla, ya existe)
└─ div.portada-marco                 (rejilla: [anuncio izq] [columna] [anuncio der])
   ├─ aside#anuncio-portada-izquierda.anuncio.anuncio-lateral  hidden
   ├─ div.portada-columna           (~640 px en ordenador, todo el ancho en móvil)
   │  ├─ header.portada-cabecera    (h1 logo, p.portada-lema, selector EN | ES a la derecha)
   │  ├─ div.retos                  (4 × article.reto-tarjeta, apiladas, orden: imagenes, afirmaciones, caja, mensaje)
   │  └─ div.portada-inferior
   │     ├─ p#portada-cuenta         («Nuevos casos en HH:MM:SS»)
   │     ├─ aside#anuncio-portada.anuncio  hidden   (hueco móvil 320x100)
   │     ├─ footer#portada-pie > nav#portada-enlaces
   │     ├─ section#portada-texto[lang=idioma de la página]   (texto estático, 20.6)
   │     └─ template#portada-texto-otro[lang=el otro idioma]
   └─ aside#anuncio-portada-derecha.anuncio.anuncio-lateral   hidden
```

Se retiran de la portada: `.reto-desc` (y sus `span.largo`/`span.corto`), `.reto-abrir` con `.icono-flecha`, la tarjeta-botón entera (`button.reto` que envolvía todo) y la cuadrícula 2x2.

## 20.3 Contrato HTML (perito-visual; agente-de-campo usa solo estos ganchos)

### 20.3.1 Cabecera

Sin cambios de marcado (`header.portada-cabecera`, `h1[tabindex="-1"][data-foco] data-texto="portada.titulo"`, `p.portada-lema data-texto="portada.lema"`, selector de 2.3). Cambia el texto del lema (20.12). Título centrado y lema debajo; EN | ES arriba a la derecha.

### 20.3.2 Tarjeta (una por reto, `{r}` = `imagenes|afirmaciones|caja|mensaje`)

```html
<article class="reto-tarjeta" data-reto-tarjeta="{r}" aria-labelledby="reto-{r}-nombre">
  <div class="reto-ilustracion" aria-hidden="true">
    <svg class="ilustracion-portada" viewBox="0 0 250 180" preserveAspectRatio="xMidYMid slice" focusable="false">…(20.3.3)…</svg>
  </div>
  <h2 class="reto-nombre" id="reto-{r}-nombre" data-texto="portada.reto_{r}">[[portada.reto_{r}]]</h2>
  <div class="reto-acciones">
    <p class="reto-numero" id="reto-{r}-numero"></p>
    <button type="button" class="reto" data-accion="abrir-reto" data-reto-boton="{r}"
            aria-labelledby="reto-{r}-estado reto-{r}-nombre" aria-describedby="reto-{r}-numero">
      <span class="reto-estado" id="reto-{r}-estado">[[portada.boton_{r}]]</span>
    </button>
    <button type="button" id="reto-{r}-casos" class="boton-casos boton-casos-reto" data-accion="abrir-casos" data-reto="{r}"
            aria-haspopup="dialog" aria-expanded="false" aria-controls="casos" hidden>
      <span class="boton-texto" data-texto="portada.casos_tarjeta">[[portada.casos_tarjeta]]</span>
    </button>
  </div>
</article>
```

- **Caja y mensaje** llevan además, dentro del botón principal, `<span class="solo-lectores" id="reto-{r}-aviso"></span>` (como hoy) y `aria-describedby="reto-{r}-numero reto-{r}-aviso"`. Atributos del botón principal **en este orden exacto** (lo buscan `generarJuego` y `tests/lanzamiento-mensaje.test.mjs`): caja `data-reto-boton="caja" data-proxima="no"`; mensaje `data-reto-boton="mensaje" aria-disabled="true" data-proxima="si"` (el generador quita `aria-disabled` y `data-proxima` con lanzamiento, como hoy). El sello `span.reto-sello-proximo` (`portada.proximamente`, `aria-hidden`) sigue dentro del botón de caja y mensaje para el estado «Próximamente».
- **Ids y ganchos que se conservan** (main.js y los tests no cambian de selectores): `data-reto-tarjeta`, `data-reto-boton`, `data-accion="abrir-reto"`, `reto-{r}-nombre`, `reto-{r}-numero`, `reto-{r}-estado`, `reto-{r}-aviso`, `reto-{r}-casos` y `data-proxima`. **Desaparecen**: `reto-{r}-desc`.
- `button.reto` ya **no es la tarjeta entera**: solo el botón principal es pulsable (más el de ARCHIVO). La ilustración y el nombre no hacen nada al pulsarlos [D-398]. `ABRIR_RETO` y su tratamiento de `aria-disabled` no cambian.
- `#reto-{r}-estado`: el generador escribe el texto de «empezar» del reto (estático para buscadores y sin JS); main.js lo sustituye en cada render de `portada` y en `CAMBIAR_IDIOMA` con `botonTarjeta` (20.5.1). **No lleva `data-texto`** (si lo llevara, el repintado genérico pisaría «Ver resultado»).
- **Nombre accesible** del botón principal: «Empezar a analizar Imágenes», «Ver resultado · 4/5 Imágenes»… (texto visible + nombre del juego; cumple WCAG 2.5.3, la etiqueta visible va primero). Descripción: el número del caso.
- **Botón ARCHIVO** = el botón `reto-{r}-casos` que ya existe («Casos anteriores», encima de «Abrir»): mismo id, `data-accion`, `data-reto` y `aria-*`; abre el `dialog#casos` de siempre con la lista de **ese** juego (Images y Fact or Fake comparten lista). Cambia solo su texto visible (`portada.casos_tarjeta` = «ARCHIVO» / «ARCHIVE», mayúsculas por CSS) y pierde la flecha ▾. Su `aria-label` sigue siendo `portada.casos_tarjeta_aria` («Casos anteriores de Imágenes»), que lo distingue del enlace «Archivo» del pie [DP-205]. Oculto cuando ese juego no tiene casos anteriores (regla actual de `pintarBotonesCasosTarjetas` y de `pintarTarjetaMensaje`).
- `h2.reto-nombre`: va **encima** de la ilustración (CSS, posición absoluta sobre su parte inferior), no dentro del `svg`, para que sea texto real, traducible y con `data-texto`.

### 20.3.3 Ilustraciones SVG en línea [D-400]

Origen: `img/ui/portada/portada-imagenes.svg`, `portada-dato-bulo.svg`, `portada-caja.svg`, `portada-mensaje.svg` (sin versionar). El perito-visual las **copia en línea** en `herramientas/plantillas/juego.html` (para que usen las fuentes del sitio, imposible con `<img>`) con esta limpieza obligatoria:

1. **Quitar `<metadata>` y su manifiesto C2PA** (y el atributo `xmlns:c2pa`): CLAUDE.md no admite metadatos C2PA en lo publicado, y además pesan varios KB cada uno.
2. **Quitar `role="img"` y `aria-label`** (están en español y la ilustración es decorativa): el contenedor `.reto-ilustracion` lleva `aria-hidden="true"` y el `svg`, `focusable="false"`. Quitar `width="100%" height="100%"` (el tamaño lo da CSS).
3. **Ids con prefijo único**: `g1`, `c1`, `g2`, `g3`, `g4` pasan a `ilu-imagenes-luz`, `ilu-imagenes-lupa`, `ilu-afirmaciones-luz`, `ilu-caja-luz`, `ilu-mensaje-luz` (y sus `url(#…)`). Ningún id ni clase lleva palabras prohibidas (0.1) ni de 18 (`invent`, `falsific`, `forger`, `made-up`).
4. **Textos por idioma con `data-texto`** (el repintado genérico los cambia al cambiar de idioma; el generador los rellena):
   - Imágenes: `<text …>[[portada.sello_ilustracion]]</text>` con `data-texto="portada.sello_ilustracion"` («AI?» / «¿IA?»).
   - ¿Dato o Bulo?: el sello rojo, `data-texto="afirmaciones.sello_generada"` (FAKE / BULO); el verde, `data-texto="afirmaciones.sello_autentica"` (FACT / DATO). Son decorativos y no dicen nada de ningún caso.
   - La caja: «4 7 _ _» queda fijo (no es texto de idioma).
5. **Fuentes**: `font-family="Oswald"` con `font-weight="600"` (la única Oswald alojada; 700 se sintetizaría) y `font-family="Special Elite"` en la caja. Sin `style=` ni `<style>` (la CSP no admite estilos en línea); los atributos de presentación (`fill`, `stroke`, `opacity`, `letter-spacing`) sí valen.
6. **Recorte**: `preserveAspectRatio="xMidYMid slice"` siempre; el `svg` llena `.reto-ilustracion` (`width: 100%; height: 100%`), recortado y centrado en móvil.
7. Con `prefers-reduced-motion`, sin animaciones (no hay ninguna prevista).
8. **Originales**: `portada-dato-bulo.svg` lleva `dato` y `bulo` en el nombre de archivo: **no puede publicarse** con ese nombre (0.1; el repositorio entero se sirve). Por defecto [DP-207] los cuatro originales salen de `img/ui/portada/` a `capturas/portada/` (no se publica) y no se versionan; lo único publicado es la copia limpia en la plantilla. `validar` falla si algún archivo publicado bajo `img/` tiene una palabra prohibida en su ruta (ya lo hace `palabraProhibidaEnRuta` sobre el árbol publicado; el criterio 624 lo comprueba con este caso).
9. El símbolo de la caja que ya existe (`#dibujo-caja-frente`, `#dibujo-caja-manivela`) sigue para la pantalla de la caja; la portada ya no lo usa.

### 20.3.4 Estados del botón principal [D-399]

| Situación del reto (hoy) | Texto de `#reto-{r}-estado` (mayúsculas por CSS) | `aria-disabled` | Al pulsar |
|---|---|---|---|
| Sin jugar | `portada.boton_{r}`: «Empezar a analizar» / «Empezar a verificar» / «Empezar a descifrar» / «Empezar a rastrear» | no | `instrucciones` |
| Images / Fact or Fake terminada | `rellenar(portada.boton_resultado, {resultado: '{aciertos}/5'})` → «Ver resultado · 4/5» | no | `ya-jugado` |
| Caja abierta | `boton_resultado` con `{resultado: rellenar(portada.resultado_caja_abierta, {usados, max})}` → «Ver resultado · 6/8» | no | `ya-jugado` |
| Caja bloqueada | `boton_resultado` con `{resultado: portada.resultado_caja_bloqueada}` → «Ver resultado · Bloqueada» | no | `ya-jugado` |
| Mensaje terminado | `boton_resultado` con `{resultado: rellenar(portada.resultado_mensaje, {total: formatearMiles(total, idioma)})}` → «Ver resultado · 4.350 pts» | no | `ya-jugado` |
| Images / Fact or Fake en curso (otra pestaña) | `portada.boton_otra_pestana` («En otra pestaña») | no | `ya-jugado` (como hoy) |
| Caja en curso | `rellenar(portada.boton_continuar, {k, max})` → «Continuar · 3/8» | no | reanuda (como hoy) |
| Mensaje en curso | `boton_continuar` con `{k: respondidos + 1, max: 5}` → «Continuar · 3/5» | no | reanuda (como hoy) |
| Sin caso hoy | `portada.estado_sin_caso` («Sin caso hoy») | `true` | nada |
| Antes del n.º 1 (caja o mensaje) | `portada.proximamente` + sello | `true` | nada |

- Caja bloqueada sin cifras y abierta con `usados/max`: así «8/8» (abierta en el último intento) no se confunde con bloqueada [D-399].
- La portada siempre muestra **hoy** (16.4): estas situaciones son las de hoy, nunca las de un caso anterior.
- Nada del botón depende de respuestas no dadas: solo de la partida guardada del jugador (aciertos, intentos, puntos). Antes de jugar no hay `data-verdad` ni contenido de casos en la portada.

### 20.3.5 Cuenta atrás [D-401]

```html
<p id="portada-cuenta" class="portada-cuenta"><span id="portada-cuenta-atras" aria-live="off">[[portada.nuevos_casos_sin_hora]]</span></p>
```
- main.js pone cada segundo `rellenar(portada.nuevos_casos, {tiempo: formatearCuentaAtras(msHastaMedianocheMadrid(ahora))})` → «Nuevos casos en 05:12:33» / «New cases in 05:12:33». El texto estático del generador (`portada.nuevos_casos_sin_hora`: «Nuevos casos cada día a medianoche, hora de España» / «New cases every day at midnight, Spanish time») es lo que ven los buscadores y sin JS.
- Bucle: el de `resultado`/`ya-jugado` (`iniciarBucleMedianoche`) se amplía a `portada` (`esConCuentaAtras` incluye `portada`). Al cambiar el día en Madrid, en portada se despacha `MEDIANOCHE` (como ya hace el vigía, 11.4). Sin cambios de estados.
- `aria-live="off"` (no se anuncia cada segundo, como `#resultado-cuenta-atras`). Special Elite, color ámbar.
- Previsualización `?fecha=` (solo local): cuenta hasta la medianoche real de Madrid, como el resultado.

### 20.3.6 Huecos de anuncio [D-402]

```html
<aside id="anuncio-portada-izquierda" class="anuncio anuncio-lateral" data-texto-aria="anuncios.etiqueta" hidden></aside>
<aside id="anuncio-portada" class="anuncio" data-texto-aria="anuncios.etiqueta" hidden></aside>   <!-- móvil 320x100, tras la cuenta atrás -->
<aside id="anuncio-portada-derecha" class="anuncio anuncio-lateral" data-texto-aria="anuncios.etiqueta" hidden></aside>
```
- Vacíos y con `hidden` mientras `ANUNCIOS_ACTIVOS = false`: **no ocupan espacio**, no reservan columna y no descentran la columna central (con los laterales ocultos la rejilla tiene una sola columna centrada). **Ninguna regla de CSS** da `display` a `.anuncio` ni a `.anuncio-lateral` (10.5.2). main.js no los menciona (test 147).
- Medidas para la versión de activación (no se aplican ahora): laterales de 200 px de ancho a partir de 1100 px de ancho de ventana, `position: sticky`; el móvil, 320x100 por debajo de 1100 px. Nunca en pantallas de juego, revelaciones ni el archivo (10.5.2 sin cambios). `#anuncio-resultado` no cambia.
- `#anuncio-portada` conserva id y sitio relativo (bajo las tarjetas, tras la cuenta atrás).

### 20.3.7 Fila de enlaces [D-403]

```html
<footer id="portada-pie">
  <nav id="portada-enlaces" data-texto-aria="pie.etiqueta">
    <a data-enlace="sobre" href="{{enlace:sobre}}" data-texto="pie.sobre">[[pie.sobre]]</a>
    <a data-enlace="como_jugar" href="{{enlace:como_jugar}}" data-texto="pie.como_jugar">[[pie.como_jugar]]</a>
    <a data-enlace="metodo" href="{{enlace:metodo}}" data-texto="pie.metodo">[[pie.metodo]]</a>
    <a id="portada-guia-en" lang="en" hreflang="en" href="{{guia_en}}"{{oculta_en}}>[[en:pie.corto_guia_imagenes]]</a>
    <a id="portada-guia-es" lang="es" hreflang="es" href="{{guia_es}}"{{oculta_es}}>[[es:pie.corto_guia_imagenes]]</a>
    <a id="portada-guia-desinformacion-en" lang="en" hreflang="en" href="{{guia_desinformacion_en}}"{{oculta_en}}>[[en:pie.corto_guia_desinformacion]]</a>   <!-- (P21) -->
    <a id="portada-guia-desinformacion-es" lang="es" hreflang="es" href="{{guia_desinformacion_es}}"{{oculta_es}}>[[es:pie.corto_guia_desinformacion]]</a>   <!-- (P21) -->
    <a data-enlace="archivo" href="{{enlace:archivo}}" data-texto="pie.corto_archivo">[[pie.corto_archivo]]</a>
    <a id="portada-creditos" data-enlace="creditos" href="{{enlace:creditos}}" data-texto="pie.corto_creditos">[[pie.corto_creditos]]</a>
    <a data-enlace="privacidad" href="{{enlace:privacidad}}" data-texto="pie.corto_privacidad">[[pie.corto_privacidad]]</a>
    <a data-enlace="cookies" href="{{enlace:cookies}}" data-texto="pie.cookies">[[pie.cookies]]</a>
    <button type="button" id="portada-consentimiento" class="pie-boton" data-texto="pie.consentimiento" hidden>[[pie.consentimiento]]</button>
  </nav>
</footer>
```

| Enlace pedido | Página | ¿Existe? | Notas |
|---|---|---|---|
| Sobre el juego | `sobre` (`about/`, `sobre-el-juego/`) | sí | Ya en la fila (con el texto corto «Sobre»); pasa al largo `pie.sobre`. |
| Cómo jugar | `como_jugar` | sí | Ya en la fila («Normas»); pasa a `pie.como_jugar`. |
| Cómo elegimos los casos | `metodo` | sí | **Nuevo en la fila**; ya está en `RUTAS`. |
| Detectar IA | `guia_imagenes` | sí | Ya en la fila (par `portada-guia-en|es`, D-216). |
| Detectar bulos | `guia_desinformacion` | sí | **Nuevo**, con el mismo mecanismo de par de ids (la dirección no puede estar en `RUTAS` ni en `js/`). Exige ampliar la excepción de `CLAUDE.md` (P21, DP-204). |
| Archivo | `archivo` | sí | Ya en la fila. |
| Créditos | `creditos` | sí | Ya en la fila. |
| Privacidad | `privacidad` | sí | Ya en la fila. |
| Cookies | `cookies` (`cookies/` en los dos) | sí | **Nuevo en la fila**; ya está en `RUTAS`. |
| Configurar cookies | — (reabre la CMP de Google) | **no** (botón preparado y oculto, 13.8) | Sigue `hidden` hasta la versión de activación de anuncios (13.15): hoy no hay CMP propia ni enlace que reabrirla. Texto: se mantiene `pie.consentimiento` = «Gestionar consentimiento» / «Manage consent», que es como lo citan privacidad y cookies [DP-206]. Último hijo del `nav` (test 402). |

- No falta ninguna página: no hay que crear contenido nuevo para la fila. Contacto y Preguntas frecuentes no se piden; se llega a ellas desde el pie de las páginas de contenido.
- El orden es el del encargo. Con scroll, la fila puede ocupar varias líneas (ya no rige el límite de una línea de R8); separadores « · » por CSS como hoy; cada enlace con área táctil de 44 px de alto.
- main.js alterna `hidden` en los dos pares de guías según `estado.idioma` (como hoy con `portada-guia-en|es`) y repinta `a[data-enlace]` con `RUTAS` (sin cambios: `metodo` y `cookies` ya están).

### 20.3.8 La portada es visible en el HTML generado [D-405]

Para que buscadores y el revisor de AdSense lean la portada sin ejecutar JS:
- En `herramientas/plantillas/juego.html`, `#pantalla-portada` **no lleva `hidden`** (`#app` ya nace con `data-pantalla="portada"`). Las demás secciones siguen con `hidden`.
- En `iniciando`, main.js **no** llama a `mostrarPantalla` (deja la portada estática a la vista mientras carga); el primer render de `portada`, `instrucciones` (enlace `?reto=R&caso=N`), `sin-casos` o `error` fija la visibilidad como hoy.
- Lo que el generador deja escrito: nombres de los retos, texto de «empezar» en cada botón, la cuenta atrás sin hora, la fila de enlaces y el texto de 20.6 en el idioma de la página. Lo dinámico (números, estados, ARCHIVO) se rellena al cargar.
- `<noscript>` (10.4.1) sigue con su aviso; ya no repite los enlaces del pie (están a la vista).

## 20.4 Composición: R8 (3.10) (perito-visual) [D-397, D-398]

- **Fondo** de la portada: `#0b0f17` con un foco radial suave arriba (`radial-gradient(… #1d2638 …)`), en `#pantalla-portada` o en `body` solo con `#app[data-pantalla="portada"]`. Cinta policial (`.cinta-peligro`) arriba, como hoy.
- **Desplazamiento**: `#app[data-pantalla="portada"] { height: auto; min-height: 100dvh; }` y `#pantalla-portada { overflow: visible; max-width: none; }`; desliza el documento. Las demás pantallas siguen con `#app` a `100dvh` (base.css sin cambios para ellas).
- **Columna central** `.portada-columna`: `max-width: 640px` (40 rem) centrada; ancho completo con márgenes laterales de 12–16 px en móvil. `.portada-marco`: rejilla de una columna centrada; los laterales ocultos no cuentan.
- **Tokens nuevos** en `css/variables.css` (sin palabras prohibidas): `--color-reto-imagenes: #e05a4f; --color-reto-afirmaciones: #4f8fe0; --color-reto-caja: #f2a93b; --color-reto-mensaje: #4fa173; --color-portada-foco: #1d2638;`. Cada `[data-reto-tarjeta="{r}"]` (y cada `[data-reto-texto="{r}"]` de 20.6) define `--color-reto` con el suyo.
- **Tarjeta** `.reto-tarjeta`: borde de 4 px `var(--color-reto)`, radio 18 px, brillo suave del mismo color (`box-shadow` con el color al 30–40 % de opacidad; si se usa `color-mix`, con reserva para navegadores sin él), fondo oscuro. Dos zonas en fila **en todos los anchos**: a la izquierda la ilustración (≈ 44 % del ancho, alto de la tarjeta) con un degradado oscuro hacia abajo y el nombre encima; a la derecha `.reto-acciones` en columna (número, botón principal, ARCHIVO).
- **Nombre** `h2.reto-nombre`: Oswald 600, mayúsculas, `#e9dcc0`, `text-shadow` del color del juego, `clamp(20px, 2.4vw, 28px)`; puede ocupar dos líneas («MENSAJE INTERCEPTADO»), nunca se recorta.
- **Número** `.reto-numero`: Special Elite, color del juego, mayúsculas por CSS, ≥ 14 px («CASO N.º 52 · PAPEL», «CAJA N.º 11», «MENSAJE N.º 2») [DP-208]. Puede partirse en dos líneas; nunca se recorta.
- **Botón principal** `button.reto`: borde de 2–3 px del color del juego, fondo transparente u oscuro, texto `#e9dcc0` Oswald 600 mayúsculas ≥ 16 px, alto ≥ 52 px, ancho de la columna; puede partirse en dos líneas («VER RESULTADO · 4.350 PTS»). Foco visible (`:focus-visible`, 3 px). Con `aria-disabled="true"`, atenuado (contraste del texto ≥ 4.5:1 igualmente) y con el sello «Próximamente» si toca.
- **ARCHIVO** `.boton-casos-reto`: pequeño y discreto (borde fino del color del juego o ámbar), ≥ 14 px, alto ≥ 44 px de área táctil (puede ser 32 px visibles con relleno táctil), alineado al botón principal.
- **Alto de tarjeta**: el que haga cumplir la primera pantalla de 20.1. Orientativo: `clamp(120px, 17dvh, 150px)` en ordenador; ≈ 150 px en 390x844. Orden de compresión si no cupiera: primero el espacio entre tarjetas (hasta 8 px), después el alto de la ilustración (hasta 112 px), después el lema (dos líneas). Nunca se recortan nombre, número ni texto del botón.
- **Contraste** (AA, ≥ 4.5:1 en texto normal): los cuatro colores sobre `#0b0f17` dan unos 5,2:1 (#e05a4f), 5,8:1 (#4f8fe0), 9,9:1 (#f2a93b) y 6,0:1 (#4fa173); el perito lo comprueba sobre el fondo real de la tarjeta (con el degradado) y oscurece el fondo si baja de 4.5:1.
- **Parte inferior**: cuenta atrás centrada (Special Elite, ámbar, ≥ 18 px); fila de enlaces (≥ 14 px, ámbar); `#portada-texto` como artículo legible (Special Elite o la de cuerpo para párrafos, ≥ 16 px, interlineado 1.5, ancho de la columna). H3 de cada juego en `var(--color-reto)` con su enlace.
- `prefers-reduced-motion`: sin transiciones ni animaciones en la portada.
- R20 (español) se aplica a todo lo anterior: si un texto en español no cabe, lo acorta el cronista; no se baja la letra de los mínimos.

## 20.5 js/juego.js y js/main.js (agente-de-campo)

### 20.5.1 Función pura nueva en `js/juego.js` [D-399]

| Exportación | Parámetros → retorno | Descripción |
|---|---|---|
| `botonTarjeta(info, textos)` | `{reto, situacion, aciertos?, usados?, max?, abierta?, total?, k?}`, `TEXTOS[idioma].portada` → `{texto, desactivado}` | `situacion` ∈ `'nuevo'`, `'terminada'`, `'en_curso'`, `'otra_pestana'`, `'sin_caso'`, `'proxima'`. Aplica la tabla de 20.3.4. `total` llega ya formateado (cadena, con `formatearMiles` del idioma). Lanza `TypeError` si `reto` o `situacion` no son válidos o falta un valor que la fila necesita. Sin DOM, sin fechas. |

main.js normaliza la partida de cada reto a `info` (hoy reparte esa lógica entre `estadoDeReto`, `estadoDeCaja` y `pintarTarjetaMensaje`, que pasan a usar `botonTarjeta`) y escribe `texto` en `#reto-{r}-estado` y `aria-disabled` en el botón (`desactivado`).

### 20.5.2 Cambios de main.js

1. **Arranque**: en `iniciando` no oculta la portada estática (20.3.8).
2. **`renderPortada`**: números (sin cambios), botón principal con `botonTarjeta`, ARCHIVO (sin cambios de lógica), pares de guías por idioma, cuenta atrás (arranca el bucle).
3. **Bucle de medianoche** (`esConCuentaAtras`): incluye `portada`; pinta `#portada-cuenta-atras` (20.3.5). En portada, al cambiar el día, `MEDIANOCHE` (la tabla ya lo admite en `portada`).
4. **Desplazamiento** (20.1): `window.scrollTo(0, 0)` al mostrar cualquier pantalla distinta de la anterior (incluida la vuelta a `portada`).
5. **`CAMBIAR_IDIOMA`** (10.4.3), paso nuevo tras repintar `[data-texto]`: si `#portada-texto` tiene un `lang` distinto del nuevo idioma, **intercambia** su contenido con el de `template#portada-texto-otro` (mueve los nodos del `template.content` al `section` y los antiguos al `template.content`) e intercambia sus `lang`. Vale en `portada` y en `instrucciones` (para que al volver la portada ya esté en el idioma nuevo). main.js **nunca escribe texto** en `#portada-texto`, no lo genera ni contiene ninguna dirección de guía.
6. Nada de `ANUNCIOS_ACTIVOS`, los tres `aside.anuncio`, `#portada-consentimiento` ni direcciones de guías en `js/` (tests 147 y 402, y 10.1.1).

## 20.6 Texto estático de la portada (cronista: textos; archivero: generador) [D-404]

### 20.6.1 Cómo se reconcilia con `data-texto` / `[[clave]]`

Hoy el juego tiene tres clases de texto:
1. **Textos cortos de interfaz** en `js/textos.js`: el generador escribe `[[grupo.clave]]` ya traducido en el HTML (estático) y main.js los vuelve a pintar con `data-texto` al cambiar de idioma.
2. **Texto dinámico**: lo pone main.js con `textContent` (números, estados, cuenta atrás).
3. **Páginas de contenido** (`herramientas/contenido/{en,es}/*.html`): HTML estático con enlaces y estructura, solo en páginas aparte, sin JS.

El texto de la portada es de la clase 3 dentro del juego. No cabe en `data-texto` (párrafos con enlaces, listas de preguntas, encabezados) y no debe generarlo JS (lo pide el encargo y debe leerse sin JS). Por eso:
- Vive en **`herramientas/contenido/{en,es}/portada.html`** (nuevo, `tipo: bloque`, 20.6.2) y lo escribe el cronista, como las demás páginas.
- `paginas.mjs` lo inserta **ya convertido** en `en/index.html` y `es/index.html`: el del idioma de la página dentro de `section#portada-texto` y el del otro idioma dentro de `template#portada-texto-otro` (contenido inerte: ni se pinta, ni lo indexan como texto visible, ni ejecuta nada).
- El selector EN | ES cambia de idioma **sin recargar** (regla de `CLAUDE.md`): main.js intercambia los dos bloques (20.5.2 punto 5). Así el texto nunca lo genera JS, solo se mueve lo que el generador escribió.
- El bloque **no lleva `data-texto`** ni `[[…]]` sin resolver; `validar` lo comprueba.
- Los `href` de cada bloque se calculan **desde la carpeta de su idioma** (`es/` o `en/`): como el selector cambia la dirección a la otra carpeta con `history.replaceState` antes del intercambio, los enlaces del bloque visible siempre resuelven bien.

### 20.6.2 Formato de `portada.html`

```html
<!--
tipo: bloque
-->
<h2>…</h2>
<p>…</p>
<h3><a href="{{enlace:como_jugar}}">Imágenes</a></h3>
…
```
- Cabecera con **solo** `tipo: bloque` (sin `titulo`, `descripcion` ni `h1`: el `title` y la `description` del juego siguen en `TEXTOS[idioma].seo`). `analizarContenido` acepta el tipo `bloque` solo para la clave `portada`.
- Etiquetas permitidas: las de 10.6.3 (`h2`, `h3`, `p`, `ul`, `ol`, `li`, `a`, `strong`, `em`, `dl`, `dt`, `dd`…). Sin `id`, `class`, `style`, comentarios (salvo las marcas `solo-mensaje`/`sin-mensaje`) ni imágenes.
- Marcadores: `{{enlace:clave}}` (incluidas **las dos guías**, solo en este bloque, P21) y `{{correo}}`.
- **Enlaces externos**: solo los de la lista blanca `ENLACES_PORTADA = ['https://301juegodiario.com/', 'https://oddy.today/']` (exactos, con `rel="noopener"` y sin `target`) (P21, DP-203). Cualquier otro `https://` en el bloque es error.
- **Encabezados de juego**: exactamente cuatro `h3` cuyo texto (sin etiquetas) es igual a `TEXTOS[idioma].portada.reto_{r}` («Imágenes», «¿Dato o Bulo?», «La caja fuerte», «Mensaje interceptado»; «Images», «Fact or Fake», «The Safe», «Intercepted message»). El generador les añade `data-reto-texto="{r}"` (para el color por CSS). Falta, repetición o un quinto → error.

### 20.6.3 Contenido (`es`, texto de referencia del encargo con las correcciones de 20.8)

```html
<h2>Juegos diarios para detectar imágenes de IA y bulos</h2>
<p>identifAI-it reúne cuatro juegos gratuitos que se renuevan cada día a medianoche, hora de Madrid. Pon a prueba tu ojo de detective: distingue fotos reales de imágenes hechas con inteligencia artificial, separa los datos de los bulos, abre una caja fuerte con pura lógica y descubre de dónde viene un mensaje interceptado. Cada reto es el mismo para todos, así que puedes comparar tu resultado con amigos y familia.</p>
<h3><a href="{{enlace:como_jugar}}">Imágenes</a></h3>
<p>Cinco fotos sobre el tema del día: unas son reales y otras están generadas con IA. Elige modo (Investigador, sin límite; Normal, 3 segundos; o Extremo, 1 segundo) y decide en cada una. Después de cada respuesta ves el prompt con el que se creó cada imagen falsa.</p>
<p><a href="{{enlace:como_jugar}}">Cómo se juega a Imágenes →</a></p>
<h3><a href="{{enlace:como_jugar}}">¿Dato o Bulo?</a></h3>
<p>Cinco afirmaciones sobre el mismo tema: ¿dato real o bulo? Sin reloj, pero sin salir de la pestaña: nada de buscar en Google. Después de cada respuesta te contamos la verdad.</p>
<p><a href="{{enlace:como_jugar}}">Cómo se juega a ¿Dato o Bulo? →</a></p>
<h3><a href="{{enlace:como_jugar}}">La caja fuerte</a></h3>
<p>Descifra un código de cifras distintas con las pistas de cada intento: cuántas están en su sitio, cuántas en otro sitio y cuántas no están. Tres modos: Fácil (4 cifras, 12 intentos), Normal (4 cifras, 8 intentos) y Extremo (5 cifras, 6 intentos).</p>
<p><a href="{{enlace:como_jugar}}">Cómo se juega a La caja fuerte →</a></p>
<h3><a href="{{enlace:como_jugar}}">Mensaje interceptado</a></h3>
<p>Cinco mensajes en idiomas de todo el mundo… o inventados. Señala en el mapa de dónde viene cada uno o márcalo como falsificación: cuanto más cerca, más puntos, hasta 5.000 al día. Después, si la hay, puedes leer su traducción.</p>
<p><a href="{{enlace:como_jugar}}">Cómo se juega a Mensaje interceptado →</a></p>
<h3>Cómo funciona</h3>
<ul>
<li>Sin registro ni descargas.</li>
<li>Tu progreso y tus rachas se guardan solo en tu dispositivo.</li>
<li>Puedes jugar los casos anteriores desde el archivo de cada juego.</li>
<li>Disponible en español e inglés.</li>
</ul>
<p>Más sobre <a href="{{enlace:sobre}}">el juego</a>, sobre <a href="{{enlace:metodo}}">cómo elegimos los casos</a> y nuestras guías para <a href="{{enlace:guia_imagenes}}">saber si una imagen es IA</a> y <a href="{{enlace:guia_desinformacion}}">detectar un bulo</a>.</p>
<h3>Preguntas comunes</h3>
<dl>
<dt>¿A qué hora hay casos nuevos?</dt>
<dd>Cada día a las 00:00, hora de España (Madrid). Es la misma hora para todo el mundo, así que todos jugáis el mismo caso.</dd>
<dt>¿De dónde salen las imágenes?</dt>
<dd>Las fotos reales vienen de bancos de imágenes con licencia libre y las falsas las generamos con IA. Después de responder te enseñamos el prompt de cada imagen generada. Más en <a href="{{enlace:metodo}}">cómo elegimos los casos</a>.</dd>
<dt>¿Quién está detrás de identifAI-it?</dt>
<dd>El mismo equipo de 301juegodiario.com: un grupo de amigos de España enganchados a los juegos diarios.</dd>   <!-- DP-202 -->
<dt>¿Puedo proponer un tema?</dt>
<dd>¡Claro! Escríbenos a <a href="{{correo}}">contacto@301juegodiario.es</a>.</dd>
</dl>
<h3>Otros juegos que recomendamos</h3>   <!-- DP-203 -->
<ul>
<li><a href="https://301juegodiario.com/" rel="noopener">301</a>: cuatro juegos diarios de números y cultura general, inspirados en los dardos.</li>
<li><a href="https://oddy.today/" rel="noopener">Oddy</a>: siete preguntas cada día; las respuestas más raras son las que más puntos suman.</li>
</ul>
```
(Los comentarios `<!-- DP-… -->` de este ejemplo son solo de la spec: el archivo real no lleva comentarios en el cuerpo.)

- **Inglés** (`en/portada.html`): mismo orden, encabezados y enlaces, escrito en inglés americano natural (no traducción literal), con las mismas cifras; los `h3` de juego con los nombres exactos de `TEXTOS.en.portada.reto_*`. Lo propone el cronista y lo aprueba el usuario.
- Si DP-202, DP-203 o DP-204 se resuelven en contra, se quita la pregunta, el apartado o los dos enlaces a las guías (la de imágenes puede quedarse: ya la permite D-216).

## 20.7 Datos estructurados [D-406]

- **Se mantiene** el `WebSite` del juego (`jsonLdWebSite`, con `description`), sin cambios. No se añade `FAQPage`: lo descartan 10.7.3 y D-393, y desde 2023 Google solo muestra resultados enriquecidos de FAQ para sitios oficiales de gobierno y salud, así que no aporta nada y obliga a mantener las preguntas duplicadas en JSON. Tampoco `ItemList` de juegos ni `VideoGame`.
- Si el usuario lo quiere igualmente, sería un `FAQPage` con las cuatro preguntas exactas de 20.6.3 en el idioma de la página, generado desde el mismo `portada.html` (alternativa de D-406).

## 20.8 Cifras verificadas en el código (para los textos de la portada)

| Juego | Cifra en el texto | Valor en el código | Dónde | ¿Coincide? |
|---|---|---|---|---|
| Todos | Cambio de día a medianoche, hora de Madrid | `msHastaMedianocheMadrid`, zona `Europe/Madrid` | `js/diario.js` | sí |
| Todos | Cuatro juegos | `LANZAMIENTOS = {imagenes: '2026-11-01', afirmaciones: '2026-11-01', caja: '2026-12-12', mensaje: '2026-12-21'}` | `js/diario.js` | sí (los cuatro lanzados) |
| Todos | Números de hoy (2026-12-22) | Caso n.º 52, Caja n.º 11, Mensaje n.º 2 | días desde cada lanzamiento + 1 | el «CASO N.º 42» del encargo es un ejemplo |
| Imágenes | Cinco fotos | 5 pruebas por día | `data/calendario.json` (5 por día) | sí |
| Imágenes | Unas reales y otras de IA | de 1 a 4 de IA por día | `CLAUDE.md` | sí |
| Imágenes | Investigador sin límite; Normal 3 s; Extremo 1 s | `MODOS = {investigador: null, normal: 3000, perro: 1000}` | `js/juego.js` | sí (el id de Extremo es `perro`) |
| Imágenes | Ves el prompt | ficha tras cada respuesta (prompt en las de IA) | `CLAUDE.md`, 2.3 | sí; «Al terminar» se cambia por «Después de cada respuesta» (también es cierto al final, en el resultado) [D-408] |
| ¿Dato o Bulo? | Cinco afirmaciones, sin reloj | 5 afirmaciones; sin temporizador | `data/facts/`, `js/juego.js` | sí |
| ¿Dato o Bulo? | Sin salir de la pestaña | salir más de `OCULTA_MAX_MS = 3000` ms es fallo | `js/juego.js` | sí («sin salir» es un resumen; Cómo jugar da los 3 s) |
| La caja fuerte | Fácil 4 cifras/12 intentos, Normal 4/8, Extremo 5/6 | `CAJA_MODOS = {facil: {4, 12}, normal: {4, 8}, extremo: {5, 6}}` | `js/caja.js` | sí |
| La caja fuerte | Cifras distintas; en su sitio / en otro sitio / no está | ● ◐ ○ | `js/caja.js`, `CLAUDE.md` | sí |
| Mensaje interceptado | Cinco mensajes | 5 por día | `data/mensajes/{n}.json` | sí |
| Mensaje interceptado | Hasta 5.000 al día | `PUNTOS_MAX = 1000` × 5; total 0–5000 | `js/mensaje.js` | sí |
| Mensaje interceptado | Cuanto más cerca, más puntos | `round(1000 × max(0, 1 − d / DISTANCIA_CERO_KM))`, `DISTANCIA_CERO_KM = 4000` | `js/mensaje.js` | sí |
| Mensaje interceptado | Puedes leer la traducción | la traducción es **opcional** (puede faltar: «Sin traducción disponible») | D-379, 18d | **no del todo**: pasa a «Después, si la hay, puedes leer su traducción» [D-408] |
| Imágenes (FAQ) | Fotos reales con licencia libre; falsas con IA | Unsplash y Pexels; Gemini o ChatGPT | `herramientas/contenido/es/metodo.html` | sí |
| Todos | Progreso y rachas solo en tu dispositivo | `localStorage` (`identifaiit.*`); Cloudflare Web Analytics no recibe progreso | `js/almacen.js`, D-251 | sí |
| Inglés | «START ANALYSING» | interfaz en inglés americano (`en-US`) | `CLAUDE.md` | **no**: «Start analyzing» [D-408] |

## 20.9 Anti-trampas, reglas existentes y conflictos [D-407]

| # | Regla existente | Conflicto con el encargo | Por defecto | Decide |
|---|---|---|---|---|
| C1 | `CLAUDE.md` (anti-trampas, DP-73 y D-216): ninguna dirección de guía en el juego salvo el enlace a la guía de imágenes del pie; `comprobarSitio` y el test 332 fallan con cualquier otra | «Detectar bulos» en la fila y enlaces a las dos guías en «Cómo funciona» | Ampliar la excepción a: los dos pares de ids del pie (`portada-guia-{en,es}`, `portada-guia-desinformacion-{en,es}`) y el contenido de `section#portada-texto` y `template#portada-texto-otro`. Fuera de esas cuatro zonas sigue prohibido (también en `js/`). | usuario (P21, DP-204) |
| C2 | `CLAUDE.md`: el crédito de Tatoeba es el «único enlace externo del juego»; R81; `comprobarSitio`: «el juego no puede enlazar a sitios externos» | Enlaces a 301juegodiario.com y oddy.today en la portada | Permitir solo esas dos URL exactas, solo en el bloque de texto de la portada, con `rel="noopener"` y sin `target`. La frase de Tatoeba pasa a «único enlace externo de la partida». CSP sin cambios (un enlace no es una carga). | usuario (P21, DP-203) |
| C3 | `sobre.html`: «identifAI-it es un proyecto personal»; el aviso legal tiene un único titular (`[NOMBRE Y APELLIDOS]`) | «El mismo equipo de 301juegodiario.com: un grupo de amigos de España» | Usar la frase del encargo y que el cronista cambie «Un proyecto personal» de `sobre.html` (en y es) a la misma idea, sin nombres. El titular del aviso legal no cambia (un grupo puede tener un titular). | usuario (DP-202) |
| C4 | Datos personales solo en `aviso_legal.html` y nunca en `docs/` | `contacto@301juegodiario.es` en la FAQ | **No hay conflicto**: es el correo del sitio (`CORREO` de `paginas.mjs`), ya publicado en contacto, en el pie de todas las páginas de contenido y en `metodo`. Se escribe con `{{correo}}`. No se añade ningún otro dato. | — |
| C5 | Palabras prohibidas en nombres de archivo y rutas; sin metadatos C2PA | `img/ui/portada/portada-dato-bulo.svg`; los cuatro SVG llevan manifiesto C2PA, `aria-label` en español y textos fijos en español | Limpieza de 20.3.3; originales a `capturas/portada/` (no se publican) | DP-207 |
| C6 | `CLAUDE.md`: «Todas las pantallas del juego caben en la ventana sin scroll»; portada «en cuadrícula 2x2», «ni botón de casos anteriores»; «Solo un hueco vacío en la portada» | Portada con scroll, tarjetas apiladas, botón ARCHIVO por tarjeta, tres huecos | Texto de 20.16 | usuario (P21) |
| C7 | Ids, clases y `data-*` sin `real`, `ia`, `ai`, `fake`, `dato`, `bulo`, `falso/a`, `verdadero/a` (0.1) ni las de 18 | Tentación de nombrar `portada-guia-bulos`, `ilustracion-dato-bulo`, `data-reto="dato"`… | Solo nombres neutros: `afirmaciones`, `desinformacion`, `guia`, `ilu-*`, `data-reto-texto`. `contienePalabraProhibida` y `palabraDeMensaje` sobre todo lo nuevo (criterio 624). «bulos» en el texto visible está permitido (no es un nombre). La excepción DP-73 solo cubre las cuatro **direcciones** de las guías, nunca ids ni clases. | — |
| C8 | 10.7.3 y D-393: sin `FAQPage` | «Con JSON-LD acorde si encaja» | No encaja: sin `FAQPage` (20.7) | D-406 |
| C9 | Una sola página «Cómo jugar» con todos los retos; las páginas de contenido no admiten `id` (no hay anclas) | «Cómo se juega a X →» a «su página» | Enlazan a `como_jugar` sin ancla | DP-201 |
| C10 | Etiqueta «Archivo» del pie = archivo público con las respuestas | Botón «ARCHIVO» de cada tarjeta = lista de casos anteriores para jugar | Mantener «ARCHIVO» (lo pide el encargo); su `aria-label` dice «Casos anteriores de …» | DP-205 |
| C11 | El botón de casos anteriores por tarjeta (`reto-{r}-casos`) ya existe en el código pero no en `CLAUDE.md` ni en la spec (comentario «3.5b» de `main.js`) | El encargo lo convierte en ARCHIVO | Esta sección lo documenta por primera vez | — |
| C12 | Mensaje interceptado: la traducción es opcional | «Después puedes leer la traducción» | «si la hay» (20.8) | D-408 |
| C13 | Interfaz en `en-US` | «START ANALYSING» | «Start analyzing» | D-408 |
| C14 | 13.9: la portada es pantalla de juego (no puede ganar scroll con el mensaje de consentimiento) | La portada ya desliza | La portada pasa al grupo «páginas de contenido» de 13.9 (exigencia 3: `scrollHeight` igual ± 1 px) | — |
| C15 | Anuncios: nunca durante la partida ni en revelaciones | Columnas laterales y hueco móvil | Solo en la portada, ocultos; el resultado no cambia | — |

- **No filtrar respuestas**: la portada solo lee la partida guardada del jugador. Ningún dato de caso (imagen, afirmación, prompt, idioma, código) se carga ni se pinta en la portada; `#portada-texto` es texto fijo igual todos los días.
- **CSP**: sin cambios (ni para el SVG en línea, que solo usa atributos de presentación, ni para el `template`, ni para los enlaces externos).

## 20.10 Generador y validación (archivero)

`herramientas/paginas.mjs`:
- `CLAVES_CONTENIDO` / lectura: `portada` se lee de `herramientas/contenido/{en,es}/portada.html` pero **no** es página (no entra en `PAGINAS`, el pie completo, el sitemap ni `rutasDe`).
- `analizarContenido`: tipo `bloque` (solo `tipo` en la cabecera; solo para `portada`); reglas de 20.6.2 (lista blanca externa, cuatro `h3` de juego, guías permitidas solo aquí).
- **Nueva** `bloquePortada({idioma, texto, lanzado})` (pura) → HTML del bloque con `{{enlace:…}}` resueltos desde `'{idioma}/'`, `{{correo}}` y `data-reto-texto` en los cuatro `h3`.
- `generarJuego`: valores nuevos `texto_portada` (bloque del idioma de la página), `texto_portada_otro` (el del otro), `guia_desinformacion_en`, `guia_desinformacion_es` (`../{ruta}` como `guia_en`).
- `comprobarSitio`, en las páginas del juego: `ENLACE_GUIA_JUEGO` admite también `portada-guia-desinformacion-(en|es)`; antes de buscar `SUBCADENAS_GUIAS` y de comprobar enlaces externos se descuentan **solo** el contenido de `<section id="portada-texto"…>…</section>` y `<template id="portada-texto-otro"…>…</template>`; dentro de esas zonas, un `https://` que no sea de `ENLACES_PORTADA` es error. Fuera, todo sigue igual.
- `CSP`, `ROBOTS`, sitemap, `PAGINAS` y JSON-LD: sin cambios.

`herramientas/validar.mjs`: error si falta `herramientas/contenido/{en,es}/portada.html` o si no pasa `analizarContenido`; error si `#portada-texto` o su `template` contienen `data-texto`, `[[` o `{{`; error si `img/ui/portada/` publicado contiene un nombre con palabra prohibida (ya cubierto por la comprobación de rutas; se añade el caso al test); «Páginas desactualizadas» cubre el bloque (lo regenera `npm run paginas`).

## 20.11 Textos (cronista) [D-408]

| Clave | `en` | `es` | Estado |
|---|---|---|---|
| `portada.lema` | Daily games to spot AI images, fake news and more | Juegos diarios para detectar imágenes de IA, bulos y mucho más | `es` exacto (encargo); `en` propuesta |
| `portada.boton_imagenes` | Start analyzing | Empezar a analizar | `es` exacto; `en` corregido a en-US (encargo: «analysing») |
| `portada.boton_afirmaciones` | Start verifying | Empezar a verificar | exacto (encargo) |
| `portada.boton_caja` | Start cracking | Empezar a descifrar | exacto (encargo) |
| `portada.boton_mensaje` | Start tracing | Empezar a rastrear | exacto (encargo) |
| `portada.boton_resultado` | See result · {resultado} | Ver resultado · {resultado} | `es` exacto; `en` propuesta |
| `portada.resultado_caja_abierta` | {usados}/{max} | {usados}/{max} | exacto |
| `portada.resultado_caja_bloqueada` | Locked | Bloqueada | propuesta |
| `portada.resultado_mensaje` | {total} pts | {total} pts | exacto (como `estado_mensaje_jugado`) |
| `portada.boton_continuar` | Continue · {k}/{max} | Continuar · {k}/{max} | propuesta |
| `portada.boton_otra_pestana` | In another tab | En otra pestaña | exacto (el `estado_en_curso` de hoy) |
| `portada.casos_tarjeta` | Archive | Archivo | **cambia** de «Past cases» / «Casos anteriores» (encargo; mayúsculas por CSS) |
| `portada.nuevos_casos` | New cases in {tiempo} | Nuevos casos en {tiempo} | exacto (encargo) |
| `portada.nuevos_casos_sin_hora` | New cases every day at midnight, Spanish time | Casos nuevos cada día a medianoche, hora de España | propuesta |

- **Se retiran** (si `main.js` ya no las usa; el agente-de-campo lo confirma con una búsqueda): `portada.abrir`, `portada.abrir_corto`, `portada.desc_reto_*` (4), `portada.desc_corta_*` (4), `portada.estado_jugado`, `portada.estado_en_curso`, `portada.estado_mensaje_jugado`, `portada.estado_mensaje_en_curso`, `portada.estado_caja_en_curso`. **Se quedan**: `portada.estado_caja_abierta` y `portada.estado_caja_bloqueada` (las usa `ya-jugado`, main.js 1724), `estado_sin_caso*`, `proximamente`, `tarjeta_*`, `caja_proxima_aria`, `casos_tarjeta_aria`, `sello_ilustracion`.
- `pie.sobre`, `pie.como_jugar`, `pie.metodo`, `pie.cookies` y `pie.corto_guia_desinformacion` ya existen; no cambian.
- Límites (medidos rellenados, como 3.1): `boton_*` 28; `boton_resultado` 32 con `{resultado}` = «4.350 pts»; `nuevos_casos` 30; `nuevos_casos_sin_hora` 60; `lema` 70.
- Contenido: `herramientas/contenido/{en,es}/portada.html` (20.6.3) y, si DP-202 se acepta, «Un proyecto personal» de `sobre.html`. Las páginas `metodo`, guías, cookies y demás no cambian. Opcional y fuera de esta spec: `seo.descripcion_juego` base dice «tres casos» (con lanzamiento manda `descripcion_juego_mensaje`).

## 20.12 Criterios de aceptación (8.58)

### Generador y validar (node --test, archivero)

617. `generarJuego` (en y es): `#pantalla-portada` sin `hidden`; cuatro `article.reto-tarjeta` en orden `imagenes, afirmaciones, caja, mensaje`, cada uno con un `svg` en línea dentro de `.reto-ilustracion[aria-hidden="true"]`, `h2#reto-{r}-nombre`, `p#reto-{r}-numero`, `button.reto[data-reto-boton="{r}"]` con `#reto-{r}-estado` = `portada.boton_{r}` del idioma y `button#reto-{r}-casos[hidden]`; el HTML no contiene `<metadata`, `c2pa`, `role="img"` dentro de `.reto-ilustracion`, ni ids de ilustración sin prefijo `ilu-`; no queda `reto-{r}-desc`.
618. `section#portada-texto` tiene `lang` = idioma de la página y `template#portada-texto-otro` el otro; cada uno tiene exactamente cuatro `h3[data-reto-texto]` en orden con el nombre exacto del juego en su idioma; todos los `href` internos de cada bloque, resueltos desde la carpeta de **su** idioma, existen; los externos son solo `https://301juegodiario.com/` y `https://oddy.today/` con `rel="noopener"` y sin `target`; ninguno contiene `data-texto`, `[[` ni `{{`.
619. `comprobarSitio`: una dirección de guía en el juego fuera de los dos pares del pie y de las dos zonas del bloque → error (test 332 adaptado); un enlace externo en el juego fuera del bloque, o uno que no esté en `ENLACES_PORTADA` dentro del bloque → error; el sitio generado de verdad → sin errores.
620. `analizarContenido`: `portada.html` con `tipo: bloque` y sin más campos → sin errores; con `titulo`, `h1` o `descripcion` → error; `tipo: bloque` en otra clave → error; sin uno de los cuatro `h3` de juego, con uno repetido o con un `https://` fuera de la lista → error; `{{enlace:guia_imagenes}}` y `{{enlace:guia_desinformacion}}` valen en `portada` y siguen siendo error en la plantilla del juego.
621. `validar`: falta `herramientas/contenido/es/portada.html` → error; bloque cambiado sin `npm run paginas` → «Páginas desactualizadas».
622. `nav#portada-enlaces` (en y es) contiene, en este orden: `data-enlace` `sobre`, `como_jugar`, `metodo`; `#portada-guia-en`, `#portada-guia-es`, `#portada-guia-desinformacion-en`, `#portada-guia-desinformacion-es` (solo el del idioma sin `hidden`); `data-enlace` `archivo`, `creditos`, `privacidad`, `cookies`; y por último `button#portada-consentimiento[hidden]` (test 402 adaptado).
623. Hay exactamente tres `aside.anuncio` en la portada (`#anuncio-portada-izquierda`, `#anuncio-portada`, `#anuncio-portada-derecha`), vacíos y con `hidden`; `js/main.js` no contiene `anuncio-portada` ni `.anuncio`; ninguna regla de `css/` da `display` a `.anuncio` ni a `.anuncio-lateral` (test 147 ampliado).
624. `contienePalabraProhibida` y `palabraDeMensaje` son falsos para todos los ids, clases y `data-*` nuevos (`reto-tarjeta`, `reto-acciones`, `ilustracion-portada`, `ilu-*`, `portada-marco`, `portada-columna`, `portada-inferior`, `portada-cuenta`, `portada-cuenta-atras`, `portada-texto`, `portada-texto-otro`, `portada-guia-desinformacion-*`, `anuncio-lateral`, `anuncio-portada-izquierda`, `anuncio-portada-derecha`, `data-reto-texto`); un archivo `img/ui/portada/portada-dato-bulo.svg` en el árbol publicado da error de ruta.

### juego.js y textos.js (node --test)

625. `botonTarjeta` da exactamente los textos de la tabla de 20.3.4 en los dos idiomas: `nuevo` para los cuatro retos; Images `terminada` con 4 aciertos → «Ver resultado · 4/5» / «See result · 4/5»; caja abierta 6/8 → «Ver resultado · 6/8»; bloqueada → «Ver resultado · Bloqueada» / «See result · Locked»; mensaje con `total: '4.350'` → «Ver resultado · 4.350 pts»; caja en curso `k: 3, max: 8` → «Continuar · 3/8»; mensaje en curso `k: 3, max: 5` → «Continuar · 3/5»; `otra_pestana`; `sin_caso` y `proxima` → `desactivado: true`, el resto `false`. Reto o situación no válidos, o falta un valor → `TypeError`.
626. `TEXTOS.en` y `TEXTOS.es` tienen las claves de 20.11 con los mismos marcadores y los valores exactos; no existen las retiradas; `portada.casos_tarjeta` es «Archive» / «Archivo»; límites de 20.11; ningún valor contiene «analysing».

### Portada (Playwright, Chromium y WebKit, en y es)

627. **Primera pantalla** con `scrollY = 0`: en 1280x720 y 1920x1080 el `bottom` de las cuatro tarjetas ≤ `innerHeight` (y en 1920x1080 también el de `#portada-cuenta`); en 390x844 el de las dos primeras; en 360x640 y 640x360 el de la primera. Cabecera, lema y EN | ES visibles enteros.
628. En los cinco tamaños: `scrollWidth ≤ innerWidth`; la portada puede deslizar (`scrollHeight > innerHeight` al menos en 360x640 y 390x844) y desliza el documento (ningún contenedor de la portada tiene `scrollHeight > clientHeight` con `overflow` distinto de `visible`).
629. **El juego sigue sin scroll**: tras desplazar la portada hasta abajo y abrir cada reto, `scrollY === 0` y `scrollHeight ≤ innerHeight` en `instrucciones`; se repiten sin cambios los criterios de no scroll de `caso`, caja, mensaje, `resultado` y `ya-jugado` (419 en lo que no es portada, 455 en lo que no es portada, y las pruebas de `tests/navegador-mensaje.test.mjs`). Al volver a la portada, `scrollY === 0` y el foco está en el `h1`.
630. **Botón principal**: sin jugar dice «EMPEZAR A ANALIZAR» / «START ANALYZING» (y los otros tres); tras una partida de Images `'AAFAA'`, «VER RESULTADO · 4/5» y al pulsarlo se abre `ya-jugado`; caja abierta en 6 de 8, «VER RESULTADO · 6/8»; bloqueada, «VER RESULTADO · BLOQUEADA»; mensaje con 4350, «VER RESULTADO · 4.350 PTS» / «SEE RESULT · 4,350 PTS»; caja y mensaje a medias, «CONTINUAR · 3/8» y «CONTINUAR · 3/5», y al pulsar se reanuda. El nombre accesible empieza por el texto visible y contiene el nombre del juego. Cambiar de idioma repinta el botón con el estado correcto (no vuelve a «Empezar»).
631. **ARCHIVO**: visible solo si ese juego tiene casos anteriores; con el foco, Enter o Espacio abre `dialog#casos` con la lista de ese juego (criterios 368–373 con este botón), `aria-expanded="true"` mientras está abierto y el foco vuelve al botón al cerrar. Con la portada desplazada, el documento no desliza mientras la lista está abierta y la lista pequeña sigue alineada a su botón (R22).
632. **Cuenta atrás**: `#portada-cuenta-atras` = «Nuevos casos en HH:MM:SS» / «New cases in HH:MM:SS» con la diferencia hasta la medianoche de Madrid (± 1 s), cambia cada segundo; con el reloj del navegador emulado a 23:59:58 de Madrid, a las 00:00 la portada recarga los casos (`MEDIANOCHE`) y los números suben en uno.
633. **Idioma sin recargar**: con EN | ES en la portada, no hay navegación (ningún evento `load` nuevo), la dirección pasa a la otra carpeta, `#portada-texto` muestra el texto del nuevo idioma (su `h2` es el del `portada.html` de ese idioma) y `lang` cambia, el `template` guarda el anterior, los enlaces del bloque llevan a páginas del nuevo idioma (HTTP 200), y en el pie se ven las guías del nuevo idioma. Volver a cambiar deja todo como al principio. Lo mismo cambiando el idioma en `instrucciones` y volviendo.
634. **Sin JS** (`javaScriptEnabled: false`): se ven la portada, los cuatro nombres, el texto de «empezar» de cada botón, «Casos nuevos cada día a medianoche…», la fila de enlaces y el texto completo de `#portada-texto` en el idioma de la página; el contenido del `template` no se ve.
635. **Ilustraciones**: los `text` del SVG se pintan con Oswald (o Special Elite en la caja) y dicen «AI?» / «¿IA?» y FACT/FAKE o DATO/BULO según el idioma; el `svg` ocupa todo `.reto-ilustracion` (recorte centrado) en 360x640 y 1280x720; no hay peticiones a `img/ui/portada/`.
636. **Color y contraste**: el borde de cada tarjeta es su color (`#e05a4f`, `#4f8fe0`, `#f2a93b`, `#4fa173`); el contraste de número y texto del botón sobre su fondo calculado es ≥ 4.5:1; con `prefers-reduced-motion: reduce` ningún elemento de la portada tiene `transition` ni `animation`.
637. **Mensaje de consentimiento simulado** (13.9, V1–V5) en la portada: `scrollHeight` igual ± 1 px antes y después, sin scroll horizontal, y al quitarlo todo vuelve a medir lo mismo (la portada pasa al grupo de páginas que pueden deslizar).
638. **Nada secreto ni externo**: antes de jugar, el DOM de la portada no contiene `data-verdad` ni ningún dato de caso; al cargar no hay peticiones a 301juegodiario.com, oddy.today ni a ningún origen nuevo (solo los de la CSP actual).

### Cambian criterios y pruebas existentes

- **R8** (3.0, 3.3, 3.4, 3.5 y 18) queda sustituida por 20.4. **Criterio 455** (2x2, descripción, «Open file»), **419** (portada sin scroll), **403** (fila «igual que en `main`»), **404** exigencias 1 y 2 para la portada (pasa a la 3) y **421** (lista alineada al antiguo `#portada-dia-boton`, ya retirado en 16) se leen con 20.12.
- `tests/paginas.test.mjs` 332 (expresión de `portada-guia-…` y zonas del bloque), 469 (sin cambios de JSON-LD, comprobar que sigue); `tests/direcciones.test.mjs` (402: nuevos hijos del `nav` y el botón de consentimiento sigue el último; 147: tres huecos); `tests/textos.test.mjs` (listas de claves de `portada`, `portada.abrir`, límites de 387–389, valores de `casos_tarjeta` en 721–722, retiradas); `tests/lanzamiento-mensaje.test.mjs` 63–64 (orden de atributos del botón de mensaje, se mantiene); `tests/navegador-mensaje.test.mjs` 605 y 678 (`#reto-mensaje-estado` pasa a «Continuar · 3/5» / textos de `botonTarjeta`), 806 y 830 (mismos selectores, siguen); `tests/casos-por-juego.test.mjs` 122–126 (`casos_tarjeta_aria` sin cambios).

## 20.13 Plan de tareas (9.26)

Una tarea = un commit en español, en la rama `feature/portada-301`, delegada de una en una y revisada antes de la siguiente.

| # | Tarea | Agente | Depende de | Commit |
|---|---|---|---|---|
| 252 | Usuario: aplicar en `CLAUDE.md` el texto de 20.16 (P21); decidir DP-202, DP-203 y DP-204 (y, si quiere, DP-201, DP-205 a DP-208). Coordinador: insertar en `docs/ESPECIFICACION.md` y `docs/DECISIONES.md` el texto de 20.17. | usuario / coordinador | — | `docs: portada con scroll (3.10)` |
| 253 | `js/textos.js` (20.11) y sus tests (626); `herramientas/contenido/{en,es}/portada.html` (20.6.3, inglés natural); `sobre.html` si DP-202. Enseñar al usuario el texto inglés y las propuestas. | cronista | 252 | `docs: textos de la portada con scroll` |
| 254 | Ilustraciones limpias en línea (20.3.3) y originales a `capturas/portada/` (DP-207); `herramientas/plantillas/juego.html` (20.2, 20.3: tarjetas, cuenta atrás, tres huecos, fila, `section`/`template` con `{{texto_portada}}` y `{{texto_portada_otro}}`, portada sin `hidden`); `css/variables.css`, `css/base.css`, `css/componentes.css` (R8 3.10, 20.4, `html:has(#casos[open])`). Comprobar con estados estáticos en los cinco tamaños. | perito-visual | 253 | `estilo: portada con scroll y tarjetas por juego` |
| 255 | `herramientas/paginas.mjs` y `validar.mjs` (20.10); tests 617–624 y los de 20.12 «Cambian»; `npm run paginas`, `npm test`, `npm run validar -- --estricto`. | archivero | 253, 254 | `feat: bloque de texto estático en la portada del juego` |
| 256 | `js/juego.js` (`botonTarjeta`, test 625); `js/main.js` (20.5.2: arranque sin ocultar, botón, cuenta atrás, scroll, intercambio de bloques, pares de guías); adaptar los tests de navegador citados. `npm test`, prueba con `npx serve`. | agente-de-campo | 254, 255 | `feat: portada con estados por juego y cuenta atrás` |
| 257 | `npm run paginas` y commit de lo generado (`en/index.html`, `es/index.html`); `npm run validar -- --estricto`. | archivero | 256 | `datos: páginas con la portada nueva` |
| 258 | Playwright (Chromium y WebKit, `npx`), en y es, 360x640, 390x844, 640x360, 1280x720 y 1920x1080: 627–638 y repetición de las pruebas de no scroll del juego; capturas en `capturas/portada/`. Informe al responsable de cada fallo. | agente-de-campo | 257 | — (solo `capturas/`) |
| 259 | Revisión de 617–638, de 20.9 (anti-trampas y excepciones) y de que nada de la portada dependa de respuestas. | asuntos-internos | 258 | — (no edita) |
| 260 | Usuario: probar en local con `npx serve` (móvil y ordenador); no hacer merge a `main` hasta su visto bueno. | usuario | 259 | — |

Orden: P21 → 252 → 253 → 254 → 255 → 256 → 257 → 258 → 259 → 260. Sin cambios de datos ni migración de almacenes.

## 20.14 Riesgos nuevos

- **R94. Destello de la portada** al entrar por `?reto=R&caso=N` o en `sin-casos`: con la portada visible en el HTML, se ve un instante antes de la pantalla buena. Aceptado (es lo que permite leerla sin JS).
- **R95. Contenido del `template`**: Google no lo trata como texto visible (es lo buscado), pero algún rastreador podría leerlo y ver los dos idiomas en una página. Mitigación: `lang` en cada bloque y `hreflang` sin cambios.
- **R96. Texto oculto o «de relleno»** para AdSense: el texto es visible, útil y propio; no se oculta nada al jugador. Riesgo bajo.
- **R97. Enlaces recíprocos** con 301 y Oddy: son recomendaciones del mismo equipo, pocas y visibles; sin `nofollow`. Si Google los considerara un esquema de enlaces, se les añadiría `rel="noopener nofollow"`.
- **R98. Afirmaciones sobre terceros** (Oddy: «siete preguntas…») pueden quedar desfasadas; las revisa el usuario.
- **R99. `ARCHIVO` frente a «Archivo»** (C10): dos cosas distintas con el mismo nombre visible.
- **R100. `:has()`** (bloqueo del scroll con la lista abierta) falta en navegadores antiguos (Firefox < 121): allí la página puede desplazarse con la lista abierta; la lista se cierra al tocar fuera. Aceptado.
- **R101. Ilustraciones pesadas**: la de Imágenes tiene unos 80 rectángulos; el HTML del juego crece unos 15 KB (sin los manifiestos C2PA). Aceptado; el perito puede simplificar la cuadrícula de píxeles.

## 20.15 Decisiones

D-396 a D-410 y DP-201 a DP-208 (2026-12-22); texto en 20.17.

## 20.16 Cambios fuera de docs/ (requisito P21; los aplica el usuario)

**`CLAUDE.md`**, texto exacto propuesto:

1. «Reglas del juego», línea «Portada:». Sustituir desde «cuatro tarjetas en cuadrícula 2x2» hasta «se empieza con "Open the case".» por:
   > cuatro tarjetas apiladas en una columna central (Images, Fact or Fake, La caja fuerte y Mensaje interceptado, cada una con su color, su ilustración y su número: "Case No. N · tema" / "Caso n.º N · tema" en Images y Fact or Fake, "Safe No. N" / "Caja n.º N" en la caja y "Message No. N" / "Mensaje n.º N" en Mensaje interceptado; el reto cuyo n.º 1 aún no ha llegado sale desactivado con «Próximamente»), con un botón principal ("Start analyzing" / "Empezar a analizar", "Start verifying" / "Empezar a verificar", "Start cracking" / "Empezar a descifrar", "Start tracing" / "Empezar a rastrear"; si ya se jugó hoy, "Ver resultado · n/5" o su equivalente; si está a medias, "Continuar") y un botón "Archive" / "Archivo" que abre la lista de casos anteriores de ese juego. La portada no tiene franja del caso del día: siempre muestra hoy. El botón principal abre las instrucciones del reto, donde se elige el modo (Images y La caja fuerte), se puede elegir un caso anterior y se empieza con "Open the case". Ver las instrucciones no gasta el intento. Debajo, al deslizar: "New cases in HH:MM:SS" / "Nuevos casos en HH:MM:SS", una fila de enlaces (Sobre el juego, Cómo jugar, Cómo elegimos los casos, Detectar IA, Detectar bulos, Archivo, Créditos, Privacidad, Cookies y, solo con el mensaje de consentimiento activo, Gestionar consentimiento) y un texto estático en el idioma de la página, generado por herramientas/paginas.mjs desde herramientas/contenido/{en,es}/portada.html (nunca por JS).
   (Se borra «Abajo, una fila discreta de enlaces (Sobre el juego, Cómo jugar, Archivo, Privacidad, Créditos).»)
2. «Reglas del juego», línea de casos anteriores: tras «eligiéndolos dentro de cada juego:» añadir **«con el botón "Archive" / "Archivo" de su tarjeta en la portada,»**.
3. «Reglas del juego»: sustituir **«Todas las pantallas del juego caben en la ventana sin scroll (desde 360x640 y 640x360).»** por **«Todas las pantallas de juego (instrucciones, partida, revelaciones, resultado y ya jugado) caben en la ventana sin scroll (desde 360x640 y 640x360). La portada sí desliza: su parte superior (cabecera y tarjetas) se ve sin deslizar, con las cuatro tarjetas en 1280x720 y al menos dos en 390x844.»**
4. «Reglas del juego», Mensaje interceptado, revelación: **«(único enlace externo del juego, solo tras responder)»** pasa a **«(único enlace externo de la partida, solo tras responder)»**.
5. «Anti-trampas», excepción DP-73: sustituir **«nunca casos/, data/, el juego (salvo el enlace a la guía de imágenes del pie de la portada, D-216) ni las demás rutas»** por **«nunca casos/, data/, el juego (salvo los enlaces a las dos guías del pie de la portada y del texto estático de la portada, D-216 y D-407) ni las demás rutas»**.
6. «Anti-trampas», anuncios: **«Solo un hueco vacío en la portada (bajo las tarjetas) y en el resultado»** pasa a **«Solo huecos vacíos en la portada (dos columnas laterales en ordenador y uno de 320x100 bajo la cuenta atrás en móvil) y en el resultado»**.
7. «Stack y restricciones» o «Anti-trampas» (añadir): **«El juego no enlaza a sitios externos salvo el crédito de Tatoeba tras responder en Mensaje interceptado y, en el texto estático de la portada, https://301juegodiario.com/ y https://oddy.today/.»** (solo si DP-203 se acepta).
8. «Estructura», `herramientas/`: tras «contenido/ (textos de las páginas, en inglés y en español)» añadir **«, incluido portada.html (texto estático de la portada del juego)»**.

**`.claude/`** (usuario o coordinador, antes de delegar):
- `agents/perito-visual.md`: R8 (3.10); SVG en línea limpios (20.3.3); portada sin `hidden`; tres huecos sin `display`.
- `agents/cronista.md`: `portada.html` en los dos idiomas (inglés natural, en-US); claves de 20.11; cifras de 20.8.
- `agents/archivero.md`: tipo `bloque`, `bloquePortada`, excepciones de `comprobarSitio` (20.10).
- `agents/agente-de-campo.md`: `botonTarjeta`; main.js sin direcciones de guías ni texto en `#portada-texto`; scroll arriba al cambiar de pantalla.
- `agents/asuntos-internos.md`: comprobaciones de 20.9 y 638.

## 20.17 Texto para insertar en `docs/ESPECIFICACION.md` y `docs/DECISIONES.md`

**`docs/ESPECIFICACION.md`**, al principio (antes de «> **Versión 3.9, del 2026-12-20**», que pasa a «**Cambios de la 3.9, del 2026-12-20**»):

> **Versión 3.10, del 2026-12-22** [D-396]. Parte de la 3.9 y rediseña, a petición del usuario, la **portada con scroll** (estilo 301juegodiario.com): cuatro tarjetas apiladas con su color, ilustración SVG en línea, botón principal por estado («Empezar a analizar», «Ver resultado · 4/5», «Continuar») y botón ARCHIVO con la lista de casos anteriores de cada juego [D-397 a D-400]; cuenta atrás «Nuevos casos en», tres huecos de anuncio ocultos, fila de enlaces ampliada [D-401 a D-403]; texto estático desde `herramientas/contenido/{en,es}/portada.html` con intercambio de idioma sin recargar [D-404, D-405]; sin `FAQPage` [D-406]; excepciones de guías y enlaces externos en la portada (P21) [D-407]; criterios 617–638 y tareas 252–260. Las pantallas de juego siguen sin scroll. Requisito P21 (20.16). Detalle en `docs/especificacion/20-portada-301.md`.

Y en la tabla del índice, tras la fila de `19-lanzamiento-mensaje.md`:

> | `docs/especificacion/20-portada-301.md` | **[3.10] 20.** Portada con scroll: regla nueva (la portada desliza, el juego no), estructura y contrato (tarjetas, SVG en línea, estados del botón, ARCHIVO, cuenta atrás, huecos de anuncio, fila de enlaces), R8 (3.10), `botonTarjeta`, cambios de main.js, texto estático `portada.html` (tipo `bloque`, `section` + `template`), JSON-LD, cifras verificadas, conflictos con reglas existentes, generador y `validar`, textos, criterios 617–638, tareas 252–260, riesgos R94–R101 y cambios de `CLAUDE.md` (P21). **Manda sobre todas las versiones de R8 y sobre 1.1, 2.3, 10.1.1, 10.5, 13.8, 13.9, 14.1, 15.7.1, 16.4 y 18 en lo que toca a la portada.** |

**`docs/DECISIONES.md`**, al final:

> ### 2026-12-22 · Versión 3.10: portada con scroll, estilo 301juegodiario.com (pedido del usuario; sube versión)
>
> - D-396 · **Especificación 3.10** (`docs/especificacion/20-portada-301.md`). Sube versión: cambia reglas de `CLAUDE.md` (portada sin scroll, 2x2, «ni botón de casos anteriores», un solo hueco, guías y enlaces externos en el juego); no cambian retos, estados, datos ni almacenes. Requisito **P21** (20.16).
> - D-397 · **La portada desliza (el documento); las pantallas de juego no.** Primera pantalla: cuatro tarjetas en 1280x720 y 1920x1080, dos en 390x844, una en 360x640 y 640x360; sin scroll horizontal; `scrollTo(0, 0)` al cambiar de pantalla.
> - D-398 · **Tarjetas apiladas** (`article.reto-tarjeta`) con borde y brillo del color del juego (Imágenes `#e05a4f`, ¿Dato o Bulo? `#4f8fe0`, caja `#f2a93b`, mensaje `#4fa173`), nombre sobre la ilustración, número, botón principal (`button.reto`, mismos ganchos) y ARCHIVO (el `reto-{r}-casos` de siempre). Solo los botones son pulsables; sin descripción.
> - D-399 · **Estados del botón principal** (tabla de 20.3.4) con la función pura `botonTarjeta` de `js/juego.js`. Caja: «Ver resultado · 6/8» si se abrió y «Ver resultado · Bloqueada» si no.
> - D-400 · **Ilustraciones SVG en línea limpias**: sin `<metadata>` C2PA, sin `role`/`aria-label`, ids con prefijo `ilu-`, Oswald 600, textos con `data-texto`; el nombre `portada-dato-bulo.svg` no se publica.
> - D-401 · **Cuenta atrás «Nuevos casos en HH:MM:SS»** en la portada con el bucle de 1 s del resultado; texto estático sin hora para buscadores.
> - D-402 · **Tres huecos de anuncio** en la portada (laterales y móvil 320x100), vacíos y `hidden`, sin ocupar espacio; reglas de 10.5.2 sin cambios.
> - D-403 · **Fila de enlaces ampliada**: Sobre el juego, Cómo jugar, Cómo elegimos los casos, Detectar IA, Detectar bulos (par `portada-guia-desinformacion-{en,es}`), Archivo, Créditos, Privacidad, Cookies y el botón de consentimiento oculto. Todas las páginas existen.
> - D-404 · **Texto estático** desde `herramientas/contenido/{en,es}/portada.html` (`tipo: bloque`): el del idioma de la página en `section#portada-texto`, el otro en `template#portada-texto-otro`; main.js los intercambia al cambiar de idioma, sin escribir texto. `data-reto-texto` en los `h3` de juego.
> - D-405 · **Portada visible en el HTML generado** (sin `hidden`); `iniciando` no la oculta.
> - D-406 · **Sin `FAQPage`** (10.7.3, D-393); `WebSite` sin cambios.
> - D-407 · **Excepciones en la portada** (P21): direcciones de las dos guías solo en los pares del pie y en el bloque de texto; enlaces externos solo `https://301juegodiario.com/` y `https://oddy.today/`, solo en el bloque.
> - D-408 · **Textos corregidos contra el código**: «Start analyzing» (en-US); prompt «después de cada respuesta»; traducción de Mensaje «si la hay».
> - D-409 · **Lista de casos sobre la portada desplazada**: el documento no desliza mientras `dialog#casos` está abierto (`html:has(#casos[open])`).
> - D-410 · El botón de casos anteriores por tarjeta, que el código ya tenía sin documentar, queda especificado como ARCHIVO.
>
> ### Decisiones pendientes nuevas (3.10)
>
> - DP-201 · «Cómo se juega a X →» enlaza a Cómo jugar sin ancla (no hay páginas por juego ni ids en el contenido). Alternativa: que el generador ponga ids neutros (`como-jugar-imagenes`…) a los `h2` de Cómo jugar y enlazar con ancla.
> - DP-202 · «¿Quién está detrás?»: se usa «El mismo equipo de 301juegodiario.com: un grupo de amigos de España…» y se cambia «Un proyecto personal» de `sobre.html`. Alternativa: mantener «proyecto personal» y quitar la pregunta.
> - DP-203 · Enlaces a 301juegodiario.com y oddy.today en la portada (cambia «único enlace externo del juego»). Alternativa: ponerlos solo en Sobre el juego.
> - DP-204 · Guía de bulos y las dos guías en la portada (amplía D-216). Alternativa: solo la de imágenes, como hoy.
> - DP-205 · El botón de cada tarjeta se llama ARCHIVO (como pide el encargo) aunque el pie tenga «Archivo» (archivo público). Alternativa: «CASOS ANTERIORES».
> - DP-206 · El enlace de consentimiento sigue llamándose «Gestionar consentimiento» (así lo citan privacidad y cookies) y oculto hasta activar los anuncios. Alternativa: «Configurar cookies» y cambiar esas dos páginas.
> - DP-207 · Los SVG originales de `img/ui/portada/` pasan a `capturas/portada/` y no se publican; solo se publica la copia limpia en la plantilla. Alternativa: publicarlos limpios y con nombres neutros (`portada-afirmaciones.svg`).
> - DP-208 · El número de la tarjeta va en mayúsculas por CSS también en inglés («CASE NO. 52»). Alternativa: conservar «No.» como en 14.1.1.
