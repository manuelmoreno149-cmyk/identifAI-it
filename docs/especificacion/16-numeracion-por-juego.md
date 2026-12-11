# identifAI-it: especificación técnica, versión 3.5 · 16. Numeración por juego, portada sin expedientes y archivo dentro de cada juego

Parte de la especificación **3.5** (índice en `docs/ESPECIFICACION.md`) [D-306]. Encargo del usuario del 2026-12-11 (rama `feature/caja-fuerte`, publicar en `main` **antes de las 00:00 del 2026-12-12, hora de Madrid**):

1. **Numeración por juego**: Imágenes y ¿Dato o Bulo? siguen con su número común (Caso n.º 1 = 2026-11-01). La caja fuerte tiene el suyo: **Caja n.º 1 = 2026-12-12**; no existen cajas anteriores. Tabla de lanzamientos por reto, preparada para el futuro Mensaje interceptado [D-307, D-308].
2. **Portada**: sin la franja "CASO DEL DÍA", sin el botón general de casos anteriores y sin "EXPEDIENTE · 0N/04"; cada tarjeta lleva encima del nombre solo su número [D-309, D-310].
3. **Archivo dentro de cada juego**: desplegable "Caso n.º X ▾" / "Caja n.º N ▾" en las instrucciones y botón "Jugar un caso anterior" en resultado y ya jugado; `?reto=R&caso=N` [D-311].
4. **Archivo público**: apartados por juego; la caja tiene una sola página (`/en/archive/safe/`, `/es/archivo/caja/`) y sale de las páginas de cada día [D-314].

**Sube versión (3.4 → 3.5)** [D-306]: cambian reglas que fija `CLAUDE.md` (numeración, portada, casos anteriores, archivo, compartir). Requisito previo **P15** (16.13): el coordinador aplica en `CLAUDE.md` el texto de 16.13 antes de delegar.

**Manda sobre** (donde difieran):
- **15** (caja): 15.1 ("hay caja para todos los días desde el Caso #1", "integrado en Elegir casos anteriores", "tema"), 15.2.1 (versión, `n`, conjunto), 15.2.3 (carga en archivo), 15.2.4 (`diasConCaso`, `--regenerar`), 15.4.3 (`CARGADO`, `ELEGIR_CASO`, `VOLVER_PORTADA` en archivo), 15.5.1 (`cajaDeNumero` con el lanzamiento de la caja), 15.5.4 (cabecera y pestaña del PNG), 15.7.1 (expedientes y `#portada-dia-boton`), 15.7.4 (número en resultado), 15.7.5 (la caja sale de la lista común), 15.8.3 (plantillas), 15.9 (claves de 16.8), 15.10 (archivo), criterios 446, 449, 452, 453, 454, 455, 465, 469, 477.
- **14**: 14.1.1, 14.1.2 y 14.1.3 (franja y botón: **se retiran**), 14.1.4 (claves retiradas), 14.3.5 (pestañas del PNG sin "EXP./FILE 0N").
- **12**: 12.3 (número pedido por serie, lista filtrada), 12.4 (`ELEGIR_CASO` fuera de la portada; `VOLVER_PORTADA` en archivo vuelve a hoy), 12.5.1 (ya no existe), 12.5.2 (quién abre `dialog#casos`, filas de un solo reto), 12.5.3 (R22 anclada al botón que abre), 12.5.4 (la portada ya no tiene modo archivo), 12.6.1 (`casoPedido`, `urlConCaso`, `listaDeCasos`), 12.6.4 (`urlDeCaso`), 12.9 (dirección e historial).
- **10**: 10.8.4 (página de un día sin caja), 10.8.5 (índice con apartados), 10.7.4 y 10.7.5 (sitemap y `noindex` de la página de la caja).

**Sin cambios**: reglas de partida de los tres retos, modos, ofuscación de Images y Fact or Fake, `data/calendario.json` v5, `data/facts/` v2, claves y forma de `identifaiit.v3`, `identifaiit.archivo.v1`, `identifaiit.caja.v1` e `identifaiit.caja.archivo.v1`, semillas de la caja (`${clave}|${n}|caja4`/`caja5`), vectores de D-303, hora de Madrid, anuncios, CSP.

---

## 16.1 Numeración por reto [D-307]

### 16.1.1 Tabla y series (`js/diario.js`, agente-de-campo)

```js
export const LANZAMIENTOS = Object.freeze({
  imagenes: '2026-11-01',
  afirmaciones: '2026-11-01',
  caja: '2026-12-12'
  // mensaje: 'AAAA-MM-DD'  ← cuando exista; con su propia serie
});
export const SERIES = Object.freeze({ imagenes: 'casos', afirmaciones: 'casos', caja: 'caja' });
```

- **Serie** = grupo de retos que comparten número: `casos` (Images y Fact or Fake) y `caja`. El futuro Mensaje interceptado tendrá su entrada en las dos tablas y su propio n.º 1; nada más del código depende de cuántas series haya.
- `data/calendario.json.lanzamiento` sigue siendo la fuente para Images y Fact or Fake (`CLAUDE.md`); `validar` exige `calendario.lanzamiento === LANZAMIENTOS.imagenes === LANZAMIENTOS.afirmaciones` (16.9.3). Main.js puede seguir usando `cal.lanzamiento` en la serie `casos`.

| Exportación (pura, nunca lanza) | Retorno |
|---|---|
| `serieDeReto(reto)` | `'casos' \| 'caja' \| null` |
| `lanzamientoDeReto(reto)` | `LANZAMIENTOS[reto] ?? null` |
| `numeroDeReto(reto, fechaISO)` | `numeroDelDia(fechaISO, lanzamientoDeReto(reto))` → `n ≥ 1` o `null` (antes del lanzamiento o fecha no válida) |
| `fechaDeReto(reto, n)` | `fechaDelDia(lanzamientoDeReto(reto), n)` o `null` |
| `mesDeReto(reto, n)` | `mesDeNumero(lanzamientoDeReto(reto), n)` o `null` |

Ejemplos (tests): `numeroDeReto('caja', '2026-12-11')` → `null`; `('caja', '2026-12-12')` → `1`; `('caja', '2026-12-19')` → `8`; `('imagenes', '2026-12-12')` → `42`; `fechaDeReto('caja', 1)` → `'2026-12-12'`; `mesDeReto('caja', 20)` → `'2026-12'`; `mesDeReto('caja', 21)` → `'2027-01'`; `serieDeReto('mensaje')` → `null`.

### 16.1.2 Reglas

- `nHoy` pasa a ser **por serie**: `nHoyCasos = numeroDelDia(hoy(), cal.lanzamiento)` (como ahora) y `nHoyCaja = numeroDeReto('caja', hoy())`.
- **Hoy, 2026-12-11**: `nHoyCaja = null` → la caja no tiene caso (16.4.3). A partir de las 00:00 del 12-12 (Madrid), Caja n.º 1.
- La caja **no usa el tema**: `retos.caja.caso.tema = null` siempre (la tarjeta, la partida, la lista y el PNG de la caja no lo muestran).
- La **racha** de la caja empieza el 2026-12-12 por construcción: no hay partidas anteriores válidas (16.6).
- La previsualización local `?fecha=` vale para las dos series (la fecha manda). El modo prueba (cerrado) no gana nada nuevo: si se reabriera, la caja usaría `numeroDeReto('caja', fechaDelDía elegido)`.

---

## 16.2 Datos: `data/caja/AAAA-MM.json` **versión 3** [D-308]

### 16.2.1 Formato

Igual que la v2 (15.2.1) salvo **`version: 3`** y el significado de `n`: **número de caja** (Caja n.º `n`, fecha `fechaDeReto('caja', n)`), y el reparto por meses es `mesDeReto('caja', n)`.

```json
{
  "version": 3,
  "mes": "2026-12",
  "dias": [
    { "n": 1, "clave": "q7Zr0xKc", "bloque4": "(88 caracteres base64)", "bloque5": "(88 caracteres base64)" },
    { "n": 2, "clave": "Lw2+9aPf", "bloque4": "(88 caracteres base64)", "bloque5": "(88 caracteres base64)" }
  ]
}
```

- Hoy: un solo archivo, `data/caja/2026-12.json`, con **n = 1..8** (2026-12-12 a 2026-12-19). **`data/caja/2026-11.json` se borra.** Ninguna caja con fecha anterior al 2026-12-12.
- Semillas **sin cambios** de fórmula: `${clave}|${n}|caja4` y `${clave}|${n}|caja5`, con `n` = número de caja. `ofuscarCodigo`/`desofuscarCodigo` no cambian (los vectores de D-303 siguen valiendo).
- **Conjunto** (sustituye al de 15.2.1): los `n` de `data/caja/` son exactamente `cajasConDia` = { `numeroDeReto('caja', f)` para cada fecha `f` de un día de `calendario` ∪ `facts` con `f ≥ LANZAMIENTOS.caja` }. Deben ser consecutivos desde 1.
- `VERSION_DATOS_CAJA = 3`; `validarCaja` rechaza la v1 y la **v2** (era la numeración común). `cajaVacia(mes)` → `{version: 3, mes, dias: []}`.
- `cajaDeNumero(datos, lanzamiento, n)` no cambia de firma: main.js le pasa **`LANZAMIENTOS.caja`**. Devuelve `{n, fecha, clave, bloque4, bloque5}` (sin tema).

### 16.2.2 Qué se hace con los códigos actuales

Se **descartan todos** (ninguno se ha publicado en `main`; los de la rama tenían la numeración común). `npm run caja -- --regenerar` borra **todos** los `data/caja/*.json` y escribe de cero la v3 con códigos nuevos (`crypto`) para las cajas 1..8. Nada publicado cambia: las páginas `case-N`/`caso-N` de `main` nunca tuvieron códigos.

### 16.2.3 `herramientas/caja.mjs` (archivero)

| Exportación | Cambio |
|---|---|
| `cajasConDia({calendario, mesesFacts})` | **Sustituye a `diasConCaso`**: `n` de caja ordenados según 16.2.1. Usa `LANZAMIENTOS` de `js/diario.js`. |
| `completarCajas({calendario, mesesFacts, mesesCaja, azar, bytes, relleno, regenerar = false})` | Meses con `mesDeReto('caja', n)`. Conserva byte a byte las cajas **v3** existentes; nunca regenera una v3. Con un archivo v1 o **v2** y sin `regenerar`: lanza "data/caja/AAAA-MM.json es de la versión N (numeración común): ejecuta npm run caja -- --regenerar (solo antes de publicar la caja)". Con `regenerar: true`: solo si **no hay ningún** archivo v3 (si lo hay: "Hay códigos v3: no se regeneran (D-266)"); genera todas las cajas de nuevo. Devuelve `{meses, nuevos, regenerados, obsoletos}` (`obsoletos`: meses con archivo que ya no deben existir, p. ej. `['2026-11']`). Lanza si una caja v3 existente no está en `cajasConDia`. |
| `escribirCajas(meses, raiz, obsoletos = [])` | Escribe los meses y **borra** `data/caja/{mes}.json` de cada obsoleto. |
| `ejecutar(argv)` | Mensajes: "Cajas: N cajas nuevas (n.º a–b); M ya existían." / "Cajas: regeneradas N cajas (n.º a–b) en la versión 3; borrados: data/caja/2026-11.json." **Nunca imprime códigos ni bloques.** |
| `diasSinCaja` → **`cajasQueFaltan(raiz)`** | `n` de caja de `cajasConDia` sin caja. Los importadores siguen avisando "Ejecuta npm run caja." si hay alguna. |

Cada lote nuevo: `npm run importar`/`afirmaciones` → `npm run caja` (añade las cajas de las fechas nuevas ≥ 2026-12-12) → `npm run validar` → `npm run paginas`.

---

## 16.3 Estado, eventos, dirección y carga (agente-de-campo) [D-311]

### 16.3.1 Pedido y dirección (`js/diario.js`; sustituyen a `casoPedido` y `urlConCaso`, que se retiran)

| Exportación (pura, nunca lanza) | Descripción |
|---|---|
| `leerPedido(search)` | → `{reto, n} \| null`. `caso` canónico (`/^[1-9]\d{0,5}$/`); `reto` ∈ `imagenes`, `afirmaciones`, `caja`; **sin `reto`** → `'imagenes'` (compatibilidad con los enlaces `?caso=N` ya compartidos); `reto` no válido o sin `caso` válido → `null`. No conoce `nHoy`. |
| `pedidoValido(pedido, nHoySerie)` | `true` si `pedido` no es `null`, `Number.isInteger(nHoySerie)` y `1 ≤ pedido.n < nHoySerie`. |
| `urlConPedido(href, pedido)` | Quita `reto` y `caso`; con pedido, añade **al final** `reto=R&caso=N` (en ese orden). Conserva lo demás y el hash. `null` si `href` no es una URL. |
| `listaDeCasos({calendario, afirmaciones, nHoy})` | Como ahora **sin el campo `caja`** (la serie `casos`). |
| **`listaDeCajas({caja, nHoy})`** | Filas de `nHoy` a 1: `{n, fecha: fechaDeReto('caja', n), hoy, caja: true \| false \| null}` (`null` si `mesDeReto('caja', n)` no es `caja.mes`). `[]` si `nHoy` no es entero ≥ 1. No descifra nada. |

URL: `?reto=caja&caso=3`, `?reto=afirmaciones&caso=12`, `?reto=imagenes&caso=12`; `?caso=12` sigue abriendo Images del caso 12 (o Fact or Fake si ese día no tiene Images). Pedido no válido, hoy o futuro → hoy y se quitan `reto` y `caso` de la dirección (`replaceState`). `history.state` = `{reto, caso}` (o `{reto: null, caso: null}` en hoy).

### 16.3.2 Modo archivo = un reto y un caso

- En modo archivo solo se carga **la serie pedida** (12.2.2 cambia):
  - `casos` n: calendario y `data/facts/{mesDeNumero(cal.lanzamiento, n)}.json`; `retos.caja.caso = null`.
  - `caja` n: calendario (lo necesita la carga, pero no se usa su caso) y `data/caja/{mesDeReto('caja', n)}.json`; `retos.imagenes.caso = retos.afirmaciones.caso = null`.
- El modo archivo **nunca muestra la portada**: se entra directamente en el reto (instrucciones, ya jugado o caja reanudada) y "Volver" lleva a la **portada de hoy**.
- Hoy: como ahora, los tres en paralelo (`data/calendario.json`, `data/facts/{mes}`, `data/caja/{mes}`, `mes = mesDeFecha(hoy())`); `retos.caja.caso = cajaDeNumero(mesCaja, LANZAMIENTOS.caja, nHoyCaja)` (o `null`).
- Del caso pedido solo se descifra lo de ese reto y caso, y solo con `pedidoValido` (como 12.3 y 15.11).

### 16.3.3 Eventos (`js/juego.js`; filas nuevas o cambiadas)

| Estado | Evento | Condición | Siguiente / efecto |
|---|---|---|---|
| `iniciando` | `CARGADO {retos, reto, archivo, abrir}` | `abrir` es un reto válido con `retos[abrir].caso` | El mismo resultado que `ABRIR_RETO {reto: abrir}` desde la portada (instrucciones, ya-jugado o `caja` reanudada), con `archivo`. |
| `iniciando` | `CARGADO` | si no | Como hasta ahora (portada o `sin-casos`). main.js nunca despacha `archivo: true` sin `abrir` válido. |
| `portada`, `instrucciones`, `resultado`, `ya-jugado` | `ELEGIR_CASO {reto, n}` | `retoValido(reto)` y `n` `null` o entero ≥ 1 | `iniciando` (reinicio de `MEDIANOCHE`), `reto = evento.reto`, `caja: null`, `bloque: null`. En `portada` solo lo usa Atrás/Adelante. |
| cualquier otra | `ELEGIR_CASO` | | el mismo objeto. |
| `instrucciones`, `resultado`, `ya-jugado`, `caja` | `VOLVER_PORTADA` | `archivo === true` (en `caja`, con las mismas condiciones de 15.4.3) | **`iniciando`**, `archivo: false`, `caja: null`, `bloque: null`. main.js carga hoy sin `abrir` y deja la dirección sin `reto`/`caso` (`pushState`). La partida de caja sin terminar sigue `en_curso` en `identifaiit.caja.archivo.v1`. |
| `instrucciones`, `ya-jugado` (archivo) | `MEDIANOCHE` | | Igual que ahora; main.js conserva el pedido y vuelve a abrir el mismo reto (`abrir = estado.reto`). |

- `transicion` sigue sin conocer `nHoy`. `ABRIR_RETO` con `retos[reto].caso === null` → el mismo objeto (también la caja antes de su n.º 1).
- `copiarCaso` con caja: `tema: null`.

### 16.3.4 main.js

- Variables: `pedido` (`{reto, n} \| null`, sustituye a `nPedido`), `abrir` (reto que se abre tras cargar), `nHoyCasos`, `nHoyCaja`, `mesCargado`, `cajaMesCargado`.
- Arranque: `pedido = leerPedido(location.search)`; tras cargar el calendario, si `!pedidoValido(pedido, pedido.reto === 'caja' ? nHoyCaja : nHoyCasos)` → `pedido = null`. Con `pedido` de la serie `casos`: `abrir = pedido.reto` si ese reto tiene caso; si no, el otro de la serie; si ninguno tiene → hoy.
- Elegir en la lista: fila de hoy → `ELEGIR_CASO {reto, n: null}` con `abrir = reto` (si ya es lo cargado, solo cierra); fila anterior → `ELEGIR_CASO {reto, n}` con `abrir = reto`; historial `pushState` (desde hoy) o `replaceState` (desde un caso anterior). Atrás/Adelante: el estado `{reto, caso}` manda (12.9 con el par en lugar de `n`).
- Lista: con `serieDeReto(estado.reto) === 'casos'`, `listaDeCasos(…)` y **solo** la columna de `estado.reto`; con `caja`, `listaDeCajas({caja: cajaMesCargado, nHoy: nHoyCaja})`.

---

## 16.4 Portada (perito-visual: plantilla y CSS; agente-de-campo: lo que pinta main.js) [D-309, D-310]

### 16.4.1 Se retira

`div#portada-dia` entero (`h2#portada-etiqueta`, `#portada-etiqueta-tipo`, `#portada-caso`, `#portada-tema`, `#portada-dia-boton`, `.portada-dia-flecha`, `#portada-archivo`, `#portada-archivo-texto`, `.boton-hoy`, `data-accion="volver-hoy"`) y los cuatro `span.reto-expediente`. `dialog#casos` **se queda** (16.5.3) pero ya no lo abre la portada. `#app[data-archivo]` se queda (solo estilo; la portada siempre tiene `no`).

### 16.4.2 Tarjetas

En las tarjetas `imagenes`, `afirmaciones` y `caja`, **en el lugar del `span.reto-expediente`** (encima de `.reto-nombre`):

```html
<span class="reto-numero" id="reto-imagenes-numero"></span>
<span class="reto-numero" id="reto-afirmaciones-numero"></span>
<span class="reto-numero" id="reto-caja-numero"></span>
```

- `aria-describedby` de cada tarjeta pasa a `"reto-{r}-numero reto-{r}-desc reto-{r}-estado"`.
- La tarjeta de la caja gana, como la 04, `<span class="reto-sello-proximo" aria-hidden="true" data-texto="portada.proximamente">` (visible solo con `.reto[data-proxima="si"]`).
- La tarjeta 04 (`mensaje`) **no** tiene `.reto-numero`; el CSS reserva el mismo alto para que los nombres queden alineados en la fila.
- Estilo de `.reto-numero`: pequeño, una línea, color secundario con contraste AA, el mismo hueco que ocupaba el expediente (mayúsculas por CSS opcionales; el texto lleva "n.º"/"No." tal cual). Con el tema largo, elipsis en una línea (el tema completo está en las instrucciones).
- **R8 (3.5)**: sin scroll en 360x640, 390x844, 640x360, 1280x720 y 1920x1080 (y 768x1024), en los dos idiomas, con la caja activa y con la caja "próximamente". Quitar la franja libera alto; el perito puede devolverlo a la ilustración.

Lo que pinta main.js en cada render de `portada` y en `CAMBIAR_IDIOMA`:

| Elemento | Contenido |
|---|---|
| `#reto-imagenes-numero`, `#reto-afirmaciones-numero` | `rellenar(portada.tarjeta_caso, {n, tema: tema[idioma]})` con el caso de hoy de ese reto; vacío si no tiene caso. |
| `#reto-caja-numero` | `rellenar(portada.tarjeta_caja, {n: nHoyCaja})`; antes del lanzamiento, `rellenar(portada.tarjeta_caja_proxima, {fecha: formatearFecha(LANZAMIENTOS.caja, idioma)})` ("Caja n.º 1 · 12 dic 2026"). |

### 16.4.3 La caja antes de su n.º 1 [D-310]

- Condición: `hoy() < LANZAMIENTOS.caja` (comparación de cadenas ISO; con `?fecha=` también).
- La tarjeta de la caja: `disabled` (nativo, como la 04), `data-proxima="si"`, sello "PRÓXIMAMENTE"/"COMING SOON", `#reto-caja-estado` = `portada.proximamente`, número `portada.tarjeta_caja_proxima`. En cualquier otro caso `data-proxima="no"` y sin `disabled`.
- `retos.caja.caso = null`: `ABRIR_RETO caja` no hace nada; `?reto=caja&caso=N` no es válido; no hay lista de cajas. `sin-casos` sigue siendo "ninguno de los tres retos tiene caso".
- **Cruzar la medianoche con la página abierta**: el vigía de 11.4 ya despacha `MEDIANOCHE` en `portada`, `instrucciones`, `ya-jugado` y `sin-casos` → recarga → la tarjeta se activa con "Caja n.º 1". En `resultado` sale "nuevo caso" como ahora. Nada más que hacer.
- Si `data/caja/2026-12.json` no tuviera la caja 1 a esa hora, la tarjeta sale como ahora sin caso (`portada.estado_sin_caso`), sin `data-proxima`.

---

## 16.5 Instrucciones, resultado, ya jugado y lista [D-311]

### 16.5.1 Instrucciones: desplegable arriba a la derecha (perito-visual)

En `#pantalla-instrucciones`, dentro de `.carpeta-caja`, en la línea de `p.carpeta-pestana` y alineado a la derecha:

```html
<button type="button" id="instrucciones-casos-boton" class="boton-casos" data-accion="abrir-casos"
        aria-haspopup="dialog" aria-expanded="false" aria-controls="casos">
  <span class="boton-texto" id="instrucciones-casos-texto"></span>
  <span class="boton-casos-flecha" aria-hidden="true"></span>
</button>
```

- Aspecto: el del antiguo `#portada-dia-boton` (secundario, borde fino ámbar, ≥ 44 px de alto, letra ≥ 14 px, foco visible); `.boton-casos-flecha` = ▾ dibujada con CSS, gira 180° con `aria-expanded="true"`.
- main.js: `#instrucciones-casos-texto` = `rellenar(casos.boton_caso, {n})` (Images y Fact or Fake) o `rellenar(caja.caso, {n})` (caja), con el `n` del caso cargado (hoy o anterior). `aria-label` = `rellenar(casos.boton_aria, {numero: ese texto})`. Visible siempre que el reto tenga caso.
- **R19 (3.5)**: las instrucciones de los tres retos siguen sin scroll en los cinco tamaños y los dos idiomas con el botón. Si no cabe en la línea de la pestaña, baja a una línea propia alineado a la derecha (nunca encima del briefing).

### 16.5.2 Resultado y ya jugado: "Jugar un caso anterior"

```html
<button type="button" id="resultado-casos-boton" class="boton" data-accion="abrir-casos"
        aria-haspopup="dialog" aria-expanded="false" aria-controls="casos">
  <span class="boton-texto" data-texto="casos.jugar_anterior">[[casos.jugar_anterior]]</span>
</button>
<!-- igual en ya-jugado con id="ya-jugado-casos-boton" -->
```

- En `resultado`: en la fila de acciones, junto a "Compartir resultado" (secundario; Compartir sigue siendo el primario). En `ya-jugado`: junto a "Volver".
- main.js le pone `hidden` si la serie del reto no tiene ningún caso anterior (`nHoySerie < 2`, p. ej. el 12-12 en la caja) y con el aviso de otra pestaña.
- R-sin-scroll de resultado y ya jugado se vuelve a comprobar en los cinco tamaños (caja con 12 filas incluida).

### 16.5.3 `dialog#casos` filtrado

- Mismo `dialog#casos` de 12.5.2, sin cambios de marcado salvo: `#casos-titulo` **sin `data-texto`** (main.js pone `casos.titulo` en la serie `casos` o `casos.titulo_caja` en la caja) y `dialog#casos[data-reto]` = `imagenes|afirmaciones|caja` (solo estilo).
- Filas: una sola `span.caso-fila-estado` (`data-reto-fila` = el reto abierto). Serie `casos`: `.caso-fila-numero` = `portada.etiqueta_caso`, tema como ahora, estado de ese reto con `estadoEnLista`. Caja: `.caso-fila-numero` = `rellenar(caja.caso, {n})`, `.caso-fila-tema` vacío y `hidden`, estado con `estadoEnListaCaja` (textos de 15.7.5). `aria-current` en la fila del caso cargado.
- `#casos-vacia`: `casos.vacia` o `casos.vacia_caja`, visible con una sola fila.
- **R22 (3.5)**: la lista pequeña se ancla al **botón que la abrió** (borde derecho, debajo; 14.1.3) si cabe debajo (`rect.bottom + 4 + 240 ≤ innerHeight`); si no (botones de resultado y ya jugado en pantallas bajas), hoja inferior. Al cerrar, el foco vuelve a ese botón.

### 16.5.4 Membretes y número de la caja

- `#instrucciones-membrete` de la caja: `instrucciones.membrete_caja` / `membrete_archivo_caja` (nuevos valores, 16.8).
- `#caja-titulo-caso`, el número en `#resultado-reto` y `#ya-jugado-reto` de la caja: `caja.caso` o `caja.caso_archivo` (antes `casos.etiqueta_archivo`). "LA CAJA FUERTE · Caja n.º 3".

---

## 16.6 Almacenamiento [D-312]

- Claves, versiones y forma **sin cambios** (`identifaiit.caja.v1`, `identifaiit.caja.archivo.v1`; nunca publicadas, sin migración). Partidas por **fecha ISO** como ahora; el campo `n` guarda el **número de caja**.
- Nuevo en `almacen.js`: al leer/normalizar los dos almacenes de la caja se **descartan las partidas con fecha < `LANZAMIENTOS.caja`** (restos de pruebas de la rama). Así la racha empieza el 12-12 aunque un navegador de pruebas tenga datos viejos. Aun así, el usuario borra `identifaiit.caja.*` en sus navegadores antes de probar (R69).
- Casos anteriores de la caja: sin racha, en `identifaiit.caja.archivo.v1`, solo `n < nHoyCaja`.

---

## 16.7 Compartir [D-313]

- `urlDeCaso(base, n, reto)` (`js/compartir.js`): `` `${base}?reto=${reto}&caso=${n}` `` con `retoValido(reto)` y `n` entero ≥ 1; si no, `base`. Se usa en los tres retos desde un caso anterior (texto del PNG y reserva de texto).
- PNG: la **pestaña** ya no lleva "EXP./FILE 0N" (cambian los valores de `tarjeta.pestana_*`, no el código). La **cabecera** de la caja usa `tarjeta.caja` / `tarjeta.caja_archivo` ("CAJA N.º 3 · 12 DIC 2026") en lugar de `tarjeta.caso`/`caso_archivo` (`datosTarjetaCaja`).
- Reserva de texto de la caja: plantillas nuevas (16.8). Images y Fact or Fake: solo cambia la URL de archivo.
- `nombrePng({reto: 'caja', n})` → `identifaiit-caja-{n}.png` con el número de caja.

---

## 16.8 Textos (cronista: `js/textos.js`, `herramientas/contenido/`) [D-316]

"exacto" = del usuario; "propuesta" = el usuario la revisa (DP-155).

| Clave | `en` | `es` | Estado |
|---|---|---|---|
| `portada.tarjeta_caso` (nueva) | Case No. {n} · {tema} | Caso n.º {n} · {tema} | `es` exacto |
| `portada.tarjeta_caja` (nueva) | Safe No. {n} | Caja n.º {n} | exacto |
| `portada.tarjeta_caja_proxima` (nueva) | Safe No. 1 · {fecha} | Caja n.º 1 · {fecha} | propuesta |
| `casos.boton_caso` (nueva) | Case No. {n} | Caso n.º {n} | `es` exacto |
| `casos.boton_aria` (nueva) | {numero}: choose another case | {numero}: elegir otro caso | propuesta |
| `casos.jugar_anterior` (nueva) | Play a past case | Jugar un caso anterior | `es` exacto |
| `casos.titulo_caja` (nueva) | Past safes | Cajas anteriores | propuesta |
| `casos.vacia_caja` (nueva) | No earlier safes yet. | Aún no hay cajas anteriores. | propuesta |
| `caja.caso` (valor) | Safe No. {n} | Caja n.º {n} | exacto |
| `caja.caso_archivo` (valor) | Safe No. {n} (archive) | Caja n.º {n} (archivo) | propuesta |
| `instrucciones.membrete_caja` (valor) | Briefing · Safe No. {n} | Informe · Caja n.º {n} | propuesta |
| `instrucciones.membrete_archivo_caja` (valor) | Archive · Safe No. {n} | Archivo · Caja n.º {n} | propuesta |
| `instrucciones.pestana_imagenes` / `_afirmaciones` / `_caja` (valor) | Images / Fact or Fake / The Safe | Imágenes / ¿Dato o Bulo? / La caja fuerte | sin "Expediente 0N" |
| `tarjeta.pestana_imagenes` (valor) | IMAGES · {modo} MODE | IMÁGENES · MODO {modo} | `es` exacto |
| `tarjeta.pestana_afirmaciones` (valor) | FACT OR FAKE | ¿DATO O BULO? | `es` exacto |
| `tarjeta.pestana_caja` (valor) | THE SAFE · {modo} MODE | LA CAJA FUERTE · MODO {modo} | `es` exacto |
| `tarjeta.caja` / `tarjeta.caja_archivo` (nuevas) | SAFE No. {n} · {fecha} / SAFE No. {n} (ARCHIVE) · {fecha} | CAJA N.º {n} · {fecha} / CAJA N.º {n} (ARCHIVO) · {fecha} | propuesta |
| `compartir.plantilla_caja` (valor) | `identifAI-it Safe No. {caso}\nMode: {modo}\n{estado} {usados}/{max}\n{filas}\nStreak: {racha}\n{url}` | `identifAI-it Caja n.º {caso}\nModo: {modo}\n{estado} {usados}/{max}\n{filas}\nRacha: {racha}\n{url}` | DP-151 |
| `compartir.plantilla_caja_archivo` (valor) | `identifAI-it Safe No. {caso} (archive)\nMode: {modo}\n{estado} {usados}/{max}\n{filas}\n{url}` | `identifAI-it Caja n.º {caso} (archivo)\nModo: {modo}\n{estado} {usados}/{max}\n{filas}\n{url}` | DP-151 |
| `archivo.intro_1` (valor) | vuelve a **dos** retos (sin la caja) | igual | |
| `seo.descripcion_dia` (valor) | The 5 images and the 5 claims of case #{n} ({tema}), with their answers and truths. | Las 5 imágenes y las 5 afirmaciones del caso n.º {n} ({tema}), con sus respuestas y verdades. | propuesta; ≤ 160 |
| `archivo.apartado_casos` (nueva) | Images and Fact or Fake | Imágenes y ¿Dato o Bulo? | propuesta |
| `archivo.caja_indice` (nueva) | Every finished safe and its two codes are listed on one page. | Todas las cajas terminadas y sus dos códigos están en una sola página. | propuesta |
| `archivo.caja_enlace` (nueva) | See the safe archive | Ver el archivo de la caja fuerte | propuesta |
| `archivo.caja_h1` (nueva) | The Safe: past codes | La caja fuerte: códigos anteriores | propuesta |
| `archivo.caja_intro` (nueva) | Un párrafo (≤ 400 car.) que explica el juego: código de cifras distintas, pistas ● ◐ ○, modos 12/8/6 intentos, código propio de Extremo, una caja al día desde el 12-12-2026, se archiva pasada la medianoche (hora de España). | ídem | propuesta |
| `archivo.caja_vacia` (nueva) | No safe has closed yet. Each safe is archived after midnight (Spanish time) on the day it's played. | Todavía no hay ninguna caja terminada. Cada caja se archiva pasada la medianoche (hora de España) del día en que se juega. | propuesta |
| `archivo.caja_tabla` (nueva) | Finished safes | Cajas terminadas | propuesta |
| `archivo.caja_col_n` / `_fecha` / `_4` / `_5` (nuevas) | Safe / Date / Easy and Normal (4 digits) / Extreme (5 digits) | Caja / Fecha / Fácil y Normal (4 cifras) / Extremo (5 cifras) | propuesta |
| `archivo.caja_fila` (nueva) | No. {n} | n.º {n} | propuesta |
| `archivo.caja_jugar` (nueva) | Play today's safe | Jugar a la caja de hoy | propuesta |
| `archivo.caja_volver` (nueva) | Back to the case archive | Volver al archivo de casos | propuesta |
| `seo.titulo_archivo_caja` (nueva) | The Safe archive: past codes | La caja fuerte: archivo de códigos | propuesta; ≤ 60 |
| `seo.descripcion_archivo_caja` (nueva) | Every finished safe of identifAI-it with its date and its two codes: 4 digits for Easy and Normal, 5 for Extreme. | Todas las cajas terminadas de identifAI-it con su fecha y sus dos códigos: 4 cifras para Fácil y Normal, 5 para Extremo. | propuesta; ≤ 160 |
| `RUTAS.{en,es}.archivo_caja` (nueva, `js/textos.js`) | `archive/safe/` | `archivo/caja/` | exacto |

- **Se retiran** (en la tarea de limpieza 198, **después** de que plantilla, main.js y paginas.mjs dejen de usarlas): `portada.expediente_*` y `portada.expediente_corto_*` (8), `portada.caso_hoy`, `portada.caso_archivo`, `portada.numero_caso`, `casos.elegir`, `casos.elegir_corto`, `casos.volver_hoy`, `casos.aviso`, `archivo.codigo_caja_4`, `archivo.codigo_caja_5`, `archivo.resumen_caja`. Antes de borrar, `grep` en `js/`, `herramientas/` y `tests/`.
- `portada.etiqueta_caso`, `casos.titulo`, `casos.estado_*`, `casos.etiqueta_archivo` siguen.
- **Contenido** (`herramientas/contenido/{en,es}/`): `como_jugar.html` y `preguntas.html`: los casos anteriores se eligen **dentro de cada juego** (desplegable de las instrucciones, botón del resultado); Imágenes y ¿Dato o Bulo? comparten número; la caja tiene el suyo desde el 12-12-2026 (Caja n.º 1) y no hay cajas anteriores; enlaces `?reto=…&caso=…`. Quitar toda mención a "Elegir casos anteriores" en la portada y a los códigos de la caja en las páginas de cada día. `archivo.html`: el archivo tiene un apartado por juego y la caja una página propia. Actualizar `modificado`.

---

## 16.9 Archivo público (archivero: `paginas.mjs`, `validar.mjs`, `herramientas/plantillas/archivo-*.html`; perito-visual: `css/paginas.css`) [D-314, D-315]

### 16.9.1 Páginas de cada día (`case-N`/`caso-N`)

Sin sección de la caja, sin `archivo.resumen_caja`, sin ningún `.archivo-codigo`. `diasArchivables` vuelve a ser calendario ∪ facts. `datosDelDia` sin `caja`. Las páginas 39 y 40 de la rama se regeneran sin códigos.

### 16.9.2 Página de la caja: `en/archive/safe/index.html`, `es/archivo/caja/index.html` (`RUTAS.archivo_caja`, profundidad 3)

Siempre se genera (así el enlace del índice nunca da 404). Plantilla nueva `herramientas/plantillas/archivo-caja.html` (o `archivo-indice.html` con otro cuerpo; lo decide el archivero). `data-pagina="archivo"`, hreflang recíproco en ↔ es, canonical propio, menú y pie de las páginas de contenido.

```html
<h1>{archivo.caja_h1}</h1>
<p class="archivo-caja-intro">{archivo.caja_intro}</p>
<!-- sin cajas terminadas: <p class="archivo-vacio">{archivo.caja_vacia}</p> y sin tabla -->
<table class="archivo-cajas">
  <caption>{archivo.caja_tabla}</caption>
  <thead><tr><th scope="col">{caja_col_n}</th><th scope="col">{caja_col_fecha}</th><th scope="col">{caja_col_4}</th><th scope="col">{caja_col_5}</th></tr></thead>
  <tbody>
    <tr data-caja="1"><th scope="row">{archivo.caja_fila n=1}</th><td><time datetime="2026-12-12">12 dic 2026</time></td><td class="archivo-codigo" data-longitud="4">0123</td><td class="archivo-codigo" data-longitud="5">01234</td></tr>
  </tbody>
</table>
<p><a href="(juego)">{archivo.caja_jugar}</a> · <a href="(índice del archivo)">{archivo.caja_volver}</a></p>
```

- Filas: cajas con `fechaDeReto('caja', n) ≤ ultimoDiaArchivable(ahora)` (es decir, `n < nHoyCaja`), **de la más reciente a la más antigua**. Códigos con `desofuscarCodigo(…, n, 4|5)`; si alguno no se descifra, error.
- **Vacía** (hoy, 2026-12-11, y todo el 12-12): `noindex` y **fuera del sitemap**. Con al menos una fila: indexable y en el sitemap (en y es). La Caja n.º 1 aparece en la ejecución de la Action posterior a las 00:00 del 2026-12-13.
- SEO: `seo.titulo_archivo_caja`, `seo.descripcion_archivo_caja`; sin JSON-LD nuevo.
- CSS (`css/paginas.css`, perito-visual): `table.archivo-cajas` legible en 360 px sin desbordar (4 columnas; cabeceras pueden partir en dos líneas), códigos con `--fuente-datos` y `letter-spacing`, filas alternas suaves, contraste AA.

### 16.9.3 Índice `/en/archive/`, `/es/archivo/`

Dos apartados: `<section class="archivo-apartado" data-serie="casos"><h2>{archivo.apartado_casos}</h2>` + la lista por meses de hoy; y `<section class="archivo-apartado" data-serie="caja"><h2>{portada.reto_caja}</h2><p>{archivo.caja_indice}</p><p><a href="safe/|caja/">{archivo.caja_enlace}</a></p></section>`. El `noindex` del índice sigue dependiendo solo de los días de `casos`.

### 16.9.4 `validar.mjs`

Errores:
1. `data/caja/*.json` v3 (`validarCaja`); un v1/v2 da el mensaje de 16.2.3; meses = `mesDeReto('caja', n)`; `n` == `cajasConDia` ("Caja n.º N sin datos: ejecuta npm run caja"); ningún `data/caja/2026-11.json`.
2. Cada bloque se descifra con su `n` de caja a 4/5 cifras distintas (sin imprimir códigos).
3. `calendario.lanzamiento === LANZAMIENTOS.imagenes === LANZAMIENTOS.afirmaciones`.
4. `.archivo-codigo` **solo** en las dos páginas de la caja; ninguna página `case-N`/`caso-N` lo tiene.
5. La página de la caja tiene exactamente un `tr[data-caja]` por caja terminada (ninguna con `n ≥ nHoyCaja`), en orden descendente, cada una con dos `td.archivo-codigo` (`data-longitud="4"` y `"5"`, en ese orden) con los códigos de **esa** caja. Vacía ⇔ `noindex` ⇔ fuera del sitemap.
6. Literales de códigos en `js/**` y plantillas (sin cambios, con todas las cajas v3).

Avisos: los de 15.10.2 con los códigos de las cajas de hoy y futuras (`n ≥ nHoyCaja`).

---

## 16.10 Anti-trampas (resumen)

- Los códigos de la Caja n.º N solo se publican en claro cuando su fecha ya terminó en Madrid; **la Caja n.º 1 no aparece en ningún sitio antes de las 00:00 del 2026-12-13**. Los de hoy y futuros, nunca (DOM, `data/` en claro, archivo, sitemap).
- El juego solo descifra el bloque del modo jugado de la caja cargada (hoy o `n < nHoyCaja`), como 15.11. La lista de cajas no descifra nada.
- `reto-numero`, `boton-casos`, `data-proxima`, `data-caja`, `data-serie`, `archivo-cajas`, `archivo_caja`, `safe` y `caja` no son palabras prohibidas (0.1).
- Los códigos v2 descartados no se reutilizan: la v3 se genera de cero con `crypto`.

---

## 16.11 Criterios de aceptación (8.55)

### diario.js / caja.js (node --test; `tests/diario.test.mjs`, `tests/casos-anteriores.test.mjs`, `tests/caja.test.mjs`)
478. Los ejemplos de 16.1.1 exactos; `LANZAMIENTOS` y `SERIES` congelados; `serieDeReto('imagenes') === serieDeReto('afirmaciones')`.
479. `leerPedido`: `'?caso=12'` → `{reto: 'imagenes', n: 12}`; `'?reto=caja&caso=3'` → `{reto: 'caja', n: 3}`; `'?reto=mensaje&caso=3'`, `'?reto=caja'`, `'?caso=03'`, `'?caso=0'` → `null`. `pedidoValido({reto:'caja', n: 1}, 1)` falso, `(…, 2)` verdadero, `(…, null)` falso.
480. `urlConPedido('https://x/es/?lang=es#a', {reto: 'caja', n: 3})` → `'https://x/es/?lang=es&reto=caja&caso=3#a'`; con `null` quita los dos.
481. `listaDeCajas({caja: {mes: '2026-12', dias: [n 1..8]}, nHoy: 3})` → 3 filas (3, 2, 1) con fechas 12-14, 12-13, 12-12 y `caja: true`; `nHoy: null` → `[]`. `listaDeCasos` ya no devuelve `caja`.
482. `validarCaja` acepta el ejemplo de 16.2.1 y rechaza v1 y v2; `cajaDeNumero(datos, LANZAMIENTOS.caja, 1).fecha === '2026-12-12'`.

### juego.js / almacen.js / compartir.js (node --test)
483. `CARGADO {abrir: 'caja'}` con caso → `instrucciones` (o `ya-jugado`/`caja` reanudada); `abrir` sin caso → `portada`. `ELEGIR_CASO {reto: 'caja', n: 2}` desde `instrucciones`, `resultado` y `ya-jugado` → `iniciando` con `reto: 'caja'`; desde `caso` o `caja` → mismo objeto; `{reto: 'mensaje'}` → mismo objeto.
484. `VOLVER_PORTADA` con `archivo: true` desde `instrucciones`, `resultado`, `ya-jugado` → `iniciando` con `archivo: false`; con `archivo: false` → `portada` como antes.
485. Almacén de la caja: una partida con fecha `2026-12-11` se descarta al leer; la racha con partidas 12-12 y 12-13 es 2.
486. `urlDeCaso('https://identifaiit.com/es/', 3, 'caja')` → `'https://identifaiit.com/es/?reto=caja&caso=3'`; reto no válido → base. `datosTarjeta` caja (es): `pestana` `'LA CAJA FUERTE · MODO NORMAL'`, `caso` `'CAJA N.º 3 · 14 DIC 2026'`; en: `'THE SAFE · NORMAL MODE'`. Images: `'IMÁGENES · MODO NORMAL'`; Fact or Fake: `'¿DATO O BULO?'` / `'FACT OR FAKE'`. `textoCompartirCaja` con la plantilla nueva empieza por `'identifAI-it Caja n.º 3\n'` (en: `'identifAI-it Safe No. 3\n'`).

### textos.js (node --test)
487. Claves nuevas de 16.8 en los dos idiomas con los mismos marcadores; valores "exacto" exactos; ningún valor de `tarjeta.pestana_*` ni `instrucciones.pestana_*` contiene "EXP", "FILE", "Expediente" ni "Case file"; tras la tarea 198, las claves retiradas no existen. `RUTAS.en.archivo_caja === 'archive/safe/'`, `RUTAS.es.archivo_caja === 'archivo/caja/'`.

### Herramientas (node --test, archivero)
488. `cajasConDia` con calendario y facts 1–49 → `[1..8]`; con facts hasta 52 → `[1..11]`. `completarCajas` sin cajas → `2026-12.json` v3 con n 1–8; con archivos v2 y sin `regenerar` → lanza; con v2 y `regenerar: true` → v3 1–8 y `obsoletos: ['2026-11']`; con un v3 y `regenerar: true` → lanza; con v3 1–8 y facts hasta 52 → conserva 1–8 byte a byte y añade 9–11. La salida de la CLI no tiene códigos ni bloques.
489. `generarSitio` con `ahoraMs` = 2026-12-11 12:00 Madrid: las páginas de la caja existen, con `noindex`, `archivo.caja_vacia`, sin tabla ni `.archivo-codigo`, y no están en el sitemap; ninguna página `case-N` tiene `.archivo-codigo`; ningún archivo generado contiene los códigos de las cajas 1–8.
490. Con `ahoraMs` = 2026-12-13 00:30 Madrid: una fila `data-caja="1"` con sus dos códigos correctos; indexable y en el sitemap (en y es, hreflang recíproco); los códigos de las cajas 2–8 no están en ningún archivo generado. Con 2026-12-12 23:59 Madrid: aún vacía.
491. `validar`: error con un `data/caja` v2, con `2026-11.json`, con una caja que falte, con `.archivo-codigo` en una página de día, con una fila de una caja no terminada, con el código de otra caja, con `calendario.lanzamiento` distinto de `LANZAMIENTOS`. `npm run validar -- --estricto` sin errores en el repositorio real.

### Playwright (Chromium y WebKit, en y es; almacén vacío)
492. Portada sin `#portada-dia`, sin "EXPEDIENTE"/"EXP."/"CASE FILE"/"FILE 0"; con `?fecha=2026-12-14`: "Caso n.º 44 · {tema}" en Imágenes y ¿Dato o Bulo? y "Caja n.º 3" en la caja; sin scroll en los cinco tamaños.
493. Con `?fecha=2026-12-11`: tarjeta de la caja `disabled`, "PRÓXIMAMENTE"/"COMING SOON", "Caja n.º 1 · 12 dic 2026" / "Safe No. 1 · Dec 12, 2026"; pulsarla no hace nada. Con `page.clock` en 2026-12-11 23:59:58 Madrid (sin `?fecha=`) y la portada abierta, a las 00:00:01 la tarjeta está activa con "Caja n.º 1".
494. Instrucciones de cada reto: botón "Caso n.º 44 ▾" / "Caja n.º 3 ▾" arriba a la derecha, sin scroll (R19); la lista de Imágenes solo tiene el estado de Imágenes; la de la caja tiene las filas 3, 2, 1 sin tema. Elegir la Caja n.º 1 abre sus instrucciones con `?reto=caja&caso=1` en la dirección; jugarla guarda en `identifaiit.caja.archivo.v1`, no toca `identifaiit.caja.v1` ni la racha, y comparte con "(archivo)" y `?reto=caja&caso=1`.
495. "Volver" desde un caso anterior lleva a la portada de hoy y quita `reto`/`caso` de la dirección; Atrás vuelve al caso anterior.
496. `?caso=40` abre las instrucciones de Imágenes del caso 40; `?reto=afirmaciones&caso=40`, las de ¿Dato o Bulo?; `?reto=caja&caso=3` con `?fecha=2026-12-14` → hoy (no es anterior) y la dirección pierde los parámetros.
497. Resultado y ya jugado tienen "Jugar un caso anterior" (oculto en la caja el 12-12), que abre la lista del reto; sin scroll en los cinco tamaños.
498. Sin fuga: con `?fecha=2026-12-14`, ni el DOM ni `localStorage` contienen los códigos de las cajas 3–8 antes de terminar; tras terminar, solo el del modo jugado de la 3.

## 16.12 Reparto de archivos y plan de tareas (9.23)

**Reparto (sin solapes)**:

| Agente | Archivos que solo él toca |
|---|---|
| agente-de-campo | `js/diario.js`, `js/caja.js`, `js/juego.js`, `js/almacen.js`, `js/compartir.js`, `js/main.js`; `tests/diario|casos-anteriores|direcciones|caja|caja-estado|juego|almacen|compartir|compartir-png|caja-compartir.test.mjs`; `capturas/` |
| cronista | `js/textos.js` (también `RUTAS`), `herramientas/contenido/{en,es}/*`; `tests/textos.test.mjs` |
| perito-visual | `herramientas/plantillas/juego.html`, `css/*.css` (también `paginas.css` para la tabla) |
| archivero | `herramientas/caja.mjs`, `paginas.mjs`, `validar.mjs`, `herramientas/plantillas/archivo-*.html`, `data/caja/`, todo lo generado (`en/`, `es/`, `index.html`, `404.html`, `sitemap.xml`); `tests/caja-herramienta|paginas|validar.test.mjs` |

Nadie más que el archivero ejecuta `npm run paginas` ni hace commit de lo generado. Cada agente pasa sus tests; `npm test` completo, en la tarea 199.

| # | Tarea | Agente | Depende de | Commit |
|---|---|---|---|---|
| 190 | P15: `CLAUDE.md` (16.13), D-306 a D-316 y DP-151 a DP-157 en `DECISIONES.md`, índice de `ESPECIFICACION.md`, `.claude/agents/` | coordinador | — | `docs: spec 3.5, numeración por juego y archivo dentro de cada juego` |
| 191 | `diario.js` (16.1.1, 16.3.1) y `caja.js` (v3); tests 478–482. **Corta: desbloquea al archivero.** | agente-de-campo | 190 | `feat: numeración por reto y pedido de casos anteriores por juego` |
| 192 | `caja.mjs` v3, `npm run caja -- --regenerar` (borra `2026-11.json`, escribe `2026-12.json` con cajas 1–8), validar puntos 1–3; test 488 | archivero | 191 | `datos: cajas con numeración propia desde el 2026-12-12` |
| 193 | Textos de 16.8 (sin retirar aún) y contenido; test 487 (sin la parte de retiradas) | cronista | 190 | `docs: textos de la numeración por juego y del archivo de la caja` |
| 194 | Plantilla: quitar `#portada-dia` y expedientes, `.reto-numero`, sello de la caja, `#instrucciones-casos-boton`, `#resultado-casos-boton`, `#ya-jugado-casos-boton`, `#casos-titulo` sin `data-texto`; CSS (R8, R19, R22, `data-proxima`, `table.archivo-cajas`). Probar con estados estáticos. | perito-visual | 190 | `estilo: portada sin expedientes y casos anteriores dentro de cada juego` |
| 195 | `juego.js` (16.3.3), `almacen.js` (16.6), `compartir.js` (16.7); tests 483–486 | agente-de-campo | 191 | `feat: casos anteriores por juego en el estado, el almacén y compartir` |
| 196 | `main.js` (16.3.4, 16.4, 16.5) | agente-de-campo | 193, 194, 195 | `feat: portada con número por tarjeta y archivo dentro de cada juego` |
| 197 | `paginas.mjs` (16.9.1–16.9.3), plantilla de la caja, validar puntos 4–6; tests 489–491; `npm run paginas` | archivero | 192, 193, 194 | `feat: archivo de la caja fuerte en una sola página` |
| 198 | Retirar las claves de 16.8 (tras `grep`); test 487 completo | cronista | 196, 197 | `docs: retirar textos de expedientes y del botón general` |
| 199 | Integración: `npm run paginas`, `npm test`, `npm run validar -- --estricto` (archivero); Playwright 492–498 y repetición de 455–476 afectados (agente-de-campo) | archivero + agente-de-campo | 198 | `datos: páginas generadas de la versión 3.5` |
| 200 | Revisión de 478–498 y anti-trampas 16.10 | asuntos-internos | 199 | — |
| 201 | Usuario: DP-151 a DP-157, borrar `identifaiit.caja.*`, publicar en `main` **antes de las 00:00** | usuario | 200 | — |

**Paralelo**: tras 190, a la vez **191 · 193 · 194**. Tras 191, a la vez **192→197** (archivero) y **195→196** (agente-de-campo); el cronista y el perito revisan sus cambios con los demás. 198, 199, 200 y 201 en orden. Si el usuario no acepta trabajar en paralelo (DP-157), el orden secuencial es 190, 191, 193, 194, 192, 195, 196, 197, 198, 199, 200, 201.

## 16.13 Cambios fuera de docs/ (requisito P15; los aplica el coordinador en la tarea 190)

El texto exacto de `CLAUDE.md` (frase vieja → nueva) va en el informe del inspector-jefe al coordinador y se copia en D-306 al aplicarlo. Resumen: reglas (numeración por reto, Caja n.º 1 = 2026-12-12), casos anteriores dentro de cada juego y `?reto=R&caso=N`, portada sin franja ni expedientes y con número por tarjeta, archivo con página única de la caja, texto compartido "Caja n.º N" / "Safe No. N", estructura de `data/caja` (por número de caja).

`.claude/agents/`: `agente-de-campo.md` (`LANZAMIENTOS`, pedido por reto, modo archivo sin portada), `archivero.md` (v3, `--regenerar` una sola vez, página de la caja), `cronista.md` (claves de 16.8, retiradas al final), `perito-visual.md` (sin `#portada-dia`, `.reto-numero`, botones de casos, tabla), `asuntos-internos.md` (criterios 489–491 y 498).

## 16.14 Riesgos

- **R70. Prisa**: publicar antes de las 00:00 con trabajo en paralelo. Mitigación: tareas cortas, archivos sin solapes, `validar --estricto` y Playwright 492–498 antes de publicar. Si no da tiempo, **no publicar a medias**: la caja simplemente no sale ese día (las cajas son por fecha; publicar el 12-12 por la mañana la deja en Caja n.º 1 = 12-12 igualmente, sin regenerar nada).
- **R71. Enlaces `?caso=N` de Fact or Fake ya compartidos** abren Images del mismo caso; el jugador cambia con "Volver" y la tarjeta. Aceptado (DP-153).
- **R72. Datos viejos de la caja en navegadores de prueba**: descartados por fecha (16.6) y borrados a mano.
