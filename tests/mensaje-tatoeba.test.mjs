// Fuente Tatoeba, zonas y nombres de Mensaje interceptado (spec 17.3 y 17.5). Sin red: datos inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { bloquesBz2, lineas, campo } from '../herramientas/mensajes-bz2.mjs';
import {
  leerFrases,
  leerEnlaces,
  leerRevisiones,
  frasesUtiles,
  fragmentosDeFrases,
  corpusDeFrases,
  delatores,
  noEsProsa,
  nivelDe,
  escrituraDeFrase,
  MIN_FRASES
} from '../herramientas/mensajes-tatoeba.mjs';
import { leerIndiceTatoeba, leerListado, listaArchivos, descargarTatoeba, PIVOTES, MINIMO_ENLACES, BASE_TATOEBA } from '../herramientas/mensajes-tatoeba-descargas.mjs';
import { escritorCorpus, estaEnArchivo, rutaCorpus } from '../herramientas/mensajes-corpus.mjs';
import { paisesDe, oficialPrincipal, GRANDES, VARIANTES } from '../herramientas/mensajes-zonas.mjs';
import { construirBancoTatoeba, nombreDe, MOTIVOS, FUENTE_UDHR } from '../herramientas/mensajes-banco.mjs';
import { ESCRITURAS } from '../herramientas/mensajes-texto.mjs';
import { leerNombresCldr, leerTerritorios, comprobarUrl, leerManifiesto, TAMANO_MAXIMO } from '../herramientas/mensajes-fuentes.mjs';
import { frasesDeFichas } from '../herramientas/creditos.mjs';
import { createHash } from 'node:crypto';
import { fichaMensajeValida, textoMensajeValido } from '../js/mensaje.js';

const carpeta = (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tatoeba-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
};

// Dos archivos comprimidos con bzip2 (el segundo, con rachas largas y texto de varios bytes).
const BZ_A = Buffer.from('QlpoOTFBWSZTWd3a3vcAAAZTlAAwQAAABC5HjgAAAggAIAAiI00MjGkFNMjExMRHLJv3kMhMuzbAqpAWa8fxdyRThQkN3a3vcA==', 'base64');
const BZ_B = Buffer.from(
  'QlpoOTFBWSZTWVhS0tgAAC5R/eAQQAA8ABAACCAAgBACAAQAAIOAAAggAHIhAaGmmTAVKjU/Umm9U0M1K2q68iOMLsRmXsPYj1JDFCOBFFzOoRjQRo51EeAjp+nU7mZfYGg7AJF3JFOFCQWFLS2A',
  'base64'
);
const descomprimir = (b) => Buffer.concat([...bloquesBz2(b)].map((x) => Buffer.from(x))).toString('utf8');

test('bzip2: descomprime, admite flujos seguidos y rechaza datos estropeados', (t) => {
  assert.equal(descomprimir(BZ_A), 'hola\tmundo\nlínea con\\\nsalto\n');
  const b = `${'a'.repeat(1000)}bbbbccccc\nσ ω 漢字 漢字 漢字\n${'abracadabra '.repeat(40)}\n`;
  assert.equal(descomprimir(BZ_B), b);
  assert.equal(descomprimir(Buffer.concat([BZ_A, BZ_B])), 'hola\tmundo\nlínea con\\\nsalto\n' + b);
  const malo = Buffer.from(BZ_B);
  malo[malo.length - 20] ^= 1;
  for (const x of [malo, BZ_B.subarray(0, 40), Buffer.from('BZh9nada de nada'), Buffer.from('otra cosa')]) assert.throws(() => descomprimir(x), /bzip2 no válido/);
  // Líneas: un salto escapado sigue en la línea siguiente.
  const ruta = path.join(carpeta(t), 'a.bz2');
  fs.writeFileSync(ruta, BZ_A);
  assert.deepEqual([...lineas(ruta)], ['hola\tmundo', 'línea con salto']);
  assert.deepEqual([campo('\\N'), campo('a\\tb'), campo('a'), campo(undefined)], [null, 'a b', 'a', null]);
});

test('listados de Tatoeba: solo los idiomas y archivos declarados, desde el dominio oficial', () => {
  assert.deepEqual(leerIndiceTatoeba('<a href="../">../</a><a href="lit/">lit/</a><a href="abk/">abk/</a><a href="cycl/">cycl/</a>'), ['abk', 'lit']);
  const fila = (n, b) => `<a href="${n}">${n}</a>     12-Dec-2026 06:38   ${b}\n`;
  const listado = leerListado(fila('lit_sentences_detailed.tsv.bz2', 5000) + fila('lit_tags.tsv.bz2', 20) + fila('lit-eng_links.tsv.bz2', 9), 'lit');
  assert.deepEqual([...listado], [['lit_sentences_detailed.tsv.bz2', 5000], ['lit_tags.tsv.bz2', 20], ['lit-eng_links.tsv.bz2', 9]]);
  const lista = listaArchivos(new Map([['lit', listado], ['abk', new Map([['abk_sentences_detailed.tsv.bz2', 30]])]]));
  assert.deepEqual(Object.keys(lista), ['tatoeba/lit/lit_sentences_detailed.tsv.bz2', 'tatoeba/lit/lit_tags.tsv.bz2']); // lit-eng de 9 bytes: vacío
  for (const url of Object.values(lista)) assert.equal(comprobarUrl(url), url);
  assert.throws(() => comprobarUrl('https://tatoeba.org/x'), /dominios/);
});

test('frases: fuera las dudosas y las sin autor; origen, nivel del autor y licencia', (t) => {
  const dir = carpeta(t);
  const escribir = (n, filas) => {
    const ruta = path.join(dir, n);
    fs.writeFileSync(ruta, filas.map((f) => f.join('\t')).join('\n'));
    return ruta;
  };
  const fecha = '2020-01-01 00:00:00';
  const rutas = {
    detallado: escribir('d', [1, 2, 3, 4, 5, 6, 7].map((id) => [id, 'lit', `Frase ${id}.`, id === 4 ? '\\N' : id === 1 ? 'ana' : 'jon', fecha, fecha])),
    base: escribir('b', [[1, 0], [2, 1], [3, 0], [5, '\\N']]),
    cc0: escribir('c', [[2, 'lit', 'Frase 2.', fecha]]),
    etiquetas: escribir('e', [[3, '@needs native check'], [5, 'colloquial']]),
    niveles: escribir('n', [['lit', 5, 'ana', ''], ['eng', 5, 'jon', ''], ['lit', '\\N', 'jon', '']])
  };
  const dudosas = leerRevisiones(escribir('r', [['x', 6, -1, fecha, fecha], ['x', 7, 0, fecha, fecha], ['x', 2, 1, fecha, fecha]]));
  assert.deepEqual([...dudosas], [6, 7]);
  const frases = [...leerFrases(rutas, 'lit', { dudosas })];
  assert.deepEqual(
    frases.map((f) => [f.id, f.autor, f.original, f.nativo, f.cc0, nivelDe(f)]),
    [
      [1, 'ana', true, true, false, 1],
      [2, 'jon', false, false, true, 4],
      [5, 'jon', false, false, false, 4]
    ]
  );
});

const base = (id, texto, extra = {}) => ({ id, texto, autor: 'ana', original: true, nativo: false, cc0: false, ...extra });
const oracion = (k) => `Ši sakinio numeris ${k} yra skirtas tik banko bandymams ir nieko daugiau nereiškia.`;

test('filtros: forma, escritura, delatores, repetidas y fuente', () => {
  const cuentas = {};
  const todas = [];
  const utiles = frasesUtiles(
    [
      base(1, oracion(1)),
      base(2, oracion(1)),
      base(3, 'be didžiosios raidės.'),
      base(4, 'Sakinys be taško'),
      base(5, 'Žiūrėk www.pavyzdys.lt dabar.'),
      base(6, 'Lietuvių kalba yra graži.'),
      base(7, 'Mes gyvename Lietuvoje jau seniai.'),
      base(8, 'Ταυτό και άλλα πράγματα.'),
      base(9, 'Skliaustai [čia] netinka.'),
      base(10, 'Labas   rytas.')
    ],
    { iso: 'lit', delata: delatores(['lietuvių', 'Lietuva', 'Lietuvoj']), contar: (m) => (cuentas[m] = (cuentas[m] ?? 0) + 1), todas: (a) => todas.push(a), cubre: (a) => a === 'Latn' }
  );
  assert.deepEqual(utiles.map((f) => [f.id, f.texto, f.alfabeto, f.nivel]), [
    [1, oracion(1), 'Latn', 2],
    [10, 'Labas rytas.', 'Latn', 2]
  ]);
  assert.deepEqual(cuentas, { repetida: 1, forma: 3, delata: 3, 'sin fuente': 1 });
  assert.equal(todas.length, 10);
  for (const t of ['Uno ---- dos.', 'KA KHUN:::THE END.', 'Primero: 1. Uno. 2. Dos.', 'Al revés ) y luego ( mal.', 'THE DAUGHTER HAS NOT FINISHED eating.']) assert.ok(noEsProsa(t), t);
  for (const t of ['Bueno... (quizá) el 1. de mayo.', 'La ONU y la UNESCO lo dicen.', 'ქართული ენა.']) assert.ok(!noEsProsa(t), t);
  assert.ok(delatores(['Україна'])('Слава України!') && delatores(['France'])('Vive la Francia.'));
  const d = delatores(['Ga', 'English', '中文']);
  // Los nombres de 1 o 2 letras se ignoran ("Ga"): darían falsos positivos absurdos.
  assert.ok(d('I speak englishman.') && d('我说中文。'));
  assert.ok(!d('Gasolina sube.') && !d('Ga is here.') && !d('Nothing here.'));
  const corto = delatores(['Mali', 'Ewe', 'Ghana', 'العربية', '한국']);
  assert.ok(!corto('A malicious plan.') && corto('Mali is hot.') && corto('Ghanas rise.') && !corto('Ghanaian food.') && corto('An Ewe is a sheep.') && !corto('Eweryone.'));
  const pliegue = delatores(['Drents', 'Ελλάδα', 'Україна']);
  assert.ok(delatores(['dolnoserbšćina'])('Dolnoserbski alfabet wobstoj z pismikow.'));
  assert.ok(pliegue("'t Drèents is een taal.") && pliegue('Ελλαδα es bonita.') && pliegue('Слава Україні!') && !pliegue('Dentro de poco.'));
  assert.ok(corto('تكلم بالعربية') && corto('저는 한국에서 왔어요.'));
  assert.equal(escrituraDeFrase('我们说话。', 'cmn', ESCRITURAS), 'Hans');
  assert.equal(escrituraDeFrase('我們說話。', 'cmn', ESCRITURAS), 'Hant');
  assert.equal(escrituraDeFrase('これは本です。', 'jpn', ESCRITURAS), 'Jpan');
  assert.equal(escrituraDeFrase('abc где', 'rus', ESCRITURAS), null);
  assert.equal(escrituraDeFrase('123.', 'rus', ESCRITURAS), null);
});

test('fragmentos: sueltas o grupos del mismo autor, sin repetir frase, con los mejores primero', () => {
  const frases = frasesUtiles(
    [
      ...[1, 2, 3, 4, 5, 6].map((k) => base(k, oracion(k), { nativo: true })),
      ...[7, 8, 9, 10].map((k) => base(k, `Šis sakinys numeris ${k} yra trumpesnis už šimtą ženklų.`, { autor: 'jon', original: false })),
      base(20, `Labai ilgas sakinys, kuris vienas pats viršija šimtą ženklų: ${'ilgas '.repeat(10)}pabaiga.`, { autor: 'eve' })
    ],
    { iso: 'lit' }
  );
  const fragmentos = fragmentosDeFrases(frases);
  const ids = fragmentos.flatMap((f) => f.frases.map((x) => x.id));
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(fragmentos.length >= 3);
  for (const f of fragmentos) {
    assert.ok(textoMensajeValido(f.texto) && f.frases.length >= 1 && f.frases.length <= 3);
    assert.equal(new Set(f.frases.map((x) => x.autor)).size, 1);
    assert.equal(f.id, f.frases.map((x) => x.id).join('+'));
    assert.equal(f.u, 'tatoeba');
  }
  assert.ok(fragmentos.some((f) => f.id === '20' && f.art === 2));
  assert.ok(fragmentos.some((f) => f.art === 1) && fragmentos.some((f) => f.art === 4));
  assert.equal(fragmentosDeFrases(frases, 2).length, 2);
  assert.deepEqual(corpusDeFrases(frases, 3).map((c) => [c.alfabeto, c.parrafos.length]), [['Latn', 3]]);
});

const TERRITORIOS = new Map([
  ['KE', { poblacion: 5e7, lenguas: new Map([['en', 19], ['sw', 70]]), oficiales: new Set(['en', 'sw']) }],
  ['NG', { poblacion: 2e8, lenguas: new Map([['en', 60], ['ha', 25]]), oficiales: new Set(['en']) }],
  ['US', { poblacion: 3e8, lenguas: new Map([['en', 96]]), oficiales: new Set(['en']) }],
  ['NL', { poblacion: 2e7, lenguas: new Map([['nl', 95], ['en', 90]]), oficiales: new Set(['nl']) }],
  ['LT', { poblacion: 3e6, lenguas: new Map([['lt', 85], ['en', 38]]), oficiales: new Set(['lt']) }]
]);

test('zonas: oficial principal o materna; las segundas lenguas no cuentan', () => {
  assert.equal(oficialPrincipal(TERRITORIOS.get('KE')), 'sw');
  const en = paisesDe('en', TERRITORIOS);
  assert.deepEqual(en.principal, []);
  assert.equal(en.origen, 'manual');
  assert.ok(!en.materna.includes('NG') && en.materna.includes('US') && en.materna.includes('JM'));
  assert.ok(!en.materna.includes('NL') && !en.materna.includes('LT') && !en.materna.includes('KE') && en.materna.includes('GB'));
  assert.deepEqual(paisesDe('lt', TERRITORIOS), { principal: ['LT'], materna: ['LT'], origen: 'cldr' });
  assert.deepEqual(paisesDe('ha', TERRITORIOS).materna, ['NG']);
  assert.deepEqual(paisesDe('en', TERRITORIOS, { prestado: true }), { principal: [], materna: [], origen: 'ninguno' });
  assert.deepEqual(paisesDe('arz', TERRITORIOS, { prestado: true, iso: 'arz' }), { principal: [], materna: ['EG'], origen: 'variante' });
  assert.deepEqual(paisesDe('ar', TERRITORIOS, { prestado: true, iso: 'acm' }).materna, ['IQ']);
  for (const [iso, lista] of Object.entries(VARIANTES)) {
    assert.match(iso, /^[a-z]{3}$/);
    assert.ok(lista.length > 0 && lista.every((c) => /^[A-Z]{2}$/.test(c)), iso);
  }
  for (const [codigo, lista] of Object.entries(GRANDES)) {
    assert.ok(lista.every((c) => /^[A-Z]{2}$/.test(c)), codigo);
    assert.equal(new Set(lista).size, lista.length, codigo);
  }
  const t = leerTerritorios(JSON.stringify({ supplemental: { territoryInfo: { LT: { _population: '1', languagePopulation: { lt: { _populationPercent: '85', _officialStatus: 'official' }, ru: { _populationPercent: '30', _officialStatus: 'official_regional' } } } } } }));
  assert.deepEqual([...t.get('LT').oficiales], ['lt']);
});

test('nombres de CLDR: español, y el inglés solo como reserva', () => {
  const json = (i, languages) => JSON.stringify({ main: { [i]: { localeDisplayNames: { languages } } } });
  const nombres = { en: leerNombresCldr(json('en', { lt: 'Lithuanian', arz: 'Egyptian Arabic', 'en-alt-long': 'x' }), 'en'), es: leerNombresCldr(json('es', { lt: 'lituano' }), 'es') };
  assert.deepEqual(nombreDe(['lt'], null, nombres), { nombre: { en: 'Lithuanian', es: 'lituano' }, sinTraducir: false });
  assert.deepEqual(nombreDe(['arz'], null, nombres), { nombre: { en: 'Egyptian Arabic', es: 'Egyptian Arabic' }, sinTraducir: true });
  assert.deepEqual(nombreDe(['xyz'], { nombre: 'Glotto' }, nombres), { nombre: { en: 'Glotto', es: 'Glotto' }, sinTraducir: true });
  assert.equal(nombres.en.has('en-alt-long'), false);
});

// Fuente de traducciones de prueba: cada frase 1..30 tiene una inglesa (1000 + id) y una española (2000 + id), directas.
const traduccionDePrueba = {
  destino: (T) => new Map(Array.from({ length: 30 }, (_, k) => [(T === 'eng' ? 1000 : 2000) + k + 1, { id: (T === 'eng' ? 1000 : 2000) + k + 1, texto: `Sentence ${k + 1}.`, autor: 'ana', cc0: false, nativo: false, base: null }])),
  intermedia: () => false,
  saltos: () => [],
  enlaces: (L, X) => new Map(Array.from({ length: 30 }, (_, k) => [k + 1, [(X === 'eng' ? 1000 : 2000) + k + 1]]))
};

test('banco con Tatoeba: mínimo de frases, lenguas antiguas y ficha con ids y autores', () => {
  assert.equal(FUENTE_UDHR, false, 'la UDHR sigue desactivada hasta tener permiso');
  const frases = (n) => Array.from({ length: n }, (_, k) => base(k + 1, oracion(k + 1)));
  const banco = construirBancoTatoeba({
    codigos: ['lit', 'xaa', 'lat', 'epo'],
    leerFrases: (iso) => frases(iso === 'xaa' ? MIN_FRASES - 1 : 30),
    traduccion: traduccionDePrueba,
    territorios: TERRITORIOS,
    alias: new Map([['lit', { destino: 'lt', motivo: 'overlong' }]]),
    glottolog: new Map(['lit', 'xaa', 'lat', 'epo'].map((i) => [i, { nombre: `Lang ${i}`, lat: 55, lon: 24, familia: null }])),
    paisesMapa: new Set(['LT']),
    nombres: { en: new Map([['lt', 'Lithuanian']]), es: new Map([['lt', 'lituano']]) },
    fuentes: { cubre: () => true },
    fecha: '2026-12-14'
  });
  assert.equal(banco.fuente_textos, 'tatoeba');
  const lit = banco.idiomas.lit;
  assert.deepEqual([lit.elegible, lit.frases, lit.paises, lit.sin_es], [true, 30, ['LT'], false]);
  assert.ok(lit.fragmentos.length >= 3 && lit.corpus[0].parrafos.length === 30);
  assert.deepEqual(banco.idiomas.xaa.motivos, [MOTIVOS.frases]);
  assert.equal(banco.idiomas.xaa.sin_es, true);
  assert.ok(banco.idiomas.lat.motivos.includes(MOTIVOS.antigua));
  assert.ok(banco.idiomas.epo.motivos.includes(MOTIVOS.construida));
  assert.deepEqual(banco.idiomas.xaa.corpus, []);

  const f = lit.fragmentos[0];
  const ficha = { v: 2, t: 0, i: 'lit', s: f.frases.map((x) => [x.id, x.autor, 0]), l: lit.nombre, a: 'Latn', p: lit.paises, c: lit.circulos, x: null, m: null };
  assert.equal(fichaMensajeValida(ficha), true);
  for (const s of [null, [], [[1, 'ana']], [[0, 'ana', 0]], [[1, 'a b', 0]], [[1, 'ana', 2]], [[1, 'ana', 0], [1, 'ana', 0]], [1, 2, 3, 4, 5, 6].map((id) => [id, 'ana', 0])]) {
    assert.equal(fichaMensajeValida({ ...ficha, s: [1, 2, 3, 4, 5].map((id) => [id, 'ana', 0]) }), true, 'cinco frases valen');
    assert.equal(fichaMensajeValida({ ...ficha, s }), false, JSON.stringify(s));
  }
  assert.equal(fichaMensajeValida({ ...ficha, v: 1 }), false);
  const inventado = { v: 2, t: 1, i: null, s: null, l: null, a: 'Latn', p: [], c: [], x: { en: 'a', es: 'b' }, m: ['lit'] };
  assert.equal(fichaMensajeValida(inventado), true);
  assert.equal(fichaMensajeValida({ ...inventado, s: ficha.s }), false);
  assert.deepEqual(frasesDeFichas([{ s: [[7, 'ana', 1], [3, 'jon', 0]] }, inventado, { s: [[7, 'ana', 1]] }]).map((x) => [x.id, x.autor, x.licencia, x.url]), [
    [3, 'jon', 'CC BY 2.0 FR', 'https://tatoeba.org/en/sentences/show/3'],
    [7, 'ana', 'CC0 1.0', 'https://tatoeba.org/en/sentences/show/7']
  ]);
});

test('corpus completo: encuentra una ventana en cualquier sitio del archivo, también entre trozos', (t) => {
  const dir = carpeta(t);
  const escritor = escritorCorpus(dir, (s) => s.toLocaleLowerCase('und'));
  const relleno = 'palabra de relleno sin interés alguno para nadie en absoluto';
  for (let k = 0; k < 120000; k++) escritor.anadir('Latn', `${k} ${relleno}`);
  escritor.anadir('Latn', 'La Aguja está aquí, al final del todo.');
  escritor.anadir('Cyrl', 'Привет всем, это последняя строка файла.');
  escritor.anadir('../x', 'nada');
  escritor.cerrar();
  assert.deepEqual(fs.readdirSync(dir).sort(), ['Cyrl.txt', 'Latn.txt']);
  const latn = rutaCorpus(dir, 'Latn');
  assert.ok(fs.statSync(latn).size > 4 * 1024 * 1024);
  assert.equal(estaEnArchivo(latn, ['no está en ninguna parte', 'la aguja está aquí, al']), true);
  assert.equal(estaEnArchivo(latn, ['0 palabra de relleno sin']), true);
  assert.equal(estaEnArchivo(latn, ['al final del todo.\n']), true);
  assert.equal(estaEnArchivo(latn, ['no está en ninguna parte', 'la aguja estaba allí, al']), false);
  assert.equal(estaEnArchivo(latn, []), false);
  // La línea que cruza el límite del primer trozo.
  const todo = fs.readFileSync(latn, 'utf8');
  const corte = Buffer.from(todo).subarray(4 * 1024 * 1024 - 40, 4 * 1024 * 1024 + 40).toString('utf8').replace(/^�+|�+$/g, '');
  assert.equal(estaEnArchivo(latn, [corte.slice(0, 30), 'zzzzzzzzzzzzzzzzzzzzzz']), true);
  assert.equal(estaEnArchivo(rutaCorpus(dir, 'Cyrl'), ['это последняя строка']), true);
});

// ---------- Enlaces de traducción (spec 18c.1, criterios 555 y 556) ----------

const FIXTURES = path.join(import.meta.dirname, 'fixtures', 'mensajes', 'tatoeba');
const fila = (n, b) => `<a href="${n}">${n}</a>     12-Dec-2026 06:38   ${b}\n`;

test('555. enlaces: listaArchivos añade L-eng, L-spa y L-X solo si el listado los declara con 60 bytes o más', () => {
  assert.equal(MINIMO_ENLACES, 60);
  assert.deepEqual(PIVOTES, ['eng', 'spa', 'fra', 'deu', 'rus', 'ita', 'por', 'epo', 'tur', 'ukr', 'jpn', 'nld']);
  const html =
    fila('lit_sentences_detailed.tsv.bz2', 5000) +
    fila('lit-eng_links.tsv.bz2', 60) +
    fila('lit-spa_links.tsv.bz2', 59) +
    fila('lit-fra_links.tsv.bz2', 3000) +
    fila('lit-lit_links.tsv.bz2', 3000) +
    fila('lit-xyz_links.tsv.bz2', 3000) +
    fila('lit-nld_links.tsv.bz2', 14);
  const listado = leerListado(html, 'lit');
  assert.equal(listado.get('lit-fra_links.tsv.bz2'), 3000);
  const eng = new Map([['eng_sentences_detailed.tsv.bz2', 9000], ['eng-spa_links.tsv.bz2', 99999], ['eng-eng_links.tsv.bz2', 99999]]);
  const lista = listaArchivos(new Map([['lit', listado], ['eng', eng], ['abk', new Map([['abk_sentences_detailed.tsv.bz2', 30], ['abk-eng_links.tsv.bz2', 500]])]]));
  assert.deepEqual(Object.keys(lista).filter((r) => r.includes('_links')), ['tatoeba/lit/lit-eng_links.tsv.bz2', 'tatoeba/lit/lit-fra_links.tsv.bz2', 'tatoeba/eng/eng-spa_links.tsv.bz2']);
  for (const url of Object.values(lista)) assert.ok(url.startsWith(`${BASE_TATOEBA}/per_language/`) && comprobarUrl(url) === url);
  assert.equal(lista['tatoeba/lit/lit-eng_links.tsv.bz2'], 'https://downloads.tatoeba.org/exports/per_language/lit/lit-eng_links.tsv.bz2');
});

test('555. enlaces: la descarga guarda URL, fecha, tamaño y SHA-256, no repite y rechaza más de 200 MB', async (t) => {
  const dir = carpeta(t);
  const enlaces = fs.readFileSync(path.join(FIXTURES, 'lit-eng_links.tsv.bz2'));
  const indice = '<a href="lit/">lit/</a>';
  const detalle = (b) => fila('lit_sentences_detailed.tsv.bz2', 5000) + fila('lit-eng_links.tsv.bz2', b) + fila('lit-spa_links.tsv.bz2', 20);
  const pedidas = [];
  const cuerpos = {
    [`${BASE_TATOEBA}/per_language/`]: indice,
    [`${BASE_TATOEBA}/users_sentences.csv`]: 'x',
    [`${BASE_TATOEBA}/per_language/lit/`]: detalle(100),
    [`${BASE_TATOEBA}/per_language/lit/lit_sentences_detailed.tsv.bz2`]: BZ_A,
    [`${BASE_TATOEBA}/per_language/lit/lit-eng_links.tsv.bz2`]: enlaces
  };
  const pedir = async (url, opciones) => {
    pedidas.push(url);
    assert.equal(opciones.redirect, 'error');
    assert.ok(Object.hasOwn(cuerpos, url), `URL inesperada ${url}`);
    return new Response(cuerpos[url]);
  };
  const r1 = await descargarTatoeba(dir, { pedir, pausaMs: 0, fecha: '2026-12-19' });
  assert.deepEqual(r1, { nuevos: 5, repetidos: 0 });
  const entrada = leerManifiesto(dir).archivos['tatoeba/lit/lit-eng_links.tsv.bz2'];
  assert.deepEqual(entrada, {
    url: `${BASE_TATOEBA}/per_language/lit/lit-eng_links.tsv.bz2`,
    fecha: '2026-12-19',
    bytes: enlaces.length,
    sha256: createHash('sha256').update(enlaces).digest('hex')
  });
  assert.ok(!pedidas.some((u) => u.includes('lit-spa')), 'lit-spa de 20 bytes no se baja');
  const n = pedidas.length;
  assert.deepEqual(await descargarTatoeba(dir, { pedir, pausaMs: 0 }), { nuevos: 0, repetidos: 5 });
  assert.equal(pedidas.length, n, 'con la misma huella no se baja nada');
  const grande = async (url) => new Response(cuerpos[url], url.endsWith('lit-eng_links.tsv.bz2') ? { headers: { 'content-length': String(TAMANO_MAXIMO + 1) } } : {});
  const dir2 = carpeta(t);
  await assert.rejects(descargarTatoeba(dir2, { pedir: grande, pausaMs: 0 }), /tamaño/);
});

test('556. leerEnlaces: dos columnas enteras; formato distinto y CRC roto son error', (t) => {
  assert.deepEqual([...leerEnlaces(path.join(FIXTURES, 'lit-eng_links.tsv.bz2'))], [[1000001, 2000001], [1000002, 2000002], [1000003, 2000002]]);
  for (const f of ['tres-columnas', 'con-texto', 'id-cero']) {
    assert.throws(() => [...leerEnlaces(path.join(FIXTURES, `${f}.tsv.bz2`), 'lit-eng')], /Enlaces de Tatoeba lit-eng: ha cambiado su formato/);
  }
  assert.throws(() => [...leerEnlaces(path.join(FIXTURES, 'tres-columnas.tsv.bz2'))], /Enlaces de Tatoeba tres-columnas\.tsv\.bz2: ha cambiado su formato/);
  const roto = Buffer.from(fs.readFileSync(path.join(FIXTURES, 'lit-eng_links.tsv.bz2')));
  roto[roto.length - 12] ^= 1;
  const ruta = path.join(carpeta(t), 'lit-eng_links.tsv.bz2');
  fs.writeFileSync(ruta, roto);
  assert.throws(() => [...leerEnlaces(ruta)], /bzip2 no válido/);
});
