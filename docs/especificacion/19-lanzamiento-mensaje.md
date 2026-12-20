# identifAI-it: especificación técnica, versión 3.9 · 19. Lanzamiento de Mensaje interceptado

Parte de la especificación **3.9** (índice en `docs/ESPECIFICACION.md`) [D-388]. Registra el lanzamiento del cuarto reto, **Mensaje interceptado / Intercepted message** (id `mensaje`), con los datos que dio el coordinador el 2026-12-20. No añade reglas de juego nuevas: activa las de 17, 18, 18c y 18d y documenta la opción `--inventar=N.P` de la herramienta (19.3).

**Sube versión (3.8 → 3.9)**: cambia lo que ve el jugador (la tarjeta 04 deja de estar «Próximamente», hay caso cada día, páginas de contenido y créditos con el cuarto reto).

**Manda sobre** todos los demás archivos donde digan que Mensaje interceptado está «próximamente», «sin fecha», «en preparación», que hay «tres retos activos» o que la rama va «sin merge a `main`» (lista en 19.2). **Sin cambios**: reglas, datos, almacenes y ofuscación de los cuatro retos; Images, Fact or Fake y La caja fuerte; hora de Madrid; anuncios; CSP. La **fase 3** (archivo público de Mensaje interceptado) sigue pendiente (19.4).

---

## 19.1 Estado del lanzamiento [D-388, D-389, D-390]

| Dato | Valor |
|---|---|
| Retos activos | **Cuatro**: Images, Fact or Fake, La caja fuerte y Mensaje interceptado. Ninguno «Próximamente» desde el 2026-12-21. |
| Mensaje n.º 1 | **2026-12-21** (00:00 de Madrid, `Europe/Madrid`) [D-388]. |
| Numeración | Propia: `n = numeroDeReto('mensaje', fechaMadrid)` = días desde el 2026-12-21 + 1. «Mensaje n.º N» / «Message No. N». No hay mensajes anteriores al n.º 1. |
| `js/diario.js` | `LANZAMIENTOS.mensaje = '2026-12-21'` y `SERIES.mensaje = 'mensajes'` (ya fijados). |
| Lote real | **14 días**: Mensaje n.º 1 a n.º 14, del 2026-12-21 al **2027-01-03**, en `data/mensajes/1.json` … `14.json` (versión 2, 17.2 y 18d.4), con sus fuentes en `fonts/mensajes/` y `fonts/OFL-noto.txt`. Revisado y certificado por el usuario (`--revisado`) [D-389]. |
| Día 1 | Se usó `--inventar=N.P` para cambiar un mensaje real por uno inventado (19.3) [D-390]. |
| Prueba local | `?probar=mensaje` queda cerrada (`pruebaMensaje` da `null` con `lanzado === true`, 18.1.2); se usa la previsualización normal `?fecha=` con los datos reales. |
| Rama | `feature/mensaje-datos`; se fusiona en `main` con el commit del lanzamiento (paso 9 de `docs/LANZAMIENTO-MENSAJE.md`). Sustituye a «sin merge a `main`» de 18, 18c y 18d. |

Desde la fecha, lo que 18.1.1 condicionaba al lanzamiento queda activo: tarjeta 04 con número y casos anteriores, contenido `solo-mensaje` publicado (y `sin-mensaje` retirado), créditos de Tatoeba, CLDR, Glottolog, Natural Earth, Wikidata y Noto, y `validar` con las reglas «con lanzamiento» de 18.11.4 punto 1. Antes del 2026-12-21 (con `?fecha=2026-12-20`), la tarjeta 04 sigue «Próximamente / Coming soon» con «Mensaje n.º 1 · 21 dic 2026» / «Message No. 1 · Dec 21, 2026».

## 19.2 Textos de la spec que quedan sustituidos

| Dónde | Decía | Pasa a |
|---|---|---|
| `ESPECIFICACION.md`, cabeceras de la 3.6, 3.7 y 3.8 | «La tarjeta sigue «Próximamente» y no hay fecha de lanzamiento», «Sigue sin fecha de lanzamiento y sin merge a `main`» | Histórico. Vale 19.1. |
| 15 (punto 2, tarjeta 04, criterio 456) y 16.4.2 | Tarjeta 04 `disabled` con «PRÓXIMAMENTE» | Tarjeta activa desde el 2026-12-21 (18.6.1); «Próximamente» solo antes de esa fecha. |
| 16 (`sin-casos`) | «ninguno de los tres retos tiene caso» | «ninguno de los cuatro retos tiene caso». |
| 17 (fase 1 y 17.1 «Lanzamiento») | «La tarjeta sigue «Próximamente»», «Se fija en la fase 2» | Fijado: `mensaje: '2026-12-21'`. |
| 17.6 (`npm run mensajes` sin fecha) | «no tiene fecha de lanzamiento: nada que proponer» | Ya hay fecha: propone los días siguientes al último publicado (n.º 15 en adelante). |
| 18.1.1 | «Sin fecha no se publica nada del reto» | Cumplido: datos y fecha en el mismo commit. Las reglas «sin lanzamiento» de 18.11.4 ya no se aplican. |
| 18.1.2 | Prueba con `?probar=mensaje` | Cerrada tras el lanzamiento. `PRUEBA_MENSAJE` y el lote de ejemplo siguen solo para los tests. |
| 18.4 | «`LANZAMIENTOS` y `SERIES`: sin entrada `mensaje`» | Con entrada (19.1). |
| 18c.10 y 18d | Contenido y «Cómo jugar» sin cambios hasta el lanzamiento | Publicado el contenido `solo-mensaje`. |
| 18, 18c y 18d | «sin merge a `main`» | Merge con el commit del lanzamiento. |

## 19.3 Herramienta: `npm run mensajes -- --inventar=N.P` [D-390]

Opción sobre la propuesta pendiente (como `--descartar=N.P`): cambia el mensaje real de la posición `P` (1 a 5) del Mensaje n.º `N` por uno **inventado** nuevo, con las reglas de 17.5 y la longitud objetivo de 18d.3.5, y rehace la página de revisión.
- Solo sobre un mensaje real de la propuesta pendiente; error si ya es inventado o si `N` o `P` no existen.
- **Máximo 2 inventados por día** tras el cambio; si se superaría, error y no cambia nada.
- Consola: solo recuentos y rutas (nunca textos, idiomas ni zonas, 17.6).
- Se usó en el día 1 del lote real antes de la certificación del usuario.

## 19.4 Lo que queda pendiente

1. **Fase 3: archivo público de Mensaje interceptado** (página por día o por mensaje, apartado en el índice del archivo, sitemap, créditos de cada frase publicada con `frasesDeFichas`, sección en `archivo.html`). Sin spec todavía: necesitará su propia sección y versión. Hasta entonces ningún mensaje, idioma, zona ni nota se publica en claro, tampoco de días terminados.
2. **Reponer el lote antes del Mensaje n.º 14 (2027-01-03)**: `npm run mensajes` (propone desde el n.º 15), revisión y certificación del usuario, `--revisado`, `npm run paginas`, `npm run creditos`, `npm run validar -- --estricto`. Sin lote nuevo, el 2027-01-04 la tarjeta sale «Sin caso hoy» (18.1.2, DP-178).
3. **Aviso de lote corto en `validar`** [DP-200]: con lanzamiento, aviso si quedan menos de 7 días publicados de Mensaje interceptado desde hoy (como el de Images y Fact or Fake, 4-datos.md). Si `validar.mjs` aún no lo hace, es la tarea 248.

## 19.5 Otros cambios registrados (sin cambio de comportamiento del juego)

- **Open Graph** [D-391]: `img/og/portada-en.png` y `portada-es.png` con el lema «Four daily challenges» / «Cuatro retos al día» (plantilla `herramientas/plantillas/og.html`, `npm run og`).
- **Aviso legal** [D-392]: `herramientas/contenido/{en,es}/aviso_legal.html` describe los cuatro retos. Sigue sin publicarse hasta activar los anuncios (13).
- **Preguntas frecuentes** [D-393]: su JSON-LD sigue siendo `Article` (no se crea `FAQPage`).
- **Pruebas de traducción** [D-394]: las pruebas de navegador de la traducción (criterios 574–582 y 604–606) corren solo en Chromium, como en D-377.

## 19.6 Criterios de aceptación (8.58)

610. `LANZAMIENTOS.mensaje === '2026-12-21'` y `SERIES.mensaje === 'mensajes'`; `numeroDeReto('mensaje', '2026-12-21') === 1`, `numeroDeReto('mensaje', '2027-01-03') === 14` y `numeroDeReto('mensaje', '2026-12-20') === null`.
611. Existen `data/mensajes/1.json` a `14.json`; `npm run validar -- --estricto` sin errores.
612. Con `?fecha=2026-12-20` (local): tarjeta 04 «Próximamente» con «Mensaje n.º 1 · 21 dic 2026» / «Message No. 1 · Dec 21, 2026»; con `?fecha=2026-12-21`, tarjeta activa con «Mensaje n.º 1» y la partida completa; con `?fecha=2027-01-04` sin lote nuevo, «Sin caso hoy».
613. Ninguna página generada contiene «tres retos», «three challenges», «llegará pronto» ni la tarjeta 04 desactivada (`tests/lanzamiento-mensaje.test.mjs`).
614. `?probar=mensaje` en local no cambia nada (se comporta como sin el parámetro).
615. `--inventar=N.P` cambia un real por un inventado en la propuesta, falla si el día pasaría de 2 inventados o si la posición ya es inventada, y no imprime textos, idiomas ni zonas.
616. Sitemap y archivo sin ninguna página de Mensaje interceptado (fase 3 pendiente).

## 19.7 Tareas (9.26)

| # | Tarea | Agente | Depende de | Estado |
|---|---|---|---|---|
| 247 | Spec 3.9, `DECISIONES.md` y `LANZAMIENTO-MENSAJE.md`. | inspector-jefe | — | Hecha. |
| 248 | Aviso de lote corto de Mensaje interceptado en `validar` (DP-200), si no existe; test. | archivero | 247 | Pendiente. |
| 249 | Reponer el lote (n.º 15 en adelante) antes del 2027-01-03, con la certificación del usuario. | archivero + usuario | — | Pendiente. |
| 250 | Spec de la fase 3 (archivo público de Mensaje interceptado). | inspector-jefe | pedido del usuario | Pendiente. |
| 251 | `CLAUDE.md` con el texto de 19.8 (requisito P20). | coordinador / usuario | 247 | Pendiente. |

## 19.8 Cambios fuera de `docs/` (requisito P20; no los aplica el inspector-jefe)

`CLAUDE.md` todavía dice «tres retos activos y uno próximamente», «aparece en la portada desactivado […] hasta su fecha de lanzamiento», «está en preparación: […] no tiene fecha de lanzamiento ni entrada en LANZAMIENTOS» y, en «Mensaje interceptado, lanzamiento», «aún no tiene fecha». Texto propuesto:
- Párrafo inicial: «Juego web diario (estilo Wordle) con cuatro retos: Images (…), Fact or Fake (…), La caja fuerte / The Safe (…) y Mensaje interceptado / Intercepted message (cada día 5 textos: el jugador señala en el mapamundi de dónde viene cada idioma o marca el sello «Falsificación» si es inventado).»
- Primera regla: «Cuatro retos, que el jugador elige en la portada: Images, Fact or Fake, La caja fuerte y Mensaje interceptado.» y «Mensaje interceptado empieza en el Mensaje n.º 1 = 2026-12-21.» (fuera la frase «está en preparación…»).
- «Mensaje interceptado, lanzamiento»: «Lanzado el 2026-12-21 (LANZAMIENTOS.mensaje). Lote real publicado del n.º 1 al n.º 14 (hasta el 2027-01-03); cada lote nuevo lo propone `npm run mensajes`, lo revisa y certifica el usuario y se publica con `--revisado`. `?probar=mensaje` queda cerrado. El archivo público del reto (fase 3) está pendiente: hasta entonces no se publica ningún mensaje en claro.»
- Portada: «cuatro tarjetas en cuadrícula 2x2 (Images, Fact or Fake, La caja fuerte y Mensaje interceptado)», sin «esta desactivada con «Próximamente» hasta su lanzamiento».
