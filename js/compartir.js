// Texto para compartir y envío (share, portapapeles o manual); imagen PNG para compartir [14.3, 15.8].
// Solo importa funciones puras de la caja: las funciones puras no tocan DOM, navigator, document ni Date.now().
import { fraseCaja, esPlenoCaja, filaEmoji } from './caja.js';
import { retoValido } from './juego.js';
import { esPlenoMensaje, filaMensaje, fraseMensaje, totalMensaje, tramoPuntos } from './mensaje.js';
import { formatearMiles } from './diario.js';

export const CUADROS = { A: '🟩', F: '🟥' };

export function rellenar(plantilla, valores) {
  return plantilla.replace(/\{(\w+)\}/g, (marca, clave) =>
    Object.hasOwn(valores, clave) ? String(valores[clave]) : marca
  );
}

export function cuadros(resultados) {
  return [...resultados].map((c) => CUADROS[c] ?? CUADROS.F).join('');
}

// Los aciertos se calculan siempre a partir de `resultados`.
export function textoCompartir({ plantilla, n, nombreModo, resultados, racha, url }) {
  const total = [...resultados].filter((c) => c === 'A').length;
  const valores = { caso: n, aciertos: total, cuadros: cuadros(resultados), racha, url };
  // `nombreModo` es opcional: la plantilla de Headlines no tiene {modo}.
  if (nombreModo !== undefined && nombreModo !== null) valores.modo = nombreModo;
  return rellenar(plantilla, valores);
}

export function urlDelJuego(ubicacion = location) {
  return ubicacion.origin + ubicacion.pathname.replace(/index\.html$/, '');
}

// Dirección de un caso anterior para compartir: ?reto=R&caso=N [16.7, D-313].
export function urlDeCaso(base, n, reto) {
  return retoValido(reto) && Number.isInteger(n) && n >= 1 ? `${base}?reto=${reto}&caso=${n}` : base;
}

export async function compartir(texto, nav = globalThis.navigator) {
  try {
    if (nav && typeof nav.share === 'function') {
      try {
        await nav.share({ text: texto });
        return 'compartido';
      } catch (e) {
        if (e && e.name === 'AbortError') return 'cancelado';
      }
    }
    if (nav && nav.clipboard && typeof nav.clipboard.writeText === 'function') {
      try {
        await nav.clipboard.writeText(texto);
        return 'copiado';
      } catch {
        // pasa al modo manual
      }
    }
  } catch {
    // pasa al modo manual
  }
  return 'manual';
}

// ---------- Imagen PNG para compartir [14.3] ----------

function congelar(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    for (const v of Object.values(o)) congelar(v);
    Object.freeze(o);
  }
  return o;
}

// Medidas y colores de 14.3.4. dibujarTarjeta no usa ningún número fuera de aquí.
export const DISENO = congelar({
  lienzo: { ancho: 1080, alto: 1080 },
  fuentes: { titulos: 'Oswald', titulosPeso: 600, datos: '"Special Elite"' },
  cinta: { alto: 22, raya: 30 },
  cabecera: { yCentro: 94, izquierda: 64, derecha: 1016, logoTam: 60, casoTam: 28, casoTamMin: 22, separacion: 32, anchoMax: 952 },
  carpeta: { izquierda: 64, derecha: 1016, arriba: 158, abajo: 934 },
  pestana: { arriba: 158, alto: 42, relleno: 18, radio: 6, tam: 22, yCentro: 179 },
  marco: { arriba: 200, grosor: 18 },
  papel: { x: 82, y: 218, ancho: 916, alto: 698 },
  contenido: { x: 130, ancho: 820, arriba: 254, abajoBloque: 700, separacion: 20, centroX: 540 },
  tema: { tam: 26, tamMin: 20, linea: 31 },
  sello: {
    giro: -4,
    borde: 8,
    rellenoV: 12,
    rellenoH: 36,
    tituloTam: 40,
    tituloLinea: 44,
    espaciado: 0.12,
    notaTam: 190,
    notaTamMin: 150,
    notaPaso: 10,
    notaLinea: 171,
    estrellaDiametro: 30,
    estrellaInterior: 0.382,
    estrellaPuntas: 5,
    estrellaSeparacion: 14,
    // Mensaje interceptado [18.9.2]: "/ 5.000" a la derecha de la nota, en la misma línea base.
    subnotaTam: 56,
    subnotaSeparacion: 16
  },
  frase: { tam: 46, tamMin: 36, paso: 2, linea: 51, maxLineas: 2 },
  polaroids: {
    ancho: 132,
    alto: 156,
    primerCentroX: 212,
    paso: 164,
    abajo: 876,
    rellenoArriba: 10,
    rellenoLado: 10,
    rellenoAbajo: 30,
    borde: 1,
    giros: [-3, 2, -1, 3, -2],
    marca: {
      grosor: 10,
      bien: [[-22, 2], [-6, 18], [24, -16]],
      mal: [[[-18, -18], [18, 18]], [[18, -18], [-18, 18]]]
    }
  },
  // Fichas de Mensaje interceptado [18.9.2]: cinco fichas de papel con los puntos de cada mensaje.
  // El conjunto (sello + frase + fichas) se centra en vertical entre contenido.arriba y abajo.
  fichas: {
    ancho: 132,
    alto: 156,
    primerCentroX: 212,
    paso: 164,
    abajo: 876,
    giros: [-3, 2, -1, 3, -2],
    borde: 3,
    banda: 14,
    numeroTam: 22,
    numeroY: 40,
    puntosTam: 40,
    puntosTamMin: 28,
    puntosY: 108,
    anchoPuntos: 112,
    notaTamMin: 110,
    margenBloque: 32,
    // Lupa de la ficha con pista [21.9]: trazos de canvas, en coordenadas de la ficha (origen arriba a la izquierda), bajo la banda.
    lupa: { x: 104, y: 34, radio: 9, mango: 8, grosor: 3 }
  },
  // Registro de la caja [15.8.2]: una cápsula por intento con sus pastillas ● ◐ ○ (nunca cifras).
  // El conjunto (sello + frase + registro) se centra en vertical entre contenido.arriba y abajo.
  registro: {
    abajo: 876,
    alto: 52,
    radio: 26,
    paso: 58,
    relleno: 12,
    borde: 1,
    pastilla: 40,
    separacion: 10,
    anillo: 4,
    porColumna: 5,
    columnas: { una: [540], dos: [380, 700], tres: [300, 540, 780] },
    margenBloque: 32,
    notaTamMin: 110
  },
  pie: { yCentro: 995, izquierda: 64, derecha: 1016, rachaTam: 28, rachaTamMin: 20, webTam: 30, cajaAlto: 58, cajaBorde: 3, cajaRellenoH: 20, separacion: 32 },
  confeti: [
    { x: 24, y: 300, lado: 16, giro: 20, color: 'oro' },
    { x: 40, y: 520, lado: 14, giro: -15, color: 'crema' },
    { x: 20, y: 760, lado: 18, giro: 35, color: 'oro' },
    { x: 1056, y: 340, lado: 18, giro: -25, color: 'crema' },
    { x: 1040, y: 600, lado: 14, giro: 40, color: 'oro' },
    { x: 1060, y: 820, lado: 16, giro: -10, color: 'crema' }
  ],
  colores: {
    fondo: '#0b0f17',
    logo: '#e9dcc0',
    caso: '#f2a93b',
    papel: '#e9dcc0',
    tema: '#625a49',
    polaroidBorde: '#cdbf9f',
    acierto: '#1e5d3a',
    fallo: '#9b1c1c',
    marca: '#ffffff',
    web: '#f2a93b',
    oro: '#f2a93b',
    crema: '#e9dcc0',
    capsula: '#f3ead6',
    capsulaPleno: '#f6dc8c',
    capsulaBorde: '#cdbf9f',
    exacta: '#4fa173',
    desplazada: '#f2a93b',
    desplazadaBorde: '#c4841f',
    ausente: '#8f98a8',
    tramoAlto: '#1e5d3a',
    tramoMedio: '#f2a93b',
    tramoMedioTexto: '#9a6a08',
    tramoBajo: '#9b1c1c',
    fichaPlenoBanda: '#f2a93b',
    fichaPlenoTexto: '#7a5406',
    lupa: '#625a49'
  },
  // Color del sello de la caja (sin color, el de la paleta).
  sellos: {
    verde: '#1e5d3a',
    rojo: '#9b1c1c',
    dorado: '#9a6a08'
  },
  paletas: {
    normal: {
      cinta: '#f2c12e',
      marco: '#8a6a3d',
      pestana: '#8a6a3d',
      pestanaTexto: '#e9dcc0',
      sello: '#9b1c1c',
      frase: '#2b2418',
      polaroid: '#f3ead6',
      racha: '#e9dcc0'
    },
    pleno: {
      cinta: '#f2a93b',
      marco: '#f2a93b',
      pestana: '#f2a93b',
      pestanaTexto: '#0b0f17',
      sello: '#9a6a08',
      frase: '#7a5406',
      polaroid: '#f6dc8c',
      racha: '#f2a93b'
    }
  }
});

const RETOS_TARJETA = ['imagenes', 'afirmaciones', 'caja', 'mensaje'];
const RE_RESULTADOS = /^[AF-]{5}$/;
// Longitud del código según el máximo de intentos del modo (Fácil 12, Normal 8, Extremo 6) [15.1, 3.4b].
const LONGITUD_POR_MAX = { 12: 4, 8: 4, 6: 5 };

// Comprueba la partida de la caja que se comparte: solo números (pistas por intento), nunca cifras del código.
function cajaValida(caja) {
  if (caja === null || typeof caja !== 'object') return false;
  const { final, usados, max, pistas } = caja;
  const longitud = LONGITUD_POR_MAX[max];
  if (final !== 'abierta' && final !== 'bloqueada') return false;
  // [3.4b] cierre: null (o sin él) o 'medianoche', este solo con la caja bloqueada.
  const cierre = caja.cierre ?? null;
  if (cierre !== null && (cierre !== 'medianoche' || final !== 'bloqueada')) return false;
  if (!longitud || !Number.isInteger(usados) || usados < 0 || usados > max) return false;
  if (!Array.isArray(pistas) || pistas.length !== usados) return false;
  if (final === 'abierta' && usados < 1) return false;
  return pistas.every(
    (p) => Array.isArray(p) && p.length === 3 && p.every((x) => Number.isInteger(x) && x >= 0) && p[0] + p[1] + p[2] === longitud
  );
}

function pieTarjeta(textos, { archivo, pleno, racha }) {
  if (archivo) return pleno ? textos.archivo_pleno : textos.archivo;
  if (racha === 1) return pleno ? textos.racha_pleno_uno : textos.racha_uno;
  return rellenar(pleno ? textos.racha_pleno : textos.racha, { racha });
}

// Tarjeta de la caja [15.5.4]: sello abierta/bloqueada (dorado en pleno), frase y registro de pistas; sin tema.
function datosTarjetaCaja({ n, fechaTexto, nombreModo, caja, racha, archivo, locale, textos, frases }) {
  if (!cajaValida(caja)) throw new TypeError('caja no válida');
  if (!Array.isArray(frases) || frases.length !== 7) throw new TypeError('frases no válidas');
  const may = (s) => String(s).toLocaleUpperCase(locale);
  const { final, usados, max } = caja;
  const cierre = caja.cierre ?? null;
  const pleno = esPlenoCaja({ final, usados });
  const enArchivo = archivo === true;
  return {
    pleno,
    paleta: pleno ? 'pleno' : 'normal',
    logo: 'identifAI-it',
    caso: rellenar(enArchivo ? textos.caja_archivo : textos.caja, { n, fecha: may(fechaTexto) }),
    pestana: rellenar(textos.pestana_caja, { modo: may(nombreModo ?? '') }),
    tema: null,
    sello: {
      titulo: final === 'abierta' ? textos.sello_caja_abierta : textos.sello_caja_bloqueada,
      estrellas: pleno,
      nota: `${usados}/${max}`,
      color: pleno ? 'dorado' : final === 'abierta' ? 'verde' : 'rojo'
    },
    frase: may(frases[fraseCaja({ final, usados, max, cierre })]),
    polaroids: null,
    registro: caja.pistas.map(([e, d, a]) => [e, d, a]),
    pie: { izquierda: pieTarjeta(textos, { archivo: enArchivo, pleno, racha }), derecha: textos.web }
  };
}

// Tarjeta de Mensaje interceptado [18.9.2]: total en el sello y los puntos de cada mensaje en cinco fichas.
// Nunca idiomas, textos, países, zonas ni si cada mensaje era real o inventado.
function datosTarjetaMensaje({ n, fechaTexto, puntos, racha, archivo, locale, idioma, textos, pista = null }) {
  if (pista !== null && !(Number.isInteger(pista) && pista >= 0 && pista <= 4)) throw new TypeError('pista no válida');
  if (!Array.isArray(puntos) || puntos.length !== 5 || !puntos.every((p) => Number.isInteger(p) && p >= 0 && p <= 1000)) {
    throw new TypeError('puntos no válidos');
  }
  const may = (s) => String(s).toLocaleUpperCase(locale);
  const lengua = idioma ?? (String(locale).startsWith('es') ? 'es' : 'en');
  const total = totalMensaje(puntos);
  const pleno = esPlenoMensaje(puntos);
  const enArchivo = archivo === true;
  return {
    pleno,
    paleta: pleno ? 'pleno' : 'normal',
    logo: 'identifAI-it',
    caso: rellenar(enArchivo ? textos.mensaje_archivo : textos.mensaje, { n, fecha: may(fechaTexto) }),
    pestana: may(textos.pestana_mensaje),
    tema: null,
    sello: {
      titulo: pleno ? textos.sello_pleno : textos.sello,
      estrellas: pleno,
      nota: formatearMiles(total, lengua),
      subnota: textos.total_sobre,
      color: pleno ? 'dorado' : null
    },
    frase: may(textos.frases_mensaje[fraseMensaje(total)]),
    polaroids: null,
    registro: null,
    fichas: puntos.map((p, k) => ({ numero: String(k + 1).padStart(2, '0'), puntos: formatearMiles(p, lengua), tramo: tramoPuntos(p), pista: pista === k })),
    pie: { izquierda: pieTarjeta(textos, { archivo: enArchivo, pleno, racha }), derecha: textos.web }
  };
}

// Datos de la tarjeta: solo acierto o fallo por posición, nunca la verdad de una prueba [14.3.6].
// Con la caja, `caja: {final, usados, max, pistas, cierre}` y `frases` (caja.frases, 7) en lugar de `resultados`.
export function datosTarjeta({ reto, n, fechaTexto, tema, nombreModo, resultados, racha, archivo, locale, textos, caja, frases, puntos, idioma, pista = null }) {
  if (!RETOS_TARJETA.includes(reto)) throw new TypeError('reto no válido');
  if (reto === 'mensaje') return datosTarjetaMensaje({ n, fechaTexto, puntos, racha, archivo, locale, idioma, textos, pista: pista ?? null });
  if (reto === 'caja') return datosTarjetaCaja({ n, fechaTexto, nombreModo, caja, racha, archivo, locale, textos, frases });
  if (typeof resultados !== 'string' || !RE_RESULTADOS.test(resultados)) throw new TypeError('resultados no válidos');
  const may = (s) => String(s).toLocaleUpperCase(locale);
  const polaroids = [...resultados].map((c) => c === 'A');
  const aciertos = polaroids.filter(Boolean).length;
  const pleno = aciertos === 5;
  const enArchivo = archivo === true;
  const frasesReto = reto === 'imagenes' ? textos.frases_imagenes : textos.frases_afirmaciones;
  const izquierda = pieTarjeta(textos, { archivo: enArchivo, pleno, racha });
  const conTema = typeof tema === 'string' && tema.trim() !== '';
  return {
    pleno,
    aciertos,
    paleta: pleno ? 'pleno' : 'normal',
    logo: 'identifAI-it',
    caso: rellenar(enArchivo ? textos.caso_archivo : textos.caso, { n, fecha: may(fechaTexto) }),
    pestana:
      reto === 'imagenes'
        ? rellenar(textos.pestana_imagenes, { modo: may(nombreModo ?? '') })
        : textos.pestana_afirmaciones,
    tema: conTema ? rellenar(textos.tema, { tema: may(tema) }) : null,
    sello: {
      titulo: pleno ? textos.sello_pleno : textos.sello,
      estrellas: pleno,
      nota: rellenar(textos.nota, { aciertos })
    },
    frase: may(frasesReto[aciertos]),
    polaroids,
    pie: { izquierda, derecha: textos.web }
  };
}

// Corte por espacios en, como mucho, maxLineas; null si no cabe.
export function partirLineas(texto, medir, anchoMax, maxLineas = 2) {
  const palabras = String(texto).split(/\s+/).filter(Boolean);
  const lineas = [];
  let actual = '';
  for (const palabra of palabras) {
    if (medir(palabra) > anchoMax) return null;
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (medir(prueba) <= anchoMax) {
      actual = prueba;
    } else {
      lineas.push(actual);
      actual = palabra;
    }
  }
  if (actual) lineas.push(actual);
  return lineas.length <= maxLineas ? lineas : null;
}

// Reserva de solo texto de la caja [15.8.3]: una fila de 🟢🟡⚪ por intento, nunca cifras.
export function textoCompartirCaja({ plantilla, caso, modo, estado, usados, max, filas, racha, url }) {
  const lineas = (Array.isArray(filas) ? filas : []).map((f) => (typeof f === 'string' ? f : filaEmoji(f)));
  return rellenar(plantilla, { caso, modo, estado, usados, max, filas: lineas.join('\n'), racha, url });
}

// Reserva de solo texto de Mensaje interceptado [18.9.3]: total y una fila 🟩🟨🟥 por mensaje, nunca idiomas.
// Con `puntos` (y `idioma`) calcula el total y la fila; `total` y `cuadros` ya preparados mandan si se pasan.
export function textoCompartirMensaje({ plantilla, caso, puntos, idioma, total, cuadros: fila, racha, url }) {
  const totalTexto = total ?? formatearMiles(totalMensaje(puntos), idioma);
  const filaTexto = fila ?? filaMensaje(puntos);
  const valores = { caso, total: typeof totalTexto === 'number' ? formatearMiles(totalTexto, idioma) : totalTexto, cuadros: filaTexto, racha, url };
  return rellenar(plantilla, valores).replace(/\s+$/u, '');
}

export function nombrePng({ reto, n, archivo }) {
  return `identifaiit-${reto}-${n}${archivo ? '-archivo' : ''}.png`;
}

const RAD = Math.PI / 180;

function fuenteTitulos(tam) {
  return `${DISENO.fuentes.titulosPeso} ${tam}px ${DISENO.fuentes.titulos}`;
}

function fuenteDatos(tam) {
  return `${tam}px ${DISENO.fuentes.datos}`;
}

function ancho(ctx, texto) {
  return ctx.measureText(texto).width;
}

// Escribe una línea con su centro óptico en y: la altura de la mayúscula queda centrada en la línea
// (textBaseline 'middle' centra la caja em, que en Oswald deja las cifras altas). Sin métricas, 'middle'.
function textoCentrado(ctx, texto, x, y) {
  const h = ctx.measureText('H').actualBoundingBoxAscent;
  if (typeof h === 'number' && Number.isFinite(h) && h > 0) {
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(texto, x, y + h / 2);
  } else {
    ctx.textBaseline = 'middle';
    ctx.fillText(texto, x, y);
  }
}

// Texto con espaciado entre letras, dibujado letra a letra desde x (alineado a la izquierda).
function anchoEspaciado(ctx, texto, espacio) {
  const letras = [...texto];
  let total = 0;
  for (const l of letras) total += ancho(ctx, l) + espacio;
  return letras.length ? total - espacio : 0;
}

function textoEspaciado(ctx, texto, x, y, espacio) {
  let cx = x;
  for (const l of texto) {
    textoCentrado(ctx, l, cx, y);
    cx += ancho(ctx, l) + espacio;
  }
}

function estrella(ctx, cx, cy, diametro, proporcion) {
  const r = diametro / 2;
  const puntas = DISENO.sello.estrellaPuntas;
  ctx.beginPath();
  for (let i = 0; i < puntas * 2; i++) {
    const radio = i % 2 === 0 ? r : r * proporcion;
    const ang = -Math.PI / 2 + (i * Math.PI) / puntas;
    const x = cx + radio * Math.cos(ang);
    const y = cy + radio * Math.sin(ang);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function dibujarCinta(ctx, color) {
  const { alto, raya } = DISENO.cinta;
  ctx.fillStyle = color;
  for (let x0 = 0; x0 < DISENO.lienzo.ancho + alto; x0 += raya * 2) {
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x0 + raya, 0);
    ctx.lineTo(x0 + raya - alto, alto);
    ctx.lineTo(x0 - alto, alto);
    ctx.closePath();
    ctx.fill();
  }
}

function dibujarCabecera(ctx, datos) {
  const c = DISENO.cabecera;
  ctx.textBaseline = 'middle';
  ctx.font = fuenteTitulos(c.logoTam);
  ctx.textAlign = 'left';
  ctx.fillStyle = DISENO.colores.logo;
  const anchoLogo = ancho(ctx, datos.logo);
  textoCentrado(ctx, datos.logo, c.izquierda, c.yCentro);
  let tam = c.casoTam;
  ctx.font = fuenteDatos(tam);
  while (tam > c.casoTamMin && anchoLogo + c.separacion + ancho(ctx, datos.caso) > c.anchoMax) {
    tam -= 1;
    ctx.font = fuenteDatos(tam);
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = DISENO.colores.caso;
  textoCentrado(ctx, datos.caso, c.derecha, c.yCentro);
}

function dibujarCarpeta(ctx, datos, paleta) {
  const p = DISENO.pestana;
  const k = DISENO.carpeta;
  const m = DISENO.marco;
  // Pestaña con las esquinas superiores redondeadas.
  ctx.font = fuenteTitulos(p.tam);
  const w = ancho(ctx, datos.pestana) + p.relleno * 2;
  const x0 = k.izquierda;
  const y0 = p.arriba;
  const y1 = p.arriba + p.alto;
  ctx.fillStyle = paleta.pestana;
  ctx.beginPath();
  ctx.moveTo(x0, y1);
  ctx.lineTo(x0, y0 + p.radio);
  ctx.arcTo(x0, y0, x0 + p.radio, y0, p.radio);
  ctx.lineTo(x0 + w - p.radio, y0);
  ctx.arcTo(x0 + w, y0, x0 + w, y0 + p.radio, p.radio);
  ctx.lineTo(x0 + w, y1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = paleta.pestanaTexto;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  textoCentrado(ctx, datos.pestana, x0 + w / 2, p.yCentro);
  // Marco y papel.
  ctx.fillStyle = paleta.marco;
  ctx.fillRect(k.izquierda, m.arriba, k.derecha - k.izquierda, k.abajo - m.arriba);
  const pa = DISENO.papel;
  ctx.fillStyle = DISENO.colores.papel;
  ctx.fillRect(pa.x, pa.y, pa.ancho, pa.alto);
}

// Medidas del sello para una nota de tamaño dado.
function medirSello(ctx, datos, notaTam) {
  const s = DISENO.sello;
  ctx.font = fuenteTitulos(s.tituloTam);
  const anchoTitulo = anchoEspaciado(ctx, datos.sello.titulo, s.espaciado * s.tituloTam);
  const anchoGrupo = datos.sello.estrellas
    ? anchoTitulo + 2 * (s.estrellaSeparacion + s.estrellaDiametro)
    : anchoTitulo;
  ctx.font = fuenteTitulos(notaTam);
  const anchoSoloNota = ancho(ctx, datos.sello.nota);
  let anchoNota = anchoSoloNota;
  if (datos.sello.subnota) {
    ctx.font = fuenteTitulos(s.subnotaTam);
    anchoNota += s.subnotaSeparacion + ancho(ctx, datos.sello.subnota);
  }
  const notaLinea = Math.round((s.notaLinea * notaTam) / s.notaTam);
  return {
    anchoTitulo,
    anchoSoloNota,
    anchoNota,
    ancho: Math.max(anchoGrupo, anchoNota) + 2 * s.rellenoH + 2 * s.borde,
    alto: 2 * s.borde + 2 * s.rellenoV + s.tituloLinea + notaLinea,
    notaLinea
  };
}

function dibujarSello(ctx, datos, paleta, cy, notaTam, medida) {
  const s = DISENO.sello;
  const cx = DISENO.contenido.centroX;
  const { ancho: w, alto: h } = medida;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(s.giro * RAD);
  const color = DISENO.sellos[datos.sello.color] ?? paleta.sello;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = s.borde;
  ctx.strokeRect(-w / 2 + s.borde / 2, -h / 2 + s.borde / 2, w - s.borde, h - s.borde);
  const yTitulo = -h / 2 + s.borde + s.rellenoV + s.tituloLinea / 2;
  ctx.font = fuenteTitulos(s.tituloTam);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const xTitulo = -medida.anchoTitulo / 2;
  textoEspaciado(ctx, datos.sello.titulo, xTitulo, yTitulo, s.espaciado * s.tituloTam);
  if (datos.sello.estrellas) {
    const d = s.estrellaDiametro;
    estrella(ctx, xTitulo - s.estrellaSeparacion - d / 2, yTitulo, d, s.estrellaInterior);
    estrella(ctx, -xTitulo + s.estrellaSeparacion + d / 2, yTitulo, d, s.estrellaInterior);
  }
  ctx.font = fuenteTitulos(notaTam);
  const yNota = -h / 2 + s.borde + s.rellenoV + s.tituloLinea + medida.notaLinea / 2;
  if (datos.sello.subnota) {
    // Nota y subnota ("/ 5.000") en la misma línea base, el conjunto centrado en el sello [18.9.2].
    const x0 = -medida.anchoNota / 2;
    ctx.textAlign = 'left';
    const alto = ctx.measureText('H').actualBoundingBoxAscent;
    const conMetricas = typeof alto === 'number' && Number.isFinite(alto) && alto > 0;
    const base = conMetricas ? yNota + alto / 2 : yNota;
    ctx.textBaseline = conMetricas ? 'alphabetic' : 'middle';
    ctx.fillText(datos.sello.nota, x0, base);
    ctx.font = fuenteTitulos(s.subnotaTam);
    ctx.fillText(datos.sello.subnota, x0 + medida.anchoSoloNota + s.subnotaSeparacion, base);
  } else {
    ctx.textAlign = 'center';
    textoCentrado(ctx, datos.sello.nota, 0, yNota);
  }
  ctx.restore();
}

// Medidas del bloque (tema, sello y frase) para caber en `disponible` px de alto.
// Con `girado`, el hueco del sello es el de su caja ya girada (la frase nunca toca la esquina más baja).
function planBloque(ctx, datos, disponible, { notaTamMin = DISENO.sello.notaTamMin, girado = false } = {}) {
  const c = DISENO.contenido;
  const t = DISENO.tema;
  const s = DISENO.sello;
  const f = DISENO.frase;
  // Tema: baja de 1 en 1 px hasta caber.
  let temaTam = t.tam;
  if (datos.tema) {
    ctx.font = fuenteDatos(temaTam);
    while (temaTam > t.tamMin && ancho(ctx, datos.tema) > c.ancho) {
      temaTam -= 1;
      ctx.font = fuenteDatos(temaTam);
    }
  }
  // Frase: hasta 2 líneas, bajando de 2 en 2 px.
  const partir = (tam, max) => {
    ctx.font = fuenteTitulos(tam);
    return partirLineas(datos.frase, (x) => ancho(ctx, x), c.ancho, max);
  };
  let fraseTam = f.tam;
  let lineas = partir(fraseTam, f.maxLineas);
  while (!lineas && fraseTam > f.tamMin) {
    fraseTam -= f.paso;
    lineas = partir(fraseTam, f.maxLineas);
  }
  // Nunca se recorta: si aun así no cabe, más líneas.
  if (!lineas) lineas = partir(fraseTam, Infinity) ?? [datos.frase];
  const lineaFrase = (tam) => Math.round((f.linea * tam) / f.tam);
  // Ajuste de reserva: primero la nota, después la frase.
  const altoTema = datos.tema ? t.linea + c.separacion : 0;
  let notaTam = s.notaTam;
  let medida = medirSello(ctx, datos, notaTam);
  const giro = Math.abs(s.giro * RAD);
  const altoSello = () => (girado ? medida.alto * Math.cos(giro) + medida.ancho * Math.sin(giro) : medida.alto);
  const total = () => altoTema + altoSello() + c.separacion + lineas.length * lineaFrase(fraseTam);
  while (total() > disponible && notaTam > notaTamMin) {
    notaTam -= s.notaPaso;
    medida = medirSello(ctx, datos, notaTam);
  }
  while (total() > disponible && fraseTam > f.tamMin) {
    fraseTam -= f.paso;
    lineas = partir(fraseTam, f.maxLineas) ?? lineas;
  }
  return { temaTam, fraseTam, lineas, notaTam, medida, altoTema, altoSello: altoSello(), alto: total() };
}

function pintarBloque(ctx, datos, paleta, plan, yArriba) {
  const c = DISENO.contenido;
  const t = DISENO.tema;
  const f = DISENO.frase;
  const { temaTam, fraseTam, lineas, notaTam, medida, altoTema, altoSello } = plan;
  const lineaFrase = (tam) => Math.round((f.linea * tam) / f.tam);
  let y = yArriba;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (datos.tema) {
    ctx.font = fuenteDatos(temaTam);
    ctx.fillStyle = DISENO.colores.tema;
    textoCentrado(ctx, datos.tema, c.centroX, y + t.linea / 2);
    y += altoTema;
  }
  dibujarSello(ctx, datos, paleta, y + altoSello / 2, notaTam, medida);
  y += altoSello + c.separacion;
  ctx.font = fuenteTitulos(fraseTam);
  ctx.fillStyle = paleta.frase;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lf = lineaFrase(fraseTam);
  for (const linea of lineas) {
    textoCentrado(ctx, linea, c.centroX, y + lf / 2);
    y += lf;
  }
}

// Tema, sello y frase, centrados en vertical en la zona superior del papel.
function dibujarBloque(ctx, datos, paleta, abajo = DISENO.contenido.abajoBloque) {
  const c = DISENO.contenido;
  const disponible = abajo - c.arriba;
  const plan = planBloque(ctx, datos, disponible);
  pintarBloque(ctx, datos, paleta, plan, c.arriba + (disponible - plan.alto) / 2);
}

function dibujarPolaroids(ctx, datos, paleta) {
  const p = DISENO.polaroids;
  const col = DISENO.colores;
  const cy = p.abajo - p.alto / 2;
  const interiorAncho = p.ancho - 2 * p.rellenoLado;
  const interiorAlto = p.alto - p.rellenoArriba - p.rellenoAbajo;
  const ix = -p.ancho / 2 + p.rellenoLado;
  const iy = -p.alto / 2 + p.rellenoArriba;
  const mx = ix + interiorAncho / 2;
  const my = iy + interiorAlto / 2;
  datos.polaroids.forEach((acierto, k) => {
    ctx.save();
    ctx.translate(p.primerCentroX + p.paso * k, cy);
    ctx.rotate(p.giros[k] * RAD);
    ctx.fillStyle = paleta.polaroid;
    ctx.fillRect(-p.ancho / 2, -p.alto / 2, p.ancho, p.alto);
    ctx.strokeStyle = col.polaroidBorde;
    ctx.lineWidth = p.borde;
    ctx.strokeRect(-p.ancho / 2 + p.borde / 2, -p.alto / 2 + p.borde / 2, p.ancho - p.borde, p.alto - p.borde);
    ctx.fillStyle = acierto ? col.acierto : col.fallo;
    ctx.fillRect(ix, iy, interiorAncho, interiorAlto);
    ctx.strokeStyle = col.marca;
    ctx.lineWidth = p.marca.grosor;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const trazos = acierto ? [p.marca.bien] : p.marca.mal;
    for (const trazo of trazos) {
      ctx.beginPath();
      trazo.forEach(([x, y], i) => {
        if (i === 0) ctx.moveTo(mx + x, my + y);
        else ctx.lineTo(mx + x, my + y);
      });
      ctx.stroke();
    }
    ctx.restore();
  });
}

function colorTramo(tramo) {
  const col = DISENO.colores;
  return tramo === 'alto' ? col.tramoAlto : tramo === 'medio' ? col.tramoMedio : col.tramoBajo;
}

// Lupa pequeña (círculo y mango a 45°) en la esquina superior derecha de la ficha: se usó la pista en ese mensaje [21.9].
function dibujarLupa(ctx) {
  const f = DISENO.fichas;
  const l = f.lupa;
  const cx = -f.ancho / 2 + l.x;
  const cy = -f.alto / 2 + l.y;
  const d = l.radio * Math.SQRT1_2;
  ctx.save();
  ctx.strokeStyle = DISENO.colores.lupa;
  ctx.lineWidth = l.grosor;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, l.radio, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + d, cy + d);
  ctx.lineTo(cx + d + l.mango * Math.SQRT1_2, cy + d + l.mango * Math.SQRT1_2);
  ctx.stroke();
  ctx.restore();
}

// Cinco fichas de papel con la banda del color del tramo (en pleno, todas doradas) [18.9.2].
function dibujarFichas(ctx, datos, paleta, yArriba) {
  const f = DISENO.fichas;
  const col = DISENO.colores;
  const cy = yArriba + f.alto / 2;
  datos.fichas.forEach((ficha, k) => {
    const banda = datos.pleno ? col.fichaPlenoBanda : colorTramo(ficha.tramo);
    const texto = datos.pleno ? col.fichaPlenoTexto : ficha.tramo === 'medio' ? col.tramoMedioTexto : colorTramo(ficha.tramo);
    ctx.save();
    ctx.translate(f.primerCentroX + f.paso * k, cy);
    ctx.rotate(f.giros[k] * RAD);
    ctx.fillStyle = paleta.polaroid;
    ctx.fillRect(-f.ancho / 2, -f.alto / 2, f.ancho, f.alto);
    ctx.strokeStyle = banda;
    ctx.lineWidth = f.borde;
    ctx.strokeRect(-f.ancho / 2 + f.borde / 2, -f.alto / 2 + f.borde / 2, f.ancho - f.borde, f.alto - f.borde);
    ctx.fillStyle = banda;
    ctx.fillRect(-f.ancho / 2, -f.alto / 2, f.ancho, f.banda);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = fuenteDatos(f.numeroTam);
    ctx.fillStyle = col.tema;
    textoCentrado(ctx, ficha.numero, 0, -f.alto / 2 + f.numeroY);
    let tam = f.puntosTam;
    ctx.font = fuenteTitulos(tam);
    while (tam > f.puntosTamMin && ancho(ctx, ficha.puntos) > f.anchoPuntos) {
      tam -= 1;
      ctx.font = fuenteTitulos(tam);
    }
    ctx.fillStyle = texto;
    textoCentrado(ctx, ficha.puntos, 0, -f.alto / 2 + f.puntosY);
    if (ficha.pista) dibujarLupa(ctx);
    ctx.restore();
  });
}

// Mensaje interceptado: sello, frase y fichas se centran juntos en vertical en el papel [18.9.2].
function dibujarMensaje(ctx, datos, paleta) {
  const c = DISENO.contenido;
  const f = DISENO.fichas;
  const alto = f.abajo - c.arriba;
  const plan = planBloque(ctx, datos, alto - f.alto - f.margenBloque, { notaTamMin: f.notaTamMin, girado: true });
  const yArriba = c.arriba + (alto - (plan.alto + f.margenBloque + f.alto)) / 2;
  pintarBloque(ctx, datos, paleta, plan, yArriba);
  dibujarFichas(ctx, datos, paleta, yArriba + plan.alto + f.margenBloque);
}

// Alto del registro: hasta 5 cápsulas por columna.
export function altoRegistro(usados) {
  const r = DISENO.registro;
  const filas = Math.min(usados, r.porColumna);
  if (filas <= 0) return 0;
  return filas * r.alto + (filas - 1) * (r.paso - r.alto);
}

function pastilla(ctx, tipo, cx, cy) {
  const r = DISENO.registro;
  const col = DISENO.colores;
  const radio = r.pastilla / 2;
  const interior = radio - r.anillo / 2;
  if (tipo === 'exacta') {
    ctx.fillStyle = col.exacta;
    ctx.beginPath();
    ctx.arc(cx, cy, radio, 0, 2 * Math.PI);
    ctx.fill();
    return;
  }
  if (tipo === 'desplazada') {
    // Mitad izquierda rellena y anillo.
    ctx.fillStyle = col.desplazada;
    ctx.beginPath();
    ctx.arc(cx, cy, radio, Math.PI / 2, (3 * Math.PI) / 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = tipo === 'desplazada' ? col.desplazadaBorde : col.ausente;
  ctx.lineWidth = r.anillo;
  ctx.beginPath();
  ctx.arc(cx, cy, interior, 0, 2 * Math.PI);
  ctx.stroke();
}

function capsula(ctx, x, y, ancho, color) {
  const r = DISENO.registro;
  const rad = r.radio;
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + ancho - rad, y);
  ctx.arcTo(x + ancho, y, x + ancho, y + rad, rad);
  ctx.arcTo(x + ancho, y + r.alto, x + ancho - rad, y + r.alto, rad);
  ctx.lineTo(x + rad, y + r.alto);
  ctx.arcTo(x, y + r.alto, x, y + rad, rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = DISENO.colores.capsulaBorde;
  ctx.lineWidth = r.borde;
  ctx.stroke();
}

// Una cápsula por intento hecho, con sus pastillas ordenadas ● ◐ ○; 1 columna hasta 5, 2 de 6 a 10 y
// [3.4b] 3 con 11 o 12 (solo Fácil), alineadas arriba: el bloque sigue midiendo 5 filas [15.8.2, D-300].
function dibujarRegistro(ctx, datos, arriba) {
  const r = DISENO.registro;
  const filas = datos.registro;
  if (!Array.isArray(filas) || filas.length === 0) return;
  const longitud = filas[0][0] + filas[0][1] + filas[0][2];
  const ancho = 2 * r.relleno + longitud * r.pastilla + (longitud - 1) * r.separacion;
  const { una, dos, tres } = r.columnas;
  const centros = filas.length > 2 * r.porColumna ? tres : filas.length > r.porColumna ? dos : una;
  const fondo = datos.pleno ? DISENO.colores.capsulaPleno : DISENO.colores.capsula;
  filas.forEach(([e, d, a], k) => {
    const cx = centros[Math.floor(k / r.porColumna)];
    const y = arriba + (k % r.porColumna) * r.paso;
    const x = cx - ancho / 2;
    capsula(ctx, x, y, ancho, fondo);
    const tipos = [...Array(e).fill('exacta'), ...Array(d).fill('desplazada'), ...Array(a).fill('ausente')];
    tipos.forEach((tipo, i) => {
      pastilla(ctx, tipo, x + r.relleno + r.pastilla / 2 + i * (r.pastilla + r.separacion), y + r.alto / 2);
    });
  });
}

function dibujarCaja(ctx, datos, paleta) {
  const c = DISENO.contenido;
  const r = DISENO.registro;
  const alto = r.abajo - c.arriba;
  const altoReg = altoRegistro(datos.registro.length);
  const plan = planBloque(ctx, datos, alto - altoReg - r.margenBloque, { notaTamMin: r.notaTamMin, girado: true });
  const yArriba = c.arriba + (alto - (plan.alto + r.margenBloque + altoReg)) / 2;
  pintarBloque(ctx, datos, paleta, plan, yArriba);
  dibujarRegistro(ctx, datos, yArriba + plan.alto + r.margenBloque);
}

function dibujarPie(ctx, datos, paleta) {
  const p = DISENO.pie;
  ctx.textBaseline = 'middle';
  // Caja de la web, alineada a la derecha.
  ctx.font = fuenteTitulos(p.webTam);
  const anchoCaja = ancho(ctx, datos.pie.derecha) + 2 * p.cajaRellenoH + 2 * p.cajaBorde;
  const xCaja = p.derecha - anchoCaja;
  const yCaja = p.yCentro - p.cajaAlto / 2;
  ctx.strokeStyle = DISENO.colores.web;
  ctx.lineWidth = p.cajaBorde;
  ctx.strokeRect(xCaja + p.cajaBorde / 2, yCaja + p.cajaBorde / 2, anchoCaja - p.cajaBorde, p.cajaAlto - p.cajaBorde);
  ctx.fillStyle = DISENO.colores.web;
  ctx.textAlign = 'center';
  textoCentrado(ctx, datos.pie.derecha, xCaja + anchoCaja / 2, p.yCentro);
  // Racha a la izquierda; baja de tamaño si tocara la caja.
  let tam = p.rachaTam;
  ctx.font = fuenteDatos(tam);
  while (tam > p.rachaTamMin && p.izquierda + ancho(ctx, datos.pie.izquierda) + p.separacion > xCaja) {
    tam -= 1;
    ctx.font = fuenteDatos(tam);
  }
  ctx.fillStyle = paleta.racha;
  ctx.textAlign = 'left';
  textoCentrado(ctx, datos.pie.izquierda, p.izquierda, p.yCentro);
}

function dibujarConfeti(ctx) {
  for (const c of DISENO.confeti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.giro * RAD);
    ctx.fillStyle = DISENO.colores[c.color];
    ctx.fillRect(-c.lado / 2, -c.lado / 2, c.lado, c.lado);
    ctx.restore();
  }
}

// Dibuja la tarjeta de 14.3.4. Nunca drawImage, putImageData ni createPattern.
export function dibujarTarjeta(ctx, datos) {
  const paleta = DISENO.paletas[datos.paleta] ?? DISENO.paletas.normal;
  const { ancho: w, alto: h } = DISENO.lienzo;
  ctx.save();
  ctx.fillStyle = DISENO.colores.fondo;
  ctx.fillRect(0, 0, w, h);
  dibujarCinta(ctx, paleta.cinta);
  dibujarCabecera(ctx, datos);
  dibujarCarpeta(ctx, datos, paleta);
  if (Array.isArray(datos.fichas)) {
    dibujarMensaje(ctx, datos, paleta);
  } else if (Array.isArray(datos.registro)) {
    // La caja: sello, frase y registro se centran juntos en vertical en el papel [15.8.2].
    dibujarCaja(ctx, datos, paleta);
  } else {
    dibujarBloque(ctx, datos, paleta);
    dibujarPolaroids(ctx, datos, paleta);
  }
  dibujarPie(ctx, datos, paleta);
  if (datos.pleno) dibujarConfeti(ctx);
  ctx.restore();
}

const FUENTES_PNG = ['600 60px Oswald', '28px "Special Elite"'];

// Espera las dos fuentes alojadas con un tope; false si no cargan [14.3.3].
async function fuentesListas(doc, tope) {
  const fuentes = doc?.fonts;
  if (!fuentes || typeof fuentes.load !== 'function') return false;
  let reloj = null;
  const limite = new Promise((resolver) => {
    reloj = setTimeout(() => resolver(false), tope);
  });
  const carga = Promise.all(FUENTES_PNG.map((f) => fuentes.load(f))).then(
    (listas) => listas.every((l) => Array.isArray(l) && l.some((cara) => cara?.status === 'loaded')),
    () => false
  );
  try {
    const ok = await Promise.race([carga, limite]);
    if (!ok) return false;
    return typeof fuentes.check !== 'function' || FUENTES_PNG.every((f) => fuentes.check(f));
  } finally {
    clearTimeout(reloj);
  }
}

// Genera el PNG en memoria (Blob) o null si no se puede (sin canvas, sin fuentes, toBlob nulo).
export async function crearPng(datos, { doc = globalThis.document, tope = 3000 } = {}) {
  try {
    if (!(await fuentesListas(doc, tope))) return null;
    const lienzo = doc.createElement('canvas');
    lienzo.width = DISENO.lienzo.ancho;
    lienzo.height = DISENO.lienzo.alto;
    const ctx = lienzo.getContext?.('2d');
    if (!ctx || typeof lienzo.toBlob !== 'function') return null;
    dibujarTarjeta(ctx, datos);
    return await new Promise((resolver) => {
      try {
        lienzo.toBlob((blob) => resolver(blob ?? null), 'image/png');
      } catch {
        resolver(null);
      }
    });
  } catch {
    return null;
  }
}

// Comparte el PNG (Web Share con archivos) o lo descarga y copia el texto. Nunca lanza.
export async function compartirPng({ blob, nombre, texto }, nav = globalThis.navigator, doc = globalThis.document) {
  try {
    let archivo = null;
    try {
      archivo = new File([blob], nombre, { type: 'image/png' });
    } catch {
      archivo = null;
    }
    if (archivo && nav && typeof nav.canShare === 'function' && typeof nav.share === 'function') {
      let puede = false;
      try {
        puede = nav.canShare({ files: [archivo], text: texto }) === true;
      } catch {
        puede = false;
      }
      if (puede) {
        try {
          await nav.share({ files: [archivo], text: texto });
          return 'compartido';
        } catch (e) {
          if (e && e.name === 'AbortError') return 'cancelado';
        }
      }
    }
    try {
      const url = globalThis.URL.createObjectURL(blob);
      const a = doc.createElement('a');
      a.href = url;
      a.download = nombre;
      doc.body.append(a);
      a.click();
      a.remove();
      const reloj = setTimeout(() => {
        try {
          globalThis.URL.revokeObjectURL(url);
        } catch {
          // nada
        }
      }, 10000);
      reloj?.unref?.(); // en Node (tests) no retiene el proceso
    } catch {
      return 'fallo';
    }
    try {
      await nav.clipboard.writeText(texto);
      return 'descargado-copiado';
    } catch {
      return 'descargado';
    }
  } catch {
    return 'fallo';
  }
}
