import { circuloGeodesico, arcoGeodesico } from './mensaje.js';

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

// Área del mapa libre de los botones de zoom. `reservado` es el rectángulo {x0, y0, x1, y1} (px del mapa) que ocupan,
// ya con su margen de seguridad. Si es más ancho que alto (fila) se excluye la franja de arriba; si no, la de la derecha.
export function areaLibre(ancho, alto, reservado) {
  const todo = { x0: 0, y0: 0, x1: ancho, y1: alto };
  if (!reservado) return todo;
  const w = reservado.x1 - reservado.x0;
  const h = reservado.y1 - reservado.y0;
  if (!(w > 0 && h > 0)) return todo;
  const area = w >= h ? { ...todo, y0: Math.min(alto * 0.5, Math.max(0, reservado.y1)) } : { ...todo, x1: Math.max(ancho * 0.5, Math.min(ancho, reservado.x0)) };
  return area;
}

// Como encuadrar, pero dentro de un área de pantalla (la caja con su margen cabe en el área).
export function encuadrarEnArea(vista, caja, area, margen = 0.15) {
  const ancho = (caja.xmax - caja.xmin) * (1 + 2 * margen);
  const alto = (caja.ymax - caja.ymin) * (1 + 2 * margen);
  const aw = area.x1 - area.x0;
  const ah = area.y1 - area.y0;
  const zx = ancho > 0 ? aw / (vista.escala0 * ancho) : Infinity;
  const zy = alto > 0 ? ah / (vista.escala0 * alto) : Infinity;
  const zoom = Math.min(ZOOM.max, Math.max(ZOOM.min, Math.min(zx, zy)));
  const s = vista.escala0 * zoom;
  const ccx = (caja.xmin + caja.xmax) / 2;
  const ccy = (caja.ymin + caja.ymax) / 2;
  // El centro de la caja debe caer en el centro del área: el de la vista se desplaza la diferencia.
  const cx = ccx - ((area.x0 + area.x1) / 2 - vista.ancho / 2) / s;
  const cy = ccy + ((area.y0 + area.y1) / 2 - vista.alto / 2) / s;
  return acotarVista({ ...vista, zoom, cx, cy });
}

// Si el punto proyectado {x, y} cae bajo el rectángulo reservado (botones de zoom), acerca el zoom y lo lleva al centro
// del área libre hasta sacarlo; si no cae, devuelve la vista tal cual.
export function liberarPunto(vista, punto, reservado) {
  if (!punto || !reservado) return vista;
  const dentro = (v) => {
    const { px, py } = aPantalla(v, punto);
    return px >= reservado.x0 && px <= reservado.x1 && py >= reservado.y0 && py <= reservado.y1;
  };
  if (!dentro(vista)) return vista;
  const area = areaLibre(vista.ancho, vista.alto, reservado);
  let actual = vista;
  for (let zoom = Math.max(vista.zoom, 1) * 1.25; zoom <= ZOOM.max * 1.25; zoom *= 1.25) {
    const z = Math.min(ZOOM.max, zoom);
    const s = vista.escala0 * z;
    actual = acotarVista({
      ...vista,
      zoom: z,
      cx: punto.x - ((area.x0 + area.x1) / 2 - vista.ancho / 2) / s,
      cy: punto.y + ((area.y0 + area.y1) / 2 - vista.alto / 2) / s
    });
    if (!dentro(actual)) return actual;
  }
  return actual;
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

// ---------- Mapa en canvas (DOM) [18.5.2 a 18.5.4] ----------
// El lienzo solo tiene el mapamundi común. Las zonas, la línea y el punto más cercano solo existen
// tras mostrarRevelacion, que main.js llama únicamente en la revelación de un mensaje ya respondido.

const COLORES = {
  oceano: '#1b2a40',
  tierra: '#7d725b',
  frontera: '#121826',
  zona: '#f2a93b',
  // Pista «Zona de búsqueda» (21.5.4): azul, nunca el ámbar de las zonas. Se releen de --color-busqueda-* al dibujarla.
  busquedaRelleno: 'rgba(79, 143, 224, 0.22)',
  busquedaTrazo: '#9cc0f0',
  linea: '#e9dcc0',
  halo: '#0b0f17'
};
const UMBRAL_TOQUE_PX = 6;
const UMBRAL_TOQUE_MS = 500;
const RADIO_ARRASTRE_CHINCHETA_PX = 22;
const ALTO_CABEZA_CHINCHETA_PX = 18;
const DURACION_ENCUADRE_MS = 600;
const DURACION_ZOOM_MS = 250;
const FACTOR_RUEDA = 0.002;
const COPIAS = [0, 360, -360];

const suave = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

// Anillo de [lon, lat] -> subtrazado cerrado en unidades proyectadas, con un desplazamiento de longitud.
function anadirAnillo(trazo, anillo, desplazar = 0) {
  anillo.forEach(([lon, lat], k) => {
    const { x, y } = proyectar(lat, lon + desplazar);
    if (k === 0) trazo.moveTo(x, y);
    else trazo.lineTo(x, y);
  });
  trazo.closePath();
}

function trazoContorno() {
  const trazo = new Path2D();
  const norte = [];
  const sur = [];
  for (let k = 0; k <= 90; k++) {
    const lat = 90 - (k * 180) / 90;
    norte.push([-180, lat]);
    sur.push([180, -lat]);
  }
  anadirAnillo(trazo, [...norte, ...sur]);
  return trazo;
}

function trazoTierra(paises) {
  const trazo = new Path2D();
  for (const poligonos of paises.values()) {
    for (const poligono of poligonos) for (const anillo of poligono) anadirAnillo(trazo, anillo);
  }
  return trazo;
}

export function crearMapa(contenedor, { paises, alPunto, alVista, movimientoReducido = false } = {}) {
  const doc = contenedor.ownerDocument;
  const ventana = doc.defaultView;
  const lienzo = contenedor.querySelector('#mensaje-lienzo');
  const marca = contenedor.querySelector('#mensaje-chincheta');
  if (!lienzo || !(paises instanceof Map)) throw new TypeError('crearMapa necesita el lienzo y los países.');
  const ctx = lienzo.getContext('2d');
  const contorno = trazoContorno();
  const tierra = trazoTierra(paises);
  const reducido = () => (typeof movimientoReducido === 'function' ? Boolean(movimientoReducido()) : Boolean(movimientoReducido));

  let dpr = 1;
  let vista = vistaInicial(300, 200);
  let chincheta = null; // {lat, lon} | null; la posición en pantalla sale de la vista
  let arrastrada = null; // {lat, lon} mientras se arrastra la chincheta
  let revelacion = null; // {paises: Path2D, circulos: Path2D, fueraDePaises: Path2D, linea: [{lat, lon}], punto, etiqueta, km}
  let pista = null; // {trazo: Path2D, atenuada, relleno, borde}: solo si el jugador la pidió; el lienzo no sabe nada más
  let bloqueado = true;
  let gesto = false;
  let pendiente = false;
  let animacion = null;
  let metaAnimacion = null; // vista a la que va la animación en curso (para encadenar pulsaciones de + y −)
  let ultimoZoom = 1;
  let temporizadorZoom = null;
  let vivo = true;

  // ---------- Dibujo ----------

  function posicionarMarca() {
    if (!marca) return;
    const donde = arrastrada ?? chincheta;
    if (!donde) {
      marca.hidden = true;
      return;
    }
    const { px, py } = aPantalla(vista, proyectar(donde.lat, donde.lon));
    marca.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
    marca.hidden = false;
  }

  function aplicarVista(nueva) {
    vista = acotarVista(nueva);
    pedir();
  }

  function dibujar() {
    pendiente = false;
    if (!vivo) return;
    const { ancho, alto } = vista;
    const s = vista.escala0 * vista.zoom;
    const a = s * dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    const mundo = () => ctx.setTransform(a, 0, 0, -a, (ancho / 2) * dpr - vista.cx * a, (alto / 2) * dpr + vista.cy * a);
    ctx.save();
    mundo();
    ctx.fillStyle = COLORES.oceano;
    ctx.fill(contorno);
    ctx.clip(contorno);
    ctx.fillStyle = COLORES.tierra;
    ctx.fill(tierra, 'evenodd');
    if (!gesto) {
      ctx.strokeStyle = COLORES.frontera;
      ctx.lineWidth = 0.6 / s;
      ctx.lineJoin = 'round';
      ctx.stroke(tierra);
    }
    if (pista) dibujarPista(s);
    if (revelacion) {
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = COLORES.zona;
      // Países (con sus huecos, par-impar) y círculos (unión): el solape no se vuelve a rellenar ni se queda vacío.
      ctx.fill(revelacion.paises, 'evenodd');
      ctx.save();
      ctx.clip(revelacion.fueraDePaises, 'evenodd');
      ctx.fill(revelacion.circulos, 'nonzero');
      ctx.restore();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = COLORES.frontera;
      ctx.lineWidth = 1 / s;
      ctx.stroke(revelacion.paises);
      ctx.stroke(revelacion.circulos);
      // Línea, punto y etiqueta en píxeles de pantalla, recortados al contorno.
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dibujarLinea();
    }
    ctx.restore();
    posicionarMarca();
    avisarZoom();
    actualizarBotonesZoom();
  }

  // Círculo de la pista: relleno translúcido y trazo discontinuo (px de pantalla), debajo de la chincheta y de las zonas.
  function dibujarPista(s) {
    ctx.save();
    ctx.globalAlpha = pista.atenuada ? 0.5 : 1;
    ctx.fillStyle = pista.relleno;
    ctx.fill(pista.trazo, 'nonzero');
    ctx.strokeStyle = pista.borde;
    ctx.lineWidth = 2 / s;
    ctx.lineJoin = 'round';
    ctx.setLineDash([6 / s, 4 / s]);
    ctx.stroke(pista.trazo);
    ctx.restore();
  }

  // `+` desactivado en el zoom máximo y `−` en el mínimo [18.5.2].
  function actualizarBotonesZoom() {
    const mas = contenedor.querySelector('[data-accion="mensaje-acercar"]');
    const menos = contenedor.querySelector('[data-accion="mensaje-alejar"]');
    if (mas && mas.disabled !== vista.zoom >= ZOOM.max - 1e-9) mas.disabled = vista.zoom >= ZOOM.max - 1e-9;
    if (menos && menos.disabled !== vista.zoom <= ZOOM.min + 1e-9) menos.disabled = vista.zoom <= ZOOM.min + 1e-9;
  }

  // Avisa del zoom cuando se estabiliza (no en cada fotograma de un gesto o una animación).
  function avisarZoom() {
    if (!alVista || vista.zoom === ultimoZoom) return;
    ventana.clearTimeout(temporizadorZoom);
    temporizadorZoom = ventana.setTimeout(() => {
      if (!vivo || vista.zoom === ultimoZoom) return;
      ultimoZoom = vista.zoom;
      try {
        alVista({ zoom: vista.zoom });
      } catch {
        // el aviso no puede romper el dibujo
      }
    }, 250);
  }

  function dibujarLinea() {
    const { linea, punto, etiqueta } = revelacion;
    if (linea) {
      ctx.strokeStyle = COLORES.linea;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.setLineDash([6, 4]);
      for (const desplazamiento of COPIAS) {
        ctx.beginPath();
        linea.forEach(({ lat, lon }, k) => {
          const { px, py } = aPantalla(vista, proyectar(lat, lon + desplazamiento));
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    if (punto) {
      for (const desplazamiento of COPIAS) {
        const { px, py } = aPantalla(vista, proyectar(punto.lat, punto.lon + desplazamiento));
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, 2 * Math.PI);
        ctx.fillStyle = COLORES.zona;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = COLORES.frontera;
        ctx.stroke();
      }
    }
    if (linea && etiqueta) {
      const medio = linea[Math.floor(linea.length / 2)];
      const { px, py } = aPantalla(vista, proyectar(medio.lat, medio.lon));
      ctx.font = '14px "Special Elite", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3;
      ctx.strokeStyle = COLORES.halo;
      ctx.strokeText(etiqueta, px, py - 8);
      ctx.fillStyle = COLORES.linea;
      ctx.fillText(etiqueta, px, py - 8);
    }
  }

  function pedir() {
    if (pendiente || !vivo) return;
    pendiente = true;
    ventana.requestAnimationFrame(dibujar);
  }

  // ---------- Animación de la vista ----------

  function cancelarAnimacion() {
    animacion = null;
    metaAnimacion = null;
  }

  function animarA(destino, ms) {
    const meta = acotarVista(destino);
    if (reducido() || ms <= 0) {
      cancelarAnimacion();
      aplicarVista(meta);
      return;
    }
    const origen = vista;
    const inicio = ventana.performance.now();
    const marcaAnimacion = {};
    animacion = marcaAnimacion;
    metaAnimacion = meta;
    const paso = (ahora) => {
      if (animacion !== marcaAnimacion || !vivo) return;
      const t = Math.min(1, (ahora - inicio) / ms);
      vista = acotarVista(interpolarVista(origen, meta, suave(t)));
      pedir();
      if (t < 1) ventana.requestAnimationFrame(paso);
      else {
        animacion = null;
        metaAnimacion = null;
      }
    };
    ventana.requestAnimationFrame(paso);
  }

  // ---------- Tamaño ----------

  function redimensionar() {
    const ancho = contenedor.clientWidth;
    const alto = contenedor.clientHeight;
    if (!ancho || !alto) return;
    dpr = Math.min(ventana.devicePixelRatio || 1, 2);
    lienzo.width = Math.round(ancho * dpr);
    lienzo.height = Math.round(alto * dpr);
    const nueva = vistaInicial(ancho, alto);
    vista = acotarVista({ ...nueva, zoom: vista.zoom, cx: vista.cx, cy: vista.cy });
    pedir();
  }

  const observador = typeof ventana.ResizeObserver === 'function' ? new ventana.ResizeObserver(() => redimensionar()) : null;
  observador?.observe(contenedor);
  redimensionar();

  // ---------- Entrada ----------

  const punteros = new Map(); // id -> {x, y}
  let toque = null; // {id, x, y, t, arrastraChincheta, desfase}
  let pellizco = null; // {distancia, medio}

  const enZoom = (e) => Boolean(e.target?.closest?.('#mensaje-zoom'));
  const local = (e) => {
    // El lienzo y la chincheta miden desde el borde interior: se resta el marco del contenedor (23.5.2, 4 px).
    const caja = contenedor.getBoundingClientRect();
    return { x: e.clientX - caja.left - contenedor.clientLeft, y: e.clientY - caja.top - contenedor.clientTop };
  };

  // Punto de pantalla -> {lat, lon}, o null fuera del contorno.
  function aMundo(p) {
    const { x, y } = dePantalla(vista, { px: p.x, py: p.y });
    return desproyectar(x, y);
  }

  function distanciaAChincheta(p) {
    if (!chincheta) return Infinity;
    const { px, py } = aPantalla(vista, proyectar(chincheta.lat, chincheta.lon));
    return Math.min(Math.hypot(p.x - px, p.y - py), Math.hypot(p.x - px, p.y - (py - ALTO_CABEZA_CHINCHETA_PX)));
  }

  function alBajar(e) {
    if (enZoom(e) || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const p = local(e);
    punteros.set(e.pointerId, p);
    try {
      contenedor.setPointerCapture(e.pointerId);
    } catch {
      // sin captura: se sigue igual
    }
    cancelarAnimacion();
    if (punteros.size === 1) {
      const sobreChincheta = !bloqueado && distanciaAChincheta(p) <= RADIO_ARRASTRE_CHINCHETA_PX;
      toque = { id: e.pointerId, x: p.x, y: p.y, t: ventana.performance.now(), movido: false, arrastraChincheta: sobreChincheta, previo: p };
    } else if (punteros.size === 2) {
      const [a, b] = [...punteros.values()];
      pellizco = { distancia: Math.hypot(a.x - b.x, a.y - b.y), medio: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
      toque = null;
      arrastrada = null;
      gesto = true;
    }
  }

  function alMover(e) {
    if (!punteros.has(e.pointerId)) return;
    const p = local(e);
    punteros.set(e.pointerId, p);
    if (pellizco && punteros.size >= 2) {
      const [a, b] = [...punteros.values()];
      const distancia = Math.hypot(a.x - b.x, a.y - b.y);
      const medio = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      let nueva = desplazar(vista, medio.x - pellizco.medio.x, medio.y - pellizco.medio.y);
      if (pellizco.distancia > 0 && distancia > 0) nueva = zoomEn(nueva, distancia / pellizco.distancia, medio.x, medio.y);
      pellizco = { distancia, medio };
      aplicarVista(nueva);
      return;
    }
    if (!toque || toque.id !== e.pointerId) return;
    if (!toque.movido && Math.hypot(p.x - toque.x, p.y - toque.y) > UMBRAL_TOQUE_PX) {
      toque.movido = true;
      gesto = true;
    }
    if (!toque.movido) return;
    if (toque.arrastraChincheta) {
      const w = aMundo(p);
      if (w) {
        arrastrada = { lat: w.lat, lon: w.lon };
        pedir();
      }
      return;
    }
    if (vista.zoom > 1) aplicarVista(desplazar(vista, p.x - toque.previo.x, p.y - toque.previo.y));
    toque.previo = p;
  }

  function alSubir(e) {
    if (!punteros.has(e.pointerId)) return;
    const p = local(e);
    punteros.delete(e.pointerId);
    try {
      contenedor.releasePointerCapture(e.pointerId);
    } catch {
      // nada
    }
    if (pellizco) {
      if (punteros.size < 2) pellizco = null;
      if (punteros.size === 0) {
        gesto = false;
        pedir();
      }
      return;
    }
    const t = toque;
    if (!t || t.id !== e.pointerId) return;
    toque = null;
    const eraGesto = gesto;
    gesto = false;
    if (t.arrastraChincheta && t.movido) {
      const soltada = arrastrada;
      arrastrada = null;
      const w = aMundo(p);
      if (!bloqueado && w) {
        try {
          alPunto?.({ lat: w.lat, lon: w.lon });
        } catch {
          // nada
        }
      } else if (soltada) {
        pedir(); // vuelve a su sitio anterior
      }
      pedir();
      return;
    }
    if (eraGesto) pedir();
    const esToque = !t.movido && ventana.performance.now() - t.t < UMBRAL_TOQUE_MS;
    if (!esToque || bloqueado) return;
    const w = aMundo(p);
    if (w) {
      try {
        alPunto?.({ lat: w.lat, lon: w.lon });
      } catch {
        // nada
      }
    }
  }

  function alCancelar(e) {
    punteros.delete(e.pointerId);
    if (punteros.size < 2) pellizco = null;
    toque = null;
    arrastrada = null;
    gesto = false;
    pedir();
  }

  function alRodar(e) {
    e.preventDefault();
    cancelarAnimacion();
    const linea = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1;
    const p = local(e);
    aplicarVista(zoomEn(vista, Math.exp(-e.deltaY * linea * FACTOR_RUEDA), p.x, p.y));
  }

  contenedor.addEventListener('pointerdown', alBajar);
  contenedor.addEventListener('pointermove', alMover);
  contenedor.addEventListener('pointerup', alSubir);
  contenedor.addEventListener('pointercancel', alCancelar);
  contenedor.addEventListener('wheel', alRodar, { passive: false });

  // ---------- API ----------

  // Punto de pantalla en torno al que se acerca: la chincheta si está a la vista; si no, el centro.
  function puntoDeZoom(base) {
    if (chincheta) {
      const { px, py } = aPantalla(base, proyectar(chincheta.lat, chincheta.lon));
      if (px >= 0 && px <= base.ancho && py >= 0 && py <= base.alto) return { px, py };
    }
    return { px: base.ancho / 2, py: base.alto / 2 };
  }

  function zoomPaso(factor) {
    const base = metaAnimacion ?? vista; // pulsaciones seguidas se acumulan
    const { px, py } = puntoDeZoom(base);
    animarA(zoomEn(base, factor, px, py), DURACION_ZOOM_MS);
  }

  // Cajas y figuras de la revelación [18.5.4]. Solo se llama con la ficha ya revelada.
  function figurasDeZona(zonas) {
    const circulos = zonas.c.map((c) => circuloGeodesico(c));
    const poligonos = [];
    for (const codigo of zonas.p) for (const poligono of paises.get(codigo) ?? []) poligonos.push(poligono);
    return { circulos, poligonos };
  }

  function puntosDeAnillo(anillo) {
    return anillo.map(([lon, lat]) => ({ lat, lon }));
  }

  function destinoDeEncuadre({ zonas, chincheta: pin, cercano, arco }) {
    const { circulos, poligonos } = figurasDeZona(zonas);
    const hayZonas = zonas.p.length + zonas.c.length > 0;
    const pinXY = pin ? proyectar(pin.lat, pin.lon) : null;
    const libre = (v) => (pinXY ? liberarPunto(v, pinXY, rectZoom()) : v);
    if (!hayZonas) return pin ? libre({ ...vista, cx: pinXY.x, cy: pinXY.y }) : null;
    let puntos = [];
    if (pin && cercano) {
      const z = cercano.zona;
      let zona = [];
      if (z?.tipo === 'circulo') zona = circulos[z.indice]?.map(([lon, lat]) => ({ lat, lon })) ?? [];
      else if (z?.tipo === 'pais') zona = puntosDeAnillo(paises.get(z.codigo)?.[z.poligono]?.[0] ?? []);
      puntos = cercano.dentro ? [pin, ...zona] : [pin, cercano.punto, ...(arco ?? []), ...zona];
    } else {
      puntos = [...circulos.flatMap((c) => c.map(([lon, lat]) => ({ lat, lon }))), ...poligonos.flatMap((p) => puntosDeAnillo(p[0] ?? []))];
    }
    const caja = cajaDePuntos(puntos);
    if (!caja) return null;
    const cruza = puntos.some((p) => p.lon < -180 || p.lon > 180);
    if (cruza || caja.xmax - caja.xmin > 0.7 * 2 * X_MAX) return libre({ ...vistaInicial(vista.ancho, vista.alto), escala0: vista.escala0 });
    return libre(encuadrarEnArea(vista, caja, areaDeZoom(), 0.15));
  }

  function colorCss(nombre, porDefecto) {
    try {
      const v = ventana.getComputedStyle(contenedor).getPropertyValue(nombre).trim();
      return v || porDefecto;
    } catch {
      return porDefecto;
    }
  }

  // Rectángulo de los botones de zoom (con 8 px de seguridad) respecto al mapa; null si no se ven.
  function rectZoom() {
    const zoom = contenedor.querySelector('#mensaje-zoom');
    const r = zoom?.getBoundingClientRect?.();
    const c = contenedor.getBoundingClientRect();
    if (!r || !r.width || !r.height) return null;
    const ox = c.left + contenedor.clientLeft; // origen del lienzo: dentro del marco
    const oy = c.top + contenedor.clientTop;
    return { x0: r.left - ox - 8, y0: r.top - oy - 8, x1: r.right - ox + 8, y1: r.bottom - oy + 8 };
  }
  function areaDeZoom() {
    return areaLibre(vista.ancho, vista.alto, rectZoom());
  }

  return {
    ponerChincheta(punto) {
      chincheta = punto && Number.isFinite(punto.lat) && Number.isFinite(punto.lon) ? { lat: punto.lat, lon: punto.lon } : null;
      arrastrada = null;
      posicionarMarca();
      pedir();
    },
    // Con la chincheta fuera de la vista (flechas), centra la vista en ella [18.2.3].
    asegurarVisible(punto) {
      if (!punto || !Number.isFinite(punto.lat) || !Number.isFinite(punto.lon)) return;
      const p = proyectar(punto.lat, punto.lon);
      const { px, py } = aPantalla(vista, p);
      if (px >= 0 && px <= vista.ancho && py >= 0 && py <= vista.alto) return;
      animarA({ ...vista, cx: p.x, cy: p.y }, DURACION_ENCUADRE_MS);
    },
    centroVista() {
      return desproyectar(vista.cx, vista.cy);
    },
    acercar: () => zoomPaso(ZOOM.paso),
    alejar: () => zoomPaso(1 / ZOOM.paso),
    zoom: () => vista.zoom,
    desplazarTeclado(dx, dy) {
      cancelarAnimacion();
      const unidad = vista.ancho / (vista.escala0 * vista.zoom) / 4;
      aplicarVista({ ...vista, cx: vista.cx + dx * unidad, cy: vista.cy + dy * unidad });
    },
    redimensionar,
    // Única entrada de datos de la ficha: main.js solo la llama en la revelación [18.5.4].
    mostrarRevelacion({ zonas, chincheta: pin, cercano, km, etiqueta } = {}) {
      const trazoPaises = new Path2D();
      const trazoCirculos = new Path2D();
      for (const codigo of zonas.p) for (const poligono of paises.get(codigo) ?? []) for (const anillo of poligono) anadirAnillo(trazoPaises, anillo);
      for (const c of zonas.c) for (const d of COPIAS) anadirAnillo(trazoCirculos, circuloGeodesico(c), d);
      // Todo el plano menos los países: donde rellenar los círculos sin repetir lo ya rellenado.
      const fuera = new Path2D();
      fuera.rect(-10, -10, 20, 20);
      fuera.addPath(trazoPaises);
      const conLinea = Boolean(pin && cercano && !cercano.dentro);
      const arco = conLinea ? arcoGeodesico(pin, cercano.punto, 64) : null;
      const texto = typeof etiqueta === 'string' ? etiqueta : Number.isFinite(km) ? `${Math.max(1, Math.round(km))} km` : null;
      revelacion = { paises: trazoPaises, circulos: trazoCirculos, fueraDePaises: fuera, linea: arco, punto: conLinea ? cercano.punto : null, etiqueta: conLinea ? texto : null };
      pedir();
      const destino = destinoDeEncuadre({ zonas, chincheta: pin, cercano, arco });
      if (destino) animarA(destino, DURACION_ENCUADRE_MS);
    },
    // Pista «Zona de búsqueda»: única entrada del círculo, que main.js solo llama tras pedirla [21.5.4].
    // Recibe solo el círculo (centro y radio), nunca la ficha. Encuadra el círculo salvo con { encuadrar: false }.
    mostrarPista({ centro, radioKm } = {}, { atenuada = false, encuadrar: encuadra = true } = {}) {
      if (!centro || !Number.isFinite(centro.lat) || !Number.isFinite(centro.lon) || !Number.isFinite(radioKm)) return;
      const anillo = circuloGeodesico([centro.lat, centro.lon, radioKm], 96);
      const trazo = new Path2D();
      for (const d of COPIAS) anadirAnillo(trazo, anillo, d);
      pista = {
        trazo,
        atenuada: Boolean(atenuada),
        relleno: colorCss('--color-busqueda-relleno', COLORES.busquedaRelleno),
        borde: colorCss('--color-busqueda-trazo', COLORES.busquedaTrazo)
      };
      pedir();
      if (!encuadra) return;
      const puntos = anillo.map(([lon, lat]) => ({ lat, lon }));
      const caja = cajaDePuntos(puntos);
      if (!caja) return;
      const cruza = puntos.some((q) => q.lon < -180 || q.lon > 180);
      const destino =
        cruza || caja.xmax - caja.xmin > 0.7 * 2 * X_MAX
          ? { ...vistaInicial(vista.ancho, vista.alto), escala0: vista.escala0 }
          : encuadrarEnArea(vista, caja, areaDeZoom(), 0.15);
      animarA(destino, DURACION_ENCUADRE_MS);
    },
    // En la revelación el círculo se queda, con la mitad de opacidad.
    atenuarPista(si = true) {
      if (!pista) return;
      pista = { ...pista, atenuada: Boolean(si) };
      pedir();
    },
    hayPista: () => pista !== null,
    limpiarPista() {
      if (!pista) return;
      pista = null;
      pedir();
    },
    // Cambia solo el texto de la etiqueta de km (cambio de idioma en la revelación), sin tocar la vista.
    ponerEtiqueta(texto) {
      if (revelacion?.punto && typeof texto === 'string') {
        revelacion = { ...revelacion, etiqueta: texto };
        pedir();
      }
    },
    limpiarRevelacion() {
      revelacion = null;
      pista = null;
      cancelarAnimacion();
      vista = vistaInicial(vista.ancho, vista.alto);
      ventana.clearTimeout(temporizadorZoom);
      ultimoZoom = 1;
      pedir();
    },
    bloquear(si) {
      bloqueado = Boolean(si);
    },
    destruir() {
      vivo = false;
      ventana.clearTimeout(temporizadorZoom);
      cancelarAnimacion();
      observador?.disconnect();
      contenedor.removeEventListener('pointerdown', alBajar);
      contenedor.removeEventListener('pointermove', alMover);
      contenedor.removeEventListener('pointerup', alSubir);
      contenedor.removeEventListener('pointercancel', alCancelar);
      contenedor.removeEventListener('wheel', alRodar);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, lienzo.width, lienzo.height);
      revelacion = null;
      pista = null;
      chincheta = null;
      arrastrada = null;
      if (marca) marca.hidden = true;
    }
  };
}
