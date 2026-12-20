# Lanzamiento de Mensaje interceptado

Estado (2026-12-20): **lanzado**. Mensaje n.º 1 = **2026-12-21** (00:00 de Madrid). Lote real de 14 días (n.º 1 a 14, hasta el **2027-01-03**) publicado y certificado por el usuario. `LANZAMIENTOS.mensaje = '2026-12-21'` y `SERIES.mensaje = 'mensajes'` fijados en `js/diario.js`. Spec 3.9, sección 19 (`docs/especificacion/19-lanzamiento-mensaje.md`); decisiones D-388 a D-395.

Regla de oro (18.1.1): nunca hay fecha sin datos ni datos sin fecha. Todo va en un único commit en la rama y luego en `main`.

## Lo que se activa con la fecha (preparado antes y ya activo)

- `herramientas/paginas.mjs` (`ajustes.mensaje` sale de `LANZAMIENTOS.mensaje`): marcas `solo-mensaje` / `sin-mensaje`, front matter `descripcion_mensaje`, `titulo_mensaje`, `h1_mensaje`; variantes `raiz.lema_mensaje` y `seo.descripcion_juego_mensaje` («cuatro casos») en `index.html`, `en/index.html` y `es/index.html`.
- Tarjeta 04 de la portada sin `aria-disabled` ni `data-proxima="si"`; `js/main.js` la deja «Próximamente / Coming soon» con «Message No. 1 · fecha» hasta el día 1 y la activa desde entonces.
- Contenido condicionado en `herramientas/contenido/{en,es}/`: `sobre.html`, `preguntas.html`, `como_jugar.html`, `privacidad.html`, `cookies.html`.
- Créditos (`herramientas/creditos.mjs`): sección de Mensaje interceptado (Tatoeba, Unicode CLDR, Glottolog, Natural Earth, Wikidata, Noto) y `fonts/OFL-noto.txt`.
- `tests/lanzamiento-mensaje.test.mjs`: falla si queda «tres/three challenges», «próximamente/coming soon», «llegará pronto» o la tarjeta desactivada, o si faltan las fuentes en los créditos.

## Pasos del día del lanzamiento

- [x] 1. Punto de partida: `npm test` y `npm run validar -- --estricto` en verde.
- [x] 2. Propuesta del lote real con `npm run mensajes` (14 días). En el día 1 se usó `--inventar=N.P` para cambiar un real por un inventado (máx. 2 inventados por día) [D-390].
- [x] 3. Revisión y certificación del usuario en la página de revisión [D-389].
- [x] 4. Publicación con `npm run mensajes -- --revisado`: `data/mensajes/1..14.json`, `fonts/mensajes/*.woff2` y `fonts/OFL-noto.txt`.
- [x] 5. Fecha fijada en `js/diario.js`: `mensaje: '2026-12-21'` en `LANZAMIENTOS` y `mensaje: 'mensajes'` en `SERIES` [D-388; adelantada un día desde el 2026-12-22].
- [x] 6. Regenerado: `npm run paginas`, `npm run creditos`, `npm run validar -- --estricto`.
- [x] 7. `git diff` revisado.
- [x] 8. Comprobaciones en local (`?fecha=`), en inglés y español.
- [ ] 9. Commit único `feat: lanzamiento de Mensaje interceptado (2026-12-21)` y merge en `main`; verificar que la Action del archivo corre solo en `main`. (Pendiente de confirmar por el coordinador.)
- [x] 10. Spec (3.9) y `docs/DECISIONES.md` (D-388 a D-395). **Falta `CLAUDE.md`** (texto propuesto en 19.8, requisito P20; no lo edita el inspector-jefe).

## Hecho además del lanzamiento

- [x] Imagen Open Graph regenerada con «Four daily challenges» / «Cuatro retos al día» [D-391].
- [x] Aviso legal (`herramientas/contenido/{en,es}/aviso_legal.html`) con los cuatro retos; sigue sin publicarse hasta activar los anuncios [D-392].
- [x] JSON-LD de las preguntas frecuentes: se queda en `Article`, sin `FAQPage` [D-393].
- [x] Pruebas de navegador de la traducción solo en Chromium [D-394].
- [x] DP-193 a DP-199 cerradas con su opción por defecto [D-395].

## Lo que falta

1. **Reponer el lote antes del Mensaje n.º 14 (2027-01-03)**: `npm run mensajes` (propone desde el n.º 15), revisión y certificación del usuario, `--revisado`, `npm run paginas`, `npm run creditos`, `npm run validar -- --estricto`. Sin lote nuevo, el 2027-01-04 la tarjeta sale «Sin caso hoy». Margen recomendado: proponer el lote hacia el 2026-12-28.
2. **`validar` avisa del lote corto**: comprobar que avisa cuando quedan menos de 7 días de Mensaje interceptado (DP-200); si no, tarea 248 del archivero.
3. **Fase 3: archivo público de Mensaje interceptado**: página por día o por mensaje, apartado en el índice del archivo (`archivo.html`), sitemap y créditos de cada frase publicada (`frasesDeFichas` ya existe). Necesita spec propia (tarea 250). Hasta entonces no se publica ningún mensaje en claro.
4. **`CLAUDE.md`**: aplicar el texto de 19.8 (cuatro retos activos, Mensaje n.º 1 = 2026-12-21, lote publicado, sin «Próximamente» ni «en preparación»).
