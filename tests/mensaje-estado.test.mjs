// Mensaje interceptado: transiciones, estado, no fugas y cargadores (spec 18.3 y 18.4, criterios 525 y 529 a 532).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  transicion,
  estadoInicial,
  estadoEnListaMensaje,
  retoValido,
  votoDeTecla,
  teclaDeVoto,
  mensajesDelReto,
  OCULTA_MAX_MS
} from '../js/juego.js';
import {
  transicionMensaje,
  reanudarMensaje,
  partidaMensajeNueva,
  enCursoMensajeValido,
  cargarDiaMensajes,
  cargarMapa,
  ofuscarTextoMensaje,
  ofuscarFichaMensaje,
  puntuarMensaje,
  puntoMasCercanoZonas,
  OCULTA_MENSAJE_MAX_MS
} from '../js/mensaje.js';

const CLAVE = 'q7Zr0xKc';
const N = 3;
const rect = (x0, x1, y0, y1) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1]
];
const PAISES = new Map([
  ['AA', [[rect(0, 10, 0, 10)]]],
  ['BB', [[rect(50, 60, 20, 30)]]]
]);
const real = (nombreEn, nombreEs, zonas) => ({
  v: 2,
  t: 0,
  i: 'lit',
  s: [[1234, 'autoria', 0]],
  l: { en: nombreEn, es: nombreEs },
  a: 'Latn',
  p: [],
  c: [],
  x: null,
  m: null,
  ...zonas
});
const NOMBRE = ['Zyxwvu', 'Qponml', 'Kjihgf', 'Edcbaz', 'Tsrqpo'];
const FICHAS = [
  real(NOMBRE[0], NOMBRE[0].toLowerCase() + 'es', { p: ['AA'] }),
  real(NOMBRE[1], NOMBRE[1].toLowerCase() + 'es', { p: ['BB'] }),
  { v: 2, t: 1, i: null, s: null, l: null, a: 'Latn', p: [], c: [], x: { en: 'Nota inventada Wxyzzy.', es: 'Nota inventada Wxyzzy es.' }, m: ['lit', 'lvs'] },
  real(NOMBRE[3], NOMBRE[3].toLowerCase() + 'es', { c: [[-30, 100, 200]] }),
  real(NOMBRE[4], NOMBRE[4].toLowerCase() + 'es', { p: ['AA'], c: [[5, 5, 50]] })
];
const FUENTES = ['aaaaaaaaaa', 'bbbbbbbbbb', 'cccccccccc', 'dddddddddd', 'eeeeeeeeee'];
const TEXTOS_CLAROS = FUENTES.map((_, i) => `Texto de prueba número ${i} para el mensaje interceptado, escrito solo para las pruebas de la partida. `.repeat(2).trim());
const aleatorio = () => 0.5;
const CASO = {
  n: N,
  fecha: '2026-12-23',
  clave: CLAVE,
  textos: TEXTOS_CLAROS.map((texto, i) => ofuscarTextoMensaje({ fuente: FUENTES[i], texto }, CLAVE, N, i, aleatorio)),
  fichas: FICHAS.map((f, i) => ofuscarFichaMensaje(f, CLAVE, N, i, aleatorio))
};
const ctx = { clave: CLAVE, n: N, textos: CASO.textos, fichas: CASO.fichas };

const ir = (e, ev) => transicion(e, ev);
const cargado = (extra = {}) => ({
  tipo: 'CARGADO',
  reto: 'mensaje',
  retos: { imagenes: { caso: null }, afirmaciones: { caso: null }, caja: { caso: null }, mensaje: { caso: CASO, jugado: false, enCurso: null }, ...extra }
});
const portada = (extra) => ir(estadoInicial({ idioma: 'es' }), cargado(extra));
const instrucciones = () => ir(portada(), { tipo: 'ABRIR_RETO', reto: 'mensaje' });
const cargando = () => ir(instrucciones(), { tipo: 'EMPEZAR' });
const listo = (e = cargando(), extra = {}) => ir(e, { tipo: 'MAPA_LISTO', fecha: '2026-12-23', ...extra });
const presentado = () => ir(listo(), { tipo: 'MENSAJE_PINTADO', indice: 0 });
const confirmar = (e) => ir(e, { tipo: 'MENSAJE_CONFIRMAR', paises: PAISES });
const punto = (e, lat, lon) => ir(e, { tipo: 'MENSAJE_PUNTO', lat, lon });
const sello = (e) => ir(e, { tipo: 'MENSAJE_SELLO' });
const siguiente = (e) => ir(e, { tipo: 'SIGUIENTE' });
const pintado = (e) => ir(e, { tipo: 'MENSAJE_PINTADO', indice: e.mensaje.indice });

// Respuestas de una partida completa: dentro, fuera, sello en inventado, sello en real, punto en real.
function partidaCompleta() {
  let e = presentado();
  e = confirmar(punto(e, 5, 5)); // 0: dentro de AA -> 1000
  e = pintado(siguiente(e));
  e = confirmar(punto(e, 25, 40)); // 1: fuera de BB
  e = pintado(siguiente(e));
  e = confirmar(sello(e)); // 2: inventado + sello -> 1000
  e = pintado(siguiente(e));
  e = confirmar(sello(e)); // 3: real + sello -> 0
  e = pintado(siguiente(e));
  e = confirmar(punto(e, 5, 5)); // 4: dentro de AA
  return e;
}

test('529 ABRIR_RETO, EMPEZAR, MAPA_LISTO, MAPA_ERROR y REINTENTAR', () => {
  const p = portada();
  assert.equal(p.pantalla, 'portada');
  assert.equal(p.reto, 'mensaje');
  assert.equal(retoValido('mensaje'), true);
  const sinCaso = ir(estadoInicial({}), { ...cargado({ imagenes: { caso: { n: 1, tema: { en: 'a', es: 'b' }, pruebas: ['a', 'b', 'c', 'd', 'e'], clave: 'AAAAAAAA', fichas: { en: [], es: [] } } }, mensaje: { caso: null } }), reto: 'imagenes' });
  assert.equal(ir(sinCaso, { tipo: 'ABRIR_RETO', reto: 'mensaje' }), sinCaso);
  const inst = instrucciones();
  assert.equal(inst.pantalla, 'instrucciones');
  assert.equal(inst.n, N);
  assert.equal(inst.tema, null);
  assert.equal(inst.textos, null);
  assert.equal(inst.fichas, null);
  const jugado = ir(portada({ mensaje: { caso: CASO, jugado: true } }), { tipo: 'ABRIR_RETO', reto: 'mensaje' });
  assert.equal(jugado.pantalla, 'ya-jugado');
  const enCurso = { respuestas: [{ tipo: 'sello' }, null, null, null, null], puntos: [0, null, null, null, null] };
  const reanuda = ir(portada({ mensaje: { caso: CASO, jugado: false, enCurso } }), { tipo: 'ABRIR_RETO', reto: 'mensaje' });
  assert.equal(reanuda.pantalla, 'cargando');
  assert.deepEqual(reanuda.retos.mensaje.enCurso, { ...enCurso, pista: null });
  const c = cargando();
  assert.equal(c.pantalla, 'cargando');
  assert.equal(c.retos.mensaje.jugado, false);
  assert.equal(ir(ir(instrucciones(), { tipo: 'EMPEZAR' }), { tipo: 'PRECARGA_OK' }).pantalla, 'cargando', 'la precarga de imágenes no es de este reto');
  const yaJugadoAlEmpezar = ir({ ...instrucciones(), retos: { ...instrucciones().retos, mensaje: { ...instrucciones().retos.mensaje, jugado: true } } }, { tipo: 'EMPEZAR' });
  assert.equal(yaJugadoAlEmpezar.pantalla, 'ya-jugado');

  const l = listo();
  assert.equal(l.pantalla, 'mensaje');
  assert.equal(l.fecha, '2026-12-23');
  assert.equal(l.mensaje.indice, 0);
  assert.equal(l.mensaje.fase, 'responder');
  assert.equal(l.mensaje.activo, false);
  assert.equal(l.mensaje.texto.texto, TEXTOS_CLAROS[0]);
  assert.equal(l.mensaje.texto.fuente, FUENTES[0]);
  assert.equal(l.mensaje.ficha, null);
  assert.equal(l.mensaje.cercano, null);

  const error = ir(c, { tipo: 'MAPA_ERROR' });
  assert.equal(error.pantalla, 'error');
  assert.equal(error.error, 'mapa');
  assert.equal(ir(error, { tipo: 'REINTENTAR' }).pantalla, 'cargando');
  assert.equal(ir(error, { tipo: 'REINTENTAR' }).error, null);
  assert.equal(ir(portada(), { tipo: 'MAPA_ERROR' }).pantalla, 'portada');
  // Reanudar: con k = 1 respondido se vuelve a presentar el segundo mensaje.
  const r = listo(ir(portada({ mensaje: { caso: CASO, jugado: false, enCurso } }), { tipo: 'ABRIR_RETO', reto: 'mensaje' }));
  assert.equal(r.mensaje.indice, 1);
  assert.equal(r.mensaje.texto.texto, TEXTOS_CLAROS[1]);
  assert.deepEqual(r.mensaje.respuestas[0], { tipo: 'sello' });
  // Ficha que no se descifra -> error de calendario.
  const roto = { ...CASO, textos: [...CASO.textos.slice(0, 4), CASO.textos[3]] };
  const eRoto = ir(ir(portada({ mensaje: { caso: roto, jugado: false } }), { tipo: 'ABRIR_RETO', reto: 'mensaje' }), { tipo: 'EMPEZAR' });
  assert.equal(listo(eRoto).pantalla, 'mensaje', 'el primero sí se descifra');
  const roto0 = { ...CASO, textos: [CASO.textos[1], ...CASO.textos.slice(1)] };
  const eRoto0 = listo(ir(ir(portada({ mensaje: { caso: roto0, jugado: false } }), { tipo: 'ABRIR_RETO', reto: 'mensaje' }), { tipo: 'EMPEZAR' }));
  assert.equal(eRoto0.pantalla, 'error');
  assert.equal(eRoto0.error, 'calendario');
});

test('529 MENSAJE_* antes de PINTADO, selección, confirmar y partida completa', () => {
  const l = listo();
  assert.equal(punto(l, 5, 5), l, 'sin MENSAJE_PINTADO no se puede elegir');
  assert.equal(sello(l), l);
  assert.equal(confirmar(l), l);
  const p = pintado(l);
  assert.equal(p.mensaje.activo, true);
  assert.equal(pintado(p), p);
  assert.equal(ir(l, { tipo: 'MENSAJE_PINTADO', indice: 3 }), l);
  assert.equal(confirmar(p), p, 'sin selección no confirma');
  const a = punto(p, 40.4168, -3.7038);
  assert.deepEqual(a.mensaje.seleccion, { tipo: 'punto', lat: 40.42, lon: -3.7 });
  assert.equal(punto(a, 40.4168, -3.7038), a, 'misma selección: mismo objeto');
  assert.notEqual(punto(a, 41, -3.7), a);
  assert.equal(punto(p, NaN, 0), p);
  const s = sello(a);
  assert.deepEqual(s.mensaje.seleccion, { tipo: 'sello' });
  assert.equal(sello(s).mensaje.seleccion, null, 'el sello alterna');
  assert.deepEqual(punto(s, 1, 2).mensaje.seleccion, { tipo: 'punto', lat: 1, lon: 2 }, 'clavar quita el sello');
  const quitado = sello(sello(p));
  assert.equal(confirmar(quitado), quitado, 'sello quitado: sin selección no confirma');

  const c = confirmar(punto(p, 5, 5));
  assert.equal(c.mensaje.fase, 'revelacion');
  assert.equal(c.mensaje.activo, false);
  assert.equal(c.mensaje.seleccion, null);
  assert.equal(c.mensaje.puntos[0], 1000);
  assert.deepEqual(c.mensaje.respuestas[0], { tipo: 'punto', lat: 5, lon: 5 });
  assert.equal(c.mensaje.ficha.l.es, NOMBRE[0].toLowerCase() + 'es');
  assert.equal(c.mensaje.cercano.dentro, true);
  assert.equal(c.mensaje.motivo, null);
  assert.equal(punto(c, 1, 1), c);
  assert.equal(sello(c), c);
  assert.equal(confirmar(c), c);

  // Partida completa: los puntos son los de puntuarMensaje.
  const fin = partidaCompleta();
  const esperado = [
    puntuarMensaje({ ficha: FICHAS[0], respuesta: { tipo: 'punto', lat: 5, lon: 5 }, paises: PAISES }),
    puntuarMensaje({ ficha: FICHAS[1], respuesta: { tipo: 'punto', lat: 25, lon: 40 }, paises: PAISES }),
    1000,
    0,
    1000
  ];
  assert.deepEqual(fin.mensaje.puntos, esperado);
  assert.ok(esperado[1] > 0 && esperado[1] < 1000);
  assert.equal(fin.mensaje.indice, 4);
  assert.equal(fin.mensaje.fase, 'revelacion');
  assert.equal(fin.mensaje.cercano.dentro, true);
});

test('529 revelación: cercano, inventado y SIGUIENTE', () => {
  let e = presentado();
  e = confirmar(punto(e, 25, 40));
  const z = puntoMasCercanoZonas({ lat: 25, lon: 40 }, FICHAS[0], PAISES);
  assert.equal(e.mensaje.cercano.km, z.km);
  assert.equal(e.mensaje.cercano.dentro, false);
  assert.deepEqual(e.mensaje.cercano.zona, { tipo: 'pais', codigo: 'AA', poligono: 0 });
  const s = siguiente(e);
  assert.equal(s.mensaje.indice, 1);
  assert.equal(s.mensaje.fase, 'responder');
  assert.equal(s.mensaje.activo, false);
  assert.equal(s.mensaje.ficha, null);
  assert.equal(s.mensaje.cercano, null);
  assert.equal(s.mensaje.texto.texto, TEXTOS_CLAROS[1]);
  assert.equal(siguiente(s), s, 'SIGUIENTE en responder no hace nada');
  // Inventado: con chincheta no hay cercano y puntúa 0.
  let i = pintado(siguiente(confirmar(punto(pintado(s), 55, 25))));
  i = confirmar(punto(i, 1, 1));
  assert.equal(i.mensaje.puntos[2], 0);
  assert.equal(i.mensaje.cercano, null);
  assert.equal(i.mensaje.ficha.t, 1);
  // Real con sello: sin cercano.
  let r = pintado(siguiente(i));
  r = confirmar(sello(r));
  assert.equal(r.mensaje.cercano, null);
  assert.equal(r.mensaje.puntos[3], 0);
  // 5.º: SIGUIENTE -> resultado, jugado, sin texto ni ficha.
  const fin = siguiente(partidaCompleta());
  assert.equal(fin.pantalla, 'resultado');
  assert.equal(fin.retos.mensaje.jugado, true);
  assert.equal(fin.retos.mensaje.enCurso, null);
  assert.equal(fin.mensaje.texto, null);
  assert.equal(fin.mensaje.ficha, null);
  assert.equal(fin.mensaje.cercano, null);
  assert.equal(fin.mensaje.respuestas.filter(Boolean).length, 5);
  assert.deepEqual(fin.mensaje.puntos.length, 5);
  assert.equal(ir(fin, { tipo: 'MENSAJE_PUNTO', lat: 1, lon: 1 }), fin);
  const vuelta = ir(fin, { tipo: 'VOLVER_PORTADA' });
  assert.equal(vuelta.pantalla, 'portada');
  assert.equal(vuelta.mensaje, null);
});

test('529 VOLVER_PORTADA, MEDIANOCHE, idioma y otros eventos en mensaje', () => {
  const p = presentado();
  const a = confirmar(punto(p, 5, 5));
  const medio = ir(a, { tipo: 'VOLVER_PORTADA' });
  assert.equal(medio.pantalla, 'portada');
  assert.equal(medio.mensaje, null);
  assert.deepEqual(medio.retos.mensaje.enCurso, { respuestas: [{ tipo: 'punto', lat: 5, lon: 5 }, null, null, null, null], puntos: [1000, null, null, null, null], pista: null });
  assert.equal(medio.retos.mensaje.jugado, false);
  const sin = ir(p, { tipo: 'VOLVER_PORTADA' });
  assert.deepEqual(sin.retos.mensaje.enCurso, { respuestas: [null, null, null, null, null], puntos: [null, null, null, null, null], pista: null });
  const archivo = ir({ ...p, archivo: true }, { tipo: 'VOLVER_PORTADA' });
  assert.equal(archivo.pantalla, 'iniciando');
  assert.equal(archivo.archivo, false);
  const quinto = partidaCompleta();
  const terminado = ir(quinto, { tipo: 'VOLVER_PORTADA' });
  assert.equal(terminado.pantalla, 'portada');
  assert.equal(terminado.retos.mensaje.jugado, true);
  assert.equal(terminado.retos.mensaje.enCurso, null);
  for (const ev of [{ tipo: 'MEDIANOCHE' }, { tipo: 'CAMBIAR_IDIOMA', idioma: 'en' }, { tipo: 'VOTO', voto: 'autentica' }, { tipo: 'CAJA_CIFRA', cifra: '1' }, { tipo: 'PINTADA' }, { tipo: 'AGOTADO' }, { tipo: 'FIN_ANIMACION' }, { tipo: 'ELEGIR_CASO', reto: 'mensaje', n: 1 }]) {
    assert.equal(ir(p, ev), p, ev.tipo);
  }
  const c = cargando();
  for (const tipo of ['MEDIANOCHE', 'VOTO', 'PINTADA']) assert.equal(ir(c, { tipo }), c);
  assert.equal(ir(c, { tipo: 'CAMBIAR_IDIOMA', idioma: 'en' }), c);
  assert.equal(votoDeTecla('mensaje', 'f'), null);
  assert.equal(votoDeTecla('mensaje', 'r', 'es'), null);
  assert.equal(teclaDeVoto('mensaje', 'autentica'), null);
  assert.equal(mensajesDelReto('mensaje', { mensajes: [], mensajes_afirmaciones: [] }), null);
  // ELEGIR_CASO desde la portada.
  const elegido = ir(portada(), { tipo: 'ELEGIR_CASO', reto: 'mensaje', n: 2 });
  assert.equal(elegido.pantalla, 'iniciando');
  assert.equal(elegido.reto, 'mensaje');
  assert.equal(elegido.mensaje, null);
  // MENSAJE_* fuera de su pantalla.
  const pp = portada();
  for (const ev of [{ tipo: 'MENSAJE_PUNTO', lat: 1, lon: 1 }, { tipo: 'MENSAJE_SELLO' }, { tipo: 'MENSAJE_CONFIRMAR', paises: PAISES }, { tipo: 'MENSAJE_PINTADO', indice: 0 }, { tipo: 'MAPA_LISTO' }]) assert.equal(ir(pp, ev), pp);
});

test('530 no fugas en el estado', () => {
  const secretos = [...NOMBRE, ...NOMBRE.map((n) => n.toLowerCase() + 'es'), 'Wxyzzy', 'lvs', 'lit', '"AA"', '"BB"', 'autoria', '1234'];
  const intermedios = [portada(), instrucciones(), cargando(), listo(), presentado()];
  let e = presentado();
  for (let k = 0; k < 5; k++) {
    // En responder de cada mensaje: nada de la ficha ni de otros textos.
    const json = JSON.stringify({ ...e, retos: { ...e.retos, mensaje: { ...e.retos.mensaje, caso: null } } });
    assert.equal(e.mensaje.ficha, null);
    assert.equal(e.mensaje.cercano, null);
    for (const secreto of secretos) assert.ok(!json.includes(secreto), `${secreto} en el estado (mensaje ${k})`);
    TEXTOS_CLAROS.forEach((t, j) => j !== k && assert.ok(!json.includes(t.slice(0, 35)), 'texto de otro mensaje'));
    const textoActual = e.mensaje.texto.texto;
    assert.equal(textoActual, TEXTOS_CLAROS[k]);
    // El estado entero (con los bloques ofuscados) tampoco los lleva en claro.
    const todo = JSON.stringify(e);
    for (const secreto of NOMBRE) assert.ok(!todo.includes(secreto));
    e = confirmar(sello(e));
    assert.notEqual(e.mensaje.ficha, null);
    if (k < 4) e = pintado(siguiente(e));
  }
  assert.ok(intermedios.every((x) => x.pantalla));
  const fin = siguiente(e);
  const json = JSON.stringify({ ...fin, retos: { ...fin.retos, mensaje: { ...fin.retos.mensaje, caso: null } } });
  for (const secreto of secretos) assert.ok(!json.includes(secreto), `${secreto} en el resultado`);
});

test('531 VOLVIO en mensaje', () => {
  const p = presentado();
  assert.equal(OCULTA_MENSAJE_MAX_MS, OCULTA_MAX_MS);
  const v = ir(p, { tipo: 'VOLVIO', ocultoMs: 3001, indice: 0 });
  assert.equal(v.mensaje.fase, 'revelacion');
  assert.deepEqual(v.mensaje.respuestas[0], { tipo: 'ausente' });
  assert.equal(v.mensaje.puntos[0], 0);
  assert.equal(v.mensaje.motivo, 'oculta');
  assert.equal(v.mensaje.seleccion, null);
  assert.equal(v.mensaje.cercano, null);
  assert.equal(v.mensaje.activo, false);
  assert.equal(v.mensaje.ficha.l.en, NOMBRE[0]);
  const conSeleccion = ir(punto(p, 5, 5), { tipo: 'VOLVIO', ocultoMs: 5000, indice: 0 });
  assert.equal(conSeleccion.mensaje.seleccion, null, 'la selección sin confirmar se descarta');
  assert.equal(conSeleccion.mensaje.puntos[0], 0);
  assert.equal(ir(p, { tipo: 'VOLVIO', ocultoMs: 3000, indice: 0 }), p);
  assert.equal(ir(p, { tipo: 'VOLVIO', ocultoMs: 9000, indice: 1 }), p);
  assert.equal(ir(v, { tipo: 'VOLVIO', ocultoMs: 9000, indice: 0 }), v, 'en revelación no hace nada');
  const sinPresentar = listo();
  assert.equal(ir(sinPresentar, { tipo: 'VOLVIO', ocultoMs: 9000, indice: 0 }), sinPresentar, 'antes de presentar no hace nada');
  // Tras una ausencia, se sigue al siguiente.
  const s = siguiente(v);
  assert.equal(s.mensaje.indice, 1);
  assert.equal(s.mensaje.puntos[0], 0);
  // Inventado ausente: 0 y ficha.
  let e = pintado(siguiente(confirmar(sello(presentado()))));
  e = pintado(siguiente(confirmar(sello(e))));
  const ausente = ir(e, { tipo: 'VOLVIO', ocultoMs: 4000, indice: 2 });
  assert.equal(ausente.mensaje.puntos[2], 0);
  assert.equal(ausente.mensaje.ficha.t, 1);
});

test('532 OTRA_PESTANA y estadoEnListaMensaje', () => {
  const enCurso = { respuestas: [{ tipo: 'sello' }, null, null, null, null], puntos: [0, null, null, null, null] };
  const p = presentado();
  const sigue = ir(p, { tipo: 'OTRA_PESTANA', reto: 'mensaje', enCurso });
  assert.equal(sigue.pantalla, 'ya-jugado');
  assert.equal(sigue.mensaje, null);
  assert.equal(sigue.retos.mensaje.jugado, false);
  assert.deepEqual(sigue.retos.mensaje.enCurso, { ...enCurso, pista: null });
  const termino = ir(p, { tipo: 'OTRA_PESTANA', reto: 'mensaje' });
  assert.equal(termino.pantalla, 'ya-jugado');
  assert.equal(termino.retos.mensaje.jugado, true);
  const enPortada = ir(portada(), { tipo: 'OTRA_PESTANA', reto: 'mensaje', enCurso });
  assert.equal(enPortada.pantalla, 'portada');
  assert.deepEqual(enPortada.retos.mensaje.enCurso, { ...enCurso, pista: null });
  const finPortada = ir(portada(), { tipo: 'OTRA_PESTANA', reto: 'mensaje' });
  assert.equal(finPortada.pantalla, 'portada');
  assert.equal(finPortada.retos.mensaje.jugado, true);
  assert.equal(ir(finPortada, { tipo: 'OTRA_PESTANA', reto: 'mensaje' }), finPortada);
  assert.equal(ir(instrucciones(), { tipo: 'OTRA_PESTANA', reto: 'mensaje' }).pantalla, 'ya-jugado');
  assert.equal(ir(instrucciones(), { tipo: 'OTRA_PESTANA', reto: 'mensaje', enCurso }).pantalla, 'instrucciones');
  const c = cargando();
  const sobreCargando = ir(c, { tipo: 'OTRA_PESTANA', reto: 'mensaje' });
  assert.equal(sobreCargando.pantalla, 'cargando');
  assert.equal(listo(sobreCargando).pantalla, 'ya-jugado', 'si la otra pestaña terminó, al cargar el mapa no se empieza');
  const enCursoEnOtra = listo(ir(c, { tipo: 'OTRA_PESTANA', reto: 'mensaje', enCurso }));
  assert.equal(enCursoEnOtra.mensaje.indice, 1, 'se reanuda la de la otra pestaña');

  assert.deepEqual(estadoEnListaMensaje(null, null), { situacion: 'pendiente' });
  const terminada = { estado: 'terminada', respuestas: [{ tipo: 'sello' }, { tipo: 'sello' }, { tipo: 'sello' }, { tipo: 'sello' }, { tipo: 'sello' }], puntos: [1000, 0, 0, 500, 1000] };
  const curso = { estado: 'en_curso', respuestas: [{ tipo: 'sello' }, { tipo: 'sello' }, null, null, null], puntos: [0, 0, null, null, null] };
  assert.deepEqual(estadoEnListaMensaje(terminada, null), { situacion: 'jugado', total: 2500 });
  assert.deepEqual(estadoEnListaMensaje(null, terminada), { situacion: 'jugado', total: 2500 });
  assert.deepEqual(estadoEnListaMensaje(null, curso), { situacion: 'curso', k: 2 });
  assert.deepEqual(estadoEnListaMensaje(curso, terminada), { situacion: 'curso', k: 2 }, 'la del día manda');
  assert.deepEqual(estadoEnListaMensaje(undefined, { estado: 'rota' }), { situacion: 'pendiente' });
});

test('525 transicionMensaje y reanudarMensaje sobre el subobjeto', () => {
  const nueva = partidaMensajeNueva();
  nueva.texto = { fuente: 'aaaaaaaaaa', texto: 'x' };
  const act = transicionMensaje(nueva, { tipo: 'MENSAJE_PINTADO', indice: 0 }, ctx);
  assert.equal(act.activo, true);
  assert.equal(transicionMensaje(nueva, { tipo: 'MENSAJE_PINTADO', indice: 1 }, ctx), nueva);
  assert.equal(transicionMensaje(nueva, { tipo: 'MENSAJE_PUNTO', lat: 1, lon: 1 }, ctx), nueva);
  const sel = transicionMensaje(act, { tipo: 'MENSAJE_PUNTO', lat: 40.4168, lon: -3.7038 }, ctx);
  assert.deepEqual(sel.seleccion, { tipo: 'punto', lat: 40.42, lon: -3.7 });
  assert.equal(transicionMensaje(sel, { tipo: 'MENSAJE_PUNTO', lat: 40.4168, lon: -3.7038 }, ctx), sel);
  assert.deepEqual(transicionMensaje(sel, { tipo: 'MENSAJE_SELLO' }, ctx).seleccion, { tipo: 'sello' });
  assert.equal(transicionMensaje(transicionMensaje(sel, { tipo: 'MENSAJE_SELLO' }, ctx), { tipo: 'MENSAJE_SELLO' }, ctx).seleccion, null);
  assert.equal(transicionMensaje(act, { tipo: 'MENSAJE_CONFIRMAR', paises: PAISES }, ctx), act);
  assert.equal(transicionMensaje(sel, { tipo: 'MENSAJE_CONFIRMAR', paises: {} }, ctx), sel);
  assert.equal(transicionMensaje(act, { tipo: 'OTRO' }, ctx), act);
  // Ficha que no se descifra -> null.
  const rota = { ...ctx, fichas: [CASO.fichas[1], ...CASO.fichas.slice(1)] };
  assert.equal(transicionMensaje(sel, { tipo: 'MENSAJE_CONFIRMAR', paises: PAISES }, rota), null);
  assert.equal(transicionMensaje(sel, { tipo: 'MENSAJE_CONFIRMAR', paises: PAISES }, { ...ctx, paises: undefined }) === null, false);
  // País que no está en el mapa: puntuarMensaje lanza -> null.
  assert.equal(transicionMensaje(sel, { tipo: 'MENSAJE_CONFIRMAR', paises: new Map() }, ctx), null);
  // SIGUIENTE solo con indice < 4.
  const rev = transicionMensaje(sel, { tipo: 'MENSAJE_CONFIRMAR', paises: PAISES }, ctx);
  assert.equal(transicionMensaje(rev, { tipo: 'SIGUIENTE' }, ctx).indice, 1);
  assert.equal(transicionMensaje({ ...rev, indice: 4 }, { tipo: 'SIGUIENTE' }, ctx).indice, 4);
  assert.equal(transicionMensaje(sel, { tipo: 'SIGUIENTE' }, ctx), sel);

  const r2 = reanudarMensaje({ respuestas: [{ tipo: 'sello' }, { tipo: 'punto', lat: 1, lon: 2 }, null, null, null], puntos: [1000, 0, null, null, null] });
  assert.equal(r2.indice, 2);
  assert.equal(r2.fase, 'responder');
  assert.equal(r2.activo, false);
  assert.equal(r2.motivo, null);
  const aus = { respuestas: [{ tipo: 'sello' }, { tipo: 'ausente' }, null, null, null], puntos: [0, 0, null, null, null] };
  const rev1 = reanudarMensaje(aus, { revelar: 1 });
  assert.equal(rev1.indice, 1);
  assert.equal(rev1.fase, 'revelacion');
  assert.equal(rev1.motivo, 'oculta');
  assert.equal(reanudarMensaje(aus, { revelar: 0 }).indice, 2);
  assert.equal(reanudarMensaje({ respuestas: [{ tipo: 'sello' }, { tipo: 'sello' }, null, null, null], puntos: [0, 0, null, null, null] }, { revelar: 1 }).fase, 'responder');
  assert.equal(reanudarMensaje({ respuestas: Array(5).fill({ tipo: 'sello' }), puntos: Array(5).fill(0) }), null);
  assert.equal(reanudarMensaje(null), null);
  assert.equal(reanudarMensaje({ respuestas: [null, { tipo: 'sello' }, null, null, null], puntos: [null, 0, null, null, null] }), null, 'fuera de prefijo');
  assert.equal(reanudarMensaje({ respuestas: [{ tipo: 'ausente' }, null, null, null, null], puntos: [500, null, null, null, null] }), null);
  assert.equal(reanudarMensaje({ respuestas: [{ tipo: 'sello' }, null, null, null, null], puntos: [500, null, null, null, null] }), null);
  assert.equal(reanudarMensaje({ respuestas: [{ tipo: 'punto', lat: 1.234, lon: 2 }, null, null, null, null], puntos: [10, null, null, null, null] }), null);
  assert.equal(reanudarMensaje({ respuestas: [{ tipo: 'punto', lat: 1, lon: 180 }, null, null, null, null], puntos: [10, null, null, null, null] }), null);
  assert.notEqual(enCursoMensajeValido({ respuestas: [null, null, null, null, null], puntos: [null, null, null, null, null] }), null, 'recién empezada');
});

test('cargadores: cargarDiaMensajes y cargarMapa', async () => {
  const respuesta = (status, cuerpo) => ({ status, ok: status >= 200 && status < 300, json: async () => cuerpo });
  const dia = { version: 2, n: 2, clave: CLAVE, textos: CASO.textos, fichas: CASO.fichas, traducciones: CASO.textos };
  const pedidas = [];
  const pedir = (cuerpo, status = 200) => async (url, opciones) => {
    pedidas.push([url, opciones]);
    return respuesta(status, cuerpo);
  };
  assert.deepEqual(await cargarDiaMensajes(2, { pedir: pedir(dia) }), dia);
  assert.equal(pedidas[0][0], 'data/mensajes/2.json');
  await cargarDiaMensajes(2, { pedir: pedir(dia), raiz: 'https://x.test/', carpeta: 'capturas/mensajes/ejemplo/' });
  assert.equal(pedidas[1][0], 'https://x.test/capturas/mensajes/ejemplo/data/mensajes/2.json');
  assert.equal(await cargarDiaMensajes(2, { pedir: pedir(null, 404) }), null);
  await assert.rejects(cargarDiaMensajes(2, { pedir: pedir(null, 500) }));
  await assert.rejects(cargarDiaMensajes(2, { pedir: pedir({ ...dia, n: 3 }) }));
  await assert.rejects(cargarDiaMensajes(2, { pedir: pedir({ ...dia, textos: dia.textos.slice(1) }) }));
  await assert.rejects(cargarDiaMensajes(2, { pedir: async () => { throw new TypeError('red'); } }));
  await assert.rejects(cargarDiaMensajes(0, { pedir: pedir(dia) }));
  const mapa = { version: 1, fuente: 'prueba', escala: 100, paises: { AA: [[[0, 0, 1000, 0, 0, 1000]]] } };
  const m = await cargarMapa({ pedir: pedir(mapa) });
  assert.ok(m instanceof Map);
  assert.deepEqual(m.get('AA')[0][0], [[0, 0], [10, 0], [10, 10]]);
  assert.equal(pedidas.at(-1)[0], 'data/mapa.json');
  await assert.rejects(cargarMapa({ pedir: pedir(null, 404) }));
  await assert.rejects(cargarMapa({ pedir: pedir({ ...mapa, version: 2 }) }));
});

test('5.ª respuesta ausente al reanudar: reanudarMensaje la devuelve en su revelación con 0 puntos', () => {
  const respuestas = [{ tipo: 'sello' }, { tipo: 'sello' }, { tipo: 'sello' }, { tipo: 'sello' }, { tipo: 'ausente' }];
  const puntos = [0, 0, 0, 0, 0];
  const m = reanudarMensaje({ respuestas, puntos }, { revelar: 4 });
  assert.equal(m.indice, 4);
  assert.equal(m.fase, 'revelacion');
  assert.equal(m.motivo, 'oculta');
  assert.equal(m.puntos[4], 0);
  assert.equal(reanudarMensaje({ respuestas: respuestas.map((r, i) => (i === 4 ? { tipo: 'sello' } : r)), puntos }, { revelar: 4 }), null);
  assert.equal(reanudarMensaje({ respuestas, puntos }), null);
});

test('717. VER_INSTRUCCIONES desde resultado y ya-jugado del mensaje; en la partida no hacen nada', () => {
  const resultado = siguiente(partidaCompleta());
  assert.equal(resultado.pantalla, 'resultado');
  const ins = ir(resultado, { tipo: 'VER_INSTRUCCIONES' });
  assert.equal(ins.pantalla, 'instrucciones');
  assert.equal(ins.reto, 'mensaje');
  assert.equal(ins.mensaje, null);
  assert.equal(ins.caja, null);
  assert.equal(ins.retos, resultado.retos);
  assert.equal(ins.archivo, resultado.archivo);
  assert.equal(ins.idioma, resultado.idioma);
  assert.equal(ir(ins, { tipo: 'EMPEZAR' }).pantalla, 'ya-jugado');
  const yj = ir(portada({ mensaje: { caso: CASO, jugado: true } }), { tipo: 'ABRIR_RETO', reto: 'mensaje' });
  assert.equal(yj.pantalla, 'ya-jugado');
  const ins2 = ir(yj, { tipo: 'VER_INSTRUCCIONES' });
  assert.equal(ins2.pantalla, 'instrucciones');
  assert.equal(ins2.reto, 'mensaje');
  assert.equal(ins2.mensaje, null);
  assert.equal(ins2.retos, yj.retos);
  const enPartida = presentado();
  const enRevelacion = confirmar(punto(presentado(), 5, 5));
  for (const e of [enPartida, enRevelacion]) {
    assert.equal(ir(e, { tipo: 'CAMBIAR_IDIOMA', idioma: 'en' }), e);
    assert.equal(ir(e, { tipo: 'ELEGIR_CASO', reto: 'mensaje', n: 1 }), e);
    assert.equal(ir(e, { tipo: 'VER_INSTRUCCIONES' }), e);
  }
  assert.equal(ir(enPartida, { tipo: 'VOLVER_PORTADA' }).retos.mensaje.enCurso !== null, true);
});
