// Geodesia y puntuación de Mensaje interceptado (spec 17.4, criterios 499 y 500).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  distanciaKm,
  dentroDePoligono,
  distanciaPoligonoKm,
  distanciaCirculoKm,
  distanciaArcoKm,
  decodificarMapa,
  distanciaZonasKm,
  puntosPorDistancia,
  puntuarMensaje,
  normalizarLon
} from '../js/mensaje.js';

const p = (lat, lon) => ({ lat, lon });
const cerca = (valor, esperado, tolerancia) => assert.ok(Math.abs(valor - esperado) <= tolerancia, `${valor} no está a ${tolerancia} de ${esperado}`);
const rect = (x0, x1, y0, y1) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1]
];
const paises = (obj) => new Map(Object.entries(obj));
const real = (zonas) => ({ t: 0, p: [], c: [], ...zonas });
const punto = (lat, lon) => ({ tipo: 'punto', lat, lon });
const puntosDe = (ficha, lat, lon, mapa = new Map()) => puntuarMensaje({ ficha, respuesta: punto(lat, lon), paises: mapa });

test('G1, G2 distancias de referencia', () => {
  cerca(distanciaKm(p(0, 0), p(0, 1)), 111.195, 0.001);
  cerca(distanciaKm(p(0, 0), p(90, 0)), 10007.557, 0.01);
});

test('G3, G4 círculos', () => {
  cerca(distanciaCirculoKm(p(0, 2), [0, 0, 100]), 122.39, 0.01);
  assert.equal(puntosDe(real({ c: [[0, 0, 100]] }), 0, 2), 969);
  const lon249 = 249 / distanciaKm(p(0, 0), p(0, 1));
  assert.equal(distanciaCirculoKm(p(0, lon249), [0, 0, 250]), 0);
  assert.equal(puntosDe(real({ c: [[0, 0, 250]] }), 0, lon249), 1000);
});

test('G5, G6, G7 antimeridiano', () => {
  const mapa = paises({ AA: [[rect(-180, -179, -1, 1)]] });
  const ficha = real({ p: ['AA'] });
  const d = (lat, lon) => distanciaZonasKm(p(lat, lon), ficha, mapa);
  cerca(d(0, 179.5), 55.597, 0.01);
  assert.equal(puntosDe(ficha, 0, 179.5, mapa), 986);
  assert.equal(dentroDePoligono(p(0, -179.5), mapa.get('AA')[0]), true);
  assert.equal(puntosDe(ficha, 0, -179.5, mapa), 1000);
  cerca(d(0, 178), 222.39, 0.01);
  assert.equal(puntosDe(ficha, 0, 178, mapa), 944);
});

test('G8, G9 hueco', () => {
  const poligono = [rect(-10, 10, -10, 10), rect(-5, 5, -5, 5)];
  const mapa = paises({ AA: [poligono] });
  assert.equal(dentroDePoligono(p(0, 0), poligono), false);
  cerca(distanciaPoligonoKm(p(0, 0), poligono), 555.975, 0.01);
  assert.equal(puntosDe(real({ p: ['AA'] }), 0, 0, mapa), 861);
  assert.equal(dentroDePoligono(p(0, 7), poligono), true);
  assert.equal(puntosDe(real({ p: ['AA'] }), 0, 7, mapa), 1000);
});

test('G10, G11 polo', () => {
  const anillo = [];
  for (let lon = -180; lon <= 180; lon += 10) anillo.push([lon, -60]);
  anillo.push([180, -90], [-180, -90]);
  const mapa = paises({ AQ: [[anillo]] });
  const ficha = real({ p: ['AQ'] });
  assert.equal(dentroDePoligono(p(-89, 0), [anillo]), true);
  assert.equal(puntosDe(ficha, -89, 0, mapa), 1000);
  cerca(distanciaPoligonoKm(p(-50, 0), [anillo]), 1111.951, 0.01);
  assert.equal(puntosDe(ficha, -50, 0, mapa), 722);
});

test('G12 borde largo por un paralelo', () => {
  const poligono = [rect(-120, -100, 30, 49)];
  const mapa = paises({ AA: [poligono] });
  cerca(distanciaPoligonoKm(p(49.5, -110), poligono), 55.6, 0.3);
  assert.equal(puntosDe(real({ p: ['AA'] }), 49.5, -110, mapa), 986);
  // Sin partir el borde, el arco entre las dos esquinas saldría mucho más cerca.
  assert.ok(distanciaArcoKm(p(49.5, -110), p(49, -120), p(49, -100)) < 35);
});

test('G13, G14 lejos y puntosPorDistancia', () => {
  cerca(distanciaCirculoKm(p(0, 0), [0, 90, 250]), 9757.6, 0.1);
  assert.equal(puntosDe(real({ c: [[0, 90, 250]] }), 0, 0), 0);
  assert.deepEqual([4000, 3999.4, 0, 2000].map(puntosPorDistancia), [0, 0, 1000, 500]);
  for (const malo of [-1, NaN, '3', null, undefined]) assert.throws(() => puntosPorDistancia(malo), TypeError);
});

test('G15, G16 puntuarMensaje', () => {
  const inventado = { t: 1, p: [], c: [] };
  assert.equal(puntuarMensaje({ ficha: inventado, respuesta: { tipo: 'sello' } }), 1000);
  assert.equal(puntosDe(inventado, 0, 0), 0);
  assert.equal(puntuarMensaje({ ficha: real({ c: [[0, 0, 1]] }), respuesta: { tipo: 'sello' } }), 0);
  assert.throws(() => puntosDe(real({ p: ['ZZ'] }), 0, 0), TypeError);
  const mapa = paises({ AA: [[rect(100, 101, 40, 41)]], BB: [[rect(-1, 1, -1, 1)]] });
  assert.equal(puntosDe(real({ p: ['AA', 'BB'] }), 0, 0, mapa), 1000);
  for (const respuesta of [null, {}, { tipo: 'otro' }, { tipo: 'punto', lat: 91, lon: 0 }, { tipo: 'punto', lat: NaN, lon: 0 }]) {
    assert.throws(() => puntuarMensaje({ ficha: inventado, respuesta }), TypeError);
  }
  assert.throws(() => puntuarMensaje({ ficha: { t: 2 }, respuesta: { tipo: 'sello' } }), TypeError);
});

test('decodificarMapa deshace los deltas en centésimas', () => {
  const mapa = decodificarMapa({ escala: 100, paises: { ES: [[[-935, 4379, 12, -3, 1, 1]]] } });
  assert.deepEqual(mapa.get('ES'), [
    [
      [
        [-9.35, 43.79],
        [-9.23, 43.76],
        [-9.22, 43.77]
      ]
    ]
  ]);
});

test('normalizarLon', () => {
  assert.deepEqual([180, -180, 190, -190, 540, 0].map(normalizarLon), [-180, -180, -170, 170, -180, 0]);
});

test('500 propiedades en 2 000 puntos aleatorios', () => {
  let s = 20261214;
  const azar = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0), s / 4294967296);
  const alAzar = () => p((Math.asin(2 * azar() - 1) * 180) / Math.PI, azar() * 360 - 180);
  const poligono = [rect(-30, 40, -20, 35), rect(-5, 10, 0, 15)];
  const mapa = paises({ AA: [poligono] });
  const ficha = real({ p: ['AA'], c: [[50, 100, 300]] });
  let dentro = 0;
  for (let k = 0; k < 2000; k++) {
    const a = alAzar();
    const b = alAzar();
    const c = alAzar();
    const ab = distanciaKm(a, b);
    assert.ok(ab >= 0);
    cerca(ab, distanciaKm(b, a), 1e-9);
    assert.ok(ab <= distanciaKm(a, c) + distanciaKm(c, b) + 1e-6);
    const d = distanciaPoligonoKm(a, poligono);
    if (dentroDePoligono(a, poligono)) {
      dentro++;
      assert.equal(d, 0);
    } else assert.ok(d > 0);
    const puntos = puntosDe(ficha, a.lat, a.lon, mapa);
    assert.ok(Number.isInteger(puntos) && puntos >= 0 && puntos <= 1000);
    assert.equal(puntosDe(ficha, a.lat, a.lon + 360, mapa), puntos);
    assert.equal(puntosDe(ficha, a.lat, a.lon - 360, mapa), puntos);
  }
  assert.ok(dentro > 50, 'la muestra cubre puntos dentro');
});
