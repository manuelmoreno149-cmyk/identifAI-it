// Imagen PNG para compartir [14.3]: criterios 408 a 416.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DISENO,
  datosTarjeta,
  partirLineas,
  nombrePng,
  dibujarTarjeta,
  crearPng,
  compartirPng
} from '../js/compartir.js';
import { TEXTOS } from '../js/textos.js';
import { IDIOMAS, LOCALES, formatearFecha } from '../js/diario.js';
import { contienePalabraProhibida } from '../herramientas/temas.mjs';

const TEMA = { es: 'Baloncesto', en: 'Basketball' };

function base(idioma, extra = {}) {
  return {
    reto: 'imagenes',
    n: 36,
    fechaTexto: formatearFecha('2026-12-06', idioma),
    tema: TEMA[idioma],
    nombreModo: TEXTOS[idioma].portada.modo_perro,
    resultados: 'AAFAA',
    racha: 5,
    archivo: false,
    locale: LOCALES[idioma],
    textos: TEXTOS[idioma].tarjeta,
    ...extra
  };
}

test('408. datosTarjeta da exactamente el ejemplo de 14.3.6 (es) y sus equivalentes en inglés', () => {
  assert.deepEqual(datosTarjeta(base('es')), {
    pleno: false,
    aciertos: 4,
    paleta: 'normal',
    logo: 'identifAI-it',
    caso: 'CASO N.º 36 · 6 DIC 2026',
    pestana: 'EXP. 01 · IMÁGENES · MODO EXTREMO',
    tema: 'TEMA: BALONCESTO',
    sello: { titulo: 'CASO CERRADO', estrellas: false, nota: '4/5' },
    frase: 'ESTÁS CERCA DE SER IMBATIBLE',
    polaroids: [true, true, false, true, true],
    pie: { izquierda: 'RACHA · 5 DÍAS', derecha: 'identifaiit.com' }
  });
  const en = datosTarjeta(base('en'));
  assert.equal(en.caso, 'CASE No. 36 · DEC 6, 2026');
  assert.equal(en.pestana, 'FILE 01 · IMAGES · EXTREME MODE');
  assert.equal(en.pie.izquierda, 'STREAK · 5 DAYS');
  assert.equal(en.frase, "YOU'RE CLOSE TO UNBEATABLE");
  assert.equal(en.tema, 'THEME: BASKETBALL');
});

test('408. la pestaña lleva el modo jugado en mayúsculas', () => {
  for (const idioma of IDIOMAS) {
    for (const modo of ['investigador', 'normal', 'perro']) {
      const d = datosTarjeta(base(idioma, { nombreModo: TEXTOS[idioma].portada[`modo_${modo}`] }));
      assert.ok(d.pestana.includes(TEXTOS[idioma].portada[`modo_${modo}`].toLocaleUpperCase(LOCALES[idioma])));
    }
  }
});

test('409. pleno y racha (0, 1, varios)', () => {
  const es = datosTarjeta(base('es', { resultados: 'AAAAA', racha: 12 }));
  assert.equal(es.pleno, true);
  assert.equal(es.paleta, 'pleno');
  assert.deepEqual(es.sello, { titulo: 'PLENO', estrellas: true, nota: '5/5' });
  assert.equal(es.pie.izquierda, 'PLENO · RACHA 12 DÍAS');
  assert.equal(datosTarjeta(base('en', { resultados: 'AAAAA', racha: 12 })).pie.izquierda, 'PERFECT · STREAK 12 DAYS');
  assert.equal(datosTarjeta(base('en', { resultados: 'AAAAA', racha: 12 })).sello.titulo, 'PERFECT');
  assert.equal(datosTarjeta(base('es', { racha: 1 })).pie.izquierda, 'RACHA · 1 DÍA');
  assert.equal(datosTarjeta(base('en', { racha: 1 })).pie.izquierda, 'STREAK · 1 DAY');
  assert.equal(datosTarjeta(base('es', { racha: 1, resultados: 'AAAAA' })).pie.izquierda, 'PLENO · RACHA 1 DÍA');
  assert.equal(datosTarjeta(base('en', { racha: 1, resultados: 'AAAAA' })).pie.izquierda, 'PERFECT · STREAK 1 DAY');
  assert.equal(datosTarjeta(base('es', { racha: 0 })).pie.izquierda, 'RACHA · 0 DÍAS');
  assert.equal(datosTarjeta(base('en', { racha: 0 })).pie.izquierda, 'STREAK · 0 DAYS');
});

test('410. caso del archivo: etiqueta "(ARCHIVO)" y sin racha', () => {
  const extra = { archivo: true, n: 12, fechaTexto: formatearFecha('2026-11-12', 'es') };
  const es = datosTarjeta(base('es', extra));
  assert.equal(es.caso, 'CASO N.º 12 (ARCHIVO) · 12 NOV 2026');
  assert.equal(es.pie.izquierda, 'CASO DEL ARCHIVO');
  const en = datosTarjeta(base('en', { ...extra, fechaTexto: formatearFecha('2026-11-12', 'en') }));
  assert.equal(en.caso, 'CASE No. 12 (ARCHIVE) · NOV 12, 2026');
  assert.equal(en.pie.izquierda, 'ARCHIVED CASE');
  assert.equal(datosTarjeta(base('es', { ...extra, resultados: 'AAAAA' })).pie.izquierda, 'PLENO · CASO DEL ARCHIVO');
  assert.equal(datosTarjeta(base('en', { ...extra, resultados: 'AAAAA' })).pie.izquierda, 'PERFECT · ARCHIVED CASE');
  for (const idioma of IDIOMAS) {
    for (const resultados of ['AAFAA', 'AAAAA', 'FFFFF']) {
      const json = JSON.stringify(datosTarjeta(base(idioma, { ...extra, resultados })));
      assert.equal(json.includes('RACHA'), false);
      assert.equal(json.includes('STREAK'), false);
    }
  }
});

test('411. frases por aciertos, polaroids por posición, Fact or Fake sin modo, entradas no válidas', () => {
  const patrones = ['FFFFF', 'AFFFF', 'AAFF-', 'AAAF-', 'AAAAF', 'AAAAA'];
  for (const idioma of IDIOMAS) {
    const T = TEXTOS[idioma].tarjeta;
    for (const reto of ['imagenes', 'afirmaciones']) {
      const frases = reto === 'imagenes' ? T.frases_imagenes : T.frases_afirmaciones;
      patrones.forEach((resultados, aciertos) => {
        const d = datosTarjeta(base(idioma, { reto, resultados, nombreModo: reto === 'imagenes' ? 'Normal' : null }));
        assert.equal(d.aciertos, aciertos);
        assert.equal(d.frase, frases[aciertos].toLocaleUpperCase(LOCALES[idioma]));
        assert.deepEqual(d.polaroids, [...resultados].map((c) => c === 'A'));
      });
    }
  }
  const fof = datosTarjeta(base('es', { reto: 'afirmaciones', nombreModo: null, tema: null }));
  assert.equal(fof.pestana, 'EXP. 02 · ¿DATO O BULO?');
  assert.equal(fof.tema, null);
  assert.equal(datosTarjeta(base('en', { reto: 'afirmaciones', nombreModo: null })).pestana, 'FILE 02 · FACT OR FAKE');
  assert.deepEqual(datosTarjeta(base('es', { resultados: 'A-F-A' })).polaroids, [true, false, false, false, true]);
  for (const resultados of ['AAAA', 'AAXAA', null, 'AAAAAA', undefined, 12345]) {
    assert.throws(() => datosTarjeta(base('es', { resultados })), TypeError, String(resultados));
  }
  assert.throws(() => datosTarjeta(base('es', { reto: 'titulares' })), TypeError);
});

test('412. los datos de la tarjeta no llevan nada secreto', () => {
  const VETADAS = ['REAL', 'IA', 'AI', 'FACT', 'FAKE', 'DATO', 'BULO', 'AUTENTICA', 'AUTÉNTICA', 'GENERADA'];
  const NOMBRES = ['¿DATO O BULO?', 'FACT OR FAKE'];
  for (const idioma of IDIOMAS) {
    const T = TEXTOS[idioma].tarjeta;
    const frase0 = T.frases_imagenes[0].toLocaleUpperCase(LOCALES[idioma]);
    for (const reto of ['imagenes', 'afirmaciones']) {
      for (const resultados of ['FFFFF', 'AFAFA', 'AAAAA']) {
        for (const archivo of [false, true]) {
          const d = datosTarjeta(
            base(idioma, { reto, resultados, archivo, nombreModo: reto === 'imagenes' ? TEXTOS[idioma].portada.modo_normal : null })
          );
          let json = JSON.stringify(d).toLocaleUpperCase(LOCALES[idioma]);
          for (const nombre of NOMBRES) json = json.split(nombre).join(' ');
          json = json.split(frase0).join(' ');
          const palabras = json.split(/[^\p{L}\p{N}]+/u);
          for (const v of VETADAS) assert.equal(palabras.includes(v), false, `${idioma} ${reto} ${resultados}: ${v}`);
        }
      }
    }
  }
  // La firma no admite verdades: aunque se pasen, no aparecen.
  const d = datosTarjeta({ ...base('es'), verdades: [0, 1, 0, 1, 1], prompts: ['secreto'], afirmaciones: ['secreto'] });
  assert.equal(JSON.stringify(d).includes('secreto'), false);
  assert.equal(Object.hasOwn(d, 'verdades'), false);
});

test('413. partirLineas', () => {
  const m = (s) => s.length * 10;
  assert.deepEqual(partirLineas('ABC DEF GHI', m, 70), ['ABC DEF', 'GHI']);
  assert.equal(partirLineas('ABCDEFGHIJ', m, 70), null);
  assert.equal(partirLineas('ABC DEF GHI JKL MNO', m, 70), null);
  assert.deepEqual(partirLineas('ABC DEF GHI JKL MNO', m, 70, 3), ['ABC DEF', 'GHI JKL', 'MNO']);
  assert.deepEqual(partirLineas('ABC', m, 70), ['ABC']);
});

test('414. nombrePng', () => {
  assert.equal(nombrePng({ reto: 'imagenes', n: 36, archivo: false }), 'identifaiit-imagenes-36.png');
  assert.equal(nombrePng({ reto: 'imagenes', n: 36, archivo: true }), 'identifaiit-imagenes-36-archivo.png');
  assert.equal(nombrePng({ reto: 'afirmaciones', n: 2, archivo: true }), 'identifaiit-afirmaciones-2-archivo.png');
  for (const archivo of [false, true]) {
    for (const reto of ['imagenes', 'afirmaciones']) {
      assert.equal(contienePalabraProhibida(nombrePng({ reto, n: 36, archivo })), null);
    }
  }
});

// Contexto 2D falso que registra las llamadas.
function contextoFalso(porLetra = 20) {
  const llamadas = [];
  const textos = [];
  const giros = [];
  const pila = [];
  let traslado = { x: 0, y: 0 };
  const rects = [];
  const ctx = {
    llamadas,
    textos,
    giros,
    rects,
    font: '',
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    textAlign: 'start',
    textBaseline: 'alphabetic',
    measureText: (s) => ({ width: String(s).length * porLetra }),
    fillText: (s) => textos.push(s),
    fillRect: (x, y, w, h) => rects.push({ x, y, w, h, origen: { ...traslado }, color: ctx.fillStyle }),
    strokeRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    arcTo() {},
    fill() {},
    stroke() {},
    save: () => pila.push({ ...traslado }),
    restore: () => {
      traslado = pila.pop() ?? { x: 0, y: 0 };
    },
    translate: (x, y) => {
      traslado = { x: traslado.x + x, y: traslado.y + y };
    },
    rotate: (r) => giros.push({ r, origen: { ...traslado } })
  };
  return new Proxy(ctx, {
    get(obj, prop) {
      if (prop in obj) {
        const v = obj[prop];
        if (typeof v === 'function' && !['measureText'].includes(prop)) {
          return (...args) => {
            llamadas.push(prop);
            return v(...args);
          };
        }
        return v;
      }
      if (typeof prop === 'string') {
        return () => {
          llamadas.push(prop);
          throw new Error(`método no permitido: ${prop}`);
        };
      }
      return undefined;
    },
    set(obj, prop, valor) {
      obj[prop] = valor;
      return true;
    }
  });
}

const cerca = (a, b) => Math.abs(a - b) <= 0.001;

test('415. dibujarTarjeta: solo los textos de datosTarjeta, giros exactos, sin imágenes', () => {
  for (const idioma of IDIOMAS) {
    for (const resultados of ['AAFAA', 'AAAAA']) {
      const d = datosTarjeta(base(idioma, { resultados }));
      const ctx = contextoFalso();
      dibujarTarjeta(ctx, d);
      for (const vetado of ['drawImage', 'putImageData', 'createPattern']) {
        assert.equal(ctx.llamadas.includes(vetado), false, vetado);
      }
      // La frase cabe en una o dos líneas: se reconstruye uniendo con espacios.
      const unidos = ctx.textos.join('');
      const frase = d.frase.split(' ').join('');
      const esperado = [d.logo, d.caso, d.pestana, d.tema, d.sello.titulo, d.sello.nota, frase, d.pie.derecha, d.pie.izquierda].join('');
      assert.equal(unidos.replace(/ /g, ''), esperado.replace(/ /g, ''));
      for (const t of ctx.textos) assert.ok(t.length > 0);
      const grados = ctx.giros.map((g) => (g.r * 180) / Math.PI);
      for (const g of [-3, 2, -1, 3, -2, -4]) assert.ok(grados.some((x) => cerca(x, g)), `giro ${g}`);
      const polaroids = ctx.giros.filter((g) => cerca(g.origen.y, 798));
      assert.deepEqual(polaroids.map((g) => Math.round((g.r * 180) / Math.PI)), [-3, 2, -1, 3, -2]);
      assert.deepEqual(polaroids.map((g) => g.origen.x), [212, 376, 540, 704, 868]);
      const confeti = ctx.giros.filter((g) => g.origen.x < 64 || g.origen.x > 1016);
      if (d.pleno) {
        assert.equal(confeti.length, 6);
      } else {
        assert.equal(confeti.length, 0);
      }
    }
  }
});

test('415. dibujarTarjeta: la frase larga se parte en dos líneas sin perder palabras', () => {
  const d = datosTarjeta(base('en', { resultados: 'FFFFF' }));
  const ctx = contextoFalso(30);
  dibujarTarjeta(ctx, d);
  const lineas = ctx.textos.filter((t) => t.trim().length > 1 && d.frase.includes(t));
  assert.equal(lineas.length, 2);
  assert.equal(lineas.join(' '), d.frase);
});

test('DISENO está congelado en profundidad', () => {
  assert.ok(Object.isFrozen(DISENO));
  assert.ok(Object.isFrozen(DISENO.polaroids.giros));
  assert.ok(Object.isFrozen(DISENO.paletas.pleno));
  assert.deepEqual([...DISENO.polaroids.giros], [-3, 2, -1, 3, -2]);
});

test('crearPng: sin fuentes o sin document devuelve null, nunca lanza', async () => {
  assert.equal(await crearPng(datosTarjeta(base('es')), { doc: undefined }), null);
  const sinCarga = { fonts: { load: () => Promise.reject(new Error('red')), check: () => true } };
  assert.equal(await crearPng(datosTarjeta(base('es')), { doc: sinCarga }), null);
  const lenta = { fonts: { load: () => new Promise(() => {}), check: () => true } };
  const t0 = performance.now();
  assert.equal(await crearPng(datosTarjeta(base('es')), { doc: lenta, tope: 50 }), null);
  assert.ok(performance.now() - t0 < 1000);
  const vacia = { fonts: { load: async () => [], check: () => true } };
  assert.equal(await crearPng(datosTarjeta(base('es')), { doc: vacia }), null);
});

test('crearPng: con fuentes y canvas falso dibuja y devuelve el blob de toBlob', async () => {
  const blob = new Blob(['x'], { type: 'image/png' });
  let lienzo = null;
  const doc = {
    fonts: { load: async () => [{ status: 'loaded' }], check: () => true },
    createElement: (tag) => {
      assert.equal(tag, 'canvas');
      lienzo = { getContext: () => contextoFalso(), toBlob: (cb, tipo) => cb(tipo === 'image/png' ? blob : null) };
      return lienzo;
    }
  };
  assert.equal(await crearPng(datosTarjeta(base('es')), { doc }), blob);
  assert.equal(lienzo.width, 1080);
  assert.equal(lienzo.height, 1080);
  const docNulo = { ...doc, createElement: () => ({ getContext: () => contextoFalso(), toBlob: (cb) => cb(null) }) };
  assert.equal(await crearPng(datosTarjeta(base('es')), { doc: docNulo }), null);
});

// Documento falso para la descarga.
function docFalso() {
  const registro = { anadidos: [], quitados: [], clics: [] };
  const doc = {
    registro,
    body: { append: (el) => registro.anadidos.push(el) },
    createElement: (tag) => {
      const el = {
        tag,
        href: '',
        download: '',
        click: () => registro.clics.push(el),
        remove: () => registro.quitados.push(el)
      };
      return el;
    }
  };
  return doc;
}

const BLOB = new Blob(['png'], { type: 'image/png' });
const PETICION = { blob: BLOB, nombre: 'identifaiit-imagenes-36.png', texto: '¿Puedes superarlo? https://identifaiit.com/es/' };

function error(nombre) {
  const e = new Error(nombre);
  e.name = nombre;
  return e;
}

test('416. compartirPng con canShare: comparte el archivo y el texto', async () => {
  const recibido = [];
  const doc = docFalso();
  const nav = { canShare: () => true, share: async (d) => recibido.push(d) };
  assert.equal(await compartirPng(PETICION, nav, doc), 'compartido');
  assert.equal(recibido.length, 1);
  const [archivo] = recibido[0].files;
  assert.equal(recibido[0].files.length, 1);
  assert.ok(archivo instanceof File);
  assert.equal(archivo.type, 'image/png');
  assert.equal(archivo.name, PETICION.nombre);
  assert.equal(recibido[0].text, PETICION.texto);
  assert.equal(doc.registro.clics.length, 0);
});

test('416. compartirPng: AbortError cancela sin descargar; NotAllowedError descarga y copia', async () => {
  const doc = docFalso();
  const copiados = [];
  const clipboard = { writeText: async (t) => copiados.push(t) };
  const cancelado = { canShare: () => true, share: () => Promise.reject(error('AbortError')), clipboard };
  assert.equal(await compartirPng(PETICION, cancelado, doc), 'cancelado');
  assert.equal(doc.registro.clics.length, 0);
  assert.equal(copiados.length, 0);
  const denegado = { canShare: () => true, share: () => Promise.reject(error('NotAllowedError')), clipboard };
  assert.equal(await compartirPng(PETICION, denegado, doc), 'descargado-copiado');
  assert.equal(doc.registro.clics.length, 1);
  assert.deepEqual(copiados, [PETICION.texto]);
});

test('416. compartirPng sin canShare: descarga con <a download> y copia el texto', async () => {
  for (const nav of [{}, { canShare: () => false, share: async () => assert.fail('no debe compartir') }]) {
    const doc = docFalso();
    const copiados = [];
    nav.clipboard = { writeText: async (t) => copiados.push(t) };
    assert.equal(await compartirPng(PETICION, nav, doc), 'descargado-copiado');
    const [a] = doc.registro.clics;
    assert.equal(a.tag, 'a');
    assert.equal(a.download, PETICION.nombre);
    assert.ok(a.href.startsWith('blob:'), a.href);
    assert.deepEqual(doc.registro.anadidos, [a]);
    assert.deepEqual(doc.registro.quitados, [a]);
    assert.deepEqual(copiados, [PETICION.texto]);
  }
});

test('416. compartirPng: portapapeles denegado → descargado; descarga imposible → fallo; nunca lanza', async () => {
  const denegado = { clipboard: { writeText: () => Promise.reject(error('NotAllowedError')) } };
  assert.equal(await compartirPng(PETICION, denegado, docFalso()), 'descargado');
  assert.equal(await compartirPng(PETICION, {}, docFalso()), 'descargado');
  const original = URL.createObjectURL;
  URL.createObjectURL = () => {
    throw new Error('sin blobs');
  };
  try {
    assert.equal(await compartirPng(PETICION, denegado, docFalso()), 'fallo');
  } finally {
    URL.createObjectURL = original;
  }
  assert.equal(await compartirPng(PETICION, undefined, undefined), 'fallo');
});
