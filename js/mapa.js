// Mapamundi de Mensaje interceptado (spec 18.4.2 y 18.5).
// Parte pura (proyección Natural Earth I, vista y zoom) y, más abajo, crearMapa (DOM y canvas).
// No importa ni recibe la ficha: solo mostrarRevelacion, que main.js llama tras responder, recibe zonas.

const RAD = Math.PI / 180;

// ---------- Proyección Natural Earth I [18.5.1] ----------

// Factor de x (x = λ · factor) y de y (y = φ · altura), con φ en radianes.
function factorX(phi) {
  const f2 = phi * phi;
  const f4 = f2 * f2;
  return 0.8707 - 0.131979 * f2 + f4 * (-0.013791 + f4 * (0.003971 * f2 - 0.001529 * f4));
}

function alturaY(phi) {
  const f2 = phi * phi;
  const f4 = f2 * f2;
  return 1.007226 + f2 * (0.015085 + f4 * (-0.044475 + 0.028874 * f2 - 0.005916 * f4));
}

export const X_MAX = 0.8707 * Math.PI;
export const Y_MAX = (Math.PI / 2) * alturaY(Math.PI / 2);

// Sin normalizar lon: admite longitudes continuas fuera de ±180.
export function proyectar(lat, lon) {
  const phi = lat * RAD;
  return { x: lon * RAD * factorX(phi), y: phi * alturaY(phi) };
}

// Latitud (radianes) con y(φ) = y0, por Newton y, si no converge, por bisección (y es monótona).
function fiDeY(y0) {
  let phi = y0;
  for (let k = 0; k < 25; k++) {
    const f2 = phi * phi;
    const f4 = f2 * f2;
    const derivada = 1.007226 + f2 * (3 * 0.015085 + f4 * (-7 * 0.044475 + 9 * 0.028874 * f2 - 11 * 0.005916 * f4));
    const delta = (phi * alturaY(phi) - y0) / derivada;
    phi -= delta;
    if (Math.abs(delta) < 1e-12) return Math.min(Math.PI / 2, Math.max(-Math.PI / 2, phi));
  }
  let bajo = -Math.PI / 2;
  let alto = Math.PI / 2;
  for (let k = 0; k < 80; k++) {
    const medio = (bajo + alto) / 2;
    if (medio * alturaY(medio) < y0) bajo = medio;
    else alto = medio;
  }
  return (bajo + alto) / 2;
}

// Semiancho del contorno a la altura y. Fuera de ±Y_MAX, el del polo.
export function bordeX(y) {
  const phi = fiDeY(Math.max(-Y_MAX, Math.min(Y_MAX, y)));
  return Math.PI * factorX(phi);
}

const TOLERANCIA_BORDE = 1e-9;

// Inversa: null si el punto cae fuera del contorno.
export function desproyectar(x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(y) > Y_MAX) return null;
  const phi = fiDeY(y);
  const factor = factorX(phi);
  if (Math.abs(x) > Math.PI * factor + TOLERANCIA_BORDE) return null;
  const lambda = Math.max(-Math.PI, Math.min(Math.PI, x / factor));
  return { lat: phi / RAD, lon: lambda / RAD };
}

// ---------- Vista y zoom [18.4.2] ----------

export const ZOOM = Object.freeze({ min: 1, max: 24, paso: 2 });

// Mapamundi entero, centrado, "contain". `escala0` = píxeles por unidad proyectada a zoom 1.
export function vistaInicial(ancho, alto, margen = 8) {
  const escala0 = Math.min((ancho - 2 * margen) / (2 * X_MAX), (alto - 2 * margen) / (2 * Y_MAX));
  return { escala0, zoom: 1, cx: 0, cy: 0, ancho, alto };
}

const escalaDe = (vista) => vista.escala0 * vista.zoom;

export function aPantalla(vista, { x, y }) {
  const s = escalaDe(vista);
  return { px: vista.ancho / 2 + (x - vista.cx) * s, py: vista.alto / 2 - (y - vista.cy) * s };
}

export function dePantalla(vista, { px, py }) {
  const s = escalaDe(vista);
  return { x: vista.cx + (px - vista.ancho / 2) / s, y: vista.cy - (py - vista.alto / 2) / s };
}

// Zoom en [1, 24] y centro sin ver más allá del rectángulo del contorno.
export function acotarVista(vista) {
  const zoom = Math.min(ZOOM.max, Math.max(ZOOM.min, vista.zoom));
  const s = vista.escala0 * zoom;
  const eje = (centro, mitadPantalla, maximo) => {
    const mitadVisible = mitadPantalla / s;
    if (mitadVisible >= maximo) return 0;
    const limite = maximo - mitadVisible;
    return Math.min(limite, Math.max(-limite, centro));
  };
  return { ...vista, zoom, cx: eje(vista.cx, vista.ancho / 2, X_MAX), cy: eje(vista.cy, vista.alto / 2, Y_MAX) };
}

// Multiplica el zoom dejando fijo el punto de pantalla (px, py).
export function zoomEn(vista, factor, px, py) {
  const mundo = dePantalla(vista, { px, py });
  const zoom = Math.min(ZOOM.max, Math.max(ZOOM.min, vista.zoom * factor));
  const s = vista.escala0 * zoom;
  return acotarVista({
    ...vista,
    zoom,
    cx: mundo.x - (px - vista.ancho / 2) / s,
    cy: mundo.y + (py - vista.alto / 2) / s
  });
}

// Mueve el centro en píxeles de pantalla (arrastrar a la derecha mueve el contenido a la derecha).
export function desplazar(vista, dpx, dpy) {
  const s = escalaDe(vista);
  return acotarVista({ ...vista, cx: vista.cx - dpx / s, cy: vista.cy + dpy / s });
}

// Vista que encuadra una caja proyectada con `margen` (fracción del lado) por cada lado.
export function encuadrar(vista, caja, margen = 0.15) {
  const ancho = (caja.xmax - caja.xmin) * (1 + 2 * margen);
  const alto = (caja.ymax - caja.ymin) * (1 + 2 * margen);
  const zx = ancho > 0 ? vista.ancho / (vista.escala0 * ancho) : Infinity;
  const zy = alto > 0 ? vista.alto / (vista.escala0 * alto) : Infinity;
  const zoom = Math.min(ZOOM.max, Math.max(ZOOM.min, Math.min(zx, zy)));
  return acotarVista({ ...vista, zoom, cx: (caja.xmin + caja.xmax) / 2, cy: (caja.ymin + caja.ymax) / 2 });
}

// Caja proyectada de una lista de {lat, lon}; null si está vacía.
export function cajaDePuntos(puntos) {
  if (!Array.isArray(puntos) || puntos.length === 0) return null;
  let xmin = Infinity;
  let xmax = -Infinity;
  let ymin = Infinity;
  let ymax = -Infinity;
  for (const { lat, lon } of puntos) {
    const { x, y } = proyectar(lat, lon);
    if (x < xmin) xmin = x;
    if (x > xmax) xmax = x;
    if (y < ymin) ymin = y;
    if (y > ymax) ymax = y;
  }
  return { xmin, xmax, ymin, ymax };
}

// Grados que mueve la chincheta cada flecha: 4° a zoom 1, 0,5° a zoom 8.
export function pasoTeclado(zoom) {
  return Math.max(0.05, 4 / zoom);
}

// Zoom en escala logarítmica y centro lineal, t de 0 a 1.
export function interpolarVista(a, b, t) {
  if (t <= 0) return { ...a };
  if (t >= 1) return { ...b };
  const zoom = Math.exp(Math.log(a.zoom) + (Math.log(b.zoom) - Math.log(a.zoom)) * t);
  return { ...a, zoom, cx: a.cx + (b.cx - a.cx) * t, cy: a.cy + (b.cy - a.cy) * t };
}
