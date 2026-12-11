import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CAJA_MODOS,
  MODO_CAJA_POR_DEFECTO,
  CODIGO_LARGO,
  CAJA_BLOQUE,
  CAJA_CARPETA,
  ANIMACION_MS,
  modoCajaValido,
  pistas,
  codigoDeModo,
  ofuscarCodigo,
  desofuscarCodigo,
  rutaCaja,
  cajaVacia,
  validarCaja,
  cajaDeNumero,
  cargarCaja,
  partidaCajaNueva,
  reanudarCaja,
  cicloNota,
  aplicarIntento,
  transicionCaja,
  intentoVisible,
  fraseCaja,
  esPlenoCaja,
  filaEmoji,
  estadisticasCaja,
} from '../js/caja.js';

// Azar determinista para que los tests no dependan de Math.random.
function azarSemilla(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cifrasAzar(azar, largo) {
  let s = '';
  for (let i = 0; i < largo; i++) s += String(Math.floor(azar() * 10));
  return s;
}

// ---- 433: pistas ----
const VECTORES = [
  ['1234', '1122', 1, 1, 2],
  ['1234', '1234', 4, 0, 0],
  ['0012', '1200', 0, 4, 0],
  ['1111', '1234', 1, 0, 3],
  ['1234', '1111', 1, 0, 3],
  ['1123', '3211', 0, 4, 0],
  ['0000', '9999', 0, 0, 4],
  ['12345', '54321', 1, 4, 0],
  ['31842', '31824', 3, 2, 0],
  ['10002', '20001', 3, 2, 0],
];

test('pistas: vectores de 15.3', () => {
  for (const [codigo, intento, exactas, desplazadas, ausentes] of VECTORES) {
    assert.deepEqual(pistas(codigo, intento), { exactas, desplazadas, ausentes }, `${codigo} / ${intento}`);
  }
});

test('pistas: ejemplo de las instrucciones 1234 / 1122 → ●1 ◐1 ○2', () => {
  assert.deepEqual(pistas('1234', '1122'), { exactas: 1, desplazadas: 1, ausentes: 2 });
});

test('pistas: repeticiones y ceros a la izquierda', () => {
  assert.deepEqual(pistas('0001', '1000'), { exactas: 2, desplazadas: 2, ausentes: 0 });
  assert.deepEqual(pistas('0100', '0010'), { exactas: 2, desplazadas: 2, ausentes: 0 });
  assert.deepEqual(pistas('0000', '0001'), { exactas: 3, desplazadas: 0, ausentes: 1 });
  assert.deepEqual(pistas('0012', '0000'), { exactas: 2, desplazadas: 0, ausentes: 2 });
  assert.deepEqual(pistas('1122', '2211'), { exactas: 0, desplazadas: 4, ausentes: 0 });
  assert.deepEqual(pistas('1122', '1212'), { exactas: 2, desplazadas: 2, ausentes: 0 });
  assert.deepEqual(pistas('00000', '00000'), { exactas: 5, desplazadas: 0, ausentes: 0 });
  assert.deepEqual(pistas('09090', '90909'), { exactas: 0, desplazadas: 4, ausentes: 1 });
});

test('pistas: TypeError con entradas no válidas', () => {
  const malos = [
    ['1234', '12345'],
    ['123', '123'],
    ['123456', '123456'],
    ['12a4', '1234'],
    ['1234', 'abcd'],
    [null, '1234'],
    ['1234', null],
    [1234, '1234'],
    ['', ''],
    ['12 4', '1234'],
  ];
  for (const [c, i] of malos) assert.throws(() => pistas(c, i), TypeError, `${c} / ${i}`);
});

test('pistas: propiedades en 2 000 pares aleatorios', () => {
  const azar = azarSemilla(2026);
  for (let k = 0; k < 2000; k++) {
    const largo = k % 2 === 0 ? 4 : 5;
    const a = cifrasAzar(azar, largo);
    const b = cifrasAzar(azar, largo);
    const p = pistas(a, b);
    assert.equal(p.exactas + p.desplazadas + p.ausentes, largo);
    assert.ok(p.exactas >= 0 && p.desplazadas >= 0 && p.ausentes >= 0);
    assert.deepEqual(pistas(a, a), { exactas: largo, desplazadas: 0, ausentes: 0 });
    const q = pistas(b, a);
    assert.equal(q.exactas, p.exactas);
    assert.equal(q.desplazadas, p.desplazadas);
  }
});

// ---- 434: modos ----
test('CAJA_MODOS congelado en profundidad, constantes y codigoDeModo', () => {
  assert.deepEqual(CAJA_MODOS, {
    facil: { longitud: 4, intentos: 10 },
    normal: { longitud: 4, intentos: 8 },
    extremo: { longitud: 5, intentos: 6 },
  });
  assert.ok(Object.isFrozen(CAJA_MODOS));
  for (const m of Object.values(CAJA_MODOS)) assert.ok(Object.isFrozen(m));
  assert.ok(Object.isFrozen(ANIMACION_MS));
  assert.deepEqual(ANIMACION_MS, { fallo: 1200, abierta: 2000, bloqueada: 2000 });
  assert.equal(MODO_CAJA_POR_DEFECTO, 'normal');
  assert.equal(CODIGO_LARGO, 5);
  assert.equal(CAJA_BLOQUE, 64);
  assert.equal(CAJA_CARPETA, 'data/caja/');
  assert.equal(codigoDeModo('31842', 'facil'), '3184');
  assert.equal(codigoDeModo('31842', 'normal'), '3184');
  assert.equal(codigoDeModo('31842', 'extremo'), '31842');
  assert.equal(codigoDeModo('01842', 'normal'), '0184');
  assert.equal(codigoDeModo('3184', 'normal'), null);
  assert.equal(codigoDeModo('31842', 'perro'), null);
  assert.equal(codigoDeModo(null, 'normal'), null);
  assert.ok(modoCajaValido('facil') && modoCajaValido('normal') && modoCajaValido('extremo'));
  for (const m of ['perro', 'investigador', '', null, undefined, 'toString', '__proto__']) assert.equal(modoCajaValido(m), false);
});

// ---- 435: ofuscación ----
const VECTOR_REGRESION =
  'nCoP1WA6mLR4TWAReLws+Jp5PlbKGGfIjIXnwP/C02ygUSrG1NANxod9a81HThWRma5Fb2xbF0eXKfQ8rxpFHw==';

test('ofuscarCodigo: vector de regresión fijado', () => {
  assert.equal(ofuscarCodigo('31842', 'AAAAAAAA', 1, () => 0), VECTOR_REGRESION);
  assert.equal(desofuscarCodigo(VECTOR_REGRESION, 'AAAAAAAA', 1), '31842');
});

test('ofuscarCodigo / desofuscarCodigo: ida y vuelta en 500 códigos', () => {
  const azar = azarSemilla(7);
  const codigos = ['00000', '09090', '99999'];
  while (codigos.length < 500) codigos.push(cifrasAzar(azar, 5));
  for (const [k, c] of codigos.entries()) {
    const clave = 'Ab+/' + String(k).padStart(4, '0');
    const n = 1 + (k % 60);
    const bloque = ofuscarCodigo(c, clave, n, azar);
    assert.equal(bloque.length, 88);
    assert.match(bloque, /^[A-Za-z0-9+/]{86}==$/);
    assert.equal(desofuscarCodigo(bloque, clave, n), c);
    assert.notEqual(desofuscarCodigo(bloque, clave, n + 1), c);
    assert.notEqual(desofuscarCodigo(bloque, 'ZZZZZZZZ', n), c);
  }
});

test('ofuscarCodigo: TypeError si el código no tiene 5 cifras', () => {
  for (const c of ['3184', '318420', 'abcde', null, 31842, '3184 ']) {
    assert.throws(() => ofuscarCodigo(c, 'AAAAAAAA', 1, () => 0), TypeError);
  }
});

test('desofuscarCodigo: basura → null sin lanzar', () => {
  for (const b of [null, undefined, 42, '', 'hola', 'A'.repeat(88), 'A'.repeat(86) + '==' + 'x', {}, VECTOR_REGRESION.slice(1)]) {
    assert.equal(desofuscarCodigo(b, 'AAAAAAAA', 1), null);
  }
});

// ---- 436: validarCaja, carga ----
function bloqueDe(codigo, clave, n) {
  return ofuscarCodigo(codigo, clave, n, azarSemilla(n));
}

const EJEMPLO = {
  version: 1,
  mes: '2026-12',
  dias: [
    { n: 31, clave: 'q7Zr0xKc', bloque: bloqueDe('12345', 'q7Zr0xKc', 31) },
    { n: 32, clave: 'Lw2+9aPf', bloque: bloqueDe('00912', 'Lw2+9aPf', 32) },
  ],
};

test('validarCaja: acepta el ejemplo y rechaza variantes', () => {
  assert.equal(validarCaja(EJEMPLO, '2026-12'), true);
  assert.equal(validarCaja(EJEMPLO), true);
  const copia = () => structuredClone(EJEMPLO);
  const casos = [
    (o) => { o.dias[0].codigo = '12345'; },
    (o) => { o.dias[0].tema = { en: 'Dogs', es: 'Perros' }; },
    (o) => { o.dias[0].fecha = '2026-12-01'; },
    (o) => { o.tema = 'x'; },
    (o) => { o.version = 2; },
    (o) => { o.mes = '2026-11'; },
    (o) => { o.mes = '2026-13'; },
    (o) => { o.dias[1].n = 33; },
    (o) => { o.dias.reverse(); },
    (o) => { o.dias[0].n = 0; o.dias[1].n = 1; },
    (o) => { o.dias[0].clave = 'q7Zr0xK'; },
    (o) => { o.dias[0].clave = 'q7Zr0xK='; },
    (o) => { o.dias[0].bloque = 'A'.repeat(683) + '='; },
    (o) => { o.dias[0].bloque = o.dias[0].bloque.slice(0, 87); },
    (o) => { o.dias = []; },
    (o) => { delete o.dias[0].bloque; },
  ];
  for (const [k, cambiar] of casos.entries()) {
    const o = copia();
    cambiar(o);
    assert.equal(validarCaja(o, '2026-12'), false, `caso ${k}`);
  }
  for (const malo of [null, [], 'x', 1]) assert.equal(validarCaja(malo, '2026-12'), false);
});

test('rutaCaja y cajaVacia', () => {
  assert.equal(rutaCaja('2026-12'), 'data/caja/2026-12.json');
  assert.equal(rutaCaja('2026-13'), null);
  assert.equal(rutaCaja('../x'), null);
  assert.deepEqual(cajaVacia('2026-12'), { version: 1, mes: '2026-12', dias: [] });
});

test('cajaDeNumero: día del mes y fecha; nunca descifra', () => {
  const lanzamiento = '2026-11-01';
  assert.deepEqual(cajaDeNumero(EJEMPLO, lanzamiento, 31), {
    n: 31, fecha: '2026-12-01', clave: 'q7Zr0xKc', bloque: EJEMPLO.dias[0].bloque,
  });
  assert.equal(cajaDeNumero(EJEMPLO, lanzamiento, 30), null); // noviembre
  assert.equal(cajaDeNumero(EJEMPLO, lanzamiento, 40), null); // no está
  assert.equal(cajaDeNumero(null, lanzamiento, 31), null);
  assert.equal(cajaDeNumero(cajaVacia('2026-12'), lanzamiento, 31), null);
});

function respuestaFalsa(status, cuerpo) {
  return { status, ok: status >= 200 && status < 300, json: async () => cuerpo };
}

test('cargarCaja: 2xx válido, 404 vacío, otros errores lanzan', async () => {
  const pedidas = [];
  const pedir = (url, opciones) => {
    pedidas.push([url, opciones]);
    return Promise.resolve(respuestaFalsa(200, EJEMPLO));
  };
  assert.deepEqual(await cargarCaja('2026-12', pedir), EJEMPLO);
  assert.deepEqual(pedidas[0], ['data/caja/2026-12.json', { cache: 'no-cache' }]);
  await cargarCaja('2026-12', pedir, 'https://identifaiit.com/');
  assert.equal(pedidas[1][0], 'https://identifaiit.com/data/caja/2026-12.json');
  assert.deepEqual(await cargarCaja('2026-12', async () => respuestaFalsa(404)), cajaVacia('2026-12'));
  await assert.rejects(cargarCaja('2026-12', async () => respuestaFalsa(500)));
  await assert.rejects(cargarCaja('2026-11', async () => respuestaFalsa(200, EJEMPLO)));
  await assert.rejects(cargarCaja('2026-12', async () => respuestaFalsa(200, { ...EJEMPLO, version: 2 })));
  await assert.rejects(cargarCaja('xx', pedir));
});

// ---- Partida ----
test('partidaCajaNueva, cicloNota, reanudarCaja', () => {
  assert.deepEqual(partidaCajaNueva('extremo'), {
    modo: 'extremo', longitud: 5, max: 6, intentos: [], pistas: [], entrada: '',
    notas: '0000000000', notasActivas: false, animacion: null, final: null, codigo: null,
  });
  assert.equal(partidaCajaNueva('facil').max, 10);
  assert.equal(partidaCajaNueva('perro').modo, 'normal');
  assert.equal(cicloNota('0'), '1');
  assert.equal(cicloNota('1'), '2');
  assert.equal(cicloNota('2'), '0');

  const guardada = { modo: 'normal', intentos: ['1122', '3456'], pistas: [[1, 1, 2], [0, 2, 2]], notas: '0120000000' };
  const r = reanudarCaja(guardada);
  assert.deepEqual(r, { ...partidaCajaNueva('normal'), intentos: ['1122', '3456'], pistas: [[1, 1, 2], [0, 2, 2]], notas: '0120000000' });
  assert.notEqual(r.intentos, guardada.intentos);
  const malas = [
    { ...guardada, notas: '0123000000' },
    { ...guardada, intentos: ['1122'] },
    { ...guardada, intentos: ['11223', '34567'] },
    { ...guardada, pistas: [[1, 1, 1], [0, 2, 2]] },
    { ...guardada, pistas: [[4, 0, 0], [0, 2, 2]] },
    { ...guardada, intentos: Array(8).fill('1111'), pistas: Array(8).fill([0, 0, 4]) },
    { ...guardada, intentos: null },
  ];
  for (const m of malas) assert.deepEqual(reanudarCaja(m), partidaCajaNueva('normal'));
  assert.deepEqual(reanudarCaja({ ...guardada, modo: 'perro' }), partidaCajaNueva('normal'));
});

// ---- 437: transicionCaja ----
const DATOS = { clave: 'q7Zr0xKc', bloque: bloqueDe('90817', 'q7Zr0xKc', 41), n: 41 };

function teclear(caja, cifras) {
  for (const c of cifras) caja = transicionCaja(caja, { tipo: 'CAJA_CIFRA', cifra: c }, DATOS);
  return caja;
}

test('transicionCaja: cifras, borrar, notas y probar incompleto', () => {
  let c = partidaCajaNueva('normal');
  c = teclear(c, '123456');
  assert.equal(c.entrada, '1234');
  const lleno = c;
  assert.equal(transicionCaja(lleno, { tipo: 'CAJA_CIFRA', cifra: '7' }, DATOS), lleno);
  for (const malo of ['a', '10', '', null, 5]) {
    assert.equal(transicionCaja(lleno, { tipo: 'CAJA_CIFRA', cifra: malo }, DATOS), lleno);
  }

  let v = partidaCajaNueva('normal');
  assert.equal(transicionCaja(v, { tipo: 'CAJA_BORRAR' }, DATOS), v);
  v = teclear(v, '12');
  v = transicionCaja(v, { tipo: 'CAJA_BORRAR' }, DATOS);
  assert.equal(v.entrada, '1');
  assert.equal(transicionCaja(v, { tipo: 'CAJA_PROBAR' }, DATOS), v);

  let n = transicionCaja(v, { tipo: 'CAJA_NOTAS' }, DATOS);
  assert.equal(n.notasActivas, true);
  n = teclear(n, '3');
  assert.equal(n.notas, '0001000000');
  n = teclear(n, '3');
  assert.equal(n.notas, '0002000000');
  n = teclear(n, '30');
  assert.equal(n.notas, '1000000000');
  assert.equal(n.entrada, '1');
  n = transicionCaja(n, { tipo: 'CAJA_NOTAS' }, DATOS);
  assert.equal(n.notasActivas, false);
  assert.equal(teclear(n, '5').entrada, '15');

  assert.equal(transicionCaja(v, { tipo: 'VOTO' }, DATOS), v);
  assert.equal(transicionCaja(v, { tipo: 'FIN_ANIMACION' }, DATOS), v);
});

test('transicionCaja: durante una animación y con final, los CAJA_* no cambian nada', () => {
  let c = teclear(partidaCajaNueva('normal'), '1111');
  c = transicionCaja(c, { tipo: 'CAJA_PROBAR' }, DATOS);
  assert.equal(c.animacion, 'fallo');
  assert.deepEqual(c.pistas, [[1, 0, 3]]);
  for (const ev of [{ tipo: 'CAJA_CIFRA', cifra: '1' }, { tipo: 'CAJA_BORRAR' }, { tipo: 'CAJA_NOTAS' }, { tipo: 'CAJA_PROBAR' }]) {
    assert.equal(transicionCaja(c, ev, DATOS), c);
  }
  c = transicionCaja(c, { tipo: 'FIN_ANIMACION' }, DATOS);
  assert.equal(c.animacion, null);
  c = teclear(c, '9081');
  c = transicionCaja(c, { tipo: 'CAJA_PROBAR' }, DATOS);
  assert.equal(c.final, 'abierta');
  c = transicionCaja(c, { tipo: 'FIN_ANIMACION' }, DATOS);
  for (const ev of [{ tipo: 'CAJA_CIFRA', cifra: '1' }, { tipo: 'CAJA_BORRAR' }, { tipo: 'CAJA_NOTAS' }, { tipo: 'CAJA_PROBAR' }]) {
    assert.equal(transicionCaja(c, ev, DATOS), c);
  }
});

test('aplicarIntento: bloque que no se descifra → null; entrada incompleta → mismo objeto', () => {
  const c = teclear(partidaCajaNueva('normal'), '1234');
  assert.equal(aplicarIntento(c, { ...DATOS, n: 42 }), null);
  assert.equal(aplicarIntento(c, { ...DATOS, bloque: 'basura' }), null);
  assert.equal(transicionCaja(c, { tipo: 'CAJA_PROBAR' }, { ...DATOS, clave: 'ZZZZZZZZ', bloque: 'x' }), null);
  const incompleta = teclear(partidaCajaNueva('normal'), '12');
  assert.equal(aplicarIntento(incompleta, DATOS), incompleta);
});

// ---- 438: sin fuga ----
function sinSecretos(caja) {
  return JSON.stringify(caja);
}

test('sin fuga: Normal con 7 fallos no deja el código en el estado; el 8.º lo revela con 4 cifras', () => {
  const fallidos = ['1111', '2222', '3333', '4444', '5555', '6666', '7777', '1234'];
  let c = partidaCajaNueva('normal');
  for (const [k, intento] of fallidos.entries()) {
    c = teclear(c, intento);
    c = transicionCaja(c, { tipo: 'CAJA_PROBAR' }, DATOS);
    if (k < 7) {
      for (const paso of [c, (c = transicionCaja(c, { tipo: 'FIN_ANIMACION' }, DATOS))]) {
        const texto = sinSecretos(paso);
        assert.ok(!texto.includes('9081') && !texto.includes('90817'), `fuga tras el intento ${k + 1}`);
        assert.equal(paso.codigo, null);
        assert.equal(paso.final, null);
      }
    }
  }
  assert.equal(c.final, 'bloqueada');
  assert.equal(c.animacion, 'bloqueada');
  assert.equal(c.codigo, '9081');
  assert.equal(c.intentos.length, 8);
  assert.equal(intentoVisible(c), 8);
});

test('sin fuga: Extremo al abrir revela las 5 cifras; Normal al abrir, 4', () => {
  let e = teclear(partidaCajaNueva('extremo'), '90871');
  e = transicionCaja(e, { tipo: 'CAJA_PROBAR' }, DATOS);
  assert.equal(e.codigo, null);
  assert.deepEqual(e.pistas, [[3, 2, 0]]);
  assert.ok(!sinSecretos(e).includes('90817'));
  e = transicionCaja(e, { tipo: 'FIN_ANIMACION' }, DATOS);
  e = teclear(e, '90817');
  e = transicionCaja(e, { tipo: 'CAJA_PROBAR' }, DATOS);
  assert.equal(e.final, 'abierta');
  assert.equal(e.animacion, 'abierta');
  assert.equal(e.codigo, '90817');
  assert.equal(intentoVisible(e), 2);

  let n = teclear(partidaCajaNueva('normal'), '9081');
  n = transicionCaja(n, { tipo: 'CAJA_PROBAR' }, DATOS);
  assert.equal(n.final, 'abierta');
  assert.equal(n.codigo, '9081');
});

test('acertar en el último intento cuenta como abierta', () => {
  let c = partidaCajaNueva('extremo');
  for (let k = 0; k < 5; k++) {
    c = teclear(c, '11111');
    c = transicionCaja(c, { tipo: 'CAJA_PROBAR' }, DATOS);
    c = transicionCaja(c, { tipo: 'FIN_ANIMACION' }, DATOS);
  }
  assert.equal(intentoVisible(c), 6);
  c = teclear(c, '90817');
  c = transicionCaja(c, { tipo: 'CAJA_PROBAR' }, DATOS);
  assert.equal(c.final, 'abierta');
});

test('intentoVisible no pasa de max', () => {
  const c = { ...partidaCajaNueva('normal'), intentos: Array(8).fill('1111') };
  assert.equal(intentoVisible(c), 8);
  assert.equal(intentoVisible(partidaCajaNueva('normal')), 1);
});

// ---- 439: frases y pleno ----
test('fraseCaja y esPlenoCaja', () => {
  const esperado = { 1: 0, 2: 1, 3: 1, 4: 2, 5: 2, 6: 3, 7: 3, 8: 4 };
  for (const [usados, indice] of Object.entries(esperado)) {
    assert.equal(fraseCaja({ final: 'abierta', usados: Number(usados), max: 8 }), indice, `normal ${usados}`);
  }
  assert.equal(fraseCaja({ final: 'bloqueada', usados: 8, max: 8 }), 5);
  assert.equal(fraseCaja({ final: 'abierta', usados: 6, max: 6 }), 4);
  assert.equal(fraseCaja({ final: 'abierta', usados: 9, max: 10 }), 3);
  assert.equal(fraseCaja({ final: 'abierta', usados: 10, max: 10 }), 4);
  assert.equal(esPlenoCaja({ final: 'abierta', usados: 1 }), true);
  assert.equal(esPlenoCaja({ final: 'abierta', usados: 2 }), true);
  assert.equal(esPlenoCaja({ final: 'abierta', usados: 3 }), false);
  assert.equal(esPlenoCaja({ final: 'bloqueada', usados: 1 }), false);
});

// ---- 440: estadísticas y emoji ----
test('estadisticasCaja y filaEmoji', () => {
  assert.deepEqual(estadisticasCaja({}), { jugadas: 0, abiertas: 0, porcentaje: 0 });
  assert.deepEqual(estadisticasCaja(undefined), { jugadas: 0, abiertas: 0, porcentaje: 0 });
  const partidas = {
    '2026-12-08': { estado: 'terminada', final: 'abierta' },
    '2026-12-09': { estado: 'terminada', final: 'bloqueada' },
    '2026-12-10': { estado: 'terminada', final: 'abierta' },
    '2026-12-11': { estado: 'en_curso', final: null },
  };
  assert.deepEqual(estadisticasCaja(partidas), { jugadas: 3, abiertas: 2, porcentaje: 67 });
  assert.deepEqual(estadisticasCaja(Object.values(partidas)), { jugadas: 3, abiertas: 2, porcentaje: 67 });
  assert.equal(filaEmoji([2, 1, 1]), '🟢🟢🟡⚪');
  assert.equal(filaEmoji([0, 0, 5]), '⚪⚪⚪⚪⚪');
});
