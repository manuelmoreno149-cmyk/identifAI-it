// Mensaje interceptado (spec 17.4): funciones puras de geodesia, puntuación, ofuscación y validación.
// Sin DOM ni red. Las usan el juego (fase 2) y las herramientas.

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
