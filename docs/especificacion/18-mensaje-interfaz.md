# identifAI-it: especificación técnica, versión 3.7 · 18. Mensaje interceptado, fase 2: interfaz

Parte de la especificación **3.7** (índice en `docs/ESPECIFICACION.md`) [D-348]. Recoge el encargo del usuario del 2026-12-18 (rama `feature/mensaje-datos`, **sin merge a `main`**): la interfaz de **Mensaje interceptado / Intercepted message** (id `mensaje`), su modo de prueba local, el resultado, compartir y los créditos. La fase 1 (datos y herramientas) está en la sección 17 y ya está implementada.

**Sube versión (3.6 → 3.7)**: cambia lo que ve el jugador (pantallas, reglas de partida, almacenes, compartir) y lo que fija `CLAUDE.md`. Requisito previo **P17** (18.16): el coordinador aplica en `CLAUDE.md` el texto de 18.16 antes de delegar la tarea 218.

**Manda sobre** (donde difieran, solo en lo que toca a Mensaje interceptado): 17.1 (lanzamiento: los datos se publican en el mismo commit que la fecha, 18.1.1), 17.11 (lo que dejaba libre para la fase 2), 15.7.1 y 16.4.2 (tarjeta 04), 16.1.1 y 16.3.1 (pedido y series con `mensaje`), 1.1 a 1.4 y 2.1 a 2.3 (pantalla, eventos y ganchos nuevos), 0.1 (enlace externo de los créditos de Tatoeba, 18.10.1) y 14.3 (PNG de Mensaje interceptado). **Sin cambios**: Images, Fact or Fake, La caja fuerte, sus datos y almacenes, hora de Madrid, anuncios, CSP y archivo público (la fase 3, archivo de Mensaje interceptado, no está aquí).

Vocabulario de esta sección:
- **Mensaje**: cada uno de los 5 textos del día; posición `i` de 0 a 4 (en pantalla, 1 a 5). **Caso de mensajes** o **Mensaje n.º N**: los 5 de un día.
- **Presentado**: el texto del mensaje actual está pintado con su fuente y el jugador puede responder (`activo`).
- **Selección**: lo que el jugador ha elegido y aún no ha confirmado: chincheta (`{tipo: 'punto', lat, lon}`) o sello (`{tipo: 'sello'}`).
- **Respuesta**: la selección confirmada, o `{tipo: 'ausente'}` si salió del mensaje más de 3 s (18.2.4).
- **Zona**: países de `ficha.p` y círculos de `ficha.c` (17.2.3). **Punto válido más cercano**: el punto de la zona más cercano a la chincheta (18.4.1).
- **Tramo** de unos puntos: `alto` (≥ 750), `medio` (250–749), `bajo` (< 250).

---

## 18.1 Lanzamiento y prueba local [D-349, D-350]

### 18.1.1 Sin fecha no se publica nada del reto

Mientras `LANZAMIENTOS` (`js/diario.js`) no tenga la entrada `mensaje`:
- La tarjeta 04 de la portada sigue como hoy: `aria-disabled="true"`, `data-proxima="si"`, sello «PRÓXIMAMENTE» / «COMING SOON», estado `portada.proximamente`, sin número (`#reto-mensaje-numero` vacío) y sin botón de casos anteriores. `ABRIR_RETO {reto: 'mensaje'}` no hace nada porque `retos.mensaje.caso === null`.
- No existe `data/mensajes/` ni `fonts/mensajes/` en el repositorio (ni `fonts/OFL-noto.txt`); `validar` lo exige (18.11.4).
- Ninguna página de contenido, de créditos, del archivo ni el sitemap habla de Mensaje interceptado más allá de lo que ya hay hoy (18.11.2). Los créditos de Tatoeba, CLDR, Glottolog, Natural Earth y Noto no se publican.
- `?probar=mensaje` solo funciona en un host local (18.1.2); en cualquier otro host se ignora por completo (no cambia la fecha, ni los almacenes, ni la tarjeta).
- El juego publicado sí lleva, **inerte**, el código de la interfaz: el marcado de `#pantalla-mensaje`, su CSS, `js/mapa.js`, las funciones nuevas y los textos. No contiene ningún mensaje, idioma, zona ni nota: no es un dato del reto [DP-176].
- **`data/mapa.json`** ya está en la rama y es neutro (el mismo mapamundi para todos los mensajes, 17.2.4). Es el **único archivo del reto que existe sin fecha**. El juego lo carga desde `data/mapa.json` (también en la prueba local). El juego publicado no lo pide nunca antes del lanzamiento (solo al empezar una partida de mensajes, que no puede existir sin caso) [DP-175: alternativa, sacarlo del repositorio y regenerarlo al publicar el lote real].

**El lanzamiento** (cuando el usuario dé la fecha), en un único commit en la rama y luego en `main`: el agente-de-campo añade `mensaje: 'AAAA-MM-DD'` a `LANZAMIENTOS` y `mensaje: 'mensajes'` a `SERIES` (fecha posterior al commit); el archivero ejecuta `npm run mensajes` (ya hay "días nuevos", 17.1), el usuario revisa la página, `--revisado` publica `data/mensajes/1..N.json`, `fonts/mensajes/` y `fonts/OFL-noto.txt`; `npm run paginas` y `npm run creditos` publican los créditos y el contenido condicionado; `npm run validar -- --estricto` sin errores. Así nunca hay fecha sin datos ni datos sin fecha (sustituye a "con `data/mensajes/1.json` ya publicado" de 17.1).

### 18.1.2 Prueba local: `?probar=mensaje&fecha=AAAA-MM-DD`

Función pura nueva en `js/mensaje.js`:

```js
export const PRUEBA_MENSAJE = Object.freeze({ lanzamiento: '2026-12-21', dias: 7, carpeta: 'capturas/mensajes/ejemplo/' });
export function pruebaMensaje(search, hostname, lanzado) // → {lanzamiento, dias, carpeta, fecha} | null
```

- Activa solo si **las tres** se cumplen: `HOSTS_LOCALES.includes(hostname)` (`localhost`, `127.0.0.1`, `[::1]`, la constante de `js/diario.js`); `new URLSearchParams(search).get('probar') === 'mensaje'`; y `lanzado === false` (`LANZAMIENTOS.mensaje` no existe: tras el lanzamiento la prueba se cierra y se usa la previsualización normal con `?fecha=` y los datos reales). Si no, `null` y main.js se comporta exactamente como sin el parámetro.
- `fecha` = `fechaPrevisualizada(search, hostname)` si es válida; si no, `PRUEBA_MENSAJE.lanzamiento` (n.º 1).
- **Mapa fecha → n**: `n = numeroDelDia(fecha, PRUEBA_MENSAJE.lanzamiento)` (días desde el 2026-12-21 + 1). Del 2026-12-21 (n.º 1) al 2026-12-27 (n.º 7) hay caso. Antes del 2026-12-21, `n = null`: la tarjeta sale «Próximamente» con "Mensaje n.º 1 · 21 dic 2026". Después del 2026-12-27 (n ≥ 8), el archivo no existe (404) y la tarjeta sale "Sin caso hoy" [DP-178].
- **Fecha efectiva**: la prueba fija la fecha efectiva (`hoy()`) a `fecha` **para todo el juego**, como la previsualización `?fecha=` (D-68): Images, Fact or Fake y la caja muestran lo que toque ese día (o "Sin caso hoy"). Sus almacenes van en memoria, como en la previsualización.
- **Datos de la prueba**: `{carpeta}data/mensajes/{n}.json` y `{carpeta}fonts/mensajes/{id}.woff2`, resueltos desde la raíz del sitio (`deRaiz`), es decir `capturas/mensajes/ejemplo/…`. `capturas/` está en `.gitignore`: `npx serve` lo sirve en local y GitHub Pages nunca lo tiene. El mapa sigue siendo `data/mapa.json`. Los escribe `npm run mensajes -- --ejemplo` (18.11.1).
- **Almacén de la prueba** (sin tocar el real): claves aparte en `localStorage`, `identifaiit.prueba.mensaje.v1` e `identifaiit.prueba.mensaje.archivo.v1` (misma forma que 18.7), para poder probar recargar y reanudar. Nunca se escribe `identifaiit.mensaje.v1` ni `identifaiit.mensaje.archivo.v1` con la prueba activa. El oyente `storage` atiende esas dos claves en la prueba. Para empezar de cero, se borran a mano (o Playwright parte de un almacén vacío).
- **Tarjeta**: con la prueba activa y caso, la tarjeta 04 se activa como cualquier otra (18.6.1). Casos anteriores: `?probar=mensaje&fecha=2026-12-24&reto=mensaje&caso=2` (n.º 2 < n.º 4), y desde el desplegable de las instrucciones.
- **Aviso**: `#aviso-previsualizacion` muestra `rellenar(avisos.prueba_mensaje, {n, fecha: formatearFecha(fecha, idioma)})` en lugar de `avisos.previsualizacion`. `<meta name="robots">` como en la previsualización (noindex).
- Si `{carpeta}data/mensajes/{n}.json` no existe (no se ha ejecutado `--ejemplo`), la tarjeta sale "Sin caso hoy" y main.js escribe en la consola: "Prueba de Mensaje interceptado: falta capturas/mensajes/ejemplo/data/mensajes/{n}.json; ejecuta npm run mensajes -- --ejemplo." (en español: es un mensaje interno).

### 18.1.3 Número del caso de mensajes en main.js

- `lanzamientoMensaje` = `prueba?.lanzamiento ?? LANZAMIENTOS.mensaje ?? null` (variable de main.js, fijada al arrancar).
- `nHoyMensaje = numeroDelDia(hoy(), lanzamientoMensaje)`; `fechaMensaje(n) = fechaDelDia(lanzamientoMensaje, n)`.
- Antes del lanzamiento, `serieDeReto('mensaje')` sigue siendo `null` (no hay entrada en `SERIES`): main.js trata `mensaje` **explícitamente** (`nHoyDe('mensaje') → nHoyMensaje`) y no depende de `SERIES` para este reto.

---

## 18.2 Reglas de la partida (literales del encargo; no se cambian) [D-351, D-352]

### 18.2.1 Básicas
- 5 mensajes al día, sin modos ni temporizador. Numeración propia "Mensaje n.º N" / "Message No. N". Racha propia.
- En cada mensaje el jugador elige **una** de dos cosas: clavar una chincheta en el mapa (que puede mover antes de confirmar) o marcar el sello «Falsificación». Elegir una **deselecciona** la otra: marcar el sello quita la chincheta (no se recuerda su posición); clavar o mover la chincheta (clic, toque o flecha) quita el sello. «Confirmar origen» solo está activo con una de las dos elegida y el mensaje presentado.
- Puntuación: `puntuarMensaje` de `js/mensaje.js` (17.4), sin cambios: máximo 1.000 por mensaje y 5.000 al día.
- El texto no se puede seleccionar ni copiar (freno casual, como Fact or Fake).
- Un intento al día. Se gasta al **empezar la partida** (al entrar en la pantalla `mensaje` tras cargar el mapa, 18.3.3), nunca al ver las instrucciones. Recargar, volver a la portada o cambiar de idioma no permite repetir. El intento, la racha y el progreso son comunes a los dos idiomas (el texto y la ficha son los mismos en los dos; solo cambian los nombres y la nota, que van dentro de la ficha en `en` y `es`).

### 18.2.2 Coordenadas
- Un clic o toque se convierte a `{lat, lon}` con la inversa de la proyección (18.5.1) y se guarda con **2 decimales**: `redondearPunto({lat, lon})` = `lat` redondeada a 2 decimales y limitada a [−90, 90]; `lon` redondeada a 2 decimales y pasada por `normalizarLon` (así 180 → −180). Es lo que se puntúa, lo que se guarda y lo que se dibuja.
- Los puntos en el océano valen (se mide la distancia a la zona). Un toque **fuera del contorno** del mapamundi (las esquinas del lienzo) se ignora: no clava ni mueve nada. Un toque en la línea de un polo da `lat = ±90` y la longitud del punto tocado: vale como cualquier otro.

### 18.2.3 Teclado (en los dos idiomas)
Con la pantalla `mensaje` visible, sin diálogo abierto y sin Ctrl, Alt ni Meta (Mayúsculas sí se admite en `+`):

| Tecla | Fase `responder` (con el mensaje presentado) | Fase `revelacion` |
|---|---|---|
| ↑ ↓ ← → | Si no hay chincheta, la clava en el **centro de la vista** (o en `(0, 0)` si el centro cae fuera del contorno); si la hay, la mueve `pasoTeclado(zoom)` grados (18.5.2): ↑↓ en latitud (limitada a ±90), ←→ en longitud (con vuelta por el antimeridiano). Quita el sello. Si la chincheta sale de la vista, la vista se desplaza para centrarla. | Desplazan la vista (paso = ¼ del ancho visible). |
| `+`, `=`, `NumpadAdd` | Acercar ×2, centrado en la chincheta si la hay y está a la vista; si no, en el centro de la vista. | Igual. |
| `-`, `NumpadSubtract` | Alejar ×2, igual. | Igual. |
| `F` | **Alterna** el sello: lo marca (y quita la chincheta) o lo desmarca [DP-187]. | — |
| `Enter` | Confirma si hay selección (si no, nada). | Siguiente mensaje (o "Ver resultado" en el 5.º). |

- Las teclas se atienden a nivel de documento (como R/I en Images), tenga el foco donde lo tenga dentro de la pantalla. Antes de estar presentado el mensaje (`activo` falso) solo funcionan `+` y `−`.
- **Tab** recorre, en este orden: "Todos los expedientes" (volver), el mapa (`#mensaje-mapa`, enfocable), `+`, `−`, el sello y "Confirmar origen" (o "Siguiente mensaje" en la revelación; en la revelación de un real, antes, los enlaces del crédito). El foco es siempre visible (anillo ámbar de 3 px, contraste AA).

### 18.2.4 Salir del mensaje sin responder (regla de los 3 s) [D-351, DP-177]
"Ocultar la pestaña más de 3 s durante un mensaje sin responder = 0 en ese mensaje (como en ¿Dato o Bulo?)". Se aplica así:
- Solo con un mensaje **presentado y sin confirmar** (`fase === 'responder'` y `activo`). Antes de presentarlo (cargando su fuente) y en la revelación, salir no tiene efecto.
- **Pestaña oculta** (`visibilitychange`): como Fact or Fake (D-115): al ocultarse, main.js apunta `{perf, fecha, indice}` en memoria y, además, guarda en el almacén `salida = Date.now()` (por si la pestaña se cierra oculta). Al volver, `medirOculta`; `VOLVIO {ocultoMs, indice}`; si `ocultacionEsFallo(ocultoMs)` (más de `OCULTA_MAX_MS = 3000`), el mensaje queda **a 0** con `respuesta: {tipo: 'ausente'}` y pasa a su revelación (18.3.3); si no, sigue igual y main.js borra `salida` del almacén.
- **Recargar, cerrar la pestaña o volver a la portada** con el mensaje presentado: la misma regla. main.js guarda `salida = Date.now()` en `pagehide` y al pulsar "Volver" (`VOLVER_PORTADA`). Al reanudar la partida (al pulsar la tarjeta, antes de cargar el mapa), `resolverAusenciaMensaje(datos, fecha, ahora)` (18.7.3): si `ahora − salida ≤ 3000`, se sigue en el mismo mensaje (se vuelve a presentar); si no (o si `salida` es `null` porque no se pudo guardar), el mensaje queda a 0 y la partida se reanuda **en su revelación**.
- Al empezar, se avisa: en las instrucciones (recuadro de aviso) y en la partida sobre la ficha del mensaje 1 (`mensaje.aviso_oculta`), anunciado una vez por `#mensaje-anuncio`.
- Lo que se ve: la revelación normal del mensaje (idioma o falsificación, zonas, nota), sin chincheta (la selección sin confirmar se descarta), con la banda `mensaje.oculta` ("Saliste de la página más de unos segundos: 0 puntos.") en lugar del título de acierto, y 0 puntos.
- El reloj del sistema se puede manipular: freno casual (R80).

### 18.2.5 Medianoche
- Durante la partida, `MEDIANOCHE` no hace nada (como `caso` y `caja`): la partida sigue con los datos cargados y su fecha.
- Al cargar el juego, una partida `en_curso` de un día ya pasado (Madrid) se cierra: los mensajes sin responder cuentan 0 (`{tipo: 'ausente'}`) y la partida queda `terminada` (cuenta para la racha, como la caja). Las partidas de casos anteriores no se cierran (se reanudan cuando se vuelvan a abrir).

---

## 18.3 Pantallas, estado y eventos (`js/juego.js`, agente-de-campo) [D-351]

### 18.3.1 Pantallas

| Pantalla | Con `reto === 'mensaje'` |
|---|---|
| `portada` | Tarjeta 04 activa si hay caso (18.6.1). |
| `instrucciones` | Briefing, normas con el aviso de los 3 s y la puntuación, desplegable "Mensaje n.º N ▾" (18.6.2). Sin modos. |
| `cargando` | **Nueva para este reto**: carga y decodifica `data/mapa.json` (texto `cargando.texto_mensaje`). No gasta el intento. |
| **`mensaje`** | **Nueva**: la partida, con dos fases: `responder` y `revelacion` (18.6.3). |
| `resultado`, `ya-jugado` | Variante de mensajes (18.6.4). |
| `error` | Con `error: 'mapa'` si el mapa no carga (texto `errores.mapa`, "Reintentar" vuelve a `cargando`). |
| `sin-casos` | Cuando **ninguno de los cuatro** retos tiene caso. |

`cuenta-atras`, `caso` y `caja` no se usan con este reto.

### 18.3.2 Estado (añadidos a 1.2 y 15.4.2)

```js
{
  reto: 'mensaje',                  // 'imagenes' | 'afirmaciones' | 'caja' | 'mensaje'
  retos: {
    …,
    mensaje: {
      caso: { n, fecha, clave, textos: [5 bloques], fichas: [5 bloques] } | null,
      jugado: false,
      enCurso: null | { respuestas: [5], puntos: [5] }   // partida en_curso guardada (18.7)
    }
  },
  mensaje: null | {                 // solo en las pantallas 'mensaje', 'resultado' y 'ya-jugado' del reto
    indice: 0,                      // 0..4
    fase: 'responder',              // 'responder' | 'revelacion'
    respuestas: [null, null, null, null, null],  // {tipo:'punto',lat,lon} | {tipo:'sello'} | {tipo:'ausente'} | null
    puntos: [null, null, null, null, null],      // enteros 0..1000 | null
    seleccion: null,                // {tipo:'punto',lat,lon} | {tipo:'sello'} | null (sin confirmar; solo en responder)
    activo: false,                  // el texto del mensaje actual está presentado
    texto: null,                    // {fuente, texto} del mensaje actual, descifrado al entrar en él; null en resultado/ya-jugado
    ficha: null,                    // ficha del mensaje actual, SOLO en revelacion
    cercano: null,                  // {punto, km, dentro, zona} SOLO en la revelación de un real con chincheta (18.4.1)
    motivo: null                    // 'oculta' | null
  }
}
```

- `copiarCaso` con `mensaje`: `{n, tema: null, pruebas: null, textos: null, clave, fichas: null, bloque: null}`. Los bloques ofuscados se quedan en `retos.mensaje.caso` y solo los lee `transicionMensaje`.
- **No fugas en el estado**: fuera de la revelación, `ficha` y `cercano` son `null`; `texto` solo tiene el mensaje actual; el estado nunca guarda más de un texto ni más de una ficha descifrados. `JSON.stringify(estado)` en `responder` no contiene el nombre del idioma, el ISO, los países, los círculos ni la nota del mensaje actual ni de ningún otro (criterio 530).
- `respuestas` y `puntos` van "en prefijo": las posiciones `< k` están llenas y las `≥ k` son `null` (`k` = mensajes respondidos).
- El mapa decodificado (`paises`, un `Map`) **no** va en el estado: main.js lo guarda en una variable y lo pasa en el evento `MENSAJE_CONFIRMAR`.

### 18.3.3 Eventos y transiciones (filas nuevas o cambiadas de 1.3, 15.4.3 y 16.3.3)

| Estado | Evento | Condición | Siguiente / efecto |
|---|---|---|---|
| `iniciando` | `CARGADO {retos, reto, archivo, abrir}` | los cuatro `caso` son `null` | `sin-casos`. |
| `iniciando` | `CARGADO` | si no | Como 16.3.3; si el reto pedido no tiene caso, el primero con caso en el orden `imagenes`, `afirmaciones`, `caja`, `mensaje`. |
| `portada` | `ABRIR_RETO {reto: 'mensaje'}` | sin caso | el mismo objeto (tarjeta `aria-disabled`). |
| `portada` | `ABRIR_RETO {reto: 'mensaje'}` | `jugado` | `ya-jugado` (mensajes), con `mensaje` = la partida guardada en solo lectura (main.js la pone al pintar, 18.6.4). |
| `portada` | `ABRIR_RETO {reto: 'mensaje'}` | `enCurso` | **`cargando`** con `reto: 'mensaje'` (reanudación; el intento ya está gastado). main.js resuelve la ausencia antes (18.2.4) y carga el mapa. |
| `portada` | `ABRIR_RETO {reto: 'mensaje'}` | si no | `instrucciones` (no gasta el intento). |
| `instrucciones` | `EMPEZAR` | `reto === 'mensaje'`, con caso, `jugado` | `ya-jugado`. |
| `instrucciones` | `EMPEZAR` | `reto === 'mensaje'`, con caso, no jugado | **`cargando`** (no gasta el intento todavía). |
| `cargando` | `MAPA_LISTO {fecha, enCurso, revelar}` | `reto === 'mensaje'` y hay caso | **`mensaje`**. Con `enCurso` (el del evento si es válido; si no, `retos.mensaje.enCurso`): `mensaje = reanudarMensaje(enCurso, {revelar})` (18.4.1). Sin él: `mensaje = partidaMensajeNueva()` y **se gasta el intento**: main.js guarda la partida `en_curso` (18.7.3) **antes de pintar**. En los dos casos, en `responder`: `texto = desofuscarTextoMensaje(textos[indice], clave, n, indice)`; en `revelacion` (reanudar con `revelar`): `ficha = desofuscarFichaMensaje(…)`, `motivo: 'oculta'`. `fecha = evento.fecha`. Si el texto o la ficha no se descifran → `error` (`'calendario'`). |
| `cargando` | `MAPA_ERROR` | `reto === 'mensaje'` | `error` con `error: 'mapa'`. No se ha gastado el intento. |
| `error` | `REINTENTAR` | `error === 'mapa'` | `cargando` (main.js vuelve a pedir el mapa). |
| `mensaje` | `MENSAJE_PINTADO {indice}` | `responder`, `!activo`, `indice === mensaje.indice` | `activo: true`. main.js guarda `vista = indice` (18.7.3). |
| `mensaje` | `MENSAJE_PUNTO {lat, lon}` | `responder`, `activo`, números finitos | `seleccion = {tipo: 'punto', ...redondearPunto({lat, lon})}`. Si es igual a la selección actual, el mismo objeto. |
| `mensaje` | `MENSAJE_SELLO` | `responder`, `activo` | `seleccion` = `null` si ya era el sello; si no, `{tipo: 'sello'}`. |
| `mensaje` | `MENSAJE_CONFIRMAR {paises}` | `responder`, `activo`, `seleccion !== null`, `paises instanceof Map` | `ficha = desofuscarFichaMensaje(fichas[i], clave, n, i)` (`null` → `error 'calendario'`); `p = puntuarMensaje({ficha, respuesta: seleccion, paises})` (`TypeError` → `error 'calendario'`); `cercano = ficha.t === 0 && seleccion.tipo === 'punto' ? puntoMasCercanoZonas(seleccion, ficha, paises) : null`; `respuestas[i] = seleccion`, `puntos[i] = p`, `fase: 'revelacion'`, `activo: false`, `seleccion: null`, `motivo: null`. main.js guarda la respuesta **antes de pintar** (18.7.3). |
| `mensaje` | `VOLVIO {ocultoMs, indice}` | `responder`, `activo`, mismo `indice` y `ocultacionEsFallo(ocultoMs)` | `respuestas[i] = {tipo: 'ausente'}`, `puntos[i] = 0`, `ficha` descifrada (como en `MENSAJE_CONFIRMAR`), `cercano: null`, `seleccion: null`, `fase: 'revelacion'`, `activo: false`, `motivo: 'oculta'`. main.js guarda antes de pintar. |
| `mensaje` | `VOLVIO` | cualquier otra situación | el mismo objeto. |
| `mensaje` | `SIGUIENTE` | `revelacion`, `indice < 4` | `responder`, `indice + 1`, `texto` del siguiente (descifrado), `ficha`, `cercano`, `motivo` a `null`, `activo: false`. |
| `mensaje` | `SIGUIENTE` | `revelacion`, `indice === 4` | `resultado`; `retos.mensaje.jugado = true`, `enCurso: null`; `mensaje.texto`, `ficha`, `cercano` a `null` (quedan `respuestas` y `puntos`). (La partida ya está `terminada` en el almacén desde la 5.ª respuesta.) |
| `mensaje` | `VOLVER_PORTADA` | menos de 5 respuestas | `portada` (o `iniciando` en modo archivo, 16.3.3); `retos.mensaje.enCurso = {respuestas, puntos}`; `mensaje: null`. La partida sigue `en_curso`. Si estaba presentado y sin responder, main.js guarda antes `salida = Date.now()` (18.2.4). |
| `mensaje` | `VOLVER_PORTADA` | 5 respuestas (revelación del 5.º) | `portada` (o `iniciando` en archivo) con `retos.mensaje.jugado = true`, `enCurso: null`, `mensaje: null`. |
| `mensaje` | `OTRA_PESTANA {reto: 'mensaje', enCurso}` | | Como la caja (15.4.3, D-283): `ya-jugado` con `avisos.otra_pestana` si la otra pestaña la sigue jugando, o con el resultado si la terminó; `mensaje: null`. |
| `cargando` (mensaje), `portada`, `instrucciones` | `OTRA_PESTANA {reto: 'mensaje', enCurso}` | | Actualiza `retos.mensaje` (`jugado` / `enCurso`) sin cambiar de pantalla, salvo `instrucciones` del reto con la partida ya terminada → `ya-jugado` (como `otraPestanaCaja`). |
| `resultado`, `ya-jugado` (mensajes) | `VOLVER_PORTADA` | | `portada` (o `iniciando` en archivo); `mensaje: null`. |
| `portada`, `instrucciones`, `resultado`, `ya-jugado` | `ELEGIR_CASO {reto: 'mensaje', n}` | `n` `null` o entero ≥ 1 | `iniciando` (16.3.3), `reto: 'mensaje'`, `mensaje: null`. |
| `mensaje`, `cargando` | `MEDIANOCHE`, `CAMBIAR_IDIOMA`, `ELEGIR_CASO`, `VOTO`, `PINTADA`, `AGOTADO`, `CAJA_*`, `FIN_ANIMACION`… | | el mismo objeto. |

- Todos los `MENSAJE_*` y `MAPA_*` en otra pantalla o con otro reto: el mismo objeto.
- `retoValido('mensaje')` pasa a ser **verdadero** (`RETOS` = los cuatro). Como `retos.mensaje.caso` es `null` sin lanzamiento ni prueba, nada se puede abrir.
- `votoDeTecla`, `teclaDeVoto`, `mensajesDelReto` con `mensaje` → `null` (sin lanzar).
- `estadoEnListaMensaje(partidaDia, partidaArchivo)` (pura, `js/juego.js`): `{situacion: 'jugado', total}` | `{situacion: 'curso', k}` | `{situacion: 'pendiente'}`, con la prioridad de `estadoEnLista`.

### 18.3.4 Diagrama

```
portada ──ABRIR_RETO mensaje──► instrucciones ──EMPEZAR──► cargando ──MAPA_LISTO (gasta el intento)──► mensaje[0]/responder
portada ──ABRIR_RETO mensaje, en curso──► cargando ──MAPA_LISTO──► mensaje[k]/responder (o mensaje[k−1]/revelacion si revelar)
cargando ──MAPA_ERROR──► error('mapa') ──REINTENTAR──► cargando
mensaje[i]/responder ──MENSAJE_PINTADO──► (activo) ──MENSAJE_PUNTO / MENSAJE_SELLO──► (selección)
mensaje[i]/responder ──MENSAJE_CONFIRMAR / VOLVIO >3000 ms──► mensaje[i]/revelacion
mensaje[i]/revelacion ──SIGUIENTE i<4──► mensaje[i+1]/responder ;  i=4 ──► resultado ──VOLVER_PORTADA──► portada
mensaje ──VOLVER_PORTADA (sin terminar)──► portada (partida en curso; salida apuntada)
```

---

## 18.4 Módulos JS (agente-de-campo)

### 18.4.1 `js/mensaje.js` (añadidos; siguen siendo puras salvo los dos cargadores)

Desde la fase 2 el archivo es del **agente-de-campo** (el archivero lo escribió en la fase 1, D-334). Importa de `js/diario.js` (`ofuscarBloque`, `desofuscarBloque`, `HOSTS_LOCALES`, `fechaPrevisualizada`, `numeroDelDia`, `desdeRaiz`) y de `js/juego.js` nada (para no crear ciclos: `transicionMensaje` recibe lo que necesita).

| Exportación | Parámetros → retorno | Descripción |
|---|---|---|
| `PRUEBA_MENSAJE`, `pruebaMensaje(search, hostname, lanzado)` | → `{lanzamiento, dias, carpeta, fecha} \| null` | 18.1.2. |
| `TRAMOS` | | `Object.freeze({alto: 750, medio: 250})`. |
| `tramoPuntos(p)` | → `'alto' \| 'medio' \| 'bajo'` | `p ≥ 750` alto; `250 ≤ p < 750` medio; si no, bajo. `TypeError` si `p` no es entero 0–1000. |
| `totalMensaje(puntos)` | → entero | Suma de los no nulos. |
| `fraseMensaje(total)` | → índice 0..5 | 0–1499 → 0; 1500–2499 → 1; 2500–3499 → 2; 3500–4499 → 3; 4500–4999 → 4; 5000 → 5 (índices de `tarjeta.frases_mensaje`, de peor a mejor). `RangeError` fuera de 0–5000. |
| `esPlenoMensaje(puntos)` | → `boolean` | `totalMensaje(puntos) === 5000`. |
| `filaMensaje(puntos)` | → `string` | Un emoji por mensaje según su tramo: alto `🟩`, medio `🟨`, bajo `🟥`; `null` → `⬜`. Ej.: `[1000, 500, 0, 750, 249]` → `'🟩🟨🟥🟩🟥'`. |
| `redondearPunto({lat, lon})` | → `{lat, lon}` | 18.2.2. `TypeError` si no son números finitos. |
| `puntoMasCercanoArco(p, a, b)` | → `{punto: {lat, lon}, km}` | Misma geometría que `distanciaArcoKm` (17.4): si la proyección `c` cae dentro del arco, `punto` = `c` normalizado (a lat/lon, `lon` normalizada) y `km = R·asin(min(1, |p·n|))`; si no, el extremo más cercano. Casos degenerados como `distanciaArcoKm`. **`km` es idéntico** al de `distanciaArcoKm(p, a, b)` (mismas operaciones). |
| `puntoMasCercanoPoligono(p, poligono)` | → `{punto, km, dentro}` | `dentroDePoligono` → `{punto: p normalizado, km: 0, dentro: true}`; si no, el mínimo sobre los mismos tramos de 1° y con las mismas exclusiones polares que `distanciaPoligonoKm`. |
| `puntoMasCercanoCirculo(p, [lat, lon, r])` | → `{punto, km, dentro}` | `d = distanciaKm(p, centro)`; `d ≤ r` → `{punto: p, km: 0, dentro: true}`; si no, el punto a `r` km del centro en el rumbo inicial centro → `p` (fórmula de destino en la esfera con `RADIO_TIERRA_KM`), `km = d − r`. |
| `puntoMasCercanoZonas(p, ficha, paises)` | → `{punto, km, dentro, zona} \| null` | Recorre en el **mismo orden** que `distanciaZonasKm` (primero `ficha.c`, después cada país de `ficha.p` y cada polígono) y se queda con el primero de menor `km` (desempate: el primero). `zona` = `{tipo: 'circulo', indice}` o `{tipo: 'pais', codigo, poligono}` (índice del polígono). `null` si la ficha no tiene zonas (inventado). `TypeError` si un código no está en `paises`. **Invariante**: `km === distanciaZonasKm(p, ficha, paises)` (criterio 519). |
| `circuloGeodesico([lat, lon, r], puntos = 64)` | → `[[lon, lat], …]` | Polígono de `puntos` vértices a `r` km del centro (destino con rumbos 0..360). Longitudes **continuas** (cada una a menos de 180° de la anterior; pueden salir de ±180). |
| `arcoGeodesico(a, b, puntos = 64)` | → `[{lat, lon}, …]` | `puntos + 1` puntos del arco de círculo máximo `a → b` (interpolación esférica), con longitudes continuas desde `a.lon`. |
| `paisesPrincipales(ficha, paises, max = 4)` | → `{codigos, resto}` | Los códigos de `ficha.p` ordenados por **área aproximada** descendente (suma de las áreas planas de sus anillos en grados² × cos de la latitud media de cada anillo; los huecos restan), desempate por código; `codigos` = los `max` primeros, `resto` = cuántos quedan [DP-182]. |
| `paisDeCirculo([lat, lon], paises)` | → código | El país cuyo polígono contiene el centro; si ninguno (mar), el de menor `distanciaPoligonoKm`. Para "Se habla en una zona de {país}" cuando la ficha no tiene países. |
| `partidaMensajeNueva()` | → objeto `mensaje` de 18.3.2 vacío | `indice 0`, `responder`, todo `null`/`false`. |
| `reanudarMensaje({respuestas, puntos}, {revelar = null} = {})` | → objeto `mensaje` \| `null` | Valida la forma (18.7.1); `k` = respondidos; si `k === 5` o no es válida → `null`. Con `revelar === k − 1` y `respuestas[revelar].tipo === 'ausente'`: `indice = revelar`, `fase: 'revelacion'`, `motivo: 'oculta'`; si no, `indice = k`, `fase: 'responder'`. `texto`/`ficha` los pone la transición. |
| `transicionMensaje(mensaje, evento, {clave, n, textos, fichas})` | → `mensaje \| null` | Los eventos `MENSAJE_*`, `VOLVIO` y `SIGUIENTE` (con `indice < 4`) de 18.3.3 sobre el subobjeto. `null` = error de datos (texto o ficha que no se descifran, o `puntuarMensaje` que lanza). `transicion` (juego.js) la llama con `reto === 'mensaje'` y `pantalla === 'mensaje'`. |
| `cargarDiaMensajes(n, {pedir = fetch, raiz = null, carpeta = ''} = {})` | efecto → `Promise<obj \| null>` | Pide `desdeRaiz(carpeta + rutaMensajes(n), raiz)`. 404 → `null`. Otro error HTTP o de red → lanza. JSON que no cumple `validarDiaMensajes(obj, n)` → lanza (`ERROR_CALENDARIO`). |
| `cargarMapa({pedir = fetch, raiz = null} = {})` | efecto → `Promise<Map>` | Pide `data/mapa.json`, comprueba `validarMapa` y devuelve `decodificarMapa(obj)`. Cualquier fallo → lanza (`MAPA_ERROR`). |

Las funciones de 17.4 no cambian (los vectores G1–G16 siguen exactos).

### 18.4.2 `js/mapa.js` (nuevo) [D-353, D-361]

Dos partes en el mismo archivo: funciones puras (probadas con `node --test`) y `crearMapa` (DOM, probada con Playwright). Importa de `js/mensaje.js` (`normalizarLon`, `circuloGeodesico`, `arcoGeodesico`). **No importa ni recibe la ficha** salvo en `mostrarRevelacion`, que main.js solo llama tras responder.

Puras:

| Exportación | Descripción |
|---|---|
| `proyectar(lat, lon)` → `{x, y}` | Natural Earth I (18.5.1). Sin normalizar `lon` (admite longitudes continuas fuera de ±180). |
| `desproyectar(x, y)` → `{lat, lon} \| null` | Inversa (18.5.1); `null` si `|y| > Y_MAX` o `|x| > bordeX(y)` (fuera del contorno). `lon` sin normalizar dentro de [−180, 180]. |
| `X_MAX`, `Y_MAX`, `bordeX(y)` | Límites del contorno (18.5.1). |
| `ZOOM` | `Object.freeze({min: 1, max: 24, paso: 2})` [DP-189]. |
| `vistaInicial(ancho, alto, margen = 8)` → `vista` | `{escala0, zoom: 1, cx: 0, cy: 0, ancho, alto}`; `escala0 = min((ancho − 2·margen) / (2·X_MAX), (alto − 2·margen) / (2·Y_MAX))` (px por unidad proyectada a zoom 1: el mapamundi entero, centrado, "contain"). |
| `aPantalla(vista, {x, y})`, `dePantalla(vista, {px, py})` | `px = ancho/2 + (x − cx)·s`, `py = alto/2 − (y − cy)·s`, con `s = escala0·zoom` (y hacia arriba). |
| `acotarVista(vista)` | Zoom en [1, 24]; centro limitado para no ver más allá del rectángulo del contorno (si la mitad visible es mayor que `X_MAX` o `Y_MAX`, centro 0 en ese eje). |
| `zoomEn(vista, factor, px, py)` | Multiplica el zoom (acotado) dejando fijo el punto de pantalla `(px, py)`; acota. |
| `desplazar(vista, dpx, dpy)` | Mueve el centro en píxeles; acota. |
| `encuadrar(vista, caja, margen = 0.15)` | `caja = {xmin, xmax, ymin, ymax}` proyectada: zoom = el mayor que hace caber la caja más un 15 % por lado (acotado a [1, 24]) y centro = centro de la caja; acota. |
| `cajaDePuntos(puntos)` | Caja proyectada de una lista de `{lat, lon}`; `null` si la lista está vacía. |
| `pasoTeclado(zoom)` | `max(0.05, 4 / zoom)` grados (4° a zoom 1, 2° a zoom 2, 0,5° a zoom 8, ≈ 0,17° a zoom 24) [DP-189]. |
| `interpolarVista(a, b, t)` | Zoom en escala logarítmica y centro lineal, `t` de 0 a 1 (para el encuadre animado). |

DOM: `crearMapa(contenedor, {paises, alPunto, alVista, movimientoReducido})` → objeto con:
- `ponerChincheta({lat, lon} | null)`, `centroVista()` → `{lat, lon} | null`, `acercar()`, `alejar()`, `zoom()`, `desplazarTeclado(dx, dy)` (revelación), `redimensionar()`;
- `mostrarRevelacion({zonas: {p, c}, chincheta, cercano, km})`: dibuja zonas, línea, punto cercano y etiqueta, y encuadra (18.5.4). **Es la única entrada de datos de la ficha** y main.js solo la llama en `revelacion`;
- `limpiarRevelacion()` (al pasar al siguiente mensaje: borra zonas, línea y etiqueta; vuelve a zoom 1), `bloquear(si)` (sin clavar: antes de `activo` y en la revelación), `destruir()`.
- `alPunto({lat, lon})` se llama tras un toque válido (main.js despacha `MENSAJE_PUNTO`); `alVista({zoom})` tras cada cambio de zoom (para el anuncio).

### 18.4.3 `js/diario.js`
- `formatearMiles(n, idioma)` (pura) [D-360]: entero ≥ 0 con separador de millares **desde cuatro cifras**: `es` → punto (`1.000`, `3.782`, `5.000`), `en` → coma (`1,000`). No usa `Intl.NumberFormat` (en `es-ES` no agrupa 4 cifras). `0` → `'0'`, `999` → `'999'`. `TypeError` si no es entero ≥ 0.
- `formatearCoordenada(valor, eje, idioma)` (pura): `40.42, 'lat', 'es'` → `'40,42° N'`; `-3.7, 'lon', 'es'` → `'3,70° O'`; en inglés `'40.42° N'`, `'3.70° W'` (dos decimales siempre; letras de `TEXTOS[idioma].mensaje.puntos_cardinales`, que recibe como parámetro opcional; por defecto N/S/E/O y N/S/E/W).
- `leerPedido`: `RETOS_PEDIDO` gana `'mensaje'` (`?reto=mensaje&caso=N`). `pedidoValido` sin cambios (main.js le pasa `nHoyMensaje`).
- `listaDeMensajes({nHoy, lanzamiento})` (pura): filas de `nHoy` a 1: `{n, fecha: fechaDelDia(lanzamiento, n), hoy, mensaje: true}` (no se sabe sin pedir cada archivo; `validar` garantiza que existen). `[]` si `nHoy` no es entero ≥ 1 o `lanzamiento` no es válido.
- `LANZAMIENTOS` y `SERIES`: **sin entrada `mensaje`** hasta el lanzamiento (18.1.1).

### 18.4.4 `js/juego.js`
- `RETOS = ['imagenes', 'afirmaciones', 'caja', 'mensaje']`. `estadoInicial`: `retos.mensaje = {caso: null, jugado: false, enCurso: null}`, `mensaje: null`. `normalizarRetos` con los cuatro (valida `enCurso` con la forma de 18.7.1).
- `transicion`: filas de 18.3.3; delega en `transicionMensaje` pasando `retos.mensaje.caso` (`clave`, `n`, `textos`, `fichas`). Importa de `js/mensaje.js`: `transicionMensaje`, `partidaMensajeNueva`, `reanudarMensaje`, `desofuscarTextoMensaje`, `desofuscarFichaMensaje`.
- `estadoEnListaMensaje` (18.3.3).

### 18.4.5 `js/almacen.js`: 18.7.

### 18.4.6 `js/compartir.js`: 18.9.

### 18.4.7 `js/main.js`
1. **Arranque**: `prueba = pruebaMensaje(location.search, location.hostname, LANZAMIENTOS.mensaje !== undefined)`; `enMemoria` también con `prueba` (para los demás retos); `hoy()` = `fechaFija ?? prueba?.fecha ?? …`; `lanzamientoMensaje` (18.1.3). Almacenes del reto: los reales o los de prueba (18.7.2).
2. **Carga** (`cargarDia`): hoy, en paralelo con lo demás y solo si `nHoyMensaje !== null`, `cargarDiaMensajes(nHoyMensaje, {raiz: RAIZ, carpeta: prueba?.carpeta ?? ''})`. Caso anterior de la serie de mensajes (`pedido.reto === 'mensaje'` y `pedidoValido(pedido, nHoyMensaje)`): solo calendario (lo necesita la carga general) y `cargarDiaMensajes(pedido.n, …)`; los demás retos sin caso (16.3.2). `retos.mensaje = {caso: {n, fecha: fechaMensaje(n), clave, textos, fichas} | null, jugado, enCurso}` con `partidaMensajeDeCaso` (18.7.3). Antes de `CARGADO`, `cerrarMensajePasado(datosMensaje, hoy())` en el almacén del día.
3. **Portada** (18.6.1), **instrucciones** (18.6.2), **lista** (`dialog#casos` con `listaDeMensajes` y `estadoEnListaMensaje`; título `casos.titulo_mensaje`; vacía `casos.vacia_mensaje`; `.caso-fila-numero` = `rellenar(mensaje.caso, {n})`, sin tema).
4. **Empezar o reanudar**: tras `EMPEZAR` o `ABRIR_RETO` con `enCurso` (pantalla `cargando`, reto `mensaje`), main.js: (a) con `enCurso`, `resolverAusenciaMensaje` con el instante del clic (18.2.4) y apunta `revelar`; (b) `paises = paises ?? await cargarMapa(…)` (una vez por sesión de página); (c) `MAPA_LISTO {fecha, enCurso, revelar}` o `MAPA_ERROR`. Con `MAPA_LISTO` sin `enCurso`: `registrarInicioMensaje` **antes** de pintar. Con `enCurso`: `tomarMensaje` (la sesión pasa a esta pestaña).
5. **Presentar un mensaje** (al entrar en `responder` con `activo` falso): `#pantalla-mensaje[data-cargando="si"]`, `#mensaje-texto` vacío, `#mensaje-cargando` visible. Carga la fuente: `new FontFace('mensaje-actual', 'url("…/fonts/mensajes/{id}.woff2")')` (ruta con `rutaFuenteMensaje(texto.fuente)` y la carpeta de la prueba si la hay), `await cara.load()` con un tiempo máximo de **8 s**; quita de `document.fonts` la cara anterior de `mensaje-actual` y añade la nueva. Después pone `textContent = texto.texto`, ajusta el tamaño (punto 6), espera dos `requestAnimationFrame` y despacha `MENSAJE_PINTADO {indice}`. Si la fuente falla o tarda más de 8 s, pinta igual con las fuentes de reserva (R78). **Nunca** pide la fuente de otro mensaje.
6. **Ajuste del texto**: empieza en el tamaño de la composición (18.6.6) y baja de 1 en 1 px hasta que `scrollHeight ≤ clientHeight` de `#mensaje-texto` o se llega al mínimo; si aún no cabe, baja el interlineado hasta 1,35; si aún no cabe (solo CJK de más de 200 grafemas en 640x360), `#mensaje-texto` se desplaza por dentro (reserva R13). Se repite en `resize`.
7. **Mapa**: `crearMapa` al entrar en `mensaje` (una vez; se reutiliza). `alPunto` → `MENSAJE_PUNTO`. Botones `mensaje-acercar`/`mensaje-alejar`. En `revelacion`: `mostrarRevelacion` con la ficha del estado (18.5.4); al salir de ella, `limpiarRevelacion`.
8. **Teclado** (18.2.3): oyente `keydown` en el documento con `pantalla === 'mensaje'` y sin diálogo abierto; `preventDefault` en las teclas tratadas.
9. **Ausencia** (18.2.4): en `visibilitychange` (oculta), si `reto === 'mensaje'`, `pantalla === 'mensaje'`, `responder` y `activo`: `ausencia = {perf, fecha, indice}` y `registrarSalidaMensaje(…, Date.now())`. Al volver: `VOLVIO`; si no hubo 0, `limpiarSalidaMensaje`. En `pagehide` y en `VOLVER_PORTADA` (con mensaje presentado y sin responder): `registrarSalidaMensaje`.
10. **Guardado** (siempre con `actualizar*`, antes de pintar): `MAPA_LISTO` nueva → `registrarInicioMensaje`; `MENSAJE_PINTADO` → `registrarVistaMensaje`; `MENSAJE_CONFIRMAR` y `VOLVIO` con 0 → `registrarRespuestaMensaje` (con la 5.ª, la partida queda `terminada` y se recalcula la racha en el almacén del día). Hoy en el almacén del día; en archivo, en el de archivo; en prueba, en los de prueba.
11. **Anuncios accesibles** (`#mensaje-anuncio`, `aria-live="polite"`): chincheta clavada o movida (`mensaje.anuncio_chincheta` con `formatearCoordenada`; con flechas, 400 ms después de la última pulsación), sello marcado/quitado, zoom (`mensaje.anuncio_zoom`), aviso de los 3 s en el mensaje 1 (una vez). La revelación se anuncia sola (`#mensaje-revelacion` es `role="status"`).
12. **Foco**: al presentar cada mensaje, `#mensaje-etiqueta` (solo lectores, "Mensaje 2 de 5"); en la revelación, el botón "Siguiente mensaje" / "Ver resultado".
13. **Copia bloqueada** en `#mensaje-texto` y `#ficha-mensaje-texto`: oyentes de `copy`, `cut`, `contextmenu`, `dragstart` y `selectstart` con `preventDefault()` (como `#afirmacion`, D-102).
14. **Vaciado**: al salir de `mensaje`, `#mensaje-texto` y toda la revelación se vacían, se quita la cara `mensaje-actual` de `document.fonts` y se limpia el mapa. Al salir de `resultado`, `#resultado-revision` y el diálogo se vacían (como siempre).
15. **Otras pestañas**: `sincronizarMensaje` como `sincronizarCaja` (18.7.3).
16. **Compartir** (18.9) y PNG preparado al entrar en `resultado`/`ya-jugado`.
17. **Nada de la ficha en el DOM** antes de `revelacion`: main.js no llama nunca a `desofuscarFichaMensaje` (lo hace la transición); solo pinta `estado.mensaje.ficha` cuando existe. Tampoco pone en ningún atributo ni clase el alfabeto, el id de la fuente ni el idioma.

---

## 18.5 El mapa (agente-de-campo; colores del perito-visual) [D-353, D-354]

### 18.5.1 Proyección Natural Earth I (fórmulas exactas)

Con `φ` = latitud y `λ` = longitud en radianes (Šavrič, Jenny, Patterson, Petrovič y Hurni, 2011; las mismas constantes que `d3-geo`):

```
x = λ · (0.8707 − 0.131979 φ² − 0.013791 φ⁴ + 0.003971 φ¹⁰ − 0.001529 φ¹²)
y = φ · (1.007226 + 0.015085 φ² − 0.044475 φ⁶ + 0.028874 φ⁸ − 0.005916 φ¹⁰)
```

Forma de Horner recomendada: `φ2 = φ²`, `φ4 = φ2²`;
`x = λ · (0.8707 − 0.131979·φ2 + φ4·(−0.013791 + φ4·(0.003971·φ2 − 0.001529·φ4)))`;
`y = φ · (1.007226 + φ2·(0.015085 + φ4·(−0.044475 + 0.028874·φ2 − 0.005916·φ4)))`.

**Inversa** (clic → lat/lon): Newton sobre `y(φ) = y₀` empezando en `φ = y₀`:
```
repetir hasta 25 veces:
  φ2 = φ², φ4 = φ2²
  δ = (φ·(1.007226 + φ2·(0.015085 + φ4·(−0.044475 + 0.028874·φ2 − 0.005916·φ4))) − y₀)
      / (1.007226 + φ2·(3·0.015085 + φ4·(−7·0.044475 + 9·0.028874·φ2 − 11·0.005916·φ4)))
  φ = φ − δ
  si |δ| < 1e-12, parar
λ = x₀ / (0.8707 + φ2·(−0.131979 + φ2·(−0.013791 + φ2·φ2·φ2·(0.003971 − 0.001529·φ2))))
```
- `Y_MAX` = `y(π/2)` ≈ **1.4223883**; `X_MAX` = `0.8707·π` ≈ **2.7353937**; `bordeX(y)` = `π · f(φ(y))` con `f` el factor de `x` (≈ 1.50555 en los polos: los polos son segmentos).
- Clic con `|y| > Y_MAX` o `|x| > bordeX(y)`: fuera del contorno → `null` (18.2.2). `φ` resultante se limita a [−π/2, π/2]; `λ` está en [−π, π].
- Vectores (criterio 526): `proyectar(0, 0)` = `(0, 0)`; `proyectar(0, 180).x` = 2.7353937 ± 1e-6; `proyectar(90, 0).y` = 1.4223883 ± 1e-6; `proyectar(90, 180).x` = 1.50555 ± 1e-4; ida y vuelta en 2 000 puntos aleatorios con `|lat| ≤ 89.9`: error < 1e-9°.

### 18.5.2 Dibujo: **canvas 2D** [D-353]

- **Por qué canvas y no SVG**: `data/mapa.json` tiene ~239 países y decenas de miles de vértices; un `<path>` SVG de ese tamaño se vuelve a rasterizar en cada cambio de `viewBox` (pellizco y arrastre) y va mal en WebKit móvil; con canvas se proyecta una vez a un `Path2D` (unidades proyectadas) y cada fotograma es `setTransform` + `fill` + `stroke`. Además el canvas **no deja nada en el DOM** (ni países ni zonas) que se pueda inspeccionar: lo único del mapa en el DOM es la chincheta (sin datos de la ficha).
- `canvas#mensaje-lienzo` ocupa todo `#mensaje-mapa`; su tamaño en píxeles = tamaño CSS × `min(devicePixelRatio, 2)`; `ResizeObserver` → `redimensionar()` (mantiene el centro y el zoom).
- Al crear: dos `Path2D` en unidades proyectadas: **contorno** (borde de la Tierra: `λ = ±π` de polo a polo, 91 puntos por lado, y los segmentos de los polos) y **tierra** (todos los anillos de todos los países, con regla `evenodd` para los huecos). Un solo trazado para todos los países: no hay nada por país.
- Cada fotograma (solo cuando algo cambia, con `requestAnimationFrame`): fondo de la escena (transparente: se ve el de `#mensaje-mapa`); `setTransform(s·dpr, 0, 0, −s·dpr, …)`; relleno del contorno en **océano `#1b2a40`**; `clip` al contorno; relleno de tierra **`#7d725b`**; trazo de fronteras **`#121826`** con grosor constante en pantalla (`lineWidth = 0.6 / s`); en la revelación, las capas de 18.5.4.
- Durante un gesto (arrastre o pellizco) se puede omitir el trazo de fronteras para ir fluido y redibujarlo al soltar.
- **Chincheta**: `span#mensaje-chincheta` (`aria-hidden`), posicionada con `transform: translate(px, py)` a partir de `aPantalla`. Roja **`#e05a4f`** con anillo (borde blanco de 2 px y sombra oscura), cabeza de 18 px y punta abajo: el punto de la coordenada es la punta. Se oculta con el sello elegido o sin selección.
- **Antimeridiano**: la vista no da la vuelta (el mapamundi es un rectángulo con su contorno). Las figuras de la revelación que cruzan el antimeridiano se dibujan con longitudes continuas y, además, desplazadas ±360°, recortadas al contorno (18.5.4).

### 18.5.3 Interacción

| Gesto | Efecto |
|---|---|
| Toque o clic (puntero que baja y sube con < 6 px de movimiento y < 500 ms) | En `responder` y `activo`: `desproyectar`; si es válido, `alPunto` (clava o mueve la chincheta). En otra situación, nada. |
| Puntero que baja a menos de 22 px de la chincheta y se mueve | **Arrastra la chincheta** (solo visual mientras dura); al soltar, `alPunto` con la posición final (si quedó fuera del contorno, vuelve a la anterior). |
| Arrastre con un puntero (en otro sitio) | Desplaza la vista (solo si `zoom > 1`). |
| Pellizco (dos punteros) | Zoom continuo alrededor del punto medio, más el desplazamiento del punto medio. |
| Rueda (o gesto de panel táctil) | Zoom continuo alrededor del cursor: `factor = exp(−deltaY · 0.002)`; `preventDefault` (oyente no pasivo). |
| Botones `+` / `−` (44 x 44 px, arriba a la derecha del mapa) | Zoom ×2 / ÷2 en el centro de la vista (o en la chincheta si está a la vista), animado 250 ms (instantáneo con movimiento reducido). `disabled` en el zoom máximo / mínimo. |
| Doble clic / doble toque | Nada aparte (el segundo toque vuelve a clavar en el mismo sitio). |

- Límites: zoom de 1 (mapamundi entero, centrado) a 24; el centro se acota (`acotarVista`). `touch-action: none` en `#mensaje-mapa` (la página no desliza de todas formas). Pointer Events en todos los navegadores.
- Antes de `activo` (fuente cargando) y en la revelación, el mapa se puede acercar y mover pero no clava.

### 18.5.4 Revelación en el mapa

`mostrarRevelacion({zonas: {p: ficha.p, c: ficha.c}, chincheta, cercano, km})`:

1. **Zonas** (solo reales): rellenas en **ámbar `#f2a93b`** (opacidad 0,9) con trazo `#121826`, encima de la tierra: los polígonos de cada país de `ficha.p` (de `paises`) y cada círculo de `ficha.c` como **polígono geodésico de 64 puntos** (`circuloGeodesico`), proyectados con longitudes continuas y dibujados también desplazados ±360° si salen de ±180, todo recortado al contorno.
2. **Línea** (real con chincheta fuera de la zona, `cercano.dentro === false`): **geodésica** [DP-186] de la chincheta al punto válido más cercano (`arcoGeodesico`, 64 tramos), discontinua (`setLineDash([6, 4])` en píxeles de pantalla), color claro **`#e9dcc0`**, 2 px; con copia ±360° y recorte si cruza el antimeridiano. Es la curva cuya longitud es la distancia que se puntúa.
3. **Punto válido más cercano**: círculo de 5 px ámbar con anillo `#121826`.
4. **Etiqueta de km** junto al punto medio del arco: `rellenar(mensaje.km, {km: formatearMiles(kmVisibles, idioma)})` ("272 km"), Special Elite 14 px, texto `#e9dcc0` con halo `#0b0f17` de 3 px. `kmVisibles = max(1, round(km))`. El mismo dato va en el DOM (`#mensaje-distancia`), porque el canvas no es accesible.
5. **Chincheta**: la del jugador (si respondió con punto), encima de todo.
6. **Encuadre automático** (animado 600 ms con `interpolarVista`, *ease-in-out*; instantáneo con `prefers-reduced-motion`):
   - Real con chincheta: caja de {chincheta, punto más cercano, los puntos del arco y la **zona más cercana** (`cercano.zona`: la caja del polígono o del círculo)}. Si la chincheta está dentro, caja de {chincheta, esa zona}.
   - Real con sello o ausente: caja de todas las zonas.
   - Inventado con chincheta: la vista se centra en la chincheta sin cambiar el zoom. Inventado con sello o ausente: sin cambios de vista.
   - Si alguna figura de la caja cruza el antimeridiano (longitudes continuas fuera de ±180) o la caja ocupa más del 70 % del ancho del contorno: zoom 1.
   - `encuadrar(vista, caja, 0.15)`; nunca pasa de zoom 24.
7. `limpiarRevelacion()` al pasar al siguiente mensaje: quita todo lo anterior y vuelve, sin animación, a zoom 1.

**Antes de responder, el mapa no contiene nada de la ficha**: `crearMapa` solo recibe `paises` (todos, siempre los mismos); las zonas, la línea y el punto cercano solo existen tras `mostrarRevelacion`. Criterio comprobable: ningún píxel ámbar `#f2a93b` en `#mensaje-lienzo` antes de confirmar (criterio 544).

---

## 18.6 Contrato HTML/CSS (perito-visual; ganchos para main.js) [D-351]

Reglas: todos los textos con `data-texto` / `data-texto-aria` (y `[[clave]]` en la plantilla) de `TEXTOS[idioma]`, salvo los marcados "main.js". Ningún id, clase ni `data-*` nuevo contiene palabras prohibidas (0.1) **ni** las del reto (18.11.4: `invent`, `falsific`, `forger`, `madeup`, `made-up`); el sello se llama `sello`. `data-verdad` (`autentica|generada`) **solo** en `#pantalla-mensaje` durante la revelación y en `#ficha-mensaje` con una ficha abierta (excepción de `CLAUDE.md`, P17). `mensaje`, `chincheta`, `sello`, `mapa`, `lienzo`, `tira`, `zoom`, `acercar`, `alejar`, `consigna`, `revelacion`, `credito`, `cuenta`, `distancia`, `zona`, `puntos`, `eleccion`, `tramo`, `alto`, `medio`, `bajo`, `cargando`, `etiqueta`, `ficha` y `secreto` no son palabras prohibidas.

### 18.6.1 Portada: tarjeta 04 (amplía 15.7.1 y 16.4.2)

```html
<div class="reto-tarjeta" data-reto-tarjeta="mensaje">
<button type="button" class="reto" data-accion="abrir-reto" data-reto-boton="mensaje" aria-disabled="true" data-proxima="si"
        aria-labelledby="reto-mensaje-nombre" aria-describedby="reto-mensaje-numero reto-mensaje-desc reto-mensaje-estado reto-mensaje-aviso">
  <span class="reto-ilustracion" aria-hidden="true"><svg class="ilustracion-mapa" …>(sin cambios)</svg></span>
  <span class="reto-numero" id="reto-mensaje-numero"></span>
  <span class="reto-nombre" id="reto-mensaje-nombre" data-texto="portada.reto_mensaje">…</span>
  <span class="reto-desc" id="reto-mensaje-desc">(largo / corto, sin cambios)</span>
  <span class="reto-estado" id="reto-mensaje-estado"></span>
  <span class="solo-lectores" id="reto-mensaje-aviso"></span>
  <span class="reto-abrir" aria-hidden="true">(largo / corto / flecha, como las demás)</span>
  <span class="reto-sello-proximo" aria-hidden="true" data-texto="portada.proximamente">…</span>
</button>
<button type="button" id="reto-mensaje-casos" class="boton-casos boton-casos-reto" data-accion="abrir-casos" data-reto="mensaje" aria-haspopup="dialog" aria-expanded="false" aria-controls="casos" hidden>…portada.casos_tarjeta…</button>
</div>
```
- Cambios en la plantilla: gana `data-accion="abrir-reto"` (el manejador ya ignora las tarjetas con `aria-disabled`, D-317), `data-proxima="si"`, `.reto-numero`, `#reto-mensaje-aviso`, `.reto-abrir` y el botón de casos; `#reto-mensaje-estado` **pierde** su `data-texto` (lo pinta main.js). El HTML generado, sin JS o antes de que main.js pinte, se ve como hoy («PRÓXIMAMENTE»).
- main.js (en cada render de `portada` y en `CAMBIAR_IDIOMA`):
  - Sin `lanzamientoMensaje` (ni lanzamiento ni prueba): no toca la tarjeta salvo `#reto-mensaje-estado` = `portada.proximamente`; número vacío.
  - Con `lanzamientoMensaje` y `hoy() < lanzamientoMensaje`: como la caja antes de su n.º 1 (16.4.3): `aria-disabled`, `data-proxima="si"`, número `rellenar(portada.tarjeta_mensaje_proxima, {fecha: formatearFechaCorta(lanzamientoMensaje, idioma)})`, estado `portada.proximamente`, aviso `portada.caja_proxima_aria`.
  - Con caso: sin `aria-disabled`, `data-proxima="no"`, número `rellenar(portada.tarjeta_mensaje, {n})`, estado `portada.estado_mensaje_jugado` (`{total}` con `formatearMiles`), `portada.estado_mensaje_en_curso` (`{k}` = respondidos + 1) o vacío; botón de casos visible si `nHoyMensaje ≥ 2`.
  - Sin caso ese día (404): `aria-disabled`, `data-proxima="no"`, `portada.estado_sin_caso`.
- R8 se vuelve a comprobar con la tarjeta 04 activa (número, estado y "Abrir" visibles) en los cinco tamaños y los dos idiomas.

### 18.6.2 Instrucciones (amplía 2.3, 15.7.2 y 16.5.1)

- `span[data-reto-nombre="mensaje"]` en `p.carpeta-pestana` (`instrucciones.pestana_mensaje`), `#instrucciones-titulo` (`portada.reto_mensaje`) y `#instrucciones-frase` (`instrucciones.frase_mensaje`). CSS: `#app[data-reto="mensaje"] [data-reto-nombre="mensaje"]` en la regla genérica.
- `#instrucciones-membrete` = `instrucciones.membrete_mensaje` / `membrete_archivo_mensaje` (`{n}`). `#instrucciones-pasos` = `instrucciones.pasos_mensaje` (4). `#instrucciones-casos-texto` = `rellenar(mensaje.caso, {n})`.
- Página de acción: `#instrucciones-modos`, `#instrucciones-modos-caja` e `#instrucciones-reglas` con `hidden`; bloque nuevo:
```html
<div id="instrucciones-reglas-mensaje" hidden>
  <h3 data-texto="instrucciones.reglas">…</h3>
  <div class="instrucciones-aviso-mensaje">
    <span class="aviso-icono" aria-hidden="true"></span>
    <p class="aviso-titulo" data-texto="instrucciones.aviso_titulo">…</p>
    <p id="instrucciones-aviso-mensaje" data-texto="mensaje.aviso_oculta">…</p>
  </div>
  <p class="instrucciones-puntos-titulo" data-texto="instrucciones.puntos_mensaje_titulo">…</p>
  <ul id="instrucciones-puntos-mensaje"></ul>   <!-- main.js: un li sin atributos por cada texto de instrucciones.puntos_mensaje (3) -->
  <div id="instrucciones-ejemplo-mensaje" aria-hidden="true">
    <span class="ejemplo-papel"></span>         <!-- ficha de papel con líneas punteadas (CSS), sin texto de ningún idioma -->
    <span class="ejemplo-chincheta"></span>
    <span class="ejemplo-sello" data-texto="mensaje.sello_titulo">…</span>
  </div>
</div>
```
- Aspecto: el recuadro de aviso igual que el de Fact or Fake; la ilustración de ejemplo crece hasta llenar el hueco (como `#instrucciones-ejemplo`) y se oculta en pantallas bajas (R19). "Abrir el caso" igual.
- R19 se comprueba también con Mensaje interceptado en los cinco tamaños y los dos idiomas.

### 18.6.3 Pantalla `mensaje`

```html
<section class="pantalla" id="pantalla-mensaje" data-fase="responder" data-eleccion="ninguna" data-cargando="no" hidden>
  <header class="mensaje-cabecera">
    <button type="button" class="boton-volver" data-accion="volver-portada"><span class="boton-volver-flecha" aria-hidden="true">←</span><span class="boton-texto" data-texto="mensaje.volver">…</span></button>
    <h2 id="mensaje-titulo"><span id="mensaje-titulo-reto" data-texto="portada.reto_mensaje">…</span> · <span id="mensaje-titulo-caso"></span></h2>
    <p id="mensaje-chip"></p>
  </header>
  <div id="mensaje-cuerpo">
    <div id="mensaje-zona-ficha">
      <p id="mensaje-etiqueta" class="solo-lectores" tabindex="-1" data-foco></p>
      <p id="mensaje-aviso" data-texto="mensaje.aviso_oculta" hidden>…</p>
      <article id="mensaje-ficha" aria-labelledby="mensaje-etiqueta">
        <header class="mensaje-ficha-cabecera" aria-hidden="true">
          <p id="mensaje-ficha-titulo"></p>
          <p class="mensaje-ficha-secreto" data-texto="mensaje.alto_secreto">…</p>
        </header>
        <p id="mensaje-texto" dir="auto" translate="no" class="notranslate"></p>
        <p id="mensaje-cargando" data-texto="mensaje.descifrando" hidden>…</p>
        <p class="mensaje-ficha-sello" aria-hidden="true" data-texto="mensaje.sello_titulo">…</p>
      </article>
      <p id="mensaje-consigna" data-texto="mensaje.consigna">…</p>
      <div id="mensaje-revelacion" role="status" aria-live="polite" hidden>
        <p id="mensaje-revelacion-banda"></p>
        <p id="mensaje-revelacion-sello"></p>
        <p id="mensaje-revelacion-titulo"></p>
        <p id="mensaje-revelacion-zona"></p>
        <p id="mensaje-revelacion-nota"></p>
        <p id="mensaje-revelacion-puntos"><span id="mensaje-puntos"></span> <span id="mensaje-puntos-etiqueta" data-texto="mensaje.puntos_etiqueta">…</span></p>
        <p id="mensaje-cuenta"></p>
        <p id="mensaje-distancia"></p>
        <p id="mensaje-credito"></p>
      </div>
    </div>
    <div id="mensaje-zona-mapa">
      <div id="mensaje-mapa" tabindex="0" role="application" data-texto-aria="mensaje.mapa_etiqueta" aria-describedby="mensaje-ayuda">
        <canvas id="mensaje-lienzo" aria-hidden="true"></canvas>
        <span id="mensaje-chincheta" aria-hidden="true" hidden></span>
        <div id="mensaje-zoom" role="group" data-texto-aria="mensaje.zoom">
          <button type="button" data-accion="mensaje-acercar" data-texto-aria="mensaje.acercar" aria-keyshortcuts="+">+</button>
          <button type="button" data-accion="mensaje-alejar" data-texto-aria="mensaje.alejar" aria-keyshortcuts="-">−</button>
        </div>
      </div>
      <p id="mensaje-ayuda"><span class="largo" data-texto="mensaje.ayuda">…</span><span class="corto" data-texto="mensaje.ayuda_corta">…</span></p>
      <ol id="mensaje-tira" data-texto-aria="mensaje.tira">
        <li data-estado="pendiente"><span class="mensaje-tira-numero">1</span><span class="mensaje-tira-puntos">—</span><span class="solo-lectores"></span></li>
        <!-- 5 li iguales (1..5) -->
      </ol>
    </div>
    <div id="mensaje-acciones">
      <button type="button" id="mensaje-sello" class="mensaje-sello" data-accion="mensaje-sello" aria-pressed="false" aria-keyshortcuts="F">
        <span class="mensaje-sello-titulo" data-texto="mensaje.sello_titulo">…</span>
        <span class="mensaje-sello-desc" data-texto="mensaje.sello_desc">…</span>
      </button>
      <button type="button" class="boton boton-primario" data-accion="mensaje-confirmar" aria-keyshortcuts="Enter" disabled><span class="boton-texto" data-texto="mensaje.confirmar">…</span></button>
      <button type="button" class="boton boton-primario" data-accion="siguiente" aria-keyshortcuts="Enter" hidden><span class="boton-texto" id="mensaje-siguiente-texto"></span></button>
    </div>
  </div>
  <p id="mensaje-anuncio" class="solo-lectores" aria-live="polite"></p>
</section>
```

**Lo que pinta main.js** (en cada render de `mensaje`):
- `#mensaje-titulo-caso` = `mensaje.caso` o `mensaje.caso_archivo` (`{n}`). CSS: mayúsculas solo en `#mensaje-titulo-reto` ("MENSAJE INTERCEPTADO · Mensaje n.º 3").
- `#mensaje-chip` = `rellenar(mensaje.chip, {i: indice + 1, puntos: formatearMiles(totalMensaje(puntos), idioma)})` ("Mensaje 2/5 · 1.850 pts").
- `#mensaje-etiqueta` = `rellenar(mensaje.etiqueta_texto, {i})`; `#mensaje-ficha-titulo` = `rellenar(mensaje.ficha_titulo, {i: String(i).padStart(2, '0')})` ("TRANSMISIÓN INTERCEPTADA · 02/05").
- `#mensaje-aviso`: visible solo en `responder` del mensaje 1 (índice 0).
- `#mensaje-texto`: `texto.texto` (solo `textContent`) cuando la fuente está lista (18.4.7); vacío mientras `data-cargando="si"` (y `#mensaje-cargando` visible) o si `texto` es `null` → `mensaje.no_disponible`.
- `data-fase` = `responder|revelacion`; `data-eleccion` = `ninguna|punto|sello` (la selección en `responder`; en `revelacion`, la respuesta: `punto`, `sello` o `ninguna` si fue ausente); `data-cargando` = `si|no`.
- **`data-verdad`** = `autentica` (real, `ficha.t === 0`) o `generada` (inventado) **solo en `revelacion`**; sin el atributo en `responder`.
- `#mensaje-sello`: `aria-pressed` = `true` con el sello elegido; `disabled` si no está `activo` o en `revelacion` (además, oculto en `revelacion`). Confirmar: `disabled` sin selección o sin `activo`; oculto en `revelacion`. Siguiente: visible solo en `revelacion`, texto `mensaje.siguiente` o, en el 5.º, `partida.boton_ver_resultado`.
- `#mensaje-tira`: cada `li` con `data-estado` = `hecho` (respondido: `.mensaje-tira-puntos` = puntos con `formatearMiles`), `actual` (`—`) o `pendiente` (`—`); su `span.solo-lectores` = `mensaje.tira_hecho` (`{i, puntos}`), `mensaje.tira_actual` o `mensaje.tira_pendiente`. Sin `data-tramo` en la partida (los hechos van todos en verde, literal del encargo).
- **Revelación** (`#mensaje-revelacion`, visible solo en `revelacion`; `#mensaje-consigna` oculta entonces), con `data-tramo` = `tramoPuntos(puntos[i])`:

| Caso | `#…-banda` | `#…-sello` | `#…-titulo` | `#…-zona` | `#…-nota` | `#mensaje-puntos` | `#mensaje-cuenta` | `#mensaje-distancia` | `#mensaje-credito` |
|---|---|---|---|---|---|---|---|---|---|
| Real + chincheta dentro | — | `mensaje.sello_real` | nombre del idioma `ficha.l[idioma]` | se habla | — | `1.000` | `mensaje.dentro` | — | sí |
| Real + chincheta fuera (< 4.000 km) | — | `sello_real` | nombre | se habla | — | puntos | `rellenar(mensaje.cuenta, {km})` ("1.000 × (1 − 272 / 4.000)") | `rellenar(mensaje.distancia, {km})` | sí |
| Real + chincheta a ≥ 4.000 km | — | `sello_real` | nombre | se habla | — | `0` | `mensaje.lejos` | `distancia` | sí |
| Real + sello | — | `sello_real` | `rellenar(mensaje.era_real, {idioma})` ("Era real: lituano") | se habla | — | `0` | `mensaje.cuenta_sello_real` | — | sí |
| Inventado + sello | — | `mensaje.sello_titulo` (FALSIFICACIÓN) | `mensaje.bien_visto` | — | `ficha.x[idioma]` | `1.000` | — | — | — |
| Inventado + chincheta | — | `sello_titulo` | `mensaje.colado` | — | `ficha.x[idioma]` | `0` | `mensaje.cuenta_punto_inventado` | — | — |
| Ausente (real) | `mensaje.oculta` | `sello_real` | nombre | se habla | — | `0` | — | — | sí |
| Ausente (inventado) | `mensaje.oculta` | `sello_titulo` | `mensaje.era_inventado` | — | `ficha.x[idioma]` | `0` | — | — | — |

  - `{km}` = `formatearMiles(max(1, round(cercano.km)), idioma)`. `{idioma}` = `ficha.l[idioma]` tal cual (en minúscula en español, "Era real: lituano"); en `#mensaje-revelacion-titulo` el nombre suelto lleva la primera letra en mayúscula por CSS (`::first-letter`).
  - "Se habla" (`#mensaje-revelacion-zona`): con `ficha.p` no vacío, `rellenar(mensaje.se_habla, {paises})` con `paises` = los nombres (`new Intl.DisplayNames([LOCALES[idioma]], {type: 'region'}).of(codigo)`, o el código si falla) de `paisesPrincipales(ficha, paises, 4).codigos`, unidos con ", " y, si `resto > 0`, `rellenar(mensaje.y_mas, {paises: lista, k: resto})`. Sin países: `rellenar(mensaje.zona_circulo, {pais: nombre de paisDeCirculo(ficha.c[0])})` [DP-182]. Una línea, elipsis si no cabe.
  - `#mensaje-credito` (reales, `ficha.v === 2`): 18.10.1. Con `ficha.v === 1` (UDHR, desactivada): vacío.
  - Todo con `textContent`; los nombres, la nota y los autores son datos.
- `.mensaje-ficha-sello` (sello rojo "FALSIFICACIÓN" girado sobre el texto): visible con `data-eleccion="sello"` en `responder` y con `data-verdad="generada"` en `revelacion`. En `revelacion` de un inventado, el texto pasa a gris `#8f98a8`.
- Al pasar al siguiente mensaje se vacían `#mensaje-texto`, toda la revelación y la etiqueta del mapa.

**Estilo** (literal del encargo, con lo necesario para el contraste AA):
- Fondo de la pantalla como los otros retos (`--color-fondo`). Cabecera: "volver" (borde ámbar discontinuo, ≥ 44 px), título (Oswald; reto en mayúsculas), chip ámbar (`#f2a93b` sobre fondo oscuro, texto oscuro `#0b0f17`, Special Elite).
- Ficha: papel **`#e9dcc0`**, girada **−1°**, sombra (`0 6px 18px rgba(0,0,0,.45)`); cabecera con "TRANSMISIÓN INTERCEPTADA · 02/05" en **Special Elite `#625a49`** y "ALTO SECRETO" en rojo `#9b1c1c` a la derecha; texto en `font-family: 'mensaje-actual', 'Noto Serif', Georgia, serif` (la familia es una **constante**), color `#1d1a14`, interlineado 1,5, tamaño de 18.6.6. `user-select: none` (y prefijos).
- Consigna: Special Elite pequeño (13–14 px), gris claro `#b8bec9` sobre el fondo, mayúsculas tal cual.
- Botón sello: fondo papel `#e9dcc0`, **borde 4 px discontinuo `#9b1c1c`**, texto rojo `#9b1c1c` (AA sobre el papel), "FALSIFICACIÓN" en Oswald y " · idioma inventado" (separador por CSS, `::before` del `.mensaje-sello-desc`) en Special Elite, girado **−1,5°**; marcado (`aria-pressed="true"`): relleno rojo suave `#f3d0c8`, borde continuo y una marca de sello visible (aspa o tampón con CSS). ≥ 44 px de alto.
- "Confirmar origen": rojo **`#9b1c1c`**, texto blanco, **Oswald**, ≥ 48 px de alto. Desactivado: opacidad 0,45.
- Mapa: océano `#1b2a40`, tierra `#7d725b`, fronteras `#121826`, zonas `#f2a93b`, chincheta `#e05a4f` con anillo, línea `#e9dcc0`. `#mensaje-mapa` con borde de 1 px `#2b3039` y esquinas de 6 px; botones `+`/`−` de 44 x 44 px arriba a la derecha (fondo `#0b0f17` al 85 %, texto `#e9dcc0`, foco visible).
- Ayuda: 13 px, gris claro.
- Tira: 5 casillas iguales en una fila; **hecho**: fondo **verde `#1e5d3a`** y puntos en blanco; **actual**: borde **ámbar** `#f2a93b` de 2 px; **pendiente**: gris `#3a3f4a` con "—" en `#8f98a8`. Número pequeño arriba, puntos debajo (Oswald).
- Revelación: sello verde "IDIOMA REAL" (`#1e5d3a`, borde y texto, girado −3°) o rojo "FALSIFICACIÓN" (`#9b1c1c`); título grande (Oswald, 28–40 px); "Se habla en" 14–16 px; puntos grandes (Oswald, 40–56 px) en el color del tramo (`alto` verde `#4fa173` sobre fondo oscuro, `medio` ámbar `#f2a93b`, `bajo` rojo claro `#e05a4f`) [DP-179]; cuenta pequeña (Special Elite 13 px, gris); crédito 12 px. Banda de ausencia: rojo claro sobre fondo oscuro, AA.
- `prefers-reduced-motion`: sin animación de zoom ni de encuadre, sin caída del sello (aparece fijo).

### 18.6.4 Resultado, ya jugado y ficha (amplía 15.7.4)

**Resultado** con `reto === 'mensaje'`:
- `#resultado-aciertos` = `rellenar(mensaje.total, {total: formatearMiles(total, idioma)})` ("3.782 / 5.000").
- `#resultado-reto` = `etiquetaResultado([portada.reto_mensaje, mensaje.caso | mensaje.caso_archivo])`.
- `#resultado-mensaje` = `tarjeta.frases_mensaje[fraseMensaje(total)]` (las mismas frases que el PNG).
- `#resultado-sello` = `resultado.sello_cerrado`.
- `#resultado-revision`: 5 `li` con `button.miniatura[data-accion="ver-ficha"][data-prueba="1..5"][data-tramo][aria-haspopup="dialog"]` que contienen `span.mini-numero` ("01"…"05"), `span.mini-puntos` (puntos con `formatearMiles`) y `span.solo-lectores` (`mensaje.tira_hecho`). Colores por tramo [DP-179]: `alto` verde `#1e5d3a`, `medio` ámbar `#f2a93b` (texto oscuro), `bajo` rojo `#9b1c1c`; texto blanco salvo en ámbar. Sin `data-verdad` (las casillas no dicen si era real o inventado; eso está en la ficha al abrirla). `#resultado-nota` con `span[data-reto-nombre="mensaje"]` (`resultado.nota_mensaje`).
- `#resultado-rachas`: racha y mejor racha de `identifaiit.mensaje.v1` (en prueba, del almacén de prueba); `#resultado-abiertas` oculto; cuenta atrás como los otros retos (solo hoy); en archivo, `resultado.nota_archivo`. "Jugar un caso anterior" visible si `nHoyMensaje ≥ 2`. "Compartir resultado" (18.9).

**Diálogo `#ficha`** (amplía 2.3): bloque nuevo dentro de `dialog#ficha`, antes del botón Cerrar:
```html
<div id="ficha-mensaje" hidden>
  <p id="ficha-mensaje-texto" dir="auto" translate="no" class="notranslate"></p>
  <p id="ficha-mensaje-sello"></p>
  <p id="ficha-mensaje-titulo"></p>
  <p id="ficha-mensaje-zona"></p>
  <p id="ficha-mensaje-nota"></p>
  <p id="ficha-mensaje-respuesta"></p>
  <p id="ficha-mensaje-puntos"></p>
  <p id="ficha-mensaje-credito"></p>
</div>
```
- Al abrir la casilla `i` (solo en `resultado`): `#ficha-titulo` = `rellenar(mensaje.ficha_resultado, {i})`; main.js descifra **ese** texto y **esa** ficha (`desofuscarTextoMensaje`, `desofuscarFichaMensaje`), carga su fuente bajo `mensaje-actual` (como 18.4.7) y pinta lo mismo que la revelación (sin mapa) más `#ficha-mensaje-respuesta` = `mensaje.respuesta_punto` (`{lat}`, `{lon}` con `formatearCoordenada`), `mensaje.respuesta_sello` o `mensaje.respuesta_ausente`. `#ficha-mensaje[data-verdad]` mientras está abierta. Al cerrar, se vacía todo y se quita la cara de la fuente. Los demás bloques del diálogo (`#ficha-img`, `#ficha-afirmacion`, confesión, aclaración) con `hidden`. Copia bloqueada en el texto [DP-188].
- R11 (diálogo) con el texto de 250 grafemas y 3 frases de crédito, sin deslizar la página (el diálogo puede desplazarse por dentro).

**Ya jugado** con `reto === 'mensaje'`: `#ya-jugado-reto` como `#resultado-reto`; `#ya-jugado-aciertos` = `mensaje.total`; `#ya-jugado-modo` y `#ya-jugado-codigo` con `hidden`; `#ya-jugado-cuadros` = `filaMensaje(puntos)` con `aria-label` = `rellenar(mensaje.cuadros_etiqueta, {total})`; racha y cuenta atrás como los otros. Con la partida en otra pestaña: solo `avisos.otra_pestana` y "Volver". No abre fichas.

**Cargando**: `#pantalla-cargando p[role="status"]` pasa a tener dos hijos `span[data-reto-nombre="imagenes"][data-texto="cargando.texto"]` y `span[data-reto-nombre="mensaje"][data-texto="cargando.texto_mensaje"]` (la regla genérica muestra el del reto activo).

**Error**: `#error-texto` = `errores.mapa` con `error === 'mapa'`.

### 18.6.5 `#app`
- `#app[data-reto]` admite `mensaje`; `data-modo` vacío con este reto.

### 18.6.6 Composición sin deslizar: regla **R24** (2.6) [D-351]

Tamaños de letra del texto del mensaje (punto de partida del ajuste de 18.4.7 → mínimo): **ordenador 25 px → 18 px**; **móvil 17 px → 13 px**; **apaisado bajo 15 px → 11 px**. Interlineado 1,5 (puede bajar a 1,35 en el ajuste).

- **Ordenador** (ancho ≥ 900 px y alto ≥ 560 px; 1280x720, 1920x1080): contenedor de ancho máximo 100 rem (1600 px), centrado. Cabecera en una fila. Debajo, **dos columnas 40 / 60** (`grid-template-columns: 2fr 3fr`, separación 24 px): **izquierda** `#mensaje-zona-ficha` (ficha, consigna o revelación) y debajo `#mensaje-acciones` (sello encima, "Confirmar origen" a todo el ancho de la columna; en la revelación, solo "Siguiente mensaje"); **derecha** `#mensaje-zona-mapa`: el mapa ocupa todo el alto libre, debajo la ayuda (larga) y la tira. `grid-template-areas: "ficha mapa" "acciones mapa"`.
- **Apaisado bajo** (alto < 560 px y ancho > alto; 640x360): dos columnas 40 / 60; cabecera compacta (40 px; el texto de "volver" se oculta y queda la flecha con su nombre accesible); consigna y ayuda ocultas (siguen en las instrucciones y en `aria-describedby`); el sello sin su descripción (solo "FALSIFICACIÓN") y "Confirmar origen" **en una fila** bajo la ficha; tira de 28 px bajo el mapa. En la revelación, el texto del mensaje se limita a 2 líneas (`line-clamp`) y la revelación usa el resto de la columna izquierda.
- **Móvil** (el resto; 360x640, 390x844): **una columna**: cabecera; ficha; **mapa a todo el ancho** (crece; mínimo 140 px de alto en `responder` y 120 px en `revelacion`); ayuda corta (una línea); tira (solo si el alto es ≥ 700 px; a 360x640 se oculta: el chip ya dice el mensaje y los puntos); **abajo el sello y "Confirmar origen" en una fila** (50 % cada uno, ≥ 48 px). Consigna oculta (`grid-template-areas: "ficha" "mapa" "acciones"`). En la revelación: el texto se limita a 3 líneas, la revelación queda entre la ficha y el mapa, "Se habla en" en una línea con elipsis, y abajo solo "Siguiente mensaje".
- **Siempre**: la pantalla no se desplaza (`overflow: hidden` en la sección); ningún botón se corta; áreas táctiles ≥ 44 px; el texto del mensaje se ve **entero** sin deslizar con textos de 250 grafemas en latino, cirílico, árabe (RTL) y devanagari, y CJK de 250 grafemas salvo en 640x360, donde el texto puede deslizarse **por dentro** de la ficha (reserva R13, nunca la página).
- **Criterio** (Playwright, Chromium y WebKit, `en` y `es`): 360x640, 390x844, 640x360, 1280x720 y 1920x1080, en `responder` (sin selección, con chincheta, con sello) y en `revelacion` (real dentro, real fuera con 3 frases de crédito, real con sello, inventado, ausente), con los textos más largos de `js/textos.js`: `document.scrollingElement.scrollHeight ≤ innerHeight`, nada cortado ni solapado, capturas en `capturas/mensajes/interfaz/`. Las medidas exactas las ajusta el perito-visual mientras se cumpla esto.

---

## 18.7 Almacenamiento (`js/almacen.js`, agente-de-campo) [D-356]

### 18.7.1 `identifaiit.mensaje.v1` (progreso del día)

```json
{
  "version": 1,
  "partidas": {
    "2027-01-14": {
      "n": 3,
      "estado": "en_curso",
      "respuestas": [{"tipo": "punto", "lat": 40.42, "lon": -3.7}, {"tipo": "sello"}, {"tipo": "ausente"}, null, null],
      "puntos": [932, 1000, 0, null, null],
      "vista": 3,
      "salida": 1768400000000,
      "sesion": "q2w8e4r1"
    }
  },
  "racha": 2,
  "mejorRacha": 5
}
```
- Clave de partida: la fecha ISO (Madrid, o la de la prueba) del caso; `n` = número de mensajes.
- **Forma válida**: `n` entero ≥ 1; `estado` `en_curso` o `terminada`; `respuestas` de 5 con prefijo no nulo (`{tipo: 'punto', lat, lon}` con `|lat| ≤ 90`, `−180 ≤ lon < 180` y 2 decimales; `{tipo: 'sello'}`; `{tipo: 'ausente'}`; claves exactas); `puntos` de 5 alineado con `respuestas` (enteros 0–1000; `ausente` → 0; `sello` → 0 o 1000); `terminada` ⇔ 5 respuestas; `vista` entero de −1 a 4 (−1 = ninguno presentado sin responder; si ≥ 0, es justo el primer índice sin respuesta); `salida` `null` o entero ≥ 0 (ms desde 1970); `sesion` como en la caja. Una partida mal formada se descarta (solo ella).
- **Nada del idioma**: ni nombres, ni ISO, ni tipo real/inventado, ni zonas, ni textos. Los puntos y la respuesta del jugador no revelan nada de los mensajes sin responder.
- **Racha** = `calcularRacha(partidas, fecha)` sobre las `terminada` (también las cerradas a medianoche), como los otros retos. `mejorRacha` = máximo histórico. **Estadísticas**: solo racha y mejor racha (no hay más) [D-356].
- Con `LANZAMIENTOS.mensaje` definido, al leer se descartan las partidas con fecha anterior al lanzamiento (como la caja, 16.6).

### 18.7.2 Otros almacenes
- **`identifaiit.mensaje.archivo.v1`** (casos anteriores): `{version: 1, partidas: {fecha: partida}}`, misma forma de partida, **sin** `racha` ni `mejorRacha`. No cuenta para la racha.
- **Prueba local** (18.1.2): `identifaiit.prueba.mensaje.v1` e `identifaiit.prueba.mensaje.archivo.v1`, mismas formas. Las funciones de lectura y escritura reciben la clave como parámetro (por defecto, las reales).
- Ni `identifaiit.v3`, ni `identifaiit.archivo.v1`, ni los de la caja se tocan. `ajustes.reto` de `identifaiit.v3` puede valer `'mensaje'` (la JS anterior lo ignora).
- **`localStorage` no disponible**: mismo respaldo en `sessionStorage` y mismo `#aviso-almacen` que los otros retos; previsualización (`?fecha=` sin prueba): en memoria.
- **Privacidad**: las páginas de privacidad y cookies listan las dos claves nuevas **solo tras el lanzamiento** (contenido condicionado, 18.11.2). Las de prueba no se mencionan (solo existen en local).

### 18.7.3 Funciones (ninguna lanza)

| Exportación | Descripción |
|---|---|
| `CLAVE_MENSAJE`, `CLAVE_MENSAJE_ARCHIVO`, `CLAVES_PRUEBA_MENSAJE`, `VERSION_MENSAJE` | `'identifaiit.mensaje.v1'`, `'identifaiit.mensaje.archivo.v1'`, `{dia: 'identifaiit.prueba.mensaje.v1', archivo: 'identifaiit.prueba.mensaje.archivo.v1'}`, `1`. |
| `mensajeInicial()`, `mensajeArchivoInicial()` | 18.7.1 / 18.7.2 vacíos. |
| `leerMensajeConRespaldo(local, sesion, clave = CLAVE_MENSAJE)`, `actualizarMensaje(cambio, enMemoria, local, sesion, clave)`, y los dos `…Archivo…` | Como los de la caja (sondeo, respaldo, relectura antes de escribir). |
| `registrarInicioMensaje(datos, {fecha, n, sesion})` | Partida `en_curso` vacía (`respuestas`/`puntos` 5 × `null`, `vista: -1`, `salida: null`); nada si ya existe. |
| `tomarMensaje(datos, fecha, sesion)` | Cambia la `sesion` de una partida `en_curso`. |
| `registrarVistaMensaje(datos, fecha, indice, sesion)` | `vista = indice`, `salida = null`, si es editable e `indice` es el primero sin respuesta. |
| `registrarSalidaMensaje(datos, fecha, ms, sesion)` | `salida = ms` si es editable y `vista ≥ 0`. |
| `limpiarSalidaMensaje(datos, fecha, sesion)` | `salida = null`. |
| `registrarRespuestaMensaje(datos, fecha, {indice, respuesta, puntos}, sesion)` | Si es editable, `indice` es el primero sin respuesta y la respuesta y los puntos son válidos: los pone, `vista: -1`, `salida: null`; con la 5.ª, `estado: 'terminada'` y, **en el almacén del día**, recalcula `racha` y `mejorRacha`. Si no, sin cambios. |
| `resolverAusenciaMensaje(datos, fecha, ahoraMs, maxMs = 3000)` | → `{datos, revelar}`. Si la partida está `en_curso`, `vista ≥ 0` y (`salida === null` o `ahoraMs − salida > maxMs`): esa posición pasa a `{tipo: 'ausente'}` con 0 puntos (y, si era la 5.ª, `terminada` con racha), `vista: -1`, `salida: null`, y `revelar = vista`. Si `ahoraMs − salida ≤ maxMs`: `salida: null`, `revelar: null` (se vuelve a presentar). Sin partida o sin `vista`: sin cambios, `revelar: null`. |
| `cerrarMensajePasado(datos, hoyISO)` | Toda `en_curso` con fecha `< hoyISO` → `terminada`, pendientes `{tipo: 'ausente'}`/0, `vista: -1`, `salida: null`; recalcula `mejorRacha` (solo en el almacén del día; el de archivo no se cierra). |
| `partidaMensajeDeCaso(datosDia, datosArchivo, fecha)` | `{partida, origen} \| null`, como `partidaCajaDeCaso`. |
| `resumenPartidaMensaje(partida)` | `{respuestas, puntos}` de una `en_curso` (para `enCurso`), o `null`. |

- **Escritura**: siempre con `actualizar*`; cada respuesta se guarda **antes** de pintar la revelación (recargar en la revelación no repite el mensaje).
- **Sesión**: `editable` = `en_curso` y misma `sesion`. Otra pestaña que reanuda la toma (`tomarMensaje`); la primera lo ve por `storage` y pasa a `ya-jugado` con `avisos.otra_pestana` (como la caja, D-283).

---

## 18.8 Textos (cronista: `js/textos.js` y `herramientas/contenido/`) [D-351, DP-185]

"Exacto" = literal del usuario (no se cambia); "propuesta" = del inspector o del cronista, la revisa el usuario. Marcadores iguales en `en` y `es`. Cifras: `es` con punto de millares desde 4 cifras y coma decimal; `en` con coma de millares y punto decimal (los valores de las plantillas ya llevan "1.000"/"1,000"; los números variables se formatean con `formatearMiles`). **En la plantilla** (`[[clave]]` + `data-texto`) van los textos fijos; **main.js** rellena los que llevan marcadores o dependen del estado (columna "Dónde").

### 18.8.1 Claves nuevas

| Clave | `en` | `es` | Estado | Dónde |
|---|---|---|---|---|
| `portada.tarjeta_mensaje` | Message No. {n} | Mensaje n.º {n} | exacto | main.js |
| `portada.tarjeta_mensaje_proxima` | Message No. 1 · {fecha} | Mensaje n.º 1 · {fecha} | propuesta | main.js |
| `portada.estado_mensaje_jugado` | Filed · {total} pts | Archivado · {total} pts | propuesta | main.js |
| `portada.estado_mensaje_en_curso` | In progress · {k}/5 | En curso · {k}/5 | propuesta | main.js |
| `casos.titulo_mensaje` | Past messages | Mensajes anteriores | propuesta | main.js |
| `casos.vacia_mensaje` | No earlier messages yet. | Aún no hay mensajes anteriores. | propuesta | main.js |
| `casos.estado_mensaje_jugado` | ✓ {total} | ✓ {total} | propuesta | main.js |
| `instrucciones.pestana_mensaje` | Intercepted message | Mensaje interceptado | exacto | plantilla |
| `instrucciones.frase_mensaje` | Where does each message come from? | ¿De dónde viene cada mensaje? | propuesta | plantilla |
| `instrucciones.membrete_mensaje` | Briefing · Message No. {n} | Informe · Mensaje n.º {n} | propuesta | main.js |
| `instrucciones.membrete_archivo_mensaje` | Archive · Message No. {n} | Archivo · Mensaje n.º {n} | propuesta | main.js |
| `instrucciones.pasos_mensaje` (4) | "Five intercepted messages, one at a time." · "Real language? Drop the pin where it's spoken." · "Made up? Mark the FORGERY stamp (key F)." · "Up to 1,000 points each: the closer, the more." | "Cinco mensajes interceptados, uno a uno." · "¿Idioma real? Clava la chincheta donde se habla." · "¿Inventado? Marca el sello FALSIFICACIÓN (tecla F)." · "Hasta 1.000 puntos cada uno: cuanto más cerca, más." | propuesta | main.js |
| `instrucciones.puntos_mensaje_titulo` | SCORING | PUNTUACIÓN | propuesta | plantilla |
| `instrucciones.puntos_mensaje` (3) | "Pin inside the language's area: 1,000 points." · "Outside: fewer points the farther away; 4,000 km or more scores 0." · "Stamp on a made-up language: 1,000; on a real one, 0." | "Chincheta dentro de la zona del idioma: 1.000 puntos." · "Fuera: menos cuanto más lejos; a 4.000 km o más, 0." · "Sello en un idioma inventado: 1.000; en uno real, 0." | propuesta | main.js |
| `cargando.texto_mensaje` | Unfolding the map... | Desplegando el mapa... | propuesta | plantilla |
| `errores.mapa` | The map could not be loaded. Check your connection. | No se pudo cargar el mapa. Revisa tu conexión. | propuesta | main.js |
| `mensaje.volver` | All case files | Todos los expedientes | como `caja.volver` | plantilla |
| `mensaje.caso` | Message No. {n} | Mensaje n.º {n} | exacto | main.js |
| `mensaje.caso_archivo` | Message No. {n} (archive) | Mensaje n.º {n} (archivo) | propuesta | main.js |
| `mensaje.chip` | Message {i}/5 · {puntos} pts | Mensaje {i}/5 · {puntos} pts | `es` exacto | main.js |
| `mensaje.etiqueta_texto` | Message {i} of 5 | Mensaje {i} de 5 | propuesta | main.js |
| `mensaje.ficha_titulo` | INTERCEPTED TRANSMISSION · {i}/05 | TRANSMISIÓN INTERCEPTADA · {i}/05 | `es` exacto | main.js |
| `mensaje.alto_secreto` | TOP SECRET | ALTO SECRETO | `es` exacto | plantilla |
| `mensaje.descifrando` | Decoding the transmission... | Descifrando la transmisión... | propuesta | plantilla |
| `mensaje.no_disponible` | This transmission can't be read. Try reloading the page. | Esta transmisión no se puede leer. Prueba a recargar la página. | propuesta | main.js |
| `mensaje.consigna` | REAL LANGUAGE? POINT TO WHERE IT COMES FROM ON THE MAP. MADE UP? MARK THE STAMP. | ¿IDIOMA REAL? SEÑALA EN EL MAPA DE DÓNDE VIENE. ¿INVENTADO? MARCA EL SELLO. | `es` exacto | plantilla |
| `mensaje.aviso_oculta` | Leaving the page for more than a few seconds scores 0 for that message. | Salir de la página más de unos segundos deja ese mensaje a 0. | propuesta | plantilla |
| `mensaje.sello_titulo` | FORGERY | FALSIFICACIÓN | `es` exacto | plantilla |
| `mensaje.sello_desc` | made-up language | idioma inventado | `es` exacto | plantilla |
| `mensaje.confirmar` | Confirm origin | Confirmar origen | `es` exacto | plantilla |
| `mensaje.siguiente` | Next message → | Siguiente mensaje → | `es` exacto | main.js |
| `mensaje.ayuda` | Tap the map to drop the pin. Pinch or use + / − to zoom in. You can move it before confirming. | Toca el mapa para clavar la chincheta. Pellizca o usa + / − para acercarte. Puedes moverla antes de confirmar. | `es` exacto | plantilla |
| `mensaje.ayuda_corta` | Tap to drop the pin. Pinch to zoom. | Toca para clavar. Pellizca para acercarte. | propuesta | plantilla |
| `mensaje.mapa_etiqueta` | World map. Arrows: move the pin; + and −: zoom; F: stamp; Enter: confirm. | Mapamundi. Flechas: mover la chincheta; + y −: zoom; F: sello; Intro: confirmar. | propuesta | plantilla (`data-texto-aria`) |
| `mensaje.zoom`, `mensaje.acercar`, `mensaje.alejar` | Zoom · Zoom in · Zoom out | Zoom · Acercar · Alejar | propuesta | plantilla (aria) |
| `mensaje.tira` | Points per message | Puntos por mensaje | propuesta | plantilla (aria) |
| `mensaje.tira_hecho`, `tira_actual`, `tira_pendiente` | Message {i}: {puntos} points · Message {i}: in progress · Message {i}: pending | Mensaje {i}: {puntos} puntos · Mensaje {i}: en curso · Mensaje {i}: pendiente | propuesta | main.js |
| `mensaje.puntos_cardinales` | `{n: 'N', s: 'S', e: 'E', o: 'W'}` | `{n: 'N', s: 'S', e: 'E', o: 'O'}` | propuesta | main.js |
| `mensaje.anuncio_chincheta` | Pin at {lat}, {lon} | Chincheta en {lat}, {lon} | propuesta | main.js |
| `mensaje.anuncio_sello_marcado`, `anuncio_sello_quitado` | FORGERY stamp marked · Stamp removed | Sello FALSIFICACIÓN marcado · Sello quitado | propuesta | main.js |
| `mensaje.anuncio_zoom` | Zoom ×{zoom} | Zoom ×{zoom} | propuesta | main.js |
| `mensaje.sello_real` | REAL LANGUAGE | IDIOMA REAL | `es` exacto | main.js |
| `mensaje.se_habla` | Spoken in: {paises} | Se habla en: {paises} | `es` exacto | main.js |
| `mensaje.y_mas` | {paises} and {k} more | {paises} y {k} más | propuesta | main.js |
| `mensaje.zona_circulo` | Spoken in part of {pais} | Se habla en una zona de {pais} | propuesta | main.js |
| `mensaje.era_real` | It was real: {idioma} | Era real: {idioma} | `es` exacto | main.js |
| `mensaje.bien_visto` | Well spotted! It was made up | ¡Bien visto! Era inventado | `es` exacto | main.js |
| `mensaje.colado` | You fell for it: it was made up | Te la han colado: era inventado | `es` exacto | main.js |
| `mensaje.era_inventado` | It was made up | Era inventado | propuesta | main.js |
| `mensaje.oculta` | You left the page for more than a few seconds: 0 points. | Saliste de la página más de unos segundos: 0 puntos. | propuesta | main.js |
| `mensaje.puntos_etiqueta` | points | puntos | propuesta | plantilla |
| `mensaje.cuenta` | 1,000 × (1 − {km} / 4,000) | 1.000 × (1 − {km} / 4.000) | `es` exacto | main.js |
| `mensaje.dentro` | Inside the area: 1,000 | Dentro de la zona: 1.000 | propuesta | main.js |
| `mensaje.lejos` | 4,000 km or more: 0 | A 4.000 km o más: 0 | propuesta | main.js |
| `mensaje.cuenta_sello_real` | The stamp only scores on made-up texts | El sello solo puntúa en los inventados | propuesta | main.js |
| `mensaje.cuenta_punto_inventado` | A pin scores nothing on a made-up text | La chincheta no puntúa en un inventado | propuesta | main.js |
| `mensaje.distancia` | {km} km to the nearest area | {km} km hasta la zona más cercana | propuesta | main.js |
| `mensaje.km` | {km} km | {km} km | exacto | main.js (lienzo) |
| `mensaje.credito_una`, `credito_varias` | Sentence from Tatoeba · Sentences from Tatoeba | Frase de Tatoeba · Frases de Tatoeba | `es` exacto (una) | main.js |
| `mensaje.credito_aria` | Sentence {id} by {autor} on Tatoeba (opens in a new tab) | Frase {id} de {autor} en Tatoeba (se abre en otra pestaña) | propuesta | main.js |
| `mensaje.licencia_aria` | License {licencia} (opens in a new tab) | Licencia {licencia} (se abre en otra pestaña) | propuesta | main.js |
| `mensaje.total` | {total} / 5,000 | {total} / 5.000 | `es` exacto | main.js |
| `mensaje.cuadros_etiqueta` | {total} of 5,000 points | {total} de 5.000 puntos | propuesta | main.js |
| `mensaje.ficha_resultado` | Message {i}/5 | Mensaje {i}/5 | propuesta | main.js |
| `mensaje.respuesta_punto`, `respuesta_sello`, `respuesta_ausente` | Your pin: {lat}, {lon} · You marked the stamp · No answer: you left the page | Tu chincheta: {lat}, {lon} · Marcaste el sello · Sin respuesta: saliste de la página | propuesta | main.js |
| `resultado.nota_mensaje` | Tap a message to see it again | Toca un mensaje para volver a verlo | propuesta | plantilla |
| `avisos.prueba_mensaje` | Local test of Intercepted message · Message No. {n} ({fecha}). Saved separately. | Prueba local de Mensaje interceptado · Mensaje n.º {n} ({fecha}). Se guarda aparte. | propuesta | main.js |
| `tarjeta.pestana_mensaje` | INTERCEPTED MESSAGE | MENSAJE INTERCEPTADO | `es` exacto | compartir.js |
| `tarjeta.mensaje`, `tarjeta.mensaje_archivo` | MESSAGE No. {n} · {fecha} · MESSAGE No. {n} (ARCHIVE) · {fecha} | MENSAJE N.º {n} · {fecha} · MENSAJE N.º {n} (ARCHIVO) · {fecha} | propuesta | compartir.js |
| `tarjeta.total_sobre` | / 5,000 | / 5.000 | `es` exacto | compartir.js |
| `tarjeta.frases_mensaje` (6, de peor a mejor) | Better stick to a translator · Lost among languages · Meh, nothing special · Not bad at all · Language expert · You should work as a translator | Mejor usa el traductor · Perdido en los idiomas · Meh, sin más · No se te da mal · Experto en idiomas · Deberías trabajar como traductor | **exacto** | compartir.js y main.js |
| `compartir.texto_png_mensaje` | Where is it from? {url} | ¿De dónde viene? {url} | **exacto** | main.js |
| `compartir.plantilla_mensaje` | `identifAI-it Message No. {caso}\n{total}/5,000\n{cuadros}\nStreak: {racha}\n{url}` | `identifAI-it Mensaje n.º {caso}\n{total}/5.000\n{cuadros}\nRacha: {racha}\n{url}` | propuesta [DP-181] | compartir.js |
| `compartir.plantilla_mensaje_archivo` | `identifAI-it Message No. {caso} (archive)\n{total}/5,000\n{cuadros}\n{url}` | `identifAI-it Mensaje n.º {caso} (archivo)\n{total}/5.000\n{cuadros}\n{url}` | propuesta | compartir.js |
| `creditos.mensajes` | Intercepted message | Mensaje interceptado | exacto | creditos.mjs |
| `creditos.mensajes_intro` | The real messages are sentences from Tatoeba by their authors (CC BY 2.0 FR; some CC0 1.0). Each real message shows its author and a link to the sentence once you answer. Changes: some messages join two or three sentences; spacing and Unicode form are normalised. Made-up texts are generated from a statistical model of Tatoeba sentences. | Los mensajes reales son frases de Tatoeba de sus autores (CC BY 2.0 FR; algunas, CC0 1.0). Cada mensaje real muestra su autor y un enlace a la frase al responder. Cambios: algunos mensajes unen dos o tres frases; se normalizan los espacios y la forma Unicode. Los textos inventados salen de un modelo estadístico de frases de Tatoeba. | propuesta | creditos.mjs |
| `creditos.mensajes_fuentes` | Data sources | Fuentes de datos | propuesta | creditos.mjs |

Valores que **no** cambian y se reutilizan: `portada.reto_mensaje` (exacto), `portada.desc_reto_mensaje`, `portada.desc_corta_mensaje`, `portada.proximamente`, `portada.caja_proxima_aria`, `instrucciones.reglas`, `instrucciones.aviso_titulo`, `partida.boton_ver_resultado`, `resultado.*` de rachas y cuenta atrás, `tarjeta.sello` ("CASO CERRADO", exacto), `tarjeta.sello_pleno`, `tarjeta.racha*`, `tarjeta.archivo*`, `avisos.otra_pestana`.

Límites (para R24): `mensaje.consigna` ≤ 90 caracteres; `mensaje.ayuda_corta` ≤ 45; `mensaje.chip` rellenado ≤ 30; `mensaje.sello_desc` ≤ 20; los títulos de revelación ≤ 40; `tarjeta.frases_mensaje` ≤ 40 (dos líneas de 46 px en el PNG).

### 18.8.2 Contenido (`herramientas/contenido/{en,es}/`)
Bloques **condicionados al lanzamiento** (18.11.2), entre `<!-- solo-mensaje -->` y `<!-- /solo-mensaje -->`:
- `como_jugar.html`: apartado "Mensaje interceptado" (reglas de 18.2, la regla de los 3 s, puntuación con el ejemplo "a 272 km: 1.000 × (1 − 272 / 4.000) = 932"), su línea en "Tu intento", "Racha", "Compartir", "Casos anteriores" (Mensaje n.º N ▾) y "Teclas" (flechas, + / −, F, Intro).
- `preguntas.html`: 3–5 preguntas (de dónde salen los textos; qué es una zona; por qué un idioma "suena" a otro país; qué es un inventado; por qué no hay mensaje de días futuros).
- `privacidad.html` y `cookies.html`: las dos claves de 18.7.
- `sobre.html`: una frase sobre el cuarto juego.
- Front matter: `descripcion_mensaje:` opcional, que **sustituye** a `descripcion:` cuando el reto está lanzado.
- Actualizar `modificado` solo cuando se publique (el generador lo hace igual con o sin bloque).

---

## 18.9 Compartir (`js/compartir.js`, agente-de-campo) [D-357]

### 18.9.1 Reglas
- Mismo botón y flujo que 14.3 (`navigator.share({files, text})` → descarga + portapapeles → reserva de solo texto).
- Texto que acompaña al PNG (`compartir.texto_png_mensaje`, **exacto**): "Where is it from? {url}" / "¿De dónde viene? {url}", con `{url}` = `urlDelJuego()` ("https://identifaiit.com/es/") o, desde un caso anterior, `urlDeCaso(base, n, 'mensaje')` (`?reto=mensaje&caso=N`).
- **Nunca** en la imagen ni en el texto: idiomas, textos, países, zonas, notas, autores, coordenadas, ni si cada mensaje era real o inventado. Solo puntos por posición, total, número y fecha del caso y racha.
- `nombrePng({reto: 'mensaje', n, archivo})` → `identifaiit-mensaje-{n}.png` / `identifaiit-mensaje-{n}-archivo.png` (sin cambios de código).

### 18.9.2 PNG de 1080 x 1080 (sobre 14.3.4 y 15.8.2)

`datosTarjeta({reto: 'mensaje', n, fechaTexto, puntos, racha, archivo, locale, idioma, textos})`:
- Valida `puntos`: 5 enteros 0–1000 (`TypeError` si no). `total = totalMensaje(puntos)`; `pleno = total === 5000`.
- Devuelve el objeto de 14.3.6 con: `paleta` `pleno|normal`; `caso` = `tarjeta.mensaje` / `mensaje_archivo` (`{n}`, `{fecha}` en mayúsculas); `pestana` = `tarjeta.pestana_mensaje` ("MENSAJE INTERCEPTADO"); `tema: null`; `sello: {titulo: pleno ? tarjeta.sello_pleno : tarjeta.sello, estrellas: pleno, nota: formatearMiles(total, idioma), subnota: tarjeta.total_sobre, color: pleno ? 'dorado' : null}` [DP-180]; `frase` = `tarjeta.frases_mensaje[fraseMensaje(total)]` en mayúsculas; `polaroids: null`; `registro: null`; **`fichas`**: 5 × `{numero: '01'…'05', puntos: formatearMiles(p, idioma), tramo: tramoPuntos(p)}`; `pie` como los otros (racha o archivo, con sus variantes de pleno).

`DISENO.fichas` (nuevo) y cambios de dibujo:
- **Sello**: el de 14.3.4 (giro −4°, borde 8 px). Título "CASO CERRADO" (o "PLENO" con estrellas en pleno). **Nota** = el total ("3.782") en Oswald 600 a 190 px (baja de 10 en 10 hasta 110 si no cabe) y, a su derecha, la **subnota** "/ 5.000" en Oswald 600 a 56 px, alineada a la línea base de la nota, separada 16 px; el conjunto centrado en el sello. Color del sello: el de la paleta (rojo `#9b1c1c`; dorado `#9a6a08` en pleno).
- **Frase**: como 14.3.4 (46 px, 2 líneas, hasta 36 px).
- **Fichas** (en el lugar de las polaroids, mismas posiciones): `{ancho: 132, alto: 156, primerCentroX: 212, paso: 164, abajo: 876, giros: [-3, 2, -1, 3, -2], borde: 3, banda: 14, numeroTam: 22, numeroY: 40, puntosTam: 40, puntosTamMin: 28, puntosY: 108}`. Cada ficha: papel `#f3ead6` (en pleno `#f6dc8c`), borde de 3 px y **banda superior** de 14 px del color del tramo; número ("01") en Special Elite 22 px `#625a49`; puntos en Oswald 600 40 px (baja hasta 28 si "1.000" no cabe en 112 px) en el color de texto del tramo. Colores (`DISENO.colores`): `tramoAlto: '#1e5d3a'` (banda y texto), `tramoMedio: '#f2a93b'` (banda) con texto `tramoMedioTexto: '#9a6a08'` (AA sobre el papel), `tramoBajo: '#9b1c1c'` (banda y texto). **Pleno** (los 5 a 1.000): toda la tarjeta en la paleta dorada de 14.3.4 (cinta, marco, pestaña, confeti) y las 5 fichas doradas (papel `#f6dc8c`, banda `#f2a93b`, texto `#7a5406`).
- Sello, frase y fichas se centran en vertical entre `y = 254` y `y = 876` como en la caja.
- `dibujarTarjeta` con `fichas` no dibuja polaroids ni registro; sigue sin `drawImage`, `putImageData` ni `createPattern`.

### 18.9.3 Reserva de solo texto
`textoCompartirMensaje({plantilla, caso, total, cuadros, racha, url})` (pura): `rellenar` con `total` ya formateado (`formatearMiles`) y `cuadros = filaMensaje(puntos)`; LF, sin espacios ni saltos al final. Ejemplo (`es`, n.º 3, racha 2):
```
identifAI-it Mensaje n.º 3
3.782/5.000
🟩🟨🟩🟥🟩
Racha: 2
https://identifaiit.com/es/
```
Archivo: `identifAI-it Mensaje n.º 3 (archivo)` y sin la línea de racha, con `?reto=mensaje&caso=3` en la URL.

---

## 18.10 Créditos [D-358]

### 18.10.1 En cada revelación (y en la ficha del resultado)
- Solo en mensajes **reales** con ficha v2 (`ficha.s`, 1 a 3 frases `[id, autor, cc0]`), siempre tras responder.
- `#mensaje-credito` (y `#ficha-mensaje-credito`) se compone con nodos (`textContent` para los datos):
  - `mensaje.credito_una` si hay 1 frase, `mensaje.credito_varias` si hay 2 o 3;
  - " · " y, por cada frase, un `<a>` con el **autor** como texto, `href` = `URL_TATOEBA_FRASE + id` (`id` entero validado por `fichaMensajeValida`), `aria-label` = `rellenar(mensaje.credito_aria, {id, autor})`, separados por ", " (el mismo autor puede salir dos veces si tiene dos frases);
  - " · " y la licencia: "CC BY 2.0 FR" si alguna frase es CC BY; "CC0 1.0" si todas son CC0; "CC BY 2.0 FR / CC0 1.0" si hay de las dos; cada nombre de licencia es un `<a>` a su texto (`URL_CC_BY_2_FR`, `URL_CC0`) con `aria-label` = `mensaje.licencia_aria`.
  - Ejemplo: "Frase de Tatoeba · CK · CC BY 2.0 FR".
- Enlaces con `target="_blank"` y `rel="noopener noreferrer external"`. Salir por ellos no penaliza (el mensaje ya está respondido).
- **Constantes** (en `js/mensaje.js`, únicas URL externas permitidas en `js/`, 18.11.4): `URL_TATOEBA_FRASE = 'https://tatoeba.org/en/sentences/show/'` (el mismo formato que `frasesDeFichas` de `creditos.mjs`) [DP-184], `URL_CC_BY_2_FR = 'https://creativecommons.org/licenses/by/2.0/fr/'`, `URL_CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/'`.
- Es la **única excepción** a "el juego no enlaza a sitios externos" (0.1, `comprobarSitio`): los enlaces se crean en tiempo de ejecución, tras responder, y solo a esos tres destinos.

### 18.10.2 Página de créditos (`herramientas/creditos.mjs`, archivero)
- **Condición**: la sección se publica solo si `LANZAMIENTOS.mensaje` está definido (se lee de `js/diario.js`; los tests lo inyectan). Sin lanzamiento, la página es idéntica a la de hoy, byte a byte.
- Con lanzamiento: `TIPOGRAFIAS` gana `TIPOGRAFIA_MENSAJES` (Noto, OFL 1.1, `fonts/OFL-noto.txt`) y se añade `<section id="creditos-mensajes" aria-labelledby="creditos-mensajes-titulo">` con `h2` = `creditos.mensajes`, `p` = `creditos.mensajes_intro`, `h3` = `creditos.mensajes_fuentes` y una lista con cada entrada de `FUENTES_MENSAJES`: nombre enlazado a su `url` (`rel="noopener"`, sin `target`, como las demás páginas de contenido), licencia y su `atribucion` (en inglés en las dos páginas: es el texto de atribución de cada licenciante).
- **Autores frase a frase en la página de créditos**: no en la fase 2 [DP-183]. Listar las frases de días futuros (ids de Tatoeba) adelantaría textos e idiomas, y la página de créditos no se regenera cada día (la escribe `npm run creditos`). En la fase 2 el autor y el enlace de cada frase van en su revelación; en la **fase 3**, el archivo de cada día terminado (que regenera la Action) listará sus frases con autor, licencia y enlace (con `frasesDeFichas`).

---

## 18.11 Herramientas (archivero)

### 18.11.1 `npm run mensajes -- --ejemplo` (amplía 17.6.1)
Además de lo de 17.6.1 (`capturas/mensajes/ejemplo/revision.html`, propuesta y fuentes), escribe el **lote de prueba** para el juego:
- `capturas/mensajes/ejemplo/data/mensajes/{1..7}.json`: los 7 días de la propuesta de ejemplo, con el **mismo formato y el mismo código** que `--revisado` (17.2.1: clave de `crypto`, relleno de `crypto`, bloques de longitud fija). Una función común de escritura con la carpeta de destino como parámetro, para que el lote de prueba y el real no puedan divergir.
- `capturas/mensajes/ejemplo/fonts/mensajes/{id}.woff2`: las fuentes de esos 35 mensajes.
- Antes de escribir, borra `capturas/mensajes/ejemplo/data/` y `capturas/mensajes/ejemplo/fonts/` (sin restos de ejecuciones anteriores).
- **Nunca** escribe en `data/`, `fonts/`, `privado/mensajes/banco.json` (ni `usos`) ni `propuesta.json` (criterio 511 sigue).
- Consola: "Lote de prueba: 7 días en capturas/mensajes/ejemplo/ (data/mensajes y fonts/mensajes). Pruébalo con npx serve y ?probar=mensaje&fecha=2026-12-21." (nunca textos, idiomas ni zonas).

### 18.11.2 `paginas.mjs`
- **Contenido condicionado**: al leer `herramientas/contenido/{en,es}/*.html`, si `LANZAMIENTOS.mensaje` no está definido, quita todo lo que haya entre `<!-- solo-mensaje -->` y `<!-- /solo-mensaje -->` (marcas incluidas, sin anidar); si está definido, quita solo las marcas. Lo mismo con `descripcion_mensaje:` del front matter (18.8.2). Error si las marcas no están emparejadas.
- **Portada del juego**: la plantilla ya lleva la tarjeta 04 inerte (18.6.1); `paginas.mjs` no cambia nada según el lanzamiento (lo hace main.js).
- **Sitemap y archivo**: sin cambios en la fase 2 (no hay páginas de Mensaje interceptado). Ninguna entrada nueva.
- **CSP**: sin cambios. `FontFace` con `url()` de `fonts/mensajes/` es `'self'` (`font-src` cae en `default-src 'self'`); el canvas y el PNG ya funcionan con la CSP actual. No se usan `blob:` ni `data:` para las fuentes.
- `generarSitio` admite `lanzamientos` inyectado (por defecto, el de `js/diario.js`) para los tests.

### 18.11.3 `creditos.mjs`: 18.10.2.

### 18.11.4 `validar.mjs` (reglas nuevas; errores salvo que se diga)
1. **Nada sin fecha**: sin `LANZAMIENTOS.mensaje`: error si existe algún `data/mensajes/*.json`, algún `fonts/mensajes/*.woff2` o `fonts/OFL-noto.txt` ("Mensaje interceptado no tiene fecha de lanzamiento: data/mensajes/ y fonts/mensajes/ no se publican todavía."); si alguna página generada (raíz, `en/`, `es/`, 404, sitemap) contiene "Tatoeba", `id="creditos-mensajes"` o la marca `solo-mensaje`; si `sitemap.xml` tiene alguna dirección que no estaba antes de la fase 2 (lista de rutas esperadas de `generarSitio` sin el reto). Con lanzamiento: lo de 17.9 punto 7 y que existan `fonts/OFL-noto.txt` y la sección de créditos.
2. **Prueba local**: `js/main.js` usa `pruebaMensaje` (no lee `probar` por su cuenta: búsqueda de `'probar'` solo en `js/mensaje.js`); `PRUEBA_MENSAJE.carpeta` empieza por `capturas/`; `git ls-files capturas` vacío (ya está en 17.9).
3. **URL externas en `js/`**: la regla "sin `http(s)://` en `css/` y `js/`" admite **solo** en `js/mensaje.js` exactamente las tres constantes de 18.10.1 (comparación literal de la línea `export const URL_…`); cualquier otra URL en `js/` sigue siendo error.
4. **Nombres neutros del reto**: en `herramientas/plantillas/juego.html`, en `en/index.html`, `es/index.html` y en los selectores de `css/*.css`, ningún id, clase ni atributo `data-*` (nombre o valor) contiene, sin distinguir mayúsculas, las subcadenas `invent`, `falsific`, `forger`, `madeup` o `made-up` (`PALABRAS_MENSAJE`), además de las palabras prohibidas de siempre (0.1). `data-verdad` no aparece en la plantilla (solo lo pone main.js).
5. **Contenido condicionado**: en `herramientas/contenido/`, las marcas `solo-mensaje` están emparejadas y sin anidar (error con el archivo y la línea).
6. Avisos: ninguno nuevo.

---

## 18.12 Anti-trampas (resumen)

- Antes de responder un mensaje no se puede saber, desde el DOM, el almacén, el estado, la red o el lienzo: ni el idioma, ni si es real o inventado, ni las zonas. En concreto: el texto se pide y se pinta **solo** del mensaje actual; su fuente también (nunca la del siguiente); la ficha se descifra en `MENSAJE_CONFIRMAR`/`VOLVIO`; el lienzo solo tiene el mapamundi común; el elemento del texto lleva `dir="auto"`, `translate="no"` y la clase `notranslate`, sin `lang`; la familia CSS es la constante `mensaje-actual`; ningún id, clase o `data-*` dice el alfabeto, la fuente, el idioma o el tipo; `data-verdad` solo en la revelación y en la ficha abierta del resultado.
- Lo que sí se ve en la red: el id aleatorio de la fuente del mensaje actual (17.2.5, R70) y `data/mapa.json` (el mismo para todos).
- El almacén solo guarda respuestas del jugador y puntos (nada de la ficha).
- PNG y texto compartido: solo puntos y total.
- El modo prueba solo existe en hosts locales y con datos que no se publican; en producción se ignora.
- Copia bloqueada y `user-select: none` en el texto (freno casual, D-22).

---

## 18.13 Criterios de aceptación (8.57)

### js/mensaje.js (node --test, `tests/mensaje-juego.test.mjs`)
518. `puntoMasCercanoArco`: en 2 000 casos aleatorios, `km` coincide con `distanciaArcoKm(p, a, b)` (± 1e-9 km), `distanciaKm(p, punto)` = `km` (± 1e-6) y `distanciaArcoKm(punto, a, b)` < 1e-6 km (el punto está en el arco).
519. `puntoMasCercanoZonas` (vectores Z1–Z6; polígonos como en 17.4): **Z1** círculo `[0, 0, 100]`, punto `(0, 2)` → `punto` = `(0, 0.89932 ± 1e-4)`, `km` = 122,390 ± 0,01, `zona` `{tipo: 'circulo', indice: 0}`; **Z2** el mismo círculo, punto `(0, 0.5)` → `dentro`, `km` 0, `punto` = el propio punto; **Z3** cuadrado del antimeridiano de G5, punto `(0, 179.5)` → `punto.lon` = −180, `km` = 55,597 ± 0,01; **Z4** polígono con hueco de G8, punto `(1, 2)` → `punto.lon` = 5 ± 1e-6 y `punto.lat` = 1,0014 ± 0,001, `km` = 333,53 ± 0,05; **Z5** zonas `p: ['AA','BB']` y un círculo, con el punto más cerca de `BB` → `zona` `{tipo: 'pais', codigo: 'BB', poligono: 0}`; **Z6** ficha de inventado → `null`. Propiedad: en 500 puntos aleatorios con el mapa real, `km === distanciaZonasKm(p, ficha, paises)` (± 1e-9) para 5 fichas de prueba.
520. `circuloGeodesico([0, 179, 250])`: 64 vértices, todos a 250 ± 0,01 km del centro, longitudes continuas (|Δ| < 180) aunque crucen ±180. `arcoGeodesico(a, b, 64)`: 65 puntos, extremos exactos, distancias entre consecutivos iguales (± 1e-6 km), suma = `distanciaKm(a, b)` (± 1e-6), continuos.
521. `tramoPuntos` (1000, 750 → alto; 749, 250 → medio; 249, 0 → bajo; 1001, −1, 2.5 → `TypeError`); `fraseMensaje` (5000 → 5; 4999, 4500 → 4; 4499, 3500 → 3; 3499, 2500 → 2; 2499, 1500 → 1; 1499, 0 → 0; 5001 → `RangeError`); `filaMensaje([1000, 500, 0, 750, 249])` = `'🟩🟨🟥🟩🟥'`; `totalMensaje`; `esPlenoMensaje`.
522. `redondearPunto({lat: 40.4168, lon: -3.7038})` → `{lat: 40.42, lon: -3.7}`; `lon: 180` → −180; `lon: 181.234` → −178.77; `lat: 90.004` → 90; `NaN` → `TypeError`.
523. `pruebaMensaje`: `('?probar=mensaje&fecha=2026-12-23', 'localhost', false)` → `fecha` `'2026-12-23'` (n.º 3); con `'127.0.0.1'` y `'[::1]'` igual; con `'identifaiit.com'`, `'192.168.1.5'` o `'localhost.evil.com'` → `null`; sin `fecha` → `fecha` `'2026-12-21'`; `?probar=caja` → `null`; con `lanzado: true` → `null`.
524. `paisesPrincipales` con un mapa de prueba (países de áreas conocidas) ordena por área y da `resto`; `paisDeCirculo` devuelve el país que contiene el centro y, en el mar, el más cercano.
525. `transicionMensaje` y `reanudarMensaje`: las filas de 18.3.3 sobre el subobjeto (cada una con su condición de "el mismo objeto"); `MENSAJE_PUNTO` redondea; `MENSAJE_SELLO` alterna; `MENSAJE_CONFIRMAR` con ficha que no se descifra → `null`; `reanudarMensaje` con `revelar` → revelación del ausente; con 5 respuestas → `null`.

### js/mapa.js (node --test, `tests/mapa.test.mjs`)
526. Vectores de 18.5.1; ida y vuelta (2 000 puntos, error < 1e-9°); `desproyectar` fuera del contorno (`x = bordeX(y) + 1e-6`, `|y| > Y_MAX`) → `null`.
527. `vistaInicial(1000, 520)` hace caber el contorno; `zoomEn` deja fijo el punto de pantalla (± 1e-9) y respeta 1 y 24; `acotarVista` a zoom 1 deja el centro en 0; `encuadrar` de una caja de 1° alrededor de Madrid da un zoom ≤ 24 y la caja dentro de la vista con su margen; `pasoTeclado(1)` = 4, `(8)` = 0,5, `(24)` ≈ 0,1667; `interpolarVista` en `t = 0` y `t = 1` da los extremos.

### js/diario.js (node --test)
528. `formatearMiles`: 0 → "0"; 999 → "999"; 1000 → "1.000" (es) / "1,000" (en); 3782 → "3.782" / "3,782"; 5000 → "5.000"; 12345 → "12.345"; −1 o 1.5 → `TypeError`. `formatearCoordenada(40.42, 'lat', 'es')` = "40,42° N"; `(-3.7, 'lon', 'es')` = "3,70° O"; `(-3.7, 'lon', 'en')` = "3.70° W". `leerPedido('?reto=mensaje&caso=3')` → `{reto: 'mensaje', n: 3}`. `listaDeMensajes({nHoy: 3, lanzamiento: '2026-12-21'})` → n 3, 2, 1 con fechas 12-23, 12-22, 12-21; `nHoy: null` → `[]`. `LANZAMIENTOS` y `SERIES` **sin** `mensaje`.

### js/juego.js (node --test)
529. Transiciones de 18.3.3: `ABRIR_RETO mensaje` sin caso → mismo objeto; con caso → `instrucciones`; jugado → `ya-jugado`; en curso → `cargando`. `EMPEZAR` → `cargando`; `MAPA_LISTO` → `mensaje` en `responder` con el texto 0 descifrado y `ficha: null`; `MAPA_ERROR` → `error 'mapa'`; `REINTENTAR` → `cargando`. `MENSAJE_PUNTO` antes de `MENSAJE_PINTADO` → mismo objeto. Partida completa de 5 con puntos = `puntuarMensaje` recalculado. `VOLVER_PORTADA` a mitad → `portada` con `enCurso`; en archivo → `iniciando`. `MEDIANOCHE`, `CAMBIAR_IDIOMA`, `VOTO` y `CAJA_CIFRA` en `mensaje` → mismo objeto. `retoValido('mensaje')` verdadero; `votoDeTecla('mensaje', 'f')` → `null`.
530. **No fugas en el estado**: con un caso de prueba (2 reales y 1 inventado conocidos), en `responder` de cada mensaje `JSON.stringify(estado)` no contiene los nombres en/es de ningún idioma del caso, sus ISO, la nota del inventado ni ningún texto que no sea el actual; `ficha` y `cercano` son `null`.
531. `VOLVIO {ocultoMs: 3001}` en `responder` activo → `revelacion`, `ausente`, 0, `motivo 'oculta'`; `3000` → mismo objeto; otro `indice` → mismo objeto; en `revelacion` → mismo objeto.
532. `OTRA_PESTANA {reto: 'mensaje', enCurso}` en `mensaje` → `ya-jugado`; sin `enCurso` → `ya-jugado` (terminada en otra pestaña); en `portada` actualiza `retos.mensaje`. `estadoEnListaMensaje` con las tres situaciones.

### js/almacen.js (node --test)
533. Forma (18.7.1): acepta el ejemplo; rechaza respuestas fuera de prefijo, puntos de `ausente` ≠ 0, `sello` con 500, lat con 3 decimales, `vista` incoherente, `terminada` con 4 respuestas, claves extra. `registrarRespuestaMensaje` con la 5.ª → `terminada` y racha (2 días seguidos → 2) solo en el almacén del día. `resolverAusenciaMensaje`: `salida` hace 2 999 ms → sigue (`revelar: null`, `salida: null`); hace 3 001 ms o `null` → ausente, `revelar` = `vista`. `cerrarMensajePasado` cierra la de ayer (pendientes 0, terminada, cuenta para la racha) y no la de hoy. Las claves de prueba no tocan las reales (y al revés). Nunca se escribe `identifaiit.v3` ni los de la caja.

### js/compartir.js (node --test)
534. `datosTarjeta` mensaje (es, `[1000, 500, 0, 750, 249]`, n.º 3): `pestana` 'MENSAJE INTERCEPTADO', `caso` 'MENSAJE N.º 3 · 23 DIC 2026', `sello.nota` '2.499', `sello.subnota` '/ 5.000', `frase` 'PERDIDO EN LOS IDIOMAS', `fichas[1]` `{numero: '02', puntos: '500', tramo: 'medio'}`; en inglés 'INTERCEPTED MESSAGE', '2,499'; pleno con `[1000 × 5]` → `paleta 'pleno'`, `sello.titulo` = `tarjeta.sello_pleno`, frase 'DEBERÍAS TRABAJAR COMO TRADUCTOR'. Con `puntos` de 4 o con 1001 → `TypeError`. El objeto devuelto (`JSON.stringify`) no contiene ningún nombre de idioma ni texto de la ficha de prueba.
535. `dibujarTarjeta` con un contexto falso que registra las llamadas: 5 fichas con la banda del color de su tramo, ninguna polaroid ni registro; en pleno, papel dorado. `textoCompartirMensaje` da exactamente el ejemplo de 18.9.3 (es) y su versión en inglés; el de archivo, sin racha y con `(archivo)`/`(archive)`. `nombrePng({reto: 'mensaje', n: 3})` = `identifaiit-mensaje-3.png`.

### js/textos.js (node --test, cronista)
536. Todas las claves de 18.8.1 existen en `en` y `es` con los mismos marcadores; los valores "exacto" son exactos; `tarjeta.frases_mensaje` tiene 6; `instrucciones.pasos_mensaje` 4; `instrucciones.puntos_mensaje` 3; límites de 18.8.1; ningún texto de `es` agrupa 4 cifras sin punto ("1000") ni de `en` sin coma.

### Herramientas (node --test, archivero)
537. `--ejemplo` (raíz temporal): escribe 7 archivos `capturas/mensajes/ejemplo/data/mensajes/{1..7}.json` que cumplen `validarDiaMensajes`, cuyos textos y fichas se descifran, y una fuente en `capturas/mensajes/ejemplo/fonts/mensajes/` por cada id; los textos y fichas descifrados son los de `capturas/mensajes/ejemplo/propuesta.json`; una segunda ejecución no deja archivos de la primera; `data/`, `fonts/`, el banco y `propuesta.json` quedan idénticos byte a byte (511).
538. `generarSitio` sin `mensaje` en `lanzamientos`: ninguna página contiene "Tatoeba", `solo-mensaje` ni las claves de 18.7; el sitemap tiene exactamente las mismas direcciones que antes de la fase 2. Con `lanzamientos.mensaje` inyectado: `como_jugar`, `preguntas`, `privacidad`, `cookies` y `sobre` (en y es) llevan sus bloques sin las marcas, y la descripción `descripcion_mensaje` sustituye a la normal; el sitemap no cambia. Marcas desemparejadas → error.
539. `creditos.mjs`: sin lanzamiento, las dos páginas son idénticas byte a byte a las de antes; con lanzamiento, `#creditos-mensajes` con las 5 fuentes, Noto en tipografías, enlaces con `rel="noopener"` y sin `target`.
540. `validar` (raíz temporal): errores de 18.11.4 (un `data/mensajes/1.json` sin lanzamiento; "Tatoeba" en una página sin lanzamiento; una URL externa distinta en `js/mensaje.js` o cualquiera en otro archivo de `js/`; un id `mensaje-inventado`, una clase `sello-falsificacion` o `data-forgery` en la plantilla; marcas desemparejadas); `npm run validar -- --estricto` sin errores en el repositorio real.

### Playwright (Chromium y WebKit; `en` y `es`; `npx serve` en 127.0.0.1; almacén vacío; lote de `--ejemplo` o, para los casos que necesitan contenido conocido, `page.route` con casos de prueba generados con `ofuscar…Mensaje` y una de las fuentes del ejemplo)
541. **Solo en local**: en `http://127.0.0.1:…/es/?probar=mensaje&fecha=2026-12-23` la tarjeta 04 está activa con "Mensaje n.º 3" y el aviso de prueba; en Chromium con `--host-resolver-rules="MAP prueba.test 127.0.0.1"` y `http://prueba.test:…/es/?probar=mensaje&fecha=2026-12-23` la tarjeta sigue «PRÓXIMAMENTE», `aria-disabled`, y no hay ninguna petición a `capturas/`, `data/mensajes/` ni `data/mapa.json`.
542. **Sin `?probar`** (también en local): tarjeta «PRÓXIMAMENTE» / «COMING SOON», pulsarla o Intro no hace nada, ninguna petición del reto; `?reto=mensaje&caso=1` abre hoy y quita los parámetros. Con `?probar=mensaje&fecha=2026-12-20`: «Próximamente» y "Mensaje n.º 1 · 21 dic 2026"; con `fecha=2026-12-28`: "Sin caso hoy".
543. **Partida completa** (casos de prueba conocidos): real con chincheta dentro → 1.000; real con chincheta fuera → los puntos de `puntuarMensaje` y la cuenta "1.000 × (1 − {km} / 4.000)" con los km de `puntoMasCercanoZonas`; real con sello → "Era real: …", zonas y 0; inventado con sello → "¡Bien visto! Era inventado", nota, 1.000; inventado con chincheta → "Te la han colado: era inventado", 0. Cambiar de chincheta a sello y al revés deselecciona; "Confirmar origen" desactivado sin selección. Chip, tira y total correctos; resultado con la frase de su tramo.
544. **No fugas antes de responder**: en `responder` de cada mensaje, ni el texto ni los atributos de `#app` (fuera del selector de idioma) ni `localStorage` contienen el nombre en/es del idioma, su ISO, la nota o el texto de otro mensaje; ningún atributo lleva `data-verdad`; `#mensaje-texto` no tiene `lang`; no se ha pedido la fuente de ningún otro mensaje; `#mensaje-lienzo` no tiene ningún píxel `#f2a93b` (lectura con `getImageData`); tras confirmar un real, sí.
545. **Pestaña oculta** (el mismo método que las pruebas de ¿Dato o Bulo?): 3,5 s con el mensaje presentado → revelación con "Saliste de la página…" y 0; 2 s → sigue en el mismo mensaje con la selección intacta; en la revelación, sin efecto.
546. **Recargar y reanudar**: tras responder 2, recargar → portada con "En curso · 3/5"; abrir → reanuda en el 3 (chip "Mensaje 3/5 · {total}"), sin pasar por instrucciones. Con el 3 presentado: recargar y volver a abrir en ≤ 3 s → sigue en el 3; en > 3 s (con `page.clock`) → el 3 queda a 0 y se ve su revelación. "Volver" con el 3 presentado y volver a abrir tras 4 s → 0. Terminar y recargar → `ya-jugado` con el total y la fila de emojis.
547. **Teclado**: sin ratón, flechas clavan la chincheta en el centro y la mueven 4° (2° tras `+`); `−`; `F` marca y desmarca el sello (y quita la chincheta); `Intro` confirma y luego pasa al siguiente; con Ctrl nada; Tab recorre volver → mapa → + → − → sello → confirmar con foco visible; `#mensaje-anuncio` anuncia la chincheta con coordenadas ("40,42° N, 3,70° O" en es).
548. **Zoom y gestos**: `+`/`−` (desactivados en 24 y 1), rueda, arrastre (solo con zoom > 1), pellizco (Chromium, eventos táctiles por CDP), arrastrar la chincheta la mueve; un toque fuera del contorno no hace nada; la revelación encuadra chincheta y zona (la chincheta y el punto cercano quedan dentro de la vista y el zoom es > 1 para un idioma de un solo país lejos de la chincheta); con `prefers-reduced-motion: reduce`, el encuadre es inmediato.
549. **R24**: los cinco tamaños × `en`/`es` × los estados de 18.6.6 × textos de 250 grafemas (latino, cirílico, árabe, devanagari, CJK): sin scroll de página, botones enteros y ≥ 44 px, texto entero (salvo la reserva CJK en 640x360). Capturas en `capturas/mensajes/interfaz/{ancho}x{alto}-{idioma}-{estado}.png`.
550. **Resultado y compartir**: total "3.782 / 5.000", casillas con sus puntos y colores de tramo que abren la ficha (texto con su fuente, idioma o nota, tu respuesta, puntos, crédito con enlaces `target="_blank"`), racha, cuenta atrás, "Jugar un caso anterior" (con n.º ≥ 2); "Compartir resultado" genera un PNG de 1080 x 1080 (guardado en `capturas/mensajes/png/{en,es}-{normal,pleno,archivo}.png`) y el texto "¿De dónde viene? …" / "Where is it from? …"; sin archivos compartibles, la reserva de texto exacta. Ningún PNG ni texto contiene nombres de idioma.
551. **Casos anteriores**: con `fecha=2026-12-24`, el desplegable "Mensaje n.º 4 ▾" lista 4, 3, 2, 1; elegir el 2 abre sus instrucciones con `?reto=mensaje&caso=2`; jugarlo guarda en `identifaiit.prueba.mensaje.archivo.v1`, no cambia la racha y comparte con "(archivo)" y `?reto=mensaje&caso=2`; "Volver" lleva a la portada de hoy.
552. **Otra pestaña**: abrir la partida en curso en una segunda pestaña → la primera pasa a `ya-jugado` con el aviso.
553. **Medianoche**: con `page.clock` en 23:59:58 del 2026-12-23 (prueba, sin `fecha` fija no aplica: se usa una partida en curso del 22 en el almacén de prueba y `fecha=2026-12-23`) → al cargar, la del 22 queda terminada con los pendientes a 0.
554. `npm test` y `npm run validar -- --estricto` sin errores; el coordinador avisa al usuario de cómo probar en local (`npx serve`, `http://localhost:3000/es/?probar=mensaje&fecha=2026-12-21`).

---

## 18.14 Reparto de archivos y plan de tareas (9.25)

**Reparto (sin solapes)**:

| Agente | Archivos que solo él toca en esta fase |
|---|---|
| perito-visual | `herramientas/plantillas/juego.html`, `css/*.css`, `img/ui/` (si hace falta algún SVG del sello) |
| cronista | `js/textos.js`, `herramientas/contenido/{en,es}/*`; `tests/textos.test.mjs` |
| agente-de-campo | `js/mensaje.js` (desde ahora), `js/mapa.js` (nuevo), `js/diario.js`, `js/juego.js`, `js/almacen.js`, `js/compartir.js`, `js/main.js`; `tests/mensaje-juego|mapa|diario|juego|almacen|compartir|compartir-png|mensaje-estado.test.mjs`; pruebas Playwright y `capturas/mensajes/interfaz/`, `capturas/mensajes/png/` |
| archivero | `herramientas/mensajes*.mjs` (`--ejemplo`), `herramientas/paginas.mjs`, `herramientas/creditos.mjs`, `herramientas/validar.mjs`, `herramientas/mensajes-validar.mjs`, lo generado (`en/`, `es/`, `index.html`, `404.html`, `sitemap.xml`); `tests/mensaje-flujo|paginas|validar|mensaje-creditos.test.mjs` |

Nadie más que el archivero ejecuta `npm run paginas`/`creditos` ni hace commit de lo generado. Orden pedido: inspector-jefe → perito-visual → cronista → agente-de-campo → archivero → asuntos-internos, de uno en uno.

| # | Tarea | Agente | Depende de | Criterios | Commit |
|---|---|---|---|---|---|
| 217 | P17: `CLAUDE.md` (18.16), `.claude/agents/` (agente-de-campo: `js/mensaje.js` y `js/mapa.js`; archivero: deja `js/mensaje.js`), revisar D-348 a D-363 y DP-175 a DP-189. | coordinador | — | — | `docs: spec 3.7, interfaz de Mensaje interceptado` (el commit de docs ya lo deja el inspector) |
| 218 | Plantilla: tarjeta 04 (18.6.1), instrucciones (18.6.2), `#pantalla-mensaje` (18.6.3), resultado, `dialog#ficha`, cargando (18.6.4); CSS de R24, sello, ficha, tira, mapa, revelación, casillas por tramo, reducción de movimiento. Probar con estados estáticos (atributos puestos a mano en una copia local) en los cinco tamaños. | perito-visual | 217 | parte de 549 | `estilo: pantalla de Mensaje interceptado` |
| 219 | Textos de 18.8.1 y contenido condicionado de 18.8.2; test 536. | cronista | 217 | 536 | `docs: textos de Mensaje interceptado` |
| 220 | `js/mensaje.js` (18.4.1, sin los cargadores ni la transición) y `js/diario.js` (18.4.3); tests 518–524, 528. | agente-de-campo | 217 | 518–524, 528 | `feat: punto más cercano, tramos y prueba local de Mensaje interceptado` |
| 221 | `js/mapa.js`, parte pura (18.4.2, 18.5.1); test 526–527. | agente-de-campo | 220 | 526, 527 | `feat: proyección Natural Earth y vista del mapa` |
| 222 | `transicionMensaje`, `reanudarMensaje`, cargadores (18.4.1) y `js/juego.js` (18.3, 18.4.4); tests 525, 529–532. | agente-de-campo | 220 | 525, 529–532 | `feat: estados y eventos de Mensaje interceptado` |
| 223 | `js/almacen.js` (18.7); test 533. | agente-de-campo | 222 | 533 | `feat: almacenes de Mensaje interceptado` |
| 224 | `js/compartir.js` (18.9); tests 534–535. | agente-de-campo | 220, 219 | 534, 535 | `feat: compartir Mensaje interceptado` |
| 225 | `js/mapa.js`, parte DOM (`crearMapa`, 18.5.2–18.5.4). | agente-de-campo | 221, 218 | parte de 544, 548 | `feat: mapamundi en canvas con zoom y revelación` |
| 226 | `js/main.js` (18.4.7): carga, prueba local, portada, instrucciones, partida, ausencia, teclado, revelación, resultado, ficha, ya jugado, lista, compartir. Prueba manual con `page.route`. | agente-de-campo | 218, 219, 222–225 | — | `feat: interfaz de Mensaje interceptado` |
| 227 | `--ejemplo` con `data/mensajes` y `fonts/mensajes` en `capturas/mensajes/ejemplo/` (18.11.1); test 537; ejecutarlo. | archivero | 217 | 537 | `feat: lote de prueba local de Mensaje interceptado` |
| 228 | `paginas.mjs` (18.11.2), `creditos.mjs` (18.10.2), `validar.mjs` (18.11.4); tests 538–540; `npm run paginas`, `npm run creditos` (sin cambios esperados en lo generado salvo la plantilla del juego), `npm run validar -- --estricto`. | archivero | 218, 219, 226, 227 | 538–540 | `feat: nada de Mensaje interceptado se publica sin fecha` |
| 229 | Playwright 541–553 (Chromium y WebKit, en y es, cinco tamaños) con el lote de `--ejemplo` y casos de prueba por `page.route`; capturas y PNG de muestra; `npm test`. | agente-de-campo | 226, 227, 228 | 541–554 | `test: pruebas de navegador de Mensaje interceptado` (sin `capturas/`) |
| 230 | Revisión de 518–554, anti-trampas 18.12 y no fugas. | asuntos-internos | 229 | — | — (no edita) |
| 231 | Usuario: DP-175 a DP-189 y textos propuestos; probar en local; decidir la fecha. **Sin merge a `main`.** | usuario | 230 | — | — |

Notas: la 227 solo depende de 217 y puede adelantarse si el usuario lo permite (la 226 la necesita para probar con datos reales; mientras, usa `page.route`). Si una tarea de un agente descubre que falta algo de otro, se registra en `DECISIONES.md` y vuelve al inspector-jefe; nadie toca archivos de otro agente.

---

## 18.15 Riesgos

- **R76. Traducción automática del navegador**: Chrome o Safari podrían detectar el idioma del texto y ofrecer "Traducir del lituano". Mitigación: `translate="no"` y `class="notranslate"` en el elemento del texto; el `<html lang>` es el del jugador. No se puede garantizar en todos los navegadores (freno casual).
- **R77. Rendimiento del canvas** en móviles modestos durante el pellizco: tope de `devicePixelRatio` 2, fronteras omitidas durante el gesto, un solo `Path2D`. Si aun así va mal, el perito y el agente-de-campo pueden bajar la resolución del lienzo durante el gesto.
- **R78. Fuente que no carga** (red lenta o archivo que falta): a los 8 s se pinta con las fuentes de reserva del sistema; puede verse algún cuadro (tofu). El jugador no pierde el mensaje (el tiempo no corre).
- **R79. Textos CJK de 250 grafemas en 640x360**: el texto puede desplazarse por dentro de la ficha (reserva R13). El resto de combinaciones caben.
- **R80. Reloj del sistema**: la regla de los 3 s al recargar usa `Date.now()` guardado; quien cambie el reloj puede saltársela. Freno casual (D-22), como Fact or Fake.
- **R81. Enlaces externos de los créditos**: sacan al jugador del juego (en otra pestaña) tras responder; no penalizan. Es la única excepción a "el juego no enlaza fuera".
- **R82. `data/mapa.json` sin fecha** (DP-175): es neutro; se pide solo al empezar una partida.
- **R83. `Intl.DisplayNames`** sin el nombre de un territorio (navegadores antiguos o códigos raros como `XK`): se muestra el código.
- **R84. Lote de prueba desactualizado**: si cambia el banco, `--ejemplo` genera otros mensajes y las partidas de prueba guardadas dejan de corresponder; se borran las claves `identifaiit.prueba.mensaje.*`.

---

## 18.16 Cambios fuera de docs/ (requisito P17; los aplica el coordinador en la tarea 217)

Texto exacto para `CLAUDE.md` (frase vieja → frase nueva):

1. Párrafo inicial. **Vieja**: «El cuarto, Mensaje interceptado / Intercepted message, aparece en la portada desactivado con el sello «Próximamente» / «Coming soon».» **Nueva**: «El cuarto, Mensaje interceptado / Intercepted message (cada día 5 textos: el jugador señala en el mapamundi de dónde viene cada idioma o marca el sello «Falsificación» si es inventado), aparece en la portada desactivado con el sello «Próximamente» / «Coming soon» hasta su fecha de lanzamiento.»
2. Reglas, primer punto. **Vieja**: «Mensaje interceptado (id mensaje) está en preparación: la fase 1 solo tiene datos y herramientas; no tiene fecha de lanzamiento ni entrada en LANZAMIENTOS hasta su fase de interfaz.» **Nueva**: «Mensaje interceptado (id mensaje) tiene datos, herramientas e interfaz, pero aún no tiene fecha de lanzamiento: mientras LANZAMIENTOS no tenga la entrada mensaje, su tarjeta sigue «Próximamente» y no se publica ninguna página, dato (salvo data/mapa.json, que es neutro), crédito ni entrada de sitemap del reto. Se prueba solo en local con ?probar=mensaje&fecha=AAAA-MM-DD (solo en localhost, 127.0.0.1 o [::1]; en cualquier otro sitio se ignora), con el lote de prueba de 7 días que escribe npm run mensajes -- --ejemplo en capturas/mensajes/ejemplo/ (no se publica) y un almacén de prueba aparte. Cuando el usuario dé la fecha, se genera el lote real, lo revisa y se publica en el mismo commit que la fecha.»
3. Reglas: **añadir** tras el punto de Mensaje interceptado: «Mensaje interceptado, partida: 5 mensajes, sin modos ni temporizador. En cada uno el jugador elige UNA de dos cosas: clavar una chincheta en el mapamundi (proyección Natural Earth 1, con zoom; se puede mover antes de confirmar) o marcar el sello «Falsificación» / «Forgery»; elegir una quita la otra y «Confirmar origen» / «Confirm origin» solo se activa con una elegida. Salir del mensaje sin responder (ocultar la pestaña, recargar, cerrar o volver a la portada) más de 3 segundos seguidos deja ese mensaje a 0; al empezar se avisa. El texto no se puede seleccionar ni copiar. Tras cada mensaje, la revelación: si es real, sello «Idioma real», su nombre, dónde se habla, sus zonas en ámbar en el mapa, tu chincheta y una línea discontinua hasta el punto válido más cercano con los km, y los puntos con su cuenta («1.000 × (1 − 272 / 4.000)»); si es inventado, el sello «Falsificación» y la nota de cómo se inventó; en los reales, el crédito «Frase de Tatoeba · autor · licencia» con enlace a la frase (único enlace externo del juego, solo tras responder). Un intento al día; la partida a medias se reanuda con sus respuestas y puntos, y si llega la medianoche sin terminarla, los mensajes pendientes cuentan 0. Racha propia (identifaiit.mensaje.v1; casos anteriores en identifaiit.mensaje.archivo.v1).»
4. Reglas, casos anteriores. **Vieja**: «("Safe No. N ▾" / "Caja n.º N ▾" en la caja)» **Nueva**: «("Safe No. N ▾" / "Caja n.º N ▾" en la caja y "Message No. N ▾" / "Mensaje n.º N ▾" en Mensaje interceptado)». **Vieja**: «(R = imagenes, afirmaciones o caja; » **Nueva**: «(R = imagenes, afirmaciones, caja o mensaje; ». **Vieja**: «(identifaiit.archivo.v1; la caja, en identifaiit.caja.archivo.v1)» **Nueva**: «(identifaiit.archivo.v1; la caja, en identifaiit.caja.archivo.v1; Mensaje interceptado, en identifaiit.mensaje.archivo.v1)».
5. Portada. **Vieja**: «(Images, Fact or Fake, La caja fuerte y Mensaje interceptado, esta desactivada con «Próximamente»)» **Nueva**: «(Images, Fact or Fake, La caja fuerte y Mensaje interceptado, esta desactivada con «Próximamente» hasta su lanzamiento)». **Vieja**: «y "Safe No. N" / "Caja n.º N" en la caja» **Nueva**: «, "Safe No. N" / "Caja n.º N" en la caja y "Message No. N" / "Mensaje n.º N" en Mensaje interceptado».
6. Resultado: **añadir** al final del punto «Al final, resultado compacto…»: «En Mensaje interceptado: total sobre 5.000, frase según el total (5.000 «Deberías trabajar como traductor»; 4.500–4.999 «Experto en idiomas»; 3.500–4.499 «No se te da mal»; 2.500–3.499 «Meh, sin más»; 1.500–2.499 «Perdido en los idiomas»; 0–1.499 «Mejor usa el traductor», y sus versiones en inglés), las 5 casillas con sus puntos que abren su ficha, racha y cuenta atrás; la imagen lleva la pestaña «MENSAJE INTERCEPTADO», el sello «Caso cerrado» con el total y «/ 5.000», la frase y 5 fichas con los puntos de cada mensaje (verde ≥ 750, ámbar 250–749, rojo < 250; dorada con 5.000), nunca idiomas ni textos, y se comparte con «Where is it from? URL» / «¿De dónde viene? URL».»
7. Texto compartido. **Vieja**: «"identifAI-it Safe No. N" / "identifAI-it Caja n.º N" con el modo y una fila de 🟢🟡⚪ por intento, nunca cifras)» **Nueva**: «"identifAI-it Safe No. N" / "identifAI-it Caja n.º N" con el modo y una fila de 🟢🟡⚪ por intento, nunca cifras, y "identifAI-it Message No. N" / "identifAI-it Mensaje n.º N" sin modo, con el total y una fila de 🟩🟨🟥 según los puntos de cada mensaje)». **Vieja**: «no revela qué casos eran IA o falsos» **Nueva**: «no revela qué casos eran IA, falsos o inventados ni ningún idioma».
8. Stack, accesibilidad. **Vieja**: «La caja fuerte: cifras, Retroceso, Enter y N (notas))» **Nueva**: «La caja fuerte: cifras, Retroceso, Enter y N (notas); Mensaje interceptado: flechas (mover la chincheta, con paso según el zoom), + y − (zoom), F (sello) y Enter (confirmar))».
9. Estructura, `js/`. **Vieja**: «caja.js, mensaje.js y raiz.js (redirección de la raíz).» **Nueva**: «caja.js, mensaje.js, mapa.js (mapamundi de Mensaje interceptado) y raiz.js (redirección de la raíz).»
10. Estructura, herramientas. **Añadir** al final del punto de `mensajes.mjs`: «Con --ejemplo escribe además en capturas/mensajes/ejemplo/ un lote de prueba de 7 días (data/mensajes/ y fonts/mensajes/, cifrados como los reales) para ?probar=mensaje; capturas/ no se publica.»
11. Anti-trampas, primer punto. **Vieja**: «Única excepción: data-verdad (veredicto y miniaturas del resultado) puede llevar la verdad de un caso» **Nueva**: «Única excepción: data-verdad (veredicto, miniaturas del resultado y, en Mensaje interceptado, la pantalla en su revelación y la ficha abierta del resultado) puede llevar la verdad de un caso». **Añadir** al final de ese punto: «En Mensaje interceptado tampoco pueden aparecer «inventado», «falsificación», «forgery» ni «made-up» en clases, ids ni atributos data-* (el sello se llama sello).»
12. Anti-trampas, Mensaje interceptado. **Añadir** al final: «En la partida, ni el DOM, ni el almacén, ni el mapa (un lienzo con el mismo mapamundi para todos) tienen nada de la ficha hasta responder; la fuente de cada mensaje se carga al presentarlo, bajo una familia CSS constante, y nunca la del siguiente; el texto lleva dir="auto" y translate="no".»
13. Agentes. **Vieja**: «archivero: banco de imágenes, afirmaciones, calendario, páginas generadas, archivo de casos y validación y, en la fase 1 de Mensaje interceptado, js/mensaje.js.» **Nueva**: «archivero: banco de imágenes, afirmaciones, calendario, mensajes, páginas generadas, archivo de casos y validación (js/mensaje.js lo escribió en la fase 1 de Mensaje interceptado; desde la fase 2 es del agente-de-campo).»

`.claude/agents/`: `agente-de-campo.md` (`js/mensaje.js` y `js/mapa.js` son suyos; modo prueba solo local; nada de la ficha antes de responder), `archivero.md` (ya no escribe `js/mensaje.js`; `--ejemplo` escribe el lote de prueba; contenido condicionado), `perito-visual.md` (R24, nombres neutros, el sello se llama `sello`), `cronista.md` (claves de 18.8, formato de miles, bloques `solo-mensaje`), `asuntos-internos.md` (criterios 530, 541, 544, 538–540).

---

## 18.17 Decisiones

D-348 a D-363 y DP-175 a DP-189 en `docs/DECISIONES.md` (2026-12-18).
