// Criterios 653 a 658 (spec 21.16): valor, validación, percentil, textos, activación y cliente con fetch simulado.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LIMITES_ESTADISTICAS,
  HOSTS_ESTADISTICAS,
  URL_ESTADISTICAS,
  valorEstadistica,
  esPlenoEstadistica,
  valoresPleno,
  validarEnvio,
  posicionJugador,
  textoPosicion,
  partesPosicion,
  estadisticasActivas,
  nuevoIdPartida,
  enviarResultado,
  pedirPercentil,
  crearEstadisticas,
  normalizarEst
} from '../js/estadisticas.js';
import { MODOS } from '../js/juego.js';
import { CAJA_MODOS, esPlenoCaja } from '../js/caja.js';
import { crearAlmacenMemoria, datosIniciales, registrarEstadisticas, estadisticasDePartida, registrarInicio, registrarFin, cajaInicial, mensajeInicial } from '../js/almacen.js';
import { TEXTOS } from '../js/textos.js';

// Registro de partidas en memoria con la forma {leer, escribir} que usa el servicio (en el juego es el campo `est` de la partida).
function memoriaPartidas({ falla = false } = {}) {
  const mapa = new Map();
  return {
    mapa,
    leer: (juego, fecha) => mapa.get(`${juego}|${fecha}`) ?? null,
    escribir: (juego, fecha, est) => {
      if (falla) return false;
      mapa.set(`${juego}|${fecha}`, est);
      return true;
    }
  };
}

const AHORA = Date.parse('2026-12-22T12:00:00Z'); // 13:00 en Madrid
const HOY = '2026-12-22';
const ID = 'Zq3kW9AbCdEfGhIjKlMnOp';
const envio = (extra = {}) => ({ v: 1, juego: 'imagenes', fecha: HOY, modo: 'normal', valor: 4, partida: ID, ...extra });

test('653: la URL del servicio es null en el repositorio y LIMITES coincide con MODOS y CAJA_MODOS', () => {
  assert.equal(URL_ESTADISTICAS, null);
  assert.deepEqual(Object.keys(LIMITES_ESTADISTICAS.imagenes).sort(), Object.keys(MODOS).sort());
  for (const [modo, c] of Object.entries(CAJA_MODOS)) assert.equal(LIMITES_ESTADISTICAS.caja[modo], c.intentos);
  assert.deepEqual(Object.keys(LIMITES_ESTADISTICAS.caja).sort(), Object.keys(CAJA_MODOS).sort());
});

test('653: valorEstadistica', () => {
  assert.equal(valorEstadistica('imagenes', 'normal', { aciertos: 4 }), 4);
  assert.equal(valorEstadistica('afirmaciones', null, { aciertos: 5 }), 5);
  assert.equal(valorEstadistica('caja', 'normal', { final: 'abierta', usados: 1 }), 8);
  assert.equal(valorEstadistica('caja', 'normal', { final: 'abierta', usados: 2 }), 7);
  assert.equal(valorEstadistica('caja', 'normal', { final: 'abierta', usados: 8 }), 1);
  assert.equal(valorEstadistica('caja', 'normal', { final: 'bloqueada', usados: 8 }), 0);
  assert.equal(valorEstadistica('caja', 'extremo', { final: 'abierta', usados: 6 }), 1);
  assert.equal(valorEstadistica('mensaje', null, { total: 3782 }), 3782);
  assert.throws(() => valorEstadistica('imagenes', 'normal', { aciertos: 6 }), TypeError);
  assert.throws(() => valorEstadistica('caja', 'normal', { final: 'abierta', usados: 9 }), TypeError);
  assert.throws(() => valorEstadistica('caja', 'Facil', { final: 'abierta', usados: 1 }), TypeError);
  assert.throws(() => valorEstadistica('imagenes', null, { aciertos: 3 }), TypeError);
  assert.throws(() => valorEstadistica('mensaje', null, { total: 5001 }), TypeError);
});

test('653: esPlenoEstadistica coincide con esPlenoCaja para todos los intentos y modos', () => {
  for (const [modo, c] of Object.entries(CAJA_MODOS)) {
    for (let usados = 1; usados <= c.intentos; usados++) {
      const valor = valorEstadistica('caja', modo, { final: 'abierta', usados });
      assert.equal(esPlenoEstadistica('caja', modo, valor), esPlenoCaja({ final: 'abierta', usados }), `${modo} ${usados}`);
    }
    assert.equal(esPlenoEstadistica('caja', modo, 0), false);
  }
  assert.equal(esPlenoEstadistica('imagenes', 'perro', 5), true);
  assert.equal(esPlenoEstadistica('imagenes', 'perro', 4), false);
  assert.equal(esPlenoEstadistica('mensaje', null, 5000), true);
  assert.equal(esPlenoEstadistica('mensaje', null, 4999), false);
  assert.deepEqual(valoresPleno('caja', 'normal'), [7, 8]);
  assert.deepEqual(valoresPleno('afirmaciones', null), [5]);
});

test('654: validarEnvio acepta un envío correcto y devuelve el modo guardado', () => {
  assert.deepEqual(validarEnvio(envio(), AHORA), { juego: 'imagenes', fecha: HOY, modo: 'normal', valor: 4, partida: ID });
  assert.equal(validarEnvio(envio({ juego: 'afirmaciones', modo: null, valor: 5 }), AHORA).modo, '-');
  assert.equal(validarEnvio(envio({ juego: 'mensaje', modo: null, valor: 5000, fecha: '2026-12-22' }), AHORA).valor, 5000);
});

test('654: validarEnvio rechaza los valores imposibles y los campos mal formados', () => {
  const malos = [
    envio({ valor: 6 }),
    envio({ valor: -1 }),
    envio({ valor: 2.5 }),
    envio({ valor: '4' }),
    envio({ juego: 'caja', modo: 'normal', valor: 9 }),
    envio({ juego: 'caja', modo: 'Facil', valor: 3 }),
    envio({ modo: null }),
    envio({ juego: 'afirmaciones', modo: 'normal', valor: 3 }),
    envio({ juego: 'afirmaciones', modo: '-', valor: 3 }),
    envio({ juego: 'mensaje', modo: null, valor: 5001 }),
    envio({ fecha: '2026-12-23' }),
    envio({ fecha: '2026-12-20' }),
    envio({ fecha: '2026-12-21' }),
    envio({ fecha: '2026-02-30' }),
    envio({ fecha: '22/12/2026' }),
    envio({ juego: 'caja', modo: 'normal', valor: 3, fecha: '2026-12-11' }),
    envio({ juego: 'mensaje', modo: null, valor: 3, fecha: '2026-12-20' }),
    envio({ partida: ID.slice(0, 21) }),
    envio({ dispositivo: `${ID}=` }),
    envio({ extra: 1 }),
    envio({ v: 2 }),
    envio({ juego: 'otro' }),
    null,
    [],
    'x'
  ];
  for (const m of malos) assert.equal(validarEnvio(m, AHORA), null, JSON.stringify(m));
  const sinClave = envio();
  delete sinClave.partida;
  assert.equal(validarEnvio(sinClave, AHORA), null);
  assert.equal(validarEnvio(envio(), NaN), null);
});

test('654: la fecha de ayer solo vale en los 15 primeros minutos tras la medianoche de Madrid', () => {
  const ayer = envio({ fecha: '2026-12-22' });
  assert.ok(validarEnvio(ayer, Date.parse('2026-12-22T23:14:00Z')), '00:14 del 23 en Madrid');
  assert.equal(validarEnvio(ayer, Date.parse('2026-12-22T23:16:00Z')), null, '00:16');
  assert.equal(validarEnvio(envio({ fecha: '2026-12-23' }), Date.parse('2026-12-22T23:05:00Z')) !== null, true, 'hoy sigue valiendo');
  // Cambio de hora de marzo (la noche del 27 al 28) y de octubre (del 30 al 31 de 2027)
  assert.ok(validarEnvio(envio({ fecha: '2027-03-27' }), Date.parse('2027-03-27T23:14:00Z')), 'marzo, 00:14');
  assert.equal(validarEnvio(envio({ fecha: '2027-03-27' }), Date.parse('2027-03-27T23:16:00Z')), null, 'marzo, 00:16');
  assert.ok(validarEnvio(envio({ fecha: '2027-10-30' }), Date.parse('2027-10-30T22:14:00Z')), 'octubre, 00:14');
  assert.equal(validarEnvio(envio({ fecha: '2027-10-30' }), Date.parse('2027-10-30T22:16:00Z')), null, 'octubre, 00:16');
  // Dos días atrás nunca
  assert.equal(validarEnvio(envio({ fecha: '2026-12-21' }), Date.parse('2026-12-22T23:05:00Z')), null);
});

test('655: posicionJugador (ejemplos de la spec)', () => {
  const conteos = [2, 3, 5, 10, 6, 4]; // n = 30
  const n = conteos.reduce((a, b) => a + b, 0);
  assert.equal(n, 30);
  assert.deepEqual(posicionJugador({ n, peores: 20, plenos: 4 }, { pleno: false }), { tipo: 'posicion', x: 66, y: null });
  assert.deepEqual(posicionJugador({ n, peores: 26, plenos: 4 }, { pleno: true }), { tipo: 'posicion', x: 86, y: 13 });
  assert.deepEqual(posicionJugador({ n: 29, peores: 20, plenos: 4 }, { pleno: false }), { tipo: 'pocos' });
  assert.equal(posicionJugador({ n: 30, peores: 30, plenos: 0 }), null);
  assert.equal(posicionJugador({ n: 1000, peores: 999, plenos: 1 }).x, 99);
  assert.equal(posicionJugador({ n: 300, peores: 10, plenos: 1 }, { pleno: true }).y, 1);
  assert.equal(posicionJugador({ n: 30, peores: -1, plenos: 0 }), null);
  assert.equal(posicionJugador({ n: 30.5, peores: 1, plenos: 0 }), null);
  assert.equal(posicionJugador({ n: 30, peores: 1, plenos: 31 }), null);
  assert.equal(posicionJugador(null), null);
  assert.equal(posicionJugador({ n: '30', peores: 1, plenos: 0 }), null);
});

test('655: caja normal abierta en 2 intentos: los de 1 intento no son peores y el pleno suma 7 y 8', () => {
  const conteos = [1, 0, 0, 0, 0, 0, 3, 20, 6]; // valores 0..8, n = 30
  const n = 30;
  const peores = conteos.slice(0, 7).reduce((a, b) => a + b, 0);
  const plenos = conteos[7] + conteos[8];
  assert.equal(peores, 4);
  assert.equal(plenos, 26);
  assert.deepEqual(posicionJugador({ n, peores, plenos }, { pleno: esPlenoEstadistica('caja', 'normal', 7) }), { tipo: 'posicion', x: 13, y: 87 });
});

test('656: textoPosicion en los dos idiomas', () => {
  const es = TEXTOS.es.estadisticas;
  const en = TEXTOS.en.estadisticas;
  assert.equal(textoPosicion({ tipo: 'posicion', x: 62, y: 13 }, es), 'Has superado al 62 % de los jugadores de hoy · Pleno, como el 13 %');
  assert.equal(textoPosicion({ tipo: 'posicion', x: 62, y: 13 }, en), "You beat 62% of today's players · Perfect score, like 13%");
  assert.equal(textoPosicion({ tipo: 'posicion', x: 0, y: null }, es), 'Has superado al 0 % de los jugadores de hoy');
  assert.equal(textoPosicion({ tipo: 'pocos' }, es), es.pocos);
  assert.equal(textoPosicion({ tipo: 'pocos' }, en), en.pocos);
  assert.equal(textoPosicion(null, es), null);
  assert.equal(textoPosicion({ tipo: 'raro' }, es), null);
  const cifras = partesPosicion({ tipo: 'posicion', x: 62, y: 13 }, es).filter((p) => p.cifra).map((p) => p.texto);
  assert.deepEqual(cifras, ['62', '13']);
});

test('657: estadisticasActivas solo con URL, host del sitio y caso de hoy', () => {
  const base = { url: 'https://s.ejemplo.workers.dev', hostname: HOSTS_ESTADISTICAS[0] };
  assert.equal(estadisticasActivas(base), true);
  assert.equal(estadisticasActivas({ ...base, url: null }), false);
  assert.equal(estadisticasActivas({ ...base, hostname: 'localhost' }), false);
  assert.equal(estadisticasActivas({ ...base, hostname: '127.0.0.1' }), false);
  assert.equal(estadisticasActivas({ ...base, previsualizacion: true }), false);
  assert.equal(estadisticasActivas({ ...base, prueba: true }), false);
  assert.equal(estadisticasActivas({ ...base, archivo: true }), false);
  assert.equal(estadisticasActivas({ hostname: HOSTS_ESTADISTICAS[0] }), false, 'con la URL del repositorio (null)');
});

test('657: inactivo, no pide nada ni crea el almacén', async () => {
  const partidas = memoriaPartidas();
  let llamadas = 0;
  const est = crearEstadisticas({ activa: false, url: 'https://s.ejemplo.workers.dev', partidas, pedir: async () => (llamadas++, null), ahora: () => AHORA });
  assert.equal(est.terminar({ juego: 'imagenes', fecha: HOY, modo: 'normal', valor: 4 }), null);
  assert.equal(est.mostrar({ juego: 'imagenes', fecha: HOY }), null);
  assert.equal(llamadas, 0);
  assert.equal(partidas.mapa.size, 0);
});

test('id de partida: 22 caracteres base64url y distinto cada vez', () => {
  const a = nuevoIdPartida();
  assert.match(a, /^[A-Za-z0-9_-]{22}$/);
  assert.notEqual(a, nuevoIdPartida());
});

// ---- Cliente con fetch simulado ----
const URL_PRUEBA = 'https://s.ejemplo.workers.dev';
const respuestaJson = (obj, ok = true) => ({ ok, status: ok ? 200 : 500, json: async () => obj });
const ENVIO = { juego: 'imagenes', fecha: HOY, modo: 'normal', valor: 4, partida: ID };

test('658: enviarResultado hace un POST simple y valida la respuesta', async () => {
  const vistos = [];
  const pedir = async (url, opciones) => (vistos.push({ url, opciones }), respuestaJson({ estado: 'nuevo', n: 143, peores: 96, plenos: 11 }));
  const r = await enviarResultado({ url: URL_PRUEBA, envio: ENVIO, pedir });
  assert.deepEqual(r, { n: 143, peores: 96, plenos: 11, estado: 'nuevo' });
  const { url, opciones } = vistos[0];
  assert.equal(url, `${URL_PRUEBA}/v1/resultado`);
  assert.equal(opciones.method, 'POST');
  assert.equal(opciones.headers['Content-Type'], 'text/plain;charset=UTF-8');
  assert.equal(opciones.credentials, 'omit');
  assert.equal(opciones.cache, 'no-store');
  assert.equal(opciones.referrerPolicy, 'no-referrer');
  assert.deepEqual(JSON.parse(opciones.body), { v: 1, juego: 'imagenes', fecha: HOY, modo: 'normal', valor: 4, partida: ID });
  // Sin modos se manda null
  await enviarResultado({ url: URL_PRUEBA, envio: { ...ENVIO, juego: 'afirmaciones', modo: '-' }, pedir });
  assert.equal(JSON.parse(vistos[1].opciones.body).modo, null);
});

test('658: enviarResultado y pedirPercentil devuelven null ante cualquier fallo y nunca lanzan', async () => {
  const fallos = [
    async () => respuestaJson({}, false),
    async () => ({ ok: false, status: 400, json: async () => ({ error: 'invalido' }) }),
    async () => ({ ok: false, status: 429, json: async () => ({ error: 'limite' }) }),
    async () => ({ ok: true, json: async () => { throw new SyntaxError('JSON roto'); } }),
    async () => respuestaJson({ estado: 'nuevo', n: 10 }),
    async () => respuestaJson({ estado: 'nuevo', n: 'x', peores: 1, plenos: 0 }),
    async () => respuestaJson({ estado: 'otro', n: 10, peores: 1, plenos: 0 }),
    async () => respuestaJson({ estado: 'nuevo', n: 10, peores: 11, plenos: 0 }),
    async () => respuestaJson(null),
    async () => { throw new TypeError('fallo de red'); },
    () => { throw new Error('síncrono'); }
  ];
  for (const [i, pedir] of fallos.entries()) {
    assert.equal(await enviarResultado({ url: URL_PRUEBA, envio: ENVIO, pedir }), null);
    if (i === 6) continue; // un estado raro solo invalida el POST: el GET no lleva estado
    assert.equal(await pedirPercentil({ url: URL_PRUEBA, juego: 'imagenes', fecha: HOY, modo: 'normal', valor: 4, pedir }), null);
  }
  assert.equal(await enviarResultado({ url: null, envio: ENVIO, pedir: fallos[0] }), null);
  assert.equal(await enviarResultado({ url: URL_PRUEBA, envio: null, pedir: fallos[0] }), null);
});

test('658: tiempo agotado (también con un fetch que ignora la señal)', async () => {
  const colgado = () => new Promise(() => {});
  const t0 = Date.now();
  assert.equal(await enviarResultado({ url: URL_PRUEBA, envio: ENVIO, pedir: colgado, tiempoMs: 40 }), null);
  assert.equal(await pedirPercentil({ url: URL_PRUEBA, juego: 'imagenes', fecha: HOY, modo: 'normal', valor: 4, pedir: colgado, tiempoMs: 40 }), null);
  assert.ok(Date.now() - t0 < 1500);
  let abortada = false;
  const conSenal = (url, { signal }) =>
    new Promise((_, rechazar) => signal.addEventListener('abort', () => ((abortada = true), rechazar(new Error('abortada')))));
  assert.equal(await enviarResultado({ url: URL_PRUEBA, envio: ENVIO, pedir: conSenal, tiempoMs: 30 }), null);
  assert.equal(abortada, true);
});

test('658: pedirPercentil hace un GET con los parámetros', async () => {
  const vistos = [];
  const pedir = async (url, opciones) => (vistos.push({ url, opciones }), respuestaJson({ n: 40, peores: 20, plenos: 3 }));
  const r = await pedirPercentil({ url: `${URL_PRUEBA}/`, juego: 'mensaje', fecha: HOY, modo: null, valor: 3782, pedir });
  assert.deepEqual(r, { n: 40, peores: 20, plenos: 3 });
  assert.equal(vistos[0].url, `${URL_PRUEBA}/v1/percentil?juego=mensaje&fecha=${HOY}&modo=-&valor=3782`);
  assert.equal(vistos[0].opciones.method, 'GET');
  assert.equal(vistos[0].opciones.credentials, 'omit');
});

// ---- Servicio del juego ----
function servicio({ respuestas = [], partidas = memoriaPartidas(), activa = true, tiempoMs = 200 } = {}) {
  const llamadas = [];
  const pedir = async (url, opciones) => {
    llamadas.push({ url, metodo: opciones.method, cuerpo: opciones.body ? JSON.parse(opciones.body) : null });
    const siguiente = respuestas.length ? respuestas.shift() : null;
    if (siguiente instanceof Error) throw siguiente;
    return siguiente === null ? respuestaJson({}, false) : respuestaJson(siguiente);
  };
  const est = crearEstadisticas({ activa, url: URL_PRUEBA, partidas, pedir, ahora: () => AHORA, tiempoMs });
  return { est, llamadas, partidas };
}

test('servicio: un envío por partida, marca enviado, olvida el id y devuelve la posición', async () => {
  const { est, llamadas, partidas } = servicio({ respuestas: [{ estado: 'nuevo', n: 143, peores: 96, plenos: 11 }, { n: 144, peores: 97, plenos: 11 }] });
  const r = await est.terminar({ juego: 'imagenes', fecha: HOY, modo: 'normal', valor: 4 });
  assert.deepEqual(r.posicion, { tipo: 'posicion', x: 67, y: null });
  assert.equal(llamadas.length, 1);
  assert.equal(llamadas[0].metodo, 'POST');
  assert.match(llamadas[0].cuerpo.partida, /^[A-Za-z0-9_-]{22}$/);
  assert.deepEqual(partidas.leer('imagenes', HOY), { estado: 'enviado', modo: 'normal', valor: 4 }, 'sin id guardado');
  // Terminar otra vez no vuelve a mandar un POST; mostrar consulta con GET
  const otra = await est.terminar({ juego: 'imagenes', fecha: HOY, modo: 'normal', valor: 4 });
  assert.equal(otra.posicion.x, 67);
  assert.deepEqual(llamadas.map((l) => l.metodo), ['POST', 'GET']);
  assert.equal(JSON.stringify(llamadas[0].cuerpo).includes('AAFAA'), false);
});

test('servicio: cada partida lleva su propio id', async () => {
  const { est, llamadas } = servicio({ respuestas: [{ estado: 'nuevo', n: 5, peores: 1, plenos: 1 }, { estado: 'nuevo', n: 5, peores: 1, plenos: 1 }] });
  await est.terminar({ juego: 'imagenes', fecha: HOY, modo: 'normal', valor: 4 });
  await est.terminar({ juego: 'afirmaciones', fecha: HOY, modo: null, valor: 4 });
  assert.notEqual(llamadas[0].cuerpo.partida, llamadas[1].cuerpo.partida);
});

test('servicio: pleno muestra Y; con pocos jugadores, pocos', async () => {
  const a = servicio({ respuestas: [{ estado: 'nuevo', n: 30, peores: 26, plenos: 4 }] });
  const r = await a.est.terminar({ juego: 'imagenes', fecha: HOY, modo: 'normal', valor: 5 });
  assert.deepEqual(r.posicion, { tipo: 'posicion', x: 86, y: 13 });
  const b = servicio({ respuestas: [{ estado: 'nuevo', n: 12, peores: 6, plenos: 1 }] });
  assert.deepEqual((await b.est.terminar({ juego: 'afirmaciones', fecha: HOY, modo: null, valor: 3 })).posicion, { tipo: 'pocos' });
});

test('servicio: si falla queda pendiente con su id y se reintenta con el mismo id, sin duplicar', async () => {
  const { est, llamadas, partidas } = servicio({ respuestas: [null, { estado: 'nuevo', n: 50, peores: 25, plenos: 5 }] });
  assert.equal(await est.terminar({ juego: 'caja', fecha: HOY, modo: 'normal', valor: 7 }), null);
  const pendiente = partidas.leer('caja', HOY);
  assert.equal(pendiente.estado, 'pendiente');
  assert.match(pendiente.id, /^[A-Za-z0-9_-]{22}$/);
  const r = await est.mostrar({ juego: 'caja', fecha: HOY });
  assert.deepEqual(r.posicion, { tipo: 'posicion', x: 50, y: 10 });
  assert.equal(partidas.leer('caja', HOY).estado, 'enviado');
  assert.equal('id' in partidas.leer('caja', HOY), false);
  assert.deepEqual(llamadas.map((l) => l.metodo), ['POST', 'POST']);
  assert.equal(llamadas[0].cuerpo.partida, pendiente.id);
  assert.equal(llamadas[1].cuerpo.partida, pendiente.id);
});

test('servicio: mostrar sin envío apuntado no hace nada; la respuesta repetida usa el valor guardado', async () => {
  const a = servicio();
  assert.equal(a.est.mostrar({ juego: 'imagenes', fecha: HOY }), null);
  assert.equal(a.llamadas.length, 0);
  const b = servicio({ respuestas: [{ estado: 'repetido', n: 40, peores: 30, plenos: 6, modo: 'normal', valor: 5 }] });
  const r = await b.est.terminar({ juego: 'imagenes', fecha: HOY, modo: 'normal', valor: 2 });
  assert.deepEqual(r.posicion, { tipo: 'posicion', x: 75, y: 15 });
});

test('servicio: envíos simultáneos de la misma partida comparten una sola petición', async () => {
  const { est, llamadas } = servicio({ respuestas: [{ estado: 'nuevo', n: 60, peores: 30, plenos: 6 }] });
  const a = est.terminar({ juego: 'mensaje', fecha: HOY, modo: null, valor: 3000 });
  const b = est.mostrar({ juego: 'mensaje', fecha: HOY });
  assert.equal(a, b);
  await a;
  assert.equal(llamadas.length, 1);
});

test('servicio: rechaza lo que el servidor rechazaría (valor imposible, fecha de otro día)', () => {
  const { est, llamadas } = servicio();
  assert.equal(est.terminar({ juego: 'imagenes', fecha: HOY, modo: 'normal', valor: 6 }), null);
  assert.equal(est.terminar({ juego: 'imagenes', fecha: '2026-12-21', modo: 'normal', valor: 3 }), null);
  assert.equal(est.terminar({ juego: 'imagenes', fecha: '2026-12-23', modo: 'normal', valor: 3 }), null);
  assert.equal(llamadas.length, 0);
});

test('servicio: si no se puede guardar en la partida, no se envía', () => {
  const { est, llamadas } = servicio({ partidas: memoriaPartidas({ falla: true }) });
  assert.equal(est.terminar({ juego: 'imagenes', fecha: HOY, modo: 'normal', valor: 3 }), null);
  const { est: sin } = servicio({ partidas: null });
  assert.equal(sin.terminar({ juego: 'imagenes', fecha: HOY, modo: 'normal', valor: 3 }), null);
  assert.equal(llamadas.length, 0);
});

test('est: normalizarEst descarta lo corrupto', () => {
  assert.deepEqual(normalizarEst({ estado: 'enviado', modo: 'normal', valor: 3, extra: 1 }, 'imagenes'), { estado: 'enviado', modo: 'normal', valor: 3 });
  assert.deepEqual(normalizarEst({ estado: 'pendiente', id: ID, modo: '-', valor: 3 }, 'afirmaciones'), { estado: 'pendiente', id: ID, modo: '-', valor: 3 });
  assert.equal(normalizarEst({ estado: 'pendiente', id: 'corto', modo: 'normal', valor: 3 }, 'imagenes'), null);
  assert.equal(normalizarEst({ estado: 'enviado', modo: 'normal', valor: 99 }, 'caja'), null);
  assert.equal(normalizarEst({ estado: 'otro', modo: 'normal', valor: 3 }, 'imagenes'), null);
  assert.equal(normalizarEst(null, 'imagenes'), null);
});

test('est en el almacén: solo en partida terminada, nunca vuelve de enviado y no cambia otros campos', () => {
  let d = datosIniciales();
  const est = { estado: 'pendiente', id: ID, modo: 'normal', valor: 4 };
  d = registrarInicio(d, 'imagenes', { fecha: HOY, n: 1, modo: 'normal', sesion: 's' });
  assert.equal(registrarEstadisticas(d, 'imagenes', HOY, est), d, 'en curso: nada');
  d = registrarFin(d, 'imagenes', HOY, HOY, 's');
  const antes = JSON.stringify(d.retos.imagenes.partidas[HOY]);
  d = registrarEstadisticas(d, 'imagenes', HOY, est);
  assert.deepEqual(estadisticasDePartida(d, 'imagenes', HOY), est);
  assert.equal(JSON.stringify({ ...d.retos.imagenes.partidas[HOY], est: undefined }), antes);
  d = registrarEstadisticas(d, 'imagenes', HOY, { estado: 'enviado', modo: 'normal', valor: 4 });
  assert.equal(estadisticasDePartida(d, 'imagenes', HOY).estado, 'enviado');
  assert.equal(registrarEstadisticas(d, 'imagenes', HOY, est), d, 'no se vuelve a pendiente');
  assert.equal(estadisticasDePartida(cajaInicial(), 'caja', HOY), null);
  assert.equal(estadisticasDePartida(mensajeInicial(), 'mensaje', HOY), null);
});
