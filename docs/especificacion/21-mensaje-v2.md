# identifAI-it: especificación técnica, versión 3.11 · 21. Mensaje interceptado v2 y porcentaje de jugadores

Parte de la especificación **3.11** (índice en `docs/ESPECIFICACION.md`) [D-411]. Encargo del usuario del 2026-12-22, rama `feature/mensaje-v2` (desde `main` actualizado, **sin merge a `main`** hasta su visto bueno). Cuatro bloques:

- **A.** Mensaje interceptado **sin inventados**: los 5 mensajes del día son reales; solo chincheta y «Confirmar origen». Lote regenerado desde el Mensaje n.º 4 (2026-12-24); los n.º 1 a 3 no se tocan.
- **B.** **Pista «Zona de búsqueda»**: una por día, círculo de 2.000 km que contiene el origen del idioma, a mitad de puntos.
- **C.** **Barra de puntos hacia 5.000** bajo la cabecera de la partida, con marcas, sellos de nivel y dorado en el pleno.
- **D.** **Porcentaje real de jugadores** en los cuatro juegos, con un servicio propio en Cloudflare Workers + D1.

**Sube versión (3.10 → 3.11)** [D-411]: cambia reglas del juego fijadas en `CLAUDE.md` (inventados y sello, pista, puntuación con pista), el formato de `data/mensajes/{n}.json` (versión 3), un almacén (`pista`), lo que ve el jugador en los cuatro resultados y una regla de stack («ninguna petición a dominios externos», D-29). **Requisito previo P22** (21.17): el usuario aplica en `CLAUDE.md` el texto de 21.17 y decide al menos DP-209, DP-216 y DP-223 antes de delegar las tareas 263 a 276. Hasta entonces `CLAUDE.md` prevalece y nadie implementa las partes marcadas «(P22)».

**Manda sobre** (donde difieran): 17.1, 17.2.1, 17.2.3 (inventados), 17.6 (selección, `--descartar`), 17.7 (entera, queda retirada), 17.8, 17.9 punto 3; 18.2.1, 18.2.3 (tecla F), 18.3 (`MENSAJE_SELLO`), 18.6.3 (sello, tira, consigna, revelación de inventados), 18.6.4, 18.8.1, 18.9.2 (fichas del PNG), 18.10.2 (intro de créditos), 18.11.4 punto 3 (URL en `js/`); 18c.3.3 (versión del archivo); 18d.3.5 (inventados); 19.1 (lote real), 19.3 (`--inventar`); 20.6.3 (párrafo de Mensaje interceptado y «Cómo funciona»); 0.1 «Ninguna petición a dominios externos» [D-29]; 2.4 y 10.x en la CSP (`connect-src`). Images, Fact or Fake y La caja fuerte solo cambian en su resultado (porcentaje, 21.12).

Vocabulario nuevo:
- **Día heredado**: Mensaje n.º N cuyo archivo es la versión 2 (n.º 1 a 3): puede tener inventados y no tiene pista.
- **Día v3**: archivo versión 3 (n.º 4 en adelante): 5 reales y bloque de pistas.
- **Origen** de un mensaje real: el centro del primer círculo de su ficha (`ficha.c[0]`, coordenadas de Glottolog, 17.3 b).
- **Pista** (o zona de búsqueda): círculo de `PISTA_RADIO_KM = 2000` km cuyo centro está a ≤ 1.200 km del origen.
- **Puntos base**: `puntuarMensaje` de siempre. **Puntos finales**: los base, o su mitad si se pidió la pista en ese mensaje.
- **Valor** de una partida (estadísticas): entero en que mayor es mejor (21.13.2).

---

## 21.1 A · Qué se elimina [D-412]

### 21.1.1 Reglas

- Los días v3 no tienen inventados ni sello. El jugador **solo** clava la chincheta (o la mueve) y pulsa «Confirmar origen» / «Confirm origin», activo solo con chincheta. La tecla F deja de hacer nada en los días v3.
- Puntuación sin cambios: dentro de una zona, 1.000; fuera, `round(1000 × max(0, 1 − d / 4000))`; más la regla de la pista (21.6).
- La regla de los 3 s, la revelación de los reales, la traducción, el crédito de Tatoeba, el resultado y el compartir no cambian salvo lo que dicen 21.6 a 21.10.

### 21.1.2 Días heredados (n.º 1 a 3) [D-413, DP-209]

Los n.º 1–3 se publicaron con inventados (el n.º 1 tiene al menos uno, D-390; del 2 y el 3 no se sabe sin descifrar, y ninguna herramienta lo imprime). Siguen jugándose como casos anteriores (y el n.º 3 es el caso de mañana), así que **por defecto se conserva el modo heredado**, decidido **solo por la versión del archivo** (nunca por el mensaje, para no delatar nada):

| | Día heredado (`version: 2`) | Día v3 (`version: 3`) |
|---|---|---|
| Botón de sello y tecla F | sí, como hoy (18.2, 18.6.3) | no existen (`#mensaje-sello` con `hidden`) |
| Botón de pista y tecla H / P | no (`#mensaje-pista` con `hidden`) | sí (21.5) |
| Revelación de inventados | como hoy | no puede darse |
| `#pantalla-mensaje[data-dia]` | `heredado` | `v3` |

- `data-dia` no dice nada de ningún mensaje: es igual para los 5 y lo decide la versión del archivo.
- Los textos del sello y de los inventados se quedan en `js/textos.js` **solo** para el modo heredado (21.11.3). Ninguna página de contenido, norma, FAQ, «Cómo jugar», portada ni crédito los menciona.
- Alternativa (DP-209): retirar el sello del código y marcar los n.º 1–3 como «no disponibles» en la lista de casos anteriores (se ven con ✓ si ya se jugaron, pero no se abren). Más simple, pero pierde tres casos.

### 21.1.3 Lista de retiradas

| Dónde | Qué se retira | Agente |
|---|---|---|
| `herramientas/mensajes-inventar.mjs` | El archivo entero (n-gramas, comprobación de coincidencias, notas). | archivero |
| `herramientas/mensajes-corpus.mjs` y `privado/mensajes/corpus/` | Si (y solo si) una búsqueda confirma que solo sirven a los inventados; si `mensajes-tatoeba.mjs` los usa para otra cosa, se queda esa parte. | archivero |
| `npm run mensajes` | `--inventar=N.P` (19.3); el paso 1 de 17.6.5 (`k` inventados: ahora `k = 0` siempre); la relajación «el hueco pasa a inventado» (17.6.5 paso 5); el paso 6 (inventados); de `--banco`, el resumen «alfabetos con inventados posibles» y la escritura del corpus. `--descartar=N.P` sigue, sin la rama «inventado → otra mezcla». | archivero |
| `mensajes-seleccion.mjs`, `mensajes-propuesta.mjs`, `mensajes-informe.mjs`, `mensajes-banco.mjs`, `mensajes.mjs` | Las ramas de inventados; `delata` de mezclas. | archivero |
| `mensajes-revision.mjs` | Columnas y avisos de inventados; puntos 5 y 7 de la lista de revisión (21.4). | archivero |
| `mensajes-validar.mjs` / `validar.mjs` | «por día, 0–2 inventados» pasa a: días heredados 0–2; días v3, 0 (cada ficha con `t: 0`). | archivero |
| `tests/` | Los tests del generador de inventados y de `--inventar` (se borran con su módulo); los de selección se adaptan a `k = 0`. | archivero |
| `js/textos.js` | Nada se borra (modo heredado); cambian las claves de 21.11. | cronista |
| `herramientas/contenido/{en,es}/como_jugar.html`, `preguntas.html`, `sobre.html`, `portada.html`, `aviso_legal.html` | Toda mención de inventados, falsificaciones y el sello (23 apariciones hoy; las encuentra `invent|falsific|forger|made.up`). | cronista |
| `creditos.mensajes_intro` | La frase «Los textos inventados salen de un modelo estadístico de frases de Tatoeba» / «Made-up texts are generated…». | cronista |
| PNG | Nada (ya no decía si un mensaje era inventado); gana la lupa (21.9). | agente-de-campo |
| `docs/LANZAMIENTO-MENSAJE.md` | Los pasos con `--inventar`. | inspector-jefe (tarea 262) |
| `CLAUDE.md` | 21.17. | usuario (P22) |

Se **mantienen**: `PALABRAS_MENSAJE` (`invent`, `falsific`, `forger`, `madeup`, `made-up`) en `validar` y la excepción de `data-verdad` (el modo heredado aún puede poner `generada`); `fichaMensajeValida` admite `t: 1` (días heredados).

---

## 21.2 A · Regeneración del lote desde el Mensaje n.º 4 [D-414]

### 21.2.1 Qué se regenera

- **Intactos**: `data/mensajes/1.json`, `2.json`, `3.json` y sus fuentes (2026-12-21, 22 y 23). Siguen en la versión 2.
- **Se sustituyen**: `data/mensajes/4.json` … `14.json` (2026-12-24 a 2027-01-03) por un lote nuevo de **días v3** del mismo tramo [DP-210: por defecto 4–14; alternativa, aprovechar para llegar más lejos, p. ej. 4–31, a costa de una revisión más larga].
- Es la **única excepción** a «un archivo publicado nunca se reescribe» (17.2.1): esos días aún no se han jugado. Se registra en D-414 y no crea precedente.

### 21.2.2 Condición de fecha (conflicto C1, DP-223)

Un día publicado en `main` es jugable en cuanto llega su fecha. Por eso:
- `--rehacer-desde=N` exige `N > nHoy + 1` (con `nHoy` = n.º de hoy en Madrid al ejecutar): nunca rehace hoy ni mañana.
- **El merge a `main` tiene que llegar antes de las 00:00 de Madrid de la fecha del n.º N**. Con N = 4, antes del **2026-12-24 00:00**. Si el merge no llega a tiempo, `main` sigue sirviendo el lote viejo (con su interfaz vieja), ese día se juega con él y el lote nuevo tiene que empezar después: se rehace la propuesta con un `N` mayor (por defecto, `N` = n.º del día siguiente al merge previsto) y el día ya jugado del lote viejo pasa a ser heredado.
- Mientras tanto, la rama no puede mezclar: si `main` ya ha servido el n.º K del lote viejo, la rama tiene que conservar ese archivo tal cual. `--rehacer-desde` comprueba `N > nHoy + 1` cada vez que se ejecuta (también `--revisado`).
- Consecuencia práctica: con el encargo pedido «sin merge a `main`», **el n.º 4 solo se puede rehacer si el usuario fusiona antes del 2026-12-24**. Lo decide el usuario (DP-223).

### 21.2.3 Herramienta: `npm run mensajes -- --rehacer-desde=N` (archivero)

1. Requisitos: sin propuesta pendiente; `N > nHoy + 1`; existen `data/mensajes/N.json` … `M.json` (M = último publicado); `N > MENSAJES_HEREDADOS_HASTA` (constante de la herramienta, `3`).
2. Propone los días `N..M` (o `N..N+K−1` con `--dias=K`) como una propuesta normal (17.6.4) con dos diferencias:
   - la propuesta lleva `reemplaza: [N, M]`;
   - para la ventana de 45, los `usos` de `N..M` del banco **no cuentan** (van a desaparecer), pero sus **fragmentos y sus ids de frase de Tatoeba quedan vetados para siempre**: esos archivos fueron públicos (ofuscados) y alguien pudo descifrarlos; ningún fragmento ni frase de un día retirado se reutiliza.
3. Página de revisión (21.4) y huella como siempre.
4. `--revisado` (atómico, en este orden y sin dejar nada a medias si algo falla):
   1. comprueba huella, fuentes y `N > nHoy + 1`;
   2. copia `data/mensajes/N..M.json` y sus fuentes a `privado/mensajes/retirados/{AAAA-MM-DD}/` (nunca se borran sin copia);
   3. borra esos archivos de `data/mensajes/` y `fonts/mensajes/` (si no, `validar --estricto` los vería huérfanos);
   4. marca sus `usos` en el banco con `retirado: true` (no cuentan para la ventana; sí vetan fragmentos y frases);
   5. escribe los días nuevos (versión 3, clave y relleno nuevos con `crypto`, fuentes con ids nuevos, nunca reutilizados) y sus `usos`;
   6. imprime solo recuentos y rutas: «Mensajes: rehechos N días (n.º a–b), retirados a privado/mensajes/retirados/…; ejecuta npm run validar.».
5. Consola: nunca textos, idiomas, zonas ni centros de pista.

### 21.2.4 Formato: `data/mensajes/{n}.json` versión 3 [D-415]

```json
{
  "version": 3,
  "n": 4,
  "clave": "q7Zr0xKc",
  "textos":       ["(2048 car.)", "…", "…", "…", "…"],
  "fichas":       ["(1368 car.)", "…", "…", "…", "…"],
  "traducciones": ["(2048 car.)", "…", "…", "…", "…"],
  "pistas":       ["(64 car.)", "…", "…", "…", "…"]
}
```
- Claves exactas. `validarDiaMensajes(obj, n)` acepta la **versión 2** (sin `pistas`) y la **versión 3** (con `pistas`).
- `validar`: versión 2 solo para `n ≤ MENSAJES_HEREDADOS_HASTA` (3); desde el 4, versión 3 obligatoria y cada ficha con `t: 0`.
- Tamaño: unos 27,8 KB por día (27,5 + 5 × 64 caracteres).
- Ficha (versión 2, 17.2.3 y 18c.3.2) y traducción sin cambios. En los días v3, `t` es siempre 0, `x` y `m` siempre `null`.

### 21.2.5 Margen de la ventana de 45 días con 5 reales al día [D-428]

Datos del último informe real (tarea 246, 2026-12-19, D-380): **272 idiomas elegibles en 249 grupos** (por dificultad: fácil 38, media 135, difícil 78).

| Concepto | Cálculo | Resultado |
|---|---|---|
| Grupos ocupados a la vez en la ventana (45 números × 5 reales) | 45 × 5 | **225** |
| Margen frente al peor caso de siempre | 249 − 225 | **+24 grupos (≈ 10 %)** |
| Antes (media de 4 reales al día) | 249 − 180 | +69 |
| Hueco F (1 al día) | `min(1, 38 / 45)` | 84 % de los días; los otros 7 de cada 45 pasan a M |
| Hueco M (3 al día + 7 relajados de F) | 3 × 45 + 7 = 142 frente a 135 grupos M | **faltan ~7 por ventana**: la relajación «M sin candidato → D» los cubre |
| Hueco D (1 al día) | 45 frente a 78 | sobran 33, que absorben los 7 de M |

- **Conclusión**: aguanta, con poco margen (+24 en total y M justo por debajo de su demanda, cubierto por D). Ya no hay válvula de escape: antes, un hueco sin candidato pasaba a inventado; ahora es **error «Sin idiomas para el Mensaje n.º N»**.
- **Pérdidas previsibles** que el archivero mide: los idiomas sin coordenadas de Glottolog (dejan de ser elegibles por la pista, 21.3.4, DP-221) y nada por los fragmentos vetados (vetan fragmentos, no grupos).
- **Comprobación obligatoria** (archivero, tarea 263): `--banco` con el criterio nuevo y la **simulación de 365 días con 8 semillas con `k = 0`** (la de 18d.1.2 punto 5). Informe: grupos elegibles por dificultad, margen `grupos − 225`, días «Sin idiomas», días sin F y sin D, máximo de reales por ventana y mínimo de grupos libres.
- **Regla de parada**: si la simulación da **algún** día «Sin idiomas» o el margen es negativo, el archivero **para** antes de proponer el lote y el coordinador lo lleva al usuario (alternativas: ventana de 40 días, que necesita 200 grupos; bajar `MIN_FRASES`; recuperar idiomas excluidos con `ajustes.json`). No se relaja nada por defecto.

---

## 21.3 B · Pista: datos [D-415, D-416]

### 21.3.1 Qué es

Un círculo sombreado de **2.000 km de radio** que **contiene el origen** del idioma, con su centro desplazado del origen al azar hasta el **60 % del radio** (1.200 km). El desplazamiento se calcula **al generar el lote** (igual para todos) y se guarda ofuscado.

### 21.3.2 Cómo lo calcula la herramienta (archivero)

Para cada mensaje real de la propuesta:
1. `origen = {lat: ficha.c[0][0], lon: ficha.c[0][1]}`.
2. Azar: `mulberry32` sembrado con `` `${semilla}|${n}|${i}|pista` `` (semilla privada de la propuesta, de `crypto`). Rumbo `θ = 360 · u₁`; distancia `d = 1200 · √u₂` km (**uniforme sobre el disco**: con `d = 1200 · u₂` el origen quedaría casi siempre cerca del centro y la pista diría demasiado).
3. `centro = destino(origen, θ, d)` (fórmula de destino en la esfera con `RADIO_TIERRA_KM`, la misma de `puntoMasCercanoCirculo`), `lat` y `lon` a 2 decimales, `lon` normalizada.
4. Comprobación: `distanciaKm(centro, origen) ≤ 1200 + 1` (el redondeo mueve menos de 1 km). Si no, error de la herramienta (no puede pasar).
5. La propuesta guarda `pista: {c: [lat, lon], r: 2000}` en claro (solo en `privado/`).

### 21.3.3 Bloque `pistas[i]`

| Uso | Semilla | Bloque | Contenido | Salida |
|---|---|---|---|---|
| Pista | `` `${clave}|${n}|${i}|mensaje-pista` `` | **48 bytes** (`MENSAJE_PISTA_BLOQUE`) | JSON de la pista en UTF-8 (≤ 46 bytes) | **64 car.** (`/^[A-Za-z0-9+/]{64}$/`, 48 = 3 × 16, sin `=`) |

JSON (versión 1), claves exactas `v`, `c`, `r`: `{"v":1,"c":[48.17,16.42],"r":2000}` (`PISTA_EJEMPLO`). Reglas (`pistaMensajeValida(p)`): `v === 1`; `c` = `[lat, lon]` con `|lat| ≤ 90`, `−180 ≤ lon < 180`, 2 decimales como máximo; `r === 2000` (`PISTA_RADIO_KM`). Correspondencia (`pistaCorresponde(p, ficha)`, solo herramientas y `validar`): `ficha.t === 0`, `ficha.c.length ≥ 1` y `distanciaKm(c, origen) ≤ 0.6 · r + 1`.

- Relleno aleatorio con `crypto`. Las 5 posiciones tienen bloque (todas reales en v3).
- **Vectores de regresión**: el archivero fija `ofuscarPistaMensaje(PISTA_EJEMPLO, 'AAAAAAAA', 1, 0, () => 0)` en `tests/mensaje-datos.test.mjs` y lo copia en `DECISIONES.md` como ajuste menor de D-415.

### 21.3.4 Origen obligatorio (elegibilidad) [DP-221]

En los días v3 cada mensaje necesita origen. Se añade a la elegibilidad de 17.5.2 el motivo **`sin_origen`**: un idioma sin coordenadas de Glottolog (ni de su miembro principal, 17.3 b) **no es elegible**. Es la opción más simple y no cambia zonas ni puntuación. Alternativa (DP-221): origen = un punto interior del país más grande de su zona (lo calcularía la herramienta). El archivero cuenta cuántos idiomas y grupos se pierden y lo pone en el informe (21.2.5).

### 21.3.5 No fugas de la pista

El círculo revela el idioma aproximado. Por eso:
- Va en **un bloque propio** (no dentro de la ficha): el juego lo descifra **solo** al pedir la pista y **solo** el del mensaje actual; la ficha y la traducción siguen descifrándose solo al responder.
- El juego no descifra nunca la pista de un mensaje que no es el actual, ni la de un mensaje respondido (salvo para pintar la revelación o la ficha del resultado de ese mismo mensaje, si se pidió en él).
- Hasta pedirla: ni el estado (`JSON.stringify`), ni el almacén, ni el DOM, ni el lienzo tienen nada de la pista. El almacén solo guarda **en qué posición se pidió** (21.7), que es una decisión del jugador.
- Nada en ids, clases ni `data-*` dice el centro. El lienzo dibuja el círculo; el texto accesible lo describe solo tras pedirla (21.5.5).
- Consola de las herramientas: nunca centros.
- **Límite honesto** (como todo lo ofuscado, D-22): la clave del día está en el archivo y el algoritmo en `js/`; quien lea el código puede descifrar la pista de antemano, igual que la ficha. Es un freno casual (R102).

---

## 21.4 A y B · Página de revisión (archivero)

`capturas/mensajes/revision.html` (17.8, 18c.8, 18d) cambia así:
- Cabecera: además de huella, semilla y n.º a–b, la línea «Rehace los n.º N–M publicados (sus fragmentos quedan vetados)» si la propuesta lleva `reemplaza`.
- Por mensaje: se quitan «real/inventado», mezcla y nota; en el **mapa SVG** se añade la pista: el círculo de 2.000 km (polígono geodésico de 64 puntos) con trazo discontinuo azul y relleno translúcido, el origen como punto y la distancia origen–centro en km («desplazamiento: 734 km»).
- Por día: recuento F/M/D y huecos relajados (sin inventados).
- **`LISTA_REVISION_MENSAJES`** nueva:
  1. Cada texto se ve entero, sin cuadros ni caracteres raros.
  2. Cada texto es del idioma indicado y no nombra el idioma ni el país de forma que lo delate.
  3. Ningún texto contiene palabras ofensivas en ningún idioma reconocible.
  4. Las zonas del mapa son razonables para cada idioma.
  5. Cada zona de búsqueda (círculo azul) contiene el origen y no apunta a un sitio engañoso.
  6. Los nombres de idioma en inglés y en español son correctos.
  7. La mezcla de dificultades de cada día es aceptable.
- Sin JS, sin peticiones, todo escapado, fuentes en `data:` (solo local), como siempre.

---

## 21.5 B · Pista: partida [D-417]

### 21.5.1 Reglas

- **Una pista por partida**: una al día en el caso de hoy y **una por cada caso anterior** (cada caso anterior es una partida con las mismas reglas, CLAUDE.md). En los días heredados no hay pista.
- Se puede pedir con el mensaje **presentado** (`activo`) y en `responder`, **antes o después** de clavar la chincheta, siempre antes de confirmar. No en la revelación ni con la fuente cargando.
- Pedirla **gasta la pista** en el acto y para el resto de la partida, pase lo que pase después (confirmar, salir más de 3 s, recargar, medianoche).
- Ese mensaje puntúa **la mitad**: `puntosConPista(base, true) = Math.floor(base / 2)` [DP-211] (1.000 → 500; 932 → 466; 933 → 466). Si sale por ausencia, 0.
- **Partida reanudada**: si se pidió en el mensaje que se vuelve a presentar (recarga en menos de 3 s o vuelta de otra pestaña), el círculo se vuelve a dibujar (se descifra de nuevo) y la pista sigue gastada; no se puede pedir «otra».
- **Medianoche**: la partida a medias se cierra como siempre (pendientes a 0); la pista usada queda registrada.
- No hay confirmación antes de gastarla [DP-213; alternativa: primer toque «¿Seguro? −50 %», segundo toque la gasta].

### 21.5.2 Estado y eventos (amplía 18.3.2 y 18.3.3)

```js
mensaje: {
  …,
  pistaUsada: null | 0..4,                 // posición donde se pidió (de la partida); null = disponible
  pista: null | {indice, centro: {lat, lon}, radioKm}   // SOLO si pistaUsada === indice actual y se ha descifrado
}
retos.mensaje.caso: { …, version: 2 | 3, pistas: [5 bloques] | null }
retos.mensaje.enCurso: null | { respuestas, puntos, pista }
```

| Estado | Evento | Condición | Siguiente / efecto |
|---|---|---|---|
| `mensaje` | `MENSAJE_PISTA` | `responder`, `activo`, `caso.version === 3`, `pistaUsada === null` | `p = desofuscarPistaMensaje(pistas[i], clave, n, i)` (`null` → `error 'calendario'`); `pistaUsada = i`; `pista = {indice: i, centro: {lat: p.c[0], lon: p.c[1]}, radioKm: p.r}`. La selección no cambia. main.js guarda `registrarPistaMensaje` **antes de dibujar**. |
| `mensaje` | `MENSAJE_PISTA` | cualquier otra situación | el mismo objeto. |
| `mensaje` | `MENSAJE_CONFIRMAR` | como 18.3.3 | además: `base = puntuarMensaje(…)`, `puntos[i] = puntosConPista(base, pistaUsada === i)`. `pista` se conserva en la revelación de ese mensaje. |
| `mensaje` | `VOLVIO` (> 3 s) | como 18.3.3 | `puntos[i] = 0`; `pista` se conserva para la revelación. |
| `mensaje` | `SIGUIENTE` | `indice < 4` | además, `pista: null` (`pistaUsada` se conserva). |
| `cargando` | `MAPA_LISTO {enCurso}` | con `enCurso.pista === k` (el mensaje que se vuelve a presentar o revelar) | `pista` = la descifrada de `k`; `pistaUsada = enCurso.pista`. |
| `mensaje` | `MENSAJE_SELLO` | `caso.version === 3` | el mismo objeto (no hay sello). |

- `JSON.stringify(estado)` antes de `MENSAJE_PISTA` no contiene el centro de ninguna pista (criterio 646).
- `transicionMensaje` recibe además `pistas` y `version` (de `retos.mensaje.caso`).

### 21.5.3 Contrato HTML (perito-visual; amplía 18.6.3)

En `#mensaje-acciones`, antes de `#mensaje-sello` (que queda solo para días heredados):
```html
<button type="button" id="mensaje-pista" class="mensaje-pista" data-accion="mensaje-pista" data-pista="disponible" aria-describedby="mensaje-pista-estado">
  <span class="mensaje-pista-icono" aria-hidden="true"></span>
  <span class="mensaje-pista-titulo" data-texto="mensaje.pista_boton">[[mensaje.pista_boton]]</span>
  <span class="mensaje-pista-estado" id="mensaje-pista-estado"></span>
</button>
```
- `data-pista` = `disponible` | `en_uso` (pedida en este mensaje) | `agotada` (pedida en otro). main.js pone en `#mensaje-pista-estado` `mensaje.pista_disponible` («1 disponible»), `mensaje.pista_en_uso` o `mensaje.pista_agotada`, y `aria-keyshortcuts` con `teclaPista(idioma)`.
- `disabled` si no está `activo`, en `revelacion`, o con `en_uso` / `agotada`. Oculto en `revelacion` y en días heredados.
- `#pantalla-mensaje[data-dia="heredado|v3"]` (21.1.2) y `#pantalla-mensaje[data-pista-visible="si|no"]` (círculo dibujado).
- En la revelación, nuevo `p#mensaje-pista-nota` dentro de `#mensaje-revelacion`, tras `#mensaje-puntos`: `rellenar(mensaje.con_pista, {antes: formatearMiles(base), despues: formatearMiles(final)})` («Con pista: 932 → 466»); vacío y `hidden` sin pista. `#mensaje-cuenta` sigue con la cuenta de los puntos base. Lo mismo en la ficha del resultado: `p#ficha-mensaje-pista` tras `#ficha-mensaje-puntos`.
- Aspecto: botón con borde 2 px azul `#4f8fe0`, lupa (`img/ui/lupa.svg`, propio, sin metadatos), texto `#e9dcc0` Oswald ≥ 16 px, estado en Special Elite 13 px; ≥ 48 px de alto. En móvil y apaisado bajo ocupa el sitio del sello (fila de dos con «Confirmar origen», 50 % cada uno). Desactivado: opacidad 0,45, contraste del texto ≥ 4.5:1 igualmente.
- Nombres neutros: `pista`, `lupa`, `busqueda` no son palabras prohibidas ni de `PALABRAS_MENSAJE`.

### 21.5.4 Mapa (agente-de-campo; amplía 18.4.2 y 18.5)

- `crearMapa` gana `mostrarPista({centro, radioKm})` y `limpiarPista()`. `mostrarPista` dibuja `circuloGeodesico([lat, lon, radioKm], 96)` relleno en **azul `#4f8fe0` al 22 %** con trazo discontinuo `#9cc0f0` de 2 px (copias ±360° y recorte al contorno, como las zonas) **debajo** de la chincheta y encuadra el círculo (`encuadrar` con margen 0,15; 600 ms, instantáneo con `prefers-reduced-motion`). Nunca usa el ámbar `#f2a93b` (las zonas), así que el criterio 544 (sin píxeles ámbar antes de confirmar) sigue valiendo.
- En la revelación del mensaje con pista, el círculo se queda, con la mitad de opacidad, debajo de las zonas. `limpiarRevelacion` también lo quita.
- `mostrarPista` solo recibe el círculo; nunca la ficha.

### 21.5.5 Teclado y accesibilidad [DP-212]

- Tecla de la pista: **H** en inglés (*hint*) y **P** en español (*pista*), `teclaPista(idioma)` (pura, `js/juego.js`). Con la pantalla `mensaje`, `responder` y `activo`; sin Ctrl/Alt/Meta. En los días heredados no hace nada. F (sello) solo en días heredados.
- Tab: volver, mapa, `+`, `−`, **pista**, (sello en heredados), «Confirmar origen».
- Al pedirla: `#mensaje-anuncio` = `rellenar(mensaje.anuncio_pista, {lat, lon, pais})` con `formatearCoordenada` y `pais` = nombre de `paisDeCirculo(centro)` («Zona de búsqueda: círculo de 2.000 km alrededor de 48,17° N, 16,42° E (Austria). Este mensaje valdrá la mitad.»). Es la alternativa textual del círculo; solo existe tras pedirla.
- `mensaje.mapa_etiqueta` cambia (21.11).

---

## 21.6 B · Puntuación, revelación y resultado con pista

- `puntosConPista(base, conPista)` (pura, `js/mensaje.js`): `TypeError` si `base` no es entero 0–1000 o `conPista` no es booleano.
- Guardado: `puntos[i]` = puntos **finales**. Los base no se guardan: se recalculan con la ficha y la respuesta al pintar la revelación o la ficha del resultado (`puntuarMensaje` es determinista).
- Total, tramo (`tramoPuntos`), frase (`fraseMensaje`), fila de emojis y pleno usan los puntos finales. Con pista no hay pleno posible (≤ 500 en ese mensaje).
- Resultado: la casilla del mensaje con pista lleva además `span.mini-lupa[aria-hidden]` y su `span.solo-lectores` usa `mensaje.tira_hecho_pista` («Mensaje 3: 466 puntos, con pista»). Atributo neutro `data-pista="si"` en esa casilla (decisión del jugador, no del mensaje).

---

## 21.7 B · Almacén (agente-de-campo; amplía 18.7)

- `identifaiit.mensaje.v1` e `identifaiit.mensaje.archivo.v1`: cada partida gana el campo **opcional** `pista`: `null` o entero 0–4. **Ausente = `null`** (partidas guardadas antes de la v2). Sin cambio de clave ni de `version` [D-417; R105 por una pestaña vieja abierta durante el despliegue].
- Forma válida además de 18.7.1: si `pista` es un entero, `pista ≤` primer índice sin respuesta (es decir, se pidió en un mensaje respondido o en el actual); si `respuestas[pista]` no es `null` y no es `ausente`, `puntos[pista] ≤ 500`.
- `registrarPistaMensaje(datos, fecha, indice, sesion)`: si la partida es editable, `pista === null` (o ausente) e `indice` es el primer índice sin respuesta → `pista = indice`. Si no, sin cambios. Se llama **antes** de dibujar el círculo.
- `registrarRespuestaMensaje` valida los puntos con la pista (≤ 500 en esa posición).
- `resumenPartidaMensaje` devuelve también `pista`. `cerrarMensajePasado` la conserva.
- Lo guardado sigue sin decir nada del idioma: la posición donde se pidió la pista es una decisión del jugador.

---

## 21.8 C · Barra de puntos hacia 5.000 [D-419, D-420]

### 21.8.1 Estructura (perito-visual; ganchos para main.js)

Bajo `header.mensaje-cabecera`, en todas las composiciones:
```html
<div id="mensaje-barra" data-pleno="no" aria-hidden="true">
  <div class="barra-pista">
    <!-- main.js: hasta 5 span.barra-tramo[data-posicion="1..5"][data-tramo="alto|medio|bajo"][data-pista="si|no"] -->
    <span class="barra-marca" data-umbral="1500" data-encendida="no"><span class="barra-marca-etiqueta" data-texto="mensaje.nivel_1">[[mensaje.nivel_1]]</span></span>
    <span class="barra-marca" data-umbral="2500" data-encendida="no"><span class="barra-marca-etiqueta" data-texto="mensaje.nivel_2">[[mensaje.nivel_2]]</span></span>
    <span class="barra-marca" data-umbral="3500" data-encendida="no"><span class="barra-marca-etiqueta" data-texto="mensaje.nivel_3">[[mensaje.nivel_3]]</span></span>
    <span class="barra-marca" data-umbral="4500" data-encendida="no"><span class="barra-marca-etiqueta" data-texto="mensaje.nivel_4">[[mensaje.nivel_4]]</span></span>
    <span class="barra-destello"></span>
  </div>
  <p id="mensaje-barra-sello"></p>
</div>
<ol id="mensaje-barra-lista" class="solo-lectores" data-texto-aria="mensaje.tira"><!-- 5 li sin atributos: tira_hecho / tira_hecho_pista / tira_actual / tira_pendiente --></ol>
```
- Cada `span.barra-tramo` se posiciona con dos propiedades CSS que pone main.js con `style.setProperty` (CSSOM, compatible con la CSP; nunca atributo `style=` en el HTML): `--inicio` y `--ancho`, fracciones de 5.000 (`tramosBarra`, 21.8.3). Ancho 0 (0 puntos) = no se pinta.
- Colores del tramo: `alto` `#4fa173` (≥ 750), `medio` `#f2a93b` (250–749), `bajo` `#e05a4f` (< 250); con `data-pista="si"`, rayado en diagonal (`repeating-linear-gradient(45deg, color 0 6px, oscuro 6px 9px)`).
- Marcas en el 30 %, 50 %, 70 % y 90 % (por `data-umbral` en CSS): línea vertical gris `#5b6372`; con `data-encendida="si"`, ámbar `#f2a93b`. Etiqueta debajo, centrada en su marca (la de 4.500 se alinea para no salirse por la derecha), gris `#8f98a8` y ámbar al encenderse.
- Pleno (`data-pleno="si"`, total 5.000): todos los tramos en dorado `#f2c12e` (sin rayas: con pista no hay pleno) y un destello (`.barra-destello`, franja clara que recorre la barra una vez, 1,2 s).
- La tira `#mensaje-tira` **se retira** [DP-214]: la barra da lo mismo (puntos por mensaje como tramos y total en el chip) y libera alto en los cinco tamaños; su texto accesible pasa a `#mensaje-barra-lista`. Alternativa: mantener la tira solo en ordenador.
- `#mensaje-chip` pasa a dos partes: `span#mensaje-chip-mensaje` = `rellenar(mensaje.chip_mensaje, {i})` («Mensaje 2/5») y `span#mensaje-chip-puntos` = `rellenar(mensaje.chip_puntos, {puntos})` («1.850 pts»). El contador animado es `#mensaje-chip-puntos`.

### 21.8.2 Animación (agente-de-campo)

Cuando un mensaje pasa a revelación con puntos nuevos (`MENSAJE_CONFIRMAR` o `VOLVIO`):
1. Se añade su `span.barra-tramo` con `--ancho` animado de 0 a su valor en **900 ms** con *ease-out* cúbico (`suavizarBarra(t) = 1 − (1 − t)³`), con `requestAnimationFrame` (un solo bucle que mueve el tramo y el contador).
2. A la vez, `#mensaje-chip-puntos` cuenta de `totalAntes` a `totalDespues` con la misma curva (`formatearMiles` en cada fotograma).
3. Al cruzar una marca (`marcasCruzadas(antes, despues)`; con tramos de ≤ 1.000 y marcas cada 1.000 se cruza como mucho una, más el 5.000), en el fotograma en que el valor animado la alcanza: la marca se enciende y **cae un sello** en `#mensaje-barra-sello` con `tarjeta.frases_mensaje[k]` en mayúsculas (k = 1..4: «PERDIDO EN LOS IDIOMAS», «MEH, SIN MÁS», «NO SE TE DA MAL», «EXPERTO EN IDIOMAS»): rojo `#9b1c1c` sobre papel `#e9dcc0`, girado −6°, entra desde arriba con escala 1,4 → 1 en 250 ms, se queda y se desvanece; desaparece a los **2 s**. Tocar el sello lo quita.
4. Al llegar a 5.000: `data-pleno="si"` y el destello.
5. `#mensaje-anuncio` dice `rellenar(mensaje.anuncio_nivel, {nivel})` al cruzar una marca (la barra es `aria-hidden`).
- Al reanudar, recargar o volver a pintar: tramos, marcas, total y pleno en su estado final **sin animación** y sin sello.
- La animación no bloquea nada: «Siguiente mensaje» funciona durante ella (si se pulsa, el tramo salta al final).
- **`prefers-reduced-motion: reduce`**: sin animación ni destello; tramo, total y marca en su estado final al instante; sin sello (el anuncio sí).

### 21.8.3 Funciones puras (`js/mensaje.js`, agente-de-campo)

| Exportación | Descripción |
|---|---|
| `MARCAS_BARRA` | `Object.freeze([1500, 2500, 3500, 4500])` (los mismos cortes que `fraseMensaje`). |
| `tramosBarra(puntos, pistaUsada)` → `[{posicion, inicio, ancho, tramo, pista}]` | Solo los respondidos, en orden; `inicio` = suma de los anteriores / 5000, `ancho` = p / 5000; `pista` = `pistaUsada === i`. `TypeError` si `puntos` no tiene la forma de 18.3.2. |
| `marcasCruzadas(antes, despues)` → `number[]` | Umbrales `u` de `MARCAS_BARRA` con `antes < u ≤ despues`. |
| `nivelBarra(total)` → 0..4 | Cuántas marcas hay ≤ `total`. |
| `suavizarBarra(t)` → número | `1 − (1 − t)³`, con `t` limitado a [0, 1]. |

### 21.8.4 Tamaños sin scroll (perito-visual; amplía R24)

- Pista de la barra: 10 px de alto (8 px en apaisado bajo); radio 5 px; ancho de la columna de la cabecera.
- Etiquetas: Special Elite 11 px (10 px en apaisado bajo), ancho máximo 64 px en móvil, pueden partirse en **dos líneas** («No se te / da mal»); nunca se cortan ni se solapan entre sí.
- Alto total del bloque: ≤ 40 px en móvil, ≤ 28 px en apaisado bajo, ≤ 44 px en ordenador.
- El sello de nivel flota sobre el mapa o la ficha (posición absoluta): no ocupa sitio en la composición.
- Criterio: los de R24 (18.6.6) en **360x640, 390x844, 640x360, 1280x720 y 1920x1080**, `en` y `es`, con la barra vacía, con 4 tramos y una marca encendida, con pleno y con el sello en pantalla: `scrollHeight ≤ innerHeight`, nada cortado ni solapado.

---

## 21.9 B · PNG con lupa (agente-de-campo; amplía 18.9.2)

- `datosTarjeta({reto: 'mensaje', …, pista})`: `pista` = `null` o 0–4; cada ficha gana `pista: boolean`.
- `dibujarTarjeta`: en la ficha con `pista`, una **lupa pequeña** dibujada con trazos de canvas (círculo de 9 px de radio y mango de 8 px a 45°, trazo 3 px, `#625a49`; en pleno no puede darse) en la esquina superior derecha de la ficha, bajo la banda (`DISENO.fichas.lupa = {x: 104, y: 34, radio: 9, mango: 8, grosor: 3}`, en coordenadas de la ficha). Sin `drawImage` ni imágenes.
- Nunca idiomas, textos, zonas ni centros. El texto compartido (`filaMensaje`) no cambia [DP-215; alternativa: «🔍» tras la fila].

---

## 21.10 A–D · Instrucciones y «Cómo jugar» (resumen de lo que ve el jugador)

- Instrucciones de Mensaje interceptado: pasos y puntuación nuevos (21.11); el ejemplo `#instrucciones-ejemplo-mensaje` pierde `span.ejemplo-sello` y gana `span.ejemplo-pista` (círculo azul discontinuo, decorativo, `aria-hidden`).
- «Cómo jugar»: apartado de Mensaje interceptado reescrito (sin inventados, con la pista y su ejemplo «932 → 466»), «Teclas» (flechas, + / −, H o P, Intro). Las demás secciones, más una línea sobre el porcentaje de jugadores (solo con el servicio activo, 21.15).

---

## 21.11 Textos (cronista) [D-412, D-417, D-419]

### 21.11.1 Claves nuevas o cambiadas

| Clave | `en` | `es` | Estado |
|---|---|---|---|
| `mensaje.pista_boton` | Get a hint (−50%) | Pedir pista (−50 %) | exacto |
| `mensaje.pista_disponible` | 1 available | 1 disponible | exacto |
| `mensaje.pista_en_uso` | In use · this message scores half | En uso · este mensaje vale la mitad | propuesta |
| `mensaje.pista_agotada` | Used today | Ya usada hoy | propuesta (en un caso anterior: `pista_agotada_archivo` «Used in this case» / «Ya usada en este caso») |
| `mensaje.con_pista` | With hint: {antes} → {despues} | Con pista: {antes} → {despues} | `es` exacto |
| `mensaje.anuncio_pista` | Search area: 2,000 km circle around {lat}, {lon} ({pais}). This message will score half. | Zona de búsqueda: círculo de 2.000 km alrededor de {lat}, {lon} ({pais}). Este mensaje valdrá la mitad. | propuesta |
| `mensaje.tira_hecho_pista` | Message {i}: {puntos} points, with hint | Mensaje {i}: {puntos} puntos, con pista | propuesta |
| `mensaje.nivel_1` … `nivel_4` | Lost · Meh · Not bad · Expert | Perdido · Meh · No se te da mal · Experto | `es` exacto; `en` propuesta |
| `mensaje.anuncio_nivel` | Level reached: {nivel} | Nivel alcanzado: {nivel} | propuesta |
| `mensaje.chip_mensaje` / `mensaje.chip_puntos` | Message {i}/5 · {puntos} pts | Mensaje {i}/5 · {puntos} pts | sustituyen a `mensaje.chip` (mismo texto, en dos partes) |
| `mensaje.consigna` | WHERE DOES THIS MESSAGE COME FROM? POINT TO IT ON THE MAP. | ¿DE DÓNDE VIENE ESTE MENSAJE? SEÑÁLALO EN EL MAPA. | propuesta (≤ 90) |
| `mensaje.consigna_heredada` | (la `consigna` de hoy) | (la `consigna` de hoy) | solo días heredados |
| `mensaje.mapa_etiqueta` | World map. Arrows: move the pin; + and −: zoom; H: hint; Enter: confirm. | Mapamundi. Flechas: mover la chincheta; + y −: zoom; P: pista; Intro: confirmar. | propuesta (la de hoy, con F, pasa a `mapa_etiqueta_heredada`) |
| `instrucciones.pasos_mensaje` (4) | "Five intercepted messages, one at a time." · "Drop the pin where you think the language is spoken." · "Stuck? One hint a day: a 2,000 km circle (that message scores half)." · "Up to 1,000 points each: the closer, the more." | "Cinco mensajes interceptados, uno a uno." · "Clava la chincheta donde crees que se habla el idioma." · "¿Atascado? Una pista al día: un círculo de 2.000 km (ese mensaje vale la mitad)." · "Hasta 1.000 puntos cada uno: cuanto más cerca, más." | propuesta |
| `instrucciones.puntos_mensaje` (3) | "Pin inside the language's area: 1,000 points." · "Outside: fewer points the farther away; 4,000 km or more scores 0." · "With the hint, that message scores half." | "Chincheta dentro de la zona del idioma: 1.000 puntos." · "Fuera: menos cuanto más lejos; a 4.000 km o más, 0." · "Con la pista, ese mensaje vale la mitad." | propuesta |
| `estadisticas.posicion` | You beat {x}% of today's players | Has superado al {x} % de los jugadores de hoy | **exacto** |
| `estadisticas.pleno` | Perfect score, like {y}% | Pleno, como el {y} % | `es` exacto; `en` propuesta |
| `estadisticas.pocos` | Not many detectives yet today: come back later to see where you stand | Aún hay pocos detectives hoy: vuelve más tarde para ver tu posición | `es` exacto; `en` propuesta |
| `estadisticas.separador` | " · " | " · " | — |
| `creditos.mensajes_intro` | (la de hoy sin la frase de los inventados) | (ídem) | propuesta |

- Límites (R24): `pista_boton` ≤ 22; `pista_en_uso` y `pista_agotada` ≤ 36; `nivel_*` ≤ 16; posición + pleno juntos ≤ 80 (dos líneas en 360 px).
- Porcentajes: en español con espacio fino o normal antes de «%» («62 %»), en inglés sin espacio («62%»), con `formatearMiles` no hace falta (≤ 100).

### 21.11.2 Contenido (`herramientas/contenido/{en,es}/`)

- `como_jugar.html`, `preguntas.html`, `sobre.html`, `aviso_legal.html`, `portada.html`: sin inventados ni sello; Mensaje interceptado con la pista. Párrafo de la portada (sustituye al de 20.6.3): «Cinco mensajes en idiomas de todo el mundo. Señala en el mapa de dónde viene cada uno: cuanto más cerca, más puntos, hasta 5.000 al día. Si te atascas, tienes una pista al día. Después, si la hay, puedes leer su traducción.»
- **Bloques condicionados al servicio** entre `<!-- solo-estadisticas -->` y `<!-- /solo-estadisticas -->` (21.15): `privacidad.html`, `cookies.html`, `como_jugar.html` (una línea) y, en `portada.html`, el punto «Tu progreso y tus rachas se guardan solo en tu dispositivo» gana «; solo se envía tu puntuación, de forma anónima, para calcular el porcentaje de jugadores».

### 21.11.3 Claves que se quedan solo para los días heredados

`mensaje.sello_titulo`, `sello_desc`, `anuncio_sello_marcado`, `anuncio_sello_quitado`, `bien_visto`, `colado`, `era_inventado`, `era_real`, `cuenta_sello_real`, `cuenta_punto_inventado`, `respuesta_sello` y la frase fija de los inventados de 18c. No se usan en ninguna página ni en los días v3. Se retirarán cuando se archive el modo heredado (DP-209).

---

## 21.12 D · Porcentaje en el resultado (los cuatro juegos)

### 21.12.1 Qué ve el jugador

En `resultado` y en `ya-jugado` **del caso de hoy** (nunca en un caso anterior ni en la previsualización), una línea:
- `n ≥ 30`: `rellenar(estadisticas.posicion, {x})` y, si su partida es pleno, `estadisticas.separador` + `rellenar(estadisticas.pleno, {y})`: «Has superado al 62 % de los jugadores de hoy · Pleno, como el 13 %».
- `n < 30`: `estadisticas.pocos`.
- Sin respuesta del servicio (error, tiempo agotado a los **4 s**, URL sin configurar, almacén no disponible): **nada** (la línea sigue `hidden`); el juego funciona igual.
- `x = 0` se muestra tal cual («Has superado al 0 %») [DP-222].
- Comparación **por juego y por modo**: Images por modo (Investigador, Normal, Extremo), Fact or Fake sin modos, la caja por modo (Fácil, Normal, Extremo), Mensaje interceptado sin modos. En `ya-jugado` también [DP-217; alternativa: solo en `resultado`].

### 21.12.2 Contrato HTML (perito-visual)

- `p#resultado-posicion[aria-live="polite"][hidden]` dentro de `footer#resultado-pie`, antes de `#resultado-rachas`; `p#ya-jugado-posicion[aria-live="polite"][hidden]` antes de `#ya-jugado-racha`. Special Elite ≥ 14 px, `#e9dcc0`, cifra en ámbar (`span.posicion-cifra` que pone main.js).
- Sin scroll (R1–R24, 2.6) en los cinco tamaños y los dos idiomas, para los cuatro juegos, con la línea más larga (posición + pleno en español). Si no cabe, puede ocupar dos líneas; el perito comprime antes el espacio entre bloques que la letra.

---

## 21.13 D · Servicio de estadísticas (Cloudflare Workers) [D-421 a D-427]

### 21.13.1 Arquitectura y almacenamiento

```
navegador (identifaiit.com) ──POST /v1/resultado──►  Worker  ──► D1 (SQLite)
                             ◄──{n, peores, plenos}──         envios (2 días) · histogramas
                             ──GET /v1/percentil──►
```

**D1 frente a KV** (recomendación: **D1**):

| | Workers KV | D1 |
|---|---|---|
| Escrituras del plan gratuito | ~1.000 al día (no llega ni para un día de cuatro juegos) | ~100.000 filas al día |
| Coherencia | eventual (hasta ~60 s entre ubicaciones) | fuerte (un solo primario) |
| Contadores atómicos y «un envío por id» | no (leer-modificar-escribir con carreras) | sí (`PRIMARY KEY`, `ON CONFLICT`, una sentencia es atómica) |
| Consulta del percentil | habría que guardar y leer el histograma entero con carreras | una fila por (juego, fecha, modo), suma en JS |
| Lecturas gratuitas | ~100.000 al día | ~5 millones de filas al día |

(Cifras del plan gratuito a la fecha de esta spec; el usuario las comprueba en la página de precios de Cloudflare antes de crear el servicio. Durable Objects también valdría, pero es más complejo de lo necesario.)

**Esquema** (`worker/schema.sql`):
```sql
CREATE TABLE IF NOT EXISTS envios (
  huella TEXT PRIMARY KEY,        -- SHA-256 (hex, 32 car.) de SAL|dispositivo|juego|fecha
  fecha  TEXT NOT NULL,           -- AAAA-MM-DD (Madrid)
  modo   TEXT NOT NULL,           -- '-' si el juego no tiene modos
  valor  INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS envios_fecha ON envios (fecha);

CREATE TABLE IF NOT EXISTS histogramas (
  juego   TEXT NOT NULL,
  fecha   TEXT NOT NULL,
  modo    TEXT NOT NULL,
  conteos TEXT NOT NULL,          -- JSON: lista de max+1 enteros; conteos[v] = partidas con valor v
  PRIMARY KEY (juego, fecha, modo)
) WITHOUT ROWID;
```
- Ninguna columna de IP, agente de usuario, idioma, país ni hora exacta.
- **Escritura de un envío nuevo**: `INSERT INTO envios … ON CONFLICT (huella) DO NOTHING`; si `meta.changes === 1`, `INSERT INTO histogramas (juego, fecha, modo, conteos) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (juego, fecha, modo) DO UPDATE SET conteos = json_replace(conteos, '$[' || ?5 || ']', json_extract(conteos, '$[' || ?5 || ']') + 1)` (`?4` = la lista de ceros con un 1 en `valor`; `?5` = `valor`). Dos filas escritas por partida; una sentencia atómica por paso.
- **Lectura**: una fila de `histogramas`; `n`, `peores` y `plenos` se calculan en JS (21.13.4).
- **Limpieza**: `scheduled` diario (`crons = ["17 3 * * *"]`, UTC) borra `envios` con `fecha < hoy − 2 días`. Los histogramas (solo recuentos, sin nada personal) se guardan indefinidamente [DP-220; alternativa: borrarlos a los 400 días].

### 21.13.2 Valor de cada partida (mayor = mejor) [D-422]

`valorEstadistica(juego, modo, datos)` (pura, `js/estadisticas.js`):

| Juego | Modos | Valor | Máximo | Pleno |
|---|---|---|---|---|
| `imagenes` | `investigador`, `normal`, `perro` | aciertos | 5 | valor = 5 |
| `afirmaciones` | — (`null`) | aciertos | 5 | valor = 5 |
| `caja` | `facil` (12), `normal` (8), `extremo` (6) | abierta: `max + 1 − usados` (abrir en 1 → `max`; en `max` → 1); bloqueada: 0 | `max` del modo | `usados ≤ 2` (= `esPlenoCaja`), es decir valor ≥ `max − 1` |
| `mensaje` | — (`null`) | total de puntos | 5000 | valor = 5000 |

- Así «estrictamente peor» es siempre `valor < mío` y no abrir la caja es lo peor.
- Una prueba comprueba que `LIMITES_ESTADISTICAS` coincide con `MODOS` (`js/juego.js`) y `CAJA_MODOS` (`js/caja.js`).

### 21.13.3 Endpoints

Origen admitido: `ORIGEN = "https://identifaiit.com"` (variable del Worker). Todas las respuestas llevan `Access-Control-Allow-Origin: https://identifaiit.com`, `Vary: Origin`, `Cache-Control: no-store`, `Content-Type: application/json` y nunca cookies.

**`POST /v1/resultado`** (el navegador lo manda con `Content-Type: text/plain;charset=UTF-8` para que sea una petición simple sin `OPTIONS` previo; el Worker responde igual a `OPTIONS` con 204 por si acaso):
```json
{"v":1,"juego":"caja","fecha":"2026-12-22","modo":"normal","valor":7,"dispositivo":"Zq3kW9…(22 car.)"}
```
| Situación | Respuesta |
|---|---|
| `Origin` distinto de `ORIGEN` | 403 `{"error":"origen"}` |
| Límite por IP superado | 429 `{"error":"limite"}` |
| Cuerpo > 512 bytes, JSON roto o `validarEnvio` falla | 400 `{"error":"invalido"}` |
| Nuevo | 200 `{"estado":"nuevo","n":143,"peores":96,"plenos":11}` (contándolo ya) |
| Huella repetida | 200 `{"estado":"repetido",…}` con el **modo y el valor guardados** (el segundo envío no cambia nada) |

**`GET /v1/percentil?juego=caja&fecha=2026-12-22&modo=normal&valor=7`** → 200 `{"n":…,"peores":…,"plenos":…}`; con `n = 0` si no hay histograma. Mismas validaciones de juego, fecha, modo y valor (400) y su propio límite por IP (429). No devuelve nunca el histograma completo ni nada más.

Otras rutas → 404; otros métodos → 405.

`validarEnvio(obj, ahoraMs)` (pura, `js/estadisticas.js`, la usan juego, Worker y tests) → `{juego, fecha, modo, valor, dispositivo}` o `null`:
- claves exactas; `v === 1`;
- `juego` ∈ los cuatro; `modo` válido para ese juego (`null` en `afirmaciones` y `mensaje`; se guarda como `'-'`);
- `valor` entero en `[0, max]` del juego y modo (21.13.2): **valores imposibles** (6 aciertos, caja normal con 9, mensaje 5001, negativos, decimales, cadenas) → `null`;
- `fecha` ISO válida y **solo la de hoy en Madrid** (`fechaMadrid(ahoraMs)`), o la de ayer si `ahoraMs` está a menos de **15 min** de la última medianoche de Madrid (una partida terminada a las 23:59:59); y `fecha ≥ LANZAMIENTOS[juego]`. Nunca días futuros ni anteriores;
- `dispositivo` `/^[A-Za-z0-9_-]{22}$/`.

### 21.13.4 Percentil [D-423]

`posicionJugador({n, peores, plenos}, {pleno})` (pura, `js/estadisticas.js`) → `null` | `{tipo: 'pocos'}` | `{tipo: 'posicion', x, y}`:
- `n` incluye al propio jugador (el POST responde tras contarlo; en el GET, el jugador ya está contado). Entradas no enteras, negativas o con `peores ≥ n` o `plenos > n` → `null`.
- `n < UMBRAL_JUGADORES = 30` → `{tipo: 'pocos'}`.
- `x = Math.floor(100 · peores / n)`: porcentaje de jugadores de ese juego, fecha y modo con valor **estrictamente menor** (nunca llega a 100, porque el propio jugador no se supera a sí mismo).
- Con `pleno` (21.13.2): `y = Math.max(1, Math.round(100 · plenos / n))` (los que también hicieron pleno, él incluido; al menos 1 %). Sin pleno, `y = null`.
- En el Worker: `peores = Σ conteos[0 … valor−1]`; `plenos = Σ conteos[v]` para los `v` de pleno del juego y modo; `n = Σ conteos`.
- **Ejemplos** (Images, normal, `conteos = [2, 3, 5, 10, 6, 4]`, n = 30): valor 4 → x = ⌊2000/30⌋ = **66**, sin pleno; valor 5 (pleno) → peores 26 → x = **86**, plenos 4 → y = round(13,3) = **13**; con `n = 29` → pocos. Caja normal (máx. 8), abierta en 2 intentos → valor 7 → pleno (≥ 7): `plenos` = `conteos[7] + conteos[8]`, y los que la abrieron en 1 intento **no** cuentan como peores.

### 21.13.5 Límite por IP sin guardarla

- **Rate limiting nativo de Workers** (binding `[[ratelimits]]` en `wrangler.toml`, 21.13.8): dos límites, `LIMITE_ENVIOS` (20 por minuto) y `LIMITE_CONSULTAS` (60 por minuto) [DP-218]. Clave: `SHA-256(SAL + '|' + CF-Connecting-IP)` (el binding nunca recibe la IP en claro; los contadores son de Cloudflare, efímeros y por ubicación, aproximados). **El Worker no escribe la IP en ningún sitio** (ni D1, ni registros).
- Disponibilidad en el plan gratuito: el usuario la comprueba al crear el servicio (21.18). Si el binding no está, el Worker funciona sin límite (y lo indica en la respuesta de `GET /v1/salud`, sin datos: `{"limite": false}`); alternativa, una regla de *rate limiting* de la zona si el dominio está en Cloudflare.
- **Registros**: `[observability] enabled = false`; ningún `console.log` con datos de la petición (solo «error interno» genérico).
- Con IP compartida (CGNAT, institutos), 20 envíos por minuto bastan: cada jugador manda como mucho 4 al día.

### 21.13.6 Id por partida y un envío por partida [D-424, DP-216 cerrada]

- **Id**: 16 bytes de `crypto.getRandomValues` en base64url (22 caracteres), creado **por partida, solo al terminarla en vivo y con el servicio configurado**. No hay id de dispositivo ni clave de estadísticas: nada persistente que reconozca al jugador de un juego o día a otro.
- **Dónde vive el estado**: en el campo opcional `est` de la propia partida de hoy (el registro de `identifaiit.v3`, `identifaiit.caja.v1` o `identifaiit.mensaje.v1`; ausente = sin envío; retrocompatible, sin subir la versión de la clave):
  ```json
  "est": {"estado":"pendiente","id":"Zq3kW9…","modo":"normal","valor":7}   // sin respuesta del servicio todavía
  "est": {"estado":"enviado","modo":"normal","valor":7}                    // confirmado: el id se olvida
  ```
  Solo se escribe en una partida `terminada`, nunca vuelve de `enviado` a `pendiente` y las funciones puras son `registrarEstadisticas` y `estadisticasDePartida` (almacen.js) y `normalizarEst` (estadisticas.js).
- **Servidor**: guarda solo `huella = SHA-256(SAL|partida|juego|fecha)` (hex, 32 primeros caracteres) durante 2 días; con el id por partida la huella ya no une nada entre partidas.
- **Un envío por partida**: (1) el juego solo envía si la partida no tiene `est`; con `pendiente` reintenta con **el mismo id** (una vez por visita a la pantalla), y con `enviado` solo consulta con GET; (2) el servidor ignora una huella repetida. Un reintento tras un fallo de red no duplica nada. Contra un tramposo no protege más que antes: basta borrar el almacén.
- Si la partida no se puede guardar (`localStorage` no disponible; el respaldo en `sessionStorage` no cuenta), **no se envía** (no se podría garantizar un solo envío).

### 21.13.7 Cuándo envía y consulta el juego [D-425]

`estadisticasActivas({url, hostname, previsualizacion, prueba, archivo})` (pura) es verdadera **solo** si: `URL_ESTADISTICAS !== null`; `hostname` ∈ `HOSTS_ESTADISTICAS = ['identifaiit.com']`; sin previsualización `?fecha=`, sin modo prueba y no es un caso anterior. Si es falsa, el juego **no hace nada** (ni crea el id, ni pide nada, ni muestra la línea).

1. **Envío**: cuando la partida de hoy pasa a `terminada` **en esta pestaña y en vivo** (Images y Fact or Fake: `SIGUIENTE` en la 5.ª; caja: abierta o bloqueada al agotar intentos; mensaje: 5.ª respuesta guardada), tras guardarla: apunta `pendiente` y manda el POST sin esperar (no bloquea pintar).
   - **No se envían**: casos anteriores, previsualización, prueba, hosts locales, partidas cerradas por medianoche («Se acabó el turno», mensajes pendientes a 0), partidas abandonadas cerradas al cargar (D-79) ni partidas terminadas en otra pestaña (las envía esa).
2. **Respuesta**: si llega en ≤ 4 s y es válida, apunta `enviado` y pinta la línea si sigue en `resultado`/`ya-jugado` de ese reto.
3. **Reintento**: al pintar `resultado` o `ya-jugado` de hoy con `pendiente`, se reintenta el POST (una vez por visita a la pantalla).
4. **Consulta**: al pintar `ya-jugado` de hoy (o volver a `resultado`) con `enviado`, un GET (una vez por visita); con `pocos`, el jugador puede volver más tarde.
5. Nada de esto toca el estado de `transicion` (son efectos de main.js); el almacén de progreso no cambia.

### 21.13.8 Estructura de carpetas [D-427]

```
worker/
├─ wrangler.toml          configuración (sin secretos; database_id no es secreto)
├─ schema.sql             21.13.1
└─ src/
   ├─ index.mjs           entrada: export default { fetch, scheduled } → crearManejador(env)
   └─ manejador.mjs       rutas, CORS, límites, huella, D1; importa ../../js/estadisticas.js (wrangler lo empaqueta)
js/estadisticas.js        URL_ESTADISTICAS, HOSTS_ESTADISTICAS, UMBRAL_JUGADORES, LIMITES_ESTADISTICAS,
                          valorEstadistica, esPlenoEstadistica, validarEnvio, posicionJugador, textoPosicion,
                          estadisticasActivas, nuevoDispositivo, enviarResultado, pedirPercentil
tests/estadisticas.test.mjs   funciones puras (valor, validación, percentil, textos, activación)
tests/worker.test.mjs         manejador con un D1 y un limitador falsos (sin red ni wrangler)
```

`wrangler.toml`:
```toml
name = "identifaiit-estadisticas"
main = "src/index.mjs"
compatibility_date = "2026-12-01"
workers_dev = true

[vars]
ORIGEN = "https://identifaiit.com"

[[d1_databases]]
binding = "DB"
database_name = "identifaiit-estadisticas"
database_id = "PENDIENTE"            # lo pone el usuario tras crear la base (21.18)

[[ratelimits]]
name = "LIMITE_ENVIOS"
namespace_id = "2101"
simple = { limit = 20, period = 60 }

[[ratelimits]]
name = "LIMITE_CONSULTAS"
namespace_id = "2102"
simple = { limit = 60, period = 60 }

[triggers]
crons = ["17 3 * * *"]

[observability]
enabled = false
```
- Secreto `SAL` con `wrangler secret put SAL` (nunca en el repositorio). `worker/.dev.vars` y `.wrangler/` en `.gitignore`.
- **wrangler** se usa con `npx wrangler@4` (como Playwright: sin añadirlo a `devDependencies`). `package.json` gana, opcionales: `"estadisticas:desplegar": "npx wrangler@4 deploy --config worker/wrangler.toml"` y `"estadisticas:esquema": "npx wrangler@4 d1 execute identifaiit-estadisticas --remote --file=worker/schema.sql --config worker/wrangler.toml"`.
- `worker/` se publica en GitHub Pages como el resto del repositorio (no tiene secretos); no contiene palabras prohibidas en rutas, ids ni nombres.
- Funciones de `js/estadisticas.js` con efectos (`enviarResultado`, `pedirPercentil`) reciben `pedir = fetch` y `tiempoMs = 4000` (`AbortController`), usan `credentials: 'omit'`, `cache: 'no-store'`, `referrerPolicy: 'no-referrer'` y **nunca lanzan**: `null` ante cualquier fallo o respuesta mal formada.

### 21.13.9 URL del Worker como constante [D-426]

- `export const URL_ESTADISTICAS = null;` en `js/estadisticas.js` (placeholder). El usuario o el coordinador la cambia por `'https://identifaiit-estadisticas.{subdominio}.workers.dev'` (o el subdominio propio, DP-219) cuando exista el servicio.
- **Con `null`**: el juego no hace nada (21.13.7); `paginas.mjs` no añade nada a la CSP ni publica los bloques `solo-estadisticas`.
- **Con URL**: `paginas.mjs` añade su **origen** (esquema + host) a `connect-src` en la CSP de todas las páginas y publica los bloques `solo-estadisticas`; `npm run paginas` y `npm run creditos` regeneran.
- `validar`: `URL_ESTADISTICAS` es `null` o cumple `/^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+$/` (sin ruta ni barra final); la regla «sin `http(s)://` en `js/`» admite esa única línea (`export const URL_ESTADISTICAS = '…';`) además de las tres de 18.10.1; la CSP generada contiene el origen si y solo si hay URL; los bloques `solo-estadisticas` están publicados si y solo si hay URL; `js/main.js` no llama a `fetch` con nada de estadísticas (solo a través de `js/estadisticas.js`).

---

## 21.14 D · CSP, privacidad y cookies

- **CSP** (`CSP` de `paginas.mjs`, 2.4 y D-251): `connect-src 'self' https://cloudflareinsights.com {origen del Worker}`; nada más cambia (ni `script-src`). Sin URL, idéntica a la de hoy.
- **Privacidad** (`privacidad.html`, en y es, bloque `solo-estadisticas`), contenido mínimo que el cronista redacta y el usuario aprueba:
  - qué se envía al terminar una partida del día: juego, fecha, modo, resultado (aciertos, intentos o puntos) y un identificador aleatorio del dispositivo (o de la partida, según DP-216);
  - para qué: mostrar el porcentaje de jugadores que has superado;
  - quién lo trata: el titular, con Cloudflare (Workers y D1) como encargado; dónde y con qué garantías, según las condiciones de Cloudflare;
  - qué se guarda y cuánto: una huella del identificador, sin la IP, durante 2 días para evitar duplicados; los recuentos agregados (sin nada personal) indefinidamente;
  - la IP: Cloudflare la procesa para entregar la petición y limitar abusos; el servicio no la guarda;
  - sin cookies; el juego funciona igual si el servicio no responde.
- **Cookies** (`cookies.html`, bloque `solo-estadisticas`): la clave `identifaiit.estadisticas.v1` de `localStorage` (identificador aleatorio y registro de envíos de los 3 últimos días). Con DP-216 cerrada, no hay clave propia: el estado va en el campo `est` de la partida.
- `modificado` de esas páginas se actualiza al publicar los bloques.
- **No es un dato personal en `docs/`**: nada de nombres ni correos aquí; el titular sigue solo en el aviso legal.

---

## 21.15 Conflictos con reglas existentes [D-411]

| # | Regla existente | Conflicto | Por defecto | Decide |
|---|---|---|---|---|
| C1 | Encargo: «sin merge a `main`»; 17.2.1: «un archivo publicado nunca se reescribe» | El n.º 4 (2026-12-24) solo puede rehacerse si el merge llega antes de esa medianoche; después, `main` ya lo habrá servido | `--rehacer-desde=N` con `N > nHoy + 1`; si el merge se retrasa, se sube `N` y los días ya servidos pasan a heredados (21.2.2) | **usuario** (DP-223) |
| C2 | Encargo: «se eliminan los inventados y el sello» | Los n.º 1–3 (intactos) tienen inventados y siguen jugables como casos anteriores (y el n.º 3 mañana) | Modo heredado por versión del archivo (21.1.2) | **usuario** (DP-209) |
| C3 | 0.1 y D-29: «Ninguna petición a dominios externos»; `CLAUDE.md`: sin dependencias externas salvo AdSense y Cloudflare Web Analytics | El juego llama al Worker (otro origen: `*.workers.dev`) | Excepción única y documentada, con `connect-src` solo para ese origen y activa solo con URL | **usuario** (P22) |
| C4 | `CLAUDE.md`, stack: «Node solo para herramientas/, tests/ y la GitHub Action»; «Dependencias de desarrollo permitidas: sharp y subset-font; Playwright solo con npx» | Código de servidor en `worker/` (corre en Cloudflare, no en Node) y wrangler | `worker/` como carpeta nueva; wrangler solo con `npx` (sin `devDependencies`) | **usuario** (P22) |
| C5 | Portada (20.6.3) y privacidad: «Tu progreso y tus rachas se guardan solo en tu dispositivo» | Se envía la puntuación | Sigue siendo cierto para progreso y rachas; se añade «solo se envía tu puntuación, de forma anónima…» con el servicio activo (21.11.2) | — |
| C6 | `CLAUDE.md`: almacenes listados por reto; ninguno de estadísticas | `identifaiit.estadisticas.v1` con un id de dispositivo | Clave nueva; posible consentimiento (LSSI 22.2) | **usuario** (DP-216) |
| C7 | 18.11.4 punto 3: URL externas en `js/` solo las tres de `js/mensaje.js` | `URL_ESTADISTICAS` en `js/estadisticas.js` | Una línea más admitida (21.13.9) | — |
| C8 | `CLAUDE.md`, estructura de `js/` (lista cerrada de módulos) | `js/estadisticas.js` nuevo | Añadirlo a la lista (21.17) | **usuario** (P22) |
| C9 | 18.6.3: tira de puntos bajo el mapa | La barra repite su información | La tira se retira (21.8.1) | DP-214 |
| C10 | `CLAUDE.md`: teclas de Mensaje interceptado (flechas, + −, F, Enter) | F ya no hace nada en v3; nueva tecla de pista | H (en) / P (es) para la pista; F solo en días heredados | DP-212 |
| C11 | 18.7.1: claves exactas de la partida | Campo nuevo `pista` | Opcional (ausente = `null`), sin cambiar la versión del almacén; una pestaña con la JS anterior descartaría la partida (R105) | — |
| C12 | 17.5.2: elegibilidad | La pista necesita origen | Motivo `sin_origen` | DP-221 |
| C13 | 17.6.5: un hueco sin candidato pasa a inventado | Ya no hay inventados | Error «Sin idiomas» y regla de parada en la simulación (21.2.5) | — |
| C14 | `CLAUDE.md`, compartir: «no revela … ningún idioma» | Ninguno (la lupa solo dice que se usó la pista) | — | — |
| C15 | `CLAUDE.md`: «La respuesta … no existen en el DOM hasta que el jugador responde» | La pista es una información parcial que el jugador pide antes de responder | Solo existe tras pedirla y solo la del mensaje actual (21.3.5) | — |

**Anti-trampas del servicio**:
- El Worker **no tiene ningún dato de los casos** (ni respuestas, ni códigos, ni idiomas): no puede validar si un resultado es verdadero ni filtrar nada de ningún caso. No hay ningún endpoint que reciba respuestas, intentos concretos o coordenadas.
- Solo acepta la fecha de hoy en Madrid (con 15 min de gracia tras la medianoche): **nunca días futuros**; ni el POST ni el GET pueden sondear un caso que aún no ha llegado.
- Solo viajan totales (aciertos, intentos usados, puntos totales): nunca el resultado por posición (`'AAFAA'`), las pistas ● ◐ ○, los puntos de cada mensaje ni si se usó la pista. Del histograma solo salen tres números.
- Lo que se puede deducir del porcentaje (que mucha gente acierta hoy) no dice **qué** pruebas eran IA, falsas, qué código o qué idioma.
- Falsear resultados es posible (como todo cliente): lo frenan la validación de rangos, la huella y el límite por IP. Freno casual (R103).

---

## 21.16 Criterios de aceptación (8.59)

### Datos y herramientas (archivero; `node --test` con fixtures sin red)

639. `validarDiaMensajes`: acepta el ejemplo de 21.2.4 (versión 3) y los de 18c (versión 2); rechaza versión 3 sin `pistas`, con 4 pistas, con un bloque de 63 o 65 caracteres, versión 4 y claves de más.
640. `ofuscarPistaMensaje` / `desofuscarPistaMensaje`: ida y vuelta en 300 casos (latitudes ±90, longitudes −180 y 179,99); todos los bloques miden 64 caracteres; con otro `n`, posición o clave → `null` o distinto; un bloque de texto o de ficha descifrado como pista → `null`; `r ≠ 2000`, 3 decimales o claves de más → `TypeError` al ofuscar y `null` al descifrar; vector de regresión fijado.
641. Generación de la pista: en 10.000 casos (orígenes aleatorios, también a menos de 1.200 km de un polo y del antimeridiano) `distanciaKm(centro, origen) ≤ 1201`; la distancia normalizada `(d / 1200)²` es uniforme (prueba de Kolmogórov–Smirnov, p > 0,01); misma semilla → mismo centro; `pistaCorresponde` verdadero para todos.
642. Selección con `k = 0`: con un banco de prueba de 260 grupos durante 200 días, 5 reales cada día, ningún grupo repetido en 45 números; con 220 grupos aparece «Sin idiomas» en el día que toca y no antes; ninguna propuesta contiene inventados; `--inventar` → «opción desconocida»; `mensajes-inventar.mjs` no existe.
643. `--rehacer-desde=N`: con `N ≤ nHoy + 1` → error y nada escrito; con N válido, la propuesta lleva `reemplaza`; ningún fragmento ni id de frase de los días retirados aparece en la propuesta; `--revisado` copia los retirados a `privado/mensajes/retirados/…`, los borra de `data/` y `fonts/`, marca sus `usos` como `retirado`, escribe versión 3 y, si falla a mitad (simulado), deja `data/` y `fonts/` como estaban; los n.º 1–3 quedan idénticos byte a byte.
644. `validar`: versión 2 en un n ≥ 4 → error; ficha con `t: 1` en un día v3 → error; pista que no corresponde a su ficha (centro a más de 1.201 km del origen) → error; días heredados con 0–2 inventados → válido; consola y salida sin centros ni textos.
645. Página de revisión: sin JS ni peticiones; cada mensaje con su círculo de pista y su desplazamiento; la lista de 21.4; con `reemplaza`, la línea de aviso; texto escapado.

### Juego (agente-de-campo; `node --test`)

646. `MENSAJE_PISTA`: en `responder` y `activo` de un día v3 → `pistaUsada = i` y `pista` con el centro descifrado; segunda vez (mismo u otro mensaje) → mismo objeto; antes de `MENSAJE_PINTADO`, en `revelacion` o en un día heredado → mismo objeto. **No fugas**: en `responder` de cada mensaje, antes de pedirla, `JSON.stringify(estado)` no contiene las coordenadas de ninguna pista del caso; tras pedirla en el mensaje 2, solo contiene la del 2.
647. `puntosConPista`: (1000, true) → 500; (932, true) → 466; (933, true) → 466; (1, true) → 0; (932, false) → 932; (1001, true) y (500, 'si') → `TypeError`. Partida con pista en el 3 y punto a 272 km → `puntos[2] = 466`; ausente con pista → 0.
648. Reanudar: con `enCurso.pista === k` y el mensaje k presentado sin responder, `MAPA_LISTO` deja `pista` descifrada y el botón agotado; con pista en un mensaje ya respondido, `pista: null` y `pistaUsada = k`.
649. `teclaPista('en') === 'h'`, `teclaPista('es') === 'p'`; la F en un día v3 no cambia nada.
650. `tramosBarra([1000, 466, 0, null, null], 1)` → tres tramos con `inicio` 0, 0,2 y 0,2932, `ancho` 0,2, 0,0932 y 0, tramos `alto`, `medio`, `bajo`, `pista` solo en el 2; `marcasCruzadas(1400, 2400)` → `[1500]`; `(4400, 5000)` → `[4500]`; `(1500, 1600)` → `[]`; `nivelBarra(3500)` → 3; `suavizarBarra(0)` 0, `(1)` 1, `(0.5)` 0,875.
651. Almacén: partida sin `pista` → válida (`null`); `registrarPistaMensaje` solo en el primer índice sin respuesta y una vez; `puntos[pista] = 600` con respuesta de punto → partida descartada; `cerrarMensajePasado` conserva `pista`.
652. `datosTarjeta` de mensaje con `pista: 2` → solo la ficha 3 con `pista: true`; `dibujarTarjeta` sigue sin `drawImage`, `putImageData` ni `createPattern`; el texto compartido no cambia.

### Estadísticas (agente-de-campo; `tests/estadisticas.test.mjs` y `tests/worker.test.mjs`)

653. `valorEstadistica`: Images 4 aciertos → 4; caja normal abierta en 1 → 8, en 2 → 7, en 8 → 1, bloqueada → 0; extremo abierta en 6 → 1; mensaje 3782 → 3782. `esPlenoEstadistica('caja', m, v)` coincide con `esPlenoCaja` para todos los `usados` y modos; `LIMITES_ESTADISTICAS` coincide con `MODOS` y `CAJA_MODOS`.
654. `validarEnvio` rechaza: 6 aciertos, −1, 2,5, `'4'`, caja normal 9, caja `facil` con modo `'Facil'`, Images sin modo, Fact or Fake con modo, mensaje 5001, fecha de mañana, de anteayer, de ayer a las 00:16 de Madrid, anterior al lanzamiento del juego, `dispositivo` de 21 caracteres, una clave de más; acepta la fecha de ayer a las 00:14 de Madrid (también en el cambio de hora de marzo y octubre).
655. `posicionJugador`: los ejemplos de 21.13.4 exactos; `n = 29` → pocos; `peores = n` → `null`; con `n = 1000`, `peores = 999` → x = 99 (nunca 100); pleno con `plenos = 1`, `n = 300` → y = 1.
656. `textoPosicion` en los dos idiomas: «Has superado al 62 % de los jugadores de hoy · Pleno, como el 13 %», «You beat 62% of today's players · Perfect score, like 13%», el texto de pocos; `null` → `null`.
657. `estadisticasActivas`: falsa con `url: null`, con `localhost`, con previsualización, con prueba o en archivo; verdadera solo con URL, `identifaiit.com` y caso de hoy. Con falsa, `enviarResultado` y `pedirPercentil` no se llaman (espía) y no se crea `identifaiit.estadisticas.v1`.
658. `enviarResultado` / `pedirPercentil` con un `pedir` falso: 200 válido → objeto; 400, 429, 500, JSON roto, campos que faltan, tiempo agotado (4 s) o excepción de red → `null`, sin lanzar; la petición es `POST` con `text/plain`, `credentials: 'omit'` y sin cookies.
659. Worker (`crearManejador` con D1 y limitador falsos): POST nuevo → 200 `nuevo` y el histograma suma 1; el mismo dispositivo, juego y fecha otra vez con otro valor → `repetido` con el valor guardado y el histograma igual; otro `Origin` → 403; límite → 429; cuerpo de 513 bytes, JSON roto o valor imposible → 400; GET con datos → `n`, `peores`, `plenos` correctos; GET sin histograma → `n = 0`; `OPTIONS` → 204; otra ruta → 404; ninguna sentencia SQL ni ningún valor guardado contiene la IP (el falso registra todo lo que recibe); la huella de un mismo id cambia con el juego y con la fecha; `scheduled` borra los `envios` de hace 3 días y no los de ayer.
660. `validar` (raíz temporal): `URL_ESTADISTICAS` con ruta, con `http://` o una segunda URL en `js/` → error; con URL y la CSP sin su origen, o con bloques `solo-estadisticas` sin publicar → error; con `null` y algún bloque publicado o un `workers.dev` en la CSP → error.

### Navegador (Playwright, **Chromium**, `en` y `es`; servicio simulado con `page.route`, y `js/estadisticas.js` servido con `URL_ESTADISTICAS` de prueba y `HOSTS_ESTADISTICAS` con el host local; casos de mensajes de prueba con bloques generados por `ofuscar…Mensaje`)

661. **Partida con pista** (390x844 y 640x360): el botón dice «Pedir pista (−50 %) · 1 disponible»; antes de pedirla no hay píxeles azules `#4f8fe0` en el lienzo ni texto de pista en el DOM; al pulsarla (o H / P) aparece el círculo, se encuadra, el anuncio lo describe, el botón pasa a «En uso…» desactivado y en el almacén `pista = i` **antes** del primer fotograma con el círculo; recargar en menos de 3 s lo vuelve a mostrar sin poder pedir otra; en la revelación «Con pista: 932 → 466» y los puntos 466; en los mensajes siguientes «Ya usada hoy»; sin píxeles ámbar antes de confirmar (544 sigue).
662. **Barra**: tras cada confirmación el tramo crece en 0,85–1,0 s con el color de su tramo (rayado el de la pista) y el contador termina en el total; al cruzar 2.500 se enciende la marca y aparece el sello «MEH, SIN MÁS» / «MEH, NOTHING SPECIAL»… que desaparece a los 2 s (± 0,3); con 5.000, barra dorada y destello; recargar en mitad deja la barra final sin animación; con `reducedMotion: 'reduce'`, ningún elemento de la barra tiene `transition` ni `animation` activos y no aparece el sello.
663. **Sin scroll** en 360x640, 390x844, 640x360, 1280x720 y 1920x1080, `en` y `es`: `responder` (sin chincheta, con chincheta, con pista), revelación con pista y con traducción, con la barra vacía, con 4 tramos y sello en pantalla y con pleno: `scrollHeight ≤ innerHeight`, nada cortado ni solapado (repite 18.6.6 con la barra y el botón de pista).
664. **Día heredado** (n.º 1 de prueba con un inventado): se ve el sello y no el botón de pista; F funciona; la revelación del inventado es la de hoy. **Día v3**: no hay sello, F no hace nada.
665. **Resultado con porcentaje** (los cuatro juegos, 390x844 y 640x360): con el servicio simulado respondiendo `n = 143, peores = 96` se ve «Has superado al 67 %…»; con pleno, además «Pleno, como el …»; con `n = 12`, el texto de pocos; con el servicio que no responde (o tarda 5 s), no se ve nada y el resto del resultado es idéntico; un solo POST por partida (recargar `ya-jugado` hace GET, no POST); un caso anterior, la previsualización y `localhost` sin parchear no hacen ninguna petición al servicio; sin scroll.
666. **CSP**: con la URL de prueba, la página generada lleva su origen en `connect-src` y el POST no da error de CSP; con `null`, la CSP es la de hoy.
667. **PNG**: el de Mensaje interceptado con pista en el 3 tiene la lupa solo en la ficha 3 (comparación de píxeles en su zona) y ningún texto de idioma.

### Contenido y revisión

668. Ninguna página generada ni `js/textos.js` fuera de las claves heredadas de 21.11.3 contiene `invent`, `falsific`, `forger`, `made-up` ni «sello» referido a Mensaje interceptado (búsqueda en `en/`, `es/`, contenido y créditos); «Cómo jugar» y la FAQ describen la pista.
669. asuntos-internos: revisa 21.3.5, 21.15 (anti-trampas del servicio), que ningún valor imposible pasa, que la IP no se guarda, que el juego no hace nada con `URL_ESTADISTICAS = null` y que el lote nuevo no reutiliza fragmentos retirados.

**Cambian criterios existentes**: 515 y 509 (inventados), 508 y 615 (se retiran con el módulo y la opción), 525 (`MENSAJE_SELLO` solo en heredados), 530 (no fugas, añade la pista), 541 y 554 en lo que toca a la tira y el sello, 586–609 en lo que toca a inventados, 610–611 (lote: n.º 1–3 v2 y 4–14 v3).

---

## 21.17 Cambios fuera de `docs/` (requisito P22; los aplica el usuario)

**`CLAUDE.md`**, texto exacto propuesto:

1. Párrafo inicial: sustituir «(cada día 5 textos: el jugador señala en el mapamundi de dónde viene cada idioma o marca el sello «Falsificación» si es inventado)» por **«(cada día 5 textos en idiomas reales: el jugador señala en el mapamundi de dónde viene cada uno, con una pista al día)»**.
2. «Reglas del juego», línea «Mensaje interceptado (en inglés, Intercepted message)»: sustituir desde «Cada mensaje es un texto real» hasta «= 0.» por: **«Cada mensaje es un texto real (una frase o 2–3 frases de Tatoeba en un idioma real, CC BY 2.0 FR o CC0, con su id y autor para los créditos). Desde el Mensaje n.º 4 no hay inventados (los n.º 1 a 3 los conservan y se juegan como entonces, con el sello). El jugador toca un punto del mapamundi (con zoom). Puntuación por mensaje (máx. 1.000, 5.000 al día): punto dentro de una zona válida = 1.000; punto fuera = round(1.000 × max(0, 1 − d/4.000 km)), con d = distancia geodésica a la zona válida más cercana. Pista «Zona de búsqueda»: una por partida (una al día; una por caso anterior), que se pide antes de confirmar y muestra un círculo de 2.000 km que contiene el origen del idioma (Glottolog), con el centro desplazado al azar hasta el 60 % del radio al generar el lote; ese mensaje vale la mitad (redondeando hacia abajo).»** (el resto de la línea, zonas y 45 días, sigue igual).
3. «Mensaje interceptado, lanzamiento»: sustituir «El lote real (data/mensajes/1..14.json, hasta el 2027-01-03) se publicó certificado por el usuario; hay que reponer el lote con npm run mensajes (propuesta, página de revisión en capturas/mensajes/, publicación con --revisado solo tras su certificación; --descartar=N.P cambia un mensaje por otro del mismo tipo y --inventar=N.P uno real por uno inventado, máx. 2 por día) antes de que se agote (validar avisa).» por **«Los n.º 1 a 3 (versión 2, con inventados) no se tocan; desde el n.º 4 el lote es de la versión 3 (5 reales y pista), regenerado con npm run mensajes -- --rehacer-desde=4 y certificado por el usuario. Cada lote nuevo: npm run mensajes (propuesta, página de revisión en capturas/mensajes/, publicación con --revisado solo tras su certificación; --descartar=N.P cambia un mensaje por otro) antes de que se agote (validar avisa). Un día rehecho tiene que llegar a main antes de su fecha.»**
4. «Mensaje interceptado, partida»: sustituir «En cada uno el jugador elige UNA de dos cosas: clavar una chincheta en el mapamundi (proyección Natural Earth 1, con zoom; se puede mover antes de confirmar) o marcar el sello «Falsificación» / «Forgery»; elegir una quita la otra y «Confirmar origen» / «Confirm origin» solo se activa con una elegida.» por **«En cada uno el jugador clava una chincheta en el mapamundi (proyección Natural Earth 1, con zoom; se puede mover antes de confirmar) y «Confirmar origen» / «Confirm origin» solo se activa con ella. El botón «Pedir pista (−50 %)» / «Get a hint (−50%)» con «1 disponible» / «1 available» dibuja la zona de búsqueda; tras usarlo queda desactivado el resto de la partida. Bajo la cabecera, una barra de puntos hasta 5.000 con marcas en 1.500, 2.500, 3.500 y 4.500 (Perdido, Meh, No se te da mal, Experto) que se encienden al cruzarlas con un sello de su frase; dorada con 5.000.»**; y en la revelación, sustituir «si es real, sello «Idioma real»» por **«sello «Idioma real»»**, quitar «si es inventado, el sello «Falsificación» y la nota de cómo se inventó;», quitar «; en los inventados, «Este texto no significa nada: es una falsificación.» / «This text means nothing: it's a forgery.»» y añadir tras «los puntos con su cuenta («1.000 × (1 − 272 / 4.000)»)» **«y, si se usó la pista, «Con pista: 932 → 466»»**.
5. «Mensaje interceptado, resultado»: tras «5 fichas con los puntos de cada mensaje (verde ≥ 750, ámbar 250–749, rojo < 250; dorada con 5.000)» añadir **«, con una lupa pequeña en la del mensaje con pista»**; sustituir «nunca idiomas ni textos» por **«nunca idiomas, textos ni zonas»**.
6. «Reglas del juego», nueva línea tras «Al final, resultado compacto…»: **«Porcentaje de jugadores: al terminar la partida de hoy (nunca un caso anterior), el juego envía al servicio de estadísticas solo el juego, la fecha, el modo, el resultado (aciertos; en la caja, abierta y en cuántos intentos; en Mensaje interceptado, puntos) y un identificador aleatorio, una vez por partida, y muestra en el resultado «Has superado al X % de los jugadores de hoy» / «You beat X% of today's players» (X = porcentaje con resultado estrictamente peor del mismo juego, día y modo) y, con pleno, «Pleno, como el Y %»; con menos de 30 resultados, «Aún hay pocos detectives hoy: vuelve más tarde para ver tu posición». Si el servicio no responde no se muestra nada.»**
7. «Stack y restricciones», tras la línea de Node: **«Servicio de estadísticas: un Cloudflare Worker con D1 (plan gratuito) en worker/ (wrangler.toml, schema.sql, src/), desplegado con npx wrangler@4 (sin devDependencies). Es el único servidor del proyecto y la única petición del juego a otro origen (aparte de Cloudflare Web Analytics y AdSense): su origen va en connect-src de la CSP solo cuando js/estadisticas.js tiene URL_ESTADISTICAS (null hasta que el usuario cree el servicio; con null el juego no envía nada). Sin cookies, sin guardar la IP (límite por IP con el rate limiting de Workers) y sin registros.»**
8. «Teclado» (Accesible): sustituir «Mensaje interceptado: flechas (mover la chincheta, con paso según el zoom), + y − (zoom), F (sello) y Enter (confirmar)» por **«Mensaje interceptado: flechas (mover la chincheta, con paso según el zoom), + y − (zoom), H en inglés y P en español (pista), Enter (confirmar) y, solo en los n.º 1 a 3, F (sello)»**.
9. «Estructura», `js/`: añadir **«estadisticas.js (porcentaje de jugadores)»**; `data/mensajes/{n}.json`: tras «(versión 2; …)» añadir **«; desde el n.º 4, versión 3, con un cuarto bloque ofuscado de longitud fija por mensaje: la pista»**; `herramientas/`: quitar «mensajes-inventar.mjs, » de la lista de mensajes.mjs; nueva línea **«worker/: el servicio de estadísticas (Cloudflare Worker + D1); su secreto (SAL) nunca se versiona; .wrangler/ y worker/.dev.vars en .gitignore.»**
10. «Anti-trampas», Mensaje interceptado: tras «el juego descifra solo el texto del mensaje actual y, al responder, su ficha y su traducción» añadir **«; la pista, solo del mensaje actual y solo al pedirla»**. Nueva viñeta: **«Estadísticas: el servicio no tiene ningún dato de los casos; solo acepta resultados totales de la partida de hoy (Madrid, con 15 minutos de gracia tras la medianoche), nunca de días futuros ni anteriores ni resultados por prueba; rechaza valores imposibles por juego y modo; no guarda la IP; los casos anteriores, la previsualización y los hosts locales no envían nada.»**

**`.gitignore`**: `.wrangler/`, `worker/.dev.vars`.

**`.claude/`** (antes de delegar): `agents/archivero.md` (rehacer, pista, sin inventados, CSP y bloques `solo-estadisticas`); `agents/agente-de-campo.md` (pista, barra, `js/estadisticas.js`, `worker/`); `agents/perito-visual.md` (botón de pista, barra, línea de posición, tira retirada); `agents/cronista.md` (21.11); `agents/asuntos-internos.md` (21.3.5, 21.15, criterio 669).

---

## 21.18 Guion para el usuario en Cloudflare

Solo hace falta una vez. Nada de esto lo puede hacer un agente (necesita tu cuenta). El resto (código, tests, CSP, textos) lo hace el equipo.

1. **Cuenta**: entra en https://dash.cloudflare.com con la cuenta que ya usas para Web Analytics (o crea una gratuita). No hace falta tarjeta para el plan gratuito de Workers ni de D1.
2. **Comprueba el plan gratuito** en la página de precios de Workers y D1 (límites de 21.13.1) y que el *rate limiting* de Workers (binding `ratelimits`) está disponible en tu plan. Si no lo está, dilo: el Worker funcionará sin él (21.13.5).
3. **Inicia sesión desde el repositorio** (Node 20 o superior), en una terminal en la carpeta del proyecto:
   ```
   npx wrangler@4 login
   ```
   Se abre el navegador; acepta. Comprueba con `npx wrangler@4 whoami`.
4. **Crea la base de datos**:
   ```
   npx wrangler@4 d1 create identifaiit-estadisticas
   ```
   Copia el `database_id` que imprime y sustituye `PENDIENTE` en `worker/wrangler.toml` (o pásaselo al coordinador; no es secreto).
5. **Crea las tablas**:
   ```
   npx wrangler@4 d1 execute identifaiit-estadisticas --remote --file=worker/schema.sql --config worker/wrangler.toml
   ```
6. **Crea el secreto** (una cadena aleatoria que nadie más conoce):
   ```
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   npx wrangler@4 secret put SAL --config worker/wrangler.toml
   ```
   Pega la cadena cuando lo pida. No la guardes en el repositorio.
7. **Despliega**:
   ```
   npx wrangler@4 deploy --config worker/wrangler.toml
   ```
   La primera vez te pedirá elegir un subdominio de `workers.dev`. Imprime la URL: `https://identifaiit-estadisticas.<tu-subdominio>.workers.dev`.
8. **Registros desactivados**: en el panel, Workers & Pages → identifaiit-estadisticas → Settings → Observability, comprueba que los registros (*logs*) están desactivados.
9. **Prueba rápida** (debe responder `{"n":0,…}` o `{"error":"origen"}` sin el origen):
   ```
   curl -H "Origin: https://identifaiit.com" "https://identifaiit-estadisticas.<tu-subdominio>.workers.dev/v1/percentil?juego=imagenes&fecha=AAAA-MM-DD&modo=normal&valor=3"
   ```
   (con la fecha de hoy).
10. **Dale la URL al coordinador**: se pone en `URL_ESTADISTICAS` de `js/estadisticas.js`, se ejecutan `npm run paginas`, `npm run creditos` y `npm run validar -- --estricto` (CSP y privacidad se actualizan solas) y se prueba con `npx serve`. Hasta entonces el juego no envía nada.
11. **Opcional** (DP-219): si el DNS de identifaiit.com está en Cloudflare, puedes usar `estadisticas.identifaiit.com` como ruta del Worker en lugar de `workers.dev`; dilo antes del paso 10.

---

## 21.19 Plan de tareas (9.27)

Una tarea = un commit en español, en `feature/mensaje-v2`, delegada de una en una y revisada antes de la siguiente.

| # | Tarea | Agente | Depende de | Commit |
|---|---|---|---|---|
| 261 | Usuario: P22 (`CLAUDE.md` con 21.17), DP-209, DP-216, DP-223 (y las demás si quiere). Coordinador: insertar 21.20 en `ESPECIFICACION.md` y `DECISIONES.md`; `.gitignore`; `.claude/`. | usuario / coordinador | — | `docs: Mensaje interceptado v2 y porcentaje de jugadores (3.11)` |
| 262 | `docs/LANZAMIENTO-MENSAJE.md` sin `--inventar` y con `--rehacer-desde`. | inspector-jefe | 261 | `docs: reposición de mensajes sin inventados` |
| 263 | Retirada de inventados en herramientas (21.1.3), `k = 0`, `sin_origen`; `--banco` real y **simulación de 365 días × 8 semillas con 5 reales** (21.2.5). Informe al coordinador; **parada** si hay «Sin idiomas» o margen negativo. Tests 642. | archivero | 261 | `feat: mensajes sin inventados` |
| 264 | `js/mensaje.js` (parte de datos): bloque de pista, `validarDiaMensajes` v2/v3, `pistaMensajeValida`, `pistaCorresponde`, vectores (639–641); generación de la pista en la propuesta; `--rehacer-desde` y `--revisado` atómico (643); revisión (645); `validar` (644). | archivero | 263 | `feat: pista y regeneración de mensajes` |
| 265 | `npm run mensajes -- --rehacer-desde=4` (o el N que toque según DP-223); página de revisión al coordinador. | archivero | 264 | — (solo `privado/` y `capturas/`) |
| 266 | Usuario: revisar y certificar `capturas/mensajes/revision.html`. Archivero: `--revisado`, `npm run validar -- --estricto`, commit de `data/mensajes/4..14.json` y `fonts/mensajes/`. | usuario + archivero | 265 | `datos: lote v3 de Mensaje interceptado desde el n.º 4` |
| 267 | Textos (21.11.1), contenido sin inventados (21.11.2), bloques `solo-estadisticas` de privacidad, cookies, Cómo jugar y portada; `creditos.mensajes_intro`; tests de textos (656, 668). | cronista | 261 | `docs: textos de la pista, la barra y el porcentaje` |
| 268 | Plantilla y CSS: botón de pista, `data-dia`, `#mensaje-barra` y sus estados y animaciones de CSS, tira retirada, chip en dos partes, `#mensaje-pista-nota`, `#ficha-mensaje-pista`, `.mini-lupa`, `#resultado-posicion` y `#ya-jugado-posicion`, `img/ui/lupa.svg`; estados estáticos en los cinco tamaños. | perito-visual | 267 | `estilo: pista, barra de puntos y posición en el resultado` |
| 269 | Juego: `js/mensaje.js` (parte de juego: `MENSAJE_PISTA`, `puntosConPista`, barra), `js/juego.js` (`teclaPista`, heredados), `js/almacen.js` (`pista`), `js/mapa.js` (`mostrarPista`), `js/main.js` (botón, teclas, animación de la barra, modo heredado), `js/compartir.js` (lupa); tests 646–652. | agente-de-campo | 264, 268 | `feat: pista y barra de puntos en Mensaje interceptado` |
| 270 | `js/estadisticas.js` y tests (653–658); integración en `js/main.js` (21.13.7) en los cuatro juegos, con `URL_ESTADISTICAS = null`. | agente-de-campo | 268 | `feat: porcentaje de jugadores en el resultado` |
| 271 | `worker/` (`wrangler.toml`, `schema.sql`, `src/`), `tests/worker.test.mjs` (659), scripts opcionales de `package.json`. Sin desplegar. | agente-de-campo | 270 | `feat: servicio de estadísticas en Cloudflare Workers` |
| 272 | `paginas.mjs` (CSP con el origen, bloques `solo-estadisticas`), `validar.mjs` (660), `npm run paginas`, `npm run creditos`, `npm run validar -- --estricto`; commit de lo generado. | archivero | 267, 270 | `feat: CSP y contenido condicionados al servicio de estadísticas` |
| 273 | Playwright (Chromium, `npx`), 661–667, con el servicio simulado; capturas en `capturas/mensajes/v2/`. Informe de fallos al responsable. | agente-de-campo | 266, 269, 271, 272 | — (solo `capturas/`) |
| 274 | Revisión (669 y lo que toque de 639–668). | asuntos-internos | 273 | — (no edita) |
| 275 | Usuario: guion de 21.18 y probar en local con `npx serve`. Coordinador (o agente-de-campo): `URL_ESTADISTICAS`, `npm run paginas`, `npm run creditos`, `validar --estricto`, prueba de 665 contra el servicio real desde un despliegue de prueba. | usuario / agente-de-campo | 274 | `feat: activar el servicio de estadísticas` |
| 276 | Usuario: visto bueno y merge a `main` **antes de las 00:00 de Madrid de la fecha del primer día rehecho** (21.2.2). | usuario | 274 (y 275 si se activa a la vez) | — |

Orden: P22 → 261 → 263 → 264 → 265 → 266 · en paralelo, tras 261: 267 → 268 → 269 / 270 → 271 → 272 → 273 → 274 → 275 → 276. Sin migración de almacenes (campo opcional).

**Calendario**: hoy es el 2026-12-22 (Mensaje n.º 2). Para rehacer desde el n.º 4, las tareas 263 a 266 y el merge (276) tienen que estar antes del **2026-12-24 00:00 de Madrid**. Si no es realista (lo más probable con una revisión humana del lote), el coordinador aplica DP-223: rehacer desde el primer día posterior al merge previsto.

---

## 21.20 Riesgos nuevos

- **R102. Pista descifrable de antemano** por quien lea el código (como las fichas, D-22). Freno casual; aceptado.
- **R103. Resultados falsos** enviados a mano (dentro de rango): el porcentaje se puede inflar o hundir. Lo frenan la validación, la huella y el límite por IP; con pocos jugadores un atacante pesa mucho (por eso el umbral de 30).
- **R104. Plan gratuito superado** (picos de tráfico): el Worker o D1 empiezan a fallar y el juego no muestra el porcentaje (sigue funcionando). Aceptado; se vigila en el panel.
- **R105. Pestaña con la JS anterior** abierta durante el despliegue: lee una partida de mensajes con `pista` y la descarta por «claves exactas». Ventana de minutos; aceptado.
- **R106. Margen de idiomas estrecho** (+24 grupos con 5 reales al día): cualquier exclusión nueva puede llevar a días «Sin idiomas». La simulación de la tarea 263 lo vigila; `validar` avisa del lote corto (DP-200).
- **R107. Fecha del merge** (C1): si se retrasa, el n.º 4 y siguientes se juegan con el lote viejo y el lote nuevo empieza más tarde.
- **R108. Consentimiento**: guardar un id de dispositivo para estadísticas podría requerir consentimiento (LSSI 22.2). Mitigación: DP-216 en su alternativa.
- **R109. `workers.dev` bloqueado** por algunos filtros de empresa o colegio: no se ve el porcentaje; el juego no cambia.

---

## 21.21 Texto para insertar en `docs/ESPECIFICACION.md` y `docs/DECISIONES.md`

**`docs/ESPECIFICACION.md`**, al principio (antes de «> **Versión 3.10, del 2026-12-22**», que pasa a «**Cambios de la 3.10, del 2026-12-22**»):

> **Versión 3.11, del 2026-12-22** [D-411]. Parte de la 3.10 y cambia, a petición del usuario, **Mensaje interceptado** y el **resultado de los cuatro juegos**: sin inventados ni sello desde el Mensaje n.º 4 (los n.º 1–3, versión 2, se juegan en modo heredado) y lote regenerado con `--rehacer-desde` [D-412 a D-414]; `data/mensajes/{n}.json` versión 3 con el bloque de pista [D-415]; **pista «Zona de búsqueda»** (círculo de 2.000 km con el centro a ≤ 1.200 km del origen de Glottolog, una por partida, a mitad de puntos, lupa en el PNG) [D-416 a D-418]; **barra de puntos hacia 5.000** con marcas, sellos de nivel y dorado en el pleno, que sustituye a la tira [D-419, D-420]; **porcentaje real de jugadores** con un Cloudflare Worker + D1 (`worker/`, `js/estadisticas.js`, `URL_ESTADISTICAS = null` hasta crear el servicio), CSP `connect-src` y privacidad condicionadas [D-421 a D-427]; margen de la ventana de 45 con 5 reales (+24 grupos) [D-428]; criterios 639–669 y tareas 261–276. Requisito P22 (21.17). Detalle en `docs/especificacion/21-mensaje-v2.md`.

Y en la tabla del índice, tras la fila de `20-portada-301.md`:

> | `docs/especificacion/21-mensaje-v2.md` | **[3.11] 21.** Mensaje interceptado v2 y porcentaje de jugadores: retirada de inventados y modo heredado (n.º 1–3), regeneración desde el n.º 4 (`--rehacer-desde`, versión 3), margen de la ventana de 45, pista (datos, no fugas, partida, estado, almacén, mapa, teclado, PNG), revisión, barra de puntos (estructura, animación, tamaños), servicio de estadísticas (Worker + D1, endpoints, valor, percentil, límite por IP, id, cuándo se envía, estructura, URL), CSP y privacidad, conflictos, criterios 639–669, tareas 261–276, riesgos R102–R109, guion de Cloudflare y cambios de `CLAUDE.md` (P22). **Manda sobre 17, 18, 18c, 18d, 19 y 20.6.3 en lo que toca a inventados, sello, tira, pista y formato del archivo, y sobre 0.1 (D-29) y la CSP en lo que toca al servicio de estadísticas.** |

**`docs/DECISIONES.md`**, al final:

> ### 2026-12-22 · Versión 3.11: Mensaje interceptado v2 (sin inventados, pista, barra) y porcentaje de jugadores (pedido del usuario; sube versión)
>
> - D-411 · **Especificación 3.11** (`docs/especificacion/21-mensaje-v2.md`). Sube versión: cambian reglas de `CLAUDE.md` (inventados, sello, pista, porcentaje), el formato de `data/mensajes` (v3), un almacén (campo `pista`) y la regla «ninguna petición a dominios externos» (D-29). Requisito **P22** (21.17).
> - D-412 · **Sin inventados ni sello** desde el Mensaje n.º 4: solo chincheta y «Confirmar origen»; se retiran `mensajes-inventar.mjs`, `--inventar` y las ramas de inventados de las herramientas, y toda mención en contenido, FAQ y créditos.
> - D-413 · **Modo heredado** decidido por la versión del archivo: los n.º 1–3 (versión 2) conservan sello y tecla F y no tienen pista (`data-dia="heredado"`). Sus textos quedan en `js/textos.js` solo para eso.
> - D-414 · **Regeneración** con `npm run mensajes -- --rehacer-desde=N` (`N > nHoy + 1`): los días retirados van a `privado/mensajes/retirados/`, sus fragmentos y frases quedan vetados para siempre y `--revisado` publica de forma atómica. Única excepción a «un archivo publicado nunca se reescribe»; el merge debe llegar antes de la fecha del n.º N.
> - D-415 · **`data/mensajes/{n}.json` versión 3** = versión 2 + `pistas` (5 bloques de 48 bytes, 64 caracteres, semilla `…|mensaje-pista`, JSON `{"v":1,"c":[lat,lon],"r":2000}`). Versión 2 solo para n ≤ 3; en v3, todas las fichas con `t: 0`.
> - D-416 · **Pista**: círculo de 2.000 km; centro = destino desde el origen (`ficha.c[0]`, Glottolog) con rumbo uniforme y distancia `1200·√u` km (uniforme en el disco), a 2 decimales; semilla privada de la propuesta. Elegibilidad con motivo nuevo `sin_origen`.
> - D-417 · **Pista en la partida**: una por partida (hoy, o cada caso anterior), solo con el mensaje presentado y antes de confirmar; se gasta al pedirla y se guarda (`pista`, campo opcional del almacén, sin cambiar de versión) antes de dibujarla; puntos `floor(base / 2)`; revelación «Con pista: 932 → 466»; lupa en el PNG; descifrado solo al pedirla y solo del mensaje actual.
> - D-418 · **Tecla de la pista**: H en inglés y P en español; F solo en días heredados.
> - D-419 · **Barra de puntos** bajo la cabecera: tramos por mensaje con su color (rayado con pista), marcas en 1.500/2.500/3.500/4.500 con etiquetas, animación de 900 ms *ease-out* cúbico con contador, sello de nivel de 2 s al cruzar una marca, dorado `#f2c12e` con destello en 5.000; con `prefers-reduced-motion`, estado final sin animación ni sello.
> - D-420 · **La tira de puntos se retira** (la sustituye la barra; su texto accesible pasa a `#mensaje-barra-lista`); el chip se parte en dos.
> - D-421 · **Servicio de estadísticas en Cloudflare Workers + D1** (no KV: 1.000 escrituras al día y sin atomicidad): `POST /v1/resultado` y `GET /v1/percentil`; tablas `envios` (huella, 2 días) e `histogramas` (una fila JSON por juego, fecha y modo, actualizada con una sentencia atómica).
> - D-422 · **Valor** entero con mayor = mejor: aciertos (Images por modo, Fact or Fake), caja `max + 1 − usados` si se abrió y 0 si no (por modo), puntos en Mensaje interceptado; rangos validados por juego y modo; pleno = 5 aciertos, caja en ≤ 2 intentos, 5.000 puntos.
> - D-423 · **Percentil**: `x = floor(100·peores/n)` con `n` incluido el jugador; con pleno, `y = max(1, round(100·plenos/n))`; con `n < 30`, «Aún hay pocos detectives hoy…»; sin respuesta en 4 s, nada.
> - D-424 · **Privacidad del servicio**: id aleatorio de 22 caracteres en `identifaiit.estadisticas.v1`; el servidor solo guarda `SHA-256(SAL|id|juego|fecha)` 2 días; sin IP (límite con el binding `ratelimits`, clave = hash de la IP), sin registros, sin cookies.
> - D-425 · **Solo se envían partidas de hoy terminadas en vivo** en `identifaiit.com` (fecha de Madrid con 15 min de gracia); nunca casos anteriores, previsualización, prueba, hosts locales, partidas cerradas por medianoche ni abandonadas; un envío por partida con reintento si no hubo respuesta.
> - D-426 · **`URL_ESTADISTICAS = null`** en `js/estadisticas.js` hasta que el usuario cree el servicio: con `null` el juego no hace nada y `paginas.mjs` no toca la CSP ni publica los bloques `solo-estadisticas`; con URL, su origen entra en `connect-src`.
> - D-427 · **Estructura**: `worker/` (`wrangler.toml`, `schema.sql`, `src/index.mjs`, `src/manejador.mjs`, que importa `js/estadisticas.js`), wrangler solo con `npx wrangler@4`, tests en `tests/estadisticas.test.mjs` y `tests/worker.test.mjs`; `SAL` como secreto.
> - D-428 · **Margen con 5 reales al día**: 249 grupos elegibles (informe del 2026-12-19) frente a 225 ocupados en la ventana de 45 → **+24**; F en el 84 % de los días, M cubierto con D. Simulación de 365 días × 8 semillas obligatoria antes de proponer; se para si hay algún «Sin idiomas».
>
> ### Decisiones pendientes nuevas (3.11)
>
> - DP-209 · Los n.º 1–3 se juegan en modo heredado (sello y F, sin pista). Alternativa: quitar el sello del código y dejar los n.º 1–3 fuera de los casos anteriores.
> - DP-210 · El lote rehecho cubre n.º 4–14. Alternativa: llegar más lejos (p. ej. 4–31) en la misma revisión.
> - DP-211 · Con pista, `floor(base / 2)`. Alternativa: `round(base / 2)`.
> - DP-212 · Tecla de la pista: H en inglés y P en español. Alternativa: una sola tecla para los dos idiomas.
> - DP-213 · La pista se gasta con un toque, sin confirmación. Alternativa: dos toques («¿Seguro? −50 %»).
> - DP-214 · La barra sustituye a la tira en todos los tamaños. Alternativa: mantener la tira en ordenador.
> - DP-215 · El texto compartido no marca la pista. Alternativa: «🔍» tras la fila de cuadros.
> - DP-216 · Id aleatorio por dispositivo, como pide el encargo. Alternativa recomendada: id por partida (sin identificador persistente; evita la duda de consentimiento de la LSSI 22.2).
> - DP-217 · El porcentaje se ve en el resultado y en ya jugado (de hoy). Alternativa: solo en el resultado.
> - DP-218 · Límites por IP: 20 envíos y 60 consultas por minuto. Alternativa: otros valores.
> - DP-219 · El Worker vive en `*.workers.dev`. Alternativa: `estadisticas.identifaiit.com` si el DNS está en Cloudflare.
> - DP-220 · Los histogramas (solo recuentos) se guardan indefinidamente. Alternativa: borrarlos a los 400 días.
> - DP-221 · Los idiomas sin coordenadas de Glottolog dejan de ser elegibles (`sin_origen`). Alternativa: origen en un punto interior del país mayor de su zona.
> - DP-222 · «Has superado al 0 %» se muestra tal cual. Alternativa: no mostrar la línea con x = 0.
> - DP-223 · Se rehace desde el n.º 4 solo si el merge a `main` llega antes del 2026-12-24 00:00 de Madrid; si no, desde el primer día posterior al merge previsto (los anteriores quedan heredados). Alternativa: hacer el merge urgente del lote y la interfaz antes de esa hora.
