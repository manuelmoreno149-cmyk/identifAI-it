# identifAI-it: especificación técnica, versión 3.4 · 15. La caja fuerte y portada con cuatro retos

Parte de la especificación **3.4** (índice en `docs/ESPECIFICACION.md`) [D-263]. Recoge el encargo del usuario del 2026-12-11 (rama `feature/caja-fuerte`):

1. **Tercer reto diario, La caja fuerte / The Safe** (id interno `caja`): descifrar un código numérico con pistas estilo Mastermind, con tres modos, racha y estadísticas propias, casos anteriores y archivo público [D-264 a D-275].
2. **Portada con cuatro tarjetas** en cuadrícula 2x2: Images, Fact or Fake, La caja fuerte y Mensaje interceptado / Intercepted message (este, desactivado con el sello "PRÓXIMAMENTE" / "COMING SOON") [D-276].
3. **Páginas, SEO y validación** con el reto nuevo en los dos idiomas [D-277, D-278].

**Sube versión (3.3 → 3.4)** [D-263]: cambian las reglas del juego que fija `CLAUDE.md` (número de retos, portada, compartir, anti-trampas). Requisito previo **P13** (15.14): el coordinador aplica en `CLAUDE.md` el texto de 15.14 antes de delegar las tareas 167 a 175.

**Manda sobre** (donde difieran): 0 (glosario: "Reto", "Modo", "Caso del día"), 0.2 (carpetas: `data/caja/`, `js/caja.js`, `herramientas/caja.mjs`), 1.1 a 1.4 (pantalla `caja`, eventos nuevos), 2.2 y 2.3 (portada, instrucciones, resultado, ya jugado, pantalla nueva), 2.6 (R8 → R8 3.4; R19 con el reto nuevo; regla nueva R23), 3 (módulos), 6 y 12.7 (almacenes nuevos), 7, 12.8 y 14.3 (compartir), 10.8 (archivo de casos), 12.2.2 (qué se carga), 12.3 (lista), 12.5.2 (filas de la lista), 14.1 (tarjetas de la portada). Lo que no se cita sigue igual. La sección 11 (qué día es hoy) y la 12 (casos anteriores) siguen mandando en todo lo demás.

**Sin cambios**: reglas, datos, almacenes y ofuscación de Images y Fact or Fake; `identifaiit.v3`, `identifaiit.archivo.v1` e `identifaiit.idioma` (ni forma ni versión); `data/calendario.json` v5 y `data/facts/` v2; hora de Madrid; anuncios; CSP.

---

## 15.1 Reglas de La caja fuerte [D-264]

Literales del usuario (no se cambian):
- Reto diario, igual para todos, cambio a las 00:00 de Madrid. **Un intento al día** (se elige modo antes de empezar, como en Imágenes).
- Código numérico con cifras 0-9; **pueden repetirse y empezar por 0**.
- **Modos**: Fácil = 4 cifras y 10 intentos; Normal = 4 cifras y 8 intentos; Extremo = 5 cifras y 6 intentos. Los tres usan el código del día: Fácil y Normal sus 4 primeras cifras, Extremo las 5.
- **Pistas** de cada intento (cada cifra del código cuenta una sola vez): ● en su sitio = coincidencias exactas; ◐ en otro sitio = Σ min(apariciones en intento, apariciones en código) − ●; ○ no está = longitud − ● − ◐. Las tres suman siempre la longitud. Ejemplo de las instrucciones: código 1234, intento 1122 → ●1 ◐1 ○2.
- **Salir de la pestaña está permitido** (sin regla de ausencia ni temporizador).
- Los códigos **no se derivan de la fecha ni de nada público**: el archivero los genera al azar (`crypto`) para todo el calendario existente y para cada lote nuevo, y se guardan ofuscados con longitud fija en `data/caja/AAAA-MM.json`. El código de hoy y de días futuros no se ve en el DOM, `data/`, el archivo ni el sitemap antes de terminar la partida. Al terminar (ganar o perder) se revela.
- Racha y estadísticas propias, sin tocar las de los otros retos. Integrado en "Elegir casos anteriores" (cajas de días pasados, sin racha) y en el archivo público (código de cada día terminado).

Reglas derivadas:
- **Ids de modo**: `facil`, `normal`, `extremo` (`CAJA_MODOS`, 15.5.1). Son independientes de los de Images (`investigador`, `normal`, `perro`): `estado.modoCaja` y `estado.modo` no se mezclan.
- **Cuándo se gasta el intento**: al pulsar "Open the case" en las instrucciones (`EMPEZAR`), como en Fact or Fake. Desde ese momento el modo queda fijado.
- **Partida en curso** [D-269, DP-132]: se guarda tras cada intento y **se reanuda** (con sus intentos y notas) al volver a la portada, recargar o abrir otra pestaña el mismo día. No se cierra como abandonada. Una partida en curso de una **fecha ya pasada** en el almacén del día se cierra al cargar como `bloqueada` (cuenta como jugada, 15.6.3).
- **Intentos repetidos**: se permiten y gastan intento [DP-139]. Solo se puede probar con todas las cifras puestas (4 o 5).
- **Qué se revela al terminar** [D-267, DP-137]: el código **del modo jugado** (4 cifras en Fácil y Normal, 5 en Extremo). La quinta cifra de hoy no se revela a quien jugó con 4. El archivo público muestra las 5 cifras de los días terminados.
- **Casos anteriores** (12.1): misma regla `1 ≤ n < nHoy`, una vez por caso, sin racha, almacén aparte (15.6.2). Hay caja para **todos los días desde el Caso #1** (los códigos de días pasados también se generan).
- **Tema**: la caja no usa el tema del día. La portada y la lista lo siguen mostrando (es del día, D-231); la caja no lo pinta en su partida, su resultado ni su PNG [DP-135].

---

## 15.2 Datos: `data/caja/AAAA-MM.json` (versión 1) [D-265]

### 15.2.1 Formato

Un archivo por mes, con el mismo reparto que `data/facts/` (4.7.1: `mesDeNumero(lanzamiento, n)`, consecutivos, sin huecos). Hoy: `2026-11.json` (días 1–30) y `2026-12.json` (días 31–49).

```json
{
  "version": 1,
  "mes": "2026-12",
  "dias": [
    { "n": 31, "clave": "q7Zr0xKc", "bloque": "(88 caracteres base64)" },
    { "n": 32, "clave": "Lw2+9aPf", "bloque": "(88 caracteres base64)" }
  ]
}
```

Reglas (`validarCaja(obj, mes)`, 15.5.1):
- Campos exactos: objeto `{version, mes, dias}`; cada día `{n, clave, bloque}`. Ningún otro campo (**ni tema, ni fecha, ni código en claro**).
- `version` = 1; `mes` = nombre del archivo (`MES_PATRON`); `dias` con al menos un día, ordenado y consecutivo.
- `n`: número global (común a los tres retos).
- `clave`: 8 caracteres base64 (`/^[A-Za-z0-9+/]{8}$/`), 6 bytes de `crypto.randomBytes`. Solo es semilla; no codifica nada.
- `bloque`: el código de 5 cifras ofuscado, **siempre 88 caracteres** (`/^[A-Za-z0-9+/]{86}==$/`).
- **Conjunto**: los `n` de todos los archivos de `data/caja/` son **exactamente** la unión de los `n` de `data/calendario.json` y de `data/facts/` (cada día con imágenes o afirmaciones tiene caja; ninguna caja sin día).

### 15.2.2 Ofuscación (bloques genéricos de 4.8)

| Uso | Semilla | Bloque | Salida |
|---|---|---|---|
| Código de la caja | `` `${clave}|${n}|caja` `` | **64 bytes** (`CAJA_BLOQUE`) | 88 caracteres |

- Contenido: los 5 bytes ASCII del código (`'0'`–`'9'`); relleno aleatorio hasta 64 (en la herramienta, con `crypto`). Todos los bloques miden lo mismo [DP-141: 64 bytes y no 512, porque el contenido es fijo de 5 bytes].
- `ofuscarCodigo(codigo, clave, n, aleatorio)` y `desofuscarCodigo(bloque, clave, n)` (15.5.1). Al descifrar, `null` si el contenido no es exactamente `/^\d{5}$/`.
- Nivel de protección: **freno casual** (D-22), igual que fichas y afirmaciones: el algoritmo y la clave son públicos; lo que se garantiza es que el código no está en claro en nada publicado ni en el DOM, y que no se puede deducir de la fecha.
- **Vector de regresión**: el agente-de-campo calcula `ofuscarCodigo('31842', 'AAAAAAAA', 1, () => 0)`, lo fija en `tests/caja.test.mjs` y lo copia en `docs/DECISIONES.md` como ajuste menor.

### 15.2.3 Carga en el juego (cambia 12.2.2)

| Situación | Peticiones (`{cache: 'no-cache'}`) |
|---|---|
| Hoy | `data/calendario.json`, `data/facts/{mes}.json` y `data/caja/{mes}.json`, en paralelo (`mes = mesDeFecha(hoy())`). |
| Caso anterior `n` | Primero el calendario; después `data/facts/{mes}.json` y `data/caja/{mes}.json` en paralelo (`mes = mesDeNumero(lanzamiento, n)`). |
| Abrir la lista | Ninguna. |

- `cargarCaja(mes)`: 2xx + `validarCaja(obj, mes)` → ese mes; **404** → `cajaVacia(mes)` (sin caja ese mes, no es error); cualquier otro fallo → `ERROR_CALENDARIO`.
- Del archivo del mes solo se usa el día `nHoy` (o el `nPedido`, siempre `< nHoy`): `cajaDeNumero(datos, lanzamiento, n)`. Los bloques de los demás días se quedan en la respuesta descargada y **nunca se descifran**.

### 15.2.4 Generación: `herramientas/caja.mjs` (archivero) [D-266]

`npm run caja` (script nuevo en `package.json`: `node herramientas/caja.mjs`).

| Exportación | Descripción |
|---|---|
| `generarCodigo(azar = (max) => randomInt(0, max))` | 5 cifras, cada una `azar(10)`; cadena de `'00000'` a `'99999'`. Por defecto `crypto.randomInt`. |
| `generarClave(bytes = randomBytes)` | `bytes(6).toString('base64')` (8 caracteres). |
| `diasConCaso({calendario, mesesFacts})` | `n` ordenados de la unión calendario ∪ facts. |
| `completarCajas({calendario, mesesFacts, mesesCaja, azar, bytes, relleno})` | Pura salvo el azar inyectado. Devuelve `{meses, nuevos}`: los archivos mensuales con **todos** los días de `diasConCaso`, conservando byte a byte los días que ya existían (**nunca regenera un código existente**) y añadiendo los que falten. Lanza si un día ya existente no está en `diasConCaso` o si un archivo existente no es válido. |
| `escribirCajas(meses, raiz)` | `JSON.stringify(obj, null, 2) + '\n'`, un archivo por mes en `data/caja/`. |
| `ejecutar(argv)` | CLI. `--simular`: no escribe. Mensaje: "Cajas: N códigos nuevos (días a–b); M ya existían." **Nunca imprime códigos ni bloques** (la consola de la Action es pública). |

- El código **no depende** de la fecha, del `n`, del tema ni de nada del repositorio: solo de `crypto`. Ejecutar dos veces sobre un repositorio sin cajas da códigos distintos.
- Flujo de cada lote: `npm run importar` y/o `npm run afirmaciones` → **`npm run caja`** → `npm run validar` (que falla si falta alguna caja, 15.10) → `npm run paginas`. Los dos importadores terminan con el recordatorio "Ejecuta npm run caja." si hay días sin caja.
- Primera ejecución (tarea 168): genera las cajas de los días 1–49.

---

## 15.3 Pistas [D-268]

```
pistas(codigo, intento):
  L = codigo.length (4 o 5); intento.length === L; ambos /^\d+$/   (si no → TypeError)
  exactas     = nº de posiciones i con codigo[i] === intento[i]
  comunes     = Σ_{d=0..9} min(cuenta(d, intento), cuenta(d, codigo))
  desplazadas = comunes − exactas
  ausentes    = L − exactas − desplazadas
  → { exactas, desplazadas, ausentes }
```

Vectores (en `tests/caja.test.mjs`):

| Código | Intento | ● | ◐ | ○ |
|---|---|---|---|---|
| 1234 | 1122 | 1 | 1 | 2 |
| 1234 | 1234 | 4 | 0 | 0 |
| 0012 | 1200 | 0 | 4 | 0 |
| 1111 | 1234 | 1 | 0 | 3 |
| 1234 | 1111 | 1 | 0 | 3 |
| 1123 | 3211 | 0 | 4 | 0 |
| 0000 | 9999 | 0 | 0 | 4 |
| 12345 | 54321 | 1 | 4 | 0 |
| 31842 | 31824 | 3 | 2 | 0 |
| 10002 | 20001 | 3 | 2 | 0 |

Propiedades (prueba sobre 2 000 pares aleatorios de 4 y 5 cifras): las tres suman `L`; `pistas(c, c)` = `{L, 0, 0}`; `pistas(a, b)` y `pistas(b, a)` dan las mismas `exactas` y `desplazadas` (simetría).

---

## 15.4 Pantallas, estados y eventos (cambian 1.1 a 1.4) [D-269]

### 15.4.1 Pantallas

| Pantalla | Cambio |
|---|---|
| `portada` | Cuatro tarjetas 2x2 (15.7.1). |
| `instrucciones` | Con `reto === 'caja'`: briefing de la caja, ejemplo de pistas y los tres modos de la caja (15.7.2). |
| **`caja`** | **Nueva**: la partida de la caja fuerte (15.7.3). |
| `resultado`, `ya-jugado` | Variante de la caja (15.7.4). |
| `sin-casos` | Cuando **ninguno de los tres** retos tiene caso. |

`cargando`, `cuenta-atras` y `caso` no se usan en la caja.

### 15.4.2 Estado (añadidos a 1.2)

```js
{
  reto: 'caja',                    // 'imagenes' | 'afirmaciones' | 'caja'
  modoCaja: 'normal',              // 'facil' | 'normal' | 'extremo'; de ajustes de identifaiit.caja.v1
  retos: {
    imagenes: {…}, afirmaciones: {…},
    caja: { caso: {n, fecha, tema, clave, bloque} | null, jugado: false, enCurso: null }
    // enCurso: {modo, intentos, pistas, notas} de la partida en_curso guardada, o null
  },
  bloque: null,                    // copia de retos.caja.caso.bloque (ofuscado) con reto 'caja'; null en los otros
  caja: null | {                   // solo en las pantallas 'caja', 'resultado' y 'ya-jugado' de la caja
    modo: 'normal', longitud: 4, max: 8,
    intentos: ['1122', '3456'],    // lo que probó el jugador
    pistas: [[1, 1, 2], [0, 2, 2]],// [exactas, desplazadas, ausentes] por intento
    entrada: '47',                 // cifras tecleadas del intento actual (0..longitud)
    notas: '0000000000',           // 10 caracteres, índice = cifra: '0' normal, '1' tachada, '2' marcada
    notasActivas: false,
    animacion: null,               // null | 'fallo' | 'abierta' | 'bloqueada'
    final: null,                   // null | 'abierta' | 'bloqueada'
    codigo: null                   // SOLO con final !== null: el código del modo (4 o 5 cifras)
  }
}
```

- **El código en claro no está nunca en el estado** mientras `final === null`. Lo descifra `aplicarIntento` (15.5.1) dentro de `CAJA_PROBAR`, calcula las pistas y lo descarta (variable local). Solo al terminar se guarda en `caja.codigo`.
- `copiarCaso` (juego.js) con `reto === 'caja'`: `{n, tema, pruebas: null, textos: null, clave, fichas: null, bloque}`. Con los otros retos, `bloque: null`.

### 15.4.3 Eventos y transiciones (filas nuevas o cambiadas de 1.3)

| Estado actual | Evento | Condición | Siguiente / efecto |
|---|---|---|---|
| `iniciando` | `CARGADO {retos, reto, archivo}` | los tres `caso` son `null` | `sin-casos`. |
| `iniciando` | `CARGADO` | si no | `portada`; si el reto pedido no tiene caso, el primero con caso en el orden `imagenes`, `afirmaciones`, `caja`. |
| `portada` | `ABRIR_RETO {reto: 'caja'}` | `retos.caja.jugado` | `ya-jugado` (caja). |
| `portada` | `ABRIR_RETO {reto: 'caja'}` | `retos.caja.enCurso` | **`caja`**, `caja` = `reanudarCaja(enCurso)` (sin animación, `entrada: ''`, `notasActivas: false`), `fecha = retos.caja.caso.fecha`. main.js toma la partida para su sesión (15.6.3). No pasa por instrucciones. |
| `portada` | `ABRIR_RETO {reto: 'caja'}` | si no | `instrucciones` (no gasta el intento). |
| `portada` | `ABRIR_RETO {reto: 'mensaje'}` | siempre | el mismo objeto (`retoValido('mensaje')` es falso; la tarjeta está `disabled`). |
| `instrucciones` | `ELEGIR_MODO {modo}` | `reto === 'caja'` y `modoCajaValido(modo)` | `modoCaja`. main.js guarda `ajustes.modo` en `identifaiit.caja.v1`. |
| `instrucciones` | `EMPEZAR {fecha}` | `reto === 'caja'`, con caso y no jugado | `caja`, `caja = partidaCajaNueva(modoCaja)`, `fecha`. **Gasta el intento**: main.js guarda la partida `en_curso` (0 intentos) antes de pintar. |
| `caja` | `CAJA_CIFRA {cifra}` | `cifra` es `'0'`..`'9'`, sin animación ni final | con `notasActivas`: `notas[cifra] = cicloNota(notas[cifra])` ('0'→'1'→'2'→'0'); si no, añade la cifra a `entrada` si `entrada.length < longitud`. |
| `caja` | `CAJA_BORRAR` | sin animación ni final | quita la última cifra de `entrada` (nada si está vacía). |
| `caja` | `CAJA_NOTAS` | sin animación ni final | alterna `notasActivas`. |
| `caja` | `CAJA_PROBAR` | sin animación ni final y `entrada.length === longitud` | `aplicarIntento`: añade `entrada` a `intentos` y sus pistas a `pistas`, `entrada: ''`; si `exactas === longitud` → `final: 'abierta'`, `animacion: 'abierta'`, `codigo`; si no y `intentos.length === max` → `final: 'bloqueada'`, `animacion: 'bloqueada'`, `codigo`; si no → `animacion: 'fallo'`. Si el bloque no se descifra → `error` (`'calendario'`). main.js guarda antes de pintar (15.6.3). |
| `caja` | `FIN_ANIMACION` | `animacion !== null` | `animacion: null`. |
| `caja` | `SIGUIENTE` | `final !== null` y `animacion === null` | `resultado`, `retos.caja.jugado = true`, `retos.caja.enCurso = null`. |
| `caja` | `VOLVER_PORTADA` | `final === null` | `portada`; `retos.caja.enCurso` = `{modo, intentos, pistas, notas}` actuales; `caja: null`. La partida sigue `en_curso` (se reanuda). |
| `caja` | `OTRA_PESTANA {reto: 'caja'}` | | `ya-jugado` (caja) con `avisos.otra_pestana` si la partida sigue en curso en otra pestaña, o con el resultado si la otra pestaña la terminó (15.6.3). |
| `caja` | `MEDIANOCHE` | | el mismo objeto (como `caso`): la partida sigue con los datos cargados y su fecha. |
| `resultado`, `ya-jugado` (caja) | `VOLVER_PORTADA` | | `portada`, `caja: null`. |
| `caja` | cualquier otro evento (`VOTO`, `PINTADA`, `AGOTADO`, `VOLVIO`, `CAMBIAR_IDIOMA`, `ELEGIR_CASO`…) | | el mismo objeto. |

- En `caja` no se puede cambiar de idioma (no hay selector, como en `caso`).
- Todos los eventos `CAJA_*` y `FIN_ANIMACION` en otra pantalla, o con otro reto: el mismo objeto.

### 15.4.4 Diagrama (añadido a 1.4)

```
portada ──ABRIR_RETO caja──► instrucciones ──EMPEZAR (gasta el intento)──► caja
portada ──ABRIR_RETO caja, en curso──────────────────────────────────────► caja (reanudada)
caja ──CAJA_CIFRA / CAJA_BORRAR / CAJA_NOTAS──► caja
caja ──CAJA_PROBAR──► caja[animacion] ──FIN_ANIMACION (o tocar para saltar)──► caja
caja[final] ──SIGUIENTE ("See result")──► resultado ──VOLVER_PORTADA──► portada
caja ──VOLVER_PORTADA (sin final)──► portada (partida en curso)
```

---

## 15.5 Módulos JS

### 15.5.1 `js/caja.js` (nuevo; agente-de-campo)

Importa solo de `diario.js` (`ofuscarBloque`, `desofuscarBloque`, `MES_PATRON`, `mesDeNumero`, `fechaDelDia`, `desdeRaiz`, `FECHA_BASE_PRUEBA`). Todas las funciones son puras (sin DOM, `location`, `Date.now()`, `Math.random` por defecto) salvo `cargarCaja`.

| Exportación | Parámetros → retorno | Descripción |
|---|---|---|
| `CAJA_MODOS` | | `Object.freeze({facil: {longitud: 4, intentos: 10}, normal: {longitud: 4, intentos: 8}, extremo: {longitud: 5, intentos: 6}})`, congelado en profundidad. |
| `MODO_CAJA_POR_DEFECTO` | | `'normal'`. |
| `CODIGO_LARGO`, `CAJA_BLOQUE`, `CAJA_CARPETA` | | `5`, `64`, `'data/caja/'`. |
| `ANIMACION_MS` | | `Object.freeze({fallo: 1200, abierta: 2000, bloqueada: 2000})`. |
| `modoCajaValido(modo)` | → `boolean` | |
| `pistas(codigo, intento)` | → `{exactas, desplazadas, ausentes}` | 15.3. `TypeError` si no son cadenas de cifras de igual longitud 4 o 5. |
| `codigoDeModo(codigo, modo)` | `'31842', 'normal'` → `'3184'` | Primeras `longitud` cifras. `null` si algo no es válido. |
| `ofuscarCodigo(codigo, clave, n, aleatorio)` | → `string` (88) | `TypeError` si `codigo` no es `/^\d{5}$/`. |
| `desofuscarCodigo(bloque, clave, n)` | → `string \| null` | Nunca lanza. |
| `rutaCaja(mes)`, `cajaVacia(mes)` | | `data/caja/{mes}.json`; `{version: 1, mes, dias: []}`. |
| `validarCaja(obj, mes)` | → `boolean` | 15.2.1 (un archivo). |
| `cajaDeNumero(datos, lanzamiento, n)` | → `{n, fecha, clave, bloque} \| null` | Como `afirmacionesDeNumero`. `tema` lo añade main.js desde el calendario o el mes de facts (`null` si ninguno lo tiene). |
| `cargarCaja(mes, pedir = fetch, raiz = null)` | efecto → `Promise<obj>` | 15.2.3. |
| `partidaCajaNueva(modo)` | → objeto `caja` de 15.4.2 vacío | `notas: '0000000000'`. |
| `reanudarCaja({modo, intentos, pistas, notas})` | → objeto `caja` | Valida la forma; si no es válida, `partidaCajaNueva(modo)`. |
| `cicloNota(c)` | `'0'→'1'→'2'→'0'` | |
| `aplicarIntento(caja, {clave, bloque, n})` | → `caja \| null` | Descifra, recorta al modo, calcula pistas, decide `final` y `animacion`; `codigo` solo si hay final. `null` si el bloque no se descifra. El código no sale de la función salvo con `final`. |
| `transicionCaja(caja, evento, {clave, bloque, n})` | → `caja \| null` | Eventos `CAJA_*` y `FIN_ANIMACION` de 15.4.3 sobre el subobjeto. `transicion` (juego.js) la llama con `reto === 'caja'` y `pantalla === 'caja'`. |
| `intentoVisible(caja)` | → `number` | En juego, `min(intentos.length + 1, max)`; con final, `intentos.length`. Lo usa el chip ("Normal · intento 4/8"). |
| `fraseCaja({final, usados, max})` | → índice 0..5 | 5 si bloqueada. Abierta, en este orden: `usados === 1` → 0; `usados === max` → 4; 2–3 → 1; 4–5 → 2; 6 o más → 3. |
| `esPlenoCaja({final, usados})` | → `boolean` | `final === 'abierta' && usados <= 2`. |
| `filaEmoji([e, d, a])` | → `string` | `'🟢'.repeat(e) + '🟡'.repeat(d) + '⚪'.repeat(a)`. |
| `estadisticasCaja(partidas)` | → `{jugadas, abiertas, porcentaje}` | Solo partidas `terminada`; `porcentaje` entero redondeado (0 sin jugadas). |

### 15.5.2 `js/juego.js`

- `RETOS = ['imagenes', 'afirmaciones', 'caja']`. `retoValido('caja')` verdadero; `'mensaje'` falso.
- `votoDeTecla`, `teclaDeVoto` y `mensajesDelReto` devuelven `null` con `'caja'` (sin lanzar: `TECLAS` no tiene caja).
- `estadoInicial({modo, modoCaja, reto, idioma})`: añade `modoCaja` (válido o `'normal'`), `retos.caja: {caso: null, jugado: false, enCurso: null}`, `bloque: null`, `caja: null`.
- `normalizarRetos` con los tres retos; `transicion` según 15.4.3 (delega en `transicionCaja`).
- `estadoEnListaCaja(partidaDia, partidaArchivo)` (nueva, pura): `{situacion: 'jugado', final, usados, max}` | `{situacion: 'curso'}` | `{situacion: 'pendiente'}`, con la misma prioridad que `estadoEnLista`.

### 15.5.3 `js/almacen.js`

`RETOS` de `identifaiit.v3` **no cambia** (`['imagenes', 'afirmaciones']`): la caja nunca entra en `identifaiit.v3` (una pestaña con el JS anterior la borraría al normalizar). Exportaciones nuevas (ninguna lanza):

| Exportación | Descripción |
|---|---|
| `CLAVE_CAJA`, `CLAVE_CAJA_ARCHIVO`, `VERSION_CAJA` | `'identifaiit.caja.v1'`, `'identifaiit.caja.archivo.v1'`, `1`. |
| `cajaInicial()`, `cajaArchivoInicial()` | 15.6. |
| `leerCajaConRespaldo`, `actualizarCaja`, `leerCajaArchivoConRespaldo`, `actualizarCajaArchivo` | Como `leerConRespaldo`/`actualizar` (sondeo, `sessionStorage` de respaldo, relectura antes de escribir). Partidas mal formadas se descartan una a una. |
| `registrarInicioCaja(datos, {fecha, n, modo, sesion})` | Partida `en_curso` vacía; no hace nada si ya existe. |
| `tomarCaja(datos, fecha, sesion)` | Cambia `sesion` de una partida `en_curso` (reanudar en esta pestaña). |
| `registrarIntentoCaja(datos, fecha, {intento, pistas, final, codigo}, sesion)` | Añade el intento; con `final`, la marca `terminada` con `final` y `codigo`. Solo si es `editable` (en curso y de esa sesión). Con `final`, en el almacén del día recalcula `racha` y `mejorRacha` (`calcularRacha(partidas, fecha)`); en el del archivo, no. |
| `registrarNotasCaja(datos, fecha, notas, sesion)` | Sustituye `notas` (`/^[012]{10}$/`) si es editable. |
| `cerrarCajaPasada(datos, hoyISO)` | Toda partida `en_curso` con fecha `< hoyISO` → `terminada`, `final: 'bloqueada'`, `codigo: null`; `mejorRacha = max(mejorRacha, calcularRacha(partidas, fecha))`. |
| `partidaCajaDeCaso(datosDia, datosArchivo, fecha)` | `{partida, origen: 'dia' \| 'archivo'} \| null`, como `partidaDeCaso`. |

### 15.5.4 `js/compartir.js`

- `datosTarjeta` acepta `reto: 'caja'` con `caja: {final, usados, max, pistas}` en lugar de `resultados` (`TypeError` si falta o no es válido; `pistas` con `usados` filas que suman la longitud). Devuelve el objeto de 14.3.6 con: `pestana` = `tarjeta.pestana_caja` (`{modo}` en mayúsculas); `tema: null` [DP-135]; `sello: {titulo, estrellas, nota: '{usados}/{max}', color: 'verde' | 'rojo' | 'dorado'}`; `frase` = `caja.frases[fraseCaja(…)]` en mayúsculas; `pleno = esPlenoCaja(…)`; `polaroids: null`; **`registro`**: copia de `pistas` (solo números, nunca cifras de intentos ni del código).
- `DISENO.registro` y `dibujarTarjeta` (15.8.2). `nombrePng({reto: 'caja', n, archivo})` → `identifaiit-caja-{n}.png` / `-archivo.png`.
- `textoCompartirCaja({plantilla, caso, modo, estado, usados, max, filas, racha, url})` (pura): reserva de solo texto (15.8.3).

### 15.5.5 `js/main.js`

1. **Carga** (15.2.3): también `cargarCaja`; `retos.caja.caso` = `cajaDeNumero` + tema; `retos.caja.jugado` / `enCurso` con `partidaCajaDeCaso`. Antes de despachar `CARGADO`, `cerrarCajaPasada(datosCaja, hoy())` en el almacén del día.
2. **Render**: portada 2x2 (estados de las tarjetas, 15.7.1), instrucciones de caja, pantalla `caja` (15.7.3), resultado/ya-jugado de caja (15.7.4), filas de la lista (15.7.5). `#app[data-reto]` admite `caja`; `#app[data-modo]` lleva el modo **del reto activo** (`modo` en Images, `modoCaja` en caja, sin cambio en Fact or Fake).
3. **Entrada en `caja`**: botones `data-accion` (15.7.3) y teclado físico: `0`–`9` (fila y teclado numérico) → `CAJA_CIFRA`; `Backspace` → `CAJA_BORRAR`; `Enter` → `CAJA_PROBAR` (o `SIGUIENTE` con final y sin animación); `N` → `CAJA_NOTAS` [DP-136]. Con Ctrl, Alt o Meta, nada. Durante una animación, **cualquier tecla o toque** en `#caja-escena` o `#caja-panel` → `FIN_ANIMACION` (se consume; no teclea).
4. **Animaciones**: tras `CAJA_PROBAR`, main.js pone `data-animacion` y un temporizador de `ANIMACION_MS[tipo]` → `FIN_ANIMACION`. Con `prefers-reduced-motion: reduce`, el temporizador es de 0 ms y se pinta el fotograma final (15.7.3.4).
5. **Guardado** (15.6.3): `EMPEZAR` → `registrarInicioCaja`; `CAJA_PROBAR` → `registrarIntentoCaja` **antes de pintar** la animación; cambio de `notas` → `registrarNotasCaja`; reanudar → `tomarCaja`. Hoy en `identifaiit.caja.v1`; en modo archivo en `identifaiit.caja.archivo.v1`.
6. **Otras pestañas**: el oyente `storage` atiende `CLAVE_CAJA` y `CLAVE_CAJA_ARCHIVO`; si la partida del caso cargado tiene otra `sesion` o está `terminada` por otra pestaña → `OTRA_PESTANA {reto: 'caja'}`.
7. **Anuncio accesible** tras `FIN_ANIMACION` de un fallo (o de inmediato con movimiento reducido): `#caja-anuncio` = `rellenar(caja.anuncio_intento, {k, exactas, desplazadas, ausentes})`.
8. **Compartir** (15.8) y PNG preparado al entrar en `resultado`/`ya-jugado` (14.3.2).
9. **Nada del código en el DOM** hasta `final`: main.js nunca llama a `desofuscarCodigo`; solo pinta `estado.caja.codigo` cuando existe.

---

## 15.6 Almacenamiento [D-270, D-271]

### 15.6.1 `identifaiit.caja.v1` (progreso del día)

```json
{
  "version": 1,
  "ajustes": { "modo": "normal" },
  "partidas": {
    "2026-12-11": {
      "n": 41, "modo": "normal", "estado": "terminada",
      "intentos": ["1122", "3456", "3184"],
      "pistas": [[0, 1, 3], [1, 0, 3], [4, 0, 0]],
      "notas": "0120000000",
      "final": "abierta", "codigo": "3184",
      "sesion": "q2w8e4r1"
    }
  },
  "racha": 3, "mejorRacha": 5
}
```

- Clave de partida: la fecha ISO (Madrid) del caso. `codigo` es `null` mientras está `en_curso` (y en las cerradas por `cerrarCajaPasada`).
- **Racha** [DP-133]: días consecutivos con partida `terminada` (abierta o bloqueada), con `calcularRacha` de 6, igual que los otros retos. **Estadísticas**: `estadisticasCaja(partidas)` (jugadas, abiertas, %), calculadas al mostrarlas, no guardadas.
- Ni `identifaiit.v3` ni `identifaiit.archivo.v1` se tocan. `ajustes.reto` de `identifaiit.v3` puede valer `'caja'` (la JS anterior lo ignora y usa el reto por defecto).

### 15.6.2 `identifaiit.caja.archivo.v1` (casos anteriores)

`{version: 1, partidas: {fecha: partida}}`, con la misma forma de partida y **sin** `racha`, `mejorRacha` ni `ajustes`. Una caja de un caso anterior está jugada si `partidaCajaDeCaso` devuelve una partida `terminada` en cualquiera de los dos almacenes; `en_curso` se reanuda.

### 15.6.3 Reglas

- **Escritura**: siempre con `actualizar*` (relee, aplica, guarda, copia en `sessionStorage`). Cada intento se guarda **antes** de la animación: recargar en mitad de ella no pierde ni repite el intento.
- **Sesión**: `editable` = partida `en_curso` y misma `sesion`. Al reanudar, `tomarCaja` pone la sesión de la pestaña; la otra pestaña lo ve por `storage` y pasa a `ya-jugado` con `avisos.otra_pestana`.
- **`localStorage` no disponible**: el mismo respaldo y el mismo `#aviso-almacen` que `identifaiit.v3`; previsualización (`?fecha=`): en memoria.
- **Privacidad**: las páginas de privacidad y cookies pasan a listar **seis** claves (las cuatro de 12.7 más estas dos). El código de un día solo llega al almacén del jugador cuando él termina esa partida.

---

## 15.7 Contrato HTML/CSS (perito-visual; ganchos para main.js)

Ningún id, clase ni `data-*` nuevo lleva palabras prohibidas (0.1): `caja`, `cifra`, `pista`, `nota`, `exacta`, `desplazada`, `ausente`, `abierta`, `bloqueada`, `mensaje`, `manivela`, `puerta`, `lingote`, `sirena`, `guante` no lo son. Textos con `data-texto` de `TEXTOS[idioma]`. Excepción nueva a 0.1 (último punto): las cifras decorativas "4 7 _ _" del LCD de la ilustración de la portada van fijas en el SVG (`aria-hidden`, iguales en los dos idiomas) [D-280].

### 15.7.0 Dibujo único de la caja [D-280]

- Al principio de `<body>` de `juego.html`: `<svg class="solo-defs" aria-hidden="true" focusable="false" width="0" height="0"><defs>…</defs></svg>` con dos `<symbol>`: **`#dibujo-caja-frente`** (viewBox `0 0 300 340`: cuerpo de acero `#59606d` con marco `#2b3039` de 10 px y esquinas de 14 px, bisagras a la izquierda, marco del LCD, teclado numérico 3x4 dibujado y hueco de la luz de estado) y **`#dibujo-caja-manivela`** (cubo y tres radios, acero claro con sombra `#2b3039`).
- **Todas** las cajas (portada, partida, animaciones) se componen con `<use href="#dibujo-caja-frente">` y `<use href="#dibujo-caja-manivela">`: la cara de la puerta es siempre la misma (teclado + manivela), también abierta. Los `<use>` del mismo documento no necesitan cambiar la CSP.
- Colores fijos: acero `#59606d`, marco `#2b3039`, LCD `#1a1206` con cifras Special Elite ámbar `#f2a93b` (verde `#4fa173` al abrir), luz en reposo `#3a3f4a`, roja `#d64545`, verde `#4fa173`. Interior: fondo `#15181e`, brillo dorado radial (`#f2c12e` → transparente) y tres lingotes (`#d4a017` con reflejo `#f6dc8c`).

### 15.7.1 Portada con cuatro tarjetas (sustituye a `div.retos` de 2.3) [D-276]

```html
<div class="retos">
  <!-- imagenes, afirmaciones: como ahora, más los span .largo/.corto de abajo -->
  <button type="button" class="reto" data-accion="abrir-reto" data-reto-boton="caja"
          aria-labelledby="reto-caja-nombre" aria-describedby="reto-caja-desc reto-caja-estado">
    <span class="reto-ilustracion" aria-hidden="true">
      <svg class="ilustracion-caja" viewBox="0 0 300 340"><use href="#dibujo-caja-frente"/><use href="#dibujo-caja-manivela"/><text class="ilustracion-lcd">4 7 _ _</text></svg>
    </span>
    <span class="reto-expediente"><span class="largo" data-texto="portada.expediente_caja"></span><span class="corto" data-texto="portada.expediente_corto_caja"></span></span>
    <span class="reto-nombre" id="reto-caja-nombre" data-texto="portada.reto_caja"></span>
    <span class="reto-desc" id="reto-caja-desc"><span class="largo" data-texto="portada.desc_reto_caja"></span><span class="corto" data-texto="portada.desc_corta_caja"></span></span>
    <span class="reto-estado" id="reto-caja-estado"></span>
    <span class="reto-abrir" aria-hidden="true"><span class="largo" data-texto="portada.abrir"></span><span class="corto" data-texto="portada.abrir_corto"></span><span class="icono-flecha"></span></span>
  </button>
  <button type="button" class="reto" data-reto-boton="mensaje" disabled
          aria-labelledby="reto-mensaje-nombre" aria-describedby="reto-mensaje-desc reto-mensaje-estado">
    <span class="reto-ilustracion" aria-hidden="true"><svg class="ilustracion-mapa" viewBox="0 0 300 220"><!-- mapa, papel y chincheta roja --></svg></span>
    <span class="reto-expediente">… expediente_mensaje / expediente_corto_mensaje …</span>
    <span class="reto-nombre" id="reto-mensaje-nombre" data-texto="portada.reto_mensaje"></span>
    <span class="reto-desc" id="reto-mensaje-desc">… desc_reto_mensaje / desc_corta_mensaje …</span>
    <span class="reto-estado" id="reto-mensaje-estado" data-texto="portada.proximamente"></span>
    <span class="reto-sello-proximo" aria-hidden="true" data-texto="portada.proximamente"></span>
  </button>
</div>
```

- Orden del DOM y visual: 01 Images, 02 Fact or Fake, 03 La caja fuerte, 04 Mensaje interceptado. Las tarjetas de Images y Fact or Fake ganan los mismos `span.largo`/`span.corto` (expediente, descripción, abrir). CSS muestra `.largo` o `.corto` según el punto de corte (nunca los dos).
- `#portada-dia-boton`: su texto pasa a `<span class="boton-texto largo" data-texto="casos.elegir">` + `<span class="boton-texto corto" data-texto="casos.elegir_corto">` ("Past cases" / "Casos anteriores"); flecha igual.
- **Tarjeta 04**: `disabled` siempre (main.js no la toca) [DP-145], opacidad reducida pero texto con contraste AA, sello "COMING SOON" / "PRÓXIMAMENTE" girado sobre la ilustración (rojo de sello). Sin `data-accion`.
- **Estados de la tarjeta de la caja** (`#reto-caja-estado`, main.js): `portada.estado_caja_abierta` / `estado_caja_bloqueada` (`{usados}/{max}`), `portada.estado_caja_en_curso` (`{k}/{max}`), sin caso `portada.estado_sin_caso` (o `_archivo`), nada si no se ha abierto.
- **R8 (3.4)**: cuadrícula **2x2 siempre** (`grid-template-columns: 1fr 1fr`), sin scroll en 360x640, 390x844, 640x360, 1280x720 y 1920x1080 (y 768x1024), en los dos idiomas, hoy y en archivo.
  - **Horizontal** (ancho ≥ 600 px): ilustración a la izquierda (190 px de ancho a partir de 1280x720; `clamp(72px, 15vw, 190px)` y nunca más alta que la tarjeta), a la derecha "CASE FILE · 0N/04", nombre, una línea de descripción (`.largo`, con elipsis si no cabe en una línea) y "Open file →".
  - **Vertical compacta** (ancho < 600 px): ilustración arriba (~96 px de alto, hasta 64 px si falta alto), "FILE 0N/04", nombre (entero, también "¿Dato o Bulo?" y "La caja fuerte"), descripción corta (máx. 2 líneas) y "Open →".
  - Cada tarjeta ≥ 44 px de alto; el estado siempre visible. Orden de compresión: ilustración (hasta 56 px), descripción (oculta solo en 640x360 si no cabe), nunca el nombre ni el estado.
  - Se mantiene la fila de `#portada-dia` (14.1.3): etiqueta a la izquierda, botón a la derecha.

### 15.7.2 Instrucciones de la caja (amplía 2.3 y R19)

- `span[data-reto-nombre="caja"]` nuevos en `p.carpeta-pestana` (`instrucciones.pestana_caja`), `#instrucciones-titulo` (`portada.reto_caja`) y `#instrucciones-frase` (`instrucciones.frase_caja`). `#instrucciones-pasos` con `instrucciones.pasos_caja` (4).
- Al final del briefing, antes de la firma: `<p id="instrucciones-ejemplo-caja" hidden>` con `instrucciones.ejemplo_caja` (exacto, 15.9), visible solo con `reto === 'caja'`; los símbolos ● ◐ ○ van como `span.pista-icono[data-pista]` dibujados con CSS (15.7.3.2) y el texto para lectores en `span.solo-lectores`.
- Página de acción: `fieldset#instrucciones-modos-caja` (visible solo con caja; `#instrucciones-modos` y `#instrucciones-reglas` con `hidden`), leyenda `instrucciones.metodo_caja`, tres casillas con el mismo aspecto que las de Images: `input[type=radio][name="modo-caja"]#modo-caja-{facil|normal|extremo}` con `value` = id, `.modo-nombre` (`caja.modo_*`) y `.modo-desc` (`caja.desc_*`). `change` → `ELEGIR_MODO {modo}`.
- R19 se comprueba también con la caja en los cinco tamaños y los dos idiomas.

### 15.7.3 Pantalla `caja` (nueva)

```html
<section class="pantalla" id="pantalla-caja" data-animacion="no" data-final="no" data-notas="no" hidden>
  <div class="caja-sirena" aria-hidden="true"></div>
  <header class="caja-cabecera">
    <button type="button" class="boton-volver" data-accion="volver-portada"><span class="boton-volver-flecha" aria-hidden="true">←</span><span class="boton-texto" data-texto="caja.volver"></span></button>
    <h2 id="caja-titulo" tabindex="-1" data-foco><span id="caja-titulo-reto" data-texto="portada.reto_caja"></span> · <span id="caja-titulo-caso"></span></h2>
    <p id="caja-chip"></p>
  </header>
  <div id="caja-escena">
    <div class="caja-dibujo" aria-hidden="true">
      <svg class="caja-cuerpo" viewBox="0 0 300 340"><!-- marco e interior con brillo y lingotes --></svg>
      <div class="caja-puerta">
        <svg viewBox="0 0 300 340"><use href="#dibujo-caja-frente"/><text class="caja-lcd-dibujo"></text><circle class="caja-luz"/><g class="caja-manivela"><use href="#dibujo-caja-manivela"/></g><g class="caja-guante"><!-- mano con guante negro --></g></svg>
      </div>
      <p class="caja-sello" data-texto="caja.sello_bloqueada"></p>
    </div>
    <p id="caja-lcd" aria-live="off"></p>
    <p id="caja-texto-animacion"></p>
    <ul id="caja-leyenda">
      <li><span class="pista-icono" data-pista="exacta"></span><span data-texto="caja.leyenda_exacta"></span></li>
      <li><span class="pista-icono" data-pista="desplazada"></span><span data-texto="caja.leyenda_desplazada"></span></li>
      <li><span class="pista-icono" data-pista="ausente"></span><span data-texto="caja.leyenda_ausente"></span></li>
    </ul>
  </div>
  <div id="caja-panel">
    <p id="caja-registro-titulo" data-texto="caja.registro"></p>
    <ol id="caja-registro"></ol>
    <div id="caja-teclado" role="group" data-texto-aria="caja.teclado">
      <!-- 10 botones, en este orden: 1 2 3 4 5 / 6 7 8 9 0 -->
      <button type="button" class="caja-tecla" data-cifra="1" data-nota="no">1</button>
    </div>
    <div id="caja-acciones">
      <button type="button" class="boton" data-accion="caja-notas" aria-pressed="false" aria-keyshortcuts="N"><span class="caja-lapiz" aria-hidden="true">✎</span><span class="boton-texto" data-texto="caja.notas"></span></button>
      <button type="button" class="boton" data-accion="caja-borrar" aria-keyshortcuts="Backspace"><span class="boton-texto" data-texto="caja.borrar"></span></button>
      <button type="button" class="boton boton-primario" data-accion="caja-probar" aria-keyshortcuts="Enter"><span class="boton-texto" data-texto="caja.probar"></span></button>
      <button type="button" class="boton boton-primario" data-accion="siguiente" hidden><span class="boton-texto" data-texto="partida.boton_ver_resultado"></span></button>
    </div>
    <p id="caja-anuncio" class="solo-lectores" aria-live="polite"></p>
  </div>
</section>
```

#### 15.7.3.1 Lo que pinta main.js

- `#caja-titulo-caso` = `caja.caso` (`{n}`) o, en archivo, `caja.caso_archivo`. CSS: mayúsculas solo en `#caja-titulo-reto` ("LA CAJA FUERTE · Caso N.º 41").
- `#caja-chip` = `rellenar(caja.chip, {modo: caja.modo_{modo}, k: intentoVisible, max})` ("Normal · intento 4/8").
- `#caja-lcd` y `.caja-lcd-dibujo`: `entrada` con `·` en los huecos ("4 7 · ·"); durante una animación, el intento probado; con final, el código revelado. `#caja-lcd` lleva `aria-label` = `rellenar(caja.lcd_etiqueta, {cifras})`.
- `#caja-registro`: un `li.caja-fila` por intento posible (`max` filas), creados al entrar:
  ```html
  <li class="caja-fila" data-fila="hecha|actual|vacia" data-pendiente="si|no">
    <span class="caja-fila-numero">4</span>
    <span class="caja-fila-cifras">1122</span>          <!-- "····" en vacías; entrada + "·" en la actual -->
    <span class="caja-fila-pistas">
      <span class="pista" data-pista="exacta"><span class="pista-icono" aria-hidden="true"></span>1</span>
      <span class="pista" data-pista="desplazada">…1</span><span class="pista" data-pista="ausente">…2</span>
    </span>
    <span class="solo-lectores"></span>                <!-- caja.fila_lector -->
  </li>
  ```
  `data-pendiente="si"` en la última fila hecha mientras dura la animación de fallo (CSS oculta sus pistas); al acabar, `no`.
- Teclas: `data-nota` = `no|tachada|marcada` según `notas[cifra]`; `aria-label` = la cifra, `caja.tecla_tachada` o `caja.tecla_marcada`. `#pantalla-caja[data-notas]` = `si|no` y `aria-pressed` de "Notas". "Probar código" `disabled` si `entrada.length < longitud`. Con final: teclado, Notas, Borrar y Probar con `hidden`; "See result" visible (recibe el foco al acabar la animación).
- `data-animacion` = `fallo|abierta|bloqueada|no`; `data-final` = `abierta|bloqueada|no`. `#caja-texto-animacion` = `caja.anim_fallo`, `caja.anim_abierta` o `rellenar(caja.anim_codigo, {codigo})` según toque; vacío si no.

#### 15.7.3.2 Estilo

- Iconos ● ◐ ○ **dibujados con CSS** (círculo relleno, medio relleno con `linear-gradient`, anillo), no con caracteres (D-165): verde `#4fa173`, ámbar `#f2a93b`, gris `#8f98a8`. Los números junto a ellos, con contraste AA.
- Fila actual: borde y fondo ámbar suave; cifras con `letter-spacing: .3em`, `--fuente-datos`. Vacías: "····" en gris.
- Nota tachada: texto gris y `text-decoration: line-through`; marcada: borde y texto ámbar.
- "Probar código": rojo `#9b1c1c`, texto blanco (AA).
- `user-select: none` en el teclado (evita selecciones al tocar rápido). La pantalla nunca hace scroll.

#### 15.7.3.3 Composición: regla **R23** (nueva, 2.6)

- **Ordenador** (ancho ≥ 900 px y alto ≥ 560 px): dos columnas (`#caja-escena` 1fr, `#caja-panel` 1fr). Izquierda: caja grande (hasta 60dvh de alto) con el LCD dentro del dibujo, debajo la leyenda en una fila; `#caja-lcd` visualmente oculto (queda para lectores). Derecha: título del registro, filas (alto `clamp(30px, 4.2dvh, 40px)`), teclado 5x2 (teclas ≥ 48 px) y fila de acciones.
- **Apaisado bajo** (alto < 560 px y ancho > alto, p. ej. 640x360): dos columnas; izquierda: caja pequeña (≈ 90 px) + `#caja-lcd`, leyenda, teclado 5x2 (teclas de 44 px) y acciones; derecha: registro (filas `clamp(22px, 6dvh, 28px)`, caben 10).
- **Móvil** (el resto: 360x640, 390x844, 768x1024): una columna: fila con caja pequeña (≈ 64 px) + `#caja-lcd` grande al lado, leyenda, registro compacto (filas ≈ 30 px, `clamp(24px, 4.4dvh, 32px)`; caben 10 a 360x640), teclado (teclas de 44 px) y acciones abajo.
- Sin scroll en 360x640, 390x844, 640x360, 1280x720 y 1920x1080, en los dos idiomas, con los tres modos (10, 8 y 6 filas) y con 5 cifras. Áreas táctiles ≥ 44 px.

#### 15.7.3.4 Animaciones (SVG/CSS; se pueden saltar tocando) [D-272]

| Animación | Duración | Secuencia |
|---|---|---|
| Fallo (`data-animacion="fallo"`) | 1200 ms | 0–500 el guante negro baja y pulsa tres veces el teclado dibujado; 500–900 la luz parpadea en rojo dos veces; 600–1000 la manivela se sacude (±8°, tres veces) sin girar; desde 500, "Click · click · locked" / "Clic · clic · cerrada". Al acabar, las pistas aparecen en la fila (`data-pendiente="no"`) y el LCD se vacía. |
| Abierta (`"abierta"`) | 2000 ms | 0–300 luz verde y LCD en verde con el código; 300–800 la manivela gira 90°; 800–1700 `.caja-puerta` gira hacia la izquierda en perspectiva (`transform-origin: left center; transform: perspective(900px) rotateY(-105deg)`; la cara que gira es la misma, con teclado y manivela); 1000–1800 aparece el brillo dorado con los lingotes; desde 800, "Safe open" / "Caja abierta". El fotograma final se queda (puerta abierta). |
| Bloqueada (`"bloqueada"`) | 2000 ms | 0–1600 destellos rojos de sirena en el fondo (`.caja-sirena`, cuatro pulsos, opacidad ≤ 0,35, **nunca más de 3 destellos por segundo**); luz roja fija; 300–700 el sello "SAFE LOCKED" / "CAJA BLOQUEADA" cae sobre la caja (escala 2,5 → 1, giro −8°); desde 800, "THE CODE WAS 3184" / "EL CÓDIGO ERA 3184". El fotograma final se queda (sello puesto, fondo rojizo fijo). |

- La puerta abierta usa una transformación 3D sobre un `div` HTML (`.caja-puerta`), no sobre elementos SVG (WebKit). La manivela gira con `transform-box: fill-box; transform-origin: center`.
- **Saltar**: un toque o tecla durante la animación → `FIN_ANIMACION`; CSS pasa directamente al fotograma final (`data-animacion="no"` + `data-final`).
- **`prefers-reduced-motion: reduce`**: sin movimiento ni destellos; se pintan los fotogramas finales al instante (fallo: luz roja y texto fijos hasta la siguiente tecla, pistas visibles; abierta: puerta ya abierta; bloqueada: sello puesto y fondo rojizo fijo).
- Ningún anuncio en esta pantalla.

### 15.7.4 Resultado y ya jugado de la caja

- `resultado`: `#resultado-aciertos` = `{usados}/{max}`; `#resultado-reto` = `etiquetaResultado([portada.reto_caja, número del caso (o casos.etiqueta_archivo), caja.modo_{modo}])` (sin tema, DP-135); `#resultado-mensaje` = `caja.frases[fraseCaja]` (las mismas frases que el PNG, D-273); `#resultado-sello` **pierde `data-texto`** y main.js lo rellena en cada render (`resultado.sello_cerrado` en los otros retos; `caja.sello_abierta` o `caja.sello_bloqueada` en la caja).
- En `#resultado-tablon`, nuevo `<div id="resultado-caja" hidden>` con `p#resultado-codigo` (`rellenar(caja.codigo_revelado, {codigo})`) y `ol#resultado-registro` (mismas filas que 15.7.3.1, sin `data-pendiente`, solo las hechas). `#resultado-revision` vacío con caja. `#resultado-nota` gana `span[data-reto-nombre="caja"]` con `resultado.nota_caja`.
- `#resultado-rachas`: además, `<p class="cifra" id="resultado-abiertas" hidden>` (`resultado.etiqueta_abiertas` + `{abiertas}/{jugadas} · {porcentaje} %`), visible solo con la caja de hoy [DP-138]. Racha y mejor racha: las de `identifaiit.caja.v1`. Cuenta atrás y medianoche como los otros retos; en archivo, como 12.5.4.
- `ya-jugado`: `#ya-jugado-aciertos` = `portada.estado_caja_abierta|bloqueada`; `#ya-jugado-modo` = modo de la caja; `#ya-jugado-cuadros` (`role="img"`, `aria-label` = `caja.cuadros_etiqueta` o `caja.cuadros_etiqueta_bloqueada`) con una línea `filaEmoji` por intento; nuevo `p#ya-jugado-codigo` (`hidden` en los otros retos) con el código revelado. Con partida en curso en otra pestaña: solo `avisos.otra_pestana` y "Back".
- El PNG se prepara al entrar (14.3.2).

### 15.7.5 Lista de casos (amplía 12.5.2)

- Cada fila gana `<span class="caso-fila-estado" data-reto-fila="caja" data-situacion="…">` con `rellenar(casos.estado_reto, {reto: portada.reto_caja, estado})`, `estado` = `casos.estado_caja_abierta` ("✓ 4/8"), `casos.estado_caja_bloqueada` ("✗ 8/8"), `casos.estado_en_curso`, `casos.estado_sin_jugar` o `casos.estado_sin_caso`.
- `listaDeCasos` añade `caja: true | false | null` (misma lógica que `afirmaciones`, con el mes de `data/caja/` cargado). Sigue sin descifrar nada.
- R22 sin cambios (las filas crecen una línea; la lista ya se desplaza por dentro).

---

## 15.8 Compartir [D-274, D-275]

### 15.8.1 Reglas

- Mismo botón y flujo que 14.3 (`navigator.share({files, text})` → descarga + portapapeles → reserva de solo texto).
- Texto (`compartir.texto_png_caja`, **exacto**): "Can you crack it? {url}" / "¿Puedes abrirla? {url}", con `{url}` = `urlDelJuego()` o, desde el archivo, `urlDeCaso(…, n)`.
- **Nunca** en la imagen ni en el texto: el código, las cifras de ningún intento ni el tema. Solo pistas por intento (números), intentos usados/máximo, modo, número y fecha del caso, racha.

### 15.8.2 PNG de 1080 x 1080 (cambios sobre 14.3.4)

- **Igual**: fondo, cinta, cabecera, marco, papel, pie (racha o "ARCHIVED CASE"), confeti y paleta de pleno.
- **Pleno** (`esPlenoCaja`: abierta en el 1.º o 2.º intento): paleta `pleno` completa (cinta, marco y pestaña dorados, confeti, pie `racha_pleno*` / `archivo_pleno`).
- **Pestaña**: `tarjeta.pestana_caja` ("EXP. 03 · LA CAJA FUERTE · MODO NORMAL" / "FILE 03 · THE SAFE · NORMAL MODE").
- **Tema**: no se dibuja; el bloque superior es sello + frase.
- **Sello** (mismas medidas, giro −4°): título `tarjeta.sello_caja_abierta` ("CAJA ABIERTA" / "SAFE OPEN") en verde **`#1e5d3a`**, o `tarjeta.sello_caja_bloqueada` ("CAJA BLOQUEADA" / "SAFE LOCKED") en rojo `#9b1c1c`; en pleno, el título de abierta en dorado `#9a6a08` con las dos estrellas. Nota: `{usados}/{max}` ("4/8"), 190 px (baja de 10 en 10 hasta 150 si no cabe).
- **Frase**: `caja.frases[fraseCaja]` en mayúsculas, mismas reglas (46 px, 2 líneas, hasta 36 px).
- **Registro** (en lugar de las polaroids; `DISENO.registro`): una **cápsula** por intento hecho (nunca filas vacías), alto 28, radio 14, fondo `#f3ead6` (pleno `#f6dc8c`), borde 1 px `#cdbf9f`, relleno lateral 12; dentro, `longitud` pastillas de 24 px separadas 8, **ordenadas** ● ◐ ○ (primero las exactas): ● círculo relleno `#4fa173`; ◐ anillo de 3 px `#c4841f` con la mitad izquierda rellena `#f2a93b`; ○ anillo de 3 px `#8f98a8`. Ancho de cápsula: 144 (4 cifras) o 176 (5). Paso vertical 34 (28 + 6).
  - Hasta 5 intentos: **una columna** centrada en `x = 540`. De 6 a 10: **dos columnas** (1–5 y 6–10), centradas en `x = 410` y `x = 670`.
  - El bloque del registro se apoya abajo en `y = 876`: arriba en `876 − (r·28 + (r−1)·6)`, con `r = min(usados, 5)`. El bloque superior (sello + frase) se centra en vertical entre `y = 254` y 20 px por encima del registro.
- `dibujarTarjeta` con `registro` no dibuja polaroids; con `polaroids` no dibuja registro. Sigue sin `drawImage`, `putImageData` ni `createPattern`.

### 15.8.3 Reserva de solo texto

Plantillas **exactas** (`TEXTOS[idioma].compartir`), LF, sin espacios ni saltos al final; `{filas}` = una `filaEmoji` por intento, unidas por `\n` [DP-142]; `{estado}` = `caja.estado_abierta_texto` ("Opened" / "Abierta") o `caja.estado_bloqueada_texto` ("Locked" / "Bloqueada"):

```js
// en
plantilla_caja:         'identifAI-it The Safe #{caso}\nMode: {modo}\n{estado} {usados}/{max}\n{filas}\nStreak: {racha}\n{url}'
plantilla_caja_archivo: 'identifAI-it The Safe #{caso} (archive)\nMode: {modo}\n{estado} {usados}/{max}\n{filas}\n{url}'
// es
plantilla_caja:         'identifAI-it La caja fuerte #{caso}\nModo: {modo}\n{estado} {usados}/{max}\n{filas}\nRacha: {racha}\n{url}'
plantilla_caja_archivo: 'identifAI-it La caja fuerte #{caso} (archivo)\nModo: {modo}\n{estado} {usados}/{max}\n{filas}\n{url}'
```

Ejemplo (es, Normal, abierta en 3, racha 2):
```
identifAI-it La caja fuerte #41
Modo: Normal
Abierta 3/8
🟡⚪⚪⚪
🟢🟡🟡⚪
🟢🟢🟢🟢
Racha: 2
https://identifaiit.com/es/
```

---

## 15.9 Textos (cronista)

"Exacto" = valor del usuario, no se cambia; "propuesta" = del cronista, el usuario lo revisa [DP-134]. Límites: los de 3.1 por grupo (30 rellenados en `portada`, `casos` y `caja` salvo los indicados).

| Clave | `en` | `es` | Estado |
|---|---|---|---|
| `portada.reto_caja` | The Safe | La caja fuerte | `es` exacto |
| `portada.desc_reto_caja` | Crack the code using the clues from each attempt. | Descifra el código con las pistas de cada intento. | **exacto**; límite 60 |
| `portada.desc_corta_caja` | Crack the code. | Descifra el código. | propuesta |
| `portada.reto_mensaje` | Intercepted message | Mensaje interceptado | **exacto** |
| `portada.desc_reto_mensaje` | Real or made-up language? Pinpoint where it comes from. | ¿Idioma real o inventado? Señala de dónde viene. | `es` exacto; límite 60 |
| `portada.desc_corta_mensaje` | Real or made-up? | ¿Real o inventado? | propuesta |
| `portada.desc_corta_imagenes` | Real or AI? | ¿Real o IA? | propuesta |
| `portada.desc_corta_afirmaciones` | Fact or fake? | ¿Dato o bulo? | propuesta |
| `portada.expediente_{imagenes,afirmaciones,caja,mensaje}` | CASE FILE · 01/04 … 04/04 | EXPEDIENTE · 01/04 … 04/04 | `es` exacto (cambia 01/02 → 01/04) |
| `portada.expediente_corto_{…}` | FILE 01/04 … | EXP. 01/04 … | `es` exacto |
| `portada.abrir` | Open file | Abrir expediente | `es` exacto (flecha dibujada) |
| `portada.abrir_corto` | Open | Abrir | **exacto** |
| `portada.proximamente` | COMING SOON | PRÓXIMAMENTE | **exacto** |
| `portada.estado_caja_abierta` | Opened · {usados}/{max} | Abierta · {usados}/{max} | propuesta |
| `portada.estado_caja_bloqueada` | Locked · {usados}/{max} | Bloqueada · {usados}/{max} | propuesta |
| `portada.estado_caja_en_curso` | In progress · {k}/{max} | En curso · {k}/{max} | propuesta |
| `casos.elegir_corto` | Past cases | Casos anteriores | `es` exacto |
| `casos.estado_caja_abierta` / `_bloqueada` | ✓ {usados}/{max} / ✗ {usados}/{max} | igual | propuesta |
| `instrucciones.pestana_caja` | Case file 03 · The Safe | Expediente 03 · La caja fuerte | propuesta |
| `instrucciones.frase_caja` | One code. Every attempt leaves a clue. | Un código. Cada intento deja una pista. | propuesta |
| `instrucciones.pasos_caja` (4) | Choose your mode and open the case. · Type a code and press Try code. · Read the clues: ● in place, ◐ elsewhere, ○ not in the code. · Open it before you run out of attempts. You can leave the tab. | Elige el modo y abre el caso. · Teclea un código y pulsa Probar código. · Lee las pistas: ● en su sitio, ◐ en otro sitio, ○ no está. · Ábrela antes de quedarte sin intentos. Puedes salir de la pestaña. | propuesta |
| `instrucciones.ejemplo_caja` | Code 1234, guess 1122 → ●1 ◐1 ○2 | Código 1234, intento 1122 → ●1 ◐1 ○2 | `es` **exacto** (iconos dibujados, 15.7.2) |
| `instrucciones.metodo_caja` | METHOD OF ENTRY | MÉTODO DE APERTURA | propuesta |
| `caja.modo_facil` / `modo_normal` / `modo_extremo` | Easy / Normal / Extreme | Fácil / Normal / Extremo | `es` exacto |
| `caja.desc_facil` / `desc_normal` / `desc_extremo` | 4 digits · 10 attempts / 4 digits · 8 attempts / 5 digits · 6 attempts | 4 cifras · 10 intentos / 4 cifras · 8 intentos / 5 cifras · 6 intentos | `es` exacto |
| `caja.volver` | All case files | Todos los expedientes | igual que `instrucciones.volver` |
| `caja.caso` / `caja.caso_archivo` | Case No. {n} / Case No. {n} (archive) | Caso N.º {n} / Caso N.º {n} (archivo) | `es` exacto |
| `caja.chip` | {modo} · attempt {k}/{max} | {modo} · intento {k}/{max} | `es` exacto |
| `caja.registro` | ATTEMPT LOG · EACH CODE DIGIT COUNTS ONLY ONCE | REGISTRO DE INTENTOS · CADA CIFRA DEL CÓDIGO CUENTA UNA SOLA VEZ | `es` **exacto**; límite 70 |
| `caja.leyenda_exacta` / `_desplazada` / `_ausente` | in place / elsewhere / not in the code | en su sitio / en otro sitio / no está | `es` exacto |
| `caja.teclado` | Keypad | Teclado | propuesta |
| `caja.notas` / `caja.borrar` / `caja.probar` | Notes / Delete / Try code | Notas / Borrar / Probar código | `es` exacto (✎ aparte) |
| `caja.tecla_tachada` / `caja.tecla_marcada` | {cifra}, crossed out / {cifra}, marked | {cifra}, tachada / {cifra}, marcada | propuesta |
| `caja.lcd_etiqueta` | Code entered: {cifras} | Código tecleado: {cifras} | propuesta |
| `caja.fila_lector` | Attempt {k}: {cifras}, {exactas} in place, {desplazadas} elsewhere, {ausentes} not in the code | Intento {k}: {cifras}, {exactas} en su sitio, {desplazadas} en otro sitio, {ausentes} no están | propuesta; límite 120 |
| `caja.anuncio_intento` | Attempt {k}: {exactas} in place, {desplazadas} elsewhere, {ausentes} not in the code. | Intento {k}: {exactas} en su sitio, {desplazadas} en otro sitio, {ausentes} no están. | propuesta; límite 120 |
| `caja.anim_fallo` | Click · click · locked | Clic · clic · cerrada | `es` exacto |
| `caja.anim_abierta` | Safe open | Caja abierta | `es` exacto |
| `caja.sello_abierta` / `caja.sello_bloqueada` | SAFE OPEN / SAFE LOCKED | CAJA ABIERTA / CAJA BLOQUEADA | `es` exacto |
| `caja.anim_codigo` | THE CODE WAS {codigo} | EL CÓDIGO ERA {codigo} | `es` exacto |
| `caja.codigo_revelado` | Code: {codigo} | Código: {codigo} | propuesta |
| `caja.estado_abierta_texto` / `_bloqueada_texto` | Opened / Locked | Abierta / Bloqueada | propuesta |
| `caja.cuadros_etiqueta` / `caja.cuadros_etiqueta_bloqueada` | Opened in {usados} of {max} attempts / Locked after {max} attempts | Abierta en {usados} de {max} intentos / Bloqueada tras {max} intentos | propuesta |
| `caja.frases` (6) | Who tipped you off? · Code expert · Job successfully completed · Sweating, but it's open · By a hair · The alarm went off | ¿Quién te ha chivado el código? · Experto en códigos · Trabajo completado con éxito · Sudando, pero abierta · Por los pelos · Ha saltado la alarma | **exactas**; índice de `fraseCaja` (0 = al 1.º, 1 = 2–3, 2 = 4–5, 3 = 6+, 4 = en el último, 5 = no la abre); límite 50 |
| `resultado.nota_caja` | Compare your attempts with the code | Compara tus intentos con el código | propuesta |
| `resultado.etiqueta_abiertas` | Opened | Abiertas | propuesta |
| `tarjeta.pestana_caja` | FILE 03 · THE SAFE · {modo} MODE | EXP. 03 · LA CAJA FUERTE · MODO {modo} | `es` exacto |
| `tarjeta.sello_caja_abierta` / `_bloqueada` | SAFE OPEN / SAFE LOCKED | CAJA ABIERTA / CAJA BLOQUEADA | `es` exacto |
| `compartir.texto_png_caja` | Can you crack it? {url} | ¿Puedes abrirla? {url} | **exacto** |
| `compartir.plantilla_caja`, `plantilla_caja_archivo` | 15.8.3 | 15.8.3 | **exacto** (spec) |
| `archivo.codigo_caja` | The code was {codigo}. | El código era {codigo}. | propuesta |
| `archivo.codigo_modos` | Easy and Normal used the first four digits ({codigo4}); Extreme used all five. | Fácil y Normal usaban las cuatro primeras cifras ({codigo4}); Extremo, las cinco. | propuesta |
| `archivo.resumen_caja` | Safe code: {codigo} | Código de la caja fuerte: {codigo} | propuesta |
| `archivo.intro_1` | (cambia "two challenges" por los tres) | (cambia "dos retos" por los tres) | propuesta |
| `raiz.lema` | Three cases a day: AI images, fake facts and a safe to crack. | Tres casos al día: imágenes de IA, bulos y una caja fuerte. | propuesta |
| `seo.descripcion_juego` | A daily game with three cases: spot AI images, catch fake facts and crack the safe's code. Free, no account. | Juego diario con tres casos: detecta imágenes de IA, caza bulos y descifra el código de la caja fuerte. Gratis, sin cuentas. | propuesta; límite 160 |
| `seo.titulo_dia` / `seo.descripcion_dia` | Case #{n} · {tema}: answers and code / The 5 images, the 5 claims and the safe code of case #{n} ({tema}), with their answers and truths. | Caso n.º {n} · {tema}: soluciones y código / Las 5 imágenes, las 5 afirmaciones y el código de la caja fuerte del caso n.º {n} ({tema}), con sus respuestas y verdades. | propuesta |
| `seo.descripcion_archivo` | (añade "and the safe code") | (añade "y el código de la caja fuerte") | propuesta |

- `seo.titulo_juego` y `portada.lema` no cambian.
- **Retiradas**: ninguna.
- **Contenido** (`herramientas/contenido/{en,es}/`): `como_jugar.html` (Normas) gana una sección "La caja fuerte" / "The Safe" con las reglas de 15.1 (modos, pistas con el ejemplo 1234/1122, cifras repetidas, salir de la pestaña permitido, un intento, racha propia) y una línea sobre el reto 04 "próximamente"; `preguntas.html` gana al menos cinco preguntas (¿cómo funcionan las pistas?, ¿se repiten cifras o empieza por 0?, ¿es el mismo código para todos y quién lo elige?, ¿puedo salir de la pestaña?, ¿puedo jugar cajas de días anteriores?); `sobre.html` y `archivo.html` pasan de dos a tres retos; `privacidad.html` y `cookies.html` listan `identifaiit.caja.v1` y `identifaiit.caja.archivo.v1`. Actualizar `modificado` en sus metadatos.

---

## 15.10 Herramientas: `paginas.mjs` y `validar.mjs` (archivero) [D-277, D-278]

### 15.10.1 `paginas.mjs`

- `leerEntradas` lee también `data/caja/*.json` (`entradas.cajas`).
- `diasArchivables`: unión de los `n` de calendario, facts **y caja**; la regla de fecha (`≤ ultimoDiaArchivable`, Madrid) no cambia.
- `datosDelDia`: añade `caja: {codigo} | null` con `desofuscadores.codigo` (= `desofuscarCodigo`); si no se descifra, error. **Solo se llama con días archivables.**
- `generarArchivoDia`: tras la sección de Fact or Fake, `seccionCaja`: `<section><h2>{portada.reto_caja}</h2><p class="archivo-codigo"><strong>{archivo.codigo_caja}</strong></p><p>{archivo.codigo_modos}</p></section>` (o `archivo.sin_reto`). La introducción añade `archivo.resumen_caja` a la lista y `intro_1` habla de tres retos. Clase `archivo-codigo` en `css/paginas.css` (perito-visual).
- **SEO**: títulos y descripciones de 15.9; JSON-LD `WebSite` de `/en/`, `/es/` y la raíz con `description` = `seo.descripcion_juego` (o `seo.descripcion_raiz` en la raíz); los `Article` de Normas y Preguntas toman el `dateModified` nuevo de sus metadatos. Sin tipos nuevos de JSON-LD.
- **Sitemap**: sin URL nuevas (la caja va dentro de las páginas de cada caso). Como siempre, solo días `n < nHoy`.
- `generarSitio` y la Action no cambian de forma: el día que termina se archiva con su código.

### 15.10.2 `validar.mjs`

Las comprobaciones de fuga son **estructurales** (no dependen de que un número coincida por azar con un código, porque los códigos existentes nunca se regeneran y un falso error no tendría arreglo).

Errores (con y sin `--estricto`):
1. Cada `data/caja/*.json` cumple `validarCaja`; meses consecutivos y en su archivo (`mesDeNumero`); los `n` de caja == calendario ∪ facts (falta caja → "Día N sin caja: ejecuta npm run caja").
2. Cada bloque se descifra a 5 cifras (`desofuscarCodigo`).
3. Ninguna página `case-N` / `caso-N` con `n ≥ nHoy` (ya lo comprueba 10.8) y, en todo lo publicado, ningún `p.archivo-codigo` fuera de las páginas de días terminados.
4. Cada página de caso archivada tiene exactamente un `p.archivo-codigo` y su texto es el de `archivo.codigo_caja` con el código descifrado de **ese** día (nunca de otro).
5. `js/**` y `herramientas/plantillas/**` no contienen el código (5 cifras) de **ningún** día como literal entre comillas (`'31842'`, `"31842"`, `` `31842` ``).
6. Palabras prohibidas en ids, clases y `data-*` de la plantilla con la caja (como hasta ahora).

Avisos (nunca errores, tampoco con `--estricto`):
- El código de 5 cifras de hoy o de un día futuro aparece como palabra (`(?<![0-9])31842(?![0-9])`) en algún HTML o XML publicado (`index.html`, `404.html`, `en/**`, `es/**`, `sitemap.xml`): "revisa a mano; puede ser una coincidencia". Nunca se imprime el código: solo el día y el archivo.
- `data/caja/` con días terminados que aún no tienen página archivada (normal antes de la Action).

---

## 15.11 Anti-trampas (resumen) [D-267]

- `data/caja/` no lleva el código en claro ni nada derivado de la fecha; la clave es aleatoria y solo es semilla; todos los bloques miden 88 caracteres.
- El cliente descifra el código **solo** dentro de `aplicarIntento` (en `CAJA_PROBAR`) del caso que se juega (hoy, o anterior con `n < nHoy`); lo descarta tras calcular las pistas. `estado.caja.codigo`, el DOM, el LCD, la animación y el almacén solo lo reciben con `final`.
- Se revela la parte del modo jugado (4 o 5 cifras). Las páginas del archivo, el sitemap y el resto de lo publicado no tienen nunca el código de hoy ni de días futuros (validar 15.10.2).
- El PNG y el texto compartido solo llevan pistas (números) por intento, nunca cifras.
- Salir de la pestaña está permitido (no hay nada que medir). Freno casual aceptado (D-22): quien lea el JS puede descifrar el bloque desde la consola, igual que con fichas y afirmaciones.
- Ni las herramientas ni los tests imprimen códigos en la consola.

---

## 15.12 Criterios de aceptación (8.54)

### caja.js (node --test, `tests/caja.test.mjs`)

433. `pistas` da exactamente los vectores de 15.3; lanza `TypeError` con longitudes distintas, longitud 3 o 6, letras, `null`. Propiedades de 15.3 en 2 000 pares aleatorios.
434. `codigoDeModo('31842', m)` → `'3184'`, `'3184'`, `'31842'` para `facil`, `normal`, `extremo`; `CAJA_MODOS` congelado con 4/10, 4/8, 5/6.
435. `desofuscarCodigo(ofuscarCodigo(c, k, n, r), k, n) === c` para 500 códigos aleatorios (incluidos `'00000'` y `'09090'`); todos los bloques miden 88 y cumplen el patrón; con otro `n` u otra clave → `null` o un valor distinto; entradas basura → `null` sin lanzar. Vector de regresión fijado.
436. `validarCaja`: acepta el ejemplo de 15.2.1; rechaza campos extra (p. ej. `codigo`, `tema`), `version` 2, `mes` distinto, `n` no consecutivos, clave de 7 caracteres, bloque de 684.
437. `transicionCaja`: `CAJA_CIFRA` no pasa de `longitud`; `CAJA_BORRAR` con entrada vacía no cambia; con notas activas la cifra cicla `0→1→2→0` y `entrada` no cambia; `CAJA_PROBAR` con entrada incompleta no cambia; durante una animación todos los `CAJA_*` devuelven el mismo objeto.
438. **Sin fuga**: con código `'90817'` y 7 intentos fallidos en Normal, después de cada `CAJA_PROBAR` y `FIN_ANIMACION`, `JSON.stringify` del estado **sin** `clave` ni `bloque` no contiene `'9081'` ni `'90817'` y `caja.codigo === null`; tras el 8.º fallido, `final: 'bloqueada'`, `codigo: '9081'` (no `'90817'`). En Extremo, al abrir, `codigo: '90817'`.
439. `fraseCaja`: Normal (max 8) abierta en 1 → 0; 2, 3 → 1; 4, 5 → 2; 6, 7 → 3; 8 → 4; bloqueada → 5. Extremo (max 6) abierta en 6 → 4; Fácil (max 10) en 9 → 3, en 10 → 4. `esPlenoCaja` solo con abierta en 1 o 2.
440. `estadisticasCaja` ignora `en_curso`, cuenta abiertas y redondea el porcentaje; sin partidas → `{jugadas: 0, abiertas: 0, porcentaje: 0}`. `filaEmoji([2, 1, 1])` → `'🟢🟢🟡⚪'`.

### juego.js y almacen.js (node --test)

441. `retoValido('caja')` verdadero, `'mensaje'` falso; `votoDeTecla('caja', '1')`, `teclaDeVoto('caja', 'autentica')` y `mensajesDelReto('caja', …)` → `null` sin lanzar.
442. Transiciones de 15.4.3: `ABRIR_RETO caja` → `instrucciones` / `ya-jugado` / `caja` reanudada según `jugado` y `enCurso`; `EMPEZAR` → `caja` con `partidaCajaNueva(modoCaja)`; `SIGUIENTE` solo con final y sin animación → `resultado` con `jugado`; `VOLVER_PORTADA` desde `caja` sin final conserva `enCurso`; `MEDIANOCHE`, `CAMBIAR_IDIOMA` y `ELEGIR_CASO` en `caja` → mismo objeto; `CARGADO` con solo caja → `portada` con `reto: 'caja'`; sin ninguno → `sin-casos`.
443. Los tests de Images y Fact or Fake siguen pasando sin cambios (salvo los que enumeran `RETOS`).
444. `registrarIntentoCaja`: añade intento y pistas; con final la cierra con `codigo` y recalcula racha y mejor racha en `identifaiit.caja.v1`; en el archivo, sin racha; otra `sesion` o partida terminada → sin cambios. `registrarNotasCaja` rechaza `'0123000000'`. `cerrarCajaPasada` cierra solo las `en_curso` de fechas anteriores.
445. Ninguna función de la caja escribe `identifaiit.v3` ni `identifaiit.archivo.v1` (almacén falso que registra claves). Datos de otra versión o mal formados → iniciales; partidas mal formadas se descartan una a una.

### compartir.js (node --test)

446. `datosTarjeta` caja (es, Normal, abierta en 4, racha 3): `pestana` `'EXP. 03 · LA CAJA FUERTE · MODO NORMAL'`, `sello` `{titulo: 'CAJA ABIERTA', nota: '4/8', color: 'verde', estrellas: false}`, `frase` `'TRABAJO COMPLETADO CON ÉXITO'`, `tema: null`, `polaroids: null`, `registro` = las pistas; en: `'FILE 03 · THE SAFE · NORMAL MODE'`, `'SAFE OPEN'`. Bloqueada: `'CAJA BLOQUEADA'`, `color: 'rojo'`, `'HA SALTADO LA ALARMA'`. Abierta en 2: `pleno: true`, `paleta: 'pleno'`, `color: 'dorado'`, `estrellas: true`.
447. `JSON.stringify(datosTarjeta(caja))` no contiene ninguna cifra de los intentos ni del código como secuencia (prueba con intentos `'5678'` y código `'90817'`: ni `'5678'` ni `'9081'`).
448. `dibujarTarjeta` caja (contexto falso): ninguna cadena de `fillText` contiene cifras salvo número y fecha del caso, `nota` y racha; dibuja `usados × longitud` pastillas; 1 columna con ≤ 5 intentos, 2 con 6–10; ninguna polaroid; nunca `drawImage`.
449. `textoCompartirCaja` da exactamente el ejemplo de 15.8.3; archivo sin línea de racha y con `?caso=N`; `nombrePng({reto: 'caja', n: 41, archivo: false})` → `'identifaiit-caja-41.png'`.

### textos.js (node --test)

450. `TEXTOS.en` y `TEXTOS.es` tienen todas las claves de 15.9 con los mismos marcadores; los valores exactos lo son; `caja.frases` tiene 6; límites.

### Herramientas (node --test, archivero)

451. `generarCodigo` con un azar falso que devuelve `0..9` en ciclo → `'01234'`; con `crypto` real, 10 000 códigos: cada cifra de cada posición aparece entre 800 y 1 200 veces; dos `completarCajas` sobre los mismos datos con `crypto` real dan códigos distintos en al menos el 99 % de los días (no dependen de la fecha).
452. `completarCajas` sobre calendario 1–49 y facts 1–49 sin cajas → días 1–30 en `2026-11` y 31–49 en `2026-12`, todos válidos; con cajas ya existentes de 1–40 → conserva 1–40 **byte a byte** y añade 41–49; con una caja de un día que no existe → lanza. La salida de la CLI no contiene ningún código ni bloque.
453. `datosDelDia` de un día archivable incluye `caja.codigo`; `generarSitio` con `ahoraMs` del 2026-12-11 (Madrid) y códigos de prueba elegidos sin coincidencias: la página del caso 40 muestra su código en `p.archivo-codigo`; ningún archivo generado contiene el código de los días 41–49 (ni de 5 cifras ni su prefijo de 4); `sitemap.xml` no tiene `case-41`.
454. `validar` (raíz temporal): error si falta la caja de un día, si un bloque no se descifra, si hay un `p.archivo-codigo` en una página de un caso no terminado o con el código de otro día, o si `js/` o una plantilla llevan un código entre comillas; **aviso** (no error) si el código de hoy aparece como palabra en una página. Sin errores con el repositorio real tras la tarea 174 (`npm run validar -- --estricto`).

### Portada (Playwright, Chromium y WebKit, en y es)

455. En 360x640, 390x844, 640x360, 1280x720 y 1920x1080 (hoy y `?caso=2`): sin scroll; cuatro tarjetas en 2x2 en el orden 01–04; con ≥ 600 px de ancho, ilustración a la izquierda (190 ± 2 px de ancho en 1280x720 y 1920x1080), "CASE FILE · 0N/04", nombre, descripción en una línea y "Open file"; con < 600 px, ilustración arriba, "FILE 0N/04" / "EXP. 0N/04", nombre entero, descripción corta y "Open" / "Abrir"; el botón de casos dice "Past cases ▾" / "Casos anteriores ▾" con < 600 px.
456. La tarjeta 04 está `disabled`, muestra "COMING SOON" / "PRÓXIMAMENTE", no recibe el foco con Tab y pulsarla no cambia nada. La de la caja abre sus instrucciones; su ilustración muestra "4 7 _ _".
457. Estados de la tarjeta de la caja: sin jugar (nada), en curso ("In progress · 3/8"), abierta ("Opened · 4/8"), bloqueada ("Locked · 8/8").

### Partida (Playwright, Chromium y WebKit, en y es; datos de prueba con código conocido)

458. Sin scroll en los cinco tamaños con los tres modos (10, 8 y 6 filas), en el primer intento y en el último; dos columnas en 1280x720 y 1920x1080, una en 360x640 y 390x844; todas las teclas ≥ 44 px; filas vacías con "····"; fila actual resaltada; chip "Normal · attempt 1/8".
459. Ratón y teclado físico: cifras (fila y numérico), Retroceso, Enter; "Try code" desactivado hasta completar; con Notas (botón o N) las teclas ciclan normal → tachada → marcada → normal sin teclear; las notas sobreviven a recargar.
460. **Partida ganada y perdida en cada modo** (6 partidas): pistas correctas en cada fila; al ganar, "Safe open" y puerta abierta; al perder, sello y "THE CODE WAS …" con 4 cifras (Fácil, Normal) o 5 (Extremo); "See result" → resultado con código, intentos, registro, racha, cuenta atrás y Compartir.
461. **Sin fuga en el DOM ni en el almacén**: antes de terminar, `document.documentElement.outerHTML` y `JSON.stringify(localStorage)` no contienen el código ni su prefijo de 4 cifras; tras terminar, sí (el del modo). En la red solo viaja el bloque ofuscado de `data/caja/`.
462. **Animaciones**: fallo dura 1200 ± 100 ms hasta que aparecen las pistas; abierta y bloqueada 2000 ± 100 ms hasta el fotograma final; tocar durante la animación lleva al fotograma final en ≤ 100 ms; con `reducedMotion: 'reduce'` no hay transiciones ni animaciones CSS activas y el fotograma final está al instante. Capturas de cada una (inicio, mitad, final) en `capturas/caja/`.
463. **Reanudar**: tras 3 intentos, recargar vuelve a la portada con "In progress · 4/8"; abrir la tarjeta reanuda con los 3 intentos y las notas, sin pasar por instrucciones ni poder cambiar de modo. Con dos pestañas, la que reanuda gana y la otra pasa a `ya-jugado` con el aviso.
464. **Salir de la pestaña** (ocultarla 10 s) no cambia nada.
465. **Casos anteriores**: la lista muestra el estado de la caja en cada fila desde el Caso #1; jugar `?caso=2` en la caja guarda en `identifaiit.caja.archivo.v1`, no cambia la racha ni `identifaiit.caja.v1` y comparte con "(archive)" / "(archivo)" y `?caso=2`; hoy y días futuros no se pueden abrir como anteriores.
466. **Racha y estadísticas**: tras jugar hoy, la racha de la caja es 1 y las de Images y Fact or Fake no cambian (`identifaiit.v3` idéntico byte a byte); "Opened 1/1 · 100 %".
467. **Compartir**: texto exacto "Can you crack it? https://…/en/" / "¿Puedes abrirla? https://…/es/"; PNG 1080x1080; píxeles (±6): sello verde `#1e5d3a` (abierta) o rojo `#9b1c1c` (bloqueada) en algún punto del sello; cinta dorada en pleno; al menos una pastilla `#4fa173` en la zona del registro de una partida ganada. Muestras en `capturas/compartir/`: `{en,es}-caja-{abierta-1,abierta-4,abierta-ultimo,bloqueada}.png` y `es-caja-extremo-archivo.png`.
468. Ningún id, clase o `data-*` del DOM de la caja contiene palabras prohibidas (`contienePalabraProhibida` sobre el DOM tras una partida).

### Páginas y contenido

469. `/es/archivo/caso-40/` y `/en/archive/case-40/` muestran "El código era NNNNN." / "The code was NNNNN." con el código correcto; títulos y descripciones nuevas; JSON-LD `WebSite` con `description`; `como_jugar` y `preguntas` explican la caja en los dos idiomas con el ejemplo 1234/1122 → ●1 ◐1 ○2; privacidad y cookies listan las seis claves; la raíz dice "Three cases a day" / "Tres casos al día".
470. `npm run paginas`, `npm test` y `npm run validar -- --estricto` terminan sin errores.

## 15.13 Plan de tareas (9.22)

Una tarea = un commit en español, delegada de una en una y revisada antes de la siguiente.

| # | Tarea | Agente | Depende de | Commit |
|---|---|---|---|---|
| 166 | Aplicar en `CLAUDE.md` el texto de 15.14 y actualizar `.claude/agents/` (15.14). | coordinador (con el usuario) | — | `docs: reglas de La caja fuerte en CLAUDE.md` |
| 167 | `js/caja.js` (15.5.1) y `tests/caja.test.mjs` (433–440), con el vector de regresión copiado en DECISIONES. | agente-de-campo | P13 | `feat: lógica pura de la caja fuerte` |
| 168 | `herramientas/caja.mjs`, script `npm run caja`, recordatorio en los dos importadores, generación de `data/caja/2026-11.json` y `2026-12.json` (días 1–49); `validar.mjs` (15.10.2, puntos 1, 2 y 6); tests 451, 452 y la parte de datos de 454. | archivero | 167 | `datos: códigos de la caja fuerte (días 1–49)` |
| 169 | `js/textos.js` (15.9), contenido (`como_jugar`, `preguntas`, `sobre`, `archivo`, `privacidad`, `cookies`), test 450. Enseñar al usuario las propuestas (DP-134). | cronista | P13 | `docs: textos de La caja fuerte y portada con cuatro retos` |
| 170 | `herramientas/plantillas/juego.html` (símbolos SVG, portada 2x2, instrucciones, pantalla `caja`, añadidos de resultado y ya jugado) y CSS (R8 3.4, R19, R23, animaciones, movimiento reducido, `.archivo-codigo` en `paginas.css`). Probar con estados estáticos en los cinco tamaños. | perito-visual | 169 | `estilo: portada con cuatro retos y pantalla de la caja fuerte` |
| 171 | `js/juego.js` y `js/almacen.js` (15.5.2, 15.5.3), tests 441–445. | agente-de-campo | 167 | `feat: estados y almacenes de la caja fuerte` |
| 172 | `js/main.js` (15.5.5): carga, render, teclado, notas, animaciones, guardado, reanudar, otras pestañas, lista. `npm test`, `npm run validar`, `npx serve`. | agente-de-campo | 168, 170, 171 | `feat: partida de la caja fuerte` |
| 173 | `js/compartir.js` (15.5.4, 15.8) y main.js (preparar el PNG de la caja), tests 446–449. | agente-de-campo | 172 | `feat: compartir el resultado de la caja fuerte` |
| 174 | `paginas.mjs` (15.10.1), `validar.mjs` (15.10.2, puntos 3 a 5 y avisos), test 453 y el resto de 454; `npm run paginas`, `npm test`, `npm run validar -- --estricto`; commit de lo generado. | archivero | 168, 169, 170, 173 | `datos: archivo y páginas con La caja fuerte` |
| 175 | Playwright (Chromium y WebKit, con `npx`): 455–469 y repetición de 419–432 (portada y compartir); capturas en `capturas/caja/` y `capturas/compartir/`; informe de cada fallo a su agente. | agente-de-campo | 174 | — (solo `capturas/`) |
| 176 | Revisión de 433–470 y de anti-trampas (15.11): que ningún camino pinte, guarde o publique el código antes de terminar. | asuntos-internos | 175 | — (no edita) |
| 177 | Usuario: revisar propuestas de texto, DP-132 a DP-145, capturas y PNG; publicar en `main`. | usuario | 176 | — |

Orden: 166 → 167 → 168 → 169 → 170 → 171 → 172 → 173 → 174 → 175 → 176 → 177. **Publicación**: `data/caja/` y el juego se publican juntos; hasta entonces `data/caja/` puede estar en la rama sin riesgo (ninguna página lo usa).

## 15.14 Cambios fuera de docs/ (requisito P13)

**`CLAUDE.md`** (lo aplica el coordinador; prevalece sobre la spec hasta entonces):

1. **Primer párrafo**: "Juego web diario (estilo Wordle) con **tres retos activos y uno próximamente**: Images (…), Fact or Fake (…) y **La caja fuerte / The Safe (cada día un código numérico que se descifra con pistas estilo Mastermind)**. El cuarto, **Mensaje interceptado / Intercepted message**, aparece en la portada desactivado con el sello «Próximamente» / «Coming soon». Temática policíaca…"
2. **Reglas, primera línea**: "**Tres retos, que el jugador elige en la portada: Images, Fact or Fake y La caja fuerte.** Cada reto tiene su caso al día (el mismo para todos), su intento diario, su racha y su texto de compartir; la caja, además, sus estadísticas. Se puede jugar a los tres el mismo día. …" (el resto igual).
3. **Reglas, línea del tema**: "Cada día tiene un único tema, común a Images y Fact or Fake (La caja fuerte no lo usa)…".
4. **Reglas, línea nueva tras Fact or Fake**: "La caja fuerte (en inglés, The Safe): código numérico de cifras 0-9, que pueden repetirse y empezar por 0. Modos (se eligen antes de empezar): Fácil (4 cifras, 10 intentos), Normal (4 cifras, 8 intentos) y Extremo (5 cifras, 6 intentos); los tres usan el código del día (Fácil y Normal sus 4 primeras cifras). Pistas de cada intento, cada cifra del código cuenta una sola vez: ● en su sitio, ◐ en otro sitio, ○ no está (suman la longitud; ejemplo: código 1234, intento 1122 → ●1 ◐1 ○2). Modo notas en el teclado (normal, tachada, marcada), guardadas con la partida. Salir de la pestaña está permitido. El intento se gasta al abrir el caso; una partida en curso se reanuda. Al terminar se revela el código (las cifras del modo jugado). Racha y estadísticas propias (identifaiit.caja.v1; casos anteriores aparte, en identifaiit.caja.archivo.v1). Animaciones de intento fallido, caja abierta y caja bloqueada, que se saltan tocando y respetan prefers-reduced-motion."
5. **Portada**: "…cuatro tarjetas en cuadrícula 2x2 (Images, Fact or Fake, La caja fuerte y Mensaje interceptado, esta desactivada con «Próximamente»), que abren las instrucciones del reto, donde se elige el modo (Images y La caja fuerte)…".
6. **Resultado**: añadir "En La caja fuerte: código revelado, intentos usados, el registro de intentos, racha y estadísticas; la imagen lleva el registro como pastillas ● ◐ ○ (nunca cifras) y el sello «Caja abierta» o «Caja bloqueada», y se comparte con «Can you crack it? URL» / «¿Puedes abrirla? URL»."
7. **Texto compartido**: añadir "«identifAI-it The Safe #N» / «identifAI-it La caja fuerte #N» con el modo y una fila de 🟢🟡⚪ por intento (nunca cifras)".
8. **Archivo de casos**: "…las 5 afirmaciones con su verdad y detalles **y el código de la caja fuerte**."
9. **Accesible, teclado**: añadir "La caja fuerte: cifras, Retroceso, Enter y N (notas)".
10. **Estructura**: `js/` añade `caja.js`; `data/caja/AAAA-MM.json` ("los códigos de La caja fuerte, generados al azar con crypto por herramientas/caja.mjs (`npm run caja`) para todos los días, ofuscados con longitud fija; el juego solo carga el del mes del caso abierto"); `herramientas/` añade `caja.mjs`.
11. **Anti-trampas**, punto nuevo: "El código de La caja fuerte nunca se deriva de la fecha ni de nada público: se genera con crypto y se guarda ofuscado con longitud fija. El de hoy y el de días futuros no aparece en claro en el DOM, data/, el archivo ni el sitemap; el juego solo lo descifra para calcular las pistas, sin guardarlo, y lo revela al terminar la partida (solo las cifras del modo jugado). `npm run validar` lo comprueba. Ninguna herramienta imprime códigos."

**`.claude/agents/`** (antes de delegar la tarea de cada agente):
- `cronista.md`: grupo `caja`, claves de 15.9 con sus valores exactos; "tres retos y uno próximamente".
- `agente-de-campo.md`: `js/caja.js`; el código solo dentro de `aplicarIntento`; almacenes nuevos sin tocar `identifaiit.v3`.
- `perito-visual.md`: R8 (3.4), R23, símbolo único de la caja, animaciones y movimiento reducido.
- `archivero.md`: `npm run caja` tras cada lote; nunca regenerar códigos existentes; nunca imprimir códigos.
- `asuntos-internos.md`: criterios 438, 447, 453, 454 y 461.

## 15.15 Riesgos nuevos

- **R63. Código descifrable desde la consola**: freno casual (D-22); quien lo haga solo se estropea su partida. Aceptado.
- **R64. Captura del resultado**: quien termina en Fácil o Normal puede publicar las 4 primeras cifras de hoy; el Extremo conserva la quinta. Aceptado [DP-137].
- **R65. Partida en curso a medianoche**: si se recarga tras la medianoche, la partida de ayer se cierra como bloqueada. Aceptado (como las abandonadas de los otros retos).
- **R66. Animación 3D en WebKit**: la puerta gira sobre un `div`, no dentro del SVG; si fallara, se cambia por un giro 2D (`scaleX`) sin tocar la lógica.
- **R67. Alto en 360x640 con 10 filas**: filas de 24 px como mínimo; si no cupiera con letra ampliada, se desplaza solo `#caja-registro` por dentro (reserva de R13).
- **R68. Coincidencias numéricas**: un número cualquiera de una página puede coincidir con un código; por eso `validar` solo comprueba la fuga de forma estructural (15.10.2) y la búsqueda de texto es un aviso.

## 15.16 Decisiones

D-263 a D-280 y DP-132 a DP-145 en `docs/DECISIONES.md` (2026-12-11).
