// Banco de idiomas de Mensaje interceptado (spec 17.3 y 17.5.2, criterios 505 a 507). Sin red: datos inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  construirBanco,
  fragmentosDe,
  frases,
  dificultadDe,
  datosCldr,
  alfabetoDe,
  grupoDe,
  codigoNombre,
  resumenBanco,
  comprobarAjustes,
  MOTIVOS
} from '../herramientas/mensajes-banco.mjs';
import { textoCubierto, FUENTES_NOTO, listaNoto, crearSubconjunto, textoLicenciaNoto, conPiezas } from '../herramientas/mensajes-fuentes-noto.mjs';
import { comprobarUrl } from '../herramientas/mensajes-fuentes.mjs';
import { textoMensajeValido } from '../js/mensaje.js';

const grafemas = (t) => Array.from(new Intl.Segmenter('und').segment(t)).length;
const ALIAS = new Map([
  ['lit', { destino: 'lt', motivo: 'overlong' }],
  ['arb', { destino: 'ar', motivo: 'macrolanguage' }],
  ['cnr', { destino: 'sr-ME', motivo: 'legacy' }],
  ['que', { destino: 'qu', motivo: 'overlong' }]
]);
const TERRITORIOS = new Map([
  ['LT', { poblacion: 3e6, lenguas: new Map([['lt', 85]]) }],
  ['IE', { poblacion: 5e6, lenguas: new Map([['lt', 1]]) }],
  ['PE', { poblacion: 3e7, lenguas: new Map([['qu', 25]]) }],
  ['GF', { poblacion: 3e5, lenguas: new Map([['lt', 30]]) }]
]);
const coord = (lat, lon) => ({ glottocode: 'xxxx1234', nombre: 'Glotto', lat, lon, familia: 'indo1319' });
const GLOTTOLOG = new Map([
  ['lit', coord(55.17, 23.91)],
  ['xaa', coord(1, 2)],
  ['xab', { ...coord(0, 0), lat: null, lon: null }],
  ['quy', coord(-13, -74)]
]);

const ORACIONES = [
  'Primera frase de relleno para las pruebas del banco de idiomas, sin nada especial.',
  'Segunda frase, algo distinta de la anterior, para completar el párrafo de prueba.',
  'Tercera frase que termina el párrafo con un punto y una extensión razonable.'
];
const xml = (marca) => `<udhr><article number="1"><title>t</title><para>${marca} ${ORACIONES.join(' ')}</para></article><article number="2"><title>t</title><para>${marca} ${[...ORACIONES].reverse().join(' ')}</para></article></udhr>`;
const entrada = (iso, extra = {}) => ({ f: iso, iso, alfabeto: 'Latn', bcp47: iso, stage: 4, nombre: iso, ohchr: 'x', ...extra });
const construir = (indice, extra = {}) =>
  construirBanco({
    indice,
    leerUdhr: (f) => xml(`Texto ${f}.`.replace(/_/g, ' ')),
    territorios: TERRITORIOS,
    alias: ALIAS,
    glottolog: GLOTTOLOG,
    paisesMapa: new Set(['LT', 'IE', 'PE']),
    fuentes: { cubre: () => true },
    fecha: '2026-12-14',
    ...extra
  });

test('505 zonas: países del 20 % o más y círculo; el radio se ajusta', () => {
  const b = construir([entrada('lit')]);
  assert.deepEqual(b.idiomas.lit.paises, ['LT']);
  assert.deepEqual(b.idiomas.lit.circulos, [[55.17, 23.91, 250]]);
  assert.match(b.idiomas.lit.avisos.join(' '), /sin geometría descartados: GF/);
  assert.equal(b.idiomas.lit.elegible, true);
  assert.equal(b.idiomas.lit.cldr, 'lt');
  assert.deepEqual(b.idiomas.lit.nombre, { en: 'Lithuanian', es: 'lituano' });
  const a = construir([entrada('lit')], { ajustes: { lit: { radio_km: 400, circulos_extra: [[1, 2, 30]] } } });
  assert.deepEqual(a.idiomas.lit.circulos, [
    [55.17, 23.91, 400],
    [1, 2, 30]
  ]);
});

test('505 solo coordenadas, sin nada, y macrolengua de respaldo marcada', () => {
  const b = construir([entrada('xaa'), entrada('xab'), entrada('quy')]);
  assert.deepEqual([b.idiomas.xaa.paises, b.idiomas.xaa.circulos.length, b.idiomas.xaa.elegible], [[], 1, true]);
  assert.equal(b.idiomas.xab.elegible, false);
  assert.ok(b.idiomas.xab.motivos.includes(MOTIVOS.zona));
  // quy no está en CLDR: se usan los hablantes del quechua (qu), queda marcado y sin países; conserva su nombre.
  assert.deepEqual(b.idiomas.quy.paises, []);
  assert.equal(b.idiomas.quy.cldr, 'qu');
  assert.equal(b.idiomas.quy.grupo, 'que');
  assert.match(b.idiomas.quy.avisos.join(' '), /macrolengua "qu"/);
  assert.notEqual(b.idiomas.quy.nombre.es, 'quechua');
  const arabe = datosCldr('arb', { territorios: new Map([['EG', { poblacion: 1e8, lenguas: new Map([['ar', 100]]) }]]), alias: ALIAS });
  assert.deepEqual([arabe.codigo, arabe.macrolengua, arabe.hablantes, arabe.origen.tabla], ['ar', true, 1e8, 'manual']);
  assert.ok(arabe.paises.includes('EG'));
  assert.equal(codigoNombre('arb', ALIAS), 'ar');
  assert.equal(codigoNombre('cnr', ALIAS), 'cnr');
  assert.equal(codigoNombre('lit', ALIAS), 'lt');
  assert.deepEqual(['cmn', 'yue', 'quz', 'arb', 'lit'].map(grupoDe), ['zho', 'zho', 'que', 'ara', 'lit']);
});

test('permisos, restricciones, lenguas construidas, exclusiones y usos', () => {
  const b = construir([entrada('lit', { ohchr: '' }), entrada('xaa'), entrada('epo'), entrada('yrk', { f: 'yrk' }), entrada('und'), entrada('xac', { stage: 2 })], {
    ajustes: { xaa: { excluido: true, motivo: 'prueba' } },
    anterior: { usos: [{ n: 1 }] }
  });
  assert.ok(b.idiomas.lit.motivos.includes(MOTIVOS.permiso));
  assert.ok(b.idiomas.yrk.motivos.includes(MOTIVOS.restringida));
  assert.ok(b.idiomas.epo.motivos.includes(MOTIVOS.construida));
  assert.deepEqual(b.idiomas.xaa.motivos, [`${MOTIVOS.excluido}: prueba`]);
  assert.equal(b.idiomas.und, undefined);
  assert.equal(b.idiomas.xac, undefined);
  assert.deepEqual(b.usos, [{ n: 1 }]);
  const lineas = resumenBanco(b).join('\n');
  assert.match(lineas, /Idiomas leídos: 4; elegibles: 0/);
  assert.ok(!/lit|Lithuanian|lituano|LT\b|Glotto/.test(lineas), 'el resumen solo lleva recuentos');
  for (const malo of [[], { LIT: {} }, { lit: { dificultad: 'x' } }, { lit: { otro: 1 } }, { lit: { radio_km: 0 } }, { lit: { circulos_extra: [[0, 0, 1], [0, 0, 1], [0, 0, 1]] } }, { lit: { nombre: { en: 'a' } } }]) {
    assert.throws(() => comprobarAjustes(malo), /ajustes\.json/);
  }
});

test('506 fragmentos: 100 a 250 grafemas, frases completas, NFC, de los artículos', () => {
  const articulos = [{ art: 3, parrafos: [ORACIONES.join(' ').normalize('NFD').normalize('NFC')] }];
  const f = fragmentosDe('xaa', articulos);
  assert.ok(f.length >= 3);
  for (const x of f) {
    assert.ok(textoMensajeValido(x.texto));
    assert.equal(x.grafemas, grafemas(x.texto));
    assert.ok(x.texto.endsWith('.') && /^\p{Lu}/u.test(x.texto));
    assert.equal(x.art, 3);
    assert.ok(ORACIONES.join(' ').includes(x.texto));
  }
  assert.equal(new Set(f.map((x) => x.id)).size, f.length);
  // Un párrafo cortado (acaba en coma) no da la serie que llega al final.
  const cortado = fragmentosDe('xaa', [{ art: 1, parrafos: [`${ORACIONES[0]} ${ORACIONES[1].replace(/\.$/, ',')}`] }]);
  assert.equal(cortado.length, 0);
  // Lo que la fuente no cubre se descarta.
  assert.equal(fragmentosDe('xaa', articulos, (t) => !t.includes('e')).length, 0);
  // Una abreviatura no parte la frase.
  assert.equal(frases('Ver el art. cinco de la norma. Otra.').length, 2);
});

test('506 sin signo de fin de frase se corta en los espacios; un idioma con menos de 3 no es elegible', () => {
  const tailandes = Array.from({ length: 12 }, () => 'ทุกคนมีสิทธิในการมีชีวิต').join(' ');
  const f = fragmentosDe('tha', [{ art: 1, parrafos: [tailandes] }]);
  assert.ok(f.length >= 3);
  for (const x of f) assert.ok(textoMensajeValido(x.texto) && tailandes.includes(x.texto));
  const corto = construir([entrada('xaa')], { leerUdhr: () => '<udhr><article number="1"><para>Corto.</para></article></udhr>' });
  assert.ok(corto.idiomas.xaa.motivos.includes(MOTIVOS.fragmentos));
  assert.equal(corto.idiomas.xaa.elegible, false);
});

test('506 el georgiano (minúsculas sin mayúscula inicial) también tiene fragmentos', () => {
  const frase = 'ყველა ადამიანი იბადება თავისუფალი და თანასწორი თავისი ღირსებითა და უფლებებით.';
  assert.ok(fragmentosDe('kat', [{ art: 1, parrafos: [`${frase} ${frase} ${frase}`] }]).length >= 1);
});

test('506 cobertura: los invisibles y los espacios no cuentan', () => {
  const puntos = new Set([0x61, 0x2e]);
  assert.equal(textoCubierto('a a‍‏.', puntos), true);
  assert.equal(textoCubierto('ab', puntos), false);
});

test('alfabetos y CJK', () => {
  assert.equal(alfabetoDe('abc где'), 'Latn');
  assert.equal(alfabetoDe('ქართული'), 'Geor');
  assert.equal(alfabetoDe('人人生而自由', { bcp47: 'zh', alfabeto: 'Hans' }), 'Hans');
  assert.equal(alfabetoDe('人人生而自由', { bcp47: 'zh-Hant', alfabeto: 'Hant' }), 'Hant');
  assert.equal(alfabetoDe('すべての人間は生まれながらにして', { alfabeto: 'Jpan' }), 'Jpan');
  assert.equal(alfabetoDe('모든 인간은', { alfabeto: 'Kore' }), 'Kore');
  assert.equal(alfabetoDe('123'), null);
});

test('507 dificultad con casos frontera y ajustes', () => {
  assert.equal(dificultadDe(1e8, 'Latn'), 'facil');
  assert.equal(dificultadDe(2e7, 'Latn'), 'facil'); // H = 1
  assert.equal(dificultadDe(2e7, 'Deva'), 'media');
  assert.equal(dificultadDe(2e6, 'Latn'), 'media'); // H = 2
  assert.equal(dificultadDe(1999999, 'Geor'), 'dificil'); // H = 3, A = 1
  assert.equal(dificultadDe(3.7e6, 'Geor'), 'media');
  assert.equal(dificultadDe(2e5, 'Latn'), 'media');
  assert.equal(dificultadDe(199999, 'Latn'), 'dificil');
  assert.equal(dificultadDe(1e8, 'Mymr'), 'media'); // A = 2
  const b = construir([entrada('lit')], { ajustes: { lit: { dificultad: 'facil', nombre: { en: 'A', es: 'B' } } } });
  assert.deepEqual([b.idiomas.lit.dificultad_auto, b.idiomas.lit.dificultad, b.idiomas.lit.nombre], ['media', 'facil', { en: 'A', es: 'B' }]);
});

test('tabla de fuentes Noto: URL permitidas y una por alfabeto', () => {
  for (const url of Object.values(listaNoto())) assert.equal(comprobarUrl(url), url);
  for (const a of ['Latn', 'Cyrl', 'Grek', 'Arab', 'Hebr', 'Deva', 'Geor', 'Armn', 'Thai', 'Ethi', 'Hans', 'Hant', 'Jpan', 'Kore']) assert.ok(FUENTES_NOTO[a], a);
});

test('subconjunto de fuente: WOFF2 pequeño que cubre el texto; lo que la fuente no tiene, error', async () => {
  const fuente = fs.readFileSync(path.join(import.meta.dirname, '..', 'fonts', 'oswald-600.woff2'));
  const texto = 'Todos los seres humanos nacen libres e iguales en dignidad y derechos.';
  const sub = await crearSubconjunto(fuente, texto);
  assert.equal(sub.subarray(0, 4).toString('latin1'), 'wOF2');
  assert.ok(sub.length < fuente.length);
  await assert.rejects(crearSubconjunto(fuente, 'ქართული'), /no cubre/);
  assert.match(textoLicenciaNoto('SIL OPEN FONT LICENSE\r\n'), /Noto Project Authors[\s\S]*SIL OPEN FONT LICENSE\n$/);
});

test('el subconjunto pide también las piezas en que el navegador descompone el texto', () => {
  const tiene = (texto, ...puntos) => puntos.every((p) => conPiezas(texto).includes(String.fromCodePoint(p)));
  assert.ok(tiene(String.fromCodePoint(0x9ab, 0x9cc), 0x9c7, 0x9d7, 0x25cc), 'vocal partida del bengalí');
  assert.ok(tiene(String.fromCodePoint(0x1780, 0x17be), 0x17c1), 'vocal partida del jemer');
  assert.ok(tiene(String.fromCodePoint(0xe01, 0xe33), 0xe4d, 0xe32), 'am tailandesa');
  assert.ok(tiene(String.fromCodePoint(0xe81, 0xeb3), 0xecd, 0xeb2), 'am lao');
  assert.ok(!conPiezas('abc').includes(String.fromCodePoint(0x17c1)));
});

test('505 las variedades numeradas no se mezclan con la traducción del idioma', () => {
  const con = construir([entrada('lit'), entrada('lit', { f: '068' })]).idiomas.lit;
  assert.deepEqual(con.traducciones, ['lit']);
  assert.ok(con.fragmentos.every((f) => f.u === 'lit'));
  // Sin otra traducción del mismo ISO, la numerada es el idioma.
  assert.deepEqual(construir([entrada('lit', { f: '027' })]).idiomas.lit.traducciones, ['027']);
  // Si la principal no puede usarse, la variedad no la sustituye.
  const sin = construir([entrada('lit', { ohchr: '' }), entrada('lit', { f: '068' })]).idiomas.lit;
  assert.deepEqual([sin.traducciones, sin.elegible], [[], false]);
});

test('506 el tigriña cierra con dos separadores etíopes y ningún fragmento queda a medias', () => {
  const frase = (k) => `ሕድሕድ${'፡ሰብ፡ብዘርኢ፡ብቀለም'.repeat(k)}፡እዩ፡፡`;
  const articulos = [{ art: 1, parrafos: [`${frase(3)} ${frase(4)} ${frase(3)}`] }, { art: 2, parrafos: [`${frase(4)} ${frase(5)}`] }];
  const fragmentos = fragmentosDe('tir', articulos);
  assert.ok(fragmentos.length >= 3);
  assert.ok(fragmentos.every((f) => f.texto.endsWith('፡፡') && f.texto.startsWith('ሕድሕድ')));
});
