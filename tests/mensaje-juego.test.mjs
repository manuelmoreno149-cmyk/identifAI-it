// Mensaje interceptado, fase 2: puntos más cercanos, figuras, tramos y prueba local (spec 18.4.1, criterios 518-524).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  distanciaKm,
  distanciaArcoKm,
  distanciaZonasKm,
  decodificarMapa,
  puntoMasCercanoArco,
  puntoMasCercanoPoligono,
  puntoMasCercanoCirculo,
  puntoMasCercanoZonas,
  circuloGeodesico,
  arcoGeodesico,
  paisesPrincipales,
  paisDeCirculo,
  tramoPuntos,
  totalMensaje,
  fraseMensaje,
  esPlenoMensaje,
  filaMensaje,
  redondearPunto,
  pruebaMensaje,
  PRUEBA_MENSAJE,
  TRAMOS,
  partidaMensajeNueva
} from '../js/mensaje.js';

const p = (lat, lon) => ({ lat, lon });
const cerca = (valor, esperado, tolerancia) => assert.ok(Math.abs(valor - esperado) <= tolerancia, `${valor} no está a ${tolerancia} de ${esperado}`);
const rect = (x0, x1, y0, y1) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1]
];
const real = (zonas) => ({ t: 0, p: [], c: [], ...zonas });

// Generador determinista.
function azar(semilla) {
  let a = semilla;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const puntoAlAzar = (r, maxLat = 90) => p((r() * 2 - 1) * maxLat, r() * 360 - 180);

test('518 puntoMasCercanoArco coincide con distanciaArcoKm', () => {
  const r = azar(1);
  for (let k = 0; k < 2000; k++) {
    const a = puntoAlAzar(r, 85);
    const b = r() < 0.5 ? puntoAlAzar(r, 85) : p(a.lat + (r() - 0.5) * 2, a.lon + (r() - 0.5) * 2);
    const q = puntoAlAzar(r, 85);
    const res = puntoMasCercanoArco(q, a, b);
    assert.ok(Math.abs(res.km - distanciaArcoKm(q, a, b)) <= 1e-9);
    assert.equal(res.km, distanciaArcoKm(q, a, b));
    cerca(distanciaKm(q, res.punto), res.km, 1e-6);
    assert.ok(distanciaArcoKm(res.punto, a, b) < 1e-6, `fuera del arco en el caso ${k}`);
  }
});

test('519 puntoMasCercanoZonas: vectores Z1-Z6', () => {
  const z1 = puntoMasCercanoZonas(p(0, 2), real({ c: [[0, 0, 100]] }), new Map());
  cerca(z1.punto.lat, 0, 1e-6);
  cerca(z1.punto.lon, 0.89932, 1e-4);
  cerca(z1.km, 122.39, 0.01);
  assert.equal(z1.dentro, false);
  assert.deepEqual(z1.zona, { tipo: 'circulo', indice: 0 });
  const z2 = puntoMasCercanoZonas(p(0, 0.5), real({ c: [[0, 0, 100]] }), new Map());
  assert.equal(z2.dentro, true);
  assert.equal(z2.km, 0);
  assert.deepEqual(z2.punto, p(0, 0.5));
  const antimeridiano = new Map([['AA', [[rect(-180, -179, -1, 1)]]]]);
  const z3 = puntoMasCercanoZonas(p(0, 179.5), real({ p: ['AA'] }), antimeridiano);
  cerca(z3.punto.lon, -180, 1e-9);
  cerca(z3.km, 55.597, 0.01);
  const hueco = new Map([['AA', [[rect(-10, 10, -10, 10), rect(-5, 5, -5, 5)]]]]);
  const z4 = puntoMasCercanoZonas(p(1, 2), real({ p: ['AA'] }), hueco);
  cerca(z4.punto.lon, 5, 1e-6);
  cerca(z4.punto.lat, 1.0014, 0.001);
  cerca(z4.km, 333.53, 0.05);
  const dos = new Map([
    ['AA', [[rect(0, 1, 0, 1)]]],
    ['BB', [[rect(50, 51, 0, 1)]]]
  ]);
  const z5 = puntoMasCercanoZonas(p(0.5, 48), real({ p: ['AA', 'BB'], c: [[-60, -60, 10]] }), dos);
  assert.deepEqual(z5.zona, { tipo: 'pais', codigo: 'BB', poligono: 0 });
  assert.equal(puntoMasCercanoZonas(p(0, 0), { t: 1, p: [], c: [] }, dos), null);
  assert.throws(() => puntoMasCercanoZonas(p(0, 0), real({ p: ['ZZ'] }), dos), TypeError);
});

test('519 km === distanciaZonasKm con el mapa real', () => {
  const paises = decodificarMapa(JSON.parse(readFileSync(new URL('../data/mapa.json', import.meta.url), 'utf8')));
  const fichas = [
    real({ p: ['ES'] }),
    real({ p: ['LT'], c: [[55.17, 23.91, 250]] }),
    real({ p: ['RU', 'US'] }),
    real({ c: [[0, 179, 250], [-10, -179, 100]] }),
    real({ p: ['NZ', 'FJ'], c: [[-17, 178, 300]] })
  ];
  const r = azar(7);
  for (let k = 0; k < 150; k++) {
    const q = puntoAlAzar(r, 89);
    for (const ficha of fichas) {
      const z = puntoMasCercanoZonas(q, ficha, paises);
      cerca(z.km, distanciaZonasKm(q, ficha, paises), 1e-9);
    }
  }
});

test('520 circuloGeodesico y arcoGeodesico', () => {
  const circulo = circuloGeodesico([0, 179, 250]);
  assert.equal(circulo.length, 64);
  circulo.forEach(([lon, lat], k) => {
    cerca(distanciaKm(p(0, 179), p(lat, lon)), 250, 0.01);
    if (k > 0) assert.ok(Math.abs(lon - circulo[k - 1][0]) < 180);
  });
  assert.ok(circulo.some(([lon]) => lon > 180), 'cruza el antimeridiano con longitudes continuas');
  const polar = circuloGeodesico([88, 10, 800]);
  polar.forEach(([lon], k) => k > 0 && assert.ok(Math.abs(lon - polar[k - 1][0]) < 180));
  const a = p(10, 20);
  const b = p(-30, 100);
  const arco = arcoGeodesico(a, b, 64);
  assert.equal(arco.length, 65);
  assert.deepEqual(arco[0], a);
  assert.deepEqual(arco[64], b);
  let suma = 0;
  const pasos = [];
  for (let k = 1; k < arco.length; k++) {
    const d = distanciaKm(arco[k - 1], arco[k]);
    pasos.push(d);
    suma += d;
    assert.ok(Math.abs(arco[k].lon - arco[k - 1].lon) < 180);
  }
  pasos.forEach((d) => cerca(d, pasos[0], 1e-6));
  cerca(suma, distanciaKm(a, b), 1e-6);
  const cruce = arcoGeodesico(p(0, 170), p(0, -170), 8);
  assert.ok(cruce[8].lon > 180 && cruce[8].lon === 190);
});

test('521 tramos, total, frases y fila', () => {
  assert.deepEqual(TRAMOS, { alto: 750, medio: 250 });
  for (const [v, t] of [[1000, 'alto'], [750, 'alto'], [749, 'medio'], [250, 'medio'], [249, 'bajo'], [0, 'bajo']]) assert.equal(tramoPuntos(v), t);
  for (const v of [1001, -1, 2.5, null, '3']) assert.throws(() => tramoPuntos(v), TypeError);
  for (const [v, f] of [[5000, 5], [4999, 4], [4500, 4], [4499, 3], [3500, 3], [3499, 2], [2500, 2], [2499, 1], [1500, 1], [1499, 0], [0, 0]]) assert.equal(fraseMensaje(v), f);
  assert.throws(() => fraseMensaje(5001), RangeError);
  assert.throws(() => fraseMensaje(-1), RangeError);
  assert.equal(filaMensaje([1000, 500, 0, 750, 249]), '🟩🟨🟥🟩🟥');
  assert.equal(filaMensaje([1000, null, null, null, null]), '🟩⬜⬜⬜⬜');
  assert.equal(totalMensaje([1000, 500, null, null, null]), 1500);
  assert.equal(totalMensaje([1000, 1000, 1000, 1000, 1000]), 5000);
  assert.equal(esPlenoMensaje([1000, 1000, 1000, 1000, 1000]), true);
  assert.equal(esPlenoMensaje([1000, 1000, 1000, 1000, 999]), false);
});

test('522 redondearPunto', () => {
  assert.deepEqual(redondearPunto({ lat: 40.4168, lon: -3.7038 }), { lat: 40.42, lon: -3.7 });
  assert.deepEqual(redondearPunto({ lat: 0, lon: 180 }), { lat: 0, lon: -180 });
  assert.deepEqual(redondearPunto({ lat: 0, lon: 179.999 }), { lat: 0, lon: -180 });
  assert.deepEqual(redondearPunto({ lat: 0, lon: 181.234 }), { lat: 0, lon: -178.77 });
  assert.deepEqual(redondearPunto({ lat: 90.004, lon: 0 }), { lat: 90, lon: 0 });
  assert.deepEqual(redondearPunto({ lat: -95, lon: 0 }), { lat: -90, lon: 0 });
  assert.ok(Object.is(redondearPunto({ lat: -0.001, lon: -0.001 }).lat, 0));
  for (const malo of [{ lat: NaN, lon: 0 }, { lat: 0, lon: Infinity }, { lat: '1', lon: 0 }, undefined]) assert.throws(() => redondearPunto(malo), TypeError);
});

test('523 pruebaMensaje solo en local y sin lanzamiento', () => {
  for (const host of ['localhost', '127.0.0.1', '[::1]']) {
    const r = pruebaMensaje('?probar=mensaje&fecha=2026-12-23', host, false);
    assert.equal(r.fecha, '2026-12-23');
    assert.equal(r.lanzamiento, '2026-12-21');
    assert.equal(r.dias, 7);
    assert.equal(r.carpeta, 'capturas/mensajes/ejemplo/');
  }
  for (const host of ['identifaiit.com', '192.168.1.5', 'localhost.evil.com', '', 'www.identifaiit.com']) assert.equal(pruebaMensaje('?probar=mensaje&fecha=2026-12-23', host, false), null, host);
  assert.equal(pruebaMensaje('?probar=mensaje', 'localhost', false).fecha, '2026-12-21');
  assert.equal(pruebaMensaje('?probar=mensaje&fecha=basura', 'localhost', false).fecha, '2026-12-21');
  assert.equal(pruebaMensaje('?probar=caja', 'localhost', false), null);
  assert.equal(pruebaMensaje('', 'localhost', false), null);
  assert.equal(pruebaMensaje('?probar=mensaje', 'localhost', true), null);
  assert.equal(pruebaMensaje('?probar=mensaje', 'localhost', undefined), null);
  assert.equal(PRUEBA_MENSAJE.carpeta.startsWith('capturas/'), true);
});

test('524 paisesPrincipales y paisDeCirculo', () => {
  const paises = new Map([
    ['AA', [[rect(0, 10, 0, 10)]]], // 100
    ['BB', [[rect(20, 25, 0, 10)]]], // 50
    ['CC', [[rect(30, 40, 0, 10), rect(32, 38, 2, 8)]]], // 100 - 36 = 64
    ['DD', [[rect(50, 51, 0, 1)]]], // 1
    ['EE', [[rect(60, 62, 0, 1)]]], // 2
    ['FF', [[rect(70, 71, 0, 1)]]], // 1 (empate con DD: por código)
    ['ZZ', [[rect(100, 101, 80, 81)]]] // pequeña por la latitud
  ]);
  const ficha = real({ p: ['FF', 'EE', 'DD', 'CC', 'BB', 'AA'] });
  assert.deepEqual(paisesPrincipales(ficha, paises, 4), { codigos: ['AA', 'CC', 'BB', 'EE'], resto: 2 });
  assert.deepEqual(paisesPrincipales(ficha, paises, 6), { codigos: ['AA', 'CC', 'BB', 'EE', 'DD', 'FF'], resto: 0 });
  assert.deepEqual(paisesPrincipales(real({ p: ['AA'] }), paises), { codigos: ['AA'], resto: 0 });
  assert.equal(paisDeCirculo([5, 5], paises), 'AA');
  assert.equal(paisDeCirculo([1, 35], paises), 'CC'); // en el borde inferior, fuera del hueco
  assert.equal(paisDeCirculo([5, 35], paises), 'CC'); // dentro del hueco: el más cercano es CC
  assert.equal(paisDeCirculo([5, 22], paises), 'BB');
  assert.equal(paisDeCirculo([5, 12], paises), 'AA'); // mar, más cerca de AA (2°) que de BB (8°)
});

test('puntoMasCercanoPoligono y Circulo: casos sueltos', () => {
  const poligono = [rect(0, 10, 0, 10)];
  const dentro = puntoMasCercanoPoligono(p(5, 5), poligono);
  assert.deepEqual(dentro, { punto: p(5, 5), km: 0, dentro: true });
  const fuera = puntoMasCercanoPoligono(p(5, 12), poligono);
  assert.equal(fuera.dentro, false);
  cerca(fuera.punto.lon, 10, 1e-6);
  cerca(fuera.punto.lat, 5, 0.05);
  const c = puntoMasCercanoCirculo(p(0, -2), [0, 0, 100]);
  cerca(c.punto.lon, -0.89932, 1e-4);
  cerca(c.km, 122.39, 0.01);
  const polo = puntoMasCercanoCirculo(p(80, 0), [89, 0, 100]);
  cerca(polo.km, distanciaKm(p(80, 0), p(89, 0)) - 100, 1e-9);
  cerca(distanciaKm(polo.punto, p(89, 0)), 100, 0.01);
});

test('partidaMensajeNueva', () => {
  const m = partidaMensajeNueva();
  assert.deepEqual(m, {
    indice: 0,
    fase: 'responder',
    respuestas: [null, null, null, null, null],
    puntos: [null, null, null, null, null],
    seleccion: null,
    activo: false,
    texto: null,
    ficha: null,
    cercano: null,
    motivo: null,
    traduccion: null,
    verTraduccion: false,
    pistaUsada: null,
    pista: null
  });
  assert.notEqual(partidaMensajeNueva().respuestas, m.respuestas);
});
