// La caja fuerte: lógica pura del tercer reto [spec 15.5.1, D-264 a D-268].
// Todas las funciones son puras salvo cargarCaja. El código en claro solo vive en
// variables locales de aplicarIntento y solo sale de ella con la partida terminada.
import {
  ofuscarBloque,
  desofuscarBloque,
  MES_PATRON,
  mesDeNumero,
  fechaDelDia,
  desdeRaiz,
  FECHA_BASE_PRUEBA,
} from './diario.js';

export const CAJA_MODOS = Object.freeze({
  facil: Object.freeze({ longitud: 4, intentos: 10 }),
  normal: Object.freeze({ longitud: 4, intentos: 8 }),
  extremo: Object.freeze({ longitud: 5, intentos: 6 }),
});
export const MODO_CAJA_POR_DEFECTO = 'normal';
export const CODIGO_LARGO = 5;
export const CAJA_BLOQUE = 64;
export const CAJA_CARPETA = 'data/caja/';
export const ANIMACION_MS = Object.freeze({ fallo: 1200, abierta: 2000, bloqueada: 2000 });

const RE_CODIGO = /^\d{5}$/;
const RE_CLAVE_CAJA = /^[A-Za-z0-9+/]{8}$/;
const RE_BLOQUE_CAJA = /^[A-Za-z0-9+/]{86}==$/;
const RE_NOTAS = /^[012]{10}$/;
const NOTAS_VACIAS = '0000000000';

function esObjeto(x) {
  return x !== null && typeof x === 'object' && !Array.isArray(x);
}

function mismasClaves(obj, claves) {
  const propias = Object.keys(obj);
  return propias.length === claves.length && claves.every((c) => Object.hasOwn(obj, c));
}

export function modoCajaValido(modo) {
  return typeof modo === 'string' && Object.hasOwn(CAJA_MODOS, modo);
}

// ---- Pistas [15.3] ----
export function pistas(codigo, intento) {
  if (
    typeof codigo !== 'string' ||
    typeof intento !== 'string' ||
    !/^\d+$/.test(codigo) ||
    !/^\d+$/.test(intento) ||
    (codigo.length !== 4 && codigo.length !== 5) ||
    intento.length !== codigo.length
  ) {
    throw new TypeError('El código y el intento deben ser cadenas de 4 o 5 cifras de la misma longitud');
  }
  const largo = codigo.length;
  const enCodigo = new Array(10).fill(0);
  const enIntento = new Array(10).fill(0);
  let exactas = 0;
  for (let i = 0; i < largo; i++) {
    if (codigo[i] === intento[i]) exactas++;
    enCodigo[codigo.charCodeAt(i) - 48]++;
    enIntento[intento.charCodeAt(i) - 48]++;
  }
  let comunes = 0;
  for (let d = 0; d < 10; d++) comunes += Math.min(enCodigo[d], enIntento[d]);
  const desplazadas = comunes - exactas;
  return { exactas, desplazadas, ausentes: largo - exactas - desplazadas };
}

export function codigoDeModo(codigo, modo) {
  if (typeof codigo !== 'string' || !RE_CODIGO.test(codigo) || !modoCajaValido(modo)) return null;
  return codigo.slice(0, CAJA_MODOS[modo].longitud);
}

// ---- Ofuscación [15.2.2]: bloques genéricos de diario.js ----
function semillaCaja(clave, n) {
  return `${clave}|${n}|caja`;
}

export function ofuscarCodigo(codigo, clave, n, aleatorio = Math.random) {
  if (typeof codigo !== 'string' || !RE_CODIGO.test(codigo)) {
    throw new TypeError('El código debe tener 5 cifras');
  }
  const bytes = Uint8Array.from(codigo, (c) => c.charCodeAt(0));
  return ofuscarBloque(bytes, semillaCaja(clave, n), CAJA_BLOQUE, aleatorio);
}

// Nunca lanza: null si el contenido no es exactamente /^\d{5}$/.
export function desofuscarCodigo(bloque, clave, n) {
  try {
    const bytes = desofuscarBloque(bloque, semillaCaja(clave, n), CAJA_BLOQUE);
    if (bytes === null || bytes.length !== CODIGO_LARGO) return null;
    const codigo = String.fromCharCode(...bytes);
    return RE_CODIGO.test(codigo) ? codigo : null;
  } catch {
    return null;
  }
}

// ---- Datos mensuales [15.2.1, 15.2.3] ----
export function rutaCaja(mes) {
  return typeof mes === 'string' && MES_PATRON.test(mes) ? `${CAJA_CARPETA}${mes}.json` : null;
}

export function cajaVacia(mes) {
  return { version: 1, mes, dias: [] };
}

export function validarCaja(obj, mes) {
  if (!esObjeto(obj) || !mismasClaves(obj, ['version', 'mes', 'dias'])) return false;
  if (obj.version !== 1) return false;
  if (typeof obj.mes !== 'string' || !MES_PATRON.test(obj.mes)) return false;
  if (mes !== undefined && obj.mes !== mes) return false;
  if (!Array.isArray(obj.dias) || obj.dias.length < 1) return false;
  const primero = obj.dias[0]?.n;
  return obj.dias.every(
    (dia, k) =>
      esObjeto(dia) &&
      mismasClaves(dia, ['n', 'clave', 'bloque']) &&
      Number.isInteger(dia.n) &&
      dia.n >= 1 &&
      dia.n === primero + k &&
      typeof dia.clave === 'string' &&
      RE_CLAVE_CAJA.test(dia.clave) &&
      typeof dia.bloque === 'string' &&
      RE_BLOQUE_CAJA.test(dia.bloque),
  );
}

export function cajaDeNumero(datos, lanzamiento, n) {
  if (!datos || !Array.isArray(datos.dias)) return null;
  const mes = mesDeNumero(lanzamiento, n);
  if (mes === null || datos.mes !== mes) return null;
  const dia = datos.dias.find((d) => d && d.n === n);
  if (!dia) return null;
  return { n: dia.n, fecha: fechaDelDia(lanzamiento ?? FECHA_BASE_PRUEBA, n), clave: dia.clave, bloque: dia.bloque };
}

export async function cargarCaja(mes, pedir = fetch, raiz = null) {
  const ruta = rutaCaja(mes);
  if (ruta === null) throw new Error('Caja: mes no válido');
  const respuesta = await pedir(desdeRaiz(ruta, raiz), { cache: 'no-cache' });
  if (respuesta.status === 404) return cajaVacia(mes);
  if (!respuesta.ok) throw new Error(`Caja: respuesta ${respuesta.status}`);
  const obj = await respuesta.json();
  if (!validarCaja(obj, mes)) throw new Error('Caja: estructura no válida');
  return obj;
}

// ---- Partida [15.4.2] ----
export function partidaCajaNueva(modo) {
  const id = modoCajaValido(modo) ? modo : MODO_CAJA_POR_DEFECTO;
  const { longitud, intentos } = CAJA_MODOS[id];
  return {
    modo: id,
    longitud,
    max: intentos,
    intentos: [],
    pistas: [],
    entrada: '',
    notas: NOTAS_VACIAS,
    notasActivas: false,
    animacion: null,
    final: null,
    codigo: null,
  };
}

function pistaValida(p, longitud) {
  return (
    Array.isArray(p) &&
    p.length === 3 &&
    p.every((x) => Number.isInteger(x) && x >= 0) &&
    p[0] + p[1] + p[2] === longitud &&
    p[0] < longitud // una partida en curso no tiene ningún intento acertado
  );
}

// Reanuda una partida en curso guardada; si la forma no es válida, partida nueva del modo.
export function reanudarCaja({ modo, intentos, pistas: lista, notas } = {}) {
  const nueva = partidaCajaNueva(modo);
  if (!modoCajaValido(modo)) return nueva;
  const { longitud, max } = nueva;
  const reCifras = new RegExp(`^\\d{${longitud}}$`);
  if (
    !Array.isArray(intentos) ||
    !Array.isArray(lista) ||
    intentos.length !== lista.length ||
    intentos.length >= max ||
    !intentos.every((x) => typeof x === 'string' && reCifras.test(x)) ||
    !lista.every((p) => pistaValida(p, longitud)) ||
    typeof notas !== 'string' ||
    !RE_NOTAS.test(notas)
  ) {
    return nueva;
  }
  return { ...nueva, intentos: [...intentos], pistas: lista.map((p) => [...p]), notas };
}

export function cicloNota(c) {
  return c === '0' ? '1' : c === '1' ? '2' : '0';
}

function enJuego(caja) {
  return esObjeto(caja) && caja.animacion === null && caja.final === null;
}

// Descifra, recorta al modo, calcula pistas y decide final y animación.
// null si el bloque no se descifra. El código solo se devuelve con final.
export function aplicarIntento(caja, { clave, bloque, n } = {}) {
  if (!enJuego(caja) || typeof caja.entrada !== 'string' || caja.entrada.length !== caja.longitud) return caja;
  const completo = desofuscarCodigo(bloque, clave, n);
  const codigo = codigoDeModo(completo, caja.modo);
  if (codigo === null || codigo.length !== caja.longitud) return null;
  const p = pistas(codigo, caja.entrada);
  const intentos = [...caja.intentos, caja.entrada];
  const lista = [...caja.pistas, [p.exactas, p.desplazadas, p.ausentes]];
  const siguiente = { ...caja, intentos, pistas: lista, entrada: '' };
  if (p.exactas === caja.longitud) return { ...siguiente, final: 'abierta', animacion: 'abierta', codigo };
  if (intentos.length >= caja.max) return { ...siguiente, final: 'bloqueada', animacion: 'bloqueada', codigo };
  return { ...siguiente, animacion: 'fallo' };
}

// Eventos CAJA_* y FIN_ANIMACION sobre el subobjeto caja [15.4.3].
export function transicionCaja(caja, evento, datos = {}) {
  if (!esObjeto(caja) || !esObjeto(evento)) return caja;
  switch (evento.tipo) {
    case 'FIN_ANIMACION':
      return caja.animacion !== null ? { ...caja, animacion: null } : caja;
    case 'CAJA_CIFRA': {
      const { cifra } = evento;
      if (!enJuego(caja) || typeof cifra !== 'string' || !/^\d$/.test(cifra)) return caja;
      if (caja.notasActivas) {
        const i = Number(cifra);
        return { ...caja, notas: caja.notas.slice(0, i) + cicloNota(caja.notas[i]) + caja.notas.slice(i + 1) };
      }
      return caja.entrada.length < caja.longitud ? { ...caja, entrada: caja.entrada + cifra } : caja;
    }
    case 'CAJA_BORRAR':
      if (!enJuego(caja) || caja.entrada === '') return caja;
      return { ...caja, entrada: caja.entrada.slice(0, -1) };
    case 'CAJA_NOTAS':
      if (!enJuego(caja)) return caja;
      return { ...caja, notasActivas: !caja.notasActivas };
    case 'CAJA_PROBAR':
      if (!enJuego(caja) || caja.entrada.length !== caja.longitud) return caja;
      return aplicarIntento(caja, datos);
    default:
      return caja;
  }
}

// ---- Resultado y estadísticas ----
export function intentoVisible(caja) {
  if (caja.final !== null) return caja.intentos.length;
  return Math.min(caja.intentos.length + 1, caja.max);
}

export function fraseCaja({ final, usados, max }) {
  if (final !== 'abierta') return 5;
  if (usados === 1) return 0;
  if (usados === max) return 4;
  if (usados <= 3) return 1;
  if (usados <= 5) return 2;
  return 3;
}

export function esPlenoCaja({ final, usados }) {
  return final === 'abierta' && usados <= 2;
}

export function filaEmoji([e, d, a]) {
  return '🟢'.repeat(e) + '🟡'.repeat(d) + '⚪'.repeat(a);
}

// Acepta el objeto `partidas` del almacén (clave = fecha) o una lista.
export function estadisticasCaja(partidas) {
  const lista = Array.isArray(partidas) ? partidas : esObjeto(partidas) ? Object.values(partidas) : [];
  const terminadas = lista.filter((p) => esObjeto(p) && p.estado === 'terminada');
  const jugadas = terminadas.length;
  const abiertas = terminadas.filter((p) => p.final === 'abierta').length;
  return { jugadas, abiertas, porcentaje: jugadas === 0 ? 0 : Math.round((abiertas / jugadas) * 100) };
}
