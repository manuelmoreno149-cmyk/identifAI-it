// Mensaje interceptado v2: pista «Zona de búsqueda», puntos con pista, barra de puntos y lupa del PNG
// (spec 21.5 a 21.9, criterios 646 a 652).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { transicion, estadoInicial, teclaPista } from '../js/juego.js';
import {
  MARCAS_BARRA,
  PISTA_RADIO_KM,
  desofuscarPistaMensaje,
  marcasCruzadas,
  nivelBarra,
  ofuscarFichaMensaje,
  ofuscarPistaMensaje,
  ofuscarTextoMensaje,
  partidaMensajeNueva,
  enCursoMensajeValido,
  puntosConPista,
  puntuarMensaje,
  reanudarMensaje,
  suavizarBarra,
  tramosBarra,
  transicionMensaje
} from '../js/mensaje.js';
import {
  crearAlmacenMemoria,
  CLAVE_MENSAJE,
  cerrarMensajePasado,
  leerMensajeConRespaldo,
  mensajeInicial,
  registrarInicioMensaje,
  registrarPistaMensaje,
  registrarRespuestaMensaje,
  registrarVistaMensaje,
  resumenPartidaMensaje
} from '../js/almacen.js';
import { DISENO, datosTarjeta, dibujarTarjeta } from '../js/compartir.js';
import { TEXTOS } from '../js/textos.js';
import { LOCALES, formatearFecha } from '../js/diario.js';

const CLAVE = 'q7Zr0xKc';
const N = 4;
const aleatorio = () => 0.5;
const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const PAISES = new Map([['AA', [[rect(0, 10, 0, 10)]]], ['BB', [[rect(50, 60, 20, 30)]]]]);
const real = (nombre, extra) => ({ v: 2, t: 0, i: 'lit', s: [[1234, 'autoria', 0]], l: { en: nombre, es: nombre + 'es' }, a: 'Latn', p: [], c: [], x: null, m: null, ...extra });
const FICHAS = [
  real('Zyxwvu', { p: ['AA'], c: [[5, 5, 50]] }),
  real('Qponml', { p: ['BB'], c: [[25, 55, 50]] }),
  real('Kjihgf', { p: ['AA'], c: [[5, 5, 50]] }),
  real('Edcbaz', { c: [[-30, 100, 200]] }),
  real('Tsrqpo', { p: ['AA'], c: [[5, 5, 50]] })
];
// Centros distintivos: ninguna de estas cifras puede aparecer en el estado antes de pedir su pista.
const CENTROS = [[41.37, 2.17], [-33.91, 151.21], [64.13, -21.89], [35.68, 139.69], [-1.29, 36.82]];
const FUENTES = ['aaaaaaaaaa', 'bbbbbbbbbb', 'cccccccccc', 'dddddddddd', 'eeeeeeeeee'];
const TEXTOS_CLAROS = FUENTES.map((_, i) => `Texto de prueba número ${i} para el mensaje interceptado, escrito solo para las pruebas de la partida. `.repeat(2).trim());
const CASO = {
  n: N,
  fecha: '2026-12-24',
  version: 3,
  clave: CLAVE,
  textos: TEXTOS_CLAROS.map((texto, i) => ofuscarTextoMensaje({ fuente: FUENTES[i], texto }, CLAVE, N, i, aleatorio)),
  fichas: FICHAS.map((f, i) => ofuscarFichaMensaje(f, CLAVE, N, i, aleatorio)),
  traducciones: null,
  pistas: CENTROS.map(([lat, lon], i) => ofuscarPistaMensaje({ v: 1, c: [lat, lon], r: PISTA_RADIO_KM }, CLAVE, N, i, aleatorio))
};
const HEREDADO = { ...CASO, version: 2, pistas: null };

const ir = (e, ev) => transicion(e, ev);
const cargado = (caso) => ({ tipo: 'CARGADO', reto: 'mensaje', retos: { imagenes: { caso: null }, afirmaciones: { caso: null }, caja: { caso: null }, mensaje: { caso, jugado: false, enCurso: null } } });
const empezado = (caso = CASO) => ir(ir(ir(estadoInicial({ idioma: 'es' }), cargado(caso)), { tipo: 'ABRIR_RETO', reto: 'mensaje' }), { tipo: 'EMPEZAR' });
const listo = (caso = CASO, extra = {}) => ir(empezado(caso), { tipo: 'MAPA_LISTO', fecha: '2026-12-24', ...extra });
const pintado = (e) => ir(e, { tipo: 'MENSAJE_PINTADO', indice: e.mensaje.indice });
const presentado = (caso = CASO) => pintado(listo(caso));
const punto = (e, lat, lon) => ir(e, { tipo: 'MENSAJE_PUNTO', lat, lon });
const confirmar = (e) => ir(e, { tipo: 'MENSAJE_CONFIRMAR', paises: PAISES });
const siguiente = (e) => pintado(ir(e, { tipo: 'SIGUIENTE' }));
const pista = (e) => ir(e, { tipo: 'MENSAJE_PISTA' });

test('647 puntosConPista: la mitad redondeando hacia abajo y validaciones', () => {
  assert.equal(puntosConPista(1000, true), 500);
  assert.equal(puntosConPista(932, true), 466);
  assert.equal(puntosConPista(933, true), 466);
  assert.equal(puntosConPista(1, true), 0);
  assert.equal(puntosConPista(932, false), 932);
  assert.equal(puntosConPista(0, true), 0);
  for (const [base, con] of [[1001, true], [-1, false], [1.5, true], ['9', true], [500, 'si'], [500, 1], [500, undefined]]) {
    assert.throws(() => puntosConPista(base, con), TypeError, `${base} ${con}`);
  }
});

test('646 MENSAJE_PISTA: descifra solo el bloque del mensaje actual, una vez, y solo si se puede', () => {
  const e = presentado();
  assert.equal(e.mensaje.pistaUsada, null);
  assert.equal(e.mensaje.pista, null);
  const con = pista(e);
  assert.equal(con.mensaje.pistaUsada, 0);
  assert.deepEqual(con.mensaje.pista, { indice: 0, centro: { lat: 41.37, lon: 2.17 }, radioKm: 2000 });
  // La selección no cambia y pedirla otra vez devuelve el mismo objeto.
  const sel = punto(e, 5, 5);
  assert.deepEqual(pista(sel).mensaje.seleccion, sel.mensaje.seleccion);
  assert.equal(pista(con), con);
  // Antes de MENSAJE_PINTADO, en la revelación y en un día heredado: el mismo objeto.
  const sinPintar = listo();
  assert.equal(pista(sinPintar), sinPintar);
  const rev = confirmar(punto(con, 5, 5));
  assert.equal(pista(rev), rev);
  const her = presentado(HEREDADO);
  assert.equal(pista(her), her);
  // Otro mensaje, con la pista ya gastada: nada.
  const dos = siguiente(rev);
  assert.equal(dos.mensaje.pistaUsada, 0);
  assert.equal(dos.mensaje.pista, null);
  assert.equal(pista(dos), dos);
  // Bloque que no se descifra: error de datos (null en transicionMensaje, error de calendario en el estado).
  const rota = { ...CASO, pistas: [CASO.pistas[1], ...CASO.pistas.slice(1)] };
  assert.equal(pista(presentado(rota)).pantalla, 'error');
});

test('646 no fugas: el estado no lleva el centro de ninguna pista antes de pedirla', () => {
  const claros = CENTROS.map(([lat, lon]) => [String(lat), String(lon)]);
  const sinCentros = (e, permitidos = []) => {
    const json = JSON.stringify(e);
    claros.forEach(([lat, lon], k) => {
      if (permitidos.includes(k)) return;
      assert.ok(!json.includes(lat), `lat ${lat} en el mensaje ${e.mensaje.indice}`);
      assert.ok(!json.includes(lon), `lon ${lon} en el mensaje ${e.mensaje.indice}`);
    });
  };
  let e = presentado();
  for (let i = 0; i < 5; i++) {
    assert.equal(e.mensaje.indice, i);
    sinCentros(e);
    if (i === 1) {
      e = pista(e);
      sinCentros(e, [1]);
      assert.ok(JSON.stringify(e).includes('-33.91'), 'tras pedirla en el 2, está la del 2');
    }
    e = confirmar(punto(e, 5, 5));
    sinCentros(e, i === 1 ? [1] : []);
    if (i < 4) e = siguiente(e);
  }
  // Tras pasar al siguiente mensaje, la pista del anterior ya no está en el estado.
  let f = presentado();
  f = siguiente(confirmar(punto(pista(f), 5, 5)));
  sinCentros(f);
  assert.equal(f.mensaje.pista, null);
});

test('647 puntuar con pista: solo ese mensaje vale la mitad; ausente con pista, 0', () => {
  let e = presentado();
  e = siguiente(confirmar(punto(e, 5, 5))); // 0: 1000
  e = siguiente(confirmar(punto(e, 5, 5))); // 1: fuera de BB
  e = pista(e); // 2
  e = confirmar(punto(e, 25, 40));
  const base = puntuarMensaje({ ficha: FICHAS[2], respuesta: { tipo: 'punto', lat: 25, lon: 40 }, paises: PAISES });
  assert.equal(e.mensaje.puntos[2], Math.floor(base / 2));
  assert.equal(e.mensaje.pistaUsada, 2);
  assert.ok(e.mensaje.pista !== null, 'la pista se conserva en la revelación de ese mensaje');
  // Punto dentro con pista: 500.
  let d = presentado();
  d = confirmar(punto(pista(d), 5, 5));
  assert.equal(d.mensaje.puntos[0], 500);
  // Ausente con pista: 0 y la pista se conserva para la revelación.
  const a = ir(pista(presentado()), { tipo: 'VOLVIO', indice: 0, ocultoMs: 4000 });
  assert.equal(a.mensaje.puntos[0], 0);
  assert.equal(a.mensaje.respuestas[0].tipo, 'ausente');
  assert.ok(a.mensaje.pista !== null);
  assert.equal(a.mensaje.pistaUsada, 0);
});

test('648 reanudar: la pista del mensaje que se vuelve a presentar se descifra de nuevo; la de un respondido, no', () => {
  const punto0 = { tipo: 'punto', lat: 5, lon: 5 };
  // Pista pedida en el mensaje actual, sin responder.
  const enCurso = { respuestas: [punto0, null, null, null, null], puntos: [1000, null, null, null, null], pista: null };
  const conPista = { respuestas: [punto0, null, null, null, null], puntos: [1000, null, null, null, null], pista: 1 };
  const a = listo(CASO, { enCurso: conPista });
  assert.equal(a.mensaje.indice, 1);
  assert.equal(a.mensaje.pistaUsada, 1);
  assert.deepEqual(a.mensaje.pista.centro, { lat: -33.91, lon: 151.21 });
  // Pista gastada en un mensaje ya respondido: agotada y sin círculo.
  const b = listo(CASO, { enCurso: { ...enCurso, pista: 0, puntos: [500, null, null, null, null] } });
  assert.equal(b.mensaje.indice, 1);
  assert.equal(b.mensaje.pistaUsada, 0);
  assert.equal(b.mensaje.pista, null);
  // Sin pista guardada (partida anterior a la v2): disponible.
  const c = listo(CASO, { enCurso });
  assert.equal(c.mensaje.pistaUsada, null);
  // reanudarMensaje y enCursoMensajeValido: pista fuera de rango o incoherente -> inválida.
  assert.equal(reanudarMensaje({ ...conPista, pista: 3 }), null);
  assert.equal(enCursoMensajeValido({ ...conPista, pista: 5 }), null);
  assert.equal(enCursoMensajeValido({ ...conPista, pista: 'a' }), null);
  assert.equal(enCursoMensajeValido({ ...conPista, pista: 0 }), null, 'respondido con pista pero con 1000 puntos');
  assert.equal(enCursoMensajeValido({ respuestas: enCurso.respuestas, puntos: enCurso.puntos }).pista, null, 'ausente = null');
  // Reanudar en la revelación de un ausente con la pista pedida en él.
  const ausente = {
    respuestas: [punto0, { tipo: 'ausente' }, null, null, null],
    puntos: [1000, 0, null, null, null],
    pista: 1
  };
  const r = listo(CASO, { enCurso: ausente, revelar: 1 });
  assert.equal(r.mensaje.fase, 'revelacion');
  assert.equal(r.mensaje.indice, 1);
  assert.deepEqual(r.mensaje.pista.centro, { lat: -33.91, lon: 151.21 });
  // La partida sin terminar que sale por «volver» guarda la pista.
  const salida = ir(pista(presentado()), { tipo: 'VOLVER_PORTADA' });
  assert.equal(salida.retos.mensaje.enCurso.pista, 0);
});

test('649 teclaPista: H en inglés, P en español; F en un día v3 no cambia nada', () => {
  assert.equal(teclaPista('en'), 'h');
  assert.equal(teclaPista('es'), 'p');
  const e = punto(presentado(), 5, 5);
  assert.equal(ir(e, { tipo: 'MENSAJE_SELLO' }), e);
  const her = punto(presentado(HEREDADO), 5, 5);
  assert.deepEqual(ir(her, { tipo: 'MENSAJE_SELLO' }).mensaje.seleccion, { tipo: 'sello' });
  // transicionMensaje sin versión se comporta como heredado (compatibilidad).
  const m = transicionMensaje(pintado(listo(HEREDADO)).mensaje, { tipo: 'MENSAJE_SELLO' }, { clave: CLAVE, n: N, textos: CASO.textos, fichas: CASO.fichas });
  assert.deepEqual(m.seleccion, { tipo: 'sello' });
});

test('650 barra: tramos, marcas cruzadas, nivel y curva', () => {
  const t = tramosBarra([1000, 466, 0, null, null], 1);
  assert.equal(t.length, 3);
  assert.deepEqual(t.map((x) => x.inicio), [0, 0.2, 0.2932]);
  assert.deepEqual(t.map((x) => x.ancho), [0.2, 0.0932, 0]);
  assert.deepEqual(t.map((x) => x.tramo), ['alto', 'medio', 'bajo']);
  assert.deepEqual(t.map((x) => x.pista), [false, true, false]);
  assert.deepEqual(t.map((x) => x.posicion), [1, 2, 3]);
  assert.deepEqual(tramosBarra([null, null, null, null, null], null), []);
  assert.throws(() => tramosBarra([1, 2, 3], null), TypeError);
  assert.throws(() => tramosBarra([1001, null, null, null, null], null), TypeError);
  assert.deepEqual([...MARCAS_BARRA], [1500, 2500, 3500, 4500]);
  assert.deepEqual(marcasCruzadas(1400, 2400), [1500]);
  assert.deepEqual(marcasCruzadas(4400, 5000), [4500]);
  assert.deepEqual(marcasCruzadas(1500, 1600), []);
  assert.deepEqual(marcasCruzadas(1499, 1500), [1500]);
  assert.equal(nivelBarra(0), 0);
  assert.equal(nivelBarra(1499), 0);
  assert.equal(nivelBarra(3500), 3);
  assert.equal(nivelBarra(5000), 4);
  assert.equal(suavizarBarra(0), 0);
  assert.equal(suavizarBarra(1), 1);
  assert.equal(suavizarBarra(0.5), 0.875);
  assert.equal(suavizarBarra(-1), 0);
  assert.equal(suavizarBarra(2), 1);
});

const S = 'sesion01';
const F = '2026-12-24';
const PUNTO = { tipo: 'punto', lat: 40.42, lon: -3.7 };

test('651 almacén: pista opcional, se registra una vez en el primer índice sin respuesta y se valida', () => {
  let d = registrarInicioMensaje(mensajeInicial(), { fecha: F, n: 4, sesion: S });
  assert.equal(d.partidas[F].pista, undefined);
  d = registrarVistaMensaje(d, F, 0, S);
  assert.equal(registrarPistaMensaje(d, F, 1, S), d, 'solo en el primer índice sin respuesta');
  assert.equal(registrarPistaMensaje(d, F, 0, 'otra'), d, 'solo la sesión dueña');
  const con = registrarPistaMensaje(d, F, 0, S);
  assert.equal(con.partidas[F].pista, 0);
  assert.equal(registrarPistaMensaje(con, F, 0, S), con, 'una sola vez');
  assert.deepEqual(resumenPartidaMensaje(con.partidas[F]).pista, 0);
  assert.equal(resumenPartidaMensaje(d.partidas[F]).pista, null);
  // Con pista, no se aceptan más de 500 puntos en esa posición.
  assert.equal(registrarRespuestaMensaje(con, F, { indice: 0, respuesta: PUNTO, puntos: 600 }, S), con);
  const ok = registrarRespuestaMensaje(con, F, { indice: 0, respuesta: PUNTO, puntos: 466 }, S);
  assert.equal(ok.partidas[F].puntos[0], 466);
  assert.equal(ok.partidas[F].pista, 0);
  // Ausente con pista: 0 puntos y la pista se conserva al cerrar la partida de un día pasado.
  const cerrada = cerrarMensajePasado(ok, '2026-12-25');
  assert.equal(cerrada.partidas[F].pista, 0);
  assert.equal(cerrada.partidas[F].estado, 'terminada');
  // Lectura: una partida sin `pista` es válida; con 600 en la posición de la pista, se descarta.
  const guardada = (p) => {
    const a = crearAlmacenMemoria();
    a.setItem(CLAVE_MENSAJE, JSON.stringify({ version: 1, partidas: { [F]: p }, racha: 0, mejorRacha: 0 }));
    return leerMensajeConRespaldo(a, crearAlmacenMemoria()).datos.partidas[F];
  };
  const base = { n: 4, estado: 'en_curso', respuestas: [PUNTO, null, null, null, null], puntos: [932, null, null, null, null], vista: 1, salida: null, sesion: S };
  assert.deepEqual(guardada(base), base);
  assert.equal(guardada({ ...base, pista: 0 }), undefined, '932 con pista no puede ser');
  assert.equal(guardada({ ...base, pista: 0, puntos: [466, null, null, null, null] }).pista, 0);
  assert.equal(guardada({ ...base, pista: 1 }).pista, 1, 'pedida en el mensaje actual');
  assert.equal(guardada({ ...base, pista: 2 }), undefined, 'pedida en uno que aún no se ha visto');
  assert.equal(guardada({ ...base, pista: 5 }), undefined);
  assert.equal(guardada({ ...base, pista: '1' }), undefined);
  assert.equal(guardada({ ...base, pista: null }).pista, undefined);
});

function contextoFalso() {
  const llamadas = [];
  const trazos = [];
  const pila = [];
  let traslado = { x: 0, y: 0 };
  const ctx = {
    font: '',
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    textAlign: 'start',
    textBaseline: 'alphabetic',
    measureText: (s) => ({ width: String(s).length * 20 }),
    fillText() {},
    fillRect() {},
    strokeRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    arcTo() {},
    fill() {},
    save: () => pila.push({ ...traslado }),
    restore: () => {
      traslado = pila.pop() ?? { x: 0, y: 0 };
    },
    translate: (x, y) => {
      traslado = { x: traslado.x + x, y: traslado.y + y };
    },
    rotate() {},
    arc: (x, y, r) => trazos.push({ tipo: 'arc', x, y, r, color: ctx.strokeStyle, grosor: ctx.lineWidth, origen: { ...traslado } }),
    stroke: () => trazos.push({ tipo: 'stroke', color: ctx.strokeStyle, origen: { ...traslado } })
  };
  return new Proxy(ctx, {
    get(obj, prop) {
      if (prop in obj) {
        const v = obj[prop];
        if (typeof v === 'function' && prop !== 'measureText') return (...args) => (llamadas.push(prop), v(...args));
        return v;
      }
      if (prop === 'trazos') return trazos;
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

const tarjeta = (extra = {}) =>
  datosTarjeta({
    reto: 'mensaje',
    n: 4,
    fechaTexto: formatearFecha('2026-12-24', 'es'),
    puntos: [1000, 500, 466, 750, 249],
    racha: 1,
    archivo: false,
    locale: LOCALES.es,
    idioma: 'es',
    textos: TEXTOS.es.tarjeta,
    ...extra
  });

test('652 PNG: la lupa solo va en la ficha del mensaje con pista, sin drawImage ni patrones', () => {
  const datos = tarjeta({ pista: 2 });
  assert.deepEqual(datos.fichas.map((f) => f.pista), [false, false, true, false, false]);
  assert.deepEqual(tarjeta().fichas.map((f) => f.pista), [false, false, false, false, false]);
  assert.deepEqual(tarjeta({ pista: null }).fichas.map((f) => f.pista), [false, false, false, false, false]);
  for (const mal of [5, -1, 1.5, '2']) assert.throws(() => tarjeta({ pista: mal }), TypeError, String(mal));
  const con = contextoFalso();
  dibujarTarjeta(con, datos);
  const sin = contextoFalso();
  dibujarTarjeta(sin, tarjeta());
  const lupas = con.trazos.filter((t) => t.tipo === 'arc' && t.r === DISENO.fichas.lupa.radio);
  assert.equal(lupas.length, 1);
  assert.equal(lupas[0].grosor, DISENO.fichas.lupa.grosor);
  assert.equal(lupas[0].color, DISENO.colores.lupa);
  assert.equal(sin.trazos.filter((t) => t.tipo === 'arc' && t.r === DISENO.fichas.lupa.radio).length, 0);
  for (const prohibido of ['drawImage', 'putImageData', 'createPattern']) {
    assert.ok(!con.llamadas.includes(prohibido), prohibido);
  }
  // Nada de la pista ni del idioma en los datos del PNG.
  const json = JSON.stringify(datos).toLowerCase();
  for (const palabra of ['centro', 'idioma', 'zona', 'tatoeba']) assert.ok(!json.includes(palabra), palabra);
});

test('646 la pista ofuscada se descifra solo con su clave, caso y posición', () => {
  const bloque = CASO.pistas[0];
  assert.equal(desofuscarPistaMensaje(bloque, CLAVE, N, 0).c[0], 41.37);
  assert.equal(desofuscarPistaMensaje(bloque, CLAVE, N, 1), null);
  assert.equal(desofuscarPistaMensaje(bloque, CLAVE, N + 1, 0), null);
  assert.equal(desofuscarPistaMensaje(bloque, 'otraClave', N, 0), null);
  // El texto y la ficha del día no son una pista.
  assert.equal(desofuscarPistaMensaje(CASO.fichas[0].slice(0, 64), CLAVE, N, 0), null);
  assert.ok(partidaMensajeNueva().pistaUsada === null);
});
