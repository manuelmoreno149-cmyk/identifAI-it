// Almacenamiento local con clave versionada. Ninguna función lanza.
import { sumarDias, idiomaValido, LANZAMIENTOS } from './diario.js';
import { CAJA_MODOS, MODO_CAJA_POR_DEFECTO, cifrasDistintas, modoCajaValido } from './caja.js';
import { normalizarEst } from './estadisticas.js';
import { respuestaMensajeValida, respondidosMensaje, pistaGuardadaValida } from './mensaje.js';

export const CLAVE = 'identifaiit.v3';
export const VERSION = 3;
export const RETOS = ['imagenes', 'afirmaciones'];
const CLAVE_PRUEBA = 'identifaiit.prueba';

// Preferencia de idioma [D-154]: clave aparte, fuera de identifaiit.v3 (el idioma no entra en el progreso).
export const CLAVE_IDIOMA = 'identifaiit.idioma';

// 'en' o 'es' guardado, o null si falta, no es válido o el almacén falla. Nunca lanza.
export function leerIdioma(almacen = almacenGlobal()) {
  try {
    const valor = almacen.getItem(CLAVE_IDIOMA);
    return idiomaValido(valor) ? valor : null;
  } catch {
    return null;
  }
}

// true si lo guardó; false si el idioma no es válido o el almacén falla. Nunca lanza.
export function guardarIdioma(almacen, idioma) {
  if (!idiomaValido(idioma)) return false;
  try {
    almacen.setItem(CLAVE_IDIOMA, idioma);
    return true;
  } catch {
    return false;
  }
}

function almacenGlobal() {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

function respaldoGlobal() {
  try {
    return globalThis.sessionStorage;
  } catch {
    return undefined;
  }
}

// Almacén en memoria con la interfaz mínima de Storage (previsualización local).
export function crearAlmacenMemoria() {
  const mapa = new Map();
  return {
    getItem: (clave) => (mapa.has(clave) ? mapa.get(clave) : null),
    setItem: (clave, valor) => {
      mapa.set(clave, String(valor));
    },
    removeItem: (clave) => {
      mapa.delete(clave);
    }
  };
}

function retoInicial() {
  return { partidas: {}, racha: 0, mejorRacha: 0 };
}

export function datosIniciales() {
  return {
    version: VERSION,
    ajustes: { modo: 'normal', reto: 'imagenes' },
    retos: { imagenes: retoInicial(), afirmaciones: retoInicial() }
  };
}

function esObjeto(x) {
  return x !== null && typeof x === 'object' && !Array.isArray(x);
}

function esReto(reto) {
  return RETOS.includes(reto);
}

function normalizarReto(crudo) {
  if (!esObjeto(crudo)) return retoInicial();
  return {
    partidas: esObjeto(crudo.partidas) ? crudo.partidas : {},
    racha: Number.isInteger(crudo.racha) ? crudo.racha : 0,
    mejorRacha: Number.isInteger(crudo.mejorRacha) ? crudo.mejorRacha : 0
  };
}

function normalizar(crudo) {
  if (!esObjeto(crudo) || crudo.version !== VERSION || !esObjeto(crudo.retos)) return datosIniciales();
  const base = datosIniciales();
  return {
    version: VERSION,
    ajustes: { ...base.ajustes, ...(esObjeto(crudo.ajustes) ? crudo.ajustes : {}) },
    retos: {
      imagenes: normalizarReto(crudo.retos.imagenes),
      afirmaciones: normalizarReto(crudo.retos.afirmaciones)
    }
  };
}

export function leer(almacen = almacenGlobal()) {
  let disponible = false;
  try {
    almacen.setItem(CLAVE_PRUEBA, '1');
    almacen.removeItem(CLAVE_PRUEBA);
    disponible = true;
  } catch {
    return { datos: datosIniciales(), disponible: false };
  }
  try {
    const texto = almacen.getItem(CLAVE);
    if (texto === null || texto === undefined) return { datos: datosIniciales(), disponible };
    return { datos: normalizar(JSON.parse(texto)), disponible };
  } catch {
    return { datos: datosIniciales(), disponible };
  }
}

export function guardar(datos, almacen = almacenGlobal()) {
  try {
    almacen.setItem(CLAVE, JSON.stringify(datos));
    return true;
  } catch {
    return false;
  }
}

// Lee la clave sin sondear. Devuelve los datos o null si no hay nada válido.
function leerClave(almacen) {
  try {
    const texto = almacen.getItem(CLAVE);
    if (texto === null || texto === undefined) return null;
    const crudo = JSON.parse(texto);
    if (!esObjeto(crudo) || crudo.version !== VERSION || !esObjeto(crudo.retos)) return null;
    return normalizar(crudo);
  } catch {
    return null;
  }
}

// Como leer, pero si localStorage no funciona recupera la copia de sessionStorage.
// disponible: localStorage funciona. respaldo: los datos vienen de sessionStorage.
export function leerConRespaldo(local = almacenGlobal(), sesion = respaldoGlobal()) {
  const l = leer(local);
  if (l.disponible) return { datos: l.datos, disponible: true, respaldo: false };
  const copia = leerClave(sesion);
  if (copia) return { datos: copia, disponible: false, respaldo: true };
  return { datos: l.datos, disponible: false, respaldo: false };
}

// Guarda en localStorage y deja siempre una copia en sessionStorage.
export function guardarConRespaldo(datos, local = almacenGlobal(), sesion = respaldoGlobal()) {
  const guardado = guardar(datos, local);
  const respaldo = guardar(datos, sesion);
  return { guardado, respaldo };
}

// Relee lo último guardado, aplica solo el cambio y lo guarda. Si localStorage no
// funciona, parte de los datos en memoria. Nunca lanza.
export function actualizar(cambio, enMemoria, local = almacenGlobal(), sesion = respaldoGlobal()) {
  const lectura = leer(local);
  const base = lectura.disponible ? lectura.datos : (enMemoria ?? lectura.datos);
  const nuevos = cambio(base);
  if (lectura.disponible && nuevos === base) return { datos: base, guardado: true };
  const { guardado } = guardarConRespaldo(nuevos, local, sesion);
  return { datos: nuevos, guardado };
}

export function partidaDe(datos, reto, fechaISO) {
  if (!esReto(reto)) return null;
  return datos.retos?.[reto]?.partidas?.[fechaISO] ?? null;
}

export function conAjustes(datos, cambios) {
  return { ...datos, ajustes: { ...datos.ajustes, ...cambios } };
}

// Devuelve datos con el reto sustituido por `cambios` mezclados sobre el existente.
function conReto(datos, reto, cambios) {
  return { ...datos, retos: { ...datos.retos, [reto]: { ...datos.retos[reto], ...cambios } } };
}

function conPartida(datos, reto, fecha, partida, extra = {}) {
  const r = datos.retos[reto];
  return conReto(datos, reto, { ...extra, partidas: { ...r.partidas, [fecha]: partida } });
}

export function registrarInicio(datos, reto, { fecha, n, modo, sesion }) {
  if (!esReto(reto) || partidaDe(datos, reto, fecha)) return datos;
  return conPartida(datos, reto, fecha, {
    n,
    modo: modo ?? null,
    estado: 'en_curso',
    resultados: '-----',
    aciertos: 0,
    sesion
  });
}

function contar(resultados) {
  return [...resultados].filter((c) => c === 'A').length;
}

// Una partida terminada nunca se modifica. Si se indica `sesion`, solo la pestaña
// que la empezó puede tocar una partida en curso.
function editable(partida, sesion) {
  if (!partida || partida.estado === 'terminada') return false;
  return sesion === undefined || partida.sesion === sesion;
}

export function registrarPrueba(datos, reto, fecha, indice, codigo, sesion) {
  const partida = partidaDe(datos, reto, fecha);
  if (!editable(partida, sesion)) return datos;
  const resultados = partida.resultados.slice(0, indice) + codigo + partida.resultados.slice(indice + 1);
  return conPartida(datos, reto, fecha, { ...partida, resultados, aciertos: contar(resultados) });
}

export function calcularRacha(partidas, hoyISO) {
  const terminada = (f) => partidas[f]?.estado === 'terminada';
  let dia = terminada(hoyISO) ? hoyISO : sumarDias(hoyISO, -1);
  let racha = 0;
  while (terminada(dia)) {
    racha++;
    dia = sumarDias(dia, -1);
  }
  return racha;
}

// `hoyISO` es la fecha de la partida (la de su inicio), no la del momento de acabar.
export function registrarFin(datos, reto, fecha, hoyISO, sesion) {
  const partida = partidaDe(datos, reto, fecha);
  if (!editable(partida, sesion)) return datos;
  const terminadaP = { ...partida, estado: 'terminada', aciertos: contar(partida.resultados) };
  const partidas = { ...datos.retos[reto].partidas, [fecha]: terminadaP };
  const racha = calcularRacha(partidas, hoyISO);
  return conReto(datos, reto, {
    partidas,
    racha,
    mejorRacha: Math.max(datos.retos[reto].mejorRacha, racha)
  });
}

// ---- Estado de envío de estadísticas dentro de la partida (campo opcional `est`, DP-216, 21.13.6) ----
// Sin clave propia ni versión nueva: ausente = sin envío. Solo se escribe en una partida terminada y nunca se vuelve de enviado.
function estDe(p, reto) {
  const est = normalizarEst(p?.est, reto);
  return est ? { est } : {};
}

// `est` de la partida de ese reto y fecha en `datos` (el almacén del día de ese reto), o null.
export function estadisticasDePartida(datos, reto, fecha) {
  const p = esReto(reto) ? datos?.retos?.[reto]?.partidas?.[fecha] : datos?.partidas?.[fecha];
  return esObjeto(p) ? normalizarEst(p.est, reto) : null;
}

export function registrarEstadisticas(datos, reto, fecha, est) {
  const p = esReto(reto) ? datos?.retos?.[reto]?.partidas?.[fecha] : datos?.partidas?.[fecha];
  const limpia = normalizarEst(est, reto);
  if (!esObjeto(p) || p.estado !== 'terminada' || !limpia || p.est?.estado === 'enviado') return datos;
  const nueva = { ...p, est: limpia };
  return esReto(reto) ? conPartida(datos, reto, fecha, nueva) : { ...datos, partidas: { ...datos.partidas, [fecha]: nueva } };
}

export function cerrarAbandonada(datos, reto, fecha, hoyISO) {
  const partida = partidaDe(datos, reto, fecha);
  if (!editable(partida)) return datos;
  const cerrada = conPartida(datos, reto, fecha, {
    ...partida,
    resultados: partida.resultados.replaceAll('-', 'F')
  });
  return registrarFin(cerrada, reto, fecha, hoyISO);
}

// ---- Almacén de los casos anteriores [12.6.3, 12.7] ----
// Clave aparte: jamás toca identifaiit.v3 (ni racha, ni mejor racha, ni partidas de hoy).
export const CLAVE_ARCHIVO = 'identifaiit.archivo.v1';
export const VERSION_ARCHIVO = 1;

export function archivoInicial() {
  return { version: VERSION_ARCHIVO, retos: { imagenes: { partidas: {} }, afirmaciones: { partidas: {} } } };
}

const RE_FECHA_ARCHIVO = /^\d{4}-\d{2}-\d{2}$/;

function partidaArchivoValida(p) {
  return (
    esObjeto(p) &&
    Number.isInteger(p.n) &&
    (p.modo === null || typeof p.modo === 'string') &&
    (p.estado === 'en_curso' || p.estado === 'terminada') &&
    typeof p.resultados === 'string' &&
    /^[AF-]{5}$/.test(p.resultados) &&
    Number.isInteger(p.aciertos) &&
    typeof p.sesion === 'string'
  );
}

function normalizarRetoArchivo(crudo) {
  const partidas = {};
  if (esObjeto(crudo) && esObjeto(crudo.partidas)) {
    for (const [fecha, p] of Object.entries(crudo.partidas)) {
      if (RE_FECHA_ARCHIVO.test(fecha) && partidaArchivoValida(p)) {
        partidas[fecha] = { n: p.n, modo: p.modo, estado: p.estado, resultados: p.resultados, aciertos: p.aciertos, sesion: p.sesion };
      }
    }
  }
  return { partidas };
}

function normalizarArchivo(crudo) {
  if (!esObjeto(crudo) || crudo.version !== VERSION_ARCHIVO || !esObjeto(crudo.retos)) return archivoInicial();
  return {
    version: VERSION_ARCHIVO,
    retos: {
      imagenes: normalizarRetoArchivo(crudo.retos.imagenes),
      afirmaciones: normalizarRetoArchivo(crudo.retos.afirmaciones)
    }
  };
}

export function leerArchivo(almacen = almacenGlobal()) {
  let disponible = false;
  try {
    almacen.setItem(CLAVE_PRUEBA, '1');
    almacen.removeItem(CLAVE_PRUEBA);
    disponible = true;
  } catch {
    return { datos: archivoInicial(), disponible: false };
  }
  try {
    const texto = almacen.getItem(CLAVE_ARCHIVO);
    if (texto === null || texto === undefined) return { datos: archivoInicial(), disponible };
    return { datos: normalizarArchivo(JSON.parse(texto)), disponible };
  } catch {
    return { datos: archivoInicial(), disponible };
  }
}

function guardarArchivo(datos, almacen) {
  try {
    almacen.setItem(CLAVE_ARCHIVO, JSON.stringify(datos));
    return true;
  } catch {
    return false;
  }
}

function leerClaveArchivo(almacen) {
  try {
    const texto = almacen.getItem(CLAVE_ARCHIVO);
    if (texto === null || texto === undefined) return null;
    const crudo = JSON.parse(texto);
    if (!esObjeto(crudo) || crudo.version !== VERSION_ARCHIVO || !esObjeto(crudo.retos)) return null;
    return normalizarArchivo(crudo);
  } catch {
    return null;
  }
}

export function leerArchivoConRespaldo(local = almacenGlobal(), sesion = respaldoGlobal()) {
  const l = leerArchivo(local);
  if (l.disponible) return { datos: l.datos, disponible: true, respaldo: false };
  const copia = leerClaveArchivo(sesion);
  if (copia) return { datos: copia, disponible: false, respaldo: true };
  return { datos: l.datos, disponible: false, respaldo: false };
}

export function guardarArchivoConRespaldo(datos, local = almacenGlobal(), sesion = respaldoGlobal()) {
  const guardado = guardarArchivo(datos, local);
  const respaldo = guardarArchivo(datos, sesion);
  return { guardado, respaldo };
}

export function actualizarArchivo(cambio, enMemoria, local = almacenGlobal(), sesion = respaldoGlobal()) {
  const lectura = leerArchivo(local);
  const base = lectura.disponible ? lectura.datos : (enMemoria ?? lectura.datos);
  const nuevos = cambio(base);
  if (lectura.disponible && nuevos === base) return { datos: base, guardado: true };
  const { guardado } = guardarArchivoConRespaldo(nuevos, local, sesion);
  return { datos: nuevos, guardado };
}

// Como registrarFin, pero sin racha ni mejor racha.
export function terminarSinRacha(datos, reto, fecha, sesion) {
  const partida = partidaDe(datos, reto, fecha);
  if (!editable(partida, sesion)) return datos;
  return conPartida(datos, reto, fecha, { ...partida, estado: 'terminada', aciertos: contar(partida.resultados) });
}

export function cerrarAbandonadaArchivo(datos, reto, fecha) {
  const partida = partidaDe(datos, reto, fecha);
  if (!editable(partida)) return datos;
  const cerrada = conPartida(datos, reto, fecha, { ...partida, resultados: partida.resultados.replaceAll('-', 'F') });
  return terminarSinRacha(cerrada, reto, fecha);
}

// La partida de un caso: la de identifaiit.v3 (se jugó en su día) o la del archivo; si no, null.
export function partidaDeCaso(datosDia, datosArchivo, reto, fecha) {
  const delDia = datosDia ? partidaDe(datosDia, reto, fecha) : null;
  if (delDia) return { partida: delDia, origen: 'dia' };
  const delArchivo = datosArchivo ? partidaDe(datosArchivo, reto, fecha) : null;
  if (delArchivo) return { partida: delArchivo, origen: 'archivo' };
  return null;
}

// ---- La caja fuerte [15.6, D-270, D-271] ----
// Almacenes propios: identifaiit.caja.v1 (el día, con racha) e identifaiit.caja.archivo.v1 (casos
// anteriores, sin racha). Ninguna función de aquí lee ni escribe identifaiit.v3 ni identifaiit.archivo.v1.
// El código solo entra en una partida al terminarla (registrarIntentoCaja con final).
export const CLAVE_CAJA = 'identifaiit.caja.v1';
export const CLAVE_CAJA_ARCHIVO = 'identifaiit.caja.archivo.v1';
export const VERSION_CAJA = 1;

const RE_NOTAS_CAJA = /^[012]{10}$/;

export function cajaInicial() {
  return { version: VERSION_CAJA, ajustes: { modo: MODO_CAJA_POR_DEFECTO }, partidas: {}, racha: 0, mejorRacha: 0 };
}

export function cajaArchivoInicial() {
  return { version: VERSION_CAJA, partidas: {} };
}

function pistaCajaValida(p, longitud) {
  return Array.isArray(p) && p.length === 3 && p.every((x) => Number.isInteger(x) && x >= 0) && p[0] + p[1] + p[2] === longitud;
}

// Copia limpia de una partida de la caja, o null si su forma no es válida [15.6.1, 3.4b]: intentos de cifras
// distintas y sin repetir, como mucho max; cierre null o 'medianoche' (solo bloqueada y sin código).
// Una bloqueada sin código y sin campo cierre (así se cerraban en la 3.4) se lee como cerrada a medianoche.
function partidaCajaLimpia(p) {
  if (!esObjeto(p) || !Number.isInteger(p.n) || p.n < 1 || !modoCajaValido(p.modo)) return null;
  if (p.estado !== 'en_curso' && p.estado !== 'terminada') return null;
  const { longitud, intentos: max } = CAJA_MODOS[p.modo];
  if (!Array.isArray(p.intentos) || !Array.isArray(p.pistas) || p.intentos.length !== p.pistas.length) return null;
  if (p.intentos.length > max) return null;
  if (!p.intentos.every((x) => cifrasDistintas(x, longitud))) return null;
  if (new Set(p.intentos).size !== p.intentos.length) return null;
  if (!p.pistas.every((x) => pistaCajaValida(x, longitud))) return null;
  // [3.4b] Una partida en curso no tiene ningún intento acertado ni ha agotado los intentos (como reanudarCaja).
  if (p.estado === 'en_curso' && (p.intentos.length >= max || p.pistas.some((x) => x[0] >= longitud))) return null;
  if (typeof p.notas !== 'string' || !RE_NOTAS_CAJA.test(p.notas) || typeof p.sesion !== 'string') return null;
  let cierre = Object.hasOwn(p, 'cierre') ? p.cierre : null;
  if (cierre !== null && cierre !== 'medianoche') return null;
  if (p.estado === 'en_curso') {
    if (p.final !== null || p.codigo !== null || cierre !== null) return null;
  } else {
    if (p.final !== 'abierta' && p.final !== 'bloqueada') return null;
    if (p.codigo !== null && !cifrasDistintas(p.codigo, longitud)) return null;
    if (!Object.hasOwn(p, 'cierre') && p.final === 'bloqueada' && p.codigo === null) cierre = 'medianoche';
    if (cierre === 'medianoche' && (p.final !== 'bloqueada' || p.codigo !== null)) return null;
  }
  return {
    n: p.n,
    modo: p.modo,
    estado: p.estado,
    intentos: [...p.intentos],
    pistas: p.pistas.map((x) => [...x]),
    notas: p.notas,
    final: p.final,
    cierre,
    codigo: p.codigo,
    sesion: p.sesion,
    ...estDe(p, 'caja')
  };
}

function partidasCajaLimpias(crudas) {
  const partidas = {};
  if (esObjeto(crudas)) {
    for (const [fecha, p] of Object.entries(crudas)) {
      // Se descartan las partidas anteriores al lanzamiento de la caja (restos de pruebas) [16.6, D-312].
      const limpia = RE_FECHA_ARCHIVO.test(fecha) && fecha >= LANZAMIENTOS.caja ? partidaCajaLimpia(p) : null;
      if (limpia) partidas[fecha] = limpia;
    }
  }
  return partidas;
}

function normalizarCaja(crudo) {
  if (!esObjeto(crudo) || crudo.version !== VERSION_CAJA || !esObjeto(crudo.partidas)) return null;
  const base = cajaInicial();
  const modo = esObjeto(crudo.ajustes) && modoCajaValido(crudo.ajustes.modo) ? crudo.ajustes.modo : base.ajustes.modo;
  const entero = (x) => (Number.isInteger(x) && x >= 0 ? x : 0);
  return {
    version: VERSION_CAJA,
    ajustes: { modo },
    partidas: partidasCajaLimpias(crudo.partidas),
    racha: entero(crudo.racha),
    mejorRacha: entero(crudo.mejorRacha)
  };
}

function normalizarCajaArchivo(crudo) {
  if (!esObjeto(crudo) || crudo.version !== VERSION_CAJA || !esObjeto(crudo.partidas)) return null;
  return { version: VERSION_CAJA, partidas: partidasCajaLimpias(crudo.partidas) };
}

// Lectura genérica de una clave con sondeo y respaldo en sessionStorage. Nunca lanza.
function leerClaveGenerica(almacen, clave, normalizarFn) {
  try {
    const texto = almacen.getItem(clave);
    if (texto === null || texto === undefined) return null;
    return normalizarFn(JSON.parse(texto));
  } catch {
    return null;
  }
}

function sondear(almacen) {
  try {
    almacen.setItem(CLAVE_PRUEBA, '1');
    almacen.removeItem(CLAVE_PRUEBA);
    return true;
  } catch {
    return false;
  }
}

function leerGenerico(local, sesion, clave, normalizarFn, inicial) {
  if (sondear(local)) {
    return { datos: leerClaveGenerica(local, clave, normalizarFn) ?? inicial(), disponible: true, respaldo: false };
  }
  const copia = leerClaveGenerica(sesion, clave, normalizarFn);
  if (copia) return { datos: copia, disponible: false, respaldo: true };
  return { datos: inicial(), disponible: false, respaldo: false };
}

function guardarClave(almacen, clave, datos) {
  try {
    almacen.setItem(clave, JSON.stringify(datos));
    return true;
  } catch {
    return false;
  }
}

function actualizarGenerico(cambio, enMemoria, local, sesion, clave, normalizarFn, inicial) {
  const disponible = sondear(local);
  const base = disponible ? (leerClaveGenerica(local, clave, normalizarFn) ?? inicial()) : (enMemoria ?? inicial());
  let nuevos;
  try {
    nuevos = cambio(base);
  } catch {
    nuevos = base;
  }
  if (disponible && nuevos === base) return { datos: base, guardado: true };
  const guardado = guardarClave(local, clave, nuevos);
  guardarClave(sesion, clave, nuevos);
  return { datos: nuevos, guardado };
}

export function leerCajaConRespaldo(local = almacenGlobal(), sesion = respaldoGlobal()) {
  return leerGenerico(local, sesion, CLAVE_CAJA, normalizarCaja, cajaInicial);
}

export function actualizarCaja(cambio, enMemoria, local = almacenGlobal(), sesion = respaldoGlobal()) {
  return actualizarGenerico(cambio, enMemoria, local, sesion, CLAVE_CAJA, normalizarCaja, cajaInicial);
}

export function leerCajaArchivoConRespaldo(local = almacenGlobal(), sesion = respaldoGlobal()) {
  return leerGenerico(local, sesion, CLAVE_CAJA_ARCHIVO, normalizarCajaArchivo, cajaArchivoInicial);
}

export function actualizarCajaArchivo(cambio, enMemoria, local = almacenGlobal(), sesion = respaldoGlobal()) {
  return actualizarGenerico(cambio, enMemoria, local, sesion, CLAVE_CAJA_ARCHIVO, normalizarCajaArchivo, cajaArchivoInicial);
}

function partidaCaja(datos, fecha) {
  return esObjeto(datos?.partidas) ? (datos.partidas[fecha] ?? null) : null;
}

function conPartidaCaja(datos, fecha, partida, extra = {}) {
  return { ...datos, ...extra, partidas: { ...datos.partidas, [fecha]: partida } };
}

// El almacén del día lleva racha; el del archivo, no.
function esAlmacenDelDia(datos) {
  return Object.hasOwn(datos, 'racha');
}

export function conAjustesCaja(datos, cambios) {
  if (!esObjeto(datos) || !esAlmacenDelDia(datos)) return datos;
  const modo = modoCajaValido(cambios?.modo) ? cambios.modo : datos.ajustes?.modo;
  return { ...datos, ajustes: { ...datos.ajustes, modo } };
}

// Partida en_curso vacía; no hace nada si ya existe una para esa fecha.
export function registrarInicioCaja(datos, { fecha, n, modo, sesion } = {}) {
  if (!esObjeto(datos) || !RE_FECHA_ARCHIVO.test(fecha ?? '') || partidaCaja(datos, fecha)) return datos;
  if (!Number.isInteger(n) || !modoCajaValido(modo) || typeof sesion !== 'string') return datos;
  return conPartidaCaja(datos, fecha, {
    n,
    modo,
    estado: 'en_curso',
    intentos: [],
    pistas: [],
    notas: '0000000000',
    final: null,
    cierre: null,
    codigo: null,
    sesion
  });
}

// Reanudar en esta pestaña: la partida en_curso pasa a ser de `sesion`.
export function tomarCaja(datos, fecha, sesion) {
  const p = partidaCaja(datos, fecha);
  if (!p || p.estado !== 'en_curso' || typeof sesion !== 'string' || p.sesion === sesion) return datos;
  return conPartidaCaja(datos, fecha, { ...p, sesion });
}

function editableCaja(p, sesion) {
  return Boolean(p) && p.estado === 'en_curso' && p.sesion === sesion;
}

export function registrarIntentoCaja(datos, fecha, { intento, pistas, final = null, codigo = null } = {}, sesion) {
  const p = partidaCaja(datos, fecha);
  if (!editableCaja(p, sesion) || !modoCajaValido(p.modo)) return datos;
  const { longitud, intentos: max } = CAJA_MODOS[p.modo];
  // [3.4b] Cifras distintas y nunca un intento ya probado (el repetido no gasta intento ni se guarda).
  if (!cifrasDistintas(intento, longitud) || p.intentos.includes(intento)) return datos;
  if (!pistaCajaValida(pistas, longitud) || p.intentos.length >= max) return datos;
  const siguiente = { ...p, intentos: [...p.intentos, intento], pistas: [...p.pistas, [...pistas]] };
  if (final !== 'abierta' && final !== 'bloqueada') return conPartidaCaja(datos, fecha, siguiente);
  if (!cifrasDistintas(codigo, longitud)) return datos;
  const terminada = { ...siguiente, estado: 'terminada', final, cierre: null, codigo };
  const partidas = { ...datos.partidas, [fecha]: terminada };
  if (!esAlmacenDelDia(datos)) return { ...datos, partidas };
  const racha = calcularRacha(partidas, fecha);
  return { ...datos, partidas, racha, mejorRacha: Math.max(datos.mejorRacha ?? 0, racha) };
}

export function registrarNotasCaja(datos, fecha, notas, sesion) {
  const p = partidaCaja(datos, fecha);
  if (!editableCaja(p, sesion) || typeof notas !== 'string' || !RE_NOTAS_CAJA.test(notas) || p.notas === notas) return datos;
  return conPartidaCaja(datos, fecha, { ...p, notas });
}

// Al cargar: toda partida en_curso de una fecha anterior a hoy se cierra como bloqueada, sin código y con
// cierre 'medianoche' (frase "Se acabó el turno") [15.6.3, 3.4b, D-298].
export function cerrarCajaPasada(datos, hoyISO) {
  if (!esObjeto(datos) || !esObjeto(datos.partidas) || typeof hoyISO !== 'string') return datos;
  let partidas = datos.partidas;
  const cerradas = [];
  for (const [fecha, p] of Object.entries(datos.partidas)) {
    if (p?.estado === 'en_curso' && fecha < hoyISO) {
      if (partidas === datos.partidas) partidas = { ...datos.partidas };
      partidas[fecha] = { ...p, estado: 'terminada', final: 'bloqueada', cierre: 'medianoche', codigo: null };
      cerradas.push(fecha);
    }
  }
  if (cerradas.length === 0) return datos;
  if (!esAlmacenDelDia(datos)) return { ...datos, partidas };
  const mejorRacha = Math.max(datos.mejorRacha ?? 0, ...cerradas.map((f) => calcularRacha(partidas, f)));
  return { ...datos, partidas, mejorRacha };
}

// La partida de la caja de un caso: la del almacén del día o la del archivo; si no, null.
export function partidaCajaDeCaso(datosDia, datosArchivo, fecha) {
  const delDia = partidaCaja(datosDia, fecha);
  if (delDia) return { partida: delDia, origen: 'dia' };
  const delArchivo = partidaCaja(datosArchivo, fecha);
  if (delArchivo) return { partida: delArchivo, origen: 'archivo' };
  return null;
}

// ---- Mensaje interceptado [18.7, D-356] ----
// Almacenes propios: identifaiit.mensaje.v1 (el día, con racha) e identifaiit.mensaje.archivo.v1 (casos anteriores,
// sin racha). En la prueba local se usan claves aparte. Nada de la ficha: solo respuestas, puntos y la vista.
export const CLAVE_MENSAJE = 'identifaiit.mensaje.v1';
export const CLAVE_MENSAJE_ARCHIVO = 'identifaiit.mensaje.archivo.v1';
export const CLAVES_PRUEBA_MENSAJE = Object.freeze({ dia: 'identifaiit.prueba.mensaje.v1', archivo: 'identifaiit.prueba.mensaje.archivo.v1' });
export const VERSION_MENSAJE = 1;

export function mensajeInicial() {
  return { version: VERSION_MENSAJE, partidas: {}, racha: 0, mejorRacha: 0 };
}

export function mensajeArchivoInicial() {
  return { version: VERSION_MENSAJE, partidas: {} };
}

// Copia limpia de una partida de mensajes, o null si su forma no es válida [18.7.1].
function partidaMensajeLimpia(p) {
  if (!esObjeto(p) || !Number.isInteger(p.n) || p.n < 1 || (p.estado !== 'en_curso' && p.estado !== 'terminada')) return null;
  if (!Array.isArray(p.respuestas) || !Array.isArray(p.puntos) || p.respuestas.length !== 5 || p.puntos.length !== 5) return null;
  const k = respondidosMensaje(p.respuestas);
  for (let i = 0; i < 5; i++) {
    if (i < k ? !respuestaMensajeValida(p.respuestas[i], p.puntos[i]) : (p.respuestas[i] ?? null) !== null || (p.puntos[i] ?? null) !== null) return null;
  }
  if ((p.estado === 'terminada') !== (k === 5)) return null;
  if (!Number.isInteger(p.vista) || p.vista < -1 || p.vista > 4) return null;
  if (p.vista >= 0 && (p.estado !== 'en_curso' || p.vista !== k)) return null;
  if (p.salida !== null && !(Number.isInteger(p.salida) && p.salida >= 0)) return null;
  if (typeof p.sesion !== 'string') return null;
  // `pista` (21.7): opcional; ausente = null. Solo la posición donde se pidió (decisión del jugador, nada de la ficha).
  if (!pistaGuardadaValida(p.pista, p.respuestas, p.puntos)) return null;
  const limpia = {
    n: p.n,
    estado: p.estado,
    respuestas: p.respuestas.map((r) => (r ? { ...r } : null)),
    puntos: p.puntos.map((x) => x ?? null),
    vista: p.vista,
    salida: p.salida,
    sesion: p.sesion
  };
  if (Number.isInteger(p.pista)) limpia.pista = p.pista;
  Object.assign(limpia, estDe(p, 'mensaje'));
  return limpia;
}

function partidasMensajeLimpias(crudas) {
  const partidas = {};
  if (esObjeto(crudas)) {
    for (const [fecha, p] of Object.entries(crudas)) {
      // Con lanzamiento, se descartan las partidas anteriores a él (restos de pruebas) [18.7.1].
      if (!RE_FECHA_ARCHIVO.test(fecha) || (LANZAMIENTOS.mensaje !== undefined && fecha < LANZAMIENTOS.mensaje)) continue;
      const limpia = partidaMensajeLimpia(p);
      if (limpia) partidas[fecha] = limpia;
    }
  }
  return partidas;
}

function normalizarMensaje(crudo) {
  if (!esObjeto(crudo) || crudo.version !== VERSION_MENSAJE || !esObjeto(crudo.partidas)) return null;
  const entero = (x) => (Number.isInteger(x) && x >= 0 ? x : 0);
  return { version: VERSION_MENSAJE, partidas: partidasMensajeLimpias(crudo.partidas), racha: entero(crudo.racha), mejorRacha: entero(crudo.mejorRacha) };
}

function normalizarMensajeArchivo(crudo) {
  if (!esObjeto(crudo) || crudo.version !== VERSION_MENSAJE || !esObjeto(crudo.partidas)) return null;
  return { version: VERSION_MENSAJE, partidas: partidasMensajeLimpias(crudo.partidas) };
}

export function leerMensajeConRespaldo(local = almacenGlobal(), sesion = respaldoGlobal(), clave = CLAVE_MENSAJE) {
  return leerGenerico(local, sesion, clave, normalizarMensaje, mensajeInicial);
}

export function actualizarMensaje(cambio, enMemoria, local = almacenGlobal(), sesion = respaldoGlobal(), clave = CLAVE_MENSAJE) {
  return actualizarGenerico(cambio, enMemoria, local, sesion, clave, normalizarMensaje, mensajeInicial);
}

export function leerMensajeArchivoConRespaldo(local = almacenGlobal(), sesion = respaldoGlobal(), clave = CLAVE_MENSAJE_ARCHIVO) {
  return leerGenerico(local, sesion, clave, normalizarMensajeArchivo, mensajeArchivoInicial);
}

export function actualizarMensajeArchivo(cambio, enMemoria, local = almacenGlobal(), sesion = respaldoGlobal(), clave = CLAVE_MENSAJE_ARCHIVO) {
  return actualizarGenerico(cambio, enMemoria, local, sesion, clave, normalizarMensajeArchivo, mensajeArchivoInicial);
}

const partidaMensaje = partidaCaja;
const conPartidaMensaje = conPartidaCaja;

const PUNTOS_CON_PISTA_MAX = 500;
const editableMensaje = (p, sesion) => Boolean(p) && p.estado === 'en_curso' && p.sesion === sesion;

// Partida en_curso vacía (el intento se gasta aquí); no hace nada si ya existe una para esa fecha.
export function registrarInicioMensaje(datos, { fecha, n, sesion } = {}) {
  if (!esObjeto(datos) || !RE_FECHA_ARCHIVO.test(fecha ?? '') || partidaMensaje(datos, fecha)) return datos;
  if (!Number.isInteger(n) || n < 1 || typeof sesion !== 'string') return datos;
  return conPartidaMensaje(datos, fecha, {
    n,
    estado: 'en_curso',
    respuestas: [null, null, null, null, null],
    puntos: [null, null, null, null, null],
    vista: -1,
    salida: null,
    sesion
  });
}

// Reanudar en esta pestaña: la partida en_curso pasa a ser de `sesion`.
export function tomarMensaje(datos, fecha, sesion) {
  const p = partidaMensaje(datos, fecha);
  if (!p || p.estado !== 'en_curso' || typeof sesion !== 'string' || p.sesion === sesion) return datos;
  return conPartidaMensaje(datos, fecha, { ...p, sesion });
}

// La pista se pide en el mensaje `indice` (el primero sin respuesta): se guarda antes de dibujar el círculo [21.7].
export function registrarPistaMensaje(datos, fecha, indice, sesion) {
  const p = partidaMensaje(datos, fecha);
  if (!editableMensaje(p, sesion) || (p.pista ?? null) !== null || indice !== respondidosMensaje(p.respuestas)) return datos;
  return conPartidaMensaje(datos, fecha, { ...p, pista: indice });
}

// El mensaje `indice` (el primero sin respuesta) está presentado.
export function registrarVistaMensaje(datos, fecha, indice, sesion) {
  const p = partidaMensaje(datos, fecha);
  if (!editableMensaje(p, sesion) || indice !== respondidosMensaje(p.respuestas)) return datos;
  if (p.vista === indice && p.salida === null) return datos;
  return conPartidaMensaje(datos, fecha, { ...p, vista: indice, salida: null });
}

// Instante (ms desde 1970) en que el jugador salió del mensaje presentado.
export function registrarSalidaMensaje(datos, fecha, ms, sesion) {
  const p = partidaMensaje(datos, fecha);
  if (!editableMensaje(p, sesion) || p.vista < 0 || !Number.isInteger(ms) || ms < 0) return datos;
  return p.salida === ms ? datos : conPartidaMensaje(datos, fecha, { ...p, salida: ms });
}

export function limpiarSalidaMensaje(datos, fecha, sesion) {
  const p = partidaMensaje(datos, fecha);
  if (!editableMensaje(p, sesion) || p.salida === null) return datos;
  return conPartidaMensaje(datos, fecha, { ...p, salida: null });
}

// Pone una respuesta (la siguiente en orden) y, con la 5.ª, termina la partida y recalcula la racha del día.
function ponerRespuestaMensaje(datos, fecha, p, indice, respuesta, puntos) {
  const respuestas = p.respuestas.map((r, k) => (k === indice ? respuesta : r));
  const lista = p.puntos.map((x, k) => (k === indice ? puntos : x));
  const terminada = indice === 4;
  const siguiente = { ...p, respuestas, puntos: lista, vista: -1, salida: null, estado: terminada ? 'terminada' : 'en_curso' };
  if (!terminada || !esAlmacenDelDia(datos)) return conPartidaMensaje(datos, fecha, siguiente);
  const partidas = { ...datos.partidas, [fecha]: siguiente };
  const racha = calcularRacha(partidas, fecha);
  return { ...datos, partidas, racha, mejorRacha: Math.max(datos.mejorRacha ?? 0, racha) };
}

export function registrarRespuestaMensaje(datos, fecha, { indice, respuesta, puntos } = {}, sesion) {
  const p = partidaMensaje(datos, fecha);
  if (!editableMensaje(p, sesion) || indice !== respondidosMensaje(p.respuestas)) return datos;
  if (!respuestaMensajeValida(respuesta, puntos)) return datos;
  if (p.pista === indice && respuesta.tipo !== 'ausente' && puntos > PUNTOS_CON_PISTA_MAX) return datos;
  return ponerRespuestaMensaje(datos, fecha, p, indice, { ...respuesta }, puntos);
}

// Al reanudar [18.2.4]: si el mensaje estaba presentado y se salió más de maxMs (o no se sabe cuándo), queda a 0.
export function resolverAusenciaMensaje(datos, fecha, ahoraMs, maxMs = 3000) {
  const p = partidaMensaje(datos, fecha);
  if (!p || p.estado !== 'en_curso' || p.vista < 0) return { datos, revelar: null };
  if (p.salida !== null && Number.isFinite(ahoraMs) && ahoraMs - p.salida <= maxMs) {
    return { datos: conPartidaMensaje(datos, fecha, { ...p, salida: null }), revelar: null };
  }
  const revelar = p.vista;
  return { datos: ponerRespuestaMensaje(datos, fecha, p, revelar, { tipo: 'ausente' }, 0), revelar };
}

// Al cargar: toda partida en_curso de una fecha anterior a hoy se cierra con los pendientes a 0 [18.2.5].
// Solo en el almacén del día; el de archivo no se cierra.
export function cerrarMensajePasado(datos, hoyISO) {
  if (!esObjeto(datos) || !esObjeto(datos.partidas) || typeof hoyISO !== 'string' || !esAlmacenDelDia(datos)) return datos;
  let partidas = datos.partidas;
  const cerradas = [];
  for (const [fecha, p] of Object.entries(datos.partidas)) {
    if (p?.estado === 'en_curso' && fecha < hoyISO) {
      if (partidas === datos.partidas) partidas = { ...datos.partidas };
      partidas[fecha] = {
        ...p,
        estado: 'terminada',
        respuestas: p.respuestas.map((r) => r ?? { tipo: 'ausente' }),
        puntos: p.puntos.map((x) => x ?? 0),
        vista: -1,
        salida: null
      };
      cerradas.push(fecha);
    }
  }
  if (cerradas.length === 0) return datos;
  const mejorRacha = Math.max(datos.mejorRacha ?? 0, ...cerradas.map((f) => calcularRacha(partidas, f)));
  return { ...datos, partidas, mejorRacha };
}

// La partida de mensajes de un caso: la del almacén del día o la del archivo; si no, null.
export function partidaMensajeDeCaso(datosDia, datosArchivo, fecha) {
  const delDia = partidaMensaje(datosDia, fecha);
  if (delDia) return { partida: delDia, origen: 'dia' };
  const delArchivo = partidaMensaje(datosArchivo, fecha);
  if (delArchivo) return { partida: delArchivo, origen: 'archivo' };
  return null;
}

// {respuestas, puntos, pista} de una partida en_curso (para reanudarla), o null.
export function resumenPartidaMensaje(partida) {
  if (!partida || partida.estado !== 'en_curso') return null;
  return { respuestas: partida.respuestas.map((r) => (r ? { ...r } : null)), puntos: [...partida.puntos], pista: partida.pista ?? null };
}
