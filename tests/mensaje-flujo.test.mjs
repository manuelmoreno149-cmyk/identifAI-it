// Propuesta, revisión y publicación de Mensaje interceptado (spec 17.6.4, 17.8 y 21.2 a 21.4; criterios 510 a 512, 643 y 645).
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
import { desofuscarTextoMensaje, desofuscarFichaMensaje, desofuscarTraduccionMensaje, desofuscarPistaMensaje, pistaCorresponde, traduccionCorresponde, validarDiaMensajes, validarMapa } from '../js/mensaje.js';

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
    largas.push(m.texto.slice(0, 20), m.ficha.l.en, m.ficha.l.es, `${m.pista.c[0]}, ${m.pista.c[1]}`);
    codigos.push(m.idioma, ...m.ficha.p);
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
        assert.equal(otro.t, 0);
        assert.notEqual(otro.grupo, m.grupo);
        assert.equal(pistaCorresponde(otro.pista, otro.ficha), true, 'la pista nueva corresponde al mensaje nuevo');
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
      assert.deepEqual(desofuscarPistaMensaje(dia.pistas[i], dia.clave, d.n, i), m.pista);
      assert.equal(pistaCorresponde(m.pista, m.ficha), true);
      const woff2 = fs.readFileSync(path.join(raiz, 'fonts', 'mensajes', `${m.fuente.id}.woff2`));
      assert.equal(woff2.length, m.fuente.bytes);
      const uso = banco.usos.find((u) => u.n === d.n && u.i === i);
      assert.deepEqual([uso.t, uso.fuente, uso.idioma ?? null], [0, m.fuente.id, m.idioma]);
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
    assert.deepEqual(Object.keys(dia).sort(), ['clave', 'fichas', 'n', 'pistas', 'textos', 'traducciones', 'version']);
    assert.equal(dia.version, 3);
    assert.ok(dia.pistas.every((p) => p.length === 64));
    const decodificado = [...dia.textos, ...dia.fichas].map((x) => Buffer.from(x, 'base64').toString('utf8')).join('\n');
    for (const s of largas) assert.ok(!crudo.includes(s) && !decodificado.includes(s), s);
    for (const c of codigos) assert.ok(!crudo.includes(`"${c}"`) && !decodificado.includes(`"${c}"`), c);
  }
  const salidas = [...consola, ...pendiente.mensajes, ...uno.mensajes, ...tres.mensajes].join('\n');
  for (const s of [...largas, ...codigos.filter((c) => c.length === 3), 'Zyqlang', 'Zyqlengua', 'LT ']) {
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
  assert.equal(salida.split('\n').filter((l) => /^Mensaje n\.º \d: 5 reales \([FMD, ]+\)$/.test(l)).length, 7);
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
  assert.match(html, /Legibles en inglés y en español: \d+ de 5/);
  // 645: cada mensaje lleva su zona de búsqueda (círculo discontinuo y desplazamiento); sin inventados.
  assert.equal(html.match(/class="pista"/g).length >= 35, true);
  assert.equal(html.match(/Zona de búsqueda<\/dt>\s*<dd>círculo de 2000 km alrededor de [-\d.]+, [-\d.]+; desplazamiento: \d+ km/g).length, 35);
  assert.ok(!/inventad|INVENTAD|falsificaci/i.test(html));
  assert.ok(!html.includes('Rehace los n.º'));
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
  const contadas = { completa: 0, parcial: 0, ninguna: 0 };
  for (const d of propuesta.dias) {
    const dia = leer(path.join(r.mensajes, `${d.n}.json`));
    assert.equal(dia.traducciones.length, 5);
    d.mensajes.forEach((m, i) => {
      assert.equal(dia.traducciones[i].length, 2048);
      const tr = desofuscarTraduccionMensaje(dia.traducciones[i], dia.clave, d.n, i);
      assert.deepEqual(tr, m.traduccion);
      assert.equal(traduccionCorresponde(tr, m.ficha), true);
      if (tr.en && tr.es) contadas.completa++;
      else if (tr.en || tr.es) contadas.parcial++;
      else {
        assert.deepEqual(tr, { v: 1, en: null, es: null });
        contadas.ninguna++;
      }
    });
  }
  assert.equal(Object.values(contadas).reduce((a, b) => a + b, 0), 15);
});

// ---------- 643: --rehacer-desde (21.2.3) ----------

const HOY = '2026-12-22'; // Mensaje n.º 2: mañana es el 3, así que se puede rehacer desde el 4 (y los n.º 1 a 3 son heredados)
const datosPublicados = (raiz, desde = 1, hasta = 99) => {
  const dir = path.join(raiz, 'data', 'mensajes');
  return Object.fromEntries(fs.readdirSync(dir).filter((f) => Number.parseInt(f, 10) >= desde && Number.parseInt(f, 10) <= hasta).map((f) => [f, fs.readFileSync(path.join(dir, f), 'utf8')]));
};
const fuentesDe = (raiz) => fs.readdirSync(path.join(raiz, 'fonts', 'mensajes')).sort();

async function lotePublicado(t, dias = 8) {
  const ctx = raizNueva(t);
  await bien(ctx.raiz, [`--dias=${dias}`]);
  await bien(ctx.raiz, ['--revisado']);
  return ctx;
}

test('643 --rehacer-desde: con N <= nHoy + 1, heredado, sin días publicados o con una propuesta pendiente: error y nada escrito', async (t) => {
  const { raiz, r } = await lotePublicado(t);
  const antes = foto(raiz);
  for (const [n, hoy] of [[3, HOY], [2, HOY], [4, '2026-12-23'], [6, '2026-12-25'], [1, HOY], [9, HOY]]) {
    const res = await orden(raiz, [`--rehacer-desde=${n}`], { hoy });
    assert.equal(res.codigo, 1, `${n} con hoy ${hoy}: ${res.mensajes.join(' ')}`);
  }
  assert.deepEqual(foto(raiz), antes);
  // Opciones mal formadas.
  for (const argv of [['--rehacer-desde=0'], ['--rehacer-desde=x'], ['--rehacer-desde=4', '--rehacer-desde=5'], ['--rehacer-desde=4', '--revisado'], ['--inventar=1.1']]) {
    assert.equal((await orden(raiz, argv, { hoy: HOY })).codigo, 1, argv.join(' '));
  }
  // --dias demasiado corto dejaría un hueco.
  assert.equal((await orden(raiz, ['--rehacer-desde=4', '--dias=2'], { hoy: HOY })).codigo, 1);
  assert.equal(fs.existsSync(r.propuesta), false);
  // Con una propuesta pendiente, no.
  await bien(raiz, ['--rehacer-desde=5'], { hoy: HOY });
  const dos = await orden(raiz, ['--rehacer-desde=5'], { hoy: HOY });
  assert.equal(dos.codigo, 1);
  assert.match(dos.mensajes[0], /propuesta pendiente/);
  await bien(raiz, ['--rehacer-desde=5', '--nueva'], { hoy: HOY });
});

test('643 --rehacer-desde: la propuesta lleva `reemplaza`, no usa nada retirado y --revisado lo retira, escribe versión 3 y deja intactos los anteriores', async (t) => {
  const { raiz, r } = await lotePublicado(t);
  const bancoAntes = leer(r.banco);
  const viejos = datosPublicados(raiz);
  const fuentesViejas = fuentesDe(raiz);
  const consola = [];
  consola.push(await bien(raiz, ['--rehacer-desde=5'], { hoy: HOY }));
  const propuesta = leer(r.propuesta);
  assert.deepEqual([propuesta.desde, propuesta.hasta, propuesta.reemplaza], [5, 8, [5, 8]]);
  assert.equal(propuesta.version, 2);
  assert.match(consola[0], /Rehace los n\.º 5–8 ya publicados/);
  // Ningún fragmento ni frase de los días retirados.
  const retirados = bancoAntes.usos.filter((u) => u.n >= 5);
  const idsRetirados = new Set(retirados.map((u) => u.fragmento));
  const frasesRetiradas = new Set(
    retirados.flatMap((u) => bancoAntes.idiomas[u.idioma].fragmentos.find((f) => f.id === u.fragmento).frases.map((s) => s.id))
  );
  assert.equal(frasesRetiradas.size, 20);
  for (const m of propuesta.dias.flatMap((d) => d.mensajes)) {
    assert.ok(!idsRetirados.has(m.fragmento), 'fragmento retirado');
    assert.ok(!m.ficha.s.some((s) => frasesRetiradas.has(s[0])), 'frase retirada');
  }
  // La página lo avisa.
  const html = fs.readFileSync(path.join(r.revision, 'revision.html'), 'utf8');
  assert.match(html, /Rehace los n\.º 5–8 publicados \(sus fragmentos quedan vetados\)\./);
  // --descartar sigue la misma regla y mantiene `reemplaza`.
  consola.push(await bien(raiz, ['--descartar=6.2'], { hoy: HOY }));
  assert.deepEqual(leer(r.propuesta).reemplaza, [5, 8]);

  // --revisado: nunca con N <= nHoy + 1 (también aquí).
  const tarde = await orden(raiz, ['--revisado'], { hoy: '2026-12-26' });
  assert.equal(tarde.codigo, 1);
  assert.deepEqual(datosPublicados(raiz), viejos);
  const final = leer(r.propuesta);
  const salida = await bien(raiz, ['--revisado'], { hoy: HOY });
  consola.push(salida);
  assert.match(salida, /^Mensajes: rehechos 4 días \(n\.º 5–8\), retirados a privado\/mensajes\/retirados\/2026-12-22\/\./m);
  assert.equal(fs.existsSync(r.propuesta), false);
  // 1 a 4 intactos byte a byte.
  const nuevos = datosPublicados(raiz);
  for (const n of [1, 2, 3, 4]) assert.equal(nuevos[`${n}.json`], viejos[`${n}.json`]);
  for (const n of [5, 6, 7, 8]) {
    assert.notEqual(nuevos[`${n}.json`], viejos[`${n}.json`]);
    const dia = JSON.parse(nuevos[`${n}.json`]);
    assert.equal(dia.version, 3);
    assert.equal(validarDiaMensajes(dia, n), true);
  }
  // Copia de lo retirado, antes de borrarlo.
  const carpeta = path.join(raiz, 'privado', 'mensajes', 'retirados', '2026-12-22');
  assert.deepEqual(fs.readdirSync(carpeta).filter((f) => f.endsWith('.json')).sort(), ['5.json', '6.json', '7.json', '8.json']);
  for (const n of [5, 6, 7, 8]) assert.equal(fs.readFileSync(path.join(carpeta, `${n}.json`), 'utf8'), viejos[`${n}.json`]);
  const idsViejos = retirados.map((u) => u.fuente);
  for (const id of idsViejos) {
    assert.equal(fs.existsSync(path.join(carpeta, `${id}.woff2`)), true, 'copia de la fuente');
    assert.equal(fs.existsSync(path.join(raiz, 'fonts', 'mensajes', `${id}.woff2`)), false, 'fuente retirada de fonts/');
  }
  // Fuentes: las de 1 a 4 siguen, las nuevas son las de la propuesta y no se reutiliza ningún id.
  const ahora = fuentesDe(raiz);
  const nuevasIds = final.dias.flatMap((d) => d.mensajes.map((m) => `${m.fuente.id}.woff2`));
  assert.equal(ahora.length, 40);
  assert.ok(nuevasIds.every((f) => ahora.includes(f)));
  assert.ok(idsViejos.every((id) => !nuevasIds.includes(`${id}.woff2`)));
  assert.ok(fuentesViejas.filter((f) => !idsViejos.includes(f.replace('.woff2', ''))).every((f) => ahora.includes(f)));
  // Banco: los usos de 5–8 anteriores quedan retirados (con sus frases) y los nuevos cuentan.
  const banco = leer(r.banco);
  assert.equal(banco.usos.filter((u) => u.retirado).length, 20);
  assert.ok(banco.usos.filter((u) => u.retirado).every((u) => u.n >= 5 && u.n <= 8 && u.frases.length >= 1 && idsViejos.includes(u.fuente)));
  assert.equal(banco.usos.filter((u) => !u.retirado && u.n >= 5).length, 20);
  for (const d of final.dias) {
    const dia = leer(path.join(r.mensajes, `${d.n}.json`));
    d.mensajes.forEach((m, i) => {
      assert.deepEqual(desofuscarFichaMensaje(dia.fichas[i], dia.clave, d.n, i), m.ficha);
      assert.deepEqual(desofuscarPistaMensaje(dia.pistas[i], dia.clave, d.n, i), m.pista);
    });
  }
  // Consola: nunca textos, idiomas, zonas ni centros de la pista.
  const { largas, codigos } = secretos(final);
  for (const s of [...largas, ...codigos.filter((c) => c.length === 3)]) assert.ok(![...consola, ...tarde.mensajes].join('\n').includes(s), s);
  // Una segunda vez, con los retirados vetados: ni sus frases ni sus fragmentos vuelven.
  await bien(raiz, ['--rehacer-desde=5', '--nueva'], { hoy: HOY });
  for (const m of leer(r.propuesta).dias.flatMap((d) => d.mensajes)) {
    assert.ok(!idsRetirados.has(m.fragmento));
    assert.ok(!m.ficha.s.some((s) => frasesRetiradas.has(s[0])));
  }
  await bien(raiz, ['--revisado'], { hoy: HOY });
  assert.deepEqual(fs.readdirSync(path.join(raiz, 'privado', 'mensajes', 'retirados')).sort(), ['2026-12-22', '2026-12-22-2']);
});

test('643 --rehacer-desde: si algo falla a mitad, data/, fonts/ y el banco quedan como estaban', async (t) => {
  const { raiz, r } = await lotePublicado(t);
  await bien(raiz, ['--rehacer-desde=5'], { hoy: HOY });
  const datos = datosPublicados(raiz);
  const fuentes = fuentesDe(raiz);
  const banco = fs.readFileSync(r.banco, 'utf8');
  const propuesta = fs.readFileSync(r.propuesta, 'utf8');
  const res = await orden(raiz, ['--revisado'], { hoy: HOY, simularFallo: () => { throw new Error('fallo simulado'); } });
  assert.equal(res.codigo, 1);
  assert.match(res.mensajes[0], /fallo simulado/);
  assert.deepEqual(datosPublicados(raiz), datos);
  assert.deepEqual(fuentesDe(raiz), fuentes);
  assert.equal(fs.readFileSync(r.banco, 'utf8'), banco);
  assert.equal(fs.readFileSync(r.propuesta, 'utf8'), propuesta, 'la propuesta sigue pendiente');
  // Y tras el fallo, se puede publicar.
  await bien(raiz, ['--revisado'], { hoy: HOY });
  assert.equal(leer(path.join(r.mensajes, '5.json')).version, 3);
});

test('643 los días normales siguientes a un rehecho tampoco reutilizan lo retirado', async (t) => {
  const { raiz, r } = await lotePublicado(t, 6);
  const bancoAntes = leer(r.banco);
  const retirados = bancoAntes.usos.filter((u) => u.n >= 5);
  await bien(raiz, ['--rehacer-desde=5'], { hoy: HOY });
  await bien(raiz, ['--revisado'], { hoy: HOY });
  await bien(raiz, ['--dias=3']);
  const idsRetirados = new Set(retirados.map((u) => u.fragmento));
  for (const m of leer(r.propuesta).dias.flatMap((d) => d.mensajes)) assert.ok(!idsRetirados.has(m.fragmento));
  const frasesRetiradas = new Set(retirados.flatMap((u) => bancoAntes.idiomas[u.idioma].fragmentos.find((f) => f.id === u.fragmento).frases.map((s) => s.id)));
  for (const m of leer(r.propuesta).dias.flatMap((d) => d.mensajes)) assert.ok(!m.ficha.s.some((s) => frasesRetiradas.has(s[0])));
});
