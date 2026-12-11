// La caja fuerte en juego.js y almacen.js (criterios 441 a 445 de 15.12).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  RETOS,
  retoValido,
  votoDeTecla,
  teclaDeVoto,
  mensajesDelReto,
  estadoInicial,
  transicion,
  estadoEnListaCaja
} from '../js/juego.js';
import { ofuscarCodigo, partidaCajaNueva, pistas } from '../js/caja.js';
import {
  CLAVE,
  CLAVE_ARCHIVO,
  CLAVE_CAJA,
  CLAVE_CAJA_ARCHIVO,
  VERSION_CAJA,
  cajaInicial,
  cajaArchivoInicial,
  leerCajaConRespaldo,
  actualizarCaja,
  leerCajaArchivoConRespaldo,
  actualizarCajaArchivo,
  registrarInicioCaja,
  tomarCaja,
  registrarIntentoCaja,
  registrarNotasCaja,
  cerrarCajaPasada,
  partidaCajaDeCaso,
  conAjustesCaja
} from '../js/almacen.js';

// Códigos de prueba (3.4b): 4 cifras para Fácil y Normal, 5 para Extremo, sin relación entre ellos.
const CODIGO4 = '9081';
const CODIGO = '52907';
const CLAVE_K = 'q7Zr0xKc';
const N = 41;
const BLOQUE4 = ofuscarCodigo(CODIGO4, CLAVE_K, N, () => 0.37);
const BLOQUE = ofuscarCodigo(CODIGO, CLAVE_K, N, () => 0.37);
const CASO_CAJA = { n: N, fecha: '2026-12-11', tema: { en: 'Dogs', es: 'Perros' }, clave: CLAVE_K, bloque4: BLOQUE4, bloque5: BLOQUE };

function ir(estado, ...eventos) {
  return eventos.reduce((e, ev) => transicion(e, typeof ev === 'string' ? { tipo: ev } : ev), estado);
}

function cargado({ caja = CASO_CAJA, imagenes = null, afirmaciones = null, reto, jugado = false, enCurso = null } = {}) {
  return {
    tipo: 'CARGADO',
    reto,
    retos: {
      imagenes: { caso: imagenes, jugado: false },
      afirmaciones: { caso: afirmaciones, jugado: false },
      caja: { caso: caja, jugado, enCurso }
    }
  };
}

function enCaja(modoCaja = 'normal', carga = {}) {
  return ir(estadoInicial({ modoCaja }), cargado(carga), { tipo: 'ABRIR_RETO', reto: 'caja' }, { tipo: 'EMPEZAR', fecha: CASO_CAJA.fecha });
}

function teclear(e, cifras) {
  for (const c of cifras) e = ir(e, { tipo: 'CAJA_CIFRA', cifra: c });
  return e;
}

// Estado sin la clave ni el bloque ofuscado (que son públicos): lo que no debe contener el código.
function sinOfuscado(e) {
  const copia = { ...e, clave: null, bloque: null, retos: { ...e.retos, caja: { ...e.retos.caja, caso: null } } };
  return JSON.stringify(copia);
}

test('441. retoValido, teclas y mensajes con la caja', () => {
  assert.deepEqual([...RETOS], ['imagenes', 'afirmaciones', 'caja']);
  assert.equal(retoValido('caja'), true);
  assert.equal(retoValido('mensaje'), false);
  assert.equal(votoDeTecla('caja', '1'), null);
  assert.equal(votoDeTecla('caja', 'r', 'es'), null);
  assert.equal(teclaDeVoto('caja', 'autentica'), null);
  assert.equal(mensajesDelReto('caja', { mensajes: [], mensajes_afirmaciones: [] }), null);
  const e = estadoInicial({ modoCaja: 'extremo' });
  assert.equal(e.modoCaja, 'extremo');
  assert.equal(estadoInicial({ modoCaja: 'perro' }).modoCaja, 'normal');
  assert.equal(estadoInicial({}).bloque, null);
  assert.equal(estadoInicial({}).caja, null);
});

test('442. CARGADO: solo caja → portada con reto caja; ninguno → sin-casos', () => {
  const solo = ir(estadoInicial({ reto: 'imagenes' }), cargado());
  assert.equal(solo.pantalla, 'portada');
  assert.equal(solo.reto, 'caja');
  assert.equal(solo.bloque, null); // [3.4b] el bloque lo pone EMPEZAR o la reanudación
  assert.equal(enCaja('extremo').bloque, BLOQUE);
  assert.equal(enCaja('normal').bloque, BLOQUE4);
  assert.equal(enCaja('facil').bloque, BLOQUE4);
  assert.equal(ir(enCaja('normal'), 'VOLVER_PORTADA').bloque, null);
  assert.equal(solo.pruebas, null);
  const nada = ir(estadoInicial({}), cargado({ caja: null }));
  assert.equal(nada.pantalla, 'sin-casos');
  // copiarCaso de otro reto deja bloque a null
  const conImagenes = ir(estadoInicial({ reto: 'imagenes' }), cargado({ imagenes: { n: 41, fecha: '2026-12-11', tema: null, pruebas: [], clave: 'x', fichas: null } }));
  assert.equal(conImagenes.reto, 'imagenes');
  assert.equal(conImagenes.bloque, null);
});

test('442. ABRIR_RETO caja: instrucciones, ya-jugado o caja reanudada; mensaje no hace nada', () => {
  const portada = ir(estadoInicial({}), cargado());
  assert.equal(ir(portada, { tipo: 'ABRIR_RETO', reto: 'caja' }).pantalla, 'instrucciones');
  assert.equal(ir(portada, { tipo: 'ABRIR_RETO', reto: 'mensaje' }), portada);
  const jugada = ir(estadoInicial({}), cargado({ jugado: true }), { tipo: 'ABRIR_RETO', reto: 'caja' });
  assert.equal(jugada.pantalla, 'ya-jugado');
  const enCurso = { modo: 'extremo', intentos: ['12345'], pistas: [[1, 1, 3]], notas: '0120000000' };
  const reanudada = ir(estadoInicial({}), cargado({ enCurso }), { tipo: 'ABRIR_RETO', reto: 'caja' });
  assert.equal(reanudada.pantalla, 'caja');
  assert.equal(reanudada.fecha, '2026-12-11');
  assert.deepEqual(reanudada.caja.intentos, ['12345']);
  assert.equal(reanudada.caja.notas, '0120000000');
  assert.equal(reanudada.caja.modo, 'extremo');
  assert.equal(reanudada.caja.entrada, '');
  assert.equal(reanudada.caja.notasActivas, false);
  assert.equal(reanudada.caja.animacion, null);
  assert.equal(reanudada.bloque, BLOQUE);
});

test('442. ELEGIR_MODO y EMPEZAR en la caja', () => {
  let e = ir(estadoInicial({}), cargado(), { tipo: 'ABRIR_RETO', reto: 'caja' });
  e = ir(e, { tipo: 'ELEGIR_MODO', modo: 'facil' });
  assert.equal(e.modoCaja, 'facil');
  assert.equal(e.modo, 'normal'); // el de Images no cambia
  assert.equal(ir(e, { tipo: 'ELEGIR_MODO', modo: 'perro' }), e);
  e = ir(e, { tipo: 'EMPEZAR', fecha: '2026-12-11' });
  assert.equal(e.pantalla, 'caja');
  assert.equal(e.fecha, '2026-12-11');
  assert.deepEqual(e.caja, partidaCajaNueva('facil'));
  // Images no acepta modos de caja
  const img = { n: 41, fecha: '2026-12-11', tema: null, pruebas: [], clave: 'x', fichas: null };
  const ins = ir(estadoInicial({}), cargado({ imagenes: img }), { tipo: 'ABRIR_RETO', reto: 'imagenes' });
  assert.equal(ir(ins, { tipo: 'ELEGIR_MODO', modo: 'facil' }), ins);
});

test('437/442. eventos CAJA_* sobre el estado', () => {
  let e = enCaja();
  e = teclear(e, '12345');
  assert.equal(e.caja.entrada, '1234');
  assert.equal(ir(e, 'CAJA_PROBAR').caja.intentos.length, 1);
  e = ir(e, 'CAJA_BORRAR');
  assert.equal(e.caja.entrada, '123');
  assert.equal(ir(e, 'CAJA_PROBAR'), e); // incompleta
  e = ir(e, 'CAJA_NOTAS', { tipo: 'CAJA_CIFRA', cifra: '7' });
  assert.equal(e.caja.notas, '0000000100');
  assert.equal(e.caja.entrada, '123');
  // los eventos de la caja no hacen nada fuera de su pantalla
  const portada = ir(estadoInicial({}), cargado());
  for (const ev of ['CAJA_PROBAR', 'CAJA_BORRAR', 'CAJA_NOTAS', 'FIN_ANIMACION']) assert.equal(ir(portada, ev), portada);
  assert.equal(ir(portada, { tipo: 'CAJA_CIFRA', cifra: '1' }), portada);
});

test('438. sin fuga en el estado: 7 fallos en Normal y bloqueo con 4 cifras', () => {
  let e = enCaja('normal');
  const fallos = ['0123', '1234', '2345', '3456', '4567', '5678', '6789'];
  for (const intento of fallos) {
    e = ir(teclear(e, intento), 'CAJA_PROBAR');
    assert.equal(e.caja.animacion, 'fallo');
    assert.equal(e.caja.codigo, null);
    for (const fuga of [CODIGO4, CODIGO]) assert.ok(!sinOfuscado(e).includes(fuga), `fuga tras ${intento}`);
    e = ir(e, 'FIN_ANIMACION');
    assert.equal(e.caja.animacion, null);
    for (const fuga of [CODIGO4, CODIGO]) assert.ok(!sinOfuscado(e).includes(fuga));
  }
  // Durante la animación, las teclas no hacen nada
  const animando = ir(teclear(e, '135'), { tipo: 'CAJA_CIFRA', cifra: '7' }, 'CAJA_PROBAR');
  assert.equal(animando.caja.final, 'bloqueada');
  assert.equal(animando.caja.codigo, '9081');
  assert.equal(ir(animando, { tipo: 'CAJA_CIFRA', cifra: '1' }), animando);
  assert.equal(ir(animando, 'SIGUIENTE'), animando); // aún anima
  const fin = ir(animando, 'FIN_ANIMACION', 'SIGUIENTE');
  assert.equal(fin.pantalla, 'resultado');
  assert.equal(fin.retos.caja.jugado, true);
  assert.equal(fin.retos.caja.enCurso, null);
  assert.equal(fin.caja.codigo, '9081');
});

test('438. Extremo: al abrir, código de 5 cifras', () => {
  let e = enCaja('extremo');
  e = ir(teclear(e, CODIGO), 'CAJA_PROBAR');
  assert.equal(e.caja.final, 'abierta');
  assert.equal(e.caja.codigo, CODIGO);
  assert.equal(ir(e, 'SIGUIENTE'), e);
  assert.equal(ir(e, 'FIN_ANIMACION', 'SIGUIENTE').pantalla, 'resultado');
});

test('442. bloque que no se descifra → error de calendario', () => {
  let e = ir(estadoInicial({}), cargado({ caja: { ...CASO_CAJA, bloque4: 'A'.repeat(86) + '==' } }), { tipo: 'ABRIR_RETO', reto: 'caja' }, { tipo: 'EMPEZAR', fecha: '2026-12-11' });
  e = ir(teclear(e, '1234'), 'CAJA_PROBAR');
  assert.equal(e.pantalla, 'error');
  assert.equal(e.error, 'calendario');
  assert.equal(e.caja, null);
});

test('442. VOLVER_PORTADA desde la caja conserva la partida en curso', () => {
  let e = enCaja();
  e = ir(teclear(e, '1352'), 'CAJA_PROBAR', 'FIN_ANIMACION', 'CAJA_NOTAS', { tipo: 'CAJA_CIFRA', cifra: '3' });
  e = teclear(ir(e, 'CAJA_NOTAS'), '56');
  const p = ir(e, 'VOLVER_PORTADA');
  assert.equal(p.pantalla, 'portada');
  assert.equal(p.caja, null);
  assert.deepEqual(p.retos.caja.enCurso, { modo: 'normal', intentos: ['1352'], pistas: [e.caja.pistas[0]], notas: '0001000000' });
  assert.equal(p.retos.caja.jugado, false);
  const r = ir(p, { tipo: 'ABRIR_RETO', reto: 'caja' });
  assert.equal(r.pantalla, 'caja');
  assert.deepEqual(r.caja.intentos, ['1352']);
  assert.equal(r.caja.entrada, '');
  assert.equal(r.caja.notas, '0001000000');
});

test('442. en la caja, MEDIANOCHE, CAMBIAR_IDIOMA, ELEGIR_CASO y eventos ajenos no cambian nada', () => {
  const e = teclear(enCaja(), '12');
  for (const ev of [
    'MEDIANOCHE',
    { tipo: 'CAMBIAR_IDIOMA', idioma: 'es' },
    { tipo: 'ELEGIR_CASO', n: 3 },
    { tipo: 'VOTO', voto: 'autentica' },
    'PINTADA',
    'AGOTADO',
    { tipo: 'VOLVIO', ocultoMs: 10000, indice: 0 },
    { tipo: 'ABRIR_RETO', reto: 'imagenes' },
    { tipo: 'EMPEZAR', fecha: '2026-12-11' }
  ]) {
    assert.equal(ir(e, ev), e, JSON.stringify(ev));
  }
});

test('442. OTRA_PESTANA con la caja', () => {
  const e = teclear(enCaja(), '12');
  // otra pestaña la terminó
  const t = ir(e, { tipo: 'OTRA_PESTANA', reto: 'caja' });
  assert.equal(t.pantalla, 'ya-jugado');
  assert.equal(t.caja, null);
  assert.equal(t.retos.caja.jugado, true);
  // otra pestaña la tomó: ya-jugado con aviso, y se puede recuperar desde la portada
  const enCurso = { modo: 'normal', intentos: ['5678'], pistas: [[0, 1, 3]], notas: '0000000000' };
  const tomada = ir(e, { tipo: 'OTRA_PESTANA', reto: 'caja', enCurso });
  assert.equal(tomada.pantalla, 'ya-jugado');
  assert.equal(tomada.retos.caja.jugado, false);
  assert.deepEqual(tomada.retos.caja.enCurso, enCurso);
  const recuperada = ir(tomada, 'VOLVER_PORTADA', { tipo: 'ABRIR_RETO', reto: 'caja' });
  assert.equal(recuperada.pantalla, 'caja');
  assert.deepEqual(recuperada.caja.intentos, ['5678']);
  // en la portada solo cambia el estado del reto
  const portada = ir(estadoInicial({}), cargado());
  const p2 = ir(portada, { tipo: 'OTRA_PESTANA', reto: 'caja', enCurso });
  assert.equal(p2.pantalla, 'portada');
  assert.deepEqual(p2.retos.caja.enCurso, enCurso);
  // en instrucciones con partida en curso en otra pestaña, EMPEZAR la reanuda
  const ins = ir(portada, { tipo: 'ABRIR_RETO', reto: 'caja' }, { tipo: 'OTRA_PESTANA', reto: 'caja', enCurso });
  assert.equal(ins.pantalla, 'instrucciones');
  assert.deepEqual(ir(ins, { tipo: 'EMPEZAR', fecha: '2026-12-11' }).caja.intentos, ['5678']);
});

test('estadoEnListaCaja: prioridad del día y del archivo', () => {
  const terminada = { n: 3, modo: 'normal', estado: 'terminada', intentos: ['1', '2', '3', '4'], pistas: [], final: 'abierta' };
  assert.deepEqual(estadoEnListaCaja(terminada, null), { situacion: 'jugado', final: 'abierta', usados: 4, max: 8 });
  const bloqueada = { ...terminada, modo: 'extremo', final: 'bloqueada', intentos: ['1', '2'] };
  assert.deepEqual(estadoEnListaCaja(null, bloqueada), { situacion: 'jugado', final: 'bloqueada', usados: 2, max: 6 });
  assert.deepEqual(estadoEnListaCaja(null, { ...terminada, estado: 'en_curso', final: null }), { situacion: 'curso' });
  assert.deepEqual(estadoEnListaCaja(null, null), { situacion: 'pendiente' });
  assert.deepEqual(estadoEnListaCaja({ basura: 1 }, 'x'), { situacion: 'pendiente' });
});

// ---- almacen.js ----
function almacenMemoria(inicial = {}) {
  const m = new Map(Object.entries(inicial));
  const claves = new Set();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => {
      claves.add(k);
      m.set(k, String(v));
    },
    removeItem: (k) => void m.delete(k),
    _m: m,
    _escritas: claves
  };
}

const SES = 'sesionA';
const FECHA = '2026-12-11';

function conPartida(datos = cajaInicial(), modo = 'normal', fecha = FECHA) {
  return registrarInicioCaja(datos, { fecha, n: N, modo, sesion: SES });
}

test('444. registrarInicioCaja y registrarIntentoCaja (día, con racha)', () => {
  let d = conPartida();
  const p = d.partidas[FECHA];
  assert.deepEqual(p, { n: N, modo: 'normal', estado: 'en_curso', intentos: [], pistas: [], notas: '0000000000', final: null, codigo: null, sesion: SES });
  assert.equal(conPartida(d, 'facil'), d); // ya existe
  d = registrarIntentoCaja(d, FECHA, { intento: '1122', pistas: [0, 1, 3] }, SES);
  assert.deepEqual(d.partidas[FECHA].intentos, ['1122']);
  assert.deepEqual(d.partidas[FECHA].pistas, [[0, 1, 3]]);
  assert.equal(d.partidas[FECHA].codigo, null);
  // otra sesión: sin cambios
  assert.equal(registrarIntentoCaja(d, FECHA, { intento: '3456', pistas: [0, 0, 4] }, 'otra'), d);
  // forma no válida: sin cambios
  assert.equal(registrarIntentoCaja(d, FECHA, { intento: '345', pistas: [0, 0, 4] }, SES), d);
  assert.equal(registrarIntentoCaja(d, FECHA, { intento: '3456', pistas: [0, 0, 3] }, SES), d);
  // el día anterior ya terminado, para la racha
  d = { ...d, partidas: { ...d.partidas, '2026-12-10': { ...d.partidas[FECHA], estado: 'terminada', final: 'bloqueada', codigo: '1111', intentos: [], pistas: [] } } };
  d = registrarIntentoCaja(d, FECHA, { intento: '9081', pistas: [4, 0, 0], final: 'abierta', codigo: '9081' }, SES);
  const fin = d.partidas[FECHA];
  assert.equal(fin.estado, 'terminada');
  assert.equal(fin.final, 'abierta');
  assert.equal(fin.codigo, '9081');
  assert.equal(d.racha, 2);
  assert.equal(d.mejorRacha, 2);
  // terminada: ya no se toca
  assert.equal(registrarIntentoCaja(d, FECHA, { intento: '1111', pistas: [0, 0, 4] }, SES), d);
  assert.equal(registrarNotasCaja(d, FECHA, '1000000000', SES), d);
});

test('444. archivo: termina sin racha', () => {
  let d = conPartida(cajaArchivoInicial(), 'extremo', '2026-11-02');
  d = registrarIntentoCaja(d, '2026-11-02', { intento: '12345', pistas: [5, 0, 0], final: 'abierta', codigo: '12345' }, SES);
  assert.equal(d.partidas['2026-11-02'].estado, 'terminada');
  assert.equal(Object.hasOwn(d, 'racha'), false);
  assert.equal(Object.hasOwn(d, 'mejorRacha'), false);
  assert.equal(Object.hasOwn(d, 'ajustes'), false);
});

test('444. notas, tomarCaja y cerrarCajaPasada', () => {
  let d = conPartida();
  assert.equal(registrarNotasCaja(d, FECHA, '0123000000', SES), d);
  assert.equal(registrarNotasCaja(d, FECHA, '0120000000', 'otra'), d);
  d = registrarNotasCaja(d, FECHA, '0120000000', SES);
  assert.equal(d.partidas[FECHA].notas, '0120000000');
  const tomada = tomarCaja(d, FECHA, 'sesionB');
  assert.equal(tomada.partidas[FECHA].sesion, 'sesionB');
  assert.equal(registrarNotasCaja(tomada, FECHA, '0000000000', SES), tomada);
  // cerrarCajaPasada: solo las en_curso de fechas anteriores
  let v = conPartida(cajaInicial(), 'normal', '2026-12-09');
  v = registrarIntentoCaja(v, '2026-12-09', { intento: '1234', pistas: [0, 0, 4] }, SES);
  v = conPartida(v, 'normal', FECHA);
  const cerrada = cerrarCajaPasada(v, FECHA);
  assert.equal(cerrada.partidas['2026-12-09'].estado, 'terminada');
  assert.equal(cerrada.partidas['2026-12-09'].final, 'bloqueada');
  assert.equal(cerrada.partidas['2026-12-09'].codigo, null);
  assert.deepEqual(cerrada.partidas['2026-12-09'].intentos, ['1234']);
  assert.equal(cerrada.partidas[FECHA].estado, 'en_curso');
  assert.equal(cerrada.mejorRacha, 1);
  assert.equal(cerrarCajaPasada(cerrada, FECHA), cerrada);
  // partidaCajaDeCaso
  assert.equal(partidaCajaDeCaso(cerrada, cajaArchivoInicial(), FECHA).origen, 'dia');
  assert.equal(partidaCajaDeCaso(cajaInicial(), conPartida(cajaArchivoInicial()), FECHA).origen, 'archivo');
  assert.equal(partidaCajaDeCaso(cajaInicial(), cajaArchivoInicial(), FECHA), null);
});

test('445. lectura: otra versión o mal formado → iniciales; partidas malas se descartan una a una', () => {
  const buena = conPartida().partidas[FECHA];
  const crudo = {
    version: VERSION_CAJA,
    ajustes: { modo: 'extremo' },
    partidas: {
      [FECHA]: buena,
      '2026-12-10': { ...buena, codigo: '1234' }, // en curso con código: no
      '2026-12-09': { ...buena, notas: '9' },
      'ayer': buena
    },
    racha: 2,
    mejorRacha: 4
  };
  const a = almacenMemoria({ [CLAVE_CAJA]: JSON.stringify(crudo) });
  const { datos, disponible } = leerCajaConRespaldo(a, almacenMemoria());
  assert.equal(disponible, true);
  assert.deepEqual(Object.keys(datos.partidas), [FECHA]);
  assert.equal(datos.ajustes.modo, 'extremo');
  assert.equal(datos.racha, 2);
  assert.equal(datos.mejorRacha, 4);
  for (const malo of ['{', JSON.stringify({ ...crudo, version: 2 }), JSON.stringify([1]), 'null']) {
    const b = almacenMemoria({ [CLAVE_CAJA]: malo });
    assert.deepEqual(leerCajaConRespaldo(b, almacenMemoria()).datos, cajaInicial());
    const c = almacenMemoria({ [CLAVE_CAJA_ARCHIVO]: malo });
    assert.deepEqual(leerCajaArchivoConRespaldo(c, almacenMemoria()).datos, cajaArchivoInicial());
  }
  // almacén que falla: respaldo de sessionStorage
  const roto = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); }, removeItem() {} };
  const sesion = almacenMemoria({ [CLAVE_CAJA]: JSON.stringify(crudo) });
  const r = leerCajaConRespaldo(roto, sesion);
  assert.equal(r.disponible, false);
  assert.equal(r.respaldo, true);
  assert.deepEqual(Object.keys(r.datos.partidas), [FECHA]);
  const r2 = actualizarCaja((d) => conPartida(d, 'normal', '2026-12-12'), r.datos, roto, sesion);
  assert.equal(r2.guardado, false);
  assert.ok(JSON.parse(sesion.getItem(CLAVE_CAJA)).partidas['2026-12-12']);
});

test('445. ninguna función de la caja escribe identifaiit.v3 ni identifaiit.archivo.v1', () => {
  const local = almacenMemoria();
  const sesion = almacenMemoria();
  let mem = actualizarCaja((d) => conPartida(d), null, local, sesion).datos;
  mem = actualizarCaja((d) => conAjustesCaja(d, { modo: 'facil' }), mem, local, sesion).datos;
  mem = actualizarCaja((d) => registrarNotasCaja(d, FECHA, '1000000000', SES), mem, local, sesion).datos;
  mem = actualizarCaja((d) => tomarCaja(d, FECHA, 'B'), mem, local, sesion).datos;
  mem = actualizarCaja((d) => registrarIntentoCaja(d, FECHA, { intento: '9081', pistas: [4, 0, 0], final: 'abierta', codigo: '9081' }, 'B'), mem, local, sesion).datos;
  actualizarCaja((d) => cerrarCajaPasada(d, '2027-01-01'), mem, local, sesion);
  actualizarCajaArchivo((d) => conPartida(d, 'normal', '2026-11-02'), null, local, sesion);
  leerCajaConRespaldo(local, sesion);
  leerCajaArchivoConRespaldo(local, sesion);
  for (const a of [local, sesion]) {
    assert.equal(a._escritas.has(CLAVE), false);
    assert.equal(a._escritas.has(CLAVE_ARCHIVO), false);
  }
  assert.ok(local._escritas.has(CLAVE_CAJA));
  assert.ok(local._escritas.has(CLAVE_CAJA_ARCHIVO));
  const guardado = JSON.parse(local.getItem(CLAVE_CAJA));
  assert.equal(guardado.ajustes.modo, 'facil');
  assert.equal(guardado.partidas[FECHA].estado, 'terminada');
});

test('461 (almacén). el código solo llega al almacén al terminar', () => {
  const local = almacenMemoria();
  const sesion = almacenMemoria();
  let e = enCaja('normal');
  let mem = actualizarCaja((d) => conPartida(d), null, local, sesion).datos;
  for (const intento of ['1234', '5678', '9083']) {
    e = ir(teclear(e, intento), 'CAJA_PROBAR');
    const [ex, de, au] = e.caja.pistas.at(-1);
    mem = actualizarCaja((d) => registrarIntentoCaja(d, FECHA, { intento, pistas: [ex, de, au], final: e.caja.final, codigo: e.caja.codigo }, SES), mem, local, sesion).datos;
    assert.ok(!local.getItem(CLAVE_CAJA).includes('9081'));
    e = ir(e, 'FIN_ANIMACION');
  }
  e = ir(teclear(e, '9081'), 'CAJA_PROBAR');
  assert.deepEqual(pistas('9081', '9081'), { exactas: 4, desplazadas: 0, ausentes: 0 });
  actualizarCaja((d) => registrarIntentoCaja(d, FECHA, { intento: '9081', pistas: e.caja.pistas.at(-1), final: e.caja.final, codigo: e.caja.codigo }, SES), mem, local, sesion);
  assert.ok(local.getItem(CLAVE_CAJA).includes('"codigo":"9081"'));
  assert.ok(!local.getItem(CLAVE_CAJA).includes(CODIGO));
});

test('465. listaDeCasos lleva la caja del mes cargado (sin descifrar nada)', async () => {
  const { listaDeCasos } = await import('../js/diario.js');
  const calendario = { lanzamiento: '2026-11-01', dias: [{ n: 1, tema: { en: 'A', es: 'A' } }, { n: 2, tema: { en: 'B', es: 'B' } }] };
  const caja = { version: 2, mes: '2026-11', dias: [{ n: 1, clave: CLAVE_K, bloque4: BLOQUE4, bloque5: BLOQUE }] };
  const filas = listaDeCasos({ calendario, afirmaciones: null, caja, nHoy: 3 });
  assert.deepEqual(filas.map((f) => f.caja), [false, false, true]);
  const otroMes = listaDeCasos({ calendario, caja: { ...caja, mes: '2026-12' }, nHoy: 2 });
  assert.deepEqual(otroMes.map((f) => f.caja), [null, null]);
  assert.deepEqual(listaDeCasos({ calendario, nHoy: 1 }).map((f) => f.caja), [null]);
  assert.ok(!JSON.stringify(filas).includes(BLOQUE));
  assert.ok(!JSON.stringify(filas).includes(BLOQUE4));
});

test('465. caso anterior de la caja: va al archivo y no toca la racha del día', () => {
  let dia = cajaInicial();
  let archivo = cajaArchivoInicial();
  archivo = registrarInicioCaja(archivo, { fecha: '2026-11-02', n: 2, modo: 'facil', sesion: SES });
  archivo = registrarIntentoCaja(archivo, '2026-11-02', { intento: '1234', pistas: [4, 0, 0], final: 'abierta', codigo: '1234' }, SES);
  const pc = partidaCajaDeCaso(dia, archivo, '2026-11-02');
  assert.equal(pc.origen, 'archivo');
  assert.equal(pc.partida.estado, 'terminada');
  assert.deepEqual(estadoEnListaCaja(null, pc.partida), { situacion: 'jugado', final: 'abierta', usados: 1, max: 12 });
  assert.deepEqual(dia, cajaInicial());
});
