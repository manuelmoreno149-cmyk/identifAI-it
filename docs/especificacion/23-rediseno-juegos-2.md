# identifAI-it: especificación técnica, versión 3.13 · 23. Rediseño visual de las pantallas de juego (tanda 2: La caja fuerte y Mensaje interceptado)

Parte de la especificación **3.13** (índice en `docs/ESPECIFICACION.md`) [D-452]. Encargo del usuario del 2026-12-23, rama `feature/rediseno-juegos-2` (creada desde `main` con la tanda 1 ya fusionada; **sin merge a `main`** hasta el visto bueno del usuario). Extiende a los dos retos que faltan el sistema común de la sección 22: fondo de escenario, barra superior, paneles con marco de madera, LED, casillas y botones con cuerpo.

**Es un cambio visual.** No cambian reglas de ningún reto, datos, ofuscación, almacenes, rachas, textos de reglas, texto compartido, la imagen PNG, las animaciones de la caja (15.7.3.4) ni las de la barra de puntos (21.8). La lógica nueva se limita a la barra (un estado «parcial» en las dos partidas), al LED, a las casillas de puntos y a la zona de salto de la animación (23.7).

**Sube versión (3.12 → 3.13)** [D-452]: cambia lo que ve el jugador en todas las pantallas de juego de dos retos y les añade la barra y el menú. **Sin requisito en `CLAUDE.md`**: nada de esta sección contradice sus reglas (los textos que `CLAUDE.md` fija, «Pedir pista (−50 %)», «1 disponible», «Confirmar origen», los niveles de la barra y las frases de la caja, se conservan literalmente, 23.11).

**Referencia obligatoria** (fuera de git, en `capturas/rediseno/referencia/`, no se publican; DP-224): `boceto-caja.html` y `boceto-mensaje.html` (ordenador 1280x800 y móvil 390x844), `fondo-caja.svg` y `fondo-mensaje.svg`. Como esos archivos no se versionan, **23.12 copia las medidas imprescindibles**: si boceto y spec difieren, manda la spec. Los bocetos cargan Google Fonts y `support.js` y usan `style=`: nada de eso pasa al juego (CSP sin estilos en línea, fuentes alojadas). Oswald va siempre en 600 aunque el boceto pida 700 (22.5).

**Manda sobre** (solo con `data-reto` `caja` y `mensaje`): 15.7.3 (estructura, estilo y R23 de `#pantalla-caja`; las animaciones 15.7.3.4 **no** cambian), 15.7.4 (estilo del resultado y ya jugado de la caja; contenido igual), 18.6.3 (estructura y estilo de `#pantalla-mensaje`; lo que pinta main.js sigue salvo lo dicho), 18.6.4 (estilo), 18.6.6 y 21.8.4 (R24, en la disposición) y 22.1, 22.3.2, 22.3.4, 22.9 y los criterios 680, 682, 685 y 707 de la tanda 1 en lo que se refería a «caja y mensaje sin cambios». **No toca**: portada (20), Imágenes y ¿Dato o Bulo? (22; sus capturas no cambian, criterio 748), compartir y PNG (14, 15.8, 18.9, 21), mapa (`js/mapa.js`: paleta, proyección, zoom, gestos y encuadre), páginas de contenido y archivo (10).

---

## 23.1 Alcance común para los cuatro juegos [D-453]

### 23.1.1 Qué se sustituye

- **CSS**: en `css/rediseno.css`, cada aparición del alcance T1 `#app:is([data-reto="imagenes"], [data-reto="afirmaciones"])` pasa a **`#app[data-reto]`** (en adelante, **«alcance común»**). Es una sustitución mecánica que **conserva la especificidad** (`:is()` cuenta como su argumento más específico, un atributo: (1,1,0) antes y después), así que el orden de la cascada con `css/componentes.css` no cambia para Imágenes y ¿Dato o Bulo?. Las reglas que ya llevaban un reto concreto (`…[data-reto="imagenes"] #pantalla-instrucciones .modo label`) se quedan como estaban.
- Las listas de pantallas de la barra, la columna y el fondo ganan `[data-pantalla="caja"]` y `[data-pantalla="mensaje"]` (23.3).
- **JS** (`js/main.js`): `RETOS_REDISENO = ['imagenes', 'afirmaciones', 'caja', 'mensaje']` (se conserva el nombre: `tests/cableado-juego.test.mjs` lo comprueba literal). No se añade ningún atributo nuevo a `#app` (se descartó un `data-rediseno`: con los cuatro retos dentro sería siempre igual).
- El comentario de cabecera de `css/rediseno.css` se actualiza (alcance común; bloque nuevo marcado con `/* 23 */`).

### 23.1.2 Plan seguro (orden de las tareas, 23.14)

1. **Primero lo común** (tarea 292): sustitución del alcance, tokens y fondos de caja y mensaje, variables por reto, logo de la barra con los cuatro nombres, retirada de `.instrucciones-cabecera`, y las **pantallas de apoyo** de caja y mensaje (instrucciones, cargando, resultado, ya jugado, error, diálogos, 23.8). En este paso la barra **todavía no** se muestra en `caja` ni `mensaje` (sus listas de pantallas aún no las incluyen) y sus partidas conservan su cabecera: se ven como hoy. Comprobación inmediata: capturas de Imágenes y ¿Dato o Bulo? idénticas a las de `main` (criterio 748).
2. **Después cada partida por separado** (293 caja, 294 mensaje): DOM nuevo, CSS y alta de su pantalla en la barra en el mismo commit.
3. **Por último la lógica** (295) y la verificación (296–298).

Entre 2 y 3 la barra se ve en la partida con todos sus botones activos (main.js aún no conoce el estado parcial): es un estado intermedio de la rama, sin publicar, que la tarea 295 cierra. Nadie prueba con el usuario antes de la 299.

### 23.1.3 Reglas heredadas de `css/componentes.css`

- Se **retiran** de `css/componentes.css` (perito-visual, tareas 292–294) las reglas de **composición** que el DOM nuevo deja sin sentido: `.caja-cabecera` y sus hijos, `#caja-chip`, el bloque R23 (`#pantalla-caja:not([hidden])` con `grid-template-*` y sus `@media`), `.mensaje-cabecera`, `#mensaje-chip`, el bloque R24 (`#mensaje-cuerpo` y zonas con sus `@media`) y `.instrucciones-cabecera` (tarea 292). Así no quedan propiedades sueltas que el alcance común tenga que deshacer.
- **No se tocan** (byte a byte, criterio 714): las reglas con `data-animacion`, `data-final`, `.caja-sirena`, `.caja-puerta`, `.caja-manivela`, `.caja-guante`, `.caja-tesoro`, `.caja-luz`, `.caja-sello`, todos los `@keyframes`, el bloque `prefers-reduced-motion` de la caja y del mensaje, `.barra-tramo`, `.barra-marca*`, `.barra-destello`, `#mensaje-barra[data-pleno]`, `#mensaje-barra-sello`, `.pista-icono`, `#mensaje-chincheta`, la familia `mensaje-actual` de `#mensaje-texto` y `#ficha-mensaje-texto`, y el bloqueo de selección. Si una de ellas necesita otro color o tamaño, se **sobrescribe** en `css/rediseno.css` con el alcance común, sin borrarla.

## 23.2 Fondos, tokens y columna [D-454]

### 23.2.1 Fondos (ya en `img/ui/fondos/`, tanda 1)

- **Revisados** contra los bocetos: `fondo-caja.svg` reproduce la cuadrícula de puntos (paso 60 x 40, `<pattern>`), las dos columnas de 4 x 6 cajetines (`<pattern>` + `<use>` a 980 px), la línea de 160, el suelo con sus 17 líneas de fuga y el cono de luz; `fondo-mensaje.svg`, las 27 verticales, los 5 cables, los 8 paneles con 3 diales y su aguja verde `#4fd17a` y su nivel, los cascos y la tarima. Son fieles: **no se cambian**. Pesos actuales ≈ 1,6 KB y 2,9 KB (≤ 10 KB cada uno, ≤ 32 KB los cuatro; `tests/fondos.test.mjs` sigue igual, criterio 670).
- Selector (como 22.2.2), en las pantallas de juego de cada reto:
  ```
  #app[data-reto="caja"]:is([data-pantalla="instrucciones"], [data-pantalla="caja"], [data-pantalla="resultado"], [data-pantalla="ya-jugado"], [data-pantalla="error"])
    { background: #11151d url("../img/ui/fondos/fondo-caja.svg") center / cover no-repeat; }
  #app[data-reto="mensaje"]:is([data-pantalla="instrucciones"], [data-pantalla="cargando"], [data-pantalla="mensaje"], [data-pantalla="resultado"], [data-pantalla="ya-jugado"], [data-pantalla="error"])
    { background: #080c0a url("../img/ui/fondos/fondo-mensaje.svg") center / cover no-repeat; }
  ```
  Color de reserva = la parada más oscura de su degradado. La caja no tiene `cargando` ni `cuenta-atras`; el mensaje no tiene `cuenta-atras`. Sin cambios de CSP.
- La sirena de la caja (`.caja-sirena`, fija a la ventana, detrás del contenido de la sección) se sigue viendo sobre el fondo; la barra queda por encima (no se tiñe). Aceptado.

### 23.2.2 Tokens nuevos (`css/variables.css`)

| Token | Valor | Origen |
|---|---|---|
| `--led-caja`, `--led-etiqueta-caja` | `#f2a93b`, `#f2a93b` | LED «INTENTO 4/8» (≈ 9:1 sobre `#1a1a1f`) |
| `--led-mensaje`, `--led-etiqueta-mensaje` | `#7dff9e`, `#4fd17a` | LED de puntos y su etiqueta (≈ 9:1 sobre `#1a1a16`); brillo `0 0 8px #4fd17a` |
| `--radio-fondo`, `--radio-borde`, `--radio-filete` | `#1a1a16`, `#3a3a32`, `#4a4a40` | panel tipo radio del mensaje |
| `--papel-ficha`, `--tinta-ficha` | `#f3ecd9`, `#1b1b1b` | ficha del mensaje (antes `#e9dcc0` / `#1d1a14`) |
| `--tecla-fondo`, `--tecla-texto`, `--tecla-marcada-fondo`, `--tecla-tachada-texto` | `#1e2636`, `#e9dcc0`, `#3a2e12`, `#8f98a8` | teclado de la caja (la tachada se aclara frente al `#5d6576` del boceto: ≥ 4.5:1, DP-240) |
| `--fila-fondo`, `--fila-borde`, `--fila-actual-fondo` | `#121826`, `#2c3445`, `#2a2010` | registro de intentos |
| `--boton-gris`, `--sombra-probar`, `--sombra-confirmar` | `#8f98a8`, `#8a5a10`, `#0d4a28` | Borrar, Probar código, Confirmar origen |
| `--ancho-juego-caja`, `--ancho-juego-mensaje` | `940px`, `940px`; con `(min-width: 1600px)`, el del mensaje `1100px` | columna de los bocetos; el mapa gana ancho en pantallas anchas [D-454] |

Ya existen y se reutilizan: `--color-reto-caja` `#f2a93b`, `--color-reto-mensaje` `#4fa173`, `--sombra-reto-caja` `#b07a12`, `--sombra-reto-mensaje` `#2f7a50`, `--voto-autentica` `#1e8a4f` (Confirmar origen) y todos los de 22.4.1. Ningún token lleva palabras prohibidas.

Variables por reto en `css/rediseno.css`, como 22.4.1:
```
#app[data-reto="caja"]    { --color-reto: var(--color-reto-caja);    --sombra-reto: var(--sombra-reto-caja);    --led: var(--led-caja);    --led-etiqueta: var(--led-etiqueta-caja);    --ancho-juego: var(--ancho-juego-caja); }
#app[data-reto="mensaje"] { --color-reto: var(--color-reto-mensaje); --sombra-reto: var(--sombra-reto-mensaje); --led: var(--led-mensaje); --led-etiqueta: var(--led-etiqueta-mensaje); --ancho-juego: var(--ancho-juego-mensaje); }
```

### 23.2.3 Columna central

`.pantalla:not([hidden])` y `#barra-juego` miden `--ancho-juego` (22.2.2) también en `caja` y `mensaje` y en sus pantallas de apoyo; en móvil, el ancho menos 24 px. `#app` sigue a `100dvh`; el fondo no añade alto.

## 23.3 Barra superior y menú en la caja y el mensaje [D-455, D-456]

### 23.3.1 Visibilidad y logo

- **Visible** con el alcance común y `data-pantalla` ∈ {`instrucciones`, `cargando`, `cuenta-atras`, `caso`, **`caja`**, **`mensaje`**, `resultado`, `ya-jugado`}; oculta en `portada`, `iniciando`, `sin-casos` y `error` (como 22.3.1).
- `#barra-logo` gana dos `span[data-reto-nombre]`: `caja` (`portada.reto_caja`) y `mensaje`; este último con dos hijos, `span.logo-largo` (`portada.reto_mensaje`) y `span.logo-corto` (`juego.logo_mensaje_corto`, «Mensaje» / «Message»): con el corte móvil (`(max-width: 767px), (max-height: 420px)`) se ve el corto, como en el boceto móvil; si no, el largo. Ninguno se corta (si no cabe, la letra baja hasta 18 px, 22.3.1). `aria-label` del logo: `juego.logo_aria` con el nombre completo (sin cambios en main.js).
- **Color del logo**: el de 22.3.1 (`#f3ead6`, Oswald 600, mayúsculas) con `text-shadow` de `--sombra-reto` (`#b07a12` caja, `#2f7a50` mensaje), como los dos bocetos. El «ámbar» (`#f2a93b`) y el «verde» (`#4fa173`) del encargo son el color de cada juego (`--color-reto`), que llevan los botones principales, la pestaña de la carpeta, la selección y el LED; alternativa en DP-233.

### 23.3.2 Qué hace cada botón (amplía la tabla de 22.3.2)

| Pantalla | ☰ Menú | Logo | EN/ES | ARCHIVO | CÓMO JUGAR |
|---|---|---|---|---|---|
| `instrucciones`, `resultado`, `ya-jugado` de caja y mensaje | como 22.3.2 | como 22.3.2 | como 22.3.2 (activo solo en instrucciones) | como 22.3.2 | como 22.3.2 (`VER_INSTRUCCIONES` en resultado y ya jugado) |
| `cargando` (mensaje) | desactivado | desactivado | desactivado | desactivado | desactivado |
| **`caja`** (toda la partida, también durante las animaciones y con la caja terminada) | **abre el menú** | **`VOLVER_PORTADA`** (lo que hacía el «volver» de `.caja-cabecera`: sin terminar, la partida queda en curso y se reanuda; terminada, cuenta como jugada) | desactivado | desactivado | desactivado |
| **`mensaje`** (`responder` y `revelacion`) | **abre el menú** | **`VOLVER_PORTADA`** (lo que hacía el «volver» de `.mensaje-cabecera`: con el mensaje presentado y sin responder se apunta la salida y, al volver, más de 3 s seguidos lo dejan a 0) | desactivado | desactivado | desactivado |

- **Por qué** [D-455]: a diferencia de Imágenes y ¿Dato o Bulo? (D-433), **las dos partidas ya tienen hoy una salida** («volver», `VOLVER_PORTADA` aceptado en `caja` y `mensaje`, 15.4.3 y 18.3.3), y sus reglas la contemplan: en la caja salir está permitido y la partida se reanuda; en el mensaje, salir más de 3 s cuenta 0 y el aviso lo dice al empezar. El logo **sustituye** a ese botón con la misma acción y el menú solo añade caminos que acaban en la misma salida (portada, otro juego con `VOLVER_PORTADA` + `ABRIR_RETO`, o una página, que es salir de la pestaña). No hay ninguna regla nueva ni ventaja: abrir el menú no oculta la pestaña ni para nada (la caja no tiene tiempo; en el mensaje no hay temporizador y la regla de los 3 s mide la ausencia de la pestaña o la salida de la partida, no un diálogo). EN/ES, ARCHIVO y CÓMO JUGAR quedan desactivados porque `CAMBIAR_IDIOMA`, `ELEGIR_CASO` y `VER_INSTRUCCIONES` no se aceptan en esas pantallas y aceptarlos sería lógica nueva (DP-232).
- **Estado de la barra**: `#barra-juego[data-bloqueada]` = `si` (`cargando`, `cuenta-atras`, `caso`), **`parcial`** (`caja`, `mensaje`) o `no`. Con `parcial`, `#barra-menu` y `#barra-logo` sin `aria-disabled`; EN/ES, `#barra-archivo` y `#barra-ayuda` con `aria-disabled="true"` y `aria-describedby="barra-bloqueado"` (`juego.bloqueado`, sin cambios). El aspecto de los desactivados es el de 22.3.2.
- **Menú en la partida**: igual que 22.3.3 (modal, foco atrapado, Esc, clic fuera, foco de vuelta a `#barra-menu`), con una diferencia: `#menu-juego-archivo` lleva `aria-disabled="true"` en `caja` y `mensaje` (ARCHIVO no actúa en la partida). El juego activo sigue con `aria-current="true"`. «Portada: todos los juegos» = `VOLVER_PORTADA` (como el logo). Otro juego = `VOLVER_PORTADA` y `ABRIR_RETO` (22.3.3): la partida de origen queda en curso (caja) o con la salida apuntada (mensaje), exactamente como al pulsar el logo. Los enlaces de páginas salen del juego (en la caja, la partida sigue guardada; en el mensaje, la ocultación de la pestaña apunta la salida, 18.2.4).
- **Teclado**: con el menú abierto no se trata ninguna tecla del juego (ya es así: el `keydown` de main.js mira `menuAbierto()`). Enter sobre un botón de la barra hace lo suyo (`teclaCaja` y `teclaMensaje` ya respetan los controles con foco). Durante una animación de la caja, cualquier tecla la salta y se consume (15.7.3.4, sin cambios): Enter sobre el logo en ese instante salta la animación y no vuelve; un segundo Enter sí.
- **Medianoche y otra pestaña** con el menú abierto en la partida: si cambia la pantalla, el menú se cierra sin devolver el foco (22.3.3, sin cambios).

### 23.3.3 Cabeceras de hoy [D-456]

- **`.caja-cabecera`**: deja de ser la cabecera de la pantalla y pasa a ser el **panel «Caja n.º X · Modo»** (23.4). Pierde su botón «volver» (lo sustituye el logo). `h2#caja-titulo` se conserva (destino del foco al entrar, `ponerFoco($('caja-titulo'))`).
- **`.mensaje-cabecera`**: se conserva como contenedor **solo para lectores** (`class="mensaje-cabecera solo-lectores"`) con `h2#mensaje-titulo` y `p#mensaje-chip`; pierde su botón «volver». Lo visible pasa al panel radio (23.5).
- **`.instrucciones-cabecera`**: **se retira** de la plantilla y del CSS (lo anunciaba 22.1): con los cuatro retos la sustituye siempre la barra. Sus dos `[data-accion="idioma"]` desaparecen; bastan los de la barra (main.js recorre todos los `[data-accion="idioma"]`).
- Las claves `instrucciones.volver`, `caja.volver` y `mensaje.volver` quedan **sin uso** y no se retiran en esta tanda (DP-239).
- `resultado` y `ya-jugado` conservan su botón «Volver» (22.3.4). «Volver» desde un caso anterior sigue llevando a la portada de hoy.

## 23.4 La caja fuerte: `#pantalla-caja` (`boceto-caja.html`) [D-457, D-458]

### 23.4.1 Estructura (perito-visual; orden del DOM = orden de lectura)

```
section#pantalla-caja.pantalla[data-animacion][data-final][data-notas]        (se conserva, con sus tres atributos)
├─ div.caja-sirena[aria-hidden]                                                (se conserva)
├─ div.caja-cabecera                                                           (se conserva la clase; pasa de <header> a <div>: R117)
│  ├─ h2#caja-titulo[tabindex=-1][data-foco]                                   (se conserva)
│  │  ├─ span.solo-lectores > span#caja-titulo-reto[data-texto=portada.reto_caja] + « · »   (el reto ya lo enseña el logo)
│  │  └─ span#caja-titulo-caso                                                 (se conserva; visible: «CAJA N.º 11», verde #4fd17a, Oswald 14 px, .2em)
│  ├─ p#caja-modo[aria-hidden] (NUEVO): rellenar(juego.modo_caja, {modo})      («MODO NORMAL», crema, Oswald 22 px)
│  ├─ p#caja-chip.solo-lectores                                                (se conserva el id y su texto «Normal · intento 4/8»: lo leen los lectores)
│  └─ div#caja-led.panel-led[aria-hidden] (NUEVO)
│     ├─ p.led-etiqueta[data-texto=juego.led_intento]                          («INTENTO»)
│     └─ p#caja-led-intento.led (NUEVO)                                        («4/8»: intentoVisible/max)
├─ div#caja-escena                                                             (se conserva entero, mismo contenido y orden)
│  ├─ div.caja-dibujo[aria-hidden] (cuerpo, puerta con #dibujo-caja-frente, .caja-lcd-dibujo, .caja-luz, manivela, guante, .caja-sello)   (sin cambios)
│  └─ p#caja-lcd[aria-live=off], p#caja-texto-animacion, p#caja-aviso[role=status], ul#caja-leyenda   (se conservan)
└─ div#caja-panel                                                              (se conserva; ahora con marco de madera)
   ├─ p#caja-registro-titulo, ol#caja-registro (li.caja-fila de 15.7.3.1, sin cambios)
   ├─ div#caja-teclado[role=group] > button.caja-tecla[data-cifra][data-nota] ×10   (se conservan, orden 1–9, 0)
   ├─ div#caja-acciones > [data-accion=caja-notas] (✎ + Notas), caja-borrar, caja-probar, siguiente[hidden]   (se conservan)
   └─ p#caja-anuncio.solo-lectores[aria-live=polite]                           (se conserva)
```

- **Ids y contratos que se conservan** (los usan `js/main.js`, `tests/paginas.test.mjs` y `tests/navegador-estadisticas.test.mjs`): `pantalla-caja` con `data-animacion`, `data-final`, `data-notas`; `caja-titulo`, `caja-titulo-reto`, `caja-titulo-caso`, `caja-chip`, `caja-escena`, `caja-lcd`, `caja-texto-animacion`, `caja-aviso` (`data-visible`), `caja-leyenda`, `caja-panel`, `caja-registro-titulo`, `caja-registro` (filas `li.caja-fila[data-fila][data-pendiente]` con sus cuatro hijos), `caja-teclado`, `.caja-tecla[data-cifra][data-nota][aria-label][aria-disabled]`, `caja-acciones` y los cuatro `data-accion` (`caja-notas` con `aria-pressed`, `caja-borrar`, `caja-probar` con `disabled`, `siguiente`), `caja-anuncio`; clases `.caja-dibujo`, `.caja-cuerpo`, `.caja-puerta`, `.caja-lcd-dibujo`, `.caja-luz`, `.caja-manivela`, `.caja-guante`, `.caja-tesoro`, `.caja-sello`, `.caja-sirena`, `.caja-lapiz`, `.pista-icono[data-pista]`; los símbolos `#dibujo-caja-frente` y `#dibujo-caja-manivela` y el degradado `#caja-brillo-oro`.
- **Nuevos**: `caja-modo`, `caja-led`, `caja-led-intento`. **Se retira**: el `button.boton-volver` de la cabecera.
- **La ilustración y sus animaciones no cambian** (15.7.3.4): mismo SVG, mismas clases, mismos `data-animacion`/`data-final`, mismas duraciones; se saltan tocando o con una tecla, y con `prefers-reduced-motion` se pinta el fotograma final.
- **Zona de «tocar para saltar»** [D-457]: hoy, `pointerdown` dentro de `#caja-escena, #caja-panel`. Pasa a **cualquier punto de `#pantalla-caja`** (la barra está fuera de la sección): el panel de la cabecera ya no tiene botón «volver» que proteger y en móvil forma un solo panel con la caja dibujada (23.4.3). Una línea en main.js (`closest('#pantalla-caja')`).

### 23.4.2 Estilo

**Panel de la cabecera** (`.caja-cabecera`, ordenador): `.panel-marco` (22.4.2), relleno 14 x 20, `display: flex; justify-content: space-between; align-items: center`. Izquierda: `#caja-titulo-caso` (Oswald 600, 14 px, `#4fd17a`, `letter-spacing: .2em`, mayúsculas) y debajo `#caja-modo` (Oswald 600, 22 px, `--texto-crema`, mayúsculas, 4 px arriba). Derecha: `#caja-led` con la caja LED de 22.4.3 en tamaño compacto (borde 3 px `--led-borde`, relleno 6 x 12): etiqueta 13 px `--led-etiqueta-caja` `.2em` y dígitos Share Tech Mono 40 px `--led-caja` con su brillo, `tabular-nums`, ancho mínimo `5ch` («12/12» no mueve nada).

**Dibujo**: `.caja-dibujo` a 330 px de ancho (máx. el de la columna, 400 px; mínimo 240) con `filter: drop-shadow(0 10px 0 rgba(0,0,0,.45))` sobre la caja (no sobre `.caja-sello`). `.caja-lcd-dibujo` en Share Tech Mono (el boceto lo pinta así; antes `--fuente-datos`), mismo color y estados (verde con `data-final="abierta"`).

**LCD de la escena** (`#caja-lcd`): visualmente oculto en ordenador (como hoy: lo lleva el dibujo) y **visible en móvil** como el LCD grande del boceto: Share Tech Mono 30 px, `letter-spacing: 6px`, `--led-caja` con brillo `0 0 8px`, sin caja propia (va dentro del panel). Sus estados de color (`data-final`), la sacudida del aviso y el texto para lectores no cambian.

**Texto de la animación y aviso**: `#caja-texto-animacion` (Oswald 600, mayúsculas, crema) y `#caja-aviso` (ámbar) comparten celda como hoy (15.7.3.2): una fila de alto fijo (`min-height: 1.3em`, nunca cambia el alto) bajo el dibujo en ordenador y bajo el LCD en móvil.

**Leyenda** (`#caja-leyenda`): Special Elite 14 px, `#c9cfd9`, en una línea bajo el dibujo; iconos ● ◐ ○ dibujados con CSS (D-165, `.pista-icono`, colores de hoy).

**Registro** (`#caja-panel`): `.panel-marco` con relleno 16 y `gap: 6px`. Título (`#caja-registro-titulo`): Oswald 600, 13 px, `#a7b0bf`, `.2em`. Filas (`li.caja-fila`): alto `--alto-fila` (23.4.3), relleno 0 x 10, `gap: 10px`, `display: flex; align-items: center`:
- `hecha`: fondo `--fila-fondo`, borde 1 px `--fila-borde`; número Special Elite 13 px `#8f98a8` (20 px de ancho); cifras Share Tech Mono 22 px, `letter-spacing: 10px`, `#e9dcc0`; pistas Oswald 600 16 px, cada una 34 px, icono CSS + número (el número del color de su icono si da ≥ 4.5:1; si no, `#e9dcc0`).
- `actual`: fondo `--fila-actual-fondo`, borde 2 px `#f2a93b`, número y cifras ámbar (la entrada con «·» en los huecos, sin cambios).
- `vacia` (aria-hidden): borde 1 px discontinuo `--fila-borde`, sin fondo, número y «····» en `#737c8e` (marcador de posición, ≥ 3:1).
- `data-pendiente="si"`: sus pistas ocultas durante el fallo (sin cambios).

**Teclado** (`#caja-teclado`): rejilla de 5 columnas, `gap: 8px` (6 en móvil), 8 px arriba. **Tecla con cuerpo** (`.caja-tecla`): alto 50 px (44 en móvil y en apaisado bajo), fondo `--tecla-fondo`, borde 3 px `--boton-borde`, sombra `0 4px 0 var(--boton-sombra)`, Oswald 600 22 px (19 en móvil) `--tecla-texto`; `:active` baja 3 px y la sombra pasa a 1 px (sin transición con movimiento reducido). Estados (el modo notas actual, sin cambios de lógica):
- `data-nota="marcada"`: fondo `--tecla-marcada-fondo`, borde `#f2a93b`, texto `#f2a93b`.
- `data-nota="tachada"`: texto `--tecla-tachada-texto` con `text-decoration: line-through 2px` (además del color, la raya: no solo color).
- `aria-disabled="true"` (cifra ya en el intento): opacidad 0,4, sin `:active` ni `:hover`, combinable con las dos anteriores (15.7.3.2).
- `#pantalla-caja[data-notas="si"]`: el teclado se enmarca con borde discontinuo ámbar de 2 px y el botón Notas queda pulsado (abajo). Foco visible de 22.4.5 en todas.

**Acciones** (`#caja-acciones`, `display: flex; gap: 8px`, 4 px arriba): botones con cuerpo (22.4.5), alto 54 px (48 en móvil, 44 en apaisado bajo), Oswald 600 mayúsculas:
- Notas: crema `--boton-crema`, 15 px (13 en móvil), «✎ NOTAS», `flex: 1`. Con `aria-pressed="true"`: fondo `--tecla-marcada-fondo`, borde `#f2a93b`, texto ámbar y la sombra a 1 px (hundido).
- Borrar: `--boton-gris` (texto `#0b0f17`, ≈ 6,6:1), 15 px (13), `flex: 1`.
- **Probar código**: ámbar `--color-reto-caja`, texto `#0b0f17`, sombra `0 5px 0 var(--sombra-probar)` (4 px en móvil), 22 px (17 en móvil; «PROBAR CÓDIGO» / «TRY CODE» enteros, nunca «PROBAR» a secas), `flex: 2` (`1.6` en móvil). `disabled` (entrada incompleta): aspecto desactivado de 22.4.5. Sustituye al rojo `#9b1c1c` de 15.7.3.2 (pedido del usuario).
- Ver resultado (`siguiente`, con la caja terminada): mismo aspecto que Probar código, a todo el ancho.

### 23.4.3 Composición (regla **R26**, sustituye a R23) [D-460]

Cortes: **ordenador** = ancho ≥ 900 px y alto ≥ 560 px; **apaisado bajo** = alto ≤ 559 px y ancho > alto (640x360); **móvil** = el resto (360x640, 390x844, 768x1024). `#pantalla-caja` es la rejilla (como hoy) y, donde haga falta, `.caja-cabecera`, `#caja-escena` y `#caja-panel` van con `display: contents` (ninguno tiene rol: R117, R111); los marcos de los paneles que así se deshacen los dibujan `#pantalla-caja::before` y `::after` como elementos de la rejilla (`content: ""`, estilo `.panel-marco`, `z-index` por debajo de su contenido, `pointer-events: none`). Así no se añade marcado y el orden del DOM no cambia.

**Ordenador** (boceto; 1280x720, 1920x1080): `grid-template-columns: 400px minmax(0, 1fr); column-gap: 24px`; áreas `"cab pan" "dib pan" "txt pan" "ley pan"`, filas `auto minmax(0, 1fr) auto auto`, `row-gap: 14px`, todo centrado en la columna izquierda. `.caja-cabecera` es su propio panel; `#caja-escena` con `display: contents`; `#caja-panel` es su propio panel y toma todo el alto (registro arriba, teclado y acciones abajo con `margin-top: auto`). Alto de la caja: el libre de su fila, hasta 379 px en 1280x720 y 460 px en 1920x1080. Filas del registro `clamp(28px, 3.8dvh, 36px)`: 12 caben en 1280x720.

**Móvil** (boceto móvil): una columna; `.caja-cabecera` y `#caja-escena` con `display: contents`; columnas `auto minmax(0, 1fr) auto`; áreas:
```
"dib tit led"
"dib lcd led"
"dib txt txt"
"ley ley ley"
"pan pan pan"
```
- `tit` = `#caja-titulo` + `#caja-modo` en una línea («CAJA N.º 11 · MODO NORMAL», 11 px, verde y crema; pueden ocupar dos líneas); `lcd` = `#caja-lcd` visible; `led` = `#caja-led` compacto (borde 3 px, relleno 4 x 8, dígitos 22 px, sin etiqueta); `dib` = `.caja-dibujo` a 64–70 px de ancho.
- `#pantalla-caja::before` dibuja el marco de las filas 1–3 (el panel superior del boceto: relleno 6 x 10, `gap: 10px`, 2 px arriba).
- `#caja-panel` **no** se deshace en móvil: es su propio panel (relleno 10, `gap: 4px`) con el registro arriba (`flex: 1 1 auto; min-height: 0`) y el teclado y las acciones abajo, con 22 px de margen inferior (12 con alto < 700). El boceto separa el teclado en un tercer panel; se imita con un filete superior de 2 px `--madera-filete` sobre `#caja-teclado` (sin tercer elemento).
- Filas del registro: `clamp(20px, 3.6dvh, 30px)`; números 11 px, cifras 18 px, pistas 14 px.

**Apaisado bajo** (640x360): dos columnas `minmax(0, 1fr) minmax(0, 1.05fr)`; `.caja-cabecera`, `#caja-escena` y `#caja-panel` con `display: contents`. Izquierda: `dib tit led` / `dib lcd led` / `dib txt txt` (caja de 48–56 px), teclado y acciones; derecha: el título del registro y el registro de arriba abajo. `::before` enmarca la columna izquierda entera y `::after` la derecha. Leyenda oculta (los iconos están en cada fila con su texto para lectores, y en las instrucciones). Filas `clamp(17px, 5.4dvh, 26px)` con 1 px de hueco: **caben 12**. Teclas y acciones de 44 px.

**Orden de compresión** (sin bajar de los mínimos): 1) leyenda fuera en móvil con alto < 700 y 12 filas (Fácil), y siempre en apaisado bajo; 2) filas del registro hasta su mínimo (20 px en móvil, 17 en apaisado bajo); 3) `#caja-modo` fuera en móvil con alto < 700 (el modo sigue en `#caja-chip` para lectores y en el resultado); 4) caja dibujada al mínimo (56 px en móvil); 5) márgenes entre paneles a 6 px; 6) reserva R13 **solo dentro de** `#caja-registro` (`overflow-y: auto`), nunca en la pantalla. Botones siempre ≥ 44 px.

Tamaños garantizados: **360x640, 390x844, 640x360, 1280x720 y 1920x1080** (y 768x1024), `en` y `es`, en los tres modos (12, 8 y 6 filas; 4 y 5 cifras), con el aviso de código repetido, en el modo notas, durante y al final de las tres animaciones, en un caso anterior (título más largo) y con la caja cerrada a medianoche.

## 23.5 Mensaje interceptado: `#pantalla-mensaje` (`boceto-mensaje.html`) [D-459]

### 23.5.1 Estructura (perito-visual; orden del DOM = orden de lectura)

```
section#pantalla-mensaje.pantalla[data-fase][data-eleccion][data-cargando][data-traduccion][data-compacta][data-desborde][data-dia][data-pista-visible] (se conserva con todos sus atributos; data-verdad solo en revelacion)
├─ header.mensaje-cabecera.solo-lectores                       (se conserva; sin el botón volver)
│  ├─ h2#mensaje-titulo > span#mensaje-titulo-reto + « · » + span#mensaje-titulo-caso   (se conservan)
│  └─ p#mensaje-chip > span#mensaje-chip-mensaje + span#mensaje-chip-puntos            (se conservan: lectores y tests)
├─ ol#mensaje-barra-lista.solo-lectores > li ×5                  (se conserva)
├─ div#mensaje-cuerpo                                            (se conserva: la rejilla de la pantalla)
│  ├─ div#mensaje-radio (NUEVO: panel tipo radio)
│  │  ├─ div#mensaje-led[aria-hidden] (NUEVO)
│  │  │  ├─ p#mensaje-led-etiqueta.led-etiqueta > span.largo + span.corto (NUEVO)
│  │  │  └─ p#mensaje-led-puntos.led (NUEVO)                     («1.782»)
│  │  └─ div#mensaje-barra[data-pleno][aria-hidden]               (se conserva ENTERO y se mueve aquí: .barra-pista, 4 .barra-marca[data-umbral][data-encendida] con su etiqueta, .barra-destello, p#mensaje-barra-sello)
│  ├─ div#mensaje-zona-ficha                                     (se conserva)
│  │  ├─ p#mensaje-etiqueta.solo-lectores[tabindex=-1][data-foco] (se conserva)
│  │  ├─ p#mensaje-aviso[hidden]                                 (se conserva)
│  │  ├─ article#mensaje-ficha (cabecera, #mensaje-ficha-cuerpo con #mensaje-texto[dir=auto][translate=no].notranslate y la traducción, #mensaje-cargando, #mensaje-traduccion-boton, .mensaje-ficha-sello)   (se conserva entero)
│  │  ├─ p#mensaje-consigna                                      (se conserva; visualmente oculto, 23.5.2)
│  │  ├─ p#mensaje-ayuda > span.largo + span.corto               (se conserva el elemento; SE MUEVE aquí desde #mensaje-zona-mapa)
│  │  └─ div#mensaje-revelacion[role=status][aria-live=polite][hidden] (se conserva entero, con sus diez hijos)
│  ├─ div#mensaje-zona-mapa                                      (se conserva)
│  │  └─ div#mensaje-mapa[tabindex=0][role=application][aria-describedby=mensaje-ayuda] > canvas#mensaje-lienzo[aria-hidden], span#mensaje-chincheta, div#mensaje-zoom[role=group] (+ / −)   (se conservan, sin cambios)
│  ├─ ol#mensaje-casillas[aria-hidden] > li[data-estado] ×5 (NUEVO, 23.5.3)
│  └─ div#mensaje-acciones                                       (se conserva; display: contents en todas las composiciones)
│     ├─ button#mensaje-pista[data-pista][aria-describedby]      (se conserva, con icono, título y estado)
│     ├─ button#mensaje-sello[aria-pressed]                      (se conserva; solo días heredados)
│     ├─ button[data-accion=mensaje-confirmar]                   (se conserva)
│     └─ button[data-accion=siguiente] > span#mensaje-siguiente-texto   (se conserva)
└─ p#mensaje-anuncio.solo-lectores[aria-live=polite]             (se conserva)
```

- **Ids y contratos que se conservan** (los usan `js/main.js` y `tests/navegador-mensaje.test.mjs`): todos los marcados «se conserva», en particular `mensaje-titulo-caso`, `mensaje-chip`, `mensaje-chip-puntos` (contador animado de la barra: sigue escribiéndose en cada fotograma), `mensaje-barra` con `.barra-pista`, `.barra-marca`, `.barra-marca-etiqueta`, `.barra-tramo` (los crea main.js con `--inicio`/`--ancho`), `mensaje-barra-sello`, `mensaje-etiqueta`, `mensaje-aviso`, `mensaje-texto`, `mensaje-ficha-cuerpo` (caja de medida de 18c.5.3), `mensaje-traduccion*`, `mensaje-cargando`, `mensaje-consigna`, `mensaje-ayuda`, `mensaje-revelacion` y sus hijos (`-banda`, `-sello`, `-titulo`, `-zona`, `-nota`, `-puntos` con `mensaje-puntos`, `mensaje-pista-nota`, `mensaje-cuenta`, `mensaje-distancia`, `mensaje-credito`), `mensaje-mapa`, `mensaje-lienzo`, `mensaje-chincheta`, `mensaje-zoom` con `data-accion="mensaje-acercar|mensaje-alejar"`, `mensaje-pista`, `mensaje-pista-estado`, `.mensaje-pista-titulo`, `mensaje-sello`, `mensaje-sello-titulo`, `mensaje-sello-desc`, `mensaje-ficha-sello-texto`, `mensaje-siguiente-texto`, `mensaje-anuncio`; los `data-*` de la sección.
- **Nuevos**: `mensaje-radio`, `mensaje-led`, `mensaje-led-etiqueta`, `mensaje-led-puntos`, `mensaje-casillas`. **Se retira**: el `button.boton-volver` de la cabecera. **Se mueven**: `#mensaje-barra` (de hija de la sección a `#mensaje-radio`) y `#mensaje-ayuda` (de `#mensaje-zona-mapa` a `#mensaje-zona-ficha`; `aria-describedby` funciona por id).
- **Barra de puntos**: la de hoy, **sin cambios de lógica, textos ni animaciones** (21.8: tramo que crece en 900 ms con su color de tramo y rayado con pista, contador, marcas que se encienden con su sello de 2 s, destello y dorado con 5.000, reanudar sin animar, movimiento reducido). Solo cambia su aspecto (23.5.2).
- **Mensajes n.º 1–3** (`data-dia="heredado"`): siguen con el botón sello, la tecla F y sin pista; el sello ocupa el sitio de la pista en móvil y va encima de Confirmar en ordenador (23.5.4).

### 23.5.2 Estilo

**Panel radio** (`#mensaje-radio`): fondo `--radio-fondo`, borde 4 px `--radio-borde`, `box-shadow: inset 0 0 0 3px var(--radio-filete), 0 6px 0 rgba(0,0,0,.5)`, relleno 10 x 18, `display: flex; align-items: center; gap: 20px` (móvil: borde 3 px, relleno 8 x 10, en columna con `gap: 6px`: fila etiqueta + LED arriba, barra debajo).
- `#mensaje-led-etiqueta`: Oswald 600 12 px (11 en móvil), `--led-etiqueta-mensaje`, `.2em` (`.15em` en móvil), mayúsculas; `span.largo` = `rellenar(juego.led_mensaje, {caso})` («MENSAJE N.º 6 · PUNTOS») en ordenador, `span.corto` = `rellenar(juego.led_mensaje_corto, {caso, i})` («MENSAJE N.º 6 · 3/5») con el corte móvil. `{caso}` = `mensaje.caso` o `mensaje.caso_archivo` rellenado.
- `#mensaje-led-puntos`: Share Tech Mono 40 px (24 en móvil, 22 con alto ≤ 420), `--led-mensaje`, `text-shadow: 0 0 8px #4fd17a`, `tabular-nums`, ancho mínimo `5ch`; el total con `formatearMiles` («1.782», «5.000»; en inglés «1,782»), sin «pts».
- `#mensaje-barra` (`flex: 1`): pista de 16 px de alto, fondo `#1a2232`, borde 2 px `#2c3445`; tramos con los colores de tramo de hoy (21.8; el boceto los pinta todos `#4fa173`: manda la regla de 21.8, D-463); marcas como **línea vertical discontinua de 2 px** que sobresale 4 px arriba y abajo: apagada `#4a5366`, encendida `#f2a93b`; etiquetas de nivel (`mensaje.nivel_1..4`: «Perdido», «Meh», «No se te da mal», «Experto») en Special Elite 11 px `#8f98a8` bajo su marca (encendida: `#f2a93b`); como hoy, se ocultan las que no quepan en móvil. Sin escala numérica 0…5.000 (DP-237). El sello de nivel (`#mensaje-barra-sello`) cae sobre el panel como hoy. Pleno: dorado y destello (sin cambios).
- **Pista** (`#mensaje-pista`; en ordenador y apaisado bajo, al final de la fila del panel radio, 23.5.4): botón con cuerpo ámbar `--boton-ambar` (22.4.5), alto 52 px (44 con alto ≤ 420), relleno 0 x 16, texto `#0b0f17`: `.mensaje-pista-icono` (la lupa CSS de hoy, el «🔎» del boceto) + `.mensaje-pista-titulo` en Oswald 600 16 px mayúsculas («PEDIR PISTA (−50 %)») + `#mensaje-pista-estado` en Special Elite 12 px debajo («1 disponible»; «En uso · …» y «Ya usada hoy» como hoy). **Textos literales de `CLAUDE.md`**: no se adopta «Pista (1)» del boceto (DP-234). `disabled` (en uso, agotada, sin `activo`): aspecto desactivado de 22.4.5, con el estado legible (≥ 4.5:1).

**Ficha** (`#mensaje-ficha`): papel `--papel-ficha`, tinta `--tinta-ficha`, relleno 14 x 18, `transform: rotate(-1deg)` (giro estático: se mantiene con movimiento reducido), `box-shadow: 0 6px 0 rgba(0,0,0,.45)`. Cabecera: `#mensaje-ficha-titulo` Special Elite 12 px `#625a49` a la izquierda y «ALTO SECRETO» Special Elite 12 px `#9b1c1c` a la derecha (≈ 6:1 y 6,5:1 sobre el papel). Texto: familia constante `'mensaje-actual', 'Noto Serif', Georgia, serif` (sin cambios), interlineado 1,45, tamaño de partida 21 px en ordenador y 16 px en móvil, y el ajuste automático de 18c.5.3 dentro de los mínimos de R24 (ordenador 25 → 18 px, móvil 17 → 13, apaisado bajo 15 → 11: el tamaño de partida del boceto cae dentro). Bloqueo de selección y copia, `dir="auto"`, `translate="no"` y sin `lang`: sin cambios. Sello de los heredados (`.mensaje-ficha-sello`) y traducción en cursiva con su crédito: sin cambios de lógica; colores sobre el papel nuevo ≥ 4.5:1.

**Aviso** (`#mensaje-aviso`, solo en el mensaje 1): pastilla con borde 2 px `#f2a93b` y texto `#f2a93b` Special Elite 13 px sobre `--panel-fondo` (como `#instrucciones-aviso-caja` en 22.9), encima de la ficha.

**Consigna** (`#mensaje-consigna`): pasa a **solo lectores** (el estilo de `.solo-lectores` aplicado por CSS a `#mensaje-consigna`; su `hidden` lo sigue poniendo main.js): el boceto no la muestra y el panel, la ficha y la ayuda ya dicen qué hacer (DP-238). Se sigue leyendo tras la etiqueta.

**Ayuda** (`#mensaje-ayuda`): Special Elite 13 px `#c9cfd9`; en ordenador la larga (`mensaje.ayuda`) bajo la ficha (como el boceto); en móvil la corta (`mensaje.ayuda_corta`) bajo la ficha, una línea, oculta con alto < 700 (sigue en `aria-describedby`).

**Mapa** (`#mensaje-mapa`): marco `border: 4px solid #0b0f17; outline: 3px solid var(--madera-filete)` (sin radio), `overflow: hidden`. **El lienzo no cambia** (es igual para todos: misma paleta, proyección Natural Earth 1, zonas ámbar, línea discontinua, chincheta y círculo de la pista **azul** de hoy, no el ámbar del boceto, para no confundirse con las zonas, DP-235). `#mensaje-zoom` se queda **dentro** de `#mensaje-mapa`, arriba a la derecha (8 px), en columna con `gap: 6px`: dos botones con cuerpo crema (22.4.5) de 44 x 44, «+» y «−» en Oswald 600 22 px `#0b0f17`; mismos `data-accion`, `aria-label`, `aria-keyshortcuts` y comportamiento. Foco del mapa: el anillo de 22.4.5 por fuera del marco (`outline-offset: 3px`, sustituye al `outline` de madera mientras tiene el foco).

**Confirmar origen** (`[data-accion="mensaje-confirmar"]`): botón con cuerpo verde `--voto-autentica` con sombra `0 6px 0 var(--sombra-confirmar)` (5 px en móvil), texto `--texto-crema` Oswald 600 mayúsculas, **24 px** en ordenador (64 px de alto), **19 px** en móvil (56 px) y **19 px** en apaisado bajo (44 px): siempre ≥ 18,66 px en 600 (texto grande: 3,6:1 ≥ 3:1). Texto completo «CONFIRMAR ORIGEN» / «CONFIRM ORIGIN» también en móvil (el boceto pone «Confirmar»: DP-234). `disabled` (sin chincheta o sin `activo`): aspecto desactivado de 22.4.5.

**Siguiente** (revelación): botón con cuerpo del color del juego (`--color-reto-mensaje`, sombra `--sombra-reto-mensaje`, texto `#0b0f17`, ≈ 6:1), mismo alto que Confirmar.

**Sello** (heredados, `#mensaje-sello`): conserva su aspecto de tampón (papel, borde discontinuo rojo, 18.6.3) con alto ≥ 44 px (56 en móvil); `aria-pressed` y foco como hoy.

**Revelación** (`#mensaje-revelacion`, en `#mensaje-zona-ficha`, bajo la ficha): `.panel-marco` (22.4.2) con relleno 12 x 16. `#mensaje-revelacion-sello`: sello girado −3°, Oswald 600 mayúsculas, borde 3 px y texto `#4fd17a` («IDIOMA REAL», ≥ 4.5:1 sobre el panel oscuro) o `#ff6b5f` («FALSIFICACIÓN», heredados con inventado). `#mensaje-revelacion-titulo`: Oswald 600 crema 28 px (22 en móvil, 18 en apaisado bajo), primera letra en mayúscula (sin cambios). `#mensaje-revelacion-zona`: Special Elite 14 px `#c9cfd9`, una línea con elipsis (sin cambios). `#mensaje-revelacion-puntos`: `#mensaje-puntos` en Share Tech Mono 44 px (30 en móvil) con el color del tramo de hoy (`data-tramo` de `#mensaje-revelacion`: alto `#4fa173`, medio `#f2a93b`, bajo `#e05a4f`) y la etiqueta «puntos» en Special Elite. `#mensaje-pista-nota` («Con pista: 932 → 466»), `#mensaje-cuenta` y `#mensaje-distancia` en Special Elite 13 px `#a7b0bf`; la banda de ausencia (`#mensaje-revelacion-banda`) como pastilla roja clara `#ff6b5f` sobre oscuro. Crédito (`#mensaje-credito`, con el único enlace externo, solo tras responder): 12 px `#c9cfd9`, enlace subrayado `#9cc0f0` (≥ 4.5:1). «Ver traducción» (`#mensaje-traduccion-boton`): botón con cuerpo crema pequeño (≥ 44 px de alto) sobre el papel. Las zonas ámbar, la chincheta y la línea discontinua con los km están en el lienzo (sin cambios).

### 23.5.3 Casillas de puntos (`ol#mensaje-casillas`) [D-459]

- Cinco `li` con `data-estado` = `hecho` (respondido), `actual` o `pendiente`, **sin más atributos** (ni `data-tramo`, ni `data-verdad`, ni nada del idioma). Contenido que pone main.js en cada render de `mensaje`: `hecho` → los puntos con `formatearMiles` («850», «1.000»); `actual` y `pendiente` → el número del mensaje («3»). Todo `aria-hidden` (la lista para lectores es `#mensaje-barra-lista`, sin cambios).
- Aspecto (boceto móvil): rejilla de 5 columnas, `gap: 4px`, alto 36 px, Oswald 600 13 px. `hecho`: fondo `#1e5d3a`, texto `#ffffff` (≈ 7,7:1), todas en verde, sin color de tramo, como 18.6.3 («los hechos van todos en verde», DP-236); `actual`: borde 2 px `#f2a93b`, texto ámbar; `pendiente`: borde 2 px `#2c3445`, texto `#8f98a8` (≥ 4.5:1; el `#5d6576` del boceto no llega, DP-240).
- Se ven **solo en una columna (móvil) con alto ≥ 700** (390x844, 768x1024), bajo el mapa; ocultas en ordenador (el panel radio ya enseña el total y la barra los tramos), en 360x640 y en apaisado bajo. Nunca revelan nada que el jugador no haya visto: solo sus puntos ya obtenidos.

### 23.5.4 Composición (regla **R27**, sustituye a R24 en la disposición; sus garantías siguen) [D-460]

`#mensaje-cuerpo` es la rejilla; `#mensaje-acciones` va **siempre** con `display: contents` (no tiene rol) para que la pista, el sello, Confirmar y Siguiente se coloquen donde pide cada tamaño; `#mensaje-zona-mapa` puede ir con `display: contents` si hace falta. Cortes como R26 (23.4.3).

**Ordenador** (1280x720, 1920x1080; boceto): columnas `minmax(0, 340px) minmax(0, 1fr)` (400 px con la columna de 1100), `column-gap: 20px`, `row-gap: 12px` (14 en la izquierda):
```
"radio radio"
"ficha mapa"
"ayuda mapa"
"acc   mapa"
```
- `#mensaje-radio` ocupa la fila entera con `padding-inline-end` igual al ancho de la pista + 20 px; **`#mensaje-pista` se coloca en la misma área `radio`** (`justify-self: end; align-self: center; margin-inline-end: 18px`, `z-index` sobre el panel): visualmente es el botón de la radio del boceto, sin moverlo de `#mensaje-acciones` en el DOM.
- `ficha` = `#mensaje-zona-ficha` (aviso, ficha, consigna oculta y, en la revelación, `#mensaje-revelacion`); `ayuda` = `#mensaje-ayuda` larga; `acc` = el sello (heredados) encima y Confirmar a todo el ancho; en la revelación, Siguiente. `align-self: start` en la izquierda; Confirmar abajo (`align-self: end`).
- `mapa` = `#mensaje-mapa`: ancho de la columna (580 px con 940; 660 con 1100) y alto `clamp(ancho / 2, alto libre, ancho / 1,4)` (2:1 como el boceto, más alto si sobra espacio, nunca más de 1,4:1), arriba. Casillas ocultas.

**Apaisado bajo** (640x360): columnas `minmax(0, 2fr) minmax(0, 3fr)`, `gap: 8px`, áreas `"radio radio" "ficha mapa" "acc mapa"`; panel radio en una línea (etiqueta corta, LED de 22 px, barra sin etiquetas de nivel, pista de 44 px al final); ayuda, consigna y casillas ocultas; en `acc`, el sello sin su descripción (como R24) y Confirmar, en una fila de 44 px; en la revelación, el texto del mensaje a 2 líneas (`line-clamp`, como R24) y `#mensaje-revelacion` con el resto de la columna (reserva R13 **dentro** de la revelación).

**Móvil** (360x640, 390x844, 768x1024; boceto móvil): columnas `1fr 1fr`, `gap: 12px` (8 con alto < 700):
```
"radio  radio"
"ficha  ficha"
"ayuda  ayuda"     (solo con alto ≥ 700)
"mapa   mapa"
"cas    cas"       (solo con alto ≥ 700)
"pista  conf"      (heredados: "sello conf"; revelación: "sig sig")
```
- El mapa toma el alto libre (`minmax(140px, 1fr)` en `responder`, `minmax(120px, 1fr)` en `revelacion`, R24) a todo el ancho. Pista y Confirmar al 50 % (56 px; 48 con alto < 700), con 22 px de margen inferior (12 con alto < 700). La pista en móvil: título 13 px y estado 11 px en dos líneas, sin cortar; si no cabe, el título baja a 12 px y puede partirse en dos líneas; el estado («1 disponible») se ve siempre (`CLAUDE.md`).
- En la revelación (R24): el texto del mensaje a 3 líneas, la revelación entre la ficha y el mapa, «Se habla en» en una línea y abajo solo Siguiente.

**Orden de compresión** (sin bajar de los mínimos): 1) casillas y ayuda fuera (alto < 700); 2) etiquetas de nivel de la barra fuera (las marcas siguen); 3) márgenes a 8 px; 4) letra del mensaje hasta su mínimo (18c.5.3); 5) mapa hasta su mínimo; 6) reserva R13 dentro de la ficha (CJK en 640x360, como hoy) o de la revelación, nunca en la página. **Mínimos**: mapa ≥ 140 px de alto en `responder` (120 en `revelacion`) y ≥ 260 px de ancho; objetivos táctiles ≥ 44 px (zoom, pista, sello, Confirmar, Siguiente, Ver traducción, sello de nivel).

Garantías de R24 y 21.8.4, intactas: 360x640, 390x844, 640x360, 1280x720 y 1920x1080 (y 768x1024), `en` y `es`, con textos de 250 grafemas (latino, cirílico, árabe RTL, devanagari; CJK con la reserva en 640x360), con la traducción vista (directa e indirecta, 3 autores), con la barra vacía, con 4 tramos y una marca encendida, con el sello de nivel en pantalla y con el pleno.

## 23.6 Composición: resumen por tamaño

| | 360x640 | 390x844 | 640x360 | 1280x720 | 1920x1080 |
|---|---|---|---|---|---|
| Barra | 60 px (☰, logo, idioma, «?») | 60 px | 52 px | 80 px (los cinco) | 80 px |
| Caja: panel superior | caja 56–64 + LCD + LED, sin modo | caja 70 + LCD + LED + modo | en la columna izquierda | cabecera de 400 px + caja ≤ 379 | cabecera + caja ≤ 460 |
| Caja: filas | 20 px (12 caben) | 30 px | 17–20 px (12 caben) | 28–36 px | 36 px |
| Caja: leyenda | fuera con 12 filas | sí | fuera | sí | sí |
| Mensaje: mapa | ≥ 140 px, todo el ancho | ≥ 140, crece | 60 % del ancho | 580 x 290–414 | 660 x 330–471 |
| Mensaje: casillas / ayuda | no / no | sí / sí (corta) | no / no | no / sí (larga) | no / sí (larga) |

Las cifras son orientativas (R67): el perito las ajusta mientras se cumplan 23.4.3, 23.5.4 y los criterios.

## 23.7 Lógica mínima (agente-de-campo) [D-455, D-457, D-459]

### 23.7.1 `js/main.js`

1. Constantes: `RETOS_REDISENO = ['imagenes', 'afirmaciones', 'caja', 'mensaje']`; `PANTALLAS_MENU = ['instrucciones', 'resultado', 'ya-jugado', 'caja', 'mensaje']`; `PANTALLAS_BLOQUEO` sin cambios; nueva `PANTALLAS_PARCIAL = ['caja', 'mensaje']`.
2. `renderBarra(e)`: `data-bloqueada` = `si` | `parcial` | `no`; con `parcial`, `aria-disabled` y `aria-describedby` en `#barra-archivo`, `#barra-ayuda` y los dos de idioma, nunca en `#barra-menu` ni `#barra-logo`; `#barra-bloqueado` visible con `juego.bloqueado`.
3. `pintarMenu()`: `#menu-juego-archivo` con `aria-disabled="true"` en `PANTALLAS_PARCIAL` (sin él en el resto); el clic con `aria-disabled` no hace nada (como 22.6.2). `menuReto` sin cambios (`VOLVER_PORTADA` ya se acepta en `caja` y `mensaje`, y `antesDeRenderMensaje` apunta la salida igual que con el logo).
4. Zona de salto de la animación: `closest('#pantalla-caja')` en vez de `closest('#caja-escena, #caja-panel')` (23.4.1).
5. Caja, en `renderPantallaCaja`: `#caja-modo` = `rellenar(juego.modo_caja, {modo: nombreModoCaja(caja.modo)})`; `#caja-led-intento` = `` `${intentoVisible(caja)}/${caja.max}` ``; `limpiarCaja` vacía los dos. `#caja-chip` y todo lo demás, sin cambios.
6. Mensaje, en `renderMensaje` y la barra: `ponerPuntosChip(total, idioma)` escribe **también** `#mensaje-led-puntos` = `formatearMiles(total, idioma)` (el mismo valor en el mismo fotograma: el LED cuenta con la animación de 900 ms y no se crea ningún `requestAnimationFrame` nuevo); `#mensaje-led-etiqueta .largo` = `rellenar(juego.led_mensaje, {caso})` y `.corto` = `rellenar(juego.led_mensaje_corto, {caso, i: indice + 1})`; `#mensaje-casillas` (23.5.3) en el mismo recorrido que ya rellena `#mensaje-barra-lista`. `vaciarBarra` vacía LED, etiqueta y casillas (los cinco `li` en `pendiente` y vacíos). Fuera de `mensaje` no queda nada.
7. Nada de esto toca `js/juego.js`, `js/caja.js`, `js/mensaje.js`, `js/mapa.js`, `js/almacen.js`, `js/compartir.js`, el temporizador, la regla de los 3 s, `ANUNCIOS_ACTIVOS` ni los huecos de anuncio.

### 23.7.2 `js/juego.js`

**Sin cambios.** `VER_INSTRUCCIONES` ya funciona para los cuatro retos (desde `resultado` y `ya-jugado`; limpia `caja` y `mensaje`) y `VOLVER_PORTADA` desde `caja` y `mensaje` ya conserva la partida. Solo se **añaden tests** de esas transiciones con caja y mensaje (criterio 717).

## 23.8 Pantallas de apoyo de los dos juegos [D-461]

Con el alcance común heredan todo 22.9; esto es lo propio:

- **Instrucciones**: barra; carpeta con marco de madera; `p.carpeta-pestana` en el color del juego (ámbar, verde). **Modos de la caja** (`#instrucciones-modos-caja`): las tres `.modo` como tarjetas con cuerpo (22.9), la elegida con fondo `--color-reto-caja`, ✓ por CSS y borde de 4 px (se amplía a `#instrucciones-modos-caja` la regla de Imágenes). `#instrucciones-ejemplo-caja` (●◐○ con su texto para lectores): en una pastilla oscura con los iconos CSS de hoy. **Mensaje**: `#instrucciones-reglas-mensaje` con `.instrucciones-aviso-mensaje` como pastilla ámbar (22.9), `#instrucciones-puntos-mensaje` en Special Elite y `#instrucciones-ejemplo-mensaje` (decoración: papel, chincheta y círculo) con el papel `--papel-ficha` y el marco del mapa. «Open the case»: botón con cuerpo del color del juego (texto `#0b0f17`). `#instrucciones-casos-boton` («Safe No. N ▾», «Message No. N ▾») se queda (`CLAUDE.md`). R19 en toda la matriz.
- **Cargando** (mensaje): `.centrado.panel-marco` con la lupa y `cargando.texto_mensaje` (ya en la plantilla), barra bloqueada.
- **Resultado de la caja**: `#resultado-franja` panel de madera con `#resultado-aciertos` («4/8», Oswald crema), `#resultado-reto` (etiqueta verde), `#resultado-mensaje` (la frase, Special Elite) y `#resultado-sello` («CAJA ABIERTA» verde / «CAJA BLOQUEADA» rojo, sin cambios de texto). `#resultado-caja` en `#resultado-tablon` (panel): `#resultado-codigo` («El código era 3184», el texto completo lo pone main.js como hoy) con las cifras en un mini-LED ámbar (Share Tech Mono) y `#resultado-registro` con las filas `hecha` del estilo de 23.4.2 (hasta 12; en dos columnas, 1–6 y 7–12, si no caben, 15.7.4). `#resultado-rachas`: racha, mejor racha, **abiertas** (`#resultado-abiertas`, mini-LED) y cuenta atrás ámbar. `.acciones` con cuerpo (Compartir ámbar; Volver crema; Jugar un caso anterior ámbar con borde crema para distinguirlo de Compartir). La frase de medianoche («Se acabó el turno») cabe en dos líneas.
- **Resultado del mensaje**: `#resultado-aciertos` («3.782 / 5.000»), frase y sello. `#resultado-revision`: las 5 `button.miniatura[data-tramo]` con cuerpo (borde 3 px `#0b0f17`, sombra inferior) y **sus colores de tramo de hoy** (DP-179: alto `#1e5d3a`, medio `#f2a93b` con texto oscuro, bajo `#9b1c1c`): la regla de la tanda 1 que colorea por `data-estado` no se les aplica (el perito añade la de `[data-tramo]` con el alcance común y más especificidad). La lupa de la que tuvo pista, si se pinta hoy, se conserva. Abren `dialog#ficha` como hoy.
- **Ya jugado**: `.tarjeta` = panel de madera; `#ya-jugado-cuadros` de la caja (líneas 🟢🟡⚪, hasta 12 en dos columnas) y del mensaje (`filaMensaje`) en un panel LED oscuro sin cambiar su contenido ni su `role="img"`; `#ya-jugado-codigo` y la cuenta atrás en mini-LED ámbar; botones con cuerpo.
- **Error** (mensaje, `error === 'mapa'`; caja, `calendario`): `.centrado.panel-marco` con el fondo de su juego y «Reintentar» en su color; sin barra (22.3.1).
- **`dialog#ficha`** con `#ficha-mensaje`: panel de madera y botones con cuerpo (22.9); `#ficha-mensaje-texto` sobre papel `--papel-ficha` con la familia constante, `dir="auto"`, `translate="no"`, copia bloqueada y la fuente del mensaje abierto y solo esa (18.6.4, sin cambios). `#ficha-mensaje[data-verdad]` solo mientras está abierta.
- **`dialog#casos`** y **`dialog#menu-juego`**: el estilo de la tanda 1, ahora también con caja y mensaje.
- **La PNG de compartir no cambia** (no se toca `js/compartir.js`): mismos bytes con el mismo estado (criterio 746).

## 23.9 Anti-trampas y reglas que se mantienen [D-463]

- **Nombres nuevos** (neutros): ids `caja-modo`, `caja-led`, `caja-led-intento`, `mensaje-radio`, `mensaje-led`, `mensaje-led-etiqueta`, `mensaje-led-puntos`, `mensaje-casillas`; clases `logo-largo`, `logo-corto`; valor `parcial` de `data-bloqueada`; tokens de 23.2.2; test `navegador-rediseno-2`; carpeta `capturas/rediseno-2/`. Ninguno contiene `real`, `ia`, `ai`, `fake`, `dato`, `bulo`, `falso/a`, `verdadero/a`, `invent`, `falsific`, `forger` ni `made-up` (criterio 740).
- **Mensaje interceptado**: nada del idioma, de si era real o inventado, de las zonas ni de la traducción en el DOM, el almacén ni el lienzo antes de responder (`comprobarSinFugas` de `tests/navegador-mensaje.test.mjs` pasa sin cambios, también con el panel radio, el LED y las casillas, que solo llevan puntos ya obtenidos); `data-verdad` solo en `#pantalla-mensaje` durante la revelación y en `#ficha-mensaje` abierta; la fuente de cada mensaje se carga al presentarlo bajo la familia constante `mensaje-actual` y nunca la del siguiente; el texto con `dir="auto"` y `translate="no"`, sin `lang`; sin selección ni copia (CSS y oyentes de hoy); el mapa es el mismo lienzo para todos; el círculo de la pista solo tras pedirla.
- **La caja fuerte**: el código del modo jugado solo se descifra para las pistas y se revela al terminar; el del otro modo nunca; ningún id, clase ni `data-*` nuevo lleva cifras del código; el LED solo muestra intentos (`k/max`).
- **Ningún anuncio** en las partidas ni en las revelaciones; barra y menú sin huecos. Los huecos del resultado no cambian.
- **Sin scroll** en las pantallas de juego en los cinco tamaños (y 768x1024), salvo las reservas internas dichas.
- **Accesibilidad**: contraste AA (texto ≥ 4.5:1, texto grande ≥ 3:1, foco e iconos ≥ 3:1), objetivos ≥ 44 px, foco visible por encima de filetes y sombras, decoración con `aria-hidden` (LED, casillas, `#caja-modo`), los `aria-live` de hoy (`#caja-anuncio`, `#caja-aviso`, `#mensaje-anuncio`, `#mensaje-revelacion`) sin cambios, `prefers-reduced-motion` (sin `:active` animado ni transiciones; animaciones de la caja y de la barra en su fotograma final, como hoy).
- **No cambian**: reglas, datos, ofuscación, almacenes (`identifaiit.caja.v1`, `identifaiit.mensaje.v1` y sus archivos), rachas, estadísticas, textos de reglas, texto compartido, PNG, portada, Imágenes y ¿Dato o Bulo?, páginas de contenido y archivo (`npm run paginas` solo cambia `en/index.html` y `es/index.html`; `npm run creditos` no hace falta: no hay tipografías nuevas).

## 23.10 Teclado y foco

- Sin atajos nuevos. Caja: cifras, Retroceso, Enter y N (sin cambios); Mensaje: flechas, + y −, H/P, Enter y F en los heredados (sin cambios).
- Orden de tabulación (el del DOM): barra (☰, logo, idioma, ARCHIVO, ?) → caja: teclas 1…0, Notas, Borrar, Probar/Ver resultado (el título solo recibe el foco por programa, `tabindex=-1`) → mensaje: mapa, zoom + y −, Ver traducción y crédito (revelación), pista, sello, Confirmar/Siguiente. La pista queda **después** del mapa en el orden aunque en ordenador se vea arriba (es el orden del DOM de hoy; aceptado, R118: el atajo H/P sigue).

## 23.11 Textos (cronista) [D-462]

Claves **nuevas** en el grupo `juego` (inglés americano y español de España; mayúsculas por CSS):

| Clave | `en` | `es` | Límite (rellenado) |
|---|---|---|---|
| `juego.led_intento` | Attempt | Intento | 12 |
| `juego.modo_caja` | {modo} mode | Modo {modo} | 20 |
| `juego.led_mensaje` | {caso} · Points | {caso} · Puntos | 40 |
| `juego.led_mensaje_corto` | {caso} · {i}/5 | {caso} · {i}/5 | 32 |
| `juego.logo_mensaje_corto` | Message | Mensaje | 10 |

- Límites medidos con `{modo}` = el nombre de modo de la caja más largo del idioma, `{caso}` = `mensaje.caso_archivo` con `{n}` = 999 e `{i}` = 5. Los `en` son propuesta por defecto (el usuario los revisa).
- **Se reutilizan** sin cambios: `portada.reto_caja`, `portada.reto_mensaje` (logo y menú), `caja.caso`, `caja.caso_archivo`, `caja.chip`, `caja.modo_*`, `caja.registro`, `caja.notas`, `caja.borrar`, `caja.probar`, `caja.leyenda_*`, `caja.lcd_etiqueta`, `caja.tecla_*`, `caja.anim_*`, `caja.repetido`, `caja.sello_*`, `mensaje.caso`, `mensaje.caso_archivo`, `mensaje.chip_mensaje`, `mensaje.chip_puntos`, `mensaje.ficha_titulo`, `mensaje.alto_secreto`, `mensaje.consigna`, `mensaje.ayuda`, `mensaje.ayuda_corta`, `mensaje.aviso_oculta`, `mensaje.pista_boton`, `mensaje.pista_disponible`, `mensaje.pista_en_uso`, `mensaje.pista_agotada*`, `mensaje.confirmar`, `mensaje.siguiente`, `mensaje.nivel_1..4`, `mensaje.acercar`, `mensaje.alejar`, `mensaje.zoom`, todos los de la revelación y la traducción, y los del grupo `juego` de la tanda 1 (`logo_aria`, `bloqueado`, `menu*`).
- **Textos de `CLAUDE.md` que se conservan literalmente** aunque el boceto los acorte: «Pedir pista (−50 %)» / «Get a hint (−50%)» con «1 disponible» / «1 available» (no «Pista (1)»), «Confirmar origen» / «Confirm origin» (no «Confirmar»), los cuatro niveles de la barra y sus frases, «Shift's over» / «Se acabó el turno», «The alarm went off» / «Ha saltado la alarma», «Safe cracked» / «Caja abierta», «Safe locked» / «Caja bloqueada».
- **Quedan sin uso** (no se retiran, DP-239): `instrucciones.volver`, `caja.volver`, `mensaje.volver`.
- `herramientas/contenido/`: sin cambios.

## 23.12 Medidas copiadas de los bocetos (fuera de git)

**`boceto-caja.html`, ordenador 1280x800**: columna 940; rejilla `400px 1fr`, hueco 24; columna izquierda en columna con hueco 14, centrada. Panel de la cabecera: relleno 14 x 20; «CAJA N.º 11» 14 px `#4fd17a` `.2em`; «MODO NORMAL» 22 px `#f3ead6` a 4 px; LED: fondo `#1a1a1f`, borde 3 px `#2b3039`, relleno 6 x 12, «INTENTO» 13 px `#f2a93b` `.2em`, «4/8» Share Tech Mono 40 px `#f2a93b` con brillo de 8 px. Caja SVG 330 x 379 con `drop-shadow(0 10px 0 rgba(0,0,0,.45))`. Leyenda Special Elite 14 px `#c9cfd9`, iconos `#4fd17a` / `#f2a93b` / `#8f98a8`. Panel derecho: relleno 16, hueco 6; título 13 px `#a7b0bf` `.2em` con 4 px abajo; filas de 36 px, relleno 0 x 10, hueco 10, fondo `#121826`, borde 1 px `#2c3445`; número Special Elite 13 px `#8f98a8` (20 px de ancho); cifras Share Tech Mono 22 px con `letter-spacing: 10px` `#e9dcc0`; pistas Oswald 16 px, 34 px cada una; actual: fondo `#2a2010`, borde 2 px `#f2a93b`, número y cifras ámbar; vacías: borde 1 px discontinuo `#2c3445`, número `#4a5366`, «····» `#3a4254`. Teclado: 5 columnas, hueco 8, 8 px arriba; teclas de 50 px, fondo `#1e2636`, borde 3 px `#0b0f17`, sombra `0 4px 0 #05070b`, 22 px `#e9dcc0`; marcada: fondo `#3a2e12`, borde y texto `#f2a93b`; tachada: `#5d6576` con raya. Acciones: hueco 8, 4 px arriba, 54 px: Notas `#efe6d2` 15 px `flex 1`, Borrar `#8f98a8` 15 px `flex 1`, Probar código `#f2a93b` 22 px `flex 2` con sombra `0 5px 0 #8a5a10`. Barra: logo 40 px con sombra `4px 4px 0 #b07a12`.

**`boceto-caja.html`, móvil 390x844**: barra de 44 px con logo 24 px y sombra `3px 3px 0 #b07a12`; panel superior a 2 px, márgenes 12, relleno 6 x 10, hueco 10: caja 70 x 80, «CAJA N.º 11 · NORMAL» 11 px `#4fd17a` `.15em`, LCD Share Tech Mono 30 px con `letter-spacing: 6px` ámbar con brillo, LED «4/8» 22 px en caja con relleno 4 x 8. Registro a 10 px, relleno 10, hueco 4, filas de 30 px (número 11, cifras 18, pistas 14). Teclado al pie (margen inferior 22), relleno 10, hueco 8; teclas de 44 px y 19 px, hueco 6; acciones de 48 px, 13 / 13 / 17 px, `flex 1 / 1 / 1.6`, sombra de Probar `0 4px 0 #8a5a10`.

**`boceto-mensaje.html`, ordenador 1280x800**: columna 940, filas con hueco 12. Radio: fondo `#1a1a16`, borde 4 px `#3a3a32`, `inset 0 0 0 3px #4a4a40, 0 6px 0 rgba(0,0,0,.5)`, relleno 10 x 18, hueco 20; etiqueta 12 px `#4fd17a` `.2em`; LED 40 px `#7dff9e` con brillo `#4fd17a`; barra de 16 px, fondo `#1a2232`, borde 2 px `#2c3445`, tramos `#4fa173`, marcas discontinuas de 2 px que sobresalen 4 px (cruzada `#f2a93b`, las demás `#4a5366`), escala Special Elite 11 px `#8f98a8` a 6 px; Pista de 52 px, relleno 0 x 16, `#f2a93b`, 16 px. Rejilla `340px 1fr`, hueco 20, `align-items: start`; izquierda con hueco 14: ficha `#f3ecd9`, tinta `#1b1b1b`, relleno 14 x 18, `rotate(-1deg)`, sombra `0 6px 0 rgba(0,0,0,.45)`, cabecera Special Elite 12 px `#625a49` y «ALTO SECRETO» `#9b1c1c`, texto 21 px con interlineado 1,45 a 8 px; ayuda Special Elite 13 px `#c9cfd9`; Confirmar de 64 px `#1e8a4f`, texto `#f3ead6` 24 px, sombra `0 6px 0 #0d4a28`. Mapa 580 x 290, borde 4 px `#0b0f17`, `outline: 3px solid #6b4a2b`; zoom arriba a la derecha a 8 px, en columna con hueco 6, 44 x 44 `#efe6d2` 22 px. Logo 40 px con sombra `4px 4px 0 #2f7a50`.

**`boceto-mensaje.html`, móvil 390x844**: logo «MENSAJE» 24 px; radio a 2 px, márgenes 12, borde 3 px, relleno 8 x 10, hueco 6; etiqueta «N.º 6 · MENSAJE 3/5» 11 px `.15em`; LED 24 px. Ficha a 14 px (márgenes 14), texto 16 px. Mapa a 14 px, 366 x 183. Casillas a 12 px: 5 columnas, hueco 4, 36 px, Oswald 13 px; hecho `#1e5d3a`; actual con borde 2 px `#f2a93b` y texto ámbar; pendiente con borde 2 px `#2c3445` y texto `#5d6576`. Pie (margen inferior 22, hueco 8): Pista de 56 px, 15 px, `flex 1`, ámbar; Confirmar de 56 px, 19 px, `flex 2`, `#1e8a4f` con sombra `0 5px 0 #0d4a28`.

**Diferencias deliberadas con los bocetos** (todas por una regla): textos de `CLAUDE.md` enteros (pista, Confirmar) y por eso el pie del móvil al 50 %; círculo de la pista azul; tecla tachada y casilla pendiente más claras (AA); tramos de la barra con su color (21.8); niveles con nombre y sin escala numérica; consigna solo para lectores; etiqueta móvil del mensaje «MENSAJE N.º 6 · 3/5» (una sola clave con `{caso}`); barra con 8 px arriba en móvil (22.3.1); Oswald 600.

## 23.13 Criterios de aceptación (8.61)

### node --test

711. `tests/cableado-juego.test.mjs`: `RETOS_REDISENO` con los cuatro retos en orden `imagenes, afirmaciones, caja, mensaje`; `PANTALLAS_MENU` con `caja` y `mensaje`; `PANTALLAS_PARCIAL = ['caja', 'mensaje']`; `PANTALLAS_BLOQUEO` sin cambios; la zona de salto es `closest('#pantalla-caja')`.
712. `css/rediseno.css`: no queda ningún `:is(` con `[data-reto="imagenes"], [data-reto="afirmaciones"]`; todas las reglas de pantallas compartidas (`instrucciones`, `cargando`, `resultado`, `ya-jugado`, `error`, `#ficha`, `#casos`, `#menu-juego`, `#barra-juego`) empiezan por `#app[data-reto]` o por `#app[data-reto="…"]`; las reglas nuevas van tras un comentario `/* 23 */`; con Oswald solo `font-weight: 600`, con Special Elite y Share Tech Mono solo 400 (amplía 675).
713. `css/variables.css` declara los tokens de 23.2.2 con esos valores; `--ancho-juego-mensaje` pasa a `1100px` dentro de `(min-width: 1600px)`.
714. `css/componentes.css`: siguen presentes, sin cambios respecto de `main`, todos los `@keyframes` y las reglas cuyo selector contiene `data-animacion`, `data-final`, `.caja-sirena`, `.caja-puerta`, `.caja-manivela`, `.caja-guante`, `.caja-tesoro`, `.caja-luz`, `.caja-sello`, `.barra-tramo`, `.barra-marca`, `.barra-destello`, `#mensaje-barra-sello` o `#mensaje-chincheta` (test que compara esos bloques con una copia fija en `tests/fixtures/`); no queda `.instrucciones-cabecera`, `.caja-cabecera .boton-volver` ni `.mensaje-cabecera .boton-volver`.
715. `generarJuego` (en y es): `#barra-logo` con cuatro `span[data-reto-nombre]` en orden `imagenes, afirmaciones, caja, mensaje`, el de `mensaje` con `span.logo-largo` y `span.logo-corto`; ningún `.instrucciones-cabecera`; ningún `[data-accion="volver-portada"]` dentro de `#pantalla-caja` ni de `#pantalla-mensaje`; los ids que se conservan de 23.4.1 y 23.5.1 están, con sus atributos y su anidamiento (`#mensaje-barra` dentro de `#mensaje-radio`, `#mensaje-ayuda` dentro de `#mensaje-zona-ficha`, `#mensaje-zoom` dentro de `#mensaje-mapa`, `#caja-led` y `#caja-modo` dentro de `.caja-cabecera`); los nuevos existen; `#caja-led`, `#caja-modo`, `#mensaje-led`, `#mensaje-barra` y `#mensaje-casillas` llevan `aria-hidden="true"`; `#mensaje-casillas` tiene 5 `li[data-estado="pendiente"]` vacíos y sin más atributos; `.mensaje-cabecera` lleva `solo-lectores`.
716. `tests/paginas.test.mjs` (lista `vacios` del test de la caja, línea 977): además, `caja-modo`, `caja-led-intento`, `mensaje-led-puntos` y `mensaje-led-etiqueta` llegan vacíos en el HTML generado; `npm run validar -- --estricto` sin errores.
717. `tests/juego.test.mjs`: `VER_INSTRUCCIONES` desde `resultado` y `ya-jugado` de `caja` y de `mensaje` → `instrucciones` del mismo reto, con `caja: null` y `mensaje: null` y los mismos `retos`, `archivo` e `idioma`; tras él, `EMPEZAR` → `ya-jugado`. `VOLVER_PORTADA` desde `caja` sin terminar deja `retos.caja.enCurso` y desde `mensaje` en `responder` deja `retos.mensaje.enCurso` (tests de hoy, sin cambios). `CAMBIAR_IDIOMA`, `ELEGIR_CASO` y `VER_INSTRUCCIONES` desde `caja` y `mensaje` devuelven el mismo objeto.
718. `tests/textos.test.mjs`: el grupo `juego` tiene las claves de la tanda 1 más las 5 de 23.11, con los mismos marcadores en `en` y `es` y dentro de sus límites rellenados; ninguna otra clave cambia.
719. `tests/fondos.test.mjs`: sin cambios y pasando (670).

### Navegador (Playwright con `npx`, Chromium y WebKit, en y es)

**Matriz**: 5 tamaños (360x640, 390x844, 640x360, 1280x720, 1920x1080) × 2 motores × 2 idiomas sobre estas pantallas. **Caja**: instrucciones con cada modo elegido; partida en Fácil con 11 intentos hechos y el 12.º a medias (12 filas), en Normal con el aviso de código repetido y en Extremo (5 cifras); modo notas con una tecla marcada, una tachada y una usada a la vez; animación de fallo (a 300 ms y su final), abierta (a 1000 ms y su final) y bloqueada (a 500 ms y su final); caja cerrada a medianoche (resultado); resultado abierta y bloqueada con 12 filas; ya jugado con 12 líneas; menú abierto en la partida; caso anterior. **Mensaje**: instrucciones; cargando; `responder` sin chincheta, con chincheta y con la pista pedida; revelación real dentro, real fuera con 3 frases de crédito, con la traducción vista (directa e indirecta), ausente y del 5.º; barra vacía, con 4 tramos y una marca encendida, con el sello de nivel y con pleno; resultado normal y pleno; ya jugado; `dialog#ficha` de un mensaje; error del mapa; menú abierto en la partida; día heredado n.º 1 por `?fecha=2026-12-21` (sello elegido y revelación de un inventado); caso anterior. Estado preparado con el almacén, `?fecha=` en local y el lote de prueba de `npm run mensajes -- --ejemplo` cuando haga falta (como `tests/navegador-mensaje.test.mjs`). Capturas en `capturas/rediseno-2/{juego}-{pantalla}-{motor}-{idioma}-{ancho}x{alto}.png` (no se publican) y medidas en `capturas/rediseno-2/informe.json`.

720. En toda la matriz: `document.scrollingElement.scrollHeight ≤ innerHeight` y `scrollWidth ≤ innerWidth`; ninguna `.pantalla` visible con `scrollHeight > clientHeight` (salvo las reservas internas de `#caja-registro`, `#mensaje-ficha-cuerpo` con CJK en 640x360 y `#mensaje-revelacion`, que solo deslizan por dentro); ningún texto recortado ni solapado (paneles, barra, LED, ficha, mapa, casillas y botones sin solaparse).
721. **Fondo**: con `data-reto="caja"` en `instrucciones`, `caja`, `resultado`, `ya-jugado` y `error`, el `background-image` de `#app` contiene `img/ui/fondos/fondo-caja.svg` con `cover` (mensaje: `fondo-mensaje.svg`, también en `cargando`) y la petición da 200 desde `/en/` y `/es/`; ninguna petición a un origen nuevo.
722. **Columna**: en 1280x720 la barra y la sección visible miden 940 px y están centradas (± 1 px) en los dos juegos; en 1920x1080, 940 (caja) y 1100 (mensaje); en 360x640 y 390x844, el ancho menos 24 px.
723. **Barra visible** en `instrucciones`, `caja`, `resultado` y `ya-jugado` de la caja y en `instrucciones`, `cargando`, `mensaje`, `resultado` y `ya-jugado` del mensaje; oculta en `error`; el logo dice «LA CAJA FUERTE» / «THE SAFE» y «MENSAJE INTERCEPTADO» / «INTERCEPTED MESSAGE» (con el corte móvil, «MENSAJE» / «MESSAGE»), en una línea y sin cortar; su `aria-label` lleva el nombre completo.
724. **Barra parcial en la caja**: en `caja` (también durante una animación y con la caja terminada), `#barra-juego[data-bloqueada="parcial"]`; `#barra-menu` y `#barra-logo` sin `aria-disabled`; EN/ES, ARCHIVO y CÓMO JUGAR con `aria-disabled="true"` y descripción `juego.bloqueado`, y pulsarlos (ratón, Enter, Espacio) no cambia nada. El logo lleva a la portada; la tarjeta de la caja dice «Continuar» y, al tocarla, la partida se reanuda con los mismos intentos, la misma entrada y las mismas notas (`identifaiit.caja.v1` sin más cambios que los que ya guardaba hoy); con la caja ya terminada (en la animación final), el logo la deja jugada (resultado guardado, tarjeta «Ver resultado»).
725. **Barra parcial en el mensaje**: en `mensaje`, lo mismo que 724 con su regla: con el mensaje presentado y sin responder, pulsar el logo apunta la salida en `identifaiit.mensaje.v1`; volver a abrir el reto antes de 3 s lo vuelve a presentar y después de 4 s lo deja a 0 en su revelación (como hoy con «volver»); en la revelación, el logo no deja ningún mensaje a 0. Abrir y cerrar el menú durante 5 s en `responder` **no** deja el mensaje a 0 ni apunta salida.
726. **Menú en la partida**: se abre en `caja` y `mensaje` (modal, foco dentro, Esc y clic fuera lo cierran y el foco vuelve a `#barra-menu`); el juego activo con `aria-current="true"`; `#menu-juego-archivo` con `aria-disabled="true"` y sin efecto; «Portada» = logo; otro juego abre sus instrucciones (o su ya jugado o su partida a medias) y la partida de origen queda como con el logo (724, 725); con el menú abierto, las cifras, Retroceso, Enter, N, flechas, +, −, H/P y F no hacen nada en el juego.
727. **Zona de salto**: durante cada animación de la caja, un toque en el panel de la cabecera, en la caja dibujada, en el registro o en el hueco entre columnas la salta (`FIN_ANIMACION`, `data-animacion="no"` con su fotograma final); un toque en la barra no la salta.
728. **Animaciones intactas**: fallo (1200 ms), abierta (2000 ms) y bloqueada (2000 ms) con la secuencia de 15.7.3.4 (luz, manivela, guante, puerta en perspectiva, lingotes, sello, sirena con ≤ 3 destellos/s, textos), comprobadas por los estilos calculados en los instantes de la matriz; con `prefers-reduced-motion: reduce`, fotograma final al instante y ningún elemento de las dos pantallas con `animation` o `transition` de duración > 0.
729. **Panel y LED de la caja**: `#caja-titulo-caso` = «CAJA N.º n» (o «… (ARCHIVO)»); `#caja-modo` = «MODO FÁCIL|NORMAL|EXTREMO» / «EASY|NORMAL|EXTREME MODE» (oculto en móvil con alto < 700); `#caja-led-intento` = `k/max`, igual al de `#caja-chip`, y sube al probar; LED y modo fuera del árbol de accesibilidad; `#caja-chip` sigue legible por lectores; el foco va a `#caja-titulo` al entrar.
730. **Registro y teclado**: filas `hecha`, `actual` y `vacia` con los estilos de 23.4.2 y los iconos CSS; con 12 filas caben sin desplazar la pantalla en los cinco tamaños; teclas ≥ 44 x 44 (50 de alto en ordenador); `data-nota="marcada"` con borde ámbar, `tachada` con raya y texto ≥ 4.5:1, `aria-disabled` con opacidad 0,4, y las tres combinables; «PROBAR CÓDIGO» / «TRY CODE» entero, en ámbar con texto oscuro; Notas hundido con `aria-pressed="true"`.
731. **LCD**: en móvil `#caja-lcd` visible con las cifras (Share Tech Mono) y, con la caja abierta, en verde; en ordenador visualmente oculto y `.caja-lcd-dibujo` con las cifras; el texto para lectores (`caja.lcd_etiqueta`) sin cambios.
732. **Panel radio**: `#mensaje-led-puntos` = el total con `formatearMiles` y, durante la animación de la barra, igual a la cifra de `#mensaje-chip-puntos` en cada fotograma (muestreo con `MutationObserver`); `#mensaje-led-etiqueta` = «MENSAJE N.º n · PUNTOS» en ordenador y «MENSAJE N.º n · i/5» con el corte móvil; la barra conserva tramos, colores de tramo, rayado con pista, marcas, sellos de 2 s, dorado y destello (los criterios 662 de `tests/navegador-mensaje.test.mjs` pasan sin cambios).
733. **Pista**: en ordenador y en 640x360, `#mensaje-pista` se ve dentro del rectángulo de `#mensaje-radio`, a la derecha, sin solapar el LED ni la barra; en móvil, abajo a la izquierda junto a Confirmar; dice «PEDIR PISTA (−50 %)» y «1 disponible» (en inglés, «GET A HINT (−50%)» y «1 available»), sin cortar; tras usarla, desactivada con «En uso · …»; ausente en días heredados y en la revelación.
734. **Ficha, mapa y botones**: ficha en papel `#f3ecd9` girada −1°; el texto entero sin deslizar con 250 grafemas (salvo CJK en 640x360) y su tamaño dentro de los mínimos de R24; mapa con su marco, ≥ 140 px de alto en `responder` y ≥ 120 en `revelacion` y ≥ 260 de ancho; `+` y `−` de 44 x 44 dentro del mapa, arriba a la derecha; la chincheta nunca queda bajo el zoom (`chinchetaLibreDeZoom`); «CONFIRMAR ORIGEN» entero, verde, ≥ 19 px y desactivado sin chincheta.
735. **Casillas**: en 390x844, tras responder dos mensajes, `li[1..2]` en `hecho` con sus puntos, `li[3]` en `actual` con «3», `li[4..5]` en `pendiente` con «4» y «5»; ningún `li` tiene más atributos que `data-estado`; ocultas en 360x640, 640x360, 1280x720 y 1920x1080.
736. **Revelación**: sello «IDIOMA REAL» / «REAL LANGUAGE» (o «FALSIFICACIÓN» en los heredados con inventado), nombre, «Se habla en…», zonas ámbar y línea con los km en el lienzo, puntos en el color de su tramo con su cuenta, «Con pista: 932 → 466» si se usó, crédito de Tatoeba con su único enlace y «Ver traducción» funcionando, todo dentro de la columna sin deslizar la página.
737. **Heredado** (n.º 1, `?fecha=2026-12-21`): botón sello visible (abajo a la izquierda en móvil, encima de Confirmar en ordenador), F funciona, sin pista; revelación de un inventado con su sello.
738. **Nada secreto en el mensaje**: `comprobarSinFugas` (sin `data-verdad`; sin idioma, nombres, zonas ni nota en el DOM ni en el almacén; sin píxeles ámbar en el lienzo; una sola fuente pedida) en cada `responder` de la matriz, también con el menú abierto; `data-verdad` solo en la revelación y en `#ficha-mensaje` abierta; `#mensaje-texto` con `dir="auto"`, `translate="no"` y sin `lang`; seleccionar y copiar el texto no copia nada.
739. **Nada secreto en la caja**: antes de terminar, ni el DOM ni sus atributos ni el almacén contienen el código del modo jugado ni el del otro; tras terminar, solo el del modo jugado.
740. **Nombres**: `contienePalabraProhibida` y `palabraDeMensaje` falsos para todos los ids, clases, `data-*`, valores de `data-accion` y tokens de 23.9; ningún `alt` nuevo.
741. **Contraste** medido sobre el fondo real calculado: textos de paneles, LED, etiquetas, registro, teclas (también la tachada), casillas, ficha, revelación, botones y barra ≥ 4.5:1 (≥ 3:1 en texto grande: Confirmar, Probar código, logo, puntos); el logo ≥ 4.5:1 frente al píxel más claro del fondo detrás de su caja en los cinco tamaños.
742. **Foco**: recorriendo cada pantalla con Tab, cada enfocable muestra un indicador ≥ 3:1 que no tapan marcos, filetes ni sombras (también el del mapa y los de la barra desactivados).
743. **Objetivos**: todo interactivo visible mide ≥ 44 x 44 px (teclas, zoom, pista, sello, Confirmar, Siguiente, Ver traducción, botones de la barra y del menú, miniaturas).
744. **Pantallas de apoyo**: instrucciones de la caja (modos como tarjetas con cuerpo, la elegida en ámbar, ejemplo ●◐○) y del mensaje (aviso, puntos, ejemplo) sin desplazar (R19); resultado de la caja con el código en mini-LED, registro, racha, mejor racha, abiertas y cuenta atrás; resultado del mensaje con las 5 miniaturas en sus colores de tramo; ya jugado de los dos; cargando y error del mensaje; `dialog#ficha` del mensaje con el texto en papel, su fuente y la copia bloqueada; `dialog#casos` y menú con el estilo nuevo. CÓMO JUGAR en resultado y ya jugado abre las instrucciones del mismo reto y caso, y «Open the case» lleva a ya jugado.
745. **Sin anuncios** en `caja`, `mensaje` ni sus revelaciones; los huecos del resultado no cambian.
746. **PNG intacta**: los PNG de compartir de la caja (abierta, bloqueada, pleno, medianoche, caso anterior) y del mensaje (normal, pleno, con pista, caso anterior) con el mismo estado son idénticos byte a byte a los de `main`; el texto compartido no cambia.
747. **Tests de hoy**: `tests/navegador-mensaje.test.mjs` y `tests/navegador-estadisticas.test.mjs` pasan **sin cambios** (si alguno dependiera del botón «volver» retirado o del sitio de `#mensaje-ayuda`, se ajusta solo esa línea y se anota en el commit).
748. **Imágenes, ¿Dato o Bulo? y portada intactos**: `tests/navegador-rediseno.test.mjs` pasa; las capturas de sus pantallas (cinco tamaños, es) y de la portada son iguales a las de `main` antes de la tanda (≤ 0,1 % de píxeles distintos).
749. **Páginas**: tras `npm run paginas`, `git status` solo muestra cambios en `en/index.html` y `es/index.html` (además de los archivos fuente de cada tarea).

### Comandos

`npm test`, `npm run paginas`, `npm run validar -- --estricto` y la prueba con `npx serve` (móvil y ordenador) antes de dar por buena cada tarea que toque lo publicado; la matriz, con `npx --yes -p playwright node --test tests/navegador-rediseno-2.test.mjs`.

### Tests existentes que hay que revisar

- `tests/cableado-juego.test.mjs` (líneas 30–33): constantes (711).
- `tests/textos.test.mjs`: lista de claves del grupo `juego` y límites (718).
- `tests/paginas.test.mjs`: estructura de `generarJuego` (715) y lista `vacios` de la línea 977 (716).
- `tests/juego.test.mjs`: transiciones de 717 (solo tests nuevos).
- `tests/navegador-mensaje.test.mjs`: sin cambios (747); usa `#mensaje-chip`, `#mensaje-chip-puntos`, `#mensaje-zoom`, `#mensaje-lienzo`, `#mensaje-chincheta` y los `data-accion` de la sección, que se conservan.
- `tests/navegador-estadisticas.test.mjs` (225–246): pulsa `#pantalla-caja` para saltar la animación (sigue valiendo, 727) y `#caja-teclado`; sin cambios.
- `tests/navegador-rediseno.test.mjs`: sin cambios (748); si algún paso comprobara que la barra está oculta con caja o mensaje, pasa a comprobar 723.
- Nuevos: `tests/navegador-rediseno-2.test.mjs` (720–748; se salta sin Playwright como los demás de navegador) y el test de 714 (en `tests/fondos.test.mjs` o en un `tests/rediseno-css.test.mjs` nuevo).

## 23.14 Plan de tareas (9.29)

Una tarea = un commit en español, en la rama `feature/rediseno-juegos-2`, delegada de una en una y revisada antes de la siguiente. Antes de la 292 el usuario puede responder a DP-232 a DP-240 (si no, se sigue con la opción por defecto).

| # | Tarea | Agente | Depende de | Commit |
|---|---|---|---|---|
| 290 | Insertar en `docs/ESPECIFICACION.md` y `docs/DECISIONES.md` el texto de 23.16; notas de `.claude/agents/` (23.15). | coordinador | — | `docs: rediseño de la caja fuerte y del mensaje interceptado (3.13)` |
| 291 | `js/textos.js`: las 5 claves de 23.11 en los dos idiomas y tests 718. Enseñar al usuario los textos en inglés. | cronista | 290 | `docs: textos del panel de la caja y del mensaje` |
| 292 | **Lo común** (23.1.2, paso 1): alcance común en `css/rediseno.css` (sustitución mecánica y comentario de cabecera), tokens (23.2.2), variables por reto, fondos de caja y mensaje (23.2.1), columna; `#barra-logo` con los cuatro nombres y el corto del mensaje; retirar `.instrucciones-cabecera` (plantilla y CSS); pantallas de apoyo de caja y mensaje (23.8). Capturas de Imágenes y ¿Dato o Bulo? antes y después (748) y estáticas de lo nuevo en `capturas/rediseno-2/`. | perito-visual | 291 | `estilo: alcance común del rediseño y pantallas de apoyo de la caja y el mensaje` |
| 293 | `#pantalla-caja`: DOM de 23.4.1 en `herramientas/plantillas/juego.html`, CSS de 23.4.2 y R26 en los cinco tamaños con estados estáticos (12 filas, notas, aviso, las tres animaciones y sus finales); `caja` en las listas de la barra; retirar su composición heredada (23.1.3) sin tocar las reglas de animación (714). | perito-visual | 292 | `estilo: partida de La caja fuerte con cámara acorazada y teclado con cuerpo` |
| 294 | `#pantalla-mensaje`: DOM de 23.5.1, CSS de 23.5.2–23.5.3 y R27 con estados estáticos (sin chincheta, chincheta, pista, revelación con traducción, heredado, 250 grafemas); `mensaje` en las listas de la barra; retirar su composición heredada (23.1.3). | perito-visual | 293 | `estilo: partida de Mensaje interceptado con panel de radio y mapa enmarcado` |
| 295 | `js/main.js` (23.7.1): constantes, barra parcial, ARCHIVO del menú, zona de salto, LED y modo de la caja, LED, etiquetas y casillas del mensaje, limpieza; tests 711 y 717. `npm test` y prueba con `npx serve`. | agente-de-campo | 294 | `feat: barra en las partidas de la caja y el mensaje y sus marcadores` |
| 296 | `npm run paginas` y commit de `en/index.html` y `es/index.html`; tests 715 y 716; test de 714 con su copia en `tests/fixtures/`; `npm run validar -- --estricto`. | archivero | 295 | `datos: páginas del juego con el rediseño de la caja y el mensaje` |
| 297 | `tests/navegador-rediseno-2.test.mjs` (720–748) y matriz de capturas en `capturas/rediseno-2/`; repetir `navegador-mensaje`, `navegador-estadisticas` y `navegador-rediseno`. Informe de cada fallo a su responsable (perito-visual para composición y contraste; agente-de-campo para lógica). | agente-de-campo | 296 | `test: rediseño de la caja y el mensaje en navegador` |
| 298 | Revisión de 23.9 (nombres, nada secreto en el mensaje y la caja, una sola fuente, `data-verdad`), de 724–727, 738–739 y 746–748, y de que las animaciones y la PNG no cambian. | asuntos-internos | 297 | — (no edita) |
| 299 | Usuario: probar con `npx serve` en móvil y ordenador; sin merge a `main` hasta su visto bueno. | usuario | 298 | — |

Orden: 290 → 291 → 292 → 293 → 294 → 295 → 296 → 297 → 298 → 299. Sin cambios de datos ni migración de almacenes. El archivero no toca los créditos (no hay tipografías nuevas). El cronista solo interviene en la 291.

## 23.15 Riesgos y cambios fuera de docs/

- **R117. `display: contents`** en `.caja-cabecera` (pasa de `<header>` a `<div>`), `#caja-escena`, `#caja-panel`, `#mensaje-acciones` y `#mensaje-zona-mapa`: ninguno tiene rol ni nombre, así que no se pierde semántica (como R111); los marcos los dibujan pseudo-elementos de la rejilla, con `pointer-events: none`.
- **R118. Pista fuera de su sitio del DOM** en ordenador (se ve en el panel radio y se tabula tras el mapa): aceptado (23.10); el atajo H/P sigue.
- **R119. Fácil con 12 filas** y la barra en 360x640 y 640x360: por eso la leyenda y el modo salen antes; si aun así no cabe, R13 dentro del registro (nunca en la pantalla).
- **R120. Especificidad** al quitar el alcance T1: se conserva (1,1,0) y se retiran las reglas de composición heredadas para que no queden propiedades sueltas; las de animación no se tocan (714).
- **R121. Textos largos del pie del mensaje en móvil** («PEDIR PISTA (−50 %)» + «1 disponible» y «CONFIRMAR ORIGEN» en ≈ 168 px cada uno a 360 px): se reparte al 50 % y el título de la pista puede ir en dos líneas; si no cupiera, se acorta con el cronista y cambiando antes `CLAUDE.md` (DP-234), nunca se corta.
- **R122. Menú en `responder`**: un jugador podría pensar que abrir el menú cuenta como salir; no cuenta (725). El aviso de las instrucciones no cambia.
- **`CLAUDE.md`**: ningún cambio obligatorio.
- **`.claude/agents/`** (antes de delegar): `perito-visual.md` (alcance común, R26 y R27, marcos por pseudo-elementos, no tocar las reglas de animación, textos de `CLAUDE.md` enteros), `agente-de-campo.md` (barra parcial, zona de salto, LED en el mismo fotograma que el contador), `cronista.md` (5 claves), `asuntos-internos.md` (23.9, 724–727, 738–739, 746).

## 23.16 Texto para insertar en `docs/ESPECIFICACION.md` y `docs/DECISIONES.md`

(El inspector no tiene herramienta de edición parcial para esos dos archivos, que son grandes; como en 22.16, lo inserta el coordinador en la tarea 290.)

**`docs/ESPECIFICACION.md`**, al principio: la línea «> **Versión 3.12, del 2026-12-23** [D-429]. …» pasa a «> **Cambios de la 3.12, del 2026-12-23** [D-429]. …» y antes de ella se pone:

> **Versión 3.13, del 2026-12-23** [D-452]. Parte de la 3.12 y rediseña, a petición del usuario, **las pantallas de juego de La caja fuerte y Mensaje interceptado** (tanda 2) con el sistema común de la tanda 1: alcance común `#app[data-reto]` para los cuatro juegos [D-453], fondos de cámara acorazada y sala de escuchas, tokens y columna [D-454], **barra en las dos partidas con el menú y el logo activos** (sustituyen al «volver» de hoy) y EN/ES, ARCHIVO y CÓMO JUGAR desactivados [D-455, D-456], caja con panel «Caja n.º X · Modo», LED de intentos, registro enmarcado y teclado con cuerpo [D-457, D-458], mensaje con panel de radio (LED de puntos, barra hacia 5.000 y pista), ficha en papel, mapa enmarcado y casillas de puntos [D-459], composiciones R26 y R27 [D-460], pantallas de apoyo [D-461] y 5 textos nuevos [D-462]; reglas, datos, almacenes, animaciones, mapa, PNG, portada y los otros dos juegos sin cambios [D-463]; criterios 711–749 y tareas 290–299 [D-464]. Sin requisito en `CLAUDE.md`. Detalle en `docs/especificacion/23-rediseno-juegos-2.md`.

Y en la tabla del índice, tras la fila de `22-rediseno-juegos.md`:

> | `docs/especificacion/23-rediseno-juegos-2.md` | **[3.13] 23.** Rediseño visual de las pantallas de juego, tanda 2 (La caja fuerte y Mensaje interceptado): alcance común para los cuatro juegos y plan seguro, fondos y tokens, barra parcial y menú en las partidas, cabeceras retiradas, DOM nuevo de `#pantalla-caja` y `#pantalla-mensaje` con los ids que se conservan, estilo (LED, registro, teclado con cuerpo, panel de radio, ficha, mapa, casillas), composiciones R26 y R27, lógica mínima de main.js, pantallas de apoyo, anti-trampas, textos (5 claves de `juego`), medidas copiadas de los bocetos, criterios 711–749, tareas 290–299 y riesgos R117–R122. **Manda sobre 15.7.3 (salvo las animaciones), 15.7.4, 18.6.3, 18.6.4, 18.6.6, 21.8.4 y lo de 22 que dejaba caja y mensaje como estaban.** |

**`docs/DECISIONES.md`**, al final:

> ### 2026-12-23 · Versión 3.13: rediseño visual de las pantallas de juego, tanda 2 (pedido del usuario; sube versión)
>
> - D-452 · **Especificación 3.13** (`docs/especificacion/23-rediseno-juegos-2.md`). Sube versión: cambia lo que ve el jugador en todas las pantallas de juego de La caja fuerte y Mensaje interceptado y les añade la barra y el menú. Solo visual: sin cambios de reglas, datos, almacenes, rachas, textos de reglas, animaciones, mapa, compartir ni PNG. Sin requisito en `CLAUDE.md`. Rama `feature/rediseno-juegos-2`, sin merge hasta el visto bueno.
> - D-453 · **Alcance común**: el alcance T1 de `css/rediseno.css` pasa a `#app[data-reto]` (misma especificidad, sustitución mecánica) y `RETOS_REDISENO` tiene los cuatro retos; sin atributo nuevo en `#app`. Plan seguro: primero lo común y las pantallas de apoyo, luego cada partida con su alta en la barra, luego la lógica. Se retiran de `componentes.css` las reglas de composición heredadas de las dos partidas; las de animación no se tocan.
> - D-454 · **Fondos, tokens y columna**: `fondo-caja.svg` y `fondo-mensaje.svg` (ya optimizados, fieles a los bocetos, ≈ 1,6 y 2,9 KB) se usan en instrucciones, partida, resultado, ya jugado, error y, en el mensaje, cargando; reserva `#11151d` y `#080c0a`. Tokens de LED, radio, papel, teclado, registro y botones. Columna de 940 px en los dos; el mensaje a 1100 px desde 1600 px de ancho para dar ancho al mapa.
> - D-455 · **Barra en las partidas** (`data-bloqueada="parcial"`): en `caja` y `mensaje`, ☰ y logo activos (logo = `VOLVER_PORTADA`, lo mismo que el «volver» de hoy: la caja se reanuda; en el mensaje se apunta la salida y más de 3 s lo dejan a 0) y EN/ES, ARCHIVO y CÓMO JUGAR desactivados (sus eventos no se aceptan ahí). Abrir el menú no penaliza. ARCHIVO del menú desactivado en la partida. Con el menú abierto no hay teclas del juego.
> - D-456 · **Cabeceras**: `.caja-cabecera` pasa a ser el panel «Caja n.º X · Modo» sin botón volver (se conserva `#caja-titulo`, destino del foco); `.mensaje-cabecera` queda solo para lectores (título y chip); `.instrucciones-cabecera` se retira. El «Volver» de resultado y ya jugado se queda.
> - D-457 · **DOM de la caja**: panel con `#caja-titulo-caso`, `#caja-modo` y LED `#caja-led-intento` («INTENTO 4/8»); escena y panel con sus ids de hoy; la ilustración y sus animaciones sin cambios; `#caja-lcd` visible en móvil; marcos por pseudo-elementos donde los contenedores van con `display: contents`; tocar cualquier punto de la sección salta la animación.
> - D-458 · **Teclado y acciones con cuerpo**: teclas de 50/44 px con marcada (ámbar) y tachada (gris con raya, aclarado para AA) del modo notas actual; Notas hundido al estar activo; Borrar gris; «Probar código» ámbar con texto oscuro (antes rojo).
> - D-459 · **DOM del mensaje**: panel radio `#mensaje-radio` con LED de puntos (`#mensaje-led-puntos`, escrito en el mismo fotograma que `#mensaje-chip-puntos`), la barra de puntos de hoy movida dentro y la pista a la derecha (colocada por la rejilla con `#mensaje-acciones` en `display: contents`); ficha en papel `#f3ecd9`; ayuda bajo la ficha; mapa enmarcado con el zoom dentro; casillas de puntos `#mensaje-casillas` (aria-hidden, solo `data-estado`, todas verdes) en móvil alto.
> - D-460 · **Composición**: R26 (caja: dos columnas de 400 px + 1fr en ordenador, panel único con caja pequeña y LCD en móvil, registro a la derecha en apaisado bajo; caben 12 filas) y R27 (mensaje: radio arriba, ficha de 340 px y mapa en ordenador, una columna con pista y Confirmar al pie en móvil), con su orden de compresión y sus mínimos (mapa ≥ 140 px, objetivos ≥ 44 px).
> - D-461 · **Pantallas de apoyo** de los dos juegos con el sistema común: modos de la caja como tarjetas con cuerpo, resultado de la caja con código en mini-LED y registro, resultado del mensaje con miniaturas en sus colores de tramo, ya jugado, cargando, error y diálogos.
> - D-462 · **Textos nuevos** (grupo `juego`): `led_intento`, `modo_caja`, `led_mensaje`, `led_mensaje_corto`, `logo_mensaje_corto`. Los textos que fija `CLAUDE.md` (pista, «Confirmar origen», niveles, frases de la caja) se conservan enteros.
> - D-463 · **No cambian**: animaciones de la caja y de la barra, paleta y comportamiento del mapa (pista azul), colores de tramo de la barra y del resultado, almacenes, PNG, texto compartido, portada, Imágenes y ¿Dato o Bulo? y páginas.
> - D-464 · **Verificación**: matriz Playwright (Chromium y WebKit, en y es, cinco tamaños) con capturas en `capturas/rediseno-2/`, criterios 711–749 y tareas 290–299.
>
> ### Decisiones pendientes nuevas (3.13)
>
> - DP-232 · En las partidas de la caja y del mensaje, CÓMO JUGAR, ARCHIVO y EN/ES están desactivados. Alternativa: CÓMO JUGAR abriría las instrucciones conservando la partida (evento nuevo en `juego.js`).
> - DP-233 · El logo de la barra es crema con la sombra del juego (como los bocetos); el ámbar y el verde van en botones, pestaña y LED. Alternativa: texto del logo en `#f2a93b` / `#4fa173`.
> - DP-234 · La pista dice «Pedir pista (−50 %)» con «1 disponible» y el botón «Confirmar origen» va entero también en móvil (textos de `CLAUDE.md`), no «🔎 Pista (1)» ni «Confirmar» del boceto. Alternativa: acortarlos cambiando antes `CLAUDE.md`.
> - DP-235 · El círculo de la pista sigue azul en el mapa, no ámbar como en el boceto, para no confundirse con las zonas válidas. Alternativa: ámbar con trazo discontinuo.
> - DP-236 · Las casillas de puntos solo se ven en móvil con alto ≥ 700 y todas en verde (sin color de tramo). Alternativa: también en ordenador bajo el mapa, o con el color de su tramo.
> - DP-237 · La barra conserva los nombres de los niveles y no lleva la escala 0…5.000 del boceto. Alternativa: añadir la escala numérica en ordenador.
> - DP-238 · La consigna («¿De dónde viene este mensaje?…») pasa a solo lectores; se ve la ayuda bajo la ficha. Alternativa: mantenerla visible en ordenador.
> - DP-239 · `instrucciones.volver`, `caja.volver` y `mensaje.volver` quedan sin uso. Alternativa: retirarlas (y sus tests).
> - DP-240 · Las teclas tachadas y las casillas pendientes usan `#8f98a8` en vez del `#5d6576` del boceto, por contraste AA. Alternativa: el gris del boceto, aceptando que no llega a AA.
