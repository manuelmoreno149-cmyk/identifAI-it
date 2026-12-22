// Mapamundi de Mensaje interceptado: proyección y vista (spec 18.5.1, criterios 526 y 527).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  proyectar,
  desproyectar,
  bordeX,
  X_MAX,
  Y_MAX,
  ZOOM,
  vistaInicial,
  aPantalla,
  dePantalla,
  acotarVista,
  zoomEn,
  desplazar,
  encuadrar,
  cajaDePuntos,
  pasoTeclado,
  interpolarVista,
  areaLibre,
  liberarPunto,
  encuadrarEnArea
} from '../js/mapa.js';

const cerca = (valor, esperado, tolerancia) => assert.ok(Math.abs(valor - esperado) <= tolerancia, `${valor} no está a ${tolerancia} de ${esperado}`);

function azar(semilla) {
  let a = semilla;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('526 vectores de la proyección', () => {
  assert.deepEqual(proyectar(0, 0), { x: 0, y: 0 });
  // La spec 18.5.1 da 2.7353937 y 1.4223883; las fórmulas dan 0.8707·π = 2.7353847 y 1.4223905 (errata de la spec, ver DECISIONES).
  cerca(proyectar(0, 180).x, 0.8707 * Math.PI, 1e-12);
  cerca(proyectar(0, 180).x, 2.7353937, 1e-5);
  cerca(X_MAX, 2.7353847, 1e-6);
  cerca(proyectar(90, 0).y, 1.4223905, 1e-6);
  cerca(Y_MAX, 1.4223883, 1e-5);
  cerca(proyectar(90, 180).x, 1.50555, 1e-4);
  cerca(bordeX(Y_MAX), 1.50555, 1e-4);
  cerca(bordeX(0), X_MAX, 1e-12);
  assert.ok(proyectar(-45, 90).y < 0 && proyectar(45, -90).x < 0);
});

test('526 ida y vuelta en 2000 puntos', () => {
  const r = azar(3);
  for (let k = 0; k < 2000; k++) {
    const lat = (r() * 2 - 1) * 89.9;
    const lon = r() * 360 - 180;
    const { x, y } = proyectar(lat, lon);
    const v = desproyectar(x, y);
    assert.ok(v !== null);
    assert.ok(Math.abs(v.lat - lat) < 1e-9 && Math.abs(v.lon - lon) < 1e-9, `${lat},${lon} -> ${v.lat},${v.lon}`);
  }
});

test('526 desproyectar fuera del contorno', () => {
  const r = azar(5);
  for (let k = 0; k < 200; k++) {
    const y = (r() * 2 - 1) * Y_MAX;
    assert.equal(desproyectar(bordeX(y) + 1e-6, y), null);
    assert.equal(desproyectar(-bordeX(y) - 1e-6, y), null);
    assert.ok(desproyectar(bordeX(y) - 1e-6, y) !== null);
  }
  assert.equal(desproyectar(0, Y_MAX + 1e-6), null);
  assert.equal(desproyectar(0, -Y_MAX - 1e-6), null);
  assert.equal(desproyectar(NaN, 0), null);
  const polo = desproyectar(0.5, Y_MAX);
  cerca(polo.lat, 90, 1e-6);
  cerca(polo.lon, (0.5 / (bordeX(Y_MAX) / Math.PI)) / (Math.PI / 180), 1e-6);
  const esquina = desproyectar(X_MAX, 0);
  cerca(esquina.lon, 180, 1e-6);
});

test('527 vistaInicial, aPantalla y dePantalla', () => {
  const v = vistaInicial(1000, 520);
  assert.deepEqual([v.zoom, v.cx, v.cy, v.ancho, v.alto], [1, 0, 0, 1000, 520]);
  const esquina = aPantalla(v, { x: -X_MAX, y: Y_MAX });
  assert.ok(esquina.px >= 8 - 1e-9 && esquina.py >= 8 - 1e-9);
  const opuesta = aPantalla(v, { x: X_MAX, y: -Y_MAX });
  assert.ok(opuesta.px <= 1000 - 8 + 1e-9 && opuesta.py <= 520 - 8 + 1e-9);
  assert.ok(Math.min(esquina.px - 8, esquina.py - 8) < 1e-6, 'toca el margen por un eje');
  const ida = dePantalla(v, aPantalla(v, { x: 1.2, y: -0.3 }));
  cerca(ida.x, 1.2, 1e-12);
  cerca(ida.y, -0.3, 1e-12);
  assert.deepEqual(aPantalla(v, { x: 0, y: 0 }), { px: 500, py: 260 });
});

test('527 zoomEn deja fijo el punto y respeta 1 y 24', () => {
  const v = vistaInicial(1000, 520);
  const px = 620;
  const py = 200;
  const antes = dePantalla(v, { px, py });
  const z = zoomEn(v, 4, px, py);
  assert.equal(z.zoom, 4);
  const despues = dePantalla(z, { px, py });
  cerca(despues.x, antes.x, 1e-9);
  cerca(despues.y, antes.y, 1e-9);
  assert.equal(zoomEn(v, 1000, px, py).zoom, ZOOM.max);
  assert.equal(zoomEn(v, 0.001, px, py).zoom, ZOOM.min);
  assert.equal(zoomEn(z, 0.25, px, py).zoom, 1);
  assert.deepEqual([zoomEn(z, 0.25, px, py).cx, zoomEn(z, 0.25, px, py).cy], [0, 0]);
});

test('527 acotarVista y desplazar', () => {
  const v = vistaInicial(1000, 520);
  const a = acotarVista({ ...v, cx: 2, cy: -1 });
  assert.deepEqual([a.cx, a.cy], [0, 0]);
  const grande = acotarVista({ ...v, zoom: 4, cx: 100, cy: -100 });
  const mitadX = 500 / (v.escala0 * 4);
  const mitadY = 260 / (v.escala0 * 4);
  cerca(grande.cx, X_MAX - mitadX, 1e-12);
  cerca(grande.cy, -(Y_MAX - mitadY), 1e-12);
  assert.equal(acotarVista({ ...v, zoom: 99 }).zoom, 24);
  assert.equal(acotarVista({ ...v, zoom: 0.2 }).zoom, 1);
  const d = desplazar({ ...v, zoom: 4 }, 100, -50);
  assert.ok(d.cx < 0 && d.cy < 0, 'arrastrar a la derecha y arriba mueve el centro a la izquierda y abajo');
  assert.deepEqual([desplazar(v, 500, 500).cx, desplazar(v, 500, 500).cy], [0, 0]);
});

test('527 encuadrar, cajaDePuntos, pasoTeclado e interpolarVista', () => {
  const v = vistaInicial(1000, 520);
  assert.equal(cajaDePuntos([]), null);
  const madrid = cajaDePuntos([{ lat: 40.4, lon: -3.7 }, { lat: 40.9, lon: -3.2 }]);
  const e = encuadrar(v, madrid);
  assert.ok(e.zoom <= 24 && e.zoom > 1);
  const esq1 = aPantalla(e, { x: madrid.xmin, y: madrid.ymin });
  const esq2 = aPantalla(e, { x: madrid.xmax, y: madrid.ymax });
  for (const q of [esq1, esq2]) assert.ok(q.px > 0 && q.px < 1000 && q.py > 0 && q.py < 520);
  const unGrado = cajaDePuntos([{ lat: 40, lon: -4 }, { lat: 41, lon: -3 }]);
  assert.equal(encuadrar(v, unGrado).zoom, 24);
  const puntual = cajaDePuntos([{ lat: 10, lon: 10 }]);
  assert.equal(encuadrar(v, puntual).zoom, 24);
  const mundo = cajaDePuntos([{ lat: -80, lon: -170 }, { lat: 80, lon: 170 }]);
  assert.equal(encuadrar(v, mundo).zoom, 1);
  cerca(pasoTeclado(1), 4, 1e-12);
  cerca(pasoTeclado(2), 2, 1e-12);
  cerca(pasoTeclado(8), 0.5, 1e-12);
  cerca(pasoTeclado(24), 0.16667, 1e-4);
  const b = { ...v, zoom: 8, cx: 1, cy: -0.5 };
  assert.deepEqual(interpolarVista(v, b, 0), v);
  assert.deepEqual(interpolarVista(v, b, 1), b);
  const mitad = interpolarVista(v, b, 0.5);
  cerca(mitad.zoom, Math.sqrt(8), 1e-12);
  cerca(mitad.cx, 0.5, 1e-12);
});

test('528 encuadrarEnArea deja la caja fuera de los botones de zoom (fila arriba y columna a la derecha)', () => {
  const casos = [
    { ancho: 340, alto: 300, reservado: { x0: 340 - 102 - 8, y0: 0, x1: 340, y1: 60 } }, // fila (móvil)
    { ancho: 900, alto: 520, reservado: { x0: 900 - 60, y0: 0, x1: 900, y1: 110 } } // columna (escritorio)
  ];
  const cajas = [
    cajaDePuntos([{ lat: 40, lon: -4 }, { lat: 41, lon: -3 }]),
    cajaDePuntos([{ lat: 60, lon: 100 }, { lat: 62, lon: 110 }]),
    cajaDePuntos([{ lat: -20, lon: 40 }, { lat: 5, lon: 70 }])
  ];
  for (const { ancho, alto, reservado } of casos) {
    const v = vistaInicial(ancho, alto);
    const area = areaLibre(ancho, alto, reservado);
    for (const caja of cajas) {
      const e = encuadrarEnArea(v, caja, area, 0.15);
      for (const [x, y] of [[caja.xmin, caja.ymin], [caja.xmax, caja.ymax], [caja.xmin, caja.ymax], [caja.xmax, caja.ymin]]) {
        const { px, py } = aPantalla(e, { x, y });
        const dentroReservado = px >= reservado.x0 && px <= reservado.x1 && py >= reservado.y0 && py <= reservado.y1;
        assert.equal(dentroReservado, false, 'una esquina de la caja cae bajo los botones');
        assert.ok(px >= -0.5 && px <= ancho + 0.5 && py >= -0.5 && py <= alto + 0.5);
      }
    }
  }
  assert.deepEqual(areaLibre(300, 200, null), { x0: 0, y0: 0, x1: 300, y1: 200 });
});

test('liberarPunto: un punto bajo los botones de zoom sale de su rectángulo (mapa 331x170, fila arriba a la derecha)', () => {
  const vista = vistaInicial(331, 170);
  const reservado = { x0: 220, y0: 1, x1: 330, y1: 61 };
  // Punto proyectado que cae en (263, 32) a zoom 1.
  const punto = dePantalla(vista, { px: 263, py: 32 });
  const nueva = liberarPunto(vista, punto, reservado);
  const { px, py } = aPantalla(nueva, punto);
  assert.ok(!(px >= reservado.x0 && px <= reservado.x1 && py >= reservado.y0 && py <= reservado.y1), `${px},${py}`);
  assert.ok(px >= 0 && px <= 331 && py >= 0 && py <= 170);
  // Un punto ya libre no cambia la vista.
  assert.equal(liberarPunto(vista, dePantalla(vista, { px: 50, py: 120 }), reservado), vista);
  assert.equal(liberarPunto(vista, punto, null), vista);
});
