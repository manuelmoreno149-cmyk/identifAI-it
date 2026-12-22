export const URL_ESTADISTICAS = null;

// Porcentaje de jugadores (spec 21.12 a 21.14). Sin URL de servicio (la constante de arriba, null) el juego no hace nada.
// Este módulo lo importa también el Worker (worker/src/manejador.mjs): solo funciones puras y sin DOM.
import { fechaMadrid, medianocheMadrid, sumarDias, LANZAMIENTOS } from './diario.js';

export const HOSTS_ESTADISTICAS = Object.freeze(['identifaiit.com']);
export const UMBRAL_JUGADORES = 30;
export const TIEMPO_ESTADISTICAS_MS = 4000;
export const GRACIA_MEDIANOCHE_MS = 15 * 60 * 1000;
export const VERSION_ESTADISTICAS = 1;
export const SIN_MODO = '-';
export const JUEGOS_ESTADISTICAS = Object.freeze(['imagenes', 'afirmaciones', 'caja', 'mensaje']);

// Valor máximo por juego y modo (21.13.2). Coincide con MODOS (js/juego.js) y CAJA_MODOS (js/caja.js): lo comprueba un test.
export const LIMITES_ESTADISTICAS = Object.freeze({
  imagenes: Object.freeze({ investigador: 5, normal: 5, perro: 5 }),
  afirmaciones: Object.freeze({ [SIN_MODO]: 5 }),
  caja: Object.freeze({ facil: 12, normal: 8, extremo: 6 }),
  mensaje: Object.freeze({ [SIN_MODO]: 5000 })
});

const RE_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const RE_PARTIDA = /^[A-Za-z0-9_-]{22}$/;
const CLAVES_ENVIO = ['fecha', 'juego', 'modo', 'partida', 'v', 'valor'];

const esObjeto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const esEntero = (x) => typeof x === 'number' && Number.isInteger(x);
const claveModo = (modo) => (modo === null || modo === undefined ? SIN_MODO : modo);

function fechaIsoValida(f) {
  if (typeof f !== 'string' || !RE_FECHA.test(f)) return false;
  try {
    return sumarDias(f, 0) === f;
  } catch {
    return false;
  }
}

// Máximo del juego y modo, o null si el par no existe. `modo` null/undefined = sin modo.
export function maximoEstadistica(juego, modo) {
  if (typeof juego !== 'string' || !Object.hasOwn(LIMITES_ESTADISTICAS, juego)) return null;
  const m = claveModo(modo);
  if (typeof m !== 'string') return null;
  const tabla = LIMITES_ESTADISTICAS[juego];
  return Object.hasOwn(tabla, m) ? tabla[m] : null;
}

// ---- Valor de una partida: mayor = mejor (21.13.2) ----
// imagenes / afirmaciones: {aciertos}; caja: {final: 'abierta'|'bloqueada', usados}; mensaje: {total}.
export function valorEstadistica(juego, modo, datos) {
  const max = maximoEstadistica(juego, modo);
  if (max === null) throw new TypeError('Juego o modo no válido.');
  if (!esObjeto(datos)) throw new TypeError('Faltan los datos de la partida.');
  let valor;
  if (juego === 'caja') {
    if (datos.final === 'bloqueada') valor = 0;
    else if (datos.final === 'abierta' && esEntero(datos.usados) && datos.usados >= 1 && datos.usados <= max) valor = max + 1 - datos.usados;
    else throw new TypeError('Partida de la caja no válida.');
  } else {
    valor = juego === 'mensaje' ? datos.total : datos.aciertos;
  }
  if (!esEntero(valor) || valor < 0 || valor > max) throw new TypeError('Valor fuera de rango.');
  return valor;
}

// Pleno: 5 aciertos, caja abierta en 2 intentos o menos (valor >= max - 1), 5.000 puntos.
export function esPlenoEstadistica(juego, modo, valor) {
  const max = maximoEstadistica(juego, modo);
  if (max === null || !esEntero(valor) || valor < 0 || valor > max) return false;
  return juego === 'caja' ? valor >= max - 1 : valor === max;
}

// Valores que cuentan como pleno (para sumar `plenos` en el Worker).
export function valoresPleno(juego, modo) {
  const max = maximoEstadistica(juego, modo);
  if (max === null) return [];
  const lista = [];
  for (let v = 0; v <= max; v++) if (esPlenoEstadistica(juego, modo, v)) lista.push(v);
  return lista;
}

// ---- Validación (la usan el juego, el Worker y los tests) ----
// Campos comunes: juego, fecha (hoy en Madrid o ayer con 15 min de gracia), modo y valor. Devuelve el objeto limpio o null.
export function validarCampos({ juego, fecha, modo, valor }, ahoraMs) {
  if (!Number.isFinite(ahoraMs)) return null;
  const max = maximoEstadistica(juego, modo === undefined ? null : modo);
  if (max === null) return null;
  const sinModo = Object.hasOwn(LIMITES_ESTADISTICAS[juego], SIN_MODO);
  if (sinModo ? modo !== null && modo !== SIN_MODO : typeof modo !== 'string') return null;
  if (!esEntero(valor) || valor < 0 || valor > max) return null;
  if (!fechaIsoValida(fecha)) return null;
  const hoy = fechaMadrid(ahoraMs);
  const dentroDeGracia = ahoraMs - medianocheMadrid(hoy) < GRACIA_MEDIANOCHE_MS;
  if (fecha !== hoy && !(dentroDeGracia && fecha === sumarDias(hoy, -1))) return null;
  if (fecha < LANZAMIENTOS[juego]) return null;
  return { juego, fecha, modo: sinModo ? SIN_MODO : modo, valor };
}

// Envío del cliente: claves exactas, v === 1 y `modo` null (sin modos) o su texto. Devuelve {juego, fecha, modo, valor, partida}
// con modo '-' si el juego no tiene modos, o null.
export function validarEnvio(obj, ahoraMs) {
  if (!esObjeto(obj)) return null;
  const claves = Object.keys(obj).sort();
  if (claves.length !== CLAVES_ENVIO.length || claves.some((c, i) => c !== CLAVES_ENVIO[i])) return null;
  if (obj.v !== VERSION_ESTADISTICAS) return null;
  if (typeof obj.partida !== 'string' || !RE_PARTIDA.test(obj.partida)) return null;
  if (obj.modo === SIN_MODO) return null; // el cliente manda null; '-' es solo la forma guardada
  const campos = validarCampos(obj, ahoraMs);
  return campos === null ? null : { ...campos, partida: obj.partida };
}

// ---- Percentil (21.13.4) ----
// {n, peores, plenos} (n incluye al propio jugador) -> null | {tipo: 'pocos'} | {tipo: 'posicion', x, y}
export function posicionJugador(datos, { pleno = false } = {}) {
  if (!esObjeto(datos)) return null;
  const { n, peores, plenos } = datos;
  if (![n, peores, plenos].every((v) => esEntero(v) && v >= 0)) return null;
  if (peores >= n || plenos > n) return null;
  if (n < UMBRAL_JUGADORES) return { tipo: 'pocos' };
  const x = Math.floor((100 * peores) / n);
  const y = pleno === true ? Math.max(1, Math.round((100 * plenos) / n)) : null;
  return { tipo: 'posicion', x, y };
}

function trozos(plantilla, valores) {
  const partes = [];
  let resto = String(plantilla);
  for (;;) {
    const m = /\{(\w+)\}/.exec(resto);
    if (!m) break;
    if (m.index > 0) partes.push({ texto: resto.slice(0, m.index), cifra: false });
    partes.push({ texto: Object.hasOwn(valores, m[1]) ? String(valores[m[1]]) : m[0], cifra: Object.hasOwn(valores, m[1]) });
    resto = resto.slice(m.index + m[0].length);
  }
  if (resto) partes.push({ texto: resto, cifra: false });
  return partes;
}

// `textos` = TEXTOS[idioma].estadisticas. Devuelve [{texto, cifra}] (cifra = el número, en ámbar) o null.
export function partesPosicion(posicion, textos) {
  if (!esObjeto(posicion) || !esObjeto(textos)) return null;
  if (posicion.tipo === 'pocos') return [{ texto: textos.pocos, cifra: false }];
  if (posicion.tipo !== 'posicion' || !esEntero(posicion.x)) return null;
  const partes = trozos(textos.posicion, { x: posicion.x });
  if (esEntero(posicion.y)) partes.push({ texto: textos.separador, cifra: false }, ...trozos(textos.pleno, { y: posicion.y }));
  return partes;
}

export function textoPosicion(posicion, textos) {
  const partes = partesPosicion(posicion, textos);
  return partes === null ? null : partes.map((p) => p.texto).join('');
}

// ---- Cuándo está activo (21.13.7) ----
export function estadisticasActivas({ url = URL_ESTADISTICAS, hostname, previsualizacion = false, prueba = false, archivo = false } = {}) {
  return (
    typeof url === 'string' &&
    url !== '' &&
    HOSTS_ESTADISTICAS.includes(hostname) &&
    previsualizacion !== true &&
    prueba !== true &&
    archivo !== true
  );
}

// ---- Identificador de la partida (22 caracteres base64url, 16 bytes; DP-216: nunca del dispositivo) ----
export function nuevoIdPartida(rellenar = (b) => globalThis.crypto.getRandomValues(b)) {
  const bytes = rellenar(new Uint8Array(16));
  let binario = '';
  for (const b of bytes) binario += String.fromCharCode(b);
  return globalThis.btoa(binario).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// ---- Peticiones: nunca lanzan, null ante cualquier fallo ----
const OPCIONES_COMUNES = Object.freeze({ credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' });

async function conTiempo(tiempoMs, hacer) {
  const control = typeof AbortController === 'function' ? new AbortController() : null;
  let reloj = null;
  const limite = new Promise((resolver) => {
    reloj = setTimeout(() => {
      control?.abort();
      resolver(null);
    }, tiempoMs);
  });
  try {
    return await Promise.race([hacer(control?.signal).catch(() => null), limite]);
  } finally {
    clearTimeout(reloj);
  }
}

async function leerJson(respuesta) {
  if (!respuesta || respuesta.ok !== true) return null;
  try {
    return await respuesta.json();
  } catch {
    return null;
  }
}

function respuestaValida(obj, conEstado) {
  if (!esObjeto(obj)) return null;
  const { n, peores, plenos } = obj;
  if (![n, peores, plenos].every((v) => esEntero(v) && v >= 0) || peores > n || plenos > n) return null;
  const limpia = { n, peores, plenos };
  if (conEstado) {
    if (obj.estado !== 'nuevo' && obj.estado !== 'repetido') return null;
    limpia.estado = obj.estado;
    if (obj.estado === 'repetido' && typeof obj.modo === 'string' && esEntero(obj.valor)) {
      limpia.modo = obj.modo;
      limpia.valor = obj.valor;
    }
  }
  return limpia;
}

const sinBarra = (url) => String(url).replace(/\/+$/, '');

// POST /v1/resultado. `envio` = {juego, fecha, modo, valor, partida} (modo null si el juego no tiene modos).
export async function enviarResultado({ url = URL_ESTADISTICAS, envio, pedir = globalThis.fetch, tiempoMs = TIEMPO_ESTADISTICAS_MS } = {}) {
  try {
    if (typeof url !== 'string' || typeof pedir !== 'function' || !esObjeto(envio)) return null;
    const cuerpo = JSON.stringify({
      v: VERSION_ESTADISTICAS,
      juego: envio.juego,
      fecha: envio.fecha,
      modo: envio.modo === SIN_MODO ? null : (envio.modo ?? null),
      valor: envio.valor,
      partida: envio.partida
    });
    const obj = await conTiempo(tiempoMs, async (signal) =>
      leerJson(
        await pedir(`${sinBarra(url)}/v1/resultado`, {
          ...OPCIONES_COMUNES,
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
          body: cuerpo,
          signal
        })
      )
    );
    return respuestaValida(obj, true);
  } catch {
    return null;
  }
}

// GET /v1/percentil. Devuelve {n, peores, plenos} o null.
export async function pedirPercentil({ url = URL_ESTADISTICAS, juego, fecha, modo, valor, pedir = globalThis.fetch, tiempoMs = TIEMPO_ESTADISTICAS_MS } = {}) {
  try {
    if (typeof url !== 'string' || typeof pedir !== 'function') return null;
    const consulta = new URLSearchParams({ juego: String(juego), fecha: String(fecha), modo: claveModo(modo), valor: String(valor) });
    const obj = await conTiempo(tiempoMs, async (signal) =>
      leerJson(await pedir(`${sinBarra(url)}/v1/percentil?${consulta}`, { ...OPCIONES_COMUNES, method: 'GET', signal }))
    );
    return respuestaValida(obj, false);
  } catch {
    return null;
  }
}

// ---- Estado de envío dentro del registro de la partida (campo `est`, DP-216; sin clave propia) ----
// pendiente: {estado, id, modo, valor} (el id solo vive hasta la confirmación, para reintentar sin duplicar);
// enviado: {estado, modo, valor}. Devuelve la copia limpia o null.
export function normalizarEst(e, juego) {
  if (!esObjeto(e)) return null;
  const max = maximoEstadistica(juego, e.modo === SIN_MODO ? null : e.modo);
  if (max === null || !esEntero(e.valor) || e.valor < 0 || e.valor > max) return null;
  if (e.estado === 'enviado') return { estado: 'enviado', modo: e.modo, valor: e.valor };
  if (e.estado === 'pendiente' && typeof e.id === 'string' && RE_PARTIDA.test(e.id)) return { estado: 'pendiente', id: e.id, modo: e.modo, valor: e.valor };
  return null;
}

// ---- Servicio del juego ----
// `activa` lo decide estadisticasActivas una vez. Si es falsa, ningún método hace nada (ni crea el id ni pide nada).
// `partidas` = {leer(juego, fecha) -> est | null, escribir(juego, fecha, est) -> boolean}: el registro de la propia partida
// (sin escribirlo no se envía, 21.13.6). Nunca lanzan.
export function crearEstadisticas({
  activa = false,
  url = URL_ESTADISTICAS,
  partidas,
  pedir = globalThis.fetch,
  ahora = () => Date.now(),
  tiempoMs = TIEMPO_ESTADISTICAS_MS,
  rellenar
} = {}) {
  const enVuelo = new Map();
  const clave = (juego, fecha) => `${juego}|${fecha}`;

  const leer = (juego, fecha) => {
    try {
      return normalizarEst(partidas.leer(juego, fecha), juego);
    } catch {
      return null;
    }
  };

  const resultado = (entrada, respuesta, juego) => {
    const modo = respuesta.modo ?? entrada.modo;
    const valor = respuesta.valor ?? entrada.valor;
    return { posicion: posicionJugador(respuesta, { pleno: esPlenoEstadistica(juego, modo === SIN_MODO ? null : modo, valor) }) };
  };

  async function enviar(juego, fecha, entrada) {
    const respuesta = await enviarResultado({
      url,
      envio: { juego, fecha, modo: entrada.modo === SIN_MODO ? null : entrada.modo, valor: entrada.valor, partida: entrada.id },
      pedir,
      tiempoMs
    });
    if (respuesta === null) return null;
    try {
      partidas.escribir(juego, fecha, { estado: 'enviado', modo: entrada.modo, valor: entrada.valor }); // el id se olvida
    } catch {
      // ya está contado en el servidor; sin escribir solo se repetiría el POST (el servidor lo ignora)
    }
    return resultado(entrada, respuesta, juego);
  }

  const api = {
    // Apunta `pendiente` (con su id) en la partida y manda el POST sin esperar. Devuelve la promesa (resultado o null) o null.
    terminar({ juego, fecha, modo = null, valor }) {
      try {
        if (!activa || typeof partidas?.leer !== 'function' || typeof partidas?.escribir !== 'function') return null;
        const campos = validarCampos({ juego, fecha, modo, valor }, ahora());
        if (campos === null) return null;
        const k = clave(juego, fecha);
        if (enVuelo.has(k)) return enVuelo.get(k);
        if (leer(juego, fecha)) return api.mostrar({ juego, fecha });
        const entrada = { estado: 'pendiente', id: nuevoIdPartida(rellenar), modo: campos.modo, valor };
        if (partidas.escribir(juego, fecha, entrada) !== true) return null; // sin guardar no se envía
        const promesa = enviar(juego, fecha, entrada).finally(() => enVuelo.delete(k));
        enVuelo.set(k, promesa);
        return promesa;
      } catch {
        return null;
      }
    },

    // Al pintar resultado o ya-jugado de hoy: reintenta el POST (pendiente) o consulta (enviado). Una promesa o null.
    mostrar({ juego, fecha }) {
      try {
        if (!activa || typeof partidas?.leer !== 'function') return null;
        const k = clave(juego, fecha);
        if (enVuelo.has(k)) return enVuelo.get(k);
        const entrada = leer(juego, fecha);
        if (!entrada) return null;
        if (!validarCampos({ juego, fecha, modo: entrada.modo === SIN_MODO ? null : entrada.modo, valor: entrada.valor }, ahora())) {
          // Fuera de plazo (más de 15 min tras la medianoche): solo se consulta si ya se envió.
          if (entrada.estado !== 'enviado') return null;
        }
        const hacer =
          entrada.estado === 'pendiente'
            ? enviar(juego, fecha, entrada)
            : pedirPercentil({ url, juego, fecha, modo: entrada.modo, valor: entrada.valor, pedir, tiempoMs }).then((r) => (r === null ? null : resultado(entrada, r, juego)));
        const promesa = hacer.finally(() => enVuelo.delete(k));
        enVuelo.set(k, promesa);
        return promesa;
      } catch {
        return null;
      }
    }
  };
  return api;
}
