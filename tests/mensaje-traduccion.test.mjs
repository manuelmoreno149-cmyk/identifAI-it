// Traducciones de Tatoeba en el banco de Mensaje interceptado (spec 18c.1 y 18c.2, criterios 557 a 560). Sin red.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { leerFrases, leerRevisiones, frasesUtiles, fragmentosDeFrases, corpusDeFrases, MIN_FRASES } from '../herramientas/mensajes-tatoeba.mjs';
import {
  PIVOTES,
  DESTINOS,
  destinoValido,
  mapaDestino,
  traducirFrases,
  traducirGrupo,
  tieneCadena,
  TRADUCCION_MAX_GRAFEMAS,
  TRADUCCION_MAX_BYTES
} from '../herramientas/mensajes-traduccion.mjs';
import { construirBancoTatoeba, resumenBanco, MOTIVOS } from '../herramientas/mensajes-banco.mjs';
import { fuenteTraducciones } from '../herramientas/mensajes.mjs';
import { informeTraducciones, lineasInforme } from '../herramientas/mensajes-informe.mjs';
import { contarGrafemas } from '../js/mensaje.js';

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
  const t = traducirFrases(s, 'lit', f);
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
  traducirFrases(u, 'lit', g);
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
  const t = traducirFrases(s, 'lit', f);
  assert.deepEqual(t.map((x) => x.id), [1, 2], 'sin cadena de 2 saltos (3 y 4: 3 saltos o sin enlace) no son traducibles');
  assert.deepEqual(mejor(s[0], 'es').via, ['eng', 10]);
  assert.equal(mejor(s[0], 'es').t.id, 101);
  assert.deepEqual(mejor(s[1], 'es').via, ['eng', 10], 'eng va antes que fra y deu en PIVOTES');
  assert.ok(tieneCadena(s[0]));
  assert.equal(mejor(s[0], 'en').via, null, 'la inglesa es directa');
  // La directa gana aunque haya cadenas.
  const g = fuente({ eng: [dest(10)], spa: [dest(100), dest(101)], enlaces: { eng: { 1: [10] }, spa: { 1: [100] } }, intermedias: { eng: [10] }, saltos: { 'eng-spa': new Map([[10, [101]]]) } });
  const u = [util(1)];
  traducirFrases(u, 'lit', g);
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
  assert.equal(traducirFrases(s, 'fra', f).length, 0, 'L = fra: ni hacia fra ni su cadena por fra');
  const g = fuente({ ...{ eng: [dest(10)], spa: [dest(100)] }, enlaces: { eng: { 1: [10] }, spa: { 1: [101] } }, intermedias: { eng: [10] }, saltos: { 'eng-spa': new Map([[10, [100]]]) } });
  const u = [util(1)];
  assert.equal(traducirFrases(u, 'lit', g).length, 1);
  assert.deepEqual(mejor(u[0], 'es').via, ['eng', 10]);
  // Intermedia no válida (revisión dudosa o etiqueta): no sirve.
  const h = fuente({ eng: [dest(10)], spa: [dest(100)], enlaces: { eng: { 1: [10] } }, intermedias: { eng: [] }, saltos: { 'eng-spa': new Map([[10, [100]]]) } });
  assert.equal(traducirFrases([util(1)], 'lit', h).length, 0);
});

test('557. lengua propia: eng no tiene traducción al inglés (null) y spa no la tiene al español', () => {
  const f = fuente({ spa: [dest(100)], enlaces: { spa: { 1: [100] } } });
  const s = [util(1)];
  assert.equal(traducirFrases(s, 'eng', f).length, 1);
  assert.equal(s[0].cand.en, null);
  assert.equal(mejor(s[0], 'es').t.id, 100);
  const g = fuente({ eng: [dest(10)], enlaces: { eng: { 1: [10] } } });
  const u = [util(1)];
  assert.equal(traducirFrases(u, 'spa', g).length, 1);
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
  assert.equal(traducirFrases(u, 'lit', fu).length, 1);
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
  assert.equal(traducirFrases(s, 'lit', fu).length, 1);
  assert.equal(mejor(s[0], 'en').t.id, 10);
  assert.deepEqual(mejor(s[0], 'es').via, ['fra', 900]);
});

// ---------- Fragmentos ----------

const larga = (k) => `Šis sakinys numeris ${k} yra trumpesnis už šimtą ženklų ir nieko daugiau nereiškia.`;
const frasesLit = (n, extra = {}) => Array.from({ length: n }, (_, k) => ({ id: k + 1, texto: larga(k + 1), autor: 'ana', cc0: false, nivel: 1, alfabeto: 'Latn', base: null, ...extra }));
const fuenteLit = (n, { sinSpa = [], texto = (k) => `English sentence number ${k}.` } = {}) => {
  const ids = Array.from({ length: n }, (_, k) => k + 1);
  return fuente({
    eng: ids.map((k) => dest(1000 + k, { texto: texto(k) })),
    spa: ids.filter((k) => !sinSpa.includes(k)).map((k) => dest(2000 + k, { texto: `Frase española número ${k}.` })),
    enlaces: { eng: Object.fromEntries(ids.map((k) => [k, [1000 + k]])), spa: Object.fromEntries(ids.filter((k) => !sinSpa.includes(k)).map((k) => [k, [2000 + k]])) }
  });
};

test('558. fragmentos: solo frases traducibles, traducciones alineadas y frases[k].texto unidas = texto', () => {
  const utiles = frasesLit(12);
  const traducibles = traducirFrases(utiles, 'lit', fuenteLit(12, { sinSpa: [3, 4] }));
  assert.equal(traducibles.length, 10);
  const fragmentos = fragmentosDeFrases(traducibles, 150, { traducir: (g) => traducirGrupo(g) });
  assert.ok(fragmentos.length >= 3);
  const ids = fragmentos.flatMap((f) => f.frases.map((x) => x.id));
  assert.ok(!ids.includes(3) && !ids.includes(4), 'ninguna frase no traducible entra en un fragmento');
  for (const f of fragmentos) {
    assert.equal(f.frases.map((x) => x.texto).join(' '), f.texto);
    for (const clave of ['en', 'es']) {
      assert.equal(f.traducciones[clave].length, f.frases.length);
      f.traducciones[clave].forEach((e, k) => {
        assert.equal(e.length, 5);
        assert.equal(e[1], (clave === 'en' ? 1000 : 2000) + f.frases[k].id, 'mismo orden que las frases de origen');
        assert.deepEqual([e[3], e[4]], [0, null]);
      });
      assert.ok(contarGrafemas(f.traducciones[clave].map((e) => e[0]).join(' ')) <= TRADUCCION_MAX_GRAFEMAS);
    }
    assert.ok(Buffer.byteLength(JSON.stringify({ v: 1, ...f.traducciones })) <= TRADUCCION_MAX_BYTES);
  }
  // La lengua propia lleva null.
  const e = frasesLit(6);
  const t = traducirFrases(e, 'eng', fuente({ spa: e.map((x) => dest(x.id + 2000)), enlaces: { spa: Object.fromEntries(e.map((x) => [x.id, [x.id + 2000]])) } }));
  const gf = fragmentosDeFrases(t, 150, { traducir: (g) => traducirGrupo(g) });
  assert.ok(gf.length > 0 && gf.every((x) => x.traducciones.en === null && x.traducciones.es.length === x.frases.length));
});

test('558. fragmentos largos: más de 400 grafemas no se produce, cuenta y deja libres las demás frases', () => {
  const utiles = frasesLit(7);
  // La traducción inglesa de la frase 1 mide 380 grafemas: con cualquier otra frase pasa de 400.
  const f = fuenteLit(7, { texto: (k) => (k === 1 ? `W${'o'.repeat(376)} 1.` : `English sentence number ${k}.`) });
  const traducibles = traducirFrases(utiles, 'lit', f);
  assert.equal(traducibles.length, 7);
  const contados = new Set();
  const fragmentos = fragmentosDeFrases(traducibles, 150, { traducir: (g) => traducirGrupo(g, { largo: (k) => contados.add(k) }) });
  assert.ok(contados.size >= 1, 'se cuentan los fragmentos largos');
  for (const k of contados) assert.ok(k.split('+').includes('1') && !fragmentos.some((x) => x.id === k));
  const usadas = fragmentos.flatMap((x) => x.frases.map((y) => y.id));
  assert.ok(!usadas.includes(1));
  assert.deepEqual([...usadas].sort((a, b) => a - b), [2, 3, 4, 5, 6, 7], 'las otras frases quedan libres y entran en otros fragmentos');
  for (const x of fragmentos) assert.ok(contarGrafemas(x.traducciones.en.map((e) => e[0]).join(' ')) <= TRADUCCION_MAX_GRAFEMAS);
  // Límite de bytes: 3 frases de 132 grafemas de 4 bytes pasan de 1.534 bytes sin llegar a 400 grafemas.
  const pesada = frasesLit(3);
  traducirFrases(pesada, 'lit', fuenteLit(3, { texto: (k) => `${'𝔄'.repeat(130)}${k}.` }));
  let cuenta = 0;
  assert.equal(traducirGrupo(pesada, { largo: () => cuenta++ }), null);
  assert.equal(cuenta, 1);
});

test('557. varias frases: dos frases con la misma mejor traducción: la segunda toma la siguiente o no sale', () => {
  const f = fuente({
    eng: [dest(10), dest(11)],
    spa: [dest(100), dest(101)],
    enlaces: { eng: { 1: [10], 2: [10, 11] }, spa: { 1: [100], 2: [101] } }
  });
  const s = [util(1), util(2)];
  traducirFrases(s, 'lit', f);
  const r = traducirGrupo(s);
  assert.deepEqual(r.en.map((e) => e[1]), [10, 11]);
  assert.deepEqual(r.es.map((e) => e[1]), [100, 101]);
  const g = fuente({ eng: [dest(10)], spa: [dest(100), dest(101)], enlaces: { eng: { 1: [10], 2: [10] }, spa: { 1: [100], 2: [101] } } });
  const u = [util(1), util(2)];
  traducirFrases(u, 'lit', g);
  assert.equal(traducirGrupo(u), null, 'sin segunda candidata el fragmento no es traducible');
  // Y fragmentosDeFrases no lo emite, dejando las frases libres.
  assert.deepEqual(fragmentosDeFrases(u, 150, { traducir: (x) => traducirGrupo(x) }), []);
});

// ---------- Elegibilidad ----------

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

test('559. elegibilidad: 25 utilizables y 19 traducibles no es elegible (sin_traduccion); 20 y 3 fragmentos, sí', () => {
  const dos = (a, b) => ({
    destino: (T) => (T === 'eng' ? a.destino('eng') : a.destino('spa')),
    intermedia: () => false,
    saltos: () => [],
    enlaces: (L, X) => (L === 'lit' ? a.enlaces(L, X) : b.enlaces(L, X))
  });
  const frases = (n) => frasesLit(n).map(({ id, texto, autor, cc0 }) => ({ id, texto, autor, cc0, original: true, nativo: false }));
  // lit: 25 frases, 19 con traducción; lat (sin_traduccion también por otro idioma): 25 y 20; xaa con 30 y todas.
  const fLit = fuenteLit(25, { sinSpa: [1, 2, 3, 4, 5, 6] });
  const fXaa = fuenteLit(30);
  const fuenteTrad = dos(fLit, fXaa);
  const banco = construir(fuenteTrad, ['lit', 'xaa'], (iso) => (iso === 'lit' ? frases(25) : frases(30)));
  assert.equal(banco.idiomas.lit.frases, 25);
  assert.equal(banco.idiomas.lit.frases_traducibles, 19);
  assert.equal(banco.idiomas.lit.elegible, false);
  assert.deepEqual(banco.idiomas.lit.motivos, [MOTIVOS.sin_traduccion]);
  assert.match(MOTIVOS.sin_traduccion, /menos de 20 frases con traducción al inglés y al español, o menos de 3 fragmentos traducidos/);
  assert.deepEqual(banco.idiomas.lit.corpus, []);
  // xaa: no hay traducción de xaa en la fuente (usa L = 'xaa', sin enlaces): tampoco es elegible.
  assert.deepEqual(banco.idiomas.xaa.motivos, [MOTIVOS.sin_traduccion]);
  // Con 20 traducibles y fragmentos: elegible, con el corpus de todas las utilizables y los fragmentos con traducciones.
  const buena = (iso) => (iso === 'lit' ? frases(26) : frases(0));
  const b2 = construir(fuenteLit(26, { sinSpa: [1, 2, 3, 4, 5, 6] }), ['lit'], buena);
  assert.equal(b2.idiomas.lit.frases_traducibles, 20);
  assert.equal(b2.idiomas.lit.elegible, true, JSON.stringify(b2.idiomas.lit.motivos));
  assert.equal(b2.idiomas.lit.corpus[0].parrafos.length, 26, 'el corpus no cambia por la traducción');
  assert.ok(b2.idiomas.lit.fragmentos.length >= 3 && b2.idiomas.lit.fragmentos.every((f) => f.traducciones.en && f.traducciones.es && f.frases.every((x) => typeof x.texto === 'string')));
  assert.equal(b2.idiomas.lit.frases_cadena, 0);
  assert.deepEqual(b2.traducciones, { pivotes: [...PIVOTES], max_saltos: 2, max_grafemas: 400 });
  // Un idioma sin utilizables suficientes sigue con su motivo de siempre.
  const b3 = construir(fuenteLit(5), ['lit'], () => frases(MIN_FRASES - 1));
  assert.deepEqual(b3.idiomas.lit.motivos, [MOTIVOS.frases]);
});

test('559. resumen: solo recuentos, sin textos ni nombres de idioma', () => {
  const frases = (n) => frasesLit(n).map(({ id, texto, autor, cc0 }) => ({ id, texto, autor, cc0, original: true, nativo: false }));
  const banco = construir(fuenteLit(26), ['lit'], () => frases(26));
  const salida = resumenBanco(banco).join('\n');
  assert.match(salida, /Frases traducibles: 26 \(directas en las dos lenguas 26, con alguna cadena 0\)/);
  assert.match(salida, /Idiomas que dejan de ser elegibles por falta de traducción: 0/);
  assert.match(salida, /Margen de la ventana de 45: 1 grupos elegibles; frente a 180: -179; frente a 225 \(peor caso\): -224/);
  assert.ok(!salida.includes('lit') && !salida.includes('Lithuanian') && !salida.includes('English sentence') && !salida.includes('Šis'));
});

// ---------- Informe (18c.2.3) ----------

test('560. informe: los 5 puntos y la regla de parada', () => {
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
    frases_traducibles: 80,
    frases_cadena: 20,
    fragmentos_largos: 1,
    fragmentos: [{ id: '1', alfabeto, grafemas: 120, texto: 'x'.repeat(120), frases: [{ id: 1, autor: 'a', cc0: false, texto: 'x' }], u: 'tatoeba', art: 1 }],
    corpus: [{ alfabeto, parrafos: ['x'] }],
    ...extra
  });
  const poco = { version: 1, fuente_textos: 'tatoeba', traducciones: {}, idiomas: { aaa: idioma('g1', 'Latn', 'facil'), bbb: idioma('g2', 'Cyrl', 'media'), ccc: idioma('g3', 'Arab', 'dificil'), ddd: idioma('g4', 'Latn', 'media', { elegible: false, motivos: [MOTIVOS.sin_traduccion] }) }, usos: [] };
  const informe = informeTraducciones(poco, { semillas: 2, dias: 60 });
  assert.equal(informe.idiomas.leidos, 4);
  assert.equal(informe.idiomas.elegibles, 3);
  assert.equal(informe.grupos.total, 3);
  assert.deepEqual(informe.grupos.porDificultad, { facil: 1, media: 1, dificil: 1 });
  assert.deepEqual(informe.alfabetos.elegibles.sort(), ['Arab', 'Cyrl', 'Latn']);
  assert.equal(informe.idiomas.perdidos, 1);
  assert.equal(informe.traducibles.total, 320);
  assert.equal(informe.traducibles.cadena, 80);
  assert.equal(informe.margen.contra180, 3 - 180);
  assert.equal(informe.margen.contra225, 3 - 225);
  assert.equal(informe.parada, true, 'menos de 180 grupos: parar');
  assert.equal(informe.simulacion.length, 2);
  const texto = lineasInforme(informe).join('\n');
  assert.ok(texto.includes('PARADA'));
  assert.ok(!texto.includes('aaa'), 'sin nombres de idiomas');
});
