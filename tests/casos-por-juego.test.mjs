// Casos anteriores por juego: estado, almacén y compartir (criterios 483 a 486 de 16.11).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estadoInicial, transicion } from '../js/juego.js';
import {
  cajaInicial,
  cajaArchivoInicial,
  leerCajaConRespaldo,
  CLAVE_CAJA,
  VERSION_CAJA,
  crearAlmacenMemoria,
  registrarInicioCaja,
  registrarIntentoCaja
} from '../js/almacen.js';
import { datosTarjeta, textoCompartirCaja, urlDeCaso, rellenar } from '../js/compartir.js';
import { TEXTOS } from '../js/textos.js';
import { LOCALES, formatearFecha, listaDeCajas } from '../js/diario.js';
import { pistas } from '../js/caja.js';

const CASO_IMG = { n: 40, tema: { en: 'x', es: 'y' }, pruebas: [], clave: 'k', fichas: null };
const CASO_CAJA = { n: 2, fecha: '2026-12-13', tema: null, clave: 'k', bloque4: 'A'.repeat(86) + '==', bloque5: 'A'.repeat(86) + '==' };

function cargar(retos, extra = {}) {
  const norm = Object.fromEntries(Object.entries(retos).map(([r, caso]) => [r, { caso, jugado: false }]));
  return transicion(estadoInicial({ idioma: 'es' }), { tipo: 'CARGADO', retos: norm, reto: 'imagenes', archivo: true, ...extra });
}

test('483. CARGADO {abrir} entra directo en el reto; sin caso, portada', () => {
  assert.equal(cargar({ caja: CASO_CAJA }, { abrir: 'caja', reto: 'caja' }).pantalla, 'instrucciones');
  assert.equal(cargar({ caja: CASO_CAJA }, { abrir: 'caja', reto: 'caja' }).reto, 'caja');
  assert.equal(cargar({ imagenes: CASO_IMG }, { abrir: 'imagenes' }).pantalla, 'instrucciones');
  assert.equal(cargar({ imagenes: CASO_IMG }, { abrir: 'caja', archivo: false }).pantalla, 'portada');
  assert.equal(cargar({ imagenes: CASO_IMG }, { archivo: false }).pantalla, 'portada');
});

test('483. ELEGIR_CASO por reto desde instrucciones, resultado y ya-jugado', () => {
  const base = cargar({ imagenes: CASO_IMG }, { abrir: 'imagenes' });
  for (const pantalla of ['instrucciones', 'resultado', 'ya-jugado']) {
    const r = transicion({ ...base, pantalla }, { tipo: 'ELEGIR_CASO', reto: 'caja', n: 2 });
    assert.equal(r.pantalla, 'iniciando');
    assert.equal(r.reto, 'caja');
  }
  for (const pantalla of ['caso', 'caja']) {
    const e = { ...base, pantalla };
    assert.equal(transicion(e, { tipo: 'ELEGIR_CASO', reto: 'caja', n: 2 }), e);
  }
  const e = { ...base, pantalla: 'instrucciones' };
  assert.equal(transicion(e, { tipo: 'ELEGIR_CASO', reto: 'otro', n: 2 }), e);
});

test('484. VOLVER_PORTADA en archivo recarga hoy; sin archivo, portada', () => {
  const arch = cargar({ imagenes: CASO_IMG }, { abrir: 'imagenes' });
  for (const pantalla of ['instrucciones', 'resultado', 'ya-jugado']) {
    const r = transicion({ ...arch, pantalla }, { tipo: 'VOLVER_PORTADA' });
    assert.equal(r.pantalla, 'iniciando', pantalla);
    assert.equal(r.archivo, false);
    assert.equal(r.caja, null);
    assert.equal(r.bloque, null);
  }
  const hoy = cargar({ imagenes: CASO_IMG }, { abrir: 'imagenes', archivo: false });
  assert.equal(transicion(hoy, { tipo: 'VOLVER_PORTADA' }).pantalla, 'portada');
});

test('485. almacén de la caja: se descartan las partidas anteriores al 2026-12-12; la racha cuenta desde ahí', () => {
  const ses = 's';
  const p = (fecha, n) => {
    let d = registrarInicioCaja(cajaInicial(), { fecha, n, modo: 'normal', sesion: ses });
    return d.partidas[fecha];
  };
  const crudo = { ...cajaInicial(), partidas: { '2026-12-11': p('2026-12-11', 1), '2026-12-12': p('2026-12-12', 1) } };
  const local = crearAlmacenMemoria();
  local.setItem(CLAVE_CAJA, JSON.stringify(crudo));
  const datos = leerCajaConRespaldo(local, crearAlmacenMemoria()).datos;
  assert.deepEqual(Object.keys(datos.partidas), ['2026-12-12']);
  assert.equal(datos.version, VERSION_CAJA);
  let d = cajaInicial();
  for (const [i, fecha] of ['2026-12-12', '2026-12-13'].entries()) {
    d = registrarInicioCaja(d, { fecha, n: i + 1, modo: 'normal', sesion: ses });
    d = registrarIntentoCaja(d, fecha, { intento: '9081', pistas: [4, 0, 0], final: 'abierta', codigo: '9081' }, ses);
  }
  assert.equal(d.racha, 2);
  assert.deepEqual(cajaArchivoInicial().partidas, {});
});

test('486. urlDeCaso con reto, tarjeta y texto de la caja con número de caja', () => {
  assert.equal(urlDeCaso('https://identifaiit.com/es/', 3, 'caja'), 'https://identifaiit.com/es/?reto=caja&caso=3');
  assert.equal(urlDeCaso('https://identifaiit.com/es/', 3, 'mensaje'), 'https://identifaiit.com/es/?reto=mensaje&caso=3');
  assert.equal(urlDeCaso('https://identifaiit.com/es/', 3, 'otro'), 'https://identifaiit.com/es/');
  const pi = pistas('9081', '1234');
  const caja = { final: 'abierta', usados: 1, max: 8, pistas: [[pi.exactas, pi.desplazadas, pi.ausentes]] };
  for (const [idioma, pestana, caso] of [
    ['es', 'LA CAJA FUERTE · MODO NORMAL', 'CAJA N.º 3 · 14 DIC 2026'],
    ['en', 'THE SAFE · NORMAL MODE', 'SAFE No. 3 · DEC 14, 2026']
  ]) {
    const t = datosTarjeta({
      reto: 'caja', n: 3, fechaTexto: formatearFecha('2026-12-14', idioma), nombreModo: TEXTOS[idioma].caja.modo_normal,
      caja, frases: TEXTOS[idioma].caja.frases, racha: 1, archivo: false, locale: LOCALES[idioma], textos: TEXTOS[idioma].tarjeta
    });
    assert.equal(t.pestana, pestana);
    assert.equal(t.caso, caso);
  }
  const campos = { caso: 3, modo: 'Normal', estado: 'X', usados: 1, max: 8, filas: [], racha: 1, url: 'u' };
  assert.ok(textoCompartirCaja({ plantilla: TEXTOS.es.compartir.plantilla_caja, ...campos }).startsWith('identifAI-it Caja n.º 3\n'));
  assert.ok(textoCompartirCaja({ plantilla: TEXTOS.en.compartir.plantilla_caja, ...campos }).startsWith('identifAI-it Safe No. 3\n'));
});

test('3.5b. ELEGIR_CASO desde la portada: entra por el reto de la tarjeta', () => {
  const portada = cargar({ imagenes: CASO_IMG, caja: CASO_CAJA }, { archivo: false });
  assert.equal(portada.pantalla, 'portada');
  for (const reto of ['imagenes', 'afirmaciones', 'caja', 'mensaje']) {
    const r = transicion(portada, { tipo: 'ELEGIR_CASO', reto, n: 1 });
    assert.equal(r.pantalla, 'iniciando');
    assert.equal(r.reto, reto);
  }
  assert.equal(transicion(portada, { tipo: 'ELEGIR_CASO', reto: 'otro', n: 1 }), portada);
});

test('3.5b. etiqueta accesible del botón de cada tarjeta lleva el nombre del juego', () => {
  for (const idioma of ['en', 'es']) {
    const T = TEXTOS[idioma].portada;
    for (const reto of ['imagenes', 'afirmaciones', 'caja']) {
      const etiqueta = rellenar(T.casos_tarjeta_aria, { reto: T[`reto_${reto}`] });
      assert.ok(etiqueta.includes(T[`reto_${reto}`]) && !etiqueta.includes('{'), etiqueta);
    }
  }
  assert.equal(rellenar(TEXTOS.es.portada.casos_tarjeta_aria, { reto: TEXTOS.es.portada.reto_afirmaciones }), `Casos anteriores de ${TEXTOS.es.portada.reto_afirmaciones}`);
});

test('3.5b. la lista de la caja el 13-12 trae la de hoy y solo la Caja n.º 1', () => {
  const filas = listaDeCajas({ caja: null, nHoy: 2 });
  assert.deepEqual(filas.map((f) => [f.n, f.fecha, f.hoy]), [[2, '2026-12-13', true], [1, '2026-12-12', false]]);
  assert.deepEqual(listaDeCajas({ caja: null, nHoy: null }), []); // antes del 12-12, sin lista
});
