// Traducciones de Tatoeba en el banco de Mensaje interceptado (spec 18c.1 y 18c.2, criterios 557 a 560). Sin red.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { leerFrases, leerRevisiones, fragmentosDeFrases, MIN_FRASES } from '../herramientas/mensajes-tatoeba.mjs';
import {
  esCompleta,
  esParcial,
  traducirGrupoPorLengua,
  rangoTraduccion,
  traducirFrases,
  PIVOTES,
  DESTINOS,
  destinoValido,
  mapaDestino,
  traducirGrupo,
  tieneCadena,
  TRADUCCION_MAX_GRAFEMAS,
  TRADUCCION_MAX_BYTES
} from '../herramientas/mensajes-traduccion.mjs';
import { construirBancoTatoeba, resumenBanco, MOTIVOS } from '../herramientas/mensajes-banco.mjs';
import { fuenteTraducciones } from '../herramientas/mensajes.mjs';
import { informeTraducciones, lineasInforme } from '../herramientas/mensajes-informe.mjs';
import { contarGrafemas } from '../js/mensaje.js';

const traducir = (u, L, f) => traducirFrases(u, L, f).filter(esCompleta);
const dest = (id, extra = {}) => ({ id, texto: `Frase ${id}.`, autor: 'ana', cc0: false, nativo: false, base: null, ...extra });
const mapa = (...fs) => new Map(fs.map((f) => [f.id, f]));

// Fuente en memoria. enlaces: {X: Map origen -> [ids]} de la lengua L; saltos: {'X-T': Map x -> [t]}.
function fuente({ eng = [], spa = [], enlaces = {}, intermedias = {}, saltos = {} }) {
  const destinos = { eng: mapa(...eng), spa: mapa(...spa) };
  return {
    destino: (T) => destinos[T],
    intermedia: (X, id) => (intermedias[X] ?? []).includes(id),
    saltos: (X, T, id) => saltos[`${X}-${T}`]?.get(id) ?? [],
    enlaces: (L, X) => new Map(Object.entries(enlaces[X] ?? {}).map(([k, v]) => [Number(k), v]))
  };
}
const util = (id, extra = {}) => ({ id, texto: `Origen ${id}.`, autor: 'ana', cc0: false, nivel: 1, alfabeto: 'Latn', base: null, ...extra });
const mejor = (f, clave) => f.cand[clave]?.[0];

test('557. elección: directas antes que cadenas; nativo, relación, original y menor id', () => {
  const f = fuente({
    eng: [dest(10), dest(11, { nativo: true }), dest(20), dest(21), dest(30, { base: 3 }), dest(31), dest(40, { base: 0 }), dest(41)],
    spa: [dest(100, { cc0: true }), dest(101)],
    enlaces: { eng: { 1: [10, 11], 2: [21, 20], 3: [31, 30], 4: [41, 40] }, spa: { 1: [100], 2: [101], 3: [101], 4: [101] } }
  });
  const s = [util(1), util(2), util(3), util(4)];
  const t = traducir(s, 'lit', f);
  assert.equal(t.length, 4);
  assert.equal(mejor(s[0], 'en').t.id, 11, 'autor nativo antes que no nativo');
  assert.equal(mejor(s[1], 'en').t.id, 20, 'empate de todo: menor id');
  assert.equal(mejor(s[2], 'en').t.id, 30, 'relación de origen (t.base === s.id)');
  assert.equal(mejor(s[3], 'en').t.id, 40, 'original antes que traducida');
  assert.equal(mejor(s[0], 'es').t.cc0, true);
  assert.equal(mejor(s[1], 'es').t.cc0, false);
  assert.ok(!s.some(tieneCadena));
  // relación en el otro sentido: s.base === t.id
  const g = fuente({ eng: [dest(50), dest(51)], spa: [dest(100)], enlaces: { eng: { 5: [50, 51] }, spa: { 5: [100] } } });
  const u = [util(5, { base: 51 })];
  traducir(u, 'lit', g);
  assert.equal(mejor(u[0], 'en').t.id, 51);
});

test('557. cadenas: solo sin directa, con via [X, id], máximo 2 saltos y pivote anterior primero', () => {
  const f = fuente({
    eng: [dest(10), dest(11)],
    spa: [dest(100), dest(101), dest(102)],
    enlaces: { eng: { 1: [10], 2: [10], 3: [11], 4: [11] }, fra: { 2: [900], 3: [901] }, deu: { 2: [910], 3: [911] }, rus: { 4: [920] } },
    intermedias: { eng: [10], fra: [900, 901], deu: [910, 911], rus: [920] },
    saltos: {
      'eng-spa': new Map([[10, [101]]]),
      'fra-spa': new Map([[900, [102]]]),
      'deu-spa': new Map([[910, [100]]])
    }
  });
  const s = [util(1), util(2), util(3), util(4)];
  const t = traducir(s, 'lit', f);
  assert.deepEqual(t.map((x) => x.id), [1, 2], 'sin cadena de 2 saltos (3 y 4: 3 saltos o sin enlace) no son traducibles');
  assert.deepEqual(mejor(s[0], 'es').via, ['eng', 10]);
  assert.equal(mejor(s[0], 'es').t.id, 101);
  assert.deepEqual(mejor(s[1], 'es').via, ['eng', 10], 'eng va antes que fra y deu en PIVOTES');
  assert.ok(tieneCadena(s[0]));
  assert.equal(mejor(s[0], 'en').via, null, 'la inglesa es directa');
  // La directa gana aunque haya cadenas.
  const g = fuente({ eng: [dest(10)], spa: [dest(100), dest(101)], enlaces: { eng: { 1: [10] }, spa: { 1: [100] } }, intermedias: { eng: [10] }, saltos: { 'eng-spa': new Map([[10, [101]]]) } });
  const u = [util(1)];
  traducir(u, 'lit', g);
  assert.equal(mejor(u[0], 'es').t.id, 100);
  assert.equal(mejor(u[0], 'es').via, null);
  assert.equal(mejor(u[0], 'es').saltos, 1);
});

test('557. cadenas: el pivote no puede ser L ni la lengua de destino y la intermedia debe ser válida', () => {
  // L = fra: no pasa por fra; con destino spa no pasa por spa.
  const f = fuente({
    eng: [dest(10)],
    spa: [dest(100)],
    enlaces: { eng: { 1: [10] }, spa: { 1: [101] }, fra: { 1: [900] } },
    intermedias: { eng: [10], spa: [101], fra: [900] },
    saltos: { 'spa-eng': new Map([[101, [10]]]), 'fra-spa': new Map([[900, [100]]]) }
  });
  const s = [util(1)];
  assert.equal(traducir(s, 'fra', f).length, 0, 'L = fra: ni hacia fra ni su cadena por fra');
  const g = fuente({ ...{ eng: [dest(10)], spa: [dest(100)] }, enlaces: { eng: { 1: [10] }, spa: { 1: [101] } }, intermedias: { eng: [10] }, saltos: { 'eng-spa': new Map([[10, [100]]]) } });
  const u = [util(1)];
  assert.equal(traducir(u, 'lit', g).length, 1);
  assert.deepEqual(mejor(u[0], 'es').via, ['eng', 10]);
  // Intermedia no válida (revisión dudosa o etiqueta): no sirve.
  const h = fuente({ eng: [dest(10)], spa: [dest(100)], enlaces: { eng: { 1: [10] } }, intermedias: { eng: [] }, saltos: { 'eng-spa': new Map([[10, [100]]]) } });
  assert.equal(traducir([util(1)], 'lit', h).length, 0);
});

test('557. lengua propia: eng no tiene traducción al inglés (null) y spa no la tiene al español', () => {
  const f = fuente({ spa: [dest(100)], enlaces: { spa: { 1: [100] } } });
  const s = [util(1)];
  assert.equal(traducir(s, 'eng', f).length, 1);
  assert.equal(s[0].cand.en, null);
  assert.equal(mejor(s[0], 'es').t.id, 100);
  const g = fuente({ eng: [dest(10)], enlaces: { eng: { 1: [10] } } });
  const u = [util(1)];
  assert.equal(traducir(u, 'spa', g).length, 1);
  assert.equal(u[0].cand.es, null);
  assert.equal(DESTINOS.en, 'eng');
});

test('557. destino válido: sin autor, de más de 300 grafemas, forma mala; no se aplica el filtro de nombres', () => {
  const ok = { id: 1, texto: '  Lithuania is lovely.  ', autor: 'ana', cc0: false, nativo: true, base: 0 };
  assert.equal(destinoValido(ok).texto, 'Lithuania is lovely.');
  assert.equal(destinoValido({ ...ok, autor: null }), null);
  assert.equal(destinoValido({ ...ok, autor: 'a b' }), null);
  assert.equal(destinoValido({ ...ok, texto: `${'Palabra '.repeat(40)}final.` }), null, 'más de 300 grafemas');
  assert.equal(destinoValido({ ...ok, texto: 'sin mayúscula.' }), null);
  assert.equal(destinoValido({ ...ok, texto: 'Sin punto' }), null);
  assert.equal(destinoValido({ ...ok, texto: 'Con [corchetes] raros.' }), null);
  assert.equal(destinoValido({ ...ok, texto: `${'a'.repeat(299)}.`.replace(/^a/, 'A') }).texto.length, 300);
  assert.deepEqual([...mapaDestino([ok, { ...ok, id: 2, autor: null }]).keys()], [1]);
});

test('557. dudosas y etiquetas: una española con @check o revisión -1 se descarta y se usa la cadena', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'trad-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const escribir = (n, filas) => {
    const ruta = path.join(dir, n);
    fs.writeFileSync(ruta, filas.map((f) => f.join('\t')).join('\n'));
    return ruta;
  };
  const f = '2020-01-01 00:00:00';
  const rutasSpa = {
    detallado: escribir('d', [100, 101, 102].map((id) => [id, 'spa', `Hola número ${id}.`, 'ana', f, f])),
    etiquetas: escribir('e', [[100, '@check']]),
    cc0: escribir('c', [[102, 'spa', 'Hola número 102.', f]]),
    base: escribir('b', [[102, 0]])
  };
  const dudosas = leerRevisiones(escribir('r', [['x', 101, -1, f, f]]));
  const m = mapaDestino(leerFrases(rutasSpa, 'spa', { dudosas }));
  assert.deepEqual([...m.keys()], [102]);
  assert.equal(m.get(102).cc0, true);
  assert.equal(m.get(102).base, 0);
  const fu = fuente({ eng: [dest(10)], spa: [dest(100)], enlaces: { eng: { 1: [10] }, spa: { 1: [100] } }, intermedias: { eng: [10] }, saltos: { 'eng-spa': new Map([[10, [102]]]) } });
  fu.destino = (T) => (T === 'spa' ? m : mapa(dest(10)));
  const u = [util(1)];
  assert.equal(traducir(u, 'lit', fu).length, 1);
  assert.deepEqual(mejor(u[0], 'es').via, ['eng', 10]);
});

test('557. fuenteTraducciones: lectura real en dos pasadas con archivos de prueba (intermedias válidas y pares ordenados)', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'trad-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const f = '2020-01-01 00:00:00';
  const w = (n, filas) => {
    const ruta = path.join(dir, n);
    fs.writeFileSync(ruta, filas.map((x) => x.join('\t')).join('\n'));
    return ruta;
  };
  const idioma = (iso, filas, extra = {}) => ({ detallado: w(`${iso}-d`, filas.map(([id, texto, autor]) => [id, iso, texto, autor, f, f])), ...extra });
  const rutas = {
    eng: idioma('eng', [[10, 'Hello there.', 'ana'], [11, 'Second one.', 'jon'], [12, 'bad', 'eve']], { etiquetas: w('eng-e', [[11, '@check']]) }),
    spa: idioma('spa', [[100, 'Hola aquí.', 'ana'], [101, 'Otra más.', 'jon']]),
    fra: idioma('fra', [[900, 'Bonjour.', 'ana'], [901, 'Salut.', 'jon']], { etiquetas: w('fra-e', [[901, '@delete']]) })
  };
  const enlaces = {
    'lit-eng': [[1, 10], [1, 11], [2, 12], [9, 10]],
    'lit-fra': [[1, 900], [1, 901]],
    'fra-spa': [[900, 100], [901, 101]],
    'fra-eng': [[900, 10]]
  };
  const fu = fuenteTraducciones({
    rutasDe: (iso) => rutas[iso] ?? null,
    enlace: (a, b) => (enlaces[`${a}-${b}`] ? w(`${a}-${b}`, enlaces[`${a}-${b}`]) : null),
    dudosas: new Set()
  });
  assert.deepEqual([...fu.destino('eng').keys()], [10]);
  assert.equal(fu.intermedia('fra', 900), true);
  assert.equal(fu.intermedia('fra', 901), false);
  assert.deepEqual(fu.saltos('fra', 'spa', 900), [100]);
  assert.deepEqual(fu.saltos('fra', 'spa', 901), [], 'intermedia con etiqueta: no hay salto');
  assert.deepEqual([...fu.enlaces('lit', 'eng', new Set([1, 2])).entries()], [[1, [10, 11]], [2, [12]]]);
  assert.equal(fu.enlaces('lit', 'xyz', new Set([1])).size, 0);
  const s = [util(1)];
  assert.equal(traducir(s, 'lit', fu).length, 1);
  assert.equal(mejor(s[0], 'en').t.id, 10);
  assert.deepEqual(mejor(s[0], 'es').via, ['fra', 900]);
});

// ---------- Fragmentos (18d.3.3) ----------

const unos = (n, tam, extra = {}) => Array.from({ length: n }, (_, k) => ({ id: k + 1, texto: `${'x'.repeat(tam - 1 - String(k + 1).length)}${k + 1}.`, autor: 'ana', cc0: false, nivel: 1, alfabeto: 'Latn', base: null, ...extra }));
// Fuente con candidata directa en inglés (1000 + id) y española (2000 + id) para los ids de `conEs`/`conEn`.
const fuenteDe = (n, { conEn = null, conEs = null, esUnica = null } = {}) => {
  const ids = Array.from({ length: n }, (_, k) => k + 1);
  const en = ids.filter((k) => !conEn || conEn.includes(k));
  const es = ids.filter((k) => !conEs || conEs.includes(k));
  return fuente({
    eng: en.map((k) => dest(1000 + k)),
    spa: es.map((k) => dest(esUnica ? 2000 : 2000 + k)),
    enlaces: { eng: Object.fromEntries(en.map((k) => [k, [1000 + k]])), spa: Object.fromEntries(es.map((k) => [k, [esUnica ? 2000 : 2000 + k]])) }
  });
};
const fragmentar = (utiles, opciones = {}) => {
  const largos = new Set();
  const largo = (k) => largos.add(k);
  const fichas = new Set();
  const r = fragmentosDeFrases(utiles, opciones.max ?? 150, {
    traducir: (g) => traducirGrupo(g, { largo }),
    traducirPorLengua: (g) => traducirGrupoPorLengua(g, { largo }),
    cabeFicha: opciones.cabeFicha ?? (() => true),
    contar: (t, id) => t === 'ficha' && fichas.add(id)
  });
  return Object.assign(r, { largos, fichas });
};

test('586. traducirFrases devuelve todas las útiles con cand null, [] o lista; esCompleta y esParcial', () => {
  const u = unos(3, 40);
  const r = traducirFrases(u, 'lit', fuenteDe(3, { conEs: [1, 2], conEn: [1, 3] }));
  assert.equal(r.length, 3);
  assert.deepEqual(r.map(esCompleta), [true, false, false]);
  assert.deepEqual(r.map(esParcial), [false, true, true]);
  assert.deepEqual(r[1].cand.en, []);
  assert.ok(r[0].cand.en.length === 1 && r[0].cand.es.length === 1);
  const e = unos(2, 40);
  traducirFrases(e, 'eng', fuente({ spa: [dest(2001)], enlaces: { spa: { 1: [2001] } } }));
  assert.equal(e[0].cand.en, null);
  assert.equal(esCompleta(e[0]), true);
  assert.equal(esCompleta(e[1]), false, 'eng con es vacía no es completa');
  assert.deepEqual(e[1].cand.es, []);
});

test('587. fragmentos: vectores de 18d.3.3', () => {
  // 5 frases completas de 14 grafemas -> un fragmento de 5 frases (fase de rescate), 74 grafemas.
  let u = unos(5, 14);
  traducirFrases(u, 'lit', fuenteDe(5));
  let r = fragmentar(u);
  assert.equal(r.length, 1);
  assert.equal(r[0].frases.length, 5);
  assert.equal(r[0].grafemas, 74);
  assert.equal(r[0].fase, 2);
  assert.ok(r[0].traducciones.en.length === 5 && r[0].traducciones.es.length === 5);
  // Las mismas sin candidatas: ninguna (con 3 frases no llegan a 100).
  u = unos(5, 14);
  traducirFrases(u, 'lit', fuente({}));
  assert.equal(fragmentar(u).length, 0);
  // Una completa de 70 sola: suelta de rescate. No completa de 70: no sale.
  u = unos(1, 70);
  traducirFrases(u, 'lit', fuenteDe(1));
  r = fragmentar(u);
  assert.deepEqual([r.length, r[0].fase, r[0].frases.length], [1, 2, 1]);
  u = unos(1, 70);
  traducirFrases(u, 'lit', fuenteDe(1, { conEs: [] }));
  assert.equal(fragmentar(u).length, 0);
  // 3 frases sin traducción de 40: fase de resto, 122 grafemas, rango 4.
  u = unos(3, 40);
  traducirFrases(u, 'lit', fuente({}));
  r = fragmentar(u);
  assert.deepEqual([r.length, r[0].fase, r[0].grafemas], [1, 3, 122]);
  assert.deepEqual(r[0].traducciones, { en: null, es: null });
  assert.equal(rangoTraduccion(r[0].traducciones, 'lit'), 4);
  // 2 frases de 60 con candidata en en y ninguna en es: resto, {en: lista, es: null}, rango 3.
  u = unos(2, 60);
  traducirFrases(u, 'lit', fuenteDe(2, { conEs: [] }));
  r = fragmentar(u);
  assert.deepEqual([r.length, r[0].fase, r[0].traducciones.en.length, r[0].traducciones.es], [1, 3, 2, null]);
  assert.equal(rangoTraduccion(r[0].traducciones, 'lit'), 3);
  // Dos completas de 55 con la misma única candidata española: no salen juntas en la fase 1 ni solas; en la 3 salen con es null.
  u = unos(2, 55);
  traducirFrases(u, 'lit', fuenteDe(2, { esUnica: true }));
  r = fragmentar(u);
  assert.deepEqual([r.length, r[0].fase, r[0].grafemas, r[0].traducciones.es], [1, 3, 111, null]);
  assert.equal(r[0].traducciones.en.length, 2);
  assert.equal(rangoTraduccion(r[0].traducciones, 'lit'), 3);
  // max = 3 con 6 traducibles y 6 sin traducción: los 3 son de la fase 1.
  u = [...unos(6, 120), ...unos(6, 120).map((f) => ({ ...f, id: f.id + 100, texto: f.texto.replace('x', 'y') }))];
  traducirFrases(u, 'lit', fuenteDe(106, { conEn: [1, 2, 3, 4, 5, 6], conEs: [1, 2, 3, 4, 5, 6] }));
  r = fragmentar(u, { max: 3 });
  assert.deepEqual([r.length, ...new Set(r.map((f) => f.fase))], [3, 1]);
  assert.ok(r.every((f) => f.frases.every((x) => x.id <= 6)));
});

test('587. fragmentos: límites de grafemas, frases y repetición; fragmentos largos y ficha', () => {
  const u = [...unos(30, 40), ...unos(30, 40).map((f) => ({ ...f, id: f.id + 100, autor: 'jon', texto: f.texto.replace('x', 'z') }))];
  traducirFrases(u, 'lit', fuenteDe(130, { conEn: Array.from({ length: 20 }, (_, k) => k + 1), conEs: Array.from({ length: 20 }, (_, k) => k + 1) }));
  const r = fragmentar(u);
  const ids = r.flatMap((f) => f.frases.map((x) => x.id));
  assert.equal(new Set(ids).size, ids.length, 'ninguna frase en dos fragmentos');
  for (const f of r) {
    assert.ok(f.grafemas <= 250 && f.frases.length <= (f.fase <= 2 ? 5 : 3));
    if (f.fase >= 3) assert.ok(f.grafemas >= 100);
    if (f.fase <= 2) assert.ok(f.traducciones.en && f.traducciones.es, 'los de la fase 1 llevan todas las lenguas aplicables');
    assert.equal(f.frases.map((x) => x.texto).join(' '), f.texto);
  }
  // Ficha que no cabe: no sale y se cuenta.
  const v = unos(5, 30);
  traducirFrases(v, 'lit', fuenteDe(5));
  const sin = fragmentar(v, { cabeFicha: (g) => g.length < 2 });
  assert.equal(sin.length, 0);
  assert.ok(sin.fichas.size >= 1);
  // Fragmento largo: la traducción de una frase de 380 grafemas no cabe con ninguna otra.
  const w = unos(7, 83);
  traducirFrases(w, 'lit', fuente({ eng: Array.from({ length: 7 }, (_, k) => dest(1001 + k, { texto: k === 0 ? `W${'o'.repeat(392)} 1.` : `English ${k}.` })), spa: Array.from({ length: 7 }, (_, k) => dest(2001 + k)), enlaces: { eng: Object.fromEntries(Array.from({ length: 7 }, (_, k) => [k + 1, [1001 + k]])), spa: Object.fromEntries(Array.from({ length: 7 }, (_, k) => [k + 1, [2001 + k]])) } }));
  const rl = fragmentar(w);
  assert.ok(rl.largos.size >= 1);
  for (const f of rl) assert.ok(f.traducciones.en === null || f.traducciones.en.map((e) => e[0]).join(' ').length <= TRADUCCION_MAX_GRAFEMAS);
  // Unida > 1.534 bytes: se anula la lengua de más bytes (nunca devuelve null entero).
  const pesada = unos(3, 30);
  traducirFrases(pesada, 'lit', fuente({ eng: pesada.map((f) => dest(1000 + f.id, { texto: `${'𝔄'.repeat(130)}${f.id}.` })), spa: pesada.map((f) => dest(2000 + f.id)), enlaces: { eng: { 1: [1001], 2: [1002], 3: [1003] }, spa: { 1: [2001], 2: [2002], 3: [2003] } } }));
  assert.equal(traducirGrupo(pesada), null);
  const por = traducirGrupoPorLengua(pesada);
  assert.deepEqual([por.en, por.es.length], [null, 3]);
});

test('589. rangoTraduccion: vectores de 18d.2.1', () => {
  const d = (x) => [[x, 1, 'a', 0, null]];
  const c = [['x', 1, 'a', 0, null], ['y', 2, 'a', 0, ['eng', 9]]];
  assert.equal(rangoTraduccion({ en: d('a'), es: d('b') }, 'lit'), 0);
  assert.equal(rangoTraduccion({ en: d('a'), es: c }, 'lit'), 1);
  assert.equal(rangoTraduccion({ en: [['x', 1, 'a', 0, ['spa', 3]]], es: c }, 'lit'), 2);
  assert.equal(rangoTraduccion({ en: null, es: d('b') }, 'lit'), 3);
  assert.equal(rangoTraduccion({ en: d('a'), es: null }, 'lit'), 3);
  assert.equal(rangoTraduccion({ en: null, es: null }, 'lit'), 4);
  assert.equal(rangoTraduccion({ en: null, es: d('b') }, 'eng'), 0);
  assert.equal(rangoTraduccion({ en: null, es: c }, 'eng'), 2);
  assert.equal(rangoTraduccion({ en: null, es: null }, 'eng'), 4);
  assert.equal(rangoTraduccion({ en: d('a'), es: null }, 'spa'), 0);
});

// ---------- Elegibilidad (18d.1.1) ----------

const TERRITORIOS = new Map([['LT', { poblacion: 3e6, lenguas: new Map([['lt', 85]]), oficiales: new Set(['lt']) }]]);
const construir = (fuenteTrad, codigos, frases) =>
  construirBancoTatoeba({
    codigos,
    leerFrases: (iso) => frases(iso),
    traduccion: fuenteTrad,
    territorios: TERRITORIOS,
    alias: new Map([['lit', { destino: 'lt', motivo: 'overlong' }]]),
    glottolog: new Map(codigos.map((i) => [i, { nombre: `Lang ${i}`, lat: 55, lon: 24, familia: null }])),
    paisesMapa: new Set(['LT']),
    nombres: { en: new Map([['lt', 'Lithuanian']]), es: new Map([['lt', 'lituano']]) },
    fuentes: { cubre: () => true },
    fecha: '2026-12-19'
  });
const lit = (n) => frasesLitBanco(n);
const frasesLitBanco = (n) => Array.from({ length: n }, (_, k) => ({ id: k + 1, texto: `Šis sakinys numeris ${k + 1} yra trumpesnis už šimtą ženklų ir nieko daugiau nereiškia.`, autor: 'ana', cc0: false, original: true, nativo: false }));

test('588. elegibilidad: sin traducción alguna, 25 utilizables y fragmentos es elegible; con 19, motivo frases', () => {
  assert.equal(MOTIVOS.sin_traduccion, undefined);
  const sinNada = fuente({});
  const b = construir(sinNada, ['lit'], () => lit(25));
  assert.equal(b.idiomas.lit.elegible, true, JSON.stringify(b.idiomas.lit.motivos));
  assert.ok(b.idiomas.lit.fragmentos.length >= 3);
  assert.ok(b.idiomas.lit.fragmentos.every((f) => f.rango === 4 && f.traducciones.en === null && f.traducciones.es === null));
  assert.equal(b.idiomas.lit.frases_traducibles, 0);
  assert.equal(b.idiomas.lit.corpus[0].parrafos.length, 25, 'el corpus no cambia por la traducción');
  assert.deepEqual(b.idiomas.lit.fragmentos_por_rango, [0, 0, 0, b.idiomas.lit.fragmentos.length ? 0 : 0, b.idiomas.lit.fragmentos.length]);
  assert.deepEqual(construir(sinNada, ['lit'], () => lit(19)).idiomas.lit.motivos, [MOTIVOS.frases]);
  // Con traducción en todo: elegible, y los fragmentos llevan traducciones completas.
  const todo = fuenteDe(25);
  const c = construir(todo, ['lit'], () => lit(25));
  assert.equal(c.idiomas.lit.frases_traducibles, 25);
  assert.equal(c.idiomas.lit.frases_cadena, 0);
  assert.ok(c.idiomas.lit.fragmentos.every((f) => f.rango === 0 && f.traducciones.en.length === f.frases.length));
  assert.deepEqual(c.traducciones, { pivotes: [...PIVOTES], max_saltos: 2, max_grafemas: 400, min_traducible: 60, frases_traducible: 5 });
  assert.ok(['frases_parciales', 'fragmentos_largos', 'fragmentos_ficha', 'fragmentos_por_rango'].every((k) => k in c.idiomas.lit));
});

test('588. resumen: solo recuentos, sin textos ni nombres de idioma', () => {
  const banco = construir(fuenteDe(26), ['lit'], () => lit(26));
  const salida = resumenBanco(banco).join('\n');
  assert.match(salida, /Frases utilizables 26: completas 26 \(directas en todas las lenguas aplicables 26, con alguna cadena 0\), con traducción en una sola lengua 0, sin ninguna 0/);
  assert.match(salida, /Margen de la ventana de 45: 1 grupos elegibles; frente a 180: -179; frente a 225 \(peor caso\): -224/);
  assert.ok(!/falta de traducción/.test(salida));
  assert.ok(!salida.includes('lit') && !salida.includes('Lithuanian') && !salida.includes('English') && !salida.includes('Šis'));
});

// ---------- Informe (18d.1.2) ----------

test('592. informe: campos de 18d.1.2 con valores exactos en un banco de prueba, sin parada ni textos', () => {
  const frag = (id, alfabeto, rango, grafemas, en, es, fase = 3, n = 1) => ({
    id,
    alfabeto,
    rango,
    grafemas,
    fase,
    texto: 'x'.repeat(grafemas),
    u: 'tatoeba',
    art: 1,
    frases: Array.from({ length: n }, (_, k) => ({ id: Number(id) * 10 + k, autor: 'a', cc0: false, texto: 'x' })),
    traducciones: { en, es }
  });
  const T = [['x', 1, 'a', 0, null]];
  const lista = (alfabeto) => [
    frag('1', alfabeto, 0, 80, T, T, 2),
    frag('2', alfabeto, 3, 120, T, null),
    frag('3', alfabeto, 4, 150, null, null),
    frag('4', alfabeto, 0, 200, T, T, 1, 4)
  ];
  const idioma = (grupo, alfabeto, dificultad, extra = {}) => ({
    grupo,
    alfabeto,
    dificultad,
    elegible: true,
    motivos: [],
    paises: ['LT'],
    circulos: [],
    nombre: { en: 'A', es: 'B' },
    familia: null,
    frases: 100,
    frases_traducibles: 50,
    frases_cadena: 10,
    frases_parciales: 20,
    fragmentos_largos: 1,
    fragmentos_ficha: 2,
    fragmentos: lista(alfabeto),
    corpus: [{ alfabeto, parrafos: ['x'] }],
    ...extra
  });
  const N = 70;
  const banco = { version: 1, fuente_textos: 'tatoeba', traducciones: {}, idiomas: Object.fromEntries(Array.from({ length: N }, (_, k) => [`${String.fromCharCode(97 + (k % 26))}${String.fromCharCode(97 + Math.floor(k / 26))}x`, idioma(`g${k}`, ['Latn', 'Cyrl', 'Arab'][k % 3], ['facil', 'media', 'media', 'dificil'][k % 4])])), usos: [] };
  const i = informeTraducciones(banco, { semillas: 2, dias: 50 });
  assert.equal('parada' in i, false);
  assert.deepEqual([i.idiomas.leidos, i.idiomas.elegibles, i.grupos.total], [N, N, N]);
  assert.deepEqual(i.frases, { utilizables: 100 * N, completas: 50 * N, directas: 40 * N, cadena: 10 * N, parciales: 20 * N, sin: 30 * N });
  assert.deepEqual(i.fragmentos.porRango, [2 * N, 0, 0, N, N]);
  assert.deepEqual(i.fragmentos.porFase, [N, N, 2 * N, 0]);
  assert.equal(i.fragmentos.de4o5, N);
  assert.deepEqual([i.fragmentos.largos, i.fragmentos.ficha, i.fragmentos.idiomasSinTraducido], [N, 2 * N, 0]);
  assert.equal(i.margen.contra180, N - 180);
  assert.equal(i.simulacion.length, 2);
  const s = i.simulacion[0];
  assert.equal(Math.round(s.pctAmbas + s.pctSoloEn + s.pctSoloEs + s.pctNinguna), 100);
  assert.ok(s.pctAmbas > 0 && s.pctCortos > 0 && s.medianaGrafemas >= 80);
  assert.equal(Math.round(s.pctRango.reduce((a, b) => a + b, 0)), 100);
  assert.ok(i.inventados.pctCortos >= 0 && i.inventados.medianaGrafemas > 0);
  assert.ok(i.avisos.length >= 1, 'margen negativo: aviso, no parada');
  const texto = lineasInforme(i).join('\n');
  assert.ok(!/aaa|bbb|ccc|PARADA|Lang/.test(texto));
});

// ---------- Elección del fragmento (18d.2.2) ----------

test('590. elección: la rotación manda, después el rango, el nivel y el azar', async () => {
  const { elegirReal } = await import('../herramientas/mensajes-seleccion.mjs');
  const { azarDe } = await import('../herramientas/mensajes-azar.mjs');
  const fr = (id, rango, art = 1) => ({ id, u: 'tatoeba', art, rango, alfabeto: 'Latn' });
  const banco = (fragmentos) => ({ idiomas: { lit: { elegible: true, dificultad: 'facil', grupo: 'g', fragmentos } } });
  const elegir = (fragmentos, usos = [], semilla = 's') => elegirReal(banco(fragmentos), 'facil', { usos, n: 100, ocupados: new Set(), azar: azarDe(semilla) }).fragmento.id;
  assert.equal(elegir([fr('a', 4), fr('b', 1), fr('c', 3)]), 'b');
  // Con el de rango 1 usado una vez y los otros sin usar: el de rango 3 (la rotación manda).
  assert.equal(elegir([fr('a', 4), fr('b', 1), fr('c', 3)], [{ n: 1, t: 0, grupo: 'x', fragmento: 'b' }]), 'c');
  // A igual rango, el de mejor nivel.
  assert.equal(elegir([fr('a', 1, 3), fr('b', 1, 1), fr('c', 1, 2)]), 'b');
  // A igual rango y nivel, el azar determinista.
  const f = [fr('a', 1), fr('b', 1), fr('c', 1)];
  assert.equal(elegir(f, [], 'x'), elegir(f, [], 'x'));
  assert.ok(new Set(['p', 'q', 'r', 's', 't', 'u', 'v', 'w'].map((x) => elegir(f, [], x))).size > 1);
});

test('591. inventados: la longitud objetivo sale de los fragmentos de rango <= 3 si hay 20 o más en el alfabeto', async () => {
  const { crearGenerador } = await import('../herramientas/mensajes-inventar.mjs');
  const mk = (rangos) => ({
    version: 1,
    fuente_textos: 'tatoeba',
    idiomas: {
      lit: {
        elegible: true,
        grupo: 'g',
        dificultad: 'facil',
        nombre: { en: 'A', es: 'B' },
        familia: null,
        corpus: [{ alfabeto: 'Latn', parrafos: ['Este es un texto de prueba muy sencillo.'] }],
        fragmentos: rangos.map((r, k) => ({ id: String(k), alfabeto: 'Latn', rango: r, grafemas: r === 4 ? 240 : 70 }))
      }
    }
  });
  const { longitudesInventados } = await import('../herramientas/mensajes-informe.mjs');
  const rep = (r, n) => Array(n).fill(r);
  assert.equal(Math.round(longitudesInventados(mk([...rep(0, 25), ...rep(4, 5)])).pctCortos), 100, '25 de rango <= 3: solo esos');
  assert.equal(Math.round(longitudesInventados(mk([...rep(0, 5), ...rep(4, 20)])).pctCortos), 20, 'menos de 20: todos');
  assert.deepEqual(crearGenerador(mk([0, 4])).alfabetos(), ['Latn']);
});
