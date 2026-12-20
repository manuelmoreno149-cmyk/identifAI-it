# identifAI-it: especificación técnica, versión 3.8 · 18c. Mensaje interceptado: traducción en la revelación

Parte de la especificación **3.8** (índice en `docs/ESPECIFICACION.md`) [D-364]. Recoge el encargo del usuario del 2026-12-19 (rama `feature/mensaje-datos`, **sin merge a `main`**): traducción de Tatoeba al inglés y al español de cada mensaje real, botón «Ver traducción» / «Show translation» en la revelación, frase fija en los inventados, ajuste automático del tamaño de letra de la ficha y las decisiones del usuario sobre la fase 2 (DP-175 a DP-189).

**Sube versión (3.7 → 3.8)**: cambia lo que ve el jugador (botón y traducción en la revelación, frase de los inventados, tamaño de letra) y el formato de `data/mensajes/{n}.json` (versión 2). Todavía no hay ningún día publicado, así que se puede cambiar el formato sin migración. Requisito previo **P18** (18c.16).

**Manda sobre 17 y 18 solo en lo que toca a las traducciones** y a lo que se enumera aquí: 17.2.1 y 17.2.2 (archivo del día y bloques), 17.5 (descargas, banco, elegibilidad), 17.6.4 (propuesta), 17.8 (página de revisión), 17.9 (validar), 17.10 y 18.10 (créditos), 17.11 (archivo de la fase 3), 18.3.2 y 18.3.3 (estado y eventos), 18.4.1 y 18.4.7 (funciones y main.js, punto 6), 18.6.3 y 18.6.4 (contrato), 18.6.6 (R24: desaparece la reserva de desplazamiento interno R13 para el texto), 18.8 (textos), 18.11 (herramientas) y 18.13 (criterio 549, reserva CJK). Images, Fact or Fake, La caja fuerte, la ficha (versión 2), la puntuación, el mapa, los almacenes y el PNG **no cambian**.

Vocabulario:
- **Frase de origen**: cada frase de Tatoeba del fragmento (`ficha.s`, de 1 a 3, en orden).
- **Lengua de destino**: `eng` (se muestra con la interfaz en `en`) o `spa` (con la interfaz en `es`).
- **Traducción directa**: enlace de Tatoeba entre la frase de origen y una frase de destino (1 salto).
- **Traducción por cadena** (indirecta): frase de origen → frase intermedia de una lengua pivote → frase de destino (2 saltos).
- **Traducción de un mensaje**: para cada lengua de destino, una frase de destino por cada frase de origen, en el mismo orden.

---

## 18c.1 Traducciones de Tatoeba: descarga y lectura [D-365, D-366]

### 18c.1.1 Qué se descarga

Tatoeba publica, en la carpeta de cada idioma de `per_language/`, un archivo de enlaces **por pareja de idiomas**: `per_language/{L}/{L}-{X}_links.tsv.bz2` (ya aparecen en los listados descargados, p. ej. `tatoeba/indices/lit.html` lista `lit-eng_links.tsv.bz2`, 53 KB, y `lit-spa_links.tsv.bz2`, 3 KB). **Se usan esos archivos y no el export global `links.tar.bz2`**: son pequeños, no hace falta un lector de tar y la memoria queda acotada (el global tiene decenas de millones de enlaces). Las frases de destino salen de los exports de `eng` y `spa`, **ya descargados** (`sentences_detailed`, `sentences_base`, `sentences_CC0`, `tags`, `user_languages`) y de `users_sentences.csv` (ya descargado).

Hoy `privado/mensajes/descargas/tatoeba/` **no tiene ningún archivo de enlaces**: hay que bajarlos (tarea 233).

| Archivo (ruta local en `descargas/`) | URL | Cuándo |
|---|---|---|
| `tatoeba/{L}/{L}-eng_links.tsv.bz2` | `https://downloads.tatoeba.org/exports/per_language/{L}/{L}-eng_links.tsv.bz2` | cada `L` con `sentences_detailed` ≥ `MINIMO_BYTES` (los mismos de hoy), salvo `L = eng` |
| `tatoeba/{L}/{L}-spa_links.tsv.bz2` | ídem con `spa` | ídem, salvo `L = spa` |
| `tatoeba/{L}/{L}-{X}_links.tsv.bz2` | ídem con `X` | cada `X` de `PIVOTES` distinto de `L` |

- `PIVOTES` (constante en `herramientas/mensajes-tatoeba-descargas.mjs`, en este orden, que también es el de preferencia en 18c.1.4) [DP-192]: `['eng', 'spa', 'fra', 'deu', 'rus', 'ita', 'por', 'epo', 'tur', 'ukr', 'jpn', 'nld']`. Así se bajan también `X-eng` y `X-spa` de cada pivote (son el caso `L = X`). Una lengua construida puede ser pivote (no se muestra nunca).
- Solo se baja un archivo de enlaces si el listado de `L` lo declara con **≥ `MINIMO_ENLACES = 60` bytes** (un bz2 vacío ocupa 14).
- `leerListado(html, iso)` reconoce además `{iso}-{xxx}_links.tsv.bz2` (`xxx` = `/[a-z]{3}/`); `listaArchivos` añade los enlaces según la tabla. Nada más cambia en `descargarTatoeba`.
- Reglas de descarga de 17.5.1 sin cambios: **solo `https://downloads.tatoeba.org`** (ya está en la lista de dominios permitidos; ningún dominio nuevo), en serie con pausa de 200 ms, `User-Agent` genérico, **máximo 200 MB por archivo**, `descargas/manifiesto.json` con URL, fecha, tamaño y **SHA-256** de cada archivo; si ya está y el SHA-256 coincide, no se repite. Los tests no usan la red (fixtures en `tests/fixtures/mensajes/tatoeba/`).
- Estimación: unos 400 idiomas × hasta 14 archivos (la mayoría de pares no existen o son vacíos), del orden de 1.500 a 3.000 descargas pequeñas y una docena de varios MB (`eng-spa`, `spa-eng`, `fra-eng`…): de 10 a 25 minutos la primera vez.
- Los exports de Tatoeba son semanales y cada archivo tiene su fecha: un enlace cuyo id no está en el export de frases (de otra semana) simplemente no se resuelve (sin error).

### 18c.1.2 Lector de enlaces

`leerEnlaces(ruta)` (en `mensajes-tatoeba.mjs`): descomprime con el bzip2 propio (`mensajes-bz2.mjs`, con CRC) y lee líneas `id_origen\tid_destino` (dos enteros ≥ 1, el primero de `L` y el segundo de `X`). Cualquier línea con otro número de columnas o un valor no entero → error "Enlaces de Tatoeba {L}-{X}: ha cambiado su formato." (no se intenta adivinar). Los enlaces se tratan como **no dirigidos**; para cada pareja solo se lee el archivo de la carpeta de `L` (Tatoeba los publica en las dos direcciones). El archivero comprueba el formato con el archivo real antes de fijar el lector (si hubiera más columnas, lo registra como ajuste menor).

### 18c.1.3 Frase de destino válida

Una frase de `eng` o `spa` vale como traducción si:
1. Está en `{T}_sentences_detailed` con idioma `T` (el export ya excluye las no aprobadas y las sin licencia).
2. Tiene **autor** que cumple `AUTOR_VALIDO` (`/^[A-Za-z0-9_.-]{1,40}$/`).
3. **Sin dudas**: no está en las revisiones dudosas (`users_sentences` −1 o 0) ni lleva etiquetas de `ETIQUETAS_DUDOSAS` (las mismas de 17.5.2, DP-174).
4. Tras `limpiarFrase` (NFC, espacios): no vacía, sin `RARO`, sin `noEsProsa`, termina en signo de fin de frase (`FIN_COMPLETO`), no empieza mal (`INICIO_MALO`, minúscula inicial) y mide **1 a 300 grafemas**.
5. **Licencia**: CC0 1.0 si está en `{T}_sentences_CC0`; si no, CC BY 2.0 FR.
6. **No** se le aplica el filtro de nombres (17.5.3): la traducción solo se ve tras responder y puede nombrar el país o el idioma.

**Frase intermedia válida** (solo en cadenas): está en `{X}_sentences_detailed` con idioma `X`, sin revisiones dudosas ni etiquetas de duda. Su autor y su licencia no importan (no se publica su texto), pero su id se guarda (`via`).

### 18c.1.4 Directa, por cadena y elección

Para cada frase de origen `s` (de un idioma `L`) y cada lengua de destino `T` (`eng`, `spa`):
- Si `L === T`, no hay traducción a `T`: el texto ya está en esa lengua (`null`, 18c.3.2) [DP-193].
- **Candidatas directas**: frases `t` de `T` enlazadas con `s` (`L-T`) y válidas.
- **Candidatas por cadena** (solo se buscan si no hay ninguna directa válida): `s – x – t` con `x` de un pivote `X ∈ PIVOTES`, `X ∉ {L, T}`, `x` intermedia válida (enlace `L-X`) y `t` de destino válida (enlace `X-T`). **Máximo 2 saltos** (`MAX_SALTOS = 2`): nunca se encadenan dos pivotes [DP-192].
- **Elección** (orden lexicográfico, gana la menor):
  1. saltos (1 antes que 2);
  2. autor de `t` nativo en `T` (`{T}_user_languages`, nivel 5) antes que no nativo;
  3. solo en directas: relación de origen (`t.base === s.id` o `s.base === t.id`, una se tradujo de la otra) antes que sin ella;
  4. `t` original (`base === 0`) antes que traducida o desconocida;
  5. solo en cadenas: el pivote anterior en `PIVOTES`;
  6. menor `t.id` y, en cadenas, menor `x.id`.

  Para el punto 3, `leerFrases` guarda también el id de `base` (hoy solo guarda si es original).
- **Varias frases** (fragmentos de 2 o 3): cada frase de origen se resuelve por separado, en orden. Dentro de una misma lengua de destino, dos frases de origen no pueden quedarse con la misma `t`: la segunda toma su siguiente candidata; si no tiene, el fragmento no es traducible.

### 18c.1.5 Lectura en dos pasadas (memoria acotada)

1. Por cada idioma candidato `L`: sus frases utilizables (17.5.2, como hoy); de `L-eng`, `L-spa` y `L-X` solo se guardan los enlaces cuyo origen es utilizable. Se apuntan los ids de destino directos y los intermedios por pivote.
2. Por cada pivote `X`: validez de sus intermedias apuntadas (`X` detallado y etiquetas) y, de `X-eng` y `X-spa`, solo los enlaces desde esas intermedias.
3. Una sola lectura en flujo de `eng` y `spa` (detallado, base, CC0, etiquetas, niveles) guardando solo los ids apuntados.
4. Resolución (18c.1.4) y fragmentos (18c.2.1).

### 18c.1.6 Formato de cada traducción elegida

`[texto, id, autor, cc0, via]`: `texto` limpio (18c.1.3), `id` entero de la frase de destino, `autor`, `cc0` 1 o 0, `via` = `null` (directa) o `[X, idIntermedia]` (cadena; `X` ISO 639-3 del pivote). Es el mismo formato en el banco, la propuesta y el bloque publicado (18c.3.2).

---

## 18c.2 Elegibilidad, banco e informe [D-367]

### 18c.2.1 Solo frases traducibles

- **Frase traducible** = frase utilizable (17.5.2) con traducción a `eng` y a `spa` (directa o por cadena; salvo la lengua propia del idioma, 18c.1.4).
- **Fragmentos** (17.5.2, `fragmentosDeFrases`): se construyen **solo con frases traducibles** (el filtro va antes de agrupar, para no perder fragmentos). Cada fragmento lleva la traducción de **todas** sus frases en orden. Un fragmento cuya traducción unida (frases separadas por un espacio, también en chino y japonés) pasa de **`TRADUCCION_MAX_GRAFEMAS = 400`** grafemas en alguna lengua de destino [DP-196], o cuyo JSON (18c.3.2) pasa de 1.534 bytes, **no se produce** (cuenta en `fragmentos_largos`), y sus frases quedan libres para otro fragmento.
- **Elegible** (17.5.2) si además de lo de hoy: **≥ 20 frases traducibles** (antes, 20 utilizables) [DP-190] y **≥ 3 fragmentos** (ya traducidos). Si no, motivo nuevo `sin_traduccion` ("menos de 20 frases con traducción al inglés y al español, o menos de 3 fragmentos traducidos").
- **Inventados** (17.7): sin cambios de reglas, pero sobre el nuevo conjunto de elegibles: mezclas solo de idiomas elegibles; alfabetos con inventados = los que tienen ≥ 1 grupo elegible (salvo CJK). El **corpus** de entrenamiento (`banco.idiomas[i].corpus`) y `privado/mensajes/corpus/` siguen con **todas** las frases utilizables (con o sin traducción): los inventados no se traducen.
- **Cupos y ventana** (17.6.5): sin cambios de fórmula; `P_F` y `P_D` se recalculan con los grupos elegibles nuevos.

### 18c.2.2 Banco (`banco.json`, sigue en versión 1; `--banco` lo reescribe salvo `usos`)

- Cada fragmento: `frases: [{id, autor, cc0, texto}]` (gana `texto` de cada frase, para la página de revisión) y **`traducciones: {en: [[texto, id, autor, cc0, via], …] | null, es: […] | null}`** (alineado con `frases`; `null` solo en la lengua propia).
- Cada idioma: `frases_traducibles`, `frases_cadena` (traducibles con alguna lengua de destino por cadena), `fragmentos_largos`.
- Raíz: `traducciones: {pivotes: PIVOTES, max_saltos: 2, max_grafemas: 400}`. Si `npm run mensajes` (propuesta) encuentra un banco sin `traducciones`: error "El banco no tiene traducciones: ejecuta npm run mensajes -- --banco." (sale con 1).
- Selección (17.6.5, paso 4): "el idioma y la traducción por azar" se refería a los archivos de la UDHR; con Tatoeba solo se elige el fragmento, y la traducción va con él (no se sortea).

### 18c.2.3 Resumen de `--banco` e informe del archivero (antes de seguir)

`--banco` imprime, además de lo de hoy (solo recuentos, nunca textos ni nombres de idioma): frases traducibles (total, directas en las dos lenguas, con alguna cadena), fragmentos descartados por largos, idiomas que dejan de ser elegibles por `sin_traduccion`, y el **margen de la ventana**: grupos elegibles frente a 180 (media de reales en 45 días) y 225 (peor caso), y fracción de días con hueco F y con hueco D (`min(1, P / 45)`).

**Informe** (tarea 234, en el mensaje al coordinador y como ajuste en `DECISIONES.md`), comparando con el resultado del 2026-12-18 (241 elegibles, 220 grupos; fácil 50, media 130, difícil 61; 27 alfabetos, 24 con inventados):
1. Idiomas leídos y elegibles; grupos por dificultad; alfabetos con algún elegible y alfabetos con inventados; cuántos idiomas y alfabetos se pierden.
2. Frases traducibles: % directas y % por cadena; fragmentos con alguna cadena; fragmentos largos descartados.
3. Margen: grupos − 180 y grupos − 225; días con F y con D (cupos).
4. Simulación de 365 días con 8 semillas (como la de D-341): días con error "Sin idiomas", inventados forzados, días sin F, sin D, máximo de reales por ventana y mínimo de grupos libres.
5. Tamaño medio de `data/mensajes/{n}.json` del lote `--ejemplo`.

**Regla de parada** [DP-191]: si hay **menos de 180 grupos elegibles** o la simulación da **algún día con error**, el archivero no sigue con la tarea 235: el coordinador lleva el informe al usuario (alternativas: más pivotes o 3 saltos, contar las 20 frases sobre las utilizables, o relajar otra regla). Si el margen es positivo, sigue.

---

## 18c.3 Datos publicados [D-368]

### 18c.3.1 Decisión: tercer bloque `traducciones[i]`, la ficha no cambia

Se estudiaron dos opciones:
- **(A) Ficha versión 3 con las traducciones dentro** y `MENSAJE_FICHA_BLOQUE` ampliado. La ficha de hoy ocupa hasta 1.022 bytes (con 90 países, unos 450 solo de `p`) y la traducción hasta 1.534: haría falta un bloque de 3.072 bytes (4.096 caracteres base64). Cambian la versión de la ficha, la constante, la expresión regular, `fichaMensajeValida`, los vectores de regresión de D-321 y los tests de la fase 1.
- **(B) Bloque aparte de longitud fija** `traducciones[i]`, con su propia semilla, descifrado **en el mismo instante que la ficha** (al responder). La ficha (versión 2), su bloque de 1.024 bytes, sus vectores y sus tests no cambian.

Se elige **(B)**. Con las dos opciones la traducción no existe descifrada antes de responder (se descifra en `MENSAJE_CONFIRMAR`/`VOLVIO`, como la ficha, 18c.5.2) y el peso es casi el mismo (1.368 + 2.048 = 3.416 caracteres por mensaje en B frente a 4.096 en A: **B pesa menos**). B cambia menos código ya probado y cada bloque tiene el tamaño justo para su peor caso.

### 18c.3.2 Bloque de traducción

| Uso | Semilla | Bloque | Contenido | Salida |
|---|---|---|---|---|
| Traducción | `` `${clave}|${n}|${i}|mensaje-traduccion` `` | **1536 bytes** (`MENSAJE_TRADUCCION_BLOQUE`) | JSON de la traducción en UTF-8 (≤ 1.534 bytes; 2 de longitud, como los demás bloques de `ofuscarBloque`) | **2048 car.** (`/^[A-Za-z0-9+/]{2048}$/`, 1536 = 3 × 512, sin `=`) |

JSON (versión 1 de la traducción), claves exactas `v`, `en`, `es`:

Real (lituano, una frase; la española por cadena a través del inglés), `TRADUCCION_EJEMPLO`:
```json
{"v":1,"en":[["The library is closed on Sundays.",1000001,"ejemplo_en",0,null]],"es":[["La biblioteca cierra los domingos.",1000002,"ejemplo_es",1,["eng",1000001]]]}
```
Inventado (y ficha versión 1 de la UDHR, desactivada), `TRADUCCION_EJEMPLO_INVENTADO`:
```json
{"v":1,"en":null,"es":null}
```

Reglas (`traduccionMensajeValida(tr)`, sin la ficha):
- `v === 1`; `en` y `es`, cada uno `null` o lista de **1 a 3** entradas; si las dos son listas, de la **misma longitud**.
- Entrada `[texto, id, autor, cc0, via]`: `texto` cadena NFC, sin saltos de línea ni caracteres de control, sin espacios al principio o al final, de 1 a 300 grafemas; `id` entero ≥ 1; `autor` cumple `AUTOR`; `cc0` 0 o 1; `via` `null` o `[X, idIntermedia]` con `X` ISO 639-3 distinto de la lengua de destino (`eng` en `en`, `spa` en `es`) e `idIntermedia` entero ≥ 1.
- Ids sin repetir dentro de cada lengua; la traducción unida de cada lengua (textos con un espacio) ≤ 400 grafemas; JSON ≤ 1.534 bytes.

Correspondencia con la ficha (`traduccionCorresponde(tr, ficha)`, con una ficha válida):
- Inventado (`t: 1`) o ficha versión 1: `en === null` y `es === null`.
- Real versión 2: `en === null` si y solo si `ficha.i === 'eng'`; `es === null` si y solo si `ficha.i === 'spa'`; las listas no nulas miden `ficha.s.length`; ningún `id` de traducción es igual a un id de `ficha.s`.

Ejemplo de ficha real versión 2 para los tests (`FICHA_EJEMPLO_TATOEBA`):
```json
{"v":2,"t":0,"i":"lit","s":[[1000000,"ejemplo_lt",0]],"l":{"en":"Lithuanian","es":"lituano"},"a":"Latn","p":["LT"],"c":[[55.17,23.91,250]],"x":null,"m":null}
```

### 18c.3.3 `data/mensajes/{n}.json`, versión 2

```json
{
  "version": 2,
  "n": 1,
  "clave": "q7Zr0xKc",
  "textos": ["(2048 caracteres base64)", "…", "…", "…", "…"],
  "fichas": ["(1368 caracteres base64)", "…", "…", "…", "…"],
  "traducciones": ["(2048 caracteres base64)", "…", "…", "…", "…"]
}
```
- Claves exactas; **solo vale la versión 2** (la 1 ya no se acepta: no hay nada publicado). `traducciones[i]` existe para **las 5 posiciones** (también inventados) con la misma longitud: el archivo no dice cuáles son reales.
- Tamaño: unos **27,5 KB** por día (antes 17,1 KB): 5 × (2.048 + 1.368 + 2.048) caracteres.
- Relleno aleatorio con `crypto` en la herramienta, como los otros bloques.

### 18c.3.4 Vectores de regresión

- Los de D-321 (texto y ficha) **no cambian**.
- Nuevos (los calcula el archivero, los fija en `tests/mensaje-datos.test.mjs` y los copia en `DECISIONES.md` como ajuste menor de D-368): `ofuscarTraduccionMensaje(TRADUCCION_EJEMPLO, 'AAAAAAAA', 1, 0, () => 0)` y `ofuscarTraduccionMensaje(TRADUCCION_EJEMPLO_INVENTADO, 'AAAAAAAA', 1, 0, () => 0)`, con los dos JSON de 18c.3.2.

---

## 18c.4 `js/mensaje.js` (añadidos)

Parte de datos (la escribe el **archivero** en la tarea 235, excepción a D-361 registrada en D-375; el resto del archivo sigue siendo del agente-de-campo):

| Exportación | Descripción |
|---|---|
| `MENSAJE_TRADUCCION_BLOQUE = 1536`, `TRADUCCION_MAX_GRAFEMAS = 400`, `TRADUCCION_FRASE_MAX_GRAFEMAS = 300` | Constantes. |
| `traduccionMensajeValida(tr)` → `boolean` | 18c.3.2. |
| `traduccionCorresponde(tr, ficha)` → `boolean` | 18c.3.2; `false` si alguna de las dos no es válida. |
| `ofuscarTraduccionMensaje(tr, clave, n, i, aleatorio)` → cadena | `TypeError` si no es válida; `RangeError` (de `ofuscarBloque`) si no cabe. |
| `desofuscarTraduccionMensaje(cadena, clave, n, i)` → `tr \| null` | Nunca lanza; `null` si el bloque o el JSON no son válidos. |
| `validarDiaMensajes(obj, n)` | Versión 2 con `traducciones` (18c.3.3). |

Parte del juego (agente-de-campo, tarea 239):

| Exportación | Descripción |
|---|---|
| `textoTraduccion(tr, idioma)` → `string \| null` | Textos de `tr[idioma]` unidos con un espacio; `null` si `tr` es `null` o `tr[idioma]` es `null`. |
| `creditoTraduccion(tr, idioma)` → `{frases: [{id, autor}], licencia, indirecta} \| null` | `licencia` = `'CC BY 2.0 FR'` si alguna es CC BY, `'CC0 1.0'` si todas son CC0, `'CC BY 2.0 FR / CC0 1.0'` si hay de las dos (como 18.10.1); `indirecta` = alguna entrada con `via` no nulo. `null` como `textoTraduccion`. |
| `LETRA_SUELO_PX = 10`, `INTERLINEADOS = Object.freeze([1.5, 1.4, 1.35, 1.3])` | Constantes del ajuste (18c.6.1). |
| `ajustarLetra(cabe, {max, min, suelo = LETRA_SUELO_PX, interlineados = INTERLINEADOS, paso = 0.5})` → `{tamano, interlineado, cabe}` | Algoritmo de 18c.6.1 con un predicado `cabe(tamano, interlineado)` → `boolean` (en el navegador mide el DOM; en los tests es una función falsa). Pura salvo lo que haga `cabe`. |
| `transicionMensaje(mensaje, evento, {clave, n, textos, fichas, traducciones})` | Gana `traducciones` y el evento `MENSAJE_TRADUCCION` (18c.5.2). |

---

## 18c.5 Juego [D-369]

### 18c.5.1 Reglas de lo que ve el jugador

- La traducción **llega solo con la ficha, tras responder** (confirmar o ausencia de más de 3 s). Antes no existe descifrada en ningún sitio (18c.7).
- **Real** con traducción en el idioma de la interfaz: bajo el texto de la ficha, botón «Ver traducción» / «Show translation». Al pulsarlo se muestra la traducción **al idioma de la interfaz** (inglés en `en`, español en `es`), en **cursiva gris oscuro**, con su crédito debajo: «Traducción de Tatoeba · ‹autor› · CC BY 2.0 FR» (18c.5.4).
- **Real escrito en la lengua de la interfaz** (un mensaje en inglés con la interfaz en inglés, o en español con la interfaz en español): no hay botón ni traducción [DP-193].
- **Inventado** (también ausente): sin botón; bajo el texto, siempre, la frase fija «Este texto no significa nada: es una falsificación.» / «This text means nothing: it's a forgery.», con el mismo estilo (cursiva gris oscuro).
- Ficha versión 1 (UDHR, desactivada) o bloque de traducción que no se descifra o no corresponde: sin botón ni frase (el resto de la revelación, igual; `console.warn` interno). No es error de datos: `validar` ya impide publicarlo.
- **Idioma**: todo se pinta desde `estado.idioma`. Hoy el idioma solo cambia en la portada y las instrucciones; al reanudar una partida en su revelación (ausencia) o abrir la ficha del resultado tras cambiar de idioma, se ve la traducción del idioma nuevo. Si en el futuro el idioma cambiara en la pantalla `mensaje`, main.js vuelve a pintar la traducción y repite 18c.6.2.
- **Almacenes**: nada nuevo (ni la traducción, ni si estaba a la vista). Recargar en la revelación sigue llevando al mensaje siguiente (18.2.4), sin traducción a la vista.
- **PNG y texto compartido**: nada nuevo.
- **Teclado**: sin tecla nueva; el botón se alcanza con Tab y se activa con Intro o Espacio (Intro con el foco en el botón lo activa a él, como el sello, y no pasa al siguiente mensaje).

### 18c.5.2 Estado y eventos (amplía 18.3.2 y 18.3.3)

`mensaje` gana:
```js
traduccion: null,      // traducción del mensaje actual (18c.3.2), SOLO en revelacion; null en responder, en inventados y si no se descifra
verTraduccion: false   // el jugador ha pedido ver la traducción (solo en revelacion)
```
`retos.mensaje.caso` gana `traducciones: [5 bloques]`; `copiarCaso` sigue sin copiar bloques (`traducciones` no se copia).

| Estado | Evento | Condición | Siguiente / efecto |
|---|---|---|---|
| `mensaje` | `MENSAJE_CONFIRMAR`, `VOLVIO` (>3000 ms) | como en 18.3.3 | además, `traduccion = ficha.t === 0 ? desofuscarTraduccionMensaje(traducciones[i], clave, n, i) : null`; si no es `null` y `!traduccionCorresponde(traduccion, ficha)` → `traduccion: null`. `verTraduccion: false`. |
| `cargando` | `MAPA_LISTO {…, revelar}` | reanudar en la revelación (18.3.3) | además, `traduccion` como en la fila anterior; `verTraduccion: false`. |
| `mensaje` | **`MENSAJE_TRADUCCION`** | `revelacion`, `ficha.t === 0`, `traduccion !== null` | `verTraduccion = !verTraduccion`. |
| `mensaje` | `MENSAJE_TRADUCCION` | cualquier otra situación | el mismo objeto. |
| `mensaje` | `SIGUIENTE` | como en 18.3.3 | además `traduccion: null`, `verTraduccion: false`. |
| `mensaje` | `SIGUIENTE` (5.º), `VOLVER_PORTADA` | como en 18.3.3 | `traduccion: null`, `verTraduccion: false` (o `mensaje: null`). |
| otras pantallas o retos | `MENSAJE_TRADUCCION` | | el mismo objeto. |

- `partidaMensajeNueva()` y `reanudarMensaje()` devuelven `traduccion: null`, `verTraduccion: false`.
- El estado nunca tiene más de una traducción descifrada (la del mensaje en su revelación).
- `MENSAJE_TRADUCCION` no depende del idioma: main.js solo lo despacha si el botón está visible.

### 18c.5.3 Contrato HTML (perito-visual; amplía 18.6.3 y 18.6.4)

Dentro de `article#mensaje-ficha`, en lugar de `#mensaje-texto` suelto:
```html
<article id="mensaje-ficha" aria-labelledby="mensaje-etiqueta">
  <header class="mensaje-ficha-cabecera" aria-hidden="true">(sin cambios)</header>
  <div id="mensaje-ficha-cuerpo">
    <p id="mensaje-texto" dir="auto" translate="no" class="notranslate"></p>
    <div id="mensaje-traduccion" hidden>
      <p id="mensaje-traduccion-texto"><span class="solo-lectores" data-texto="mensaje.traduccion_etiqueta">…</span> <span id="mensaje-traduccion-frase"></span></p>
      <p id="mensaje-traduccion-credito"></p>
    </div>
    <p id="mensaje-traduccion-nula" hidden></p>
  </div>
  <p id="mensaje-cargando" data-texto="mensaje.descifrando" hidden>…</p>
  <button type="button" id="mensaje-traduccion-boton" class="mensaje-traduccion-boton" data-accion="mensaje-traduccion"
          aria-expanded="false" aria-controls="mensaje-traduccion" hidden><span class="boton-texto" id="mensaje-traduccion-boton-texto"></span></button>
  <p class="mensaje-ficha-sello" aria-hidden="true" data-texto="mensaje.sello_titulo">…</p>
</article>
```
- `#pantalla-mensaje` gana `data-traduccion="no|debajo|sustituye"`, `data-compacta="0|1|2"` y `data-desborde="no|si"` (los pone main.js; 18c.6). Valores neutros: no dicen nada del mensaje antes de responder (en `responder` siempre `no` y `0`; `desborde` solo depende del ajuste del texto, que se ve igualmente).
- Lo que pinta main.js (solo `textContent` y nodos creados; nunca `innerHTML` con datos):
  - En `responder`: `#mensaje-traduccion` y `#mensaje-traduccion-nula` vacíos y con `hidden`; botón con `hidden`, `aria-expanded="false"` y sin texto.
  - En `revelacion` de un real con `textoTraduccion(traduccion, idioma) !== null`: botón visible, texto según el modo (`no` → `mensaje.ver_traduccion`; `debajo` → `mensaje.ocultar_traduccion`; `sustituye` → `mensaje.ver_original`), `aria-expanded` = `true` en `debajo` y `sustituye`. Con `verTraduccion`: `#mensaje-traduccion-frase` = la traducción, crédito (18c.5.4) y `#mensaje-traduccion` sin `hidden`.
  - En `revelacion` de un inventado: `#mensaje-traduccion-nula` = `mensaje.traduccion_inventado`, sin `hidden`.
  - Al salir de la revelación: todo vacío, con `hidden`, `data-traduccion="no"`, `data-compacta="0"`.
- **Ficha del resultado** (`dialog#ficha`, `#ficha-mensaje`), tras `#ficha-mensaje-texto`:
```html
<button type="button" id="ficha-mensaje-traduccion-boton" class="mensaje-traduccion-boton" data-accion="ficha-mensaje-traduccion"
        aria-expanded="false" aria-controls="ficha-mensaje-traduccion" hidden><span class="boton-texto"></span></button>
<div id="ficha-mensaje-traduccion" hidden>
  <p id="ficha-mensaje-traduccion-texto"><span class="solo-lectores" data-texto="mensaje.traduccion_etiqueta">…</span> <span id="ficha-mensaje-traduccion-frase"></span></p>
  <p id="ficha-mensaje-traduccion-credito"></p>
</div>
<p id="ficha-mensaje-traduccion-nula" hidden></p>
```
  Al abrir la casilla `i`, main.js descifra **ese** texto, **esa** ficha y **esa** traducción (solo en `resultado`, donde los 5 están respondidos). En el diálogo la traducción va siempre **debajo** (el diálogo puede desplazarse por dentro, R11): el botón alterna `mensaje.ver_traduccion` / `mensaje.ocultar_traduccion`; el estado es local de main.js y vuelve a "oculta" al cerrar. Al cerrar se vacía todo.

**Estilo** (perito-visual):
- Traducción y frase de los inventados: `font-family: var(--fuente-cuerpo)` (**nunca** `mensaje-actual`: el subconjunto solo tiene los caracteres del texto original), `font-style: italic`, color **`#4a4436`** sobre el papel `#e9dcc0` (contraste ≈ 7:1; cualquier otro gris oscuro con ≥ 4,5:1). La copia no se bloquea (ya está respondido).
- Crédito de la traducción: 12 px, `#625a49` (≥ 4,5:1 sobre el papel), enlaces subrayados y foco visible.
- Botón: discreto sobre el papel (texto `#625a49` o `#9b1c1c`, borde fino), **≥ 44 px de alto** de área táctil, sin cortarse; con `prefers-reduced-motion`, sin transición.
- Variables CSS por composición (las lee main.js con `getComputedStyle`; así las consultas de medios solo viven en el CSS):
  - en `#mensaje-texto`: `--letra-max` y `--letra-min` (los de 18.6.6: 25/18, 17/13, 15/11 px) y `--recorte` (líneas de `line-clamp` en la revelación: `0` en ordenador, `3` en móvil, `2` en apaisado bajo);
  - en `#mensaje-traduccion-texto`: `--letra-max` y `--letra-min` (propuesta: ordenador 20/14, móvil 16/12, apaisado bajo 14/11 px);
  - en `#pantalla-mensaje`: `--traduccion-debajo` (`1` en ordenador, `0` en los demás).
- `#mensaje-ficha-cuerpo` es la **caja de medida**: su alto lo da la composición y **no depende del tamaño de letra de su contenido** (`min-height: 0`, `overflow: hidden`, fila o `flex` acotados); así `scrollHeight > clientHeight` significa "no cabe".
- `data-traduccion="sustituye"`: `#mensaje-texto` oculto, `#mensaje-traduccion` en su lugar **sin `line-clamp`**; en móvil la ficha toma alto del mapa hasta el mínimo de este (120 px). `data-compacta="1"`: se ocultan a la vista `#mensaje-revelacion-zona`, `#mensaje-cuenta` y `#mensaje-distancia` (la distancia sigue en la etiqueta del mapa); `data-compacta="2"`: además `.mensaje-ficha-cabecera`. **Los dos créditos (frase original y traducción) se ven siempre** que se vea la traducción (condición de la licencia). `data-desborde="si"`: la caja de medida se desplaza por dentro (`overflow-y: auto`), nunca la página (solo puede pasar fuera de los tamaños admitidos, 18c.6.3).

### 18c.5.4 Crédito de la traducción

`#mensaje-traduccion-credito` (y `#ficha-mensaje-traduccion-credito`), con nodos, a partir de `creditoTraduccion(traduccion, idioma)`:
- `mensaje.traduccion_credito` ("Traducción de Tatoeba" / "Translation from Tatoeba"), siempre en singular;
- " · " y, por cada entrada (frase de destino), un `<a>` con el **autor** como texto, `href = URL_TATOEBA_FRASE + id` (el id de la **frase de destino**), `aria-label = rellenar(mensaje.traduccion_credito_aria, {id, autor})`, separados por ", " (un autor puede repetirse);
- " · " y la licencia como en 18.10.1 (cada nombre, un `<a>` a `URL_CC_BY_2_FR` o `URL_CC0` con `aria-label = mensaje.licencia_aria`);
- si `indirecta`: " · " y `mensaje.traduccion_indirecta` ("traducción indirecta, a través de otro idioma") [DP-195]. No se nombra la lengua pivote ni se enlaza la frase intermedia (no se muestra su texto).
- Ejemplo: «Traducción de Tatoeba · ejemplo_es · CC0 1.0 · traducción indirecta, a través de otro idioma».
- Enlaces `target="_blank"`, `rel="noopener noreferrer external"`, solo a las tres URL constantes de 18.10.1 (`validar` no cambia en esto).

### 18c.5.5 Accesibilidad

- Patrón de **divulgación**: `aria-expanded` (no `aria-pressed`: el botón muestra u oculta una región) y `aria-controls`. El foco se queda en el botón al pulsarlo (en `sustituye` el botón no se mueve).
- Anuncio en `#mensaje-anuncio`: `mensaje.anuncio_traduccion` al mostrarla y `mensaje.anuncio_original` al volver. La traducción no está dentro de `#mensaje-revelacion` (`role="status"`), así que no se vuelve a leer toda la revelación.
- Orden de Tab en la revelación de un real (el del DOM): volver → enlaces del crédito de la traducción (si se ve; están en la caja de medida, antes del botón) → botón de traducción → enlaces del crédito de la frase → mapa → + → − → Siguiente. El foco inicial de la revelación sigue en "Siguiente mensaje" / "Ver resultado".
- `#mensaje-traduccion-texto` empieza por "Traducción:" / "Translation:" solo para lectores; el elemento no lleva `lang` (ya está en el idioma de `<html lang>`).

### 18c.5.6 Textos (cronista; amplía 18.8.1) [DP-194]

| Clave | `en` | `es` | Estado | Dónde |
|---|---|---|---|---|
| `mensaje.ver_traduccion` | Show translation | Ver traducción | **exacto** | main.js |
| `mensaje.ocultar_traduccion` | Hide translation | Ocultar traducción | propuesta | main.js |
| `mensaje.ver_original` | Show original | Ver original | propuesta | main.js |
| `mensaje.traduccion_etiqueta` | Translation: | Traducción: | propuesta | plantilla (solo lectores) |
| `mensaje.traduccion_credito` | Translation from Tatoeba | Traducción de Tatoeba | `es` exacto | main.js |
| `mensaje.traduccion_credito_aria` | Translation {id} by {autor} on Tatoeba (opens in a new tab) | Traducción {id} de {autor} en Tatoeba (se abre en otra pestaña) | propuesta | main.js |
| `mensaje.traduccion_indirecta` | indirect translation, via another language | traducción indirecta, a través de otro idioma | propuesta | main.js |
| `mensaje.traduccion_inventado` | This text means nothing: it's a forgery. | Este texto no significa nada: es una falsificación. | **exacto** | main.js |
| `mensaje.anuncio_traduccion` | Translation shown | Traducción a la vista | propuesta | main.js |
| `mensaje.anuncio_original` | Original text shown | Texto original a la vista | propuesta | main.js |
| `creditos.mensajes_intro` | (18c.9) | (18c.9) | propuesta | creditos.mjs |

Límites: los tres textos del botón ≤ 22 caracteres; `traduccion_indirecta` ≤ 50. `mensaje.traduccion_inventado` dice «falsificación», pero es un texto que pone main.js tras responder, nunca un id, una clase ni un `data-*`.

---

## 18c.6 Composición sin deslizar con la traducción y ajuste de letra [D-370]

Sustituye a 18.4.7 punto 6, a la reserva R13 de 18.6.6 ("CJK de 250 grafemas … puede deslizarse por dentro de la ficha") y a R79.

### 18c.6.1 Algoritmo `ajustarLetra`

Con `tamaños(a, b)` = `a, a + paso, …, b` (múltiplos de `paso` desde `a`; si `max < min`, se toma `max = min`):
1. Con `il0 = interlineados[0]`: si `cabe(max, il0)` → `{tamano: max, interlineado: il0, cabe: true}`.
2. Búsqueda binaria del mayor `t` de `tamaños(min, max)` con `cabe(t, il0)` (se supone monótono: si cabe con `t`, cabe con menos). Si hay → resultado.
3. Para cada `il` de `interlineados[1…]`, en orden: si `cabe(min, il)` → `{min, il, true}`.
4. Con el último interlineado, búsqueda binaria del mayor `t` de `tamaños(suelo, min − paso)` que cabe → resultado.
5. Si no: `{tamano: suelo, interlineado: último, cabe: false}`.

Como mucho unas 14 llamadas a `cabe`. En main.js, `cabe(t, il)` pone `font-size: t px` y `line-height: il` en el elemento (o los elementos) y devuelve `cuerpo.scrollHeight <= cuerpo.clientHeight + 1 && cuerpo.scrollWidth <= cuerpo.clientWidth + 1` con `cuerpo = #mensaje-ficha-cuerpo`; al terminar aplica el resultado devuelto. **Suelo legible: 10 px** (por debajo de los mínimos cómodos de 18.6.6, solo para los textos más largos).

### 18c.6.2 Qué se ajusta en cada momento

| Momento | Qué se mide | Rango |
|---|---|---|
| `responder` (texto presentado) | `#mensaje-texto` | `--letra-max` → `--letra-min` → suelo 10 px. Si `cabe: false` → `data-desborde="si"`. |
| `revelacion`, traducción no visible | `#mensaje-texto` | Con `--recorte > 0` (móvil, apaisado bajo) no se ajusta: tamaño `--letra-min` y `line-clamp` (como hoy). Con `--recorte = 0` (ordenador), como en `responder`. |
| `revelacion`, botón «Ver traducción» | — | 1) Si `--traduccion-debajo = 1`: `data-traduccion="debajo"` y se ajustan **juntos** original y traducción (la traducción a `max(10, redondeo a 0,5 de 0,85 × t)`), con `suelo = --letra-min` del original e interlineados `[1.5, 1.4]`. Si cabe, queda así. 2) Si no (o en móvil y apaisado bajo, siempre): **`data-traduccion="sustituye"`** (el original se oculta y la traducción va en su lugar) y se ajusta la traducción sola: `--letra-max` → `--letra-min` → 10 px. Si no cabe: `data-compacta="1"` y se repite; si no, `"2"` y se repite; si aun así no, `data-desborde="si"`. |
| «Ocultar traducción» / «Ver original» | — | `data-traduccion="no"`, `data-compacta="0"`, `data-desborde="no"` y se vuelve a ajustar el original como en la fila de `revelacion`. |

**Reajuste** (se repite la fila que toque, agrupado en un `requestAnimationFrame` y sin reentrar):
- al pintar el texto tras cargar su `FontFace` (o tras los 8 s de espera) y antes de `MENSAJE_PINTADO`;
- `ResizeObserver` sobre `#mensaje-ficha-cuerpo` (cubre `resize`, giro, carga de las fuentes de la interfaz, entrada en la revelación y cambios del resto de la composición); se ignoran cambios < 1 px;
- al mostrar u ocultar la traducción y al repintar textos por idioma.

Los estilos en línea se quitan al salir de la pantalla `mensaje`.

### 18c.6.3 Criterio (sustituye la reserva de R24 para el texto) [D-377]

En **360x640, 390x844, 640x360, 1280x720 y 1920x1080**, con los textos de 250 grafemas (latino, cirílico, árabe, devanagari, **CJK incluido**) y con una traducción sintética de 400 grafemas y 3 autores, en `responder` y en la revelación con la traducción a la vista: la página no se desplaza, `data-desborde="no"`, el texto (o la traducción) se ve entero sin desplazamiento interno, los dos créditos y los botones se ven enteros (≥ 44 px) y nada se solapa. `data-desborde="si"` solo se admite por debajo de 360x640 o de 640x360 (fuera de los tamaños admitidos). **Prueba automática** de este encargo: solo Chromium a **390x844 y 640x360** (18c.13); los otros tres tamaños los revisa el perito-visual con capturas a mano en la tarea 237 (obligación de diseño, sin prueba automática en este encargo). El modo `debajo` solo se da en ordenador.

---

## 18c.7 No fugas [D-371]

- **Datos**: la traducción solo existe ofuscada en `data/mensajes/{n}.json`, en un bloque de longitud fija igual para las 5 posiciones; nada de ella en claro en ningún otro archivo publicado.
- **Descifrado**: solo en `transicionMensaje` (al responder o al reanudar una ausencia) y en la ficha del resultado; main.js nunca llama a `desofuscarTraduccionMensaje` fuera de abrir una casilla del resultado. Nunca se descifra la traducción de otro mensaje, ni la de un mensaje sin responder, ni la de días de hoy o futuros fuera de su partida.
- **Estado**: `traduccion` es `null` fuera de la revelación; `JSON.stringify(estado)` en `responder` no contiene ningún texto de traducción del caso.
- **DOM**: en `responder`, `#mensaje-traduccion-frase`, `#mensaje-traduccion-credito` y `#mensaje-traduccion-nula` están vacíos; ningún atributo dice si hay traducción; el botón está `hidden` y sin texto. `data-traduccion="no"` y `data-compacta="0"` siempre en `responder`.
- **Almacén**: sin cambios (ni textos ni `verTraduccion`).
- **Red**: nada nuevo (la traducción va en el archivo del día, que ya se pide entero).
- **Consola de las herramientas**: nunca textos de traducción, autores ni pivotes (solo recuentos).
- **`validar`** (18c.11): ningún archivo publicado fuera de `data/mensajes/` contiene en claro los primeros 40 grafemas de una traducción unida de ≥ 40 grafemas (ni escapada como HTML); cada bloque de traducción se descifra y corresponde a su ficha.

---

## 18c.8 Página de revisión (amplía 17.8) [D-372]

- Por cada **real**: bajo el texto, una tabla por frase de origen (en orden) con: el texto de la frase de origen (con su fuente), su id, autor y licencia; y, para **en** y **es**, el texto de la traducción, su id, autor, licencia y **"directa"** o **"por cadena, vía {X} n.º {idIntermedia}"** (o "el texto ya está en esta lengua"). Debajo, la traducción unida tal como la verá el jugador en cada idioma, en cursiva.
- Por cada **inventado**: la frase fija en los dos idiomas.
- Aviso, en la cabecera del día, si algún mensaje lleva traducciones por cadena.
- Todo escapado; sin JS ni peticiones (como hoy). La huella de la propuesta cubre las traducciones.
- `LISTA_REVISION_MENSAJES` gana, **al final** (punto 8, sin renumerar los demás): «La traducción al inglés y al español de cada texto real corresponde al texto, frase a frase, y está bien escrita.»

`propuesta.json`: cada mensaje gana `traduccion` (en claro, el JSON de 18c.3.2) y cada fragmento sus frases con texto (18c.2.2). `--revisado` y `--ejemplo` escriben `traducciones[i]` con `ofuscarTraduccionMensaje` (relleno de `crypto`), con la misma función común de escritura (18.11.1).

---

## 18c.9 Créditos (amplía 17.10 y 18.10) [D-373]

- Revelación: dos créditos de Tatoeba, el de la frase (18.10.1, sin cambios) y el de la traducción (18c.5.4).
- Página de créditos (solo con lanzamiento, 18.10.2): la entrada de Tatoeba en `FUENTES_MENSAJES` dice también que las traducciones son frases de Tatoeba; `creditos.mensajes_intro` (cronista, propuesta):
  - en: "The real messages are sentences from Tatoeba by their authors (CC BY 2.0 FR; some CC0 1.0). Once you answer, each real message shows its author with a link to the sentence and, on request, its English or Spanish translation, also from Tatoeba, with its own author and license; some translations are indirect, through a third language. Changes: some messages join two or three sentences; spacing and Unicode form are normalised. Made-up texts are generated from a statistical model of Tatoeba sentences."
  - es: "Los mensajes reales son frases de Tatoeba de sus autores (CC BY 2.0 FR; algunas, CC0 1.0). Al responder, cada mensaje real muestra su autor con un enlace a la frase y, si la pides, su traducción al inglés o al español, también de Tatoeba, con su autor y su licencia; algunas traducciones son indirectas, a través de un tercer idioma. Cambios: algunos mensajes unen dos o tres frases; se normalizan los espacios y la forma Unicode. Los textos inventados salen de un modelo estadístico de frases de Tatoeba."
- Sin lanzamiento, la página de créditos sigue idéntica byte a byte (criterio 539).
- Archivo de la fase 3 (17.11): con la ficha **y la traducción** basta; listará también los autores de las traducciones.

---

## 18c.10 Contenido y «Cómo jugar» hasta el lanzamiento [D-374]

Regla del usuario: **el título y el contenido publicados de «Cómo jugar» (y de las demás páginas de contenido) no cambian hasta el lanzamiento**; todo lo nuevo del reto va condicionado a la fecha.

**Lo que revierte el cronista** en `herramientas/contenido/{en,es}/como_jugar.html` (y comprueba igual en `sobre.html`, `preguntas.html`, `privacidad.html` y `cookies.html`), comparando con `git show main:herramientas/contenido/{en,es}/<archivo>`:
1. `titulo:`, `descripcion:` y `h1:` vuelven **exactamente** a los de `main`. Hoy la rama tiene `titulo: Cómo jugar: reglas de los retos diarios` / `How to play: rules of the daily challenges`: si en `main` es distinto, el de `main` vuelve a `titulo:` y el de la rama pasa a **`titulo_mensaje:`** (nuevo, 18c.10.1). Igual con `h1:` → `h1_mensaje:` si cambió. `descripcion_mensaje:` ya existe y se queda.
2. Todo párrafo o línea **fuera** de las marcas que no esté en `main` se quita o se mete en `<!-- solo-mensaje -->`. En concreto, el párrafo «Un cuarto reto, Mensaje interceptado, llegará pronto…» / «A fourth challenge, Intercepted message, is coming soon…»: si está en `main`, se deja pero entre **`<!-- sin-mensaje -->` y `<!-- /sin-mensaje -->`** (desaparece al lanzar); si no está en `main`, se quita.
3. Lo nuevo de este encargo, solo dentro de `solo-mensaje`: en «Después de responder», una frase: «En Mensaje interceptado, en los mensajes reales, "Ver traducción" muestra su traducción de Tatoeba; en los inventados, un aviso de que el texto no significa nada.» (y su versión en inglés); en `preguntas.html`, si cabe, una pregunta «¿De dónde salen las traducciones?».
4. `modificado` no se toca hasta publicar (18.8.2).

### 18c.10.1 `paginas.mjs` (archivero; amplía 18.11.2)

- Front matter: **`titulo_mensaje:`** y **`h1_mensaje:`** opcionales, como `descripcion_mensaje:`: con lanzamiento sustituyen a `titulo:` y `h1:`; sin él se ignoran. Mismas comprobaciones de longitud que `titulo:` y `h1:`.
- Bloques **`<!-- sin-mensaje -->` … `<!-- /sin-mensaje -->`**: lo contrario de `solo-mensaje`: sin lanzamiento se quitan solo las marcas; con lanzamiento se quita el bloque entero. Mismas reglas (marca sola en su línea, sin anidar, emparejadas, y sin anidar un tipo dentro del otro); error con archivo y línea.
- **Comprobación de entrega** (archivero, tarea 242): sin lanzamiento, `en/how-to-play/index.html` y `es/como-jugar/index.html` (y las demás páginas de contenido) son **idénticos byte a byte** a los de `main`; si alguno difiere por un cambio ajeno al reto, se lista y se justifica en `DECISIONES.md`.

---

## 18c.11 `validar` (amplía 17.9 y 18.11.4)

Errores (con y sin `--estricto`):
1. `validarDiaMensajes` versión 2 (18c.3.3); un archivo de versión 1 es error.
2. Cada `traducciones[i]` se descifra (`desofuscarTraduccionMensaje ≠ null`) y `traduccionCorresponde(traduccion, ficha)` con la ficha de la misma posición.
3. **No fugas**: la búsqueda de 17.9 punto 5 (y del ajuste de la tarea 212: raíz, `en/`, `es/`, `js/`, `data/` salvo `data/mensajes/`, `herramientas/`, también escapado como HTML) incluye los primeros 40 grafemas de cada traducción unida (en y es) de ≥ 40 grafemas.
4. `herramientas/contenido/`: marcas `sin-mensaje` emparejadas y sin anidar (como `solo-mensaje`), y ninguna mezcla de las dos.

Sin cambios: URL externas (las tres constantes), nombres neutros (los ids nuevos `mensaje-traduccion*` y `ficha-mensaje-traduccion*` no contienen palabras prohibidas), nada sin fecha.

---

## 18c.12 Decisiones del usuario sobre la fase 2 (cerradas el 2026-12-19) [D-376]

| DP | Decisión del usuario |
|---|---|
| DP-175 | **Cerrada**: `data/mapa.json` se queda publicado sin fecha. |
| DP-177 | **Cerrada**: recargar, cerrar o volver a la portada con un mensaje a la vista cuenta como ausencia (más de 3 s → 0). |
| DP-180 | **Cerrada**: con 5.000, sello «PLENO» con estrellas y todo dorado. |
| `mensaje.ayuda` (es) | **Cerrada**: se queda el texto literal largo, con la excepción de longitud (≤ 120) de `tests/textos.test.mjs`; el cronista cambia el comentario «pendiente de decisión del usuario» por la referencia a D-376. |
| «Cómo jugar» | **Cerrada**: título y contenido publicados sin cambios hasta el lanzamiento (18c.10). |
| Textos largos | **Cerrada**: la letra se reduce sola para que quepan siempre sin desplazamiento, también a 640x360 (18c.6). |
| DP-176, DP-178, DP-179, DP-181 a DP-189 | **Cerradas con su opción por defecto** (la descrita en `DECISIONES.md`). DP-185: los textos «propuesta» de 18.8.1 se quedan. |

---

## 18c.13 Criterios de aceptación (8.58)

### Herramientas (archivero; node --test con fixtures sin red)
555. Descargas: con listados de prueba, `listaArchivos` añade `L-eng`, `L-spa` y `L-X` (X de `PIVOTES`, X ≠ L) solo si el listado los declara con ≥ 60 bytes; `leerListado` reconoce `{iso}-{iso}_links.tsv.bz2`; todas las URL son de `https://downloads.tatoeba.org/exports/per_language/`; un archivo de más de 200 MB → error; el manifiesto guarda URL, fecha, tamaño y SHA-256; repetir la descarga con el mismo SHA-256 no baja nada.
556. `leerEnlaces`: lee dos columnas enteras desde un bz2 de prueba; una línea con tres columnas, con texto o con un id 0 → error "ha cambiado su formato"; CRC roto → error.
557. Resolución (fixture con `lit`, `eng`, `spa`, `fra`): una frase con dos inglesas directas (autor nativo y no nativo) elige la nativa; con empate de todo, la de menor id; sin española directa y con `lit → eng → spa`, toma la cadena con `via: ['eng', id]`; una española directa con etiqueta `@check` o revisión −1 se descarta y se usa la cadena; una de destino sin autor o de más de 300 grafemas se descarta; una que solo se alcanza con 3 saltos → no traducible; `cc0` = 1 solo para las del archivo CC0; un mensaje en `eng` lleva `en: null`; dos frases de un fragmento con la misma mejor traducción → la segunda toma la siguiente o el fragmento no sale.
558. Fragmentos: todos llevan traducción de cada frase, en orden, en `en` y `es` (salvo la lengua propia); traducción unida ≤ 400 grafemas y JSON ≤ 1.534 bytes; uno que pasaría de 400 no se produce, cuenta en `fragmentos_largos` y sus frases quedan libres; ninguna frase no traducible entra en un fragmento; `frases[k].texto` unidas = `texto`.
559. Elegibilidad: un idioma con 25 frases utilizables y 19 traducibles → no elegible, motivo `sin_traduccion`; con 20 traducibles y 3 fragmentos → elegible; las mezclas de inventados solo usan elegibles; el corpus de inventados no cambia por la traducción; `--banco` resume sin imprimir textos ni nombres.
560. Informe de la tarea 234 con los 5 puntos de 18c.2.3, y la regla de parada aplicada.

### `js/mensaje.js`, datos (archivero; `tests/mensaje-datos.test.mjs`)
561. `traduccionMensajeValida` acepta los dos ejemplos de 18c.3.2 y rechaza: clave de más, `v: 2`, 4 entradas, `en` y `es` de longitudes distintas, texto con `\n` o con espacio final, 301 grafemas, unida de 401, autor `'a b'`, `cc0: 2`, `via: ['en', 1]`, `via: ['eng', 0]`, `via` con `'eng'` en `en`, ids repetidos en una lengua, JSON de 1.535 bytes.
562. `traduccionCorresponde`: inventado con dos `null` → verdadero; inventado con una lista → falso; `FICHA_EJEMPLO_TATOEBA` con `TRADUCCION_EJEMPLO` → verdadero; con dos entradas → falso; ficha `i: 'eng'` con `en` no nulo → falso; `i: 'spa'` con `es: null` y `en` de su longitud → verdadero; id de traducción igual al de `ficha.s` → falso.
563. `ofuscar/desofuscarTraduccionMensaje`: ida y vuelta en 300 casos (1 a 3 frases, directas y por cadena, `null` en una lengua, inventados); todos los bloques miden 2.048 caracteres; con otro `n`, otra posición u otra clave → `null` o distinto; un bloque de texto o de ficha descifrado como traducción → `null` (y al revés); basura → `null` sin lanzar; traducción no válida → `TypeError` al ofuscar. Vectores de 18c.3.4 fijados; los de D-321 siguen dando lo mismo.
564. `validarDiaMensajes`: acepta el ejemplo de versión 2; rechaza versión 1, sin `traducciones`, con 4, con un bloque de 2.047 o con un `=` final.

### Flujo, revisión, páginas y validar (archivero)
565. Propuesta y publicación: cada mensaje de `propuesta.json` lleva `traduccion`; cambiar un carácter de una traducción → error de huella; `--revisado` (raíz temporal) y `--ejemplo` escriben archivos versión 2 cuyas traducciones descifradas son idénticas a las de la propuesta; los inventados llevan `{"v":1,"en":null,"es":null}`; los 15 bloques de cada archivo miden lo de 18c.3.3 sin depender del tipo; `--ejemplo` sigue sin tocar `data/`, `fonts/`, el banco ni `propuesta.json` (511).
566. Página de revisión: para cada real, cada frase con su traducción en y es, id, autor, licencia y "directa" / "por cadena, vía …"; la unida en cursiva; inventados con la frase fija; todo escapado (prueba con `<b>` en una traducción); la lista tiene 8 puntos y el último es el de 18c.8.
567. `validar` (raíz temporal): error con un día versión 1, con una traducción que no se descifra, con una que no corresponde a su ficha y con una traducción de ≥ 40 grafemas en claro en una página o en `data/`; marcas `sin-mensaje` desemparejadas → error; `npm run validar -- --estricto` sin errores en el repositorio real.
568. `paginas.mjs`: sin `lanzamientos.mensaje`, se usan `titulo:` y `h1:` y se quitan las marcas `sin-mensaje` (su contenido se queda); con él, `titulo_mensaje:` y `h1_mensaje:` sustituyen y el bloque `sin-mensaje` desaparece; marcas mal formadas → error con archivo y línea.
569. `creditos.mjs`: sin lanzamiento, páginas idénticas byte a byte; con lanzamiento, la introducción y la entrada de Tatoeba mencionan las traducciones.

### `js/mensaje.js` y `js/juego.js`, juego (agente-de-campo; `tests/mensaje-juego.test.mjs`, `tests/juego.test.mjs`)
570. `transicionMensaje`: `MENSAJE_CONFIRMAR` en un real → `traduccion` igual a la de prueba y `verTraduccion: false`; en un inventado → `traduccion: null`; real con bloque de traducción roto o que no corresponde → `traduccion: null` y la revelación sigue (no `null` de error); `VOLVIO` 3001 → `traduccion` descifrada; `MENSAJE_TRADUCCION` en revelación de un real alterna y en `responder`, en un inventado, sin traducción o con otro reto → el mismo objeto; `SIGUIENTE` las pone a `null`/`false`; `MAPA_LISTO` con `revelar` descifra la traducción.
571. No fugas en el estado (amplía 530): en `responder` de cada mensaje, `JSON.stringify(estado)` no contiene ningún texto de traducción (en ni es) de ninguno de los 5 ni la frase fija de los inventados; `traduccion` es `null`; en `resultado`, `traduccion` es `null`.
572. `textoTraduccion` y `creditoTraduccion`: unidas con espacio; `null` con la lengua `null` y con inventados; licencias `CC BY 2.0 FR`, `CC0 1.0` y mixta; `indirecta` verdadero con una sola entrada por cadena.
573. `ajustarLetra` con predicados falsos: todo cabe → `max`; cabe hasta 17,5 → 17,5 (paso 0,5); no cabe en el rango pero sí con interlineado 1,35 en `min` → `{min, 1.35}`; solo cabe a 12 con 1,3 → 12; nada → `{10, 1.3, cabe: false}`; nunca más de 16 llamadas; `max < min` se trata como `max = min`.

### Navegador (solo **Chromium**, **390x844 y 640x360**, `en` y `es`; lote de `--ejemplo` y casos de prueba por `page.route` con bloques generados con `ofuscar…Mensaje`)
574. **Antes de responder**: en `responder` de cada mensaje, ni el texto ni los atributos de `#app` contienen ningún texto de traducción del caso ni la frase fija de los inventados; `#mensaje-traduccion-frase`, `#mensaje-traduccion-credito` y `#mensaje-traduccion-nula` vacíos; el botón con `hidden`; `data-traduccion="no"`; ninguna petición nueva respecto a la fase 2.
575. **Real**: tras confirmar, «Ver traducción» / «Show translation» visible; al pulsarlo, la traducción del idioma de la interfaz en cursiva (`font-style: italic`, color calculado `rgb(74, 68, 54)` o el que fije el perito con ≥ 4,5:1), el crédito «Traducción de Tatoeba · ‹autor› · CC BY 2.0 FR» con enlace a `https://tatoeba.org/en/sentences/show/{id de la traducción}` (`target="_blank"`), `aria-expanded="true"`, anuncio `mensaje.anuncio_traduccion`; en los dos tamaños, `data-traduccion="sustituye"` y el botón dice «Ver original» / «Show original»; al pulsarlo vuelve el original, `aria-expanded="false"` y anuncio `mensaje.anuncio_original`. El crédito de la frase original sigue visible mientras se ve la traducción.
576. **Cadena y varias frases**: con un caso de 3 frases y una traducción por cadena, el crédito lista los 3 autores y termina en «traducción indirecta, a través de otro idioma».
577. **Inventado**: sin botón; la frase fija exacta en `es` y en `en`, en cursiva; también en la revelación de una ausencia.
578. **Mensaje en la lengua de la interfaz**: un real con `ficha.i = 'eng'` no tiene botón en `en` y sí en `es` (con la traducción española).
579. **Composición** (sustituye 549 en lo que toca al texto, en estos dos tamaños): textos de 250 grafemas en latino, cirílico, árabe, devanagari y **CJK** en `responder` y en la revelación (sin traducción y con una traducción de 400 grafemas y 3 autores): `scrollHeight ≤ innerHeight` de la página, `data-desborde="no"`, la caja de medida sin desbordar (sin la antigua reserva CJK de 640x360), botón de traducción y "Siguiente" enteros y ≥ 44 px, `font-size` calculado ≥ 10 px. Capturas en `capturas/mensajes/interfaz/{ancho}x{alto}-{idioma}-traduccion-{estado}.png`.
580. **Reajuste**: con el texto CJK presentado, pasar de 390x844 a 640x360 y volver deja el texto entero en los dos (sin recargar); mostrar la traducción a 640x360 y pasar a 390x844 la mantiene entera.
581. **Ficha del resultado**: la casilla de un real muestra «Ver traducción» y, al pulsarla, la traducción debajo con su crédito; la de un inventado, la frase fija; al cerrar el diálogo, sus elementos de traducción quedan vacíos y con `hidden`.
582. **Almacén**: tras ver traducciones, `localStorage` no contiene ningún texto de traducción ni `verTraduccion`; recargar en la revelación lleva al mensaje siguiente sin traducción a la vista.
583. `npm test` y `npm run validar -- --estricto` sin errores; lote regenerado con `npm run mensajes -- --ejemplo`; pruebas de navegador con `SOLO=chromium TAMANOS=390x844,640x360` (variable nueva `TAMANOS`, por defecto los cinco).

### Textos y contenido (cronista; `tests/textos.test.mjs`)
584. Las claves de 18c.5.6 existen en `en` y `es` con los mismos marcadores; los "exacto" son exactos; límites de 18c.5.6; el comentario de `mensaje.ayuda` remite a D-376.
585. `como_jugar.html` (en y es): `titulo:`, `descripcion:` y `h1:` iguales a los de `main`; lo nuevo, solo en `solo-mensaje`; el aviso de «próximamente», si está en `main`, entre `sin-mensaje`. (Revisión de asuntos-internos con `git diff main`.)

---

## 18c.14 Plan de tareas (9.26)

Orden pedido: inspector-jefe → archivero → perito-visual → cronista → agente-de-campo → asuntos-internos, de uno en uno; el archivero vuelve al final (242) porque solo él ejecuta `npm run paginas`/`creditos` y hace commit de lo generado. Una tarea = un commit en la rama, **sin merge a `main`**.

| # | Tarea | Agente | Depende de | Criterios | Commit |
|---|---|---|---|---|---|
| 232 | Esta sección (18c); el coordinador pega los bloques de `DECISIONES.md`, `ESPECIFICACION.md` y aplica P18 (18c.16). | inspector-jefe / coordinador | — | — | `docs: spec 3.8, traducción en la revelación de Mensaje interceptado` |
| 233 | Descargas de enlaces (18c.1.1–18c.1.2): `PIVOTES`, `MINIMO_ENLACES`, `leerListado`, `listaArchivos`, `leerEnlaces`; fixtures; **ejecutar `npm run mensajes -- --descargar`** y comprobar el formato real. | archivero | 232 | 555, 556 | `feat: enlaces de traducción de Tatoeba` |
| 234 | Traducciones en el banco (18c.1.3–18c.2.2): validez, directas y cadenas, elección, fragmentos traducibles, elegibilidad, resumen; `--banco` real; **informe de 18c.2.3** al coordinador. **Parada** si se cumple la regla de DP-191. | archivero | 233 | 557–560 | `feat: solo textos con traducción en el banco de mensajes` |
| 235 | `js/mensaje.js`, parte de datos (18c.4): bloque de traducción, validación, correspondencia, día versión 2; vectores en `DECISIONES.md`. | archivero (excepción D-375) | 234 | 561–564 | `feat: bloque de traducción de data/mensajes` |
| 236 | Propuesta, `--revisado`, `--ejemplo` (versión 2), página de revisión (18c.8), `validar` (18c.11), `creditos.mjs` (18c.9, entrada de Tatoeba), `paginas.mjs` (18c.10.1); **regenerar el lote**: `npm run mensajes -- --ejemplo`. | archivero | 235 | 565–569 | `feat: traducciones en la propuesta, la revisión y validar` |
| 237 | Plantilla y CSS (18c.5.3): ficha con caja de medida, traducción, botón, frase fija, ficha del resultado, variables `--letra-*`, `--recorte`, `--traduccion-debajo`, modos `sustituye`/`debajo`, `compacta`, `desborde`; revisar a mano con capturas Chromium los cinco tamaños (estados estáticos). | perito-visual | 232 | parte de 579 | `estilo: traducción en la ficha de Mensaje interceptado` |
| 238 | Textos (18c.5.6), `creditos.mensajes_intro`, reversión de «Cómo jugar» y demás contenido (18c.10), frases nuevas solo en `solo-mensaje`, comentario de `mensaje.ayuda`; test. | cronista | 232, 236 (marcas `sin-mensaje`) | 584, 585 | `docs: textos de la traducción y Cómo jugar sin cambios hasta el lanzamiento` |
| 239 | `js/mensaje.js` (juego: `textoTraduccion`, `creditoTraduccion`, `ajustarLetra`, transición) y `js/juego.js` (caso con `traducciones`, `MAPA_LISTO`); tests. | agente-de-campo | 235 | 570–573 | `feat: traducción en el estado de Mensaje interceptado` |
| 240 | `js/main.js`: pintar traducción, crédito y frase fija; botón y anuncios; ficha del resultado; ajuste de letra (18c.6) con `ResizeObserver`, sustituyendo `ajustarTextoMensaje` y la reserva R13. | agente-de-campo | 237, 238, 239 | — | `feat: botón Ver traducción y letra ajustada en Mensaje interceptado` |
| 241 | Pruebas de navegador 574–582 (solo Chromium, 390x844 y 640x360; variable `TAMANOS`); actualizar las existentes (formato versión 2 en `page.route`, sin `reservaCjk`); capturas. | agente-de-campo | 236, 240 | 574–583 | `test: traducción y ajuste de letra en el navegador` (sin `capturas/`) |
| 242 | `npm run paginas`, `npm run creditos`, comprobación byte a byte con `main` (18c.10.1), `npm test`, `npm run validar -- --estricto`; commit de lo generado. | archivero | 241 | 583 | `datos: páginas regeneradas sin cambios del reto` (si no hay cambios, sin commit) |
| 243 | Revisión de 555–585, de 18c.7 (no fugas) y de 18.12 con las traducciones. | asuntos-internos | 242 | — | — (no edita) |
| 244 | Usuario: DP-190 a DP-196, revisar traducciones en `capturas/mensajes/ejemplo/revision.html` y probar en local (`npx serve`, `http://localhost:3000/es/?probar=mensaje&fecha=2026-12-21`). | usuario | 243 | — | — |

**Tests existentes que cambian**:
- `tests/mensaje-datos.test.mjs`: ejemplos de `validarDiaMensajes` (versión 1 → 2 con `traducciones`); nuevos de 561–564. Los vectores de texto y ficha no cambian.
- `tests/mensaje-tatoeba.test.mjs` y `tests/mensaje-fuentes.test.mjs`: listados con archivos de enlaces, `leerEnlaces`, `leerFrases` con `base`; fixtures nuevas en `tests/fixtures/mensajes/tatoeba/` (`lit-eng`, `lit-spa`, `lit-fra`, `fra-eng`, `fra-spa`, `eng-spa`, exports mínimos de `eng` y `spa`).
- `tests/mensaje-banco.test.mjs`: fragmentos solo traducibles, `frases[k].texto`, motivo `sin_traduccion`, campos nuevos.
- `tests/mensaje-seleccion.test.mjs` y `tests/mensaje-inventar.test.mjs`: bancos de prueba con `traducciones` en los fragmentos (sin cambio de reglas).
- `tests/mensaje-flujo.test.mjs`: propuesta con `traduccion`, días versión 2, huella, `--ejemplo`.
- `tests/mensaje-validar.test.mjs`: reglas de 18c.11; días de prueba versión 2.
- `tests/mensaje-creditos.test.mjs`: introducción y Tatoeba con lanzamiento.
- `tests/paginas.test.mjs`: `titulo_mensaje`, `h1_mensaje`, `sin-mensaje`.
- `tests/mensaje-juego.test.mjs`, `tests/juego.test.mjs`, `tests/mensaje-estado.test.mjs`: `traducciones` en el caso, `traduccion`/`verTraduccion`, `MENSAJE_TRADUCCION`, no fugas.
- `tests/textos.test.mjs`: claves nuevas, comentario de `mensaje.ayuda`.
- `tests/navegador-mensaje.test.mjs`: casos de `page.route` en versión 2, quitar `reservaCjk` (las líneas de la reserva R13), variable `TAMANOS`, pruebas nuevas.
- Sin cambios: `mensaje-geo`, `mensaje-mapa`, `mapa`, `mensaje-almacen`, `mensaje-compartir`, `mensaje-nombres`, `compartir*`, `almacen`.

---

## 18c.15 Riesgos

- **R85. Pérdida de idiomas**: muchas lenguas pequeñas de Tatoeba solo enlazan con el ruso, el francés o el alemán; sin traducción al inglés y al español por ≤ 2 saltos quedan fuera. Se mide en el informe (18c.2.3) y se decide con DP-191.
- **R86. Calidad de las cadenas**: dos saltos pueden desviar el sentido. Mitigación: directas siempre primero, aviso «traducción indirecta» y punto 8 de la lista de revisión (lo revisa el usuario).
- **R87. Desfase de exports**: los archivos de enlaces y de frases son de semanas distintas; enlaces sin frase se ignoran (puede perder alguna traducción, nunca inventarla).
- **R88. Suelo de 10 px**: un texto CJK muy largo a 640x360 puede quedar a 10–11 px; legible pero pequeño. Aceptado por la regla del usuario (sin desplazamiento).
- **R89. Bucle de `ResizeObserver`**: si la caja de medida dependiera de su contenido, el ajuste podría oscilar. Mitigación: contrato de 18c.5.3 (alto independiente del contenido), umbral de 1 px y sin reentrada.

---

## 18c.16 Cambios fuera de `docs/` (requisito P18; los aplica el coordinador en la tarea 232)

`CLAUDE.md` (sobre el texto de P17, 18.16; si P17 aún no está aplicado, se aplican juntos):
1. Punto 3 de 18.16, **vieja**: «en los reales, el crédito «Frase de Tatoeba · autor · licencia» con enlace a la frase (único enlace externo del juego, solo tras responder).» **Nueva**: «en los reales, el crédito «Frase de Tatoeba · autor · licencia» con enlace a la frase (único enlace externo del juego, solo tras responder) y el botón «Ver traducción» / «Show translation», que muestra en cursiva la traducción de Tatoeba al idioma del jugador (directa o, si no la hay, a través de otro idioma, marcada como indirecta) con su crédito «Traducción de Tatoeba · autor · licencia»; si no cabe, la letra se reduce o la traducción ocupa el lugar del texto con un botón para volver; en los inventados, «Este texto no significa nada: es una falsificación.» / «This text means nothing: it's a forgery.». El tamaño de letra del texto se reduce solo para que quepa siempre sin desplazamiento.»
2. Estructura, `data/`: **añadir** al final del punto de `data/`: «data/mensajes/{n}.json (versión 2) lleva, por mensaje, el texto, la ficha y la traducción en tres bloques ofuscados de longitud fija. Solo entran textos reales cuyas frases tienen traducción de Tatoeba al inglés y al español (directa o con un idioma intermedio).»
3. Anti-trampas, punto 12 de 18.16, **vieja**: «tienen nada de la ficha hasta responder» **Nueva**: «tienen nada de la ficha ni de la traducción hasta responder».
4. Agentes, archivero: **añadir**: «En la traducción de Mensaje interceptado (spec 18c) escribe además la parte de datos de js/mensaje.js (bloque de traducción y formato del día).»

`.claude/agents/`: `archivero.md` (enlaces de Tatoeba, regla de parada del informe, parte de datos de `js/mensaje.js` en la tarea 235, `sin-mensaje`, `titulo_mensaje`/`h1_mensaje`, comprobación byte a byte con `main`); `perito-visual.md` (caja de medida y variables `--letra-*`); `agente-de-campo.md` (traducción solo en la revelación, `ajustarLetra`, pruebas con `TAMANOS`); `cronista.md` (contenido sin cambios hasta el lanzamiento, `sin-mensaje`); `asuntos-internos.md` (criterios 571, 574, 585).

---

## Pegar en DECISIONES.md

```markdown
### 2026-12-19 · Versión 3.8: traducción en la revelación de Mensaje interceptado y decisiones de la fase 2 (pedido del usuario; sube versión)

- Textos literales del usuario: usar los enlaces de traducción de Tatoeba y elegir solo textos cuyas frases tengan traducción al español y al inglés (directa o, si no, por una cadena de traducciones, marcándolo), guardando autor y licencia; informar de cuántos idiomas y alfabetos quedan y del margen de la ventana de 45; en la revelación de un real, botón "Ver traducción" / "Show translation" bajo el texto, con la traducción al idioma de la interfaz (cursiva, gris oscuro) y su crédito "Traducción de Tatoeba · <autor> · CC BY 2.0 FR", sin scroll en todos los tamaños (si no cabe, la ficha reduce la letra o la traducción ocupa el lugar del original con un botón para volver); en un inventado, "Este texto no significa nada: es una falsificación." / "This text means nothing: it's a forgery."; la traducción nunca disponible antes de responder (DOM ni datos descifrados) y añadida a las comprobaciones de no fugas; traducción también en la página de revisión. Decisiones: data/mapa.json publicado; PLENO dorado con 5.000; recargar, cerrar o volver con un mensaje a la vista es ausencia; mensaje.ayuda largo con la excepción; "Cómo jugar" sin cambios de título ni contenido hasta el lanzamiento; letra reducida automáticamente para que los textos largos quepan siempre sin scroll, también a 640x360; el resto de DP-175 a DP-189 por defecto. Pruebas de navegador solo en Chromium a 390x844 y 640x360.
- D-364 · **Especificación 3.8, sección 18c** (`docs/especificacion/18c-traduccion-revelacion.md`): sube versión porque cambia lo que ve el jugador y el formato de `data/mensajes/` (versión 2). Manda sobre 17 y 18 solo en lo que toca a las traducciones y a lo que enumera. Requisito previo P18 (18c.16). Sin merge a `main`.
- D-365 · **Enlaces por pareja de idiomas** (`per_language/{L}/{L}-{X}_links.tsv.bz2`) y no el export global `links.tar.bz2` (sin lector de tar y con memoria acotada); solo de `downloads.tatoeba.org` (ningún dominio nuevo), ≥ 60 bytes, 200 MB como máximo, SHA-256 en el manifiesto. Traducción directa o por cadena de **2 saltos como máximo** con un pivote de `PIVOTES` (DP-192). Alcance: 18c.1.1, 18c.1.2, 18c.1.4.
- D-366 · **Calidad y elección de la traducción**: frase de destino del export de `eng`/`spa`, con autor, sin revisiones ni etiquetas de duda, prosa completa de 1 a 300 grafemas, licencia CC0 o CC BY 2.0 FR; sin filtro de nombres. Orden: directa, autor nativo, relación de origen, original, pivote, menor id. Cada frase del fragmento, en orden y sin repetir traducción. Alcance: 18c.1.3, 18c.1.4.
- D-367 · **Solo frases traducibles** en los fragmentos; fragmentos con traducción unida ≤ 400 grafemas por lengua (DP-196); elegible con ≥ 20 frases traducibles (DP-190) y ≥ 3 fragmentos; motivo `sin_traduccion`; inventados con el corpus de siempre y mezclas de elegibles; informe del archivero con margen de la ventana de 45 y simulación, y **regla de parada** (DP-191). Alcance: 18c.2.
- D-368 · **Tercer bloque `traducciones[i]`** de 1.536 bytes (2.048 caracteres base64) con semilla `…|mensaje-traduccion`, en las 5 posiciones; `data/mensajes/{n}.json` **versión 2** (la 1 deja de valer: no hay nada publicado); la ficha versión 2, su bloque de 1.024 bytes y los vectores de D-321 no cambian. Se descifra a la vez que la ficha. Pesa menos que ampliar la ficha (3.416 frente a 4.096 caracteres por mensaje). Alcance: 18c.3.
- D-369 · **Juego**: `mensaje.traduccion` (solo en la revelación) y `verTraduccion`, evento `MENSAJE_TRADUCCION`; botón «Ver traducción» solo en reales con traducción en el idioma de la interfaz (DP-193); frase fija en los inventados; crédito «Traducción de Tatoeba · autor · licencia» con enlace a la frase de destino y aviso de traducción indirecta (DP-195); también en la ficha del resultado (siempre debajo); `aria-expanded`; sin tecla, sin almacén y sin PNG nuevos. Alcance: 18c.5.
- D-370 · **Ajuste de letra** `ajustarLetra` (búsqueda binaria de 0,5 px entre `--letra-max` y `--letra-min`, interlineado de 1,5 a 1,3 y suelo de 10 px) sobre una caja de medida de alto fijo, con `ResizeObserver`; traducción **debajo** del original solo en ordenador y si cabe, si no **en su lugar** con «Ver original», con dos niveles de compactación de la revelación; sustituye a la reserva de desplazamiento interno R13 y a R79. Alcance: 18c.6.
- D-371 · **No fugas de la traducción**: solo ofuscada, descifrada en la transición al responder (o en la ficha del resultado), nunca en `responder`; criterios 571, 574 y 582; `validar` busca las traducciones en claro. Alcance: 18c.7, 18c.11.
- D-372 · **Página de revisión** con la traducción de cada frase en en y es (autor, licencia, directa o por cadena) y punto 8 de `LISTA_REVISION_MENSAJES`. Alcance: 18c.8.
- D-373 · **Créditos**: Tatoeba también por las traducciones (revelación, introducción y entrada de la página de créditos, solo con lanzamiento). Alcance: 18c.9.
- D-374 · **Contenido sin cambios hasta el lanzamiento**: `titulo_mensaje:` y `h1_mensaje:` en el front matter y bloques `sin-mensaje` (lo contrario de `solo-mensaje`); «Cómo jugar» vuelve al título y contenido de `main`; comprobación byte a byte con `main` antes de entregar. Alcance: 18c.10.
- D-375 · **Excepción de propiedad**: en la tarea 235 el archivero escribe la parte de datos de la traducción en `js/mensaje.js` (constantes, validación, ofuscación, `validarDiaMensajes`); el resto del archivo sigue siendo del agente-de-campo (D-361). Requiere P18.
- D-376 · **Decisiones del usuario sobre la fase 2 (cerradas)**: DP-175 (mapa publicado), DP-177 (recargar, cerrar o volver es ausencia) y DP-180 (PLENO dorado) cerradas con su opción por defecto; `mensaje.ayuda` en español con la excepción de ≤ 120 caracteres; DP-176, DP-178, DP-179 y DP-181 a DP-189 cerradas por defecto (DP-185: los textos «propuesta» se quedan); «Cómo jugar» sin cambios hasta el lanzamiento (D-374); letra automática (D-370).
- D-377 · **Pruebas de navegador de este encargo**: solo Chromium a 390x844 y 640x360 (variable `TAMANOS`); 360x640, 1280x720 y 1920x1080 los revisa el perito-visual con capturas a mano.
- Vectores de regresión del bloque de traducción: los fija el archivero en la tarea 235 (ajuste menor de D-368).

### Decisiones pendientes nuevas (3.8)

- DP-190 · El mínimo de 20 frases por idioma cuenta solo las frases con traducción al inglés y al español. Alternativa: contar las 20 sobre las utilizables y exigir la traducción solo en los fragmentos.
- DP-191 · Si el informe da menos de 180 grupos elegibles o algún día sin idiomas en la simulación, se para y se pregunta (no se relaja nada por defecto). Alternativas: más pivotes o 3 saltos, DP-190 con la alternativa, o una ventana menor.
- DP-192 · Cadenas de 2 saltos como máximo con los pivotes eng, spa, fra, deu, rus, ita, por, epo, tur, ukr, jpn y nld. Alternativa: solo eng y spa como pivotes, o 3 saltos.
- DP-193 · Un mensaje en inglés con la interfaz en inglés (o en español con la interfaz en español) no tiene botón de traducción. Alternativa: mostrar un aviso "Este mensaje ya está en tu idioma".
- DP-194 · Textos «propuesta» de 18c.5.6 (Hide translation, Show original, Translation from Tatoeba, indirect translation…) y la nueva introducción de los créditos.
- DP-195 · El aviso de cadena es genérico («traducción indirecta, a través de otro idioma»), sin nombrar el idioma intermedio. Alternativa: nombrarlo.
- DP-196 · La traducción unida de un fragmento no puede pasar de 400 grafemas por lengua (para que quepa sin scroll a 640x360); los fragmentos más largos no se usan. Alternativa: 450 con más compactación de la revelación.
```

## Pegar en ESPECIFICACION.md

Línea de cabecera (al principio del bloque de versiones, antes de la de la 3.7, que pasa a empezar por «**Cambios de la 3.7, del 2026-12-18**»):

```markdown
> **Versión 3.8, del 2026-12-19** [D-364]. Parte de la 3.7 y añade, a petición del usuario, la **traducción en la revelación de Mensaje interceptado**: solo textos reales cuyas frases tienen traducción de Tatoeba al inglés y al español, directa o por un idioma intermedio (enlaces por pareja de idiomas, 2 saltos como máximo) [D-365 a D-367], un tercer bloque ofuscado por mensaje en `data/mensajes/{n}.json` versión 2 [D-368], botón «Ver traducción» / «Show translation» con su crédito y frase fija en los inventados [D-369], letra ajustada automáticamente sin desplazamiento [D-370], no fugas, revisión, créditos y «Cómo jugar» sin cambios hasta el lanzamiento [D-371 a D-374], decisiones cerradas de la fase 2 [D-376], criterios 555–585 y tareas 232–244. Sigue sin fecha de lanzamiento y **sin merge a `main`**. Requisito previo P18 (18c.16). Detalle en `docs/especificacion/18c-traduccion-revelacion.md`.
>
```

Fila del índice (tras la de `18-mensaje-interfaz.md`):

```markdown
| `docs/especificacion/18c-traduccion-revelacion.md` | **[3.8] 18c.** Mensaje interceptado, traducción en la revelación: enlaces de Tatoeba (directa y por cadena), elegibilidad e informe del margen de 45, bloque `traducciones[i]` y `data/mensajes` versión 2, estado y evento `MENSAJE_TRADUCCION`, contrato y crédito, ajuste automático de letra (sustituye a R13), no fugas, revisión, créditos, contenido sin cambios hasta el lanzamiento, decisiones cerradas de la fase 2, criterios 555–585, tareas 232–244, riesgos R85–R89 y cambios de `CLAUDE.md` (P18). **Manda sobre 17 y 18 solo en lo que toca a las traducciones** (lista exacta al principio de 18c). |
```
