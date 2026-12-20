// Propuesta, revisión y publicación de Mensaje interceptado (spec 17.6.4 y 17.8, criterios 510 a 512).
// Banco sintético en una raíz temporal; sin red y sin descargas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ejecutar, rutas } from '../herramientas/mensajes.mjs';
import { LISTA_REVISION_MENSAJES, escapar } from '../herramientas/mensajes-revision.mjs';
import { CAMBIADA } from '../herramientas/mensajes-propuesta.mjs';
import { azarDe } from '../herramientas/mensajes-azar.mjs';
import { desofuscarTextoMensaje, desofuscarFichaMensaje, desofuscarTraduccionMensaje, traduccionCorresponde, validarDiaMensajes, validarMapa } from '../js/mensaje.js';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const FUENTE = fs.readFileSync(path.join(REPO, 'fonts', 'special-elite-400.woff2'));
const noto = { cubre: () => true, leer: () => FUENTE, licencia: () => 'Copyright de prueba\n' };
const PROHIBIDAS = /real|ia|ai|fake|dato|bulo|falso|falsa|verdadero|verdadera/;

const letras = (k) => String.fromCharCode(97 + (Math.floor(k / 26) % 26), 97 + (k % 26));
const silabas = ['ka', 'lo', 'mi', 'su', 'ten', 'ar', 'po', 'ne', 'ri', 'du', 'ba', 'ge', 'wo', 'zu', 'fe', 'vy'];

function frases(semilla, cuantas) {
  const azar = azarDe(semilla);
  const uno = () => silabas[Math.floor(azar() * silabas.length)];
  const palabra = () => Array.from({ length: 1 + Math.floor(azar() * 3) }, uno).join('');
  return Array.from({ length: cuantas }, () => {
    const f = Array.from({ length: 5 + Math.floor(azar() * 6) }, palabra).join(' ');
    return `${f[0].toUpperCase()}${f.slice(1)}.`;
  });
}

// 90 grupos: 10 fáciles, 60 medios y 20 difíciles.
function bancoDePrueba() {
  const idiomas = {};
  for (let k = 0; k < 90; k++) {
    const iso = `q${letras(k)}`;
    const f = frases(iso, 60);
    const parrafos = Array.from({ length: 30 }, (_, j) => `${f[2 * j]} ${f[2 * j + 1]}`);
    const dificultad = k < 10 ? 'facil' : k < 70 ? 'media' : 'dificil';
    idiomas[iso] = {
      grupo: iso,
      nombre: { en: `Zyqlang ${letras(k)} <b>`, es: `Zyqlengua ${letras(k)} & co` },
      familia: null,
      dificultad,
      dificultad_auto: dificultad,
      elegible: true,
      paises: ['LT'],
      circulos: [[54.5, 24.5, 250]],
      avisos: [],
      corpus: [{ u: iso, alfabeto: 'Latn', parrafos }],
      fragmentos: [0, 1, 2, 3].map((j) => {
        const texto = parrafos.slice(j * 2, j * 2 + 2).join(' ').slice(0, 150).replace(/ [^ ]*$/, '').replace(/\.?$/, '.');
        const base = 3000000 + k * 10 + j;
        const en = [[`Translation ${base}.`, base + 5000000, 'autor_en', 0, null]];
        const es = [[`Traduccion ${base}.`, base + 6000000, 'autor_es', 1, ['eng', base + 5000000]]];
        const traducciones = [{ en, es }, { en, es: null }, { en: null, es: null }, { en: null, es: null }][j];
        return { id: `${iso}-${j}`, u: iso, art: 1 + (j % 3), alfabeto: 'Latn', texto, grafemas: texto.length, frases: [{ id: base, autor: 'autor_x', cc0: false }], traducciones, rango: [0, 2, 4, 4][j] };
      })
    };
  }
  return { version: 1, idiomas, usos: [] };
}

const BANCO = bancoDePrueba();

function raizNueva(t) {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'mensaje-'));
  t.after(() => fs.rmSync(raiz, { recursive: true, force: true }));
  const r = rutas(raiz);
  fs.mkdirSync(r.privado, { recursive: true });
  fs.mkdirSync(path.join(raiz, 'data'), { recursive: true });
  fs.writeFileSync(r.banco, `${JSON.stringify(BANCO)}\n`);
  fs.copyFileSync(path.join(REPO, 'data', 'mapa.json'), r.mapa);
  return { raiz, r };
}

const leer = (ruta) => JSON.parse(fs.readFileSync(ruta, 'utf8'));
const orden = (raiz, argv, extra = {}) => ejecutar(argv, { raiz, noto, semilla: 'semilla de prueba', ...extra });
const bien = async (raiz, argv, extra) => {
  const r = await orden(raiz, argv, extra);
  assert.equal(r.codigo, 0, r.mensajes.join('\n'));
  return r.mensajes.join('\n');
};

// Todos los archivos de la raíz salvo capturas/, con su contenido.
function foto(raiz, dir = raiz, fotos = {}) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const ruta = path.join(dir, e.name);
    if (dir === raiz && e.name === 'capturas') continue;
    if (e.isDirectory()) foto(raiz, ruta, fotos);
    else fotos[path.relative(raiz, ruta)] = fs.readFileSync(ruta).toString('base64');
  }
  return fotos;
}

// Cadenas que no pueden salir por consola ni en claro en data/mensajes/.
function secretos(propuesta) {
  const largas = [];
  const codigos = [];
  for (const m of propuesta.dias.flatMap((d) => d.mensajes)) {
    largas.push(m.texto.slice(0, 20));
    if (m.t === 0) {
      largas.push(m.ficha.l.en, m.ficha.l.es);
      codigos.push(m.idioma, ...m.ficha.p);
    } else {
      largas.push(m.ficha.x.en, m.ficha.x.es);
      codigos.push(...m.mezcla);
    }
  }
  return { largas, codigos };
}

test('510 flujo: propuesta, pendiente, huella, --descartar y --revisado publican lo revisado', async (t) => {
  const { raiz, r } = raizNueva(t);
  const consola = [];
  consola.push(await bien(raiz, ['--dias=3']));
  const primera = leer(r.propuesta);
  assert.deepEqual([primera.desde, primera.hasta, primera.dias.length], [1, 3, 3]);
  assert.equal(fs.readdirSync(r.fuentesPropuesta).length, 15);
  assert.equal(fs.existsSync(r.mensajes), false, 'proponer no publica');

  const pendiente = await orden(raiz, ['--dias=3']);
  assert.equal(pendiente.codigo, 1);
  assert.match(pendiente.mensajes[0], /^ERROR: Hay una propuesta pendiente \(n\.º 1–3\): publícala con --revisado/);
  assert.equal((await orden(raiz, [])).codigo, 1);
  consola.push(await bien(raiz, ['--nueva', '--dias=3']));

  // --descartar solo cambia esa posición y respeta tipo y hueco.
  const antes = leer(r.propuesta);
  consola.push(await bien(raiz, ['--descartar=2.3']));
  const despues = leer(r.propuesta);
  antes.dias.forEach((d, i) =>
    d.mensajes.forEach((m, j) => {
      const otro = despues.dias[i].mensajes[j];
      if (d.n === 2 && j === 2) {
        assert.notEqual(otro.texto, m.texto);
        assert.notEqual(otro.fuente.id, m.fuente.id);
        assert.equal(otro.t, m.t);
        if (m.t === 0) assert.notEqual(otro.grupo, m.grupo);
      } else assert.deepEqual(otro, m);
    })
  );
  assert.notEqual(despues.huella, antes.huella);
  assert.equal(fs.readdirSync(r.fuentesPropuesta).length, 15);
  assert.equal((await orden(raiz, ['--descartar=9.1'])).codigo, 1);
  assert.equal((await orden(raiz, ['--descartar=1.6'])).codigo, 1);

  // Cambiar un carácter de la propuesta o de una fuente: error y nada escrito.
  const original = fs.readFileSync(r.propuesta, 'utf8');
  const texto = despues.dias[0].mensajes[0].texto;
  fs.writeFileSync(r.propuesta, original.replace(texto, `X${texto.slice(1)}`));
  const sinCambios = foto(raiz);
  const uno = await orden(raiz, ['--revisado']);
  assert.deepEqual([uno.codigo, uno.mensajes], [1, [`ERROR: ${CAMBIADA}`]]);
  assert.deepEqual(foto(raiz), sinCambios);
  fs.writeFileSync(r.propuesta, original);
  const fuente = path.join(r.fuentesPropuesta, `${despues.dias[1].mensajes[1].fuente.id}.woff2`);
  const bytes = fs.readFileSync(fuente);
  fs.writeFileSync(fuente, Buffer.concat([bytes, Buffer.from([0])]));
  const dos = await orden(raiz, ['--revisado']);
  assert.deepEqual([dos.codigo, dos.mensajes], [1, [`ERROR: ${CAMBIADA}`]]);
  assert.equal(fs.existsSync(r.mensajes), false);
  fs.writeFileSync(fuente, bytes);

  const salida = await bien(raiz, ['--revisado']);
  consola.push(salida);
  assert.ok(LISTA_REVISION_MENSAJES.every((x) => salida.includes(x)));
  assert.match(salida, /Mensajes: publicados 3 días \(n\.º 1–3\)\. Ejecuta npm run validar\./);
  assert.equal(fs.existsSync(r.propuesta), false);
  assert.deepEqual(fs.readdirSync(r.fuentesPropuesta), []);
  assert.equal(validarMapa(leer(r.mapa)), true);
  assert.equal(fs.readFileSync(path.join(raiz, 'fonts', 'OFL-noto.txt'), 'utf8').includes('Copyright de prueba'), true);
  const banco = leer(r.banco);
  assert.equal(banco.usos.length, 15);
  for (const d of despues.dias) {
    const dia = leer(path.join(r.mensajes, `${d.n}.json`));
    assert.equal(validarDiaMensajes(dia, d.n), true);
    d.mensajes.forEach((m, i) => {
      assert.deepEqual(desofuscarTraduccionMensaje(dia.traducciones[i], dia.clave, d.n, i), m.traduccion);
      assert.deepEqual(desofuscarTextoMensaje(dia.textos[i], dia.clave, d.n, i), { fuente: m.fuente.id, texto: m.texto });
      assert.deepEqual(desofuscarFichaMensaje(dia.fichas[i], dia.clave, d.n, i), m.ficha);
      const woff2 = fs.readFileSync(path.join(raiz, 'fonts', 'mensajes', `${m.fuente.id}.woff2`));
      assert.equal(woff2.length, m.fuente.bytes);
      const uso = banco.usos.find((u) => u.n === d.n && u.i === i);
      assert.deepEqual([uso.t, uso.fuente, uso.idioma ?? null], [m.t, m.fuente.id, m.idioma ?? null]);
    });
  }

  // Nunca reescribe un día publicado: ni con la propuesta antigua ni con una nueva.
  const publicados = foto(path.join(raiz, 'data'));
  fs.writeFileSync(r.propuesta, original);
  for (const m of despues.dias.flatMap((d) => d.mensajes)) fs.writeFileSync(path.join(r.fuentesPropuesta, `${m.fuente.id}.woff2`), fs.readFileSync(path.join(raiz, 'fonts', 'mensajes', `${m.fuente.id}.woff2`)));
  const tres = await orden(raiz, ['--revisado']);
  assert.equal(tres.codigo, 1);
  assert.match(tres.mensajes[0], /usa --nueva/);
  consola.push(await bien(raiz, ['--nueva', '--dias=2']));
  assert.deepEqual([leer(r.propuesta).desde, leer(r.propuesta).hasta], [4, 5]);
  consola.push(await bien(raiz, ['--revisado']));
  assert.deepEqual(foto(path.join(raiz, 'data'))[path.join('mensajes', '1.json')], publicados[path.join('mensajes', '1.json')]);

  // 512: sin fugas en lo publicado ni en la consola.
  const todo = { dias: [...despues.dias] };
  const { largas, codigos } = secretos(todo);
  for (const d of despues.dias) {
    const crudo = fs.readFileSync(path.join(r.mensajes, `${d.n}.json`), 'utf8');
    const dia = JSON.parse(crudo);
    assert.deepEqual(Object.keys(dia).sort(), ['clave', 'fichas', 'n', 'textos', 'traducciones', 'version']);
    const decodificado = [...dia.textos, ...dia.fichas].map((x) => Buffer.from(x, 'base64').toString('utf8')).join('\n');
    for (const s of largas) assert.ok(!crudo.includes(s) && !decodificado.includes(s), s);
    for (const c of codigos) assert.ok(!crudo.includes(`"${c}"`) && !decodificado.includes(`"${c}"`), c);
  }
  const salidas = [...consola, ...pendiente.mensajes, ...uno.mensajes, ...tres.mensajes].join('\n');
  for (const s of [...largas, ...codigos.filter((c) => c.length === 3), 'Zyqlang', 'Zyqlengua', 'LT ', 'Invented text', 'Texto inventado:', '3-gramas']) {
    assert.ok(!salidas.includes(s), `la consola muestra: ${s}`);
  }
});

test('510 sin fecha de lanzamiento no propone; opciones no válidas', async (t) => {
  const { raiz, r } = raizNueva(t);
  const salida = await bien(raiz, []);
  assert.match(salida, /no tiene fecha de lanzamiento: nada que proponer \(usa --dias=K o --ejemplo\)/);
  assert.equal(fs.existsSync(r.propuesta), false);
  for (const argv of [['--dias=61'], ['--dias=0'], ['--ejemplo', '--revisado'], ['--ejemplo', '--descartar=1.1'], ['--descartar=1'], ['--revisado', '--nueva'], ['--otra']]) {
    assert.equal((await orden(raiz, argv)).codigo, 1, argv.join(' '));
  }
  assert.equal((await orden(raiz, ['--revisado'])).codigo, 1);
});

test('511 --ejemplo: 7 días y la página, sin tocar datos, fuentes, banco ni propuesta', async (t) => {
  const { raiz, r } = raizNueva(t);
  await bien(raiz, ['--dias=1']);
  await bien(raiz, ['--revisado']);
  await bien(raiz, ['--dias=2']);
  const antes = foto(raiz);
  const salida = await bien(raiz, ['--ejemplo']);
  assert.match(salida, /PRUEBA/);
  assert.equal(salida.split('\n').filter((l) => /^Mensaje n\.º \d: \d reales \([FMD, ]+\) y \d inventados?$/.test(l)).length, 7);
  assert.deepEqual(foto(raiz), antes);
  const html = fs.readFileSync(path.join(r.ejemplo, 'revision.html'), 'utf8');
  const propuesta = leer(path.join(r.ejemplo, 'propuesta.json'));
  assert.deepEqual(propuesta.dias.map((d) => d.n), [1, 2, 3, 4, 5, 6, 7]);
  assert.ok(html.includes(propuesta.huella.slice(0, 12)));
  assert.equal(html.match(/<article>/g).length, 35);
  assert.equal(html.match(/@font-face/g).length, 35);
  assert.ok(LISTA_REVISION_MENSAJES.every((x) => html.includes(escapar(x))));
  assert.ok(!/<script|https?:\/\/|<link|<img|<iframe/.test(html), 'sin JS ni peticiones externas');
  // 600: la página de revisión enseña grafemas, frases, estado de la traducción, cada frase traducida y los puntos nuevos.
  assert.equal(LISTA_REVISION_MENSAJES.length, 9);
  assert.ok(html.includes('<table class="traduccion">'));
  assert.match(html, /Reales legibles en inglés y en español: \d+ de \d+/);
  assert.match(html, /\d+ grafemas, 1 frase/);
  assert.match(html, /Traducción<\/dt>\s*<dd>(completa|solo|sin traducción|ya en)/);
  assert.ok(/#\d+ de autor_en \(/.test(html) && html.includes('por cadena, vía eng n.º'));
  assert.match(html, /Español tal como lo verá el jugador/);
  assert.ok(!html.includes('<b>') && html.includes('&lt;b&gt;'), 'todo texto va escapado');
  // El ejemplo es repetible: misma semilla y mismo banco.
  await bien(raiz, ['--ejemplo']);
  assert.deepEqual(
    leer(path.join(r.ejemplo, 'propuesta.json')).dias.map((d) => d.mensajes.map((m) => m.texto)),
    propuesta.dias.map((d) => d.mensajes.map((m) => m.texto))
  );
});

test('512 los id de fuente son aleatorios y sin palabras prohibidas', async (t) => {
  const { raiz, r } = raizNueva(t);
  const ids = async (semilla) => {
    await bien(raiz, ['--nueva', '--dias=4'], { semilla });
    return leer(r.propuesta).dias.flatMap((d) => d.mensajes.map((m) => m.fuente.id));
  };
  const a = await ids('misma');
  const b = await ids('misma');
  const c = await ids('otra');
  assert.equal(new Set([...a, ...b, ...c]).size, a.length + b.length + c.length);
  for (const id of [...a, ...b, ...c]) {
    assert.match(id, /^[a-z0-9]{10}$/);
    assert.ok(!PROHIBIDAS.test(id), id);
  }
});

test('537 --ejemplo escribe el lote de prueba del juego (data/mensajes y fonts/mensajes)', async (t) => {
  const { raiz, r } = raizNueva(t);
  await bien(raiz, ['--dias=1']);
  await bien(raiz, ['--revisado']);
  const antes = foto(raiz);
  const salida = await bien(raiz, ['--ejemplo']);
  assert.match(salida, /^Lote de prueba: 7 días en capturas\/mensajes\/ejemplo\/ \(data\/mensajes y fonts\/mensajes\)\./m);
  const propuesta = leer(path.join(r.ejemplo, 'propuesta.json'));
  const dirDatos = path.join(r.ejemplo, 'data', 'mensajes');
  const dirFuentes = path.join(r.ejemplo, 'fonts', 'mensajes');
  assert.deepEqual(fs.readdirSync(dirDatos).sort(), [1, 2, 3, 4, 5, 6, 7].map((n) => `${n}.json`));
  const ids = propuesta.dias.flatMap((d) => d.mensajes.map((m) => m.fuente.id));
  assert.equal(ids.length, 35);
  assert.deepEqual(fs.readdirSync(dirFuentes).sort(), ids.map((id) => `${id}.woff2`).sort());
  const claves = new Set();
  for (const d of propuesta.dias) {
    const dia = leer(path.join(dirDatos, `${d.n}.json`));
    assert.ok(validarDiaMensajes(dia, d.n));
    claves.add(dia.clave);
    d.mensajes.forEach((m, i) => {
      assert.deepEqual(desofuscarTextoMensaje(dia.textos[i], dia.clave, d.n, i), { fuente: m.fuente.id, texto: m.texto });
      assert.deepEqual(desofuscarFichaMensaje(dia.fichas[i], dia.clave, d.n, i), m.ficha);
      assert.deepEqual(desofuscarTraduccionMensaje(dia.traducciones[i], dia.clave, d.n, i), m.traduccion);
      assert.equal(dia.traducciones[i].length, 2048);
    });
  }
  assert.equal(claves.size, 7, 'una clave nueva por día');
  // La consola no dice ningún texto ni idioma.
  for (const s of secretos(propuesta).largas) assert.ok(!salida.includes(s));
  // Una segunda ejecución no deja restos de la primera y no toca nada publicable.
  const primeras = new Set(ids);
  await bien(raiz, ['--ejemplo']);
  const nuevos = fs.readdirSync(dirFuentes).map((f) => f.replace(/\.woff2$/, ''));
  assert.equal(nuevos.length, 35);
  assert.ok(nuevos.every((id) => !primeras.has(id)), 'sin fuentes de la primera ejecución');
  assert.equal(fs.readdirSync(dirDatos).length, 7);
  assert.deepEqual(foto(raiz), antes);
});

test('598 las 15 traducciones tienen la misma longitud, corresponden a su ficha y los reales sin traducción llevan los dos null', async (t) => {
  const { raiz, r } = raizNueva(t);
  await bien(raiz, ['--dias=3']);
  const propuesta = leer(r.propuesta);
  await bien(raiz, ['--revisado']);
  const contadas = { completa: 0, parcial: 0, ninguna: 0, inventado: 0 };
  for (const d of propuesta.dias) {
    const dia = leer(path.join(r.mensajes, `${d.n}.json`));
    assert.equal(dia.traducciones.length, 5);
    d.mensajes.forEach((m, i) => {
      assert.equal(dia.traducciones[i].length, 2048);
      const tr = desofuscarTraduccionMensaje(dia.traducciones[i], dia.clave, d.n, i);
      assert.deepEqual(tr, m.traduccion);
      assert.equal(traduccionCorresponde(tr, m.ficha), true);
      if (m.t === 1) contadas.inventado += (tr.en === null && tr.es === null) ? 1 : 0;
      else if (tr.en && tr.es) contadas.completa++;
      else if (tr.en || tr.es) contadas.parcial++;
      else {
        assert.deepEqual(tr, { v: 1, en: null, es: null });
        contadas.ninguna++;
      }
    });
  }
  assert.equal(Object.values(contadas).reduce((a, b) => a + b, 0), 15);
  assert.ok(contadas.inventado >= 1);
});
