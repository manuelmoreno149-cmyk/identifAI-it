// Almacenes de Mensaje interceptado (spec 18.7, criterio 533).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CLAVE_MENSAJE,
  CLAVE_MENSAJE_ARCHIVO,
  CLAVES_PRUEBA_MENSAJE,
  VERSION_MENSAJE,
  mensajeInicial,
  mensajeArchivoInicial,
  leerMensajeConRespaldo,
  actualizarMensaje,
  leerMensajeArchivoConRespaldo,
  actualizarMensajeArchivo,
  registrarInicioMensaje,
  tomarMensaje,
  registrarVistaMensaje,
  registrarSalidaMensaje,
  limpiarSalidaMensaje,
  registrarRespuestaMensaje,
  resolverAusenciaMensaje,
  cerrarMensajePasado,
  partidaMensajeDeCaso,
  resumenPartidaMensaje,
  crearAlmacenMemoria,
  CLAVE,
  CLAVE_CAJA
} from '../js/almacen.js';

const S = 'sesion01';
const F = '2026-12-22';
const punto = { tipo: 'punto', lat: 40.42, lon: -3.7 };
const respuesta = (datos, fecha, indice, r = { tipo: 'sello' }, puntos = 0, sesion = S) => registrarRespuestaMensaje(datos, fecha, { indice, respuesta: r, puntos }, sesion);
const empezada = (fecha = F, n = 2) => registrarInicioMensaje(mensajeInicial(), { fecha, n, sesion: S });
const completa = (fecha = F, n = 2, datos = mensajeInicial()) => {
  let d = registrarInicioMensaje(datos, { fecha, n, sesion: S });
  for (let i = 0; i < 5; i++) d = respuesta(d, fecha, i, i % 2 ? { tipo: 'sello' } : punto, i % 2 ? 1000 : 500);
  return d;
};
const EJEMPLO = {
  n: 3,
  estado: 'en_curso',
  respuestas: [punto, { tipo: 'sello' }, { tipo: 'ausente' }, null, null],
  puntos: [932, 1000, 0, null, null],
  vista: 3,
  salida: 1768400000000,
  sesion: 'q2w8e4r1'
};
const almacenCon = (partida, fecha = '2026-12-23', extra = {}) => {
  const a = crearAlmacenMemoria();
  a.setItem(CLAVE_MENSAJE, JSON.stringify({ version: 1, partidas: { [fecha]: partida }, racha: 0, mejorRacha: 0, ...extra }));
  return a;
};

test('533 claves y estados iniciales', () => {
  assert.equal(CLAVE_MENSAJE, 'identifaiit.mensaje.v1');
  assert.equal(CLAVE_MENSAJE_ARCHIVO, 'identifaiit.mensaje.archivo.v1');
  assert.deepEqual({ ...CLAVES_PRUEBA_MENSAJE }, { dia: 'identifaiit.prueba.mensaje.v1', archivo: 'identifaiit.prueba.mensaje.archivo.v1' });
  assert.equal(VERSION_MENSAJE, 1);
  assert.deepEqual(mensajeInicial(), { version: 1, partidas: {}, racha: 0, mejorRacha: 0 });
  assert.deepEqual(mensajeArchivoInicial(), { version: 1, partidas: {} });
});

test('533 forma de la partida: acepta el ejemplo y rechaza lo mal formado', () => {
  const lee = (p) => leerMensajeConRespaldo(almacenCon(p), crearAlmacenMemoria()).datos.partidas['2026-12-23'];
  assert.deepEqual(lee(EJEMPLO), EJEMPLO);
  const malas = {
    'respuestas fuera de prefijo': { ...EJEMPLO, respuestas: [null, { tipo: 'sello' }, null, null, null], puntos: [null, 0, null, null, null], vista: 0 },
    'ausente con puntos': { ...EJEMPLO, puntos: [932, 1000, 5, null, null] },
    'sello con 500': { ...EJEMPLO, puntos: [932, 500, 0, null, null] },
    'lat con 3 decimales': { ...EJEMPLO, respuestas: [{ tipo: 'punto', lat: 40.123, lon: 1 }, { tipo: 'sello' }, { tipo: 'ausente' }, null, null] },
    'lon 180': { ...EJEMPLO, respuestas: [{ tipo: 'punto', lat: 1, lon: 180 }, { tipo: 'sello' }, { tipo: 'ausente' }, null, null] },
    'lat 91': { ...EJEMPLO, respuestas: [{ tipo: 'punto', lat: 91, lon: 1 }, { tipo: 'sello' }, { tipo: 'ausente' }, null, null] },
    'vista incoherente': { ...EJEMPLO, vista: 2 },
    'vista 5': { ...EJEMPLO, vista: 5 },
    'terminada con 4': { ...EJEMPLO, estado: 'terminada', respuestas: [punto, { tipo: 'sello' }, { tipo: 'ausente' }, { tipo: 'sello' }, null], puntos: [932, 1000, 0, 0, null], vista: -1 },
    'clave extra en la respuesta': { ...EJEMPLO, respuestas: [{ ...punto, extra: 1 }, { tipo: 'sello' }, { tipo: 'ausente' }, null, null] },
    'puntos de más': { ...EJEMPLO, puntos: [1001, 1000, 0, null, null] },
    'salida negativa': { ...EJEMPLO, salida: -1 },
    'sin sesion': { ...EJEMPLO, sesion: undefined },
    'n 0': { ...EJEMPLO, n: 0 },
    'tipo raro': { ...EJEMPLO, respuestas: [{ tipo: 'real' }, null, null, null, null], puntos: [0, null, null, null, null], vista: 1 }
  };
  for (const [nombre, p] of Object.entries(malas)) assert.equal(lee(p), undefined, nombre);
  const a = almacenCon(EJEMPLO);
  a.setItem(CLAVE_MENSAJE, JSON.stringify({ version: 1, partidas: { '2026-12-23': EJEMPLO, '2026-12-24': malas['sello con 500'] }, racha: 2, mejorRacha: 5 }));
  const l = leerMensajeConRespaldo(a, crearAlmacenMemoria()).datos;
  assert.deepEqual(Object.keys(l.partidas), ['2026-12-23'], 'una partida mala se descarta sola');
  assert.equal(l.racha, 2);
  assert.equal(l.mejorRacha, 5);
  const sinSalida = lee({ ...EJEMPLO, salida: null });
  assert.equal(sinSalida.salida, null);
});

test('533 inicio, vista, salida y respuestas', () => {
  const d = empezada();
  assert.deepEqual(d.partidas[F], { n: 2, estado: 'en_curso', respuestas: [null, null, null, null, null], puntos: [null, null, null, null, null], vista: -1, salida: null, sesion: S });
  assert.equal(registrarInicioMensaje(d, { fecha: F, n: 2, sesion: 'otra' }), d, 'ya existe');
  assert.equal(registrarInicioMensaje(d, { fecha: 'x', n: 2, sesion: S }), d);
  assert.equal(registrarInicioMensaje(d, { fecha: '2026-12-23', n: 0, sesion: S }), d);
  const v = registrarVistaMensaje(d, F, 0, S);
  assert.equal(v.partidas[F].vista, 0);
  assert.equal(registrarVistaMensaje(v, F, 0, S), v);
  assert.equal(registrarVistaMensaje(d, F, 1, S), d, 'solo el primero sin respuesta');
  assert.equal(registrarVistaMensaje(d, F, 0, 'otra'), d, 'solo la pestaña de la partida');
  assert.equal(registrarSalidaMensaje(d, F, 5000, S), d, 'sin vista no hay salida');
  const s = registrarSalidaMensaje(v, F, 1768400000000, S);
  assert.equal(s.partidas[F].salida, 1768400000000);
  assert.equal(registrarSalidaMensaje(v, F, -1, S), v);
  assert.equal(registrarSalidaMensaje(v, F, 1.5, S), v);
  assert.equal(limpiarSalidaMensaje(s, F, S).partidas[F].salida, null);
  assert.equal(limpiarSalidaMensaje(v, F, S), v);
  const r = respuesta(s, F, 0, punto, 932);
  assert.deepEqual(r.partidas[F].respuestas[0], punto);
  assert.equal(r.partidas[F].puntos[0], 932);
  assert.equal(r.partidas[F].vista, -1);
  assert.equal(r.partidas[F].salida, null);
  assert.equal(r.partidas[F].estado, 'en_curso');
  assert.equal(respuesta(r, F, 0), r, 'ya respondido');
  assert.equal(respuesta(r, F, 2), r, 'fuera de orden');
  assert.equal(respuesta(r, F, 1, { tipo: 'sello' }, 500), r, 'puntos no válidos');
  assert.equal(respuesta(r, F, 1, { tipo: 'sello' }, 0, 'otra'), r, 'otra sesión');
  assert.equal(respuesta(r, F, 1, { tipo: 'ausente' }, 7), r);
  const t = tomarMensaje(r, F, 'nueva');
  assert.equal(t.partidas[F].sesion, 'nueva');
  assert.equal(tomarMensaje(t, F, 'nueva'), t);
  assert.equal(respuesta(t, F, 1, { tipo: 'sello' }, 0, S), t, 'la sesión vieja ya no escribe');
  assert.deepEqual(resumenPartidaMensaje(r.partidas[F]), { respuestas: [punto, null, null, null, null], puntos: [932, null, null, null, null], pista: null });
  assert.equal(resumenPartidaMensaje(completa().partidas[F]), null);
  assert.equal(resumenPartidaMensaje(undefined), null);
});

test('533 la 5.ª respuesta termina la partida y calcula la racha solo en el almacén del día', () => {
  const dia = completa('2026-12-22', 2, completa('2026-12-21', 1));
  assert.equal(dia.partidas['2026-12-22'].estado, 'terminada');
  assert.equal(dia.partidas['2026-12-22'].vista, -1);
  assert.equal(dia.racha, 2);
  assert.equal(dia.mejorRacha, 2);
  assert.equal(completa('2026-12-21', 1).racha, 1);
  const archivo = completa(F, 2, mensajeArchivoInicial());
  assert.equal(archivo.partidas[F].estado, 'terminada');
  assert.equal(Object.hasOwn(archivo, 'racha'), false);
  assert.equal(Object.hasOwn(archivo, 'mejorRacha'), false);
  const saltado = completa('2026-12-25', 5, completa('2026-12-22'));
  assert.equal(saltado.racha, 1);
  assert.equal(saltado.mejorRacha, 1);
  assert.equal(respuesta(dia, '2026-12-22', 0), dia, 'una terminada no se toca');
});

test('533 resolverAusenciaMensaje', () => {
  const presentada = (salida) => ({ ...registrarSalidaMensaje(registrarVistaMensaje(empezada(), F, 0, S), F, salida, S) });
  const base = presentada(1_000_000);
  const sigue = resolverAusenciaMensaje(base, F, 1_000_000 + 2999);
  assert.equal(sigue.revelar, null);
  assert.equal(sigue.datos.partidas[F].salida, null);
  assert.equal(sigue.datos.partidas[F].vista, 0);
  assert.equal(sigue.datos.partidas[F].respuestas[0], null);
  const justo = resolverAusenciaMensaje(base, F, 1_000_000 + 3000);
  assert.equal(justo.revelar, null);
  const cero = resolverAusenciaMensaje(base, F, 1_000_000 + 3001);
  assert.equal(cero.revelar, 0);
  assert.deepEqual(cero.datos.partidas[F].respuestas[0], { tipo: 'ausente' });
  assert.equal(cero.datos.partidas[F].puntos[0], 0);
  assert.equal(cero.datos.partidas[F].vista, -1);
  assert.equal(cero.datos.partidas[F].salida, null);
  const sinSalida = resolverAusenciaMensaje(registrarVistaMensaje(empezada(), F, 0, S), F, 5);
  assert.equal(sinSalida.revelar, 0, 'sin salida guardada cuenta como ausencia');
  const sinVista = empezada();
  assert.deepEqual(resolverAusenciaMensaje(sinVista, F, 1e12), { datos: sinVista, revelar: null });
  assert.deepEqual(resolverAusenciaMensaje(mensajeInicial(), F, 1e12), { datos: mensajeInicial(), revelar: null });
  // En el 5.º, la ausencia termina la partida con racha.
  let d = empezada();
  for (let i = 0; i < 4; i++) d = respuesta(d, F, i);
  d = registrarVistaMensaje(d, F, 4, S);
  const quinto = resolverAusenciaMensaje(d, F, 1e12);
  assert.equal(quinto.revelar, 4);
  assert.equal(quinto.datos.partidas[F].estado, 'terminada');
  assert.equal(quinto.datos.racha, 1);
  // Terminada: nada.
  const t = completa();
  assert.equal(resolverAusenciaMensaje(t, F, 1e12).revelar, null);
});

test('533 cerrarMensajePasado', () => {
  let d = registrarInicioMensaje(completa('2026-12-21', 1), { fecha: F, n: 2, sesion: S });
  d = respuesta(d, F, 0, punto, 700);
  d = registrarInicioMensaje(d, { fecha: '2026-12-23', n: 3, sesion: S });
  const c = cerrarMensajePasado(d, '2026-12-23');
  const ayer = c.partidas[F];
  assert.equal(ayer.estado, 'terminada');
  assert.deepEqual(ayer.respuestas.slice(1), Array(4).fill({ tipo: 'ausente' }));
  assert.deepEqual(ayer.puntos, [700, 0, 0, 0, 0]);
  assert.equal(ayer.vista, -1);
  assert.equal(c.partidas['2026-12-23'].estado, 'en_curso', 'la de hoy no se cierra');
  assert.equal(c.mejorRacha, 2, 'cuenta para la racha');
  assert.equal(cerrarMensajePasado(c, '2026-12-23'), c);
  assert.equal(cerrarMensajePasado(mensajeInicial(), F).partidas && true, true);
  // El de archivo no se cierra.
  const archivo = registrarInicioMensaje(mensajeArchivoInicial(), { fecha: F, n: 2, sesion: S });
  assert.equal(cerrarMensajePasado(archivo, '2026-12-30'), archivo);
  // Tras cerrar, lo guardado es válido al releer.
  const a = crearAlmacenMemoria();
  actualizarMensaje(() => c, null, a, crearAlmacenMemoria());
  assert.equal(leerMensajeConRespaldo(a, crearAlmacenMemoria()).datos.partidas[F].estado, 'terminada');
});

test('533 partidaMensajeDeCaso', () => {
  const dia = completa();
  const arch = completa('2026-12-21', 1, mensajeArchivoInicial());
  assert.equal(partidaMensajeDeCaso(dia, arch, F).origen, 'dia');
  assert.equal(partidaMensajeDeCaso(dia, arch, '2026-12-21').origen, 'archivo');
  assert.equal(partidaMensajeDeCaso(dia, arch, '2026-12-30'), null);
  assert.equal(partidaMensajeDeCaso(null, null, F), null);
});

test('533 las claves de prueba no tocan las reales y nunca se escribe v3 ni la caja', () => {
  const local = crearAlmacenMemoria();
  const sesion = crearAlmacenMemoria();
  const claves = (a) => {
    const todas = [];
    for (const k of [CLAVE, CLAVE_CAJA, CLAVE_MENSAJE, CLAVE_MENSAJE_ARCHIVO, CLAVES_PRUEBA_MENSAJE.dia, CLAVES_PRUEBA_MENSAJE.archivo, 'identifaiit.prueba']) if (a.getItem(k) !== null) todas.push(k);
    return todas;
  };
  const r1 = actualizarMensaje((d) => registrarInicioMensaje(d, { fecha: F, n: 2, sesion: S }), null, local, sesion, CLAVES_PRUEBA_MENSAJE.dia);
  assert.equal(r1.guardado, true);
  assert.deepEqual(claves(local), [CLAVES_PRUEBA_MENSAJE.dia]);
  assert.equal(leerMensajeConRespaldo(local, sesion).datos.partidas[F], undefined, 'las reales no ven la de prueba');
  assert.ok(leerMensajeConRespaldo(local, sesion, CLAVES_PRUEBA_MENSAJE.dia).datos.partidas[F]);
  actualizarMensajeArchivo((d) => registrarInicioMensaje(d, { fecha: F, n: 2, sesion: S }), null, local, sesion, CLAVES_PRUEBA_MENSAJE.archivo);
  assert.deepEqual(claves(local).sort(), [CLAVES_PRUEBA_MENSAJE.dia, CLAVES_PRUEBA_MENSAJE.archivo].sort());
  assert.equal(leerMensajeArchivoConRespaldo(local, sesion).datos.partidas[F], undefined);
  assert.ok(leerMensajeArchivoConRespaldo(local, sesion, CLAVES_PRUEBA_MENSAJE.archivo).datos.partidas[F]);
  // Las reales, a su clave.
  const real = crearAlmacenMemoria();
  actualizarMensaje((d) => registrarInicioMensaje(d, { fecha: F, n: 2, sesion: S }), null, real, sesion);
  actualizarMensajeArchivo((d) => registrarInicioMensaje(d, { fecha: F, n: 2, sesion: S }), null, real, sesion);
  assert.deepEqual(claves(real).sort(), [CLAVE_MENSAJE, CLAVE_MENSAJE_ARCHIVO].sort());
  const archivoGuardado = JSON.parse(real.getItem(CLAVE_MENSAJE_ARCHIVO));
  assert.equal(Object.hasOwn(archivoGuardado, 'racha'), false);
});

test('533 sin localStorage: respaldo en sessionStorage y en memoria; nada lanza', () => {
  const roto = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); }, removeItem: () => { throw new Error('no'); } };
  const sesion = crearAlmacenMemoria();
  const a = actualizarMensaje((d) => registrarInicioMensaje(d, { fecha: F, n: 2, sesion: S }), null, roto, sesion);
  assert.equal(a.guardado, false);
  assert.ok(a.datos.partidas[F]);
  const l = leerMensajeConRespaldo(roto, sesion);
  assert.equal(l.disponible, false);
  assert.equal(l.respaldo, true);
  assert.ok(l.datos.partidas[F]);
  const b = actualizarMensaje((d) => respuesta(d, F, 0), a.datos, roto, roto);
  assert.equal(b.datos.partidas[F].respuestas[0].tipo, 'sello');
  const vacio = leerMensajeConRespaldo(roto, roto);
  assert.deepEqual(vacio.datos, mensajeInicial());
  // Datos corruptos: se ignoran.
  const sucio = crearAlmacenMemoria();
  sucio.setItem(CLAVE_MENSAJE, '{no es json');
  assert.deepEqual(leerMensajeConRespaldo(sucio, crearAlmacenMemoria()).datos, mensajeInicial());
  sucio.setItem(CLAVE_MENSAJE, JSON.stringify({ version: 2, partidas: {} }));
  assert.deepEqual(leerMensajeConRespaldo(sucio, crearAlmacenMemoria()).datos, mensajeInicial());
  // Una función de cambio que lanza no rompe.
  assert.doesNotThrow(() => actualizarMensaje(() => { throw new Error('x'); }, null, crearAlmacenMemoria(), crearAlmacenMemoria()));
});
