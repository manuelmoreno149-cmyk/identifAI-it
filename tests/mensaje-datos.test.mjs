// Formato y ofuscación de data/mensajes/ y data/mapa.json (spec 17.2, criterios 501 y 502).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ofuscarTextoMensaje,
  desofuscarTextoMensaje,
  ofuscarFichaMensaje,
  ofuscarTraduccionMensaje,
  desofuscarTraduccionMensaje,
  traduccionMensajeValida,
  traduccionCorresponde,
  desofuscarFichaMensaje,
  fichaMensajeValida,
  textoMensajeValido,
  validarMapa,
  validarDiaMensajes,
  rutaMensajes,
  rutaFuenteMensaje,
  PISTA_EJEMPLO,
  PISTA_RADIO_KM,
  MENSAJE_PISTA_BLOQUE,
  pistaMensajeValida,
  pistaCorresponde,
  ofuscarPistaMensaje,
  desofuscarPistaMensaje,
  destinoGeodesico,
  distanciaKm
} from '../js/mensaje.js';
import { calcularPista } from '../herramientas/mensajes-pista.mjs';
import { azarDe } from '../herramientas/mensajes-azar.mjs';

const FICHA_REAL = {
  v: 1,
  t: 0,
  i: 'lit',
  u: 'lit',
  art: 5,
  l: { en: 'Lithuanian', es: 'lituano' },
  a: 'Latn',
  p: ['LT'],
  c: [[55.17, 23.91, 250]],
  x: null,
  m: null
};
export const FICHA_EJEMPLO_INVENTADO = {
  v: 1,
  t: 1,
  i: null,
  u: null,
  art: null,
  l: null,
  a: 'Latn',
  p: [],
  c: [],
  x: {
    en: 'Invented text: a 3-gram model mixing Lithuanian and Latvian.',
    es: 'Texto inventado: un modelo de 3-gramas que mezcla lituano y letón.'
  },
  m: ['lit', 'lvs']
};

const CLAVE = 'q7Zr0xKc';
const ALFABETOS = ['abcdefg hijklmnñop', 'абвгдежз иклмно', 'ابتثجحخ دذرزسش', 'कखगघङ चछजझ ति', 'กขคงจฉ ชซญ่้', '天地玄黄宇宙洪荒日月盈昃'];
let s = 7;
const azar = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0), s / 4294967296);
const textoDe = (alfabeto, largo) => {
  const letras = Array.from(new Intl.Segmenter('und').segment(alfabeto), (x) => x.segment).filter((x) => x !== ' ');
  return Array.from({ length: largo }, () => letras[Math.floor(azar() * letras.length)])
    .join('')
    .normalize('NFC');
};
const grafemas = (t) => Array.from(new Intl.Segmenter('und').segment(t)).length;
// Un texto válido de alfabeto k: entre 100 y 250 grafemas.
const textoValido = (k) => {
  for (;;) {
    const t = textoDe(ALFABETOS[k % ALFABETOS.length], 110 + Math.floor(azar() * 130));
    if (textoMensajeValido(t)) return t;
  }
};
const fuenteDe = (k) => `f${String(k).padStart(9, '0')}`;
const dosLetras = (k) => String.fromCharCode(65 + (k % 26), 65 + (Math.floor(k / 26) % 26));
const NOVENTA = Array.from({ length: 90 }, (_, k) => dosLetras(k)).sort();

function fichaDe(k) {
  if (k % 4 === 0) return FICHA_EJEMPLO_INVENTADO;
  if (k % 4 === 1) return { ...FICHA_REAL, p: NOVENTA, c: [] };
  if (k % 4 === 2) return { ...FICHA_REAL, p: [], c: [[-90, -180, 2000], [90, 180, 1], [-12.34, 56.78, 250]] };
  return FICHA_REAL;
}

test('501 ida y vuelta en 300 casos y longitudes fijas', () => {
  for (let k = 0; k < 300; k++) {
    const n = 1 + (k % 400);
    const i = k % 5;
    const texto = textoValido(k);
    const fuente = fuenteDe(k);
    const ft = ofuscarTextoMensaje({ fuente, texto }, CLAVE, n, i, azar);
    const ficha = fichaDe(k);
    const ff = ofuscarFichaMensaje(ficha, CLAVE, n, i, azar);
    assert.equal(ft.length, 2048);
    assert.equal(ff.length, 1368);
    assert.deepEqual(desofuscarTextoMensaje(ft, CLAVE, n, i), { fuente, texto });
    assert.deepEqual(desofuscarFichaMensaje(ff, CLAVE, n, i), ficha);
    // Con otro número, posición o clave no sale lo mismo; y un bloque no se lee como el otro.
    for (const [clave, m, j] of [[CLAVE, n + 1, i], [CLAVE, n, (i + 1) % 5], ['AAAAAAAA', n, i]]) {
      assert.notDeepEqual(desofuscarTextoMensaje(ft, clave, m, j), { fuente, texto });
      assert.notDeepEqual(desofuscarFichaMensaje(ff, clave, m, j), ficha);
    }
    assert.equal(desofuscarFichaMensaje(ft, CLAVE, n, i), null);
    assert.equal(desofuscarTextoMensaje(ff, CLAVE, n, i), null);
  }
});

test('501 entradas no válidas: TypeError al ofuscar y null al descifrar', () => {
  const base = 'Hola'.repeat(25);
  assert.equal(grafemas(base), 100);
  assert.equal(textoMensajeValido(base), true);
  assert.equal(textoMensajeValido('a'.repeat(250)), true);
  assert.equal(textoMensajeValido('a'.repeat(59)), false);
  assert.equal(textoMensajeValido('a'.repeat(60)), true);
  const malos = ['a'.repeat(59), 'a'.repeat(251), `${base}\n`, `${base}\r`, `${base}\u2028`, `${base}é`.normalize('NFD'), 5, null];
  for (const texto of malos) {
    assert.equal(textoMensajeValido(texto), false);
    assert.throws(() => ofuscarTextoMensaje({ fuente: 'abcdefghij', texto }, CLAVE, 1, 0), TypeError);
  }
  for (const fuente of ['abc', 'ABCDEFGHIJ', 'abcdefghij1', undefined]) {
    assert.throws(() => ofuscarTextoMensaje({ fuente, texto: base }, CLAVE, 1, 0), TypeError);
  }
  const fichasMalas = [
    { ...FICHA_REAL, otro: 1 },
    { ...FICHA_REAL, v: 2 },
    { ...FICHA_REAL, t: 2 },
    { ...FICHA_REAL, i: 'LIT' },
    { ...FICHA_REAL, art: 31 },
    { ...FICHA_REAL, a: 'latn' },
    { ...FICHA_REAL, p: ['LV', 'LT'] },
    { ...FICHA_REAL, p: ['LT', 'LT'] },
    { ...FICHA_REAL, p: [], c: [] },
    { ...FICHA_REAL, c: [[55.123, 23, 250]] },
    { ...FICHA_REAL, c: [[55, 23, 0]] },
    { ...FICHA_REAL, x: FICHA_EJEMPLO_INVENTADO.x },
    { ...FICHA_EJEMPLO_INVENTADO, p: ['LT'] },
    { ...FICHA_EJEMPLO_INVENTADO, m: ['lit', 'lit'] },
    { ...FICHA_EJEMPLO_INVENTADO, m: [] },
    { ...FICHA_EJEMPLO_INVENTADO, x: { en: 'a'.repeat(301), es: 'b' } },
    null
  ];
  for (const ficha of fichasMalas) {
    assert.equal(fichaMensajeValida(ficha), false);
    assert.throws(() => ofuscarFichaMensaje(ficha, CLAVE, 1, 0), TypeError);
  }
});

test('501 basura no lanza', () => {
  for (const basura of [undefined, null, 5, '', 'hola', 'A'.repeat(2048), `${'A'.repeat(1366)}==`, {}]) {
    assert.equal(desofuscarTextoMensaje(basura, CLAVE, 1, 0), null);
    assert.equal(desofuscarFichaMensaje(basura, CLAVE, 1, 0), null);
  }
});

const VECTOR_TEXTO =
  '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';
const VECTOR_FICHA =
  'QVhejRHFWsEWMT2m6eVRzOAYdlEKQPdzH39crJ3U+v7huTXBua2pBjHg1A4mvGBkuY9xMXkCggqrRgKop3Y8f5N93r7nV5aez7Lz1a2/4u/haNIfwYsiuUG7U85yf0vtZPZYRxRJxetFqiKYR5V1HtIJg49bLrf9KbVbf6b6JW3eMXPIB8WB/CPWJAFR8NBt9S2n12DbizyyEatV+g28qG5PQKWc7xyESUW73yKMrQ/Kbdt9gEgLURM4oMw8Wh1W+J4OAcnwD8Fsm1sdKvW2KMU3zHV9tPpujlA7p1ceFYvmo3OlAz5ToIZDJFJ/aAIqpya7fdBADHFbnCyg8569eEps8mqfUoHgEdyD4AGmtnDtoyXFFHZsdT9OhZx79k1Hi2O6A/V3+EFBEY7j63/alv8Giaw8Qb08sbeBRzFUFOvqABAg/DoS3NbXLwwsiExYm5sbdLzt9rbP0tuxj3KZpa0pZa9YXV08Df17DiUFjwmw7OsqEqqEaGi0sMDE03vqTBle7s1/FtfoN7ZITlUJTahnwNbIVT59XqgoDceQJAc+/Y2DC0g0IuQLznRK1TfusBbQLPIkTMZ9MKEB99DtXKY8MxwhMKK4nrQhcLt68sHglYp7kquuU3wJ6zHDx7oPFbGZDGSbPZ/+5FUB/CIO570NhoUGzQwOv/OJsMODn4+0dq9qt0n6404oVGwPy71M4c2e3o0LeuwnolKYfm5jWXIXLNmOd2QHKcLzwdnkTIsn4itNkRZhfZP13b6mvwlI16yh+N9mxx53dAMVLRwxT2GKGAHa/Mk9vYW2gpHr2XOyiHiOaxskvQe2TzcsLr9LZOr1zm323MnUs2LzsIUM30TXJV/bMwW5awFOKaOx1y1tFB8v0AYZq5kflOg4/AXok5JzBWKEmSFq9VhRvQqLC4ISZS2OIpe8u2w/0qaEUrgtvR9nm5UuoLS6ao+uaS8OJOx3h0yW9eCtqpSP6L819XGADj9smAXRBm/c/5NyMAJPOkJcE9YeIbgWelCzWejpSUiyc1w3NZ+bqBL8CQh9MrhphVt76mosokehU7tPyzua304gkQykW4Hfv/OlIJGopf1feLi9gcpQKD9+cy8aU8arviirGFuomxJFzw+2G3g2QzeiBRlX3E3P9/GeM7SHayxEGQE3f1+VvdN3w8R+oWwztZ69JUXE8QlMAFdZBNO30WZO+27xrNtZKbC2F8q5JNN5tuEEFCEjy9AmF3uTFGonemYxeYjr5ZH1SVVE2PF1iFmOnV/5ajvQTc+mr7lLvhoAdXvtKGInhnExg9In0xulOWxnc8YpJGv2C7/alj4AHpdN+mgfe3k2tYfBz0hecV6Ptd46hWCcs81YKw8+fg==';

test('501 vectores de regresión', () => {
  assert.equal(ofuscarTextoMensaje({ fuente: 'abcdefghij', texto: 'Hola'.repeat(25) }, 'AAAAAAAA', 1, 0, () => 0), VECTOR_TEXTO);
  assert.equal(ofuscarFichaMensaje(FICHA_EJEMPLO_INVENTADO, 'AAAAAAAA', 1, 0, () => 0), VECTOR_FICHA);
});

const bloque = (n) => 'A'.repeat(n);
const DIA = {
  version: 2,
  n: 1,
  clave: CLAVE,
  textos: Array.from({ length: 5 }, () => bloque(2048)),
  fichas: Array.from({ length: 5 }, () => `${bloque(1366)}==`),
  traducciones: Array.from({ length: 5 }, () => bloque(2048))
};
const MAPA = {
  version: 1,
  fuente: 'Natural Earth 1:10m Admin 0 – Countries 5.1.2',
  escala: 100,
  paises: { AD: [[[152, 4265, 3, 2, -1, 4]]], ES: [[[-935, 4379, 12, -3, 1, 1]]] }
};

test('502 validarMapa', () => {
  assert.equal(validarMapa(MAPA), true);
  // Borde degenerado en el polo: |Δlon| > 180 permitido si los dos puntos están en |lat| = 90.
  assert.equal(validarMapa({ ...MAPA, paises: { AQ: [[[18000, -6000, 0, -3000, -36000, 0, 0, 3000, 18000, 0]]] } }), true);
  const malos = [
    { ...MAPA, version: 2 },
    { ...MAPA, extra: 1 },
    { ...MAPA, escala: 10 },
    { ...MAPA, paises: {} },
    { ...MAPA, paises: { E1: MAPA.paises.AD } },
    { ...MAPA, paises: { ES: MAPA.paises.ES, AD: MAPA.paises.AD } },
    { ...MAPA, paises: { AD: [[[152, 4265, 3, 2]]] } },
    { ...MAPA, paises: { AD: [[[-10000, 0, 20000, 0, 0, 10]]] } },
    { ...MAPA, paises: { AD: [[[0, 9001, 1, 0, 0, -10]]] } },
    { ...MAPA, paises: { AD: [[[0, 0, 1.5, 0, 0, 10]]] } },
    null
  ];
  for (const malo of malos) assert.equal(validarMapa(malo), false);
});

test('502 validarDiaMensajes', () => {
  assert.equal(validarDiaMensajes(DIA, 1), true);
  const malos = [
    { ...DIA, version: 1 },
    { ...DIA, traducciones: undefined },
    { ...DIA, traducciones: [bloque(2047), ...DIA.traducciones.slice(1)] },
    { ...DIA, traducciones: [`${bloque(2047)}=`, ...DIA.traducciones.slice(1)] },
    { ...DIA, traducciones: DIA.traducciones.slice(1) },
    { ...DIA, fecha: 'x' },
    { ...DIA, textos: DIA.textos.slice(1) },
    { ...DIA, textos: [bloque(2047), ...DIA.textos.slice(1)] },
    { ...DIA, fichas: [bloque(1368), ...DIA.fichas.slice(1)] },
    { ...DIA, clave: 'q7Zr0xK' },
    { ...DIA, n: 0 },
    null
  ];
  for (const malo of malos) assert.equal(validarDiaMensajes(malo, 1), false);
  assert.equal(validarDiaMensajes(DIA, 2), false);
});

test('rutas relativas', () => {
  assert.equal(rutaMensajes(1), 'data/mensajes/1.json');
  assert.equal(rutaMensajes(0), null);
  assert.equal(rutaMensajes('1'), null);
  assert.equal(rutaFuenteMensaje('k3x9q2m7ab'), 'fonts/mensajes/k3x9q2m7ab.woff2');
  assert.equal(rutaFuenteMensaje('../x'), null);
});

export const FICHA_EJEMPLO_TATOEBA = {
  v: 2,
  t: 0,
  i: 'lit',
  s: [[1000000, 'ejemplo_lt', 0]],
  l: { en: 'Lithuanian', es: 'lituano' },
  a: 'Latn',
  p: ['LT'],
  c: [[55.17, 23.91, 250]],
  x: null,
  m: null
};
export const TRADUCCION_EJEMPLO = {
  v: 1,
  en: [['The library is closed on Sundays.', 1000001, 'ejemplo_en', 0, null]],
  es: [['La biblioteca cierra los domingos.', 1000002, 'ejemplo_es', 1, ['eng', 1000001]]]
};
export const TRADUCCION_EJEMPLO_PARCIAL = { v: 1, en: TRADUCCION_EJEMPLO.en, es: null };
export const TRADUCCION_EJEMPLO_INVENTADO = { v: 1, en: null, es: null };

const entrada = (id, texto = 'Hola mundo.') => [texto, id, 'autor_x', 0, null];
const lista = (n, base = 10) => Array.from({ length: n }, (_, k) => entrada(base + k));

test('594 traduccionMensajeValida', () => {
  for (const ok of [TRADUCCION_EJEMPLO, TRADUCCION_EJEMPLO_PARCIAL, TRADUCCION_EJEMPLO_INVENTADO, { v: 1, en: lista(5), es: lista(5, 100) }]) {
    assert.equal(traduccionMensajeValida(ok), true);
  }
  const malos = [
    { v: 1, en: lista(6), es: null },
    { v: 1, en: lista(2), es: lista(3, 100) },
    { v: 1, en: [], es: null },
    { v: 2, en: null, es: null },
    { v: 1, en: null },
    { v: 1, en: null, es: null, x: 1 },
    { v: 1, en: [entrada(1), entrada(1)], es: null },
    { v: 1, en: [['x', 0, 'autor_x', 0, null]], es: null },
    { v: 1, en: [['x', 1, 'autor_x', 2, null]], es: null },
    { v: 1, en: [[' x', 1, 'autor_x', 0, null]], es: null },
    { v: 1, en: [['x', 1, 'autor_x', 0, ['eng', 5]]], es: null },
    { v: 1, en: null, es: [['x', 1, 'autor_x', 0, ['eng', 0]]] },
    { v: 1, en: [[ 'a'.repeat(301), 1, 'autor_x', 0, null]], es: null },
    { v: 1, en: lista(5).map((e, k) => [ 'a'.repeat(85), e[1], e[2], 0, null]), es: null },
    null,
    []
  ];
  for (const malo of malos) assert.equal(traduccionMensajeValida(malo), false);
});

test('595 traduccionCorresponde', () => {
  const lit = FICHA_EJEMPLO_TATOEBA;
  assert.equal(fichaMensajeValida(lit), true);
  assert.equal(traduccionCorresponde(TRADUCCION_EJEMPLO_INVENTADO, FICHA_EJEMPLO_INVENTADO), true);
  assert.equal(traduccionCorresponde({ v: 1, en: lista(1), es: null }, FICHA_EJEMPLO_INVENTADO), false);
  assert.equal(traduccionCorresponde(TRADUCCION_EJEMPLO_INVENTADO, FICHA_REAL), true);
  assert.equal(traduccionCorresponde(TRADUCCION_EJEMPLO, lit), true);
  assert.equal(traduccionCorresponde(TRADUCCION_EJEMPLO_PARCIAL, lit), true);
  assert.equal(traduccionCorresponde(TRADUCCION_EJEMPLO_INVENTADO, lit), true);
  assert.equal(traduccionCorresponde({ v: 1, en: lista(2), es: null }, lit), false);
  const eng = { ...lit, i: 'eng' };
  assert.equal(traduccionCorresponde({ v: 1, en: lista(1), es: null }, eng), false);
  assert.equal(traduccionCorresponde(TRADUCCION_EJEMPLO_INVENTADO, eng), true);
  assert.equal(traduccionCorresponde({ v: 1, en: null, es: lista(1) }, eng), true);
  assert.equal(traduccionCorresponde({ v: 1, en: [entrada(1000000)], es: null }, lit), false);
});

test('596 textoMensajeValido y ficha con s de 1 a 5', () => {
  assert.equal(textoMensajeValido('a'.repeat(59)), false);
  assert.equal(textoMensajeValido('a'.repeat(60)), true);
  assert.equal(textoMensajeValido('a'.repeat(250)), true);
  assert.equal(textoMensajeValido('a'.repeat(251)), false);
  const s = (n) => Array.from({ length: n }, (_, k) => [2000000 + k, 'ejemplo_lt', 0]);
  assert.equal(fichaMensajeValida({ ...FICHA_EJEMPLO_TATOEBA, s: s(5) }), true);
  assert.equal(fichaMensajeValida({ ...FICHA_EJEMPLO_TATOEBA, s: s(6) }), false);
});

const VECTORES_TRADUCCION = {
  COMPLETA:
    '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',
  PARCIAL:
    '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',
  INVENTADO:
    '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'
};
test('597 vectores de la traducción', () => {
  for (const [nombre, tr] of [['COMPLETA', TRADUCCION_EJEMPLO], ['PARCIAL', TRADUCCION_EJEMPLO_PARCIAL], ['INVENTADO', TRADUCCION_EJEMPLO_INVENTADO]]) {
    const cadena = ofuscarTraduccionMensaje(tr, 'AAAAAAAA', 1, 0, () => 0);
    assert.equal(cadena, VECTORES_TRADUCCION[nombre]);
    assert.deepEqual(desofuscarTraduccionMensaje(cadena, 'AAAAAAAA', 1, 0), tr);
    assert.equal(desofuscarTraduccionMensaje(cadena, 'AAAAAAAA', 1, 1), null);
  }
});

// ---------- Versión 3 y pista (spec 21.2.4 y 21.3; criterios 639 a 641) ----------

const PISTAS_DIA = Array.from({ length: 5 }, (_, i) => ofuscarPistaMensaje({ v: 1, c: [10 + i, 20], r: 2000 }, 'q7Zr0xKc', 4, i, () => 0.5));
const DIA_V3 = { version: 3, n: 4, clave: 'q7Zr0xKc', textos: DIA.textos, fichas: DIA.fichas, traducciones: DIA.traducciones, pistas: PISTAS_DIA };

test('639 validarDiaMensajes: acepta la versión 2 (heredados) y la 3 (con pistas) y rechaza el resto', () => {
  assert.equal(validarDiaMensajes(DIA, 1), true);
  assert.equal(validarDiaMensajes(DIA_V3, 4), true);
  const { pistas, ...sinPistas } = DIA_V3;
  assert.equal(PISTAS_DIA.every((p) => /^[A-Za-z0-9+/]{64}$/.test(p)), true);
  const malos = [
    { ...sinPistas },
    { ...DIA_V3, pistas: PISTAS_DIA.slice(1) },
    { ...DIA_V3, pistas: [...PISTAS_DIA, PISTAS_DIA[0]] },
    { ...DIA_V3, pistas: [PISTAS_DIA[0].slice(1), ...PISTAS_DIA.slice(1)] },
    { ...DIA_V3, pistas: [`${PISTAS_DIA[0]}A`, ...PISTAS_DIA.slice(1)] },
    { ...DIA_V3, pistas: [`${PISTAS_DIA[0].slice(2)}==`, ...PISTAS_DIA.slice(1)] },
    { ...DIA_V3, version: 4 },
    { ...DIA_V3, version: 2 },
    { ...DIA, pistas: PISTAS_DIA },
    { ...DIA_V3, extra: 1 }
  ];
  for (const malo of malos) assert.equal(validarDiaMensajes(malo, 4), false);
  assert.equal(validarDiaMensajes(DIA_V3, 5), false);
});

test('640 pista: ida y vuelta en 300 casos, bloques de 64 caracteres y vector de regresión', () => {
  assert.equal(MENSAJE_PISTA_BLOQUE, 48);
  assert.equal(PISTA_RADIO_KM, 2000);
  // Vector de regresión (D-415): fijado con ofuscarPistaMensaje(PISTA_EJEMPLO, 'AAAAAAAA', 1, 0, () => 0).
  assert.equal(ofuscarPistaMensaje(PISTA_EJEMPLO, 'AAAAAAAA', 1, 0, () => 0), '9m2YEzU5fv+p0QkivSJI+ni/ckZ/rvKvaXtB6tZxcYk+0+682aEqe91zgjkJh2zr');
  assert.deepEqual(desofuscarPistaMensaje('9m2YEzU5fv+p0QkivSJI+ni/ckZ/rvKvaXtB6tZxcYk+0+682aEqe91zgjkJh2zr', 'AAAAAAAA', 1, 0), { v: 1, c: [48.17, 16.42], r: 2000 });
  const azar = azarDe('pista-640');
  const casos = [[90, -180], [-90, 179.99], [90, 179.99], [-90, -180], [0, 0], [-0.01, -0.01]];
  while (casos.length < 300) casos.push([Math.round((azar() * 180 - 90) * 100) / 100, Math.round((azar() * 359.99 - 180) * 100) / 100]);
  casos.forEach(([lat, lon], k) => {
    const pista = { v: 1, c: [lat, lon], r: 2000 };
    assert.equal(pistaMensajeValida(pista), true, JSON.stringify(pista));
    const bloque = ofuscarPistaMensaje(pista, 'q7Zr0xKc', 4, k % 5, () => azar());
    assert.equal(bloque.length, 64);
    assert.deepEqual(desofuscarPistaMensaje(bloque, 'q7Zr0xKc', 4, k % 5), pista);
    if (k < 20) {
      assert.notDeepEqual(desofuscarPistaMensaje(bloque, 'q7Zr0xKc', 5, k % 5), pista);
      assert.notDeepEqual(desofuscarPistaMensaje(bloque, 'q7Zr0xKd', 4, k % 5), pista);
      assert.notDeepEqual(desofuscarPistaMensaje(bloque, 'q7Zr0xKc', 4, (k + 1) % 5), pista);
    }
  });
  // Un bloque de texto o de ficha, descifrado como pista, no es una pista.
  assert.equal(desofuscarPistaMensaje(DIA.textos[0], 'q7Zr0xKc', 1, 0), null);
  assert.equal(desofuscarPistaMensaje(DIA.fichas[0], 'q7Zr0xKc', 1, 0), null);
  assert.equal(desofuscarPistaMensaje(undefined, 'q7Zr0xKc', 1, 0), null);
  // Inválidas: r distinto, 3 decimales, claves de más, lon fuera de rango, lat fuera de rango.
  const invalidas = [
    { v: 1, c: [1, 2], r: 1999 },
    { v: 1, c: [1.005, 2], r: 2000 },
    { v: 1, c: [1, 2.001], r: 2000 },
    { v: 1, c: [1, 2], r: 2000, x: 1 },
    { v: 2, c: [1, 2], r: 2000 },
    { v: 1, c: [1, 180], r: 2000 },
    { v: 1, c: [91, 0], r: 2000 },
    { v: 1, c: [1, 2, 3], r: 2000 },
    { v: 1, c: ['1', 2], r: 2000 },
    { v: 1, c: [NaN, 2], r: 2000 },
    { c: [1, 2], r: 2000 },
    null,
    []
  ];
  for (const p of invalidas) {
    assert.equal(pistaMensajeValida(p), false, JSON.stringify(p));
    assert.throws(() => ofuscarPistaMensaje(p, 'q7Zr0xKc', 1, 0, () => 0), TypeError);
  }
});

test('641 generación de la pista: contiene el origen, es uniforme en el disco y es determinista', () => {
  const azar = azarDe('origenes-641');
  const origenes = [[89.5, 10], [-89.9, -170], [0, 179.99], [0, -179.99], [64, -179.5], [-60, 179.9], [89.99, 0]];
  while (origenes.length < 10000) origenes.push([Math.round((azar() * 180 - 90) * 100) / 100, Math.round((azar() * 359.99 - 180) * 100) / 100]);
  const normalizadas = [];
  origenes.forEach(([lat, lon], k) => {
    const ficha = { v: 2, t: 0, i: 'lit', s: [[1, 'ana', 0]], l: { en: 'A', es: 'B' }, a: 'Latn', p: [], c: [[lat, lon, 250]], x: null, m: null };
    const pista = calcularPista(ficha, { semilla: 'semilla-641', n: 4 + Math.floor(k / 5), i: k % 5 });
    const d = distanciaKm({ lat: pista.c[0], lon: pista.c[1] }, { lat, lon });
    assert.ok(d <= 1201, `${lat},${lon}: ${d}`);
    assert.equal(pistaCorresponde(pista, ficha), true);
    assert.ok(pista.c[1] >= -180 && pista.c[1] < 180);
    if (k < 9 || k % 7 === 0) assert.deepEqual(calcularPista(ficha, { semilla: 'semilla-641', n: 4 + Math.floor(k / 5), i: k % 5 }), pista, 'misma semilla, mismo centro');
    normalizadas.push(Math.min(1, (d / 1200) ** 2));
  });
  // (d / 1200)² uniforme en [0, 1]: prueba de Kolmogórov–Smirnov (p > 0,01 → D < 1,63 / √n).
  normalizadas.sort((a, b) => a - b);
  const n = normalizadas.length;
  const D = Math.max(...normalizadas.map((x, k) => Math.max((k + 1) / n - x, x - k / n)));
  assert.ok(D < 1.63 / Math.sqrt(n), `D = ${D}`);
  // Otra semilla o posición, otro centro.
  const ficha = { v: 2, t: 0, i: 'lit', s: [[1, 'ana', 0]], l: { en: 'A', es: 'B' }, a: 'Latn', p: [], c: [[48, 16, 250]], x: null, m: null };
  assert.notDeepEqual(calcularPista(ficha, { semilla: 'a', n: 4, i: 0 }), calcularPista(ficha, { semilla: 'b', n: 4, i: 0 }));
  assert.notDeepEqual(calcularPista(ficha, { semilla: 'a', n: 4, i: 0 }), calcularPista(ficha, { semilla: 'a', n: 4, i: 1 }));
  // Sin origen o inventado: error.
  assert.throws(() => calcularPista({ ...ficha, c: [] }, { semilla: 'a', n: 4, i: 0 }));
  assert.equal(pistaCorresponde({ v: 1, c: [48, 16], r: 2000 }, { ...ficha, c: [] }), false);
  assert.equal(pistaCorresponde({ v: 1, c: [60, 16], r: 2000 }, ficha), false, 'a más de 1.201 km');
  assert.equal(pistaCorresponde({ v: 1, c: [48, 16], r: 2000 }, FICHA_EJEMPLO_INVENTADO), false);
  const d = destinoGeodesico({ lat: 0, lon: 179 }, 90, 300);
  assert.ok(d.lon < -170 && Math.abs(distanciaKm(d, { lat: 0, lon: 179 }) - 300) < 0.01);
});
