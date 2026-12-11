import { LANZAMIENTOS } from '../js/diario.js';
// La caja fuerte, js/caja.js (criterios 433 a 440 y 471 a 473 de 15.12, corrección 3.4b).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as modulo from '../js/caja.js';
import { ofuscarBloque } from '../js/diario.js';

const {
  CAJA_MODOS,
  MODO_CAJA_POR_DEFECTO,
  CAJA_BLOQUE,
  CAJA_CARPETA,
  VERSION_DATOS_CAJA,
  ANIMACION_MS,
  modoCajaValido,
  cifrasDistintas,
  pistas,
  bloqueDeModo,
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
  teclasUsadas,
  intentoVisible,
  fraseCaja,
  esPlenoCaja,
  filaEmoji,
  estadisticasCaja,
} = modulo;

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

// Cifras distintas (Fisher-Yates parcial con el azar del test).
function distintasAzar(azar, largo) {
  const cifras = [...'0123456789'];
  for (let i = 0; i < largo; i++) {
    const j = i + Math.floor(azar() * (10 - i));
    [cifras[i], cifras[j]] = [cifras[j], cifras[i]];
  }
  return cifras.slice(0, largo).join('');
}

// ---- 433: pistas ----
const VECTORES_DISTINTAS = [
  ['1234', '1352', 1, 2, 1],
  ['1234', '1234', 4, 0, 0],
  ['0123', '3210', 0, 4, 0],
  ['1234', '5678', 0, 0, 4],
  ['0987', '0789', 2, 2, 0],
  ['4073', '3047', 1, 3, 0],
  ['12345', '54321', 1, 4, 0],
  ['31842', '31824', 3, 2, 0],
  ['90817', '19807', 2, 3, 0],
  ['01234', '56789', 0, 0, 5],
];
// Los de la 3.4 con cifras repetidas se conservan como prueba de la fórmula.
const VECTORES_34 = [
  ['1234', '1122', 1, 1, 2],
  ['0012', '1200', 0, 4, 0],
  ['1111', '1234', 1, 0, 3],
  ['1234', '1111', 1, 0, 3],
  ['1123', '3211', 0, 4, 0],
  ['0000', '9999', 0, 0, 4],
  ['10002', '20001', 3, 2, 0],
];

test('pistas: vectores de 15.3 (cifras distintas y los de la 3.4)', () => {
  for (const [codigo, intento, exactas, desplazadas, ausentes] of [...VECTORES_DISTINTAS, ...VECTORES_34]) {
    assert.deepEqual(pistas(codigo, intento), { exactas, desplazadas, ausentes }, `${codigo} / ${intento}`);
  }
});

test('pistas: ejemplo de las instrucciones 1234 / 1352 → ●1 ◐2 ○1', () => {
  assert.deepEqual(pistas('1234', '1352'), { exactas: 1, desplazadas: 2, ausentes: 1 });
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

test('pistas: propiedades en 2 000 pares aleatorios de cifras distintas', () => {
  const azar = azarSemilla(2026);
  for (let k = 0; k < 2000; k++) {
    const largo = k % 2 === 0 ? 4 : 5;
    const a = distintasAzar(azar, largo);
    const b = distintasAzar(azar, largo);
    assert.ok(cifrasDistintas(a, largo) && cifrasDistintas(b, largo));
    const p = pistas(a, b);
    assert.equal(p.exactas + p.desplazadas + p.ausentes, largo);
    assert.ok(p.exactas >= 0 && p.desplazadas >= 0 && p.ausentes >= 0);
    assert.deepEqual(pistas(a, a), { exactas: largo, desplazadas: 0, ausentes: 0 });
    const q = pistas(b, a);
    assert.equal(q.exactas, p.exactas);
    assert.equal(q.desplazadas, p.desplazadas);
    const interseccion = [...a].filter((c) => b.includes(c)).length;
    assert.equal(p.exactas + p.desplazadas, interseccion);
  }
});

test('cifrasDistintas', () => {
  for (const [c, l] of [['0123', 4], ['9876', 4], ['01234', 5], ['98765', 5], ['5', 1]]) assert.equal(cifrasDistintas(c, l), true, c);
  for (const [c, l] of [['1123', 4], ['11234', 5], ['0123', 5], ['01234', 4], ['12a4', 4], ['', 0], [null, 4], [1234, 4], ['1234', '4'], ['12 4', 4]]) {
    assert.equal(cifrasDistintas(c, l), false, String(c));
  }
});

// ---- 434: modos ----
test('CAJA_MODOS 4/12, 4/8, 5/6 congelado en profundidad; constantes; codigoDeModo y CODIGO_LARGO retirados', () => {
  assert.deepEqual(CAJA_MODOS, {
    facil: { longitud: 4, intentos: 12 },
    normal: { longitud: 4, intentos: 8 },
    extremo: { longitud: 5, intentos: 6 },
  });
  assert.ok(Object.isFrozen(CAJA_MODOS));
  for (const m of Object.values(CAJA_MODOS)) assert.ok(Object.isFrozen(m));
  assert.ok(Object.isFrozen(ANIMACION_MS));
  assert.deepEqual(ANIMACION_MS, { fallo: 1200, abierta: 2000, bloqueada: 2000 });
  assert.equal(MODO_CAJA_POR_DEFECTO, 'normal');
  assert.equal(CAJA_BLOQUE, 64);
  assert.equal(CAJA_CARPETA, 'data/caja/');
  assert.equal(VERSION_DATOS_CAJA, 3);
  assert.equal('codigoDeModo' in modulo, false);
  assert.equal('CODIGO_LARGO' in modulo, false);
  assert.ok(modoCajaValido('facil') && modoCajaValido('normal') && modoCajaValido('extremo'));
  for (const m of ['perro', 'investigador', '', null, undefined, 'toString', '__proto__']) assert.equal(modoCajaValido(m), false);
});

test('bloqueDeModo: bloque4 en Fácil y Normal, bloque5 en Extremo', () => {
  const caso = { bloque4: 'A', bloque5: 'B' };
  assert.equal(bloqueDeModo(caso, 'facil'), 'A');
  assert.equal(bloqueDeModo(caso, 'normal'), 'A');
  assert.equal(bloqueDeModo(caso, 'extremo'), 'B');
  for (const m of ['perro', '', null, undefined, 'toString']) assert.equal(bloqueDeModo(caso, m), null);
  assert.equal(bloqueDeModo(null, 'normal'), null);
  assert.equal(bloqueDeModo({ bloque: 'A' }, 'normal'), null); // forma v1
  assert.equal(bloqueDeModo({ bloque4: 'A' }, 'extremo'), null);
});

// ---- 435: ofuscación ----
// Vectores de regresión [D-303]: códigos de ejemplo, no son códigos del juego.
const VECTOR_4 = 'gMrkpHlNHoHBGE9fGd92WWhYZZzOHWJUftgd4m5U2r5TrUvCSbtBqiH+21db0yAwMnu3WkMEQO0gpFeByPu2HA==';
const VECTOR_5 = '4uutG6ZkrDTL7o+Wag4qzW64ENl7Xdja8oJjl3IVjynzIyTr8IF2YiFq773JGP7OJM9uYWgqGBLqlheJJJH+Zw==';

test('ofuscarCodigo: vectores de regresión fijados (D-303)', () => {
  assert.equal(ofuscarCodigo('3184', 'AAAAAAAA', 1, () => 0), VECTOR_4);
  assert.equal(ofuscarCodigo('52907', 'AAAAAAAA', 1, () => 0), VECTOR_5);
  assert.equal(desofuscarCodigo(VECTOR_4, 'AAAAAAAA', 1, 4), '3184');
  assert.equal(desofuscarCodigo(VECTOR_5, 'AAAAAAAA', 1, 5), '52907');
  // Con la longitud del otro bloque (semilla del otro), no se descifra.
  assert.equal(desofuscarCodigo(VECTOR_4, 'AAAAAAAA', 1, 5), null);
  assert.equal(desofuscarCodigo(VECTOR_5, 'AAAAAAAA', 1, 4), null);
});

test('ofuscarCodigo / desofuscarCodigo: ida y vuelta en 500 códigos de 4 y 500 de 5 cifras distintas', () => {
  const azar = azarSemilla(7);
  for (const largo of [4, 5]) {
    const codigos = largo === 4 ? ['0123', '9876'] : ['01234', '98765'];
    while (codigos.length < 500) codigos.push(distintasAzar(azar, largo));
    for (const [k, c] of codigos.entries()) {
      const clave = 'Ab+/' + String(k).padStart(4, '0');
      const n = 1 + (k % 60);
      const bloque = ofuscarCodigo(c, clave, n, azar);
      assert.equal(bloque.length, 88);
      assert.match(bloque, /^[A-Za-z0-9+/]{86}==$/);
      assert.equal(desofuscarCodigo(bloque, clave, n, largo), c);
      assert.notEqual(desofuscarCodigo(bloque, clave, n + 1, largo), c);
      assert.notEqual(desofuscarCodigo(bloque, 'ZZZZZZZZ', n, largo), c);
      const otra = largo === 4 ? 5 : 4;
      const conOtra = desofuscarCodigo(bloque, clave, n, otra);
      assert.ok(conOtra === null || !conOtra.startsWith(c.slice(0, 4)), 'otra longitud no da el código');
    }
  }
});

test('ofuscarCodigo: TypeError si el código no tiene 4 o 5 cifras distintas', () => {
  for (const c of ['1123', '11234', '0000', '318', '318420', 'abcd', null, 3184, '3184 ', '']) {
    assert.throws(() => ofuscarCodigo(c, 'AAAAAAAA', 1, () => 0), TypeError, String(c));
  }
});

test('desofuscarCodigo: contenido con cifras repetidas, longitud no válida o basura → null sin lanzar', () => {
  const bytes = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
  const repetido4 = ofuscarBloque(bytes('1123'), 'AAAAAAAA|1|caja4', CAJA_BLOQUE, () => 0);
  const repetido5 = ofuscarBloque(bytes('11234'), 'AAAAAAAA|1|caja5', CAJA_BLOQUE, () => 0);
  assert.equal(desofuscarCodigo(repetido4, 'AAAAAAAA', 1, 4), null);
  assert.equal(desofuscarCodigo(repetido5, 'AAAAAAAA', 1, 5), null);
  for (const l of [3, 6, '4', null, undefined, 4.5]) assert.equal(desofuscarCodigo(VECTOR_4, 'AAAAAAAA', 1, l), null);
  for (const b of [null, undefined, 42, '', 'hola', 'A'.repeat(88), 'A'.repeat(86) + '==' + 'x', {}, VECTOR_4.slice(1)]) {
    assert.equal(desofuscarCodigo(b, 'AAAAAAAA', 1, 4), null);
    assert.equal(desofuscarCodigo(b, 'AAAAAAAA', 1, 5), null);
  }
});

// ---- 436: validarCaja, carga ----
function bloqueDe(codigo, clave, n) {
  return ofuscarCodigo(codigo, clave, n, azarSemilla(n * 10 + codigo.length));
}

function diaDe(n, clave, codigo4, codigo5) {
  return { n, clave, bloque4: bloqueDe(codigo4, clave, n), bloque5: bloqueDe(codigo5, clave, n) };
}

const EJEMPLO = {
  version: 3,
  mes: '2026-12',
  dias: [diaDe(1, 'q7Zr0xKc', '1234', '56789'), diaDe(2, 'Lw2+9aPf', '0912', '38104')],
};

test('validarCaja: 482 acepta el ejemplo v3 y rechaza variantes (incluidas la v1 y la v2)', () => {
  assert.equal(validarCaja(EJEMPLO, '2026-12'), true);
  assert.equal(validarCaja(EJEMPLO), true);
  const copia = () => structuredClone(EJEMPLO);
  const casos = [
    (o) => { o.dias[0].codigo = '1234'; },
    (o) => { o.dias[0].tema = { en: 'Dogs', es: 'Perros' }; },
    (o) => { o.dias[0].fecha = '2026-12-01'; },
    (o) => { o.tema = 'x'; },
    (o) => { o.version = 1; },
    (o) => { o.version = 2; },
    (o) => { o.version = 4; },
    (o) => { o.mes = '2026-11'; },
    (o) => { o.mes = '2026-13'; },
    (o) => { o.dias[1].n = 3; },
    (o) => { o.dias.reverse(); },
    (o) => { o.dias[0].n = 0; o.dias[1].n = 1; },
    (o) => { o.dias[0].clave = 'q7Zr0xK'; },
    (o) => { o.dias[0].clave = 'q7Zr0xK='; },
    (o) => { o.dias[0].bloque4 = 'A'.repeat(683) + '='; },
    (o) => { o.dias[0].bloque5 = 'A'.repeat(683) + '='; },
    (o) => { o.dias[0].bloque4 = o.dias[0].bloque4.slice(0, 87); },
    (o) => { o.dias = []; },
    (o) => { delete o.dias[0].bloque4; },
    (o) => { delete o.dias[0].bloque5; },
    // Forma v1: un solo bloque.
    (o) => { o.version = 1; o.dias = o.dias.map(({ n, clave, bloque4 }) => ({ n, clave, bloque: bloque4 })); },
    (o) => { o.dias = o.dias.map(({ n, clave, bloque4 }) => ({ n, clave, bloque: bloque4 })); },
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
  assert.deepEqual(cajaVacia('2026-12'), { version: 3, mes: '2026-12', dias: [] });
});

test('482 cajaDeNumero: caja n.º del mes con sus dos bloques y fecha; nunca descifra', () => {
  const lanzamiento = LANZAMIENTOS.caja;
  assert.deepEqual(cajaDeNumero(EJEMPLO, lanzamiento, 1), {
    n: 1,
    fecha: '2026-12-12',
    clave: 'q7Zr0xKc',
    bloque4: EJEMPLO.dias[0].bloque4,
    bloque5: EJEMPLO.dias[0].bloque5,
  });
  assert.equal(cajaDeNumero(EJEMPLO, lanzamiento, 1).fecha, '2026-12-12');
  assert.equal(cajaDeNumero(EJEMPLO, lanzamiento, 3), null); // no está
  assert.equal(cajaDeNumero(EJEMPLO, lanzamiento, 21), null); // enero
  assert.equal(cajaDeNumero(null, lanzamiento, 1), null);
  assert.equal(cajaDeNumero(cajaVacia('2026-12'), lanzamiento, 1), null);
});

function respuestaFalsa(status, cuerpo) {
  return { status, ok: status >= 200 && status < 300, json: async () => cuerpo };
}

test('cargarCaja: 2xx válido, 404 vacío, otros errores (también la v1) lanzan', async () => {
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
  await assert.rejects(cargarCaja('2026-12', async () => respuestaFalsa(200, { ...EJEMPLO, version: 1 })));
  const v1 = { version: 1, mes: '2026-12', dias: [{ n: 1, clave: 'q7Zr0xKc', bloque: EJEMPLO.dias[0].bloque4 }] };
  await assert.rejects(cargarCaja('2026-12', async () => respuestaFalsa(200, v1)));
  await assert.rejects(cargarCaja('xx', pedir));
});

// ---- Partida ----
test('partidaCajaNueva y cicloNota', () => {
  assert.deepEqual(partidaCajaNueva('extremo'), {
    modo: 'extremo', longitud: 5, max: 6, intentos: [], pistas: [], entrada: '',
    notas: '0000000000', notasActivas: false, aviso: null, animacion: null, final: null, cierre: null, codigo: null,
  });
  assert.equal(partidaCajaNueva('facil').max, 12);
  assert.equal(partidaCajaNueva('normal').max, 8);
  assert.equal(partidaCajaNueva('perro').modo, 'normal');
  assert.equal(cicloNota('0'), '1');
  assert.equal(cicloNota('1'), '2');
  assert.equal(cicloNota('2'), '0');
});

test('473. reanudarCaja: forma nueva (cifras distintas, sin repetidos, menos de max)', () => {
  const guardada = { modo: 'normal', intentos: ['1352', '3401'], pistas: [[0, 2, 2], [1, 2, 1]], notas: '0120000000' };
  const r = reanudarCaja(guardada);
  assert.deepEqual(r, { ...partidaCajaNueva('normal'), intentos: ['1352', '3401'], pistas: [[0, 2, 2], [1, 2, 1]], notas: '0120000000' });
  assert.notEqual(r.intentos, guardada.intentos);
  const ocho = ['0123', '1234', '2345', '3456', '4567', '5678', '6789', '7890'];
  const malas = [
    { ...guardada, notas: '0123000000' },
    { ...guardada, intentos: ['1352'] },
    { ...guardada, intentos: ['13524', '34015'] },
    { ...guardada, intentos: ['1122', '3401'] }, // cifras repetidas
    { ...guardada, intentos: ['1352', '1352'] }, // intento repetido
    { ...guardada, pistas: [[1, 1, 1], [0, 2, 2]] },
    { ...guardada, pistas: [[4, 0, 0], [0, 2, 2]] },
    { ...guardada, intentos: ocho, pistas: Array(8).fill([0, 1, 3]) }, // 8 en Normal
    { ...guardada, intentos: null },
  ];
  for (const [k, m] of malas.entries()) assert.deepEqual(reanudarCaja(m), partidaCajaNueva('normal'), `mala ${k}`);
  assert.deepEqual(reanudarCaja({ ...guardada, modo: 'perro' }), partidaCajaNueva('normal'));
  // 11 intentos en Fácil (max 12): se reanuda.
  const once = ['0123', '1234', '2345', '3456', '4567', '5678', '6789', '7890', '8901', '9012', '0246'];
  const facil = reanudarCaja({ modo: 'facil', intentos: once, pistas: Array(11).fill([0, 1, 3]), notas: '0000000000' });
  assert.deepEqual(facil.intentos, once);
  assert.equal(intentoVisible(facil), 12);
  assert.equal(facil.aviso, null);
  assert.equal(facil.cierre, null);
});

// ---- 437: transicionCaja ----
// Códigos de prueba (no son del juego): 4 cifras 9081, 5 cifras 52907.
const CLAVE = 'q7Zr0xKc';
const N = 41;
const CASO = diaDe(N, CLAVE, '9081', '52907');
const datosDe = (modo, caso = CASO) => ({ clave: CLAVE, n: N, bloque: bloqueDeModo(caso, modo) });
const DATOS = datosDe('normal');

function teclear(caja, cifras, datos = DATOS) {
  for (const c of cifras) caja = transicionCaja(caja, { tipo: 'CAJA_CIFRA', cifra: c }, datos);
  return caja;
}

function probar(caja, intento, datos = DATOS) {
  return transicionCaja(teclear(caja, intento, datos), { tipo: 'CAJA_PROBAR' }, datos);
}

test('437. transicionCaja: cifras, borrar, notas y probar incompleto', () => {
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

test('471. tecla repetida: la cifra ya tecleada se ignora (mismo objeto); con notas cicla su nota', () => {
  const c = teclear(partidaCajaNueva('normal'), '47');
  assert.equal(c.entrada, '47');
  assert.equal(transicionCaja(c, { tipo: 'CAJA_CIFRA', cifra: '4' }, DATOS), c);
  assert.equal(transicionCaja(c, { tipo: 'CAJA_CIFRA', cifra: '7' }, DATOS), c);
  assert.equal(transicionCaja(c, { tipo: 'CAJA_CIFRA', cifra: '5' }, DATOS).entrada, '475');
  assert.equal(teclear(partidaCajaNueva('normal'), '1123').entrada, '123');
  const conNotas = transicionCaja(c, { tipo: 'CAJA_NOTAS' }, DATOS);
  const ciclada = transicionCaja(conNotas, { tipo: 'CAJA_CIFRA', cifra: '4' }, DATOS);
  assert.equal(ciclada.notas, '0000100000');
  assert.equal(ciclada.entrada, '47');
});

test('471. teclasUsadas', () => {
  const c = teclear(partidaCajaNueva('normal'), '47');
  assert.equal(teclasUsadas(c), '0000100100');
  assert.equal(teclasUsadas(partidaCajaNueva('normal')), '0000000000');
  assert.equal(teclasUsadas(transicionCaja(c, { tipo: 'CAJA_NOTAS' }, DATOS)), '0000000000');
  const abierta = probar(partidaCajaNueva('normal'), '9081');
  assert.equal(abierta.final, 'abierta');
  assert.equal(teclasUsadas({ ...abierta, entrada: '47' }), '0000000000');
  assert.equal(teclasUsadas({ ...c, animacion: 'fallo' }), '0000000000');
  assert.equal(teclasUsadas(null), '0000000000');
});

test('472. código repetido: aviso sin gastar intento ni descifrar', () => {
  let c = probar(partidaCajaNueva('normal'), '1352');
  c = transicionCaja(c, { tipo: 'FIN_ANIMACION' }, DATOS);
  assert.deepEqual(c.intentos, ['1352']);
  c = teclear(c, '1352');
  const repetido = transicionCaja(c, { tipo: 'CAJA_PROBAR' }, DATOS);
  assert.equal(repetido.aviso, 'repetido');
  assert.equal(repetido.intentos, c.intentos);
  assert.equal(repetido.pistas, c.pistas);
  assert.equal(repetido.entrada, '1352');
  assert.equal(repetido.animacion, null);
  assert.equal(repetido.codigo, null);
  assert.equal(intentoVisible(repetido), 2);
  assert.equal(transicionCaja(repetido, { tipo: 'CAJA_PROBAR' }, DATOS), repetido);
  // Con un bloque basura no devuelve null: no descifra nada.
  const basura = { clave: 'ZZZZZZZZ', n: 99, bloque: 'basura' };
  assert.equal(transicionCaja(c, { tipo: 'CAJA_PROBAR' }, basura).aviso, 'repetido');
  // Lo limpian borrar, una cifra efectiva y las notas.
  assert.equal(transicionCaja(repetido, { tipo: 'CAJA_BORRAR' }, DATOS).aviso, null);
  assert.equal(transicionCaja(repetido, { tipo: 'CAJA_NOTAS' }, DATOS).aviso, null);
  const borrado = { ...transicionCaja(repetido, { tipo: 'CAJA_BORRAR' }, DATOS), aviso: 'repetido' };
  assert.equal(transicionCaja(borrado, { tipo: 'CAJA_CIFRA', cifra: '7' }, DATOS).aviso, null);
  // Una cifra ignorada (repetida) no cambia nada, ni el aviso.
  assert.equal(transicionCaja(borrado, { tipo: 'CAJA_CIFRA', cifra: '1' }, DATOS), borrado);
  // Con un intento restante, repetir no bloquea la caja.
  const fallidos = ['0123', '1234', '2345', '3456', '4567', '5678', '6789'];
  let u = partidaCajaNueva('normal');
  for (const f of fallidos) u = transicionCaja(probar(u, f), { tipo: 'FIN_ANIMACION' }, DATOS);
  assert.equal(intentoVisible(u), 8);
  u = transicionCaja(teclear(u, '0123'), { tipo: 'CAJA_PROBAR' }, DATOS);
  assert.equal(u.aviso, 'repetido');
  assert.equal(u.final, null);
  assert.equal(u.intentos.length, 7);
});

test('472. aplicarIntento: defensa ante cifras repetidas o intento ya probado (mismo objeto)', () => {
  const repetidas = { ...partidaCajaNueva('normal'), entrada: '1123' };
  assert.equal(aplicarIntento(repetidas, DATOS), repetidas);
  const probado = { ...partidaCajaNueva('normal'), intentos: ['1352'], pistas: [[0, 2, 2]], entrada: '1352' };
  assert.equal(aplicarIntento(probado, { clave: 'x', n: 1, bloque: 'basura' }), probado);
  const incompleta = teclear(partidaCajaNueva('normal'), '12');
  assert.equal(aplicarIntento(incompleta, DATOS), incompleta);
});

test('aplicarIntento: bloque que no se descifra → null', () => {
  const c = teclear(partidaCajaNueva('normal'), '1234');
  assert.equal(aplicarIntento(c, { ...DATOS, n: 42 }), null);
  assert.equal(aplicarIntento(c, { ...DATOS, bloque: 'basura' }), null);
  assert.equal(transicionCaja(c, { tipo: 'CAJA_PROBAR' }, { ...DATOS, clave: 'ZZZZZZZZ', bloque: 'x' }), null);
  // El bloque del otro modo no sirve: Normal con bloque5 y Extremo con bloque4 → null.
  assert.equal(aplicarIntento(c, { ...DATOS, bloque: CASO.bloque5 }), null);
  const e = teclear(partidaCajaNueva('extremo'), '12345');
  assert.equal(aplicarIntento(e, { ...DATOS, bloque: CASO.bloque4 }), null);
});

test('437. durante una animación y con final, los CAJA_* no cambian nada', () => {
  let c = probar(partidaCajaNueva('normal'), '1234');
  assert.equal(c.animacion, 'fallo');
  assert.deepEqual(c.pistas, [[0, 1, 3]]);
  for (const ev of [{ tipo: 'CAJA_CIFRA', cifra: '5' }, { tipo: 'CAJA_BORRAR' }, { tipo: 'CAJA_NOTAS' }, { tipo: 'CAJA_PROBAR' }]) {
    assert.equal(transicionCaja(c, ev, DATOS), c);
  }
  c = transicionCaja(c, { tipo: 'FIN_ANIMACION' }, DATOS);
  assert.equal(c.animacion, null);
  c = probar(c, '9081');
  assert.equal(c.final, 'abierta');
  c = transicionCaja(c, { tipo: 'FIN_ANIMACION' }, DATOS);
  for (const ev of [{ tipo: 'CAJA_CIFRA', cifra: '1' }, { tipo: 'CAJA_BORRAR' }, { tipo: 'CAJA_NOTAS' }, { tipo: 'CAJA_PROBAR' }]) {
    assert.equal(transicionCaja(c, ev, DATOS), c);
  }
});

// ---- 438 y 473: sin fuga, bloques independientes ----
test('438. sin fuga: Normal con 7 fallos no deja ningún código en el estado; el 8.º revela el de 4', () => {
  const fallidos = ['0123', '1234', '2345', '3456', '4567', '5678', '6789', '1357'];
  let c = partidaCajaNueva('normal');
  for (const [k, intento] of fallidos.entries()) {
    c = probar(c, intento);
    if (k < 7) {
      for (const paso of [c, (c = transicionCaja(c, { tipo: 'FIN_ANIMACION' }, DATOS))]) {
        const texto = JSON.stringify(paso);
        assert.ok(!texto.includes('9081') && !texto.includes('52907'), `fuga tras el intento ${k + 1}`);
        assert.equal(paso.codigo, null);
        assert.equal(paso.final, null);
      }
    }
  }
  assert.equal(c.final, 'bloqueada');
  assert.equal(c.animacion, 'bloqueada');
  assert.equal(c.cierre, null);
  assert.equal(c.codigo, '9081');
  assert.ok(!JSON.stringify(c).includes('52907'));
  assert.equal(c.intentos.length, 8);
  assert.equal(intentoVisible(c), 8);
});

test('438. sin fuga: Extremo revela su código de 5 y nunca el de 4', () => {
  const D = datosDe('extremo');
  let e = probar(partidaCajaNueva('extremo'), '52970', D);
  assert.equal(e.codigo, null);
  assert.deepEqual(e.pistas, [[3, 2, 0]]);
  assert.ok(!JSON.stringify(e).includes('52907'));
  e = transicionCaja(e, { tipo: 'FIN_ANIMACION' }, D);
  e = probar(e, '52907', D);
  assert.equal(e.final, 'abierta');
  assert.equal(e.animacion, 'abierta');
  assert.equal(e.codigo, '52907');
  assert.ok(!JSON.stringify(e).includes('9081'));
  assert.equal(intentoVisible(e), 2);

  const n = probar(partidaCajaNueva('normal'), '9081');
  assert.equal(n.final, 'abierta');
  assert.equal(n.codigo, '9081');
  assert.ok(!JSON.stringify(n).includes('52907'));
});

test('473. bloques independientes: Extremo con bloque4 basura y Normal con bloque5 basura funcionan', () => {
  const sinCuatro = { ...CASO, bloque4: 'A'.repeat(86) + '==' };
  const sinCinco = { ...CASO, bloque5: 'A'.repeat(86) + '==' };
  const D5 = datosDe('extremo', sinCuatro);
  let e = partidaCajaNueva('extremo');
  for (const f of ['01234', '56789', '13579', '24680', '98765']) e = transicionCaja(probar(e, f, D5), { tipo: 'FIN_ANIMACION' }, D5);
  assert.equal(intentoVisible(e), 6);
  e = probar(e, '52907', D5);
  assert.equal(e.final, 'abierta'); // acertar en el último intento cuenta como abierta
  assert.equal(e.codigo, '52907');

  const D4 = datosDe('facil', sinCinco);
  let f = partidaCajaNueva('facil');
  const once = ['0123', '1234', '2345', '3456', '4567', '5678', '6789', '7890', '1357', '2468', '0246'];
  for (const intento of once) f = transicionCaja(probar(f, intento, D4), { tipo: 'FIN_ANIMACION' }, D4);
  assert.equal(f.final, null);
  assert.equal(intentoVisible(f), 12);
  f = probar(f, '1470', D4);
  assert.equal(f.final, 'bloqueada');
  assert.equal(f.codigo, '9081');
  assert.equal(f.intentos.length, 12);
});

test('intentoVisible no pasa de max', () => {
  const c = { ...partidaCajaNueva('normal'), intentos: Array(8).fill('1234') };
  assert.equal(intentoVisible(c), 8);
  assert.equal(intentoVisible(partidaCajaNueva('normal')), 1);
  assert.equal(intentoVisible(partidaCajaNueva('facil')), 1);
});

// ---- 439: frases y pleno ----
test('439. fraseCaja (con cierre a medianoche) y esPlenoCaja', () => {
  const esperado = { 1: 0, 2: 1, 3: 1, 4: 2, 5: 2, 6: 3, 7: 3, 8: 4 };
  for (const [usados, indice] of Object.entries(esperado)) {
    assert.equal(fraseCaja({ final: 'abierta', usados: Number(usados), max: 8 }), indice, `normal ${usados}`);
  }
  assert.equal(fraseCaja({ final: 'bloqueada', usados: 8, max: 8 }), 5);
  assert.equal(fraseCaja({ final: 'bloqueada', usados: 8, max: 8, cierre: null }), 5);
  assert.equal(fraseCaja({ final: 'bloqueada', usados: 2, max: 8, cierre: 'medianoche' }), 6);
  assert.equal(fraseCaja({ final: 'bloqueada', usados: 0, max: 6, cierre: 'medianoche' }), 6);
  assert.equal(fraseCaja({ final: 'abierta', usados: 3, max: 8, cierre: 'medianoche' }), 1);
  assert.equal(fraseCaja({ final: 'abierta', usados: 6, max: 6 }), 4);
  assert.equal(fraseCaja({ final: 'abierta', usados: 6, max: 12 }), 3);
  assert.equal(fraseCaja({ final: 'abierta', usados: 11, max: 12 }), 3);
  assert.equal(fraseCaja({ final: 'abierta', usados: 12, max: 12 }), 4);
  assert.equal(esPlenoCaja({ final: 'abierta', usados: 1 }), true);
  assert.equal(esPlenoCaja({ final: 'abierta', usados: 2 }), true);
  assert.equal(esPlenoCaja({ final: 'abierta', usados: 3 }), false);
  assert.equal(esPlenoCaja({ final: 'bloqueada', usados: 1 }), false);
});

// ---- 440: estadísticas y emoji ----
test('440. estadisticasCaja y filaEmoji', () => {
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
