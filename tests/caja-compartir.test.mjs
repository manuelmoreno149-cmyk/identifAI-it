// Compartir La caja fuerte (criterios 446 a 449 de 15.12).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DISENO, datosTarjeta, dibujarTarjeta, nombrePng, textoCompartirCaja, altoRegistro } from '../js/compartir.js';
import { TEXTOS } from '../js/textos.js';
import { LOCALES, formatearFecha } from '../js/diario.js';
import { pistas } from '../js/caja.js';

const CODIGO = '90817';

// Pistas de una partida real (código del modo frente a cada intento).
function pistasDe(codigo, intentos) {
  return intentos.map((i) => {
    const p = pistas(codigo, i);
    return [p.exactas, p.desplazadas, p.ausentes];
  });
}

function base(idioma, caja, extra = {}) {
  return {
    reto: 'caja',
    n: 41,
    fechaTexto: formatearFecha('2026-12-11', idioma),
    nombreModo: TEXTOS[idioma].caja.modo_normal,
    caja,
    frases: TEXTOS[idioma].caja.frases,
    racha: 3,
    archivo: false,
    locale: LOCALES[idioma],
    textos: TEXTOS[idioma].tarjeta,
    ...extra
  };
}

const ABIERTA_4 = { final: 'abierta', usados: 4, max: 8, pistas: pistasDe('9081', ['5678', '1234', '9018', '9081']) };

test('446. datosTarjeta de la caja (es y en)', () => {
  const es = datosTarjeta(base('es', ABIERTA_4));
  assert.equal(es.pestana, 'EXP. 03 · LA CAJA FUERTE · MODO NORMAL');
  assert.deepEqual(es.sello, { titulo: 'CAJA ABIERTA', estrellas: false, nota: '4/8', color: 'verde' });
  assert.equal(es.frase, 'TRABAJO COMPLETADO CON ÉXITO');
  assert.equal(es.tema, null);
  assert.equal(es.polaroids, null);
  assert.deepEqual(es.registro, ABIERTA_4.pistas);
  assert.equal(es.pleno, false);
  assert.equal(es.paleta, 'normal');
  assert.equal(es.pie.izquierda, 'RACHA · 3 DÍAS');
  const en = datosTarjeta(base('en', ABIERTA_4, { nombreModo: TEXTOS.en.caja.modo_normal }));
  assert.equal(en.pestana, 'FILE 03 · THE SAFE · NORMAL MODE');
  assert.equal(en.sello.titulo, 'SAFE CRACKED');
  const bloqueada = { final: 'bloqueada', usados: 8, max: 8, pistas: pistasDe('9081', Array(8).fill('1234')) };
  const b = datosTarjeta(base('es', bloqueada));
  assert.equal(b.sello.titulo, 'CAJA BLOQUEADA');
  assert.equal(b.sello.color, 'rojo');
  assert.equal(b.sello.nota, '8/8');
  assert.equal(b.frase, 'HA SALTADO LA ALARMA');
  // [3.4b] Cerrada a medianoche: sello de bloqueada y "Se acabó el turno" (también sin intentos).
  const turno = { final: 'bloqueada', usados: 2, max: 8, pistas: pistasDe('9081', ['1234', '5678']), cierre: 'medianoche' };
  const tes = datosTarjeta(base('es', turno));
  assert.equal(tes.sello.titulo, 'CAJA BLOQUEADA');
  assert.equal(tes.sello.color, 'rojo');
  assert.equal(tes.sello.nota, '2/8');
  assert.equal(tes.frase, 'SE ACABÓ EL TURNO');
  const ten = datosTarjeta(base('en', turno, { nombreModo: TEXTOS.en.caja.modo_normal }));
  assert.equal(ten.sello.titulo, 'SAFE LOCKED');
  assert.equal(ten.frase, "SHIFT'S OVER");
  const vacia = datosTarjeta(base('es', { final: 'bloqueada', usados: 0, max: 8, pistas: [], cierre: 'medianoche' }));
  assert.equal(vacia.frase, 'SE ACABÓ EL TURNO');
  assert.deepEqual(vacia.registro, []);
  assert.equal(datosTarjeta(base('es', { ...bloqueada, cierre: null })).frase, 'HA SALTADO LA ALARMA');
  const dos = datosTarjeta(base('es', { final: 'abierta', usados: 2, max: 8, pistas: pistasDe('9081', ['1234', '9081']) }));
  assert.equal(dos.pleno, true);
  assert.equal(dos.paleta, 'pleno');
  assert.equal(dos.sello.color, 'dorado');
  assert.equal(dos.sello.estrellas, true);
  assert.equal(dos.sello.titulo, 'CAJA ABIERTA');
  // Frases por número de intentos (mismas que en pantalla, D-273)
  const frase = (usados, max, final = 'abierta') => {
    const longitud = max === 6 ? 5 : 4; // Fácil 12 y Normal 8: 4 cifras
    const fila = [0, 0, longitud];
    const ultima = final === 'abierta' ? [longitud, 0, 0] : fila;
    const p = [...Array(Math.max(usados - 1, 0)).fill(fila), ultima].slice(0, usados);
    return datosTarjeta(base('es', { final, usados, max, pistas: p })).frase;
  };
  const F = TEXTOS.es.caja.frases.map((x) => x.toLocaleUpperCase('es-ES'));
  assert.equal(frase(1, 8), F[0]);
  assert.equal(frase(3, 8), F[1]);
  assert.equal(frase(5, 8), F[2]);
  assert.equal(frase(7, 8), F[3]);
  assert.equal(frase(8, 8), F[4]);
  assert.equal(frase(6, 6), F[4]);
  assert.equal(frase(6, 12), F[3]);
  assert.equal(frase(11, 12), F[3]);
  assert.equal(frase(12, 12), F[4]);
  assert.equal(frase(12, 12, 'bloqueada'), F[5]);
  // archivo: pie de archivo
  assert.equal(datosTarjeta(base('es', ABIERTA_4, { archivo: true })).pie.izquierda, TEXTOS.es.tarjeta.archivo);
});

test('446. datosTarjeta de la caja rechaza datos que no cuadran', () => {
  const malos = [
    undefined,
    { final: 'x', usados: 1, max: 8, pistas: [[4, 0, 0]] },
    { final: 'abierta', usados: 2, max: 8, pistas: [[4, 0, 0]] },
    { final: 'abierta', usados: 1, max: 7, pistas: [[4, 0, 0]] },
    { final: 'abierta', usados: 1, max: 8, pistas: [[3, 0, 0]] },
    { final: 'abierta', usados: 1, max: 6, pistas: [[4, 0, 0]] },
    { final: 'abierta', usados: 1, max: 8, pistas: ['9081'] },
    // [3.4b] Fácil ya no tiene 10 intentos; cierre solo 'medianoche' y solo bloqueada
    { final: 'abierta', usados: 1, max: 10, pistas: [[4, 0, 0]] },
    { final: 'abierta', usados: 13, max: 12, pistas: Array(13).fill([0, 0, 4]) },
    { final: 'bloqueada', usados: 1, max: 8, pistas: [[0, 0, 4]], cierre: 'alarma' },
    { final: 'abierta', usados: 1, max: 8, pistas: [[4, 0, 0]], cierre: 'medianoche' }
  ];
  for (const caja of malos) assert.throws(() => datosTarjeta(base('es', caja)), TypeError);
  assert.throws(() => datosTarjeta(base('es', ABIERTA_4, { frases: undefined })), TypeError);
  // [3.4b] siete frases
  assert.throws(() => datosTarjeta(base('es', ABIERTA_4, { frases: TEXTOS.es.caja.frases.slice(0, 6) })), TypeError);
});

test('447. la tarjeta no lleva ninguna cifra de los intentos ni del código', () => {
  const intentos = ['5678', '1234', '9018', '9081'];
  const caja = { final: 'abierta', usados: 4, max: 8, pistas: pistasDe('9081', intentos) };
  for (const idioma of ['es', 'en']) {
    const texto = JSON.stringify(datosTarjeta(base(idioma, caja)));
    for (const prohibido of ['5678', '9081', '90817', '1234', '9018']) assert.ok(!texto.includes(prohibido), prohibido);
  }
  const extremo = { final: 'abierta', usados: 1, max: 6, pistas: pistasDe(CODIGO, [CODIGO]) };
  assert.ok(!JSON.stringify(datosTarjeta(base('es', extremo))).includes(CODIGO));
  // [3.4b] códigos de prueba 9081 (4) y 52907 (5), con cierre a medianoche
  const turno = { final: 'bloqueada', usados: 1, max: 6, pistas: pistasDe('52907', ['56781']), cierre: 'medianoche' };
  const texto = JSON.stringify(datosTarjeta(base('en', turno)));
  for (const prohibido of ['52907', '56781', '9081']) assert.ok(!texto.includes(prohibido), prohibido);
});

// Contexto 2D falso que registra textos, rectángulos y arcos.
function contextoFalso() {
  const textos = [];
  const arcos = [];
  const llamadas = [];
  let traslado = { x: 0, y: 0 };
  const pila = [];
  const ctx = {
    font: '',
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    textAlign: 'start',
    textBaseline: 'alphabetic',
    measureText: (s) => ({ width: String(s).length * 20 }),
    fillText: (s) => textos.push(String(s)),
    fillRect() {},
    strokeRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    arcTo() {},
    arc: (x, y, r) => arcos.push({ x: x + traslado.x, y: y + traslado.y, r, color: ctx.fillStyle, trazo: ctx.strokeStyle }),
    fill() {},
    stroke() {},
    save: () => pila.push({ ...traslado }),
    restore: () => {
      traslado = pila.pop() ?? { x: 0, y: 0 };
    },
    translate: (x, y) => {
      traslado = { x: traslado.x + x, y: traslado.y + y };
    },
    rotate() {}
  };
  const proxy = new Proxy(ctx, {
    get(obj, prop) {
      if (prop in obj) {
        const v = obj[prop];
        if (typeof v === 'function' && prop !== 'measureText') {
          return (...a) => {
            llamadas.push(prop);
            return v(...a);
          };
        }
        return v;
      }
      if (typeof prop === 'string') {
        return () => {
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
  return { ctx: proxy, textos, arcos, llamadas };
}

function dibujar(caja, extra = {}) {
  const f = contextoFalso();
  const datos = datosTarjeta(base('es', caja, extra));
  dibujarTarjeta(f.ctx, datos);
  return { ...f, datos };
}

test('448. dibujarTarjeta de la caja: pastillas, columnas y sin cifras de más', () => {
  // Pastillas: cada una dibuja un arco (● relleno o anillo); ◐ dibuja dos (mitad y anillo).
  const cuatro = dibujar(ABIERTA_4);
  const pastillasDe = (arcos) => arcos.filter((a) => a.r === DISENO.registro.pastilla / 2 || a.r === DISENO.registro.pastilla / 2 - DISENO.registro.anillo / 2);
  const centros = (arcos) => new Set(pastillasDe(arcos).map((a) => `${a.x},${a.y}`));
  assert.equal(centros(cuatro.arcos).size, 4 * 4);
  const xs = new Set(pastillasDe(cuatro.arcos).map((a) => a.x));
  // una columna centrada en 540: 4 pastillas por fila
  assert.equal(xs.size, 4);
  assert.ok(Math.abs([...xs].reduce((s, x) => s + x, 0) / xs.size - 540) < 0.001);
  // al menos una pastilla verde (●)
  assert.ok(cuatro.arcos.some((a) => a.color === '#4fa173' && a.r === DISENO.registro.pastilla / 2));
  // 7 intentos en Normal: dos columnas (380 y 700)
  const siete = dibujar({ final: 'abierta', usados: 7, max: 8, pistas: pistasDe('9081', ['1111', '2222', '3333', '4444', '5555', '6666', '9081']) });
  assert.equal(centros(siete.arcos).size, 7 * 4);
  const columnas = new Set(pastillasDe(siete.arcos).map((a) => (a.x < 540 ? 'izq' : 'der')));
  assert.deepEqual([...columnas].sort(), ['der', 'izq']);
  const izq = pastillasDe(siete.arcos).filter((a) => a.x < 540).map((a) => a.x);
  assert.ok(Math.abs((Math.min(...izq) + Math.max(...izq)) / 2 - 380) < 0.001);
  // Extremo: 5 pastillas por fila
  const extremo = dibujar({ final: 'bloqueada', usados: 6, max: 6, pistas: pistasDe(CODIGO, ['12345', '23456', '34567', '45678', '56789', '67890']) }, { nombreModo: TEXTOS.es.caja.modo_extremo });
  assert.equal(centros(extremo.arcos).size, 6 * 5);
  // Ninguna cadena con cifras salvo caso y fecha, nota y racha
  for (const { textos, datos } of [cuatro, siete, extremo]) {
    for (const s of textos) {
      if (!/\d/.test(s)) continue;
      const permitido = [datos.caso, datos.pestana, datos.sello.nota, datos.pie.izquierda]; // la pestaña lleva el «03» fijo del expediente
      assert.ok(permitido.includes(s), `cifras en "${s}"`);
    }
    assert.ok(!textos.some((s) => s.includes('9081') || s.includes(CODIGO)));
  }
  // sin polaroids ni imágenes
  for (const { llamadas } of [cuatro, siete, extremo]) {
    for (const prohibida of ['drawImage', 'putImageData', 'createPattern']) assert.ok(!llamadas.includes(prohibida));
  }
  // Pastillas grandes (40 px) en cápsulas de 52 px con paso 58; hasta 5 filas por columna.
  assert.equal(DISENO.registro.pastilla, 40);
  assert.equal(altoRegistro(4), 4 * 52 + 3 * 6);
  assert.equal(altoRegistro(9), 5 * 52 + 4 * 6);
  // [3.4b] 12 intentos (Fácil): tres columnas centradas en 300, 540 y 780, alineadas arriba.
  const doceIntentos = ['0123', '1234', '2345', '3456', '4567', '5678', '6789', '7890', '8901', '9012', '0134', '1245'];
  const diez = dibujar({ final: 'bloqueada', usados: 12, max: 12, pistas: pistasDe('9786', doceIntentos) }, { nombreModo: TEXTOS.es.caja.modo_facil });
  const once = dibujar({ final: 'abierta', usados: 11, max: 12, pistas: pistasDe('1245', doceIntentos.slice(0, 10).concat('1245')) }, { nombreModo: TEXTOS.es.caja.modo_facil });
  for (const [d, filas] of [[diez, 12], [once, 11]]) {
    const ps = pastillasDe(d.arcos);
    assert.equal(centros(d.arcos).size, filas * 4);
    const col = (lo, hi) => ps.filter((a) => a.x > lo && a.x < hi).map((a) => a.x);
    for (const [lo, hi, c] of [[0, 420, 300], [420, 660, 540], [660, 1080, 780]]) {
      const xs3 = col(lo, hi);
      assert.ok(Math.abs((Math.min(...xs3) + Math.max(...xs3)) / 2 - c) < 0.001, `columna ${c}`);
    }
    // la tercera columna empieza a la altura de la primera (alineadas arriba) y tiene 1 o 2 filas
    const ys = (lo, hi) => new Set(ps.filter((a) => a.x > lo && a.x < hi).map((a) => a.y));
    assert.equal(Math.min(...ys(660, 1080)), Math.min(...ys(0, 420)));
    assert.equal(ys(660, 1080).size, filas - 10);
    assert.equal(ys(0, 420).size, 5);
  }
  // 10 intentos: aún dos columnas
  const diezDos = dibujar({ final: 'bloqueada', usados: 10, max: 12, pistas: pistasDe('9786', doceIntentos.slice(0, 10)) }, { nombreModo: TEXTOS.es.caja.modo_facil });
  assert.equal(new Set(pastillasDe(diezDos.arcos).map((a) => (a.x < 540 ? 'izq' : 'der'))).size, 2);
  assert.ok(pastillasDe(diezDos.arcos).every((a) => Math.abs(a.x - 540) > 50));
  // Todo el registro dentro del papel y por debajo de la frase, también con 12 intentos (Fácil) y 5 cifras (Extremo).
  const { papel } = DISENO;
  for (const { arcos } of [cuatro, siete, extremo, diez, once]) {
    for (const a of pastillasDe(arcos)) {
      assert.ok(a.x - a.r >= papel.x + 24 && a.x + a.r <= papel.x + papel.ancho - 24, `pastilla fuera del papel en x=${a.x}`);
      assert.ok(a.y + a.r <= DISENO.registro.abajo, `pastilla por debajo del registro en y=${a.y}`);
    }
  }
  assert.equal(centros(diez.arcos).size, 12 * 4);
  // cápsulas de 4 pastillas (214 px) en columnas separadas 240 px: no se tocan
  const anchoCapsula = 2 * DISENO.registro.relleno + 4 * DISENO.registro.pastilla + 3 * DISENO.registro.separacion;
  assert.ok(anchoCapsula < 240);
});

test('449. textoCompartirCaja: ejemplo exacto de 15.8.3, archivo y nombre del PNG', () => {
  const filas = [[0, 1, 3], [1, 2, 1], [4, 0, 0]];
  const es = textoCompartirCaja({
    plantilla: TEXTOS.es.compartir.plantilla_caja,
    caso: 41,
    modo: 'Normal',
    estado: TEXTOS.es.caja.estado_abierta_texto,
    usados: 3,
    max: 8,
    filas,
    racha: 2,
    url: 'https://identifaiit.com/es/'
  });
  assert.equal(es, 'identifAI-it La caja fuerte #41\nModo: Normal\nAbierta 3/8\n🟡⚪⚪⚪\n🟢🟡🟡⚪\n🟢🟢🟢🟢\nRacha: 2\nhttps://identifaiit.com/es/');
  const archivo = textoCompartirCaja({
    plantilla: TEXTOS.en.compartir.plantilla_caja_archivo,
    caso: 2,
    modo: 'Extreme',
    estado: TEXTOS.en.caja.estado_bloqueada_texto,
    usados: 1,
    max: 6,
    filas: [[1, 1, 3]],
    racha: 9,
    url: 'https://identifaiit.com/en/?caso=2'
  });
  assert.equal(archivo, 'identifAI-it The Safe #2 (archive)\nMode: Extreme\nLocked 1/6\n🟢🟡⚪⚪⚪\nhttps://identifaiit.com/en/?caso=2');
  assert.ok(!archivo.includes('Streak'));
  assert.equal(nombrePng({ reto: 'caja', n: 41, archivo: false }), 'identifaiit-caja-41.png');
  assert.equal(nombrePng({ reto: 'caja', n: 2, archivo: true }), 'identifaiit-caja-2-archivo.png');
  assert.equal(TEXTOS.es.compartir.texto_png_caja, '¿Puedes abrirla? {url}');
  assert.equal(TEXTOS.en.compartir.texto_png_caja, 'Can you crack it? {url}');
});
