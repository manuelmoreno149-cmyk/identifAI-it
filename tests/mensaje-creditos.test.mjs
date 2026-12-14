// Créditos preparados de Mensaje interceptado (spec 17.10, criterio 514): existen, pero la página no cambia.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FUENTES_MENSAJES, CREDITO_UDHR, TIPOGRAFIA_MENSAJES, TIPOGRAFIAS, ARCHIVOS_CREDITOS, creditosParaBanco } from '../herramientas/creditos.mjs';

test('514 FUENTES_MENSAJES tiene las 5 fuentes con licencia, URL y atribución', () => {
  assert.equal(FUENTES_MENSAJES.length, 5);
  // La UDHR está desactivada: su crédito se conserva aparte.
  assert.match(CREDITO_UDHR.nombre, /OHCHR/);
  for (const patron of [/Tatoeba/, /CLDR/, /Glottolog/, /Natural Earth/, /Noto/]) {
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

test('514 la página de créditos generada no cambia en la fase 1', () => {
  assert.deepEqual(TIPOGRAFIAS.map((t) => t.familia), ['Oswald', 'Special Elite']);
  for (const idioma of ['en', 'es']) {
    const html = creditosParaBanco({ version: 3, imagenes: [] }, idioma);
    for (const s of ['Noto', 'OHCHR', 'CLDR', 'Glottolog', 'Natural Earth']) assert.ok(!html.includes(s), `${idioma}: ${s}`);
    const publicada = fs.readFileSync(path.join(import.meta.dirname, '..', ARCHIVOS_CREDITOS[idioma]), 'utf8');
    assert.ok(!/Noto|OHCHR|Glottolog|Natural Earth/.test(publicada), idioma);
  }
});
