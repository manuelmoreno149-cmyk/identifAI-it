// Mapamundi de Mensaje interceptado (spec 17.2.4, criterio 504). El mapa real (data/mapa.json) va versionado.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { construirMapa, simplificarAnillo, codigoPais, textoMapa, MAPA_MAX_BYTES } from '../herramientas/mensajes-mapa.mjs';
import { validarMapa, decodificarMapa, dentroDePoligono } from '../js/mensaje.js';

const cuadrado = (x, y, lado) => [
  [x, y],
  [x + lado, y],
  [x + lado, y + lado],
  [x, y + lado],
  [x, y]
];
const entidad = (ISO_A2_EH, ADM0_A3, ...poligonos) => ({ propiedades: { ISO_A2_EH, ADM0_A3, NAME: ADM0_A3 }, poligonos });

test('504 país diminuto, islote, hueco y equivalencias', () => {
  const { mapa, descartadas } = construirMapa([
    entidad('VA', 'VAT', [cuadrado(12.45, 41.9, 0.004)]),
    entidad('ES', 'ESP', [cuadrado(-9, 36, 8), cuadrado(-5, 40, 0.05)], [cuadrado(1, 39, 0.1)], [cuadrado(3, 40, 1)]),
    entidad('-99', 'SOL', [cuadrado(45, 9, 3)]),
    entidad('SO', 'SOM', [cuadrado(45, 2, 3)]),
    entidad('-99', 'KAS', [cuadrado(77, 35, 1)])
  ]);
  assert.ok(validarMapa(mapa));
  assert.deepEqual(Object.keys(mapa.paises), ['ES', 'SO', 'VA']);
  // El anillo mayor de un país de 0,004° de lado sobrevive como caja de 4 puntos.
  assert.equal(mapa.paises.VA.length, 1);
  assert.equal(mapa.paises.VA[0][0].length, 8);
  // El islote de 0,01 grados² y el hueco de 0,0025 se descartan; la isla de 1 grado² queda.
  assert.equal(mapa.paises.ES.length, 2);
  assert.equal(mapa.paises.ES[0].length, 1);
  assert.equal(mapa.paises.SO.length, 2);
  assert.deepEqual(descartadas, ['KAS']);
  const paises = decodificarMapa(mapa);
  assert.ok(paises.get('VA').some((p) => dentroDePoligono({ lat: 41.902, lon: 12.452 }, p)));
  assert.equal(codigoPais({ ISO_A2_EH: '-99', ADM0_A3: 'CYN' }), 'CY');
});

test('504 simplificación: quita puntos colineales y conserva los del antimeridiano', () => {
  const anillo = [
    [0, 0],
    [1, 0.001],
    [2, 0],
    [2, 2],
    [0, 2]
  ];
  assert.equal(simplificarAnillo(anillo).length, 4);
  const conBorde = [
    [180, 0],
    [180, 1],
    [180, 2],
    [178, 2],
    [178, 0]
  ];
  assert.deepEqual(simplificarAnillo(conBorde), conBorde);
});

const RUTA = path.resolve(import.meta.dirname, '..', 'data', 'mapa.json');

test('504 mapa real: países diminutos presentes, válido y de 600 KB como mucho', () => {
  const texto = fs.readFileSync(RUTA, 'utf8').replace(/\r\n/g, '\n');
  const mapa = JSON.parse(texto);
  assert.ok(validarMapa(mapa));
  assert.equal(textoMapa(mapa), texto);
  assert.ok(Buffer.byteLength(texto) <= MAPA_MAX_BYTES, `${Buffer.byteLength(texto)} bytes`);
  for (const c of ['AD', 'MT', 'MC', 'SM', 'VA', 'LI', 'SG', 'BH', 'TV', 'NR', 'MV', 'ES', 'FR', 'JP', 'LT', 'TZ', 'SO', 'CY', 'XK', 'TW', 'AQ']) {
    assert.ok(mapa.paises[c], c);
  }
  const paises = decodificarMapa(mapa);
  const dentro = (c, lat, lon) => paises.get(c).some((p) => dentroDePoligono({ lat, lon }, p));
  for (const [c, lat, lon] of [['ES', 40.4, -3.7], ['FR', 48.85, 2.35], ['JP', 35.68, 139.7], ['LT', 54.7, 25.3], ['TZ', -6.8, 39.2], ['AQ', -85, 0], ['RU', 66, -175]]) {
    assert.ok(dentro(c, lat, lon), `${c} ${lat} ${lon}`);
  }
});
