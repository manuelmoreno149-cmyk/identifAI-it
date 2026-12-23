// Créditos preparados de Mensaje interceptado (spec 17.10, criterio 514): existen, pero la página no cambia.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FUENTES_MENSAJES, CREDITO_UDHR, TIPOGRAFIA_MENSAJES, TIPOGRAFIAS, ARCHIVOS_CREDITOS, creditosParaBanco } from '../herramientas/creditos.mjs';

test('514 FUENTES_MENSAJES tiene las 6 fuentes con licencia, URL y atribución', () => {
  assert.equal(FUENTES_MENSAJES.length, 6);
  // La UDHR está desactivada: su crédito se conserva aparte.
  assert.match(CREDITO_UDHR.nombre, /OHCHR/);
  for (const patron of [/Tatoeba/, /CLDR/, /Glottolog/, /Natural Earth/, /Noto/, /Wikidata/]) {
    assert.equal(FUENTES_MENSAJES.filter((f) => patron.test(f.nombre)).length, 1, String(patron));
  }
  for (const f of FUENTES_MENSAJES) {
    for (const campo of ['nombre', 'licencia', 'atribucion']) assert.ok(typeof f[campo] === 'string' && f[campo] !== '', `${f.nombre}: ${campo}`);
    assert.equal(new URL(f.url).protocol, 'https:');
  }
  assert.match(FUENTES_MENSAJES[0].licencia, /CC BY 2\.0 FR.*CC0 1\.0/);
  assert.match(FUENTES_MENSAJES[1].licencia, /Unicode License v3/);
  assert.match(FUENTES_MENSAJES[2].licencia, /CC BY 4\.0/);
  assert.match(FUENTES_MENSAJES[2].atribucion, /250 km/);
  assert.equal(FUENTES_MENSAJES[3].atribucion, 'Made with Natural Earth.');
  assert.deepEqual(TIPOGRAFIA_MENSAJES, { familia: 'Noto', licencia: 'SIL Open Font License 1.1', archivo: 'fonts/OFL-noto.txt' });
});

test('514 sin lanzamiento la página de créditos no lleva Mensaje interceptado; la publicada (ya lanzado) sí', () => {
  assert.deepEqual(TIPOGRAFIAS.map((t) => t.familia), ['Oswald', 'Special Elite', 'Share Tech Mono']);
  for (const idioma of ['en', 'es']) {
    const html = creditosParaBanco({ version: 3, imagenes: [] }, idioma, undefined, undefined, false);
    for (const s of ['Noto', 'OHCHR', 'CLDR', 'Glottolog', 'Natural Earth']) assert.ok(!html.includes(s), `${idioma}: ${s}`);
    const publicada = fs.readFileSync(path.join(import.meta.dirname, '..', ARCHIVOS_CREDITOS[idioma]), 'utf8');
    assert.ok(/Noto/.test(publicada) && /Glottolog/.test(publicada) && /Natural Earth/.test(publicada) && /Tatoeba/.test(publicada) && !/OHCHR/.test(publicada), idioma);
  }
});

test('539 créditos: sin lanzamiento la página no cambia; con él, sección de Mensaje interceptado y Noto', () => {
  const banco = { version: 3, imagenes: [{ fuente: 'Fuente A', licencia: 'CC0' }] };
  for (const idioma of ['en', 'es']) {
    const sin = creditosParaBanco(banco, idioma, undefined, undefined, false);
    assert.equal(creditosParaBanco(banco, idioma), creditosParaBanco(banco, idioma, undefined, undefined, true), 'el repositorio ya tiene lanzamiento de mensaje');
    assert.ok(!/creditos-mensajes|Tatoeba|Noto|OHCHR/.test(sin));

    const con = creditosParaBanco(banco, idioma, undefined, undefined, true);
    assert.equal(con.match(/id="creditos-mensajes"/g).length, 1);
    assert.match(con, /<section id="creditos-mensajes" aria-labelledby="creditos-mensajes-titulo">/);
    assert.ok(con.includes('id="creditos-mensajes-titulo"'));
    const seccion = /<section id="creditos-mensajes"[\s\S]*?<\/section>/.exec(con)[0];
    const items = seccion.match(/<li>[\s\S]*?<\/li>/g);
    assert.equal(items.length, 6);
    for (const f of FUENTES_MENSAJES) {
      const item = items.find((i) => i.includes(`>${f.nombre}</a>`));
      assert.ok(item, f.nombre);
      assert.ok(item.includes(`href="${f.url}"`) && item.includes('rel="noopener"') && item.includes(f.licencia), f.nombre);
      assert.ok(item.includes(f.atribucion.replaceAll('&', '&amp;')) || item.includes(f.atribucion), `atribución de ${f.nombre}`);
    }
    assert.ok(!/target=/.test(seccion), 'sin target');
    assert.match(con, /Noto · SIL Open Font License 1\.1 \(<a href="[./]*fonts\/OFL-noto\.txt">/);
    // Quitar la sección y Noto devuelve la página de antes, byte a byte.
    const sinSeccion = con.replace(seccion, '').replace(/\n\s*<li>Noto[^\n]*<\/li>/, '');
    assert.equal(sinSeccion.replace(/\s+/g, ' '), sin.replace(/\s+/g, ' '));
  }
});
