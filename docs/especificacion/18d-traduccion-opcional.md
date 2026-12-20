# identifAI-it: especificación técnica, versión 3.8b · 18d. Mensaje interceptado: traducción opcional

Parte de la especificación **3.8** (índice en `docs/ESPECIFICACION.md`) [D-378]. Recoge la decisión del usuario del 2026-12-19 tras el informe de la tarea 234 (con la traducción obligatoria quedaban 182 idiomas y 170 grupos: margen −10 frente a 180 y días «Sin idiomas» en la simulación): **la traducción es OPCIONAL, no un requisito de elegibilidad**. Rama `feature/mensaje-datos`, **sin merge a `main`**.

**No sube versión (3.8b)**: la 3.8 todavía no está implementada en el juego (tareas 235–244 pendientes) y no hay nada publicado. **Manda sobre 18c solo en lo que difiere**; donde esta sección no dice nada, sigue valiendo 18c (descargas, lector de enlaces, validez y elección de cada traducción, bloque de 1.536 bytes, `data/mensajes/{n}.json` versión 2, ajuste de letra, no fugas, contenido sin cambios hasta el lanzamiento). Toca además, de 17 y 18: 17.2.2 (longitud del texto), 17.2.3 (`s` de 1 a 5), 17.5.2 (fragmentos), 17.6.5 (paso 4, elección del fragmento), 17.7 (longitud de los inventados), 17.8 (lista de revisión) y 18.10.1 (crédito agrupado por autor). Requisito previo **P19** (18d.10).

Vocabulario (además del de 18c):
- **Lengua aplicable** de un idioma `L`: cada lengua de destino (`eng` para `en`, `spa` para `es`) distinta de `L`. Un idioma normal tiene dos; `eng` y `spa` tienen una.
- **Frase completa**: frase utilizable (17.5.2) con al menos una candidata (directa o por cadena, 18c.1.4) en **cada** lengua aplicable.
- **Fragmento traducible completo**: fragmento con traducción (lista no nula) en cada lengua aplicable.
- **Legible en `x`** (`x` = `en` o `es`) un mensaje real: tiene traducción a la lengua de `x` **o** ya está escrito en ella (`ficha.i === 'eng'` para `en`, `'spa'` para `es`).

---

## 18d.1 Elegibilidad e informe [D-379, D-380]

### 18d.1.1 Elegibilidad: vuelve la de 17.5.2

- **Elegible** exactamente como en 17.5.2: tiene zona, **≥ 20 frases utilizables** (`MIN_FRASES`), **≥ 3 fragmentos** (`MIN_FRAGMENTOS`, construidos con 18d.3), nombre, fuente Noto, no es lengua construida ni antigua y no está `excluido`. La traducción **no cuenta** para nada de eso.
- Se **retira** el motivo `sin_traduccion` (desaparece de `MOTIVOS`, del banco y del resumen) y la regla de 18c.2.1 «≥ 20 frases traducibles». DP-190 y DP-191 quedan **retiradas por la decisión del usuario**.
- Inventados (17.7) y cupos (17.6.5): sin cambios de fórmula, sobre el conjunto de elegibles nuevo.
- Valor esperado con los datos del 2026-12-18/19: **≥ 241 idiomas y ≥ 220 grupos** (50/130/61), 27 alfabetos, 24 con inventados. Bajar el mínimo de los fragmentos traducibles a 60 grafemas (18d.3) puede **añadir** algún idioma (más fragmentos), nunca quitarlo. Si sale menos que el 2026-12-18, el archivero lo explica en el informe (p. ej. exports de otra semana).

### 18d.1.2 Informe del archivero (sustituye a 18c.2.3; **sin regla de parada**)

`--banco` imprime (solo recuentos y nombres de alfabeto, nunca textos, autores ni nombres de idioma), y el archivero lo resume al coordinador y en `DECISIONES.md` como ajuste menor de D-380:

1. Idiomas leídos y elegibles; grupos por dificultad; alfabetos con algún elegible y con inventados; comparación con el 2026-12-18 (241, 220; 50/130/61; 27 y 24).
2. **Margen de la ventana de 45**: grupos − 180 y grupos − 225 (esperado: ≈ +40 y ≈ −5); fracción de días con hueco F y con hueco D (`min(1, P / 45)`).
3. Frases: utilizables, completas (con su % directas en todas las lenguas aplicables y % con alguna cadena), con traducción en una sola lengua aplicable, sin ninguna.
4. Fragmentos de los elegibles por **rango de traducción** (18d.2.1, rangos 0 a 4) y por fase (18d.3: traducibles de ≥ 100, traducibles de 60–99, resto); fragmentos de 4 o 5 frases; `fragmentos_largos`; fragmentos no producidos por ficha de más de 1.022 bytes; idiomas elegibles **sin ningún fragmento de rango < 4** (cuántos y de qué alfabetos).
5. **Simulación de 365 días con 8 semillas** (la de 18c, `simularAnio`, ya con la elección de 18d.2): días con «Sin idiomas», inventados forzados, días sin F y sin D, máximo de reales por ventana y mínimo de grupos libres (como antes) y, **nuevo**, sobre los mensajes **reales** elegidos (mínimo–máximo y media de las 8 semillas):
   - % legibles en `en` **y** en `es` (la cifra principal que pide el usuario);
   - % legibles solo en `en`, solo en `es`, en ninguna;
   - % por rango de traducción (0 a 4);
   - % de textos de menos de 100 grafemas y mediana de grafemas de los reales elegidos, frente a la misma mediana y el mismo % del conjunto del que salen las longitudes de los inventados (18d.3.5);
   - y, para dar contexto, % de **todos** los mensajes (5 × 365, inventados incluidos) legibles en las dos.
6. Tamaño medio de `data/mensajes/{n}.json` del lote `--ejemplo` (tras la tarea 236; sigue en ≈ 27,5 KB: el bloque no cambia).

**Sin regla de parada**: el archivero sigue con las tareas 235 y 236 sea cual sea el resultado. Si la simulación da algún día «Sin idiomas» o el margen frente a 180 es negativo, lo destaca como **AVISO** en el informe y el coordinador lo lleva al usuario, pero el trabajo no se detiene.

`informeTraducciones` pierde `parada` y `perdidos`; `lineasInforme` pierde la línea final de parada y gana la del punto 5 nuevo. `resumenTraducciones` pierde «Idiomas que dejan de ser elegibles por falta de traducción».

---

## 18d.2 Prioridad de la traducción al elegir el fragmento [D-382]

### 18d.2.1 Rango de traducción de un fragmento

`rangoTraduccion(traducciones, iso)` (pura, en `herramientas/mensajes-traduccion.mjs`) → entero de 0 (mejor) a 4. Estado de cada lengua aplicable: **directa** (lista sin ninguna entrada con `via`), **cadena** (lista con alguna entrada con `via`) o **nula** (`null`).

| Lenguas aplicables | Estados | Rango |
|---|---|---|
| 2 | directa + directa | **0** |
| 2 | directa + cadena | **1** |
| 2 | cadena + cadena | **2** |
| 2 | una nula y la otra directa o cadena | **3** |
| 2 | nula + nula | **4** |
| 1 (`eng`, `spa`) | directa | 0 |
| 1 | cadena | 2 |
| 1 | nula | 4 |

Vectores (tests): `lit` con `{en: directa, es: directa}` → 0; `{en: directa, es: [directa, cadena]}` → 1 (una entrada por cadena basta para «cadena»); `{en: cadena, es: cadena}` → 2; `{en: null, es: directa}` → 3; `{en: null, es: null}` → 4; `eng` con `{en: null, es: directa}` → 0; `eng` con `{en: null, es: null}` → 4.

### 18d.2.2 Elección (sustituye a la frase del fragmento del paso 4 de 17.6.5)

El grupo y el idioma se eligen como hoy (17.6.5). Dentro del idioma, el fragmento se elige con este orden (lexicográfico; cada paso filtra los empatados del anterior):

1. **Menos usados**: los fragmentos con el menor número de usos (`usos` publicados y días anteriores de la misma propuesta). **La rotación manda**: nunca se repite un fragmento mientras quede otro del idioma con menos usos, tenga o no traducción.
2. **Menor rango de traducción** (18d.2.1).
3. **Mejor nivel** (`art`, 1 = original de autor nativo, D-341): el menor.
4. **Azar** de la propuesta (`elegir(lista ordenada por id, azar)`), como hoy.

Así la traducción manda sobre el nivel (la decisión del usuario pide priorizar la traducción; la preferencia por originales nativos de D-341 se queda como desempate) [DP-198]. Determinista: mismo banco y misma semilla → misma propuesta.

**Cupo de repetición**: no cambia. Un idioma sale como mucho una vez cada 45 números (ventana) y tiene hasta 150 fragmentos, así que el paso 1 casi siempre deja todos sus fragmentos sin usar y el paso 2 elige el mejor traducido; los de rango 4 solo salen cuando ya se han usado todos los de rango menor el mismo número de veces. Como la construcción (18d.3) produce primero los traducibles, el tope de 150 se llena antes con ellos.

`--descartar` (17.6.1) usa la misma elección sobre los candidatos que quedan.

---

## 18d.3 Fragmentos: agrupado de frases traducibles [D-381]

### 18d.3.1 Constantes (en `herramientas/mensajes-tatoeba.mjs`)

| Constante | Valor | Uso |
|---|---|---|
| `FRAGMENTO_MIN` | 100 | mínimo general (resto y fallback) |
| `FRAGMENTO_MAX` | 250 | máximo de todos los textos (reales e inventados) |
| `FRASES_MAX` | 3 | frases por fragmento del resto y del fallback |
| `TRADUCIBLE_MIN` | 60 | mínimo de un fragmento traducible completo |
| `TRADUCIBLE_FRASES_MAX` | 5 | frases por fragmento traducible completo |

Grafemas = `contarGrafemas(unirFrases(grupo, alfabeto))` (con el espacio de unión; sin él en chino y japonés), no la suma de las frases.

### 18d.3.2 `traducirFrases` (cambia)

`traducirFrases(utiles, L, fuente)` pone a **cada** frase útil `cand = {en, es}` con, por lengua: `null` si no es aplicable (lengua propia), `[]` si no tiene ninguna candidata, o la lista de hasta `CANDIDATAS` (4) ordenada (18c.1.4). Devuelve **todas** las útiles (no solo las traducibles). Nuevo `esCompleta(f)` = toda `cand` no nula tiene longitud > 0. `peso` como hoy (grafemas de la primera candidata de cada lengua no nula; 0 si `[]`).

`traducirGrupo(grupo, {largo})` (fase 1) no cambia: todas las lenguas aplicables o `null`. Nueva `traducirGrupoPorLengua(grupo, {largo})` (fases 2 y 3): por cada lengua aplicable, la lista (cada frase su mejor candidata no usada por otra frase del grupo en esa lengua) o `null` si alguna frase no tiene candidata libre o si la unida pasa de 400 grafemas (entonces `largo(id)`); si el JSON `{v:1, en, es}` pasa de 1.534 bytes, se pone a `null` la lengua de más bytes y se vuelve a medir. Nunca devuelve `null` entero: como mucho `{en: null, es: null}`.

### 18d.3.3 `fragmentosDeFrases(frases, max = 150, {traducir, traducirPorLengua, cabeFicha})` (sustituye a 17.5.2 «Fragmentos» y 18c.2.1)

Orden barajado estable y por niveles como hoy (`semillaDe(id)`, nivel ascendente). Un único conjunto `usadas` para todas las fases: **ninguna frase entra en dos fragmentos**. Se para al llegar a `max`. «Emitir» un grupo = comprobar `textoMensajeValido` con el mínimo de su fase, que el texto no se repite, la traducción de su fase y `cabeFicha(grupo)`; si todo vale, se marcan sus frases en `usadas`.

**Fase 1, traducibles completos** (solo frases con `esCompleta`; traducción con `traducirGrupo`, que debe dar todas las lenguas aplicables):
- **1a.** Para cada nivel: **sueltas** de `FRAGMENTO_MIN`–`FRAGMENTO_MAX` grafemas; después **grupos** por clave `autor|alfabeto` (mismo autor y nivel): se van añadiendo frases en el orden barajado; en cuanto el grupo tiene ≥ 2 frases y ≥ `FRAGMENTO_MIN` grafemas se intenta emitir. Si llega a `TRADUCIBLE_FRASES_MAX` (5) frases sin alcanzar el mínimo, se quita la más corta y se sigue.
- **1b. Rescate** (después de 1a en todos los niveles; mismo recorrido por niveles): **sueltas** de `TRADUCIBLE_MIN`–99 grafemas y **grupos** como en 1a pero con mínimo `TRADUCIBLE_MIN` (60).
- **Cómo se deshace** un grupo de la fase 1 que no se puede emitir:
  - texto de más de 250 grafemas → se quita la última frase añadida;
  - `traducirGrupo` da `null` (traducción repetida sin candidata libre, más de 400 grafemas o más de 1.534 bytes) → se quita la frase de mayor `peso` (en empate, la última añadida), como hoy;
  - `cabeFicha` falso → se quita la última frase añadida;
  - las frases quitadas **siguen libres** (no van a `usadas`) para otro grupo de la misma fase o para las fases 2 y 3.
- Al acabar la fase 1, las frases de los grupos que no llegaron a emitirse quedan libres.

**Fase 2, resto** (todas las frases útiles que no están en `usadas`, completas o no; reglas de siempre): para cada nivel, sueltas de 100–250 y grupos de 2–3 frases del mismo autor y nivel con ≥ 100 grafemas (al pasar de 3 sin llegar, se quita la más corta). Traducción con `traducirGrupoPorLengua`: **un fragmento de la fase 2 nunca se descarta por la traducción** (una lengua sin traducción queda `null`); solo por el texto (más de 250 → se quita la última) o por `cabeFicha`.

**Fase 3, fallback** (solo si tras las fases 1 y 2 hay menos de 20 fragmentos, como hoy): grupos por clave `alfabeto` (autores distintos) con las reglas de la fase 2.

Cada fragmento lleva siempre `traducciones: {en, es}` (listas alineadas con `frases`, o `null`) y `rango` (18d.2.1, para el informe y la revisión). `frases` admite de 1 a 5 entradas; `art` = el peor nivel del grupo, como hoy.

`cabeFicha(grupo)` lo da `construirBancoTatoeba`: arma la ficha versión 2 del idioma (17.2.3, con `s` del grupo) y comprueba `Buffer.byteLength(JSON.stringify(ficha)) ≤ 1022`. Solo puede fallar con 4–5 frases y autores largos en idiomas con muchos países; el archivero lo cuenta en el informe (punto 4).

Vectores mínimos (fixtures de `tests/mensaje-banco.test.mjs`, idioma `lit`, mismo autor y nivel salvo que se diga):
- 5 frases completas de 14 grafemas → **un** fragmento de 5 frases (74 grafemas, fase 1b, rango según sus candidatas).
- Las mismas 5 frases **sin** candidatas → ningún fragmento (con 3 frases no llegan a 100).
- Una frase completa de 70 grafemas sola → fragmento suelto de la fase 1b.
- Una frase **no** completa de 70 grafemas → no sale (la fase 2 exige 100).
- 3 frases sin traducción de 40 grafemas → un fragmento de fase 2 (122 grafemas) con `{en: null, es: null}`, rango 4.
- 2 frases de 60 con candidata en `en` y sin ninguna en `es` → fase 2, `{en: [2 entradas], es: null}`, rango 3.
- Dos frases completas de 55 grafemas con la misma única candidata española → en la fase 1 no salen juntas (se quita la de más peso) ni solas (menos de 60); en la fase 2 salen juntas (111 grafemas) con `en` lista y `es: null`, rango 3.
- Ninguna frase en dos fragmentos; con `max = 3` y 6 traducibles y 6 sin traducción, los 3 son de la fase 1.

### 18d.3.4 Longitud del texto (cambia 17.2.2) y validación

- `textoMensajeValido(texto)` (`js/mensaje.js`): NFC, sin saltos de línea, de **60 a 250** grafemas (nueva constante `MENSAJE_TEXTO_MIN_GRAFEMAS = 60`; `MENSAJE_TEXTO_MAX_GRAFEMAS = 250`). `desofuscarTextoMensaje` la usa: el bloque de texto no cambia (1.536 bytes, vectores de D-321 iguales).
- La regla «menos de 100 solo con traducción completa» es de las **herramientas** y de `validar`, no del juego (el juego no sabe si un texto es real hasta responder).
- **`validar`** (amplía 18c.11, error con y sin `--estricto`): un mensaje real cuyo texto tiene menos de 100 grafemas debe ser legible en `en` y en `es` (vocabulario de 18d) con su traducción descifrada; si no → «Mensaje n.º N, posición P: texto de menos de 100 grafemas sin traducción completa.» (sin imprimir el texto). Un inventado de 60–250 vale.
- `fichaMensajeValida`: `s` de **1 a 5** frases (antes 1 a 3); la ficha sigue en versión 2 y en su bloque de 1.024 bytes (≤ 1.022 de JSON).
- **Página de revisión** (17.8, 18c.8): por cada mensaje, sus grafemas y su número de frases, con la marca «corto (60–99)» si tiene menos de 100 y «4–5 frases» si las tiene; el estado de traducción de cada real («completa: directa», «completa: con cadena», «solo inglés», «solo español», «sin traducción», «ya en inglés/español»); en la cabecera del día, cuántos reales son legibles en las dos lenguas. `LISTA_REVISION_MENSAJES`: el punto 8 pasa a «La traducción al inglés y al español de cada texto real **que la tenga** corresponde al texto, frase a frase, y está bien escrita.» y gana un **punto 9** al final: «Los textos cortos (menos de 100 grafemas) y los que unen 4 o 5 frases se leen como un mensaje razonable y no se repiten entre sí.»

### 18d.3.5 Inventados (cambia 17.7)

- Terminan en un fin de frase con **60–250** grafemas (antes 100–250), con el mismo `textoMensajeValido`.
- **Longitud objetivo**: se saca de los grafemas de los fragmentos reales del alfabeto **que la selección favorece**: los de rango ≤ 3 (con alguna traducción) si el alfabeto tiene al menos 20; si no, de todos. Así un texto corto no delata que es real. El informe (18d.1.2, punto 5) compara las dos distribuciones; si el % de textos de menos de 100 difiere en más de 10 puntos, el archivero lo registra como ajuste y lo corrige (p. ej. muestreando con el rango de 18d.2).

---

## 18d.4 Bloque `traducciones[i]` (cambia 18c.3.2) [D-383]

El bloque, su semilla, su tamaño (1.536 bytes, 2.048 caracteres base64 sin `=`), `data/mensajes/{n}.json` **versión 2** y su tamaño (≈ 27,5 KB) **no cambian**. Las 5 posiciones llevan siempre su bloque, de la misma longitud, sea el mensaje inventado, real con traducción o real sin ella: ni el archivo ni el tamaño dicen nada.

JSON (sigue siendo la **versión 1** de la traducción; claves exactas `v`, `en`, `es`; cada lengua `null` o lista):

Real con las dos (lituano; la española por cadena), `TRADUCCION_EJEMPLO` (sin cambios):
```json
{"v":1,"en":[["The library is closed on Sundays.",1000001,"ejemplo_en",0,null]],"es":[["La biblioteca cierra los domingos.",1000002,"ejemplo_es",1,["eng",1000001]]]}
```
Real con solo inglés, `TRADUCCION_EJEMPLO_PARCIAL` (nuevo):
```json
{"v":1,"en":[["The library is closed on Sundays.",1000001,"ejemplo_en",0,null]],"es":null}
```
Inventado, real sin traducción, real en una de las dos lenguas sin traducción a la otra y ficha versión 1, `TRADUCCION_EJEMPLO_INVENTADO` (sin cambios; el mismo JSON para todos):
```json
{"v":1,"en":null,"es":null}
```

Reglas (`traduccionMensajeValida`, cambia 18c.3.2): `v === 1`; `en` y `es`, cada uno `null` o lista de **1 a 5** entradas; si las dos son listas, de la misma longitud. Entradas, ids sin repetir por lengua, 400 grafemas por lengua y 1.534 bytes: como en 18c.

Correspondencia (`traduccionCorresponde(tr, ficha)`, sustituye a la de 18c.3.2):
- Inventado (`t: 1`) o ficha versión 1: `en === null` y `es === null`.
- Real versión 2: si `ficha.i === 'eng'`, `en === null`; si `ficha.i === 'spa'`, `es === null`; **cada lista no nula** mide `ficha.s.length`; ningún id de traducción es igual a un id de `ficha.s`. Una lengua `null` en un idioma que no es el suyo **vale** (sin traducción).

**Vectores** (los calcula el archivero en la tarea 235, los fija en `tests/mensaje-datos.test.mjs` y los copia en `DECISIONES.md` como ajuste menor de D-383): `ofuscarTraduccionMensaje(X, 'AAAAAAAA', 1, 0, () => 0)` con `X` = `TRADUCCION_EJEMPLO`, `TRADUCCION_EJEMPLO_PARCIAL` y `TRADUCCION_EJEMPLO_INVENTADO`. Los de D-321 no cambian.

Banco (18c.2.2): cada fragmento lleva siempre `traducciones` y `rango`; cada idioma, `frases_traducibles` (= completas), `frases_cadena`, `frases_parciales` (con candidata en alguna lengua aplicable pero no en todas), `fragmentos_largos`, `fragmentos_ficha` (no producidos por `cabeFicha`) y `fragmentos_por_rango: [r0, r1, r2, r3, r4]`. Raíz: `traducciones: {pivotes, max_saltos: 2, max_grafemas: 400, min_traducible: 60, frases_traducible: 5}`. Un banco sin `traducciones` sigue dando el error de 18c.2.2. `propuesta.json`: cada mensaje lleva `traduccion` (los inventados y los reales sin traducción, `{"v":1,"en":null,"es":null}`).

---

## 18d.5 Juego y revelación [D-384]

### 18d.5.1 Estados de la traducción (sustituye a 18c.5.1, puntos 2 a 4)

Nueva función pura `estadoTraduccion(ficha, traduccion, idioma)` en `js/mensaje.js` (agente-de-campo) y constante `LENGUA_DESTINO = Object.freeze({en: 'eng', es: 'spa'})`. Se evalúa en este orden:

| Orden | Condición | Estado | Lo que se ve bajo el texto |
|---|---|---|---|
| 1 | `ficha === null` | `nada` | nada |
| 2 | `ficha.t === 1` (inventado, también ausente) | `inventado` | «Este texto no significa nada: es una falsificación.» / «This text means nothing: it's a forgery.» (cursiva gris oscuro, `#mensaje-traduccion-nula`) |
| 3 | `ficha.v !== 2` o `traduccion === null` (no se descifra o no corresponde) | `nada` | nada (`console.warn` interno, como 18c) |
| 4 | `ficha.i === LENGUA_DESTINO[idioma]` (ya está en la lengua de la interfaz) | `propia` | **nada**: ni botón ni línea (DP-193 se queda con su opción por defecto: el nombre del idioma ya se ve en la revelación) |
| 5 | `traduccion[idioma] !== null` | `boton` | botón «Ver traducción» / «Show translation» (18c) |
| 6 | si no | `sin` | línea discreta «Sin traducción disponible» / «No translation available» (`#mensaje-traduccion-aviso`), sin botón |

- El **crédito de la traducción** (18c.5.4) solo existe en el estado `boton` y con la traducción a la vista. En `sin` y `propia` no hay crédito de traducción (el de la frase original, 18.10.1, sí, como siempre en los reales).
- Todo se pinta desde `estado.idioma`: un mensaje puede estar en `boton` en un idioma y en `sin` en el otro (p. ej. `{en: lista, es: null}`).
- La línea de `sin` es **estática** (sin `aria-live` ni anuncio): se lee al recorrer la ficha. Un lector de pantalla no se pierde nada porque no hay botón que buscar.
- `MENSAJE_TRADUCCION` (18c.5.2): condición nueva `revelacion`, `ficha.t === 0`, `traduccion !== null` **y** `traduccion.en !== null || traduccion.es !== null`; si no, el mismo objeto. main.js solo lo despacha con el estado `boton`. Si el idioma cambia a uno en que el estado es `sin` o `propia`, main.js ignora `verTraduccion` (pinta `data-traduccion="no"`).
- Ficha del resultado (`dialog#ficha`): los mismos estados, con `#ficha-mensaje-traduccion-aviso`.

### 18d.5.2 Contrato HTML (perito-visual; amplía 18c.5.3)

Dentro de `#mensaje-ficha-cuerpo`, justo después de `#mensaje-traduccion-nula`:
```html
<p id="mensaje-traduccion-aviso" hidden></p>
```
y en `#ficha-mensaje`, tras `#ficha-mensaje-traduccion-nula`:
```html
<p id="ficha-mensaje-traduccion-aviso" hidden></p>
```
- main.js le pone `textContent = textos.mensaje.sin_traduccion` y quita `hidden` solo en el estado `sin` de la revelación (o de la casilla abierta del resultado); en `responder` y al salir, vacío y con `hidden`. Ningún atributo nuevo; los ids no contienen palabras prohibidas (CLAUDE.md, anti-trampas).
- **Estilo** (perito-visual): discreto, como el crédito: `font-family: var(--fuente-cuerpo)`, **sin cursiva**, 12–13 px, color `#625a49` sobre el papel (≥ 4,5:1), una línea, dentro de la caja de medida (cuenta para `ajustarLetra`, 18c.6). Con `prefers-reduced-motion`, nada que animar.
- **Créditos con hasta 5 frases** (18d.6): el perito comprueba que el crédito original de 5 frases y el de la traducción de 5 autores caben en la composición de 18c.6.3.

### 18d.5.3 Textos (cronista; amplía 18c.5.6)

| Clave | `en` | `es` | Estado | Dónde |
|---|---|---|---|---|
| `mensaje.sin_traduccion` | No translation available | Sin traducción disponible | **exacto** | main.js |
| `creditos.mensajes_intro` | (abajo) | (abajo) | propuesta (sustituye a la de 18c.9) | creditos.mjs |

`mensaje.sin_traduccion` ≤ 30 caracteres. `creditos.mensajes_intro`:
- en: "The real messages are sentences from Tatoeba by their authors (CC BY 2.0 FR; some CC0 1.0). Once you answer, each real message shows its author with a link to the sentence and, when Tatoeba has one, its English or Spanish translation, also from Tatoeba, with its own author and license; some translations are indirect, through a third language. Changes: some messages join two to five sentences by the same author; spacing and Unicode form are normalised. Made-up texts are generated from a statistical model of Tatoeba sentences."
- es: "Los mensajes reales son frases de Tatoeba de sus autores (CC BY 2.0 FR; algunas, CC0 1.0). Al responder, cada mensaje real muestra su autor con un enlace a la frase y, cuando Tatoeba la tiene, su traducción al inglés o al español, también de Tatoeba, con su autor y su licencia; algunas traducciones son indirectas, a través de un tercer idioma. Cambios: algunos mensajes unen de dos a cinco frases del mismo autor; se normalizan los espacios y la forma Unicode. Los textos inventados salen de un modelo estadístico de frases de Tatoeba."

«Cómo jugar» (18c.10, punto 3, solo dentro de `solo-mensaje`): la frase pasa a «En Mensaje interceptado, los mensajes reales con traducción en Tatoeba muestran "Ver traducción"; los que no la tienen lo indican, y los inventados avisan de que el texto no significa nada.» (y su versión en inglés).

---

## 18d.6 Crédito con varias frases del mismo autor (cambia 18.10.1 y 18c.5.4) [D-385]

Con hasta 5 frases (casi siempre del mismo autor, fase 1) el crédito «CK, CK, CK, CK, CK» ocuparía demasiado. Nueva función pura `agruparCredito(frases)` en `js/mensaje.js` (agente-de-campo): `frases` = `[{id, autor}]` en orden → `[{autor, frases: [{id, posicion}]}]`, un elemento por autor en orden de primera aparición (`posicion` = 1…5, la de la frase en el fragmento).

Composición (en `#mensaje-credito`, `#mensaje-traduccion-credito` y sus copias del resultado):
- autor con **una** frase: un `<a>` con el autor como texto (como hoy);
- autor con **varias**: el autor como texto y, entre paréntesis, un `<a>` por frase con su `posicion` como texto, separados por ", " (p. ej. «Frases de Tatoeba · CK (1, 2, 3, 4, 5) · CC BY 2.0 FR»); `aria-label` de cada enlace = `rellenar(mensaje.credito_aria, {id, autor})` (o `traduccion_credito_aria`), como hoy;
- autores separados por ", "; licencia y aviso de cadena como hoy.

Mismos enlaces, mismas URL constantes, nada nuevo en `validar` [DP-197].

---

## 18d.7 Criterios de aceptación (8.58, continúa tras 585)

**Criterios de 18c que cambian**: 557 (dos frases con la misma mejor traducción: en la fase 1 no salen juntas; en la fase 2, esa lengua `null`), 558 (lo sustituye 587), 559 y 560 (los sustituyen 588 y 592), 561 (rechaza 6 entradas en lugar de 4; acepta `es: null` con `en` lista en cualquier idioma), 562 (lo sustituye 595), 563 (1 a 5 frases; reales sin traducción y parciales), 565 (reales sin traducción con `{"v":1,"en":null,"es":null}`), 566 (9 puntos; estado y longitud), 576 (sin cambios) y 579 (traducción de 400 grafemas con **5 frases y 5 autores distintos de 15 caracteres**, y crédito original de 5 frases del mismo autor).

### Herramientas (archivero; node --test con fixtures sin red)
586. `traducirFrases` devuelve todas las útiles; `cand[x]` es `null` en la lengua propia, `[]` sin candidatas y lista ordenada si las hay; `esCompleta` verdadero solo con candidatas en cada lengua aplicable (`eng` con `es` vacía → falso; `eng` con `es` lista → verdadero).
587. `fragmentosDeFrases`: los vectores de 18d.3.3; ningún texto de fase 2 o 3 baja de 100 grafemas; ninguno pasa de 250; ningún fragmento de fase 1 tiene una lengua aplicable `null`; ningún fragmento pasa de 5 frases (ni de 3 fuera de la fase 1); `frases[k].texto` unidas = `texto`; ninguna frase en dos fragmentos; un grupo cuya ficha pasaría de 1.022 bytes no sale y cuenta en `fragmentos_ficha`.
588. Elegibilidad: un idioma con 25 frases utilizables sin ninguna traducción y 3 fragmentos → **elegible**; con 19 utilizables → motivo `frases`; `MOTIVOS.sin_traduccion` no existe; el corpus de inventados no cambia por la traducción.
589. `rangoTraduccion`: los vectores de 18d.2.1.
590. Elección del fragmento (`tests/mensaje-seleccion.test.mjs`): entre fragmentos sin usar de rangos 4, 1 y 3 → el de rango 1; con el de rango 1 usado una vez y los otros sin usar → el de rango 3 (la rotación manda); a igual rango, el de mejor nivel; a igual rango y nivel, el azar (misma semilla → mismo resultado); `--descartar` respeta el orden.
591. Inventados: un texto de 60–99 grafemas vale, uno de 59 no; la longitud objetivo sale de los fragmentos de rango ≤ 3 si hay ≥ 20 en el alfabeto y, si no, de todos.
592. Informe (`tests/mensaje-informe.test.mjs`, banco de prueba pequeño): campos de 18d.1.2 con valores exactos en el banco de prueba (% legibles en las dos, solo `en`, solo `es`, ninguna; por rango; % < 100); sin `parada`; las líneas no contienen textos, autores ni nombres de idioma.
593. **Entrega del informe** (tarea 246, datos reales): los 6 puntos de 18d.1.2 en el mensaje al coordinador y como ajuste en `DECISIONES.md`; grupos ≥ 220 o explicación.

### `js/mensaje.js`, datos (archivero; `tests/mensaje-datos.test.mjs`)
594. `traduccionMensajeValida` acepta los tres ejemplos de 18d.4 y uno de 5 entradas; rechaza 6 entradas y `en`/`es` de longitudes distintas (y el resto de 561).
595. `traduccionCorresponde`: inventado con dos `null` → verdadero; inventado con una lista → falso; `FICHA_EJEMPLO_TATOEBA` (`lit`) con `TRADUCCION_EJEMPLO`, con `TRADUCCION_EJEMPLO_PARCIAL` y con dos `null` → verdadero; `lit` con una lista de 2 entradas → falso; `i: 'eng'` con `en` lista → falso; `i: 'eng'` con `en: null, es: null` → verdadero; id de traducción igual a uno de `ficha.s` → falso.
596. `textoMensajeValido`: 59 grafemas → falso, 60 → verdadero, 250 → verdadero, 251 → falso. `fichaMensajeValida`: `s` de 5 → verdadero, de 6 → falso.
597. Vectores de 18d.4 fijados (los tres); los de D-321 siguen dando lo mismo.

### Flujo, revisión y validar (archivero)
598. `--revisado` (raíz temporal) y `--ejemplo`: los 15 bloques miden lo de 18c.3.3 sea cual sea el tipo y el estado de traducción; un real sin traducción lleva `{"v":1,"en":null,"es":null}` y uno parcial su lengua `null`; las traducciones descifradas son idénticas a las de la propuesta.
599. `validar` (raíz temporal): error con un real de 80 grafemas sin traducción completa (mensaje sin el texto); sin error con un real de 80 legible en las dos, con un inventado de 80 y con un real de 120 sin traducción.
600. Página de revisión: grafemas, número de frases, marcas «corto (60–99)» y «4–5 frases», estado de traducción de cada real y recuento de la cabecera; la lista tiene 9 puntos, con el 8 y el 9 de 18d.3.4.

### `js/mensaje.js` y `js/juego.js`, juego (agente-de-campo; `tests/mensaje-juego.test.mjs`)
601. `estadoTraduccion`: la tabla de 18d.5.1 entera, en `en` y en `es` (incluidos `{en: lista, es: null}` → `boton` en `en` y `sin` en `es`; `i: 'spa'` en `es` → `propia`; ficha v1 → `nada`; inventado con `traduccion: null` → `inventado`).
602. `agruparCredito`: `[A, A, A]` → un autor con posiciones 1, 2, 3; `[A, B, A]` → A (1, 3) y B (2); una frase → un autor con una frase.
603. `MENSAJE_TRADUCCION` con `traduccion = {v:1, en: null, es: null}` en un real → el mismo objeto; con `{en: lista, es: null}` → alterna.

### Navegador (solo Chromium, 390x844 y 640x360, `en` y `es`; casos de `page.route`)
604. **Real sin traducción**: tras confirmar, sin botón; `#mensaje-traduccion-aviso` con «No translation available» / «Sin traducción disponible» exacto, visible, sin cursiva, color con ≥ 4,5:1; sin crédito de traducción; el crédito de la frase sí. En `responder`, `#mensaje-traduccion-aviso` vacío y con `hidden` (amplía 574).
605. **Parcial** `{en: lista, es: null}`: en `en`, botón y traducción; en `es`, la línea de aviso y sin botón; lo mismo en la ficha del resultado.
606. **Crédito agrupado**: un real de 5 frases del mismo autor muestra «‹autor› (1, 2, 3, 4, 5)» con 5 enlaces a sus frases; composición de 579 con 5 frases y 5 autores sin desplazamiento.
607. `npm test` y `npm run validar -- --estricto` sin errores con el lote regenerado (`npm run mensajes -- --ejemplo`).

### Textos (cronista; `tests/textos.test.mjs`)
608. `mensaje.sin_traduccion` existe en `en` y `es`, exacto y ≤ 30 caracteres; `creditos.mensajes_intro` dice «de dos a cinco» / «two to five» y «cuando Tatoeba la tiene» / «when Tatoeba has one».

### Revisión (asuntos-internos)
609. Revisa 586–608 y, en especial: que un texto corto no delata el tipo (18d.3.5 y punto 5 del informe), que `#mensaje-traduccion-aviso` está vacío antes de responder y que el bloque de traducción mide lo mismo en las 5 posiciones.

---

## 18d.8 Plan de tareas (9.26, continúa tras 244)

Las tareas **234 a 244 de 18c** siguen, pero la 234 la rehace la 246 y las 235–244 se hacen **con las enmiendas de esta sección**. Orden: archivero → perito-visual → cronista → agente-de-campo → archivero (242) → asuntos-internos → usuario. Una tarea = un commit, **sin merge a `main`**.

| # | Tarea | Agente | Depende de | Criterios | Commit |
|---|---|---|---|---|---|
| 245 | Esta sección (18d); el coordinador pega los bloques de `DECISIONES.md` y `ESPECIFICACION.md` y aplica P19 (18d.10). | inspector-jefe / coordinador | — | — | `docs: spec 3.8b, traducción opcional en Mensaje interceptado` |
| 246 | Rehacer la 234: elegibilidad de 17.5.2 (sin `sin_traduccion`), `traducirFrases` con todas las útiles, `traducirGrupoPorLengua`, `fragmentosDeFrases` en tres fases (18d.3.3), `cabeFicha`, `rangoTraduccion` y elección del fragmento (18d.2), inventados de 60–250 con su longitud objetivo (18d.3.5), campos del banco (18d.4), informe sin parada (18d.1.2); `--banco` real e **informe** al coordinador. Incluye `MENSAJE_TEXTO_MIN_GRAFEMAS` y `s` de 1 a 5 en `js/mensaje.js` (excepción D-375 ampliada, D-386), que el banco necesita. | archivero | 245 | 586–593, 596 | `feat: traducción opcional y prioridad de fragmentos traducibles` |
| 235 | (enmendada) Parte de datos de `js/mensaje.js`: 18c.4 con las reglas de 18d.4 (listas de 1 a 5, lenguas `null`, nueva correspondencia), tres vectores. | archivero (D-375) | 246 | 561–564 enmendados, 594, 595, 597 | `feat: bloque de traducción de data/mensajes` |
| 236 | (enmendada) Propuesta, `--revisado`, `--ejemplo`, página de revisión (18c.8 + 18d.3.4), `validar` (18c.11 + 18d.3.4), `creditos.mjs`, `paginas.mjs`; **regenerar el lote** (`npm run mensajes -- --ejemplo`) y medir el punto 6 del informe. | archivero | 235 | 565–569 enmendados, 598–600 | `feat: traducciones en la propuesta, la revisión y validar` |
| 237 | (enmendada) Plantilla y CSS de 18c.5.3 **más** `#mensaje-traduccion-aviso` y `#ficha-mensaje-traduccion-aviso` con su estilo (18d.5.2); capturas a mano de los cinco tamaños también con 5 frases y 5 autores. **Sí hace falta el perito**: un elemento nuevo en la plantilla y su CSS. | perito-visual | 245 | parte de 579, 604 | `estilo: traducción en la ficha de Mensaje interceptado` |
| 238 | (enmendada) Textos de 18c.5.6 **más** `mensaje.sin_traduccion` e intro de créditos de 18d.5.3; frase de «Cómo jugar» de 18d.5.3; test. | cronista | 245, 236 | 584, 585, 608 | `docs: textos de la traducción y Cómo jugar sin cambios hasta el lanzamiento` |
| 239 | (enmendada) Juego: lo de 18c **más** `estadoTraduccion`, `LENGUA_DESTINO`, `agruparCredito` y la condición nueva de `MENSAJE_TRADUCCION`; tests. | agente-de-campo | 235 | 570–573, 601–603 | `feat: traducción en el estado de Mensaje interceptado` |
| 240 | (enmendada) main.js: lo de 18c **más** los estados de 18d.5.1 (revelación y ficha del resultado) y el crédito agrupado (18d.6) en los dos créditos. | agente-de-campo | 237, 238, 239 | — | `feat: botón Ver traducción y letra ajustada en Mensaje interceptado` |
| 241 | (enmendada) Pruebas de navegador 574–582 y 604–606 (casos `page.route`: real con traducción, parcial, sin traducción, en la lengua de la interfaz, 5 frases). | agente-de-campo | 236, 240 | 574–583, 604–607 | `test: traducción y ajuste de letra en el navegador` |
| 242 | Como en 18c. | archivero | 241 | 583, 607 | `datos: páginas regeneradas sin cambios del reto` |
| 243 | (enmendada) Revisión de 555–609. | asuntos-internos | 242 | 609 | — |
| 244 | (enmendada) Usuario: DP-192 a DP-199, revisar en `capturas/mensajes/ejemplo/revision.html` los textos cortos y los de 4–5 frases y probar en local (`npx serve`, `http://localhost:3000/es/?probar=mensaje&fecha=2026-12-21`). | usuario | 243 | — | — |

**Tests que cambian** (además de los de 18c.14):
- `tests/mensaje-banco.test.mjs`: fuera `sin_traduccion` y «solo traducibles» (557–559 de 18c); nuevos 586–588 (tres fases, 60–250, 1–5 frases, `cabeFicha`, campos nuevos).
- `tests/mensaje-traduccion.test.mjs` (o donde estén hoy los de `traducirFrases`/`traducirGrupo`): `cand` con `[]`, `esCompleta`, `traducirGrupoPorLengua`, `rangoTraduccion` (589).
- `tests/mensaje-seleccion.test.mjs`: 590; bancos de prueba con `traducciones` y `rango` en cada fragmento.
- `tests/mensaje-inventar.test.mjs`: 60 grafemas y longitud objetivo (591).
- `tests/mensaje-informe.test.mjs`: sin `parada`; campos nuevos (592).
- `tests/mensaje-datos.test.mjs`: `textoMensajeValido` 60, `s` de 5, traducción parcial, tercer vector (594–597).
- `tests/mensaje-flujo.test.mjs`, `tests/mensaje-validar.test.mjs` y el de la página de revisión: 598–600.
- `tests/mensaje-juego.test.mjs`: 601–603; `tests/textos.test.mjs`: 608; `tests/navegador-mensaje.test.mjs`: 604–606.
- Los tests de la fase 1 que usan textos de prueba de 60–99 grafemas como **no válidos** pasan a usar 59.

---

## 18d.9 Riesgos

- **R90. Textos cortos**: 60–99 grafemas (a veces 4–5 frases cortas) dan menos pistas del idioma y pueden sonar a lista de frases sueltas. Mitigación: solo para traducibles completos, rescate después de los de ≥ 100, punto 9 de la revisión, y el informe mide su peso (punto 5).
- **R91. Fuga por longitud**: si los reales elegidos fueran más cortos que los inventados, la longitud delataría el tipo. Mitigación: inventados de 60–250 con la longitud objetivo de 18d.3.5 y comparación en el informe.
- **R92. Menos originales nativos**: la traducción manda sobre el nivel (DP-198). Se mide en el lote de revisión.
- **R93. Créditos largos**: hasta 5 autores distintos en la traducción. Mitigación: crédito agrupado (18d.6), ajuste de letra y compactación de 18c.6, criterio 606.
- R85 de 18c (pérdida de idiomas) **desaparece**.

---

## 18d.10 Cambios fuera de `docs/` (requisito P19; los aplica el coordinador en la tarea 245)

`CLAUDE.md`:
1. Estructura, punto de `data/` (línea de `data/mensajes/{n}.json`). **Vieja**: «(versión 2; solo entran textos reales cuyas frases tienen traducción de Tatoeba al inglés y al español, directa o por un idioma intermedio)». **Nueva**: «(versión 2; la traducción de Tatoeba al inglés y al español, directa o por un idioma intermedio, es opcional y va por idioma: se prefieren los textos que la tienen)».
2. Reglas, partida de Mensaje interceptado. **Vieja**: «y el botón «Ver traducción» / «Show translation», que muestra en cursiva la traducción de Tatoeba al idioma del jugador (directa o, si no la hay, a través de otro idioma, marcada como indirecta) con su crédito «Traducción de Tatoeba · autor · licencia»;». **Nueva**: «y, si Tatoeba tiene traducción al idioma del jugador, el botón «Ver traducción» / «Show translation», que la muestra en cursiva (directa o, si no la hay, a través de otro idioma, marcada como indirecta) con su crédito «Traducción de Tatoeba · autor · licencia»; si no la tiene, la línea discreta «Sin traducción disponible» / «No translation available» (ninguna de las dos si el mensaje ya está en el idioma del jugador);».
3. Anti-trampas, punto de Mensaje interceptado (aclaración). **Vieja**: «el juego descifra solo el texto del mensaje actual y su ficha al responder». **Nueva**: «el juego descifra solo el texto del mensaje actual y, al responder, su ficha y su traducción».

`.claude/agents/archivero.md`, línea [3.8]: **vieja** «enlaces de Tatoeba, informe y regla de parada, parte de datos de js/mensaje.js (tarea 235)…»; **nueva** «enlaces de Tatoeba, traducción opcional con prioridad y fragmentos traducibles de 60–250 grafemas y hasta 5 frases (spec 18d), informe sin regla de parada, parte de datos de js/mensaje.js (tareas 246 y 235)…». `perito-visual.md`: añadir «línea `#mensaje-traduccion-aviso` (18d)». `agente-de-campo.md`: añadir «`estadoTraduccion` y crédito agrupado (18d)».

---

## Pegar en DECISIONES.md

```markdown
### 2026-12-19 · 3.8b: traducción opcional en Mensaje interceptado (decisión del usuario; sin subir versión)

- Texto literal del usuario: la traducción es OPCIONAL, no un requisito de elegibilidad; vuelven los criterios de elegibilidad anteriores (241 idiomas, ventana de 45); al elegir los fragmentos de cada idioma se priorizan los que tienen traducción al español y al inglés (directa primero; cadenas de hasta 2 saltos, marcadas como indirectas), y se agrupan hasta 5 frases traducibles del mismo autor con un mínimo de ~60 grafemas solo para aumentar la proporción de textos con traducción; en la revelación, botón "Ver traducción" si la hay y, si no, "Sin traducción disponible" / "No translation available"; inventados: "Este texto no significa nada: es una falsificación."; informar del % de mensajes con traducción en la simulación de 365 días y del margen de la ventana.
- D-378 · **Sección 18d** (`docs/especificacion/18d-traduccion-opcional.md`), versión 3.8b sin subir versión (la 3.8 aún no está implementada en el juego ni hay nada publicado). Manda sobre 18c solo en lo que difiere. Requisito P19. Sin merge a `main`.
- D-379 · **Elegibilidad de 17.5.2** sin requisito de traducción; se retira el motivo `sin_traduccion`. **DP-190 y DP-191: retiradas por la decisión del usuario.** Alcance: 18d.1.1.
- D-380 · **Traducción por lengua opcional** (`en` y `es` pueden faltar por separado); «legible en x» = con traducción a esa lengua o ya escrito en ella. Informe del archivero sin regla de parada: margen de la ventana de 45 y, de la simulación de 365 días, % de reales legibles en las dos lenguas (cifra principal), solo en una, en ninguna, por rango y de textos cortos. Alcance: 18d.1.2.
- D-381 · **Fragmentos en tres fases**: 1) traducibles completos, mismo autor y nivel, de 1 a 5 frases, ≥ 100 grafemas y después rescate de 60–99; 2) el resto con las reglas de siempre (100–250, 1–3 frases), con la traducción que tenga cada lengua; 3) fallback de autores distintos. Ninguna frase en dos fragmentos. `textoMensajeValido` 60–250; los reales de menos de 100 deben ser legibles en las dos lenguas (`validar`); inventados de 60–250; `s` de la ficha de 1 a 5. Alcance: 18d.3.
- D-382 · **Prioridad de la traducción** en la elección del fragmento: menos usados → rango de traducción (0 directa en las dos … 4 ninguna) → nivel → azar. La rotación manda; el cupo de repetición no cambia. Alcance: 18d.2.
- D-383 · **Bloque de traducción** sin cambio de tamaño ni de versión: lenguas `null` permitidas fuera de la propia, listas de 1 a 5, nueva correspondencia; todos los mensajes llevan su bloque de longitud fija; tres vectores (completo, parcial, nulo). `data/mensajes/{n}.json` sigue en versión 2. Alcance: 18d.4.
- D-384 · **Revelación**: `estadoTraduccion` con los estados nada, inventado, propia, botón y sin; línea discreta y estática «Sin traducción disponible» / «No translation available» en `#mensaje-traduccion-aviso`; crédito de traducción solo con la traducción a la vista; DP-193 se queda con su opción por defecto (mensaje ya en la lengua de la interfaz: ni botón ni línea). Alcance: 18d.5.
- D-385 · **Crédito agrupado por autor** («CK (1, 2, 3, 4, 5)») en el crédito de la frase y en el de la traducción, con un enlace por frase (DP-197). Alcance: 18d.6.
- D-386 · **Ampliación de la excepción D-375**: en la tarea 246 el archivero cambia también `textoMensajeValido` (60) y `fichaMensajeValida` (`s` de 1 a 5) en `js/mensaje.js`. Requiere P19.
- D-387 · **Longitud objetivo de los inventados** sacada de los fragmentos reales de rango ≤ 3 del alfabeto (si hay ≥ 20), para que un texto corto no delate el tipo; el informe compara las dos distribuciones. Alcance: 18d.3.5.
- Ajustes menores de 18c que quedan sin efecto: «Motivo `sin_traduccion` (234)» y la regla de parada del «Informe de la tarea 234»; los datos de ese informe se quedan como referencia.

### Decisiones pendientes nuevas (3.8b)

- DP-197 · El crédito con varias frases del mismo autor muestra el autor una vez con enlaces numerados («CK (1, 2, 3)»). Alternativa: repetir el autor por cada frase, como en 18.10.1.
- DP-198 · Al elegir el fragmento, la traducción manda sobre el nivel (original de autor nativo, D-341). Alternativa: el nivel primero y la traducción como desempate.
- DP-199 · Una sola frase traducible de 60–99 grafemas puede ser un mensaje por sí sola. Alternativa: por debajo de 100 grafemas, exigir al menos 2 frases.
```

## Pegar en ESPECIFICACION.md

Línea de cabecera (justo después de la de la 3.8, dentro del mismo bloque de versiones):

```markdown
> **Ajuste 3.8b, del 2026-12-19** [D-378] (sin subir versión). Decisión del usuario: la **traducción de Mensaje interceptado es opcional**: vuelve la elegibilidad de 17.5.2 (se retiran `sin_traduccion`, DP-190 y DP-191) [D-379], traducción por lengua que puede faltar y informe sin regla de parada con el % de mensajes con traducción [D-380], fragmentos traducibles de 60–250 grafemas y hasta 5 frases [D-381], prioridad de la traducción al elegir el fragmento [D-382], bloque con lenguas `null` [D-383], «Sin traducción disponible» en la revelación [D-384], crédito agrupado por autor [D-385], criterios 586–609 y tareas 245–246 (y 235–244 enmendadas). Requisito previo P19 (18d.10). Detalle en `docs/especificacion/18d-traduccion-opcional.md`.
>
```

Fila del índice (tras la de `18c-traduccion-revelacion.md`):

```markdown
| `docs/especificacion/18d-traduccion-opcional.md` | **[3.8b] 18d.** Mensaje interceptado, traducción opcional: elegibilidad de 17.5.2 sin traducción, informe con el % de mensajes traducidos y el margen de 45, rango de traducción y elección del fragmento, fragmentos traducibles de 60–250 grafemas y hasta 5 frases, bloque con lenguas `null`, estados de la revelación y «Sin traducción disponible», crédito agrupado, criterios 586–609, tareas 245–246 y enmiendas de 235–244, riesgos R90–R93 y cambios de `CLAUDE.md` (P19). **Manda sobre 18c solo en lo que difiere.** |
```
