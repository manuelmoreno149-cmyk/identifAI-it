// Reglas del juego y máquina de estados (funciones puras).
import {
  desofuscar,
  desofuscarFicha,
  desofuscarAfirmacion,
  desofuscarAclaracion,
  idiomaValido,
  IDIOMA_POR_DEFECTO
} from './diario.js';
import {
  CAJA_MODOS,
  MODO_CAJA_POR_DEFECTO,
  bloqueDeModo,
  modoCajaValido,
  partidaCajaNueva,
  reanudarCaja,
  transicionCaja
} from './caja.js';
import {
  desofuscarFichaMensaje,
  desofuscarPistaMensaje,
  desofuscarTextoMensaje,
  enCursoMensajeValido,
  partidaMensajeNueva,
  reanudarMensaje,
  respondidosMensaje,
  totalMensaje,
  transicionMensaje,
  traduccionDe
} from './mensaje.js';

// Milisegundos de observación por prueba; null = sin límite [D-81].
export const MODOS = Object.freeze({ investigador: null, normal: 3000, perro: 1000 });
export const MODO_POR_DEFECTO = 'normal';
export const VOTOS = { autentica: 0, generada: 1 };

// Retos [D-98].
export const RETOS = Object.freeze(['imagenes', 'afirmaciones', 'caja', 'mensaje']);
export const RETO_POR_DEFECTO = 'imagenes';

// Teclas de voto por idioma y reto [D-122, D-156]. Congelada en profundidad.
export const TECLAS = Object.freeze({
  en: Object.freeze({
    imagenes: Object.freeze({ r: 'autentica', i: 'generada' }),
    afirmaciones: Object.freeze({ f: 'autentica', k: 'generada' })
  }),
  es: Object.freeze({
    imagenes: Object.freeze({ r: 'autentica', i: 'generada' }),
    afirmaciones: Object.freeze({ d: 'autentica', b: 'generada' })
  })
});

// Umbral de una ausencia en Fact or Fake [D-115].
export const OCULTA_MAX_MS = 3000;

const ESTADOS_CODIGO = { A: 'acierto', F: 'fallo' };

export function modoValido(modo) {
  return typeof modo === 'string' && Object.hasOwn(MODOS, modo);
}

export function retoValido(reto) {
  return typeof reto === 'string' && RETOS.includes(reto);
}

// Voto de una tecla en el reto y el idioma, o null [D-122, D-156].
export function votoDeTecla(reto, tecla, idioma = IDIOMA_POR_DEFECTO) {
  if (!idiomaValido(idioma) || !retoValido(reto) || typeof tecla !== 'string' || tecla.length !== 1) return null;
  const tabla = TECLAS[idioma][reto];
  if (!tabla) return null; // la caja no tiene teclas de voto
  const minuscula = tecla.toLowerCase();
  return Object.hasOwn(tabla, minuscula) ? tabla[minuscula] : null;
}

// Tecla de la pista de Mensaje interceptado: H (hint) en inglés, P (pista) en español [21.5.5, DP-212].
export function teclaPista(idioma = IDIOMA_POR_DEFECTO) {
  return idioma === 'es' ? 'p' : 'h';
}

// Tecla en mayúscula de un voto en el reto y el idioma, o null.
export function teclaDeVoto(reto, voto, idioma = IDIOMA_POR_DEFECTO) {
  if (!idiomaValido(idioma) || !retoValido(reto) || typeof voto !== 'string') return null;
  if (!TECLAS[idioma][reto]) return null;
  const par = Object.entries(TECLAS[idioma][reto]).find(([, v]) => v === voto);
  return par ? par[0].toUpperCase() : null;
}

// Conjunto de mensajes finales del reto [D-134].
export function mensajesDelReto(reto, final) {
  if (!retoValido(reto) || reto === 'caja' || reto === 'mensaje' || final === null || typeof final !== 'object' || Array.isArray(final)) return null;
  return reto === 'afirmaciones' ? final.mensajes_afirmaciones : final.mensajes;
}

export function ocultacionEsFallo(ocultoMs) {
  return typeof ocultoMs === 'number' && ocultoMs > OCULTA_MAX_MS;
}

function intervalo(fin, inicio) {
  if (typeof fin !== 'number' || typeof inicio !== 'number') return 0;
  const d = fin - inicio;
  return Number.isFinite(d) ? d : 0;
}

// inicio y fin: {perf, fecha}. Nunca lanza y nunca es negativo [D-115].
export function medirOculta(inicio, fin) {
  try {
    return Math.max(0, intervalo(fin?.perf, inicio?.perf), intervalo(fin?.fecha, inicio?.fecha));
  } catch {
    return 0;
  }
}

export function corregir(voto, verdad) {
  return VOTOS[voto] === verdad ? 'A' : 'F';
}

export function contarAciertos(resultados) {
  return [...resultados].filter((c) => c === 'A').length;
}

export function estadoDeCodigo(codigo) {
  return typeof codigo === 'string' && Object.hasOwn(ESTADOS_CODIGO, codigo) ? ESTADOS_CODIGO[codigo] : null;
}

// Voto que dijo el jugador (0 = autentica/fact, 1 = generada/fake) a partir de la verdad y el código A/F.
// Un fallo (incluida la ausencia) es el voto contrario a la verdad. Sin dato válido: null.
export function votoDicho(verdad, codigo) {
  if (verdad !== 0 && verdad !== 1) return null;
  const estado = estadoDeCodigo(codigo);
  if (estado === 'acierto') return verdad;
  if (estado === 'fallo') return 1 - verdad;
  return null;
}

// Etiqueta de la pantalla de resultado: partes unidas con " · ", saltando las vacías.
export function etiquetaResultado(partes) {
  return partes.filter((p) => typeof p === 'string' && p.trim() !== '').join(' · ');
}

export function elegirVariante(lista, aleatorio = Math.random) {
  return lista[Math.floor(aleatorio() * lista.length)];
}

export function mensajeFinal(aciertos, mensajes) {
  if (!Number.isInteger(aciertos) || aciertos < 0 || aciertos > 5) {
    throw new RangeError(`Aciertos fuera de rango: ${aciertos}`);
  }
  return mensajes[aciertos];
}

// Tamaño de letra de la afirmación en la revelación de ¿Dato o Bulo?: el mayor, de `inicio` hacia abajo de a 1 px
// hasta `minimo`, para el que `cabe(px)` es verdadero; si ni el mínimo cabe, se queda en el mínimo (y hay scroll interno).
export function elegirTamanoLetra(inicio, minimo, cabe) {
  const arriba = Math.max(minimo, Math.floor(inicio));
  for (let px = arriba; px > minimo; px--) {
    if (cabe(px)) return px;
  }
  return minimo;
}

// Recorta la confesión mostrada en el veredicto sin partir puntos de código [D-88].
export function recortarFicha(texto, max = 90) {
  if (typeof texto !== 'string') return { texto: '', recortada: false };
  const limpio = texto.replace(/\s+/gu, ' ').trim();
  const puntos = [...limpio];
  if (puntos.length <= max) return { texto: limpio, recortada: false };
  let corte = puntos.slice(0, max - 1);
  const ultimoEspacio = corte.lastIndexOf(' ');
  if (ultimoEspacio > 0) corte = corte.slice(0, ultimoEspacio);
  return { texto: corte.join('').trimEnd() + '…', recortada: true };
}

export function estadoInicial({ modo, modoCaja, reto, idioma } = {}) {
  return {
    pantalla: 'iniciando',
    fase: null,
    reto: retoValido(reto) ? reto : RETO_POR_DEFECTO,
    modo: modoValido(modo) ? modo : MODO_POR_DEFECTO,
    modoCaja: modoCajaValido(modoCaja) ? modoCaja : MODO_CAJA_POR_DEFECTO,
    idioma: idiomaValido(idioma) ? idioma : IDIOMA_POR_DEFECTO,
    retos: {
      imagenes: { caso: null, jugado: false },
      afirmaciones: { caso: null, jugado: false },
      caja: { caso: null, jugado: false, enCurso: null },
      mensaje: { caso: null, jugado: false, enCurso: null }
    },
    archivo: false,
    fecha: null,
    n: null,
    tema: null,
    pruebas: [],
    textos: null,
    clave: null,
    fichas: null,
    bloque: null, // solo el bloque ofuscado del modo de la partida de la caja (bloqueDeModo) [D-294]
    caja: null, // partida de la caja (pantallas caja, resultado y ya-jugado de la caja) [15.4.2]
    mensaje: null, // partida de Mensaje interceptado (pantallas mensaje, resultado y ya-jugado del reto) [18.3.2]
    indice: 0,
    resultados: '-----',
    activo: false,
    tapada: false,
    texto: null,
    revelada: null,
    ficha: null,
    motivo: null,
    error: null
  };
}

// Copia del caso del reto elegido (CARGADO, ABRIR_RETO, VOLVER_PORTADA). tema, textos y fichas son {en, es}.
function copiarCaso(retos, reto) {
  const caso = retos[reto].caso;
  const imagenes = reto === 'imagenes';
  if (!caso) {
    return { n: null, tema: null, pruebas: imagenes ? [] : null, textos: null, clave: null, fichas: null, bloque: null };
  }
  if (reto === 'caja') {
    return { n: caso.n, tema: caso.tema ?? null, pruebas: null, textos: null, clave: caso.clave, fichas: null, bloque: null };
  }
  if (reto === 'mensaje') {
    // Los bloques ofuscados se quedan en retos.mensaje.caso: solo los lee transicionMensaje [18.3.2].
    return { n: caso.n, tema: null, pruebas: null, textos: null, clave: caso.clave, fichas: null, bloque: null };
  }
  return {
    n: caso.n,
    tema: caso.tema,
    pruebas: imagenes ? caso.pruebas : null,
    textos: imagenes ? null : (caso.textos ?? null),
    clave: caso.clave,
    fichas: caso.fichas ?? null,
    bloque: null
  };
}

// Partida en curso de la caja que se puede reanudar: {modo, intentos, pistas, notas} o null.
function enCursoValido(x) {
  if (x === null || typeof x !== 'object' || !modoCajaValido(x.modo)) return null;
  if (!Array.isArray(x.intentos) || !Array.isArray(x.pistas) || typeof x.notas !== 'string') return null;
  return { modo: x.modo, intentos: [...x.intentos], pistas: x.pistas.map((p) => [...p]), notas: x.notas };
}

function normalizarRetos(retos) {
  const uno = (r) => ({ caso: r?.caso ?? null, jugado: r?.jugado === true });
  const caja = uno(retos?.caja);
  caja.enCurso = caja.jugado ? null : enCursoValido(retos?.caja?.enCurso);
  const mensaje = uno(retos?.mensaje);
  mensaje.enCurso = mensaje.jugado ? null : enCursoMensajeValido(retos?.mensaje?.enCurso);
  return { imagenes: uno(retos?.imagenes), afirmaciones: uno(retos?.afirmaciones), caja, mensaje };
}

// Lo que se guarda de una partida de la caja sin terminar (para reanudarla).
function resumenCaja(caja) {
  return { modo: caja.modo, intentos: [...caja.intentos], pistas: caja.pistas.map((p) => [...p]), notas: caja.notas };
}

function conRetoCaja(estado, cambios) {
  return { ...estado.retos, caja: { ...estado.retos.caja, ...cambios } };
}

const LIMPIO = { fase: null, activo: false, tapada: false, texto: null, revelada: null, ficha: null, motivo: null, mensaje: null };

function conRetoMensaje(estado, cambios) {
  return { ...estado.retos, mensaje: { ...estado.retos.mensaje, ...cambios } };
}

// Datos que transicionMensaje necesita del caso (bloques ofuscados, solo ahí) [18.3.2].
function datosMensaje(estado) {
  const caso = estado.retos.mensaje.caso;
  return { clave: caso.clave, n: caso.n, textos: caso.textos, fichas: caso.fichas, traducciones: caso.traducciones, pistas: caso.pistas ?? null, version: caso.version };
}

const aErrorCalendario = (estado) => ({ ...estado, ...LIMPIO, pantalla: 'error', error: 'calendario' });

// Otra pestaña tomó la partida de mensajes (enCurso) o la terminó (enCurso: null). Como la caja [18.3.3, D-283].
function otraPestanaMensaje(estado, evento) {
  const enCurso = enCursoMensajeValido(evento.enCurso ?? null);
  const cambios = enCurso ? { jugado: false, enCurso } : { jugado: true, enCurso: null };
  const retos = conRetoMensaje(estado, cambios);
  const { pantalla } = estado;
  if (estado.reto === 'mensaje' && (pantalla === 'mensaje' || (pantalla === 'instrucciones' && !enCurso))) {
    return { ...estado, ...LIMPIO, retos, pantalla: 'ya-jugado' };
  }
  const antes = estado.retos.mensaje;
  if (!enCurso && antes.jugado && antes.enCurso === null) return estado;
  return { ...estado, retos };
}

function ponerCodigo(resultados, indice, codigo) {
  return resultados.slice(0, indice) + codigo + resultados.slice(indice + 1);
}

// Afirmación del índice en el idioma del estado; null si falta el idioma o el bloque (nunca lanza).
function textoDe(estado, indice) {
  const bloque = estado.textos?.[estado.idioma]?.[indice];
  return desofuscarAfirmacion(bloque, estado.clave, estado.n, indice, estado.idioma);
}

function resolverPrueba(estado, codigo, motivo = null) {
  const i = estado.indice;
  const bloque = estado.fichas?.[estado.idioma]?.[i];
  const ficha =
    estado.reto === 'afirmaciones'
      ? desofuscarAclaracion(bloque, estado.clave, estado.n, i, estado.idioma)
      : desofuscarFicha(bloque, estado.clave, estado.n, i, estado.idioma);
  return {
    ...estado,
    fase: 'veredicto',
    resultados: ponerCodigo(estado.resultados, i, codigo),
    activo: false,
    tapada: false,
    revelada: desofuscar(estado.clave, estado.n, i),
    ficha,
    motivo
  };
}

// Otra pestaña tomó la partida de la caja (enCurso: la sigue jugando allí) o la terminó (enCurso: null).
// Con la partida abierta aquí, pasa a ya-jugado; la pestaña puede recuperarla desde la portada [15.6.3, D-283].
function otraPestanaCaja(estado, evento) {
  const enCurso = enCursoValido(evento.enCurso ?? null);
  const cambios = enCurso ? { jugado: false, enCurso } : { jugado: true, enCurso: null };
  const retos = conRetoCaja(estado, cambios);
  const { pantalla } = estado;
  if (estado.reto === 'caja' && (pantalla === 'caja' || (pantalla === 'instrucciones' && !enCurso))) {
    return { ...estado, ...LIMPIO, retos, caja: null, bloque: null, pantalla: 'ya-jugado' };
  }
  const antes = estado.retos.caja;
  if (!enCurso && antes.jugado && antes.enCurso === null) return estado;
  return { ...estado, retos };
}

// Sección que main.js debe mostrar tras una transición, o null si se deja la que hay (pura, testeable).
// En iniciando se deja a la vista la portada estática del HTML; pero si se llega desde otra pantalla al volver a la
// portada (VOLVER_PORTADA) o por MEDIANOCHE, se muestra la portada para que no se quede visible el resultado anterior
// mientras se carga el día. En iniciando las tarjetas no actúan: ABRIR_RETO solo vale desde la portada.
export function pantallaAMostrar(pantallaPrevia, pantallaNueva, tipoEvento) {
  if (pantallaNueva !== 'iniciando') return pantallaNueva;
  if (pantallaPrevia !== 'iniciando' && (tipoEvento === 'VOLVER_PORTADA' || tipoEvento === 'MEDIANOCHE')) return 'portada';
  return null;
}

export function transicion(estado, evento) {
  const { pantalla, fase } = estado;
  switch (evento?.tipo) {
    case 'CARGADO': {
      if (pantalla !== 'iniciando') return estado;
      const retos = normalizarRetos(evento.retos);
      const base = { ...estado, ...LIMPIO, caja: null, retos, error: null, archivo: evento.archivo === true };
      if (!RETOS.some((r) => retos[r].caso)) {
        return { ...base, ...copiarCaso(retos, estado.reto), pantalla: 'sin-casos' };
      }
      let reto = retoValido(evento.reto) ? evento.reto : estado.reto;
      if (!retos[reto].caso) reto = RETOS.find((r) => retos[r].caso);
      const portada = { ...base, ...copiarCaso(retos, reto), reto, pantalla: 'portada', resultados: '-----', indice: 0 };
      // Modo archivo: se entra directo en el reto pedido, como ABRIR_RETO desde la portada [16.3.3].
      if (retoValido(evento.abrir) && retos[evento.abrir].caso) {
        return transicion(portada, { tipo: 'ABRIR_RETO', reto: evento.abrir });
      }
      return portada;
    }
    case 'ERROR_CALENDARIO':
      return pantalla === 'iniciando' ? { ...estado, pantalla: 'error', error: 'calendario' } : estado;
    case 'ABRIR_RETO': {
      // Portada -> instrucciones (o ya-jugado si el intento está gastado). No gasta el intento [D-153].
      if (pantalla !== 'portada' || !retoValido(evento.reto) || !estado.retos[evento.reto].caso) return estado;
      const base = { ...estado, ...LIMPIO, ...copiarCaso(estado.retos, evento.reto), reto: evento.reto, fecha: null, caja: null };
      if (estado.retos[evento.reto].jugado) return { ...base, pantalla: 'ya-jugado' };
      if (evento.reto === 'mensaje' && estado.retos.mensaje.enCurso) {
        // Reanudación: el intento ya está gastado; main.js resuelve la ausencia y carga el mapa [18.3.3].
        return { ...base, pantalla: 'cargando' };
      }
      if (evento.reto === 'caja' && estado.retos.caja.enCurso) {
        // Partida en curso: se reanuda sin pasar por las instrucciones [15.4.3, DP-132].
        const caja = reanudarCaja(estado.retos.caja.enCurso);
        const bloque = bloqueDeModo(estado.retos.caja.caso, caja.modo);
        return { ...base, pantalla: 'caja', caja, bloque, fecha: estado.retos.caja.caso.fecha ?? null };
      }
      return { ...base, pantalla: 'instrucciones', indice: 0, resultados: '-----' };
    }
    case 'CAMBIAR_IDIOMA':
      if ((pantalla !== 'portada' && pantalla !== 'instrucciones') || !idiomaValido(evento.idioma)) return estado;
      return evento.idioma === estado.idioma ? estado : { ...estado, idioma: evento.idioma };
    case 'ELEGIR_MODO':
      if (pantalla !== 'instrucciones') return estado;
      if (estado.reto === 'caja') {
        if (!modoCajaValido(evento.modo) || evento.modo === estado.modoCaja) return estado;
        return { ...estado, modoCaja: evento.modo };
      }
      if (estado.reto !== 'imagenes') return estado;
      if (!modoValido(evento.modo) || evento.modo === estado.modo) return estado;
      return { ...estado, modo: evento.modo };
    case 'EMPEZAR': {
      if (pantalla !== 'instrucciones') return estado;
      const { caso, jugado } = estado.retos[estado.reto];
      if (!caso) return estado;
      if (jugado) return { ...estado, ...LIMPIO, pantalla: 'ya-jugado' };
      if (estado.reto === 'imagenes' || estado.reto === 'mensaje') return { ...estado, pantalla: 'cargando' };
      if (estado.reto === 'caja') {
        // Gasta el intento: main.js guarda la partida en_curso antes de pintar. Si otra pestaña
        // la empezó mientras se leían las instrucciones, se reanuda esa [D-283].
        const enCurso = estado.retos.caja.enCurso;
        const caja = enCurso ? reanudarCaja(enCurso) : partidaCajaNueva(estado.modoCaja);
        const bloque = bloqueDeModo(caso, caja.modo);
        return { ...estado, ...LIMPIO, pantalla: 'caja', caja, bloque, fecha: evento.fecha ?? null };
      }
      // Fact or Fake: sin modos ni cuenta atrás; main.js guarda la partida en_curso antes de pintar [D-100].
      return {
        ...estado,
        ...LIMPIO,
        pantalla: 'caso',
        fase: 'pregunta',
        fecha: evento.fecha ?? null,
        indice: 0,
        resultados: '-----',
        texto: textoDe(estado, 0)
      };
    }
    case 'PRECARGA_OK':
      return pantalla === 'cargando' && estado.reto === 'imagenes' ? { ...estado, pantalla: 'cuenta-atras' } : estado;
    case 'PRECARGA_ERROR':
      return pantalla === 'cargando' && estado.reto === 'imagenes' ? { ...estado, pantalla: 'error', error: 'imagenes' } : estado;
    case 'MAPA_LISTO': {
      if (pantalla !== 'cargando' || estado.reto !== 'mensaje' || !estado.retos.mensaje.caso) return estado;
      if (estado.retos.mensaje.jugado) return { ...estado, ...LIMPIO, pantalla: 'ya-jugado' };
      // Con partida guardada (la del evento si es válida; si no, la del estado) se reanuda; sin ella se gasta el intento.
      // Con revelar === 4 (5.ª ausente al reanudar) el evento trae las cinco respuestas: reanudarMensaje las valida.
      const enCurso = evento.revelar === 4 ? (evento.enCurso ?? null) : (enCursoMensajeValido(evento.enCurso ?? null) ?? estado.retos.mensaje.enCurso);
      const mensaje = enCurso ? reanudarMensaje(enCurso, { revelar: evento.revelar ?? null }) : partidaMensajeNueva();
      if (mensaje === null) return aErrorCalendario(estado);
      const datos = datosMensaje(estado);
      if (mensaje.fase === 'responder') {
        mensaje.texto = desofuscarTextoMensaje(datos.textos?.[mensaje.indice], datos.clave, datos.n, mensaje.indice);
        if (mensaje.texto === null) return aErrorCalendario(estado);
      }
      // Pista ya gastada en el mensaje que se vuelve a presentar o revelar: se descifra de nuevo para dibujar el círculo [21.5.1].
      if (mensaje.pistaUsada !== null && mensaje.pistaUsada === mensaje.indice && datos.version === 3) {
        const p = desofuscarPistaMensaje(datos.pistas?.[mensaje.indice], datos.clave, datos.n, mensaje.indice);
        if (p === null) return aErrorCalendario(estado);
        mensaje.pista = { indice: mensaje.indice, centro: { lat: p.c[0], lon: p.c[1] }, radioKm: p.r };
      }
      if (mensaje.fase !== 'responder') {
        mensaje.ficha = desofuscarFichaMensaje(datos.fichas?.[mensaje.indice], datos.clave, datos.n, mensaje.indice);
        if (mensaje.ficha === null) return aErrorCalendario(estado);
        mensaje.traduccion = traduccionDe(mensaje.ficha, datos.traducciones?.[mensaje.indice], datos.clave, datos.n, mensaje.indice);
        mensaje.verTraduccion = false;
      }
      return { ...estado, ...LIMPIO, pantalla: 'mensaje', mensaje, fecha: evento.fecha ?? null, error: null };
    }
    case 'MAPA_ERROR':
      return pantalla === 'cargando' && estado.reto === 'mensaje' ? { ...estado, pantalla: 'error', error: 'mapa' } : estado;
    case 'MENSAJE_PINTADO':
    case 'MENSAJE_PUNTO':
    case 'MENSAJE_SELLO':
    case 'MENSAJE_PISTA':
    case 'MENSAJE_TRADUCCION':
    case 'MENSAJE_CONFIRMAR': {
      if (pantalla !== 'mensaje' || estado.reto !== 'mensaje' || !estado.mensaje || !estado.retos.mensaje.caso) return estado;
      const mensaje = transicionMensaje(estado.mensaje, evento, datosMensaje(estado));
      if (mensaje === null) return aErrorCalendario(estado);
      return mensaje === estado.mensaje ? estado : { ...estado, mensaje };
    }
    case 'REINTENTAR':
      if (pantalla !== 'error') return estado;
      if (estado.error === 'mapa') return { ...estado, pantalla: 'cargando', error: null };
      if (estado.error === 'imagenes') return { ...estado, pantalla: 'cargando', error: null };
      if (estado.error === 'calendario') return { ...estado, pantalla: 'iniciando', error: null };
      return estado;
    case 'FIN_CUENTA':
      if (pantalla !== 'cuenta-atras') return estado;
      return {
        ...estado,
        ...LIMPIO,
        pantalla: 'caso',
        fase: 'pregunta',
        fecha: evento.fecha,
        indice: 0,
        resultados: '-----'
      };
    case 'PINTADA':
      if (pantalla !== 'caso' || fase !== 'pregunta' || estado.activo) return estado;
      return { ...estado, activo: true };
    case 'VOTO': {
      if (pantalla !== 'caso' || fase !== 'pregunta' || !estado.activo) return estado;
      if (typeof evento.voto !== 'string' || !Object.hasOwn(VOTOS, evento.voto)) return estado;
      const verdad = desofuscar(estado.clave, estado.n, estado.indice);
      return resolverPrueba(estado, corregir(evento.voto, verdad));
    }
    case 'AGOTADO':
      // Solo Images. Sella la prueba: no cambia de fase, no corrige y no descifra nada [D-77].
      if (estado.reto !== 'imagenes') return estado;
      if (pantalla !== 'caso' || fase !== 'pregunta' || !estado.activo || estado.tapada) return estado;
      if (MODOS[estado.modo] === null) return estado;
      return { ...estado, tapada: true };
    case 'VOLVIO': {
      if (estado.reto === 'mensaje') {
        if (pantalla !== 'mensaje' || !estado.mensaje || !estado.retos.mensaje.caso) return estado;
        const mensaje = transicionMensaje(estado.mensaje, evento, datosMensaje(estado));
        if (mensaje === null) return aErrorCalendario(estado);
        return mensaje === estado.mensaje ? estado : { ...estado, mensaje };
      }
      // Fact or Fake: una ausencia de más de OCULTA_MAX_MS es fallo [D-101, D-115].
      if (estado.reto !== 'afirmaciones' || pantalla !== 'caso' || fase !== 'pregunta' || !estado.activo) return estado;
      if (evento.indice !== estado.indice || !ocultacionEsFallo(evento.ocultoMs)) return estado;
      return resolverPrueba(estado, 'F', 'oculta');
    }
    case 'CAJA_CIFRA':
    case 'CAJA_BORRAR':
    case 'CAJA_NOTAS':
    case 'CAJA_PROBAR':
    case 'FIN_ANIMACION': {
      if (pantalla !== 'caja' || estado.reto !== 'caja' || !estado.caja) return estado;
      const caja = transicionCaja(estado.caja, evento, { clave: estado.clave, bloque: estado.bloque, n: estado.n });
      if (caja === null) return { ...estado, pantalla: 'error', error: 'calendario', caja: null };
      return caja === estado.caja ? estado : { ...estado, caja };
    }
    case 'SIGUIENTE':
      if (pantalla === 'mensaje') {
        const m = estado.mensaje;
        if (estado.reto !== 'mensaje' || !m || m.fase !== 'revelacion' || !estado.retos.mensaje.caso) return estado;
        if (m.indice === 4) {
          // La partida ya está terminada en el almacén desde la 5.ª respuesta; quedan respuestas y puntos.
          const final = { ...m, texto: null, ficha: null, cercano: null, seleccion: null, activo: false, motivo: null, traduccion: null, verTraduccion: false, pista: null };
          return { ...estado, ...LIMPIO, mensaje: final, pantalla: 'resultado', retos: conRetoMensaje(estado, { jugado: true, enCurso: null }) };
        }
        const mensaje = transicionMensaje(m, evento, datosMensaje(estado));
        return mensaje === null ? aErrorCalendario(estado) : mensaje === m ? estado : { ...estado, mensaje };
      }
      if (pantalla === 'caja') {
        const caja = estado.caja;
        if (estado.reto !== 'caja' || !caja || caja.final === null || caja.animacion !== null) return estado;
        return { ...estado, pantalla: 'resultado', retos: conRetoCaja(estado, { jugado: true, enCurso: null }) };
      }
      if (pantalla !== 'caso' || fase !== 'veredicto') return estado;
      if (estado.indice < 4) {
        const indice = estado.indice + 1;
        return {
          ...estado,
          fase: 'pregunta',
          indice,
          revelada: null,
          ficha: null,
          motivo: null,
          activo: false,
          tapada: false,
          texto: estado.reto === 'afirmaciones' ? textoDe(estado, indice) : null
        };
      }
      return {
        ...estado,
        ...LIMPIO,
        pantalla: 'resultado',
        retos: { ...estado.retos, [estado.reto]: { ...estado.retos[estado.reto], jugado: true } }
      };
    case 'VOLVER_PORTADA': {
      let retos = estado.retos;
      if (pantalla === 'caja') {
        if (estado.reto !== 'caja' || !estado.caja) return estado;
        // Sin terminar, la partida sigue en curso y se reanuda; ya terminada, cuenta como jugada [D-283].
        retos =
          estado.caja.final === null
            ? conRetoCaja(estado, { enCurso: resumenCaja(estado.caja) })
            : conRetoCaja(estado, { jugado: true, enCurso: null });
      } else if (pantalla === 'mensaje') {
        const m = estado.mensaje;
        if (estado.reto !== 'mensaje' || !m) return estado;
        // Con menos de 5 respuestas la partida sigue en curso; con las 5 (revelación del 5.º) cuenta como jugada [18.3.3].
        retos =
          respondidosMensaje(m.respuestas) < 5
            ? conRetoMensaje(estado, { enCurso: { respuestas: [...m.respuestas], puntos: [...m.puntos], pista: m.pistaUsada ?? null } })
            : conRetoMensaje(estado, { jugado: true, enCurso: null });
      } else if (pantalla !== 'instrucciones' && pantalla !== 'resultado' && pantalla !== 'ya-jugado') {
        return estado;
      }
      if (estado.archivo === true) {
        // En archivo no hay portada de casos anteriores: se recarga hoy [16.3.3].
        return { ...estado, ...LIMPIO, retos, caja: null, bloque: null, archivo: false, pantalla: 'iniciando', fecha: null, indice: 0, resultados: '-----' };
      }
      return {
        ...estado,
        ...LIMPIO,
        ...copiarCaso(retos, estado.reto),
        retos,
        caja: null,
        pantalla: 'portada',
        fecha: null,
        indice: 0,
        resultados: '-----'
      };
    }
    case 'VER_INSTRUCCIONES': {
      // Instrucciones del mismo reto y caso desde resultado y ya-jugado; no gasta nada [22.6.1, D-435].
      if (pantalla !== 'resultado' && pantalla !== 'ya-jugado') return estado;
      if (!estado.retos[estado.reto]?.caso) return estado;
      return {
        ...estado,
        ...LIMPIO,
        ...copiarCaso(estado.retos, estado.reto),
        pantalla: 'instrucciones',
        indice: 0,
        resultados: '-----',
        fecha: null,
        caja: null
      };
    }
    case 'OTRA_PESTANA': {
      if (['iniciando', 'error', 'sin-casos'].includes(pantalla) || !retoValido(evento.reto)) return estado;
      if (evento.reto === 'caja') return otraPestanaCaja(estado, evento);
      if (evento.reto === 'mensaje') return otraPestanaMensaje(estado, evento);
      const retos = estado.retos[evento.reto].jugado
        ? estado.retos
        : { ...estado.retos, [evento.reto]: { ...estado.retos[evento.reto], jugado: true } };
      if (evento.reto === estado.reto && ['instrucciones', 'cuenta-atras', 'caso'].includes(pantalla)) {
        return { ...estado, ...LIMPIO, retos, pantalla: 'ya-jugado' };
      }
      return retos === estado.retos ? estado : { ...estado, retos };
    }
    case 'ELEGIR_CASO':
      // Desde portada (Atrás/Adelante), instrucciones, resultado y ya-jugado, con reto válido y
      // n entero >= 1 o null (hoy). main.js recarga el caso [16.3.3].
      if (!['portada', 'instrucciones', 'resultado', 'ya-jugado'].includes(pantalla)) return estado;
      if (!retoValido(evento.reto)) return estado;
      if (evento.n !== null && !(Number.isInteger(evento.n) && evento.n >= 1)) return estado;
      return { ...estado, ...LIMPIO, reto: evento.reto, caja: null, bloque: null, pantalla: 'iniciando', indice: 0, resultados: '-----', fecha: null };
    case 'MEDIANOCHE':
      if (!['portada', 'instrucciones', 'ya-jugado', 'sin-casos'].includes(pantalla)) return estado;
      return { ...estado, ...LIMPIO, pantalla: 'iniciando', indice: 0, resultados: '-----', fecha: null };
    default:
      return estado;
  }
}

// Situación de un reto en la lista de casos [12.6.2]. partidaDia: de identifaiit.v3; partidaArchivo: del archivo.
export function estadoEnLista(partidaDia, partidaArchivo) {
  const valida = (p) => p !== null && typeof p === 'object' && typeof p.resultados === 'string';
  const aciertosDe = (p) => contarAciertos(p.resultados);
  if (valida(partidaDia)) return { situacion: 'jugado', aciertos: aciertosDe(partidaDia) };
  if (valida(partidaArchivo)) {
    if (partidaArchivo.estado === 'terminada') return { situacion: 'jugado', aciertos: aciertosDe(partidaArchivo) };
    if (partidaArchivo.estado === 'en_curso') return { situacion: 'curso', aciertos: null };
  }
  return { situacion: 'pendiente', aciertos: null };
}

// Situación de la caja en la lista de casos [15.5.2]: misma prioridad que estadoEnLista
// (primero la partida del día, después la del archivo). Nunca toca el código.
export function estadoEnListaCaja(partidaDia, partidaArchivo) {
  const valida = (p) => p !== null && typeof p === 'object' && Array.isArray(p.intentos) && modoCajaValido(p.modo);
  const jugado = (p) => ({
    situacion: 'jugado',
    final: p.final === 'abierta' ? 'abierta' : 'bloqueada',
    usados: p.intentos.length,
    max: CAJA_MODOS[p.modo].intentos
  });
  for (const p of [partidaDia, partidaArchivo]) {
    if (!valida(p)) continue;
    if (p.estado === 'terminada') return jugado(p);
    if (p.estado === 'en_curso') return { situacion: 'curso' };
  }
  return { situacion: 'pendiente' };
}

// Situación de Mensaje interceptado en la lista de casos [18.3.3]: misma prioridad que estadoEnLista
// (primero la partida del día, después la del archivo). Nunca toca la ficha.
export function estadoEnListaMensaje(partidaDia, partidaArchivo) {
  const valida = (p) => p !== null && typeof p === 'object' && Array.isArray(p.respuestas) && Array.isArray(p.puntos);
  for (const p of [partidaDia, partidaArchivo]) {
    if (!valida(p)) continue;
    if (p.estado === 'terminada') return { situacion: 'jugado', total: totalMensaje(p.puntos) };
    if (p.estado === 'en_curso') return { situacion: 'curso', k: respondidosMensaje(p.respuestas) };
  }
  return { situacion: 'pendiente' };
}

// Botón principal de cada tarjeta de la portada [20.3.4, 20.5.1, D-399]. Pura: sin DOM ni fechas.
// info: { reto, situacion, aciertos?, usados?, max?, abierta?, total?, k? }; textos: TEXTOS[idioma].portada.
// `total` llega ya formateado (cadena). Devuelve { texto, desactivado }.
export const SITUACIONES_TARJETA = Object.freeze(['nuevo', 'terminada', 'en_curso', 'otra_pestana', 'sin_caso', 'proxima']);

export function botonTarjeta(info, textos) {
  if (info === null || typeof info !== 'object') throw new TypeError('botonTarjeta: info no válida');
  if (textos === null || typeof textos !== 'object') throw new TypeError('botonTarjeta: textos no válidos');
  const { reto, situacion } = info;
  if (!retoValido(reto)) throw new TypeError(`botonTarjeta: reto no válido (${reto})`);
  if (!SITUACIONES_TARJETA.includes(situacion)) throw new TypeError(`botonTarjeta: situación no válida (${situacion})`);
  const lleno = (plantilla, valores) =>
    plantilla.replace(/\{(\w+)\}/g, (marca, clave) => (Object.hasOwn(valores, clave) ? String(valores[clave]) : marca));
  const numero = (v, nombre) => {
    if (!Number.isFinite(v)) throw new TypeError(`botonTarjeta: falta ${nombre}`);
    return v;
  };
  const resultado = (valor) => ({ texto: lleno(textos.boton_resultado, { resultado: valor }), desactivado: false });
  switch (situacion) {
    case 'nuevo':
      return { texto: textos[`boton_${reto}`], desactivado: false };
    case 'otra_pestana':
      return { texto: textos.boton_otra_pestana, desactivado: false };
    case 'sin_caso':
      return { texto: textos.estado_sin_caso, desactivado: true };
    case 'proxima':
      return { texto: textos.proximamente, desactivado: true };
    case 'terminada':
      if (reto === 'caja') {
        if (typeof info.abierta !== 'boolean') throw new TypeError('botonTarjeta: falta abierta');
        if (!info.abierta) return resultado(textos.resultado_caja_bloqueada);
        return resultado(
          lleno(textos.resultado_caja_abierta, { usados: numero(info.usados, 'usados'), max: numero(info.max, 'max') })
        );
      }
      if (reto === 'mensaje') {
        if (typeof info.total !== 'string' && !Number.isFinite(info.total)) throw new TypeError('botonTarjeta: falta total');
        return resultado(lleno(textos.resultado_mensaje, { total: info.total }));
      }
      return resultado(`${numero(info.aciertos, 'aciertos')}/5`);
    case 'en_curso':
      if (reto !== 'caja' && reto !== 'mensaje') throw new TypeError('botonTarjeta: en_curso solo en caja y mensaje');
      return {
        texto: lleno(textos.boton_continuar, { k: numero(info.k, 'k'), max: numero(info.max, 'max') }),
        desactivado: false
      };
    default:
      throw new TypeError('botonTarjeta: situación no válida');
  }
}
