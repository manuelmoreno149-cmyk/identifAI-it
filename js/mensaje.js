// Mensaje interceptado (spec 17.4): funciones puras de geodesia, puntuación, ofuscación y validación.
// Sin DOM ni red. Las usan el juego (fase 2) y las herramientas.

import { ofuscarBloque, desofuscarBloque, desdeRaiz, HOSTS_LOCALES, fechaPrevisualizada } from './diario.js';

export const RADIO_TIERRA_KM = 6371.0088;
export const DISTANCIA_CERO_KM = 4000;
export const PUNTOS_MAX = 1000;
export const MENSAJE_TEXTO_BLOQUE = 1536;
export const MENSAJE_FICHA_BLOQUE = 1024;
export const MENSAJE_TRADUCCION_BLOQUE = 1536;
export const TRADUCCION_MAX_GRAFEMAS = 400;
export const TRADUCCION_FRASE_MAX_GRAFEMAS = 300;
export const MENSAJE_TEXTO_MIN_GRAFEMAS = 60;
export const MENSAJE_TEXTO_MAX_GRAFEMAS = 250;
export const ID_FUENTE = /^[a-z0-9]{10}$/;
// Pista «Zona de búsqueda» (spec 21.3): círculo de 2.000 km cuyo centro está a lo sumo al 60 % del radio del origen.
export const MENSAJE_PISTA_BLOQUE = 48;
export const PISTA_RADIO_KM = 2000;
export const PISTA_DESPLAZAMIENTO_MAX_KM = 1200;

const RAD = Math.PI / 180;

// ---------- Geodesia ----------

export function normalizarLon(lon) {
  return ((((lon + 180) % 360) + 360) % 360) - 180;
}

// Puntos {lat, lon} en grados. Haversine.
export function distanciaKm(a, b) {
  const sLat = Math.sin(((b.lat - a.lat) * RAD) / 2);
  const sLon = Math.sin(((b.lon - a.lon) * RAD) / 2);
  const h = sLat * sLat + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * sLon * sLon;
  return 2 * RADIO_TIERRA_KM * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
}

const vector = ({ lat, lon }) => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)];
const escalar = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vectorial = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const modulo = (a) => Math.hypot(a[0], a[1], a[2]);

// Distancia de p al arco de círculo máximo a-b.
export function distanciaArcoKm(p, a, b) {
  if (distanciaKm(a, b) < 1e-9) return distanciaKm(p, a);
  const extremos = () => Math.min(distanciaKm(p, a), distanciaKm(p, b));
  const va = vector(a);
  const vb = vector(b);
  const vp = vector(p);
  let n = vectorial(va, vb);
  const mn = modulo(n);
  if (mn < 1e-12) return extremos();
  n = [n[0] / mn, n[1] / mn, n[2] / mn];
  const pn = escalar(vp, n);
  let c = [vp[0] - pn * n[0], vp[1] - pn * n[1], vp[2] - pn * n[2]];
  const mc = modulo(c);
  if (mc < 1e-12) return extremos();
  c = [c[0] / mc, c[1] / mc, c[2] / mc];
  if (escalar(vectorial(va, c), n) >= 0 && escalar(vectorial(c, vb), n) >= 0) {
    return RADIO_TIERRA_KM * Math.asin(Math.min(1, Math.abs(pn)));
  }
  return extremos();
}

// Par-impar plano en (lon, lat) sobre todos los anillos (exterior y huecos). Anillos de pares [lon, lat].
export function dentroDePoligono(p, poligono) {
  const x = normalizarLon(p.lon);
  const y = p.lat;
  let dentro = false;
  for (const anillo of poligono) {
    for (let k = 0, j = anillo.length - 1; k < anillo.length; j = k++) {
      const [xa, ya] = anillo[k];
      const [xb, yb] = anillo[j];
      if (ya > y !== yb > y && x < ((xb - xa) * (y - ya)) / (yb - ya) + xa) dentro = !dentro;
    }
  }
  return dentro;
}

export function distanciaPoligonoKm(p, poligono) {
  if (dentroDePoligono(p, poligono)) return 0;
  let minima = Infinity;
  for (const anillo of poligono) {
    for (let k = 0, j = anillo.length - 1; k < anillo.length; j = k++) {
      const [xa, ya] = anillo[j];
      const [xb, yb] = anillo[k];
      if (Math.abs(ya) === 90 && Math.abs(yb) === 90) continue; // borde degenerado en el polo
      const tramos = Math.max(1, Math.ceil(Math.max(Math.abs(xb - xa), Math.abs(yb - ya))));
      let previo = { lon: xa, lat: ya };
      for (let t = 1; t <= tramos; t++) {
        const actual = { lon: xa + ((xb - xa) * t) / tramos, lat: ya + ((yb - ya) * t) / tramos };
        const d = distanciaArcoKm(p, previo, actual);
        if (d < minima) minima = d;
        previo = actual;
      }
    }
  }
  return minima;
}

export function distanciaCirculoKm(p, [lat, lon, r]) {
  return Math.max(0, distanciaKm(p, { lat, lon }) - r);
}

// Mapa publicado (17.2.4) -> Map código -> polígonos con anillos de pares [lon, lat] en grados.
export function decodificarMapa(mapa) {
  const salida = new Map();
  for (const [codigo, poligonos] of Object.entries(mapa.paises)) {
    salida.set(
      codigo,
      poligonos.map((poligono) =>
        poligono.map((anillo) => {
          const puntos = [];
          let x = 0;
          let y = 0;
          for (let k = 0; k < anillo.length; k += 2) {
            x += anillo[k];
            y += anillo[k + 1];
            puntos.push([x / mapa.escala, y / mapa.escala]);
          }
          return puntos;
        })
      )
    );
  }
  return salida;
}

// ---------- Puntuación ----------

export function distanciaZonasKm(p, ficha, paises) {
  let minima = Infinity;
  for (const circulo of ficha.c) minima = Math.min(minima, distanciaCirculoKm(p, circulo));
  for (const codigo of ficha.p) {
    const poligonos = paises.get(codigo);
    if (!poligonos) throw new TypeError('Zona con un país que no está en el mapa.');
    for (const poligono of poligonos) {
      if (minima === 0) break;
      minima = Math.min(minima, distanciaPoligonoKm(p, poligono));
    }
  }
  return minima;
}

export function puntosPorDistancia(d) {
  if (typeof d !== 'number' || Number.isNaN(d) || d < 0) throw new TypeError('La distancia debe ser un número mayor o igual que 0.');
  return Math.round(PUNTOS_MAX * Math.max(0, 1 - d / DISTANCIA_CERO_KM));
}

const puntoValido = (r) => Number.isFinite(r.lat) && Number.isFinite(r.lon) && Math.abs(r.lat) <= 90;

export function puntuarMensaje({ ficha, respuesta, paises } = {}) {
  if (!ficha || (ficha.t !== 0 && ficha.t !== 1)) throw new TypeError('Ficha no válida.');
  if (!respuesta || (respuesta.tipo !== 'sello' && respuesta.tipo !== 'punto')) throw new TypeError('Respuesta no válida.');
  if (respuesta.tipo === 'punto' && !puntoValido(respuesta)) throw new TypeError('Punto no válido.');
  if (ficha.t === 1) return respuesta.tipo === 'sello' ? PUNTOS_MAX : 0;
  if (respuesta.tipo === 'sello') return 0;
  if (!Array.isArray(ficha.p) || !Array.isArray(ficha.c) || !(paises instanceof Map)) throw new TypeError('Zonas no válidas.');
  return puntosPorDistancia(distanciaZonasKm(respuesta, ficha, paises));
}

// ---------- Validación [17.2] ----------

const ID_UDHR = /^[A-Za-z0-9_-]{2,40}$/;
const ISO3 = /^[a-z]{3}$/;
const ALFABETO = /^[A-Z][a-z]{3}$/;
const PAIS = /^[A-Z]{2}$/;
const BASE64_TEXTO = /^[A-Za-z0-9+/]{2048}$/;
const BASE64_TRADUCCION = /^[A-Za-z0-9+/]{2048}$/;
const TRADUCCION_MAX_BYTES = MENSAJE_TRADUCCION_BLOQUE - 2;
const LENGUA_DESTINO_ISO = Object.freeze({ en: 'eng', es: 'spa' });
const BASE64_PISTA = /^[A-Za-z0-9+/]{64}$/;
const BASE64_FICHA = /^[A-Za-z0-9+/]{1366}==$/;
const CLAVE = /^[A-Za-z0-9+/]{8}$/;
const TEXTO_MAX_BYTES = 1524;
const FICHA_MAX_BYTES = MENSAJE_FICHA_BLOQUE - 2;
// Versión 1 (UDHR): traducción `u` y artículo. Versión 2 (Tatoeba): `s`, las frases [id, autor, CC0].
const CLAVES_FICHA = {
  1: ['v', 't', 'i', 'u', 'art', 'l', 'a', 'p', 'c', 'x', 'm'],
  2: ['v', 't', 'i', 's', 'l', 'a', 'p', 'c', 'x', 'm']
};
const AUTOR = /^[A-Za-z0-9_.-]{1,40}$/;

const fraseValida = (s) => Array.isArray(s) && s.length === 3 && Number.isInteger(s[0]) && s[0] >= 1 && typeof s[1] === 'string' && AUTOR.test(s[1]) && (s[2] === 0 || s[2] === 1);

let segmentador = null;

// Número de grafemas de un texto.
export function contarGrafemas(texto) {
  segmentador ??= new Intl.Segmenter('und', { granularity: 'grapheme' });
  let n = 0;
  for (const _ of segmentador.segment(texto)) n++;
  return n;
}

const esObjeto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const clavesExactas = (obj, claves) => {
  const k = Object.keys(obj);
  return k.length === claves.length && claves.every((c) => Object.hasOwn(obj, c));
};
const bytesDe = (texto) => new TextEncoder().encode(texto);

export function textoMensajeValido(texto) {
  if (typeof texto !== 'string' || texto !== texto.normalize('NFC')) return false;
  if (/[\n\r\u000b\u000c\u0085\u2028\u2029]/.test(texto) || bytesDe(texto).length > TEXTO_MAX_BYTES) return false;
  const n = contarGrafemas(texto);
  return n >= MENSAJE_TEXTO_MIN_GRAFEMAS && n <= MENSAJE_TEXTO_MAX_GRAFEMAS;
}

const nombresValidos = (x, max) =>
  esObjeto(x) && clavesExactas(x, ['en', 'es']) && ['en', 'es'].every((i) => typeof x[i] === 'string' && x[i].length > 0 && Array.from(x[i]).length <= max);

const dosDecimales = (x) => Number.isFinite(x) && Math.abs(x * 100 - Math.round(x * 100)) < 1e-6;

function circuloValido(c) {
  if (!Array.isArray(c) || c.length !== 3) return false;
  const [lat, lon, r] = c;
  return dosDecimales(lat) && Math.abs(lat) <= 90 && dosDecimales(lon) && Math.abs(lon) <= 180 && Number.isInteger(r) && r >= 1 && r <= 2000;
}

const sinRepetidos = (lista) => new Set(lista).size === lista.length;

export function fichaMensajeValida(f) {
  if (!esObjeto(f) || (f.v !== 1 && f.v !== 2) || !clavesExactas(f, CLAVES_FICHA[f.v])) return false;
  if (typeof f.a !== 'string' || !ALFABETO.test(f.a)) return false;
  if (!Array.isArray(f.p) || !f.p.every((c, k) => typeof c === 'string' && PAIS.test(c) && (k === 0 || f.p[k - 1] < c))) return false;
  if (!Array.isArray(f.c) || f.c.length > 3 || !f.c.every(circuloValido)) return false;
  if (f.t === 0) {
    if (typeof f.i !== 'string' || !ISO3.test(f.i) || !nombresValidos(f.l, 60)) return false;
    if (f.v === 1) {
      if (typeof f.u !== 'string' || !ID_UDHR.test(f.u) || !Number.isInteger(f.art) || f.art < 1 || f.art > 30) return false;
    } else if (!Array.isArray(f.s) || f.s.length < 1 || f.s.length > 5 || !f.s.every(fraseValida) || !sinRepetidos(f.s.map((s) => s[0]))) return false;
    if (f.x !== null || f.m !== null || f.p.length + f.c.length < 1) return false;
  } else if (f.t === 1) {
    if (f.i !== null || (f.v === 1 ? f.u !== null || f.art !== null : f.s !== null) || f.l !== null || f.p.length !== 0 || f.c.length !== 0) return false;
    if (!nombresValidos(f.x, 300)) return false;
    if (!Array.isArray(f.m) || f.m.length < 1 || f.m.length > 4 || !f.m.every((i) => typeof i === 'string' && ISO3.test(i)) || !sinRepetidos(f.m)) return false;
  } else return false;
  return bytesDe(JSON.stringify(f)).length <= FICHA_MAX_BYTES;
}

export function validarMapa(obj) {
  if (!esObjeto(obj) || !clavesExactas(obj, ['version', 'fuente', 'escala', 'paises'])) return false;
  if (obj.version !== 1 || obj.escala !== 100 || typeof obj.fuente !== 'string' || obj.fuente === '' || !esObjeto(obj.paises)) return false;
  const codigos = Object.keys(obj.paises);
  if (codigos.length === 0) return false;
  return codigos.every((codigo, k) => {
    if (!PAIS.test(codigo) || (k > 0 && codigos[k - 1] >= codigo)) return false;
    const poligonos = obj.paises[codigo];
    return Array.isArray(poligonos) && poligonos.length > 0 && poligonos.every((pol) => Array.isArray(pol) && pol.length > 0 && pol.every(anilloValido));
  });
}

function anilloValido(anillo) {
  if (!Array.isArray(anillo) || anillo.length < 6 || anillo.length % 2 !== 0 || !anillo.every(Number.isInteger)) return false;
  const puntos = [];
  let x = 0;
  let y = 0;
  for (let k = 0; k < anillo.length; k += 2) {
    x += anillo[k];
    y += anillo[k + 1];
    if (Math.abs(x) > 18000 || Math.abs(y) > 9000) return false;
    puntos.push([x, y]);
  }
  // Ningún borde (incluido el de cierre) cruza el antimeridiano, salvo el borde degenerado en un polo.
  return puntos.every(([xb, yb], k) => {
    const [xa, ya] = puntos[k === 0 ? puntos.length - 1 : k - 1];
    return Math.abs(xb - xa) <= 18000 || (Math.abs(ya) === 9000 && Math.abs(yb) === 9000);
  });
}

// Versión 2 (días heredados, sin pista) o versión 3 (con `pistas`, 21.2.4).
export function validarDiaMensajes(obj, n) {
  if (!esObjeto(obj)) return false;
  const v3 = obj.version === 3;
  if (!clavesExactas(obj, v3 ? ['version', 'n', 'clave', 'textos', 'fichas', 'traducciones', 'pistas'] : ['version', 'n', 'clave', 'textos', 'fichas', 'traducciones'])) return false;
  if ((obj.version !== 2 && !v3) || !Number.isInteger(obj.n) || obj.n < 1 || (n !== undefined && obj.n !== n)) return false;
  if (typeof obj.clave !== 'string' || !CLAVE.test(obj.clave)) return false;
  const cinco = (lista, formato) => Array.isArray(lista) && lista.length === 5 && lista.every((b) => typeof b === 'string' && formato.test(b));
  return cinco(obj.textos, BASE64_TEXTO) && cinco(obj.fichas, BASE64_FICHA) && cinco(obj.traducciones, BASE64_TRADUCCION) && (!v3 || cinco(obj.pistas, BASE64_PISTA));
}

// ---------- Pista [21.3.3] ----------

export const PISTA_EJEMPLO = Object.freeze({ v: 1, c: Object.freeze([48.17, 16.42]), r: PISTA_RADIO_KM });

// {v: 1, c: [lat, lon], r: 2000}: claves exactas, 2 decimales como máximo, -180 <= lon < 180.
export function pistaMensajeValida(p) {
  if (!esObjeto(p) || !clavesExactas(p, ['v', 'c', 'r']) || p.v !== 1 || p.r !== PISTA_RADIO_KM) return false;
  if (!Array.isArray(p.c) || p.c.length !== 2) return false;
  const [lat, lon] = p.c;
  return dosDecimales(lat) && Math.abs(lat) <= 90 && dosDecimales(lon) && lon >= -180 && lon < 180;
}

// La pista corresponde a la ficha: ficha real con origen (c[0], Glottolog) a lo sumo a 0,6 r + 1 km del centro. Falso si
// alguna de las dos no es válida. Solo herramientas y validar.
export function pistaCorresponde(p, ficha) {
  if (!pistaMensajeValida(p) || !fichaMensajeValida(ficha) || ficha.t !== 0 || ficha.c.length < 1) return false;
  const origen = { lat: ficha.c[0][0], lon: ficha.c[0][1] };
  return distanciaKm({ lat: p.c[0], lon: p.c[1] }, origen) <= 0.6 * p.r + 1;
}

export function rutaMensajes(n) {
  return Number.isInteger(n) && n >= 1 && n <= 99999 ? `data/mensajes/${n}.json` : null;
}

export function rutaFuenteMensaje(id) {
  return typeof id === 'string' && ID_FUENTE.test(id) ? `fonts/mensajes/${id}.woff2` : null;
}

// ---------- Traducción [18c.3.2 y 18d.4] ----------

// Una entrada [texto, id, autor, cc0, via] de la lengua `clave` (en o es).
function entradaTraduccionValida(e, clave) {
  if (!Array.isArray(e) || e.length !== 5) return false;
  const [texto, id, autor, cc0, via] = e;
  if (typeof texto !== 'string' || texto !== texto.normalize('NFC') || texto !== texto.trim() || /[\p{Cc}\u2028\u2029]/u.test(texto)) return false;
  const n = contarGrafemas(texto);
  if (n < 1 || n > TRADUCCION_FRASE_MAX_GRAFEMAS || !Number.isInteger(id) || id < 1 || typeof autor !== 'string' || !AUTOR.test(autor) || (cc0 !== 0 && cc0 !== 1)) return false;
  if (via === null) return true;
  return Array.isArray(via) && via.length === 2 && typeof via[0] === 'string' && ISO3.test(via[0]) && via[0] !== LENGUA_DESTINO_ISO[clave] && Number.isInteger(via[1]) && via[1] >= 1;
}

const listaTraduccionValida = (lista, clave) =>
  lista === null ||
  (Array.isArray(lista) &&
    lista.length >= 1 &&
    lista.length <= 5 &&
    lista.every((e) => entradaTraduccionValida(e, clave)) &&
    sinRepetidos(lista.map((e) => e[1])) &&
    contarGrafemas(lista.map((e) => e[0]).join(' ')) <= TRADUCCION_MAX_GRAFEMAS);

// Traducción de un mensaje: {v: 1, en, es}, cada lengua null o de 1 a 5 entradas (si las dos son listas, de la misma longitud).
export function traduccionMensajeValida(tr) {
  if (!esObjeto(tr) || !clavesExactas(tr, ['v', 'en', 'es']) || tr.v !== 1) return false;
  if (!listaTraduccionValida(tr.en, 'en') || !listaTraduccionValida(tr.es, 'es')) return false;
  if (tr.en !== null && tr.es !== null && tr.en.length !== tr.es.length) return false;
  return bytesDe(JSON.stringify(tr)).length <= TRADUCCION_MAX_BYTES;
}

// La traducción corresponde a la ficha (18d.4): falso si alguna de las dos no es válida.
export function traduccionCorresponde(tr, ficha) {
  if (!traduccionMensajeValida(tr) || !fichaMensajeValida(ficha)) return false;
  if (ficha.t === 1 || ficha.v === 1) return tr.en === null && tr.es === null;
  if (ficha.i === 'eng' && tr.en !== null) return false;
  if (ficha.i === 'spa' && tr.es !== null) return false;
  const ids = new Set(ficha.s.map((s) => s[0]));
  return ['en', 'es'].every((x) => tr[x] === null || (tr[x].length === ficha.s.length && tr[x].every((e) => !ids.has(e[1]))));
}

// ---------- Ofuscación [17.2.2] ----------

const semilla = (clave, n, i, uso) => `${clave}|${n}|${i}|${uso}`;
const utf8 = (bytes) => new TextDecoder('utf-8', { fatal: true }).decode(bytes);

export function ofuscarTextoMensaje({ fuente, texto } = {}, clave, n, i, aleatorio) {
  if (typeof fuente !== 'string' || !ID_FUENTE.test(fuente) || !textoMensajeValido(texto)) {
    throw new TypeError('Texto de mensaje no válido.');
  }
  return ofuscarBloque(bytesDe(fuente + texto), semilla(clave, n, i, 'mensaje-texto'), MENSAJE_TEXTO_BLOQUE, aleatorio);
}

// Nunca lanza.
export function desofuscarTextoMensaje(cadena, clave, n, i) {
  try {
    const bytes = desofuscarBloque(cadena, semilla(clave, n, i, 'mensaje-texto'), MENSAJE_TEXTO_BLOQUE);
    if (bytes === null || bytes.length < 10) return null;
    const fuente = utf8(bytes.subarray(0, 10));
    const texto = utf8(bytes.subarray(10));
    return ID_FUENTE.test(fuente) && textoMensajeValido(texto) ? { fuente, texto } : null;
  } catch {
    return null;
  }
}

export function ofuscarFichaMensaje(ficha, clave, n, i, aleatorio) {
  if (!fichaMensajeValida(ficha)) throw new TypeError('Ficha de mensaje no válida.');
  return ofuscarBloque(bytesDe(JSON.stringify(ficha)), semilla(clave, n, i, 'mensaje-ficha'), MENSAJE_FICHA_BLOQUE, aleatorio);
}

// Nunca lanza.
export function desofuscarFichaMensaje(cadena, clave, n, i) {
  try {
    const bytes = desofuscarBloque(cadena, semilla(clave, n, i, 'mensaje-ficha'), MENSAJE_FICHA_BLOQUE);
    if (bytes === null) return null;
    const ficha = JSON.parse(utf8(bytes));
    return fichaMensajeValida(ficha) ? ficha : null;
  } catch {
    return null;
  }
}

export function ofuscarPistaMensaje(pista, clave, n, i, aleatorio) {
  if (!pistaMensajeValida(pista)) throw new TypeError('Pista de mensaje no válida.');
  return ofuscarBloque(bytesDe(JSON.stringify({ v: pista.v, c: [pista.c[0], pista.c[1]], r: pista.r })), semilla(clave, n, i, 'mensaje-pista'), MENSAJE_PISTA_BLOQUE, aleatorio);
}

// Nunca lanza.
export function desofuscarPistaMensaje(cadena, clave, n, i) {
  try {
    const bytes = desofuscarBloque(cadena, semilla(clave, n, i, 'mensaje-pista'), MENSAJE_PISTA_BLOQUE);
    if (bytes === null) return null;
    const pista = JSON.parse(utf8(bytes));
    return pistaMensajeValida(pista) ? pista : null;
  } catch {
    return null;
  }
}

// ---------- Interfaz (spec 18.4.1): funciones puras de la fase 2 ----------

// Únicos destinos externos de js/ [18.10.1]: los enlaces del crédito, creados tras responder.
export const URL_TATOEBA_FRASE = 'https://tatoeba.org/en/sentences/show/';
export const URL_CC_BY_2_FR = 'https://creativecommons.org/licenses/by/2.0/fr/';
export const URL_CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/';

export const PRUEBA_MENSAJE = Object.freeze({ lanzamiento: '2026-12-21', dias: 7, carpeta: 'capturas/mensajes/ejemplo/' });

// Prueba local [18.1.2]: solo en un host local, con ?probar=mensaje y sin lanzamiento. Si no, null.
export function pruebaMensaje(search, hostname, lanzado) {
  try {
    if (lanzado !== false || !HOSTS_LOCALES.includes(hostname)) return null;
    if (new URLSearchParams(search).get('probar') !== 'mensaje') return null;
    const fecha = fechaPrevisualizada(search, hostname) ?? PRUEBA_MENSAJE.lanzamiento;
    return { lanzamiento: PRUEBA_MENSAJE.lanzamiento, dias: PRUEBA_MENSAJE.dias, carpeta: PRUEBA_MENSAJE.carpeta, fecha };
  } catch {
    return null;
  }
}

// ---------- Tramos, total y frases ----------

export const TRAMOS = Object.freeze({ alto: 750, medio: 250 });

const esPuntoEntero = (p) => Number.isInteger(p) && p >= 0 && p <= PUNTOS_MAX;

export function tramoPuntos(p) {
  if (!esPuntoEntero(p)) throw new TypeError('Los puntos deben ser un entero de 0 a 1000.');
  if (p >= TRAMOS.alto) return 'alto';
  return p >= TRAMOS.medio ? 'medio' : 'bajo';
}

export function totalMensaje(puntos) {
  return (Array.isArray(puntos) ? puntos : []).reduce((s, p) => s + (typeof p === 'number' ? p : 0), 0);
}

export function fraseMensaje(total) {
  if (!Number.isInteger(total) || total < 0 || total > 5 * PUNTOS_MAX) throw new RangeError('El total debe ser un entero de 0 a 5000.');
  if (total === 5000) return 5;
  if (total >= 4500) return 4;
  if (total >= 3500) return 3;
  if (total >= 2500) return 2;
  return total >= 1500 ? 1 : 0;
}

export function esPlenoMensaje(puntos) {
  return totalMensaje(puntos) === 5 * PUNTOS_MAX;
}

// ---------- Pista: puntos finales [21.6] ----------

// Mitad (redondeando hacia abajo) de los puntos base del mensaje en que se pidió la pista [DP-211].
export function puntosConPista(base, conPista) {
  if (!esPuntoEntero(base)) throw new TypeError('Los puntos base deben ser un entero de 0 a 1000.');
  if (typeof conPista !== 'boolean') throw new TypeError('conPista debe ser booleano.');
  return conPista ? Math.floor(base / 2) : base;
}

// ---------- Barra de puntos hacia 5.000 [21.8.3] ----------

export const MARCAS_BARRA = Object.freeze([1500, 2500, 3500, 4500]);
const TOTAL_BARRA = 5 * PUNTOS_MAX;

// Tramos de los mensajes respondidos, en orden: fracciones de 5.000. `pistaUsada` = posición con pista o null.
export function tramosBarra(puntos, pistaUsada = null) {
  if (!Array.isArray(puntos) || puntos.length !== 5) throw new TypeError('puntos debe tener 5 posiciones.');
  if (pistaUsada !== null && pistaUsada !== undefined && !(Number.isInteger(pistaUsada) && pistaUsada >= 0 && pistaUsada <= 4)) {
    throw new TypeError('pistaUsada debe ser null o 0..4.');
  }
  const salida = [];
  let suma = 0;
  for (let i = 0; i < 5; i++) {
    const p = puntos[i];
    if (p === null || p === undefined) break;
    if (!esPuntoEntero(p)) throw new TypeError('Los puntos deben ser enteros de 0 a 1000.');
    salida.push({ posicion: i + 1, inicio: suma / TOTAL_BARRA, ancho: p / TOTAL_BARRA, tramo: tramoPuntos(p), pista: pistaUsada === i });
    suma += p;
  }
  return salida;
}

// Umbrales de MARCAS_BARRA con antes < umbral <= despues.
export function marcasCruzadas(antes, despues) {
  return MARCAS_BARRA.filter((u) => antes < u && u <= despues);
}

// Cuántas marcas hay a lo sumo en `total` (0..4).
export function nivelBarra(total) {
  return MARCAS_BARRA.filter((u) => u <= total).length;
}

// Ease-out cúbico de la animación de la barra.
export function suavizarBarra(t) {
  const x = Math.min(1, Math.max(0, Number.isFinite(t) ? t : 0));
  return 1 - (1 - x) ** 3;
}

const EMOJI_TRAMO = { alto: '🟩', medio: '🟨', bajo: '🟥' };

export function filaMensaje(puntos) {
  return puntos.map((p) => (p === null || p === undefined ? '⬜' : EMOJI_TRAMO[tramoPuntos(p)])).join('');
}

// ---------- Puntos ----------

const redondear2 = (x) => Math.round(x * 100) / 100 + 0;

// Lo que se guarda, se puntúa y se dibuja [18.2.2].
export function redondearPunto({ lat, lon } = {}) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new TypeError('Punto no válido.');
  const la = Math.min(90, Math.max(-90, redondear2(lat)));
  let lo = redondear2(normalizarLon(redondear2(lon)));
  if (lo >= 180) lo = -180;
  return { lat: la, lon: lo };
}

const normalizarSuave = (lon) => (lon >= -180 && lon < 180 ? lon : normalizarLon(lon));
const aGrados = (v) => ({ lat: (Math.atan2(v[2], Math.hypot(v[0], v[1])) / RAD), lon: normalizarSuave(Math.atan2(v[1], v[0]) / RAD) });

// Misma geometría y mismas operaciones que distanciaArcoKm, devolviendo también el punto.
export function puntoMasCercanoArco(p, a, b) {
  const enExtremo = () => {
    const da = distanciaKm(p, a);
    const db = distanciaKm(p, b);
    const [e, km] = da <= db ? [a, da] : [b, db];
    return { punto: { lat: e.lat, lon: normalizarSuave(e.lon) }, km };
  };
  if (distanciaKm(a, b) < 1e-9) return { punto: { lat: a.lat, lon: normalizarSuave(a.lon) }, km: distanciaKm(p, a) };
  const va = vector(a);
  const vb = vector(b);
  const vp = vector(p);
  let n = vectorial(va, vb);
  const mn = modulo(n);
  if (mn < 1e-12) return enExtremo();
  n = [n[0] / mn, n[1] / mn, n[2] / mn];
  const pn = escalar(vp, n);
  let c = [vp[0] - pn * n[0], vp[1] - pn * n[1], vp[2] - pn * n[2]];
  const mc = modulo(c);
  if (mc < 1e-12) return enExtremo();
  c = [c[0] / mc, c[1] / mc, c[2] / mc];
  if (escalar(vectorial(va, c), n) >= 0 && escalar(vectorial(c, vb), n) >= 0) {
    return { punto: aGrados(c), km: RADIO_TIERRA_KM * Math.asin(Math.min(1, Math.abs(pn))) };
  }
  return enExtremo();
}

export function puntoMasCercanoPoligono(p, poligono) {
  if (dentroDePoligono(p, poligono)) return { punto: { lat: p.lat, lon: normalizarSuave(p.lon) }, km: 0, dentro: true };
  let mejor = null;
  for (const anillo of poligono) {
    for (let k = 0, j = anillo.length - 1; k < anillo.length; j = k++) {
      const [xa, ya] = anillo[j];
      const [xb, yb] = anillo[k];
      if (Math.abs(ya) === 90 && Math.abs(yb) === 90) continue;
      const tramos = Math.max(1, Math.ceil(Math.max(Math.abs(xb - xa), Math.abs(yb - ya))));
      let previo = { lon: xa, lat: ya };
      for (let t = 1; t <= tramos; t++) {
        const actual = { lon: xa + ((xb - xa) * t) / tramos, lat: ya + ((yb - ya) * t) / tramos };
        const r = puntoMasCercanoArco(p, previo, actual);
        if (mejor === null || r.km < mejor.km) mejor = r;
        previo = actual;
      }
    }
  }
  return mejor === null ? { punto: { lat: p.lat, lon: normalizarSuave(p.lon) }, km: Infinity, dentro: false } : { punto: mejor.punto, km: mejor.km, dentro: false };
}

// Punto a `km` del origen en el rumbo `rumbo` (radianes), en la esfera. Longitud sin normalizar: origen.lon + delta.
function destino(origen, rumbo, km) {
  const d = km / RADIO_TIERRA_KM;
  const f1 = origen.lat * RAD;
  const f2 = Math.asin(Math.sin(f1) * Math.cos(d) + Math.cos(f1) * Math.sin(d) * Math.cos(rumbo));
  const dl = Math.atan2(Math.sin(rumbo) * Math.sin(d) * Math.cos(f1), Math.cos(d) - Math.sin(f1) * Math.sin(f2));
  return { lat: f2 / RAD, delta: dl / RAD };
}

// Punto a `km` de `origen` con el rumbo `rumboGrados` (0 = norte, en sentido horario), longitud normalizada a [-180, 180).
export function destinoGeodesico(origen, rumboGrados, km) {
  const d = destino(origen, rumboGrados * RAD, km);
  return { lat: d.lat, lon: normalizarLon(origen.lon + d.delta) };
}

function rumboInicial(a, b) {
  const f1 = a.lat * RAD;
  const f2 = b.lat * RAD;
  const dl = (b.lon - a.lon) * RAD;
  return Math.atan2(Math.sin(dl) * Math.cos(f2), Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl));
}

export function puntoMasCercanoCirculo(p, [lat, lon, r]) {
  const centro = { lat, lon };
  const d = distanciaKm(p, centro);
  if (d <= r) return { punto: { lat: p.lat, lon: p.lon }, km: 0, dentro: true };
  const { lat: la, delta } = destino(centro, rumboInicial(centro, p), r);
  return { punto: { lat: la, lon: normalizarSuave(lon + delta) }, km: d - r, dentro: false };
}

// Mismo orden que distanciaZonasKm: primero los círculos, luego cada país y cada polígono. Gana el primero de menor km.
export function puntoMasCercanoZonas(p, ficha, paises) {
  if (ficha.c.length + ficha.p.length === 0) return null;
  let mejor = null;
  const probar = (r, zona) => {
    if (mejor === null || r.km < mejor.km) mejor = { ...r, zona };
  };
  ficha.c.forEach((circulo, indice) => probar(puntoMasCercanoCirculo(p, circulo), { tipo: 'circulo', indice }));
  for (const codigo of ficha.p) {
    const poligonos = paises.get(codigo);
    if (!poligonos) throw new TypeError('Zona con un país que no está en el mapa.');
    poligonos.forEach((poligono, indice) => probar(puntoMasCercanoPoligono(p, poligono), { tipo: 'pais', codigo, poligono: indice }));
  }
  return mejor;
}

// ---------- Figuras para dibujar la revelación ----------

// Polígono de `puntos` vértices a r km del centro; longitudes continuas (pueden salir de ±180).
export function circuloGeodesico([lat, lon, r], puntos = 64) {
  const salida = [];
  let previa = null;
  for (let k = 0; k < puntos; k++) {
    const d = destino({ lat, lon }, (2 * Math.PI * k) / puntos, r);
    let x = lon + d.delta;
    if (previa !== null) x += 360 * Math.round((previa - x) / 360);
    salida.push([x, d.lat]);
    previa = x;
  }
  return salida;
}

// puntos + 1 puntos del arco de círculo máximo a -> b, con longitudes continuas desde a.lon.
export function arcoGeodesico(a, b, puntos = 64) {
  const va = vector(a);
  const vb = vector(b);
  const omega = Math.acos(Math.min(1, Math.max(-1, escalar(va, vb))));
  const salida = [{ lat: a.lat, lon: a.lon }];
  let previa = a.lon;
  for (let k = 1; k < puntos; k++) {
    const t = k / puntos;
    let lat;
    let x;
    if (omega < 1e-12 || Math.sin(omega) < 1e-12) {
      lat = a.lat + (b.lat - a.lat) * t;
      x = a.lon + (b.lon - a.lon) * t;
    } else {
      const wa = Math.sin((1 - t) * omega) / Math.sin(omega);
      const wb = Math.sin(t * omega) / Math.sin(omega);
      const v = [wa * va[0] + wb * vb[0], wa * va[1] + wb * vb[1], wa * va[2] + wb * vb[2]];
      lat = Math.atan2(v[2], Math.hypot(v[0], v[1])) / RAD;
      x = Math.atan2(v[1], v[0]) / RAD;
    }
    x += 360 * Math.round((previa - x) / 360);
    salida.push({ lat, lon: x });
    previa = x;
  }
  salida.push({ lat: b.lat, lon: b.lon + 360 * Math.round((previa - b.lon) / 360) });
  return salida;
}

// ---------- Países para el texto de la revelación ----------

function areaDePais(poligonos) {
  let total = 0;
  for (const poligono of poligonos) {
    poligono.forEach((anillo, k) => {
      if (anillo.length < 3) return;
      let suma = 0;
      let lat = 0;
      for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
        suma += anillo[j][0] * anillo[i][1] - anillo[i][0] * anillo[j][1];
        lat += anillo[i][1];
      }
      const area = (Math.abs(suma) / 2) * Math.cos((lat / anillo.length) * RAD);
      total += k === 0 ? area : -area;
    });
  }
  return total;
}

// Los `max` países de la ficha de mayor área aproximada [DP-182].
export function paisesPrincipales(ficha, paises, max = 4) {
  const filas = ficha.p.map((codigo) => ({ codigo, area: areaDePais(paises.get(codigo) ?? []) }));
  filas.sort((a, b) => b.area - a.area || (a.codigo < b.codigo ? -1 : a.codigo > b.codigo ? 1 : 0));
  return { codigos: filas.slice(0, max).map((f) => f.codigo), resto: Math.max(0, filas.length - max) };
}

// País cuyo polígono contiene el centro; si es mar, el más cercano.
export function paisDeCirculo([lat, lon], paises) {
  const p = { lat, lon };
  let mejor = null;
  let mejorKm = Infinity;
  for (const [codigo, poligonos] of paises) {
    for (const poligono of poligonos) {
      const d = distanciaPoligonoKm(p, poligono);
      if (d < mejorKm) {
        mejor = codigo;
        mejorKm = d;
      }
      if (d === 0) return codigo;
    }
  }
  return mejor;
}

export function partidaMensajeNueva() {
  return {
    indice: 0,
    fase: 'responder',
    respuestas: [null, null, null, null, null],
    puntos: [null, null, null, null, null],
    seleccion: null,
    activo: false,
    texto: null,
    ficha: null,
    cercano: null,
    motivo: null,
    traduccion: null,
    verTraduccion: false,
    pistaUsada: null, // posición donde se pidió la pista (decisión del jugador); null = disponible [21.5.2]
    pista: null // {indice, centro, radioKm}: solo con la pista pedida en este mensaje y ya descifrada
  };
}

// ---------- Partida: validación, reanudar y transiciones [18.3.2, 18.3.3, 18.7.1] ----------

// Igual que OCULTA_MAX_MS de js/juego.js (que no se importa aquí para evitar ciclos; un test lo comprueba).
export const OCULTA_MENSAJE_MAX_MS = 3000;

const RE_DOS_DECIMALES = (x) => Number.isFinite(x) && Math.abs(x * 100 - Math.round(x * 100)) < 1e-6;

// Una respuesta guardada con su puntuación: forma exacta de 18.7.1.
export function respuestaMensajeValida(r, puntos) {
  if (!esObjeto(r) || !Number.isInteger(puntos) || puntos < 0 || puntos > PUNTOS_MAX) return false;
  if (r.tipo === 'ausente') return clavesExactas(r, ['tipo']) && puntos === 0;
  if (r.tipo === 'sello') return clavesExactas(r, ['tipo']) && (puntos === 0 || puntos === PUNTOS_MAX);
  if (r.tipo !== 'punto' || !clavesExactas(r, ['tipo', 'lat', 'lon'])) return false;
  return RE_DOS_DECIMALES(r.lat) && RE_DOS_DECIMALES(r.lon) && Math.abs(r.lat) <= 90 && r.lon >= -180 && r.lon < 180;
}

// Posición de la pista guardada: ausente o null = sin pedir; entero 0..4 <= k (se pidió en un respondido o en el actual).
export function pistaGuardadaValida(pista, respuestas, puntos) {
  if (pista === undefined || pista === null) return true;
  if (!Number.isInteger(pista) || pista < 0 || pista > 4) return false;
  const k = respondidosMensaje(respuestas);
  if (pista > k) return false;
  const r = respuestas[pista];
  if (r !== null && r !== undefined && r.tipo !== 'ausente' && !(puntos[pista] <= PUNTOS_MAX / 2)) return false;
  return true;
}

// {respuestas, puntos, pista} de una partida sin terminar (0 a 4 respondidos, en prefijo) -> copia, o null si no es válida.
export function enCursoMensajeValido(x) {
  if (!esObjeto(x) || !Array.isArray(x.respuestas) || !Array.isArray(x.puntos) || x.respuestas.length !== 5 || x.puntos.length !== 5) return null;
  let k = 0;
  while (k < 5 && x.respuestas[k] !== null && x.respuestas[k] !== undefined) k++;
  if (k === 5) return null;
  for (let i = 0; i < 5; i++) {
    const respondido = i < k;
    if (respondido ? !respuestaMensajeValida(x.respuestas[i], x.puntos[i]) : (x.respuestas[i] ?? null) !== null || (x.puntos[i] ?? null) !== null) return null;
  }
  if (!pistaGuardadaValida(x.pista, x.respuestas, x.puntos)) return null;
  return {
    respuestas: x.respuestas.map((r) => (r ? { ...r } : null)),
    puntos: x.puntos.map((p) => p ?? null),
    pista: x.pista ?? null
  };
}

// Mensajes respondidos (prefijo no nulo de respuestas).
export function respondidosMensaje(respuestas) {
  let k = 0;
  while (k < respuestas.length && respuestas[k] !== null && respuestas[k] !== undefined) k++;
  return k;
}

// Partida que se reanuda; con `revelar` = k - 1 de una respuesta ausente, vuelve a su revelación. texto y ficha los pone la transición.
export function reanudarMensaje(enCurso, { revelar = null } = {}) {
  // La 5.ª respuesta quedó ausente al reanudar: la partida ya está terminada, pero se ve su revelación con 0 puntos.
  if (revelar === 4 && esObjeto(enCurso) && Array.isArray(enCurso.respuestas) && enCurso.respuestas.length === 5 && enCurso.puntos?.length === 5) {
    const completa = enCurso.respuestas.every((r, i) => respuestaMensajeValida(r, enCurso.puntos[i]));
    if (completa && enCurso.respuestas[4].tipo === 'ausente') {
      const pistaUsada = pistaGuardadaValida(enCurso.pista, enCurso.respuestas, enCurso.puntos) ? (enCurso.pista ?? null) : null;
      return { ...partidaMensajeNueva(), respuestas: enCurso.respuestas.map((r) => ({ ...r })), puntos: [...enCurso.puntos], indice: 4, fase: 'revelacion', motivo: 'oculta', pistaUsada };
    }
  }
  const valido = enCursoMensajeValido(enCurso);
  if (valido === null) return null;
  const k = respondidosMensaje(valido.respuestas);
  const base = { ...partidaMensajeNueva(), respuestas: valido.respuestas, puntos: valido.puntos, pistaUsada: valido.pista };
  if (revelar !== null && revelar === k - 1 && valido.respuestas[revelar]?.tipo === 'ausente') {
    return { ...base, indice: revelar, fase: 'revelacion', motivo: 'oculta' };
  }
  return { ...base, indice: k };
}

// Traducción de un real (solo tras responder): null en inventados y si no se descifra o no corresponde a la ficha [18c.5.2].
export function traduccionDe(ficha, bloque, clave, n, i) {
  if (!ficha || ficha.t !== 0) return null;
  const tr = desofuscarTraduccionMensaje(bloque, clave, n, i);
  if (tr === null || !traduccionCorresponde(tr, ficha)) {
    if (typeof console !== 'undefined') console.warn('Mensaje: traducción no disponible.');
    return null;
  }
  return tr;
}

const conRespuesta = (lista, i, valor) => lista.map((x, k) => (k === i ? valor : x));

const mismoPunto = (a, b) => a !== null && a.tipo === 'punto' && b.tipo === 'punto' && a.lat === b.lat && a.lon === b.lon;

// Eventos MENSAJE_*, VOLVIO y SIGUIENTE (indice < 4) sobre el subobjeto `mensaje`.
// null = error de datos (texto o ficha que no se descifran, o puntuarMensaje que lanza). Nunca lanza.
export function transicionMensaje(mensaje, evento, { clave, n, textos, fichas, traducciones, pistas, version } = {}) {
  const m = mensaje;
  if (!m || !evento) return m;
  const v3 = version === 3;
  const i = m.indice;
  const responder = m.fase === 'responder' && m.activo;
  const resolver = (respuesta, puntos, cercano, motivo) => {
    const ficha = desofuscarFichaMensaje(fichas?.[i], clave, n, i);
    if (ficha === null) return null;
    return {
      ...m,
      respuestas: conRespuesta(m.respuestas, i, respuesta),
      puntos: conRespuesta(m.puntos, i, puntos(ficha)),
      fase: 'revelacion',
      activo: false,
      seleccion: null,
      ficha,
      cercano: cercano(ficha),
      motivo,
      traduccion: traduccionDe(ficha, traducciones?.[i], clave, n, i),
      verTraduccion: false
    };
  };
  try {
    switch (evento.tipo) {
      case 'MENSAJE_PINTADO':
        return m.fase === 'responder' && !m.activo && evento.indice === i ? { ...m, activo: true } : m;
      case 'MENSAJE_PUNTO': {
        if (!responder || !Number.isFinite(evento.lat) || !Number.isFinite(evento.lon)) return m;
        const seleccion = { tipo: 'punto', ...redondearPunto({ lat: evento.lat, lon: evento.lon }) };
        return mismoPunto(m.seleccion, seleccion) ? m : { ...m, seleccion };
      }
      case 'MENSAJE_PISTA': {
        // Una por partida; solo en días v3, con el mensaje presentado, antes de confirmar [21.5.1, 21.5.2].
        if (!responder || !v3 || m.pistaUsada !== null || !Array.isArray(pistas)) return m;
        const p = desofuscarPistaMensaje(pistas[i], clave, n, i);
        if (p === null) return null;
        return { ...m, pistaUsada: i, pista: { indice: i, centro: { lat: p.c[0], lon: p.c[1] }, radioKm: p.r } };
      }
      case 'MENSAJE_SELLO':
        if (!responder || v3) return m;
        return { ...m, seleccion: m.seleccion?.tipo === 'sello' ? null : { tipo: 'sello' } };
      case 'MENSAJE_CONFIRMAR': {
        const paises = evento.paises;
        if (!responder || m.seleccion === null || !(paises instanceof Map)) return m;
        const seleccion = m.seleccion;
        return resolver(
          seleccion,
          (ficha) => puntosConPista(puntuarMensaje({ ficha, respuesta: seleccion, paises }), m.pistaUsada === i),
          (ficha) => (ficha.t === 0 && seleccion.tipo === 'punto' ? puntoMasCercanoZonas(seleccion, ficha, paises) : null),
          null
        );
      }
      case 'VOLVIO':
        if (!responder || evento.indice !== i || !(typeof evento.ocultoMs === 'number' && evento.ocultoMs > OCULTA_MENSAJE_MAX_MS)) return m;
        return resolver({ tipo: 'ausente' }, () => 0, () => null, 'oculta');
      case 'SIGUIENTE': {
        if (m.fase !== 'revelacion' || i >= 4) return m;
        const texto = desofuscarTextoMensaje(textos?.[i + 1], clave, n, i + 1);
        if (texto === null) return null;
        return { ...m, indice: i + 1, fase: 'responder', activo: false, seleccion: null, texto, ficha: null, cercano: null, motivo: null, traduccion: null, verTraduccion: false, pista: null };
      }
      case 'MENSAJE_TRADUCCION':
        if (m.fase !== 'revelacion' || m.ficha?.t !== 0 || m.traduccion === null || m.traduccion === undefined) return m;
        if (m.traduccion.en === null && m.traduccion.es === null) return m;
        return { ...m, verTraduccion: !m.verTraduccion };
      default:
        return m;
    }
  } catch {
    return null;
  }
}

// ---------- Cargadores (los únicos con efectos) [18.4.1] ----------

const RUTA_MAPA = 'data/mapa.json';

// Datos del día n. 404 -> null; otro error HTTP, de red o de estructura -> lanza.
export async function cargarDiaMensajes(n, { pedir = fetch, raiz = null, carpeta = '' } = {}) {
  const ruta = rutaMensajes(n);
  if (ruta === null) throw new Error('Mensajes: número no válido');
  const respuesta = await pedir(desdeRaiz(carpeta + ruta, raiz), { cache: 'no-cache' });
  if (respuesta.status === 404) return null;
  if (!respuesta.ok) throw new Error(`Mensajes: respuesta ${respuesta.status}`);
  const obj = await respuesta.json();
  if (!validarDiaMensajes(obj, n)) throw new Error('Mensajes: estructura no válida');
  return obj;
}

// Mapa decodificado (Map código -> polígonos). Cualquier fallo lanza.
export async function cargarMapa({ pedir = fetch, raiz = null } = {}) {
  const respuesta = await pedir(desdeRaiz(RUTA_MAPA, raiz));
  if (!respuesta.ok) throw new Error(`Mapa: respuesta ${respuesta.status}`);
  const obj = await respuesta.json();
  if (!validarMapa(obj)) throw new Error('Mapa: estructura no válida');
  return decodificarMapa(obj);
}

export function ofuscarTraduccionMensaje(tr, clave, n, i, aleatorio) {
  if (!traduccionMensajeValida(tr)) throw new TypeError('Traducción de mensaje no válida.');
  return ofuscarBloque(bytesDe(JSON.stringify(tr)), semilla(clave, n, i, 'mensaje-traduccion'), MENSAJE_TRADUCCION_BLOQUE, aleatorio);
}

// Nunca lanza.
export function desofuscarTraduccionMensaje(cadena, clave, n, i) {
  try {
    const bytes = desofuscarBloque(cadena, semilla(clave, n, i, 'mensaje-traduccion'), MENSAJE_TRADUCCION_BLOQUE);
    if (bytes === null) return null;
    const tr = JSON.parse(utf8(bytes));
    return traduccionMensajeValida(tr) ? tr : null;
  } catch {
    return null;
  }
}

// ---------- Traducción en la revelación (18c, 18d) ----------

export const LENGUA_DESTINO = Object.freeze({ en: 'eng', es: 'spa' });

// Qué ve el jugador bajo el texto de la revelación [18d.5.1]: nada | inventado | propia | boton | sin.
export function estadoTraduccion(ficha, traduccion, idioma) {
  if (!ficha) return 'nada';
  if (ficha.t === 1) return 'inventado';
  if (ficha.v !== 2 || !traduccion) return 'nada';
  if (ficha.i === LENGUA_DESTINO[idioma]) return 'propia';
  return traduccion[idioma] ? 'boton' : 'sin';
}

// Texto de la traducción al idioma (frases unidas con un espacio) o null.
export function textoTraduccion(tr, idioma) {
  const lista = tr?.[idioma];
  return Array.isArray(lista) ? lista.map((e) => e[0]).join(' ') : null;
}

// Crédito de la traducción: {frases: [{id, autor}], licencia, indirecta} o null.
export function creditoTraduccion(tr, idioma) {
  const lista = tr?.[idioma];
  if (!Array.isArray(lista)) return null;
  const hayCc0 = lista.some((e) => e[3] === 1);
  const hayBy = lista.some((e) => e[3] === 0);
  return {
    frases: lista.map((e) => ({ id: e[1], autor: e[2] })),
    licencia: hayBy && hayCc0 ? 'CC BY 2.0 FR / CC0 1.0' : hayCc0 ? 'CC0 1.0' : 'CC BY 2.0 FR',
    indirecta: lista.some((e) => e[4] !== null)
  };
}

// [{id, autor}] en orden -> [{autor, frases: [{id, posicion}]}], un elemento por autor en orden de primera aparición [18d.6].
export function agruparCredito(frases) {
  const grupos = [];
  (frases ?? []).forEach((f, k) => {
    let g = grupos.find((x) => x.autor === f.autor);
    if (!g) {
      g = { autor: f.autor, frases: [] };
      grupos.push(g);
    }
    g.frases.push({ id: f.id, posicion: k + 1 });
  });
  return grupos;
}

export const LETRA_SUELO_PX = 10;
export const INTERLINEADOS = Object.freeze([1.5, 1.4, 1.35, 1.3]);

// Algoritmo de 18c.6.1 con un predicado cabe(tamano, interlineado).
export function ajustarLetra(cabe, { max, min, suelo = LETRA_SUELO_PX, interlineados = INTERLINEADOS, paso = 0.5 } = {}) {
  const tope = max < min ? min : max;
  const il0 = interlineados[0];
  const ultimo = interlineados[interlineados.length - 1];
  const serie = (a, b) => {
    const lista = [];
    for (let k = 0; a + k * paso <= b + 1e-9; k++) lista.push(a + k * paso);
    return lista;
  };
  // Mayor tamaño de la lista (creciente) que cabe, suponiendo monotonía; null si ninguno.
  const mayor = (lista, il) => {
    let lo = 0;
    let hi = lista.length - 1;
    let mejor = null;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (cabe(lista[mid], il)) {
        mejor = lista[mid];
        lo = mid + 1;
      } else hi = mid - 1;
    }
    return mejor;
  };
  if (cabe(tope, il0)) return { tamano: tope, interlineado: il0, cabe: true };
  const t1 = mayor(serie(min, tope), il0);
  if (t1 !== null) return { tamano: t1, interlineado: il0, cabe: true };
  for (const il of interlineados.slice(1)) {
    if (cabe(min, il)) return { tamano: min, interlineado: il, cabe: true };
  }
  const t4 = suelo <= min - paso ? mayor(serie(suelo, min - paso), ultimo) : null;
  if (t4 !== null) return { tamano: t4, interlineado: ultimo, cabe: true };
  return { tamano: suelo, interlineado: ultimo, cabe: false };
}
