// Descargas y lectores de Mensaje interceptado (spec 17.5.1, criterio 503). Sin red: miniaturas en tests/fixtures/mensajes/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  leerXml,
  leerIndiceUdhr,
  extraerArticulos,
  listaUdhr,
  leerCsv,
  leerGlottolog,
  leerTerritorios,
  leerAlias,
  leerGeoJson,
  comprobarUrl,
  descargar,
  leerDescarga,
  ARCHIVOS_FIJOS,
  AGENTE,
  TAMANO_MAXIMO
} from '../herramientas/mensajes-fuentes.mjs';

const FIX = path.join(import.meta.dirname, 'fixtures', 'mensajes');
const leer = (f) => fs.readFileSync(path.join(FIX, f), 'utf8');

test('503 XML de UDHR: artículos 1 a 30, sin títulos, notas ni preámbulo, con entidades', () => {
  assert.deepEqual(extraerArticulos(leer('udhr_mini.xml')), [
    { art: 1, parrafos: ['Uno & dos <tres> AB con varios espacios.'] },
    { art: 2, parrafos: ['Primer punto del artículo dos.', 'Segundo punto1 del artículo dos.'] }
  ]);
});

test('503 XML: rechaza DOCTYPE, entidades propias o externas y documentos mal formados', () => {
  const malos = [
    '<!DOCTYPE udhr SYSTEM "x.dtd"><udhr/>',
    '<!DOCTYPE udhr [<!ENTITY e SYSTEM "file:///etc/passwd">]><udhr>&e;</udhr>',
    '<udhr>&desconocida;</udhr>',
    '<udhr>a & b</udhr>',
    '<udhr>&#0;</udhr>',
    '<udhr><a></b></udhr>',
    '<udhr><a></udhr>',
    '<udhr/><udhr/>',
    'texto',
    '<udhr a=b></udhr>'
  ];
  for (const xml of malos) assert.throws(() => leerXml(xml), /XML/, xml);
  assert.throws(() => extraerArticulos('<otra/>'), /raíz/);
});

test('índice de UDHR y lista de descargas: solo stage 4', () => {
  const indice = leerIndiceUdhr(leer('index_mini.xml'));
  assert.deepEqual(
    indice.map((e) => [e.f, e.iso, e.alfabeto, e.stage, e.ohchr]),
    [
      ['xxa', 'xxa', 'Latn', 4, 'aa1'],
      ['xxb', 'xxb', 'Cyrl', 2, 'bb1'],
      ['xxc_DE', 'xxc', 'Latn', 4, '']
    ]
  );
  assert.deepEqual(Object.keys(listaUdhr(indice)), ['udhr/udhr_xxa.xml', 'udhr/udhr_xxc_DE.xml']);
  assert.throws(() => leerIndiceUdhr("<udhrs><udhr f='../x' iso639-3='xxa' stage='4'/></udhrs>"), /no válidos/);
});

test('503 CSV con comillas, comas y saltos de línea en campos', () => {
  const filas = leerCsv(leer('glottolog_mini.csv'));
  assert.equal(filas.length, 4);
  assert.equal(filas[1].Name, 'Latvian, "Standard"');
  assert.match(filas[1].Countries, /^LV;\r?\nLT$/);
  assert.throws(() => leerCsv('a,b\n"x,1\n'), /sin cerrar/);
  assert.throws(() => leerCsv('a,b\nx"y,1\n'), /comillas/);
  assert.throws(() => leerCsv('a,b\n1\n'), /campos/);
  const g = leerGlottolog(leer('glottolog_mini.csv'));
  assert.deepEqual([g.get('lit').glottocode, g.get('lit').lat, g.get('lit').familia], ['lith1251', 55.17, 'indo1319']);
  assert.equal(g.get('xxz').lat, null);
  assert.throws(() => leerGlottolog('a,b\n1,2\n'), /columna/);
});

test('CLDR y GeoJSON rechazan lo que no esperan', () => {
  const territorios = leerTerritorios(JSON.stringify({ supplemental: { territoryInfo: { LT: { _population: '2700000', languagePopulation: { lt: { _populationPercent: '85' } } } } } }));
  assert.deepEqual([...territorios.get('LT').lenguas], [['lt', 85]]);
  const alias = leerAlias(JSON.stringify({ supplemental: { metadata: { alias: { languageAlias: { lit: { _replacement: 'lt', _reason: 'overlong' } } } } } }));
  assert.equal(alias.get('lit').destino, 'lt');
  for (const malo of ['{}', 'x', '[]']) {
    assert.throws(() => leerTerritorios(malo));
    assert.throws(() => leerAlias(malo));
    assert.throws(() => leerGeoJson(malo));
  }
  const punto = { type: 'FeatureCollection', features: [{ properties: {}, geometry: { type: 'Point', coordinates: [0, 0] } }] };
  assert.throws(() => leerGeoJson(JSON.stringify(punto)), /geometría/);
});

test('503 solo https a los dominios de la lista', async () => {
  for (const url of Object.values(ARCHIVOS_FIJOS)) assert.equal(comprobarUrl(url), url);
  for (const url of ['http://raw.githubusercontent.com/a', 'https://example.com/a', 'https://raw.githubusercontent.com.example.com/a', 'file:///etc/passwd', 'https://u:p@raw.githubusercontent.com/a', 'nada']) {
    assert.throws(() => comprobarUrl(url), /URL/, url);
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mensajes-'));
  try {
    await assert.rejects(descargar(dir, { 'x/a.json': 'https://example.com/a' }, { pedir: () => assert.fail('no debe pedir'), pausaMs: 0 }), /dominios/);
    await assert.rejects(descargar(dir, { '../fuera.json': 'https://raw.githubusercontent.com/a' }, { pausaMs: 0 }), /Ruta/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('descarga con manifiesto: no repite si la huella coincide y detecta cambios', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mensajes-'));
  const peticiones = [];
  const pedir = async (url, opciones) => {
    peticiones.push(url);
    assert.equal(opciones.redirect, 'error');
    assert.deepEqual(opciones.headers, { 'User-Agent': AGENTE });
    return new Response('contenido');
  };
  const lista = { 'x/a.json': 'https://raw.githubusercontent.com/o/r/a.json' };
  try {
    assert.deepEqual(await descargar(dir, lista, { pedir, pausaMs: 0 }), { nuevos: 1, repetidos: 0 });
    assert.deepEqual(await descargar(dir, lista, { pedir, pausaMs: 0 }), { nuevos: 0, repetidos: 1 });
    assert.equal(leerDescarga(dir, 'x/a.json').toString(), 'contenido');
    fs.writeFileSync(path.join(dir, 'x', 'a.json'), 'otro');
    assert.throws(() => leerDescarga(dir, 'x/a.json'), /manifiesto/);
    assert.deepEqual(await descargar(dir, lista, { pedir, pausaMs: 0 }), { nuevos: 1, repetidos: 0 });
    assert.equal(peticiones.length, 2);
    const grande = async () => new Response('x', { headers: { 'content-length': String(TAMANO_MAXIMO + 1) } });
    await assert.rejects(descargar(dir, { 'x/b.json': 'https://raw.githubusercontent.com/o/r/b.json' }, { pedir: grande, pausaMs: 0 }), /tamaño/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
