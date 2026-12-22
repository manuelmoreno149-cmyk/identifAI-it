// `npm run validar` con Mensaje interceptado (spec 17.9 y 21.2.4, criterios 513 y 644). Raíces temporales con datos sintéticos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { validarMensajes } from '../herramientas/mensajes-validar.mjs';
import { validar } from '../herramientas/validar.mjs';
import { ofuscarTextoMensaje, ofuscarFichaMensaje, ofuscarTraduccionMensaje, ofuscarPistaMensaje, rutaFuenteMensaje } from '../js/mensaje.js';

const CERO = () => 0;
const CLAVE = 'AAECAwQF';
const MAPA = { version: 1, fuente: 'Prueba', escala: 100, paises: { LT: [[[2000, 5400, 600, 0, 0, 200]]] } };
const iso = (k) => `q${String.fromCharCode(97 + Math.floor(k / 26), 97 + (k % 26))}`;
const textoDe = (n, i) => `Mensaje sintetico numero ${n} posicion ${i} de prueba: ${'palabra corta '.repeat(6)}fin.`;
const idDe = (n, i) => `z${String(n).padStart(5, '0')}xx${String(i).padStart(2, '0')}`;

// Los dos primeros de cada día son inventados según `inventados`; los reales usan idiomas distintos (k = idioma).
// Desde el n.º 4 (días v3) los mensajes son reales con origen (c[0]) y llevan pista.
const ORIGEN = [55.17, 23.91, 250];
const PISTA = { v: 1, c: [55.5, 24], r: 2000 };
function mensaje(n, i, { inventado = false, k = (n - 1) * 5 + i, pais = 'LT', texto = null, traduccion = null, frases = false, origen = false } = {}) {
  const ficha = inventado
    ? { v: 1, t: 1, i: null, u: null, art: null, l: null, a: 'Latn', p: [], c: [], x: { en: `Invented note ${n}-${i}.`, es: `Nota inventada ${n}-${i}.` }, m: [iso(k)] }
    : frases
      ? { v: 2, t: 0, i: iso(k), s: [[1000 + k, 'autor_x', 0]], l: { en: 'Name', es: 'Nombre' }, a: 'Latn', p: [pais], c: origen ? [ORIGEN] : [], x: null, m: null }
      : { v: 1, t: 0, i: iso(k), u: iso(k), art: 1, l: { en: 'Name', es: 'Nombre' }, a: 'Latn', p: [pais], c: origen ? [ORIGEN] : [], x: null, m: null };
  return { texto: texto ?? textoDe(n, i), fuente: idDe(n, i), ficha, ...(traduccion ? { traduccion } : {}) };
}

function raizCon(t, { dias = 2, cambiar = () => ({}), mapa = MAPA, banco = true, pistas = () => PISTA } = {}) {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'mvalidar-'));
  t.after(() => fs.rmSync(raiz, { recursive: true, force: true }));
  const escribe = (rel, texto) => {
    fs.mkdirSync(path.dirname(path.join(raiz, rel)), { recursive: true });
    fs.writeFileSync(path.join(raiz, rel), texto);
  };
  if (mapa) escribe('data/mapa.json', JSON.stringify(mapa));
  const usos = [];
  const idiomas = {};
  for (let n = 1; n <= dias; n++) {
    const v3 = n >= 4;
    const cinco = Array.from({ length: 5 }, (_, i) => mensaje(n, i, v3 ? { frases: true, ...cambiar(n, i), origen: true } : cambiar(n, i)));
    escribe(
      `data/mensajes/${n}.json`,
      JSON.stringify({
        version: v3 ? 3 : 2,
        n,
        clave: CLAVE,
        textos: cinco.map((m, i) => ofuscarTextoMensaje({ fuente: m.fuente, texto: m.texto }, CLAVE, n, i, CERO)),
        fichas: cinco.map((m, i) => ofuscarFichaMensaje(m.ficha, CLAVE, n, i, CERO)),
        traducciones: cinco.map((m, i) => ofuscarTraduccionMensaje(m.traduccion ?? { v: 1, en: null, es: null }, CLAVE, n, i, CERO)),
        ...(v3 ? { pistas: cinco.map((_, i) => ofuscarPistaMensaje(pistas(n, i), CLAVE, n, i, CERO)) } : {})
      })
    );
    cinco.forEach((m, i) => {
      escribe(rutaFuenteMensaje(m.fuente), 'woff2');
      const f = m.ficha;
      if (f.t === 0) idiomas[f.i] = { grupo: f.i, dificultad: ['facil', 'media', 'dificil'][i % 3] };
      usos.push({ n, i, t: f.t, fuente: m.fuente, ...(f.t === 0 ? { idioma: f.i, grupo: f.i } : { mezcla: f.m }) });
    });
  }
  if (dias > 0) escribe('fonts/OFL-noto.txt', 'OFL');
  if (banco && dias > 0) escribe('privado/mensajes/banco.json', JSON.stringify({ version: 1, idiomas, usos }));
  return { raiz, escribe };
}

// Con datos publicados hace falta una fecha de lanzamiento (18.11.4, punto 1): las pruebas usan una lejana salvo que digan otra.
const correr = (raiz, extra = {}) => validarMensajes({ raiz, git: false, lanzamientoMensaje: fs.existsSync(path.join(raiz, 'data', 'mensajes')) ? '2999-01-01' : null, ...extra });
const unError = (r, patron) => assert.ok(r.errores.some((e) => patron.test(e)), `${patron}: ${r.errores.join(' | ') || 'sin errores'}`);
const sinSecretos = (r) => assert.ok(![...r.errores, ...r.avisos].some((e) => /sintetico|Nota inventada|Invented note|Nombre|qa[a-z]/.test(e)), r.errores.join(' | '));

test('513 sin datos de mensajes todo es válido; con datos correctos, también con --estricto', (t) => {
  const vacia = raizCon(t, { dias: 0, mapa: null });
  assert.deepEqual(correr(vacia.raiz, { estricto: true }), { errores: [], avisos: [], total: 0 });
  const bien = raizCon(t, { cambiar: (n, i) => ({ inventado: i === 4 }) });
  const r = correr(bien.raiz, { estricto: true });
  assert.deepEqual(r.errores, []);
  assert.equal(r.total, 2);
});

test('513 nombres, huecos de n, bloques rotos, mapa, países, inventados y fuentes', (t) => {
  const { raiz, escribe } = raizCon(t, { cambiar: (n, i) => ({ inventado: n === 2 && i < 3, pais: n === 1 && i === 0 ? 'ZZ' : 'LT' }) });
  let r = correr(raiz);
  unError(r, /n\.º 2: tiene 3 inventados/);
  unError(r, /n\.º 1\.1: la zona tiene un país que no está/);

  const dos = path.join(raiz, 'data/mensajes/2.json');
  const obj = JSON.parse(fs.readFileSync(dos, 'utf8'));
  escribe('data/mensajes/2.json', JSON.stringify({ ...obj, textos: [obj.textos[1], obj.textos[0], ...obj.textos.slice(2)] }));
  unError(correr(raiz), /n\.º 2\.1: el texto no se puede descifrar/);
  escribe('data/mensajes/2.json', JSON.stringify({ ...obj, n: 3 }));
  unError(correr(raiz), /2\.json: no cumple la estructura/);
  escribe('data/mensajes/4.json', JSON.stringify(obj));
  escribe('data/mensajes/01.json', '{}');
  r = correr(raiz);
  unError(r, /falta el n\.º 3/);
  unError(r, /01\.json: solo puede haber archivos n\.json/);
  sinSecretos(r);

  const otra = raizCon(t);
  fs.rmSync(path.join(otra.raiz, rutaFuenteMensaje(idDe(1, 2))));
  fs.rmSync(path.join(otra.raiz, 'fonts/OFL-noto.txt'));
  otra.escribe('fonts/mensajes/abcfakexyz.woff2', 'x');
  otra.escribe('data/mapa.json', '{"version":2}');
  r = correr(otra.raiz);
  unError(r, /n\.º 1\.3: falta su fuente/);
  unError(r, /Falta fonts\/OFL-noto\.txt/);
  unError(r, /abcfakexyz\.woff2: el nombre contiene "fake"/);
  unError(r, /mapa\.json no cumple/);
  fs.rmSync(path.join(otra.raiz, 'data/mapa.json'));
  unError(correr(otra.raiz), /Falta data\/mapa\.json/);
});

test('513 idioma repetido a 44 números es error y a 45 no', (t) => {
  for (const [salto, falla] of [[44, true], [45, false]]) {
    const { raiz } = raizCon(t, { dias: salto + 1, cambiar: (n, i) => (n === salto + 1 && i === 0 ? { k: 0 } : {}) });
    const r = correr(raiz, { estricto: true });
    assert.equal(r.errores.some((e) => /repite un idioma del n\.º 1/.test(e)), falla, `salto ${salto}: ${r.errores.join(' | ')}`);
    if (!falla) assert.deepEqual(r.errores, []);
  }
});

test('513 texto o nota en claro en una página, y privado/ en git', (t) => {
  const { raiz, escribe } = raizCon(t, { cambiar: (n, i) => ({ inventado: i === 4 }) });
  escribe('es/index.html', `<p>${textoDe(1, 2)}</p>`);
  escribe('js/x.js', '// Nota inventada 2-4.');
  escribe('data/otro.json', JSON.stringify({ a: textoDe(2, 0).slice(0, 60) }));
  let r = correr(raiz);
  unError(r, /es\/index\.html: contiene en claro el texto del mensaje n\.º 1\.3/);
  unError(r, /js\/x\.js: contiene en claro la nota del mensaje n\.º 2\.5/);
  unError(r, /data\/otro\.json: contiene en claro el texto del mensaje n\.º 2\.1/);
  sinSecretos(r);
  execFileSync('git', ['init', '-q'], { cwd: raiz });
  execFileSync('git', ['add', '-f', 'privado/mensajes/banco.json'], { cwd: raiz });
  r = validarMensajes({ raiz });
  unError(r, /privado\/ o capturas\/ rastreados/);
});

test('513 --estricto: usos que no coinciden, grupo repetido, fuente huérfana y banco ausente', (t) => {
  const { raiz, escribe } = raizCon(t);
  const rutaBanco = path.join(raiz, 'privado/mensajes/banco.json');
  const banco = JSON.parse(fs.readFileSync(rutaBanco, 'utf8'));
  banco.usos[3].fuente = 'zzzzzzzzzz';
  banco.usos.push({ n: 9, i: 0, t: 0, idioma: 'qzz' });
  banco.idiomas[iso(5)].grupo = iso(0);
  escribe('privado/mensajes/banco.json', JSON.stringify(banco));
  escribe('fonts/mensajes/huerfffffa.woff2', 'x');
  assert.deepEqual(correr(raiz).errores, []);
  const r = correr(raiz, { estricto: true });
  unError(r, /n\.º 1\.4: no coincide con los usos/);
  unError(r, /usos del n\.º 9, que no está publicado/);
  unError(r, /repite un grupo de idiomas del n\.º 1/);
  unError(r, /fuente huérfana/);
  sinSecretos(r);
  fs.rmSync(rutaBanco);
  unError(correr(raiz, { estricto: true }), /Falta privado\/mensajes\/banco\.json/);
});

test('513 tras el lanzamiento, cada fecha de calendario o facts tiene su mensaje', (t) => {
  const { raiz } = raizCon(t);
  const dias = [1, 2, 3, 4, 5].map((n) => ({ n }));
  const base = { lanzamiento: '2030-01-01', dias: dias.slice(0, 4), diasFact: dias };
  assert.deepEqual(correr(raiz, { ...base, lanzamientoMensaje: null }).errores, ['Mensaje interceptado no tiene fecha de lanzamiento: data/mensajes/ y fonts/mensajes/ no se publican todavía.'], 'sin lanzamiento de Mensaje no se exige ningún día');
  assert.deepEqual(correr(raiz, base).errores, [], 'con un lanzamiento lejano no se exige ningún día');
  const r = correr(raiz, { ...base, lanzamientoMensaje: '2030-01-02' });
  assert.deepEqual(r.errores, ['Mensaje n.º 3 sin datos: ejecuta npm run mensajes.', 'Mensaje n.º 4 sin datos: ejecuta npm run mensajes.']);
});

test('513 validar incluye las comprobaciones de Mensaje interceptado', async (t) => {
  const { raiz } = raizCon(t, { cambiar: (n, i) => ({ inventado: i < 3 }) });
  const r = await validar({ raiz, git: false, lanzamientoMensaje: '2999-01-01' });
  assert.ok(r.errores.some((e) => /n\.º 1: tiene 3 inventados/.test(e)));
  assert.ok(r.informe.includes('Días de Mensaje interceptado: 2.'));
});

test('599 un real de menos de 100 grafemas necesita traducción completa; el resto no', (t) => {
  const corto = 'Ochenta grafemas de texto sintetico para comprobar la regla de la traduccion ok.';
  assert.ok(corto.length >= 60 && corto.length < 100);
  const largo = `${corto} ${corto}`;
  const tr = (n) => ({ v: 1, en: [['Some words in English.', 5000 + n, 'autor_en', 0, null]], es: [['Unas palabras en espanol.', 6000 + n, 'autor_es', 0, null]] });
  const caso = (opciones) => raizCon(t, { dias: 1, cambiar: (n, i) => (i === 0 ? { frases: true, ...opciones(n, i) } : { inventado: i === 4 }) });
  // Sin traducción: error.
  unError(correr(caso(() => ({ texto: corto })).raiz), /posición 1: texto de menos de 100 grafemas sin traducción completa/);
  // Solo una lengua: error.
  unError(correr(caso((n) => ({ texto: corto, traduccion: { ...tr(n), es: null } })).raiz), /sin traducción completa/);
  // Legible en las dos: sin error.
  assert.deepEqual(correr(caso((n) => ({ texto: corto, traduccion: tr(n) })).raiz).errores, []);
  // Largo sin traducción: sin error.
  assert.deepEqual(correr(caso(() => ({ texto: largo })).raiz).errores, []);
  // Inventado corto: sin error.
  const inv = raizCon(t, { dias: 1, cambiar: (n, i) => (i === 4 ? { inventado: true, texto: corto } : {}) });
  assert.deepEqual(correr(inv.raiz).errores, []);
  // Traducción con el id de una frase de la ficha: no corresponde.
  unError(correr(caso((n) => ({ texto: largo, traduccion: { ...tr(n), en: tr(n).en.map((e) => [e[0], 1000, ...e.slice(2)]) } })).raiz), /no corresponde a su ficha/);
});

test('644 días v3 desde el n.º 4: pista que corresponde a su ficha, sin inventados y versión 3 obligatoria', (t) => {
  const bien = raizCon(t, { dias: 4 });
  assert.deepEqual(correr(bien.raiz, { estricto: true }).errores, []);

  // Versión 2 en un n >= 4.
  const v2 = raizCon(t, { dias: 4 });
  const dia = JSON.parse(fs.readFileSync(path.join(v2.raiz, 'data/mensajes/4.json'), 'utf8'));
  const { pistas, ...sin } = dia;
  v2.escribe('data/mensajes/4.json', JSON.stringify({ ...sin, version: 2 }));
  unError(correr(v2.raiz), /n.º 4: versión 2 desde el n.º 4/);

  // Ficha con t: 1 en un día v3.
  const inv = raizCon(t, { dias: 4, cambiar: (n, i) => (n === 4 && i === 2 ? { inventado: true } : {}) });
  unError(correr(inv.raiz), /n.º 4.3: un día de la versión 3 \(o desde el n.º 4\) no puede tener inventados/);

  // Pista a más de 1.201 km del origen: error, sin imprimir el centro.
  const lejos = raizCon(t, { dias: 4, pistas: (n, i) => (n === 4 && i === 1 ? { v: 1, c: [40.11, 23.91], r: 2000 } : PISTA) });
  const r = correr(lejos.raiz);
  unError(r, /n.º 4.2: la pista no contiene el origen de su idioma/);
  assert.ok(![...r.errores, ...r.avisos].some((e) => /40.11|55.5|23.91/.test(e)));

  // Bloque de pista roto.
  const roto = raizCon(t, { dias: 4 });
  const d4 = JSON.parse(fs.readFileSync(path.join(roto.raiz, 'data/mensajes/4.json'), 'utf8'));
  roto.escribe('data/mensajes/4.json', JSON.stringify({ ...d4, pistas: [d4.textos[0].slice(0, 64), ...d4.pistas.slice(1)] }));
  unError(correr(roto.raiz), /n.º 4.1: la pista no se puede descifrar/);

  // Días heredados (n.º 1 a 3) con 0 a 2 inventados: válidos.
  const heredado = raizCon(t, { dias: 3, cambiar: (n, i) => ({ inventado: i < 2 }) });
  assert.deepEqual(correr(heredado.raiz, { estricto: true }).errores, []);

  // Estricto: un uso retirado (día rehecho) ya no cuenta, pero veta su frase y su fuente.
  const rehecho = raizCon(t, { dias: 4 });
  const rutaBanco = path.join(rehecho.raiz, 'privado/mensajes/banco.json');
  const banco = JSON.parse(fs.readFileSync(rutaBanco, 'utf8'));
  banco.usos.push({ n: 4, i: 0, t: 0, idioma: 'qzz', grupo: 'qzz', fuente: 'zzzzzzzzzz', retirado: true, frases: [1000 + 15] });
  rehecho.escribe('privado/mensajes/banco.json', JSON.stringify(banco));
  const vetada = correr(rehecho.raiz, { estricto: true });
  unError(vetada, /n.º 4.1: usa una frase de un día retirado/);
  assert.ok(!vetada.errores.some((e) => /no coincide con los usos|que no está publicado/.test(e)));
});
