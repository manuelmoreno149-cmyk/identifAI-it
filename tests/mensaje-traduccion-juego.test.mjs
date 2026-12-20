// Mensaje interceptado, traducción en el estado (spec 18c.5 y 18d.5; criterios 570 a 573 y 601 a 603).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { transicion, estadoInicial } from '../js/juego.js';
import {
  transicionMensaje,
  partidaMensajeNueva,
  ofuscarTextoMensaje,
  ofuscarFichaMensaje,
  ofuscarTraduccionMensaje,
  textoTraduccion,
  creditoTraduccion,
  estadoTraduccion,
  agruparCredito,
  ajustarLetra,
  LENGUA_DESTINO,
  LETRA_SUELO_PX,
  INTERLINEADOS
} from '../js/mensaje.js';

const CLAVE = 'q7Zr0xKc';
const N = 3;
const aleatorio = () => 0.5;
const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const PAISES = new Map([['AA', [[rect(0, 10, 0, 10)]]]]);
const real = (extra = {}) => ({ v: 2, t: 0, i: 'lit', s: [[1234, 'autoria', 0]], l: { en: 'Zyxwvu', es: 'zyxwvues' }, a: 'Latn', p: ['AA'], c: [], x: null, m: null, ...extra });
const INVENTADO = { v: 2, t: 1, i: null, s: null, l: null, a: 'Latn', p: [], c: [], x: { en: 'Made up Wxyzzy.', es: 'Inventado Wxyzzy.' }, m: ['lit', 'lvs'] };
const FICHAS = [real(), real(), INVENTADO, real(), real()];
const TR = { v: 1, en: [['Frase inglesa de prueba qzx.', 5001, 'autor_en', 0, null]], es: [['Frase española de prueba qzx.', 5002, 'autor_es', 1, ['eng', 9]]] };
const TR_NULA = { v: 1, en: null, es: null };
const TR_PARCIAL = { v: 1, en: TR.en, es: null };
const TRADUCCIONES = [TR, TR_PARCIAL, TR_NULA, TR, TR];
const FUENTES = ['aaaaaaaaaa', 'bbbbbbbbbb', 'cccccccccc', 'dddddddddd', 'eeeeeeeeee'];
const textoClaro = (i) => `Texto de prueba número ${i} para el mensaje interceptado, escrito solo para las pruebas de la partida. `.repeat(2).trim();
const bloques = {
  clave: CLAVE,
  n: N,
  textos: FUENTES.map((fuente, i) => ofuscarTextoMensaje({ fuente, texto: textoClaro(i) }, CLAVE, N, i, aleatorio)),
  fichas: FICHAS.map((f, i) => ofuscarFichaMensaje(f, CLAVE, N, i, aleatorio)),
  traducciones: TRADUCCIONES.map((t, i) => ofuscarTraduccionMensaje(t, CLAVE, N, i, aleatorio))
};
const presentada = (indice = 0) => ({ ...partidaMensajeNueva(), indice, activo: true, seleccion: { tipo: 'sello' }, texto: { fuente: FUENTES[indice], texto: 'x' } });
const confirmar = (m, ctx = bloques) => transicionMensaje(m, { tipo: 'MENSAJE_CONFIRMAR', paises: PAISES }, ctx);

test('570 MENSAJE_CONFIRMAR y VOLVIO traen la traducción solo de los reales; SIGUIENTE la quita', () => {
  const r = confirmar(presentada(0));
  assert.deepEqual(r.traduccion, TR);
  assert.equal(r.verTraduccion, false);
  assert.equal(confirmar(presentada(2)).traduccion, null, 'inventado');
  const v = transicionMensaje({ ...presentada(0), seleccion: null }, { tipo: 'VOLVIO', indice: 0, ocultoMs: 3001 }, bloques);
  assert.deepEqual(v.traduccion, TR);
  assert.equal(v.motivo, 'oculta');
  assert.equal(transicionMensaje({ ...presentada(0), seleccion: null }, { tipo: 'VOLVIO', indice: 0, ocultoMs: 2000 }, bloques).traduccion, null);
  const sig = transicionMensaje({ ...r, verTraduccion: true }, { tipo: 'SIGUIENTE' }, bloques);
  assert.equal(sig.traduccion, null);
  assert.equal(sig.verTraduccion, false);
});

test('570 bloque roto o que no corresponde: traduccion null y la revelación sigue', () => {
  const aviso = console.warn;
  console.warn = () => {};
  try {
    const roto = { ...bloques, traducciones: bloques.traducciones.map((b, i) => (i === 0 ? 'x'.repeat(2048) : b)) };
    const a = confirmar(presentada(0), roto);
    assert.notEqual(a, null);
    assert.equal(a.fase, 'revelacion');
    assert.equal(a.traduccion, null);
    // Dos entradas para una ficha de una frase: válido como traducción, pero no corresponde.
    const dos = { v: 1, en: [TR.en[0], ['Otra frase qzx.', 5003, 'autor_en', 0, null]], es: null };
    const noCorresponde = { ...bloques, traducciones: bloques.traducciones.map((b, i) => (i === 0 ? ofuscarTraduccionMensaje(dos, CLAVE, N, 0, aleatorio) : b)) };
    assert.equal(confirmar(presentada(0), noCorresponde).traduccion, null);
    // Sin traducciones en el caso.
    assert.equal(confirmar(presentada(0), { ...bloques, traducciones: undefined }).traduccion, null);
  } finally {
    console.warn = aviso;
  }
});

test('570 MENSAJE_TRADUCCION alterna en la revelación de un real con alguna lengua; en lo demás, el mismo objeto', () => {
  const r = confirmar(presentada(0));
  const v = transicionMensaje(r, { tipo: 'MENSAJE_TRADUCCION' }, bloques);
  assert.equal(v.verTraduccion, true);
  assert.equal(transicionMensaje(v, { tipo: 'MENSAJE_TRADUCCION' }, bloques).verTraduccion, false);
  const enResponder = presentada(0);
  assert.equal(transicionMensaje(enResponder, { tipo: 'MENSAJE_TRADUCCION' }, bloques), enResponder);
  const inventado = confirmar(presentada(2));
  assert.equal(transicionMensaje(inventado, { tipo: 'MENSAJE_TRADUCCION' }, bloques), inventado);
  // 603: real con las dos lenguas nulas -> el mismo objeto; con una lengua -> alterna.
  const nula = { ...r, traduccion: TR_NULA };
  assert.equal(transicionMensaje(nula, { tipo: 'MENSAJE_TRADUCCION' }, bloques), nula);
  const parcial = { ...r, traduccion: TR_PARCIAL };
  assert.equal(transicionMensaje(parcial, { tipo: 'MENSAJE_TRADUCCION' }, bloques).verTraduccion, true);
  const sinTr = { ...r, traduccion: null };
  assert.equal(transicionMensaje(sinTr, { tipo: 'MENSAJE_TRADUCCION' }, bloques), sinTr);
});

// Estado completo con el caso cargado.
const CASO = { n: N, fecha: '2026-12-23', clave: CLAVE, textos: bloques.textos, fichas: bloques.fichas, traducciones: bloques.traducciones };
const cargado = () => ({ tipo: 'CARGADO', reto: 'mensaje', retos: { imagenes: { caso: null }, afirmaciones: { caso: null }, caja: { caso: null }, mensaje: { caso: CASO, jugado: false, enCurso: null } } });
const enMensaje = () => {
  let e = transicion(estadoInicial({ idioma: 'es' }), cargado());
  e = transicion(e, { tipo: 'ABRIR_RETO', reto: 'mensaje' });
  e = transicion(e, { tipo: 'EMPEZAR' });
  e = transicion(e, { tipo: 'MAPA_LISTO', fecha: '2026-12-23' });
  return transicion(e, { tipo: 'MENSAJE_PINTADO', indice: 0 });
};

test('570 el estado completo: confirmar, alternar, siguiente; MAPA_LISTO con revelar descifra la traducción', () => {
  let e = enMensaje();
  assert.equal(e.mensaje.traduccion, null);
  e = transicion(e, { tipo: 'MENSAJE_SELLO' });
  e = transicion(e, { tipo: 'MENSAJE_CONFIRMAR', paises: PAISES });
  assert.deepEqual(e.mensaje.traduccion, TR);
  e = transicion(e, { tipo: 'MENSAJE_TRADUCCION' });
  assert.equal(e.mensaje.verTraduccion, true);
  e = transicion(e, { tipo: 'SIGUIENTE' });
  assert.equal(e.mensaje.traduccion, null);
  assert.equal(e.mensaje.verTraduccion, false);
  // Reanudar en la revelación de una ausencia (el 1.º, ya respondido).
  let r = transicion(estadoInicial({ idioma: 'en' }), cargado());
  r = transicion(r, { tipo: 'ABRIR_RETO', reto: 'mensaje' });
  r = transicion(r, { tipo: 'EMPEZAR' });
  r = transicion(r, { tipo: 'MAPA_LISTO', fecha: '2026-12-23', enCurso: { respuestas: [{ tipo: 'ausente' }, null, null, null, null], puntos: [0, null, null, null, null] }, revelar: 0 });
  assert.equal(r.mensaje.fase, 'revelacion');
  assert.deepEqual(r.mensaje.traduccion, TR);
  assert.equal(r.mensaje.verTraduccion, false);
});

test('571 no fugas: en responder, ni el estado ni sus textos contienen traducciones ni la frase fija', () => {
  const claros = ['Frase inglesa de prueba qzx.', 'Frase española de prueba qzx.'];
  let e = enMensaje();
  for (let i = 0; i < 5; i++) {
    assert.equal(e.mensaje.fase, 'responder');
    assert.equal(e.mensaje.traduccion, null);
    const json = JSON.stringify(e);
    for (const c of claros) assert.equal(json.includes(c), false, `${c} en el estado (mensaje ${i})`);
    assert.equal(json.includes('Wxyzzy'), false);
    e = transicion(e, { tipo: 'MENSAJE_SELLO' });
    e = transicion(e, { tipo: 'MENSAJE_CONFIRMAR', paises: PAISES });
    if (i < 4) e = transicion(transicion(e, { tipo: 'SIGUIENTE' }), { tipo: 'MENSAJE_PINTADO', indice: i + 1 });
  }
  const fin = transicion(e, { tipo: 'SIGUIENTE' });
  assert.equal(fin.pantalla, 'resultado');
  assert.equal(fin.mensaje.traduccion, null);
  assert.equal(fin.mensaje.verTraduccion, false);
});

test('572 textoTraduccion y creditoTraduccion', () => {
  const tres = {
    v: 1,
    en: [['Uno.', 1, 'aa', 0, null], ['Dos.', 2, 'bb', 1, null], ['Tres.', 3, 'aa', 0, ['spa', 77]]],
    es: null
  };
  assert.equal(textoTraduccion(tres, 'en'), 'Uno. Dos. Tres.');
  assert.equal(textoTraduccion(tres, 'es'), null);
  assert.equal(textoTraduccion(null, 'en'), null);
  assert.equal(textoTraduccion(TR_NULA, 'en'), null);
  assert.equal(creditoTraduccion(tres, 'es'), null);
  assert.equal(creditoTraduccion(null, 'en'), null);
  assert.deepEqual(creditoTraduccion(tres, 'en'), { frases: [{ id: 1, autor: 'aa' }, { id: 2, autor: 'bb' }, { id: 3, autor: 'aa' }], licencia: 'CC BY 2.0 FR / CC0 1.0', indirecta: true });
  assert.deepEqual(creditoTraduccion(TR, 'en'), { frases: [{ id: 5001, autor: 'autor_en' }], licencia: 'CC BY 2.0 FR', indirecta: false });
  assert.deepEqual(creditoTraduccion(TR, 'es'), { frases: [{ id: 5002, autor: 'autor_es' }], licencia: 'CC0 1.0', indirecta: true });
});

test('573 ajustarLetra', () => {
  const llamadas = [];
  const hasta = (limite, ilMin = 1.5) => (t, il) => {
    llamadas.push([t, il]);
    return t <= limite && il <= ilMin + 1e-9;
  };
  const caso = (cabe, opciones) => {
    llamadas.length = 0;
    const r = ajustarLetra(cabe, opciones);
    assert.ok(llamadas.length <= 16, `${llamadas.length} llamadas`);
    return r;
  };
  assert.deepEqual(caso(() => true, { max: 25, min: 18 }), { tamano: 25, interlineado: 1.5, cabe: true });
  assert.deepEqual(caso(hasta(17.5), { max: 20, min: 14 }), { tamano: 17.5, interlineado: 1.5, cabe: true });
  assert.deepEqual(caso(hasta(17.4), { max: 20, min: 14 }), { tamano: 17, interlineado: 1.5, cabe: true });
  // Solo cabe con interlineado 1,35 en el mínimo.
  assert.deepEqual(caso((t, il) => t <= 14 && il <= 1.35 + 1e-9, { max: 20, min: 14 }), { tamano: 14, interlineado: 1.35, cabe: true });
  // Solo cabe a 12 con 1,3.
  assert.deepEqual(caso((t, il) => t <= 12 && il <= 1.3 + 1e-9, { max: 20, min: 14 }), { tamano: 12, interlineado: 1.3, cabe: true });
  assert.deepEqual(caso(() => false, { max: 20, min: 14 }), { tamano: LETRA_SUELO_PX, interlineado: 1.3, cabe: false });
  // max < min se trata como max = min.
  assert.deepEqual(caso(() => true, { max: 10, min: 14 }), { tamano: 14, interlineado: 1.5, cabe: true });
  assert.deepEqual(caso(hasta(13), { max: 10, min: 14 }), { tamano: 13, interlineado: 1.3, cabe: true });
  assert.deepEqual([...INTERLINEADOS], [1.5, 1.4, 1.35, 1.3]);
});

test('601 estadoTraduccion: la tabla de 18d.5.1 en en y es', () => {
  const eng = real({ i: 'eng' });
  const spa = real({ i: 'spa' });
  const v1 = { ...real(), v: 1 };
  assert.deepEqual(LENGUA_DESTINO, { en: 'eng', es: 'spa' });
  for (const idioma of ['en', 'es']) {
    assert.equal(estadoTraduccion(null, TR, idioma), 'nada');
    assert.equal(estadoTraduccion(INVENTADO, TR_NULA, idioma), 'inventado');
    assert.equal(estadoTraduccion(INVENTADO, null, idioma), 'inventado', 'inventado con traduccion null');
    assert.equal(estadoTraduccion(v1, TR, idioma), 'nada');
    assert.equal(estadoTraduccion(real(), null, idioma), 'nada');
    assert.equal(estadoTraduccion(real(), TR, idioma), 'boton');
    assert.equal(estadoTraduccion(real(), TR_NULA, idioma), 'sin');
  }
  assert.equal(estadoTraduccion(real(), TR_PARCIAL, 'en'), 'boton');
  assert.equal(estadoTraduccion(real(), TR_PARCIAL, 'es'), 'sin');
  assert.equal(estadoTraduccion(eng, { v: 1, en: null, es: TR.es }, 'en'), 'propia');
  assert.equal(estadoTraduccion(eng, { v: 1, en: null, es: TR.es }, 'es'), 'boton');
  assert.equal(estadoTraduccion(spa, { v: 1, en: TR.en, es: null }, 'es'), 'propia');
  assert.equal(estadoTraduccion(spa, { v: 1, en: TR.en, es: null }, 'en'), 'boton');
});

test('602 agruparCredito', () => {
  assert.deepEqual(agruparCredito([{ id: 1, autor: 'A' }, { id: 2, autor: 'A' }, { id: 3, autor: 'A' }]), [{ autor: 'A', frases: [{ id: 1, posicion: 1 }, { id: 2, posicion: 2 }, { id: 3, posicion: 3 }] }]);
  assert.deepEqual(agruparCredito([{ id: 1, autor: 'A' }, { id: 2, autor: 'B' }, { id: 3, autor: 'A' }]), [
    { autor: 'A', frases: [{ id: 1, posicion: 1 }, { id: 3, posicion: 3 }] },
    { autor: 'B', frases: [{ id: 2, posicion: 2 }] }
  ]);
  assert.deepEqual(agruparCredito([{ id: 9, autor: 'Z' }]), [{ autor: 'Z', frases: [{ id: 9, posicion: 1 }] }]);
  assert.deepEqual(agruparCredito([]), []);
});
