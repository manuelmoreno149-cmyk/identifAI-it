// Mensaje interceptado (spec 17.4): funciones puras de geodesia, puntuación, ofuscación y validación.
// Sin DOM ni red. Las usan el juego (fase 2) y las herramientas.

import { ofuscarBloque, desofuscarBloque } from './diario.js';

export const RADIO_TIERRA_KM = 6371.0088;
export const DISTANCIA_CERO_KM = 4000;
export const PUNTOS_MAX = 1000;
export const MENSAJE_TEXTO_BLOQUE = 1536;
export const MENSAJE_FICHA_BLOQUE = 1024;
export const ID_FUENTE = /^[a-z0-9]{10}$/;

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
  return n >= 100 && n <= 250;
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
    } else if (!Array.isArray(f.s) || f.s.length < 1 || f.s.length > 3 || !f.s.every(fraseValida) || !sinRepetidos(f.s.map((s) => s[0]))) return false;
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

export function validarDiaMensajes(obj, n) {
  if (!esObjeto(obj) || !clavesExactas(obj, ['version', 'n', 'clave', 'textos', 'fichas'])) return false;
  if (obj.version !== 1 || !Number.isInteger(obj.n) || obj.n < 1 || (n !== undefined && obj.n !== n)) return false;
  if (typeof obj.clave !== 'string' || !CLAVE.test(obj.clave)) return false;
  const cinco = (lista, formato) => Array.isArray(lista) && lista.length === 5 && lista.every((b) => typeof b === 'string' && formato.test(b));
  return cinco(obj.textos, BASE64_TEXTO) && cinco(obj.fichas, BASE64_FICHA);
}

export function rutaMensajes(n) {
  return Number.isInteger(n) && n >= 1 && n <= 99999 ? `data/mensajes/${n}.json` : null;
}

export function rutaFuenteMensaje(id) {
  return typeof id === 'string' && ID_FUENTE.test(id) ? `fonts/mensajes/${id}.woff2` : null;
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
