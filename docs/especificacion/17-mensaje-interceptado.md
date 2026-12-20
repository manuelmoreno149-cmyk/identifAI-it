# identifAI-it: especificación técnica, versión 3.6 · 17. Mensaje interceptado / Intercepted message

Parte de la especificación **3.6** (índice en `docs/ESPECIFICACION.md`) [D-319]. Recoge el encargo del usuario del 2026-12-14 (rama `feature/mensaje-datos`): **cuarto reto diario, Mensaje interceptado / Intercepted message** (id interno `mensaje`).

**Sube versión (3.5 → 3.6)**: es un reto nuevo con reglas propias que fija `CLAUDE.md`. Requisito previo **P16** (17.13): el coordinador aplica `CLAUDE.md`, `.gitignore` y el índice antes de la tarea 203.

**Fases**:
- **Fase 1 (esta, se implementa ya)**: solo datos y herramientas, sin interfaz. Banco privado, `data/mapa.json`, formato de `data/mensajes/`, funciones puras de `js/mensaje.js` (geodesia, puntuación, ofuscación, validación), `npm run mensajes`, página de revisión, `validar`, créditos preparados y una **revisión de PRUEBA de 7 días** que no publica nada. La tarjeta de la portada sigue «Próximamente».
- **Fase 2 (interfaz)** y **fase 3 (archivo y compartir)**: aquí solo lo que condiciona los datos (17.11). Tendrán su propia sección.

**Revisión de zonas y filtro (2026-12-18, D-345)**: portugués + Mozambique, francés + Luxemburgo, urdu = Pakistán, indonesio = Indonesia, suajili = Tanzania y Kenia; el filtro añade gentilicios (Wikidata) e idiomas oficiales de la zona.

**Segundos ajustes del usuario (2026-12-18, sin subir versión, D-341)**: ventana de 45 números (no 60); las grandes lenguas internacionales usan solo una lista manual de países; las variantes con país claro tienen su país; se descartan los textos que nombran el idioma o un país donde se habla (en cualquier lengua de CLDR); entre varios textos válidos se prefieren los originales de autor nativo. Detalle en 17.3, 17.5.3 y 17.6.5.

**Ajustes del usuario (2026-12-14, sin subir versión)**: los textos salen de **Tatoeba** y no de la UDHR (desactivada, código conservado, hasta tener permiso escrito de la ONU); las zonas cuentan solo los países donde el idioma es la lengua oficial principal o la lengua materna de al menos el 20 %; los nombres de idioma salen de CLDR.

**Manda sobre** los demás archivos donde difieran **solo en lo que toca a Mensaje interceptado**. Images, Fact or Fake y La caja fuerte no cambian.

---

## 17.1 Reglas (literales del usuario; no se cambian)

- Diario, igual para todos, cambio a las 00:00 de Madrid, numeración propia **"Mensaje n.º N"** que empieza el día que se publique. **5 mensajes por día.**
- Cada mensaje es un texto real (idioma real) o inventado. El jugador toca un punto del mapamundi (con zoom) o el sello "Falsificación".
- **Puntuación por mensaje** (máx. 1.000; 5.000 al día):
  - inventado + sello = 1.000;
  - real + punto dentro de una zona válida = 1.000;
  - real + punto fuera = `round(1000 × max(0, 1 − d / 4000 km))`, con `d` = distancia geodésica a la zona válida más cercana;
  - sello en uno real, o punto en uno inventado = 0.
- No se filtra antes de responder cada mensaje: ni el idioma, ni si es real o inventado, ni las zonas.

Reglas derivadas [D-320]:
- Id interno `mensaje`; serie `mensajes` (`SERIES.mensaje = 'mensajes'`). Nombre en inglés: "Message No. N" [DP-168].
- Los datos se indexan por **número de mensaje `n`**, nunca por fecha (17.2). La fecha de un `n` solo existe cuando hay lanzamiento: `fechaDeReto('mensaje', n)`.
- **Lanzamiento**: mientras `LANZAMIENTOS` (`js/diario.js`) no tenga la entrada `mensaje`, el reto no tiene caso, `numeroDeReto('mensaje', …)` da `null` y la tarjeta sigue «Próximamente». Se fija en la fase 2 (agente-de-campo, con el visto bueno del usuario) añadiendo `mensaje: 'AAAA-MM-DD'` a `LANZAMIENTOS` y `mensaje: 'mensajes'` a `SERIES`, con una fecha **posterior** a la del commit y con `data/mensajes/1.json` ya publicado. Desde entonces `n = numeroDeReto('mensaje', fecha)`.
- **"Día nuevo del calendario"** (para `npm run mensajes`, 17.6.4):
  - **antes del lanzamiento**: no hay días nuevos; solo se preparan números con `--dias=K` (desde el último publicado + 1);
  - **después**: `n` desde el último publicado + 1 hasta `numeroDeReto('mensaje', f)` de la última fecha `f` de `data/calendario.json` ∪ `data/facts/`.
- Las 5 posiciones del día se barajan (el orden no dice nada del tipo, la dificultad ni el alfabeto).

---

## 17.2 Datos publicados

### 17.2.1 `data/mensajes/{n}.json` (versión 1) [D-321]

Un archivo por número de mensaje (`n` sin ceros a la izquierda: `1.json`, `2.json`…). El juego carga solo el del caso abierto.

```json
{
  "version": 1,
  "n": 1,
  "clave": "q7Zr0xKc",
  "textos": ["(2048 caracteres base64)", "…", "…", "…", "…"],
  "fichas": ["(1368 caracteres base64)", "…", "…", "…", "…"]
}
```

- Campos exactos; ningún otro (ni fecha, ni idioma, ni tipo, ni zonas, ni nombre de fuente).
- `clave`: 8 caracteres base64 de 6 bytes de `crypto.randomBytes`; una por día; solo es semilla.
- `textos[i]` y `fichas[i]`: bloques ofuscados de **longitud fija** (17.2.2), en el orden de juego (posición `i` de 0 a 4).
- Números consecutivos desde 1, sin huecos. Un archivo publicado **nunca se reescribe**.

### 17.2.2 Ofuscación (bloques genéricos de 4.8: `ofuscarBloque` / `desofuscarBloque` de `js/diario.js`)

| Uso | Semilla | Bloque | Contenido | Salida |
|---|---|---|---|---|
| Texto | `` `${clave}|${n}|${i}|mensaje-texto` `` | **1536 bytes** (`MENSAJE_TEXTO_BLOQUE`) | 10 bytes ASCII con el id de la fuente + el texto en UTF-8 (≤ 1524 bytes) | 2048 car. (`/^[A-Za-z0-9+/]{2048}$/`) |
| Ficha | `` `${clave}|${n}|${i}|mensaje-ficha` `` | **1024 bytes** (`MENSAJE_FICHA_BLOQUE`) | JSON de la ficha (17.2.3) en UTF-8 (≤ 1022 bytes) | 1368 car. (`/^[A-Za-z0-9+/]{1366}==$/`) |

- Un solo texto y una sola ficha por mensaje, **comunes a los dos idiomas** (la ficha lleva dentro los nombres y la nota en `en` y `es`).
- Relleno aleatorio (en la herramienta, con `crypto`). Freno casual (D-22), como fichas, afirmaciones y cajas.
- **Texto**: NFC, sin saltos de línea, de 100 a 250 grafemas (`Intl.Segmenter('und', {granularity: 'grapheme'})`). El id de fuente cumple `ID_FUENTE = /^[a-z0-9]{10}$/`.
- **Vectores de regresión**: el archivero calcula `ofuscarTextoMensaje({fuente: 'abcdefghij', texto: 'Hola'}, 'AAAAAAAA', 1, 0, () => 0)` y `ofuscarFichaMensaje(FICHA_EJEMPLO_INVENTADO, 'AAAAAAAA', 1, 0, () => 0)` (la ficha inventada de 17.2.3), los fija en `tests/mensaje-datos.test.mjs` y los copia en `docs/DECISIONES.md` como ajuste menor de D-321.

### 17.2.3 Ficha (JSON dentro del bloque)

Hay dos versiones. La **2** (fuente Tatoeba, la actual) lleva en lugar de `u` y `art` el campo `s`: de 1 a 3 frases `[id, autor, cc0]` (id entero de Tatoeba, autor `/^[A-Za-z0-9_.-]{1,40}$/`, `cc0` 1 si la frase es CC0 1.0 y 0 si es CC BY 2.0 FR), sin ids repetidos; en los inventados, `s: null`. Viajan así para la revelación y los créditos. La versión 1 (UDHR) sigue siendo válida:

Real:
```json
{"v":1,"t":0,"i":"lit","u":"lit","art":5,"l":{"en":"Lithuanian","es":"lituano"},"a":"Latn","p":["LT"],"c":[[55.17,23.91,250]],"x":null,"m":null}
```
Inventado:
```json
{"v":1,"t":1,"i":null,"u":null,"art":null,"l":null,"a":"Latn","p":[],"c":[],"x":{"en":"Invented text: a 3-gram model mixing Lithuanian and Latvian.","es":"Texto inventado: un modelo de 3-gramas que mezcla lituano y letón."},"m":["lit","lvs"]}
```

| Campo | Real (`t: 0`) | Inventado (`t: 1`) |
|---|---|---|
| `v` | `1` | `1` |
| `i` | ISO 639-3 (`/^[a-z]{3}$/`) | `null` |
| `u` | id del archivo UDHR (`/^[a-z0-9_-]{2,40}$/`), para créditos y archivo | `null` |
| `art` | artículo de la UDHR, entero 1–30 | `null` |
| `l` | `{en, es}`, 1–60 caracteres cada uno | `null` |
| `a` | alfabeto ISO 15924 (`/^[A-Z][a-z]{3}$/`; `Jpan`, `Kore`, `Hans`, `Hant` para CJK) | igual |
| `p` | códigos de país ISO 3166-1 alfa-2, ordenados, sin repetir, todos presentes en `data/mapa.json` | `[]` |
| `c` | 0 a 3 círculos `[lat, lon, radioKm]` (lat −90..90 y lon −180..180 con 2 decimales; radio entero 1–2000) | `[]` |
| `x` | `null` | nota `{en, es}`, 1–300 caracteres cada una |
| `m` | `null` | 1 a 4 ISO 639-3 distintos (los idiomas del modelo; 1 solo si el alfabeto no tiene más, DP-159) |

- Real: `p.length + c.length ≥ 1`. La validación es `fichaMensajeValida(ficha)` (17.4); claves exactas, ninguna otra.
- La ficha basta para puntuar (con el mapa), revelar y reconstruir el historial de idiomas sin el banco.

### 17.2.4 `data/mapa.json` (versión 1, público) [D-322]

**Todo el mapamundi** en un solo archivo: sirve para dibujar y para puntuar, y no delata nada (están todos los países, siempre los mismos).

```json
{
  "version": 1,
  "fuente": "Natural Earth 1:10m Admin 0 – Countries 5.1.2",
  "escala": 100,
  "paises": { "AD": [[[152, 4265, 3, 2, -1, 4]]], "ES": [[[-935, 4379, 12, -3]]] }
}
```

- `paises`: código ISO 3166-1 alfa-2 → lista de polígonos; polígono → lista de anillos (el primero exterior, los demás huecos); anillo → enteros **delta**: `[x0, y0, dx1, dy1, …]` en centésimas de grado (`x` = longitud, `y` = latitud). Anillos cerrados implícitamente (no se repite el primer punto). Claves ordenadas.
- Reglas (`validarMapa`, 17.4): cada anillo con ≥ 3 puntos; `|lat| ≤ 90`, `−180 ≤ lon ≤ 180`; entre puntos consecutivos `|Δlon| ≤ 180` (Natural Earth ya corta en el antimeridiano), salvo que los dos estén en `|lat| = 90` (borde degenerado en el polo, p. ej. Antártida).
- Generación (archivero, 17.6.2): desde `ne_10m_admin_0_countries.geojson`; código = `ISO_A2_EH` si es `/^[A-Z]{2}$/`; si no, la tabla `EQUIVALENCIAS_NE` de la herramienta (p. ej. Somaliland → `SO`, Chipre del Norte → `CY`, Kosovo → `XK`); lo demás se descarta con aviso. Varias entidades con el mismo código se unen.
- **Simplificación**: Douglas–Peucker por anillo en el plano lon/lat con `TOLERANCIA = 0.05°`, cuantizado a 0,01°, sin puntos repetidos seguidos. Un anillo que no es el mayor de su país se descarta si su área plana es < `AREA_MIN = 0.02 grados²`. **El anillo mayor de cada país se conserva siempre**: si queda con < 3 puntos distintos, se sustituye por la caja (4 puntos) del anillo original, con lado mínimo de 0,01°. Así existen Andorra, Malta, Mónaco, San Marino, Vaticano, Liechtenstein, Singapur, Baréin, Tuvalu, Nauru, Maldivas, etc.
- **Tamaño**: ≤ 600 KB sin comprimir (si no, se sube la tolerancia y se registra). Los huecos pequeños de la frontera entre vecinos simplificados dan distancias de pocos km (≥ 998 puntos): aceptado (R71).
- **Estabilidad**: tras publicar el primer `data/mensajes/{n}.json`, el mapa no se regenera sin una decisión registrada (cambiaría la puntuación de días ya jugados).

### 17.2.5 `fonts/mensajes/{id}.woff2` [D-325]

- **Un subconjunto de fuente Noto por mensaje** [DP-158], con solo los caracteres de su texto (más el espacio) y su cierre de conformación (GSUB/GPOS), en WOFF2, de una sola variante (Regular).
- `id` aleatorio de 10 caracteres `[a-z0-9]` (`crypto`), único y nunca reutilizado, que pasa la comprobación de palabras prohibidas **por subcadena** (como los ids de imagen). El id solo va dentro del bloque de texto ofuscado: el nombre del archivo no dice ni el día, ni la posición, ni el idioma, ni el tipo.
- El nombre de familia interno se deja como lo pone Noto (dice el alfabeto, que el jugador ve igualmente en pantalla; nunca el idioma, porque una misma fuente sirve para reales e inventados). En el juego, la familia CSS es siempre una constante neutra (17.11).
- `fonts/OFL-noto.txt` (licencia) se publica junto a la primera fuente.

---

## 17.3 Zonas válidas [D-323]

Zona de un idioma real = **unión** de:
- **(a) Países**, por este orden de reglas (`herramientas/mensajes-zonas.mjs`) [D-341]:
  1. **Variantes con país claro** (tabla manual `VARIANTES`, por ISO 639-3: `arz` Egipto, `ary` Marruecos, `arq` Argelia, `aeb` Túnez, `ayl` Libia, `apd` Sudán, `acm` Irak, `gsw` Suiza y Liechtenstein, `bar` Austria, `yue` Hong Kong y Macao…): reciben **solo** esos países, además del círculo.
  2. **Grandes lenguas internacionales** (tabla manual `GRANDES`, por código CLDR: `en`, `fr`, `es`, `pt`, `ar`, `ru`, `de`, `zh`, `it`, `nl`, `hi`, `ur`, `bn`, `fa`, `tr`, `ms`, `id`, `sw`, `ro`, `el`, `sr`, `hr`, `bs`): **solo** la lista hecha a mano de países donde es lengua materna de una parte importante de la población. No se aplica la regla de "lengua oficial principal" (el inglés no es de Nigeria ni de la India) ni el 20 % de CLDR; `ur` = Pakistán, `id` = Indonesia, `sw` = Tanzania y Kenia, `pt` incluye Mozambique y `fr` Luxemburgo (revisión del usuario, 2026-12-18); el círculo de Glottolog se añade siempre. La tabla es una estimación pendiente de revisión por el usuario.
  3. **El resto**: **lengua oficial principal** (CLDR: entre las lenguas con `officialStatus` `official` o `de_facto_official`, la de mayor `populationPercent`; `official_regional` no cuenta) o **lengua materna de al menos el 20 %**. CLDR no distingue lengua materna de segunda lengua (`populationPercent` incluye a quien la usa), así que aquí se usa `populationPercent ≥ 20`.
  - `ajustes.json` puede fijar la lista de un idioma (`paises`) y manda sobre todo lo anterior.
  - El ISO 639-3 se pasa a código CLDR con `languageAlias` (`lit` → `lt`, `arb` → `ar`). Si el código individual no tiene datos, se toman los hablantes de su macrolengua (para la dificultad) y la revisión lo marca; salvo que sea el miembro principal o esté en `VARIANTES`, esa variedad **no recibe países**, solo el círculo. Territorios sin geometría propia en el mapa se descartan con aviso [DP-165].
- **(b) Círculo**: centro en las coordenadas Glottolog (CC BY 4.0) del languoid con ese ISO 639-3 (en una macrolengua sin punto propio, las de su miembro principal); radio `radio_km` (por defecto **250**). Hasta 2 círculos más a mano (`circulos_extra`).
- Un idioma sin países ni coordenadas **no es elegible**.

---

## 17.4 `js/mensaje.js` (funciones puras; sirven al juego y a las herramientas) [D-324]

Sin DOM ni `fetch` en la fase 1. Importa de `js/diario.js` solo `ofuscarBloque` y `desofuscarBloque`.

| Exportación | Descripción |
|---|---|
| `RADIO_TIERRA_KM = 6371.0088`, `DISTANCIA_CERO_KM = 4000`, `PUNTOS_MAX = 1000`, `MENSAJE_TEXTO_BLOQUE = 1536`, `MENSAJE_FICHA_BLOQUE = 1024`, `ID_FUENTE` | Constantes. |
| `normalizarLon(lon)` | A `[−180, 180)`. |
| `distanciaKm(a, b)` | Puntos `{lat, lon}` en grados. Haversine con `RADIO_TIERRA_KM` (argumento del `asin` limitado a [0, 1]). |
| `distanciaArcoKm(p, a, b)` | Distancia de `p` al arco de círculo máximo `a–b`. Vectores unitarios; si `a ≈ b` (< 1e-9 km) → `distanciaKm(p, a)`; `n = a × b` normalizado (si `|a × b| < 1e-12`, mínimo de los extremos); `c` = proyección de `p` sobre el plano de `n`, normalizada (si `|c| < 1e-12`, extremos); si `(a × c)·n ≥ 0` y `(c × b)·n ≥ 0` → `R · asin(min(1, |p·n|))`; si no, mínimo de las distancias a `a` y `b`. |
| `dentroDePoligono(p, poligono)` | Par-impar plano en (lon, lat) sobre todos los anillos (exterior y huecos), con `normalizarLon(p.lon)`. Un punto en el borde puede dar cualquiera de los dos resultados (su distancia es 0 igualmente). |
| `distanciaPoligonoKm(p, poligono)` | 0 si está dentro. Si no, mínimo sobre todos los bordes de todos los anillos. Cada borde `a–b` (recta en lon/lat) se parte en `k = max(1, ceil(max(|Δlon|, |Δlat|) / 1°))` tramos iguales en lon/lat y se mide `distanciaArcoKm` a cada tramo. Los bordes con los dos extremos en `|lat| = 90` se omiten (el polo ya está como vértice). Se permite un filtro por cajas si el resultado es idéntico. |
| `distanciaCirculoKm(p, [lat, lon, r])` | `max(0, distanciaKm(p, centro) − r)`. |
| `decodificarMapa(mapa)` | `Map` código → polígonos con anillos de pares `[lon, lat]` en grados. |
| `distanciaZonasKm(p, ficha, paises)` | Mínimo sobre `ficha.p` (polígonos de `paises`) y `ficha.c`. `Infinity` si no hay zonas. Lanza `TypeError` si un código no está en `paises`. |
| `puntosPorDistancia(d)` | `Math.round(1000 × max(0, 1 − d / 4000))`. `TypeError` si `d` no es un número ≥ 0. |
| `puntuarMensaje({ficha, respuesta, paises})` | `respuesta` = `{tipo: 'sello'}` o `{tipo: 'punto', lat, lon}`. Inventado: sello → 1000, punto → 0. Real: sello → 0; punto → `puntosPorDistancia(distanciaZonasKm(…))`. Entrada no válida → `TypeError`. |
| `ofuscarTextoMensaje({fuente, texto}, clave, n, i, aleatorio)` / `desofuscarTextoMensaje(cadena, clave, n, i)` | 17.2.2. Descifrar nunca lanza: `null` si el bloque, el id o el texto no son válidos (incluida la regla de 100–250 grafemas). |
| `ofuscarFichaMensaje(ficha, clave, n, i, aleatorio)` / `desofuscarFichaMensaje(cadena, clave, n, i)` | 17.2.3. Descifrar nunca lanza; `null` si `fichaMensajeValida` falla. |
| `fichaMensajeValida(ficha)`, `textoMensajeValido(texto)` | Reglas de 17.2.2 y 17.2.3 (sin comprobar códigos contra el mapa). |
| `validarMapa(obj)`, `validarDiaMensajes(obj, n)` | 17.2.4 y 17.2.1 (solo estructura y longitudes, sin descifrar). |
| `rutaMensajes(n)`, `rutaFuenteMensaje(id)` | `data/mensajes/${n}.json`, `fonts/mensajes/${id}.woff2` (relativas); `null` si no son válidos. |

**Vectores de prueba** (`tests/mensaje-geo.test.mjs`; puntos como `(lat, lon)`, polígonos como anillos `[lon, lat]`):

| # | Caso | Esperado |
|---|---|---|
| G1 | `distanciaKm((0,0),(0,1))` | 111,195 ± 0,001 km |
| G2 | `distanciaKm((0,0),(90,0))` | 10 007,557 ± 0,01 km |
| G3 | Círculo `[0,0,100]`, punto `(0,2)` | d = 122,390 ± 0,01 km; **969** puntos |
| G4 | Círculo `[0,0,250]`, punto a 249 km | d = 0; **1000** |
| G5 | Antimeridiano: cuadrado lon −180..−179, lat −1..1; punto `(0,179.5)` | d = 55,597 ± 0,01 km; **986** |
| G6 | El mismo cuadrado; punto `(0,−179.5)` | dentro; **1000** |
| G7 | El mismo cuadrado; punto `(0,178)` | d = 222,390 ± 0,01 km; **944** |
| G8 | Hueco: exterior lon/lat −10..10, hueco −5..5; punto `(0,0)` | fuera; d = 555,975 ± 0,01 km; **861** |
| G9 | Mismo polígono; punto `(0,7)` | dentro; **1000** |
| G10 | Polo: anillo por lat −60 de lon −180 a 180 cada 10°, luego `(180,−90)` y `(−180,−90)`; punto `(−89,0)` | dentro; **1000** |
| G11 | Mismo polígono; punto `(−50,0)` | d = 1 111,951 ± 0,01 km; **722** |
| G12 | Borde largo por un paralelo: cuadrado lon −120..−100, lat 30..49 (solo 4 vértices); punto `(49.5,−110)` | d = 55,6 ± 0,3 km (sin partir el borde saldría ≈ 31 km); **986** |
| G13 | Círculo `[0,90,250]`, punto `(0,0)` | d ≈ 9 757,6 km; **0** |
| G14 | `puntosPorDistancia(4000)`, `(3999.4)`, `(0)`, `(2000)` | 0, 0, 1000, 500 |
| G15 | `puntuarMensaje`: inventado + sello; inventado + punto; real + sello; real con `p: ['ZZ']` inexistente | 1000; 0; 0; `TypeError` |
| G16 | Zonas `p: ['AA','BB']` con un punto dentro de `BB` y lejos de `AA` | 1000 (mínimo sobre zonas) |

---

## 17.5 Banco privado y descargas [D-331]

Carpeta **`privado/mensajes/`**, en `.gitignore` (nunca se sube; el usuario hace copia privada como de `banco.json`):

| Ruta | Contenido |
|---|---|
| `descargas/{fuente}/…` y `descargas/manifiesto.json` | Archivos descargados tal cual y, por archivo, URL, fecha, tamaño y SHA-256. |
| `banco.json` | Banco (17.5.2), regenerable con `--banco` salvo `usos`. |
| `ajustes.json` | Ediciones a mano que `--banco` nunca pisa: por ISO, `dificultad`, `radio_km`, `circulos_extra`, `nombre {en, es}`, `excluido` (+ `motivo`). |
| `propuesta.json` y `propuesta/{id}.woff2` | Propuesta pendiente (17.6.4). |

### 17.5.1 Fuentes de datos (el archivero comprueba que existen)

| Fuente | Qué se usa | Licencia |
|---|---|---|
| **Tatoeba** (`downloads.tatoeba.org/exports`): por idioma, `sentences_detailed`, `sentences_base`, `sentences_CC0`, `tags` y `user_languages`; global, `users_sentences.csv` (revisiones) | frases, autor, si son originales, etiquetas y revisiones de duda, nivel del autor, licencia | CC BY 2.0 FR; parte, CC0 1.0 (17.10) |
| Unicode CLDR 49.0.0 (`territoryInfo.json`, `aliases.json`, `availableLocales.json` y, de `cldr-localenames-full`, `languages.json` y `territories.json` de cada idioma de CLDR, sin variantes por región) | población, lenguas y estatus oficial de cada territorio, alias, nombres de idioma y de país en todas las lenguas | Unicode License v3 |
| Glottolog (`glottolog-cldf`, `cldf/languages.csv`, v5.4) | ISO 639-3 → Glottocode, latitud, longitud, familia | CC BY 4.0 |
| **Wikidata** (`query.wikidata.org/sparql`, propiedad P1549 "demonym" de cada país con código ISO 3166-1, consulta fija en `GENTILICIOS_URL`) | gentilicios en todas las lenguas (CLDR no los tiene) | CC0 1.0 (datos de Wikidata) |
| Natural Earth (v5.1.2, `ne_10m_admin_0_countries.geojson`) | geometrías de países | dominio público |
| Noto (`notofonts` y `noto-cjk`) | fuentes de origen (17.6.3) | SIL OFL 1.1 |
| UDHR in Unicode (**desactivada**, `FUENTE_UDHR = false`) | solo si hay permiso escrito de la ONU | — |

Los exports semanales de Tatoeba no están fijados a una versión: `--descargar` baja lo que falta y el manifiesto guarda fecha y SHA-256 de cada archivo. Los exports oficiales ya excluyen las frases sin licencia declarada y las no aprobadas.

**Descargas = datos no fiables** [D-331]: solo `https` a `raw.githubusercontent.com`, `downloads.tatoeba.org` y `query.wikidata.org` (solo la consulta de gentilicios, D-345); tamaño máximo por archivo (200 MB); se guardan en su carpeta, nunca se ejecutan ni se importan como código; se leen con lectores propios estrictos (bzip2 propio con comprobación de CRC, TSV, XML mínimo para UDHR, JSON, CSV con comillas, GeoJSON) que rechazan lo inesperado; todo texto que acaba en HTML (página de revisión) se escapa; las fuentes solo se pasan a `subset-font`. Las peticiones van en serie con pausa de 200 ms y `User-Agent` genérico. Los tests nunca usan la red: usan miniaturas en `tests/fixtures/mensajes/`.

### 17.5.2 `banco.json` (versión 1)

```json
{
  "version": 1,
  "creado": "2026-12-14",
  "manifiesto": "(sha256 de descargas/manifiesto.json)",
  "idiomas": {
    "lit": {
      "grupo": "lit", "cldr": "lt", "nombre": {"en": "Lithuanian", "es": "lituano"},
      "alfabeto": "Latn", "fuente": "Noto Sans", "familia": "indo1319",
      "hablantes": 2800000, "paises": ["LT"], "circulos": [[55.17, 23.91, 250]],
      "dificultad_auto": "media", "dificultad": "media",
      "traducciones": ["lit"],
      "fragmentos": [{"id": "lit-5-1", "u": "lit", "art": 5, "texto": "…", "grafemas": 143}],
      "elegible": true, "motivos": []
    }
  },
  "usos": [
    {"n": 1, "i": 0, "t": 0, "idioma": "lit", "grupo": "lit", "fragmento": "lit-5-1", "fuente": "k3x9q2m7ab"},
    {"n": 1, "i": 3, "t": 1, "mezcla": ["lit", "lvs"], "semilla": "…", "fuente": "p0w8e2r4ty"}
  ]
}
```

El ejemplo anterior es el de la fuente UDHR. Con Tatoeba, el banco lleva `fuente_textos: "tatoeba"`, y cada idioma `frases` (número de frases utilizables), `sin_es`, `origen_paises` (`principal`, `materna`, `tabla`: `variante`, `manual`, `cldr` o `ninguno`), `fragmentos` `{id: "123+456", u: "tatoeba", art: nivel, frases: [{id, autor, cc0}], texto, grafemas, alfabeto}` `corpus` (muestra de frases para los inventados) y `delata` (nombres en minúsculas que no pueden aparecer en un texto del idioma, 17.5.3; vacío si no es elegible).

- **Idioma** = ISO 639-3 (los de Tatoeba). **Grupo** (para no repetir) = su macrolengua ISO 639-3 si tiene, si no él mismo [DP-161].
- **Frase utilizable** [D-335]: aprobada y con licencia (export oficial), con autor, sin revisiones de usuarios negativas o dudosas (`users_sentences` −1 o 0) ni etiquetas de duda (`@change`, `@check`, `@needs native check`, `@delete`…); NFC; termina en signo de fin de frase (salvo en tailandés, lao, jemer, birmano y tibetano); no empieza en minúscula, número o signo; sin llaves, corchetes ni caracteres de control; sin rayas de separación, listas numeradas, paréntesis mal cerrados ni mayoría de mayúsculas (glosas); ≤ 250 grafemas; al menos el 80 % de sus letras en una escritura; cubierta por la fuente Noto; sin URL, correo, «Tatoeba», el nombre del idioma (inglés, español, autónimo y Glottolog) ni el de sus países (los de la zona y los de Glottolog; en inglés, español, el propio idioma y las lenguas oficiales de esos países; admitiendo desinencias); sin texto repetido.
- **Nivel**: 1 original de autor nativo (`base = 0`, nivel 5 declarado); 2 original; 3 traducción de autor nativo; 4 traducción u origen desconocido. Manda el mejor nivel.
- **Fragmentos**: una frase de 100–250 grafemas, o 2–3 frases **del mismo autor** y nivel unidas (con espacio; sin él en chino y japonés); solo si así no salen 20, también de autores distintos. **Ninguna frase entra en dos fragmentos.** Hasta 150 por idioma (basta para años sin repetir).
- **Alfabeto**: el mayoritario de los fragmentos. En chino, `Hant` si la frase tiene formas tradicionales muy frecuentes (heurística); si no, `Hans`.
- **Nombre**: `cldr-localenames` (es y en) sobre el código CLDR y, si no, sobre el ISO; el inglés solo como reserva del español (`sin_es`, señalado en la revisión); si no hay ninguno, el de Glottolog. `ajustes.json` manda.
- **Hablantes** = Σ (población × `populationPercent` / 100) en CLDR, como antes (incluye segundas lenguas: solo sirve para la dificultad).
- **Elegible** si: tiene zona (17.3), **≥ 20 frases utilizables** y ≥ 3 fragmentos, tiene nombre, hay fuente Noto, no es lengua construida ni antigua o clásica (`CONSTRUIDAS_TATOEBA`, `ANTIGUAS`) y no está `excluido`. Si no, `motivos` lo explica.
- **Dificultad** [D-327, DP-162]: `puntos = H + A`, editable con `ajustes.json`:
  - H (hablantes): ≥ 100 M → 0; 20–100 M → 1; 2–20 M → 2; 0,2–2 M → 3; < 0,2 M → 4.
  - A (alfabeto): `Latn`, `Cyrl`, `Grek`, `Arab`, `Hebr`, `Hans`, `Hant`, `Jpan`, `Kore` → 0; `Deva`, `Beng`, `Thai`, `Geor`, `Armn`, `Ethi` → 1; los demás → 2.
  - fácil ≤ 1; media 2–3; difícil ≥ 4.
- `--banco` reescribe todo menos `usos` (copia de seguridad previa en `banco.anterior.json`) y reescribe `privado/mensajes/corpus/{alfabeto}.txt`, **todas** las frases leídas de cada escritura, normalizadas, para comprobar los inventados.

---

### 17.5.3 Filtro de nombres [D-341]

Se descarta todo texto (real o inventado) que contenga:
- el **nombre del idioma** en cualquier lengua de CLDR (`languages.json` de cada idioma de `cldr-localenames-full`, con sus variantes `-alt-`, y los de su macrolengua), su autónimo (Intl y CLDR) y el nombre de Glottolog;
- el **nombre de un país donde se habla** en cualquier lengua de CLDR (`territories.json`): los de su zona antes de filtrar por el mapa (variantes y grandes lenguas: solo los de su lista; el resto, además los de Glottolog);
- los **gentilicios** de esos países (Wikidata P1549, todas las lenguas) y los **nombres de los idiomas oficiales** de esos países (`official`, `de_facto_official` y `official_regional` de `territoryInfo`) en todas las lenguas de CLDR (caso del osetio que dice "al ruso"); las reglas de coincidencia y longitud son las mismas;
- una URL, un correo o "tatoeba".

Comparación (minúsculas, NFC), en `delatores` de `mensajes-tatoeba.mjs`:
- **Alfabetos con espacios**: el nombre cuenta al principio de palabra y admite desinencias: a un nombre de 6 o más letras se le quitan 1 o 2 (Україна/України); uno de 4 o 5 admite hasta 2 letras más (Ghana/Ghanas, pero no "malicious" por "Mali"); uno de 3 solo cuenta como palabra entera (Ewe). **Los de 1 o 2 letras se ignoran** (darían falsos positivos absurdos, p. ej. el idioma Ga); es una pérdida de cobertura aceptada y documentada.
- **Latino, cirílico y griego**: se comparan sin diacríticos y con las letras repetidas fundidas en una ("Drèents" = "Drents"); las grafías cambian de una variedad a otra y el nombre sin diacríticos delata igual. Las demás escrituras no se tocan (en las índicas las vocales son marcas).
- **Chino, japonés, coreano, tailandés, lao, jemer, birmano y tibetano**: el nombre cuenta en cualquier sitio del texto si tiene 2 o más caracteres (no hay palabras separadas o hay partículas pegadas); los de 1 carácter se ignoran.
- **Árabe y hebreo**: los de 4 o más letras cuentan en cualquier sitio (prefijos pegados: بالفرنسية); los más cortos, como los alfabetos con espacios.
- El filtro se aplica **antes** de contar frases y fragmentos de cada idioma, así que cambia qué idiomas son elegibles. Los inventados lo pasan con los nombres de todos los idiomas de su mezcla (`delata` del banco).
- Descarga: `cldr/locales.json` y, por cada idioma de CLDR con o sin escritura (sin variantes por región: `ar-EG`, `en-AU`), `cldr/nombres/{locale}_languages.json` y `_territories.json`, en `privado/mensajes/descargas/`.

---

## 17.6 Herramienta: `npm run mensajes` (archivero) [D-330]

`package.json`: `"mensajes": "node herramientas/mensajes.mjs"`. Archivos: `herramientas/mensajes.mjs` (CLI y flujo), `mensajes-fuentes.mjs` (descargas y lectores), `mensajes-banco.mjs` (banco, zonas, mapa, dificultad, fragmentos, subconjuntos de fuentes), `mensajes-inventar.mjs` (n-gramas y comprobación), `mensajes-revision.mjs` (página). Lógica exportada y probada con raíces temporales, como `caja.mjs`.

### 17.6.1 Órdenes

| Orden | Efecto |
|---|---|
| `npm run mensajes -- --descargar` | Descarga 17.5.1 a `privado/mensajes/descargas/` (si ya está y el SHA-256 coincide, no repite). |
| `npm run mensajes -- --banco` | Construye `banco.json` y **`data/mapa.json`** (17.2.4). Resume: idiomas leídos, elegibles por dificultad y por alfabeto, alfabetos con inventados posibles, excluidos por motivo, y los cupos de 17.6.5. |
| `npm run mensajes` | Propone los días nuevos (17.1) → `propuesta.json`, fuentes en `propuesta/` y `capturas/mensajes/revision.html`. Antes del lanzamiento y sin `--dias`: "Mensaje interceptado no tiene fecha de lanzamiento: nada que proponer (usa --dias=K o --ejemplo)." y sale con 0. Si ya hay propuesta pendiente: error "Hay una propuesta pendiente (n.º a–b): publícala con --revisado, cámbiala con --descartar o rehazla con --nueva." |
| `--dias=K` | Propone K números nuevos (1–60) aunque no haya lanzamiento. |
| `--nueva` | Borra la propuesta pendiente y propone de nuevo (semilla nueva). |
| `--descartar=N.P[,N.P…]` | Sustituye el mensaje en la posición P (1–5) del n.º N de la propuesta por otro **del mismo tipo y hueco de dificultad** (inventado → otra mezcla o semilla); el idioma descartado queda vetado en esa propuesta. Rehace página y huella. |
| `--revisado` | Publica **exactamente** la propuesta (17.6.4). |
| `--ejemplo` | Revisión de PRUEBA de 7 días (n.º 1–7) con semilla fija `'ejemplo'` y sin historial: escribe solo `capturas/mensajes/ejemplo/` (página, propuesta y fuentes). **Nunca** escribe `data/`, `fonts/`, `usos` ni `propuesta.json`. `--ejemplo` con `--revisado` o `--descartar` → error. |

**Consola**: solo recuentos ("Mensaje n.º 12: 4 reales (F, M, M, D) y 1 inventado"), rutas y avisos. **Nunca textos, idiomas, zonas ni notas**: eso está en la página de revisión.

### 17.6.2 Mapa
17.2.4. `--banco` escribe `data/mapa.json` solo si cambia y no hay días publicados (si los hay y cambiaría: error, salvo `--mapa-forzado` con decisión registrada).

### 17.6.3 Fuentes Noto y subconjuntos [D-325]

Dependencia de desarrollo nueva: **`subset-font`** (npm; usa HarfBuzz en WebAssembly y escribe WOFF2) [requiere P16]. Opciones: `targetFormat: 'woff2'`, con cierre de conformación (por defecto).

| Alfabeto | Fuente Noto (Regular) |
|---|---|
| `Latn`, `Cyrl`, `Grek` | Noto Sans |
| `Arab` | Noto Naskh Arabic |
| `Hebr` | Noto Sans Hebrew |
| `Deva`, `Beng`, `Guru`, `Gujr`, `Orya`, `Taml`, `Telu`, `Knda`, `Mlym`, `Sinh` | Noto Sans {Devanagari, Bengali, Gurmukhi, Gujarati, Oriya, Tamil, Telugu, Kannada, Malayalam, Sinhala} |
| `Thai`, `Laoo`, `Khmr`, `Mymr` | Noto Sans {Thai, Lao, Khmer, Myanmar} |
| `Geor`, `Armn`, `Ethi` | Noto Sans {Georgian, Armenian, Ethiopic} |
| `Hans` / `Hant` (y `yue`) / `Jpan` / `Kore` | Noto Sans SC / TC / JP / KR (`noto-cjk`, `SubsetOTF`) [DP-164] |
| otros con Noto (`Tibt`, `Cher`, `Cans`, `Thaa`, `Tfng`, `Vaii`, `Nkoo`, `Mong`, `Yiii`…) | la familia Noto de ese alfabeto que exista (Sans o, si no hay, Serif) |
| sin fuente Noto | no elegible |

El archivero completa la tabla (`FUENTES_NOTO` en `mensajes-banco.mjs`) con las URL reales. Tras crear el subconjunto, comprueba con el propio `subset-font`/HarfBuzz que todo carácter del texto (salvo espacios) está en la `cmap`; si no, error en ese mensaje.

### 17.6.4 Flujo propuesta → revisión → publicación (no puede cambiar entre ambas)

1. **Propuesta** (`npm run mensajes`): elige (17.6.5), genera inventados (17.7), crea fuentes con ids nuevos en `propuesta/`, escribe `propuesta.json` = `{version: 1, semilla, creada, desde, hasta, dias: [{n, mensajes: [5 × {t, idioma, grupo, dificultad, hueco, fragmento | mezcla+semilla, texto, ficha (en claro), fuente: {id, familia, bytes, sha256}}]}], huella}`. `huella` = SHA-256 del JSON canónico (claves ordenadas) de todo salvo `huella`. Ningún dato se publica.
2. **Página** `capturas/mensajes/revision.html` (17.8), con la huella (12 primeros hex) arriba.
3. **El usuario revisa** y certifica la lista `LISTA_REVISION_MENSAJES` (17.8).
4. **`--revisado`**: recalcula la huella de `propuesta.json` y el SHA-256 de cada fuente; si algo difiere: "La propuesta ha cambiado desde la página de revisión: vuelve a generarla." Comprueba de nuevo que `desde` = último publicado + 1, la ventana de 45 y que ningún `data/mensajes/{n}.json` ni `fonts/mensajes/{id}.woff2` existe. Entonces escribe los días (clave nueva y relleno con `crypto`), copia las fuentes (y `fonts/OFL-noto.txt` si falta), añade los `usos` al banco y borra la propuesta. Imprime la lista de revisión certificada y "Mensajes: publicados N días (n.º a–b). Ejecuta npm run validar." **No regenera nada**: lo publicado es lo revisado.

### 17.6.5 Selección de cada día (determinista) [D-328]

Azar: `mulberry32` sembrado con `` `${semilla}|${n}|${paso}` `` (semilla de la propuesta, de `crypto`, guardada en ella). Mismo banco + misma semilla → misma propuesta.

1. **Inventados**: `k ∈ {0, 1, 2}` con pesos 25 / 50 / 25 % [DP-160]. Reales `r = 5 − k`.
2. **Huecos**: `{F: 1, M: r − 2, D: 1}` (r = 3: F M D; 4: F M M D; 5: F M M M D).
3. **Cupos** (para que la regla de 45 días sea posible): `W = VENTANA = 45` [D-341]. Para F y D, con `P` = grupos elegibles de esa dificultad, `q = min(1, P / W)`; el día `n` tiene su hueco F (o D) solo si `floor(n·q) > floor((n − 1)·q)` (reparto uniforme y estable por `n`); si no, el hueco pasa a M [DP-163].
4. **Candidatos** de un hueco: idiomas elegibles de esa dificultad cuyo **grupo** no se ha usado en los números `n − 44 … n − 1` (publicados y días anteriores de la misma propuesta) ni en el mismo día, ni vetados. Se elige el grupo **menos recientemente usado** (nunca usado = el más antiguo); empates por el azar. Dentro del grupo, el idioma y la traducción por azar; el fragmento: artículo al azar entre los que tienen fragmentos menos usados, y fragmento al azar dentro de él.
5. **Relajación** (nunca de la ventana de 45): hueco F o D sin candidato → M; M sin candidato → D, luego F. Si ninguna dificultad tiene candidato: si `k < 2`, el hueco pasa a inventado; si no, **error** "Sin idiomas para el Mensaje n.º N: amplía el banco o revisa ajustes.json" y la propuesta se detiene ahí (los días anteriores se conservan si el usuario quiere con `--dias`).
6. **Inventados** (17.7): alfabeto al azar entre los que tienen ≥ 1 grupo elegible (salvo CJK); sus idiomas de mezcla nunca son reales de ese mismo día.
7. **Orden**: las 5 posiciones se barajan con el azar.

Viabilidad (la imprime `--banco`): reales por ventana ≤ 300; con `P_F` fáciles, la fracción de días con fácil es `min(1, P_F / 45)`. Si los elegibles totales son < 180 grupos (unos 4 reales × 45; en el peor caso, 5 × 45 = 225), `--banco` avisa de que habrá días con más inventados o con error.

---

## 17.7 Textos inventados [D-329]

- **Modelo**: n-gramas de **grafemas** de orden 3 (`P(g | dos grafemas anteriores)`) entrenado con frases de Tatoeba (hasta 2.000 utilizables por idioma y alfabeto) de **2 o 3 idiomas** (70 / 30 %) de **grupos distintos** del mismo alfabeto, con pesos iguales (cada corpus normalizado al mismo total). Se prefieren idiomas de la misma familia de Glottolog si hay ≥ 2 elegibles; si no, cualquiera del alfabeto. Marcas de inicio y fin de frase en el entrenamiento.
- **Alfabetos con un solo grupo elegible** (p. ej. georgiano, armenio, tailandés si solo hay uno): el modelo se entrena **con ese único idioma** y la nota lo dice [DP-159]; el criterio de no coincidencia es el mismo (si no hay texto válido, ese alfabeto no tiene inventados y se avisa en `--banco`). CJK no tiene inventados.
- **Generación**: empieza en inicio de frase, longitud objetivo sacada de las longitudes de los fragmentos reales del mismo alfabeto; termina en un fin de frase con 100–250 grafemas; si pasa de 250, se repite. Hasta 200 intentos por mezcla y hasta 5 mezclas; si no, el hueco cae en la relajación de 17.6.5.
- **No coincide con ningún texto real** (criterio exacto): con `N(s)` = NFC + `toLocaleLowerCase('und')` + espacios seguidos → uno, y `G` = grafemas, **ninguna ventana de 20 grafemas consecutivos** (`VENTANA_COINCIDENCIA = 20`) de `G(N(T))` aparece en `G(N(R))` para ninguna frase `R` de Tatoeba del mismo alfabeto, de ningún idioma (primero contra la muestra del banco y después contra `privado/mensajes/corpus/`, leído en trozos) (una ventana con letras de otro alfabeto no puede coincidir). Además `T` no es igual a ningún fragmento. Implementación con hashes de ventanas y confirmación exacta si hay coincidencia.
- **Nota "cómo se inventó"** (sin mentir): nombra **exactamente** los idiomas mezclados (`m`), por su nombre en cada idioma. Plantillas [DP-169]:
  - en: "Invented text: a 3-gram model mixing {A} and {B}." / es: "Texto inventado: un modelo de 3-gramas que mezcla {A} y {B}." (con tres: "{A}, {B} and {C}" / "{A}, {B} y {C}"; con uno: "a 3-gram model imitating {A}." / "un modelo de 3-gramas que imita el {A}.").
  - Si todos son de la misma familia y está en la tabla manual `FAMILIAS` (`{glottocode: {en, es}}`): "Invented text imitating {familia} languages: …" / "Texto inventado que imita lenguas {familia}: …". Sin entrada en la tabla, sin frase de familia.
- Determinista: misma mezcla y semilla → mismo texto (la semilla queda en `usos`).

---

## 17.8 Página de revisión (local, fuera de git)

`capturas/mensajes/revision.html` (o `capturas/mensajes/ejemplo/revision.html`): un único HTML estático, sin JS ni peticiones externas, con las fuentes incrustadas como `data:` (solo es local) y todo texto escapado.

- Cabecera: huella, semilla, n.º a–b, y la lista `LISTA_REVISION_MENSAJES`:
  1. Cada texto se ve entero, sin cuadros ni caracteres raros.
  2. Cada texto real es del idioma indicado y no nombra el idioma ni el país de forma que lo delate.
  3. Ningún texto (real o inventado) contiene palabras ofensivas en ningún idioma reconocible.
  4. Las zonas del mapa son razonables para cada idioma real.
  5. Cada nota de inventado es cierta y está bien en inglés y en español.
  6. Los nombres de idioma en inglés y en español son correctos.
  7. La mezcla de cada día (dificultades e inventados) es aceptable.
- Por día: recuento (F/M/D, inventados) y aviso de huecos relajados.
- Por mensaje: posición; texto con su fuente; **real/inventado**; idioma (nombres en/es, ISO, grupo); dificultad (auto y final, y el hueco); alfabeto; frases de Tatoeba (id, autor, licencia) y su calidad; **mapa** SVG equirectangular 720 × 360 con los países de la zona rellenos y los círculos (polígonos geodésicos de 64 puntos); lista de países (código y nombre con `Intl.DisplayNames`); avisos (macrolengua usada, territorios descartados, sin nombre en español); al principio, la lista de elegibles sin nombre en español; en inventados, la mezcla y la nota en/es; fuente (familia y bytes).

---

## 17.9 `validar.mjs` [D-332]

Con **cero días** publicados (sin `data/mensajes/` o vacía) todo es válido.

Errores (con y sin `--estricto`):
1. `data/mapa.json`, si existe, cumple `validarMapa`; es obligatorio si hay algún `data/mensajes/*.json`.
2. En `data/mensajes/` solo hay `/^[1-9]\d{0,4}\.json$/`; cada uno cumple `validarDiaMensajes(obj, n)`; los `n` son 1..N sin huecos.
3. Cada texto y cada ficha se descifran (`desofuscar*` ≠ `null`); los códigos de `p` existen en el mapa; por día, 0–2 inventados.
4. Cada id de fuente tiene su `fonts/mensajes/{id}.woff2`; ningún id se repite entre mensajes; los nombres de `fonts/mensajes/` cumplen `ID_FUENTE` y no contienen palabras prohibidas por subcadena; existe `fonts/OFL-noto.txt` si hay fuentes.
5. **No fugas**: `git ls-files privado capturas` vacío; ningún archivo publicado (HTML, XML, JS, JSON fuera de `data/mensajes/`) contiene en claro los primeros 40 grafemas de ningún texto descifrado ni ninguna nota (salvo, en la fase 3, las páginas del archivo de días terminados).
6. Ningún ISO 639-3 (de grupo) se repite en 45 números consecutivos (con `i` de las fichas).
7. Tras el lanzamiento (`LANZAMIENTOS.mensaje` definido): cada fecha de calendario ∪ facts ≥ lanzamiento tiene su `data/mensajes/{n}.json` ("Mensaje n.º N sin datos: ejecuta npm run mensajes").

Solo con `--estricto` (errores): si hay días publicados, `privado/mensajes/banco.json` existe y sus `usos` coinciden con las fichas (ISO, tipo y fuente por `n` e `i`); la ventana de 45 se comprueba por **grupo** del banco; ninguna fuente huérfana en `fonts/mensajes/`.

Avisos: días sin fácil o sin difícil; mapa de más de 600 KB.

---

## 17.10 Créditos y licencias [D-333]

- `herramientas/creditos.mjs` gana la constante `FUENTES_MENSAJES` (nombre, licencia, URL, atribución exacta) y Noto en `TIPOGRAFIAS` (`SIL Open Font License 1.1`, `fonts/OFL-noto.txt`). La sección se **publica en la fase 2**, cuando el cronista escriba sus textos (`creditos.mensajes`, `creditos.mensajes_intro`) y antes del lanzamiento [DP-167]. En la fase 1 solo se prepara y se prueba.
- **Tatoeba** (condiciones de uso, sección 6, y CC BY 2.0 FR): hay que citar al autor de cada frase, enlazar la licencia e indicar los cambios (frases unidas; espacios y forma Unicode normalizados); la licencia permite uso comercial. Las frases CC0 1.0 no exigen atribución, pero se citan igual. `creditos.mjs` prepara `frasesDeFichas` (id, autor, licencia y enlace de cada frase publicada).
- Atribuciones mínimas: Unicode CLDR (Unicode License v3); Glottolog (cita de la versión usada, CC BY 4.0, con "coordenadas usadas para zonas de 250 km"); Natural Earth (dominio público, "Made with Natural Earth"); Noto (OFL 1.1).
- **El archivero comprueba en la web** y lo deja en su informe:
  1. UDHR in Unicode: términos de uso del sitio/repositorio y de OHCHR sobre reproducir las traducciones; notas de origen por traducción en `index.xml` o en cada XML (si alguna traducción tiene restricciones, se excluye).
  2. CLDR: licencia vigente (Unicode License v3) y si exige el aviso en lo publicado (solo publicamos datos derivados).
  3. Glottolog: licencia de `glottolog-cldf` (CC BY 4.0) y la cita recomendada de la versión.
  4. Natural Earth: aviso de dominio público vigente.
  5. Noto: OFL 1.1 de cada familia usada y que **no** hay Reserved Font Name (los subconjuntos son versiones modificadas).
  6. `subset-font` y sus dependencias (HarfBuzz, `fontverter`, `wawoff2`): licencias compatibles (solo desarrollo, no se publican).

---

## 17.11 Lo que fija la fase 1 para las fases 2 y 3

- El juego carga `data/mapa.json` (una vez) y `data/mensajes/{n}.json` del caso abierto. Descifra **solo el texto del mensaje actual** al presentarlo (en el DOM solo ese texto) y su ficha **solo al responder**; puntúa con `puntuarMensaje` y luego revela.
- Fuente: carga `fonts/mensajes/{id}.woff2` del mensaje actual con `FontFace` bajo una familia CSS **constante** (p. ej. `mensaje-actual`); se pinta cuando la fuente está lista. El elemento del texto **no lleva `lang`** del idioma (usa `dir="auto"`); nada en ids, clases o `data-*` dice el alfabeto ni el idioma.
- Respuesta guardada: `{tipo: 'sello'}` o `{tipo: 'punto', lat, lon}` con 2 decimales, y sus puntos (0–1000); total del día 0–5000. Almacenes previstos `identifaiit.mensaje.v1` e `identifaiit.mensaje.archivo.v1`.
- El mapa (proyección y zoom) es libre en la fase 2: los datos están en lon/lat; los clics se pasan a lat/lon con `normalizarLon`.
- Pendiente de la fase 2: regla de pestaña oculta, temporizador (ninguno por ahora), textos y compartir (sin idiomas ni textos, como los demás retos).
- Archivo (fase 3): con la ficha basta (texto, nombres, zonas, nota, artículo y traducción UDHR); las fuentes publicadas sirven para las páginas archivadas.

---

## 17.12 Criterios de aceptación de la fase 1 (8.56)

### js/mensaje.js (node --test)
499. Los vectores G1–G16 de 17.4 dan exactamente los puntos indicados y las distancias dentro de su tolerancia.
500. Propiedades en 2 000 puntos aleatorios: `distanciaKm` simétrica y ≥ 0; desigualdad triangular (± 1e-6 km); `distanciaPoligonoKm` = 0 si y solo si `dentroDePoligono` (salvo bordes a < 0,01 km); `puntuarMensaje` siempre entero en [0, 1000]; desplazar un punto 360° en longitud no cambia nada.
501. `ofuscar/desofuscarTextoMensaje` y `…FichaMensaje`: ida y vuelta en 300 casos (latino, cirílico, árabe, devanagari, tailandés, CJK; fichas reales con 90 países y con 3 círculos; inventadas); todos los bloques miden 2048 y 1368 caracteres; con otro `n`, otra posición u otra clave → `null` o distinto; el bloque de texto descifrado como ficha (y al revés) → `null`; textos de 99 o 251 grafemas, con `\n`, o fichas con un campo de más → `TypeError` al ofuscar y `null` al descifrar; basura → `null` sin lanzar. Vectores de regresión fijados (17.2.2).
502. `validarMapa` y `validarDiaMensajes` aceptan los ejemplos de 17.2 y rechazan: versión distinta, campos extra, 4 textos, bloque de 2047, clave de 7, anillo de 2 puntos, `|Δlon| > 180` fuera de los polos, código `'E1'`.

### Herramientas (node --test, con fixtures sin red)
503. Lectores: el XML mínimo de UDHR extrae artículos 1–30 (sin títulos ni preámbulo) y decodifica entidades; rechaza XML con `<!DOCTYPE` o entidades externas. CSV con comillas y saltos de línea en campos. Una URL fuera de la lista de dominios → error.
504. Mapa: con un GeoJSON de prueba, el anillo mayor de un país diminuto (0,004° de lado) sobrevive como caja; un islote pequeño que no es el mayor se descarta; Somaliland pasa a `SO`; el resultado cumple `validarMapa`. Con el mapa real: existen `AD`, `MT`, `MC`, `SM`, `VA`, `LI`, `SG`, `BH`, `TV`, `NR`, `MV`, y ≤ 600 KB.
505. Zonas: `lit` con CLDR de prueba (`lt` en `LT` 85 %, en `IE` 1 %) → `p: ['LT']` y su círculo de 250 km; `radio_km` de `ajustes.json` lo cambia; un idioma solo con coordenadas → solo círculo; sin ninguno → no elegible; macrolengua de respaldo marcada.
506. Fragmentos: todos 100–250 grafemas, frases completas, NFC, ≤ 1524 bytes y de los artículos 1–30; un idioma con < 3 → no elegible.
507. Dificultad: tabla de 17.5.2 con casos frontera (20 M exactos → H = 1; 2 M → H = 2; `Geor` con 3,7 M → media); `ajustes.json` manda.
508. Inventados: misma mezcla y semilla → mismo texto; 100–250 grafemas; todo grafema aparece en algún corpus mezclado; ninguna ventana de 20 grafemas coincide con un texto del banco del mismo alfabeto (prueba con un corpus diseñado para provocar coincidencias: se rechaza y reintenta); la nota nombra exactamente `m` en los dos idiomas; un alfabeto con un solo grupo genera inventados de ese idioma, con la nota de uno solo.
509. Selección: con un banco de prueba de 400 grupos durante 200 días, ningún grupo se repite en 45 números; 0–2 inventados al día; huecos y cupos según 17.6.5 (con `P_F = 30`, 2 de cada 3 días tienen fácil); con un banco de 150 grupos aparece el error de "Sin idiomas" en el día que toca y no antes; misma semilla → misma propuesta.
510. Flujo: `--revisado` publica exactamente la propuesta (los textos y fichas descifrados de `data/mensajes/` son idénticos a los de `propuesta.json`); cambiar un carácter de `propuesta.json` o de una fuente de `propuesta/` → error de huella y nada escrito; `--descartar=2.3` solo cambia esa posición y respeta tipo y hueco; con propuesta pendiente, `npm run mensajes` sin `--nueva` → error; nunca reescribe un día publicado.
511. `--ejemplo`: genera 7 días y la página; tras ejecutarlo, `data/`, `fonts/`, `privado/mensajes/banco.json` (incluidos `usos`) y `propuesta.json` quedan idénticos byte a byte.
512. **No fugas**: en `data/mensajes/*.json` generados no aparece en claro ningún texto, nombre de idioma, ISO, código de país ni nota (búsqueda de todas las cadenas descifradas en el JSON crudo); los ids de fuente son aleatorios (dos propuestas iguales con semillas distintas dan ids distintos) y no contienen palabras prohibidas; la salida de consola de todas las órdenes no contiene textos, nombres de idioma, ISO ni notas.
513. `validar` (raíz temporal): sin `data/mensajes/` → sin errores; detecta cada error de 17.9 (hueco de `n`, bloque roto, país inexistente, 3 inventados, fuente que falta, id con palabra prohibida, idioma repetido a 44 números, texto en claro en una página, archivo de `privado/` en git); con `--estricto`, `usos` que no coinciden → error.
514. Créditos: `FUENTES_MENSAJES` tiene las 5 fuentes con licencia y URL; la página de créditos generada **no** cambia en la fase 1.

### Entrega
515. Con las descargas reales: `--banco` termina; informe con idiomas elegibles (total, por dificultad y por alfabeto), alfabetos con inventados, tamaño de `data/mapa.json` (crudo y gzip), tamaño medio de `data/mensajes/{n}.json` y de las fuentes por día (de la prueba) y cualquier problema de licencias.
516. `npm run mensajes -- --ejemplo` produce `capturas/mensajes/ejemplo/revision.html` con 7 días, legible sin conexión; `npm test` y `npm run validar -- --estricto` sin errores; commit en la rama, sin merge a `main`.
517. Filtro de nombres (17.5.3): `leerLocales` sin variantes por región ni `und`; URL y rutas de descarga permitidas; índices con todos los locales, variantes `-alt-` y minúsculas; `delatores` con Ghana/Ghanas (sí) y Ghanaian (no), Mali/malicious (no), nombres de 1–2 letras ignorados, nombres de 3 letras solo como palabra entera, sin diacríticos ni letras repetidas (Drèents = Drents), subcadena en CJK, coreano, árabe y hebreo; zonas: variantes con país (arz → EG), grandes lenguas solo con su lista (el inglés no es de Nigeria); inventados con el filtro de los idiomas de su mezcla.

---

## 17.13 Plan de tareas de la fase 1 (9.24)

Una tarea = un commit. Todas del **archivero** salvo la 202 [D-334, DP-166].

| # | Tarea | Depende de | Criterios | Commit |
|---|---|---|---|---|
| 202 | P16: `CLAUDE.md` (cambios al final de `docs/_decisiones-mensaje.md`), D-319 a D-335 y DP-158 a DP-170 en `DECISIONES.md`, índice de `ESPECIFICACION.md`, `privado/` en `.gitignore`, `.claude/agents/archivero.md` (puede escribir `js/mensaje.js` en la fase 1). | coordinador | — | `docs: spec 3.6, Mensaje interceptado (fase 1)` |
| 203 | `js/mensaje.js`: geodesia y puntuación; `tests/mensaje-geo.test.mjs`. | 202 | 499, 500 | `feat: distancias y puntuación de Mensaje interceptado` |
| 204 | `js/mensaje.js`: ofuscación y validación; `tests/mensaje-datos.test.mjs`; vectores de regresión en DECISIONES. | 203 | 501, 502 | `feat: formato y ofuscación de data/mensajes` |
| 205 | `mensajes-fuentes.mjs`: `--descargar`, manifiesto, lectores; fixtures; ejecutar la descarga real; comprobar licencias (17.10). | 204 | 503 | `feat: descargas y lectores de Mensaje interceptado` |
| 206 | Mapa: simplificación, `EQUIVALENCIAS_NE`, `data/mapa.json`. | 205 | 504 | `datos: mapamundi de Mensaje interceptado` |
| 207 | Banco: idiomas, grupos, nombres, fragmentos, zonas, dificultad, `ajustes.json`, `--banco` y su resumen. | 206 | 505–507 | `feat: banco de idiomas de Mensaje interceptado` |
| 208 | `subset-font` en `devDependencies`, `FUENTES_NOTO`, subconjuntos y comprobación de `cmap`. | 207 | parte de 506 | `feat: subconjuntos de fuentes Noto` |
| 209 | `mensajes-inventar.mjs`: n-gramas, comprobación de coincidencias, notas. | 207 | 508 | `feat: generador de textos inventados` |
| 210 | Selección (17.6.5) y propuesta. | 208, 209 | 509 | `feat: propuesta diaria de mensajes` |
| 211 | Página de revisión, `--revisado`, `--descartar`, `--nueva`, `--dias`, `--ejemplo`; pruebas de no fugas. | 210 | 510–512 | `feat: revisión y publicación de mensajes` |
| 212 | `validar.mjs` (17.9). | 211 | 513 | `feat: validar Mensaje interceptado` |
| 213 | `creditos.mjs`: `FUENTES_MENSAJES` y Noto preparados, sin publicar. | 205 | 514 | `feat: créditos preparados de Mensaje interceptado` |
| 214 | Entrega: `--banco` real, `--ejemplo`, `npm test`, `npm run validar -- --estricto`, informe (515). | 212, 213 | 515, 516 | `datos: banco y revisión de prueba de Mensaje interceptado` (solo lo versionable: nunca `privado/` ni `capturas/`) |
| 215 | Revisión de 499–516 y de no fugas. | asuntos-internos, tras 214 | — | — (no edita) |
| 216 | Usuario: DP-158 a DP-170, revisar la página de prueba; `npm run mensajes` en `/nuevo-lote` (17.13 de `_decisiones-mensaje.md`). | usuario | — | — |

---

## 17.14 Riesgos

- **R70. Fuentes futuras públicas**: alguien puede bajar todas las `fonts/mensajes/*.woff2` y deducir alfabetos o hasta idiomas por los caracteres, pero sin saber de qué día ni posición son (el id solo está en el bloque ofuscado). Freno casual (D-22). Aceptado.
- **R71. Simplificación del mapa**: costas y fronteras con error de ~5 km; un clic en un hueco entre vecinos o en un islote descartado puntúa ≥ 998 en vez de 1000. Aceptado.
- **R72. Fáciles escasos**: con pocos idiomas fáciles, muchos días no tienen fácil (17.6.5, cupos). Se ve en `--banco`; se corrige con `ajustes.json` o con DP-163.
- **R73. Licencias de UDHR**: si alguna traducción tiene restricciones, se excluye; si el conjunto no se puede usar, se para la fase 1 y se pregunta al usuario.
- **R74. Tamaño CJK**: un subconjunto CJK de 250 grafemas puede pasar de 100 KB; aceptable por mensaje. Si no, DP-164.
- **R75. `Intl.Segmenter` y frases** en alfabetos sin puntuación de fin de frase: cortes en espacios; la revisión humana lo vigila.

## 17.15 Decisiones

D-319 a D-335 y DP-158 a DP-170 en `docs/_decisiones-mensaje.md` (2026-12-14), para incorporar a `docs/DECISIONES.md`.
