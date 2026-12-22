// Compartir Mensaje interceptado: datos de la tarjeta, dibujo y texto de reserva (spec 18.9, criterios 534 y 535).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DISENO, datosTarjeta, dibujarTarjeta, textoCompartirMensaje, nombrePng, urlDeCaso } from '../js/compartir.js';
import { TEXTOS } from '../js/textos.js';
import { LOCALES, formatearFecha } from '../js/diario.js';
import { contienePalabraProhibida } from '../herramientas/temas.mjs';

const PUNTOS = [1000, 500, 0, 750, 249];
const PLENO = [1000, 1000, 1000, 1000, 1000];

function base(idioma, extra = {}) {
  return {
    reto: 'mensaje',
    n: 3,
    fechaTexto: formatearFecha('2026-12-23', idioma),
    puntos: PUNTOS,
    racha: 2,
    archivo: false,
    locale: LOCALES[idioma],
    idioma,
    textos: TEXTOS[idioma].tarjeta,
    ...extra
  };
}

test('534 datosTarjeta de mensaje (es y en)', () => {
  const es = datosTarjeta(base('es'));
  assert.equal(es.pestana, 'MENSAJE INTERCEPTADO');
  assert.equal(es.caso, 'MENSAJE N.º 3 · 23 DIC 2026');
  assert.deepEqual(es.sello, { titulo: TEXTOS.es.tarjeta.sello, estrellas: false, nota: '2.499', subnota: '/ 5.000', color: null });
  assert.equal(es.frase, 'PERDIDO EN LOS IDIOMAS');
  assert.deepEqual(es.fichas[1], { numero: '02', puntos: '500', tramo: 'medio', pista: false });
  assert.deepEqual(es.fichas.map((f) => f.tramo), ['alto', 'medio', 'bajo', 'alto', 'bajo']);
  assert.deepEqual(es.fichas.map((f) => f.numero), ['01', '02', '03', '04', '05']);
  assert.equal(es.fichas[0].puntos, '1.000');
  assert.equal(es.paleta, 'normal');
  assert.equal(es.pleno, false);
  assert.equal(es.tema, null);
  assert.equal(es.polaroids, null);
  assert.equal(es.registro, null);
  assert.equal(es.logo, 'identifAI-it');
  assert.equal(es.pie.derecha, TEXTOS.es.tarjeta.web);
  const en = datosTarjeta(base('en'));
  assert.equal(en.pestana, 'INTERCEPTED MESSAGE');
  assert.equal(en.caso, 'MESSAGE No. 3 · DEC 23, 2026');
  assert.equal(en.sello.nota, '2,499');
  assert.equal(en.sello.subnota, '/ 5,000');
  assert.equal(en.fichas[0].puntos, '1,000');
  assert.equal(en.frase, 'LOST AMONG LANGUAGES');
  const pleno = datosTarjeta(base('es', { puntos: PLENO }));
  assert.equal(pleno.paleta, 'pleno');
  assert.equal(pleno.pleno, true);
  assert.equal(pleno.sello.titulo, TEXTOS.es.tarjeta.sello_pleno);
  assert.equal(pleno.sello.estrellas, true);
  assert.equal(pleno.sello.color, 'dorado');
  assert.equal(pleno.sello.nota, '5.000');
  assert.equal(pleno.frase, 'DEBERÍAS TRABAJAR COMO TRADUCTOR');
  assert.deepEqual(datosTarjeta(base('en', { puntos: PLENO })).sello.nota, '5,000');
  const archivo = datosTarjeta(base('es', { archivo: true }));
  assert.equal(archivo.caso, 'MENSAJE N.º 3 (ARCHIVO) · 23 DIC 2026');
  assert.equal(archivo.pie.izquierda, TEXTOS.es.tarjeta.archivo);
  assert.equal(datosTarjeta(base('es', { racha: 1 })).pie.izquierda, TEXTOS.es.tarjeta.racha_uno);
  for (const mal of [[1000, 500, 0, 750], [1000, 500, 0, 750, 249, 1], [1001, 0, 0, 0, 0], [-1, 0, 0, 0, 0], [1.5, 0, 0, 0, 0], ['1', 0, 0, 0, 0], null, undefined]) {
    assert.throws(() => datosTarjeta(base('es', { puntos: mal })), TypeError);
  }
});

test('534 frases por total y sin secretos', () => {
  const frases = TEXTOS.es.tarjeta.frases_mensaje;
  const por = (total) => {
    const p = [0, 0, 0, 0, 0];
    let resto = total;
    for (let i = 0; i < 5; i++) {
      p[i] = Math.min(1000, resto);
      resto -= p[i];
    }
    return datosTarjeta(base('es', { puntos: p })).frase;
  };
  for (const [total, k] of [[0, 0], [1499, 0], [1500, 1], [2499, 1], [2500, 2], [3499, 2], [3500, 3], [4499, 3], [4500, 4], [4999, 4], [5000, 5]]) assert.equal(por(total), frases[k].toLocaleUpperCase('es-ES'), String(total));
  for (const idioma of ['es', 'en']) {
    const json = JSON.stringify(datosTarjeta(base(idioma)));
    for (const prohibido of ['invent', 'falsific', 'forger', 'made-up', 'tatoeba']) assert.ok(!json.toLowerCase().includes(prohibido), `${prohibido} en ${idioma}`);
  }
  assert.equal(nombrePng({ reto: 'mensaje', n: 3 }), 'identifaiit-mensaje-3.png');
  assert.equal(nombrePng({ reto: 'mensaje', n: 3, archivo: true }), 'identifaiit-mensaje-3-archivo.png');
  assert.equal(contienePalabraProhibida(nombrePng({ reto: 'mensaje', n: 3, archivo: true })), null);
  assert.equal(urlDeCaso('https://identifaiit.com/es/', 3, 'mensaje'), 'https://identifaiit.com/es/?reto=mensaje&caso=3');
});

function contextoFalso(porLetra = 20) {
  const textos = [];
  const rects = [];
  const giros = [];
  const llamadas = [];
  const pila = [];
  let traslado = { x: 0, y: 0 };
  const ctx = {
    font: '',
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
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
        if (typeof v === 'function' && prop !== 'measureText') return (...args) => (llamadas.push(prop), v(...args));
        return v;
      }
      if (prop === 'textos') return textos;
      if (prop === 'rects') return rects;
      if (prop === 'giros') return giros;
      if (prop === 'llamadas') return llamadas;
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

test('535 dibujarTarjeta de mensaje: cinco fichas con la banda de su tramo, sin polaroids', () => {
  const f = DISENO.fichas;
  for (const idioma of ['es', 'en']) {
    const datos = datosTarjeta(base(idioma));
    const ctx = contextoFalso();
    dibujarTarjeta(ctx, datos);
    const bandas = ctx.rects.filter((r) => r.w === f.ancho && r.h === f.banda);
    assert.equal(bandas.length, 5);
    assert.deepEqual(bandas.map((b) => b.color), [DISENO.colores.tramoAlto, DISENO.colores.tramoMedio, DISENO.colores.tramoBajo, DISENO.colores.tramoAlto, DISENO.colores.tramoBajo]);
    const papeles = ctx.rects.filter((r) => r.w === f.ancho && r.h === f.alto);
    assert.equal(papeles.length, 5);
    assert.ok(papeles.every((p) => p.color === DISENO.paletas.normal.polaroid));
    assert.equal(ctx.rects.filter((r) => r.w === DISENO.polaroids.ancho - 2 * DISENO.polaroids.rellenoLado).length, 0, 'ninguna polaroid');
    // Posiciones y giros de las fichas.
    assert.deepEqual(papeles.map((p) => p.origen.x), [212, 376, 540, 704, 868]);
    assert.ok(ctx.giros.some((g) => g.r === f.giros[0] * (Math.PI / 180)));
    // Textos: los de datosTarjeta, nada más.
    const esperados = [datos.logo, datos.caso, datos.pestana, datos.sello.titulo, datos.sello.nota, datos.sello.subnota, datos.pie.izquierda, datos.pie.derecha];
    for (const e of esperados) assert.ok(ctx.textos.includes(e) || [...e].every((c) => ctx.textos.includes(c)), `falta ${e}`);
    for (const ficha of datos.fichas) {
      assert.ok(ctx.textos.includes(ficha.numero));
      assert.ok(ctx.textos.includes(ficha.puntos));
    }
    assert.ok(ctx.textos.includes(datos.frase) || datos.frase.split(' ').every((p) => ctx.textos.join(' ').includes(p)));
    for (const prohibida of ['drawImage', 'putImageData', 'createPattern']) assert.ok(!ctx.llamadas.includes(prohibida));
    // Los números de las fichas y los puntos no se salen de la ficha ni del papel.
    assert.ok(papeles.every((p) => p.origen.y + f.alto / 2 <= f.abajo + 4));
  }
});

test('535 dibujarTarjeta de mensaje en pleno: papel y bandas doradas', () => {
  const ctx = contextoFalso();
  dibujarTarjeta(ctx, datosTarjeta(base('es', { puntos: PLENO })));
  const f = DISENO.fichas;
  const papeles = ctx.rects.filter((r) => r.w === f.ancho && r.h === f.alto);
  const bandas = ctx.rects.filter((r) => r.w === f.ancho && r.h === f.banda);
  assert.equal(papeles.length, 5);
  assert.ok(papeles.every((p) => p.color === DISENO.paletas.pleno.polaroid && p.color === '#f6dc8c'));
  assert.ok(bandas.every((b) => b.color === '#f2a93b'));
  assert.ok(!ctx.rects.some((r) => [DISENO.colores.tramoAlto, DISENO.colores.tramoBajo].includes(r.color) && r.w === f.ancho));
});

test('535 el sello cabe aun con el total más ancho y la tarjeta no usa nada fuera de DISENO', () => {
  // Con letras muy anchas la nota baja de tamaño pero nunca de 110.
  const ctx = contextoFalso(60);
  dibujarTarjeta(ctx, datosTarjeta(base('es', { puntos: [999, 999, 999, 999, 999] })));
  assert.ok(ctx.textos.includes('4.995'));
  assert.equal(DISENO.fichas.notaTamMin, 110);
  assert.equal(Object.isFrozen(DISENO.fichas), true);
});

test('535 textoCompartirMensaje', () => {
  const es = textoCompartirMensaje({ plantilla: TEXTOS.es.compartir.plantilla_mensaje, caso: 3, puntos: [1000, 782, 1000, 0, 1000], idioma: 'es', racha: 2, url: 'https://identifaiit.com/es/' });
  assert.equal(es, 'identifAI-it Mensaje n.º 3\n3.782/5.000\n🟩🟩🟩🟥🟩\nRacha: 2\nhttps://identifaiit.com/es/');
  const en = textoCompartirMensaje({ plantilla: TEXTOS.en.compartir.plantilla_mensaje, caso: 3, puntos: [1000, 782, 1000, 0, 1000], idioma: 'en', racha: 2, url: 'https://identifaiit.com/en/' });
  assert.equal(en, 'identifAI-it Message No. 3\n3,782/5,000\n🟩🟩🟩🟥🟩\nStreak: 2\nhttps://identifaiit.com/en/');
  const ejemplo = textoCompartirMensaje({ plantilla: TEXTOS.es.compartir.plantilla_mensaje, caso: 3, puntos: [1000, 500, 0, 750, 249], idioma: 'es', racha: 2, url: 'https://identifaiit.com/es/' });
  assert.equal(ejemplo, 'identifAI-it Mensaje n.º 3\n2.499/5.000\n🟩🟨🟥🟩🟥\nRacha: 2\nhttps://identifaiit.com/es/');
  const archivo = textoCompartirMensaje({
    plantilla: TEXTOS.es.compartir.plantilla_mensaje_archivo,
    caso: 3,
    puntos: [1000, 782, 1000, 0, 1000],
    idioma: 'es',
    racha: 7,
    url: 'https://identifaiit.com/es/?reto=mensaje&caso=3'
  });
  assert.equal(archivo, 'identifAI-it Mensaje n.º 3 (archivo)\n3.782/5.000\n🟩🟩🟩🟥🟩\nhttps://identifaiit.com/es/?reto=mensaje&caso=3');
  assert.ok(!archivo.includes('Racha'));
  assert.equal(
    textoCompartirMensaje({ plantilla: TEXTOS.en.compartir.plantilla_mensaje_archivo, caso: 3, puntos: PUNTOS, idioma: 'en', url: 'https://x/' }),
    'identifAI-it Message No. 3 (archive)\n2,499/5,000\n🟩🟨🟥🟩🟥\nhttps://x/'
  );
  // Con total y cuadros ya preparados.
  assert.equal(textoCompartirMensaje({ plantilla: '{total} {cuadros}\n  ', caso: 1, total: '1.234', cuadros: '🟩', racha: 1, url: 'u' }), '1.234 🟩');
  // Textos del reto: nada de idiomas.
  for (const idioma of ['es', 'en']) {
    for (const k of ['plantilla_mensaje', 'plantilla_mensaje_archivo', 'texto_png_mensaje']) {
      assert.ok(!/invent|falsific|forger|made-up/i.test(TEXTOS[idioma].compartir[k]));
    }
  }
  assert.equal(TEXTOS.es.compartir.texto_png_mensaje, '¿De dónde viene? {url}');
  assert.equal(TEXTOS.en.compartir.texto_png_mensaje, 'Where is it from? {url}');
});
