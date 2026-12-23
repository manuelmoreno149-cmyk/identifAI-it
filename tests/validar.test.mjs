import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import { validar } from '../herramientas/validar.mjs';
import { creditosParaBanco, ARCHIVOS_CREDITOS } from '../herramientas/creditos.mjs';
import { generarSitio, leerEntradas } from '../herramientas/paginas.mjs';
import { repartirPorMes } from '../herramientas/afirmaciones.mjs';
import { FUENTES } from '../herramientas/temas.mjs';
import { completarCajas, escribirCajas } from '../herramientas/caja.mjs';
import { desofuscarCodigo, ofuscarCodigo } from '../js/caja.js';
import { TEXTOS } from '../js/textos.js';
import { IDIOMAS, ofuscar, ofuscarFicha, ofuscarAfirmacion, ofuscarAclaracion, ofuscarBloque, sumarDias } from '../js/diario.js';

// Todas las pruebas usan raíces temporales del SO; nunca el repositorio real.
const HOY = '2026-10-27';
const AHORA = Date.parse(`${HOY}T10:00:00Z`);
const REPO = path.resolve(import.meta.dirname, '..');
const CERO = () => 0;
const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; base-uri 'none'; object-src 'none'; form-action 'none'">`;
const json = (o) => JSON.stringify(o, null, 2) + '\n';
const MAIN = (v) => `// js\nconst PRUEBAS_ABIERTAS = ${v}; // modo prueba\nconst ANUNCIOS_ACTIVOS = false;\n`;

// Ids sin 'a' ni 'i' para que no contengan ia/ai/real/fake.
const ALFA = 'bcdefghjklmnopqrstuvwxyz0123456789';
const idDe = (n, i) => Array.from({ length: 10 }, (_, k) => ALFA[(n * 7 + i * 13 + k * 5 + n * k) % ALFA.length]).join('');

const WEBP = await sharp({ create: { width: 1080, height: 1350, channels: 3, background: '#445566' } }).webp({ quality: 80 }).toBuffer();
// Imágenes distintas byte a byte (y de peso casi igual): una imagen repetida entre un día llegado y uno futuro es un error [10.8.7].
const POOL = await Promise.all(
  Array.from({ length: 48 }, (_, k) => sharp({ create: { width: 1080, height: 1350, channels: 3, background: { r: 68, g: 85, b: 60 + k } } }).webp({ quality: 80 }).toBuffer())
);

// Un tema suelto (cadena) vale para los dos idiomas con un sufijo en el español; un objeto se usa tal cual.
const temaDe = (x, n) => (x === undefined ? { en: `Topic ${n}`, es: `Tema ${n}` } : typeof x === 'string' ? { en: x, es: `${x} (es)` } : x);

function diaImagenes(n, { tema, gen = [1, 0, 0, 1, 0] } = {}) {
  const clave = ofuscar(gen, n, CERO);
  const texto = (g, i, idioma) => (g ? `Generated prompt ${n}-${i} (${idioma})` : TEXTOS[idioma].fichas.autentica);
  return {
    n,
    tema: temaDe(tema, n),
    pruebas: gen.map((_, i) => idDe(n, i)),
    clave,
    fichas: Object.fromEntries(IDIOMAS.map((idioma) => [idioma, gen.map((g, i) => ofuscarFicha(texto(g, i, idioma), clave, n, i, CERO, idioma))]))
  };
}

function diaFacts(n, { tema, fakes = [1, 0, 0, 1, 0], claim = (i) => `Claim ${n} number ${i} says something.`, truth = (i) => `Truth ${n} number ${i}.` } = {}) {
  const clave = ofuscar(fakes, n, CERO);
  const es = (t) => `${t} ES`;
  return {
    n,
    tema: temaDe(tema, n),
    clave,
    textos: {
      en: fakes.map((_, i) => ofuscarAfirmacion(claim(i), clave, n, i, CERO, 'en')),
      es: fakes.map((_, i) => ofuscarAfirmacion(es(claim(i)), clave, n, i, CERO, 'es'))
    },
    fichas: {
      en: fakes.map((_, i) => ofuscarAclaracion({ aclaracion: truth(i), detalles: ['A detail.'] }, clave, n, i, CERO, 'en')),
      es: fakes.map((_, i) => ofuscarAclaracion({ aclaracion: es(truth(i)), detalles: ['Un detalle.'] }, clave, n, i, CERO, 'es'))
    }
  };
}

// Un archivo mensual por entrada: [{mes, dias:[...]}].
const mesFacts = (mes, dias) => ({ version: 2, mes, dias });

/**
 * Crea una raíz de proyecto mínima y válida y ejecuta fn({raiz, ruta, ejecutar}).
 * opciones: lanzamiento, nImagenes, nFacts, main, calendario, facts (archivos mensuales), caja (false: sin data/caja), banco, extra(raiz)
 */
async function proyecto(fn, o = {}) {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'validar-'));
  try {
    const ruta = (...p) => path.join(raiz, ...p);
    const escribe = (rel, texto) => {
      fs.mkdirSync(path.dirname(ruta(rel)), { recursive: true });
      fs.writeFileSync(ruta(rel), texto);
    };
    const lanzamiento = o.lanzamiento ?? null;
    const imagenes = Array.from({ length: o.nImagenes ?? 2 }, (_, k) => diaImagenes(k + 1, o.imagenes?.(k + 1)));
    const calendario = o.calendario ?? { version: 5, lanzamiento, dias: imagenes };
    escribe('data/calendario.json', json(calendario));
    let k = 0;
    for (const d of calendario.dias ?? []) for (const id of d.pruebas ?? []) escribe(`casos/${id}.webp`, POOL[k++ % POOL.length]);
    const nFacts = o.nFacts ?? 2;
    const diasFacts = Array.from({ length: nFacts }, (_, k) => diaFacts(k + 1, o.dia?.(k + 1)));
    const facts = o.facts ?? repartirPorMes(diasFacts, lanzamiento);
    for (const f of facts) escribe(`data/facts/${f.mes}.json`, json(f));
    // Cajas de La caja fuerte para todos los días, como las dejaría npm run caja (salvo con caja: false).
    if (o.caja !== false) {
      try {
        escribirCajas(completarCajas({ calendario, mesesFacts: facts, azar: azarFijo() }).meses, raiz);
      } catch {
        /* datos rotos a propósito: sin cajas */
      }
    }
    escribe('js/main.js', o.main ?? MAIN('false'));
    escribe('.nojekyll', '');
    escribe('.gitignore', 'entrada/\nherramientas/banco.json\nherramientas/banco.anterior.json\nherramientas/lote.json\n');
    for (const d of ['plantillas', 'contenido']) fs.cpSync(path.join(REPO, 'herramientas', d), ruta('herramientas', d), { recursive: true });
    escribe('herramientas/adsense.json', json({ version: 1, editor: o.editor ?? null }));
    for (const f of ['variables', 'base', 'componentes', 'rediseno', 'paginas']) escribe(`css/${f}.css`, '');
    escribe('img/ui/icono.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>');
    for (const f of ['en', 'es']) escribe(`img/og/portada-${f}.png`, '');
    escribe('js/raiz.js', '');
    escribe('fonts/OFL-oswald.txt', 'licencia');
    escribe('fonts/LICENSE-special-elite.txt', 'licencia');
    escribe('fonts/OFL-share-tech-mono.txt', 'licencia');
    for (const idioma of IDIOMAS) escribe(ARCHIVOS_CREDITOS[idioma], creditosParaBanco(o.banco ?? { version: 3, imagenes: [] }, idioma, undefined, { editor: o.editor ?? null, anunciosActivos: false, publicable: false }, false));
    if (o.banco) escribe('herramientas/banco.json', json(o.banco));
    // Páginas generadas como las dejaría npm run paginas; con datos rotos no se pueden generar y el test lo provoca a propósito.
    try {
      for (const [r, contenido] of generarSitio({ entradas: leerEntradas(raiz), ahoraMs: o.ahoraMs ?? AHORA, lanzamientos: {} })) escribe(r, contenido);
    } catch {
      /* sin páginas */
    }
    o.extra?.({ raiz, ruta, escribe });
    return await fn({
      raiz,
      ruta,
      escribe,
      ejecutar: (extra = {}) => validar({ raiz, hoyISO: o.hoyISO ?? HOY, ahoraMs: o.ahoraMs ?? AHORA, git: false, comprobarLanzamientos: false, lanzamientoMensaje: null, ...extra })
    });
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
}

const hay = (lista, re) => lista.some((x) => re.test(x));

// Azar determinista para las cajas del proyecto de prueba: códigos fijos (y elegidos sin coincidencias con números de las páginas).
function azarFijo(semilla = 12345) {
  let s = semilla;
  return (max) => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return Math.floor((s / 2147483648) * max);
  };
}

test('proyecto mínimo válido sin lanzamiento: código 0, avisos de calendario corto y modo prueba cerrado', async () => {
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.deepEqual(r.errores, []);
    assert.equal(r.codigo, 0);
    assert.ok(hay(r.avisos, /^Images tiene menos de 7 días/));
    assert.ok(hay(r.avisos, /^Fact or Fake tiene menos de 7 días/));
    assert.ok(hay(r.avisos, /banco\.json no encontrado/));
  });
});

test('67 sin bancos: avisos y código 0; con --estricto, código 1', async () => {
  await proyecto(async (p) => {
    assert.equal((await p.ejecutar()).codigo, 0);
    const e = await p.ejecutar({ estricto: true });
    assert.equal(e.codigo, 1);
    assert.deepEqual(e.errores, ['herramientas/banco.json no encontrado (modo --estricto).']);
  });
});

test('66 calendario: versión 3 y 2 con su mensaje, otras versiones y lanzamiento inválido', async () => {
  const cal = (version, extra = {}) => ({ version, lanzamiento: null, dias: [], ...extra });
  await proyecto(async (p) => {
    assert.ok(hay((await p.ejecutar()).errores, /es de la versión 3: conviértelo con npm run lanzamiento\./));
  }, { calendario: cal(3) });
  await proyecto(async (p) => {
    assert.ok(hay((await p.ejecutar()).errores, /es de la versión 2 \(sin fichas\)/));
  }, { calendario: cal(2) });
  await proyecto(async (p) => {
    assert.ok(hay((await p.ejecutar()).errores, /version debe ser 5 \(es 7\)/));
  }, { calendario: cal(7) });
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(r.errores.includes('data/calendario.json es de la versión 4: rehazlo con npm run importar -- --reimportar --confirmar.'));
    assert.equal(r.codigo, 1);
  }, { calendario: cal(4) });
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.equal(r.codigo, 1);
    assert.ok(hay(r.errores, /lanzamiento debe ser null o una fecha ISO válida/));
  }, { calendario: cal(5, { lanzamiento: '2026-02-31' }) });
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /estructura de la versión 5/));
  }, { calendario: { ...cal(5), dias: [{ ...diaImagenes(1), fecha: '2099-01-01' }] } });
  // Un tema o unas fichas en un solo idioma no cumplen la estructura.
  await proyecto(async (p) => {
    assert.ok(hay((await p.ejecutar()).errores, /estructura de la versión 5/));
  }, { calendario: { ...cal(5), dias: [{ ...diaImagenes(1), tema: 'Solo inglés' }] } });
  await proyecto(async (p) => {
    assert.ok(hay((await p.ejecutar()).errores, /estructura de la versión 5/));
  }, { calendario: { ...cal(5), dias: [{ ...diaImagenes(1), fichas: { en: diaImagenes(1).fichas.en } }] } });
});

test('calendario sin archivo: error claro', async () => {
  await proyecto(async (p) => {
    fs.rmSync(p.ruta('data', 'calendario.json'));
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /No existe data\/calendario\.json/));
  });
});

test('Images: una generada mal contada, ids repetidos y tema con palabra prohibida son errores', async () => {
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /Día 1: tiene 0 generadas/));
    assert.ok(hay(r.errores, /Día 2: tiene 5 generadas/));
  }, { imagenes: (n) => ({ gen: n === 1 ? [0, 0, 0, 0, 0] : [1, 1, 1, 1, 1] }) });
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /Día 1: el tema en inglés contiene la palabra prohibida "real"/));
    assert.ok(!r.errores.some((e) => e.includes('Real life')), 'no repite el tema');
  }, { imagenes: (n) => (n === 1 ? { tema: 'Real life' } : {}), nFacts: 0 });
  // Palabras españolas prohibidas en el tema en español.
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /Día 1: el tema en español contiene la palabra prohibida "bulo"/));
    assert.ok(!hay(r.errores, /el tema en inglés/));
  }, { imagenes: (n) => (n === 1 ? { tema: { en: 'Hoaxes', es: 'Un bulo' } } : {}), nFacts: 0 });
});

test('imagen ausente, de otro tamaño o con metadatos', async () => {
  await proyecto(async (p) => {
    const cal = JSON.parse(fs.readFileSync(p.ruta('data', 'calendario.json'), 'utf8'));
    const [a, b, c] = cal.dias[0].pruebas;
    fs.rmSync(p.ruta('casos', `${a}.webp`));
    fs.writeFileSync(p.ruta('casos', `${b}.webp`), await sharp({ create: { width: 100, height: 100, channels: 3, background: '#000' } }).webp().toBuffer());
    fs.writeFileSync(p.ruta('casos', `${c}.webp`), await sharp(WEBP).withMetadata({ exif: { IFD0: { Copyright: 'x' } } }).webp().toBuffer());
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, new RegExp(`falta casos/${a}\\.webp`)));
    assert.ok(hay(r.errores, new RegExp(`${b}\\.webp mide 100 x 100`)));
    assert.ok(hay(r.errores, new RegExp(`${c}\\.webp conserva metadatos`)));
  });
});

test('154 PRUEBAS_ABIERTAS: sin lanzamiento, aviso; con --estricto, error', async () => {
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.equal(r.codigo, 0);
    assert.ok(hay(r.avisos, /PRUEBAS_ABIERTAS = true.*\(aún sin fecha\)/));
    const e = await p.ejecutar({ estricto: true });
    assert.equal(e.codigo, 1);
    assert.ok(hay(e.errores, /El modo prueba sigue abierto/));
  }, { main: MAIN('true') });
});

test('154 PRUEBAS_ABIERTAS: lanzamiento de ayer o de hoy es error; futuro es aviso que cita la fecha', async () => {
  for (const f of [sumarDias(HOY, -1), HOY]) {
    await proyecto(async (p) => {
      const r = await p.ejecutar();
      assert.equal(r.codigo, 1);
      assert.ok(hay(r.errores, /El modo prueba sigue abierto/));
    }, { main: MAIN('true'), lanzamiento: f });
  }
  const futuro = sumarDias(HOY, 30);
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.equal(r.codigo, 0);
    assert.ok(hay(r.avisos, new RegExp(`PRUEBAS_ABIERTAS = true.*\\(${futuro}\\)`)));
  }, { main: MAIN('true'), lanzamiento: futuro });
});

test('PRUEBAS_ABIERTAS: declaración ausente o repetida es error', async () => {
  for (const main of ['// nada\n', `${MAIN('true')}${MAIN('false')}`]) {
    await proyecto(async (p) => {
      assert.ok(hay((await p.ejecutar()).errores, /debe declarar una sola vez const PRUEBAS_ABIERTAS/));
    }, { main });
  }
});

test('154 ningún archivo de js/ ni herramientas/ contiene la fecha fija antigua', async () => {
  const vieja = ['2026', '11', '01'].join('-');
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, new RegExp(`js/main\\.js: contiene la fecha fija ${vieja}`)));
    assert.ok(hay(r.errores, new RegExp(`herramientas/x\\.mjs: contiene la fecha fija`)));
  }, {
    main: `${MAIN('false')}// ${vieja}\n`,
    extra: ({ escribe }) => escribe('herramientas/x.mjs', `export const F = '${vieja}';\n`)
  });
  // El propio código de herramientas/ del repositorio no la contiene.
  const raizReal = path.resolve(import.meta.dirname, '..');
  for (const f of fs.readdirSync(path.join(raizReal, 'herramientas')).filter((x) => /\.m?js$/.test(x))) {
    assert.ok(!fs.readFileSync(path.join(raizReal, 'herramientas', f), 'utf8').includes(vieja), `herramientas/${f}`);
  }
});

test('156 calendario corto por reto: sin fecha cuenta todos los días; con fecha, solo desde hoy', async () => {
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(!hay(r.avisos, /^Images tiene menos de 7/), 'Images tiene 12 días');
    assert.ok(hay(r.avisos, /^Fact or Fake tiene menos de 7 días de calendario \(2\) y aún no hay fecha/));
  }, { nImagenes: 12, nFacts: 2 });
  await proyecto(async (p) => {
    // lanzamiento hace 9 días: los días 10 a 12 son de hoy en adelante (3).
    const r = await p.ejecutar();
    assert.ok(hay(r.avisos, /^Quedan menos de 7 días de calendario de Images a partir de hoy \(3\)/));
  }, { nImagenes: 12, nFacts: 0, lanzamiento: sumarDias(HOY, -9) });
});

test('aviso si los retos tienen distinto número de días', async () => {
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(r.avisos.includes('Fact or Fake tiene 1 día e Images 3: los días 2 y 3 solo tendrán Images.'), r.avisos.join('\n'));
  }, { nImagenes: 3, nFacts: 1 });
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(r.avisos.includes('Images tiene 1 día y Fact or Fake 2: el día 2 solo tendrá Fact or Fake.'), r.avisos.join('\n'));
  }, { nImagenes: 1, nFacts: 2 });
});

test('Fact or Fake: sin carpeta data/facts o vacía pasa con aviso de calendario corto', async () => {
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.equal(r.codigo, 0);
    assert.ok(hay(r.avisos, /^Fact or Fake tiene menos de 7 días/));
  }, { nFacts: 0 });
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.equal(r.codigo, 0);
  }, { nFacts: 0, extra: ({ ruta }) => fs.mkdirSync(ruta('data', 'facts'), { recursive: true }) });
});

test('216 data/titulares/ o data/titulares.json presentes, y otras entradas en data/facts/, son errores', async () => {
  await proyecto(async (p) => {
    assert.ok(hay((await p.ejecutar()).errores, /Headlines ya no existe: borra data\/titulares\//));
  }, { extra: ({ ruta }) => fs.mkdirSync(ruta('data', 'titulares'), { recursive: true }) });
  await proyecto(async (p) => {
    assert.ok(hay((await p.ejecutar()).errores, /Headlines ya no existe/));
  }, { extra: ({ escribe }) => escribe('data/titulares.json', '{}') });
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /2000-01\.json\.bak: el nombre debe ser AAAA-MM\.json/));
  }, { extra: ({ escribe }) => escribe('data/facts/2000-01.json.bak', '{}') });
});

test('216 mes distinto del nombre, día en mes equivocado y huecos entre meses son errores', async () => {
  const dias = [diaFacts(1), diaFacts(2)];
  await proyecto(async (p) => {
    assert.ok(hay((await p.ejecutar()).errores, /2000-01\.json: no tiene la estructura de la versión 2 o su mes no coincide/));
  }, { nFacts: 0, extra: ({ escribe }) => escribe('data/facts/2000-01.json', json(mesFacts('2000-02', dias))) });
  await proyecto(async (p) => {
    // lanzamiento 2099-01-31: el día 2 corresponde a 2099-02 pero está en 2099-01.
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /El día 2 de Fact or Fake está en 2099-01\.json y le corresponde 2099-02/));
  }, { lanzamiento: '2099-01-31', facts: [mesFacts('2099-01', dias)] });
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /Faltan días de Fact or Fake: tras el día 1 viene el 3/));
  }, { lanzamiento: '2099-01-31', facts: [mesFacts('2099-01', [diaFacts(1)]), mesFacts('2099-02', [diaFacts(3)])] });
});

test('202 un bloque cambiado por otra cadena de la misma longitud no se descifra', async () => {
  const d = diaFacts(1);
  const roto = { ...d, textos: { en: [...d.textos.en], es: [...d.textos.es] }, fichas: { en: [...d.fichas.en], es: [...d.fichas.es] } };
  roto.textos.en[2] = 'B'.repeat(683) + '=';
  roto.fichas.es[4] = ofuscarBloque(new Uint8Array([0xff, 0xfe, 0x0a, 0x0a]), 'otra|semilla', 512, CERO);
  // Un bloque español cifrado con la semilla del inglés tampoco se descifra (semillas por idioma).
  roto.textos.es[0] = d.textos.en[0];
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.equal(r.codigo, 1);
    assert.ok(hay(r.errores, /La afirmación 3 del día 1 de Fact or Fake \(inglés\) no se puede descifrar\./));
    assert.ok(hay(r.errores, /La aclaración 5 del día 1 de Fact or Fake \(español\) no se puede descifrar\./));
    assert.ok(hay(r.errores, /La afirmación 1 del día 1 de Fact or Fake \(español\) no se puede descifrar\./));
    assert.ok(!hay(r.errores, /La afirmación 3 del día 1 de Fact or Fake \(español\)/));
  }, { facts: [mesFacts('2000-01', [roto, diaFacts(2)])] });
});

test('202 afirmaciones repetidas, también entre dos meses, son errores que no muestran el texto', async () => {
  const igual = (i) => `Same claim for every day ${i}.`;
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /Afirmación repetida en Fact or Fake \(inglés\): la 1 del día 2 es igual a la 1 del día 1\./));
    assert.ok(hay(r.errores, /Afirmación repetida en Fact or Fake \(español\): la 1 del día 2 es igual a la 1 del día 1\./));
    assert.ok(!r.errores.some((e) => e.includes('Same claim')));
  }, { dia: () => ({ claim: igual }) });
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /la 3 del día 2 es igual a la 3 del día 1/));
    assert.equal(r.errores.filter((e) => /repetida/.test(e)).length, 10, 'cinco por idioma');
  }, {
    lanzamiento: '2099-01-31',
    facts: [mesFacts('2099-01', [diaFacts(1, { claim: igual })]), mesFacts('2099-02', [diaFacts(2, { claim: igual })])]
  });
  // Mayúsculas, espacios y punto final no evitan el repetido.
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    // El punto final cae antes del sufijo del español, así que solo el inglés se detecta como repetido.
    assert.equal(r.errores.filter((e) => /repetida/.test(e)).length, 5);
  }, { dia: (n) => ({ claim: (i) => (n === 1 ? `The sun is big ${i}.` : `  the  SUN is big ${i}`) }) });
  // Los repetidos se miran por idioma: solo el español de dos días coincide, y solo se avisa del español.
  const e1 = diaFacts(1);
  const e2 = diaFacts(2);
  e2.textos.es[0] = ofuscarAfirmacion('Claim 1 number 0 says something. ES', e2.clave, 2, 0, CERO, 'es');
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /Afirmación repetida en Fact or Fake \(español\): la 1 del día 2 es igual a la 1 del día 1\./));
    assert.ok(!hay(r.errores, /repetida en Fact or Fake \(inglés\)/));
  }, { facts: [mesFacts('2000-01', [e1, e2])] });
});

test('202 tema de Fact or Fake distinto del de Images, o con palabra prohibida, es error', async () => {
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(r.errores.includes('El tema en inglés del día 2 no coincide entre Images y Fact or Fake.'));
    assert.ok(r.errores.includes('El tema en español del día 2 no coincide entre Images y Fact or Fake.'));
    assert.equal(r.errores.filter((e) => /no coincide entre Images/.test(e)).length, 2);
  }, { dia: (n) => (n === 2 ? { tema: 'Otro' } : {}) });
  // Solo el español difiere.
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.deepEqual(r.errores, ['El tema en español del día 2 no coincide entre Images y Fact or Fake.']);
  }, { dia: (n) => (n === 2 ? { tema: { en: 'Topic 2', es: 'Otro tema' } } : {}) });
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /Día 1 de Fact or Fake: el tema en inglés contiene la palabra prohibida "fake"/));
  }, { dia: (n) => (n === 1 ? { tema: 'Fake news' } : {}), imagenes: (n) => (n === 1 ? { tema: 'Fake news' } : {}) });
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /Día 1 de Fact or Fake: el tema en español contiene la palabra prohibida "dato"/));
  }, { dia: (n) => (n === 1 ? { tema: { en: 'Facts', es: 'El dato' } } : {}), imagenes: (n) => (n === 1 ? { tema: { en: 'Facts', es: 'El dato' } } : {}) });
  // Palabra completa: "Airplanes", "Reality" y "Facts" no son palabras prohibidas.
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.deepEqual(r.errores, []);
  }, { dia: () => ({ tema: 'Airplanes' }), imagenes: () => ({ tema: 'Airplanes' }) });
});

test('Fact or Fake: clave con 0 o 5 falsas es error', async () => {
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /Día 1 de Fact or Fake: tiene 0 falsas; debe tener entre 1 y 4\./));
    assert.ok(hay(r.errores, /Día 2 de Fact or Fake: tiene 5 falsas; debe tener entre 1 y 4\./));
  }, { dia: (n) => ({ fakes: n === 1 ? [0, 0, 0, 0, 0] : [1, 1, 1, 1, 1] }) });
});

test('Fact or Fake: afirmación de más de 140 caracteres y aclaración o detalle fuera de límite son errores', async () => {
  const larga = (i) => `L${i} ` + 'x'.repeat(145);
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /La afirmación 1 del día 1 de Fact or Fake \(inglés\) supera 140 caracteres/));
    assert.ok(hay(r.errores, /La aclaración 1 del día 1 de Fact or Fake \(inglés\) supera 160 caracteres/));
    assert.ok(!r.errores.some((e) => e.includes('xxxx')));
  }, { dia: (n) => (n === 1 ? { claim: larga, truth: (i) => `T${i} ` + 'y'.repeat(170) } : {}) });
  const d = diaFacts(1);
  d.fichas.es[0] = ofuscarAclaracion({ aclaracion: 'Verdad.', detalles: ['d'.repeat(85)] }, d.clave, 1, 0, CERO, 'es');
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /La aclaración 1 del día 1 de Fact or Fake \(español\) tiene un detalle de más de 80 caracteres/));
  }, { facts: [mesFacts('2000-01', [d, diaFacts(2)])] });
});

test('240 longitudes: aviso, nunca error, tampoco con --estricto', async () => {
  const dia = (n) => {
    const fakes = [1, 0, 0, 1, 0];
    return {
      fakes,
      claim: (i) => (fakes[i] ? `Fake ${n}${i} ` + 'w'.repeat(60) + ' ends here.' : `Fact ${n}${i} ` + 'w'.repeat(30) + ' ends here.'),
      truth: (i) => `Truth ${n} number ${i}.`
    };
  };
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.equal(r.codigo, 0);
    assert.ok(hay(r.avisos, /^día 1 \(inglés\): las afirmaciones falsas miden de media un \d+ % más que las verdaderas/));
    assert.ok(hay(r.avisos, /^día 1 \(español\): las afirmaciones falsas miden de media un \d+ % más que las verdaderas/));
    assert.ok(hay(r.avisos, /^en todo Fact or Fake \(inglés\), las afirmaciones falsas/));
    assert.ok(hay(r.avisos, /^en todo Fact or Fake \(español\), las afirmaciones falsas/));
    const e = await p.ejecutar({ estricto: true });
    assert.ok(!e.errores.some((x) => /miden de media/.test(x)));
    assert.deepEqual(e.errores, ['herramientas/banco.json no encontrado (modo --estricto).']);
  }, { dia });
});

test('mezcla desequilibrada de Fact or Fake: aviso con "falsas" y "verdaderas"', async () => {
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(hay(r.avisos, /^Fact or Fake: 3 días seguidos \(del 1 al 3\) con 4 falsas cada uno/));
    assert.ok(hay(r.avisos, /^Fact or Fake: \d+ % de las pruebas son falsas/));
    assert.ok(!r.avisos.some((a) => /^Fact or Fake:.*generadas/.test(a)));
  }, { nImagenes: 3, nFacts: 3, dia: () => ({ fakes: [1, 1, 1, 1, 0] }) });
});

test('ningún mensaje de validar muestra afirmaciones, aclaraciones ni detalles', async () => {
  await proyecto(async (p) => {
    const r = await p.ejecutar({ estricto: true });
    const todo = [...r.errores, ...r.avisos, ...r.informe].join('\n');
    assert.ok(!/Claim \d number|Truth \d number|A detail/.test(todo));
  }, { dia: () => ({ fakes: [0, 0, 0, 0, 0] }), main: MAIN('true') });
});

test('validar no lee entrada/: un entrada/ ilegible o con datos.txt no cambia el resultado', async () => {
  await proyecto(async (p) => {
    const antes = await p.ejecutar();
    p.escribe('entrada/temas/01-tema-1/datos.txt', 'cualquier cosa \u0000 libre');
    p.escribe('entrada/temas/01-tema-1/datos.original.txt', 'otra');
    p.escribe('entrada/temas/01-tema-1/facts.en.txt', 'answer: nada');
    const despues = await p.ejecutar();
    assert.deepEqual(despues.errores, antes.errores);
    assert.deepEqual(despues.avisos, antes.avisos);
    assert.ok(fs.existsSync(p.ruta('entrada/temas/01-tema-1/datos.txt')));
  });
});

test('banco: versión 2 con su mensaje, versión 3 válida pasa y sin comprobar fecha', async () => {
  const banco3 = (dias) => ({
    version: 3,
    imagenes: dias.flatMap((d) =>
      d.pruebas.map((id, i) => {
        const gen = i === 0 || i === 3;
        const f = FUENTES.find((x) => x.tipo === (gen ? 'generada' : 'autentica'));
        return {
          id, tipo: gen ? 'generada' : 'autentica', dia: d.n, tema: d.tema.en, fuente: f.fuente, licencia: f.licencia,
          original: `x/${id}`, dhash: (BigInt(d.n * 5 + i) * 0x9e3779b97f4a7c15n % (1n << 64n)).toString(16).padStart(16, '0'),
          recorte: 'atencion', alta: '2026-10-01'
        };
      })
    )
  });
  const base = [diaImagenes(1), diaImagenes(2)];
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.deepEqual(r.errores, []);
    assert.equal(r.codigo, 0);
    assert.equal((await p.ejecutar({ estricto: true })).codigo, 0);
  }, { banco: banco3(base) });
  await proyecto(async (p) => {
    assert.ok(hay((await p.ejecutar()).errores, /banco\.json es de la versión 2: conviértelo con npm run lanzamiento\./));
  }, { banco: { version: 2, imagenes: [] } });
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /Banco: el día 1 tiene 4 imágenes; debe tener 5\./));
  }, { banco: (() => { const b = banco3(base); b.imagenes.shift(); return b; })() });
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /Banco: .* es "autentica" pero la clave del día 1 dice "generada"/));
  }, { banco: (() => { const b = banco3(base); b.imagenes[0].tipo = 'autentica'; return b; })() });
});

test('publicado: nombres con palabras prohibidas en lo publicado', async () => {
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /data\/facts\/fake\.json: el nombre de archivo contiene "fake"/) || hay(r.errores, /fake/));
    assert.ok(hay(r.errores, /index\.html: id="real-id" contiene la palabra prohibida "real"/));
  }, {
    extra: ({ escribe }) => {
      escribe('data/facts/fake.json', '{}');
      escribe('index.html', `<!doctype html>\n<html lang="en"><head>${CSP}</head><body><div id="real-id"></div></body></html>\n`);
    }
  });
});

test('git: banco.json rastreado, entrada/ rastreada o .txt rastreado son errores', async () => {
  await proyecto(async (p) => {
    const git = (...a) => execFileSync('git', a, { cwd: p.raiz, stdio: 'pipe' });
    git('init', '-q');
    p.escribe('herramientas/banco.json', '{}');
    p.escribe('entrada/uno.jpg', 'x');
    p.escribe('notas.txt', 'x');
    git('add', '-f', 'herramientas/banco.json', 'entrada/uno.jpg', 'notas.txt');
    const r = await p.ejecutar({ git: true });
    assert.ok(hay(r.errores, /herramientas\/banco\.json está rastreado por git/));
    assert.ok(hay(r.errores, /Hay archivos de entrada\/ rastreados por git/));
    assert.ok(hay(r.errores, /archivo\(s\) \.txt rastreados por git/));
  });
});

test('git: ads.txt rastreado no es error, pero otro .txt sí', async () => {
  await proyecto(async (p) => {
    const git = (...a) => execFileSync('git', a, { cwd: p.raiz, stdio: 'pipe' });
    git('init', '-q');
    p.escribe('ads.txt', 'google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0\n');
    git('add', '-f', 'ads.txt');
    const solo = await p.ejecutar({ git: true });
    assert.ok(!hay(solo.errores, /archivo\(s\) \.txt rastreados por git/));
    p.escribe('notas.txt', 'x');
    git('add', '-f', 'notas.txt');
    const con = await p.ejecutar({ git: true });
    assert.ok(hay(con.errores, /1 archivo\(s\) \.txt rastreados por git/));
  });
});

test('.gitignore sin los archivos privados es error', async () => {
  await proyecto(async (p) => {
    p.escribe('.gitignore', 'entrada/\n');
    const r = await p.ejecutar();
    for (const f of ['banco.json', 'banco.anterior.json', 'lote.json']) {
      assert.ok(hay(r.errores, new RegExp(`\\.gitignore no incluye herramientas/${f.replace('.', '\\.')}`)));
    }
  });
});

test('aviso (no error) si una imagen pesa más de 1,5 veces la mediana de su día', async () => {
  const pesada = await sharp({ create: { width: 1080, height: 1350, channels: 3, noise: { type: 'gaussian', mean: 128, sigma: 60 } } })
    .webp({ quality: 95 })
    .toBuffer();
  assert.ok(pesada.length > 1.5 * WEBP.length);
  await proyecto(
    async (p) => {
      const r = await p.ejecutar();
      assert.deepEqual(r.errores, []);
      assert.equal(r.codigo, 0);
      const avisos = r.avisos.filter((a) => /más de 1,5 veces la mediana/.test(a));
      assert.equal(avisos.length, 1);
      assert.match(avisos[0], /^Día 1: /);
      assert.ok(r.avisos.some((a) => /^Día 1: el peso medio .* difiere/.test(a)));
    },
    { extra: ({ escribe }) => escribe(`casos/${idDe(1, 0)}.webp`, pesada) }
  );
});

test('sin imágenes desproporcionadas no hay avisos de peso por imagen ni por día', async () => {
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(!hay(r.avisos, /mediana de su día/));
    assert.ok(!hay(r.avisos, /el peso medio de las imágenes de un tipo difiere/));
  });
});

test('287 fichas de Images en cada idioma: las auténticas son exactamente la del idioma y las generadas no son ninguna', async () => {
  const cambiar = (dia, idioma, i, texto) => ({
    ...dia,
    fichas: { ...dia.fichas, [idioma]: dia.fichas[idioma].map((f, k) => (k === i ? ofuscarFicha(texto, dia.clave, dia.n, i, CERO, idioma) : f)) }
  });
  const cal = (dias) => ({ version: 5, lanzamiento: null, dias });
  const d1 = diaImagenes(1); // generadas: 0 y 3; auténticas: 1, 2 y 4
  // Una auténtica con la ficha del otro idioma, y una generada con la ficha auténtica del otro idioma.
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(r.errores.includes('El día 1 tiene fichas (español) que no cuadran con su clave.'), r.errores.join('\n'));
    assert.ok(!hay(r.errores, /\(inglés\)/));
  }, { calendario: cal([cambiar(d1, 'es', 1, TEXTOS.en.fichas.autentica), diaImagenes(2)]) });
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(r.errores.includes('El día 1 tiene fichas (inglés) que no cuadran con su clave.'), r.errores.join('\n'));
  }, { calendario: cal([cambiar(d1, 'en', 0, TEXTOS.es.fichas.autentica), diaImagenes(2)]) });
  // Una generada con la ficha de «Real photograph» en su propio idioma.
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(r.errores.includes('El día 1 tiene fichas (inglés) que no cuadran con su clave.'));
  }, { calendario: cal([cambiar(d1, 'en', 3, TEXTOS.en.fichas.autentica), diaImagenes(2)]) });
  // Una ficha que no se descifra con su semilla (la del otro idioma): solo nombra día, número e idioma.
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    const mala = { ...d1, fichas: { ...d1.fichas, es: [d1.fichas.en[0], ...d1.fichas.es.slice(1)] } };
    assert.ok(mala.fichas.es[0] === d1.fichas.en[0]);
    assert.ok(r.errores.includes('La ficha 1 del día 1 (español) no se puede descifrar.'), r.errores.join('\n'));
    assert.ok(!r.errores.some((e) => e.includes('Generated prompt')));
  }, { calendario: cal([{ ...d1, fichas: { ...d1.fichas, es: [d1.fichas.en[0], ...d1.fichas.es.slice(1)] } }, diaImagenes(2)]) });
});

test('287 en/credits/ (lang en) y es/creditos/ (lang es) existen y se comprueban por separado; creditos*.html solo redirigen', async () => {
  await proyecto(async (p) => {
    fs.rmSync(p.ruta('es/creditos'), { recursive: true });
    assert.ok(hay((await p.ejecutar()).errores, /Falta es\/creditos\/index\.html\./));
  });
  await proyecto(async (p) => {
    const h = fs.readFileSync(p.ruta('es/creditos/index.html'), 'utf8').replace('<html lang="es">', '<html lang="en">');
    fs.writeFileSync(p.ruta('es/creditos/index.html'), h);
    assert.ok(hay((await p.ejecutar()).errores, /es\/creditos\/index\.html: falta <html lang="es">\./));
  });
  await proyecto(async (p) => {
    const h = fs.readFileSync(p.ruta('en/credits/index.html'), 'utf8').replace('<html lang="en">', '<html lang="es">');
    fs.writeFileSync(p.ruta('en/credits/index.html'), h);
    assert.ok(hay((await p.ejecutar()).errores, /en\/credits\/index\.html: falta <html lang="en">\./));
  });
  // Con banco, cada página debe ser exactamente la que generaría creditos.mjs en su idioma.
  const banco = { version: 3, imagenes: [] };
  await proyecto(async (p) => {
    p.escribe('es/creditos/index.html', creditosParaBanco(banco, 'en'));
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /es\/creditos\/index\.html: falta <html lang="es">/));
  });
  // Las redirecciones antiguas existen y son las que genera paginas.mjs (una a mano es una página desactualizada).
  await proyecto(async (p) => {
    p.escribe('creditos.es.html', '<!doctype html>\n<html lang="es"><head></head><body></body></html>\n');
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /Páginas desactualizadas: .*creditos\.es\.html/));
  });
  await proyecto(async (p) => {
    fs.rmSync(p.ruta('creditos.html'));
    assert.ok(hay((await p.ejecutar()).errores, /Falta creditos\.html en la raíz\./));
  });
});

test('4.22 y 332: palabras prohibidas y clases dato* en las páginas son errores (también en los créditos)', async () => {
  const modificar = (p, ruta, de, a) => p.escribe(ruta, fs.readFileSync(p.ruta(ruta), 'utf8').replace(de, a));
  await proyecto(async (p) => {
    modificar(p, 'es/index.html', '<main id="app"', '<p class="dato-valor" id="bulo-uno" data-x="falso"></p><img alt="verdadera foto" src="../img/ui/icono.svg"><main id="app"');
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /es\/index\.html: class="dato-valor" contiene la palabra prohibida "dato"/));
    assert.ok(hay(r.errores, /es\/index\.html: class="dato-valor" contiene una clase que empieza por dato\./));
    assert.ok(hay(r.errores, /es\/index\.html: id="bulo-uno" contiene la palabra prohibida "bulo"/));
    assert.ok(hay(r.errores, /es\/index\.html: data-x="falso" contiene la palabra prohibida "falso"/));
    assert.ok(hay(r.errores, /es\/index\.html: alt="verdadera foto" contiene la palabra prohibida "verdadera"/));
  });
  await proyecto(async (p) => {
    modificar(p, 'es/creditos/index.html', 'id="creditos-imagenes"', 'id="creditos-dato"');
    assert.ok(hay((await p.ejecutar()).errores, /es\/creditos\/index\.html: id="creditos-dato" contiene la palabra prohibida "dato"/));
  });
  // Dentro de una guía (cuya dirección sí puede llevar las palabras) siguen prohibidas en ids, clases, data-* y alt.
  await proyecto(async (p) => {
    modificar(p, 'es/como-detectar-un-bulo/index.html', '<p>', '<p class="ia-pista" id="bulo" data-x="fake"><img alt="IA" src="../../img/ui/icono.svg">');
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /como-detectar-un-bulo\/index\.html: class="ia-pista" contiene la palabra prohibida "ia"/));
    assert.ok(hay(r.errores, /como-detectar-un-bulo\/index\.html: id="bulo" contiene la palabra prohibida "bulo"/));
    assert.ok(hay(r.errores, /como-detectar-un-bulo\/index\.html: data-x="fake" contiene la palabra prohibida "fake"/));
    assert.ok(hay(r.errores, /como-detectar-un-bulo\/index\.html: alt="IA" contiene la palabra prohibida "ia"/));
  });
});

test('4.22 distinto número de detalles entre idiomas es aviso; todo lo demás sigue igual', async () => {
  const d = diaFacts(1);
  d.fichas.es[2] = ofuscarAclaracion({ aclaracion: 'Verdad.', detalles: [] }, d.clave, 1, 2, CERO, 'es');
  await proyecto(async (p) => {
    const r = await p.ejecutar({ estricto: true });
    assert.ok(r.avisos.includes('La prueba 3 del día 1 de Fact or Fake tiene distinto número de detalles en inglés y en español.'));
    assert.ok(!hay(r.errores, /detalles/));
  }, { facts: [mesFacts('2000-01', [d, diaFacts(2)])] });
});

test('4.22 archivos de Fact or Fake de la versión 1 son un error con el mensaje de rehacerlos', async () => {
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(r.errores.includes('data/facts/2000-01.json es de la versión 1 (solo inglés): rehazlo con npm run afirmaciones -- --reimportar --confirmar --revisado.'), r.errores.join('\n'));
    assert.equal(r.codigo, 1);
  }, { facts: [{ version: 1, mes: '2000-01', dias: [{ ...diaFacts(1), tema: 'Topic 1', textos: diaFacts(1).textos.en, fichas: diaFacts(1).fichas.en }] }] });
});

// ---------- Páginas generadas (324, 332, 334) ----------

const cambiar = (p, rel, de, a) => p.escribe(rel, fs.readFileSync(p.ruta(rel), 'utf8').replace(de, () => a));
const escapar = (f) => f.replace(/[./]/g, '\\$&');

test('324 páginas generadas al día: pasan; modificadas a mano o con un enlace roto fallan', async () => {
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.deepEqual(r.errores, []);
    assert.ok(fs.existsSync(p.ruta('en/how-to-spot-ai-images/index.html')) && fs.existsSync(p.ruta('robots.txt')) && fs.existsSync(p.ruta('404.html')));
  });
  await proyecto(async (p) => {
    cambiar(p, 'es/como-jugar/index.html', '<h1>', '<h1 class="x">');
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /^Páginas desactualizadas: ejecuta npm run paginas\. \(1: es\/como-jugar\/index\.html\)/), r.errores.join('\n'));
  });
  await proyecto(async (p) => {
    p.escribe('index.html', 'distinta\n');
    assert.ok(hay((await p.ejecutar()).errores, /Páginas desactualizadas: .*index\.html/));
  });
  await proyecto(async (p) => {
    cambiar(p, 'es/como-jugar/index.html', 'href="../archivo/"', 'href="../noexiste/"');
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /es\/como-jugar\/index\.html: href="\.\.\/noexiste\/" no existe/));
  });
  await proyecto(async (p) => {
    fs.rmSync(p.ruta('404.html'));
    assert.ok(hay((await p.ejecutar()).errores, /Falta 404\.html en la raíz\./));
  });
  await proyecto(async (p) => {
    cambiar(p, '404.html', '<meta name="robots" content="noindex">', '');
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /404\.html: la 404 debe llevar noindex/));
  });
  await proyecto(async (p) => {
    cambiar(p, 'index.html', '<main id="contenido"', '<main id="app"');
    assert.ok(hay((await p.ejecutar()).errores, /index\.html: la raíz no puede contener id="app"/));
  });
  await proyecto(async (p) => {
    cambiar(p, 'herramientas/plantillas/juego.html', '<body data-pagina="juego">', '<body data-pagina="juego"><p class="dato-x"></p>');
    assert.ok(hay((await p.ejecutar()).errores, /herramientas\/plantillas\/juego\.html: class="dato-x" contiene una clase que empieza por dato\./));
  });
});

test('324 el archivo no puede tener días de hoy ni del futuro; y no falla porque hoy ya toque archivar uno que no está en disco', async () => {
  // Día 1 el 27 de octubre: aún no ha terminado en Madrid el 27 a las 10:00 UTC.
  await proyecto(async (p) => {
    p.escribe('en/archive/case-1/index.html', 'x');
    p.escribe('es/archivo/caso-1/index.html', 'x');
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /El caso n\.º 1 \(en\/archive\/case-1\/\) está archivado pero su fecha \(2026-10-27\) no ha terminado según la hora de España/), r.errores.join('\n'));
    assert.ok(hay(r.errores, /El caso n\.º 1 \(es\/archivo\/caso-1\/\)/));
  }, { lanzamiento: '2026-10-27' });
  await proyecto(async (p) => {
    p.escribe('es/archivo/caso-1/index.html', 'x');
    assert.ok(hay((await p.ejecutar()).errores, /El caso n\.º 1 .* aún no hay fecha de lanzamiento/));
  });
  // Con lanzamiento antiguo, los días 1 y 2 están archivados y todo cuadra.
  await proyecto(async (p) => {
    assert.ok(fs.existsSync(p.ruta('es/archivo/caso-2/index.html')));
    assert.ok(fs.readFileSync(p.ruta('sitemap.xml'), 'utf8').includes('/es/archivo/caso-2/'));
    const r = await p.ejecutar();
    assert.deepEqual(r.errores, []);
    cambiar(p, 'en/archive/case-2/index.html', '<h1>', '<h1 class="x">');
    assert.ok(hay((await p.ejecutar()).errores, /Páginas desactualizadas/));
  }, { lanzamiento: '2026-10-20' });
  // La Action aún no ha añadido el día 2 (y hoy ya toca): no es un error.
  await proyecto(async (p) => {
    const r = await p.ejecutar({ ahoraMs: Date.parse('2026-10-28T13:00:00Z') });
    assert.deepEqual(r.errores, []);
  }, { lanzamiento: '2026-10-26' });
});

test('ANUNCIOS_ACTIVOS: ausente, repetida o true es error', async () => {
  const base = '// js\nconst PRUEBAS_ABIERTAS = false;\n';
  for (const main of [base, `${base}const ANUNCIOS_ACTIVOS = false;\nconst ANUNCIOS_ACTIVOS = false;\n`]) {
    await proyecto(async (p) => {
      assert.ok(hay((await p.ejecutar()).errores, /debe declarar una sola vez const ANUNCIOS_ACTIVOS/));
    }, { main });
  }
  await proyecto(async (p) => {
    assert.ok(hay((await p.ejecutar()).errores, /ANUNCIOS_ACTIVOS vale true/));
  }, { main: `${base}const ANUNCIOS_ACTIVOS = true;\n` });
});

// ---------- AdSense (13, criterios 397 a 400) ----------

const EDITOR = 'ca-pub-1234567890123456';
const SIN_HUECOS = (t) => t.replace(/\[[A-ZÁÉÍÓÚÜÑ][^\]\n]*\]/g, 'X');

test('397 adsense.json y ads.txt: el proyecto mínimo con null pasa; cada incoherencia es un error', async () => {
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.deepEqual(r.errores, []);
    assert.equal(r.codigo, 0);
    assert.ok(!fs.existsSync(p.ruta('ads.txt')));
    assert.ok(!hay(r.avisos, /aviso legal ya no tiene huecos/));
  });
  await proyecto(async (p) => {
    fs.rmSync(p.ruta('herramientas/adsense.json'));
    assert.ok(hay((await p.ejecutar()).errores, /Falta herramientas\/adsense\.json\./));
  });
  await proyecto(async (p) => {
    p.escribe('herramientas/adsense.json', '{"version":1,"editor":"pub-1"}');
    assert.ok(hay((await p.ejecutar()).errores, /adsense\.json: editor debe ser null o ca-pub-/));
  });
  // Sin editor y con ads.txt.
  await proyecto(async (p) => {
    p.escribe('ads.txt', 'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n');
    assert.ok(hay((await p.ejecutar()).errores, /Existe ads\.txt pero herramientas\/adsense\.json no tiene editor/));
  });
  // Con editor: todo coherente pasa; ads.txt ausente o distinto, créditos sin metaetiqueta, o con ella sin editor, fallan.
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.deepEqual(r.errores, []);
    assert.equal(fs.readFileSync(p.ruta('ads.txt'), 'utf8'), 'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n');
    assert.ok(fs.readFileSync(p.ruta('en/credits/index.html'), 'utf8').includes(`<meta name="google-adsense-account" content="${EDITOR}">`));
  }, { editor: EDITOR });
  await proyecto(async (p) => {
    fs.rmSync(p.ruta('ads.txt'));
    assert.ok(hay((await p.ejecutar()).errores, /Falta ads\.txt: hay editor/));
  }, { editor: EDITOR });
  await proyecto(async (p) => {
    p.escribe('ads.txt', 'google.com, pub-9999999999999999, DIRECT, f08c47fec0942fa0\n');
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /ads\.txt no coincide con el editor/));
    assert.ok(hay(r.errores, /Páginas desactualizadas: .*ads\.txt/));
  }, { editor: EDITOR });
  await proyecto(async (p) => {
    const meta = `<meta name="google-adsense-account" content="${EDITOR}">\n`;
    p.escribe('es/creditos/index.html', fs.readFileSync(p.ruta('es/creditos/index.html'), 'utf8').replace(meta, ''));
    assert.ok(hay((await p.ejecutar()).errores, /es\/creditos\/index\.html: debe llevar una metaetiqueta google-adsense-account/));
  }, { editor: EDITOR });
  await proyecto(async (p) => {
    p.escribe('en/credits/index.html', fs.readFileSync(p.ruta('en/credits/index.html'), 'utf8').replace('<link rel="canonical"', `<meta name="google-adsense-account" content="${EDITOR}">\n<link rel="canonical"`));
    assert.ok(hay((await p.ejecutar()).errores, /en\/credits\/index\.html: lleva la metaetiqueta google-adsense-account pero no hay editor/));
  });
  // Faltan las fuentes del aviso legal.
  for (const idioma of ['en', 'es']) {
    await proyecto(async (p) => {
      fs.rmSync(p.ruta(`herramientas/contenido/${idioma}/aviso_legal.html`));
      assert.ok(hay((await p.ejecutar()).errores, new RegExp(`Falta herramientas/contenido/${idioma}/aviso_legal\\.html\\.`)));
    });
  }
});

test('398 aviso legal: preparado, con anuncios y huecos, y página que no corresponde', async () => {
  for (const dir of ['es/aviso-legal', 'en/legal-notice']) {
    await proyecto(async (p) => {
      p.escribe(`${dir}/index.html`, 'x');
      assert.ok(hay((await p.ejecutar()).errores, /^El aviso legal solo se publica con ANUNCIOS_ACTIVOS = true y sin huecos \(13\.7\.3\)\.$/));
    });
  }
  // Sin huecos y con ANUNCIOS_ACTIVOS = false: solo un aviso.
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.deepEqual(r.errores, []);
    assert.ok(hay(r.avisos, /^El aviso legal ya no tiene huecos pero no se publica hasta activar los anuncios; esos datos ya están en el repositorio público/));
  }, {
    extra: ({ escribe, ruta }) => {
      for (const idioma of ['en', 'es']) {
        const f = `herramientas/contenido/${idioma}/aviso_legal.html`;
        escribe(f, SIN_HUECOS(fs.readFileSync(ruta(f), 'utf8')));
      }
    }
  });
  // ANUNCIOS_ACTIVOS = true sigue siendo error; con huecos, además, el de los huecos de cada idioma.
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /ANUNCIOS_ACTIVOS vale true/));
    assert.ok(hay(r.errores, /^No se pueden activar los anuncios sin aviso legal: quedan huecos \[FECHA\], \[NOMBRE Y APELLIDOS\], \[NIF\], \[DOMICILIO\] en herramientas\/contenido\/es\/aviso_legal\.html\.$/));
    assert.ok(hay(r.errores, /quedan huecos .* en herramientas\/contenido\/en\/aviso_legal\.html\./));
  }, { main: `${MAIN('false').replace('ANUNCIOS_ACTIVOS = false', 'ANUNCIOS_ACTIVOS = true')}` });
});

test('399 un hueco sin rellenar en una página publicada es error; en la fuente del aviso legal, no', async () => {
  for (const [rel, de] of [['es/privacidad/index.html', '<h1>'], ['404.html', '<main id="contenido">'], ['es/creditos/index.html', '<h1>']]) {
    await proyecto(async (p) => {
      p.escribe(rel, fs.readFileSync(p.ruta(rel), 'utf8').replace(de, `${de}[NIF]`));
      assert.ok(hay((await p.ejecutar()).errores, new RegExp(`${escapar(rel)}: hueco sin rellenar \\[NIF\\]\\.`)), rel);
    });
  }
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(fs.readFileSync(p.ruta('herramientas/contenido/es/aviso_legal.html'), 'utf8').includes('[NIF]'));
    assert.ok(!hay(r.errores, /hueco sin rellenar/));
    assert.deepEqual(r.errores, []);
  });
});

test('400 las subcadenas de Google son un error en lo publicado y en js/', async () => {
  for (const s of ['adsbygoogle', 'googlesyndication', 'googletagservices', 'doubleclick', 'fundingchoices']) {
    await proyecto(async (p) => {
      p.escribe('js/otro.js', `export const X = '${s.toUpperCase()}';\n`);
      assert.ok(hay((await p.ejecutar()).errores, new RegExp(`js/otro\\.js: contiene "${s}"`)), s);
    });
  }
  await proyecto(async (p) => {
    p.escribe('es/privacidad/index.html', fs.readFileSync(p.ruta('es/privacidad/index.html'), 'utf8').replace('<h1>', '<h1>adsbygoogle'));
    assert.ok(hay((await p.ejecutar()).errores, /es\/privacidad\/index\.html: contiene "adsbygoogle"/));
  });
  await proyecto(async (p) => {
    p.escribe('robots.txt', 'User-agent: *\n# doubleclick\n');
    assert.ok(hay((await p.ejecutar()).errores, /robots\.txt: contiene "doubleclick"/));
  });
  await proyecto(async (p) => {
    p.escribe('sitemap.xml', '<!-- fundingchoices -->\n');
    assert.ok(hay((await p.ejecutar()).errores, /sitemap\.xml: contiene "fundingchoices"/));
  });
  // La CSP distinta de la spec sigue siendo un error.
  await proyecto(async (p) => {
    p.escribe('es/privacidad/index.html', fs.readFileSync(p.ruta('es/privacidad/index.html'), 'utf8').replace("default-src 'self'", "default-src 'self' https://x.test"));
    assert.ok(hay((await p.ejecutar()).errores, /es\/privacidad\/index\.html: la CSP no es la de la spec\./));
  });
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.deepEqual(r.errores, []);
  });
});

test('332 validar: lista blanca de direcciones, rutas prohibidas y direcciones de las guías fuera del juego', async () => {
  await proyecto(async (p) => {
    p.escribe('es/guia-ia/index.html', fs.readFileSync(p.ruta('es/como-jugar/index.html'), 'utf8'));
    p.escribe('en/fake-news/index.html', 'x');
    p.escribe('es/como-detectar-un-bulo/extra.html', 'x');
    p.escribe('es/como-detectar-un-bulo/sub/index.html', 'x');
    const r = await p.ejecutar();
    for (const f of ['es/guia-ia/index.html', 'en/fake-news/index.html', 'es/como-detectar-un-bulo/extra.html', 'es/como-detectar-un-bulo/sub/index.html']) {
      assert.ok(hay(r.errores, new RegExp(`${escapar(f)}: la ruta lleva una palabra prohibida`)), f);
      assert.ok(hay(r.errores, new RegExp(`Archivo inesperado en lo publicado: ${escapar(f)}`)), f);
    }
  });
  await proyecto(async (p) => {
    cambiar(p, 'es/como-jugar/index.html', 'href="../archivo/"', 'href="../how-to-spot-ai-images/"');
    assert.ok(hay((await p.ejecutar()).errores, /how-to-spot-ai-images.*no existe/));
  });
  // Las cuatro direcciones, en js/ o en la plantilla del juego, son errores.
  await proyecto(async (p) => {
    p.escribe('js/otro.js', "export const X = 'como-detectar-un-bulo';\n");
    assert.ok(hay((await p.ejecutar()).errores, /js\/otro\.js: contiene la dirección de una guía \(como-detectar-un-bulo\)/));
  });
  await proyecto(async (p) => {
    cambiar(p, 'herramientas/plantillas/juego.html', '<body data-pagina="juego">', '<body data-pagina="juego"><!-- how-to-spot-fake-news -->');
    assert.ok(hay((await p.ejecutar()).errores, /juego\.html: contiene la dirección de una guía \(how-to-spot-fake-news\)/));
  });
  // Las guías generadas son válidas: llevan las palabras en la ruta y nada más.
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.deepEqual(r.errores, []);
    for (const d of ['en/how-to-spot-ai-images', 'en/how-to-spot-fake-news', 'es/como-saber-si-una-imagen-es-ia', 'es/como-detectar-un-bulo']) {
      assert.ok(fs.existsSync(p.ruta(`${d}/index.html`)), d);
      assert.ok(fs.readFileSync(p.ruta('sitemap.xml'), 'utf8').includes(`/${d}/`), d);
    }
  });
});

test('334 validar: una imagen de un día futuro idéntica (o casi) a una de un día ya llegado es error', async () => {
  // Lanzamiento 26 de octubre y hoy 27: los días 1 y 2 han llegado, el 3 es futuro.
  const opciones = { lanzamiento: '2026-10-26', nImagenes: 3, nFacts: 3 };
  await proyecto(async (p) => {
    assert.deepEqual((await p.ejecutar()).errores, []);
    const dias = JSON.parse(fs.readFileSync(p.ruta('data/calendario.json'), 'utf8')).dias;
    // Copia byte a byte, con otro nombre, del primer archivo del día 1 en el día 3.
    fs.copyFileSync(p.ruta(`casos/${dias[0].pruebas[0]}.webp`), p.ruta(`casos/${dias[2].pruebas[1]}.webp`));
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /La prueba 2 del día 3 repite la prueba 1 del día 1, que ya ha llegado: una imagen jugada o archivada no puede volver en un día futuro\./), r.errores.join('\n'));
    assert.ok(!hay(r.errores, /día 3 repite la prueba \d del día 2/));
  }, opciones);
  // Sin lanzamiento no hay días llegados: la misma copia no da error.
  await proyecto(async (p) => {
    const dias = JSON.parse(fs.readFileSync(p.ruta('data/calendario.json'), 'utf8')).dias;
    fs.copyFileSync(p.ruta(`casos/${dias[0].pruebas[0]}.webp`), p.ruta(`casos/${dias[2].pruebas[1]}.webp`));
    assert.ok(!hay((await p.ejecutar()).errores, /repite la prueba/));
  }, { nImagenes: 3, nFacts: 3 });
  // Con banco: dHash a distancia <= 5 (el del día 1 es 0 y el del día 3 tiene 5 bits).
  await proyecto(async (p) => {
    const dias = JSON.parse(fs.readFileSync(p.ruta('data/calendario.json'), 'utf8')).dias;
    const hex = (n) => n.toString(16).padStart(16, '0');
    const imagenes = dias.flatMap((d) =>
      d.pruebas.map((id, i) => {
        const gen = i === 0 || i === 3;
        const f = FUENTES.find((x) => x.tipo === (gen ? 'generada' : 'autentica'));
        let dhash = (BigInt(d.n * 5 + i) * 0x9e3779b97f4a7c15n) % (1n << 64n);
        if (d.n === 1 && i === 0) dhash = 0n;
        if (d.n === 3 && i === 1) dhash = 0x1fn;
        return { id, tipo: gen ? 'generada' : 'autentica', dia: d.n, tema: d.tema.en, fuente: f.fuente, licencia: f.licencia, original: `x/${id}`, dhash: hex(dhash), recorte: 'atencion', alta: '2026-10-01' };
      })
    );
    p.escribe('herramientas/banco.json', JSON.stringify({ version: 3, imagenes }));
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /La prueba 2 del día 3 repite la prueba 1 del día 1, que ya ha llegado/), r.errores.join('\n'));
  }, opciones);
});

test('el mensaje de reutilización no lleva el tipo, el tema ni palabras prohibidas', async () => {
  const { contienePalabraProhibida } = await import('../herramientas/temas.mjs');
  await proyecto(async (p) => {
    const dias = JSON.parse(fs.readFileSync(p.ruta('data/calendario.json'), 'utf8')).dias;
    fs.copyFileSync(p.ruta(`casos/${dias[0].pruebas[0]}.webp`), p.ruta(`casos/${dias[2].pruebas[0]}.webp`));
    const m = (await p.ejecutar()).errores.find((e) => /repite la prueba/.test(e));
    assert.ok(m);
    assert.equal(contienePalabraProhibida(m), null);
    assert.ok(!/autentica|generada|Topic/.test(m));
  }, { lanzamiento: '2026-10-26', nImagenes: 3, nFacts: 3 });
});

// ---------- La caja fuerte: datos de data/caja (15.10.2, puntos 1 y 2; parte de datos de 454) ----------

test('454 caja: sin data/caja, cada día es un error "Día N sin caja"; con todas, sin errores de caja', async () => {
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(r.errores.includes('Caja 1 sin crear: ejecuta npm run caja.'));
    assert.ok(r.errores.includes('Caja 3 sin crear: ejecuta npm run caja.'));
  }, { ...{ lanzamiento: '2026-11-01', nImagenes: 44, nFacts: 44 }, caja: false });
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.ok(!hay(r.errores, /caja/i), r.errores.join(String.fromCharCode(10)));
    assert.ok(r.informe.includes('Días de La caja fuerte: 3.'));
  }, { lanzamiento: '2026-11-01', nImagenes: 44, nFacts: 44 });
  // 16.10.3: el lanzamiento del calendario debe coincidir con LANZAMIENTOS.
  await proyecto(async (p) => {
    const r = await p.ejecutar({ comprobarLanzamientos: true });
    assert.ok(hay(r.errores, /calendario.lanzamiento no coincide con LANZAMIENTOS/));
  }, { lanzamiento: '2026-11-02' });
});

test('454 caja: falta un día, caja sin caso, bloque que no se descifra, estructura y mes erróneos', async () => {
  const leerCaja = (p, mes) => JSON.parse(fs.readFileSync(p.ruta('data', 'caja', `${mes}.json`), 'utf8'));
  // Falta la caja del último día.
  await proyecto(async (p) => {
    const c = leerCaja(p, '2026-12');
    p.escribe('data/caja/2026-12.json', json({ ...c, dias: c.dias.slice(0, 2) }));
    const r = await p.ejecutar();
    assert.ok(r.errores.includes('Caja 3 sin crear: ejecuta npm run caja.'));
  }, { lanzamiento: '2026-11-01', nImagenes: 44, nFacts: 44 });
  // Caja de un día sin caso.
  await proyecto(async (p) => {
    const c = leerCaja(p, '2026-12');
    const extra = { n: 4, clave: 'AAAAAAAA', bloque4: c.dias[0].bloque4, bloque5: c.dias[0].bloque5 };
    p.escribe('data/caja/2026-12.json', json({ ...c, dias: [...c.dias, extra] }));
    const r = await p.ejecutar();
    assert.ok(r.errores.includes('La caja 4 no corresponde a ningún día con caso (ni imágenes ni afirmaciones desde 2026-12-12).'));
  }, { lanzamiento: '2026-11-01', nImagenes: 44, nFacts: 44 });
  // [3.4b] Bloques con el formato correcto que no se descifran: cifras repetidas, letras, semilla del otro bloque.
  await proyecto(async (p) => {
    const c = leerCaja(p, '2026-12');
    const [d1, d2] = c.dias;
    const bytes = (s) => Uint8Array.from(s, (x) => x.charCodeAt(0));
    const repetidas = ofuscarBloque(bytes('11234'), `${d2.clave}|${d2.n}|caja5`, 64, CERO);
    const letras = ofuscarBloque(bytes('abcd'), `${d2.clave}|${d2.n}|caja4`, 64, CERO);
    c.dias[1] = { ...d2, bloque4: letras, bloque5: repetidas };
    // Día 1: los bloques intercambiados (cada uno con la semilla del otro) no se descifran.
    c.dias[0] = { ...d1, bloque4: d1.bloque5, bloque5: d1.bloque4 };
    p.escribe('data/caja/2026-12.json', json(c));
    const r = await p.ejecutar();
    assert.ok(r.errores.includes('Día 2: el código de 4 cifras no es válido o repite cifras (data/caja/2026-12.json).'), r.errores.join('\n'));
    assert.ok(r.errores.includes('Día 2: el código de 5 cifras no es válido o repite cifras (data/caja/2026-12.json).'));
    assert.ok(r.errores.includes('Día 1: el código de 4 cifras no es válido o repite cifras (data/caja/2026-12.json).'));
    assert.ok(r.errores.includes('Día 1: el código de 5 cifras no es válido o repite cifras (data/caja/2026-12.json).'));
    assert.ok(!r.errores.some((e) => e.includes(repetidas) || e.includes(letras)), 'no imprime el bloque');
  }, { lanzamiento: '2026-11-01', nImagenes: 44, nFacts: 44 });
  // [3.4b] Un archivo de la versión 1 es un error con su mensaje.
  await proyecto(async (p) => {
    const c = leerCaja(p, '2026-12');
    const v1 = { version: 1, mes: '2026-12', dias: c.dias.map((d) => ({ n: d.n, clave: d.clave, bloque: d.bloque5 })) };
    p.escribe('data/caja/2026-12.json', json(v1));
    const r = await p.ejecutar();
    assert.ok(r.errores.includes('data/caja/2026-12.json es de la versión 1 (numeración común): ejecuta npm run caja -- --regenerar'), r.errores.join('\n'));
  }, { lanzamiento: '2026-11-01', nImagenes: 44, nFacts: 44 });
  // Campo extra (p. ej. el código en claro) o archivo con nombre o mes erróneo.
  await proyecto(async (p) => {
    const c = leerCaja(p, '2026-12');
    p.escribe('data/caja/2026-12.json', json({ ...c, dias: c.dias.map((d) => ({ ...d, tema: 'x' })) }));
    p.escribe('data/caja/caja.json', json(c));
    p.escribe('data/caja/2026-10.json', json({ ...c, mes: '2026-10' }));
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /^data\/caja\/2026-12\.json: no tiene la estructura de la versión 3/));
    assert.ok(hay(r.errores, /^data\/caja\/caja\.json: el nombre debe ser AAAA-MM\.json\.$/));
    assert.ok(hay(r.errores, /^data\/caja\/2026-10\.json: la caja 1 no pertenece a ese mes\.$/));
  }, { lanzamiento: '2026-11-01', nImagenes: 44, nFacts: 44 });
});

test('454 caja: aviso (nunca error) si 2 días o más tienen el código de 4 igual al principio del de 5', async () => {
  const conPrefijo = (p, ns) => {
    const c = JSON.parse(fs.readFileSync(p.ruta('data', 'caja', '2026-12.json'), 'utf8'));
    c.dias = c.dias.map((d) => (ns.includes(d.n) ? { ...d, bloque4: ofuscarCodigo('3184', d.clave, d.n, CERO), bloque5: ofuscarCodigo('31840', d.clave, d.n, CERO) } : d));
    p.escribe('data/caja/2026-12.json', json(c));
  };
  await proyecto(async (p) => {
    conPrefijo(p, [1]);
    const r = await p.ejecutar({ estricto: true });
    assert.ok(!hay(r.avisos, /igual al principio/));
  }, { lanzamiento: '2026-11-01', nImagenes: 44, nFacts: 44 });
  await proyecto(async (p) => {
    conPrefijo(p, [1, 3]);
    const r = await p.ejecutar({ estricto: true });
    assert.ok(r.avisos.includes('2 días con el código de 4 igual al principio del de 5: comprueba que se generan por separado.'), r.avisos.join('\n'));
    assert.ok(!hay(r.errores, /igual al principio/));
  }, { lanzamiento: '2026-11-01', nImagenes: 44, nFacts: 44 });
});

// ---------- La caja fuerte en lo publicado (16.9.4, puntos 4 a 6; criterios 454 y 491) ----------

// Lanzamiento 2026-11-01 y hoy 2026-12-15 en Madrid (caso 45, caja 4): cajas 1 a 3 terminadas, la 4 es hoy y de la 5 a la 9 son futuras.
const CAJA_HOY = { ahoraMs: Date.parse('2026-12-15T12:00:00Z'), hoyISO: '2026-12-15' };
const CAJA_PUBLICADA = { lanzamiento: '2026-11-01', nImagenes: 50, nFacts: 50, ...CAJA_HOY };
const PAG_CAJA = { en: 'en/archive/safe/index.html', es: 'es/archivo/caja/index.html' };
// Códigos del proyecto de prueba (fijos con azarFijo). Nunca se imprimen. codigos: los de 5 cifras; cuatros: los de 4.
const leerCodigos = (p, longitud) => {
  const c = new Map();
  for (const f of fs.readdirSync(p.ruta('data', 'caja'))) {
    for (const d of JSON.parse(fs.readFileSync(p.ruta('data', 'caja', f), 'utf8')).dias) {
      c.set(d.n, desofuscarCodigo(longitud === 4 ? d.bloque4 : d.bloque5, d.clave, d.n, longitud));
    }
  }
  return c;
};
const codigosDe = (p) => leerCodigos(p, 5);
const cuatrosDe = (p) => leerCodigos(p, 4);
const sinCodigos = (r, codigos, cuatros = new Map()) => {
  const todo = [...r.errores, ...r.avisos, ...r.informe].join('\n');
  for (const c of [...codigos.values(), ...cuatros.values()]) assert.ok(!new RegExp(`(?<![0-9])${c}(?![0-9])`).test(todo), 'un mensaje de validar lleva un código de la caja');
};
const celdas = (p, idioma, n) => `<td class="archivo-codigo" data-longitud="4">${cuatrosDe(p).get(n)}</td><td class="archivo-codigo" data-longitud="5">${codigosDe(p).get(n)}</td>`;

test('491 caja publicada: la página de la caja tiene una fila por caja terminada y nada más; sin errores ni avisos de la caja', async () => {
  await proyecto(async (p) => {
    const codigos = codigosDe(p);
    const cuatros = cuatrosDe(p);
    assert.equal(codigos.size, 9);
    for (const idioma of ['en', 'es']) {
      const t = fs.readFileSync(p.ruta(PAG_CAJA[idioma]), 'utf8');
      assert.deepEqual([...t.matchAll(/<tr data-caja="(\d+)"/g)].map((m) => m[1]), ['3', '2', '1']);
      assert.ok(t.includes(celdas(p, idioma, 1)));
      assert.ok(!t.includes('noindex'));
    }
    for (const f of ['en/archive/case-1/index.html', 'es/archivo/caso-44/index.html']) assert.ok(!fs.readFileSync(p.ruta(f), 'utf8').includes('archivo-codigo'));
    const r = await p.ejecutar({ estricto: true });
    assert.ok(!hay(r.errores, /caja|archivo-codigo/i), r.errores.join('\n'));
    assert.ok(!hay(r.avisos, /caja/i), r.avisos.join('\n'));
    sinCodigos(r, codigos, cuatros);
  }, CAJA_PUBLICADA);
});

test('491 caja publicada: archivo-codigo fuera de la página de la caja (juego, otra página, página de un día) es error; el de hoy es solo aviso', async () => {
  await proyecto(async (p) => {
    const codigos = codigosDe(p);
    const cuatros = cuatrosDe(p);
    cambiar(p, 'en/index.html', '</body>', `<p class="archivo-codigo">${cuatros.get(5)}</p></body>`);
    cambiar(p, 'es/como-jugar/index.html', '<h1>', `<div class="hoja archivo-codigo"></div><h1>`);
    cambiar(p, 'es/archivo/caso-3/index.html', '<h1>', `<p class="archivo-codigo">x</p><h1>`);
    const r = await p.ejecutar();
    for (const f of ['en/index.html', 'es/como-jugar/index.html', 'es/archivo/caso-3/index.html']) {
      assert.ok(r.errores.includes(`${f}: lleva el código de La caja fuerte (archivo-codigo) y no es la página de la caja (16.9.4).`), r.errores.join('\n'));
    }
    assert.ok(hay(r.avisos, /^en\/index\.html: aparece como número el código de la caja 5 \(hoy o futuro\)/));
    sinCodigos(r, codigos, cuatros);
  }, CAJA_PUBLICADA);
});

test('491 caja publicada: fila de una caja no terminada, fila que falta, orden cambiado, código de otra caja u orden de columnas son errores', async () => {
  await proyecto(async (p) => {
    const codigos = codigosDe(p);
    const cuatros = cuatrosDe(p);
    // en: el código de 5 cifras de la caja 2 es el de la 3. es: una fila de la caja 4 (hoy). Las dos con cabeceras bien.
    cambiar(p, PAG_CAJA.en, `<td class="archivo-codigo" data-longitud="5">${codigos.get(2)}</td>`, `<td class="archivo-codigo" data-longitud="5">${codigos.get(3)}</td>`);
    cambiar(p, PAG_CAJA.es, '<tbody>', `<tbody>\n    <tr data-caja="4"><th scope="row">n.º 4</th><td>x</td>${celdas(p, 'es', 4)}</tr>`);
    const r = await p.ejecutar();
    assert.ok(r.errores.includes(`${PAG_CAJA.en}: el código de 5 cifras de la caja 2 no es el de esa caja.`), r.errores.join('\n'));
    assert.ok(hay(r.errores, /^es\/archivo\/caja\/index\.html: las filas de la caja \(4, 3, 2, 1\) no son exactamente las cajas terminadas \(3, 2, 1\)/));
    sinCodigos(r, codigos, cuatros);
  }, CAJA_PUBLICADA);
  await proyecto(async (p) => {
    const t = fs.readFileSync(p.ruta(PAG_CAJA.en), 'utf8');
    const fila = (n) => new RegExp(`\\s*<tr data-caja="${n}">.*?</tr>`).exec(t)[0];
    // Falta la fila 1 y las filas 2 y 3 están en orden ascendente.
    p.escribe(PAG_CAJA.en, t.replace(fila(1), '').replace(fila(3), '').replace(fila(2), `${fila(2)}${fila(3)}`));
    // Las columnas intercambiadas.
    cambiar(p, PAG_CAJA.es, celdas(p, 'es', 1), `<td class="archivo-codigo" data-longitud="5">${codigosDe(p).get(1)}</td><td class="archivo-codigo" data-longitud="4">${cuatrosDe(p).get(1)}</td>`);
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /^en\/archive\/safe\/index\.html: las filas de la caja \(2, 3\) no son exactamente/), r.errores.join('\n'));
    assert.ok(r.errores.includes('es/archivo/caja/index.html: el código n.º 1 de la caja 1 debe llevar data-longitud="4".'));
  }, CAJA_PUBLICADA);
});

test('491 caja: la página vacía debe llevar noindex y no estar en el sitemap; con filas, al revés', async () => {
  // Hoy es la caja 1 (2026-12-12): ninguna terminada, la página sale vacía.
  const vacia = { ...CAJA_PUBLICADA, ahoraMs: Date.parse('2026-12-12T12:00:00Z'), hoyISO: '2026-12-12' };
  await proyecto(async (p) => {
    for (const idioma of ['en', 'es']) {
      const t = fs.readFileSync(p.ruta(PAG_CAJA[idioma]), 'utf8');
      assert.ok(t.includes('noindex') && !t.includes('<table') && !t.includes('archivo-codigo'));
    }
    const r = await p.ejecutar({ estricto: true });
    assert.ok(!hay(r.errores, /caja|archivo-codigo/i), r.errores.join('\n'));
    cambiar(p, PAG_CAJA.en, '<meta name="robots" content="noindex">', '');
    cambiar(p, 'sitemap.xml', '</urlset>', '  <url><loc>https://identifaiit.com/es/archivo/caja/</loc></url>\n</urlset>');
    const r2 = await p.ejecutar();
    assert.ok(r2.errores.includes('en/archive/safe/index.html: la página de la caja debe ser (vacía ⇔ noindex ⇔ fuera del sitemap) (16.9.2).'), r2.errores.join('\n'));
    assert.ok(r2.errores.includes('es/archivo/caja/index.html: la página de la caja debe ser (vacía ⇔ noindex ⇔ fuera del sitemap) (16.9.2).'));
  }, vacia);
  // Con filas: noindex puesto a mano o fuera del sitemap también son errores.
  await proyecto(async (p) => {
    cambiar(p, 'sitemap.xml', '  <url><loc>https://identifaiit.com/en/archive/safe/</loc></url>\n', '');
    const r = await p.ejecutar();
    assert.ok(r.errores.includes('en/archive/safe/index.html: la página de la caja debe ser (vacía ⇔ noindex ⇔ fuera del sitemap) (16.9.2).'), r.errores.join('\n'));
  }, CAJA_PUBLICADA);
});

test('454 caja: un código entre comillas en js/ o en una plantilla es error; como número suelto en js/, no', async () => {
  await proyecto(async (p) => {
    const codigos = codigosDe(p);
    p.escribe('js/uno.js', `export const a = '${codigos.get(1)}';\n`);
    p.escribe('js/dos.js', `export const b = "${codigos.get(9)}";\n`);
    p.escribe('js/tres.js', `export const c = \`${codigos.get(5)}\`;\n`);
    p.escribe('js/cuatro.js', `export const d = ${codigos.get(6)};\n`);
    p.escribe('js/cinco.js', `export const e = '${cuatrosDe(p).get(4)}';\n`);
    cambiar(p, 'herramientas/plantillas/juego.html', '<body data-pagina="juego">', `<body data-pagina="juego"><span data-x="${codigos.get(8)}"></span>`);
    const r = await p.ejecutar();
    assert.ok(r.errores.includes('js/uno.js: contiene entre comillas el código de La caja fuerte del día 1 (15.10.2).'), r.errores.join('\n'));
    assert.ok(r.errores.includes('js/dos.js: contiene entre comillas el código de La caja fuerte del día 9 (15.10.2).'));
    assert.ok(r.errores.includes('js/tres.js: contiene entre comillas el código de La caja fuerte del día 5 (15.10.2).'));
    assert.ok(!hay(r.errores, /^js\/cuatro\.js/));
    assert.ok(r.errores.includes('js/cinco.js: contiene entre comillas el código de La caja fuerte del día 4 (15.10.2).'));
    assert.ok(r.errores.includes('herramientas/plantillas/juego.html: contiene entre comillas el código de La caja fuerte del día 8 (15.10.2).'));
    sinCodigos(r, codigos);
  }, CAJA_PUBLICADA);
});

test('454 caja: el código de hoy o de un día futuro como palabra en una página es solo un aviso, también con --estricto; el de una caja terminada, nada', async () => {
  await proyecto(async (p) => {
    const codigos = codigosDe(p);
    const anadir = (rel, texto) => cambiar(p, rel, '</main>', `<p>${texto}</p></main>`);
    anadir('es/sobre-el-juego/index.html', `Ref. ${codigos.get(4)}.`);
    anadir('en/about/index.html', `x${codigos.get(9)}y`);
    anadir('en/faq/index.html', `1${codigos.get(9)}`); // dentro de un número más largo: no cuenta
    anadir('en/how-to-play/index.html', `${codigos.get(2)}`); // caja terminada: no cuenta
    // [3.4b] El de 4 cifras de una caja futura: aviso en el juego, nada en una guía o norma (años de 4 cifras).
    cambiar(p, 'es/index.html', '</body>', `<p>${cuatrosDe(p).get(9)}</p></body>`);
    anadir('es/preguntas-frecuentes/index.html', `${cuatrosDe(p).get(9)}`);
    const r = await p.ejecutar({ estricto: true });
    assert.ok(hay(r.avisos, /^es\/sobre-el-juego\/index\.html: aparece como número el código de la caja 4 \(hoy o futuro\); revisa a mano/));
    assert.ok(hay(r.avisos, /^en\/about\/index\.html: aparece como número el código de la caja 9/));
    assert.ok(!hay(r.avisos, /^en\/faq\/index\.html: aparece/) && !hay(r.avisos, /^en\/how-to-play\/index\.html: aparece/));
    assert.ok(hay(r.avisos, /^es\/index\.html: aparece como número el código de la caja 9/));
    assert.ok(!hay(r.avisos, /^es\/preguntas-frecuentes\/index\.html: aparece/));
    assert.ok(!hay(r.errores, /aparece como número/));
    sinCodigos(r, codigos, cuatrosDe(p));
  }, CAJA_PUBLICADA);
});

test('454 caja: el sitemap no enlaza días no terminados', async () => {
  await proyecto(async (p) => {
    cambiar(p, 'sitemap.xml', '</urlset>', '  <url><loc>https://identifaiit.com/en/archive/case-45/</loc></url>\n</urlset>');
    const r = await p.ejecutar();
    assert.ok(r.errores.includes('sitemap.xml: enlaza el caso n.º 45, que no ha terminado según la hora de España.'), r.errores.join('\n'));
  }, CAJA_PUBLICADA);
});

// ---------- Mensaje interceptado: nada se publica sin fecha, URL, nombres neutros y marcas (540) ----------

const URLS_MENSAJE = [
  "export const URL_TATOEBA_FRASE = 'https://tatoeba.org/en/sentences/show/';",
  "export const URL_CC_BY_2_FR = 'https://creativecommons.org/licenses/by/2.0/fr/';",
  "export const URL_CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/';"
].join('\n');

test('540 nada de Mensaje interceptado sin fecha: datos, fuentes, páginas y sitemap', async () => {
  await proyecto(async (p) => {
    const r = await p.ejecutar();
    assert.deepEqual(r.errores, []);
  });
  for (const [rel, texto] of [['data/mensajes/1.json', '{}'], ['fonts/mensajes/abcdefghij.woff2', 'x'], ['fonts/OFL-noto.txt', 'OFL']]) {
    await proyecto(async (p) => {
      p.escribe(rel, texto);
      const r = await p.ejecutar();
      assert.ok(hay(r.errores, /^Mensaje interceptado no tiene fecha de lanzamiento: data\/mensajes\/ y fonts\/mensajes\/ no se publican todavía\.$/), `${rel}: ${r.errores.join(' | ')}`);
    });
  }
  await proyecto(async (p) => {
    cambiar(p, 'es/como-jugar/index.html', '<h1>', '<p>Tatoeba</p><h1>');
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /^es\/como-jugar\/index\.html: habla de Mensaje interceptado/), r.errores.join(' | '));
  });
  await proyecto(async (p) => {
    cambiar(p, 'sitemap.xml', '</urlset>', '<url><loc>https://identifaiit.com/en/intercepted-message/</loc></url></urlset>');
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /^sitemap\.xml: tiene una dirección de Mensaje interceptado/), r.errores.join(' | '));
  });
});

test('540 con fecha de lanzamiento: hace falta fonts/OFL-noto.txt y la sección de créditos', async () => {
  await proyecto(async (p) => {
    const r = await p.ejecutar({ lanzamientoMensaje: '2999-01-01' });
    assert.ok(hay(r.errores, /^Falta fonts\/OFL-noto\.txt/), r.errores.join(' | '));
    assert.ok(hay(r.errores, /^en\/credits\/index\.html: falta la sección de créditos de Mensaje interceptado/));
    assert.ok(hay(r.errores, /^es\/creditos\/index\.html: falta la sección de créditos de Mensaje interceptado/));
  });
});

test('540 URL externas en js/: solo las tres constantes de js/mensaje.js, comparadas literalmente', async () => {
  await proyecto(async (p) => {
    p.escribe('js/mensaje.js', `// prueba\n${URLS_MENSAJE}\n`);
    const r = await p.ejecutar();
    assert.ok(!hay(r.errores, /URL externa/), r.errores.join(' | '));
  }, {});
  await proyecto(async (p) => {
    p.escribe('js/mensaje.js', `${URLS_MENSAJE}\nexport const OTRA = 'https://example.com/';\n`);
    assert.ok(hay((await p.ejecutar()).errores, /^js\/mensaje\.js: contiene una URL externa/));
  });
  await proyecto(async (p) => {
    p.escribe('js/mensaje.js', URLS_MENSAJE.replace('show/', 'show/x/') + '\n');
    assert.ok(hay((await p.ejecutar()).errores, /^js\/mensaje\.js: contiene una URL externa/), 'una constante cambiada ya no vale');
  });
  await proyecto(async (p) => {
    p.escribe('js/otro.js', `${URLS_MENSAJE}\n`);
    assert.ok(hay((await p.ejecutar()).errores, /^js\/otro\.js: contiene una URL externa/), 'en otro archivo, ninguna');
  });
});

test('540 nombres neutros: invent, falsific, forger, madeup y made-up en la plantilla y los CSS; data-verdad en la plantilla', async () => {
  for (const [html, patron] of [
    ['<div id="mensaje-inventado"></div>', /id="mensaje-inventado" contiene "invent"/],
    ['<div class="sello-falsificacion"></div>', /class="sello-falsificacion" contiene "falsific"/],
    ['<div data-forgery="x"></div>', /el atributo data-forgery contiene "forger"/],
    ['<div data-modo="made-up"></div>', /data-modo="made-up" contiene "made-up"/],
    ['<div data-verdad="1"></div>', /data-verdad no puede estar en la plantilla/]
  ]) {
    await proyecto(async (p) => {
      cambiar(p, 'herramientas/plantillas/juego.html', '</body>', `${html}</body>`);
      const r = await p.ejecutar();
      assert.ok(hay(r.errores, new RegExp(`^herramientas/plantillas/juego\\.html: .*${patron.source}`)) || hay(r.errores, patron), `${html}: ${r.errores.join(' | ')}`);
    });
  }
  await proyecto(async (p) => {
    p.escribe('css/componentes.css', '/* .invent */\n.sello-madeup:hover, #x[data-forgery] { color: red; }\n@keyframes inventado { to { opacity: 0; } }\n.ok { color: red; }\n');
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /^css\/componentes\.css: el selector "\.sello-madeup" contiene "madeup"/), r.errores.join(' | '));
    assert.ok(hay(r.errores, /^css\/componentes\.css: el selector "\[data-forgery\]" contiene "forger"/));
    assert.equal(r.errores.filter((e) => /^css\/componentes\.css: el selector/.test(e)).length, 2, 'ni comentarios ni @keyframes ni .ok');
  });
});

test('540 contenido condicionado: marcas solo-mensaje desemparejadas o anidadas, con archivo y línea', async () => {
  await proyecto(async (p) => {
    cambiar(p, 'herramientas/contenido/es/cookies.html', '<!-- /solo-mensaje -->', '');
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /^herramientas\/contenido\/es\/cookies\.html: línea \d+: apertura de solo-mensaje sin cierre/), r.errores.join(' | '));
  });
  await proyecto(async (p) => {
    cambiar(p, 'herramientas/contenido/en/cookies.html', '<!-- solo-mensaje -->', '<!-- solo-mensaje -->\n<!-- solo-mensaje -->');
    const r = await p.ejecutar();
    assert.ok(hay(r.errores, /^herramientas\/contenido\/en\/cookies\.html: línea \d+: marca solo-mensaje anidada/), r.errores.join(' | '));
  });
});
