# Lanzamiento de Mensaje interceptado: pasos del día

Estado: el código, los textos y las páginas condicionadas ya están preparados en la rama `feature/mensaje-datos`. Sin entrada `mensaje` en `LANZAMIENTOS` (`js/diario.js`) no cambia ninguna página publicada. Con ella, todo lo que sigue se activa solo.

Regla de oro (18.1.1): nunca hay fecha sin datos ni datos sin fecha. Todo va en un único commit en la rama y luego en `main`, con la fecha posterior al commit.

## Lo que ya está hecho y se activa con la fecha

- `herramientas/paginas.mjs` (con `ajustes.mensaje`, que sale de `LANZAMIENTOS.mensaje`):
  - Marcas `solo-mensaje` / `sin-mensaje` y front matter `descripcion_mensaje`, `titulo_mensaje`, `h1_mensaje` en las páginas de contenido.
  - Variantes de texto de lista cerrada (`CLAVES_CON_VARIANTE_MENSAJE`): `raiz.lema` y `seo.descripcion_juego` pasan a `raiz.lema_mensaje` y `seo.descripcion_juego_mensaje` («cuatro casos»). Afecta a `index.html`, `en/index.html`, `es/index.html` (descripción, Open Graph y JSON-LD WebSite). `js/main.js` aplica la misma descripción al cambiar de idioma.
  - La tarjeta 04 de la portada sale sin `aria-disabled` ni `data-proxima="si"`. `js/main.js` la deja «Próximamente / Coming soon» con «Message No. 1 · fecha» hasta el día 1 y activa el caso desde entonces.
- Contenido condicionado a la fecha en `herramientas/contenido/{en,es}/`: `sobre.html` («cuatro retos», lista con el cuarto reto, numeración), `preguntas.html` (primera respuesta y casos anteriores, más las preguntas propias del reto), `como_jugar.html` (sección propia y fuera el aviso de «llegará pronto»), `privacidad.html` y `cookies.html` (almacenes `identifaiit.mensaje.*`).
- Créditos (`herramientas/creditos.mjs`): con fecha, sección de Mensaje interceptado con Tatoeba, Unicode CLDR, Glottolog, Natural Earth, Wikidata (CC0 1.0, gentilicios) y Noto, más la licencia `fonts/OFL-noto.txt`.
- Sitemap y archivo: sin cambios. La página pública del archivo de Mensaje interceptado es de la fase 3 y no existe todavía.
- `tests/lanzamiento-mensaje.test.mjs`: simula en memoria una fecha ficticia (`generarSitio` con `lanzamientos` inyectado; no escribe nada) y falla si queda «tres/three challenges», «próximamente/coming soon», «llegará pronto» o la tarjeta desactivada, o si faltan las fuentes en los créditos.

## Pasos del día del lanzamiento

Pide permiso al usuario para la fecha y para publicar. No uses `--revisado` sin su certificación.

1. Comprobar el punto de partida: rama limpia, `npm test` y `npm run validar -- --estricto` en verde (si falla solo por el archivo atrasado, ejecutar `npm run paginas`).
2. Proponer el lote real: `npm run mensajes` (con `--dias=K` si aún no hay fecha, para generar los días que se publicarán desde la fecha). Se escribe `privado/mensajes/propuesta.json` y la página de revisión `capturas/mensajes/revision.html`. Si hay una propuesta pendiente: `--descartar=N.P` o `--nueva`.
3. El usuario revisa cada mensaje en la página de revisión con la lista de comprobación (`LISTA_REVISION_MENSAJES`) y lo certifica. Nada de textos, idiomas ni zonas en la consola ni en los mensajes del chat.
4. Publicar con `npm run mensajes -- --revisado`: escribe `data/mensajes/1..N.json`, `fonts/mensajes/*.woff2` y `fonts/OFL-noto.txt`. Nunca por cuenta propia: solo tras la certificación.
5. Fijar la fecha: en `js/diario.js`, añadir `mensaje: 'AAAA-MM-DD'` a `LANZAMIENTOS` y `mensaje: 'mensajes'` a `SERIES` (agente-de-campo; la fecha debe ser posterior al commit y al día en que corre la Action).
6. Regenerar: `npm run paginas`, `npm run creditos` y `npm run validar -- --estricto`. Debe pasar sin errores (con lanzamiento exige `data/mensajes/`, `fonts/OFL-noto.txt` y la sección de créditos).
7. Revisar `git diff`: solo deben cambiar `js/diario.js`, `data/mensajes/`, `fonts/`, la raíz, `en/`, `es/` (juego, sobre, cómo jugar, preguntas, privacidad, cookies, créditos) y, si toca, el archivo atrasado de Images/caja.
8. Comprobaciones: `npm test`; `npx serve` y abrir `?fecha=AAAA-MM-DD` (día 1) en 360x640 y 640x360, en inglés y español; la tarjeta activa, el caso 1 completo, la ficha tras responder, el PNG de compartir; antes de la fecha, la tarjeta «Próximamente / Message No. 1 · fecha». Con `?probar=mensaje` ya no funciona (se cierra al haber fecha).
9. Commit único: `feat: lanzamiento de Mensaje interceptado (AAAA-MM-DD)`, y luego fusionar en `main`. Verificar que la Action del archivo corre solo en `main`.
10. Después: actualizar `CLAUDE.md` («tres retos activos y uno próximamente» pasa a cuatro activos y la sección del lanzamiento), la spec y `docs/DECISIONES.md`.

## Lo que falta aparte de la fecha y el lote real

- Lote real de Mensaje interceptado: no existe `data/mensajes/` ni `fonts/mensajes/`. Genéralo y revísalo con los pasos 2 a 4. Hace falta lote para cada día desde la fecha (número 1) y un plan para reponer antes de que se agote (`validar` avisa).
- Imagen Open Graph (`img/og/portada-en.png` y `portada-es.png`, plantilla `herramientas/plantillas/og.html`): dice «Two cases a day» / «Dos casos al día», ya desactualizado con la caja. Regenerar con `npm run og` (Playwright) y decidir el lema. No depende de la fecha, pero conviene ponerlo al día antes.
- Aviso legal (`herramientas/contenido/{en,es}/aviso_legal.html`): habla de «dos retos»; solo se genera al activar los anuncios, pero hay que actualizarlo entonces.
- JSON-LD: las preguntas frecuentes usan `Article`, no `FAQPage`; no se ha creado `FAQPage` (no existía). Decidir si se quiere.
- Archivo público de Mensaje interceptado (fase 3): página por día o por mensaje, enlace en el índice del archivo, sitemap y créditos de cada frase publicada (`frasesDeFichas` ya existe). No se activa con la fecha.
- `docs/especificacion/` y `CLAUDE.md`: mencionan «tres retos activos y uno próximamente»; se actualizan al lanzar (paso 10).
- `archivo.html` de contenido habla de las secciones del archivo de Images, Fact or Fake y la caja: añadir la de Mensaje interceptado cuando exista (fase 3).
