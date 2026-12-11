# identifAI-it: especificación técnica, versión 3.4 (corrección 3.4b) · 15. La caja fuerte y portada con cuatro retos

Parte de la especificación **3.4** (índice en `docs/ESPECIFICACION.md`) [D-263]. Recoge el encargo del usuario del 2026-12-11 (rama `feature/caja-fuerte`):

1. **Tercer reto diario, La caja fuerte / The Safe** (id interno `caja`): descifrar un código numérico con pistas estilo Mastermind, con tres modos, racha y estadísticas propias, casos anteriores y archivo público [D-264 a D-275].
2. **Portada con cuatro tarjetas** en cuadrícula 2x2: Images, Fact or Fake, La caja fuerte y Mensaje interceptado / Intercepted message (este, desactivado con el sello "PRÓXIMAMENTE" / "COMING SOON") [D-276].
3. **Páginas, SEO y validación** con el reto nuevo en los dos idiomas [D-277, D-278].

**Sube versión (3.3 → 3.4)** [D-263]: cambian las reglas del juego que fija `CLAUDE.md` (número de retos, portada, compartir, anti-trampas). Requisito previo **P13** (15.14): el coordinador aplica en `CLAUDE.md` el texto de 15.14 antes de delegar las tareas 167 a 175.

**[3.4b] Corrección antes de publicar (2026-12-11, sin subir versión)** [D-289]: la 3.4 está implementada en la rama pero no publicada, y el usuario cambia reglas de la caja antes de publicar. Como nada de la caja ha llegado a `main`, se corrige la 3.4 en su sitio. Todo lo cambiado lleva la marca **[3.4b]**. Resumen:
- **Cifras distintas** en el código y en los intentos; en el teclado, una cifra ya usada en el intento actual queda desactivada y el teclado físico la ignora [D-290, D-296].
- **Modos**: Fácil 4 cifras y **12** intentos; Normal 4 y 8; Extremo 5 y 6 con un **código propio**, generado aparte y sin relación con el de 4 cifras [D-291].
- **`data/caja` v2**: dos bloques por día (código de 4 y código de 5), cada uno con su semilla y longitud fija; se regeneran todos los códigos [D-292, D-293].
- **Repetir un código ya probado no gasta intento**: aviso "Ya has probado este código" / "You've already tried this code" [D-297].
- **Cierre a medianoche**: frase propia "Se acabó el turno" / "Shift's over" [D-298].
- **Textos**: "SAFE CRACKED"; nuevo ejemplo 1234 / 1352; propuestas en inglés de DP-134 aceptadas [D-299].
- Requisito previo **P14** (15.14): el coordinador aplica en `CLAUDE.md` los cambios 3.4b de 15.14 y añade D-289 en adelante a `docs/DECISIONES.md` antes de delegar las tareas 179 a 187.

**Manda sobre** (donde difieran): 0 (glosario: "Reto", "Modo", "Caso del día"), 0.2 (carpetas: `data/caja/`, `js/caja.js`, `herramientas/caja.mjs`), 1.1 a 1.4 (pantalla `caja`, eventos nuevos), 2.2 y 2.3 (portada, instrucciones, resultado, ya jugado, pantalla nueva), 2.6 (R8 → R8 3.4; R19 con el reto nuevo; regla nueva R23), 3 (módulos), 6 y 12.7 (almacenes nuevos), 7, 12.8 y 14.3 (compartir), 10.8 (archivo de casos), 12.2.2 (qué se carga), 12.3 (lista), 12.5.2 (filas de la lista), 14.1 (tarjetas de la portada). Lo que no se cita sigue igual. La sección 11 (qué día es hoy) y la 12 (casos anteriores) siguen mandando en todo lo demás.

**Sin cambios**: reglas, datos, almacenes y ofuscación de Images y Fact or Fake; `identifaiit.v3`, `identifaiit.archivo.v1` e `identifaiit.idioma` (ni forma ni versión); `data/calendario.json` v5 y `data/facts/` v2; hora de Madrid; anuncios; CSP.

---

## 15.1 Reglas de La caja fuerte [D-264]

Literales del usuario (no se cambian):
- Reto diario, igual para todos, cambio a las 00:00 de Madrid. **Un intento al día** (se elige modo antes de empezar, como en Imágenes).
- **[3.4b]** Código numérico con cifras 0-9, **todas distintas**; puede empezar por 0. Los **intentos** del jugador también tienen todas las cifras distintas: en el teclado de pantalla, una cifra ya usada en el intento actual queda desactivada; el teclado físico la ignora [D-290, D-296].
- **[3.4b] Modos**: Fácil = 4 cifras y **12** intentos; Normal = 4 cifras y 8 intentos; Extremo = 5 cifras y 6 intentos. Cada día hay **dos códigos**: uno de 4 cifras, común a Fácil y Normal, y otro de 5 cifras, **propio de Extremo**, generado aparte con `crypto` y sin ninguna relación con el de 4 (no es una ampliación ni comparte prefijo salvo por azar) [D-291].
- **Pistas** de cada intento: ● en su sitio = coincidencias exactas; ◐ en otro sitio = cifras del intento que están en el código − ●; ○ no está = longitud − ● − ◐. Las tres suman siempre la longitud. **[3.4b]** La regla no cambia; con cifras distintas, "Σ min(apariciones en intento, apariciones en código)" es simplemente el número de cifras del intento que están en el código. Ejemplo de las instrucciones **[3.4b]**: código 1234, intento 1352 → ●1 ◐2 ○1 [D-295].
- **[3.4b] Código repetido**: probar un código que ya se probó en esta partida **no gasta intento** ni se registra; avisa "Ya has probado este código" / "You've already tried this code" [D-297].
- **Salir de la pestaña está permitido** (sin regla de ausencia ni temporizador).
- Los códigos **no se derivan de la fecha ni de nada público**: el archivero los genera al azar (`crypto`) para todo el calendario existente y para cada lote nuevo, y se guardan ofuscados con longitud fija en `data/caja/AAAA-MM.json`. Los códigos de hoy y de días futuros no se ven en el DOM, `data/`, el archivo ni el sitemap antes de terminar la partida. Al terminar (ganar o perder) se revela **el código del modo jugado** [3.4b].
- Racha y estadísticas propias, sin tocar las de los otros retos. Integrado en "Elegir casos anteriores" (cajas de días pasados, sin racha) y en el archivo público (**[3.4b] los dos códigos** de cada día terminado).

Reglas derivadas:
- **Ids de modo**: `facil`, `normal`, `extremo` (`CAJA_MODOS`, 15.5.1). Son independientes de los de Images (`investigador`, `normal`, `perro`): `estado.modoCaja` y `estado.modo` no se mezclan.
- **Cuándo se gasta el intento**: al pulsar "Open the case" en las instrucciones (`EMPEZAR`), como en Fact or Fake. Desde ese momento el modo queda fijado.
- **Partida en curso** [D-269, DP-132 cerrada]: se guarda tras cada intento y **se reanuda** (con sus intentos y notas) al volver a la portada, recargar o abrir otra pestaña el mismo día. No se cierra como abandonada. Una partida en curso de una **fecha ya pasada** en el almacén del día se cierra al cargar como `bloqueada` con **`cierre: 'medianoche'`** (cuenta como jugada, 15.6.3) y su frase es **"Se acabó el turno" / "Shift's over"** [3.4b, D-298]; "Ha saltado la alarma" / "The alarm went off" queda solo para agotar los intentos.
- **[3.4b] Intentos**: solo se puede probar con todas las cifras puestas (4 o 5), todas distintas (el teclado no deja repetir). Un intento igual a uno ya probado no gasta intento (regla de arriba) [D-297; sustituye a DP-139].
- **[3.4b] Qué se revela al terminar** [D-294]: el código **completo del modo jugado**: el de 4 cifras en Fácil y Normal, el de 5 en Extremo. Nunca el otro. El archivo público muestra los dos códigos de los días terminados. (DP-137 queda sin objeto: ya no hay revelación parcial.)
- **Casos anteriores** (12.1): misma regla `1 ≤ n < nHoy`, una vez por caso, sin racha, almacén aparte (15.6.2). Hay caja para **todos los días desde el Caso #1** (los códigos de días pasados también se generan).
- **Tema**: la caja no usa el tema del día. La portada y la lista lo siguen mostrando (es del día, D-231); la caja no lo pinta en su partida, su resultado ni su PNG [DP-135 cerrada].

---

## 15.2 Datos: `data/caja/AAAA-MM.json` (**versión 2**) [D-265, D-292] [3.4b]

### 15.2.1 Formato

Un archivo por mes, con el mismo reparto que `data/facts/` (4.7.1: `mesDeNumero(lanzamiento, n)`, consecutivos, sin huecos). Hoy: `2026-11.json` (días 1–30) y `2026-12.json` (días 31 en adelante).

```json
{
  "version": 2,
  "mes": "2026-12",
  "dias": [
    { "n": 31, "clave": "q7Zr0xKc", "bloque4": "(88 caracteres base64)", "bloque5": "(88 caracteres base64)" },
    { "n": 32, "clave": "Lw2+9aPf", "bloque4": "(88 caracteres base64)", "bloque5": "(88 caracteres base64)" }
  ]
}
```

Reglas (`validarCaja(obj, mes)`, 15.5.1):
- Campos exactos: objeto `{version, mes, dias}`; cada día `{n, clave, bloque4, bloque5}`. Ningún otro campo (**ni tema, ni fecha, ni código en claro**).
- **[3.4b]** `version` = **2** (la versión 1, con un solo `bloque`, ya no es válida: ni el juego ni `validar` la aceptan). `mes` = nombre del archivo (`MES_PATRON`); `dias` con al menos un día, ordenado y consecutivo.
- `n`: número global (común a los tres retos).
- `clave`: 8 caracteres base64 (`/^[A-Za-z0-9+/]{8}$/`), 6 bytes de `crypto.randomBytes`. Solo es semilla; no codifica nada. Una por día, compartida por los dos bloques (las semillas se distinguen por el sufijo, 15.2.2).
- **[3.4b]** `bloque4`: el código de 4 cifras (Fácil y Normal) ofuscado; `bloque5`: el código de 5 cifras (Extremo) ofuscado. Los dos miden **siempre 88 caracteres** (`/^[A-Za-z0-9+/]{86}==$/`): por la longitud no se distingue cuál lleva 4 y cuál 5 bytes de contenido.
- **Conjunto**: los `n` de todos los archivos de `data/caja/` son **exactamente** la unión de los `n` de `data/calendario.json` y de `data/facts/` (cada día con imágenes o afirmaciones tiene caja; ninguna caja sin día).

### 15.2.2 Ofuscación (bloques genéricos de 4.8) [3.4b]

| Uso | Semilla | Bloque | Contenido | Salida |
|---|---|---|---|---|
| Código de Fácil y Normal | `` `${clave}|${n}|caja4` `` | **64 bytes** (`CAJA_BLOQUE`) | 4 bytes ASCII `'0'`–`'9'` | 88 caracteres |
| Código de Extremo | `` `${clave}|${n}|caja5` `` | **64 bytes** | 5 bytes ASCII | 88 caracteres |

- Relleno aleatorio hasta 64 (en la herramienta, con `crypto`). Todos los bloques miden lo mismo [DP-141 cerrada: 64 bytes y no 512, porque el contenido es fijo]. La longitud del contenido va dentro del bloque cifrado (cabecera de 2 bytes de `ofuscarBloque`), no a la vista.
- Semillas distintas: descifrar `bloque4` no da ninguna información sobre `bloque5` ni al revés, y un bloque descifrado con la semilla del otro da basura (`null`).
- `ofuscarCodigo(codigo, clave, n, aleatorio)` (la longitud sale de `codigo.length`) y `desofuscarCodigo(bloque, clave, n, longitud)` (15.5.1). Al descifrar, `null` si el contenido no son exactamente `longitud` cifras **todas distintas**.
- Nivel de protección: **freno casual** (D-22), igual que fichas y afirmaciones: el algoritmo y la clave son públicos; lo que se garantiza es que los códigos no están en claro en nada publicado ni en el DOM, y que no se pueden deducir de la fecha.
- **Vectores de regresión** [3.4b, D-303; sustituyen al de D-281]: el agente-de-campo calcula `ofuscarCodigo('3184', 'AAAAAAAA', 1, () => 0)` y `ofuscarCodigo('52907', 'AAAAAAAA', 1, () => 0)`, los fija en `tests/caja.test.mjs` y los copia en `docs/DECISIONES.md` como ajuste menor (completando D-303).

### 15.2.3 Carga en el juego (cambia 12.2.2)

| Situación | Peticiones (`{cache: 'no-cache'}`) |
|---|---|
| Hoy | `data/calendario.json`, `data/facts/{mes}.json` y `data/caja/{mes}.json`, en paralelo (`mes = mesDeFecha(hoy())`). |
| Caso anterior `n` | Primero el calendario; después `data/facts/{mes}.json` y `data/caja/{mes}.json` en paralelo (`mes = mesDeNumero(lanzamiento, n)`). |
| Abrir la lista | Ninguna. |

- `cargarCaja(mes)`: 2xx + `validarCaja(obj, mes)` → ese mes; **404** → `cajaVacia(mes)` (sin caja ese mes, no es error); cualquier otro fallo (incluido un archivo de versión 1) → `ERROR_CALENDARIO`.
- Del archivo del mes solo se usa el día `nHoy` (o el `nPedido`, siempre `< nHoy`): `cajaDeNumero(datos, lanzamiento, n)` → `{n, fecha, clave, bloque4, bloque5}`. Los bloques de los demás días se quedan en la respuesta descargada y **nunca se descifran**.
- **[3.4b]** Del día del caso solo se descifra, y solo dentro de `aplicarIntento`, **el bloque del modo de la partida** (`bloqueDeModo`, 15.5.1): `bloque4` en Fácil y Normal, `bloque5` en Extremo. El otro nunca se descifra en el juego.

### 15.2.4 Generación: `herramientas/caja.mjs` (archivero) [D-266, D-293]

`npm run caja` (script en `package.json`: `node herramientas/caja.mjs`). Ya está en el comando `/nuevo-lote` (coordinador).

| Exportación | Descripción |
|---|---|
| **[3.4b]** `generarCodigo(longitud, azar = (max) => randomInt(0, max))` | `longitud` 4 o 5 (si no, `TypeError`). Fisher-Yates parcial sobre `'0123456789'`: para `i` de 0 a `longitud − 1`, `j = i + azar(10 − i)`, intercambia las posiciones `i` y `j`; devuelve las `longitud` primeras. Cifras siempre distintas; puede empezar por 0. Por defecto `crypto.randomInt`. |
| `generarClave(bytes = randomBytes)` | `bytes(6).toString('base64')` (8 caracteres). |
| `diasConCaso({calendario, mesesFacts})` | `n` ordenados de la unión calendario ∪ facts. |
| **[3.4b]** `completarCajas({calendario, mesesFacts, mesesCaja, azar, bytes, relleno, regenerar = false})` | Pura salvo el azar inyectado. Devuelve `{meses, nuevos, regenerados}`: los archivos mensuales v2 con **todos** los días de `diasConCaso`. Por cada día nuevo: una clave, `generarCodigo(4)` y, **en una llamada aparte**, `generarCodigo(5)` (nunca uno a partir del otro), y sus dos bloques. Conserva byte a byte los días que ya existían en archivos v2 (**nunca regenera un código v2 existente**). Lanza si un día existente no está en `diasConCaso`, si un archivo existente no es válido o si hay un archivo de **versión 1** y `regenerar` es falso (mensaje: "data/caja/AAAA-MM.json es de la versión 1: ejecuta npm run caja -- --regenerar (solo antes de publicar la caja)"). Con `regenerar: true`: solo se admite si **todos** los archivos existentes son de la versión 1 (si hay alguno v2, lanza: "Hay códigos v2: no se regeneran (D-266)"); genera todos los días de nuevo y los cuenta en `regenerados`. |
| `escribirCajas(meses, raiz)` | `JSON.stringify(obj, null, 2) + '\n'`, un archivo por mes en `data/caja/`. |
| `ejecutar(argv)` | CLI. `--simular`: no escribe. **[3.4b]** `--regenerar`: la migración única de v1 a v2 (arriba). Mensajes: "Cajas: N días nuevos (a–b); M ya existían." o "Cajas: regenerados N días (a–b) en la versión 2." **Nunca imprime códigos ni bloques** (la consola de la Action es pública). |

- Los códigos **no dependen** de la fecha, del `n`, del tema ni de nada del repositorio: solo de `crypto`. Ejecutar dos veces sobre un repositorio sin cajas da códigos distintos. **[3.4b]** El código de 5 no depende del de 4 (dos sorteos independientes).
- Flujo de cada lote: `npm run importar` y/o `npm run afirmaciones` → **`npm run caja`** → `npm run validar` (que falla si falta alguna caja, 15.10) → `npm run paginas`. Los dos importadores terminan con el recordatorio "Ejecuta npm run caja." si hay días sin caja.
- **[3.4b] Regeneración única** (tarea 180): `npm run caja -- --regenerar` sustituye `data/caja/2026-11.json` y `2026-12.json` (v1) por v2 con códigos nuevos para todos los días de `diasConCaso`. Se permite porque ningún código de la caja se ha publicado (la caja no está en `main`). Después de publicar, nunca más (D-266).

---

## 15.3 Pistas [D-268, D-295]

```
pistas(codigo, intento):
  L = codigo.length (4 o 5); intento.length === L; ambos /^\d+$/   (si no → TypeError)
  exactas     = nº de posiciones i con codigo[i] === intento[i]
  comunes     = Σ_{d=0..9} min(cuenta(d, intento), cuenta(d, codigo))
  desplazadas = comunes − exactas
  ausentes    = L − exactas − desplazadas
  → { exactas, desplazadas, ausentes }
```

**[3.4b]** La función **no cambia** (sigue aceptando cifras repetidas, para que sea general y sus tests de la 3.4 sigan valiendo). La regla "cifras distintas" la imponen la generación (15.2.4), `desofuscarCodigo`, `transicionCaja` y los almacenes, no `pistas`. Con cifras distintas, `comunes` = número de cifras del intento que están en el código.

Vectores (en `tests/caja.test.mjs`). **[3.4b]** Se añaden los de cifras distintas (primer bloque); los de cifras repetidas de la 3.4 se conservan como prueba de la fórmula:

| Código | Intento | ● | ◐ | ○ |
|---|---|---|---|---|
| **1234** | **1352** | **1** | **2** | **1** |
| 1234 | 1234 | 4 | 0 | 0 |
| 0123 | 3210 | 0 | 4 | 0 |
| 1234 | 5678 | 0 | 0 | 4 |
| 0987 | 0789 | 2 | 2 | 0 |
| 4073 | 3047 | 1 | 3 | 0 |
| 12345 | 54321 | 1 | 4 | 0 |
| 31842 | 31824 | 3 | 2 | 0 |
| 90817 | 19807 | 2 | 3 | 0 |
| 01234 | 56789 | 0 | 0 | 5 |
| *(3.4)* 1234 | 1122 | 1 | 1 | 2 |
| *(3.4)* 0012 | 1200 | 0 | 4 | 0 |
| *(3.4)* 1111 | 1234 | 1 | 0 | 3 |
| *(3.4)* 1234 | 1111 | 1 | 0 | 3 |
| *(3.4)* 1123 | 3211 | 0 | 4 | 0 |
| *(3.4)* 0000 | 9999 | 0 | 0 | 4 |
| *(3.4)* 10002 | 20001 | 3 | 2 | 0 |

Propiedades (prueba sobre 2 000 pares aleatorios de 4 y 5 cifras **[3.4b] todas distintas**): las tres suman `L`; `pistas(c, c)` = `{L, 0, 0}`; `pistas(a, b)` y `pistas(b, a)` dan las mismas `exactas` y `desplazadas` (simetría); **[3.4b]** `exactas + desplazadas` = tamaño de la intersección de los conjuntos de cifras.

---

## 15.4 Pantallas, estados y eventos (cambian 1.1 a 1.4) [D-269]

### 15.4.1 Pantallas

| Pantalla | Cambio |
|---|---|
| `portada` | Cuatro tarjetas 2x2 (15.7.1). |
| `instrucciones` | Con `reto === 'caja'`: briefing de la caja, regla de cifras distintas, ejemplo de pistas y los tres modos de la caja (15.7.2). |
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
    caja: { caso: {n, fecha, tema, clave, bloque4, bloque5} | null, jugado: false, enCurso: null }   // [3.4b] dos bloques
    // enCurso: {modo, intentos, pistas, notas} de la partida en_curso guardada, o null
  },
  bloque: null,                    // [3.4b] SOLO el bloque del modo de la partida (bloqueDeModo), puesto en EMPEZAR
                                   // o al reanudar; null en cualquier otra situación y en los otros retos
  caja: null | {                   // solo en las pantallas 'caja', 'resultado' y 'ya-jugado' de la caja
    modo: 'normal', longitud: 4, max: 8,
    intentos: ['1352', '3401'],    // lo que probó el jugador [3.4b] cifras distintas, sin repetidos
    pistas: [[0, 2, 2], [1, 2, 1]],// [exactas, desplazadas, ausentes] por intento
    entrada: '47',                 // cifras tecleadas del intento actual (0..longitud) [3.4b] distintas entre sí
    notas: '0000000000',           // 10 caracteres, índice = cifra: '0' normal, '1' tachada, '2' marcada
    notasActivas: false,
    aviso: null,                   // [3.4b] null | 'repetido' (no se guarda)
    animacion: null,               // null | 'fallo' | 'abierta' | 'bloqueada'
    final: null,                   // null | 'abierta' | 'bloqueada'
    cierre: null,                  // [3.4b] null | 'medianoche' (solo con final 'bloqueada' por cerrarCajaPasada)
    codigo: null                   // SOLO con final !== null: el código del modo (4 o 5 cifras); null con cierre 'medianoche'
  }
}
```

- **El código en claro no está nunca en el estado** mientras `final === null`. Lo descifra `aplicarIntento` (15.5.1) dentro de `CAJA_PROBAR`, calcula las pistas y lo descarta (variable local). Solo al terminar se guarda en `caja.codigo`.
- **[3.4b]** `copiarCaso` (juego.js) con `reto === 'caja'`: `{n, tema, pruebas: null, textos: null, clave, fichas: null, bloque: null}`. El bloque lo pone la transición que fija el modo: `EMPEZAR` (partida nueva o reanudación de D-283) y `ABRIR_RETO` con `enCurso`, con `bloque = bloqueDeModo(retos.caja.caso, modo)`. `VOLVER_PORTADA` lo vuelve a `null`. Así el estado nunca lleva a la vez los dos bloques fuera de `retos.caja.caso`, y `aplicarIntento` solo recibe uno.

### 15.4.3 Eventos y transiciones (filas nuevas o cambiadas de 1.3)

| Estado actual | Evento | Condición | Siguiente / efecto |
|---|---|---|---|
| `iniciando` | `CARGADO {retos, reto, archivo}` | los tres `caso` son `null` | `sin-casos`. |
| `iniciando` | `CARGADO` | si no | `portada`; si el reto pedido no tiene caso, el primero con caso en el orden `imagenes`, `afirmaciones`, `caja`. |
| `portada` | `ABRIR_RETO {reto: 'caja'}` | `retos.caja.jugado` | `ya-jugado` (caja). |
| `portada` | `ABRIR_RETO {reto: 'caja'}` | `retos.caja.enCurso` | **`caja`**, `caja` = `reanudarCaja(enCurso)` (sin animación, `entrada: ''`, `notasActivas: false`, `aviso: null`), `bloque = bloqueDeModo(caso, enCurso.modo)` [3.4b], `fecha = retos.caja.caso.fecha`. main.js toma la partida para su sesión (15.6.3). No pasa por instrucciones. |
| `portada` | `ABRIR_RETO {reto: 'caja'}` | si no | `instrucciones` (no gasta el intento). |
| `portada` | `ABRIR_RETO {reto: 'mensaje'}` | siempre | el mismo objeto (`retoValido('mensaje')` es falso; la tarjeta está `disabled`). |
| `instrucciones` | `ELEGIR_MODO {modo}` | `reto === 'caja'` y `modoCajaValido(modo)` | `modoCaja`. main.js guarda `ajustes.modo` en `identifaiit.caja.v1`. |
| `instrucciones` | `EMPEZAR {fecha}` | `reto === 'caja'`, con caso y no jugado | `caja`, `caja = partidaCajaNueva(modoCaja)`, `bloque = bloqueDeModo(caso, modoCaja)` [3.4b], `fecha`. **Gasta el intento**: main.js guarda la partida `en_curso` (0 intentos) antes de pintar. (Con `enCurso`, D-283: reanuda, con el bloque de su modo.) |
| `caja` | `CAJA_CIFRA {cifra}` | `cifra` es `'0'`..`'9'`, sin animación ni final | con `notasActivas`: `notas[cifra] = cicloNota(notas[cifra])` ('0'→'1'→'2'→'0'), **también si la cifra está en `entrada`** [3.4b]; si no: **[3.4b] si `entrada` ya contiene `cifra`, el mismo objeto** (tecla desactivada); si no, añade la cifra a `entrada` si `entrada.length < longitud`. En los dos casos con cambio, `aviso: null`. |
| `caja` | `CAJA_BORRAR` | sin animación ni final | quita la última cifra de `entrada` (nada si está vacía); `aviso: null` [3.4b]. |
| `caja` | `CAJA_NOTAS` | sin animación ni final | alterna `notasActivas`; `aviso: null` [3.4b]. |
| `caja` | `CAJA_PROBAR` | sin animación ni final, `entrada.length === longitud` y **[3.4b] `intentos` incluye `entrada`** | **[3.4b]** si `aviso === 'repetido'`, el mismo objeto; si no, `{…caja, aviso: 'repetido'}`. **No** llama a `aplicarIntento` (no descifra nada), no cambia `intentos`, `pistas` ni `entrada`, no hay animación y main.js **no guarda** nada. |
| `caja` | `CAJA_PROBAR` | sin animación ni final, `entrada.length === longitud`, cifras de `entrada` distintas y `entrada` no probada | `aplicarIntento`: añade `entrada` a `intentos` y sus pistas a `pistas`, `entrada: ''`, `aviso: null`; si `exactas === longitud` → `final: 'abierta'`, `animacion: 'abierta'`, `codigo`; si no y `intentos.length === max` → `final: 'bloqueada'`, `animacion: 'bloqueada'`, `codigo`; si no → `animacion: 'fallo'`. Si el bloque no se descifra → `error` (`'calendario'`). main.js guarda antes de pintar (15.6.3). |
| `caja` | `FIN_ANIMACION` | `animacion !== null` | `animacion: null`. |
| `caja` | `SIGUIENTE` | `final !== null` y `animacion === null` | `resultado`, `retos.caja.jugado = true`, `retos.caja.enCurso = null`. |
| `caja` | `VOLVER_PORTADA` | `final === null` | `portada`; `retos.caja.enCurso` = `{modo, intentos, pistas, notas}` actuales; `caja: null`; `bloque: null` [3.4b]. La partida sigue `en_curso` (se reanuda). |
| `caja` | `OTRA_PESTANA {reto: 'caja'}` | | `ya-jugado` (caja) con `avisos.otra_pestana` si la partida sigue en curso en otra pestaña, o con el resultado si la otra pestaña la terminó (15.6.3, D-283). |
| `caja` | `MEDIANOCHE` | | el mismo objeto (como `caso`): la partida sigue con los datos cargados y su fecha (riesgo aceptado D-288). |
| `resultado`, `ya-jugado` (caja) | `VOLVER_PORTADA` | | `portada`, `caja: null`, `bloque: null`. |
| `caja` | cualquier otro evento (`VOTO`, `PINTADA`, `AGOTADO`, `VOLVIO`, `CAMBIAR_IDIOMA`, `ELEGIR_CASO`…) | | el mismo objeto. |

- En `caja` no se puede cambiar de idioma (no hay selector, como en `caso`).
- Todos los eventos `CAJA_*` y `FIN_ANIMACION` en otra pantalla, o con otro reto: el mismo objeto.
- **[3.4b]** Defensa: `aplicarIntento` también devuelve el mismo objeto si `entrada` tiene cifras repetidas o ya está en `intentos` (no se puede llegar ahí desde la interfaz).

### 15.4.4 Diagrama (añadido a 1.4)

```
portada ──ABRIR_RETO caja──► instrucciones ──EMPEZAR (gasta el intento)──► caja
portada ──ABRIR_RETO caja, en curso──────────────────────────────────────► caja (reanudada)
caja ──CAJA_CIFRA / CAJA_BORRAR / CAJA_NOTAS──► caja
caja ──CAJA_PROBAR (código ya probado)──► caja[aviso 'repetido']        [3.4b] sin gastar intento
caja ──CAJA_PROBAR──► caja[animacion] ──FIN_ANIMACION (o tocar para saltar)──► caja
caja[final] ──SIGUIENTE ("See result")──► resultado ──VOLVER_PORTADA──► portada
caja ──VOLVER_PORTADA (sin final)──► portada (partida en curso)
```

---

## 15.5 Módulos JS

### 15.5.1 `js/caja.js` (agente-de-campo)

Importa solo de `diario.js` (`ofuscarBloque`, `desofuscarBloque`, `MES_PATRON`, `mesDeNumero`, `fechaDelDia`, `desdeRaiz`, `FECHA_BASE_PRUEBA`). Todas las funciones son puras (sin DOM, `location`, `Date.now()`, `Math.random` por defecto) salvo `cargarCaja`.

| Exportación | Parámetros → retorno | Descripción |
|---|---|---|
| `CAJA_MODOS` | | **[3.4b]** `Object.freeze({facil: {longitud: 4, intentos: 12}, normal: {longitud: 4, intentos: 8}, extremo: {longitud: 5, intentos: 6}})`, congelado en profundidad. |
| `MODO_CAJA_POR_DEFECTO` | | `'normal'`. |
| `CAJA_BLOQUE`, `CAJA_CARPETA`, **[3.4b]** `VERSION_DATOS_CAJA` | | `64`, `'data/caja/'`, `2`. **[3.4b] Retirada**: `CODIGO_LARGO`. |
| `ANIMACION_MS` | | `Object.freeze({fallo: 1200, abierta: 2000, bloqueada: 2000})`. |
| `modoCajaValido(modo)` | → `boolean` | |
| **[3.4b]** `cifrasDistintas(cadena, longitud)` | → `boolean` | `true` si `cadena` son exactamente `longitud` cifras sin repetir. La usan `desofuscarCodigo`, `reanudarCaja`, `aplicarIntento` y `almacen.js`. |
| `pistas(codigo, intento)` | → `{exactas, desplazadas, ausentes}` | 15.3 (sin cambios). `TypeError` si no son cadenas de cifras de igual longitud 4 o 5. |
| **[3.4b]** `bloqueDeModo(caso, modo)` | `({bloque4, bloque5}, 'normal')` → `bloque4` | `bloque4` en `facil` y `normal`, `bloque5` en `extremo`; `null` si el modo o el caso no son válidos. **Sustituye a `codigoDeModo`, retirada.** |
| **[3.4b]** `ofuscarCodigo(codigo, clave, n, aleatorio)` | → `string` (88) | Semilla `${clave}|${n}|caja${codigo.length}`. `TypeError` si `codigo` no es de 4 o 5 cifras distintas. |
| **[3.4b]** `desofuscarCodigo(bloque, clave, n, longitud)` | → `string \| null` | Semilla `…|caja${longitud}`. Nunca lanza. `null` si `longitud` no es 4 ni 5 o si el contenido no cumple `cifrasDistintas(…, longitud)`. |
| `rutaCaja(mes)`, `cajaVacia(mes)` | | `data/caja/{mes}.json`; **[3.4b]** `{version: 2, mes, dias: []}`. |
| `validarCaja(obj, mes)` | → `boolean` | 15.2.1 **v2** (un archivo). Rechaza la v1. |
| `cajaDeNumero(datos, lanzamiento, n)` | → `{n, fecha, clave, bloque4, bloque5} \| null` | Como `afirmacionesDeNumero`. `tema` lo añade main.js desde el calendario o el mes de facts (`null` si ninguno lo tiene). |
| `cargarCaja(mes, pedir = fetch, raiz = null)` | efecto → `Promise<obj>` | 15.2.3. |
| `partidaCajaNueva(modo)` | → objeto `caja` de 15.4.2 vacío | `notas: '0000000000'`, **[3.4b]** `aviso: null`, `cierre: null`. |
| `reanudarCaja({modo, intentos, pistas, notas})` | → objeto `caja` | Valida la forma (**[3.4b]** cada intento con `cifrasDistintas`, sin intentos repetidos, `intentos.length < max`); si no es válida, `partidaCajaNueva(modo)`. |
| `cicloNota(c)` | `'0'→'1'→'2'→'0'` | |
| `aplicarIntento(caja, {clave, bloque, n})` | → `caja \| null` | **[3.4b]** `bloque` es **el del modo** (`estado.bloque`). Descifra con `desofuscarCodigo(bloque, clave, n, caja.longitud)`, calcula pistas, decide `final` y `animacion`; `codigo` solo si hay final. `null` si el bloque no se descifra. El código no sale de la función salvo con `final`. Mismo objeto si `entrada` no cumple `cifrasDistintas` o ya está en `intentos`. |
| `transicionCaja(caja, evento, {clave, bloque, n})` | → `caja \| null` | Eventos `CAJA_*` y `FIN_ANIMACION` de 15.4.3 sobre el subobjeto (**[3.4b]** cifra repetida, código repetido y `aviso`). `transicion` (juego.js) la llama con `reto === 'caja'` y `pantalla === 'caja'`, pasando `estado.bloque`. |
| **[3.4b]** `teclasUsadas(caja)` | → `string` (10 caracteres `'0'`/`'1'`) | Índice = cifra; `'1'` si la tecla debe estar desactivada: la cifra está en `entrada`, `notasActivas` es falso y la partida está en juego. Pura; la usa main.js para pintar `aria-disabled`. |
| `intentoVisible(caja)` | → `number` | En juego, `min(intentos.length + 1, max)`; con final, `intentos.length`. Lo usa el chip ("Normal · intento 4/8"). |
| **[3.4b]** `fraseCaja({final, usados, max, cierre})` | → índice 0..6 | `final === 'bloqueada'` y `cierre === 'medianoche'` → **6**; otra bloqueada → 5. Abierta, en este orden: `usados === 1` → 0; `usados === max` → 4; 2–3 → 1; 4–5 → 2; 6 o más → 3. |
| `esPlenoCaja({final, usados})` | → `boolean` | `final === 'abierta' && usados <= 2`. |
| `filaEmoji([e, d, a])` | → `string` | `'🟢'.repeat(e) + '🟡'.repeat(d) + '⚪'.repeat(a)`. |
| `estadisticasCaja(partidas)` | → `{jugadas, abiertas, porcentaje}` | Solo partidas `terminada`; `porcentaje` entero redondeado (0 sin jugadas). |

**[3.4b] Revisión de `fraseCaja` con los máximos 12, 8 y 6** [D-305]: siguen teniendo sentido sin cambios.
- Normal (8): 1 → "¿Quién te ha chivado…?", 2–3 → "Experto…", 4–5 → "Trabajo completado…", 6–7 → "Sudando…", 8 → "Por los pelos".
- Extremo (6): 1, 2–3, 4–5 igual; **6 es el último → "Por los pelos"**; "Sudando, pero abierta" no se da nunca en Extremo (es correcto: no hay margen entre el 6 y el último).
- Fácil (12): 1, 2–3, 4–5 igual; 6–11 → "Sudando, pero abierta"; 12 → "Por los pelos". El tramo 6–11 es ancho, pero con cifras distintas una partida razonable abre en 5–7 intentos y el modo Fácil está pensado para no sufrir. Posible ajuste en DP-147 (por defecto, sin cambios).
- Pleno dorado (abierta en 1 o 2): sigue siendo raro en los tres modos (en el 2.º intento hay que acertar entre 5 040 códigos de 4 cifras o 30 240 de 5 con una sola pista); se mantiene igual en los tres.

### 15.5.2 `js/juego.js`

- `RETOS = ['imagenes', 'afirmaciones', 'caja']`. `retoValido('caja')` verdadero; `'mensaje'` falso.
- `votoDeTecla`, `teclaDeVoto` y `mensajesDelReto` devuelven `null` con `'caja'` (sin lanzar: `TECLAS` no tiene caja).
- `estadoInicial({modo, modoCaja, reto, idioma})`: añade `modoCaja` (válido o `'normal'`), `retos.caja: {caso: null, jugado: false, enCurso: null}`, `bloque: null`, `caja: null`.
- `normalizarRetos` con los tres retos; `transicion` según 15.4.3 (delega en `transicionCaja` con `estado.bloque`). **[3.4b]** `copiarCaso` con caja deja `bloque: null`; `EMPEZAR` y la reanudación ponen `bloque = bloqueDeModo(retos.caja.caso, modo)`; `VOLVER_PORTADA` lo vacía.
- `estadoEnListaCaja(partidaDia, partidaArchivo)` (pura): `{situacion: 'jugado', final, usados, max}` | `{situacion: 'curso'}` | `{situacion: 'pendiente'}`, con la misma prioridad que `estadoEnLista`.
- **[3.4b]** Al pasar de una partida guardada al objeto `caja` de `resultado`/`ya-jugado`, se copia también `cierre`.

### 15.5.3 `js/almacen.js`

`RETOS` de `identifaiit.v3` **no cambia** (`['imagenes', 'afirmaciones']`): la caja nunca entra en `identifaiit.v3` (una pestaña con el JS anterior la borraría al normalizar). Exportaciones (ninguna lanza):

| Exportación | Descripción |
|---|---|
| `CLAVE_CAJA`, `CLAVE_CAJA_ARCHIVO`, `VERSION_CAJA` | `'identifaiit.caja.v1'`, `'identifaiit.caja.archivo.v1'`, `1` (**[3.4b]** sin cambio de nombre ni versión, ver 15.6.3). |
| `cajaInicial()`, `cajaArchivoInicial()` | 15.6. |
| `leerCajaConRespaldo`, `actualizarCaja`, `leerCajaArchivoConRespaldo`, `actualizarCajaArchivo` | Como `leerConRespaldo`/`actualizar` (sondeo, `sessionStorage` de respaldo, relectura antes de escribir). Partidas mal formadas se descartan una a una (**[3.4b]** forma nueva en 15.6.1). |
| `registrarInicioCaja(datos, {fecha, n, modo, sesion})` | Partida `en_curso` vacía (`cierre: null`); no hace nada si ya existe. |
| `tomarCaja(datos, fecha, sesion)` | Cambia `sesion` de una partida `en_curso` (reanudar en esta pestaña). |
| `registrarIntentoCaja(datos, fecha, {intento, pistas, final, codigo}, sesion)` | Añade el intento; con `final`, la marca `terminada` con `final`, `codigo` y `cierre: null`. Solo si es `editable` (en curso y de esa sesión). **[3.4b]** Sin cambios si `intento` no cumple `cifrasDistintas` con la longitud del modo o ya está en `intentos`. Con `final`, en el almacén del día recalcula `racha` y `mejorRacha` (`calcularRacha(partidas, fecha)`); en el del archivo, no. |
| `registrarNotasCaja(datos, fecha, notas, sesion)` | Sustituye `notas` (`/^[012]{10}$/`) si es editable. |
| `cerrarCajaPasada(datos, hoyISO)` | Toda partida `en_curso` con fecha `< hoyISO` → `terminada`, `final: 'bloqueada'`, `codigo: null`, **[3.4b] `cierre: 'medianoche'`**; `mejorRacha = max(mejorRacha, calcularRacha(partidas, fecha))`. |
| `partidaCajaDeCaso(datosDia, datosArchivo, fecha)` | `{partida, origen: 'dia' \| 'archivo'} \| null`, como `partidaDeCaso`. |
| `conAjustesCaja(datos, {modo})` | (D-283) `ajustes.modo`. |

### 15.5.4 `js/compartir.js`

- `datosTarjeta` acepta `reto: 'caja'` con `caja: {final, usados, max, pistas, cierre}` [3.4b `cierre`] y `frases` (D-285) en lugar de `resultados` (`TypeError` si falta o no es válido; `pistas` con `usados` filas que suman la longitud; `usados` de 0 a 12). Devuelve el objeto de 14.3.6 con: `pestana` = `tarjeta.pestana_caja` (`{modo}` en mayúsculas); `tema: null`; `sello: {titulo, estrellas, nota: '{usados}/{max}', color: 'verde' | 'rojo' | 'dorado'}`; `frase` = `frases[fraseCaja(…)]` en mayúsculas (**[3.4b]** índice 6 con cierre a medianoche: "SE ACABÓ EL TURNO" / "SHIFT'S OVER"); `pleno = esPlenoCaja(…)`; `polaroids: null`; **`registro`**: copia de `pistas` (solo números, nunca cifras de intentos ni del código).
- `DISENO.registro` y `dibujarTarjeta` (15.8.2; **[3.4b]** tres columnas con 11 o 12 intentos). `nombrePng({reto: 'caja', n, archivo})` → `identifaiit-caja-{n}.png` / `-archivo.png`.
- `textoCompartirCaja({plantilla, caso, modo, estado, usados, max, filas, racha, url})` (pura): reserva de solo texto (15.8.3).

### 15.5.5 `js/main.js`

1. **Carga** (15.2.3): también `cargarCaja`; `retos.caja.caso` = `cajaDeNumero` + tema (**[3.4b]** con `bloque4` y `bloque5`); `retos.caja.jugado` / `enCurso` con `partidaCajaDeCaso`. Antes de despachar `CARGADO`, `cerrarCajaPasada(datosCaja, hoy())` en el almacén del día.
2. **Render**: portada 2x2 (estados de las tarjetas, 15.7.1), instrucciones de caja (**[3.4b]** con `instrucciones.cifras_caja` delante del ejemplo, 15.7.2), pantalla `caja` (15.7.3), resultado/ya-jugado de caja (15.7.4), filas de la lista (15.7.5). `#app[data-reto]` admite `caja`; `#app[data-modo]` lleva el modo **del reto activo**.
3. **Entrada en `caja`**: botones `data-accion` (15.7.3) y teclado físico: `0`–`9` (fila y `Numpad0`–`Numpad9`) → `CAJA_CIFRA`; `Backspace` → `CAJA_BORRAR`; `Enter` → `CAJA_PROBAR` (o `SIGUIENTE` con final y sin animación; D-287); `N` → `CAJA_NOTAS` [DP-136 cerrada]. Con Ctrl, Alt o Meta, nada. Durante una animación, **cualquier tecla o toque** en `#caja-escena` o `#caja-panel` → `FIN_ANIMACION` (se consume; no teclea). **[3.4b]** Una cifra física ya usada en `entrada` (fuera del modo notas) se despacha igual y `transicionCaja` la ignora (mismo objeto: no se repinta ni se anuncia nada); main.js no necesita filtrarla. Un clic en una tecla con `aria-disabled="true"` tampoco hace nada por la misma vía.
4. **Animaciones**: tras `CAJA_PROBAR` con intento nuevo, main.js pone `data-animacion` y un temporizador de `ANIMACION_MS[tipo]` → `FIN_ANIMACION`. Con `prefers-reduced-motion: reduce`, el temporizador es de 0 ms y se pinta el fotograma final (15.7.3.4). **[3.4b]** Un `CAJA_PROBAR` repetido no tiene animación.
5. **Guardado** (15.6.3): `EMPEZAR` → `registrarInicioCaja`; `CAJA_PROBAR` con intento nuevo → `registrarIntentoCaja` **antes de pintar** la animación (**[3.4b]** con aviso `'repetido'`, nada); cambio de `notas` → `registrarNotasCaja`; reanudar → `tomarCaja`. Hoy en `identifaiit.caja.v1`; en modo archivo en `identifaiit.caja.archivo.v1`.
6. **Otras pestañas**: el oyente `storage` atiende `CLAVE_CAJA` y `CLAVE_CAJA_ARCHIVO`; si la partida del caso cargado tiene otra `sesion` o está `terminada` por otra pestaña → `OTRA_PESTANA {reto: 'caja', enCurso}` (D-283).
7. **Anuncio accesible** tras `FIN_ANIMACION` de un fallo (o de inmediato con movimiento reducido): `#caja-anuncio` = `rellenar(caja.anuncio_intento, {k, exactas, desplazadas, ausentes})`; al acabar la animación final, el final (D-284). **[3.4b]** El aviso de código repetido no va a `#caja-anuncio`: lo anuncia `#caja-aviso` (`role="status"`), para no decirlo dos veces.
8. **[3.4b] Teclas desactivadas**: en cada render de `caja`, para cada `.caja-tecla`, `aria-disabled="true"` si `teclasUsadas(caja)[cifra] === '1'` y sin el atributo si no. **No** se usa el atributo `disabled` nativo (la tecla conserva el foco y el orden de tabulación, D-287) [DP-148].
9. **[3.4b] Aviso de repetido**: `#caja-aviso` = `caja.repetido` con `data-visible="si"` cuando `caja.aviso === 'repetido'`; vacío y `data-visible="no"` en cualquier otro caso. El texto se escribe solo al pasar de `null` a `'repetido'` (si no, no se reanuncia).
10. **Compartir** (15.8) y PNG preparado al entrar en `resultado`/`ya-jugado` (14.3.2).
11. **Nada de ningún código en el DOM** hasta `final`: main.js nunca llama a `desofuscarCodigo`; solo pinta `estado.caja.codigo` cuando existe. **[3.4b]** Nunca pinta ni guarda `bloque4`/`bloque5` fuera de `retos.caja.caso`.

---

## 15.6 Almacenamiento [D-270, D-271, D-302]

### 15.6.1 `identifaiit.caja.v1` (progreso del día)

```json
{
  "version": 1,
  "ajustes": { "modo": "normal" },
  "partidas": {
    "2026-12-11": {
      "n": 41, "modo": "normal", "estado": "terminada",
      "intentos": ["1352", "3401", "3184"],
      "pistas": [[0, 2, 2], [1, 2, 1], [4, 0, 0]],
      "notas": "0120000000",
      "final": "abierta", "cierre": null, "codigo": "3184",
      "sesion": "q2w8e4r1"
    }
  },
  "racha": 3, "mejorRacha": 5
}
```

- Clave de partida: la fecha ISO (Madrid) del caso. `codigo` es `null` mientras está `en_curso` (y en las cerradas por `cerrarCajaPasada`).
- **[3.4b] Forma de una partida válida**: `modo` válido; `intentos` con la longitud del modo, cada uno con `cifrasDistintas`, sin repetidos y como mucho `max` (12, 8 o 6); `pistas` del mismo largo, cada una sumando la longitud; `notas` `/^[012]{10}$/`; `final` `null` (en curso) o `'abierta'`/`'bloqueada'`; `cierre` `null` o `'medianoche'` (solo con `final: 'bloqueada'` y `codigo: null`); `codigo` `null` o la longitud del modo con `cifrasDistintas`. Una partida `terminada` y `bloqueada` con `codigo: null` y **sin** campo `cierre` se lee como `cierre: 'medianoche'` (así se cerraban en la 3.4). Lo demás se descarta partida a partida.
- **Racha** [DP-133 cerrada]: días consecutivos con partida `terminada` (abierta o bloqueada, también la cerrada a medianoche), con `calcularRacha` de 6, igual que los otros retos. **Estadísticas**: `estadisticasCaja(partidas)` (jugadas, abiertas, %), calculadas al mostrarlas, no guardadas.
- Ni `identifaiit.v3` ni `identifaiit.archivo.v1` se tocan. `ajustes.reto` de `identifaiit.v3` puede valer `'caja'` (la JS anterior lo ignora y usa el reto por defecto).

### 15.6.2 `identifaiit.caja.archivo.v1` (casos anteriores)

`{version: 1, partidas: {fecha: partida}}`, con la misma forma de partida y **sin** `racha`, `mejorRacha` ni `ajustes`. Una caja de un caso anterior está jugada si `partidaCajaDeCaso` devuelve una partida `terminada` en cualquiera de los dos almacenes; `en_curso` se reanuda.

### 15.6.3 Reglas

- **Escritura**: siempre con `actualizar*` (relee, aplica, guarda, copia en `sessionStorage`). Cada intento se guarda **antes** de la animación: recargar en mitad de ella no pierde ni repite el intento. **[3.4b]** Un código repetido no escribe nada.
- **Sesión**: `editable` = partida `en_curso` y misma `sesion`. Al reanudar, `tomarCaja` pone la sesión de la pestaña; la otra pestaña lo ve por `storage` y pasa a `ya-jugado` con `avisos.otra_pestana`.
- **`localStorage` no disponible**: el mismo respaldo y el mismo `#aviso-almacen` que `identifaiit.v3`; previsualización (`?fecha=`): en memoria.
- **[3.4b] Sin migración** [D-302]: las claves `identifaiit.caja.v1` e `identifaiit.caja.archivo.v1` nunca se han publicado, así que **no cambian de nombre ni de versión** y no hay migración. Las partidas guardadas en navegadores de prueba de la rama con cifras repetidas, con 10 intentos de Fácil o calculadas con los códigos viejos se descartan solas si no cumplen la forma nueva; las que la cumplan por azar pueden quedar con pistas de los códigos viejos. **Antes de las pruebas de la tarea 187**, el agente-de-campo y el usuario borran `identifaiit.caja.*` en sus navegadores (en Playwright, cada prueba parte de un almacén vacío).
- **Privacidad**: las páginas de privacidad y cookies listan **seis** claves (las cuatro de 12.7 más estas dos). El código de un día solo llega al almacén del jugador cuando él termina esa partida, y solo el del modo jugado.

---

## 15.7 Contrato HTML/CSS (perito-visual; ganchos para main.js)

Ningún id, clase ni `data-*` nuevo lleva palabras prohibidas (0.1): `caja`, `cifra`, `pista`, `nota`, `exacta`, `desplazada`, `ausente`, `abierta`, `bloqueada`, `mensaje`, `manivela`, `puerta`, `lingote`, `sirena`, `guante`, **[3.4b] `aviso`, `visible`, `longitud`** no lo son. Textos con `data-texto` de `TEXTOS[idioma]`. Excepción a 0.1 (último punto): las cifras decorativas "4 7 _ _" del LCD de la ilustración de la portada y el teclado dibujado van fijas en el SVG (`aria-hidden`, iguales en los dos idiomas) [D-280, D-282].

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
- **Tarjeta 04**: `disabled` siempre (main.js no la toca) [DP-145 cerrada], opacidad reducida pero texto con contraste AA, sello "COMING SOON" / "PRÓXIMAMENTE" girado sobre la ilustración (rojo de sello). Sin `data-accion`.
- **Estados de la tarjeta de la caja** (`#reto-caja-estado`, main.js): `portada.estado_caja_abierta` / `estado_caja_bloqueada` (`{usados}/{max}`), `portada.estado_caja_en_curso` (`{k}/{max}`), sin caso `portada.estado_sin_caso` (o `_archivo`), nada si no se ha abierto.
- **R8 (3.4)**: cuadrícula **2x2 siempre** (`grid-template-columns: 1fr 1fr`), sin scroll en 360x640, 390x844, 640x360, 1280x720 y 1920x1080 (y 768x1024), en los dos idiomas, hoy y en archivo.
  - **Horizontal** (ancho ≥ 600 px): ilustración a la izquierda (190 px de ancho a partir de 1280x720; `clamp(72px, 15vw, 190px)` y nunca más alta que la tarjeta), a la derecha "CASE FILE · 0N/04", nombre, una línea de descripción (`.largo`, con elipsis si no cabe en una línea) y "Open file →".
  - **Vertical compacta** (ancho < 600 px): ilustración arriba (~96 px de alto, hasta 64 px si falta alto), "FILE 0N/04", nombre (entero, también "¿Dato o Bulo?" y "La caja fuerte"), descripción corta (máx. 2 líneas) y "Open →".
  - Cada tarjeta ≥ 44 px de alto; el estado siempre visible. Orden de compresión: ilustración (hasta 56 px), descripción (oculta solo en 640x360 si no cabe), nunca el nombre ni el estado.
  - Se mantiene la fila de `#portada-dia` (14.1.3): etiqueta a la izquierda, botón a la derecha.

### 15.7.2 Instrucciones de la caja (amplía 2.3 y R19)

- `span[data-reto-nombre="caja"]` en `p.carpeta-pestana` (`instrucciones.pestana_caja`), `#instrucciones-titulo` (`portada.reto_caja`) y `#instrucciones-frase` (`instrucciones.frase_caja`). `#instrucciones-pasos` con `instrucciones.pasos_caja` (4).
- Al final del briefing, antes de la firma: `<p id="instrucciones-ejemplo-caja" hidden>`, vacío en la plantilla y montado por main.js (D-282), visible solo con `reto === 'caja'`. **[3.4b]** Contenido: primero `instrucciones.cifras_caja` ("Todas las cifras del código son distintas." / "All the digits in the code are different.") y, tras un espacio, `instrucciones.ejemplo_caja` (exacto, 15.9: "Código 1234, intento 1352 → ●1 ◐2 ○1"); los símbolos ● ◐ ○ van como `span.pista-icono[data-pista]` dibujados con CSS (15.7.3.2) y el texto para lectores en `span.solo-lectores`. No es un elemento nuevo: R19 se vuelve a comprobar con la frase añadida.
- Página de acción: `fieldset#instrucciones-modos-caja` (visible solo con caja; `#instrucciones-modos` y `#instrucciones-reglas` con `hidden`), leyenda `instrucciones.metodo_caja`, tres casillas con el mismo aspecto que las de Images: `input[type=radio][name="modo-caja"]#modo-caja-{facil|normal|extremo}` con `value` = id, `.modo-nombre` (`caja.modo_*`) y `.modo-desc` (`caja.desc_*`; **[3.4b]** "4 cifras · 12 intentos" en Fácil). `change` → `ELEGIR_MODO {modo}`.
- R19 se comprueba también con la caja en los cinco tamaños y los dos idiomas.

### 15.7.3 Pantalla `caja`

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
    <p id="caja-aviso" role="status" aria-live="polite" data-visible="no"></p>   <!-- [3.4b] aviso de código repetido -->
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
      <!-- [3.4b] con la cifra ya en el intento actual (fuera del modo notas): aria-disabled="true" (nunca disabled nativo) -->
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
- `#caja-chip` = `rellenar(caja.chip, {modo: caja.modo_{modo}, k: intentoVisible, max})` ("Normal · intento 4/8"; **[3.4b]** "Fácil · intento 4/12").
- `#caja-lcd` y `.caja-lcd-dibujo`: `entrada` con `·` en los huecos ("4 7 · ·"); durante una animación, el intento probado; con final, el código revelado. `#caja-lcd` lleva `span.solo-lectores` con `rellenar(caja.lcd_etiqueta, {cifras})` (D-287).
- `#caja-registro`: un `li.caja-fila` por intento posible (`max` filas: **[3.4b] 12, 8 o 6**), creados al entrar:
  ```html
  <li class="caja-fila" data-fila="hecha|actual|vacia" data-pendiente="si|no">
    <span class="caja-fila-numero">4</span>
    <span class="caja-fila-cifras">1352</span>          <!-- "····" en vacías; entrada + "·" en la actual -->
    <span class="caja-fila-pistas">
      <span class="pista" data-pista="exacta"><span class="pista-icono" aria-hidden="true"></span>1</span>
      <span class="pista" data-pista="desplazada">…2</span><span class="pista" data-pista="ausente">…1</span>
    </span>
    <span class="solo-lectores"></span>                <!-- caja.fila_lector -->
  </li>
  ```
  `data-pendiente="si"` en la última fila hecha mientras dura la animación de fallo (CSS oculta sus pistas); al acabar, `no`.
- Teclas: `data-nota` = `no|tachada|marcada` según `notas[cifra]`; `aria-label` = la cifra, `caja.tecla_tachada` o `caja.tecla_marcada`. **[3.4b]** `aria-disabled="true"` según `teclasUsadas(caja)` (15.5.5, punto 8); el lector ya anuncia "no disponible", así que `aria-label` no cambia. `#pantalla-caja[data-notas]` = `si|no` y `aria-pressed` de "Notas". "Probar código" `disabled` si `entrada.length < longitud` (con entrada completa está activo aunque el código ya se haya probado: al pulsarlo sale el aviso). Con final: teclado, Notas, Borrar y Probar con `hidden`; "See result" visible (recibe el foco al acabar la animación).
- `data-animacion` = `fallo|abierta|bloqueada|no`; `data-final` = `abierta|bloqueada|no`. `#caja-texto-animacion` = `caja.anim_fallo`, `caja.anim_abierta` o `rellenar(caja.anim_codigo, {codigo})` según toque; vacío si no.
- **[3.4b]** `#caja-aviso`: 15.5.5, punto 9. La `entrada` repetida se queda en el LCD y en la fila actual para que el jugador la corrija con Borrar [DP-149].

#### 15.7.3.2 Estilo

- Iconos ● ◐ ○ **dibujados con CSS** (círculo relleno, medio relleno con `linear-gradient`, anillo), no con caracteres (D-165): verde `#4fa173`, ámbar `#f2a93b`, gris `#8f98a8`. Los números junto a ellos, con contraste AA.
- Fila actual: borde y fondo ámbar suave; cifras con `letter-spacing: .3em`, `--fuente-datos`. Vacías: "····" en gris.
- Nota tachada: texto gris y `text-decoration: line-through`; marcada: borde y texto ámbar.
- **[3.4b] Tecla desactivada** (`.caja-tecla[aria-disabled="true"]`): opacidad 0,4, `cursor: not-allowed`, sin efecto de pulsación ni `:hover`; se combina con `data-nota` (una tecla puede estar tachada y desactivada a la vez: se ven las dos cosas). El anillo de foco sigue visible con contraste AA (la tecla puede tener el foco). Los controles inactivos están exentos del contraste AA del texto, pero la cifra sigue siendo legible.
- **[3.4b] Aviso** (`#caja-aviso[data-visible="si"]`): texto ámbar `#f2a93b` sobre el fondo de la escena (AA), `--fuente-datos`, una línea (elipsis si no cabe). Ocupa **el mismo hueco que `#caja-texto-animacion`** (nunca coinciden: el aviso solo existe sin animación); donde ese hueco no se vea (móvil), se superpone a `#caja-leyenda` mientras está visible. **Nunca cambia el alto de la pantalla** ni empuja nada. Con movimiento permitido, aparece con un `fade` de 150 ms y una sacudida horizontal leve (±4 px, 200 ms) del LCD; con movimiento reducido, sin las dos.
- "Probar código": rojo `#9b1c1c`, texto blanco (AA).
- `user-select: none` en el teclado (evita selecciones al tocar rápido). La pantalla nunca hace scroll.

#### 15.7.3.3 Composición: regla **R23** (2.6)

- **Ordenador** (ancho ≥ 900 px y alto ≥ 560 px): dos columnas (`#caja-escena` 1fr, `#caja-panel` 1fr). Izquierda: caja grande (hasta 60dvh de alto) con el LCD dentro del dibujo, debajo la leyenda en una fila; `#caja-lcd` visualmente oculto (queda para lectores). Derecha: título del registro, filas (alto `clamp(28px, 3.8dvh, 40px)` [3.4b]), teclado 5x2 (teclas ≥ 48 px) y fila de acciones.
- **Apaisado bajo** (alto < 560 px y ancho > alto, p. ej. 640x360): dos columnas; izquierda: caja pequeña (≈ 90 px) + `#caja-lcd`, leyenda, teclado 5x2 (teclas de 44 px) y acciones; derecha: registro (filas `clamp(20px, 5.4dvh, 28px)` [3.4b], **caben 12**).
- **Móvil** (el resto: 360x640, 390x844, 768x1024): una columna: fila con caja pequeña (≈ 64 px) + `#caja-lcd` grande al lado, leyenda, registro compacto (filas `clamp(20px, 3.6dvh, 32px)` [3.4b]; **caben 12 a 360x640**), teclado (teclas de 44 px) y acciones abajo.
- **[3.4b]** Sin scroll en 360x640, 390x844, 640x360, 1280x720 y 1920x1080, en los dos idiomas, con los tres modos (**12**, 8 y 6 filas) y con 5 cifras, con y sin el aviso visible. Áreas táctiles ≥ 44 px (las filas del registro no son táctiles). Las medidas de las filas son orientativas: el perito-visual las ajusta mientras se cumpla lo anterior (R67).

#### 15.7.3.4 Animaciones (SVG/CSS; se pueden saltar tocando) [D-272]

| Animación | Duración | Secuencia |
|---|---|---|
| Fallo (`data-animacion="fallo"`) | 1200 ms | 0–500 el guante negro baja y pulsa tres veces el teclado dibujado; 500–900 la luz parpadea en rojo dos veces; 600–1000 la manivela se sacude (±8°, tres veces) sin girar; desde 500, "Click · click · locked" / "Clic · clic · cerrada". Al acabar, las pistas aparecen en la fila (`data-pendiente="no"`) y el LCD se vacía. |
| Abierta (`"abierta"`) | 2000 ms | 0–300 luz verde y LCD en verde con el código; 300–800 la manivela gira 90°; 800–1700 `.caja-puerta` gira hacia la izquierda en perspectiva (`transform-origin: left center; transform: perspective(900px) rotateY(-105deg)`; la cara que gira es la misma, con teclado y manivela); 1000–1800 aparece el brillo dorado con los lingotes; desde 800, **[3.4b] "Safe cracked"** / "Caja abierta". El fotograma final se queda (puerta abierta). |
| Bloqueada (`"bloqueada"`) | 2000 ms | 0–1600 destellos rojos de sirena en el fondo (`.caja-sirena`, cuatro pulsos, opacidad ≤ 0,35, **nunca más de 3 destellos por segundo**); luz roja fija; 300–700 el sello "SAFE LOCKED" / "CAJA BLOQUEADA" cae sobre la caja (escala 2,5 → 1, giro −8°); desde 800, "THE CODE WAS 3184" / "EL CÓDIGO ERA 3184". El fotograma final se queda (sello puesto, fondo rojizo fijo). |

- La puerta abierta usa una transformación 3D sobre un `div` HTML (`.caja-puerta`), no sobre elementos SVG (WebKit). La manivela gira con `transform-box: fill-box; transform-origin: center`.
- **Saltar**: un toque o tecla durante la animación → `FIN_ANIMACION`; CSS pasa directamente al fotograma final (`data-animacion="no"` + `data-final`).
- **`prefers-reduced-motion: reduce`**: sin movimiento ni destellos; se pintan los fotogramas finales al instante (fallo: luz roja y texto fijos hasta la siguiente tecla, pistas visibles; abierta: puerta ya abierta; bloqueada: sello puesto y fondo rojizo fijo).
- **[3.4b]** La partida cerrada a medianoche no tiene animación (se cierra al cargar).
- Ningún anuncio en esta pantalla.

### 15.7.4 Resultado y ya jugado de la caja

- `resultado`: `#resultado-aciertos` = `{usados}/{max}`; `#resultado-reto` = `etiquetaResultado([portada.reto_caja, número del caso (o casos.etiqueta_archivo), caja.modo_{modo}])` (sin tema); `#resultado-mensaje` = `caja.frases[fraseCaja]` (las mismas frases que el PNG, D-273; **[3.4b]** "Se acabó el turno" / "Shift's over" con cierre a medianoche); `#resultado-sello` sin `data-texto`, main.js lo rellena en cada render (`resultado.sello_cerrado` en los otros retos; `caja.sello_abierta` o `caja.sello_bloqueada` en la caja).
- En `#resultado-tablon`, `<div id="resultado-caja" hidden>` con `p#resultado-codigo` (`rellenar(caja.codigo_revelado, {codigo})`; oculto si `codigo` es `null`) y `ol#resultado-registro` (mismas filas que 15.7.3.1, sin `data-pendiente`, solo las hechas; **[3.4b]** hasta 12: si no caben en una columna sin scroll, dos columnas, 1–6 y 7–12). `#resultado-revision` vacío con caja. `#resultado-nota` con `span[data-reto-nombre="caja"]` (`resultado.nota_caja`).
- `#resultado-rachas`: además, `<p class="cifra" id="resultado-abiertas" hidden>` (`resultado.etiqueta_abiertas` + `#resultado-abiertas-valor`, D-282/D-284), visible solo con la caja de hoy [DP-138 cerrada]. Racha y mejor racha: las de `identifaiit.caja.v1`. Cuenta atrás y medianoche como los otros retos; en archivo, como 12.5.4.
- `ya-jugado`: `#ya-jugado-aciertos` = `portada.estado_caja_abierta|bloqueada`; `#ya-jugado-modo` = modo de la caja; `#ya-jugado-cuadros` (`role="img"`, `aria-label` = `caja.cuadros_etiqueta`, `caja.cuadros_etiqueta_bloqueada` o `_bloqueada_uno`, D-287) con una línea `filaEmoji` por intento (**[3.4b]** hasta 12; si no caben, dos columnas, 1–6 y 7–12); `p#ya-jugado-codigo` (`hidden` en los otros retos y con `codigo` `null`) con el código revelado. Con partida en curso en otra pestaña: solo `avisos.otra_pestana` y "Back".
- El PNG se prepara al entrar (14.3.2).

### 15.7.5 Lista de casos (amplía 12.5.2)

- Cada fila gana `<span class="caso-fila-estado" data-reto-fila="caja" data-situacion="…">` con `rellenar(casos.estado_reto, {reto: portada.reto_caja, estado})`, `estado` = `casos.estado_caja_abierta` ("✓ 4/8"), `casos.estado_caja_bloqueada` ("✗ 8/8"), `casos.estado_en_curso`, `casos.estado_sin_jugar` o `casos.estado_sin_caso`.
- `listaDeCasos` añade `caja: true | false | null` (misma lógica que `afirmaciones`, con el mes de `data/caja/` cargado). Sigue sin descifrar nada.
- R22 sin cambios.

---

## 15.8 Compartir [D-274, D-275, D-300]

### 15.8.1 Reglas

- Mismo botón y flujo que 14.3 (`navigator.share({files, text})` → descarga + portapapeles → reserva de solo texto).
- Texto (`compartir.texto_png_caja`, **exacto**): "Can you crack it? {url}" / "¿Puedes abrirla? {url}", con `{url}` = `urlDelJuego()` o, desde el archivo, `urlDeCaso(…, n)`.
- **Nunca** en la imagen ni en el texto: ningún código, las cifras de ningún intento ni el tema. Solo pistas por intento (números), intentos usados/máximo, modo, número y fecha del caso, racha.

### 15.8.2 PNG de 1080 x 1080 (cambios sobre 14.3.4; composición de D-286)

- **Igual**: fondo, cinta, cabecera, marco, papel, pie (racha o "ARCHIVED CASE"), confeti y paleta de pleno.
- **Pleno** (`esPlenoCaja`: abierta en el 1.º o 2.º intento): paleta `pleno` completa (cinta, marco y pestaña dorados, confeti, pie `racha_pleno*` / `archivo_pleno`).
- **Pestaña**: `tarjeta.pestana_caja` ("EXP. 03 · LA CAJA FUERTE · MODO NORMAL" / "FILE 03 · THE SAFE · NORMAL MODE").
- **Tema**: no se dibuja; el bloque superior es sello + frase.
- **Sello** (mismas medidas, giro −4°): título `tarjeta.sello_caja_abierta` ("CAJA ABIERTA" / **[3.4b] "SAFE CRACKED"**) en verde **`#1e5d3a`**, o `tarjeta.sello_caja_bloqueada` ("CAJA BLOQUEADA" / "SAFE LOCKED") en rojo `#9b1c1c` (también con cierre a medianoche); en pleno, el título de abierta en dorado `#9a6a08` con las dos estrellas. Nota: `{usados}/{max}` ("4/8"; "7/12"), 190 px (baja hasta 110 si no cabe, D-286).
- **Frase**: `caja.frases[fraseCaja]` en mayúsculas, mismas reglas (46 px, 2 líneas, hasta 36 px). **[3.4b]** Con cierre a medianoche, "SE ACABÓ EL TURNO" / "SHIFT'S OVER".
- **Registro** (en lugar de las polaroids; `DISENO.registro`, medidas de D-286): una cápsula por intento hecho (nunca filas vacías), pastillas de 40 px **ordenadas** ● ◐ ○ (primero las exactas), colores de la 3.4.
  - Hasta 5 intentos: **una columna**. De 6 a 10: **dos columnas** (1–5 y 6–10), centradas en `x = 380` y `x = 700` (D-286).
  - **[3.4b] 11 o 12 intentos** (solo en Fácil): **tres columnas** (1–5, 6–10 y 11–12), centradas en `x = 300`, `x = 540` y `x = 780`, alineadas arriba; el alto del bloque sigue siendo el de 5 filas, así la composición vertical de D-286 no cambia. Las cápsulas de 4 pastillas (≈ 214 px) caben sin tocarse; Extremo nunca pasa de 6 [DP-150].
  - Sello, frase y registro se centran juntos en vertical entre `y = 254` y `y = 876` (D-286). Sin cápsulas (`usados: 0`, cierre a medianoche sin intentos), igual.
- `dibujarTarjeta` con `registro` no dibuja polaroids; con `polaroids` no dibuja registro. Sigue sin `drawImage`, `putImageData` ni `createPattern`.

### 15.8.3 Reserva de solo texto

Plantillas **exactas** (`TEXTOS[idioma].compartir`), LF, sin espacios ni saltos al final; `{filas}` = una `filaEmoji` por intento, unidas por `\n` [DP-142 cerrada]; `{estado}` = `caja.estado_abierta_texto` ("Opened" / "Abierta") o `caja.estado_bloqueada_texto` ("Locked" / "Bloqueada"; también con cierre a medianoche):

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

## 15.9 Textos (cronista) [D-279, D-299]

"Exacto" = valor del usuario, no se cambia; "aceptada" = propuesta del cronista aceptada por el usuario (**[3.4b]** DP-134 cerrada: todas las propuestas de la 3.4 quedan aceptadas, también las inglesas); "propuesta" = nueva en la 3.4b, el usuario la revisa [DP-146]. Límites: los de 3.1 por grupo (30 rellenados en `portada`, `casos` y `caja` salvo los indicados).

| Clave | `en` | `es` | Estado |
|---|---|---|---|
| `portada.reto_caja` | The Safe | La caja fuerte | aceptada / `es` exacto |
| `portada.desc_reto_caja` | Crack the code using the clues from each attempt. | Descifra el código con las pistas de cada intento. | **exacto**; límite 60 |
| `portada.desc_corta_caja` | Crack the code. | Descifra el código. | aceptada |
| `portada.reto_mensaje` | Intercepted message | Mensaje interceptado | **exacto** |
| `portada.desc_reto_mensaje` | Real or made-up language? Pinpoint where it comes from. | ¿Idioma real o inventado? Señala de dónde viene. | aceptada / `es` exacto; límite 60 |
| `portada.desc_corta_mensaje` | Real or made-up? | ¿Real o inventado? | aceptada |
| `portada.desc_corta_imagenes` | Real or AI? | ¿Real o IA? | aceptada |
| `portada.desc_corta_afirmaciones` | Fact or fake? | ¿Dato o bulo? | aceptada |
| `portada.expediente_{imagenes,afirmaciones,caja,mensaje}` | CASE FILE · 01/04 … 04/04 | EXPEDIENTE · 01/04 … 04/04 | aceptada / `es` exacto |
| `portada.expediente_corto_{…}` | FILE 01/04 … | EXP. 01/04 … | aceptada / `es` exacto |
| `portada.abrir` | Open file | Abrir expediente | aceptada / `es` exacto |
| `portada.abrir_corto` | Open | Abrir | **exacto** |
| `portada.proximamente` | COMING SOON | PRÓXIMAMENTE | **exacto** |
| `portada.estado_caja_abierta` | Opened · {usados}/{max} | Abierta · {usados}/{max} | aceptada |
| `portada.estado_caja_bloqueada` | Locked · {usados}/{max} | Bloqueada · {usados}/{max} | aceptada |
| `portada.estado_caja_en_curso` | In progress · {k}/{max} | En curso · {k}/{max} | aceptada |
| `casos.elegir_corto` | Past cases | Casos anteriores | aceptada / `es` exacto |
| `casos.estado_caja_abierta` / `_bloqueada` | ✓ {usados}/{max} / ✗ {usados}/{max} | igual | aceptada |
| `instrucciones.pestana_caja` | Case file 03 · The Safe | Expediente 03 · La caja fuerte | aceptada |
| `instrucciones.frase_caja` | One code. Every attempt leaves a clue. | Un código. Cada intento deja una pista. | aceptada |
| `instrucciones.pasos_caja` (4) | Choose your mode and open the case. · Type a code and press Try code. · Read the clues: ● in place, ◐ elsewhere, ○ not in the code. · Open it before you run out of attempts. You can leave the tab. | Elige el modo y abre el caso. · Teclea un código y pulsa Probar código. · Lee las pistas: ● en su sitio, ◐ en otro sitio, ○ no está. · Ábrela antes de quedarte sin intentos. Puedes salir de la pestaña. | aceptada |
| **[3.4b]** `instrucciones.cifras_caja` | All the digits in the code are different. | Todas las cifras del código son distintas. | `es` **exacto** (punto final añadido); `en` propuesta |
| **[3.4b]** `instrucciones.ejemplo_caja` | Code 1234, guess 1352 → ●1 ◐2 ○1 | Código 1234, intento 1352 → ●1 ◐2 ○1 | `es` **exacto**; `en` aceptada (iconos dibujados, 15.7.2) |
| `instrucciones.metodo_caja` | METHOD OF ENTRY | MÉTODO DE APERTURA | aceptada |
| `caja.modo_facil` / `modo_normal` / `modo_extremo` | Easy / Normal / Extreme | Fácil / Normal / Extremo | aceptada / `es` exacto |
| **[3.4b]** `caja.desc_facil` / `desc_normal` / `desc_extremo` | 4 digits · **12** attempts / 4 digits · 8 attempts / 5 digits · 6 attempts | 4 cifras · **12** intentos / 4 cifras · 8 intentos / 5 cifras · 6 intentos | `es` exacto |
| `caja.volver` | All case files | Todos los expedientes | igual que `instrucciones.volver` |
| `caja.caso` / `caja.caso_archivo` | Case No. {n} / Case No. {n} (archive) | Caso N.º {n} / Caso N.º {n} (archivo) | `es` exacto |
| `caja.chip` | {modo} · attempt {k}/{max} | {modo} · intento {k}/{max} | `es` exacto |
| **[3.4b]** `caja.registro` | ATTEMPT LOG | REGISTRO DE INTENTOS | `es` **exacto** (se quita "· cada cifra del código cuenta una sola vez"); límite 70 |
| `caja.leyenda_exacta` / `_desplazada` / `_ausente` | in place / elsewhere / not in the code | en su sitio / en otro sitio / no está | aceptada / `es` exacto |
| `caja.teclado` | Keypad | Teclado | aceptada |
| `caja.notas` / `caja.borrar` / `caja.probar` | Notes / Delete / Try code | Notas / Borrar / Probar código | aceptada / `es` exacto (✎ aparte) |
| `caja.tecla_tachada` / `caja.tecla_marcada` | {cifra}, crossed out / {cifra}, marked | {cifra}, tachada / {cifra}, marcada | aceptada |
| **[3.4b]** `caja.repetido` | You've already tried this code | Ya has probado este código | **exacto** (sin punto final) |
| `caja.lcd_etiqueta` | Code entered: {cifras} | Código tecleado: {cifras} | aceptada |
| `caja.fila_lector` | Attempt {k}: {cifras}, {exactas} in place, {desplazadas} elsewhere, {ausentes} not in the code | Intento {k}: {cifras}, {exactas} en su sitio, {desplazadas} en otro sitio, {ausentes} no están | aceptada; límite 120 |
| `caja.anuncio_intento` | Attempt {k}: {exactas} in place, {desplazadas} elsewhere, {ausentes} not in the code. | Intento {k}: {exactas} en su sitio, {desplazadas} en otro sitio, {ausentes} no están. | aceptada; límite 120 |
| `caja.anim_fallo` | Click · click · locked | Clic · clic · cerrada | aceptada / `es` exacto |
| **[3.4b]** `caja.anim_abierta` | **Safe cracked** | Caja abierta | `en` del usuario ("cracked" en lugar de "open"); `es` exacto |
| **[3.4b]** `caja.sello_abierta` / `caja.sello_bloqueada` | **SAFE CRACKED** / SAFE LOCKED | CAJA ABIERTA / CAJA BLOQUEADA | **exacto** |
| `caja.anim_codigo` | THE CODE WAS {codigo} | EL CÓDIGO ERA {codigo} | aceptada / `es` exacto |
| `caja.codigo_revelado` | Code: {codigo} | Código: {codigo} | aceptada |
| `caja.estado_abierta_texto` / `_bloqueada_texto` | Opened / Locked | Abierta / Bloqueada | aceptada |
| `caja.cuadros_etiqueta` / `_bloqueada` / `_bloqueada_uno` | Opened in {usados} of {max} attempts / Locked after {usados} attempts / Locked after 1 attempt | Abierta en {usados} de {max} intentos / Bloqueada tras {usados} intentos / Bloqueada tras 1 intento | aceptada (D-287) |
| **[3.4b]** `caja.frases` (**7**) | Who tipped you off? · Code expert · Job successfully completed · Sweating, but it's open · By a hair · The alarm went off · **Shift's over** | ¿Quién te ha chivado el código? · Experto en códigos · Trabajo completado con éxito · Sudando, pero abierta · Por los pelos · Ha saltado la alarma · **Se acabó el turno** | **exactas** (las 6 primeras en `en`, aceptadas; la 7.ª, del usuario en los dos idiomas); índice de `fraseCaja` (0 = al 1.º, 1 = 2–3, 2 = 4–5, 3 = 6+, 4 = en el último, 5 = agota los intentos, **6 = cerrada a medianoche**); límite 50 |
| `resultado.nota_caja` | Compare your attempts with the code | Compara tus intentos con el código | aceptada |
| `resultado.etiqueta_abiertas` | Opened | Abiertas | aceptada |
| `tarjeta.pestana_caja` | FILE 03 · THE SAFE · {modo} MODE | EXP. 03 · LA CAJA FUERTE · MODO {modo} | aceptada / `es` exacto |
| **[3.4b]** `tarjeta.sello_caja_abierta` / `_bloqueada` | **SAFE CRACKED** / SAFE LOCKED | CAJA ABIERTA / CAJA BLOQUEADA | **exacto** |
| `compartir.texto_png_caja` | Can you crack it? {url} | ¿Puedes abrirla? {url} | **exacto** |
| `compartir.plantilla_caja`, `plantilla_caja_archivo` | 15.8.3 | 15.8.3 | **exacto** (spec) |
| **[3.4b]** `archivo.codigo_caja_4` | Easy and Normal code (4 digits): {codigo} | Código de Fácil y Normal (4 cifras): {codigo} | propuesta |
| **[3.4b]** `archivo.codigo_caja_5` | Extreme code (5 digits): {codigo} | Código de Extremo (5 cifras): {codigo} | propuesta |
| **[3.4b]** `archivo.resumen_caja` | Safe codes: {codigo4} and {codigo5} | Códigos de la caja fuerte: {codigo4} y {codigo5} | propuesta |
| `archivo.intro_1` | (tres retos) | (tres retos) | aceptada |
| `raiz.lema` | Three cases a day: AI images, fake facts and a safe to crack. | Tres casos al día: imágenes de IA, bulos y una caja fuerte. | aceptada |
| `seo.descripcion_juego` | A daily game with three cases: spot AI images, catch fake facts and crack the safe's code. Free, no account. | Juego diario con tres casos: detecta imágenes de IA, caza bulos y descifra el código de la caja fuerte. Gratis, sin cuentas. | aceptada; límite 160 |
| **[3.4b]** `seo.descripcion_dia` | The 5 images, the 5 claims and the safe codes of case #{n} ({tema}), with their answers and truths. | Las 5 imágenes, las 5 afirmaciones y los códigos de la caja fuerte del caso n.º {n} ({tema}), con sus respuestas y verdades. | propuesta ("códigos", plural); límite 160 |
| `seo.descripcion_archivo` | (añade "and the safe codes") | (añade "y los códigos de la caja fuerte") | propuesta (plural) |

- `seo.titulo_juego`, `seo.titulo_dia` (D-282) y `portada.lema` no cambian.
- **[3.4b] Retiradas**: `archivo.codigo_caja` y `archivo.codigo_modos` (sustituidas por `archivo.codigo_caja_4` y `_5`).
- **Contenido** (`herramientas/contenido/{en,es}/`): `como_jugar.html` (Normas) tiene una sección "La caja fuerte" / "The Safe" con las reglas de 15.1. **[3.4b]** Se corrige: modos con **12**, 8 y 6 intentos; **todas las cifras del código son distintas** (y puede empezar por 0); el Extremo tiene **su propio código** de 5 cifras; el teclado no deja repetir cifras en un intento; probar un código ya probado no gasta intento; ejemplo **1234 / 1352 → ●1 ◐2 ○1**; si llega la medianoche sin terminar, la partida se cierra ("Se acabó el turno"). Se quita todo lo de cifras repetidas y "cada cifra cuenta una sola vez". `preguntas.html`: la pregunta "¿se repiten cifras o empieza por 0?" pasa a responder "no se repiten; sí puede empezar por 0"; se añaden "¿El Extremo usa el mismo código?" (no: tiene el suyo, de 5 cifras) y "¿Qué pasa si pruebo un código que ya probé?" (avisa y no gasta intento). `archivo.html`: el archivo muestra los dos códigos. `sobre.html`, `privacidad.html` y `cookies.html` sin cambios. Actualizar `modificado` en los metadatos de las páginas que cambien.

---

## 15.10 Herramientas: `paginas.mjs` y `validar.mjs` (archivero) [D-277, D-278, D-301]

### 15.10.1 `paginas.mjs`

- `leerEntradas` lee también `data/caja/*.json` (`entradas.cajas`).
- `diasArchivables`: unión de los `n` de calendario, facts **y caja**; la regla de fecha (`≤ ultimoDiaArchivable`, Madrid) no cambia.
- **[3.4b]** `datosDelDia`: `caja: {codigo4, codigo5} | null` con `desofuscadores.codigo(bloque4, clave, n, 4)` y `desofuscadores.codigo(bloque5, clave, n, 5)` (= `desofuscarCodigo`); si alguno no se descifra, error. **Solo se llama con días archivables.** Deja de importar `codigoDeModo`.
- **[3.4b]** `generarArchivoDia`: tras la sección de Fact or Fake, `seccionCaja`: `<section><h2>{portada.reto_caja}</h2><p class="archivo-codigo" data-longitud="4"><strong>{archivo.codigo_caja_4}</strong></p><p class="archivo-codigo" data-longitud="5"><strong>{archivo.codigo_caja_5}</strong></p></section>` (o `archivo.sin_reto`). La introducción añade `archivo.resumen_caja` (con los dos) a la lista y `intro_1` habla de tres retos. Clase `archivo-codigo` en `css/paginas.css` (sin cambios de estilo).
- **SEO**: títulos y descripciones de 15.9; JSON-LD `WebSite` con `description`; los `Article` de Normas y Preguntas toman el `dateModified` nuevo de sus metadatos. Sin tipos nuevos de JSON-LD.
- **Sitemap**: sin URL nuevas. Solo días `n < nHoy`.
- `generarSitio` y la Action no cambian de forma: el día que termina se archiva con sus dos códigos.

### 15.10.2 `validar.mjs`

Las comprobaciones de fuga son **estructurales** (R68).

Errores (con y sin `--estricto`):
1. **[3.4b]** Cada `data/caja/*.json` cumple `validarCaja` **v2** (un archivo v1 da "data/caja/AAAA-MM.json es de la versión 1: ejecuta npm run caja -- --regenerar"); meses consecutivos y en su archivo (`mesDeNumero`); los `n` de caja == calendario ∪ facts (falta caja → "Día N sin caja: ejecuta npm run caja").
2. **[3.4b]** Cada `bloque4` se descifra a 4 cifras y cada `bloque5` a 5, **todas distintas** (`desofuscarCodigo`; si no: "Día N: el código de 4 (o 5) cifras no es válido o repite cifras"; nunca imprime el código).
3. Ninguna página `case-N` / `caso-N` con `n ≥ nHoy` y, en todo lo publicado, ningún `p.archivo-codigo` fuera de las páginas de días terminados.
4. **[3.4b]** Cada página de caso archivada tiene exactamente **dos** `p.archivo-codigo` (`data-longitud="4"` y `"5"`, en ese orden) y sus textos son los de `archivo.codigo_caja_4` y `_5` con los códigos descifrados de **ese** día (nunca de otro).
5. **[3.4b]** `js/**` y `herramientas/plantillas/**` no contienen el código de 4 **ni** el de 5 cifras de **ningún** día como literal entre comillas (`'3184'`, `"52907"`, `` `52907` ``). Si un literal legítimo coincide por azar, se cambia el literal.
6. Palabras prohibidas en ids, clases y `data-*` de la plantilla con la caja (como hasta ahora).

Avisos (nunca errores, tampoco con `--estricto`):
- **[3.4b]** El código de 5 cifras de hoy o de un día futuro aparece como palabra en algún HTML o XML publicado (`index.html`, `404.html`, `en/**`, `es/**`, `sitemap.xml`); el de 4 cifras, solo en el juego (`en/index.html`, `es/index.html`), las páginas del archivo y `sitemap.xml` (en las guías y normas salen años de 4 cifras distintas y darían ruido). "revisa a mano; puede ser una coincidencia". Nunca se imprime el código: solo el día y el archivo.
- **[3.4b]** Días en los que el código de 4 cifras coincide con las 4 primeras del de 5: si son **2 o más**, "N días con el código de 4 igual al principio del de 5: comprueba que se generan por separado" (con dos sorteos independientes pasa en 1 de cada 5 040 días).
- `data/caja/` con días terminados que aún no tienen página archivada (normal antes de la Action).

---

## 15.11 Anti-trampas (resumen) [D-267, D-294]

- `data/caja/` no lleva ningún código en claro ni nada derivado de la fecha; la clave es aleatoria y solo es semilla; todos los bloques miden 88 caracteres. **[3.4b]** Los dos códigos de cada día se generan por separado y van en bloques con semillas distintas.
- **[3.4b]** El cliente descifra **solo el código del modo jugado**, solo dentro de `aplicarIntento` (en `CAJA_PROBAR` con un intento nuevo) del caso que se juega (hoy, o anterior con `n < nHoy`); lo descarta tras calcular las pistas. El bloque del otro modo nunca se descifra en el juego. `estado.caja.codigo`, el DOM, el LCD, la animación y el almacén solo lo reciben con `final`. Un código repetido no descifra nada.
- **[3.4b]** Se revela el código completo del modo jugado (4 cifras en Fácil y Normal, 5 en Extremo); el otro, nunca en el juego. Las páginas del archivo, el sitemap y el resto de lo publicado no tienen nunca los códigos de hoy ni de días futuros (validar 15.10.2); el archivo de los días terminados publica los dos.
- El PNG y el texto compartido solo llevan pistas (números) por intento, nunca cifras.
- Salir de la pestaña está permitido (no hay nada que medir). Freno casual aceptado (D-22): quien lea el JS puede descifrar los bloques desde la consola, igual que con fichas y afirmaciones.
- Ni las herramientas ni los tests imprimen códigos en la consola.
- **[3.4b]** Ningún atributo nuevo lleva palabras prohibidas: la tecla usada se marca con `aria-disabled`, el aviso con `data-visible`, los códigos del archivo con `data-longitud`.

---

## 15.12 Criterios de aceptación (8.54)

Los criterios 433–470 de la 3.4 siguen vigentes con los cambios marcados **[3.4b]**; 471–477 son nuevos.

### caja.js (node --test, `tests/caja.test.mjs`)

433. `pistas` da exactamente los vectores de 15.3 (**[3.4b]** los nuevos y los de la 3.4); lanza `TypeError` con longitudes distintas, longitud 3 o 6, letras, `null`. Propiedades de 15.3 en 2 000 pares aleatorios de cifras distintas.
434. **[3.4b]** `CAJA_MODOS` congelado con 4/**12**, 4/8, 5/6. `bloqueDeModo({bloque4: 'A', bloque5: 'B'}, m)` → `'A'`, `'A'`, `'B'` para `facil`, `normal`, `extremo`; con modo no válido → `null`. `codigoDeModo` ya no existe.
435. **[3.4b]** `desofuscarCodigo(ofuscarCodigo(c, k, n, r), k, n, c.length) === c` para 500 códigos aleatorios de 4 y 500 de 5 cifras distintas (incluidos `'0123'`, `'9876'`, `'01234'`, `'98765'`); todos los bloques miden 88 y cumplen el patrón; con otro `n`, otra clave u **otra longitud** (descifrar un bloque de 4 con `longitud` 5 y al revés) → `null` o un valor distinto; `ofuscarCodigo('1123', …)` y `ofuscarCodigo('11234', …)` → `TypeError`; un bloque cuyo contenido repite cifras (hecho con `ofuscarBloque` directamente) → `null`; entradas basura → `null` sin lanzar. Vectores de regresión fijados (15.2.2).
436. **[3.4b]** `validarCaja`: acepta el ejemplo de 15.2.1 (v2); rechaza la v1 (`{n, clave, bloque}`), campos extra (p. ej. `codigo`, `tema`), falta de `bloque4` o `bloque5`, `version` 1 o 3, `mes` distinto, `n` no consecutivos, clave de 7 caracteres, bloque de 684.
437. `transicionCaja`: `CAJA_CIFRA` no pasa de `longitud`; `CAJA_BORRAR` con entrada vacía no cambia; con notas activas la cifra cicla `0→1→2→0` y `entrada` no cambia; `CAJA_PROBAR` con entrada incompleta no cambia; durante una animación todos los `CAJA_*` devuelven el mismo objeto.
438. **Sin fuga** **[3.4b]**: con código de 4 `'9081'` y de 5 `'52907'`, 7 intentos fallidos en Normal: después de cada `CAJA_PROBAR` y `FIN_ANIMACION`, `JSON.stringify` del estado **sin** `clave`, `bloque` ni `retos.caja.caso` no contiene `'9081'` ni `'52907'` y `caja.codigo === null`; tras el 8.º fallido, `final: 'bloqueada'`, `codigo: '9081'`. En Extremo, al abrir, `codigo: '52907'` y el estado no contiene `'9081'`.
439. **[3.4b]** `fraseCaja`: Normal (max 8) abierta en 1 → 0; 2, 3 → 1; 4, 5 → 2; 6, 7 → 3; 8 → 4; bloqueada → 5; bloqueada con `cierre: 'medianoche'` → 6. Extremo (max 6) abierta en 6 → 4. Fácil (max 12) en 6 y 11 → 3, en 12 → 4. `esPlenoCaja` solo con abierta en 1 o 2.
440. `estadisticasCaja` ignora `en_curso`, cuenta abiertas y redondea el porcentaje; sin partidas → `{jugadas: 0, abiertas: 0, porcentaje: 0}`. `filaEmoji([2, 1, 1])` → `'🟢🟢🟡⚪'`.
471. **[3.4b] Cifra repetida**: con `entrada: '47'` y notas desactivadas, `CAJA_CIFRA {cifra: '4'}` → el mismo objeto (`===`); `CAJA_CIFRA {cifra: '5'}` → `'475'`. Con notas activas, `CAJA_CIFRA {cifra: '4'}` cicla `notas[4]`. `teclasUsadas` con `entrada: '47'` → `'0000100100'`; con notas activas o con final → `'0000000000'`.
472. **[3.4b] Código repetido**: con `intentos: ['1352']` y `entrada: '1352'`, `CAJA_PROBAR` → `aviso: 'repetido'`, mismos `intentos`, `pistas` y `entrada`, `animacion: null`; un segundo `CAJA_PROBAR` → el mismo objeto; `CAJA_BORRAR`, `CAJA_CIFRA` (efectivo) y `CAJA_NOTAS` dejan `aviso: null`. Con un `bloque` basura, el `CAJA_PROBAR` repetido **no** devuelve `null` (prueba de que no descifra). `aplicarIntento` con `entrada: '1123'` → el mismo objeto.
473. **[3.4b] Bloques independientes**: una partida entera de Extremo funciona con `bloque4` basura en el caso, y una de Normal con `bloque5` basura; `reanudarCaja` rechaza intentos con cifras repetidas, intentos repetidos y 8 intentos en Normal, y acepta 11 en Fácil.

### juego.js y almacen.js (node --test)

441. `retoValido('caja')` verdadero, `'mensaje'` falso; `votoDeTecla('caja', '1')`, `teclaDeVoto('caja', 'autentica')` y `mensajesDelReto('caja', …)` → `null` sin lanzar.
442. Transiciones de 15.4.3: `ABRIR_RETO caja` → `instrucciones` / `ya-jugado` / `caja` reanudada según `jugado` y `enCurso`; `EMPEZAR` → `caja` con `partidaCajaNueva(modoCaja)`; `SIGUIENTE` solo con final y sin animación → `resultado` con `jugado`; `VOLVER_PORTADA` desde `caja` sin final conserva `enCurso`; `MEDIANOCHE`, `CAMBIAR_IDIOMA` y `ELEGIR_CASO` en `caja` → mismo objeto; `CARGADO` con solo caja → `portada` con `reto: 'caja'`; sin ninguno → `sin-casos`. **[3.4b]** `copiarCaso` con caja deja `bloque: null`; tras `EMPEZAR` en Extremo, `estado.bloque === caso.bloque5`; en Fácil y Normal, `=== caso.bloque4`; tras reanudar, el de su modo; tras `VOLVER_PORTADA`, `null`.
443. Los tests de Images y Fact or Fake siguen pasando sin cambios (salvo los que enumeran `RETOS`).
444. `registrarIntentoCaja`: añade intento y pistas; con final la cierra con `codigo` y `cierre: null` y recalcula racha y mejor racha en `identifaiit.caja.v1`; en el archivo, sin racha; otra `sesion` o partida terminada → sin cambios; **[3.4b]** intento repetido o con cifras repetidas → sin cambios. `registrarNotasCaja` rechaza `'0123000000'`. `cerrarCajaPasada` cierra solo las `en_curso` de fechas anteriores, **[3.4b]** con `cierre: 'medianoche'`.
445. Ninguna función de la caja escribe `identifaiit.v3` ni `identifaiit.archivo.v1` (almacén falso que registra claves). Datos de otra versión o mal formados → iniciales; partidas mal formadas se descartan una a una (**[3.4b]** forma de 15.6.1: cifras repetidas, más intentos que `max`, `cierre` no válido); una `bloqueada` con `codigo: null` sin `cierre` se lee con `cierre: 'medianoche'`.

### compartir.js (node --test)

446. `datosTarjeta` caja (es, Normal, abierta en 4, racha 3): `pestana` `'EXP. 03 · LA CAJA FUERTE · MODO NORMAL'`, `sello` `{titulo: 'CAJA ABIERTA', nota: '4/8', color: 'verde', estrellas: false}`, `frase` `'TRABAJO COMPLETADO CON ÉXITO'`, `tema: null`, `polaroids: null`, `registro` = las pistas; en: `'FILE 03 · THE SAFE · NORMAL MODE'`, **[3.4b] `'SAFE CRACKED'`**. Bloqueada: `'CAJA BLOQUEADA'`, `color: 'rojo'`, `'HA SALTADO LA ALARMA'`; **[3.4b]** bloqueada con `cierre: 'medianoche'`: `'CAJA BLOQUEADA'`, `'SE ACABÓ EL TURNO'` (en: `'SHIFT'S OVER'`). Abierta en 2: `pleno: true`, `paleta: 'pleno'`, `color: 'dorado'`, `estrellas: true`.
447. `JSON.stringify(datosTarjeta(caja))` no contiene ninguna cifra de los intentos ni del código como secuencia (prueba con intentos `'5678'` y códigos `'9081'` y `'52907'`).
448. `dibujarTarjeta` caja (contexto falso): ninguna cadena de `fillText` contiene cifras salvo número y fecha del caso, `nota` y racha; dibuja `usados × longitud` pastillas; 1 columna con ≤ 5 intentos, 2 con 6–10, **[3.4b] 3 con 11–12** (centros 300, 540 y 780); ninguna polaroid; nunca `drawImage`.
449. `textoCompartirCaja` da exactamente el ejemplo de 15.8.3; archivo sin línea de racha y con `?caso=N`; `nombrePng({reto: 'caja', n: 41, archivo: false})` → `'identifaiit-caja-41.png'`.

### textos.js (node --test)

450. `TEXTOS.en` y `TEXTOS.es` tienen todas las claves de 15.9 con los mismos marcadores; los valores exactos lo son; **[3.4b]** `caja.frases` tiene **7**; `caja.registro` es exactamente "REGISTRO DE INTENTOS" / "ATTEMPT LOG"; `caja.sello_abierta` y `tarjeta.sello_caja_abierta` en inglés son "SAFE CRACKED"; `caja.repetido` exacto; `archivo.codigo_caja` y `archivo.codigo_modos` ya no existen; límites.

### Herramientas (node --test, archivero)

451. **[3.4b]** `generarCodigo(4, azar)` y `generarCodigo(5, azar)` con un azar falso que devuelve siempre 0 → `'0123'` y `'01234'`; `generarCodigo(3)` → `TypeError`; con `crypto` real, 10 000 códigos de cada longitud: **ninguno repite cifras** y cada cifra de cada posición aparece entre 800 y 1 200 veces; dos `completarCajas` sobre los mismos datos con `crypto` real dan códigos distintos en al menos el 99 % de los días (no dependen de la fecha).
452. **[3.4b]** `completarCajas` sobre calendario 1–49 y facts 1–49 sin cajas → días 1–30 en `2026-11` y 31–49 en `2026-12`, v2, todos válidos; con cajas v2 ya existentes de 1–40 → conserva 1–40 **byte a byte** y añade 41–49; con una caja de un día que no existe → lanza; con un archivo v1 y sin `regenerar` → lanza con el mensaje de 15.2.4; con archivos v1 y `regenerar: true` → todos los días nuevos en v2 (`regenerados` = 49); con un archivo v2 y `regenerar: true` → lanza. Independencia: en 1 000 días generados, como mucho 3 con el código de 4 igual al principio del de 5. La salida de la CLI no contiene ningún código ni bloque.
453. **[3.4b]** `datosDelDia` de un día archivable incluye `caja.codigo4` y `caja.codigo5`; `generarSitio` con `ahoraMs` del 2026-12-11 (Madrid) y códigos de prueba elegidos sin coincidencias: la página del caso 40 muestra sus dos códigos en los dos `p.archivo-codigo`; ningún archivo generado contiene los códigos (de 4 ni de 5) de los días 41–49; `sitemap.xml` no tiene `case-41`.
454. **[3.4b]** `validar` (raíz temporal): error si falta la caja de un día, si hay un archivo v1, si un bloque no se descifra o repite cifras, si una página archivada no tiene exactamente los dos `p.archivo-codigo` correctos, si hay un `p.archivo-codigo` en una página de un caso no terminado o con el código de otro día, o si `js/` o una plantilla llevan un código de 4 o 5 cifras entre comillas; **aviso** (no error) si el código de hoy aparece como palabra en una página o si 2 días o más tienen el de 4 igual al principio del de 5. Sin errores con el repositorio real tras la tarea 186 (`npm run validar -- --estricto`).

### Portada (Playwright, Chromium y WebKit, en y es)

455. En 360x640, 390x844, 640x360, 1280x720 y 1920x1080 (hoy y `?caso=2`): sin scroll; cuatro tarjetas en 2x2 en el orden 01–04; con ≥ 600 px de ancho, ilustración a la izquierda (190 ± 2 px de ancho en 1280x720 y 1920x1080), "CASE FILE · 0N/04", nombre, descripción en una línea y "Open file"; con < 600 px, ilustración arriba, "FILE 0N/04" / "EXP. 0N/04", nombre entero, descripción corta y "Open" / "Abrir"; el botón de casos dice "Past cases ▾" / "Casos anteriores ▾" con < 600 px.
456. La tarjeta 04 está `disabled`, muestra "COMING SOON" / "PRÓXIMAMENTE", no recibe el foco con Tab y pulsarla no cambia nada. La de la caja abre sus instrucciones; su ilustración muestra "4 7 _ _".
457. Estados de la tarjeta de la caja: sin jugar (nada), en curso ("In progress · 3/8"), abierta ("Opened · 4/8"), bloqueada ("Locked · 8/8").

### Partida (Playwright, Chromium y WebKit, en y es; datos de prueba con códigos conocidos)

458. **[3.4b]** Sin scroll en los cinco tamaños con los tres modos (**12**, 8 y 6 filas), en el primer intento y en el último, con y sin el aviso de repetido visible; dos columnas en 1280x720 y 1920x1080, una en 360x640 y 390x844; todas las teclas ≥ 44 px; filas vacías con "····"; fila actual resaltada; chip "Normal · attempt 1/8" y "Easy · attempt 1/12".
459. Ratón y teclado físico: cifras (fila y numérico), Retroceso, Enter; "Try code" desactivado hasta completar; con Notas (botón o N) las teclas ciclan normal → tachada → marcada → normal sin teclear; las notas sobreviven a recargar.
460. **Partida ganada y perdida en cada modo** (6 partidas): pistas correctas en cada fila; al ganar, **[3.4b] "Safe cracked"** / "Caja abierta" y puerta abierta; al perder, sello y "THE CODE WAS …" con el código de 4 cifras (Fácil, Normal) o el de 5 (Extremo); "See result" → resultado con código, intentos, registro, racha, cuenta atrás y Compartir. **[3.4b]** Instrucciones: "All the digits in the code are different." / "Todas las cifras del código son distintas." y el ejemplo 1234 / 1352 → ●1 ◐2 ○1; el registro se titula "ATTEMPT LOG" / "REGISTRO DE INTENTOS".
461. **[3.4b] Sin fuga en el DOM ni en el almacén**: antes de terminar, `document.documentElement.outerHTML` y `JSON.stringify(localStorage)` no contienen ni el código de 4 ni el de 5 del día; tras terminar, solo el del modo jugado (el otro, nunca). En la red solo viajan los bloques ofuscados de `data/caja/`.
462. **Animaciones**: fallo dura 1200 ± 100 ms hasta que aparecen las pistas; abierta y bloqueada 2000 ± 100 ms hasta el fotograma final; tocar durante la animación lleva al fotograma final en ≤ 100 ms; con `reducedMotion: 'reduce'` no hay transiciones ni animaciones CSS activas y el fotograma final está al instante. Capturas de cada una (inicio, mitad, final) en `capturas/caja/`.
463. **Reanudar**: tras 3 intentos, recargar vuelve a la portada con "In progress · 4/8"; abrir la tarjeta reanuda con los 3 intentos y las notas, sin pasar por instrucciones ni poder cambiar de modo. Con dos pestañas, la que reanuda gana y la otra pasa a `ya-jugado` con el aviso.
464. **Salir de la pestaña** (ocultarla 10 s) no cambia nada.
465. **Casos anteriores**: la lista muestra el estado de la caja en cada fila desde el Caso #1; jugar `?caso=2` en la caja guarda en `identifaiit.caja.archivo.v1`, no cambia la racha ni `identifaiit.caja.v1` y comparte con "(archive)" / "(archivo)" y `?caso=2`; hoy y días futuros no se pueden abrir como anteriores.
466. **Racha y estadísticas**: tras jugar hoy, la racha de la caja es 1 y las de Images y Fact or Fake no cambian (`identifaiit.v3` idéntico byte a byte); "Opened 1/1 · 100 %".
467. **Compartir**: texto exacto "Can you crack it? https://…/en/" / "¿Puedes abrirla? https://…/es/"; PNG 1080x1080; píxeles (±6): sello verde `#1e5d3a` (abierta) o rojo `#9b1c1c` (bloqueada) en algún punto del sello; cinta dorada en pleno; al menos una pastilla `#4fa173` en la zona del registro de una partida ganada. Muestras en `capturas/compartir/`: `{en,es}-caja-{abierta-1,abierta-4,abierta-ultimo,bloqueada}.png`, `es-caja-extremo-archivo.png` y **[3.4b]** `{en,es}-caja-facil-12.png` (abierta en el 12.º, tres columnas) y `{en,es}-caja-turno.png` (cerrada a medianoche).
468. Ningún id, clase o `data-*` del DOM de la caja contiene palabras prohibidas (`contienePalabraProhibida` sobre el DOM tras una partida).
474. **[3.4b] Teclado con cifras distintas**: tras teclear "4", la tecla 4 tiene `aria-disabled="true"` y las demás no; pulsarla (clic o tecla física "4" o `Numpad4`) no cambia el LCD ni la fila actual; con el foco en ella, sigue enfocada; tras Borrar, vuelve a estar activa; con Notas activas ninguna tecla está desactivada y la 4 cicla su nota; ningún botón del teclado tiene el atributo `disabled`.
475. **[3.4b] Código repetido**: probar dos veces el mismo código muestra "You've already tried this code" / "Ya has probado este código" en `#caja-aviso` (`role="status"`), el chip no cambia, el registro no gana fila, no hay animación y `localStorage` queda idéntico byte a byte; tras Borrar, el aviso desaparece; con 1 intento restante, repetir el código no bloquea la caja.
476. **[3.4b] Cierre a medianoche**: con una partida `en_curso` de ayer en `identifaiit.caja.v1` (2 intentos), al cargar la tarjeta de hoy está sin jugar; abrir el caso de ayer desde la lista muestra `ya-jugado` "Locked · 2/8" y el PNG lleva "SHIFT'S OVER" / "SE ACABÓ EL TURNO" (no "THE ALARM WENT OFF").

### Páginas y contenido

469. **[3.4b]** `/es/archivo/caso-40/` y `/en/archive/case-40/` muestran "Código de Fácil y Normal (4 cifras): NNNN" y "Código de Extremo (5 cifras): NNNNN" (en: "Easy and Normal code (4 digits): …", "Extreme code (5 digits): …") con los códigos correctos y cifras distintas; títulos y descripciones nuevas; JSON-LD `WebSite` con `description`; `como_jugar` y `preguntas` explican la caja en los dos idiomas con cifras distintas, los 12/8/6 intentos, el código propio de Extremo, el código repetido y el ejemplo 1234/1352 → ●1 ◐2 ○1, sin ninguna mención a cifras repetidas; privacidad y cookies listan las seis claves; la raíz dice "Three cases a day" / "Tres casos al día".
470. `npm run paginas`, `npm test` y `npm run validar -- --estricto` terminan sin errores.
477. **[3.4b]** `data/caja/*.json` del repositorio son v2, cubren todos los días de calendario ∪ facts y ninguno de sus `bloque4`/`bloque5` coincide con un bloque de los archivos v1 anteriores (todos regenerados).

## 15.13 Plan de tareas (9.22)

Una tarea = un commit en español, delegada de una en una y revisada antes de la siguiente.

Tareas 166–176 de la 3.4: **hechas** en la rama. La 177 (revisión del usuario y publicación) queda sustituida por la 189.

| # | Tarea | Agente | Depende de | Commit |
|---|---|---|---|---|
| 166–176 | (3.4, hechas) | | | |
| **178** | **[3.4b]** Aplicar en `CLAUDE.md` los cambios 3.4b de 15.14, añadir D-289 en adelante a `docs/DECISIONES.md` y actualizar `.claude/agents/` (15.14). | coordinador (con el usuario) | — | `docs: reglas nuevas de La caja fuerte antes de publicar` |
| **179** | **[3.4b]** `js/caja.js`: `CAJA_MODOS` (12), `cifrasDistintas`, `bloqueDeModo` (retira `codigoDeModo` y `CODIGO_LARGO`), `ofuscarCodigo`/`desofuscarCodigo` con longitud y semillas `caja4`/`caja5`, `validarCaja` v2, `cajaDeNumero` con dos bloques, `transicionCaja` (cifra repetida, código repetido, `aviso`), `teclasUsadas`, `fraseCaja` con `cierre`, `reanudarCaja`; tests 433–440 actualizados y 471–473; vectores de regresión en DECISIONES (D-303). | agente-de-campo | P14 | `feat: cifras distintas y dos códigos en la caja fuerte` |
| **180** | **[3.4b]** `herramientas/caja.mjs` v2 (`generarCodigo(longitud)`, dos sorteos, `--regenerar`), tests 451–452; **regenerar** `data/caja/2026-11.json` y `2026-12.json` con `npm run caja -- --regenerar`; `validar.mjs` puntos 1, 2 y el aviso de prefijos; criterio 477; parte de datos de 454. Nunca imprimir códigos. | archivero | 179 | `datos: códigos nuevos de la caja fuerte con cifras distintas (v2)` |
| **181** | **[3.4b]** `js/textos.js` (15.9: `cifras_caja`, `ejemplo_caja`, `desc_facil`, `registro`, `repetido`, `anim_abierta`, sellos "SAFE CRACKED", 7.ª frase, `archivo.codigo_caja_4/_5`, `resumen_caja`, SEO; retirar `codigo_caja` y `codigo_modos`), contenido (`como_jugar`, `preguntas`, `archivo`), test 450. Enseñar al usuario las propuestas (DP-146). | cronista | P14 | `docs: textos de La caja fuerte con cifras distintas` |
| **182** | **[3.4b]** `herramientas/plantillas/juego.html` (`#caja-aviso`) y CSS: tecla con `aria-disabled`, aviso en el hueco de `#caja-texto-animacion` (superpuesto a la leyenda en móvil) con su animación y movimiento reducido, R23 con 12 filas, resultado y ya jugado con hasta 12 filas/líneas. Probar con estados estáticos en los cinco tamaños. | perito-visual | 181 | `estilo: tecla desactivada, aviso y 12 intentos en la caja fuerte` |
| **183** | **[3.4b]** `js/juego.js` (`bloque` del modo, `cierre`) y `js/almacen.js` (forma de 15.6.1, `cierre: 'medianoche'`, rechazo de intentos repetidos), tests 441–445 actualizados. | agente-de-campo | 179 | `feat: estado y almacén de la caja con cifras distintas` |
| **184** | **[3.4b]** `js/main.js`: carga con dos bloques, teclas `aria-disabled` (`teclasUsadas`), aviso de repetido, sin guardar ni animar el repetido, instrucciones con `cifras_caja`, resultado/ya-jugado con `cierre` y hasta 12 filas. `npm test`, `npm run validar`, `npx serve`. | agente-de-campo | 180, 182, 183 | `feat: partida de la caja con cifras distintas y aviso de repetido` |
| **185** | **[3.4b]** `js/compartir.js`: `cierre` y frase 6, tres columnas con 11–12 intentos, "SAFE CRACKED"; tests 446–449. | agente-de-campo | 184 | `feat: compartir de la caja con 12 intentos y cierre a medianoche` |
| **186** | **[3.4b]** `paginas.mjs` (dos códigos, `data-longitud`), `validar.mjs` (puntos 3 a 5 y avisos), test 453 y el resto de 454; `npm run paginas`, `npm test`, `npm run validar -- --estricto`; commit de lo generado. | archivero | 180, 181, 182, 185 | `datos: archivo con los dos códigos de la caja fuerte` |
| **187** | **[3.4b]** Playwright (Chromium y WebKit, con `npx`, almacén vacío): 455–469 y 474–476 (y repetición de 419–432); capturas nuevas en `capturas/caja/` y `capturas/compartir/` (sustituyen a las de la 3.4); informe de cada fallo a su agente. | agente-de-campo | 186 | — (solo `capturas/`) |
| **188** | Revisión de 433–477 y de anti-trampas (15.11): que ningún camino pinte, guarde o publique un código antes de terminar, y que el juego nunca descifre el código del otro modo. | asuntos-internos | 187 | — (no edita) |
| **189** | Usuario: revisar propuestas de texto (DP-146), DP-147 a DP-150, capturas y PNG; borrar `identifaiit.caja.*` de sus navegadores de prueba; publicar en `main`. | usuario | 188 | — |

Orden: 178 → 179 → 180 → 181 → 182 → 183 → 184 → 185 → 186 → 187 → 188 → 189. **Publicación**: `data/caja/` (v2) y el juego se publican juntos; hasta entonces `data/caja/` puede estar en la rama sin riesgo (ninguna página publicada lo usa).

## 15.14 Cambios fuera de docs/ (requisitos P13 y P14)

**P13 (3.4)**: aplicado en `CLAUDE.md` el 2026-12-11 (D-263).

**P14 [3.4b] `CLAUDE.md`** (lo aplica el coordinador en la tarea 178; prevalece sobre la spec hasta entonces). Frase vieja → nueva:

1. **Reglas, línea de La caja fuerte** (entera): "- La caja fuerte (en inglés, The Safe): código numérico de cifras 0-9, todas distintas, que puede empezar por 0. Modos (se eligen antes de empezar): Fácil (4 cifras, 12 intentos), Normal (4 cifras, 8 intentos) y Extremo (5 cifras, 6 intentos). Cada día tiene dos códigos, generados por separado con crypto y sin ninguna relación entre ellos: uno de 4 cifras para Fácil y Normal y otro de 5 para Extremo. Los intentos también llevan cifras distintas: en el teclado, una cifra ya usada en el intento actual queda desactivada y el teclado físico la ignora. Pistas de cada intento: ● en su sitio, ◐ en otro sitio, ○ no está (suman la longitud; ejemplo: código 1234, intento 1352 → ●1 ◐2 ○1). Probar un código ya probado no gasta intento: avisa «You've already tried this code» / «Ya has probado este código». Modo notas en el teclado (normal, tachada, marcada), guardadas con la partida. Salir de la pestaña está permitido. El intento se gasta al abrir el caso; una partida en curso se reanuda, y si llega la medianoche sin terminarla se cierra sin abrir con la frase «Shift's over» / «Se acabó el turno» (agotar los intentos es «The alarm went off» / «Ha saltado la alarma»). Al terminar se revela el código del modo jugado (nunca el del otro). Racha y estadísticas propias (identifaiit.caja.v1; casos anteriores aparte, en identifaiit.caja.archivo.v1). Animaciones de intento fallido, caja abierta y caja bloqueada, que se saltan tocando y respetan prefers-reduced-motion."
2. **Resultado**: "y el sello «Caja abierta» o «Caja bloqueada»" → "y el sello «Caja abierta» o «Caja bloqueada» («Safe cracked» o «Safe locked» en inglés)".
3. **Archivo de casos**: "y las 5 afirmaciones con su verdad y detalles y el código de la caja fuerte." → "y las 5 afirmaciones con su verdad y detalles y los dos códigos de la caja fuerte (el de 4 cifras de Fácil y Normal y el de 5 de Extremo)."
4. **Estructura, data/caja**: "data/caja/AAAA-MM.json: los códigos de La caja fuerte, generados al azar con crypto por herramientas/caja.mjs (`npm run caja`) para todos los días, ofuscados con longitud fija; el juego solo carga el del mes del caso abierto." → "data/caja/AAAA-MM.json: los dos códigos de La caja fuerte de cada día (4 y 5 cifras, todas distintas, sin relación entre ellos), generados al azar con crypto por herramientas/caja.mjs (`npm run caja`) para todos los días y ofuscados por separado con longitud fija; el juego solo carga el del mes del caso abierto y solo descifra el del modo jugado."
5. **Anti-trampas, punto de la caja**: "El código de La caja fuerte nunca se deriva de la fecha ni de nada público: se genera con crypto y se guarda ofuscado con longitud fija. El de hoy y el de días futuros no aparece en claro en el DOM, data/, el archivo ni el sitemap; el juego solo lo descifra para calcular las pistas, sin guardarlo, y lo revela al terminar la partida (solo las cifras del modo jugado)." → "Los códigos de La caja fuerte nunca se derivan de la fecha ni de nada público ni uno del otro: se generan con crypto y se guardan ofuscados por separado con longitud fija. Los de hoy y los de días futuros no aparecen en claro en el DOM, data/, el archivo ni el sitemap; el juego solo descifra el del modo jugado para calcular las pistas, sin guardarlo, y lo revela al terminar la partida; el del otro modo nunca se descifra en el juego." (El resto del punto, "`npm run validar` lo comprueba. Ninguna herramienta imprime códigos.", igual.)

**`.claude/agents/`** (antes de delegar la tarea de cada agente):
- `cronista.md`: claves 3.4b de 15.9 (exactas: `caja.registro`, `caja.repetido`, 7.ª frase, "SAFE CRACKED", `instrucciones.cifras_caja` y `ejemplo_caja` en español); nada de "cifras repetidas".
- `agente-de-campo.md`: cifras distintas; solo se descifra el bloque del modo (`estado.bloque`), dentro de `aplicarIntento`; el repetido no descifra ni guarda; `aria-disabled`, nunca `disabled`, en las teclas.
- `perito-visual.md`: tecla desactivada, `#caja-aviso` sin cambiar el alto, R23 con 12 filas.
- `archivero.md`: `data/caja` v2 con dos bloques; `--regenerar` solo una vez, antes de publicar; nunca regenerar códigos v2; nunca imprimir códigos.
- `asuntos-internos.md`: criterios 438, 447, 453, 454, 461, 472, 473 y 477.

## 15.15 Riesgos

- **R63. Código descifrable desde la consola**: freno casual (D-22); quien lo haga solo se estropea su partida. Aceptado.
- **R64. Captura del resultado** **[3.4b]**: quien termina en Fácil o Normal puede publicar el código de 4 cifras de hoy; no dice nada del de Extremo, que es independiente (antes conservaba solo la quinta cifra). Aceptado.
- **R65. Partida en curso a medianoche**: si se recarga tras la medianoche, la partida de ayer se cierra como bloqueada con "Se acabó el turno" [3.4b]. Aceptado. Con la pestaña abierta, puede terminarse después de que la Action publique el código (D-288, **aceptado por el usuario**).
- **R66. Animación 3D en WebKit**: la puerta gira sobre un `div`, no dentro del SVG; si fallara, se cambia por un giro 2D (`scaleX`) sin tocar la lógica.
- **R67. Alto en 360x640 con 12 filas** [3.4b]: filas de 20 px como mínimo; si no cupiera con letra ampliada, se desplaza solo `#caja-registro` por dentro (reserva de R13).
- **R68. Coincidencias numéricas**: un número cualquiera de una página puede coincidir con un código (más con los de 4 cifras: 5 040 posibles); por eso `validar` solo comprueba la fuga de forma estructural (15.10.2) y la búsqueda de texto es un aviso.
- **R69. Partidas de prueba viejas** [3.4b]: los navegadores donde se probó la rama pueden guardar partidas de la 3.4 con pistas de los códigos viejos; se descartan si no cumplen la forma nueva y, por si acaso, se borran a mano antes de publicar (15.6.3). Ningún jugador real tiene datos de la caja.

## 15.16 Decisiones

D-263 a D-288 y DP-132 a DP-145 en `docs/DECISIONES.md` (2026-12-11). **[3.4b]** D-289 a D-305 y DP-146 a DP-150 (2026-12-11, "Cambio de reglas de La caja fuerte antes de publicar").
