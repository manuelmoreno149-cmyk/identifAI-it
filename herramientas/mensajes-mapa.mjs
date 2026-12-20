// Mensaje interceptado: mapamundi data/mapa.json a partir de Natural Earth (spec 17.2.4) [D-322].

export const TOLERANCIA = 0.05; // grados
export const AREA_MIN = 0.02; // grados²
export const ESCALA = 100;
export const FUENTE_MAPA = 'Natural Earth 1:10m Admin 0 – Countries 5.1.2';
export const MAPA_MAX_BYTES = 600 * 1024;

// Entidades sin ISO_A2_EH de dos letras (ADM0_A3 -> código).
export const EQUIVALENCIAS_NE = Object.freeze({
  SOL: 'SO', // Somaliland
  CYN: 'CY', // Chipre del Norte
  CNM: 'CY', // zona de la ONU en Chipre
  ESB: 'CY', // Dhekelia
  WSB: 'CY', // Akrotiri
  KOS: 'XK'
});

export function codigoPais(propiedades) {
  const c = propiedades?.ISO_A2_EH;
  if (typeof c === 'string' && /^[A-Z]{2}$/.test(c)) return c;
  return EQUIVALENCIAS_NE[propiedades?.ADM0_A3] ?? null;
}

const recortar = (v, max) => Math.min(max, Math.max(-max, v));

// Anillo sin el punto de cierre repetido y dentro de rango.
function abrir(anillo) {
  const puntos = anillo.map(([x, y]) => [recortar(x, 180), recortar(y, 90)]);
  const [a, b] = [puntos[0], puntos[puntos.length - 1]];
  if (puntos.length > 1 && a[0] === b[0] && a[1] === b[1]) puntos.pop();
  return puntos;
}

export function areaPlana(anillo) {
  let s = 0;
  for (let k = 0, j = anillo.length - 1; k < anillo.length; j = k++) s += anillo[j][0] * anillo[k][1] - anillo[k][0] * anillo[j][1];
  return Math.abs(s) / 2;
}

function distanciaSegmento([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const l = dx * dx + dy * dy;
  const t = l === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

// Puntos que nunca se quitan: los del antimeridiano y los polos (bordes de cierre de Natural Earth).
const fijo = ([x, y]) => Math.abs(x) === 180 || Math.abs(y) === 90;

// Douglas-Peucker de una línea abierta; marca en `quedan` los índices que se conservan.
function marcar(puntos, desde, hasta, tolerancia, quedan) {
  const pila = [[desde, hasta]];
  while (pila.length > 0) {
    const [i, j] = pila.pop();
    let max = 0;
    let k = -1;
    for (let m = i + 1; m < j; m++) {
      const d = distanciaSegmento(puntos[m % puntos.length], puntos[i % puntos.length], puntos[j % puntos.length]);
      if (d > max) {
        max = d;
        k = m;
      }
    }
    if (max > tolerancia) {
      quedan.add(k % puntos.length);
      pila.push([i, k], [k, j]);
    }
  }
}

// Simplifica un anillo abierto en el plano lon/lat.
export function simplificarAnillo(puntos, tolerancia = TOLERANCIA) {
  const n = puntos.length;
  if (n <= 4) return puntos;
  let lejano = 0;
  let max = -1;
  for (let k = 1; k < n; k++) {
    const d = Math.hypot(puntos[k][0] - puntos[0][0], puntos[k][1] - puntos[0][1]);
    if (d > max) {
      max = d;
      lejano = k;
    }
  }
  const fijos = [...new Set([0, lejano, ...puntos.map((p, k) => (fijo(p) ? k : -1)).filter((k) => k >= 0)])].sort((a, b) => a - b);
  const quedan = new Set(fijos);
  for (let f = 0; f < fijos.length; f++) {
    const i = fijos[f];
    const j = f + 1 < fijos.length ? fijos[f + 1] : fijos[0] + n;
    marcar(puntos, i, j, tolerancia, quedan);
  }
  return [...quedan].sort((a, b) => a - b).map((k) => puntos[k]);
}

// A centésimas de grado, sin puntos repetidos seguidos (tampoco el último con el primero).
function cuantizar(puntos) {
  const salida = [];
  for (const [x, y] of puntos) {
    const q = [Math.round(x * ESCALA), Math.round(y * ESCALA)];
    const u = salida[salida.length - 1];
    if (!u || u[0] !== q[0] || u[1] !== q[1]) salida.push(q);
  }
  while (salida.length > 1 && salida[0][0] === salida[salida.length - 1][0] && salida[0][1] === salida[salida.length - 1][1]) salida.pop();
  return salida;
}

const distintos = (puntos) => new Set(puntos.map((p) => p.join(','))).size;

// Caja del anillo original (4 puntos), con lado mínimo de 0,01°.
function caja(anillo) {
  const xs = anillo.map((p) => p[0]);
  const ys = anillo.map((p) => p[1]);
  const x0 = Math.min(Math.floor(Math.min(...xs) * ESCALA), 180 * ESCALA - 1);
  const y0 = Math.min(Math.floor(Math.min(...ys) * ESCALA), 90 * ESCALA - 1);
  const x1 = Math.max(Math.ceil(Math.max(...xs) * ESCALA), x0 + 1);
  const y1 = Math.max(Math.ceil(Math.max(...ys) * ESCALA), y0 + 1);
  return [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1]
  ];
}

function deltas(puntos) {
  const salida = [];
  let x = 0;
  let y = 0;
  for (const [a, b] of puntos) {
    salida.push(a - x, b - y);
    x = a;
    y = b;
  }
  return salida;
}

// `entidades` = salida de leerGeoJson. Devuelve {mapa, descartadas: [nombres de entidad sin código]}.
export function construirMapa(entidades, { tolerancia = TOLERANCIA, areaMin = AREA_MIN } = {}) {
  const porCodigo = new Map();
  const descartadas = [];
  for (const { propiedades, poligonos } of entidades) {
    const codigo = codigoPais(propiedades);
    if (codigo === null) {
      descartadas.push(String(propiedades.NAME ?? propiedades.ADM0_A3 ?? '?'));
      continue;
    }
    if (!porCodigo.has(codigo)) porCodigo.set(codigo, []);
    porCodigo.get(codigo).push(...poligonos.map((pol) => pol.map(abrir).filter((a) => a.length >= 3)).filter((pol) => pol.length > 0));
  }
  const paises = {};
  for (const codigo of [...porCodigo.keys()].sort()) {
    const poligonos = porCodigo.get(codigo);
    let mayor = null;
    let areaMayor = -1;
    for (const pol of poligonos) {
      const a = areaPlana(pol[0]);
      if (a > areaMayor) {
        areaMayor = a;
        mayor = pol[0];
      }
    }
    const salida = [];
    for (const pol of poligonos) {
      const anillos = [];
      for (let r = 0; r < pol.length; r++) {
        const esMayor = pol[r] === mayor;
        if (!esMayor && areaPlana(pol[r]) < areaMin) {
          if (r === 0) break; // sin exterior no hay polígono
          continue;
        }
        let q = cuantizar(simplificarAnillo(pol[r], tolerancia));
        if (distintos(q) < 3) {
          if (!esMayor) {
            if (r === 0) break;
            continue;
          }
          q = caja(pol[r]);
        }
        anillos.push(deltas(q));
      }
      if (anillos.length > 0) salida.push(anillos);
    }
    if (salida.length > 0) paises[codigo] = salida;
  }
  return { mapa: { version: 1, fuente: FUENTE_MAPA, escala: ESCALA, paises }, descartadas };
}

export const textoMapa = (mapa) => `${JSON.stringify(mapa)}\n`;
