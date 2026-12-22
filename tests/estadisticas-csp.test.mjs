import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cspDe, CSP, analizarEstadisticas } from '../herramientas/paginas.mjs';
import { sinUrlsPermitidas } from '../herramientas/mensajes-validar.mjs';

const URL = 'https://estadisticas.ejemplo.workers.dev';

test('660: la CSP solo añade el Worker en connect-src cuando hay URL', () => {
  assert.equal(CSP, cspDe(null));
  assert.ok(!cspDe(null).includes('workers.dev'));
  const con = cspDe(URL);
  assert.ok(con.includes(`connect-src 'self' https://cloudflareinsights.com ${URL};`));
  assert.equal(cspDe('http://malo.example'), cspDe(null));
  assert.equal(cspDe(`${URL}/ruta`), cspDe(null));
});

test('660: analizarEstadisticas acepta null o un origen https y rechaza lo demás', () => {
  assert.deepEqual(analizarEstadisticas("export const URL_ESTADISTICAS = null;\n"), { url: null, errores: [] });
  assert.equal(analizarEstadisticas(`export const URL_ESTADISTICAS = '${URL}';\n`).url, URL);
  assert.ok(analizarEstadisticas("export const URL_ESTADISTICAS = 'http://x.dev';\n").errores.length > 0);
  assert.ok(analizarEstadisticas("const A = 1;\n").errores.length > 0);
  assert.ok(analizarEstadisticas("export const URL_ESTADISTICAS = null;\nexport const URL_ESTADISTICAS = null;\n").errores.length > 0);
});

test('660: la línea de URL_ESTADISTICAS es la única URL permitida en js/estadisticas.js', () => {
  assert.ok(!/https?:\/\//.test(sinUrlsPermitidas('js/estadisticas.js', `export const URL_ESTADISTICAS = '${URL}';\n`)));
  assert.ok(/https?:\/\//.test(sinUrlsPermitidas('js/estadisticas.js', `fetch('${URL}');\n`)));
  assert.ok(/https?:\/\//.test(sinUrlsPermitidas('js/otro.js', `export const URL_ESTADISTICAS = '${URL}';\n`)));
});
