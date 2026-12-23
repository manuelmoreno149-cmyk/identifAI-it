# identifAI-it: especificación técnica, versión 3.12 · 22. Rediseño visual de las pantallas de juego (tanda 1: sistema común, Imágenes y ¿Dato o Bulo?)

Parte de la especificación **3.12** (índice en `docs/ESPECIFICACION.md`) [D-429]. Encargo del usuario del 2026-12-23, rama `feature/rediseno-juegos` (sin merge a `main`). Viste las pantallas de juego con el estilo de 301juegodiario.com y escenarios de cine negro: fondo de escenario por juego, barra superior común, paneles con marco de madera, marcadores LED, casillas de progreso y botones con cuerpo.

**Es un cambio visual.** No cambian reglas de ningún reto, datos, ofuscación, almacenes, rachas, textos de reglas, texto compartido ni la imagen PNG. Lo único de lógica que se añade es lo imprescindible para la barra (un evento puro `VER_INSTRUCCIONES`, el menú y el LED), sin tocar el temporizador ni la regla de los 3 s.

**Sube versión (3.11 → 3.12)** [D-429]: cambia lo que ve el jugador en todas las pantallas de juego de dos retos y añade navegación (menú ☰) dentro del juego. **No hay requisito previo en `CLAUDE.md`**: nada de esta sección contradice sus reglas (22.14 propone una línea opcional para «Estructura»).

**Referencia obligatoria** (medidas, colores y estructura exactos; esta sección los cita, no los copia):
- `capturas/rediseno/referencia/boceto-imagenes.html` (ordenador 1280x800 y móvil 390x844).
- `capturas/rediseno/referencia/boceto-dato-bulo.html` (ídem).
- `capturas/rediseno/referencia/boceto-caja.html` y `boceto-mensaje.html`: solo para el sistema común (barra, marco, LED, botones); sus pantallas son de la tanda 2.
- `capturas/rediseno/referencia/fondo-imagenes.svg`, `fondo-dato-bulo.svg`, `fondo-caja.svg`, `fondo-mensaje.svg`.
- Tras la tarea 277 (DP-224) esos archivos viven en `capturas/rediseno/referencia/` con el mismo nombre.

Los bocetos cargan Google Fonts, `support.js` y usan `style=` en línea: **nada de eso pasa al juego** (CSP sin estilos en línea, fuentes alojadas, D-29). Los bocetos usan REAL/IA y DATO/BULO solo como **texto visible**; ningún id, clase, `data-*`, ruta ni `alt` nuevo puede llevarlos (0.1, 22.10).

**Manda sobre** (donde difieran, solo con `data-reto` `imagenes` y `afirmaciones`): 1.1 (selector de idioma: ahora también en la barra de `instrucciones`), 2.3 (cabecera de `instrucciones`, `#pantalla-caso`, resultado, ya jugado, cargando, cuenta atrás, error), 2.5 (tipografías) y 2.6 (composición de esas pantallas; R11, R13, R19 en lo que no se cita y R20 siguen). **No toca**: portada (20), La caja fuerte (15, 16), Mensaje interceptado (17–21), compartir y PNG (14, 15, 18, 21), páginas de contenido y archivo (10).

---

## 22.1 Alcance de la tanda 1 y garantía para la tanda 2 [D-429, D-444]

- **Alcance T1**: todas las reglas nuevas de CSS de pantallas compartidas se escriben bajo `#app:is([data-reto="imagenes"], [data-reto="afirmaciones"])` (en adelante, **«alcance T1»**). `#pantalla-caso` solo lo usan esos dos retos, así que sus reglas pueden ir sin ese prefijo.
- **Pantallas comunes** con caja y mensaje (`instrucciones`, `cargando`, `resultado`, `ya-jugado`, `error`, `dialog#ficha`, `dialog#casos`): con `data-reto="caja"` o `"mensaje"` se ven **exactamente igual que hoy** (criterio 707). Ninguna regla existente se borra ni se cambia sin prefijo: se añaden reglas con el alcance T1 que las sobrescriben.
- **Tokens** (22.4.1): nuevos en `css/variables.css`, compartidos por los cuatro juegos; la portada no usa ninguno salvo los `--color-reto-*` que ya tiene (20.4), que no cambian.
- **Barra superior** (22.3): un único `header#barra-juego` que en la tanda 1 solo se muestra con el alcance T1; con caja y mensaje sigue oculta y sus pantallas conservan su cabecera (`.caja-cabecera`, `.mensaje-cabecera`, `.instrucciones-cabecera`).
- **Queda para la tanda 2** (sin tocar ahora ninguna de sus reglas): barra en `#pantalla-caja` y `#pantalla-mensaje` (con su «volver» que mantiene la partida en curso, y en Mensaje la regla de salir más de 3 s), fondos `fondo-caja.svg` y `fondo-mensaje.svg` (ya movidos en esta tanda), LED de la pantallita de la caja y de los puntos del mensaje, sus instrucciones, resultado y ya jugado con el sistema común, y retirar entonces `.instrucciones-cabecera`. Basta con añadir `caja` y `mensaje` al alcance T1 y a `RETOS_REDISENO` (22.6.2) y decidir su tabla de 22.3.2.

## 22.2 Fondo de escenario y columna central [D-430, D-431, D-445]

### 22.2.1 Archivos

| Original (referencia) | Publicado | Uso |
|---|---|---|
| `fondo-imagenes.svg` | `img/ui/fondos/fondo-imagenes.svg` | Imágenes (cuarto oscuro de revelado), tanda 1 |
| `fondo-dato-bulo.svg` | `img/ui/fondos/fondo-afirmaciones.svg` | ¿Dato o Bulo? (hemeroteca), tanda 1. **Se renombra**: `dato` y `bulo` no pueden ir en rutas (0.1). |
| `fondo-caja.svg` | `img/ui/fondos/fondo-caja.svg` | La caja fuerte: **se mueve ya**, no se usa hasta la tanda 2 |
| `fondo-mensaje.svg` | `img/ui/fondos/fondo-mensaje.svg` | Mensaje interceptado: ídem |

**Optimización a mano** (perito-visual; sin dependencias nuevas: SVGO no está entre las permitidas y no hace falta):
1. Etiquetas vacías autocerradas (`<rect …/>`, no `<rect …></rect>`).
2. Unir trazos iguales en un solo `<path d="…">` (las rejillas de `fondo-imagenes` y `fondo-dato-bulo`, las líneas de suelo de `fondo-caja`, las verticales de `fondo-mensaje`): un `M…H…` o `M…V…` por línea dentro del mismo `d`.
3. Atributos comunes en un `<g>` (`fill`, `stroke`, `stroke-width`, `opacity`) en vez de repetirlos (los ~150 legajos de `fondo-dato-bulo` comparten `stroke` y `stroke-width`; sus tres tonos de `fill` van en tres `<g>`).
4. Repeticiones regulares con `<pattern>` (la cuadrícula de 84 puntos de `fondo-caja`) o con `<use>` de un `<g id>` (las 8 polaroids de `fondo-imagenes`, los 4 periódicos de `fondo-dato-bulo`, las cajas de seguridad de `fondo-caja`, los 8 paneles de `fondo-mensaje`).
5. Coordenadas redondeadas a 1 decimal como mucho (las polaroids llevan `176.552734375`).
6. Sin `<metadata>`, `<title>`, `<desc>`, comentarios, `<style>`, `<script>`, `<text>`, `<image>`, `<foreignObject>`, referencias externas ni `xmlns:*` sin usar. Ids internos sin palabras prohibidas (los actuales `rojo`, `halo`, `dg1`, `cg2`, `mg3` valen; mejor con prefijo `fondo-…`).
7. Se conservan `viewBox="0 0 1280 800"`, `preserveAspectRatio="xMidYMid slice"` y el aspecto (criterio 671).

**Peso** (bytes del archivo, sin comprimir): **≤ 10 KB cada uno y ≤ 32 KB los cuatro**. Orientativo tras optimizar: imágenes ≈ 5 KB, afirmaciones ≈ 8 KB, caja ≈ 4 KB, mensaje ≈ 5 KB (hoy, aprox. 9, 20, 17 y 7 KB). Lo comprueba `tests/fondos.test.mjs` (criterio 670).

### 22.2.2 Cómo se aplica (CSP y rutas)

- Como `background-image` de `#app` en `css/componentes.css`, con ruta relativa al CSS: `url("../img/ui/fondos/fondo-imagenes.svg")` (funciona en `/en/`, `/es/` y en una subcarpeta). La CSP actual (`default-src 'self'`) lo permite: imagen del mismo origen, regla en `css/`, nada en línea. **Sin cambios de CSP.** Un SVG usado como imagen no ejecuta scripts ni carga nada externo.
- Selector:
  ```
  #app[data-reto="imagenes"]:is([data-pantalla="instrucciones"], [data-pantalla="cargando"], [data-pantalla="cuenta-atras"], [data-pantalla="caso"], [data-pantalla="resultado"], [data-pantalla="ya-jugado"], [data-pantalla="error"])
  ```
  y lo mismo con `afirmaciones` y `fondo-afirmaciones.svg`. `background: <color de reserva> url(…) center / cover no-repeat;` con el color de reserva = la parada más oscura de su degradado (`#120809` imágenes, `#0a0e16` afirmaciones). `portada`, `iniciando` y `sin-casos` no cambian (no tienen reto propio).
- **Sin scroll**: `#app` sigue con `height: 100dvh` y `display: flex; flex-direction: column` (`css/base.css`, sin cambios). El fondo pinta `#app`, que nunca crece; `cover` no añade alto. La barra (22.3) es un hijo `flex: none` de `#app` y la sección visible ocupa el resto (`flex: 1 1 auto; min-height: 0`, como hoy). La reserva R13 (`overflow: auto` en `.pantalla`) no cambia.
- **Columna central**: con el alcance T1, `.pantalla:not([hidden])` y `#barra-juego` tienen el mismo ancho máximo: `--ancho-juego-imagenes: 900px` (columnas 420 + 1fr con 20 px de hueco, `boceto-imagenes.html`) y `--ancho-juego-afirmaciones: 940px` (420 + 1fr con 24 px, `boceto-dato-bulo.html`), centrados; el escenario se ve a los lados. En móvil ocupan el ancho con 12 px de margen y el fondo queda detrás, recortado y centrado (`cover`).
- **Contraste**: todo texto va sobre un panel, un botón o una pastilla con fondo propio (22.4), salvo el logo de la barra, que lleva su sombra; el perito lo mide sobre la zona más clara del fondo que pueda quedar detrás en los cinco tamaños (criterio 704).
- `prefers-reduced-motion`: el fondo es estático (sin animación ni `background-attachment: fixed`).

## 22.3 Barra superior común [D-432 a D-436]

### 22.3.1 Estructura (una sola instancia, hija de `#app`, antes de las secciones)

```html
<header id="barra-juego" class="barra-juego" data-bloqueada="no">
  <button type="button" id="barra-menu" class="boton-barra boton-barra-crema" data-accion="abrir-menu"
          aria-haspopup="dialog" aria-expanded="false" aria-controls="menu-juego"
          data-texto-aria="juego.menu" aria-describedby="barra-bloqueado">
    <span class="barra-icono-menu" aria-hidden="true">☰</span>
  </button>
  <button type="button" id="barra-logo" class="barra-logo" data-accion="volver-portada" aria-describedby="barra-bloqueado">
    <span data-reto-nombre="imagenes" data-texto="portada.reto_imagenes">[[portada.reto_imagenes]]</span>
    <span data-reto-nombre="afirmaciones" data-texto="portada.reto_afirmaciones">[[portada.reto_afirmaciones]]</span>
  </button>
  <div class="selector-idioma selector-barra" role="group" data-texto-aria="portada.idioma">
    <button type="button" data-accion="idioma" data-idioma="en" lang="en" aria-label="English" aria-pressed="{{pulsado:en}}" aria-describedby="barra-bloqueado">EN</button>
    <button type="button" data-accion="idioma" data-idioma="es" lang="es" aria-label="Español" aria-pressed="{{pulsado:es}}" aria-describedby="barra-bloqueado">ES</button>
  </div>
  <button type="button" id="barra-archivo" class="boton-barra boton-barra-crema" data-accion="abrir-casos"
          aria-haspopup="dialog" aria-expanded="false" aria-controls="casos" aria-describedby="barra-bloqueado">
    <span class="boton-texto" data-texto="portada.casos_tarjeta">[[portada.casos_tarjeta]]</span>
  </button>
  <button type="button" id="barra-ayuda" class="boton-barra boton-barra-ambar" data-accion="ver-instrucciones" aria-describedby="barra-bloqueado">
    <span class="barra-icono-ayuda" aria-hidden="true">?</span>
    <span class="boton-texto" data-texto="pie.como_jugar">[[pie.como_jugar]]</span>
  </button>
  <p id="barra-bloqueado" class="solo-lectores" hidden></p>
</header>
```

- **Visible** solo con el alcance T1 y `data-pantalla` ∈ {`instrucciones`, `cargando`, `cuenta-atras`, `caso`, `resultado`, `ya-jugado`}; en cualquier otro caso `display: none` por CSS (sin JS). Nace oculta en el HTML generado (la portada está a la vista, 20.3.8).
- **Idioma**: las dos teclas existen (así `aria-pressed` y `CAMBIAR_IDIOMA` funcionan sin lógica nueva: main.js ya recorre todos los `[data-accion="idioma"]`), pero CSS oculta la del idioma activo (`.selector-barra [aria-pressed="true"] { display: none }`): se ve la del **otro** idioma, como en el boceto («EN» en la página en español). Fondo menta `#bfe8d5`.
- **Logo** (`#barra-logo`): nombre del reto activo (CSS muestra el `span[data-reto-nombre]` de `#app[data-reto]`, 2.2), Oswald 600, mayúsculas, `#f3ead6`, `text-shadow` con la sombra del juego (22.4.1). Es el botón «volver a la portada»: `aria-label` = `rellenar(juego.logo_aria, {reto})` («Imágenes: volver a la portada»), que pone main.js en cada render; sin borde ni fondo; foco visible.
- `#barra-bloqueado`: texto solo para lectores (`juego.bloqueado`) que describe los botones desactivados; vacío y `hidden` cuando la barra está activa.

**Tamaños** (`boceto-imagenes.html`, `boceto-dato-bulo.html`):

| | Ordenador (≥ 768 px de ancho y alto > 420) | Móvil / bajo |
|---|---|---|
| Relleno de la barra | 18 px arriba, 10 abajo | 12 px laterales, 8 arriba y abajo (4 con alto ≤ 420) |
| ☰ | 52 x 52, 24 px | 44 x 44, 20 px |
| Logo | Oswald 600: Imágenes 44 px, ¿Dato o Bulo? 40 px; sombra 4 px 4 px 0 | `clamp(18px, 6.2vw, 28px)` (máx. 24 en ¿Dato o Bulo?), sombra 3 px 3 px 0; una línea (si no cabe, baja hasta 18 px; nunca se corta) |
| EN/ES | 52 px de alto, 16 px de relleno, 18 px | 44 px, 10 px de relleno, 14 px |
| ARCHIVO | 52 px, crema `#efe6d2`, 18 px | **oculto en la barra**; está en el menú (22.3.3) |
| CÓMO JUGAR | 52 px, ámbar `#f2a93b`, «? CÓMO JUGAR» | 44 x 44, solo «?» (el texto pasa a `.solo-lectores` y sigue dando nombre accesible) |

Los botones de la barra son el «botón con cuerpo» de 22.4.5 (borde 3 px `#0b0f17`, sombra `0 4px 0 #05070b`, texto `#0b0f17` Oswald 600 mayúsculas). Corte móvil: `(max-width: 767px), (max-height: 420px)`.

### 22.3.2 Qué hace cada botón en cada pantalla [D-433]

| Pantalla | ☰ Menú | Logo | EN/ES | ARCHIVO | CÓMO JUGAR |
|---|---|---|---|---|---|
| `instrucciones` | abre `dialog#menu-juego` | `VOLVER_PORTADA` (como «All case files») | `CAMBIAR_IDIOMA` (como hoy) | abre `dialog#casos` del reto (`abrirCasos`, anclado a este botón, R22) | foco a `#instrucciones-titulo` y resalte de los pasos 1 s (`data-resalto`, sin animación con `prefers-reduced-motion`); ningún evento |
| `cargando`, `cuenta-atras`, `caso` (pregunta y veredicto) | **desactivado** | **desactivado** | **desactivado** | **desactivado** | **desactivado** |
| `resultado`, `ya-jugado` | abre el menú | `VOLVER_PORTADA` | **desactivado** (DP-226) | abre `dialog#casos` (como «Jugar un caso anterior») | `VER_INSTRUCCIONES` (22.6.1) |

- **Desactivado** = `aria-disabled="true"` (no `disabled`: siguen enfocables y anunciados), atenuados (opacidad ≥ 0.55 sin que el texto baje de 4.5:1, criterio 705), `#barra-juego[data-bloqueada="si"]` y `#barra-bloqueado` con `juego.bloqueado`. main.js ignora clic, Enter y Espacio en ellos (como hoy `abrir-reto` con `aria-disabled`).
- **Por qué** [D-433]: en `caso` no existe hoy ninguna salida (`VOLVER_PORTADA` no se acepta en `caso`, 1.3); salir de la página a mitad de partida la cierra como abandonada al volver (pendientes = F, D-79) y en ¿Dato o Bulo? ocultar la pestaña más de 3 s es fallo. Un menú o un enlace activos en la partida serían una trampa para el jugador. `cargando` y `cuenta-atras` tampoco tienen salida en `transicion`. Así la barra no da ventaja, no gasta el intento y no cambia ninguna regla. Alternativa: DP-225.
- **Teclado**: la barra no tiene atajos. Las teclas del juego (R/I, F/K, D/B, Enter) siguen igual y no se tratan con un diálogo abierto (regla actual de `dialog#casos`, ampliada a `dialog#menu-juego`).
- **Atrás del navegador**: sin cambios (12, D-232).

### 22.3.3 Menú ☰ (`dialog#menu-juego`) [D-434]

```html
<dialog id="menu-juego" aria-labelledby="menu-juego-titulo">
  <div class="menu-caja">
    <div class="menu-cabecera">
      <h2 id="menu-juego-titulo" data-texto="juego.menu">[[juego.menu]]</h2>
      <button type="button" id="menu-juego-cerrar" data-accion="cerrar-menu" data-texto-aria="juego.menu_cerrar"><span class="casos-cerrar-aspa" aria-hidden="true"></span></button>
    </div>
    <nav data-texto-aria="juego.menu">
      <button type="button" class="menu-item" data-accion="volver-portada" data-texto="juego.menu_portada">[[juego.menu_portada]]</button>
      <h3 data-texto="juego.menu_juegos">[[juego.menu_juegos]]</h3>
      <ul>
        <li><button type="button" class="menu-item" data-accion="menu-reto" data-reto-destino="imagenes" data-texto="portada.reto_imagenes">[[portada.reto_imagenes]]</button></li>
        <li><button type="button" class="menu-item" data-accion="menu-reto" data-reto-destino="afirmaciones" data-texto="portada.reto_afirmaciones">[[portada.reto_afirmaciones]]</button></li>
        <li><button type="button" class="menu-item" data-accion="menu-reto" data-reto-destino="caja" data-texto="portada.reto_caja">[[portada.reto_caja]]</button></li>
        <li><button type="button" class="menu-item" data-accion="menu-reto" data-reto-destino="mensaje" data-texto="portada.reto_mensaje">[[portada.reto_mensaje]]</button></li>
      </ul>
      <button type="button" id="menu-juego-archivo" class="menu-item menu-solo-movil" data-accion="abrir-casos" data-texto="portada.casos_tarjeta">[[portada.casos_tarjeta]]</button>
      <h3 data-texto="juego.menu_paginas">[[juego.menu_paginas]]</h3>
      <ul>
        <li><a class="menu-item" data-enlace="como_jugar" href="{{enlace:como_jugar}}" data-texto="pie.como_jugar">[[pie.como_jugar]]</a></li>
        <li><a class="menu-item" data-enlace="sobre" href="{{enlace:sobre}}" data-texto="pie.sobre">[[pie.sobre]]</a></li>
        <li><a class="menu-item" data-enlace="metodo" href="{{enlace:metodo}}" data-texto="pie.metodo">[[pie.metodo]]</a></li>
        <li><a class="menu-item" data-enlace="archivo" href="{{enlace:archivo}}" data-texto="pie.corto_archivo">[[pie.corto_archivo]]</a></li>
        <li><a class="menu-item" data-enlace="creditos" href="{{enlace:creditos}}" data-texto="pie.corto_creditos">[[pie.corto_creditos]]</a></li>
        <li><a class="menu-item" data-enlace="privacidad" href="{{enlace:privacidad}}" data-texto="pie.corto_privacidad">[[pie.corto_privacidad]]</a></li>
      </ul>
    </nav>
  </div>
</dialog>
```

- **Modal** (`showModal()`): foco atrapado por el navegador, Esc cierra, foco al primer elemento al abrir y vuelta a `#barra-menu` al cerrar; `aria-expanded` de `#barra-menu` en `true` mientras está abierto. Clic fuera de `.menu-caja` cierra. Panel con marco de madera (22.4.2), bajo el ☰ a la izquierda en ordenador (320 px de ancho) y hoja a pantalla completa en móvil; dentro **puede** desplazarse si no cabe (es un diálogo, no una pantalla de juego). Cada elemento ≥ 44 px de alto.
- **Juegos**: el del reto activo lleva `aria-current="true"` y no hace nada; uno sin caso hoy o antes de su n.º 1 lleva `aria-disabled="true"`. Al pulsar otro, main.js cierra el menú, despacha **`VOLVER_PORTADA`** y, con la portada ya pintada, **`ABRIR_RETO {reto}`** (lo mismo que tocar su tarjeta: con el reto jugado abre `ya-jugado`; con caja o mensaje a medias, reanuda). En modo archivo, `VOLVER_PORTADA` pasa por `iniciando`: main.js guarda el reto pedido y lo pasa como `abrir` en el `CARGADO` siguiente (el mecanismo de 16.3.3). **Sin eventos nuevos.**
- **Páginas**: enlaces internos normales (salen del juego; en `instrucciones`, `resultado` y `ya-jugado` no se pierde nada). main.js repinta sus `href` con `RUTAS` como en la fila de la portada. **Sin las guías** de imágenes ni de bulos (sus direcciones solo pueden ir en la portada, D-216, D-407; DP-229) y sin enlaces externos.
- `#menu-juego-archivo` (`.menu-solo-movil`): solo con el corte móvil, donde ARCHIVO no cabe en la barra; cierra el menú y abre `dialog#casos` anclado a `#barra-menu`.
- El menú solo se abre en `instrucciones`, `resultado` y `ya-jugado` (`PANTALLAS_MENU`). Si la pantalla cambia con el menú abierto (medianoche, otra pestaña), se cierra sin devolver el foco (como `cerrarCasos(false)`).
- El menú no contiene datos de casos; es igual todos los días.

### 22.3.4 «Volver» [D-436]

- Con el alcance T1, `.instrucciones-cabecera` («All case files», logo identifAI-it y selector) se **oculta** por CSS: la sustituye la barra (logo = volver; EN/ES; menú). Su marcado se queda para caja y mensaje hasta la tanda 2.
- `resultado` y `ya-jugado` conservan su botón «Volver» (`final.boton_volver`).
- `#instrucciones-casos-boton` («Case No. N ▾», el desplegable que pide `CLAUDE.md`) **se queda** en la carpeta, encima del briefing a la derecha: ARCHIVO de la barra abre la misma lista.
- «Volver» desde un caso anterior sigue llevando a la portada de hoy (`VOLVER_PORTADA` con `archivo`, sin cambios).

## 22.4 Sistema visual común [D-437, D-438]

### 22.4.1 Tokens nuevos (`css/variables.css`)

| Token | Valor | Origen |
|---|---|---|
| `--color-reto-imagenes`, `-afirmaciones`, `-caja`, `-mensaje` | `#e05a4f`, `#4f8fe0`, `#f2a93b`, `#4fa173` | ya existen (20.4) |
| `--sombra-reto-imagenes`, `-afirmaciones`, `-caja`, `-mensaje` | `#9b1c1c`, `#2f5fa8`, `#b07a12`, `#2f7a50` | sombra del logo en los cuatro bocetos |
| `--led-imagenes`, `--led-afirmaciones` | `#ff4a3d`, `#6fb0ff` | dígitos LED de los bocetos |
| `--led-etiqueta-imagenes`, `--led-etiqueta-afirmaciones` | `#ff7a6e`, `#6fb0ff` | etiqueta del LED (el `#e05a4f` del boceto da ≈ 4,1:1 sobre `#1a1a1f` con 13 px: se aclara para AA) |
| `--madera-borde`, `--madera-filete` | `#3a2716`, `#6b4a2b` | `.marco` de los bocetos |
| `--panel-fondo` | `rgba(11, 15, 23, 0.94)` | ídem |
| `--led-fondo`, `--led-borde`, `--led-filete` | `#1a1a1f`, `#2b3039`, `#3a3f4a` | caja del LED |
| `--boton-borde`, `--boton-sombra` | `#0b0f17`, `#05070b` | `.b` de los bocetos |
| `--boton-menta`, `--boton-crema`, `--boton-ambar` | `#bfe8d5`, `#efe6d2`, `#f2a93b` | botones de la barra |
| `--voto-autentica`, `--voto-autentica-sombra` | `#1e8a4f`, `#0d4a28` | botón REAL / DATO |
| `--voto-generada`, `--voto-generada-sombra` | `#d23a2f`, `#6e1410` | botón IA / BULO |
| `--texto-crema` | `#f3ead6` | logo, títulos de panel |
| `--casilla-acierto`, `--casilla-actual`, `--casilla-vacia`, `--casilla-fallo`, `--casilla-borde` | `#16301f`, `#2a2010`, `#0b0f17`, `#3a1414`, `#2c3445` | casillas |
| `--marca-acierto`, `--marca-fallo`, `--marca-pendiente` | `#4fd17a`, `#ff6b5f`, `#5d6576` | ✓, ✗ y · de las casillas |
| `--fuente-led` | `"Share Tech Mono", ui-monospace, "Cascadia Mono", Consolas, monospace` | 22.5 |

Cada pantalla con el alcance T1 define `--color-reto`, `--sombra-reto`, `--led` y `--led-etiqueta` con los de su reto (como `[data-reto-tarjeta]` en la portada). Ningún token lleva palabras prohibidas (`autentica` y `generada` son los valores neutros de `data-voto`, D-122).

### 22.4.2 Panel con marco de madera (`.panel-marco`)

`background: var(--panel-fondo); border: 4px solid var(--madera-borde); outline: 2px solid var(--madera-filete); outline-offset: -8px; box-shadow: 0 8px 0 rgba(0,0,0,.5);` (clase `.marco` de los bocetos). Relleno 18 x 22 (panel del caso) o 16 (controles) en ordenador; 8 x 12 o 12 en móvil. Sin radio. El filete no tapa el foco de los hijos (el foco va por encima, 22.4.5).

### 22.4.3 Marcador LED (`.panel-led`, `.led`)

- Caja: `background: var(--led-fondo); border: 4px solid var(--led-borde); box-shadow: inset 0 0 0 3px var(--led-filete), 0 8px 0 rgba(0,0,0,.5);` relleno 14 x 18 (móvil: borde 3 px, relleno 4 x 10).
- Dígitos `.led`: `font-family: var(--fuente-led)`, color `var(--led)`, `text-shadow: 0 0 8px` del mismo color al 80 %; 54 px en ordenador, 26 px en móvil, `line-height: 1`, `font-variant-numeric: tabular-nums` y ancho mínimo fijo en `ch` para que el cambio de cifras no mueva nada.
- Etiquetas `.led-etiqueta`: Oswald 600, mayúsculas, 13 px (11 en móvil, nunca menos), `letter-spacing: .2em`, color `var(--led-etiqueta)`.
- **Todo el panel LED lleva `aria-hidden="true"`**: su información ya está en `#caso-etiqueta`, `#caso-modo`, `#caso-marcador`, `#caso-aviso` y `#temporizador-anuncio` (22.6.3).
- Brillo estático siempre (sin parpadeo ni pulso).

### 22.4.4 Casillas de progreso (estilo dardos de 301)

- `ol#caso-progreso` (sigue `aria-hidden`, con sus 5 `li[data-estado]`): rejilla de 5 columnas, hueco 6 px (4 en móvil). Cada `li`: alto 54 px (44 en móvil, 32 con alto ≤ 420), borde 2 px `--casilla-borde`, fondo según `data-estado` (`acierto`, `actual`, `pendiente`, `fallo` → tokens de 22.4.1).
- Contenido que pone main.js en cada render de `caso`, sin atributos que digan nada de la verdad:
  `<span class="casilla-etiqueta">Prueba 1</span><span class="casilla-etiqueta-corta">Pr. 1</span>`
  — `rellenar(juego.casilla_{r}, {i})` y `rellenar(juego.casilla_corta_{r}, {i})`; CSS muestra la corta por debajo de 400 px de ancho; Special Elite 13 px (11 en móvil, nunca menos), `#a7b0bf`. La marca la dibuja CSS con `li::after` según `data-estado`: `✓` (`--marca-acierto`), `✗` (`--marca-fallo`), `…` (`var(--led)`), `·` (`--marca-pendiente`); Oswald 600, 16 px (13 en móvil). Con alto ≤ 420 se ocultan las etiquetas y queda la marca.
- `data-estado` lo sigue escribiendo main.js como hoy (D-141).

### 22.4.5 Botones con cuerpo (`.boton-cuerpo`)

- `border: 3px solid var(--boton-borde); box-shadow: 0 6px 0 <sombra>;` Oswald 600, mayúsculas, `letter-spacing: .04em`. Al pulsar (`:active`), `transform: translateY(4px)` y sombra a 2 px; sin transición con `prefers-reduced-motion`.
- **Votos** (`.boton-voto`, mismos `data-voto`): `[data-voto="autentica"]` verde `--voto-autentica` / `--voto-autentica-sombra`; `[data-voto="generada"]` rojo `--voto-generada` / `--voto-generada-sombra`; texto `--texto-crema` 28 px (24 en móvil y con alto ≤ 420): texto grande, contraste 3,6:1 y 3,9:1 (≥ 3:1). Alto 74 px (60 en móvil, 48 con alto ≤ 420; nunca < 44). La tecla (`kbd#voto-*-tecla`) va en una pastilla oscura (`#0b0f17`, texto `--texto-crema`, Special Elite 14 px, ≈ 15:1), no con opacidad 0.8 como en el boceto (no llegaría a AA); oculta en móvil como en el boceto, pero sigue en `aria-keyshortcuts`.
- **Siguiente / Ver resultado** (`data-accion="siguiente"`): mismo tamaño que los dos votos juntos, `var(--color-reto)` con sombra `var(--sombra-reto)` y texto `#0b0f17` (el perito mide ≥ 4.5:1).
- **Primarios** del resto de pantallas («Open the case», «Compartir resultado», «Reintentar»): color del juego con texto `#0b0f17`; **secundarios**: «Volver» crema, «Jugar un caso anterior» ámbar, texto `#0b0f17`.
- Foco visible: `outline: 3px solid var(--color-foco); outline-offset: 3px`, por encima de la sombra y del filete (≥ 3:1 con lo que lo rodea, criterio 705). Todos ≥ 44 x 44 px.

## 22.5 Tipografías [D-437]

- **Share Tech Mono** (LED): `fonts/share-tech-mono-400.woff2` (ya en el repositorio: subconjunto latin, 13 KB) y su licencia `fonts/OFL-share-tech-mono.txt` (SIL Open Font License 1.1, ya presente). No hace falta otro subconjunto: el LED solo pinta cifras, `/`, `:`, `.` y `-`. `@font-face` nuevo en `css/base.css` (allí lo busca `validar`, que comprueba que el archivo existe):
  ```css
  @font-face { font-family: "Share Tech Mono"; src: url("../fonts/share-tech-mono-400.woff2") format("woff2"); font-weight: 400; font-style: normal; font-display: swap; }
  ```
  Créditos: `TIPOGRAFIAS` de `herramientas/creditos.mjs` añade `{ familia: 'Share Tech Mono', licencia: 'SIL Open Font License 1.1', archivo: 'fonts/OFL-share-tech-mono.txt' }` (archivero; `npm run creditos`; `validar` ya exige que la licencia exista).
- **Oswald**: solo hay 600 alojado (`fonts/oswald-600.woff2`). Los bocetos piden 500 y 700: **todo va en 600** (logo, títulos, botones, etiquetas). No se añade ningún peso.
- **Special Elite**: solo 400 (teletipo, casillas, pie de la mesa de luz, frases).
- En todos los elementos nuevos, `font-synthesis: none` y `font-weight` igual al alojado.
- La fuente de cuerpo (sistema) sigue en aclaraciones, detalles y prompts.
- El perito comprueba en una captura que `0123456789/:.-` salen en Share Tech Mono (criterio 700).

## 22.6 Lógica mínima (agente-de-campo)

### 22.6.1 `js/juego.js`: evento nuevo `VER_INSTRUCCIONES` [D-435]

| Estado actual | Evento | Condición | Estado siguiente |
|---|---|---|---|
| `resultado`, `ya-jugado` | `VER_INSTRUCCIONES` | `retos[reto].caso` no es `null` | `instrucciones` del mismo `reto`, con `...LIMPIO`, `...copiarCaso(retos, reto)`, `indice: 0`, `resultados: '-----'`, `fecha: null`, `caja: null`. **No gasta nada** ni cambia `retos`, `archivo` ni `idioma`. |
| cualquier otra | `VER_INSTRUCCIONES` | | el mismo objeto |

- Desde esas `instrucciones`, «Open the case» con el intento gastado lleva a `ya-jugado` (rama de `EMPEZAR` con `jugado`, ya existe); el desplegable de casos funciona como siempre. En modo archivo se ven las instrucciones del caso anterior abierto.
- El resultado solo se ve una vez (1.3): tras `VER_INSTRUCCIONES` se vuelve a él como `ya-jugado` (igual que tras `VOLVER_PORTADA`). main.js vacía `#resultado-revision` al salir de `resultado` (regla de 2.3).

### 22.6.2 `js/main.js`

1. `RETOS_REDISENO = ['imagenes', 'afirmaciones']`, `PANTALLAS_MENU = ['instrucciones', 'resultado', 'ya-jugado']`, `PANTALLAS_BLOQUEO = ['cargando', 'cuenta-atras', 'caso']`.
2. En cada render: `#barra-juego[data-bloqueada]` = `si` en `PANTALLAS_BLOQUEO`; `aria-disabled="true"` en `#barra-menu`, `#barra-logo`, `#barra-archivo`, `#barra-ayuda` y los dos `[data-accion="idioma"]` de la barra en `PANTALLAS_BLOQUEO`, y en los dos de idioma también en `resultado` y `ya-jugado` (DP-226); en el resto, sin `aria-disabled`. `#barra-bloqueado` con `juego.bloqueado` y sin `hidden` si hay alguno desactivado. `aria-label` del logo (`juego.logo_aria`). Un clic en un elemento de la barra con `aria-disabled="true"` no hace nada (antes de despachar).
3. Acciones nuevas: `abrir-menu`, `cerrar-menu`, `menu-reto` (22.3.3), `ver-instrucciones` (en `instrucciones`: foco a `#instrucciones-titulo` y `data-resalto="si"` 1 s en `#instrucciones-pasos`; en `resultado`/`ya-jugado`: `VER_INSTRUCCIONES`). `abrir-casos` y `volver-portada` ya existen y valen tal cual (`abrirCasos` se ancla al botón que la abre, R22).
4. `a[data-enlace]` del menú: mismos `href` por idioma que la fila de la portada (la misma función).
5. Casillas (22.4.4), panel del caso y LED (22.7.1, 22.6.3), `#prueba-pie` (22.7.1), teletipo y `#afirmacion-sello` (22.8), en el idioma de la partida.
6. `#caso-aviso` (¿Dato o Bulo?): visible en **todas** las preguntas, no solo en la 1; se sigue anunciando por `#temporizador-anuncio` solo tras `PINTADA` de la prueba 1 [D-443].
7. Nada de esto toca `ANUNCIOS_ACTIVOS`, los huecos de anuncio, direcciones de guías ni el almacén.

### 22.6.3 `js/temporizador.js`: formato del LED (puro) [D-440]

| Exportación | Parámetros → retorno | Descripción |
|---|---|---|
| `textoLed(restanteMs)` | número finito o `null` → cadena | `null` (Investigador) → `'--.-'`; si no, décimas restantes redondeadas hacia arriba: `(Math.ceil(Math.max(0, restanteMs) / 100) / 10).toFixed(1)` → `'3.0'`, `'2.9'`, …, `'0.1'`, `'0.0'`. `TypeError` si no es número finito ni `null`. Sin DOM. |

- main.js pinta `#caso-led-tiempo` **dentro del `alTick` que ya existe** (no crea otro `requestAnimationFrame`, `setInterval` ni temporizador) y solo escribe si el texto cambia (≤ 10 escrituras por segundo). Tras `PINTADA` y antes del primer tick: `textoLed(duración)` (`'3.0'` o `'1.0'`); con `tapada`: `'0.0'`; Investigador: `'--.-'`; en el veredicto el bloque de tiempo se oculta.
- **El temporizador no cambia**: duración, arranque tras decodificar y pintar (`esperarPintado`), agotado → sobre sellado, pestaña oculta sin efecto, `#temporizador` (`aria-hidden`, `data-nivel`, `--restante`) y `#temporizador-anuncio` (`aria-live`) como hoy. Con `data-nivel="critico"` el LED solo aclara su color (sin parpadeo).

## 22.7 Imágenes: `#pantalla-caso` (`boceto-imagenes.html`) [D-439, D-442]

### 22.7.1 Estructura nueva (perito-visual; orden del DOM = orden de lectura)

```
section#pantalla-caso.pantalla[data-fase][data-tapada]          (se conserva)
├─ p#caso-etiqueta.solo-lectores[tabindex=-1][data-foco]         (se conserva; sale del header; sigue dando nombre a #afirmacion)
└─ div#caso-cuerpo                                               (NUEVO: rejilla de la pantalla)
   ├─ header#caso-cabecera.panel-marco                           (se conserva el id: ahora es el panel «Caso de hoy»)
   │  ├─ div#caso-titulo                                         (se conserva)
   │  │  ├─ p#caso-numero (NUEVO): rellenar(juego.caso_hoy | juego.caso_anterior, {n}); verde #4fd17a, Oswald 14 px, .2em
   │  │  ├─ p#caso-tema-nombre[aria-hidden] (NUEVO): estado.tema[idioma]; Oswald 30 px (20 en móvil), crema
   │  │  ├─ p#caso-pregunta (NUEVO): dos span[data-reto-nombre] con juego.pregunta_{r}; Special Elite 15 px, #c3cad6 (oculta en móvil)
   │  │  ├─ p#caso-reto.solo-lectores (se conserva; el logo de la barra ya lo enseña)
   │  │  └─ p#caso-tema.solo-lectores (se conserva: «Caso del día: Papel»; lo lee el lector en vez de #caso-tema-nombre)
   │  └─ div#caso-puntuacion.solo-lectores (se conserva con #caso-modo y #caso-marcador; DP-230)
   ├─ div#caso-led.panel-led[aria-hidden="true"]                 (NUEVO)
   │  ├─ div.led-bloque: p.led-etiqueta (span[data-reto-nombre]: juego.led_prueba | juego.led_afirmacion) + p#caso-led-indice.led «2/5»
   │  ├─ div.led-bloque.led-tiempo (solo Images): p#caso-led-modo.led-etiqueta = rellenar(juego.led_tiempo, {modo}) + p#caso-led-tiempo.led
   │  └─ div.led-bloque.led-pestana (solo ¿Dato o Bulo?): p.led-etiqueta data-texto="juego.led_pestana" + p.led-vigilada data-texto="juego.led_vigilada"
   ├─ div#caso-escena                                             (se conserva; con display: contents en la rejilla)
   │  ├─ div#prueba-vitrina.mesa-luz                              (se conserva; solo Images)
   │  │  ├─ span.tornillo ×4 [aria-hidden]                        (NUEVO)
   │  │  ├─ div#prueba-caja > figure#prueba-marco, div#prueba-sobre (+ #prueba-sobre-texto), p#prueba-etiqueta, p#prueba-sello   (se conservan)
   │  │  ├─ div#temporizador > div#temporizador-cinta             (se conservan; tira fina bajo la foto, dentro de la mesa)
   │  │  └─ p#prueba-pie[aria-hidden] (NUEVO): rellenar(juego.mesa_luz, {i})
   │  ├─ div#teletipo (NUEVO; solo ¿Dato o Bulo?, 22.8)
   │  ├─ div#caso-tarjeta.panel-marco                             (se conserva: banda + veredicto + marca; ya no contiene #afirmacion)
   │  │  ├─ div#veredicto-banda … (se conserva entero)
   │  │  ├─ div#veredicto … (se conserva entero)
   │  │  └─ p#veredicto-marca (se conserva)
   │  └─ p#temporizador-anuncio.solo-lectores[aria-live]          (se conserva)
   └─ div.caso-mando.panel-marco                                  (NUEVO: casillas, votos y aviso)
      ├─ ol#caso-progreso[aria-hidden] > li[data-estado] ×5       (se conserva; contenido de 22.4.4)
      ├─ div#caso-botones                                         (se conserva entero: votos con kbd y Siguiente)
      └─ p#caso-aviso[hidden]                                     (se conserva; solo ¿Dato o Bulo?, D-443)
```

- `#caso-numero`: `juego.caso_anterior` si `estado.archivo`; si no, `juego.caso_hoy`. `{modo}` de `#caso-led-modo` = `portada.modo_investigador|modo_normal|modo_perro` del idioma («TIEMPO · EXTREMO»).
- **Mesa de luz** (`#prueba-vitrina`): `background: linear-gradient(#2b3039, #1a1d24); border: 4px solid #0b0f17; border-radius: 10px; padding: 18px; box-shadow: 0 8px 0 rgba(0,0,0,.5)` (relleno 10 px y borde 3 px en móvil); cuatro `span.tornillo` de 12 px `#b08a4a` a 8 px de cada esquina (ocultos con alto ≤ 420). `#prueba-caja` con fondo `#fff7e6`, relleno 10 px (6 en móvil) y `box-shadow: 0 0 40px rgba(255,240,200,.35)` (el brillo detrás); 4:5 y `object-fit: contain` como hoy (D-144). `#prueba-pie`: Special Elite 13 px `#c9cfd9`, mayúsculas por CSS, centrado (oculto en móvil y con alto ≤ 420).
- **Sobre sellado** (`#prueba-sobre`): sin cambios de lógica ni de texto; tapa `#prueba-caja` entera dentro del marco. `#prueba-sello` y `#prueba-etiqueta` siguen sobre las esquinas de la foto en el veredicto.
- `alt` de la imagen: `partida.alt_prueba` (sin cambios). Ningún elemento nuevo lleva `alt`, `title` ni `data-*` con la verdad.

### 22.7.2 Composición (regla nueva R25) [D-431]

**Dos columnas** (`(orientation: landscape), (min-width: 900px)`: 1280x720, 1920x1080, 640x360): `#caso-cuerpo` con `display: grid; grid-template-columns: minmax(0, 420px) minmax(0, 1fr); gap: 20px` (24 en ¿Dato o Bulo?) y el ancho de columna de 22.2.2.

| Fase | Áreas (`grid-template-areas`) | Notas |
|---|---|---|
| pregunta | `"cab escena" "led escena" "mando escena"` | filas `auto auto 1fr`; `.caso-mando` abajo (`align-self: end`); `#caso-tarjeta` oculto como hoy |
| veredicto | `"cab escena" "ficha escena" "mando escena"` | `#caso-led` oculto; `#caso-tarjeta` (área `ficha`) toma el alto libre; `.caso-mando` con casillas y **Siguiente**. Si la ficha no cabe: reserva R13 **dentro** de `#caso-tarjeta` (`overflow-y: auto`, `overscroll-behavior: contain`), nunca en la pantalla; el prompt largo sigue con `confesion.leer_entera` (2.3). |

`escena` = `#prueba-vitrina` (Images) o `#teletipo` (¿Dato o Bulo?). Alto de la foto: `min(530px, alto libre de la columna − relleno y pie de la mesa)`, ancho = alto × 4/5; en 1920x1080 hasta 640 px de alto.

**Una columna** (vertical por debajo de 900 px de ancho: 360x640, 390x844, 768x1024): áreas `"cab led" "escena escena" "mando mando"` (pregunta) y `"cab led" "escena escena" "ficha ficha" "mando mando"` (veredicto), columnas `1fr auto`. Como el boceto móvil: panel del caso a la izquierda («CASO N.º 42», tema) y LED compacto a la derecha («2/5  2.4»; en ¿Dato o Bulo?, solo «2/5») en la misma fila. La escena toma el alto libre (`min-height: 0`); `.caso-mando` abajo con 22 px de margen (12 con alto ≤ 700).

**Bajo** (`max-height: 420px`, 640x360): dos columnas; barra de 44 px con 4 px de relleno; panel del caso en una línea (sin pregunta), LED de 26 px, casillas de 32 px sin etiqueta, votos de 48 px, mesa de luz sin tornillos ni pie y relleno de 6 px. La foto toma todo el alto libre de la columna derecha (≈ 280 px en 640x360).

**Orden de compresión** si algo no cabe (sin bajar nunca de los mínimos): 1) pie de la mesa y `#caso-pregunta` fuera; 2) tornillos fuera y relleno de la mesa a 6 px; 3) etiquetas de las casillas fuera (32 px); 4) votos a 48 px; 5) la foto se reduce (nunca por debajo del 40 % del alto de la ventana en una columna); 6) R13. Mínimos: ≥ 11 px en etiquetas decorativas y los de R1–R20 en lo demás; botones ≥ 44 px.

Tamaños garantizados: **360x640, 390x844, 640x360, 1280x720 y 1920x1080** (y 768x1024 como hasta ahora), en inglés y en español (R20), con temas largos, en los tres modos, con el sobre sellado y en el veredicto con el prompt más largo del calendario.

## 22.8 ¿Dato o Bulo?: el teletipo (`boceto-dato-bulo.html`) [D-441]

```
div#teletipo (en #caso-escena; hidden en Images: main.js lo muestra con 'afirmaciones', como hoy #afirmacion)
├─ article#afirmacion[aria-labelledby="caso-etiqueta"]          (se conserva; ahora es el papel del teletipo)
│  ├─ p#afirmacion-titulo[aria-hidden]  (se conserva; oculto por CSS con el alcance T1)
│  ├─ p#afirmacion-cabecera[aria-hidden] (NUEVO): rellenar(juego.teletipo, {i})        «— TELETIPO · AFIRMACIÓN 2/5 —»
│  ├─ p#afirmacion-texto                (se conserva): la afirmación actual (o afirmaciones.no_disponible)
│  ├─ p#afirmacion-pregunta[aria-hidden] (NUEVO) data-texto="juego.teletipo_pregunta"  «¿DATO O BULO?» + cursor ▮ por CSS
│  ├─ p#afirmacion-sello[aria-hidden]   (NUEVO): vacío en pregunta; en veredicto, el texto de #veredicto-sello
│  └─ p#afirmacion-marca[aria-hidden]   (se conserva): «identifAI-it · ¿Dato o Bulo?» / «identifAI-it · Fact or Fake?»
└─ div.teletipo-maquina[aria-hidden]    (NUEVO, decorativa)
   ├─ span.teletipo-rodillo
   ├─ span.teletipo-teclas > span.teletipo-tecla ×20
   └─ p.teletipo-agencia data-texto="juego.teletipo_agencia"
```

- **Solo la afirmación actual está en el DOM** (`CLAUDE.md`): el teletipo no lleva anteriores ni siguientes ni «tira» con otras afirmaciones; `#afirmacion-cabecera` solo dice la posición. La máquina es decoración igual en todas las pruebas.
- **Papel** (86 % del ancho de la columna, centrado sobre la máquina): `background-color: #f3ecd9; background-image: repeating-linear-gradient(#f3ecd9 0 26px, #ebe2cb 26px 27px); border-inline: 2px dashed #b9ad92; box-shadow: 0 0 30px rgba(243,236,217,.18)`; relleno 22 x 26 x 40 (14 x 18 x 32 en móvil). Cabecera Special Elite 16 px `#625a49` (12 en móvil); afirmación Special Elite 22 px, interlineado 1.45, `#1b1b1b` (18 en móvil; mínimo 15 en el veredicto y con alto ≤ 420); pregunta 16 px `#9b1c1c` (12 en móvil); marca Special Elite 13 px `#625a49` (≥ 4.5:1 sobre el papel), al pie.
- **Cursor ▮**: `::after` de `#afirmacion-pregunta`, parpadeo de 1 s en pasos; con `prefers-reduced-motion`, fijo.
- **Máquina** (`.teletipo-maquina`): `background: linear-gradient(#4a5546, #2f3830); border: 4px solid #0b0f17; border-radius: 14px 14px 6px 6px; box-shadow: 0 8px 0 rgba(0,0,0,.5)`; alto 148 px (109 en móvil; 64 con alto ≤ 700 en una columna, con una sola fila de 10 teclas y sin agencia; **oculta** en el veredicto de una columna y con alto ≤ 420); rodillo de 10 px `#1a1d1a` al 80 % del ancho; 20 teclas redondas en rejilla de 10 (`#d9cdb4`, borde 2 px `#1a1d1a`, `aspect-ratio: 1`); agencia Oswald 600 12 px `#c9cfd9`, `letter-spacing: .3em`.
- **Bloqueo de copia** (D-102): igual que hoy en `#afirmacion` (CSS `user-select: none` y los oyentes `copy`, `cut`, `contextmenu`, `dragstart`, `selectstart`); se amplía a `#teletipo` entero.
- **Veredicto**: el papel conserva la afirmación (más pequeña) y `#afirmacion-sello` estampa DATO/BULO (FACT/FAKE) girado −8° en el color del sello de hoy; `#caso-tarjeta` (banda, aclaración y detalles) va en el área `ficha` (izquierda con dos columnas; debajo del papel con una). Al salir del veredicto main.js vacía `#afirmacion-sello` junto con `#prueba-sello` y `#veredicto` (2.3).
- **LED** (`#caso-led`): «AFIRMACIÓN 2/5» en azul (`--led-afirmaciones`) y «PESTAÑA · ● VIGILADA» (verde `#4fd17a`, Oswald 20 px; el ● por CSS). Es decoración fija: no cambia con la visibilidad de la pestaña. La regla de los 3 s (`VOLVIO`, `OCULTA_MAX_MS`) no cambia.
- **Aviso** `#caso-aviso` (texto exacto de `afirmaciones.aviso_oculta`, sin cambios) bajo los botones en `.caso-mando`, Special Elite 13 px `#a7b0bf`, en todas las preguntas (D-443); oculto en el veredicto y con alto ≤ 420 (allí bastan el aviso de las instrucciones y el anuncio de la prueba 1).
- Composición: la de 22.7.2 con `escena` = `#teletipo`. En una columna, orden de compresión: 1) agencia y segunda fila de teclas fuera (máquina de 64 px); 2) máquina fuera; 3) cabecera del papel fuera; 4) afirmación a 16 px (nunca menos de 15); 5) R13 dentro de `#caso-tarjeta` en el veredicto.
- Se comprueba con afirmaciones de 140 caracteres, aclaraciones de 160 y 3 detalles de 80, en español (R20).

## 22.9 Las demás pantallas de los dos juegos [D-444]

Todas con el fondo de su juego, la barra y el sistema de 22.4, con el alcance T1. Ids, `data-*` y textos sin cambios salvo lo dicho.

- **Instrucciones** (R19 sigue en composición, cortes y tamaños): `.instrucciones-cabecera` oculta (22.3.4); en 640x360 el título del reto puede bajar de 28 a 24 px para compensar la barra (nunca la letra de los pasos). `.carpeta` pasa de cartón a **marco de madera** (estilo de `.panel-marco` por CSS, sin cambiar el marcado); las `.pagina` conservan el papel (`img/ui/papel.svg`) y Special Elite. `p.carpeta-pestana` pasa a etiqueta Oswald 600 del color del juego. **Modos** (Images): las tres `.modo` pasan a tarjetas con cuerpo (borde 3 px `#0b0f17`, sombra inferior, fondo crema; la elegida con fondo del color del juego, ✓ CSS en lugar del aspa y borde de 4 px); siguen siendo `input[type=radio]` con el mismo comportamiento y foco. **Aviso** (¿Dato o Bulo?): `#instrucciones-aviso-caja` como pastilla ámbar sobre oscuro; la ficha de ejemplo pasa a **papel de teletipo** (colores de 22.8, sin máquina). «Open the case»: botón con cuerpo del color del juego, a todo el ancho, ≥ 52 px (44 en 640x360). `#instrucciones-casos-boton` con el estilo crema de la barra.
- **Cargando** (solo Images): `.centrado` en un `.panel-marco` con la lupa y el texto en Special Elite crema.
- **Cuenta atrás** (solo Images): `#cuenta-atras-numero` en un `.panel-led` grande (Share Tech Mono, `--led-imagenes`, `clamp(96px, 30dvh, 200px)`), con `aria-live="assertive"` como hoy; el aviso encima en Special Elite. Sin escalado con `prefers-reduced-motion`.
- **Caso**: 22.7 y 22.8.
- **Resultado**: `.cinta-peligro` oculta (la sustituye la barra). `#resultado-franja` = panel de madera con `#resultado-aciertos` (Oswald 600 crema), `#resultado-reto` (etiqueta verde como `#caso-numero`), `#resultado-mensaje` (Special Elite) y `#resultado-sello` como hoy. `#resultado-tablon` = panel de madera; las `button.miniatura` conservan marcado, `data-estado` y `data-verdad` (D-145), con borde 3 px `#0b0f17` y sombra inferior. `#resultado-pie`: las `.cifra` como mini-LED (`.cifra-valor` en Share Tech Mono con `--led`; la cuenta atrás en ámbar `#f2a93b`); `#resultado-posicion` sin cambios de texto; `.acciones` con botones con cuerpo (Compartir: color del juego; Volver: crema; Jugar un caso anterior: ámbar). `#anuncio-resultado` sin cambios (no ocupa espacio). Compresión con la barra: 1) `#resultado-nota` fuera con alto ≤ 700; 2) miniaturas al tamaño mínimo que ya fija su composición actual (2.6); 3) mensaje en dos líneas; 4) R13.
- **Ya jugado**: `.tarjeta` = panel de madera; `#ya-jugado-cuadros` con el estilo de las casillas (su contenido no cambia); `#ya-jugado-cuenta-atras` en mini-LED ámbar; `.acciones` con botones con cuerpo.
- **Error** (`data-reto` `imagenes` o `afirmaciones`): `.centrado` en un panel de madera, «Reintentar» con cuerpo del color del juego. **Sin casos**: sin cambios (no tiene reto).
- **`dialog#ficha`** y **`dialog#casos`**: con el alcance T1, panel de madera y botones con cuerpo; contenido, comportamiento y R22 sin cambios.
- **Caja y mensaje** en estas pantallas comunes: sin cambios (22.1, criterio 707).

## 22.10 Anti-trampas y reglas que se mantienen

- **Nombres nuevos** (todos neutros): ids `barra-juego`, `barra-menu`, `barra-logo`, `barra-archivo`, `barra-ayuda`, `barra-bloqueado`, `menu-juego`, `menu-juego-titulo`, `menu-juego-cerrar`, `menu-juego-archivo`, `caso-cuerpo`, `caso-numero`, `caso-tema-nombre`, `caso-pregunta`, `caso-led`, `caso-led-indice`, `caso-led-modo`, `caso-led-tiempo`, `prueba-pie`, `teletipo`, `afirmacion-cabecera`, `afirmacion-pregunta`, `afirmacion-sello`; clases `barra-*`, `boton-barra*`, `selector-barra`, `menu-*`, `panel-marco`, `panel-led`, `led*`, `casilla-*`, `caso-mando`, `mesa-luz`, `tornillo`, `teletipo-*`, `boton-cuerpo`; atributos `data-bloqueada`, `data-reto-destino`, `data-resalto`; acciones `abrir-menu`, `cerrar-menu`, `menu-reto`, `ver-instrucciones`; archivos `img/ui/fondos/fondo-{imagenes,afirmaciones,caja,mensaje}.svg`. Ninguno contiene `real`, `ia`, `ai`, `fake`, `dato`, `bulo`, `falso/a`, `verdadero/a` ni `invent`, `falsific`, `forger`, `made-up` (criterio 702). REAL/IA y DATO/BULO solo como texto visible.
- **La verdad** sigue solo en `#veredicto[data-verdad]` y en las miniaturas del resultado, tras responder. `#prueba-sello` y `#afirmacion-sello` solo tienen texto en el veredicto y se vacían al salir. Las casillas solo reflejan el resultado del jugador (`data-estado`, como hoy). El LED no dice nada que no esté ya en pantalla.
- **Solo la afirmación actual** en el DOM; el teletipo no añade ninguna.
- **Ningún anuncio** en el juego (los huecos siguen como en 20.3.6 y 10.5.2; barra y menú sin huecos).
- **Sin scroll** en las pantallas de juego: 360x640, 390x844, 640x360, 1280x720 y 1920x1080 (y 768x1024).
- **Accesibilidad**: contraste AA (texto ≥ 4.5:1, texto grande ≥ 3:1, foco e iconos ≥ 3:1), botones ≥ 44 px, foco visible, `alt` sin cambios, decoración con `aria-hidden`, `aria-live` del temporizador y del sobre sin cambios, `prefers-reduced-motion` (sin parpadeo, sin `:active` animado, sin escalados).
- **Lo que no cambia** [D-446]: la PNG de compartir (`compartir.js` no se toca), el texto compartido, la portada (capturas idénticas, criterio 708), las páginas de contenido y del archivo (`css/paginas.css` no se toca; `npm run paginas` solo cambia `en/index.html` y `es/index.html`, y `npm run creditos` las dos páginas de créditos por Share Tech Mono).

## 22.11 Textos (cronista) [D-437]

Grupo **nuevo** `juego` en `TEXTOS.en` y `TEXTOS.es` (mayúsculas por CSS donde la pantalla las use; inglés americano y español de España):

| Clave | `en` | `es` | Límite (rellenado) |
|---|---|---|---|
| `juego.menu` | Menu | Menú | 12 |
| `juego.menu_cerrar` | Close menu | Cerrar el menú | 24 |
| `juego.menu_portada` | Home: all games | Portada: todos los juegos | 30 |
| `juego.menu_juegos` | Games | Juegos | 16 |
| `juego.menu_paginas` | About identifAI-it | Sobre identifAI-it | 24 |
| `juego.logo_aria` | {reto}: back to home | {reto}: volver a la portada | 50 |
| `juego.bloqueado` | Available when you finish the case | Disponible al terminar el caso | 40 |
| `juego.caso_hoy` | Today's case · No. {n} | Caso de hoy · N.º {n} | 26 |
| `juego.caso_anterior` | Past case · No. {n} | Caso anterior · N.º {n} | 26 |
| `juego.pregunta_imagenes` | Real photo or AI-generated? | ¿Fotografía real o generada con IA? | 40 |
| `juego.pregunta_afirmaciones` | Real fact or fake news? | ¿Dato real o bulo? | 40 |
| `juego.led_prueba` | Evidence | Prueba | 12 |
| `juego.led_afirmacion` | Claim | Afirmación | 12 |
| `juego.led_tiempo` | Time · {modo} | Tiempo · {modo} | 22 |
| `juego.led_pestana` | Tab | Pestaña | 10 |
| `juego.led_vigilada` | Watched | Vigilada | 12 |
| `juego.casilla_imagenes` | Evidence {i} | Prueba {i} | 11 |
| `juego.casilla_corta_imagenes` | Ev. {i} | Pr. {i} | 6 |
| `juego.casilla_afirmaciones` | Claim {i} | Afirm. {i} | 11 |
| `juego.casilla_corta_afirmaciones` | Cl. {i} | Af. {i} | 6 |
| `juego.mesa_luz` | Light table · Evidence No. {i} | Mesa de luz · Prueba n.º {i} | 34 |
| `juego.teletipo` | — Teletype · Claim {i}/5 — | — Teletipo · Afirmación {i}/5 — | 36 |
| `juego.teletipo_pregunta` | Fact or fake? | ¿Dato o bulo? | 16 |
| `juego.teletipo_agencia` | identifAI-it newswire | Agencia · identifAI-it | 26 |

- Los `es` de `caso_hoy`, `pregunta_*`, `led_*`, `casilla_*`, `mesa_luz` y `teletipo*` son los del boceto (exactos salvo mayúsculas, que pone CSS); los `en` son propuesta por defecto (el usuario los revisa; el cronista puede mejorarlos sin pasar los límites).
- **Se reutilizan** (sin cambios): `portada.reto_{r}` (logo y menú), `portada.casos_tarjeta` (ARCHIVO), `portada.casos_tarjeta_aria`, `portada.idioma`, `portada.modo_investigador|modo_normal|modo_perro` (LED), `pie.como_jugar` (CÓMO JUGAR y menú), `pie.sobre`, `pie.metodo`, `pie.corto_archivo`, `pie.corto_creditos`, `pie.corto_privacidad`, y todos los de `partida`, `afirmaciones` (incluidas `marca` y `aviso_oculta`), `revelacion`, `confesion`, `final`, `resultado`, `ya_jugado`, `casos`, `cargando` y `cuenta_atras`.
- **Ninguna se retira** (`instrucciones.volver` sigue para caja y mensaje; `partida.caso_del_dia` y `caso_archivo` siguen en `#caso-tema`).
- `herramientas/contenido/`: sin cambios.

## 22.12 Criterios de aceptación (8.60)

### Archivos, generador y validar (node --test)

670. `tests/fondos.test.mjs`: existen los cuatro `img/ui/fondos/fondo-{imagenes,afirmaciones,caja,mensaje}.svg`, cada uno ≤ 10.240 bytes y los cuatro ≤ 32.768; empiezan por `<svg` con `viewBox="0 0 1280 800"` y `preserveAspectRatio="xMidYMid slice"`; no contienen `<script`, `<style`, `<text`, `<image`, `<foreignObject`, `<metadata`, `c2pa`, `href="http`, `style=` ni comentarios; ningún archivo publicado de `img/` lleva `dato` ni `bulo` en su ruta.
671. Captura de cada fondo optimizado frente al original a 1280x800 (Chromium): diferencia media por píxel ≤ 2 % (en `capturas/rediseno/fondos/`).
672. `generarJuego` (en y es): una sola `header#barra-juego` hija de `#app`, antes de `#pantalla-portada`, con `#barra-menu`, `#barra-logo` (dos `span[data-reto-nombre]`), un `.selector-barra` con dos `[data-accion="idioma"]` (`aria-pressed` según el idioma de la página), `#barra-archivo[data-accion="abrir-casos"]`, `#barra-ayuda[data-accion="ver-instrucciones"]` y `#barra-bloqueado[hidden]`; un `dialog#menu-juego` con un `volver-portada`, cuatro `menu-reto` en orden `imagenes, afirmaciones, caja, mensaje`, `#menu-juego-archivo` y seis `a[data-enlace]` (`como_jugar, sobre, metodo, archivo, creditos, privacidad`) con `href` existentes desde la carpeta del idioma; ninguna dirección de guía ni enlace externo en la barra ni en el menú (`comprobarSitio` sin errores).
673. `#pantalla-caso` (en y es) contiene todos los ids que se conservan en 22.7.1 y 22.8 y los nuevos; `#afirmacion` está dentro de `#teletipo` y `#caso-botones` dentro de `.caso-mando`; `#caso-progreso` con 5 `li[data-estado="pendiente"]` y `aria-hidden="true"`; `#caso-led` y `.teletipo-maquina` con `aria-hidden="true"`.
674. `css/base.css` declara el `@font-face` de Share Tech Mono con `../fonts/share-tech-mono-400.woff2`; `TIPOGRAFIAS` incluye Share Tech Mono con `fonts/OFL-share-tech-mono.txt`; las páginas de créditos lo listan con su enlace a la licencia (`tests/creditos.test.mjs` ampliado); `npm run validar -- --estricto` sin errores.
675. En las reglas nuevas de `css/` (bloque marcado con el comentario `/* 22 */`), ninguna usa con Oswald un `font-weight` distinto de 600 ni distinto de 400 con Special Elite o Share Tech Mono; todos sus selectores de pantallas compartidas (`instrucciones`, `cargando`, `resultado`, `ya-jugado`, `error`, `#ficha`, `#casos`) empiezan por el alcance T1.

### juego.js, temporizador.js y textos.js (node --test)

676. `VER_INSTRUCCIONES` desde `resultado` y `ya-jugado` → `instrucciones` del mismo `reto` con el caso copiado; `fase`, `texto`, `revelada`, `ficha` y `fecha` a `null`; `indice: 0`, `resultados: '-----'`; **los mismos** `retos`, `archivo` e `idioma`. Desde cualquier otra pantalla (también `caso`, `cargando`, `cuenta-atras`, `portada` e `instrucciones`) → el mismo objeto. Tras él, `EMPEZAR` con el intento gastado → `ya-jugado`.
677. `textoLed`: `null` → `'--.-'`; `3000` → `'3.0'`; `2901` → `'3.0'`; `2900` → `'2.9'`; `1000` → `'1.0'`; `999` → `'1.0'`; `1` → `'0.1'`; `0` → `'0.0'`; `-5` → `'0.0'`; `NaN`, `'3'`, `undefined`, `Infinity` → `TypeError`.
678. `TEXTOS.en` y `TEXTOS.es` tienen el grupo `juego` con exactamente las claves de 22.11, los mismos marcadores y los valores de la tabla; límites medidos rellenados (`{n}` = 999, `{i}` = 5, `{modo}` y `{reto}` = los nombres más largos de cada idioma); ningún valor `en` contiene «analysing».

### Navegador (Playwright con `npx`, Chromium y WebKit, en y es)

Matriz: **5 tamaños** (360x640, 390x844, 640x360, 1280x720, 1920x1080) × **2 motores** × **2 idiomas** sobre estas **pantallas**: instrucciones de Imágenes (con cada modo elegido) e instrucciones de ¿Dato o Bulo?; cuenta atrás; partida de Imágenes en Investigador, Normal y Extremo (pregunta, sobre sellado, veredicto de una real y de una de IA con el prompt más largo); partida de ¿Dato o Bulo? (pregunta 1 con aviso, pregunta 3, veredicto con 3 detalles, veredicto por ausencia); resultado; ya jugado; menú abierto; `dialog#casos` desde ARCHIVO. Capturas en `capturas/rediseno/{motor}-{idioma}-{ancho}x{alto}-{pantalla}.png` (no se publican). Estado preparado con el almacén y `?fecha=` en local, como las pruebas de 20.

679. En toda la matriz: `document.scrollingElement.scrollHeight ≤ innerHeight`, `scrollWidth ≤ innerWidth`, ninguna `.pantalla` visible con `scrollHeight > clientHeight` (salvo la reserva interna de `#caso-tarjeta` en el veredicto con el prompt más largo, que solo desliza por dentro) y ningún texto recortado ni solapado (cajas de texto dentro de su contenedor; sin solapes entre `#caso-cabecera`, `#caso-led`, la escena, `#caso-tarjeta` y `.caso-mando`).
680. Fondo: con `data-reto="imagenes"` en las pantallas de 22.2.2, el `background-image` calculado de `#app` contiene `img/ui/fondos/fondo-imagenes.svg` (afirmaciones: `fondo-afirmaciones.svg`) con `background-size: cover`, y la petición da 200 desde `/en/` y `/es/`; en `portada` y `sin-casos` no hay fondo de escenario; `fondo-caja.svg` y `fondo-mensaje.svg` no se piden en la tanda 1; ninguna petición a un origen nuevo.
681. Columna: en 1280x720 y 1920x1080, `#barra-juego` y la sección visible miden 900 px (Imágenes) o 940 px (¿Dato o Bulo?) y están centradas (± 1 px); en 360x640 y 390x844 ocupan el ancho menos 24 px.
682. Barra visible en `instrucciones`, `cargando`, `cuenta-atras`, `caso`, `resultado` y `ya-jugado` de los dos retos; oculta en `portada`, `sin-casos`, `error` y en cualquier pantalla con `data-reto` `caja` o `mensaje`. Con el corte móvil se ven ☰, logo, idioma y «?» y no ARCHIVO; en ordenador, los cinco. Solo se ve el botón del idioma **no** activo.
683. **Partida bloqueada**: en `cargando`, `cuenta-atras` y `caso` (pregunta y veredicto) los seis botones de la barra tienen `aria-disabled="true"`; pulsarlos con ratón, Enter o Espacio no cambia `data-pantalla`, no abre ningún diálogo, no cambia idioma ni URL y no despacha nada; las teclas del juego siguen funcionando; su descripción accesible es `juego.bloqueado`.
684. **Sin ventaja ni intento gastado**: abrir el menú, ARCHIVO y CÓMO JUGAR y cambiar de idioma en `instrucciones` no guarda ninguna partida (`identifaiit.v3` sin entrada nueva de hoy); con el LED activo, en Extremo el caso sigue terminando entre 1000 y 1050 ms después de pintarse la imagen y en Normal entre 3000 y 3050 ms (criterios de 8 sin cambios); ocultar la pestaña de ¿Dato o Bulo? 2 s no penaliza y 4 s es fallo, igual que hoy.
685. **Instrucciones**: el logo vuelve a la portada (foco en el `h1`); EN/ES cambia el idioma sin recargar (como 633); ARCHIVO abre `dialog#casos` del reto, con `aria-expanded="true"` en `#barra-archivo`, alineado a él (R22) y con el foco de vuelta al cerrar; CÓMO JUGAR lleva el foco a `#instrucciones-titulo`; `#instrucciones-casos-boton` sigue visible y funciona; `.instrucciones-cabecera` no se ve con estos dos retos y sí con caja y mensaje.
686. **Resultado y ya jugado**: CÓMO JUGAR abre `instrucciones` del mismo reto y caso, y allí «Open the case» lleva a `ya-jugado`; ARCHIVO abre la lista; el logo y «Volver» llevan a la portada; EN/ES desactivado; desde un caso anterior, «Volver» lleva a la portada de hoy.
687. **Menú**: modal con el foco dentro; Esc y clic fuera lo cierran y el foco vuelve a `#barra-menu`; `aria-expanded` cambia; el juego activo tiene `aria-current="true"`; «¿Dato o Bulo?» desde el resultado de Imágenes abre sus instrucciones (o `ya-jugado` si ya se jugó; con la caja a medias, la reanuda); desde un caso anterior pasa por la carga y abre el reto pedido de hoy; los seis enlaces llevan a páginas del idioma activo (HTTP 200); en móvil `#menu-juego-archivo` abre la lista. Sin guías ni enlaces externos.
688. **LED de Imágenes**: «PRUEBA i/5» con i = prueba actual; Normal empieza en «3.0» y Extremo en «1.0», bajan sin subir nunca y quedan en «0.0» con el sobre; Investigador «--.-»; `#caso-led-modo` = «TIEMPO · NORMAL» / «TIME · NORMAL» (y los otros dos modos); el LED no está en el árbol de accesibilidad y `#temporizador-anuncio` anuncia lo de hoy.
689. **Mesa de luz**: `img.prueba-img` está en `#prueba-caja` dentro de `#prueba-vitrina`, conserva 4:5 sin recorte (`object-fit: contain`) y su `alt` es `partida.alt_prueba`; el sobre tapa toda la foto; `#prueba-pie` = «MESA DE LUZ · PRUEBA N.º i» en ordenador.
690. **Casillas**: tras responder la 1 bien y la 2 mal, `li[1]` acierto ✓, `li[2]` fallo ✗, `li[3]` actual …, `li[4]` y `li[5]` pendiente ·, con «Prueba 1…5» / «Afirm. 1…5» (cortas por debajo de 400 px); ningún `li` tiene más atributos que `data-estado`.
691. **Teletipo**: durante una pregunta, el DOM entero contiene una sola afirmación descifrada (la actual, en `#afirmacion-texto`); `#afirmacion-cabecera` = «— TELETIPO · AFIRMACIÓN i/5 —»; `#afirmacion-marca` = «identifAI-it · ¿Dato o Bulo?» / «identifAI-it · Fact or Fake?» en todas las pruebas; seleccionar o copiar no copia nada; con `prefers-reduced-motion: reduce` el cursor no parpadea.
692. **Veredicto de ¿Dato o Bulo?**: `#afirmacion-sello` = texto de `#veredicto-sello`; al pasar a la siguiente pregunta, `#afirmacion-sello`, `#prueba-sello` y `#veredicto` quedan vacíos y sin `data-verdad`.
693. **Aviso**: `#caso-aviso` visible en las cinco preguntas de ¿Dato o Bulo? (salvo con alto ≤ 420) y nunca en Imágenes; se anuncia una sola vez (tras pintar la prueba 1).
694. **Panel del caso**: `#caso-numero` = «CASO DE HOY · N.º n» (hoy) o «CASO ANTERIOR · N.º n» (`?reto=…&caso=…`); `#caso-tema-nombre` = el tema en el idioma; `#caso-pregunta` según el reto (oculto en móvil).
695. **Resultado y ya jugado** de los dos retos con fondo, barra, paneles y botones con cuerpo, sin scroll en toda la matriz, con el porcentaje de jugadores y el aviso de caso nuevo a medianoche como hoy.
696. **Instrucciones**: R19 en toda la matriz con la barra (no se desplaza ni la pantalla ni la carpeta; «Open the case» entero).
697. **Cuenta atrás** y **cargando** de Imágenes con su panel; el número sigue en `aria-live="assertive"`.
698. **Diálogos**: `dialog#ficha` desde el resultado de los dos retos y `dialog#casos` con el estilo nuevo; contenido y foco como hoy (criterios de 12 y 16).
699. **Error** de precarga (imágenes bloqueadas) con fondo de Imágenes y «Reintentar» funcionando.
700. **Tipografías**: los LED se pintan con Share Tech Mono (`document.fonts.check('54px "Share Tech Mono"')` verdadero tras cargar), los títulos con Oswald 600 y el teletipo con Special Elite; ninguna petición de fuentes a otros orígenes ni de pesos inexistentes.
701. **Botones**: todo interactivo visible de estas pantallas mide ≥ 44 x 44 px; los votos ≥ 48 px de alto en 640x360.
702. **Nombres**: `contienePalabraProhibida` y `palabraDeMensaje` son falsos para todos los ids, clases, `data-*`, valores de `data-accion` y rutas de 22.10; ningún `alt` nuevo.
703. **Nada secreto**: antes de responder, ni el DOM ni sus atributos ni el texto de la barra, el LED, las casillas o el teletipo contienen la verdad, el prompt, la aclaración ni otras afirmaciones (comprobación del árbol entero contra los valores descifrados).
704. **Contraste** medido sobre el fondo real calculado: textos de panel, LED, etiquetas, casillas, teletipo y botones ≥ 4.5:1 (≥ 3:1 en texto ≥ 24 px o ≥ 18,66 px en negrita: votos y logo); el logo ≥ 4.5:1 frente al píxel más claro del fondo detrás de su caja en los cinco tamaños.
705. **Foco**: recorriendo cada pantalla con Tab, cada elemento enfocable muestra un indicador ≥ 3:1 que no tapan el filete ni la sombra; los botones desactivados de la barra siguen recibiendo el foco y su texto conserva ≥ 4.5:1.
706. `prefers-reduced-motion: reduce`: ningún elemento de estas pantallas tiene `animation` ni `transition` con duración > 0.
707. **Caja y mensaje intactos**: capturas de `instrucciones`, `cargando` (mensaje), `caja`, `mensaje`, `resultado`, `ya-jugado` y `dialog#ficha` de La caja fuerte y Mensaje interceptado, en 390x844 y 1280x720, en es, iguales a las de la rama antes del cambio (≤ 0,1 % de píxeles distintos); `tests/navegador-mensaje.test.mjs` y las pruebas de la caja pasan sin cambios.
708. **Portada intacta**: capturas de la portada (cinco tamaños, es y en) iguales antes y después (≤ 0,1 %); los criterios 627–638 siguen pasando.
709. **PNG intacta**: los PNG de compartir de Imágenes y ¿Dato o Bulo? con el mismo estado de partida son idénticos byte a byte antes y después; el texto compartido no cambia.
710. **Páginas intactas**: tras `npm run paginas` y `npm run creditos`, `git status` solo muestra cambios en `en/index.html`, `es/index.html` y las dos páginas de créditos.

### Comandos

`npm test`, `npm run paginas`, `npm run creditos`, `npm run validar -- --estricto` y la prueba con `npx serve` (móvil y ordenador) antes de dar por buena cada tarea que toque lo publicado.

### Tests existentes que hay que revisar

- `tests/textos.test.mjs`: listas de claves por grupo (añadir `juego`; ningún otro grupo cambia) y límites.
- `tests/creditos.test.mjs` (líneas 24–34): `TIPOGRAFIAS` con Share Tech Mono y su línea en los créditos.
- `tests/juego.test.mjs`: `VER_INSTRUCCIONES` (676); el resto sin cambios.
- `tests/temporizador.test.mjs`: `textoLed` (677).
- `tests/paginas.test.mjs`: estructura de `generarJuego` (672, 673); el 332 (sin guías en el juego fuera de la portada) sigue igual y cubre la barra y el menú.
- `tests/direcciones.test.mjs` (133–155): ninguna regla nueva da `display` a `.anuncio` ni a `#portada-consentimiento`; `main.js` sigue sin `anuncio-*`.
- `tests/navegador-estadisticas.test.mjs` (207–218, 334–375, 441–448): usan `#pantalla-* [data-accion=…]`, `#caso-botones [data-voto]` y `#pantalla-caso [data-accion="siguiente"]`, que siguen siendo únicos dentro de su sección (la barra y el menú están fuera de las secciones); deben pasar sin cambios.
- `tests/navegador-mensaje.test.mjs`: sin cambios (707).
- Nuevos: `tests/fondos.test.mjs` (670) y `tests/navegador-rediseno.test.mjs` (679–709), que se salta sin Playwright como los demás de navegador.

## 22.13 Plan de tareas (9.28)

Una tarea = un commit en español, en la rama `feature/rediseno-juegos`, delegada de una en una y revisada antes de la siguiente. Antes de la 279 el usuario puede responder a DP-224 a DP-231 (si no, se sigue con la opción por defecto).

| # | Tarea | Agente | Depende de | Commit |
|---|---|---|---|---|
| 277 | Insertar en `docs/ESPECIFICACION.md` y `docs/DECISIONES.md` el texto de 22.16; mover `capturas/rediseno/referencia/` a `capturas/rediseno/referencia/` (DP-224) antes de cualquier commit; si el usuario quiere, la línea opcional de `CLAUDE.md` (22.14); notas de `.claude/` (22.14). | coordinador | — | `docs: rediseño de las pantallas de juego (3.12)` |
| 278 | `js/textos.js`: grupo `juego` (22.11) en los dos idiomas y tests 678. Enseñar al usuario los textos en inglés. | cronista | 277 | `docs: textos de la barra, el LED y el teletipo` |
| 279 | Fondos optimizados a `img/ui/fondos/` (22.2.1, con el renombrado); tokens en `css/variables.css` (22.4.1); `@font-face` de Share Tech Mono en `css/base.css`; sistema común en `css/componentes.css` (barra, menú, `.panel-marco`, `.panel-led`, casillas, `.boton-cuerpo`, fondos por `data-reto`, alcance T1); `header#barra-juego` y `dialog#menu-juego` en `herramientas/plantillas/juego.html`. Capturas de comprobación con estados estáticos en `capturas/rediseno/`. | perito-visual | 278 | `estilo: sistema común de las pantallas de juego y fondos de escenario` |
| 280 | `herramientas/creditos.mjs` (`TIPOGRAFIAS`), `tests/creditos.test.mjs`, `npm run creditos`. | archivero | 279 | `datos: créditos con Share Tech Mono` |
| 281 | `#pantalla-caso` de Imágenes: DOM de 22.7.1 en la plantilla (ids conservados) y CSS de 22.7 y R25 (mesa de luz, LED, panel del caso, casillas, votos, veredicto) en los cinco tamaños, con contenido estático de prueba. | perito-visual | 279 | `estilo: partida de Imágenes con mesa de luz y marcador LED` |
| 282 | ¿Dato o Bulo?: `#teletipo` (22.8) en la plantilla y su CSS; veredicto con sello en el papel. | perito-visual | 281 | `estilo: partida de ¿Dato o Bulo? con teletipo` |
| 283 | Instrucciones, cargando, cuenta atrás, resultado, ya jugado, error y los dos diálogos con el alcance T1 (22.9). | perito-visual | 282 | `estilo: instrucciones y resultado de Imágenes y ¿Dato o Bulo?` |
| 284 | `js/juego.js` (`VER_INSTRUCCIONES`, 676) y `js/temporizador.js` (`textoLed`, 677) con sus tests; `tests/fondos.test.mjs` (670). | agente-de-campo | 279 | `feat: evento VER_INSTRUCCIONES y formato del LED` |
| 285 | `js/main.js` (22.6.2): barra (bloqueo, logo, idioma, ARCHIVO, CÓMO JUGAR), menú (`menu-reto`, enlaces), casillas, panel del caso, LED en `alTick`, `#prueba-pie`, teletipo y `#afirmacion-sello`, aviso en todas las preguntas. `npm test` y prueba con `npx serve`. | agente-de-campo | 283, 284 | `feat: barra superior, menú y marcadores de la partida` |
| 286 | `npm run paginas` y commit de `en/index.html` y `es/index.html`; tests 672–675; `npm run validar -- --estricto`. | archivero | 285 | `datos: páginas del juego con el rediseño` |
| 287 | `tests/navegador-rediseno.test.mjs` (679–709) y matriz completa de capturas en `capturas/rediseno/`; repetir los tests de navegador existentes. Informe de cada fallo a su responsable. | agente-de-campo | 286 | `test: rediseño de las pantallas de juego en navegador` |
| 288 | Revisión de 22.10 (nombres, nada secreto, una sola afirmación, partida bloqueada), de 683–684 y 703–707, y de que caja, mensaje, portada, PNG y páginas no cambian. | asuntos-internos | 287 | — (no edita) |
| 289 | Usuario: probar con `npx serve` en móvil y ordenador; sin merge a `main` hasta su visto bueno. | usuario | 288 | — |

Orden: 277 → 278 → 279 → 280 → 281 → 282 → 283 → 284 → 285 → 286 → 287 → 288 → 289. Sin cambios de datos ni migración de almacenes.

## 22.14 Riesgos y cambios fuera de docs/

- **R110. Altura de la barra**: en 640x360 y 360x640 resta 52–60 px; por eso las compresiones de 22.7.2, 22.8 y 22.9. Si aun así algo no cabe, se acorta el texto (cronista), nunca se baja de los mínimos.
- **R111. `display: contents`** en `#caso-escena`: no tiene rol ni nombre, así que no se pierde semántica; nunca se usa en elementos con rol (`#veredicto-banda`, `#veredicto`).
- **R112. Menú con enlaces** fuera del juego en `resultado` y `ya-jugado`: salir no pierde nada; en la partida está bloqueado.
- **R113. Doble ARCHIVO** en instrucciones (barra y «Case No. N ▾»): los dos abren la misma lista; el desplegable lo exige `CLAUDE.md`.
- **R114. Repintado del LED** cada 100 ms: solo `textContent` de un elemento de ancho fijo (`tabular-nums`), sin reflujo de la pantalla; dentro del `alTick` existente.
- **R115. Fuente LED** aún sin cargar (`font-display: swap`): el primer instante sale en la monoespaciada del sistema. Aceptado.
- **R116. Bocetos** en `docs/`, que se publica: `boceto-dato-bulo.html` y `fondo-dato-bulo.svg` llevan palabras prohibidas en el nombre y los bocetos cargan Google Fonts y `support.js`. Por eso DP-224.
- **`CLAUDE.md`**: ningún cambio obligatorio. Opcional, en «Estructura», tras «img/ui/: SVG propios de la interfaz.»: **«img/ui/fondos/: fondos de escenario de cada juego (SVG ligeros, ≤ 10 KB).»**
- **`.claude/`** (antes de delegar): `agents/perito-visual.md` (alcance T1, sistema común, R25, fondos optimizados a mano, Oswald 600), `agents/agente-de-campo.md` (barra bloqueada en la partida, `VER_INSTRUCCIONES`, `textoLed` en `alTick`), `agents/cronista.md` (grupo `juego`), `agents/asuntos-internos.md` (22.10, 683, 703, 707).

## 22.15 Decisiones

D-429 a D-447 y DP-224 a DP-231 (2026-12-23); texto en 22.16.

## 22.16 Texto para insertar en `docs/ESPECIFICACION.md` y `docs/DECISIONES.md`

(El inspector no tenía herramienta de edición para insertar en esos dos archivos sin reescribirlos; como en 20.17, lo inserta el coordinador en la tarea 277.)

**`docs/ESPECIFICACION.md`**, al principio: la línea «> **Versión 3.11, del 2026-12-22** [D-411]. …» pasa a «> **Cambios de la 3.11, del 2026-12-22** [D-411]. …» y antes de ella se pone:

> **Versión 3.12, del 2026-12-23** [D-429]. Parte de la 3.11 y rediseña, a petición del usuario, **las pantallas de juego de Imágenes y ¿Dato o Bulo?** (tanda 1; caja y mensaje en la tanda 2) con el estilo de 301juegodiario.com: fondo de escenario por juego en `img/ui/fondos/` [D-430, D-445], columna central de 900/940 px sin scroll [D-431], **barra superior común** con menú ☰, logo, idioma, ARCHIVO y CÓMO JUGAR, desactivada durante la partida [D-432 a D-436], paneles de madera, LED en Share Tech Mono, casillas y botones con cuerpo [D-437, D-438], mesa de luz y teletipo [D-439 a D-443], evento `VER_INSTRUCCIONES` y `textoLed` [D-435, D-440]; reglas, datos, almacenes, PNG, portada y páginas sin cambios [D-444, D-446]; criterios 670–710 y tareas 277–289 [D-447]. Sin requisito en `CLAUDE.md`. Detalle en `docs/especificacion/22-rediseno-juegos.md`.

Y en la tabla del índice, tras la fila de `21-mensaje-v2.md`:

> | `docs/especificacion/22-rediseno-juegos.md` | **[3.12] 22.** Rediseño visual de las pantallas de juego, tanda 1 (Imágenes y ¿Dato o Bulo?): alcance y lo que queda para la tanda 2, fondos (`img/ui/fondos/`, optimización y peso), columna central, barra superior y menú (`#barra-juego`, `dialog#menu-juego`, bloqueo en la partida), sistema visual (tokens, marco, LED, casillas, botones), Share Tech Mono, `VER_INSTRUCCIONES` y `textoLed`, DOM nuevo de `#pantalla-caso` (mesa de luz, teletipo) con los ids que se conservan, composición R25, instrucciones/resultado/ya jugado con el alcance T1, anti-trampas, textos (grupo `juego`), criterios 670–710, tareas 277–289 y riesgos R110–R116. **Manda sobre 1.1, 2.3, 2.5 y 2.6 solo con `data-reto` `imagenes` y `afirmaciones`.** |

**`docs/DECISIONES.md`**, al final:

> ### 2026-12-23 · Versión 3.12: rediseño visual de las pantallas de juego, tanda 1 (pedido del usuario; sube versión)
>
> - D-429 · **Especificación 3.12** (`docs/especificacion/22-rediseno-juegos.md`). Sube versión: cambia lo que ve el jugador en todas las pantallas de juego de Imágenes y ¿Dato o Bulo? y añade el menú ☰. Cambio solo visual: sin cambios de reglas, datos, almacenes, rachas, textos de reglas, compartir ni PNG. Sin requisito en `CLAUDE.md`. Caja y mensaje, en una tanda 2.
> - D-430 · **Fondos** en `img/ui/fondos/fondo-{imagenes,afirmaciones,caja,mensaje}.svg` (`fondo-dato-bulo` se renombra), como `background-image` de `#app` por `data-reto` y pantalla, `cover` centrado, con color de reserva; los de caja y mensaje se mueven ya sin usarse. CSP sin cambios.
> - D-431 · **Columna central** de 900 px (Imágenes) y 940 px (¿Dato o Bulo?) para la barra y la pantalla; `#app` sigue a 100dvh y el fondo no añade alto. Composición R25: dos columnas en horizontal o desde 900 px, una columna en vertical, modo bajo con alto ≤ 420 y orden de compresión.
> - D-432 · **Barra superior común**: un solo `header#barra-juego` hijo de `#app`, fuera de las secciones, visible solo en las pantallas de juego de los retos con rediseño (alcance T1). En móvil, ☰, logo, idioma y «?»; ARCHIVO pasa al menú. El selector muestra solo el idioma no activo.
> - D-433 · **En la partida la barra se desactiva** (`aria-disabled` en `cargando`, `cuenta-atras` y `caso`): hoy no hay salida del caso y salir cierra la partida (D-79) o es fallo (3 s); así no da ventaja ni gasta el intento.
> - D-434 · **Menú ☰** (`dialog#menu-juego`, modal): portada, los cuatro juegos (con `VOLVER_PORTADA` + `ABRIR_RETO`, sin eventos nuevos), ARCHIVO en móvil y seis páginas (Cómo jugar, Sobre el juego, Cómo elegimos los casos, Archivo, Créditos, Privacidad); sin guías ni enlaces externos. Solo en instrucciones, resultado y ya jugado.
> - D-435 · **CÓMO JUGAR**: en instrucciones lleva el foco al briefing; en resultado y ya jugado, evento puro nuevo `VER_INSTRUCCIONES` (instrucciones del mismo reto y caso, sin gastar nada).
> - D-436 · **Logo = volver a la portada** (botón con `juego.logo_aria`) fuera de la partida; `.instrucciones-cabecera` se oculta en los dos retos (sigue en caja y mensaje); «Case No. N ▾» se queda.
> - D-437 · **Tipografías**: Share Tech Mono para los LED (`fonts/share-tech-mono-400.woff2`, subconjunto latin de 13 KB, y `fonts/OFL-share-tech-mono.txt`, ya en el repositorio; `@font-face` en `base.css`; créditos); Oswald solo 600 (los bocetos piden 500/700); Special Elite 400; `font-synthesis: none`. Textos nuevos en el grupo `juego` (24 claves).
> - D-438 · **Sistema visual común** en tokens de `css/variables.css`: panel con marco de madera (`#3a2716` + filete `#6b4a2b`), LED (brillo del color del juego, `aria-hidden`), casillas estilo dardos (marca por CSS según `data-estado`), botones con cuerpo (borde `#0b0f17`, sombra inferior; votos verde/rojo por `data-voto`; tecla en pastilla oscura para AA).
> - D-439 · **DOM nuevo de `#pantalla-caso`** con `#caso-cuerpo` en rejilla, panel del caso, `#caso-led`, `.caso-mando` y `#caso-escena` con `display: contents`; se conservan todos los ids que usan `js/` y `tests/` y se listan los nuevos (22.7.1).
> - D-440 · **LED del tiempo** con décimas (`textoLed`, puro, en `temporizador.js`), pintado dentro del `alTick` existente; el temporizador, su `aria-hidden` y su anuncio no cambian.
> - D-441 · **Teletipo** de ¿Dato o Bulo?: `#afirmacion` pasa a `#teletipo` como papel pautado en Special Elite que acaba en «¿DATO O BULO? ▮», con la máquina decorativa debajo; solo la afirmación actual en el DOM; marca conservada; sello en el papel en el veredicto (`#afirmacion-sello`).
> - D-442 · **Mesa de luz** de Imágenes: marco metálico con cuatro tornillos de latón, brillo detrás y pie «MESA DE LUZ · PRUEBA N.º i»; sobre sellado, 4:5 y `alt` sin cambios.
> - D-443 · **Aviso de ausencia** de ¿Dato o Bulo? visible bajo los botones en todas las preguntas (texto sin cambios), anunciado solo una vez.
> - D-444 · **Alcance T1**: los estilos de pantallas compartidas van bajo `#app:is([data-reto="imagenes"], [data-reto="afirmaciones"])`; caja y mensaje se ven igual que hoy (comprobado con capturas). Instrucciones, cargando, cuenta atrás, resultado, ya jugado, error y diálogos se visten con el mismo sistema.
> - D-445 · **Peso de los fondos**: ≤ 10 KB cada uno y ≤ 32 KB los cuatro, optimizados a mano (autocierre, trazos unidos, `<g>`, `<pattern>`/`<use>`, 1 decimal), sin texto, estilos, scripts ni metadatos; test `tests/fondos.test.mjs`.
> - D-446 · **No cambian** la PNG de compartir, el texto compartido, la portada ni las páginas de contenido y del archivo (`npm run paginas` solo cambia los dos `index.html` del juego; `npm run creditos`, los créditos).
> - D-447 · **Verificación**: matriz Playwright (Chromium y WebKit, en y es, 360x640, 390x844, 640x360, 1280x720 y 1920x1080) con capturas en `capturas/rediseno/`, criterios 670–710 y tareas 277–289.
>
> ### Decisiones pendientes nuevas (3.12)
>
> - DP-224 · Los bocetos y fondos originales salen de `capturas/rediseno/referencia/` a `capturas/rediseno/referencia/` (no se publican) antes del primer commit, porque `docs/` se publica y dos llevan `dato-bulo` en el nombre y cargan Google Fonts. Alternativa: versionarlos en `docs/` con nombres neutros y sin la carga de fuentes externas.
> - DP-225 · Durante la partida (y en cargando y cuenta atrás) los botones de la barra están desactivados. Alternativa: que pidan confirmación («Si sales, las pruebas que faltan cuentan como fallo») y lleven a la portada cerrando la partida como abandonada.
> - DP-226 · EN/ES de la barra solo funciona en instrucciones (como hoy, 1.1); en resultado y ya jugado se ve desactivado. Alternativa: permitir cambiar de idioma también allí (repintando el tablón ya contestado).
> - DP-227 · El LED del tiempo muestra décimas («2.4»). Alternativa: segundos enteros como el boceto («0:03»).
> - DP-228 · No se pone en la partida la línea «Racha: 6 días · …» del boceto de Imágenes (la racha está en el resultado). Alternativa: mostrar la racha bajo los botones.
> - DP-229 · El menú no enlaza a las guías de imágenes ni de bulos (anti-trampas, D-216 y D-407). Alternativa: ampliar la excepción de `CLAUDE.md` al menú.
> - DP-230 · El marcador «Aciertos: N» y el modo pasan a solo lectores (las casillas y el LED los enseñan). Alternativa: mostrar los aciertos en el LED.
> - DP-231 · El logo de la barra vuelve a la portada. Alternativa: logo sin acción y volver solo desde el menú y los botones «Volver».
