# identifAI-it: especificación técnica

> **Versión 3.13, del 2026-12-23** [D-452]. Parte de la 3.12 y rediseña, a petición del usuario, **las pantallas de juego de La caja fuerte y Mensaje interceptado** (tanda 2) con el sistema común de la tanda 1: alcance común `#app[data-reto]` para los cuatro juegos [D-453], fondos de cámara acorazada y sala de escuchas, tokens y columna [D-454], **barra en las dos partidas con el menú y el logo activos** (sustituyen al «volver» de hoy) y EN/ES, ARCHIVO y CÓMO JUGAR desactivados [D-455, D-456], caja con panel «Caja n.º X · Modo», LED de intentos, registro enmarcado y teclado con cuerpo [D-457, D-458], mensaje con panel de radio (LED de puntos, barra hacia 5.000 y pista), ficha en papel, mapa enmarcado y casillas de puntos [D-459], composiciones R26 y R27 [D-460], pantallas de apoyo [D-461] y 5 textos nuevos [D-462]; reglas, datos, almacenes, animaciones, mapa, PNG, portada y los otros dos juegos sin cambios [D-463]; criterios 711–749 y tareas 290–299 [D-464]. Sin requisito en `CLAUDE.md`. Detalle en `docs/especificacion/23-rediseno-juegos-2.md`.
>
> **Cambios de la 3.12, del 2026-12-23** [D-429]. Parte de la 3.11 y rediseña, a petición del usuario, **las pantallas de juego de Imágenes y ¿Dato o Bulo?** (tanda 1; caja y mensaje en la tanda 2) con el estilo de 301juegodiario.com: fondo de escenario por juego en `img/ui/fondos/` [D-430, D-445], columna central de 900/940 px sin scroll [D-431], **barra superior común** con menú ☰, logo, idioma, ARCHIVO y CÓMO JUGAR, desactivada durante la partida [D-432 a D-436], paneles de madera, LED en Share Tech Mono, casillas y botones con cuerpo [D-437, D-438], mesa de luz y teletipo [D-439 a D-443], evento `VER_INSTRUCCIONES` y `textoLed` [D-435, D-440]; reglas, datos, almacenes, PNG, portada y páginas sin cambios [D-444, D-446]; criterios 670–710 y tareas 277–289 [D-447]. Sin requisito en `CLAUDE.md`. Detalle en `docs/especificacion/22-rediseno-juegos.md`.
>
> **Cambios de la 3.11, del 2026-12-22** [D-411]. Parte de la 3.10 y cambia, a petición del usuario, **Mensaje interceptado** y el **resultado de los cuatro juegos**: sin inventados ni sello desde el Mensaje n.º 4 (los n.º 1–3, versión 2, se juegan en modo heredado) y lote regenerado con `--rehacer-desde` [D-412 a D-414]; `data/mensajes/{n}.json` versión 3 con el bloque de pista [D-415]; **pista «Zona de búsqueda»** (círculo de 2.000 km con el centro a ≤ 1.200 km del origen de Glottolog, una por partida, a mitad de puntos, lupa en el PNG) [D-416 a D-418]; **barra de puntos hacia 5.000** con marcas, sellos de nivel y dorado en el pleno, que sustituye a la tira [D-419, D-420]; **porcentaje real de jugadores** con un Cloudflare Worker + D1 (`worker/`, `js/estadisticas.js`, `URL_ESTADISTICAS = null` hasta crear el servicio), CSP `connect-src` y privacidad condicionadas [D-421 a D-427]; margen de la ventana de 45 con 5 reales (+24 grupos) [D-428]; criterios 639–669 y tareas 261–276. Requisito P22 (21.17). Detalle en `docs/especificacion/21-mensaje-v2.md`.
>
> **Cambios de la 3.10, del 2026-12-22** [D-396]. Parte de la 3.9 y rediseña, a petición del usuario, la **portada con scroll** (estilo 301juegodiario.com): cuatro tarjetas apiladas con su color, ilustración SVG en línea, botón principal por estado («Empezar a analizar», «Ver resultado · 4/5», «Continuar») y botón ARCHIVO con la lista de casos anteriores de cada juego [D-397 a D-400]; cuenta atrás «Nuevos casos en», tres huecos de anuncio ocultos, fila de enlaces ampliada [D-401 a D-403]; texto estático desde `herramientas/contenido/{en,es}/portada.html` con intercambio de idioma sin recargar [D-404, D-405]; sin `FAQPage` [D-406]; excepciones de guías y enlaces externos en la portada (P21) [D-407]; criterios 617–638 y tareas 252–260. Las pantallas de juego siguen sin scroll. Requisito P21 (20.16). Detalle en `docs/especificacion/20-portada-301.md`.
>
> **Cambios de la 3.9, del 2026-12-20** [D-388]. Parte de la 3.8 (con el ajuste 3.8b) y registra el **lanzamiento de Mensaje interceptado**: cuatro retos activos, Mensaje n.º 1 = 2026-12-21 (00:00 de Madrid) con numeración propia, `LANZAMIENTOS.mensaje` y `SERIES.mensaje` fijados en `js/diario.js` y lote real de 14 días (n.º 1 a 14, hasta el 2027-01-03) certificado por el usuario [D-388, D-389]; opción `--inventar=N.P` de `npm run mensajes` [D-390]; Open Graph, aviso legal, FAQ y pruebas [D-391 a D-394]; DP-193 a DP-199 cerradas por defecto [D-395]; criterios 610–616 y tareas 247–251. Lo que en las secciones 15 a 18d decía «próximamente», «sin fecha», «en preparación» o «sin merge a `main`» queda sustituido (19.2). La fase 3 (archivo público de Mensaje interceptado) sigue pendiente. Requisito P20 (19.8). Detalle en `docs/especificacion/19-lanzamiento-mensaje.md`.
>
**Cambios de la 3.8, del 2026-12-19** [D-364]. Parte de la 3.7 y añade, a petición del usuario, la **traducción en la revelación de Mensaje interceptado**: solo textos reales cuyas frases tienen traducción de Tatoeba al inglés y al español, directa o por un idioma intermedio (enlaces por pareja de idiomas, 2 saltos como máximo) [D-365 a D-367], un tercer bloque ofuscado por mensaje en `data/mensajes/{n}.json` versión 2 [D-368], botón «Ver traducción» / «Show translation» con su crédito y frase fija en los inventados [D-369], letra ajustada automáticamente sin desplazamiento [D-370], no fugas, revisión, créditos y «Cómo jugar» sin cambios hasta el lanzamiento [D-371 a D-374], decisiones cerradas de la fase 2 [D-376], criterios 555–585 y tareas 232–244. Sigue sin fecha de lanzamiento y **sin merge a `main`**. Requisito previo P18 (18c.16). Detalle en `docs/especificacion/18c-traduccion-revelacion.md`.
>
> **Ajuste 3.8b, del 2026-12-19** [D-378] (sin subir versión). Decisión del usuario: la **traducción de Mensaje interceptado es opcional**: vuelve la elegibilidad de 17.5.2 (se retiran `sin_traduccion`, DP-190 y DP-191) [D-379], traducción por lengua que puede faltar y informe sin regla de parada con el % de mensajes con traducción [D-380], fragmentos traducibles de 60–250 grafemas y hasta 5 frases [D-381], prioridad de la traducción al elegir el fragmento [D-382], bloque con lenguas `null` [D-383], «Sin traducción disponible» en la revelación [D-384], crédito agrupado por autor [D-385], criterios 586–609 y tareas 245–246 (y 235–244 enmendadas). Requisito previo P19 (18d.10). Detalle en `docs/especificacion/18d-traduccion-opcional.md`.
>
**Cambios de la 3.7, del 2026-12-18** [D-348]. Parte de la 3.6 y añade, a petición del usuario, la **fase 2 de Mensaje interceptado** (interfaz): prueba solo en local con `?probar=mensaje&fecha=AAAA-MM-DD` y el lote de 7 días de `npm run mensajes -- --ejemplo` en `capturas/mensajes/ejemplo/` [D-350], nada del reto publicado sin fecha de lanzamiento [D-349], pantallas, estados y eventos (`cargando` del mapa, `mensaje` con fases `responder` y `revelacion`) y la regla de salir más de 3 s [D-351, D-352], mapamundi Natural Earth 1 en canvas con zoom, punto válido más cercano y línea geodésica [D-353, D-354, D-361], revelación [D-355], almacenes `identifaiit.mensaje.v1` e `identifaiit.mensaje.archivo.v1` [D-356], resultado y PNG con fichas por tramo [D-357], créditos de Tatoeba en cada revelación [D-358], `validar` [D-359], criterios 518–554 y tareas 217–231. Sigue sin fecha de lanzamiento y **sin merge a `main`**. Requisito previo P17 (18.16). Detalle en `docs/especificacion/18-mensaje-interfaz.md`.
>
**Cambios de la 3.6, del 2026-12-14** [D-319]. Parte de la 3.5 y añade, a petición del usuario, el **cuarto reto, Mensaje interceptado / Intercepted message** (id `mensaje`), en fases. La **fase 1** (solo datos y herramientas, sin interfaz) define `data/mapa.json`, `data/mensajes/{n}.json` (indexados por número), `fonts/mensajes/`, `js/mensaje.js` (geodesia, puntuación y ofuscación), el banco privado en `privado/mensajes/`, `npm run mensajes` con página de revisión y `--revisado`, y `validar` [D-320 a D-335]. La tarjeta sigue «Próximamente» y no hay fecha de lanzamiento. Requisito previo P16 (`_decisiones-mensaje.md`, parte 3). Detalle en `docs/especificacion/17-mensaje-interceptado.md`.
>
**Cambios de la 3.5** [D-306]. Parte de la 3.4 y cambia, a petición del usuario: **numeración propia por juego** (Images y Fact or Fake comparten; La caja fuerte empieza en la Caja n.º 1 = 2026-12-12; Mensaje interceptado tendrá la suya) [D-307, D-308], **portada sin franja del caso del día ni numeración de expedientes**, con el número de cada reto sobre su título [D-309, D-310], **casos anteriores dentro de cada juego** (`?reto=R&caso=N`) [D-311], almacenes, compartir y **archivo público** con una sola página para las cajas [D-312 a D-315]. Requisito previo P15 (16.13). Detalle en `docs/especificacion/16-numeracion-por-juego.md`.

**Cambios de la 3.4 (con la corrección 3.4b, cifras distintas y dos códigos por día, D-289 a D-305), del 2026-12-11** [D-263]. Parte de la 3.3 y añade, a petición del usuario, un **tercer reto diario, La caja fuerte / The Safe** (id `caja`): código de 4 o 5 cifras con pistas estilo Mastermind (● en su sitio, ◐ en otro sitio, ○ no está), modos Fácil, Normal y Extremo, notas, animaciones, racha y estadísticas propias (`identifaiit.caja.v1`; casos anteriores en `identifaiit.caja.archivo.v1`), casos anteriores desde el Caso #1 y el código de cada día terminado en el archivo público; datos nuevos `data/caja/AAAA-MM.json` (códigos generados con `crypto` por `herramientas/caja.mjs`, ofuscados con longitud fija); y una **portada con cuatro tarjetas** en 2x2 (la cuarta, Mensaje interceptado, desactivada con «Próximamente») [D-264 a D-280]. Images y Fact or Fake no cambian. Requisito previo P13 (texto de `CLAUDE.md` en 15.14). Detalle en `docs/especificacion/15-caja-fuerte.md`.

**Cambios de la 3.3, del 2026-12-10** [D-252]. Parte de la 3.2 y cambia, a petición del usuario: la **portada** (sin "Choose your case file" ni aviso de medianoche; etiqueta "TODAY'S CASE: No. N · tema" que no es botón y, a su derecha, el botón "Play past cases ▾" con la lista de casos) [D-253]; el **modo de 1 s**, que se llama Extreme / Extremo (id interno `perro` sin cambios) [D-254]; y **compartir**, que genera en el navegador un PNG de 1080x1080 y lo comparte con "Can you beat it? {url}", o lo descarga y copia el texto [D-255 a D-260]. Sin cambios de estados, datos ni almacenes. Detalle en `docs/especificacion/14-portada-extremo-compartir.md`. **[Sustituido por la 3.5 (16.4, D-309, D-311): la portada ya no tiene el botón «Play past cases ▾»; los casos anteriores se eligen dentro de cada juego.]**

**Cambios de la 3.2, del 2026-11-02** [D-220]. Parte de la 3.1 y añade, a petición del usuario, **jugar desde el juego los casos de días ya terminados**: la etiqueta "Case #N · tema" de la portada pasa a ser un desplegable con la lista de casos (hoy y los anteriores), `?caso=N`, modo archivo con las mismas reglas, una vez por reto y caso, resultado guardado en `identifaiit.archivo.v1` sin tocar la racha, y compartir con "(archive)" / "(archivo)". Los datos no cambian de formato y el tema no es secreto (sigue en claro, D-231); lo que no puede filtrarse de hoy ni de días futuros son las respuestas, los prompts, las verdades y las afirmaciones. Al jugar un caso anterior, el contenido ofuscado solo se descifra del caso que se juega. Atrás del navegador, estando en un caso anterior, vuelve al de hoy (D-232). Detalle en `docs/especificacion/12-casos-anteriores.md`.

**Cambios de la 3.1, del 2026-11-01** [D-205]. Parte de la 3.0 y cambia, por decisión cerrada del usuario el día del lanzamiento, una regla del juego: **el día cambia para todo el mundo a la vez a las 00:00 hora de España** (zona `Europe/Madrid`, con su horario de verano e invierno), no a la medianoche local de cada jugador. Afecta a la fecha del caso (`fechaMadrid` sustituye a `fechaLocal`), al almacén, la racha y el compartir (sin cambios de forma), a la cuenta atrás y al cambio de día en vivo, al archivo (`ultimoDiaArchivable` sin el margen de UTC−12), a la GitHub Action (dos `cron` y comprobación de la hora de Madrid) y a los textos que hablan del cambio de día. Detalle en `docs/especificacion/11-hora-espana.md`. Registra además el lanzamiento (2026-11-01, 7 casos) y el cierre del modo prueba [D-213].

**Cambios de la 3.0, del 2026-10-29** [D-151]. Parte de la 2.1 (con los ajustes D-131 a D-150, todos sin subir versión) y añade, por decisión cerrada del usuario, una portada nueva, una pantalla de instrucciones por reto y el juego en dos idiomas:
- **Portada nueva** [D-152]: logo y lema arriba, selector de idioma EN | ES a la derecha; "Case #N" con el tema (en modo prueba, el tema es un desplegable que elige el día); "Choose your case file" y dos tarjetas grandes (Images y Fact or Fake) que son botones enteros, con ilustración CSS, expediente, nombre, frase, estado y "Open file" + icono de flecha; pie con "New cases every day at midnight." y Credits. Sin modos, sin reglas, sin racha y **sin Cómo jugar** en la portada. **[Sustituido por la 3.5 (16.4, D-309): ya no hay «expediente 0N/04» en las tarjetas ni franja del caso del día en la portada; el número del caso/caja va sobre el título de cada tarjeta.]**
- **Pantalla `instrucciones`** [D-153]: carpeta de cartón abierta con dos páginas (briefing con 4 pasos a máquina; a la derecha, los modos de Images como casillas o las normas de Fact or Fake con una ficha de ejemplo) y el botón "Open the case". El modo se elige aquí. El intento se sigue gastando al empezar (Images, al terminar la cuenta atrás; Fact or Fake, al pulsar "Open the case"), nunca al ver las instrucciones.
- **Dos idiomas** [D-154 a D-161]: inglés americano y español de España. Primera visita según el navegador, después la elección guardada (`identifaiit.idioma`), y `?lang=es|en` la fuerza. Cambian textos, temas, afirmaciones, verdades, detalles, prompts, créditos y texto de compartir. **El intento, la racha y el progreso son comunes a los dos idiomas.** Nombres en español: Imágenes (REAL / IA, teclas R e I), ¿Dato o Bulo? (DATO / BULO, teclas D y B) y modos Investigador, Normal y Sabueso.
- **Datos**: `data/calendario.json` **versión 5** (tema y fichas por idioma) y `data/facts/AAAA-MM.json` **versión 2** (tema, afirmaciones y aclaraciones por idioma, en el mismo archivo) [D-157, D-158]. El almacén `identifaiit.v3` no cambia de forma [D-154].
- **Anti-trampas**: las palabras prohibidas incluyen ahora `dato`, `bulo`, `falso`, `falsa`, `verdadero` y `verdadera` [D-160].
- **Sin cambios**: reglas de cada reto, ausencia de más de 3 s, ofuscación (algoritmo), lanzamiento, almacén, rachas, tablón de resultado, revelación y `ya-jugado`.

La especificación se reparte en varios archivos de `docs/`, que forman un único documento con la misma versión [D-91, D-114, D-130, D-163]:

| Archivo | Secciones |
|---|---|
| `docs/ESPECIFICACION.md` (este) | 0. Glosario y estructura · 1. Pantallas y estados · 2. Contrato HTML/CSS (ya en la 3.0) |
| `docs/especificacion/3-modulos.md` | 3. Módulos JS (ya en la 3.0) |
| `docs/especificacion/4-datos.md` | 4.1–4.6 Datos y herramientas de Images y del lanzamiento · 5 · 6 · 7, **tal como en la 2.1** |
| `docs/especificacion/4b-facts.md` | 4.7–4.14 Datos y herramientas de Fact or Fake, **tal como en la 2.1** |
| `docs/especificacion/4c-idiomas.md` | **[3.0]** 4.15–4.24: datos bilingües (calendario v5, `data/facts/` v2, semillas por idioma), entrada en español, importadores, `validar`, créditos bilingües y cambios de 5, 6 y 7. **Manda sobre `4-datos.md` y `4b-facts.md` donde difieran.** |
| `docs/especificacion/8-criterios.md` y `8b-criterios-3.0.md` | 8. Criterios de aceptación (los de la 3.0, cambiados y nuevos 241–290, en 8b) |
| `docs/especificacion/9-tareas.md` y `9b-tareas-3.0.md` | 9. Plan de tareas (las fases 2 a 6 de la 3.0, tareas 89–104, en 9b), riesgos y cambios fuera de `docs/` |
| `docs/especificacion/10-paginas-seo.md`, `8c-criterios-paginas.md` y `9c-tareas-paginas.md` | **10.** Páginas para buscadores, archivo de casos y hueco de anuncios: direcciones `/en/` y `/es/`, raíz, generador `herramientas/paginas.mjs`, SEO, archivo, GitHub Action, créditos, imagen OG, contenido y legales, página `404.html`; criterios 291–337 y tareas 105–130. Anexo de la 3.0 **sin subir versión** [D-171]. **Manda sobre 0.2, 2.1, 2.3 (pie de la portada), 2.4, 2.7, 3.7, 4.4.2, 4.5/4.23 y 4.22 donde difieran.** |
| `docs/especificacion/11-hora-espana.md` | **[3.1] 11.** Día común en hora de España: `fechaMadrid`, `medianocheMadrid` y `msHastaMedianocheMadrid`, dónde se usa la fecha de Madrid, cuenta atrás y vigía de medianoche, archivo y Action, textos afectados, registro del lanzamiento, criterios 338–357 (8.50), tareas 131–141 (9.18), riesgos R38–R42 y cambios de `CLAUDE.md` (P9). **Manda sobre todos los demás archivos donde difieran** (lista exacta al principio de 11). Los archivos que siguen diciendo "3.0" o "2.1" en su título forman parte de la 3.1 sin más cambios que los que indica 11. |
| `docs/especificacion/12-casos-anteriores.md` | **[3.2] 12.** Jugar casos anteriores desde el juego: reglas, datos sin cambio de formato (tema en claro), carga, `?caso=N` e historial, estados y eventos (`ELEGIR_CASO`, `archivo`), desplegable `dialog#casos` (lista y hoja, R22), almacén `identifaiit.archivo.v1`, compartir de archivo, idioma y medianoche, anti-trampas, textos, criterios 358–386 (8.51), tareas 142–149 (9.19), riesgos R43–R47 y cambios de `CLAUDE.md` (P10, aplicado el 2026-11-02, D-231). **Manda sobre los demás archivos donde difieran** (lista exacta al principio de 12), salvo la sección 11 en lo que es "qué día es hoy". |
| `docs/especificacion/13-adsense.md` | **13.** Preparación de Google AdSense (anexo de la 3.2 **sin subir versión**, D-237): fases, `herramientas/adsense.json`, metaetiqueta `google-adsense-account` y `ads.txt` solo con código de editor, privacidad y cookies en futuro, aviso legal preparado en `herramientas/contenido/{en,es}/aviso_legal.html` y su condición de publicación, enlace de consentimiento inactivo, comprobación del mensaje de consentimiento superpuesto, criterios 387–407 (8.52), tareas 150–157 (9.20), riesgos R48–R56 y cambios de `CLAUDE.md` (P11). **Manda sobre 10.2, 10.5.3, 10.6, 10.7.1, 10.7.4, 10.12 (puntos 9, 10 y 12), 10.13, 10.14 y 10.18 donde difieran.** |
| `docs/especificacion/14-portada-extremo-compartir.md` | **[3.3] 14.** Portada con botón de casos anteriores, modo Extremo e imagen PNG para compartir: contrato y composición (R8 3.3, R22), textos (`tarjeta`, `compartir.texto_png`), `compartir.js` (`datosTarjeta`, `dibujarTarjeta`, `crearPng`, `compartirPng`), CSP, criterios 408–432 (8.53), tareas 158–165 (9.21), riesgos R57–R62 y cambios de `CLAUDE.md` (P12, aplicado el 2026-12-10). **Manda sobre los demás archivos donde difieran** (lista exacta al principio de 14). |
| `docs/especificacion/15-caja-fuerte.md` | **[3.4] 15.** La caja fuerte y portada con cuatro retos: reglas, `data/caja/` (formato, ofuscación, generación con `crypto`), pistas, pantalla y eventos de `caja`, `js/caja.js` y cambios de `juego.js`, `almacen.js`, `compartir.js` y `main.js`, almacenes `identifaiit.caja.v1` e `identifaiit.caja.archivo.v1`, contrato HTML (portada 2x2, R8 3.4, regla nueva R23, animaciones), compartir (PNG con registro de pastillas), textos, `paginas.mjs` y `validar.mjs`, criterios 433–477 (8.54), tareas 166–189 (9.22), riesgos R63–R68 y cambios de `CLAUDE.md` (P13). **Manda sobre los demás archivos donde difieran** (lista exacta al principio de 15). |
| `docs/especificacion/16-numeracion-por-juego.md` | **[3.5] 16.** Numeración por juego (`LANZAMIENTOS`, `data/caja` v3), portada sin expedientes, casos anteriores dentro de cada juego (`?reto=R&caso=N`), almacenes, compartir y archivo público (página única de la caja), criterios 478–498 y tareas 190–201. **Manda sobre la 15, la 14, la 12 y la 10 donde difieran.** |
| `docs/especificacion/17-mensaje-interceptado.md` | **[3.6] 17.** Mensaje interceptado, fase 1: reglas, `data/mensajes/{n}.json` y ofuscación, ficha, `data/mapa.json`, `fonts/mensajes/`, zonas (CLDR ∪ Glottolog), `js/mensaje.js` (geodesia, puntuación, vectores G1–G16), banco privado y descargas, `npm run mensajes` (selección, inventados, revisión, `--revisado`, `--ejemplo`), `validar`, créditos y licencias, lo que fija para las fases 2 y 3, criterios 499–516 y tareas 202–216. **Manda sobre los demás archivos solo en lo que toca a Mensaje interceptado.** |
| `docs/especificacion/18-mensaje-interfaz.md` | **[3.7] 18.** Mensaje interceptado, fase 2 (interfaz): lanzamiento y prueba local, reglas de la partida, estados y eventos, `js/mensaje.js` (punto más cercano, tramos, transición), `js/mapa.js` (Natural Earth 1, vista, canvas), contrato HTML/CSS y composición R24, almacenes, textos, compartir, créditos, herramientas (`--ejemplo`, `paginas`, `creditos`, `validar`), criterios 518–554, tareas 217–231, riesgos R76–R84 y cambios de `CLAUDE.md` (P17). **Manda sobre los demás archivos solo en lo que toca a Mensaje interceptado** (lista exacta al principio de 18). |
| `docs/especificacion/18c-traduccion-revelacion.md` | **[3.8] 18c.** Mensaje interceptado, traducción en la revelación: enlaces de Tatoeba (directa y por cadena), elegibilidad e informe del margen de 45, bloque `traducciones[i]` y `data/mensajes` versión 2, estado y evento `MENSAJE_TRADUCCION`, contrato y crédito, ajuste automático de letra (sustituye a R13), no fugas, revisión, créditos, contenido sin cambios hasta el lanzamiento, decisiones cerradas de la fase 2, criterios 555–585, tareas 232–244, riesgos R85–R89 y cambios de `CLAUDE.md` (P18). **Manda sobre 17 y 18 solo en lo que toca a las traducciones** (lista exacta al principio de 18c). |
| `docs/especificacion/18d-traduccion-opcional.md` | **[3.8b] 18d.** Mensaje interceptado, traducción opcional: elegibilidad de 17.5.2 sin traducción, informe con el % de mensajes traducidos y el margen de 45, rango de traducción y elección del fragmento, fragmentos traducibles de 60–250 grafemas y hasta 5 frases, bloque con lenguas `null`, estados de la revelación y «Sin traducción disponible», crédito agrupado, criterios 586–609, tareas 245–246 y enmiendas de 235–244, riesgos R90–R93 y cambios de `CLAUDE.md` (P19). **Manda sobre 18c solo en lo que difiere.** |
| `docs/especificacion/19-lanzamiento-mensaje.md` | **[3.9] 19.** Lanzamiento de Mensaje interceptado: estado (cuatro retos, Mensaje n.º 1 = 2026-12-21, lote real n.º 1–14 hasta el 2027-01-03, `LANZAMIENTOS`/`SERIES`), textos sustituidos de 15–18d, `--inventar=N.P`, pendientes (fase 3, reposición del lote, aviso de `validar`), Open Graph, aviso legal y FAQ, criterios 610–616, tareas 247–251 y cambios de `CLAUDE.md` (P20). **Manda sobre todos los demás archivos donde digan que Mensaje interceptado está próximamente, sin fecha o en preparación.** |
| `docs/especificacion/20-portada-301.md` | **[3.10] 20.** Portada con scroll: regla nueva (la portada desliza, el juego no), estructura y contrato (tarjetas, SVG en línea, estados del botón, ARCHIVO, cuenta atrás, huecos de anuncio, fila de enlaces), R8 (3.10), `botonTarjeta`, cambios de main.js, texto estático `portada.html` (tipo `bloque`, `section` + `template`), JSON-LD, cifras verificadas, conflictos con reglas existentes, generador y `validar`, textos, criterios 617–638, tareas 252–260, riesgos R94–R101 y cambios de `CLAUDE.md` (P21). **Manda sobre todas las versiones de R8 y sobre 1.1, 2.3, 10.1.1, 10.5, 13.8, 13.9, 14.1, 15.7.1, 16.4 y 18 en lo que toca a la portada.** |
| `docs/especificacion/21-mensaje-v2.md` | **[3.11] 21.** Mensaje interceptado v2 y porcentaje de jugadores: retirada de inventados y modo heredado (n.º 1–3), regeneración desde el n.º 4 (`--rehacer-desde`, versión 3), margen de la ventana de 45, pista (datos, no fugas, partida, estado, almacén, mapa, teclado, PNG), revisión, barra de puntos (estructura, animación, tamaños), servicio de estadísticas (Worker + D1, endpoints, valor, percentil, límite por IP, id, cuándo se envía, estructura, URL), CSP y privacidad, conflictos, criterios 639–669, tareas 261–276, riesgos R102–R109, guion de Cloudflare y cambios de `CLAUDE.md` (P22). **Manda sobre 17, 18, 18c, 18d, 19 y 20.6.3 en lo que toca a inventados, sello, tira, pista y formato del archivo, y sobre 0.1 (D-29) y la CSP en lo que toca al servicio de estadísticas.** |
| `docs/especificacion/22-rediseno-juegos.md` | **[3.12] 22.** Rediseño visual de las pantallas de juego, tanda 1 (Imágenes y ¿Dato o Bulo?): alcance y lo que queda para la tanda 2, fondos (`img/ui/fondos/`, optimización y peso), columna central, barra superior y menú (`#barra-juego`, `dialog#menu-juego`, bloqueo en la partida), sistema visual (tokens, marco, LED, casillas, botones), Share Tech Mono, `VER_INSTRUCCIONES` y `textoLed`, DOM nuevo de `#pantalla-caso` (mesa de luz, teletipo) con los ids que se conservan, composición R25, instrucciones/resultado/ya jugado con el alcance T1, anti-trampas, textos (grupo `juego`), criterios 670–710, tareas 277–289 y riesgos R110–R116. **Manda sobre 1.1, 2.3, 2.5 y 2.6 solo con `data-reto` `imagenes` y `afirmaciones`.** |
| `docs/especificacion/23-rediseno-juegos-2.md` | **[3.13] 23.** Rediseño visual de las pantallas de juego, tanda 2 (La caja fuerte y Mensaje interceptado): alcance común para los cuatro juegos y plan seguro, fondos y tokens, barra parcial y menú en las partidas, cabeceras retiradas, DOM nuevo de `#pantalla-caja` y `#pantalla-mensaje` con los ids que se conservan, estilo (LED, registro, teclado con cuerpo, panel de radio, ficha, mapa, casillas), composiciones R26 y R27, lógica mínima de main.js, pantallas de apoyo, anti-trampas, textos (5 claves de `juego`), medidas copiadas de los bocetos, criterios 711–749, tareas 290–299 y riesgos R117–R122. **Manda sobre 15.7.3 (salvo las animaciones), 15.7.4, 18.6.3, 18.6.4, 18.6.6, 21.8.4 y lo de 22 que dejaba caja y mensaje como estaban.** |

Este documento es la fuente de verdad técnica. Si algo no está aquí, no se inventa: se pregunta o se registra en `docs/DECISIONES.md`. Las reglas de `CLAUDE.md` prevalecen: **la 3.0 contradice varias** (interfaz solo en inglés, Cómo jugar desplegable, teclas, palabras prohibidas, `facts.txt`, prompt `.en.txt` como único usado). Hasta que el usuario actualice `CLAUDE.md` con el texto de 9.6 (requisito **P7**, DP-64), nadie implementa las tareas que cambian lo que ve el jugador (fases 3 a 5). La sección 10 (páginas para buscadores) contradecía además `CLAUDE.md` en rutas absolutas de metadatos, archivo publicado en claro, estructura y scroll de las páginas de contenido: el usuario aplicó el texto de 9.15 en `CLAUDE.md` el 2026-10-30 (requisito **P8**, D-186), con la excepción exacta de las cuatro direcciones de las guías (D-187) y `404.html` con URL absolutas (D-196). Falta el cambio de `.claude/` (9.16) antes de delegar la primera tarea de cada agente afectado. **[3.1]** La sección 11 contradice "El día cambia a medianoche, hora local." y la descripción del archivo y de la Action de `CLAUDE.md`: hasta que el usuario aplique el texto de 11.11 (requisito **P9**), nadie implementa las tareas 131 a 139. **[3.2]** La sección 12 contradice en `CLAUDE.md` la carga "solo del mes en curso", el intento solo del día y la etiqueta de la portada: el usuario aplicó el texto de 12.15 en `CLAUDE.md` el 2026-11-02 (requisito **P10**, D-231), así que las tareas 142 a 146 pueden empezar. **[3.3]** La sección 14 contradecía en `CLAUDE.md` el nombre del modo de 1 s, la etiqueta-desplegable de la portada y el botón Compartir: el texto de 14.8 se aplicó en `CLAUDE.md` el 2026-12-10 (requisito **P12**, D-252). **[3.4]** La sección 15 contradice en `CLAUDE.md` el número de retos, la portada, el resultado, el texto compartido, el archivo, la estructura y las normas anti-trampas: hasta que se aplique el texto de 15.14 (requisito **P13**), nadie implementa las tareas 167 a 175.

Las marcas **[D-nn]** remiten a `docs/DECISIONES.md`. La versión solo sube cuando cambia el comportamiento del juego [D-44].

## 0. Glosario, convenciones y estructura

| Término | Significado |
|---|---|
| Reto | Juego diario independiente. Ids internos: `imagenes` ("Images" / "Imágenes") y `afirmaciones` ("Fact or Fake" / "¿Dato o Bulo?") [D-98, D-121, D-155]. |
| Idioma | `en` (inglés americano, `en-US`) o `es` (español de España, `es-ES`) [D-154]. `IDIOMAS = ['en', 'es']`, por defecto `en`. Solo cambia lo que se muestra: nunca entra en la clave de partida, en el almacén de progreso ni en `n`. |
| Caso del día | Las 5 pruebas de un reto en una fecha. Tiene un número `n` (Case #n), **común a los dos retos** (días desde el lanzamiento + 1) [D-99], y un **tema común** a los dos retos [D-123], con un texto por idioma [D-157]. |
| Lanzamiento | Fecha ISO del Caso #1 de los dos retos, o `null`. Vive solo en `data/calendario.json` y solo se cambia con `npm run lanzamiento` [D-95]. **[3.1]** `2026-11-01` [D-213]. |
| Tema | Asunto común de las pruebas de un día: `{en, es}`. En inglés sale del nombre de la carpeta de entrada; en español, de `tema.es.txt` [D-159]. No revela la verdad [D-52, D-53]. |
| Prueba | Cada uno de los 5 elementos del caso, índice `i` de 0 a 4. En Images es una imagen; en Fact or Fake, una **afirmación**. |
| Afirmación | Frase única que el jugador juzga (campo `claim`), de 1 a 140 caracteres, en cada idioma [D-124, D-159]. |
| Aclaración | La frase con la verdad (`truth`, 1 a 160) y sus **detalles** (`details`, 0 a 3, de 1 a 80). Solo se revela tras responder [D-126]. |
| Verdad | `0` = auténtica (foto real; FACT / DATO), `1` = generada (IA; FAKE / BULO). Una sola por prueba, común a los dos idiomas. Solo en memoria y ofuscada en los datos [D-122]. |
| Voto | `"autentica"` o `"generada"`, igual en los dos retos y los dos idiomas. Teclas [D-156]: Images R e I (los dos idiomas); Fact or Fake F y K en inglés, D y B en español. |
| Código de resultado | `A` acierto, `F` fallo, `-` pendiente. En Fact or Fake, una ausencia de más de `OCULTA_MAX_MS` da `F` [D-101, D-115]. |
| Mensaje final | Frase del resultado según los aciertos (0 a 5), por reto y por idioma: `TEXTOS[idioma].final.mensajes` (Images) y `.mensajes_afirmaciones` [D-134, D-138]. |
| Ausencia | Solo Fact or Fake: tramo seguido con la pestaña oculta durante una pregunta pintada y sin responder; fallo si dura más de `OCULTA_MAX_MS = 3000` ms, medido al volver [D-115]. |
| Sellado | Solo Images (`normal` y `perro`): al agotarse la observación la imagen se tapa y se responde sin límite [D-77]. |
| Ficha | Lo que se revela tras responder, en el idioma del jugador. Images: prompt o "Real photograph" / "Fotografía real" [D-85, D-157]. Fact or Fake: `{aclaracion, detalles}`. Siempre ofuscada y rellenada. |
| Instrucciones | Pantalla intermedia de cada reto entre la portada y la partida [D-153]. Verla no gasta el intento. |
| Tarjeta | `article#afirmacion` de la partida de Fact or Fake [D-126]. No confundir con las tarjetas de reto de la portada (`button.reto`). |
| Fecha ISO | `AAAA-MM-DD`. **[3.1]** La fecha del juego es la fecha civil de **Madrid** (`Europe/Madrid`), la misma para todos los jugadores, calculada con `fechaMadrid` (11.2), nunca con la hora local del jugador [D-205, D-206]. |
| Mes de datos | `AAAA-MM`: el de un día `n` es `mesDeNumero(lanzamiento, n)`; el juego normal carga `data/facts/{mesDeFecha(fecha efectiva)}.json` y el modo prueba, todos [D-117]. |
| Modo | Solo Images: `investigador` (sin límite), `normal` (3000 ms), `perro` (1000 ms) [D-81]. Nombres visibles: Investigator / Investigador, Normal, **[3.3] Extreme / Extremo** (antes Bloodhound / Sabueso; el id sigue siendo `perro`, D-254). Se elige en `instrucciones` [D-153]. |
| Previsualización | Solo en `localhost`, `127.0.0.1` o `[::1]`: `?fecha=` fija la fecha efectiva y no se guarda nada (salvo el idioma, D-154) [D-68]. |
| Modo prueba | Con `?prueba=1` y `PRUEBAS_ABIERTAS = true`: desplegable de día en la portada, almacén en memoria (salvo el idioma), todos los meses de `data/facts/` [D-70, D-110, D-117, D-152]. **[3.1]** Cerrado desde el lanzamiento (`PRUEBAS_ABIERTAS = false`) [D-213]. |
| Fecha efectiva | La de la previsualización; si no, la del día elegido en modo prueba (`fechaDelDia(lanzamiento ?? FECHA_BASE_PRUEBA, n)`); si no, **[3.1]** `fechaMadrid(new Date())` [D-207]. |

### 0.1 Convenciones obligatorias

- **Palabras prohibidas** [D-53, D-160]: `real`, `ia`, `ai`, `fake`, `dato`, `bulo`, `falso`, `falsa`, `verdadero` y `verdadera` no pueden aparecer en ids, clases, atributos `data-*` (nombres ni valores), nombres de archivo, rutas ni `alt` de nada publicado, ni en el `tema` de ningún día **en ningún idioma**.
  - Se comprueban **por palabra completa** sin distinguir mayúsculas (`contienePalabraProhibida` de `herramientas/temas.mjs`). Única excepción literal: `identifAI-it` [D-23]. `datos`, `data`, `facts`, `verdad` (de `data-verdad`, excepción de `CLAUDE.md`), `afirmaciones`, `aclaracion` y `detalles` no son palabras prohibidas (no son palabra completa de la lista).
  - Por esta regla, las clases `.dato`, `.dato-etiqueta`, `.dato-valor` y `.dato-ambar` del resultado pasan a `.cifra`, `.cifra-etiqueta`, `.cifra-valor` y `.cifra-ambar` [D-160].
  - El texto visible ("REAL", "AI", "IA", "FACT", "FAKE", "DATO", "BULO", "Fact or Fake", "¿Dato o Bulo?", "Real photograph", "Fotografía real", los lemas) no es un nombre ni una ruta. Fichas, afirmaciones y aclaraciones nunca aparecen en claro en lo publicado, en ningún idioma.
  - En `entrada/` (no publicada) sí aparecen `ia/`, `real/` y `answer: fact|fake`.
- Los ids aleatorios de imagen (10 caracteres) se comprueban además por subcadena (con la lista ampliada).
- La verdad y el voto se nombran siempre `autentica`/`generada` (o `0`/`1`) en código, datos y marcado, en los dos retos [D-02, D-122].
- Rutas siempre relativas y sin `/` inicial.
- **Ninguna petición a dominios externos** [D-29]. Fact or Fake no tiene enlaces externos [D-126].
- Los textos visibles salen de `js/textos.js`, del idioma activo (`TEXTOS[idioma]`) [D-155]. Únicas excepciones fijas en el HTML: los rótulos "EN" y "ES" del selector y sus nombres accesibles "English" y "Español" (endónimos, iguales en los dos idiomas) [D-154]. Temas, fichas, afirmaciones, aclaraciones y detalles son datos; solo se insertan con `textContent`.

### 0.2 Estructura de carpetas

| Ruta | Se publica | Contenido |
|---|---|---|
| `index.html` | sí | Todas las pantallas (también `instrucciones`) y el diálogo de ficha. Ya no hay `dialog#como-jugar` [D-152]. |
| `creditos.html`, **`creditos.es.html`** | sí | Créditos estáticos, sin JS, en inglés y en español, generados por `herramientas/creditos.mjs` [D-39, D-129, D-161]. |
| `.nojekyll` | sí | Vacío. |
| `CNAME` | sí | Lo crea GitHub al conectar el dominio: `identifaiit.com`. No se toca a mano [D-170]. |
| `css/variables.css`, `css/base.css`, `css/componentes.css` | sí | |
| `fonts/` | sí | Sin cambios (las dos fuentes cubren los caracteres del español: á é í ó ú ü ñ ¿ ¡; lo comprueba la tarea 100) [D-29, D-40]. |
| `js/` | sí | `main.js`, `juego.js`, `temporizador.js`, `diario.js`, `almacen.js`, `compartir.js`, `textos.js`. Sin archivos nuevos. |
| `img/ui/` | sí | Sin SVG nuevos: las ilustraciones de las tarjetas de reto son CSS [D-152]. |
| `casos/` | sí | `{id}.webp`, solo Images. |
| `data/calendario.json` | sí | Images y fecha de lanzamiento: **versión 5** (tema y fichas por idioma) [D-157]. |
| `data/facts/AAAA-MM.json` | sí | Fact or Fake: **versión 2**, los dos idiomas en el mismo archivo [D-158]. |
| `herramientas/*.mjs` | sí (repositorio) | Los de la 2.1, adaptados a los dos idiomas (4c-idiomas.md). |
| `herramientas/banco.json`, `banco.anterior.json`, `lote.json` | **no** | Sin cambios (banco **versión 3**: no guarda temas en español ni prompts). |
| `entrada/temas/NN-tema/{ia,real}/` | **no** | Imágenes y, junto a cada imagen de `ia/`, `{base}.txt` (prompt en español) y `{base}.en.txt` (prompt en inglés), **los dos obligatorios** [D-157]. |
| `entrada/temas/NN-tema/tema.es.txt` | **no** | **Nuevo**: el tema del día en español, una línea [D-159]. |
| `entrada/temas/NN-tema/facts.en.txt` y **`facts.es.txt`** | **no** | Las 5 afirmaciones del día en cada idioma, **las dos obligatorias** y emparejadas por posición [D-159]. `facts.txt` deja de usarse (se ignora con un aviso). |
| `entrada/temas/NN-tema/datos.txt` y `datos.original.txt` | **no** | Notas del usuario; ninguna herramienta las lee [D-139]. |
| `tests/` | sí (repositorio) | `*.test.mjs`. |
| `package.json` | sí | Sin scripts nuevos. |
| `docs/` | sí | `ESPECIFICACION.md`, `especificacion/*.md` (con `4c-idiomas.md`) y `DECISIONES.md`. |

---

## 1. Pantallas y estados

### 1.1 Pantallas

| Pantalla (`data-pantalla`) | Contenido |
|---|---|
| `iniciando` | Transitorio mientras se cargan el almacén, `data/calendario.json` y el archivo de afirmaciones del mes de la fecha efectiva (o, en modo prueba, todos los meses, en serie). Sin sección. |
| `portada` | [3.0, D-152] Cabecera con logo, lema y selector de idioma; "Case #n" y el tema (en modo prueba, desplegable de día); "Choose your case file"; dos tarjetas-botón (Images y Fact or Fake) con ilustración CSS, expediente, nombre, frase, estado y "Open file" + icono de flecha; pie con el aviso del cambio de día ([3.1] "at midnight, Spanish time (CET)", 11.6) y Credits. | **[Sustituido por la 3.5 (16.4, D-309): ya no hay «expediente 0N/04» en las tarjetas ni franja del caso del día en la portada; el número del caso/caja va sobre el título de cada tarjeta.]**
| `instrucciones` | [3.0, D-153] Del reto elegido: "All case files", logo y selector de idioma; carpeta con la página del briefing (membrete, nombre, frase, 4 pasos, firma) y la página de acción (Images: método de investigación con los 3 modos; Fact or Fake: normas con el aviso de ausencia y una ficha de ejemplo) con "Open the case". |
| `cargando` | Solo Images: precarga de las 5 imágenes. |
| `cuenta-atras` | Solo Images: 3, 2, 1. |
| `caso` | Sin cambios de la 2.1 (cabecera con progreso, vitrina o tarjeta, revelación) [D-141 a D-144]. Textos y teclas del idioma activo. |
| `resultado` | Sin cambios de la 2.1 (tablón de pruebas) [D-145, D-146], en el idioma activo. |
| `ya-jugado` | Sin cambios, en el idioma activo. |
| `sin-casos` | Ningún reto tiene caso hoy, o no hay fecha de lanzamiento [D-24, D-95]. |
| `error` | Sin cambios. |

- El veredicto es una fase de `caso` [D-05]. `dialog#ficha` es una ventana modal sobre `resultado`; no cambia el estado [D-88]. **`dialog#como-jugar` desaparece**: su contenido pasa a `instrucciones` [D-152, D-153].
- El selector de idioma solo está en `portada` e `instrucciones` [D-154]. En las demás pantallas el idioma no se puede cambiar (no hay selector).

### 1.2 Estado del juego

Un único objeto de estado, gestionado por la función pura `transicion(estado, evento)` de `js/juego.js`:

```js
{
  pantalla: 'portada',
  fase: null,                   // 'pregunta' | 'veredicto' | null (solo en 'caso')
  reto: 'imagenes',             // 'imagenes' | 'afirmaciones' [D-98, D-121]
  modo: 'normal',               // modo de Images; en afirmaciones no se usa
  idioma: 'en',                 // [3.0] 'en' | 'es' [D-154]
  retos: {
    imagenes:     { caso: {n, fecha, tema, pruebas, clave, fichas} | null, jugado: false },
    afirmaciones: { caso: {n, fecha, tema, clave, textos, fichas} | null, jugado: false }
  },
  // Copia del caso del reto elegido (CARGADO, ABRIR_RETO, VOLVER_PORTADA):
  n: 3,
  tema: { en: 'Fireworks', es: 'Fuegos artificiales' },      // [3.0] por idioma; null sin caso
  pruebas: ['k3x9q2m7ab', ...], // Images; null en afirmaciones
  textos: null,                 // [3.0] Fact or Fake: {en: [5 bloques], es: [5 bloques]}; null en imagenes
  clave: 'Mpb9Ycc=',
  fichas: { en: ['…', ...], es: ['…', ...] },               // [3.0] 5 × 684 car. por idioma, en los dos retos
  fecha: null,                  // fecha de la partida: FIN_CUENTA (Images) o EMPEZAR (Fact or Fake)
  indice: 0,
  resultados: '-----',
  activo: false,
  tapada: false,                // solo Images [D-77]
  texto: null,                  // Fact or Fake: afirmación actual descifrada en el idioma de la partida
  revelada: null,               // verdad de la prueba actual, solo en 'veredicto'
  ficha: null,                  // solo en 'veredicto', en el idioma de la partida
  motivo: null,                 // Fact or Fake: 'oculta' | null
  error: null                   // 'calendario' | 'imagenes' | null
}
```

- `jugado` significa "el intento de hoy de ese reto está gastado": partida `terminada` o `en_curso` (en otra pestaña o abandonada).
- [3.0] `idioma` decide qué bloque se descifra (`fichas[idioma][i]`, `textos[idioma][i]`, con la semilla de ese idioma, 4c-idiomas.md 4.17). Solo cambia con `CAMBIAR_IDIOMA` en `portada` e `instrucciones`, así que una partida, de la primera prueba al resultado, se juega entera en un idioma. `ya-jugado` y el tablón se pintan con el idioma vigente al mostrarlos.
- `texto` solo contiene la afirmación actual: el estado nunca guarda más de una afirmación descifrada.
- El estado no guarda instantes ni duraciones de ausencia [D-115] ni el mensaje final.

### 1.3 Eventos y transiciones

| Estado actual | Evento | Condición | Estado siguiente / efecto |
|---|---|---|---|
| `iniciando` | `CARGADO` `{retos, reto}` | `retos.imagenes.caso` y `retos.afirmaciones.caso` son `null` | `sin-casos` |
| `iniciando` | `CARGADO` | en otro caso | `portada`. `reto` = el pedido (`ajustes.reto`) si es válido y tiene caso; si no, el otro. Copia el caso de ese reto. **`idioma` se conserva** [3.0]. Antes, main.js cierra como abandonada cualquier partida `en_curso` de hoy de cada reto [D-79]. |
| `iniciando` | `ERROR_CALENDARIO` | falla `calendario.json` o un archivo de `data/facts/` (404 no es error) | `error` (`'calendario'`). |
| `portada` | `ABRIR_RETO` `{reto}` | [3.0] reto no válido o `retos[reto].caso === null` | el mismo objeto (la tarjeta está `disabled`). |
| `portada` | `ABRIR_RETO` | [3.0] `retos[reto].jugado` | `ya-jugado` de ese reto, con su caso copiado (`n`, `tema`, `pruebas`, `textos`, `clave`, `fichas`). |
| `portada` | `ABRIR_RETO` | [3.0] en otro caso | **`instrucciones`** con ese reto y su caso copiado; `fase`, `fecha`, `texto`, `revelada`, `ficha` y `motivo` a `null`. main.js guarda `ajustes.reto`. **No gasta el intento** [D-153]. |
| `portada`, `instrucciones` | `CAMBIAR_IDIOMA` `{idioma}` | [3.0] `idiomaValido(idioma)` y distinto del actual | la misma pantalla con `idioma`. main.js guarda la preferencia (6, 4c-idiomas.md) y vuelve a pintar todos los textos. Si no, el mismo objeto. |
| `instrucciones` | `ELEGIR_MODO` `{modo}` | [3.0] `reto === 'imagenes'` y `modoValido(modo)` | `modo`. main.js guarda `ajustes.modo`. Si no, el mismo objeto. |
| `instrucciones` | `EMPEZAR` `{fecha}` | `retos[reto].jugado` | `ya-jugado` [D-99] (solo por una carrera con otra pestaña). |
| `instrucciones` | `EMPEZAR` | reto `imagenes` | `cargando` [D-16]. El intento se gastará en `FIN_CUENTA`, como en la 2.1. |
| `instrucciones` | `EMPEZAR` `{fecha}` | reto `afirmaciones` | `caso`, `fase: 'pregunta'`, `indice: 0`, `resultados: '-----'`, `activo: false`, `fecha`, `texto = desofuscarAfirmacion(textos[idioma][0], clave, n, 0, idioma)`, `motivo: null`. **Se consume el intento**: main.js guarda la partida `en_curso` antes de pintar la primera afirmación [D-100]. |
| `instrucciones`, `resultado`, `ya-jugado` | `VOLVER_PORTADA` | | `portada` con el mismo `reto` y su caso copiado; `fase`, `fecha`, `texto`, `revelada`, `ficha`, `motivo` a `null`, `indice: 0`, `resultados: '-----'`. |
| `cargando`, `error`, `cuenta-atras` | `PRECARGA_OK`, `PRECARGA_ERROR`, `REINTENTAR`, `FIN_CUENTA` | | Como en la 2.1 (solo Images). |
| `caso/pregunta` | `PINTADA` | `activo === false` | `activo: true`. En Images, main.js arranca el temporizador salvo en `investigador`. |
| `caso/pregunta` | `VOTO` `{voto}` | `activo === true` | `veredicto`, código `A`/`F`, `revelada`, `activo: false`, `tapada: false`, `motivo: null`. `ficha`: Images, `desofuscarFicha(fichas[idioma][i], clave, n, i, idioma)`; Fact or Fake, `desofuscarAclaracion(fichas[idioma][i], clave, n, i, idioma)`. |
| `caso/pregunta` | `VOTO` | `activo === false` | el mismo objeto |
| `caso/pregunta` | `AGOTADO` | Images, `activo`, no tapada, modo con límite | `tapada: true` [D-77] |
| `caso/pregunta` | `AGOTADO` | cualquier otra situación | el mismo objeto |
| `caso/pregunta` | `VOLVIO` `{ocultoMs, indice}` | reto `afirmaciones`, `activo`, mismo `indice` y `ocultacionEsFallo(ocultoMs)` | `veredicto` con **`F`**, `revelada`, `ficha` (como en `VOTO`), `activo: false`, `motivo: 'oculta'` [D-115] |
| `caso/pregunta` | `VOLVIO` | cualquier otra situación | el mismo objeto |
| `caso/veredicto` | `SIGUIENTE` | `indice < 4` | `caso/pregunta`, `indice + 1`, `revelada`, `ficha` y `motivo` a `null`, `activo: false`, `tapada: false`; en Fact or Fake, `texto` = la afirmación siguiente en `idioma`. |
| `caso/veredicto` | `SIGUIENTE` | `indice === 4` | `resultado`, `fase: null`, `texto`, `revelada` y `ficha` a `null`, `retos[reto].jugado = true`. main.js guarda la partida `terminada` y las rachas. |
| `portada` | `OTRA_PESTANA` `{reto}` | [3.0] reto válido | `retos[reto].jugado = true`; sigue en `portada` (la tarjeta muestra el estado nuevo). |
| `instrucciones`, `cuenta-atras`, `caso` | `OTRA_PESTANA` `{reto}` | reto válido | `retos[reto].jugado = true`; si `reto === estado.reto` → `ya-jugado` [D-51]. |
| `cargando`, `resultado`, `ya-jugado` | `OTRA_PESTANA` `{reto}` | reto válido | `retos[reto].jugado = true`, sin cambiar de pantalla. |
| `resultado`, `ya-jugado` | `COMPARTIR` | | sin cambio de estado (efecto en main.js, en el idioma activo). |
| `portada`, `instrucciones`, `ya-jugado`, `sin-casos` | `MEDIANOCHE` | la fecha efectiva ha cambiado ([3.1] a medianoche de Madrid; lo detectan el bucle de `resultado`/`ya-jugado`, `visibilitychange` y el vigía de medianoche, 11.4) | `iniciando`: main.js vuelve a cargar el calendario y el mes de `data/facts/` de la nueva fecha; `idioma` se conserva. |
| cualquiera | evento no listado (incluidos `ELEGIR_RETO`, `VER_COMO_JUGAR`, `ENTENDIDO`, `OCULTA`, `EMPEZAR` y `ELEGIR_MODO` en `portada`, y `CAMBIAR_IDIOMA` fuera de `portada` e `instrucciones`) | | el mismo objeto |

Reglas adicionales:
- **Un intento al día por reto** [D-99], común a los tres modos [D-32] y **a los dos idiomas** [D-154]: la partida se guarda por fecha y por reto, sin idioma. Cambiar de idioma tras jugar muestra el mismo "Filed · n/5" (o "Archivado · n/5") y lleva al mismo `ya-jugado`.
- **Portada como centro** [D-98, D-152]: recargar en cualquier pantalla lleva a la portada (las instrucciones no se guardan). Una tarjeta de reto jugado abre directamente `ya-jugado`. `resultado` solo se ve una vez.
- **Reto sin caso**: su tarjeta muestra "No case today" y lleva `disabled`.
- **Teclado** [D-156]: en `caso/pregunta`, `votoDeTecla(estado.reto, tecla, estado.idioma)` decide el voto: R e I en Images (los dos idiomas); F y K en Fact or Fake en inglés; D y B en ¿Dato o Bulo? en español. Con Ctrl, Alt o Meta no se trata ninguna tecla del juego. Enter sigue con Next.
- **Pestaña oculta**: Images, sin efecto [D-78]; Fact or Fake, regla de los 3 s de la 2.1 sin cambios (empieza con `estado.reto === 'afirmaciones'`, `caso/pregunta` y `activo`; se mide al volver; `VOLVIO`) [D-101, D-115].
- **Partida abandonada**: pendientes → `F` [D-79].
- **Medianoche durante la partida**: la partida usa los datos ya cargados. En `resultado`, como en la 2.1 (D-145).
- **Veredicto**: avance manual con Next o Enter [D-27].
- **Ficha y texto**: `texto` solo existe en `caso`; `ficha`, solo en `veredicto`. En `resultado`, main.js descifra al pintar el tablón (con `estado.idioma`) la verdad y las afirmaciones ya contestadas; la ficha de cada tarjeta, solo al abrirla [D-145].
- **Tema**: no se guarda ni se comparte [D-54].
- **Previsualización y modo prueba**: la tabla no cambia. [3.0] El modo prueba ya no usa `&reto=` (`retoDePrueba` se retira) [D-152].

### 1.4 Diagrama

```
iniciando ──► portada ──► sin-casos / error
               │ CAMBIAR_IDIOMA (portada, instrucciones)
               │ ABRIR_RETO, reto jugado ──────────────────────────────────► ya-jugado
               │ ABRIR_RETO ──► instrucciones ──VOLVER_PORTADA──► portada
               │                 │ ELEGIR_MODO (solo Images)
               │                 │ EMPEZAR, imagenes ──► cargando ──► cuenta-atras ──FIN_CUENTA──┐
               │                 │ EMPEZAR, afirmaciones (gasta el intento) ─────────────────────┤
               ▼                                                                                 ▼
                     caso[i]/pregunta ──VOTO / VOLVIO >3000 ms (solo afirmaciones)──► caso[i]/veredicto
                     (imagenes: AGOTADO → tapada)                                      │ SIGUIENTE i<4 → caso[i+1]
                                                                                       ▼ i = 4
                                                                                   resultado
resultado / ya-jugado ──VOLVER_PORTADA──► portada
portada / instrucciones / ya-jugado / sin-casos ──MEDIANOCHE──► iniciando
portada (modo prueba) ──change del desplegable de día──► ?prueba=1&dia=n (recarga) ──► iniciando
```

---

## 2. Contrato HTML/CSS

El Perito Visual crea marcado y estilos; el Agente de Campo solo usa los ganchos de esta sección. Ningún otro id, clase o atributo es estable. Cualquier cambio pasa por el inspector-jefe y DECISIONES.

### 2.1 Mecanismo de pantallas e idioma

- `<main id="app" data-pantalla="portada" data-reto="imagenes" data-modo="normal">`: main.js mantiene al día `data-pantalla`, `data-reto` (`imagenes|afirmaciones`) y `data-modo`.
- [3.0] `<html lang>`: main.js pone `document.documentElement.lang` = `'en'` o `'es'` al arrancar y en cada `CAMBIAR_IDIOMA` [D-154]. CSS puede usar `:lang(es)` para ajustes de composición (textos más largos, R20); nunca para mostrar u ocultar contenido.
- Cada pantalla es `<section class="pantalla" id="pantalla-{nombre}" hidden>`; solo una sin `hidden`.
- Foco al cambiar de pantalla: `data-foco` o el primer `h1`/`h2` [D-41]. `CAMBIAR_IDIOMA` no mueve el foco (se queda en el botón del selector pulsado, que no se recrea).
- [3.0] **Repintado de textos**: al arrancar y en cada `CAMBIAR_IDIOMA`, main.js recorre todos los `[data-texto]` y `[data-texto-aria]` del documento con `TEXTOS[idioma]` y vuelve a pintar la pantalla actual (que rellena los textos dinámicos).

### 2.2 Atributos genéricos

| Atributo | Dónde | Uso |
|---|---|---|
| `data-texto="grupo.clave"` | elementos con texto fijo | main.js pone `textContent` con `TEXTOS[idioma]`. |
| `data-texto-aria="grupo.clave"` | [3.0] elementos con nombre accesible fijo | main.js pone `aria-label` con `TEXTOS[idioma]` [D-154]. |
| `data-accion` | `<button>` | [3.0] `abrir-reto`, `idioma`, `empezar` (solo en `instrucciones`), `siguiente`, `compartir`, `reintentar`, `ver-ficha`, `cerrar-ficha` y `volver-portada`. **Retiradas**: `abrir-ayuda`, `cerrar-ayuda`, `abrir-prueba` [D-152]. |
| `data-reto-boton="imagenes\|afirmaciones"` | [3.0] los dos `button.reto` de la portada | Reto de la tarjeta. |
| `data-idioma="en\|es"` | [3.0] los botones del selector de idioma | Idioma del botón; con `aria-pressed="true\|false"` según `estado.idioma` [D-154]. |
| `data-reto-nombre="imagenes\|afirmaciones"` | `span` de `#caso-reto`, `#veredicto-titulo`, `#resultado-nota` y [3.0] `#instrucciones-titulo` y `#instrucciones-frase` | Texto de cada reto; CSS solo muestra el que coincide con `#app[data-reto]`. |
| `data-voto="autentica"` / `"generada"` | botones de respuesta | Fijos, comunes a los dos retos e idiomas [D-122]. |
| `data-foco` | uno por pantalla | |
| `data-estado="acierto\|fallo"` | `#veredicto` y cada `button.miniatura` | Resultado del jugador. Ausente antes de responder. |
| `data-estado="pendiente\|actual\|acierto\|fallo"` | cada `li` de `#caso-progreso` | Progreso [D-141]. |
| `data-verdad="autentica\|generada"` | `#veredicto` (solo en veredicto) y cada `button.miniatura` del resultado | [D-145]. |
| `data-fase`, `data-tapada` | `#pantalla-caso` | `pregunta\|veredicto` y `si\|no`. |
| `data-nivel`, `--restante` | `#temporizador` | Solo Images. |
| `data-prueba="1".."5"` | `button.miniatura` | Posición. |
| `data-visible` | `#compartir-aviso` | `si\|no`. |
| `data-pagina` | `<body>` | `juego` o `creditos`. |

Clases estructurales: `.solo-lectores`, `.pantalla`, `.prueba-img`, `.boton-texto`, `.reto`, `.reto-estado`, [3.0] `.selector-idioma`, `.modo`, `.miniatura` y las piezas de las tarjetas del resultado (`.mini-foto`, `.mini-img`, `.mini-cabecera`, `.mini-numero`, `.mini-sello`, `.mini-texto`, `.mini-pie`, `.mini-voto`). **Retirada**: `.reto-radio`. Los estados van en `data-*` [D-03]. Las demás clases son solo de estilo; [3.0] `.dato*` pasa a `.cifra*` [D-160], y ninguna clase nueva (ilustraciones, carpeta, páginas) puede contener palabras prohibidas.

Temas, afirmaciones, aclaraciones, detalles y fichas solo como `textContent` en los elementos que se citan aquí. Nada de eso va en ids, clases, otros atributos, `alt` ni rutas.

### 2.3 Elementos por pantalla

`{r}` es `imagenes` o `afirmaciones`. Todos los textos son de `TEXTOS[estado.idioma]`. En las plantillas, la posición de una prueba (`{i}`, o `{n}` en `final.alt_prueba`) va de 1 a 5.

**Selector de idioma** [3.0, D-154], idéntico en `portada` e `instrucciones` (dos instancias, sin ids):
```html
<div class="selector-idioma" role="group" data-texto-aria="portada.idioma">
  <button type="button" data-accion="idioma" data-idioma="en" lang="en" aria-label="English" aria-pressed="true">EN</button>
  <span class="selector-idioma-barra" aria-hidden="true">|</span>
  <button type="button" data-accion="idioma" data-idioma="es" lang="es" aria-label="Español" aria-pressed="false">ES</button>
</div>
```
- Al pulsar un botón: `CAMBIAR_IDIOMA {idioma}`; main.js guarda la preferencia, actualiza `aria-pressed` en las dos instancias y, si la URL lleva `lang`, lo sustituye con `history.replaceState` (para que recargar no lo deshaga).
- Área táctil de 44 x 44 px por botón; el idioma activo se distingue sin depender del color (subrayado o peso).

**Portada** (`#pantalla-portada`) [3.0, D-152], en este orden del DOM:
- `header.portada-cabecera`:
  - `div.portada-marca` con `h1[tabindex="-1"][data-foco] data-texto="portada.titulo"` y `p.portada-lema data-texto="portada.lema"` (común a los dos retos).
  - el selector de idioma (a la derecha).
- `div#portada-dia`:
  - `p#portada-caso`: `rellenar(portada.etiqueta_caso, {n})` ("Case #3" / "Caso n.º 3"); vacío y `hidden` si `estado.n` es `null`.
  - `p#portada-tema`: `estado.tema[idioma]` (el tema solo, sin plantilla; CSS le antepone "· "); vacío y `hidden` sin caso. En modo prueba lleva `hidden` siempre.
  - **Modo prueba** (solo con `pruebaActiva`): main.js crea, justo después de `#portada-tema`, `select#selector-prueba-dia` con `aria-label` = `prueba.etiqueta`, una `option` por día de `diasDePrueba` (`value = String(n)`, texto `rellenar(prueba.opcion, {n, tema})` con el tema del día en el idioma activo; si los dos retos tienen tema y difieren, unidos por " / ") y la del día abierto `selected`. Al cambiar (`change`), navega a `?prueba=1&dia={n}` (recarga) [D-152, DP-68]. Al cambiar de idioma, main.js reescribe el texto de las opciones. Ya no hay `#selector-prueba` ni botón "Open this day".
- `h2#portada-elige data-texto="portada.elige_reto"` ("Choose your case file").
- `div.retos` con dos tarjetas-botón, primero Images y después Fact or Fake:
  ```html
  <button type="button" class="reto" data-accion="abrir-reto" data-reto-boton="{r}"
          aria-labelledby="reto-{r}-nombre" aria-describedby="reto-{r}-desc reto-{r}-estado">
    <span class="reto-ilustracion" aria-hidden="true">
      <!-- Images: tres span.polaroid y span.ilustracion-sello data-texto="portada.sello_ilustracion" ("AI?" / "¿IA?") -->
      <!-- Fact or Fake: dos span.ficha-muestra, cada una con span.ilustracion-sello:
           data-texto="afirmaciones.sello_autentica" y data-texto="afirmaciones.sello_generada" -->
    </span>
    <span class="reto-numero" id="reto-{r}-numero"></span> <!-- [3.5] sustituye a reto-expediente -->
    <span class="reto-nombre" id="reto-{r}-nombre" data-texto="portada.reto_{r}">[[portada.reto_{r}]]</span>
    <span class="reto-desc" id="reto-{r}-desc" data-texto="portada.desc_reto_{r}">[[portada.desc_reto_{r}]]</span>
    <span class="reto-estado" id="reto-{r}-estado"></span>
    <span class="reto-abrir" aria-hidden="true" data-texto="portada.abrir">[[portada.abrir]]</span>
  </button>
  ```
  - Toda la tarjeta es el botón: pulsarla (o Enter / Espacio con el foco en ella) despacha `ABRIR_RETO {reto: data-reto-boton}`.
  - `.reto-ilustracion`: dibujo hecho solo con CSS (sin imágenes ni `data:`; CSP): Images, tres polaroids superpuestas con un sello "AI?"; Fact or Fake, dos fichas con los sellos FACT y FAKE. Los textos de los sellos son `span` con `data-texto` dentro del contenedor `aria-hidden`. Con `prefers-reduced-motion`, sin animación.
  - `.reto-estado` (main.js, `textContent`): `portada.estado_sin_caso`, `portada.estado_jugado` (`{aciertos}`), `portada.estado_en_curso` o, si el caso aún no se ha abierto, nada (sin etiqueta) [D-202].
  - `disabled` si ese reto no tiene caso hoy. Una tarjeta de reto jugado o en curso en otra pestaña no lleva `disabled`: abre `ya-jugado`.
  - No hay reto "elegido" en la portada: las dos tarjetas tienen el mismo aspecto salvo por su estado.
- `footer#portada-pie`: `p#portada-aviso-dia data-texto="portada.pie"` ([3.1] con "at midnight, Spanish time (CET)" / "a medianoche, hora de España", 11.6) y `a#portada-creditos data-texto="portada.enlace_creditos"`, cuyo `href` pone main.js: `creditos.html` en inglés y `creditos.es.html` en español [D-161].
- **Retirados** [D-152]: `fieldset#portada-retos`, los radios `#reto-{r}` y `.reto-radio`, `.reto-cabecera`, `.reto-accion`, `fieldset#portada-modos` (los radios de modo pasan a `instrucciones`), `#portada-regla`, `#portada-empezar-{r}-texto`, `#portada-racha`, `button.boton-ayuda`, `dialog#como-jugar` (con `#como-jugar-titulo`, `#como-jugar-pasos`, `#como-jugar-cerrar`), `div#selector-prueba` y el botón `abrir-prueba`. La racha ya no se ve en la portada (resultado y `ya-jugado` la muestran) [DP-69].

**Instrucciones** (`#pantalla-instrucciones`) [3.0, D-153, D-167]:
```html
<section class="pantalla" id="pantalla-instrucciones" hidden>
  <header class="instrucciones-cabecera">
    <button type="button" class="boton-volver" data-accion="volver-portada">
      <span class="boton-volver-flecha" aria-hidden="true">←</span><span class="boton-texto" data-texto="instrucciones.volver">[[instrucciones.volver]]</span>
    </button>
    <p class="instrucciones-logo" data-texto="portada.titulo">[[portada.titulo]]</p>
    <!-- selector de idioma -->
  </header>
  <div class="carpeta-caja">
    <p class="carpeta-pestana" aria-hidden="true">
      <span data-reto-nombre="imagenes" data-texto="instrucciones.pestana_imagenes">[[instrucciones.pestana_imagenes]]</span>
      <span data-reto-nombre="afirmaciones" data-texto="instrucciones.pestana_afirmaciones">[[instrucciones.pestana_afirmaciones]]</span>
    </p>
    <div class="carpeta">
      <article class="pagina" id="instrucciones-briefing" aria-labelledby="instrucciones-titulo">
        <p id="instrucciones-membrete"></p>
        <h2 id="instrucciones-titulo" tabindex="-1" data-foco>
          <span data-reto-nombre="imagenes" data-texto="portada.reto_imagenes">[[portada.reto_imagenes]]</span>
          <span data-reto-nombre="afirmaciones" data-texto="portada.reto_afirmaciones">[[portada.reto_afirmaciones]]</span>
        </h2>
        <p id="instrucciones-frase">
          <span data-reto-nombre="imagenes" data-texto="instrucciones.frase_imagenes">[[instrucciones.frase_imagenes]]</span>
          <span data-reto-nombre="afirmaciones" data-texto="instrucciones.frase_afirmaciones">[[instrucciones.frase_afirmaciones]]</span>
        </p>
        <ol id="instrucciones-pasos"></ol>
        <p id="instrucciones-firma" data-texto="instrucciones.firma">[[instrucciones.firma]]</p>
      </article>
      <div class="pagina" id="instrucciones-accion">
        <span class="carpeta-clip" aria-hidden="true"></span>
        <fieldset id="instrucciones-modos">
          <legend data-texto="instrucciones.metodo">[[instrucciones.metodo]]</legend>
          <div class="modo">
            <input type="radio" name="modo" id="modo-investigador" value="investigador">
            <label for="modo-investigador"><span class="modo-nombre" data-texto="portada.modo_investigador">[[portada.modo_investigador]]</span><span class="modo-desc" data-texto="portada.desc_investigador">[[portada.desc_investigador]]</span></label>
          </div>
          <!-- igual con modo-normal (portada.modo_normal, portada.desc_normal) y modo-perro (portada.modo_perro, portada.desc_perro) -->
        </fieldset>
        <div id="instrucciones-reglas">
          <h3 data-texto="instrucciones.reglas">[[instrucciones.reglas]]</h3>
          <div id="instrucciones-aviso-caja">
            <span class="aviso-icono" aria-hidden="true"></span>
            <p class="aviso-titulo" data-texto="instrucciones.aviso_titulo">[[instrucciones.aviso_titulo]]</p>
            <p id="instrucciones-aviso" data-texto="afirmaciones.aviso_oculta">[[afirmaciones.aviso_oculta]]</p>
          </div>
          <div id="instrucciones-ejemplo" aria-hidden="true">
            <p class="ejemplo-etiqueta" data-texto="instrucciones.ejemplo_etiqueta">[[instrucciones.ejemplo_etiqueta]]</p>
            <p class="ejemplo-texto" data-texto="instrucciones.ejemplo">[[instrucciones.ejemplo]]</p>
            <p class="ejemplo-marca" data-texto="afirmaciones.marca">[[afirmaciones.marca]]</p>
            <span class="ejemplo-boton" data-texto="afirmaciones.boton_autentica">[[afirmaciones.boton_autentica]]</span>
            <span class="ejemplo-boton" data-texto="afirmaciones.boton_generada">[[afirmaciones.boton_generada]]</span>
          </div>
        </div>
        <button type="button" class="boton boton-primario" data-accion="empezar">
          <span class="boton-texto" data-texto="instrucciones.boton_empezar">[[instrucciones.boton_empezar]]</span>
        </button>
      </div>
    </div>
  </div>
</section>
```
- **Cabecera** (`.instrucciones-cabecera`): "All case files" (`volver-portada` → `VOLVER_PORTADA`; botón de borde ámbar discontinuo, 44 px de alto como mínimo; la flecha va en `span.boton-volver-flecha[aria-hidden]`), el logo (`p.instrucciones-logo`, texto, no `h1`; solo desde 480 px de ancho) y el selector de idioma.
- **Carpeta** [D-167]:
  - `.carpeta-caja`: envuelve pestaña y carpeta; ocupa el alto libre, ancho máximo 80 rem (1280 px), centrada.
  - `p.carpeta-pestana` (`aria-hidden`, decorativa): pestaña de cartón sobre la carpeta, a la izquierda, con el texto del reto (`instrucciones.pestana_imagenes` / `instrucciones.pestana_afirmaciones`, uno por `span[data-reto-nombre]`; CSS muestra el del reto activo). Mayúsculas por CSS.
  - `.carpeta`: el cartón; contiene las dos `.pagina` (papel `img/ui/papel.svg`, `--fuente-datos` Special Elite). Es el único contenedor que puede desplazarse, y solo como reserva (R19).
  - `span.carpeta-clip` (`aria-hidden`, decorativo, `img/ui/clip.svg`): clip metálico arriba a la derecha de `#instrucciones-accion`; solo se ve con dos páginas.
- **Página izquierda** (`#instrucciones-briefing`, papel mecanografiado):
  - `#instrucciones-membrete`: `rellenar(instrucciones.membrete, {n, tema: estado.tema[idioma]})` ("Briefing · Case #3 · Dogs"); mayúsculas por CSS, en rojo de sello, subrayado.
  - `#instrucciones-titulo`: nombre del reto (recibe el foco al entrar); `#instrucciones-frase`: una frase del reto (se oculta en pantallas bajas, R19).
  - `#instrucciones-pasos`: main.js pone un `li` sin atributos por paso de `instrucciones.pasos_imagenes` o `instrucciones.pasos_afirmaciones` (exactamente 4), al entrar y al cambiar de idioma. CSS los numera (`counter`, número en rojo) bajo una línea discontinua; con dos páginas se reparten el alto libre. Los pasos no repiten la firma, los modos ni el aviso de ausencia [D-167].
  - `#instrucciones-firma`: "One try per day. — The Chief" (exacto), al pie, alineada a la derecha.
- **Página derecha** (`#instrucciones-accion`, acción):
  - **Images**: `#instrucciones-modos` visible y `#instrucciones-reglas` con `hidden` (lo pone main.js según `estado.reto`). Leyenda `instrucciones.metodo`. Los tres modos son casillas de formulario **en lista** (una por fila; se reparten el alto libre, 44 px como mínimo): el `input` real (transparente y extendido sobre toda la casilla, enfocable, flechas del teclado como radio nativo) y una casilla dibujada por CSS (`label::before`); la elegida lleva un aspa roja (`img/ui/aspa.svg`, `input:checked + label`) y el borde en rojo de sello. Cada `label` lleva `.modo-nombre` (`--fuente-titulos`, mayúsculas) y `.modo-desc` debajo. main.js marca el radio de `estado.modo`; `change` → `ELEGIR_MODO {modo}`. Foco visible en la casilla (`input:focus-visible + label`).
  - **Fact or Fake**: `#instrucciones-reglas` visible y `#instrucciones-modos` con `hidden`. Título `instrucciones.reglas`. `#instrucciones-aviso-caja`: recuadro rojo de aviso (contraste AA) con `span.aviso-icono` (`aria-hidden`, `img/ui/aviso.svg`), `p.aviso-titulo` (`instrucciones.aviso_titulo`) y `p#instrucciones-aviso` = el aviso de ausencia exacto (`afirmaciones.aviso_oculta`). `#instrucciones-ejemplo` (`aria-hidden`): ficha de muestra que crece hasta llenar el hueco libre y va girada −1,5°, con la etiqueta `instrucciones.ejemplo_etiqueta`, una afirmación **inventada y fija** (`instrucciones.ejemplo`, no es ninguna afirmación de los datos y no lleva respuesta), la marca (`afirmaciones.marca`) y los botones FACT y FAKE en gris como `span` (no son botones, no reciben foco ni hacen nada).
  - Botón rojo "Open the case" (`empezar` → `EMPEZAR {fecha}`), al final de la página, a todo el ancho; pegado abajo (`sticky`) si la carpeta tuviera que desplazarse.
- **Composición, puntos de corte y tamaños**: R19 (una hoja hasta 599 px de ancho y en vertical hasta 699 px; dos páginas a partir de ahí; frase, pestaña y clip ocultos en pantallas bajas).
- `#instrucciones-ejemplo` no contiene la respuesta de nada y no es un dato del juego; lleva `user-select: none` solo por coherencia visual con la tarjeta real.

**Cargando** y **Cuenta atrás**: sin cambios (solo Images).

**Caso** (`#pantalla-caso`, con `data-fase` y `data-tapada`) [D-141, D-142, D-144], **sin cambios de marcado** respecto a la 2.1; todos los textos del idioma activo:
- `header#caso-cabecera`, en orden:
  - `div#caso-titulo`: `p#caso-reto` con dos `span[data-reto-nombre]` (`portada.reto_imagenes`, `portada.reto_afirmaciones`) y `p#caso-tema` = `rellenar(partida.caso_del_dia, {tema: estado.tema[idioma]})` (vacío sin tema).
  - `p#caso-etiqueta.solo-lectores[tabindex="-1"][data-foco]`: `partida.etiqueta_prueba` en Images o `afirmaciones.etiqueta_prueba` en Fact or Fake. Recibe el foco al empezar cada pregunta y da nombre a `#afirmacion`.
  - `ol#caso-progreso[aria-hidden="true"]` con 5 `li` (`data-estado`).
  - `div#caso-puntuacion`: `p#caso-modo` = `rellenar(partida.modo_etiqueta, {modo})` en Images (vacío en Fact or Fake) y `p#caso-marcador` = `rellenar(partida.marcador, {aciertos})`.
  - Último, `<p id="caso-aviso" data-texto="afirmaciones.aviso_oculta" hidden>`: visible **solo** con `afirmaciones`, `caso`, `pregunta` e `indice === 0`; anunciado una vez por `#temporizador-anuncio` tras `PINTADA` de la prueba 1 [D-115].
- `div#caso-escena` contiene, en este orden, la vitrina, la ficha de papel, el temporizador y los botones:
  - **Vitrina** (solo Images):
    ```html
    <div id="prueba-vitrina">
      <div id="prueba-caja">
        <figure id="prueba-marco"></figure>
        <div id="prueba-sobre" hidden aria-hidden="true">
          <p id="prueba-sobre-texto" data-texto="partida.sobre_texto">[[partida.sobre_texto]]</p>
        </div>
        <p id="prueba-etiqueta" aria-hidden="true"></p>
        <p id="prueba-sello" aria-hidden="true"></p>
      </div>
    </div>
    ```
    - `#prueba-marco` recibe la `img.prueba-img` precargada (`alt` = `partida.alt_prueba` del idioma activo, 1080 x 1350). `#prueba-caja` 4:5 con `object-fit: contain` [D-144].
    - En el veredicto de Images, `#prueba-etiqueta` = `rellenar(revelacion.etiqueta_prueba, {i})` y `#prueba-sello` = el texto de `#veredicto-sello` (REAL o AI / IA). En Fact or Fake quedan vacíos.
  - **Ficha de papel** `div#caso-tarjeta`, en orden:
    - Franja del veredicto:
      ```html
      <div id="veredicto-banda" role="status">
        <span id="veredicto-icono" aria-hidden="true"></span>
        <div id="veredicto-banda-cuerpo">
          <p id="veredicto-banda-texto"></p>
          <p id="veredicto-texto"></p>
        </div>
      </div>
      ```
      `#veredicto-banda-texto` = `rellenar(revelacion.banda_acierto|banda_fallo, {voto})` con `{voto}` = lo que dijo el jugador (`partida.voto_*` o `afirmaciones.voto_*`), o `revelacion.banda_oculta` si `motivo === 'oculta'`. `#veredicto-texto`: variante de `veredictos.acierto|fallo`, o de `afirmaciones.oculta`.
    - Tarjeta de la afirmación [D-102, D-126]:
      ```html
      <article id="afirmacion" hidden aria-labelledby="caso-etiqueta">
        <p id="afirmacion-titulo" aria-hidden="true" data-texto="revelacion.titulo_afirmacion">[[revelacion.titulo_afirmacion]]</p>
        <p id="afirmacion-texto"></p>
        <p id="afirmacion-marca" aria-hidden="true" data-texto="afirmaciones.marca">[[afirmaciones.marca]]</p>
      </article>
      ```
      - main.js le quita `hidden` solo en Fact or Fake y rellena `#afirmacion-texto` con `estado.texto` (o `afirmaciones.no_disponible`).
      - `#afirmacion-marca`: "identifAI-it · Fact or Fake?" en inglés y "identifAI-it · ¿Dato o Bulo?" en español (exactos), en todas las pruebas [D-128, D-155].
      - **Bloqueo de copia** (freno casual): CSS `user-select: none` (y prefijos) en `#afirmacion` y oyentes de `copy`, `cut`, `contextmenu`, `dragstart` y `selectstart` con `preventDefault()` [D-102].
      - Texto real del DOM, sin `aria-hidden`, legible por lectores de pantalla.
    - `#veredicto` (`role="status"`, `aria-live="polite"`, `hidden` en pregunta), con `data-estado` y `data-verdad` solo en veredicto:
      ```html
      <div id="veredicto" role="status" aria-live="polite" hidden>
        <p id="veredicto-sello"></p>
        <p id="veredicto-titulo">
          <span data-reto-nombre="imagenes" data-texto="revelacion.titulo_imagenes">[[revelacion.titulo_imagenes]]</span>
          <span data-reto-nombre="afirmaciones" data-texto="revelacion.titulo_afirmaciones">[[revelacion.titulo_afirmaciones]]</span>
        </p>
        <p id="veredicto-resumen"></p>
        <div id="veredicto-aclaracion" hidden>
          <p id="veredicto-aclaracion-texto"></p>
          <ul id="veredicto-detalles"></ul>
        </div>
        <div id="veredicto-confesion">
          <p id="veredicto-confesion-titulo" data-texto="confesion.titulo">[[confesion.titulo]]</p>
          <blockquote id="veredicto-confesion-texto"></blockquote>
          <p id="veredicto-confesion-nota" aria-hidden="true" data-texto="confesion.nota">[[confesion.nota]]</p>
        </div>
      </div>
      ```
      - `#veredicto-sello`: Images `partida.sello_*` (REAL / AI, o REAL / IA); Fact or Fake `afirmaciones.sello_*` (FACT / FAKE, o DATO / BULO).
      - `#veredicto-resumen`: Images `revelacion.resumen_*`; vacío y oculto en Fact or Fake.
      - `#veredicto-aclaracion`: solo Fact or Fake en veredicto; `ficha.aclaracion` y un `<li>` sin atributos por detalle; con 0 detalles, `ul` vacío y con `hidden`; si `ficha` es `null`, `afirmaciones.aclaracion_no_disponible`.
      - `#veredicto-confesion`: solo Images; el prompt **entero** en el idioma activo (`estado.ficha`) o `confesion.no_disponible`; CSS la oculta con `#veredicto[data-verdad="autentica"]`.
    - `p#veredicto-marca[aria-hidden="true"] data-texto="partida.marca"`: pie de la ficha, solo Images y en horizontal.
  - `#temporizador` (con `#temporizador-cinta`) y `p#temporizador-anuncio.solo-lectores[aria-live="polite"]`: solo Images (salvo el aviso de ausencia de la prueba 1).
  - `#caso-botones` [D-122, D-156]:
    ```html
    <button type="button" class="boton boton-voto" data-voto="autentica" aria-keyshortcuts="R">
      <span class="boton-texto" id="voto-autentica-texto"></span>
      <kbd id="voto-autentica-tecla" aria-hidden="true"></kbd>
    </button>
    <button type="button" class="boton boton-voto" data-voto="generada" aria-keyshortcuts="I">
      <span class="boton-texto" id="voto-generada-texto"></span>
      <kbd id="voto-generada-tecla" aria-hidden="true"></kbd>
    </button>
    <button type="button" class="boton boton-primario" data-accion="siguiente"><span class="boton-texto" data-texto="partida.boton_siguiente">[[partida.boton_siguiente]]</span></button>
    ```
    - main.js pone, en cada render de `caso`, el texto (`partida.boton_*` o `afirmaciones.boton_*`), el contenido de `kbd` y `aria-keyshortcuts` con **`teclaDeVoto(reto, voto, idioma)`**: R/I (Images, los dos idiomas), F/K (Fact or Fake en inglés), D/B (en español).
    - Texto de Next: `partida.boton_ver_resultado` en la prueba 5; si no, `afirmaciones.boton_siguiente` o `partida.boton_siguiente`.
    - CSS oculta Next en la pregunta y los votos en el veredicto; Next nunca queda tapado [D-142, D-144].
- Al salir del veredicto, main.js limpia `#veredicto` y sus hijos, `#prueba-etiqueta`, `#prueba-sello` y la aclaración, como en la 2.1. Fuera de `caso` vacía además `#afirmacion-texto`.

**Resultado** (`#pantalla-resultado`), tablón de pruebas [D-145, D-146], sin cambios de la 2.1 salvo las clases `.cifra*` [D-160] y el idioma:
- `div.cinta-peligro`; `header#resultado-franja` con `p#resultado-aciertos[tabindex="-1"][data-foco]` (`final.aciertos`), `div#resultado-datos` (`p#resultado-reto` = `etiquetaResultado([nombre del reto, rellenar(portada.etiqueta_caso, {n}), estado.tema[idioma], nombre del modo])`, mayúsculas por CSS; `p#resultado-mensaje` = `mensajeFinal(aciertos, mensajesDelReto(estado.reto, TEXTOS[idioma].final))`) y `p#resultado-sello[aria-hidden="true"] data-texto="resultado.sello_cerrado"`.
- `div#resultado-tablon` con `ol#resultado-revision` y `p#resultado-nota` (dos `span[data-reto-nombre]`).
- **Tarjetas**: 5 `li` con `button.miniatura[data-accion="ver-ficha"][data-prueba][data-estado][data-verdad][aria-haspopup="dialog"]`, como en la 2.1 (`.mini-foto`/`.mini-img`/`.mini-sello` en Images; `.mini-cabecera`/`.mini-numero`/`.mini-sello`/`.mini-texto` en Fact or Fake; `.mini-pie`/`.mini-voto` en los dos). `.mini-texto` = `desofuscarAfirmacion(textos[idioma][i], clave, n, i, idioma)`. Coexistencia en el DOM y bloqueo de copia del tablón como en la 2.1 [D-145]. En cualquier render de otra pantalla, main.js vacía `#resultado-revision`.
- `footer#resultado-pie`:
  ```html
  <div id="resultado-rachas">
    <p class="cifra"><span class="cifra-etiqueta" data-texto="resultado.etiqueta_racha">…</span><span class="cifra-valor" id="resultado-racha"></span></p>
    <p class="cifra"><span class="cifra-etiqueta" data-texto="resultado.etiqueta_mejor_racha">…</span><span class="cifra-valor" id="resultado-mejor-racha"></span></p>
    <p class="cifra" id="resultado-proximo"><span class="cifra-etiqueta" data-texto="resultado.siguiente_caso">…</span><span class="cifra-valor cifra-ambar" id="resultado-cuenta-atras" aria-live="off"></span></p>
    <div id="resultado-nuevo-caso" hidden>
      <p data-texto="resultado.nuevo_caso">…</p>
      <button type="button" class="boton boton-primario" data-accion="volver-portada"><span class="boton-texto" data-texto="resultado.boton_nuevo_caso">…</span></button>
    </div>
  </div>
  <div class="acciones">
    <button type="button" class="boton" data-accion="volver-portada"><span class="boton-texto" data-texto="final.boton_volver">…</span></button>
    <button type="button" class="boton boton-primario" data-accion="compartir"><span class="icono-compartir" aria-hidden="true"></span><span class="boton-texto" data-texto="compartir.boton">…</span></button>
  </div>
  ```
  Rachas, cuenta atrás y medianoche en resultado como en la 2.1 [D-145]. [3.1] La cuenta atrás es hasta la próxima medianoche de Madrid (`msHastaMedianocheMadrid`, 11.4).

**Ya jugado** (`#pantalla-ya-jugado`): sin cambios (`#ya-jugado-reto`, `#ya-jugado-aciertos`, `#ya-jugado-modo` con `hidden` en Fact or Fake, `#ya-jugado-cuadros` con `aria-label` = `final.cuadros_etiqueta`, `#ya-jugado-racha`, `#ya-jugado-cuenta-atras`, Share y Back). No tiene selector de idioma: se pinta en el idioma vigente. [3.1] `#ya-jugado-cuenta-atras` cuenta hasta la próxima medianoche de Madrid (11.4).

**Sin casos**: `<p id="sin-casos-texto" tabindex="-1" data-foco>`: `sin_casos.sin_lanzamiento` si `lanzamiento === null`, o `sin_casos.texto` [D-95]. **Error**: sin cambios.

**Comunes**: `#compartir-aviso`, `#compartir-manual` con su `label`, `#aviso-almacen`, `#aviso-previsualizacion` (`avisos.previsualizacion`, con `formatearFecha(fecha, idioma)`, o `avisos.prueba`) y `dialog#ficha`.

**Diálogo `#ficha`** [D-88, D-126], sin cambios de marcado:
```html
<dialog id="ficha" aria-labelledby="ficha-titulo">
  <h2 id="ficha-titulo"></h2>
  <img id="ficha-img" alt="" width="1080" height="1350" hidden>
  <p id="ficha-afirmacion" hidden></p>
  <p id="ficha-era"></p>
  <h3 id="ficha-confesion-titulo" data-texto="confesion.titulo">[[confesion.titulo]]</h3>
  <p id="ficha-texto"></p>
  <div id="ficha-aclaracion" hidden>
    <p id="ficha-aclaracion-texto"></p>
    <ul id="ficha-detalles"></ul>
  </div>
  <button type="button" id="ficha-cerrar" class="boton" data-accion="cerrar-ficha">
    <span class="boton-texto" data-texto="ficha.cerrar">[[ficha.cerrar]]</span>
  </button>
</dialog>
```
- Se abre solo desde una tarjeta `ver-ficha` del resultado. Lo que muestra se descifra al abrir, con `estado.idioma`, y no se guarda. Contenido por reto, vaciado al cerrar y foco devuelto como en la 2.1.

Ids que **desaparecen** en la 3.0 (no se crean): `portada-retos`, `reto-imagenes`, `reto-afirmaciones` (los radios; los ids `reto-{r}-nombre`, `reto-{r}-desc` y `reto-{r}-estado` siguen o son nuevos), `portada-modos` (pasa a `instrucciones-modos`), `portada-regla`, `portada-empezar-imagenes-texto`, `portada-empezar-afirmaciones-texto`, `portada-racha`, `como-jugar`, `como-jugar-titulo`, `como-jugar-pasos`, `como-jugar-cerrar`, `selector-prueba`. Siguen sin existir los de la 2.0 retirados (`reto-titulares*`, `recorte*`, `veredicto-fuente*`, `ficha-recorte`, `ficha-titular`, `ficha-entradilla`, `ficha-fuente*`, `creditos-noticias`, `creditos-medios`, `creditos-ficcion`).

### 2.4 Cabecera de index.html

CSP sin cambios: `default-src 'self'; base-uri 'none'; object-src 'none'; form-action 'none'` [D-36]. `<html lang="en">` en el archivo; main.js lo cambia a `es` si hace falta antes de mostrar la portada [D-154]. `<title>` "identifAI-it" (igual en los dos idiomas). `meta description` en inglés (estática; los buscadores no ejecutan el cambio de idioma). El `<noscript>` lleva el aviso en los dos idiomas, cada frase en un `span` con su `lang`.

### 2.5 Tipografías

Sin cambios [D-29, D-40]. El briefing de `instrucciones` usa `--fuente-datos` (Special Elite, "a máquina"; `--fuente-cuerpo` es la del sistema); los nombres de reto, `--fuente-titulos`. La tarea 100 comprueba que los `woff2` incluyen los glifos del español (á é í ó ú ü ñ ¿ ¡ « » —); si faltara alguno, se avisa al usuario antes de cambiar nada (D-29).

### 2.6 Composición sin deslizar [D-84]

Siguen R1 a R18 de la 2.1 con los mismos tamaños garantizados (360 x 640, 640 x 360, 1280 x 720, 390 x 844, 768 x 1024), salvo R8, que se sustituye, y con las reglas nuevas R19 y R20:

- **R8. Portada** [3.0, D-152]: cabecera en una fila (logo y lema a la izquierda, selector a la derecha); "Case #n · tema" en una línea; "Choose your case file"; las dos tarjetas (en horizontal o ≥ 600 px de ancho, en una fila; en vertical estrecho, el perito-visual elige fila o columna mientras quepan sin deslizar a 360 x 640 con los textos en español); pie en una línea. Orden de compresión: primero la ilustración se reduce (hasta 56 px de alto) después el lema puede ocupar dos líneas si cabe, nunca se recorta; si no cabe, R13. Cada tarjeta mide al menos 44 px de alto y muestra entero el nombre (también "¿Dato o Bulo?") y el estado. En modo prueba, el desplegable de día ocupa el sitio del tema y `#aviso-previsualizacion` cabe sin deslizar.
- **R19. Instrucciones** [3.0, D-153, D-167]: carpeta de cartón (`.carpeta-caja`, ancho máximo 80 rem = 1280 px, centrada) con la pestaña encima a la izquierda. **Composición**: una sola hoja (briefing y, colgando de una línea de puntos, la página de acción, en orden del DOM) hasta 599 px de ancho y, en vertical, hasta 699 px; **dos páginas** de igual alto (izquierda 1,3 fr, derecha 1 fr) con lomo central sombreado y clip en la derecha con 600 px o más en horizontal y con 700 px o más en cualquier orientación (768 x 1024 cae en dos páginas). **Qué se oculta**: la frase, en vertical con menos de 760 px de alto (una hoja) y en horizontal con menos de 420 px de alto; la pestaña y el clip, en horizontal con menos de 420 px de alto (640 x 360); el clip, además, siempre en una hoja; el logo de la cabecera, por debajo de 480 px de ancho. Los pasos se reparten el alto libre de la página izquierda (dos páginas) y la firma queda al pie. **Images**: los tres modos van **siempre en lista** (una casilla por fila, nunca en una fila), y las casillas se reparten el alto libre de la página de acción (44 px como mínimo cada una). **Fact or Fake**: título de normas, recuadro de aviso (icono, título, texto) y la ficha de ejemplo, que crece hasta llenar el hueco y va girada −1,5°. "Open the case" al final de la página de acción, a todo el ancho, 44 px como mínimo y siempre visible. **Tamaños** (comprobados): título del reto `clamp(48px, min(6vw, 10dvh), 88px)` en dos páginas (`clamp(40px, min(6vw, 9dvh), 64px)` si el alto es ≤ 700 px; 28 px en 640 x 360; en una hoja `clamp(32px, min(11.5vw, 6.5dvh), 46px)`, unos 41–45 px a 360–390 px de ancho); pasos `clamp(16px, 1.4vw, 20px)` en dos páginas (14 px si el alto es ≤ 700 px; 12 px en 640 x 360; en una hoja `clamp(13px, min(3.7vw, 2.1dvh), 14.4px)`, 13–14,4 px); nombre de modo hasta 26 px (`clamp(20px, 2vw, 26px)` en dos páginas; 18 px si el alto es ≤ 700 px; 15 px en 640 x 360; en una hoja `clamp(16px, min(5vw, 3dvh), 26px)`); afirmación de la ficha de ejemplo `clamp(21px, 1.8vw, 24px)` en dos páginas (18 px si el alto es ≤ 700 px; 13 px en 640 x 360; en una hoja 16–20 px, 20 px a partir de 760 px de alto); botones grises de la ficha 44 px en dos páginas, 32 px en una hoja, 24 px en 640 x 360. **Criterio de aceptación**: en 1920 x 1080, 1280 x 720, 640 x 360, 390 x 844 y 360 x 640, en inglés y en español y con los dos retos, no hay scroll de página ni de la carpeta, ningún texto se corta ni se solapa y "Open the case" se ve entero (capturas de referencia en `capturas/idiomas/instrucciones-*.png`, Chromium y WebKit). **Reserva** (R13; hoy no hace falta en esos tamaños): si no cupiera (zoom, texto ampliado), la que se desplaza por dentro es `.carpeta` (`overflow-y: auto`, `overscroll-behavior: contain`) y el botón queda pegado abajo (`position: sticky`); la pantalla nunca se desplaza.
- **R20. Español** [3.0, D-167]: todas las pantallas y estados de R1–R19 se comprueban también con `lang="es"` y los textos en español más largos de `js/textos.js` (y afirmaciones de 140, aclaraciones de 160 y 3 detalles de 80 caracteres en español). Si un texto en español no cabe, se acorta el texto (cronista), no se encoge la letra por debajo de los mínimos de cada regla (en `instrucciones`, los de R19). En `instrucciones` la comprobación incluye la pestaña (`instrucciones.pestana_*`), el título del aviso (`instrucciones.aviso_titulo`) y la etiqueta de la ficha de ejemplo, con los dos retos y en los cinco tamaños del criterio de R19. Los pasos de los dos retos no repiten la firma, los modos ni el aviso de ausencia (ya están en la pantalla) [D-167]. Ajuste de composición permitido para el español: quitar el espaciado entre letras (`:lang(es) .modo-nombre { letter-spacing: 0 }`), nunca bajar el tamaño de letra.
- **R11. Diálogo**: igual.

### 2.7 creditos.html y creditos.es.html [D-39, D-129, D-161]

- Dos páginas estáticas con la misma estructura de la 2.1 (`#creditos-imagenes`, `#creditos-afirmaciones`, tipografías, enlace de vuelta), generadas por `herramientas/creditos.mjs` en la misma ejecución: `creditos.html` con `TEXTOS.en` y `lang="en"`, `creditos.es.html` con `TEXTOS.es` y `lang="es"`. Mismas fuentes, licencias y CSP; deterministas byte a byte.
- El enlace de vuelta apunta a `index.html` en las dos (el idioma lo recuerda la preferencia guardada).
- Cada página enlaza a la otra con un enlace discreto ("Español" en la inglesa, "English" en la española, con `hreflang` y `lang`), para que el idioma de los créditos se pueda cambiar sin JS.
- `creditos.afirmaciones_texto` en inglés sigue siendo exacto (D-132); en español lo propone el cronista y lo aprueba el usuario.
