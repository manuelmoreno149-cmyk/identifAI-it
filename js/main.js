// Punto de entrada: DOM, efectos y entrada del jugador. La lógica vive en los demás módulos.
import { TEXTOS, RUTAS } from './textos.js';
import {
  fechaMadrid,
  formatearFecha,
  formatearFechaCorta,
  hayCasosAnteriores,
  idiomaValido,
  urlDeIdioma,
  decidirLangEnPagina,
  debeNoIndexar,
  desdeRaiz,
  temaDelDia,
  msHastaMedianocheMadrid,
  formatearCuentaAtras,
  casoDelDia,
  casoDeNumero,
  rutaPrueba,
  desofuscar,
  desofuscarFicha,
  desofuscarAfirmacion,
  desofuscarAclaracion,
  cargarCalendario,
  cargarAfirmaciones,
  cargarAfirmacionesPrueba,
  afirmacionesDelDia,
  afirmacionesDeNumero,
  afirmacionesDelMes,
  mesDeNumero,
  numeroDelDia,
  fechaDelDia,
  FECHA_BASE_PRUEBA,
  precargar,
  fechaPrevisualizada,
  pruebaActiva,
  diasDePrueba,
  diaDePrueba,
  leerPedido,
  pedidoValido,
  urlConPedido,
  listaDeCasos,
  listaDeCajas,
  mesDeFecha,
  LANZAMIENTOS,
  serieDeReto,
  numeroDeReto,
  mesDeReto,
  LOCALES,
  formatearMiles,
  formatearCoordenada,
  listaDeMensajes
} from './diario.js';
import {
  CAJA_MODOS,
  ANIMACION_MS,
  cargarCaja,
  cajaDeNumero,
  intentoVisible,
  teclasUsadas,
  fraseCaja,
  filaEmoji,
  estadisticasCaja
} from './caja.js';
import {
  MODOS,
  RETOS,
  estadoInicial,
  transicion,
  pantallaAMostrar,
  estadoEnLista,
  estadoEnListaCaja,
  estadoEnListaMensaje,
  contarAciertos,
  estadoDeCodigo,
  votoDicho,
  etiquetaResultado,
  elegirVariante,
  mensajeFinal,
  mensajesDelReto,
  votoDeTecla,
  teclaDeVoto,
  teclaPista,
  medirOculta,
  botonTarjeta,
  elegirTamanoLetra
} from './juego.js';
import {
  CLAVE,
  leerIdioma,
  guardarIdioma,
  crearAlmacenMemoria,
  leer,
  leerConRespaldo,
  actualizar,
  partidaDe,
  conAjustes,
  registrarInicio,
  registrarPrueba,
  registrarFin,
  cerrarAbandonada,
  calcularRacha,
  leerArchivo,
  leerArchivoConRespaldo,
  actualizarArchivo,
  terminarSinRacha,
  cerrarAbandonadaArchivo,
  partidaDeCaso,
  CLAVE_ARCHIVO,
  CLAVE_CAJA,
  CLAVE_CAJA_ARCHIVO,
  leerCajaConRespaldo,
  actualizarCaja,
  leerCajaArchivoConRespaldo,
  actualizarCajaArchivo,
  conAjustesCaja,
  registrarInicioCaja,
  tomarCaja,
  registrarIntentoCaja,
  registrarNotasCaja,
  cerrarCajaPasada,
  partidaCajaDeCaso,
  CLAVE_MENSAJE,
  CLAVE_MENSAJE_ARCHIVO,
  CLAVES_PRUEBA_MENSAJE,
  leerMensajeConRespaldo,
  actualizarMensaje,
  leerMensajeArchivoConRespaldo,
  actualizarMensajeArchivo,
  registrarInicioMensaje,
  tomarMensaje,
  registrarVistaMensaje,
  registrarSalidaMensaje,
  limpiarSalidaMensaje,
  registrarRespuestaMensaje,
  registrarPistaMensaje,
  resolverAusenciaMensaje,
  cerrarMensajePasado,
  partidaMensajeDeCaso,
  resumenPartidaMensaje,
  registrarEstadisticas,
  estadisticasDePartida
} from './almacen.js';
import {
  pruebaMensaje,
  tramoPuntos,
  totalMensaje,
  fraseMensaje,
  filaMensaje,
  puntuarMensaje,
  tramosBarra,
  marcasCruzadas,
  nivelBarra,
  suavizarBarra,
  MARCAS_BARRA,
  respondidosMensaje,
  paisesPrincipales,
  paisDeCirculo,
  cargarDiaMensajes,
  cargarMapa,
  rutaFuenteMensaje,
  desofuscarTextoMensaje,
  desofuscarFichaMensaje,
  traduccionDe,
  estadoTraduccion,
  textoTraduccion,
  creditoTraduccion,
  agruparCredito,
  ajustarLetra,
  URL_TATOEBA_FRASE,
  URL_CC_BY_2_FR,
  URL_CC0
} from './mensaje.js';
import { crearMapa, pasoTeclado } from './mapa.js';
import { crearEstadisticas, estadisticasActivas, partesPosicion, valorEstadistica } from './estadisticas.js';
import {
  crearTemporizador,
  esperarPintado,
  nivelTemporizador,
  segundosRestantes,
  textoLed
} from './temporizador.js';
import {
  rellenar,
  cuadros,
  textoCompartir,
  urlDelJuego,
  urlDeCaso,
  compartir,
  datosTarjeta,
  crearPng,
  compartirPng,
  nombrePng,
  textoCompartirCaja,
  textoCompartirMensaje
} from './compartir.js';

const PRUEBAS_ABIERTAS = false; // Modo prueba [D-71]: poner false antes de la fecha de lanzamiento.
const ANUNCIOS_ACTIVOS = false; // Anuncios [D-182, 10.13]: hoy solo hay un hueco vacío (hidden); validar falla si vale true. Con false main.js no toca los huecos de anuncio.

// Carpeta que contiene js/ (la raíz del sitio): data/, casos/ e img/ se resuelven desde aquí, sin etiqueta base [10.4.2].
const RAIZ = new URL('../', import.meta.url);
const deRaiz = (ruta) => desdeRaiz(ruta, RAIZ);

// Previsualización local [D-68]: fecha fija y almacenes en memoria (undefined = los del navegador).
const fechaFija = fechaPrevisualizada(location.search, location.hostname);
// Modo prueba [D-70]: manda ?fecha=, si es válido en un host local, sobre ?prueba=1.
const modoPrueba = fechaFija === null && pruebaActiva(location.search, PRUEBAS_ABIERTAS);
// Prueba local de Mensaje interceptado [18.1.2]: solo en un host local y mientras el reto no tenga fecha de lanzamiento.
// Solo js/mensaje.js lee el parámetro.
const prueba = pruebaMensaje(location.search, location.hostname, LANZAMIENTOS.mensaje !== undefined);
const lanzamientoMensaje = prueba?.lanzamiento ?? LANZAMIENTOS.mensaje ?? null;
const enMemoria = fechaFija !== null || modoPrueba || prueba !== null;
const almacenLocal = enMemoria ? crearAlmacenMemoria() : undefined;
const almacenSesion = enMemoria ? crearAlmacenMemoria() : undefined;
// Mensajes: con la prueba, el almacén real del navegador pero con claves aparte; en previsualización, en memoria [18.7.2].
const almacenMensajeLocal = prueba ? undefined : almacenLocal;
const almacenMensajeSesion = prueba ? undefined : almacenSesion;
const claveMensaje = prueba ? CLAVES_PRUEBA_MENSAJE.dia : CLAVE_MENSAJE;
const claveMensajeArchivo = prueba ? CLAVES_PRUEBA_MENSAJE.archivo : CLAVE_MENSAJE_ARCHIVO;
let fechaPrueba = null;

// Porcentaje de jugadores [21.13.7, DP-216]: con URL_ESTADISTICAS = null, fuera de identifaiit.com, en previsualización o en prueba
// no hace nada. No hay clave propia: el estado del envío (`est`, con un id aleatorio por partida mientras está pendiente) va en el
// registro de la propia partida de hoy. Sin localStorage no se guarda y, por tanto, no se envía.
const estadisticas = crearEstadisticas({
  activa: estadisticasActivas({ hostname: location.hostname, previsualizacion: fechaFija !== null, prueba: modoPrueba || prueba !== null }),
  partidas: {
    leer: (juego, fecha) => estadisticasDePartida(juego === 'caja' ? datosCaja : juego === 'mensaje' ? datosMensaje : datos, juego, fecha),
    escribir: (juego, fecha, est) => {
      const cambio = (d) => registrarEstadisticas(d, juego, fecha, est);
      if (juego === 'caja') aplicarCaja(false, cambio);
      else if (juego === 'mensaje') aplicarMensaje(false, cambio);
      else aplicar(cambio);
      return estadisticasDePartida(juego === 'caja' ? datosCaja : juego === 'mensaje' ? datosMensaje : datos, juego, fecha)?.estado === est.estado && disponible;
    }
  }
});

// Fecha efectiva: previsualización, día elegido en modo prueba o fecha de Madrid [11.3].
function hoy() {
  return fechaFija ?? prueba?.fecha ?? fechaPrueba ?? fechaMadrid(new Date());
}

const $ = (id) => document.getElementById(id);
const app = $('app');

// ---- Estado y datos en memoria ----
let estado = estadoInicial({});
let datos = null;
let disponible = true;
let calendario = null;
let fechaCarga = null; // fecha efectiva con la que se cargaron los casos
let imagenes = [];
let sesion = null;
let terminadaAqui = false;
let textoVeredicto = '';
let temporizador = null;
let cuentaAtras = null;
let bucleMedianoche = null;
let avisoCopiado = null;
let testigoPrueba = 0;
let botonDeFicha = null; // botón que abrió el diálogo, para devolverle el foco
let ausencia = null; // Fact or Fake [D-115]: {perf, fecha, indice} desde que se oculta la pestaña
let diasPrueba = null; // días del desplegable del modo prueba
let diaPrueba = null; // día abierto en el modo prueba
let datosArchivo = null; // identifaiit.archivo.v1: partidas de casos anteriores [12.7]
let nHoyCasos = null; // número del caso de hoy de Images y Fact or Fake (null sin lanzamiento)
let nHoyCaja = null; // número de la caja de hoy (null antes del 2026-12-12) [16.1.2]
let pedido = null; // {reto, n} del caso anterior abierto (null = hoy) [16.3.1]
let abrir = null; // reto que se abre tras cargar (modo archivo o elegir hoy en la lista) [16.3.4]
let retoLista = null; // reto de la lista abierta: el de la tarjeta (portada) o el de la pantalla
let botonCasos = null; // botón que abrió dialog#casos, para anclarlo y devolverle el foco [R22]
let mesCargado = null; // archivo mensual de Fact or Fake cargado (para la lista)
let cargaId = 0; // descarta cargas antiguas si se pide otro caso mientras se carga
let historialListo = false;
let pngPreparado = null; // {clave, promesa}: PNG para compartir, preparado al entrar en resultado o ya-jugado [14.3.2]
let compartiendo = false; // evita dos hojas de compartir a la vez
// La caja fuerte [15.5.5]: almacenes propios; nunca identifaiit.v3.
let datosCaja = null; // identifaiit.caja.v1 (el día, con racha)
let datosCajaArchivo = null; // identifaiit.caja.archivo.v1 (casos anteriores)
let cajaMesCargado = null; // data/caja/{mes}.json del caso abierto (para la lista)
let sesionCaja = null; // sesión de esta pestaña para la caja (tomarCaja la hace suya al reanudar)
let terminadaCajaAqui = false;
let relojAnimacion = null; // FIN_ANIMACION tras ANIMACION_MS[tipo]
let falloFijo = false; // movimiento reducido: "Clic · clic · cerrada" se queda hasta la siguiente tecla
// Mensaje interceptado [18.4.7]
let datosMensaje = null; // identifaiit.mensaje.v1 (o el de prueba)
let datosMensajeArchivo = null; // identifaiit.mensaje.archivo.v1 (o el de prueba)
let nHoyMensaje = lanzamientoMensaje === null ? null : numeroDelDia(hoy(), lanzamientoMensaje);
let sesionMensaje = null;
let terminadaMensajeAqui = false;
let paises = null; // mapa decodificado: una vez por sesión de página
let mapa = null; // crearMapa, una sola vez
let caraMensaje = null; // la FontFace 'mensaje-actual' en uso
let testigoMensaje = 0;
let testigoMapa = 0;
let textoMensajeListo = false;
let mensajeEnDom = false;
let avisoOcultaDicho = false;
let relojAnuncioPunto = null;

// Retos de cinco pruebas (Images y Fact or Fake); la caja va aparte.
const RETOS_PRUEBAS = ['imagenes', 'afirmaciones'];

// Para el foco al cambiar de pantalla, fase o prueba.
let ultima = { pantalla: null, fase: null, indice: -1 };

// Árbol de textos del idioma activo [D-155]. Todo lo que ve el jugador sale de aquí.
function t() {
  return TEXTOS[estado.idioma];
}

function texto(ruta) {
  return ruta.split('.').reduce((o, k) => o?.[k], t());
}

// La preferencia de idioma vive siempre en el localStorage real, también en previsualización y prueba [D-154].
function almacenIdioma() {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

// Pone el texto de un elemento si existe (el marcado de la 3.0 lo crea otro agente).
function poner(id, valor) {
  const el = $(id);
  if (el) el.textContent = valor;
  return el;
}

function sesionAleatoria() {
  const letras = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return [...bytes].map((b) => letras[b % letras.length]).join('');
}

// Aplica un cambio al almacén de los casos anteriores (nunca toca identifaiit.v3).
function aplicarArchivo(cambio) {
  const r = actualizarArchivo(cambio, datosArchivo, almacenLocal, almacenSesion);
  datosArchivo = r.datos;
  marcarAlmacen(r.guardado);
}

// Guarda en el almacén que toca: el del archivo en modo archivo, identifaiit.v3 si no.
function aplicarSegun(archivo, cambio) {
  if (archivo) aplicarArchivo(cambio);
  else aplicar(cambio);
}

// Partida guardada de un caso, según el modo (en modo archivo cuenta también la jugada en su día).
function partidaGuardada(archivo, reto, fecha) {
  if (archivo) return partidaDeCaso(datos, datosArchivo, reto, fecha)?.partida ?? null;
  return partidaDe(datos, reto, fecha);
}

// Partida para mostrar: una de identifaiit.v3 de un día pasado sin cerrar cuenta como jugada, con sus pendientes en fallo.
function partidaVista(reto, fecha) {
  if (!estado.archivo) return partidaDe(datos, reto, fecha);
  const pc = partidaDeCaso(datos, datosArchivo, reto, fecha);
  if (!pc) return null;
  const p = pc.partida;
  if (pc.origen === 'dia' && p.estado === 'en_curso') {
    return { ...p, estado: 'terminada', resultados: p.resultados.replaceAll('-', 'F') };
  }
  return p;
}

function marcarAlmacen(ok) {
  disponible = ok;
  $('aviso-almacen').hidden = ok;
}

// Relee lo último guardado, aplica solo el cambio y guarda (varias pestañas pueden escribir).
function aplicar(cambio) {
  const r = actualizar(cambio, datos, almacenLocal, almacenSesion);
  datos = r.datos;
  marcarAlmacen(r.guardado);
}

// ---- Almacenes de la caja [15.6] ----
function aplicarCaja(archivo, cambio) {
  if (archivo) {
    const r = actualizarCajaArchivo(cambio, datosCajaArchivo, almacenLocal, almacenSesion);
    datosCajaArchivo = r.datos;
    marcarAlmacen(r.guardado);
  } else {
    const r = actualizarCaja(cambio, datosCaja, almacenLocal, almacenSesion);
    datosCaja = r.datos;
    marcarAlmacen(r.guardado);
  }
}

// La partida de la caja de una fecha: en modo archivo, la del día o la del archivo.
function partidaCajaGuardada(archivo, fecha) {
  if (archivo) return partidaCajaDeCaso(datosCaja, datosCajaArchivo, fecha)?.partida ?? null;
  return datosCaja?.partidas?.[fecha] ?? null;
}

// Lo que se reanuda de una partida guardada (nunca lleva el código).
function resumenPartidaCaja(p) {
  return p && p.estado === 'en_curso' ? { modo: p.modo, intentos: p.intentos, pistas: p.pistas, notas: p.notas } : null;
}

function nombreModoCaja(modo) {
  return t().caja[`modo_${modo}`] ?? '';
}

function nombreReto(reto) {
  return t().portada[`reto_${reto}`];
}

function selloDe(reto, verdad) {
  const grupo = reto === 'afirmaciones' ? t().afirmaciones : t().partida;
  return verdad === 1 ? grupo.sello_generada : grupo.sello_autentica;
}

// Pantallas desde las que se elige un caso anterior [16.5].
const PANTALLAS_CASOS = ['portada', 'instrucciones', 'resultado', 'ya-jugado'];

// Rediseño de las pantallas de juego de Images y Fact or Fake [22.6.2].
const RETOS_REDISENO = ['imagenes', 'afirmaciones', 'caja', 'mensaje'];
const PANTALLAS_MENU = ['instrucciones', 'resultado', 'ya-jugado', 'caja', 'mensaje'];
const PANTALLAS_BLOQUEO = ['cargando', 'cuenta-atras', 'caso'];
// En la caja y el mensaje la barra deja activos el menú y el logo; el resto se desactiva [23.3.2].
const PANTALLAS_PARCIAL = ['caja', 'mensaje'];

// ---- Despacho ----
function despachar(evento) {
  const previo = estado;
  const nuevo = transicion(previo, evento);
  if (nuevo === previo) return;
  estado = nuevo;
  antesDeRender(previo, nuevo, evento);
  // Si cambia el contexto con la ficha abierta (p. ej. OTRA_PESTANA), se cierra antes de pintar.
  if (fichaAbierta() && !(nuevo.pantalla === previo.pantalla && nuevo.fase === previo.fase)) {
    cerrarFicha(false);
  }
  // La lista de casos solo existe sobre las instrucciones, el resultado y el ya jugado: otro contexto la cierra antes de pintar.
  if (casosAbiertos() && !PANTALLAS_CASOS.includes(nuevo.pantalla)) cerrarCasos(false);
  // El menú de la barra tampoco sobrevive a un cambio de pantalla (medianoche, otra pestaña) [22.3.3].
  if (menuAbierto() && previo.pantalla !== nuevo.pantalla) cerrarMenu(false);
  render(nuevo, pantallaAMostrar(previo.pantalla, nuevo.pantalla, evento.tipo));
  despuesDeRender(previo, nuevo, evento);
  // Una ausencia solo puede estar abierta durante una pregunta.
  if (!(nuevo.pantalla === 'caso' && nuevo.fase === 'pregunta') && !(nuevo.pantalla === 'mensaje' && nuevo.mensaje?.fase === 'responder')) ausencia = null;
}

// Efectos que deben ocurrir antes de pintar nada (guardar la partida, elegir textos).
function antesDeRender(previo, nuevo, evento) {
  if (previo.pantalla !== nuevo.pantalla) olvidarPosicion();
  if (evento.tipo === 'ELEGIR_MODO') {
    if (nuevo.reto === 'caja') aplicarCaja(false, (d) => conAjustesCaja(d, { modo: nuevo.modoCaja }));
    else aplicar((d) => conAjustes(d, { modo: nuevo.modo }));
  }
  // La caja no se apunta en identifaiit.v3: jugarla no cambia ese almacén ni un byte [D-284].
  if (evento.tipo === 'ABRIR_RETO' && nuevo.reto !== 'caja' && nuevo.reto !== 'mensaje') {
    aplicar((d) => conAjustes(d, { reto: nuevo.reto }));
  }
  antesDeRenderCaja(previo, nuevo, evento);
  antesDeRenderMensaje(previo, nuevo, evento);
  if (evento.tipo === 'VOLVER_PORTADA' && previo.archivo && nuevo.pantalla === 'iniciando') {
    // "Volver" desde un caso anterior lleva a la portada de hoy [16.3.3].
    pedido = null;
    abrir = null;
    historia('pushState', null);
  }
  if (evento.tipo === 'CAMBIAR_IDIOMA') {
    // Solo cambia lo que se muestra: no toca el progreso ni las partidas [D-154].
    guardarIdioma(almacenIdioma(), nuevo.idioma);
    cambiarDireccion(nuevo.idioma);
    aplicarIdioma();
  }
  if (previo.fase !== 'veredicto' && nuevo.fase === 'veredicto') {
    const codigo = nuevo.resultados[nuevo.indice];
    aplicarSegun(nuevo.archivo, (d) => registrarPrueba(d, nuevo.reto, nuevo.fecha, nuevo.indice, codigo, sesion));
    textoVeredicto =
      nuevo.motivo === 'oculta'
        ? elegirVariante(t().afirmaciones.oculta)
        : elegirVariante(t().veredictos[estadoDeCodigo(codigo)]);
  }
  if (previo.pantalla === 'caso' && nuevo.pantalla === 'resultado') {
    // La partida cuenta para el día en que empezó, aunque acabe pasada la medianoche.
    if (nuevo.archivo) aplicarArchivo((d) => terminarSinRacha(d, nuevo.reto, nuevo.fecha, sesion));
    else aplicar((d) => registrarFin(d, nuevo.reto, nuevo.fecha, nuevo.fecha, sesion));
    terminadaAqui = true;
    apuntarEstadisticas(nuevo, nuevo.reto, nuevo.reto === 'imagenes' ? nuevo.modo : null, { aciertos: contarAciertos(nuevo.resultados) });
  }
}

// Efectos asíncronos o que dependen de que la pantalla ya esté pintada.
function despuesDeRender(previo, nuevo) {
  if (previo.pantalla === 'cuenta-atras' && nuevo.pantalla !== 'cuenta-atras') detenerCuentaAtras();
  if (esConCuentaAtras(previo.pantalla) && !esConCuentaAtras(nuevo.pantalla)) detenerBucleMedianoche();
  if (nuevo.pantalla !== 'resultado' && nuevo.pantalla !== 'ya-jugado') {
    ocultarCompartirManual();
    pngPreparado = null;
  } else if (previo.pantalla !== nuevo.pantalla) {
    prepararPng();
  }

  if (nuevo.pantalla === 'iniciando' && previo.pantalla !== 'iniciando') cargarDia();
  if (nuevo.pantalla === 'cargando' && previo.pantalla !== 'cargando' && nuevo.reto !== 'mensaje') hacerPrecarga();
  if (nuevo.pantalla === 'cuenta-atras' && previo.pantalla !== 'cuenta-atras') iniciarCuentaAtras();
  if (esConCuentaAtras(nuevo.pantalla) && previo.pantalla !== nuevo.pantalla) iniciarBucleMedianoche();

  if (nuevo.fase === 'veredicto' && previo.fase !== 'veredicto') {
    if (temporizador) temporizador.detener();
  }
  if (previo.pantalla === 'caso' && nuevo.pantalla !== 'caso') {
    if (temporizador) temporizador.detener();
    restablecerTemporizadorVisual();
  }

  despuesDeRenderCaja(previo, nuevo);
  despuesDeRenderMensaje(previo, nuevo);
  if (previo.pantalla !== nuevo.pantalla && (nuevo.pantalla === 'resultado' || nuevo.pantalla === 'ya-jugado')) pedirPosicion(nuevo);

  if (nuevo.pantalla === 'caso' && nuevo.fase === 'pregunta') {
    const nuevaPrueba =
      previo.pantalla !== 'caso' || previo.fase !== 'pregunta' || previo.indice !== nuevo.indice;
    if (nuevaPrueba) {
      if (nuevo.reto === 'afirmaciones') iniciarAfirmacion();
      else iniciarPrueba();
    }
  }
}

// ---- La caja fuerte: guardado, animaciones y entrada [15.5.5, 15.6.3] ----
function antesDeRenderCaja(previo, nuevo, evento) {
  if (typeof evento.tipo === 'string' && evento.tipo.startsWith('CAJA_')) falloFijo = false;
  if (nuevo.reto !== 'caja' || nuevo.pantalla !== 'caja' || !nuevo.caja) return;
  const fecha = nuevo.fecha;
  // Reanudar desde la portada: la partida pasa a esta pestaña.
  if (previo.pantalla !== 'caja') {
    terminadaCajaAqui = false;
    falloFijo = false;
    aplicarCaja(nuevo.archivo, (d) => tomarCaja(d, fecha, sesionCaja));
    return;
  }
  const antes = previo.caja;
  const ahora = nuevo.caja;
  if (!antes) return;
  // Cada intento se guarda antes de pintar su animación: recargar no lo pierde ni lo repite.
  if (ahora.intentos.length > antes.intentos.length) {
    const intento = ahora.intentos.at(-1);
    const pistasIntento = ahora.pistas.at(-1);
    aplicarCaja(nuevo.archivo, (d) =>
      registrarIntentoCaja(d, fecha, { intento, pistas: pistasIntento, final: ahora.final, codigo: ahora.codigo }, sesionCaja)
    );
    if (ahora.final !== null) {
      terminadaCajaAqui = true;
      apuntarEstadisticas(nuevo, 'caja', nuevo.modoCaja, { final: ahora.final, usados: ahora.intentos.length });
    }
  }
  if (ahora.notas !== antes.notas) {
    aplicarCaja(nuevo.archivo, (d) => registrarNotasCaja(d, fecha, ahora.notas, sesionCaja));
  }
  if (evento.tipo === 'FIN_ANIMACION' && antes.animacion === 'fallo' && movimientoReducido()) falloFijo = true;
}

// ---- Porcentaje de jugadores [21.12, 21.13.7]: efectos de main.js, sin tocar el estado ni los almacenes de progreso ----
let posicionPantalla = null;
let testigoPosicion = 0;

// Al terminar en vivo la partida de hoy: apunta el envío y lo manda sin esperar. Nunca casos anteriores.
function apuntarEstadisticas(nuevo, juego, modo, datosPartida) {
  if (nuevo.archivo) return;
  try {
    estadisticas.terminar({ juego, fecha: nuevo.fecha, modo, valor: valorEstadistica(juego, modo, datosPartida) });
  } catch {
    // sin estadísticas: el juego sigue igual
  }
}

function olvidarPosicion() {
  testigoPosicion++;
  posicionPantalla = null;
}

// Al llegar a resultado o ya-jugado de hoy: reintenta el envío pendiente o consulta; pinta si hay respuesta y sigue ahí.
function pedirPosicion(nuevo) {
  if (nuevo.archivo) return;
  const reto = nuevo.reto;
  const fecha = nuevo.pantalla === 'resultado' ? nuevo.fecha : (nuevo.retos[reto]?.caso?.fecha ?? fechaCarga);
  if (!fecha || fecha !== hoy()) return;
  const promesa = estadisticas.mostrar({ juego: reto, fecha });
  if (!promesa) return;
  const mio = ++testigoPosicion;
  promesa.then((r) => {
    if (mio !== testigoPosicion || !r?.posicion) return;
    posicionPantalla = r.posicion;
    pintarPosicion(estado.pantalla);
  });
}

// Región de anuncios global y vacía desde el principio (una región viva que aparece ya con texto no se anuncia).
function anunciarPosicion(texto) {
  let el = $('posicion-anuncio');
  if (!el) {
    el = document.createElement('p');
    el.id = 'posicion-anuncio';
    el.className = 'solo-lectores';
    el.setAttribute('aria-live', 'polite');
    document.body.append(el);
    setTimeout(() => (el.textContent = texto), 100);
    return;
  }
  el.textContent = texto;
}

function pintarPosicion(pantalla) {
  const destino = pantalla === 'resultado' ? 'resultado-posicion' : pantalla === 'ya-jugado' ? 'ya-jugado-posicion' : null;
  for (const id of ['resultado-posicion', 'ya-jugado-posicion']) {
    const el = $(id);
    const partes = id === destino && posicionPantalla ? partesPosicion(posicionPantalla, t().estadisticas) : null;
    if (!partes) {
      if (!el.hidden) el.replaceChildren();
      el.hidden = true;
      continue;
    }
    el.replaceChildren(
      ...partes.map((p) => {
        if (!p.cifra) return document.createTextNode(p.texto);
        const span = document.createElement('span');
        span.className = 'posicion-cifra';
        span.textContent = p.texto;
        return span;
      })
    );
    el.hidden = false;
    if (id === destino && el.textContent !== ultimaPosicionAnunciada) {
      ultimaPosicionAnunciada = el.textContent;
      anunciarPosicion(el.textContent);
    }
  }
}
let ultimaPosicionAnunciada = '';

function movimientoReducido() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

// "Probar código" se desactiva al probar y el foco cae al body: al acabar el fallo vuelve al título de la
// pantalla (su foco inicial), no a una tecla: con el foco en una tecla, Enter la pulsaría en vez de probar.
function focoTrasFallo() {
  const foco = document.activeElement;
  if (foco && foco !== document.body && !foco.disabled) return;
  ponerFoco($('caja-titulo'));
}

function pararAnimacion() {
  if (relojAnimacion !== null) {
    clearTimeout(relojAnimacion);
    relojAnimacion = null;
  }
}

function despuesDeRenderCaja(previo, nuevo) {
  const enCaja = nuevo.pantalla === 'caja' && nuevo.caja;
  if (!enCaja) {
    pararAnimacion();
    falloFijo = false;
    return;
  }
  const antes = previo.pantalla === 'caja' ? previo.caja : null;
  if (!antes) {
    // Recién abierta o reanudada: si otra pestaña la terminó o no se pudo tomar, no se juega aquí.
    const registro = partidaCajaGuardada(nuevo.archivo, nuevo.fecha);
    if (registro && (registro.estado === 'terminada' || registro.sesion !== sesionCaja)) {
      despachar({ tipo: 'OTRA_PESTANA', reto: 'caja', enCurso: resumenPartidaCaja(registro) });
      return;
    }
  }
  const tipo = nuevo.caja.animacion;
  const empieza = tipo !== null && (antes?.animacion !== tipo || antes?.intentos.length !== nuevo.caja.intentos.length);
  if (empieza) {
    pararAnimacion();
    const intentos = nuevo.caja.intentos.length;
    // Con movimiento reducido, 0 ms: se pinta el fotograma final al instante [15.7.3.4].
    relojAnimacion = setTimeout(() => {
      relojAnimacion = null;
      if (estado.pantalla === 'caja' && estado.caja?.animacion === tipo && estado.caja.intentos.length === intentos) {
        despachar({ tipo: 'FIN_ANIMACION' });
      }
    }, movimientoReducido() ? 0 : ANIMACION_MS[tipo]);
  }
  if (tipo === null && antes && antes.animacion !== null) {
    pararAnimacion();
    anunciarIntento(nuevo.caja);
    if (nuevo.caja.final !== null) ponerFoco($('pantalla-caja').querySelector('[data-accion="siguiente"]'));
    else focoTrasFallo();
  }
}

// Anuncio accesible del último intento al acabar su animación.
function anunciarIntento(caja) {
  const g = t().caja;
  let mensaje;
  if (caja.final === 'abierta') mensaje = g.anim_abierta;
  else if (caja.final === 'bloqueada') mensaje = rellenar(g.anim_codigo, { codigo: caja.codigo ?? '' });
  else {
    const [exactas, desplazadas, ausentes] = caja.pistas.at(-1) ?? [0, 0, 0];
    mensaje = rellenar(g.anuncio_intento, { k: caja.intentos.length, exactas, desplazadas, ausentes });
  }
  $('caja-anuncio').textContent = mensaje;
}

// Empezar la caja desde las instrucciones: el intento se gasta ya [15.4.3].
function empezarCaja(caso) {
  const archivo = estado.archivo;
  const fecha = caso.fecha;
  aplicarCaja(archivo, (d) => registrarInicioCaja(d, { fecha, n: caso.n, modo: estado.modoCaja, sesion: sesionCaja }));
  let guardada = partidaCajaGuardada(archivo, fecha);
  if (guardada?.estado === 'terminada') {
    despachar({ tipo: 'OTRA_PESTANA', reto: 'caja' });
    return;
  }
  if (guardada && guardada.sesion !== sesionCaja) {
    // Otra pestaña la empezó mientras se leían las instrucciones: se reanuda aquí [D-283].
    aplicarCaja(archivo, (d) => tomarCaja(d, fecha, sesionCaja));
    guardada = partidaCajaGuardada(archivo, fecha);
    despachar({ tipo: 'OTRA_PESTANA', reto: 'caja', enCurso: resumenPartidaCaja(guardada) });
  }
  terminadaCajaAqui = false;
  despachar({ tipo: 'EMPEZAR', fecha });
}

// Cifras del LCD: "4 7 · ·" (huecos con ·).
function cifrasLcd(cifras, longitud) {
  return [...cifras.padEnd(longitud, '·')].join(' ');
}

function crearFilaCaja() {
  const li = document.createElement('li');
  li.className = 'caja-fila';
  const pistasFila = crearSpan('caja-fila-pistas', undefined, false);
  for (const tipo of ['exacta', 'desplazada', 'ausente']) {
    const span = crearSpan('pista', undefined, false);
    span.dataset.pista = tipo;
    span.append(crearSpan('pista-icono'), document.createTextNode(''));
    pistasFila.append(span);
  }
  li.append(
    crearSpan('caja-fila-numero', '', false),
    crearSpan('caja-fila-cifras', '', false),
    pistasFila,
    crearSpan('solo-lectores', '', false)
  );
  return li;
}

// Pinta una fila: hecha (con pistas), actual (lo tecleado) o vacía.
function pintarFilaCaja(li, k, { tipo, cifras, pistasFila, longitud, pendiente }) {
  li.dataset.fila = tipo;
  if (pendiente !== undefined) li.dataset.pendiente = pendiente ? 'si' : 'no';
  const [numero, textoCifras, pistasEl, lector] = li.children;
  numero.textContent = String(k);
  textoCifras.textContent = tipo === 'hecha' ? cifras : cifras.padEnd(longitud, '·');
  const valores = tipo === 'hecha' ? pistasFila : null;
  [...pistasEl.children].forEach((span, i) => {
    span.lastChild.textContent = valores ? String(valores[i]) : '';
    span.hidden = !valores;
  });
  // Lectores: las filas hechas se leen enteras; la actual y las vacías aparte (aria-hidden).
  if (valores) {
    li.removeAttribute('aria-hidden');
    lector.textContent = rellenar(t().caja.fila_lector, {
      k,
      cifras,
      exactas: valores[0],
      desplazadas: valores[1],
      ausentes: valores[2]
    });
    for (const hijo of [numero, textoCifras, pistasEl]) hijo.setAttribute('aria-hidden', 'true');
  } else {
    lector.textContent = '';
    li.setAttribute('aria-hidden', 'true');
  }
}

function pintarRegistroCaja(lista, caja, { soloHechas = false } = {}) {
  const total = soloHechas ? caja.intentos.length : caja.max;
  while (lista.children.length > total) lista.lastElementChild.remove();
  while (lista.children.length < total) lista.append(crearFilaCaja());
  const pendiente = caja.animacion === 'fallo';
  [...lista.children].forEach((li, i) => {
    let tipo = 'vacia';
    if (i < caja.intentos.length) tipo = 'hecha';
    else if (i === caja.intentos.length && caja.final === null) tipo = 'actual';
    pintarFilaCaja(li, i + 1, {
      tipo,
      cifras: tipo === 'hecha' ? caja.intentos[i] : tipo === 'actual' ? caja.entrada : '',
      pistasFila: caja.pistas[i],
      longitud: caja.longitud,
      pendiente: soloHechas ? undefined : pendiente && i === caja.intentos.length - 1
    });
  });
}

function renderPantallaCaja(e) {
  const caja = e.caja;
  const seccion = $('pantalla-caja');
  const g = t().caja;
  seccion.dataset.animacion = caja.animacion ?? 'no';
  seccion.dataset.final = caja.final ?? 'no';
  seccion.dataset.notas = caja.notasActivas ? 'si' : 'no';
  poner('caja-titulo-caso', rellenar(e.archivo ? g.caso_archivo : g.caso, { n: e.n }));
  poner('caja-chip', rellenar(g.chip, { modo: nombreModoCaja(caja.modo), k: intentoVisible(caja), max: caja.max }));
  poner('caja-modo', rellenar(t().juego.modo_caja, { modo: nombreModoCaja(caja.modo) }));
  poner('caja-led-intento', `${intentoVisible(caja)}/${caja.max}`);
  // LCD: lo tecleado; durante el fallo, el intento probado; con final, el código revelado.
  let cifras;
  if (caja.final !== null) cifras = caja.codigo ?? '';
  else if (caja.animacion === 'fallo') cifras = caja.intentos.at(-1) ?? '';
  else cifras = caja.entrada;
  const lcd = cifrasLcd(cifras, caja.longitud);
  // Un <p> sin rol no admite aria-label: el texto para lectores va en un span oculto y las cifras, aria-hidden.
  const lector = document.createElement('span');
  lector.className = 'solo-lectores';
  lector.textContent = rellenar(g.lcd_etiqueta, { cifras: cifras || '-' });
  const visibles = document.createElement('span');
  visibles.setAttribute('aria-hidden', 'true');
  visibles.textContent = lcd;
  $('caja-lcd').replaceChildren(lector, visibles);
  const dibujo = seccion.querySelector('.caja-lcd-dibujo');
  if (dibujo) dibujo.textContent = lcd;
  let textoAnim = '';
  if (caja.final === 'abierta') textoAnim = g.anim_abierta;
  else if (caja.final === 'bloqueada') textoAnim = rellenar(g.anim_codigo, { codigo: caja.codigo ?? '' });
  else if (caja.animacion === 'fallo' || falloFijo) textoAnim = g.anim_fallo;
  poner('caja-texto-animacion', textoAnim);
  pintarAvisoCaja(caja);
  pintarRegistroCaja($('caja-registro'), caja);
  // [3.4b] La cifra ya tecleada en el intento actual queda con aria-disabled (nunca disabled: conserva el
  // foco y el orden de tabulación); pulsarla despacha CAJA_CIFRA y transicionCaja la ignora [15.5.5, punto 8].
  const usadas = teclasUsadas(caja);
  for (const tecla of seccion.querySelectorAll('.caja-tecla')) {
    const cifra = tecla.dataset.cifra;
    const nota = caja.notas[Number(cifra)];
    tecla.dataset.nota = nota === '1' ? 'tachada' : nota === '2' ? 'marcada' : 'no';
    const etiqueta = nota === '1' ? g.tecla_tachada : nota === '2' ? g.tecla_marcada : '{cifra}';
    tecla.setAttribute('aria-label', rellenar(etiqueta, { cifra }));
    if (usadas[Number(cifra)] === '1') tecla.setAttribute('aria-disabled', 'true');
    else tecla.removeAttribute('aria-disabled');
  }
  const terminada = caja.final !== null;
  $('caja-teclado').hidden = terminada;
  const boton = (accion) => seccion.querySelector(`[data-accion="${accion}"]`);
  boton('caja-notas').setAttribute('aria-pressed', caja.notasActivas ? 'true' : 'false');
  for (const accion of ['caja-notas', 'caja-borrar', 'caja-probar']) boton(accion).hidden = terminada;
  boton('caja-probar').disabled = caja.entrada.length < caja.longitud;
  boton('siguiente').hidden = !terminada;
}

// [3.4b] Aviso de código repetido en #caja-aviso (role="status"): el texto solo se escribe al pasar de
// null a 'repetido', para no reanunciarlo; con cualquier otro aviso, vacío y oculto [15.5.5, punto 9].
function pintarAvisoCaja(caja) {
  const aviso = $('caja-aviso');
  if (!aviso) return;
  if (caja?.aviso === 'repetido') {
    if (aviso.dataset.visible !== 'si') {
      aviso.textContent = t().caja.repetido;
      aviso.dataset.visible = 'si';
    }
  } else if (aviso.dataset.visible !== 'no' || aviso.textContent !== '') {
    aviso.textContent = '';
    aviso.dataset.visible = 'no';
  }
}

// Fuera de su pantalla no queda nada de la partida de la caja en el DOM.
function limpiarCaja() {
  const seccion = $('pantalla-caja');
  if (!seccion) return;
  seccion.dataset.animacion = 'no';
  seccion.dataset.final = 'no';
  seccion.dataset.notas = 'no';
  pintarAvisoCaja(null);
  for (const tecla of seccion.querySelectorAll('.caja-tecla')) tecla.removeAttribute('aria-disabled');
  for (const id of ['caja-lcd', 'caja-texto-animacion', 'caja-anuncio', 'caja-chip', 'caja-titulo-caso', 'caja-modo', 'caja-led-intento']) poner(id, '');
  const dibujo = seccion.querySelector('.caja-lcd-dibujo');
  if (dibujo) dibujo.textContent = '';
  $('caja-registro').replaceChildren();
}

// Ejemplo de las instrucciones: ●◐○ dibujados con CSS y su nombre para lectores [15.7.2, D-282].
function pintarEjemploCaja() {
  const p = $('instrucciones-ejemplo-caja');
  if (!p) return;
  const g = t().caja;
  const iconos = { '●': ['exacta', g.leyenda_exacta], '◐': ['desplazada', g.leyenda_desplazada], '○': ['ausente', g.leyenda_ausente] };
  // [3.4b] Primero la regla de cifras distintas y, tras un espacio, el ejemplo.
  const nodos = [document.createTextNode(`${t().instrucciones.cifras_caja} `)];
  let tramo = '';
  for (const letra of t().instrucciones.ejemplo_caja) {
    if (Object.hasOwn(iconos, letra)) {
      if (tramo) nodos.push(document.createTextNode(tramo));
      tramo = '';
      const [tipo, nombre] = iconos[letra];
      const icono = crearSpan('pista-icono');
      icono.dataset.pista = tipo;
      nodos.push(icono, crearSpan('solo-lectores', `${nombre} `, false));
    } else {
      tramo += letra;
    }
  }
  if (tramo) nodos.push(document.createTextNode(tramo));
  p.replaceChildren(...nodos);
}

// ---- Carga del día ----
// Juego normal y previsualización: calendario y mes de la fecha efectiva, en paralelo.
// Modo prueba: calendario y después todos los meses, en serie [D-117].
async function cargarDia() {
  const mio = ++cargaId;
  try {
    const lectura = leerConRespaldo(almacenLocal, almacenSesion);
    if (lectura.disponible || lectura.respaldo) datos = lectura.datos;
    marcarAlmacen(lectura.disponible);
    const lecturaArchivo = leerArchivoConRespaldo(almacenLocal, almacenSesion);
    datosArchivo = lecturaArchivo.disponible || lecturaArchivo.respaldo ? lecturaArchivo.datos : (datosArchivo ?? lecturaArchivo.datos);
    const lecturaCaja = leerCajaConRespaldo(almacenLocal, almacenSesion);
    datosCaja = lecturaCaja.disponible || lecturaCaja.respaldo ? lecturaCaja.datos : (datosCaja ?? lecturaCaja.datos);
    const lecturaCajaArchivo = leerCajaArchivoConRespaldo(almacenLocal, almacenSesion);
    datosCajaArchivo =
      lecturaCajaArchivo.disponible || lecturaCajaArchivo.respaldo ? lecturaCajaArchivo.datos : (datosCajaArchivo ?? lecturaCajaArchivo.datos);
    const lecturaMensaje = leerMensajeConRespaldo(almacenMensajeLocal, almacenMensajeSesion, claveMensaje);
    datosMensaje = lecturaMensaje.disponible || lecturaMensaje.respaldo ? lecturaMensaje.datos : (datosMensaje ?? lecturaMensaje.datos);
    const lecturaMensajeArchivo = leerMensajeArchivoConRespaldo(almacenMensajeLocal, almacenMensajeSesion, claveMensajeArchivo);
    datosMensajeArchivo =
      lecturaMensajeArchivo.disponible || lecturaMensajeArchivo.respaldo ? lecturaMensajeArchivo.datos : (datosMensajeArchivo ?? lecturaMensajeArchivo.datos);

    let casoImagenes = null;
    let casoAfirmaciones = null;
    let casoMensaje = null; // caso de mensajes abierto (hoy o anterior) con sus bloques ofuscados
    let mesCaja = null; // data/caja/{mes}.json del caso abierto
    let nCajaCaso = null; // número de la caja abierta (hoy o anterior)
    let dia = null;
    let valido = null; // caso anterior que se juega ({reto, n}); null = hoy
    let abrirAhora = null;
    if (modoPrueba) {
      calendario = await cargarCalendario(deRaiz('data/calendario.json'));
      const meses = await cargarAfirmacionesPrueba(calendario.lanzamiento, undefined, RAIZ);
      const dias = diasDePrueba(calendario, meses);
      const nHoyPrueba = numeroDelDia(fechaMadrid(new Date()), calendario.lanzamiento);
      const elegido = diaDePrueba(location.search, dias, nHoyPrueba);
      fechaPrueba = elegido ? fechaDelDia(calendario.lanzamiento ?? FECHA_BASE_PRUEBA, elegido.n) : null;
      dia = hoy();
      if (elegido) {
        casoImagenes = casoDeNumero(calendario, elegido.n);
        const mes = afirmacionesDelMes(meses, mesDeNumero(calendario.lanzamiento, elegido.n));
        casoAfirmaciones = afirmacionesDeNumero(mes, calendario.lanzamiento, elegido.n);
        nCajaCaso = numeroDeReto('caja', fechaPrueba);
        if (nCajaCaso !== null) mesCaja = await cargarCaja(mesDeFecha(fechaPrueba), undefined, RAIZ);
      }
      nHoyCasos = null;
      nHoyCaja = null;
      mesCargado = null;
      prepararModoPrueba(dias, elegido);
    } else {
      dia = hoy();
      // Hoy: calendario, mes de afirmaciones y mes de la caja en paralelo. Caso anterior: primero el calendario,
      // después solo los datos de la serie pedida [16.3.2].
      const quiereArchivo = pedido !== null;
      const peticionCal = cargarCalendario(deRaiz('data/calendario.json'));
      const peticionMes = quiereArchivo ? null : cargarAfirmaciones(dia, undefined, RAIZ);
      const peticionCaja = quiereArchivo ? null : cargarCaja(mesDeFecha(dia), undefined, RAIZ);
      // Mensajes de hoy: en paralelo con lo demás y solo si hay número (nunca antes de la fecha ni sin lanzamiento) [18.4.7].
      const nMensajeHoy = lanzamientoMensaje === null ? null : numeroDelDia(dia, lanzamientoMensaje);
      const peticionMensaje = quiereArchivo ? null : cargarMensajeCaso(nMensajeHoy);
      let cal;
      let mes = null;
      if (quiereArchivo) cal = await peticionCal;
      else [cal, mes, mesCaja] = await Promise.all([peticionCal, peticionMes, peticionCaja]);
      if (mio !== cargaId) return;
      calendario = cal;
      nHoyCasos = numeroDelDia(dia, cal.lanzamiento);
      nHoyCaja = numeroDeReto('caja', dia);
      nHoyMensaje = nMensajeHoy;
      // Solo se puede abrir un día ya terminado (n < nHoy de su serie); si no vale, se juega hoy [16.3.1].
      if (quiereArchivo) {
        const deMensaje = pedido.reto === 'mensaje';
        const deCaja = !deMensaje && serieDeReto(pedido.reto) === 'caja';
        if (pedidoValido(pedido, deMensaje ? nHoyMensaje : deCaja ? nHoyCaja : nHoyCasos)) {
          if (deMensaje) {
            casoMensaje = await cargarMensajeCaso(pedido.n);
            if (mio !== cargaId) return;
            if (casoMensaje) valido = pedido;
          } else if (deCaja) {
            mesCaja = await cargarCaja(mesDeReto('caja', pedido.n), undefined, RAIZ);
            if (mio !== cargaId) return;
            if (cajaDeNumero(mesCaja, LANZAMIENTOS.caja, pedido.n)) {
              valido = pedido;
              nCajaCaso = pedido.n;
            }
          } else {
            mes = await cargarAfirmaciones(fechaDelDia(cal.lanzamiento, pedido.n), undefined, RAIZ);
            if (mio !== cargaId) return;
            casoImagenes = casoDeNumero(cal, pedido.n);
            casoAfirmaciones = afirmacionesDeNumero(mes, cal.lanzamiento, pedido.n);
            if (casoImagenes || casoAfirmaciones) valido = pedido;
          }
        }
        if (valido === null) {
          casoImagenes = null;
          casoAfirmaciones = null;
          nCajaCaso = null;
          mes = null;
          mesCaja = null;
          casoMensaje = null;
        }
      }
      if (valido === null) {
        if (!mes) [mes, mesCaja] = await Promise.all([cargarAfirmaciones(dia, undefined, RAIZ), cargarCaja(mesDeFecha(dia), undefined, RAIZ)]);
        if (mio !== cargaId) return;
        casoImagenes = casoDelDia(cal, dia);
        casoAfirmaciones = afirmacionesDelDia(mes, cal.lanzamiento, dia);
        nCajaCaso = nHoyCaja;
        casoMensaje = await (peticionMensaje ?? cargarMensajeCaso(nHoyMensaje));
        if (mio !== cargaId) return;
      }
      mesCargado = mes;
      cajaMesCargado = mesCaja;
      pedido = valido;
      abrirAhora = abrir ?? (valido ? valido.reto : null);
      abrir = null;
      prepararHistorial();
    }
    fechaCarga = dia;

    const archivo = valido !== null;
    const casos = { imagenes: casoImagenes, afirmaciones: casoAfirmaciones };
    const retos = {};
    for (const reto of RETOS_PRUEBAS) {
      const caso = casos[reto];
      if (caso) {
        // Partida abandonada: las pruebas pendientes cuentan como fallo [D-79].
        if (archivo) {
          const pc = partidaDeCaso(datos, datosArchivo, reto, caso.fecha);
          // Una partida de identifaiit.v3 de un día pasado nunca se toca desde el modo archivo.
          if (pc?.origen === 'archivo' && pc.partida.estado === 'en_curso') {
            aplicarArchivo((d) => cerrarAbandonadaArchivo(d, reto, caso.fecha));
          }
        } else {
          const pendiente = partidaDe(datos, reto, caso.fecha);
          if (pendiente && pendiente.estado === 'en_curso') {
            aplicar((d) => cerrarAbandonada(d, reto, caso.fecha, caso.fecha));
          }
        }
      }
      retos[reto] = {
        caso,
        jugado: !caso
          ? false
          : archivo
            ? partidaDeCaso(datos, datosArchivo, reto, caso.fecha) !== null
            : partidaDe(datos, reto, caso.fecha)?.estado === 'terminada'
      };
    }
    retos.caja = retoCajaCargado({ mesCaja, nCajaCaso, archivo });
    retos.mensaje = retoMensajeCargado(casoMensaje, archivo);
    // Con un caso anterior se entra directo en el reto: el pedido o, sin caso ese día, el otro de la serie [16.3.4].
    let abrirReto = abrirAhora && retos[abrirAhora]?.caso ? abrirAhora : null;
    if (archivo && abrirReto === null && valido && serieDeReto(valido.reto) === 'casos') {
      abrirReto = RETOS_PRUEBAS.find((r) => retos[r].caso) ?? null;
    }
    despachar({ tipo: 'CARGADO', retos, reto: abrirReto ?? estado.reto, archivo, abrir: abrirReto });
  } catch (e) {
    if (mio !== cargaId) return;
    console.error(e);
    calendario = null;
    despachar({ tipo: 'ERROR_CALENDARIO' });
  }
}

// La caja del caso abierto: su bloque ofuscado (nunca se descifra aquí) y si está jugada o en curso. Sin tema [16.1.2].
function retoCajaCargado({ mesCaja, nCajaCaso, archivo }) {
  const base = Number.isInteger(nCajaCaso) && mesCaja ? cajaDeNumero(mesCaja, LANZAMIENTOS.caja, nCajaCaso) : null;
  // Al cargar, la partida en curso de un día ya pasado se cierra como bloqueada [15.6.3].
  aplicarCaja(false, (d) => cerrarCajaPasada(d, hoy()));
  if (!base) return { caso: null, jugado: false, enCurso: null };
  const caso = { ...base, tema: null };
  const partida = partidaCajaGuardada(archivo, caso.fecha);
  return {
    caso,
    jugado: partida?.estado === 'terminada',
    enCurso: resumenPartidaCaja(partida)
  };
}

// ---- Historial y dirección de los casos anteriores [16.3.1, 12.9] ----
// Dirección del juego en el idioma activo, con ?reto=R&caso=N (o sin ellos con null).
function direccion(p) {
  const base = urlDeIdioma(location.href, estado.idioma) ?? location.href;
  return urlConPedido(base, p) ?? base;
}

function historia(accion, p) {
  try {
    history[accion]({ reto: p?.reto ?? null, caso: p?.n ?? null }, '', direccion(p));
  } catch {
    // sin historial: no pasa nada
  }
}

const mismoPedido = (a, b) => (a === null || b === null ? a === b : a.reto === b.reto && a.n === b.n);

// Una vez, tras la primera carga: deja el historial como [hoy, caso] si se entra con un pedido válido,
// y quita reto y caso de la dirección si no valen (también en cargas posteriores).
function prepararHistorial() {
  const traePedido = new URLSearchParams(location.search).has('caso') || new URLSearchParams(location.search).has('reto');
  if (!historialListo) {
    historialListo = true;
    if (pedido !== null) {
      historia('replaceState', null);
      historia('pushState', pedido);
    } else if (traePedido) {
      historia('replaceState', null);
    } else {
      try {
        history.replaceState({ reto: null, caso: null }, '', location.href);
      } catch {
        // sin historial
      }
    }
  } else if (pedido === null && traePedido) {
    historia('replaceState', null);
  }
}

// ---- Modo prueba [D-70, D-110, D-152] ----
function prepararModoPrueba(dias, elegido) {
  diasPrueba = dias;
  diaPrueba = elegido;
  $('selector-prueba-dia')?.remove();
  if (elegido) crearSelectorPrueba(dias, elegido);
  pintarAvisosFecha();
}

// Desplegable de día, justo después de h2#portada-etiqueta [14.1.2]. Al cambiar, recarga el día elegido (DP-68).
function crearSelectorPrueba(dias, elegido) {
  const select = document.createElement('select');
  select.id = 'selector-prueba-dia';
  for (const d of dias) {
    const opcion = document.createElement('option');
    opcion.value = String(d.n);
    if (d.n === elegido.n) opcion.selected = true;
    select.append(opcion);
  }
  const etiqueta = $('portada-etiqueta');
  if (etiqueta) etiqueta.after(select);
  pintarSelectorPrueba();
}

// Etiqueta y texto de las opciones en el idioma activo.
function pintarSelectorPrueba() {
  const select = $('selector-prueba-dia');
  if (!select || !diasPrueba) return;
  select.setAttribute('aria-label', t().prueba.etiqueta);
  for (const opcion of select.options) {
    const d = diasPrueba.find((x) => String(x.n) === opcion.value);
    opcion.textContent = rellenar(t().prueba.opcion, { n: opcion.value, tema: d ? temaDelDia(d, estado.idioma) : '' });
  }
}

// Avisos de previsualización o de modo prueba, en el idioma activo.
function pintarAvisosFecha() {
  const aviso = $('aviso-previsualizacion');
  if (!aviso) return;
  if (prueba) {
    aviso.textContent = rellenar(t().avisos.prueba_mensaje, { n: nHoyMensaje ?? '-', fecha: formatearFecha(hoy(), estado.idioma) });
    aviso.hidden = false;
  } else if (fechaFija) {
    aviso.textContent = rellenar(t().avisos.previsualizacion, { fecha: formatearFecha(fechaFija, estado.idioma) });
    aviso.hidden = false;
  } else if (modoPrueba && diasPrueba) {
    aviso.textContent = rellenar(t().avisos.prueba, { n: diaPrueba?.n ?? '-' });
    aviso.hidden = false;
  }
}

// ---- Precarga (solo Images) ----
async function hacerPrecarga() {
  try {
    const lista = await precargar(estado.pruebas, undefined, RAIZ);
    if (estado.pantalla !== 'cargando') return;
    imagenes = lista;
    despachar({ tipo: 'PRECARGA_OK' });
  } catch (e) {
    console.error(e);
    if (estado.pantalla === 'cargando') despachar({ tipo: 'PRECARGA_ERROR' });
  }
}

// ---- Cuenta atrás inicial (solo Images) ----
function iniciarCuentaAtras() {
  detenerCuentaAtras();
  const numero = $('cuenta-atras-numero');
  numero.textContent = '3';
  cuentaAtras = crearTemporizador({
    duracionMs: 3000,
    alTick: (restante) => {
      const s = String(segundosRestantes(restante));
      if (s !== '0' && numero.textContent !== s) numero.textContent = s;
    },
    alAgotar: finCuenta
  });
  cuentaAtras.iniciar();
}

function detenerCuentaAtras() {
  if (cuentaAtras) {
    cuentaAtras.detener();
    cuentaAtras = null;
  }
}

function finCuenta() {
  cuentaAtras = null;
  if (estado.pantalla !== 'cuenta-atras') return;
  const caso = estado.retos.imagenes.caso;
  const fecha = caso.fecha;
  // El intento se consume aquí, releyendo el almacén: si otra pestaña ya había
  // empezado la partida, registrarInicio no cambia nada y la sesión no coincide.
  const miSesion = sesionAleatoria();
  aplicarSegun(estado.archivo, (d) => registrarInicio(d, 'imagenes', { fecha, n: caso.n, modo: estado.modo, sesion: miSesion }));
  if (partidaGuardada(estado.archivo, 'imagenes', fecha)?.sesion !== miSesion) {
    despachar({ tipo: 'OTRA_PESTANA', reto: 'imagenes' });
    return;
  }
  sesion = miSesion;
  terminadaAqui = false;
  despachar({ tipo: 'FIN_CUENTA', fecha });
}

// ---- Empezar (solo desde instrucciones) ----
function empezar() {
  if (estado.pantalla !== 'instrucciones') return;
  const { caso, jugado } = estado.retos[estado.reto];
  if (!caso) return;
  if (estado.reto === 'caja' && !jugado) {
    empezarCaja(caso);
    return;
  }
  if (estado.reto === 'afirmaciones' && !jugado) {
    // Fact or Fake: el intento se gasta ya, antes de pintar la primera afirmación [D-100].
    const fecha = caso.fecha;
    const miSesion = sesionAleatoria();
    aplicarSegun(estado.archivo, (d) => registrarInicio(d, 'afirmaciones', { fecha, n: caso.n, modo: null, sesion: miSesion }));
    if (partidaGuardada(estado.archivo, 'afirmaciones', fecha)?.sesion !== miSesion) {
      despachar({ tipo: 'OTRA_PESTANA', reto: 'afirmaciones' });
      return;
    }
    sesion = miSesion;
    terminadaAqui = false;
    despachar({ tipo: 'EMPEZAR', fecha });
    return;
  }
  despachar({ tipo: 'EMPEZAR', fecha: caso.fecha });
}

// ---- Una prueba de Images ----
async function iniciarPrueba() {
  const mio = ++testigoPrueba;
  const indice = estado.indice;
  if (temporizador) temporizador.detener();
  temporizador = null;
  restablecerTemporizadorVisual();

  const img = imagenes[indice];
  img.className = 'prueba-img';
  img.alt = rellenar(t().partida.alt_prueba, { i: indice + 1 });
  img.width = 1080;
  img.height = 1350;
  img.hidden = false;
  $('prueba-marco').replaceChildren(img);

  await esperarPintado();
  if (mio !== testigoPrueba) return;
  if (estado.pantalla !== 'caso' || estado.fase !== 'pregunta' || estado.indice !== indice) return;

  despachar({ tipo: 'PINTADA' });
  if (!estado.activo) return;

  // Investigador: sin temporizador, sin cinta y sin anuncios.
  const duracion = MODOS[estado.modo];
  if (duracion === null) return;

  const anunciar = estado.modo === 'normal'; // en perro no se anuncia nada durante la observación
  let ultimoSegundo = null;
  temporizador = crearTemporizador({
    duracionMs: duracion,
    alTick: (restante, fraccion) => {
      const cinta = $('temporizador');
      cinta.style.setProperty('--restante', String(fraccion));
      const nivel = nivelTemporizador(fraccion);
      if (cinta.dataset.nivel !== nivel) cinta.dataset.nivel = nivel;
      // LED del tiempo [22.6.3]: dentro de este mismo tick, escribe solo si el texto cambia.
      const led = textoLed(restante);
      const ledEl = $('caso-led-tiempo');
      if (ledEl.textContent !== led) ledEl.textContent = led;
      if (anunciar) {
        const s = segundosRestantes(restante);
        if (s !== ultimoSegundo && s > 0) {
          ultimoSegundo = s;
          $('temporizador-anuncio').textContent = rellenar(t().partida.quedan, { s });
        }
      }
    },
    alAgotar: () => {
      despachar({ tipo: 'AGOTADO' });
      // Sellado: se anuncia en normal y perro (en investigador no hay temporizador).
      if (estado.tapada && estado.pantalla === 'caso' && estado.indice === indice) {
        $('temporizador-anuncio').textContent = t().partida.sobre_anuncio;
      }
    }
  });
  temporizador.iniciar();
}

// ---- Una prueba de Fact or Fake: sin temporizador, solo PINTADA ----
async function iniciarAfirmacion() {
  const mio = ++testigoPrueba;
  const indice = estado.indice;
  // Vacía el anuncio de la prueba anterior (el aviso de ausencia suena una vez por partida).
  restablecerTemporizadorVisual();

  await esperarPintado();
  if (mio !== testigoPrueba) return;
  if (estado.reto !== 'afirmaciones' || estado.pantalla !== 'caso') return;
  if (estado.fase !== 'pregunta' || estado.indice !== indice) return;

  despachar({ tipo: 'PINTADA' });
  if (indice === 0 && estado.activo) {
    $('temporizador-anuncio').textContent = t().afirmaciones.aviso_oculta;
  }
}

function restablecerTemporizadorVisual() {
  const cinta = $('temporizador');
  cinta.style.setProperty('--restante', '1');
  cinta.dataset.nivel = 'normal';
  $('temporizador-anuncio').textContent = '';
}

// ---- Render ----
function mostrarPantalla(nombre) {
  for (const seccion of app.querySelectorAll('.pantalla')) {
    seccion.hidden = seccion.id !== `pantalla-${nombre}`;
  }
}

function ponerFoco(elemento) {
  if (elemento) elemento.focus({ preventScroll: true });
}

function focoDeSeccion(nombre) {
  const seccion = $(`pantalla-${nombre}`);
  if (!seccion) return;
  ponerFoco(seccion.querySelector('[data-foco]') ?? seccion.querySelector('h1, h2'));
}

function nombreModo(modo) {
  return t().portada[`modo_${modo}`];
}

function renderCuadros(elemento, resultados, aciertos) {
  elemento.textContent = cuadros(resultados);
  elemento.setAttribute('aria-label', rellenar(t().final.cuadros_etiqueta, { aciertos }));
}

// Pasos del briefing: un li sin atributos por paso, en el idioma activo.
function ponerPasos(reto) {
  const lista = $('instrucciones-pasos');
  if (!lista) return;
  const g = t().instrucciones;
  const heredado = reto === 'mensaje' && estado.retos.mensaje.caso?.version === 2;
  const pasos = reto === 'caja' ? g.pasos_caja : reto === 'mensaje' ? (heredado ? g.pasos_mensaje_heredado : g.pasos_mensaje) : reto === 'afirmaciones' ? g.pasos_afirmaciones : g.pasos_imagenes;
  lista.replaceChildren(
    ...pasos.map((paso) => {
      const li = document.createElement('li');
      li.textContent = paso;
      return li;
    })
  );
}

// Situación de Images y Fact or Fake en la portada, para botonTarjeta [D-98, 20.3.4].
function infoDeReto(e, reto) {
  const { caso, jugado } = e.retos[reto];
  if (!caso) return { reto, situacion: 'sin_caso' };
  const partida = partidaVista(reto, caso.fecha);
  if (partida?.estado === 'terminada') return { reto, situacion: 'terminada', aciertos: contarAciertos(partida.resultados) };
  if (partida?.estado === 'en_curso' || jugado) return { reto, situacion: 'otra_pestana' };
  return { reto, situacion: 'nuevo' };
}

// Tema del caso elegido en el idioma activo ('' sin caso).
function temaActual(e) {
  return e.tema?.[e.idioma] ?? '';
}

// Número de caso o de caja de hoy, por serie [16.1.2].
function nHoyDe(reto) {
  if (reto === 'mensaje') return nHoyMensaje; // no depende de SERIES antes del lanzamiento [18.1.3]
  return serieDeReto(reto) === 'caja' ? nHoyCaja : nHoyCasos;
}

// La caja antes de su n.º 1 [16.4.3]: se compara con el día con el que se cargaron los casos.
function cajaProxima() {
  return (fechaCarga ?? hoy()) < LANZAMIENTOS.caja;
}

// Número de cada tarjeta, encima de su nombre: "Caso n.º 44 · Perros" / "Caja n.º 3" [16.4.2].
function numeroDeTarjeta(e, reto) {
  if (reto === 'caja') {
    if (cajaProxima()) return rellenar(t().portada.tarjeta_caja_proxima, { fecha: formatearFechaCorta(LANZAMIENTOS.caja, e.idioma) });
    const caso = e.retos.caja.caso;
    return caso ? rellenar(t().portada.tarjeta_caja, { n: caso.n }) : '';
  }
  const caso = e.retos[reto].caso;
  return caso ? rellenar(t().portada.tarjeta_caso, { n: caso.n, tema: caso.tema?.[e.idioma] ?? '' }) : '';
}

// Situación de la caja en la portada [15.7.1, 20.3.4]: abierta, bloqueada, en curso, nueva o próxima.
function infoDeCaja(e) {
  if (cajaProxima()) return { reto: 'caja', situacion: 'proxima' };
  const { caso } = e.retos.caja;
  if (!caso) return { reto: 'caja', situacion: 'sin_caso' };
  const p = partidaCajaGuardada(e.archivo, caso.fecha);
  if (!p) return { reto: 'caja', situacion: 'nuevo' };
  const max = CAJA_MODOS[p.modo].intentos;
  if (p.estado === 'terminada') {
    return { reto: 'caja', situacion: 'terminada', abierta: p.final === 'abierta', usados: p.intentos.length, max };
  }
  return { reto: 'caja', situacion: 'en_curso', k: Math.min(p.intentos.length + 1, max), max };
}

// Situación de Mensaje interceptado en la portada [18.1.3, 20.3.4].
function infoDeMensaje(e) {
  const { caso } = e.retos.mensaje;
  const antes = lanzamientoMensaje !== null && (fechaCarga ?? hoy()) < lanzamientoMensaje;
  if (lanzamientoMensaje === null || antes) return { reto: 'mensaje', situacion: 'proxima' };
  if (!caso) return { reto: 'mensaje', situacion: 'sin_caso' };
  const p = partidaMensajeGuardada(e.archivo, caso.fecha);
  if (p?.estado === 'terminada') {
    return { reto: 'mensaje', situacion: 'terminada', total: formatearMiles(totalMensaje(p.puntos), e.idioma) };
  }
  if (p?.estado === 'en_curso') return { reto: 'mensaje', situacion: 'en_curso', k: respondidosMensaje(p.respuestas) + 1, max: 5 };
  return { reto: 'mensaje', situacion: 'nuevo' };
}

// Escribe el botón principal de una tarjeta con botonTarjeta; aria-disabled, nunca disabled [20.5.1].
function pintarBotonTarjeta(e, info) {
  const { texto, desactivado } = botonTarjeta(info, t().portada);
  const sinCasoArchivo = info.situacion === 'sin_caso' && e.archivo;
  poner(`reto-${info.reto}-estado`, sinCasoArchivo ? t().portada.estado_sin_caso_archivo : texto);
  const boton = app.querySelector(`#pantalla-portada [data-reto-boton="${info.reto}"]`);
  if (!boton) return;
  if (desactivado) boton.setAttribute('aria-disabled', 'true');
  else boton.removeAttribute('aria-disabled');
  if (info.reto === 'caja' || info.reto === 'mensaje') boton.dataset.proxima = info.situacion === 'proxima' ? 'si' : 'no';
}

function renderPortada(e) {
  for (const reto of RETOS) {
    const info = reto === 'caja' ? infoDeCaja(e) : reto === 'mensaje' ? infoDeMensaje(e) : infoDeReto(e, reto);
    pintarBotonTarjeta(e, info);
    poner(`reto-${reto}-numero`, reto === 'mensaje' ? numeroDeMensaje(e) : numeroDeTarjeta(e, reto));
    if (reto === 'caja' || reto === 'mensaje') poner(`reto-${reto}-aviso`, info.situacion === 'proxima' ? t().portada.caja_proxima_aria : '');
  }
  pintarBotonesCasosTarjetas();
  pintarSelectorPrueba();
  pintarCuentaAtrasPortada();
}

// Número del caso cargado de un reto: "Caso n.º 44" / "Caja n.º 3" (también en archivo) [16.5.1].
function textoNumeroDeCaso(reto, n) {
  return rellenar(reto === 'caja' ? t().caja.caso : reto === 'mensaje' ? t().mensaje.caso : t().casos.boton_caso, { n });
}

// Desplegable "Caso n.º X ▾" de las instrucciones [16.5.1].
function pintarBotonCasosInstrucciones(e) {
  const boton = $('instrucciones-casos-boton');
  if (!boton) return;
  const caso = e.retos[e.reto].caso;
  boton.hidden = modoPrueba || !caso;
  if (!caso) return;
  const numero = textoNumeroDeCaso(e.reto, e.n);
  poner('instrucciones-casos-texto', numero);
  boton.setAttribute('aria-label', rellenar(t().casos.boton_aria, { numero }));
}

// "Jugar un caso anterior" del resultado y del ya jugado: oculto sin casos anteriores [16.5.2].
function pintarBotonCasosAnterior(id, ocultoExtra = false) {
  const boton = $(id);
  if (!boton) return;
  const n = nHoyDe(estado.reto);
  boton.hidden = ocultoExtra || !hayCasosAnteriores(n, modoPrueba);
}

// Botón "Casos anteriores" de cada tarjeta de la portada: solo con casos anteriores de ESE juego [3.5b].
function pintarBotonesCasosTarjetas() {
  pintarBotonCasosMensaje();
  for (const reto of ['imagenes', 'afirmaciones', 'caja']) {
    const boton = $(`reto-${reto}-casos`);
    if (!boton) continue;
    boton.hidden = !hayCasosAnteriores(nHoyDe(reto), modoPrueba);
    boton.setAttribute('aria-label', rellenar(t().portada.casos_tarjeta_aria, { reto: nombreReto(reto) }));
  }
}

function renderInstrucciones(e) {
  const imagenes = e.reto === 'imagenes';
  const caja = e.reto === 'caja';
  const deMensaje = e.reto === 'mensaje';
  const g = t().instrucciones;
  // La caja no usa el tema del día [DP-135]; los mensajes tampoco.
  const membrete = caja
    ? (e.archivo ? g.membrete_archivo_caja : g.membrete_caja)
    : deMensaje
      ? (e.archivo ? g.membrete_archivo_mensaje : g.membrete_mensaje)
      : (e.archivo ? g.membrete_archivo : g.membrete);
  poner('instrucciones-membrete', rellenar(membrete, { n: e.n ?? '', tema: temaActual(e) }));
  ponerPasos(e.reto);
  const modos = $('instrucciones-modos');
  if (modos) modos.hidden = !imagenes;
  const modosCaja = $('instrucciones-modos-caja');
  if (modosCaja) modosCaja.hidden = !caja;
  const reglas = $('instrucciones-reglas');
  if (reglas) reglas.hidden = imagenes || caja || deMensaje;
  const reglasMensaje = $('instrucciones-reglas-mensaje');
  if (reglasMensaje) {
    reglasMensaje.hidden = !deMensaje;
    if (deMensaje) {
      $('instrucciones-puntos-mensaje')?.replaceChildren(
        ...(e.retos.mensaje.caso?.version === 2 ? g.puntos_mensaje_heredado : g.puntos_mensaje).map((punto) => {
          const li = document.createElement('li');
          li.textContent = punto;
          return li;
        })
      );
    }
  }
  const ejemplo = $('instrucciones-ejemplo-caja');
  if (ejemplo) {
    ejemplo.hidden = !caja;
    if (caja) pintarEjemploCaja();
    else ejemplo.replaceChildren();
  }
  pintarBotonCasosInstrucciones(e);
  for (const radio of app.querySelectorAll('input[name="modo"]')) radio.checked = radio.value === e.modo;
  for (const radio of app.querySelectorAll('input[name="modo-caja"]')) radio.checked = radio.value === e.modoCaja;
}

// Detalles de una aclaración como <li> sin atributos; sin detalles, la lista queda vacía y oculta.
function pintarAclaracion(contenedor, elTexto, lista, ficha) {
  const valida = ficha !== null && typeof ficha === 'object';
  elTexto.textContent = valida ? ficha.aclaracion : t().afirmaciones.aclaracion_no_disponible;
  const detalles = valida ? ficha.detalles : [];
  lista.replaceChildren(
    ...detalles.map((d) => {
      const li = document.createElement('li');
      li.textContent = d;
      return li;
    })
  );
  lista.hidden = detalles.length === 0;
  contenedor.hidden = false;
}

function vaciarAclaracion(contenedor, elTexto, lista) {
  elTexto.textContent = '';
  lista.replaceChildren();
  lista.hidden = true;
  contenedor.hidden = true;
}

// Confesión de Imágenes y letra de la afirmación de ¿Dato o Bulo? en la revelación [22.8]. Nada de esto toca datos: solo maquetación.
const CONFESION_PLEGADA = window.matchMedia('(max-width: 767px) and (orientation: portrait)');
let claveConfesionPuesta = null;
CONFESION_PLEGADA.addEventListener('change', () => {
  if (claveConfesionPuesta !== null) $('veredicto-confesion').open = !CONFESION_PLEGADA.matches;
});

const LETRA_MIN = 12;
const LETRA_MAX = 22;
let rafLetra = 0;

function quitarLetraAfirmacion() {
  $('teletipo').style.removeProperty('--tam-afirmacion');
}

// Parte de 22 px y baja de a 1 px hasta que el papel se lea entero y, en columna, la ficha de abajo no quede apretada.
// Se mide con offsetHeight (no con scrollHeight): la animación de entrada del papel lo desplaza con transform y ensancha scrollHeight.
// Si ni a 12 px cabe, se queda en 12 y el teletipo hace scroll interno.
const UNA_COLUMNA = window.matchMedia('(orientation: portrait) and (max-width: 899px)');

function ajustarLetraAfirmacion() {
  const teletipo = $('teletipo');
  quitarLetraAfirmacion();
  if (estado.pantalla !== 'caso' || estado.reto !== 'afirmaciones' || estado.fase !== 'veredicto') return;
  if (!teletipo.clientHeight) return;
  const papel = $('afirmacion');
  const tarjeta = $('caso-tarjeta');
  const px = elegirTamanoLetra(LETRA_MAX, LETRA_MIN, (tam) => {
    teletipo.style.setProperty('--tam-afirmacion', `${tam}px`);
    const estilo = getComputedStyle(teletipo);
    const papelCabe = papel.offsetTop - teletipo.offsetTop + papel.offsetHeight + parseFloat(estilo.paddingBottom) <= teletipo.clientHeight + 1;
    return papelCabe && (!UNA_COLUMNA.matches || tarjeta.scrollHeight <= tarjeta.clientHeight + 1);
  });
  teletipo.style.setProperty('--tam-afirmacion', `${px}px`);
}

function programarAjusteLetra() {
  cancelAnimationFrame(rafLetra);
  quitarLetraAfirmacion();
  rafLetra = requestAnimationFrame(() => {
    rafLetra = requestAnimationFrame(ajustarLetraAfirmacion);
  });
}
window.addEventListener('resize', programarAjusteLetra);
window.addEventListener('orientationchange', programarAjusteLetra);
document.fonts?.ready.then(programarAjusteLetra);

function renderCaso(e) {
  const afirmaciones = e.reto === 'afirmaciones';
  const seccion = $('pantalla-caso');
  const sellada = !afirmaciones && e.fase === 'pregunta' && e.tapada;
  seccion.dataset.fase = e.fase ?? 'pregunta';
  seccion.dataset.tapada = sellada ? 'si' : 'no';

  // Imagen y sobre solo en Images; la tarjeta solo en Fact or Fake.
  $('prueba-marco').hidden = afirmaciones;
  const img = $('prueba-marco').querySelector('.prueba-img');
  if (img) img.hidden = sellada; // sellado [D-90]: tras el sobre; en el veredicto vuelve a verse
  $('prueba-sobre').hidden = !sellada;
  $('afirmacion').hidden = !afirmaciones;
  if (afirmaciones) {
    const valor = typeof e.texto === 'string' ? e.texto : t().afirmaciones.no_disponible;
    const el = $('afirmacion-texto');
    if (el.textContent !== valor) el.textContent = valor;
  } else {
    $('afirmacion-texto').textContent = '';
  }

  // Aviso de ausencia: visible en todas las preguntas de Fact or Fake [D-443]; solo se anuncia tras PINTADA de la prueba 1.
  $('caso-aviso').hidden = !(afirmaciones && e.fase === 'pregunta');

  // Votos: texto y tecla según el reto [D-122].
  const grupo = afirmaciones ? t().afirmaciones : t().partida;
  for (const voto of ['autentica', 'generada']) {
    const tecla = teclaDeVoto(e.reto, voto, e.idioma);
    $(`voto-${voto}-texto`).textContent = grupo[`boton_${voto}`];
    $(`voto-${voto}-tecla`).textContent = tecla ?? '';
    const boton = app.querySelector(`#caso-botones [data-voto="${voto}"]`);
    if (tecla) boton.setAttribute('aria-keyshortcuts', tecla);
    else boton.removeAttribute('aria-keyshortcuts');
  }

  const casillas = $('caso-progreso').children;
  const g22 = t().juego;
  for (let i = 0; i < casillas.length; i++) {
    casillas[i].dataset.estado = estadoDeCodigo(e.resultados[i]) ?? (i === e.indice ? 'actual' : 'pendiente');
    // Etiqueta larga y corta de la casilla [22.4.4]: nada que diga la verdad.
    const larga = rellenar(g22[`casilla_${e.reto}`], { i: i + 1 });
    const corta = rellenar(g22[`casilla_corta_${e.reto}`], { i: i + 1 });
    if (casillas[i].querySelector('.casilla-etiqueta')?.textContent !== larga || casillas[i].querySelector('.casilla-etiqueta-corta')?.textContent !== corta) {
      casillas[i].replaceChildren(crearSpan('casilla-etiqueta', larga, false), crearSpan('casilla-etiqueta-corta', corta, false));
    }
  }
  pintarMarcadoresCaso(e);
  $('caso-modo').textContent = afirmaciones
    ? ''
    : rellenar(t().partida.modo_etiqueta, { modo: nombreModo(e.modo) });
  $('caso-tema').textContent = temaActual(e)
    ? rellenar(e.archivo ? t().partida.caso_archivo : t().partida.caso_del_dia, { tema: temaActual(e) })
    : '';
  $('caso-etiqueta').textContent = rellenar(grupo.etiqueta_prueba, { i: e.indice + 1 });
  $('caso-marcador').textContent = rellenar(t().partida.marcador, {
    aciertos: contarAciertos(e.resultados)
  });
  const veredicto = $('veredicto');
  const textoBoton = app.querySelector('[data-accion="siguiente"] .boton-texto');
  textoBoton.textContent =
    e.indice === 4
      ? t().partida.boton_ver_resultado
      : afirmaciones
        ? t().afirmaciones.boton_siguiente
        : t().partida.boton_siguiente;
  const confesion = $('veredicto-confesion-texto');
  $('veredicto-confesion').hidden = afirmaciones;
  // Confesión plegable: cerrada en móvil vertical estrecho, abierta en el resto. Solo al entrar en la prueba (el jugador puede abrirla o cerrarla).
  const claveConfesion = e.fase === 'veredicto' && !afirmaciones ? `${e.indice}` : null;
  if (claveConfesion !== claveConfesionPuesta) {
    claveConfesionPuesta = claveConfesion;
    if (claveConfesion !== null) $('veredicto-confesion').open = !CONFESION_PLEGADA.matches;
  }
  const aclaracion = $('veredicto-aclaracion');
  const aclaracionTexto = $('veredicto-aclaracion-texto');
  const detalles = $('veredicto-detalles');

  if (e.fase === 'veredicto') {
    veredicto.hidden = false;
    veredicto.dataset.estado = estadoDeCodigo(e.resultados[e.indice]);
    veredicto.dataset.verdad = e.revelada === 1 ? 'generada' : 'autentica';
    $('veredicto-sello').textContent = selloDe(e.reto, e.revelada);
    $('veredicto-texto').textContent = textoVeredicto;
    const acierto = estadoDeCodigo(e.resultados[e.indice]) === 'acierto';
    const dijo = acierto ? e.revelada : 1 - e.revelada;
    const claveBanda = e.motivo === 'oculta' ? 'banda_oculta' : acierto ? 'banda_acierto' : 'banda_fallo';
    $('veredicto-banda-texto').textContent = rellenar(t().revelacion[claveBanda], {
      voto: grupo[dijo === 1 ? 'voto_generada' : 'voto_autentica']
    });
    if (afirmaciones) {
      $('veredicto-resumen').textContent = '';
      $('prueba-etiqueta').textContent = '';
      $('prueba-sello').textContent = '';
    } else {
      $('veredicto-resumen').textContent =
        t().revelacion[`resumen_${e.revelada === 1 ? 'generada' : 'autentica'}`];
      $('prueba-etiqueta').textContent = rellenar(t().revelacion.etiqueta_prueba, { i: e.indice + 1 });
      $('prueba-sello').textContent = $('veredicto-sello').textContent;
    }
    // El sello del teletipo solo existe en el veredicto de Fact or Fake [22.8].
    $('afirmacion-sello').textContent = afirmaciones ? $('veredicto-sello').textContent : '';
    // La ficha, la aclaración y los detalles solo existen en el DOM a partir de aquí (ya respondida).
    if (afirmaciones) {
      pintarAclaracion(aclaracion, aclaracionTexto, detalles, e.ficha);
      confesion.textContent = '';
    } else {
      vaciarAclaracion(aclaracion, aclaracionTexto, detalles);
      confesion.textContent = typeof e.ficha === 'string' ? e.ficha : t().confesion.no_disponible;
    }
    if (afirmaciones) programarAjusteLetra();
  } else {
    vaciarVeredicto();
    quitarLetraAfirmacion();
  }
}

// Panel del caso, LED, pie de la mesa de luz y cabecera del teletipo [22.7.1, 22.8]. Solo posiciones, tema y modo.
function pintarMarcadoresCaso(e) {
  const g = t().juego;
  const afirmaciones = e.reto === 'afirmaciones';
  $('caso-numero').textContent = rellenar(e.archivo ? g.caso_anterior : g.caso_hoy, { n: e.n });
  $('caso-tema-nombre').textContent = temaActual(e);
  $('caso-led-indice').textContent = `${e.indice + 1}/5`;
  $('prueba-pie').textContent = afirmaciones ? '' : rellenar(g.mesa_luz, { i: e.indice + 1 });
  $('afirmacion-cabecera').textContent = afirmaciones ? rellenar(g.teletipo, { i: e.indice + 1 }) : '';
  $('caso-led-modo').textContent = afirmaciones ? '' : rellenar(g.led_tiempo, { modo: nombreModo(e.modo) });
  if (afirmaciones) {
    $('caso-led-tiempo').textContent = '';
    return;
  }
  // Valor inicial del LED al llegar a una prueba nueva o al sellarse; después manda el tick del temporizador.
  const nueva = ultima.pantalla !== 'caso' || ultima.fase !== e.fase || ultima.indice !== e.indice;
  if (e.fase === 'pregunta' && e.tapada) $('caso-led-tiempo').textContent = '0.0';
  else if (nueva && e.fase === 'pregunta') $('caso-led-tiempo').textContent = textoLed(MODOS[e.modo] ?? null);
}

// ---- Barra superior y menú de las pantallas de juego [22.3] ----
const IDS_BARRA = ['barra-menu', 'barra-logo', 'barra-archivo', 'barra-ayuda'];

function renderBarra(e) {
  const barra = $('barra-juego');
  if (!barra) return;
  const bloqueada = PANTALLAS_BLOQUEO.includes(e.pantalla);
  const parcial = PANTALLAS_PARCIAL.includes(e.pantalla);
  const sinIdioma = bloqueada || parcial || e.pantalla === 'resultado' || e.pantalla === 'ya-jugado';
  barra.dataset.bloqueada = bloqueada ? 'si' : parcial ? 'parcial' : 'no';
  const marcar = (boton, desactivado) => {
    if (desactivado) {
      boton.setAttribute('aria-disabled', 'true');
      boton.setAttribute('aria-describedby', 'barra-bloqueado');
    } else {
      boton.removeAttribute('aria-disabled');
      boton.removeAttribute('aria-describedby');
    }
  };
  for (const id of IDS_BARRA) marcar($(id), bloqueada || (parcial && id !== 'barra-menu' && id !== 'barra-logo'));
  for (const boton of barra.querySelectorAll('[data-accion="idioma"]')) marcar(boton, sinIdioma);
  const aviso = $('barra-bloqueado');
  aviso.textContent = sinIdioma ? t().juego.bloqueado : '';
  aviso.hidden = !sinIdioma;
  $('barra-logo').setAttribute('aria-label', rellenar(t().juego.logo_aria, { reto: nombreReto(e.reto) }));
}

function menuAbierto() {
  return $('menu-juego').open;
}

// Juegos del menú: el activo con aria-current; sin caso hoy o antes de su n.º 1, desactivado [22.3.3].
function pintarMenu() {
  for (const item of $('menu-juego').querySelectorAll('[data-accion="menu-reto"]')) {
    const reto = item.dataset.retoDestino;
    const info = reto === 'caja' ? infoDeCaja(estado) : reto === 'mensaje' ? infoDeMensaje(estado) : infoDeReto(estado, reto);
    if (reto === estado.reto) item.setAttribute('aria-current', 'true');
    else item.removeAttribute('aria-current');
    if (botonTarjeta(info, t().portada).desactivado) item.setAttribute('aria-disabled', 'true');
    else item.removeAttribute('aria-disabled');
  }
  // ARCHIVO del menú no actúa en las partidas de la caja y el mensaje [23.3.2].
  const archivo = $('menu-juego-archivo');
  if (archivo) {
    if (PANTALLAS_PARCIAL.includes(estado.pantalla)) archivo.setAttribute('aria-disabled', 'true');
    else archivo.removeAttribute('aria-disabled');
  }
}

let focoAlCerrarMenu = true;

function abrirMenu() {
  if (!PANTALLAS_MENU.includes(estado.pantalla) || !RETOS_REDISENO.includes(estado.reto)) return;
  if (menuAbierto() || fichaAbierta() || casosAbiertos()) return;
  pintarMenu();
  $('menu-juego').showModal();
  $('barra-menu').setAttribute('aria-expanded', 'true');
  ponerFoco($('menu-juego-cerrar'));
}

// conFoco: devolver el foco a #barra-menu; false cuando cambia el contexto.
function cerrarMenu(conFoco = true) {
  focoAlCerrarMenu = conFoco;
  if (menuAbierto()) $('menu-juego').close();
}

$('menu-juego').addEventListener('close', () => {
  $('barra-menu').setAttribute('aria-expanded', 'false');
  const conFoco = focoAlCerrarMenu;
  focoAlCerrarMenu = true;
  if (conFoco && PANTALLAS_MENU.includes(estado.pantalla)) {
    ponerFoco($('barra-menu'));
    // WebKit aún trata el fondo como inerte durante el evento close: se repite en el siguiente fotograma.
    requestAnimationFrame(() => {
      if (!menuAbierto() && document.activeElement === document.body) ponerFoco($('barra-menu'));
    });
  }
});

// Clic fuera de la caja del menú (en el fondo del diálogo) lo cierra.
$('menu-juego').addEventListener('click', (ev) => {
  if (!ev.target.closest('.menu-caja')) cerrarMenu(true);
});

// Otro juego desde el menú: portada y, ya pintada, ABRIR_RETO (lo mismo que tocar su tarjeta) [22.3.3].
function menuReto(item) {
  if (item.getAttribute('aria-disabled') === 'true' || item.getAttribute('aria-current') === 'true') return;
  const reto = item.dataset.retoDestino;
  if (!RETOS.includes(reto)) return;
  cerrarMenu(false);
  const desde = estado.pantalla;
  despachar({ tipo: 'VOLVER_PORTADA' });
  if (estado.pantalla === 'iniciando') {
    // Desde un caso anterior pasa por la carga: el reto pedido se abre con el CARGADO siguiente [16.3.3].
    abrir = reto;
    return;
  }
  if (['resultado', 'instrucciones'].includes(desde) && hoy() !== fechaCarga) {
    despachar({ tipo: 'MEDIANOCHE' });
    return;
  }
  if (estado.pantalla === 'portada') despachar({ tipo: 'ABRIR_RETO', reto });
}

let relojResalto = null;

// CÓMO JUGAR de la barra: en las instrucciones, foco al briefing y resalte de los pasos 1 s; en resultado y ya jugado, VER_INSTRUCCIONES.
function verInstrucciones() {
  if (!RETOS_REDISENO.includes(estado.reto)) return;
  if (estado.pantalla === 'instrucciones') {
    ponerFoco($('instrucciones-titulo'));
    const pasos = $('instrucciones-pasos');
    pasos.dataset.resalto = 'si';
    clearTimeout(relojResalto);
    relojResalto = setTimeout(() => pasos.removeAttribute('data-resalto'), 1000);
  } else if (estado.pantalla === 'resultado' || estado.pantalla === 'ya-jugado') {
    despachar({ tipo: 'VER_INSTRUCCIONES' });
  }
}

// Deja el veredicto sin respuesta, sin ficha, sin aclaración y sin detalles.
function vaciarVeredicto() {
  $('veredicto').hidden = true;
  $('veredicto').removeAttribute('data-estado');
  $('veredicto').removeAttribute('data-verdad');
  $('veredicto-sello').textContent = '';
  $('veredicto-texto').textContent = '';
  $('veredicto-confesion-texto').textContent = '';
  $('veredicto-banda-texto').textContent = '';
  $('veredicto-resumen').textContent = '';
  $('prueba-etiqueta').textContent = '';
  $('prueba-sello').textContent = '';
  $('afirmacion-sello').textContent = '';
  vaciarAclaracion($('veredicto-aclaracion'), $('veredicto-aclaracion-texto'), $('veredicto-detalles'));
}

// Fuera de `caso` no queda ninguna afirmación, ficha ni aclaración en el DOM.
function limpiarCaso() {
  $('afirmacion-texto').textContent = '';
  vaciarVeredicto();
}

function crearSpan(clase, contenido, oculto = true) {
  const span = document.createElement('span');
  span.className = clase;
  if (contenido !== undefined) span.textContent = contenido;
  if (oculto) span.setAttribute('aria-hidden', 'true');
  return span;
}

// Cinco tarjetas del tablón: fotos (Images) o afirmaciones (Fact or Fake) que abren la ficha.
// Se crean solo al llegar a resultado [D-89, D-126]; la verdad se descifra aquí, ya contestadas las cinco.
function crearMiniaturas(e) {
  const lista = $('resultado-revision');
  lista.replaceChildren();
  const afirmaciones = e.reto === 'afirmaciones';
  const grupoReto = afirmaciones ? t().afirmaciones : t().partida;
  for (let i = 0; i < 5; i++) {
    const codigo = e.resultados[i];
    const estadoPrueba = estadoDeCodigo(codigo);
    let verdad = null;
    try {
      verdad = desofuscar(e.clave, e.n, i);
    } catch {
      verdad = null;
    }
    const dijo = votoDicho(verdad, codigo);
    const li = document.createElement('li');
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'miniatura';
    boton.dataset.accion = 'ver-ficha';
    boton.dataset.prueba = String(i + 1);
    boton.dataset.estado = estadoPrueba;
    if (verdad !== null) boton.dataset.verdad = verdad === 1 ? 'generada' : 'autentica';
    boton.setAttribute('aria-haspopup', 'dialog');
    const lector = document.createElement('span');
    lector.className = 'solo-lectores';
    const grupoEstado = afirmaciones ? t().afirmaciones.estado_prueba : t().final.estado_prueba;
    lector.textContent = rellenar(grupoEstado, { i: i + 1, estado: t().final.estados[estadoPrueba] });
    const sello = verdad === null ? '' : selloDe(e.reto, verdad);
    const pie = crearSpan('mini-pie');
    if (dijo !== null) {
      const voto = grupoReto[dijo === 1 ? 'voto_generada' : 'voto_autentica'];
      pie.append(crearSpan('mini-voto', rellenar(t().resultado.dijiste, { voto }), false));
    }
    if (afirmaciones) {
      const cabecera = crearSpan('mini-cabecera');
      cabecera.append(crearSpan('mini-numero', `#${i + 1}`, false), crearSpan('mini-sello', sello, false));
      const afirmacion = desofuscarAfirmacion(e.textos?.[e.idioma]?.[i], e.clave, e.n, i, e.idioma);
      const cuerpo = crearSpan('mini-texto', afirmacion ?? t().afirmaciones.no_disponible);
      boton.append(lector, cabecera, cuerpo, pie);
    } else {
      const foto = crearSpan('mini-foto');
      const img = document.createElement('img');
      img.className = 'mini-img';
      img.src = deRaiz(rutaPrueba(e.pruebas[i]));
      img.alt = '';
      img.width = 1080;
      img.height = 1350;
      foto.append(img, crearSpan('mini-sello', sello, false));
      pie.prepend(crearSpan('mini-numero', `#${i + 1}`, false));
      boton.append(lector, foto, pie);
    }
    // Todo menos el nombre accesible queda fuera del árbol de accesibilidad.
    for (const hijo of boton.querySelectorAll('.mini-foto, .mini-cabecera, .mini-texto, .mini-pie')) {
      hijo.setAttribute('aria-hidden', 'true');
    }
    li.append(boton);
    lista.append(li);
  }
}

// Resultado de la caja [15.7.4]: código revelado, intentos, registro, racha y estadísticas (sin tema).
function renderResultadoCaja(e) {
  const caja = e.caja;
  const usados = caja.intentos.length;
  const g = t().caja;
  $('resultado-reto').textContent = etiquetaResultado([
    nombreReto('caja'),
    rellenar(e.archivo ? g.caso_archivo : g.caso, { n: e.n }),
    nombreModoCaja(caja.modo)
  ]);
  $('resultado-aciertos').textContent = `${usados}/${caja.max}`;
  $('resultado-mensaje').textContent = g.frases[fraseCaja({ final: caja.final, usados, max: caja.max, cierre: caja.cierre ?? null })];
  $('resultado-sello').textContent = caja.final === 'abierta' ? g.sello_abierta : g.sello_bloqueada;
  $('resultado-revision').replaceChildren();
  $('resultado-caja').hidden = false;
  $('resultado-codigo').textContent = caja.codigo ? rellenar(g.codigo_revelado, { codigo: caja.codigo }) : '';
  $('resultado-codigo').hidden = !caja.codigo;
  pintarRegistroCaja($('resultado-registro'), caja, { soloHechas: true });
  $('resultado-racha').textContent = String(datosCaja.racha);
  $('resultado-mejor-racha').textContent = String(datosCaja.mejorRacha);
  $('resultado-racha').closest('.cifra').hidden = e.archivo;
  $('resultado-mejor-racha').closest('.cifra').hidden = e.archivo;
  // Estadísticas solo con la caja de hoy [DP-138].
  const { jugadas, abiertas, porcentaje } = estadisticasCaja(datosCaja.partidas);
  $('resultado-abiertas').hidden = e.archivo;
  $('resultado-abiertas-valor').textContent = `${abiertas}/${jugadas} · ${porcentaje} %`;
  $('resultado-archivo').hidden = !e.archivo;
  $('resultado-proximo').hidden = e.archivo;
  $('resultado-nuevo-caso').hidden = true;
  pintarBotonCasosAnterior('resultado-casos-boton');
}

function vaciarResultadoCaja() {
  $('resultado-caja').hidden = true;
  $('resultado-codigo').textContent = '';
  $('resultado-registro').replaceChildren();
  $('resultado-abiertas').hidden = true;
  $('resultado-abiertas-valor').textContent = '';
}

function renderResultado(e) {
  if (e.reto === 'mensaje') {
    if (e.mensaje) renderResultadoMensaje(e);
    return;
  }
  if (e.reto === 'caja') {
    if (e.caja) renderResultadoCaja(e);
    return;
  }
  vaciarResultadoCaja();
  $('resultado-sello').textContent = t().resultado.sello_cerrado;
  const aciertos = contarAciertos(e.resultados);
  const retoDatos = datos.retos[e.reto];
  const afirmaciones = e.reto === 'afirmaciones';
  $('resultado-reto').textContent = etiquetaResultado([
    nombreReto(e.reto),
    rellenar(e.archivo ? t().casos.etiqueta_archivo : t().portada.etiqueta_caso, { n: e.n }),
    temaActual(e),
    afirmaciones ? '' : nombreModo(e.modo)
  ]);
  $('resultado-aciertos').textContent = rellenar(t().final.aciertos, { aciertos });
  $('resultado-mensaje').textContent = mensajeFinal(aciertos, mensajesDelReto(e.reto, t().final));
  $('resultado-racha').textContent = String(retoDatos.racha);
  $('resultado-mejor-racha').textContent = String(retoDatos.mejorRacha);
  // Modo archivo: sin racha, sin cuenta atrás y sin aviso de nuevo caso [12.5.4].
  $('resultado-racha').closest('.cifra').hidden = e.archivo;
  $('resultado-mejor-racha').closest('.cifra').hidden = e.archivo;
  $('resultado-archivo').hidden = !e.archivo;
  $('resultado-proximo').hidden = e.archivo;
  $('resultado-nuevo-caso').hidden = true;
  pintarBotonCasosAnterior('resultado-casos-boton');
  crearMiniaturas(e);
}

// Ya jugado de la caja [15.7.4]: filas de 🟢🟡⚪ y el código revelado.
function renderYaJugadoCaja() {
  const fecha = estado.retos.caja.caso?.fecha ?? fechaCarga;
  const partida = partidaCajaGuardada(estado.archivo, fecha);
  if (!partida) return;
  const archivo = estado.archivo;
  const enCurso = partida.estado !== 'terminada';
  const g = t().caja;
  $('ya-jugado-reto').textContent = etiquetaResultado([nombreReto('caja'), rellenar(archivo ? g.caso_archivo : g.caso, { n: partida.n })]);
  pintarBotonCasosAnterior('ya-jugado-casos-boton', enCurso);
  $('ya-jugado-texto').textContent = enCurso ? t().avisos.otra_pestana : archivo ? t().ya_jugado.texto_archivo : t().ya_jugado.texto;
  for (const id of ['ya-jugado-aciertos', 'ya-jugado-modo', 'ya-jugado-cuadros', 'ya-jugado-racha']) {
    $(id).hidden = enCurso || (archivo && id === 'ya-jugado-racha');
  }
  $('ya-jugado-codigo').hidden = enCurso || !partida.codigo;
  $('ya-jugado-codigo').textContent = !enCurso && partida.codigo ? rellenar(g.codigo_revelado, { codigo: partida.codigo }) : '';
  $('ya-jugado-archivo').hidden = !archivo || enCurso;
  $('ya-jugado-cuenta-atras').hidden = archivo;
  for (const b of $('pantalla-ya-jugado').querySelectorAll('[data-accion="compartir"]')) b.hidden = enCurso;
  if (enCurso) return;
  const usados = partida.intentos.length;
  const max = CAJA_MODOS[partida.modo].intentos;
  const plantilla = partida.final === 'abierta' ? t().portada.estado_caja_abierta : t().portada.estado_caja_bloqueada;
  $('ya-jugado-aciertos').textContent = rellenar(plantilla, { usados, max });
  $('ya-jugado-modo').textContent = rellenar(t().ya_jugado.modo, { modo: nombreModoCaja(partida.modo) });
  const cuadrosEl = $('ya-jugado-cuadros');
  cuadrosEl.textContent = partida.pistas.map(filaEmoji).join('\n');
  cuadrosEl.setAttribute(
    'aria-label',
    partida.final === 'abierta' ? rellenar(g.cuadros_etiqueta, { usados, max }) : rellenar(usados === 1 ? g.cuadros_etiqueta_bloqueada_uno : g.cuadros_etiqueta_bloqueada, { usados, max })
  );
  if (!archivo) {
    $('ya-jugado-racha').textContent = rellenar(t().final.racha, { racha: calcularRacha(datosCaja.partidas, fecha) });
  }
}

function renderYaJugado() {
  const reto = estado.reto;
  if (reto === 'mensaje') {
    renderYaJugadoMensaje();
    return;
  }
  if (reto === 'caja') {
    renderYaJugadoCaja();
    return;
  }
  $('ya-jugado-codigo').hidden = true;
  $('ya-jugado-codigo').textContent = '';
  const fecha = estado.retos[reto].caso?.fecha ?? fechaCarga;
  const partida = partidaVista(reto, fecha);
  if (!partida) return;
  const archivo = estado.archivo;
  const enCurso = partida.estado !== 'terminada';
  $('ya-jugado-reto').textContent = archivo
    ? etiquetaResultado([nombreReto(reto), rellenar(t().casos.etiqueta_archivo, { n: partida.n })])
    : rellenar(t().final.reto, { reto: nombreReto(reto), n: partida.n });
  $('ya-jugado-texto').textContent = enCurso ? t().avisos.otra_pestana : archivo ? t().ya_jugado.texto_archivo : t().ya_jugado.texto;
  for (const id of ['ya-jugado-aciertos', 'ya-jugado-modo', 'ya-jugado-cuadros', 'ya-jugado-racha']) {
    $(id).hidden = enCurso || (archivo && id === 'ya-jugado-racha');
  }
  $('ya-jugado-archivo').hidden = !archivo || enCurso;
  $('ya-jugado-cuenta-atras').hidden = archivo;
  for (const b of $('pantalla-ya-jugado').querySelectorAll('[data-accion="compartir"]')) b.hidden = enCurso;
  pintarBotonCasosAnterior('ya-jugado-casos-boton', enCurso);
  if (enCurso) return;
  const aciertos = contarAciertos(partida.resultados);
  $('ya-jugado-aciertos').textContent = rellenar(t().final.aciertos, { aciertos });
  // El modo solo existe en Images.
  const modo = $('ya-jugado-modo');
  modo.hidden = reto === 'afirmaciones';
  modo.textContent = reto === 'afirmaciones' ? '' : rellenar(t().ya_jugado.modo, { modo: nombreModo(partida.modo) });
  renderCuadros($('ya-jugado-cuadros'), partida.resultados, aciertos);
  if (!archivo) {
    $('ya-jugado-racha').textContent = rellenar(t().final.racha, {
      racha: calcularRacha(datos.retos[reto].partidas, fecha)
    });
  }
}

function render(e, visible = e.pantalla !== 'iniciando' ? e.pantalla : null) {
  actualizarRobots(e);
  // La portada desliza el documento; las demás pantallas no: se vuelve arriba al cambiar de pantalla [20.1].
  if (e.pantalla !== ultima.pantalla) window.scrollTo(0, 0);
  // En iniciando se deja a la vista la portada estática del HTML generado [20.3.8]; si se llega desde otra pantalla
  // (volver a la portada, medianoche) se muestra la portada para no dejar el resultado anterior a la vista.
  if (visible !== null) mostrarPantalla(visible);
  app.dataset.pantalla = e.pantalla;
  app.dataset.reto = e.reto;
  app.dataset.modo = e.reto === 'caja' ? e.modoCaja : e.reto === 'mensaje' ? '' : e.modo;
  app.dataset.archivo = e.archivo ? 'si' : 'no';
  actualizarSelectorIdioma(e.idioma);
  renderBarra(e);

  if (e.pantalla !== 'caso') limpiarCaso();
  if (e.pantalla !== 'caja') limpiarCaja();
  if (e.pantalla !== 'mensaje' && mensajeEnDom) limpiarMensaje();
  if (e.pantalla !== 'resultado') {
    $('resultado-revision').replaceChildren();
    vaciarResultadoCaja();
  }
  if (e.pantalla !== 'ya-jugado') {
    $('ya-jugado-codigo').textContent = '';
    $('ya-jugado-codigo').hidden = true;
  }
  if (e.pantalla === 'caja' && e.caja) renderPantallaCaja(e);
  if (e.pantalla === 'portada') renderPortada(e);
  if (e.pantalla === 'instrucciones') renderInstrucciones(e);
  if (e.pantalla === 'caso') renderCaso(e);
  if (e.pantalla === 'mensaje' && e.mensaje) renderMensaje(e);
  if (e.pantalla === 'resultado') renderResultado(e);
  if (e.pantalla === 'ya-jugado') renderYaJugado();
  pintarPosicion(e.pantalla);
  if (e.pantalla === 'sin-casos') {
    $('sin-casos-texto').textContent =
      calendario?.lanzamiento === null ? t().sin_casos.sin_lanzamiento : t().sin_casos.texto;
  }
  if (e.pantalla === 'error') $('error-texto').textContent = t().errores[e.error];

  // Foco
  const cambioPantalla = e.pantalla !== ultima.pantalla;
  const faseUltima = e.pantalla === 'mensaje' && e.mensaje ? e.mensaje.fase : e.fase;
  const indiceUltimo = e.pantalla === 'mensaje' && e.mensaje ? e.mensaje.indice : e.indice;
  if (e.pantalla === 'mensaje' && e.mensaje) {
    if (e.mensaje.fase === 'revelacion') {
      if (cambioPantalla || ultima.fase !== 'revelacion' || ultima.indice !== indiceUltimo) {
        ponerFoco($('pantalla-mensaje').querySelector('[data-accion="siguiente"]'));
      }
    } else if (cambioPantalla || ultima.fase !== 'responder' || ultima.indice !== indiceUltimo) {
      ponerFoco($('mensaje-etiqueta'));
    }
  } else if (e.pantalla === 'caso') {
    if (e.fase === 'veredicto' && ultima.fase !== 'veredicto') {
      ponerFoco(app.querySelector('[data-accion="siguiente"]'));
    } else if (e.fase === 'pregunta' && (cambioPantalla || ultima.fase !== 'pregunta' || ultima.indice !== e.indice)) {
      ponerFoco($('caso-etiqueta'));
    }
  } else if (cambioPantalla) {
    focoDeSeccion(e.pantalla);
  }
  ultima = { pantalla: e.pantalla, fase: faseUltima, indice: indiceUltimo };
}

// ---- Ficha (diálogo modal) [D-88, D-89, D-126] ----
function fichaAbierta() {
  return $('ficha').open;
}

// i: índice 0..4. Images: en caso/veredicto (prueba actual) o en resultado.
// Fact or Fake: solo desde resultado (en el veredicto todo cabe).
function abrirFicha(i, conImagen, opener) {
  const enVeredicto = estado.pantalla === 'caso' && estado.fase === 'veredicto';
  const enResultado = estado.pantalla === 'resultado';
  const afirmaciones = estado.reto === 'afirmaciones';
  if (!enVeredicto && !enResultado) return;
  if (afirmaciones && !enResultado) return;
  if (fichaAbierta()) return;
  if (enVeredicto) i = estado.indice;
  if (!Number.isInteger(i) || i < 0 || i > 4) return;

  // Se descifra ahora y no se guarda en ningún sitio.
  const verdad = enVeredicto ? estado.revelada : desofuscar(estado.clave, estado.n, i);
  const sello = selloDe(estado.reto, verdad);
  const estadoPrueba = t().final.estados[estadoDeCodigo(estado.resultados[i])];

  if (afirmaciones) {
    const idioma = estado.idioma;
    const afirmacion = desofuscarAfirmacion(estado.textos?.[idioma]?.[i], estado.clave, estado.n, i, idioma);
    const ficha = desofuscarAclaracion(estado.fichas?.[idioma]?.[i], estado.clave, estado.n, i, idioma);
    $('ficha-titulo').textContent = rellenar(t().afirmaciones.estado_prueba, { i: i + 1, estado: estadoPrueba });
    $('ficha-img').hidden = true;
    $('ficha-afirmacion').textContent = afirmacion ?? t().afirmaciones.no_disponible;
    $('ficha-afirmacion').hidden = false;
    $('ficha-era').textContent = rellenar(t().final.era, { sello });
    $('ficha-confesion-titulo').hidden = true;
    $('ficha-texto').hidden = true;
    pintarAclaracion($('ficha-aclaracion'), $('ficha-aclaracion-texto'), $('ficha-detalles'), ficha);
  } else {
    let textoFicha;
    if (enVeredicto) {
      textoFicha = estado.ficha;
    } else {
      textoFicha = desofuscarFicha(estado.fichas?.[estado.idioma]?.[i], estado.clave, estado.n, i, estado.idioma);
    }
    $('ficha-titulo').textContent = rellenar(t().final.estado_prueba, { i: i + 1, estado: estadoPrueba });
    $('ficha-era').textContent = rellenar(t().final.era, { sello });
    $('ficha-texto').textContent = typeof textoFicha === 'string' ? textoFicha : t().confesion.no_disponible;
    const img = $('ficha-img');
    if (conImagen) {
      img.alt = rellenar(t().final.alt_prueba, { n: i + 1 });
      img.src = deRaiz(rutaPrueba(estado.pruebas[i]));
      img.hidden = false;
    } else {
      img.hidden = true;
    }
  }
  botonDeFicha = opener ?? null;
  $('ficha').showModal();
  ponerFoco($('ficha-cerrar'));
}

// conFoco: devolver el foco al botón que lo abrió.
function cerrarFicha(conFoco = true) {
  if (!conFoco) botonDeFicha = null;
  if (fichaAbierta()) $('ficha').close();
}

$('ficha').addEventListener('close', () => {
  vaciarFichaMensaje();
  $('ficha-titulo').textContent = '';
  $('ficha-era').textContent = '';
  $('ficha-texto').textContent = '';
  $('ficha-texto').hidden = false;
  $('ficha-confesion-titulo').hidden = false;
  $('ficha-afirmacion').textContent = '';
  $('ficha-afirmacion').hidden = true;
  vaciarAclaracion($('ficha-aclaracion'), $('ficha-aclaracion-texto'), $('ficha-detalles'));
  const img = $('ficha-img');
  img.removeAttribute('src');
  img.alt = '';
  img.hidden = true;
  const boton = botonDeFicha;
  botonDeFicha = null;
  if (boton && boton.isConnected && !boton.closest('[hidden]')) ponerFoco(boton);
});

// ---- Bloqueo de copia en la afirmación (freno casual) [D-102] ----
for (const tipo of ['copy', 'cut', 'contextmenu', 'dragstart', 'selectstart']) {
  $('afirmacion').addEventListener(tipo, (ev) => ev.preventDefault());
}

// Bloqueo de copia también en el tablón de resultado (las 5 afirmaciones conviven ahí, ya contestadas).
for (const tipo of ['copy', 'cut', 'contextmenu', 'dragstart', 'selectstart']) {
  $('resultado-revision').addEventListener(tipo, (ev) => ev.preventDefault());
}

// ---- Resultado y ya jugado: cuenta atrás hasta medianoche ----
const esConCuentaAtras = (pantalla) => pantalla === 'ya-jugado' || pantalla === 'resultado' || pantalla === 'portada';

// "Nuevos casos en HH:MM:SS" de la portada [20.3.5, D-401]. Sin JS queda el texto estático sin hora.
function pintarCuentaAtrasPortada() {
  const el = $('portada-cuenta-atras');
  if (!el) return;
  const tiempo = formatearCuentaAtras(msHastaMedianocheMadrid(new Date()));
  el.textContent = rellenar(t().portada.nuevos_casos, { tiempo });
}

function iniciarBucleMedianoche() {
  detenerBucleMedianoche();
  // Modo archivo: sin cuenta atrás [D-233]; el vigía se ocupa de la medianoche en ya-jugado.
  if (estado.archivo) return;
  const enResultado = estado.pantalla === 'resultado';
  const enPortada = estado.pantalla === 'portada';
  const tic = () => {
    const ahora = new Date();
    const tiempo = formatearCuentaAtras(msHastaMedianocheMadrid(ahora));
    if (enResultado) $('resultado-cuenta-atras').textContent = tiempo;
    else if (enPortada) pintarCuentaAtrasPortada();
    else $('ya-jugado-cuenta-atras').textContent = rellenar(t().ya_jugado.proximo, { tiempo });
    if (hoy() !== fechaCarga) {
      bucleMedianoche = null;
      if (enResultado) {
        // La tabla de transiciones no procesa MEDIANOCHE en resultado: solo se ofrece el nuevo caso.
        $('resultado-proximo').hidden = true;
        $('resultado-nuevo-caso').hidden = false;
      } else {
        despachar({ tipo: 'MEDIANOCHE' });
      }
      return;
    }
    bucleMedianoche = setTimeout(tic, 1000);
  };
  tic();
}

// Vigía de medianoche [11.4]: un único temporizador que revisa el día aunque no haya cuenta atrás.
let vigia = null;

function revisarDia() {
  if (fechaFija === null && fechaPrueba === null && fechaCarga !== null && hoy() !== fechaCarga) {
    const p = estado.pantalla;
    if (['portada', 'instrucciones', 'ya-jugado', 'sin-casos'].includes(p)) {
      despachar({ tipo: 'MEDIANOCHE' });
    } else if (p === 'resultado' && !estado.archivo) {
      $('resultado-proximo').hidden = true;
      $('resultado-nuevo-caso').hidden = false;
    }
    // cargando, cuenta-atras, caso y error: la partida termina con sus datos.
  }
  armarVigia();
}

function armarVigia() {
  clearTimeout(vigia);
  vigia = setTimeout(revisarDia, Math.min(msHastaMedianocheMadrid(new Date()) + 250, 60000));
}

function detenerBucleMedianoche() {
  if (bucleMedianoche !== null) {
    clearTimeout(bucleMedianoche);
    bucleMedianoche = null;
  }
}

// ---- Compartir ----
// La partida del reto mostrado; en resultado, la de la fecha en que empezó.
function partidaActual() {
  const reto = estado.reto;
  const fecha = estado.pantalla === 'resultado' ? estado.fecha : (estado.retos[reto].caso?.fecha ?? fechaCarga);
  if (reto === 'caja') {
    // La caja: la partida de sus almacenes (nunca identifaiit.v3); solo números al compartir.
    const pc = estado.archivo
      ? partidaCajaDeCaso(datosCaja, datosCajaArchivo, fecha)
      : (datosCaja?.partidas?.[fecha] ? { partida: datosCaja.partidas[fecha], origen: 'dia' } : null);
    if (!pc) return null;
    return { ...pc.partida, reto, fechaISO: fecha, origen: estado.archivo ? pc.origen : 'dia' };
  }
  if (reto === 'mensaje') {
    const pc = estado.archivo
      ? partidaMensajeDeCaso(datosMensaje, datosMensajeArchivo, fecha)
      : (datosMensaje?.partidas?.[fecha] ? { partida: datosMensaje.partidas[fecha], origen: 'dia' } : null);
    if (!pc) return null;
    return { ...pc.partida, reto, fechaISO: fecha, origen: estado.archivo ? pc.origen : 'dia' };
  }
  const partida = partidaVista(reto, fecha);
  if (!partida) return null;
  const origen = estado.archivo ? (partidaDeCaso(datos, datosArchivo, reto, fecha)?.origen ?? 'archivo') : 'dia';
  return { ...partida, reto, fechaISO: fecha, origen };
}

function ocultarCompartirManual() {
  const area = $('compartir-manual');
  if (!area.hidden) area.hidden = true;
}

// Racha y dirección que se comparten: sin racha y con ?caso=N si se jugó desde el archivo [12.8].
function datosCompartidos(partida) {
  const deArchivo = partida.origen === 'archivo';
  return {
    deArchivo,
    racha: deArchivo
      ? 0
      : calcularRacha(
          partida.reto === 'caja' ? datosCaja.partidas : partida.reto === 'mensaje' ? datosMensaje.partidas : datos.retos[partida.reto].partidas,
          partida.fechaISO
        ),
    // desde /es/ o /en/ da la dirección del idioma, sin ?lang= ni ?prueba= [DP-81]
    url: deArchivo ? urlDeCaso(urlDelJuego(), partida.n, partida.reto) : urlDelJuego()
  };
}

function clavePng(partida) {
  const huella =
    partida.reto === 'caja'
      ? JSON.stringify([partida.final, partida.cierre ?? null, partida.pistas])
      : partida.reto === 'mensaje'
        ? JSON.stringify([partida.puntos, partida.pista ?? null])
        : partida.resultados;
  return [partida.reto, partida.n, estado.idioma, huella].join('|');
}

// Lo que la tarjeta y el texto de la caja necesitan: pistas por intento, nunca cifras [15.8.1].
function cajaCompartida(partida) {
  return {
    final: partida.final,
    usados: partida.intentos.length,
    max: CAJA_MODOS[partida.modo].intentos,
    pistas: partida.pistas,
    cierre: partida.cierre ?? null
  };
}

// Prepara el PNG al entrar en resultado o ya-jugado, para que share vaya pegado al clic [14.3.2].
function prepararPng() {
  pngPreparado = null;
  const partida = partidaActual();
  if (!partida || partida.estado !== 'terminada') return;
  let datosPng;
  try {
    const { deArchivo, racha } = datosCompartidos(partida);
    const imagenes = partida.reto === 'imagenes';
    datosPng = partida.reto === 'mensaje'
      ? datosTarjeta({
          reto: 'mensaje',
          n: partida.n,
          fechaTexto: formatearFecha(partida.fechaISO, estado.idioma),
          puntos: partida.puntos,
          pista: partida.pista ?? null,
          racha,
          archivo: deArchivo,
          locale: LOCALES[estado.idioma],
          idioma: estado.idioma,
          textos: t().tarjeta
        })
      : partida.reto === 'caja'
      ? datosTarjeta({
          reto: 'caja',
          n: partida.n,
          fechaTexto: formatearFecha(partida.fechaISO, estado.idioma),
          nombreModo: nombreModoCaja(partida.modo),
          caja: cajaCompartida(partida),
          frases: t().caja.frases,
          racha,
          archivo: deArchivo,
          locale: LOCALES[estado.idioma],
          textos: t().tarjeta
        })
      : datosTarjeta({
      reto: partida.reto,
      n: partida.n,
      fechaTexto: formatearFecha(partida.fechaISO, estado.idioma),
      tema: estado.tema?.[estado.idioma] || null,
      nombreModo: imagenes ? nombreModo(partida.modo) : null,
      resultados: partida.resultados,
      racha,
      archivo: deArchivo,
      locale: LOCALES[estado.idioma],
      textos: t().tarjeta
    });
  } catch {
    return; // sin datos válidos: Compartir hará la reserva de solo texto
  }
  pngPreparado = { clave: clavePng(partida), promesa: crearPng(datosPng) };
}

function mostrarAvisoCompartir(textoAviso) {
  const aviso = $('compartir-aviso');
  aviso.textContent = textoAviso;
  aviso.dataset.visible = 'si';
  clearTimeout(avisoCopiado);
  avisoCopiado = setTimeout(() => {
    aviso.dataset.visible = 'no';
    aviso.textContent = '';
  }, textoAviso.length > 20 ? 4000 : 2000);
}

function mostrarCompartirManual(mensaje) {
  const area = $('compartir-manual');
  area.value = mensaje;
  area.hidden = false;
  area.focus();
  area.select();
}

// Reserva de solo texto: lo de siempre (share de texto, portapapeles o manual) [D-256].
async function compartirTexto(partida) {
  const afirmaciones = partida.reto === 'afirmaciones';
  const { deArchivo, racha, url } = datosCompartidos(partida);
  const g = t().compartir;
  if (partida.reto === 'caja') {
    const c = cajaCompartida(partida);
    const mensajeCaja = textoCompartirCaja({
      plantilla: deArchivo ? g.plantilla_caja_archivo : g.plantilla_caja,
      caso: partida.n,
      modo: nombreModoCaja(partida.modo),
      estado: c.final === 'abierta' ? t().caja.estado_abierta_texto : t().caja.estado_bloqueada_texto,
      usados: c.usados,
      max: c.max,
      filas: c.pistas,
      racha,
      url
    });
    const r = await compartir(mensajeCaja);
    if (r === 'copiado') mostrarAvisoCompartir(t().compartir.copiado);
    else if (r === 'manual') mostrarCompartirManual(mensajeCaja);
    return;
  }
  if (partida.reto === 'mensaje') {
    const mensajeTexto = textoCompartirMensaje({
      plantilla: deArchivo ? g.plantilla_mensaje_archivo : g.plantilla_mensaje,
      caso: partida.n,
      puntos: partida.puntos,
      idioma: estado.idioma,
      racha,
      url
    });
    const r = await compartir(mensajeTexto);
    if (r === 'copiado') mostrarAvisoCompartir(t().compartir.copiado);
    else if (r === 'manual') mostrarCompartirManual(mensajeTexto);
    return;
  }
  const plantilla = deArchivo
    ? afirmaciones
      ? g.plantilla_afirmaciones_archivo
      : g.plantilla_archivo
    : afirmaciones
      ? g.plantilla_afirmaciones
      : g.plantilla;
  const mensaje = textoCompartir({
    plantilla,
    n: partida.n,
    nombreModo: afirmaciones ? undefined : nombreModo(partida.modo),
    resultados: partida.resultados,
    racha,
    url
  });
  const resultado = await compartir(mensaje);
  if (resultado === 'copiado') mostrarAvisoCompartir(t().compartir.copiado);
  else if (resultado === 'manual') mostrarCompartirManual(mensaje);
}

async function accionCompartir(boton) {
  if (compartiendo) return;
  const partida = partidaActual();
  if (!partida || partida.estado !== 'terminada') return;
  compartiendo = true;
  boton?.setAttribute('aria-busy', 'true');
  try {
    if (!pngPreparado || pngPreparado.clave !== clavePng(partida)) prepararPng();
    const blob = pngPreparado ? await pngPreparado.promesa : null;
    if (!blob) {
      await compartirTexto(partida);
      return;
    }
    const { deArchivo, url } = datosCompartidos(partida);
    const textoPng = partida.reto === 'caja' ? t().compartir.texto_png_caja : partida.reto === 'mensaje' ? t().compartir.texto_png_mensaje : t().compartir.texto_png;
    const texto = rellenar(textoPng, { url });
    const resultado = await compartirPng({
      blob,
      nombre: nombrePng({ reto: partida.reto, n: partida.n, archivo: deArchivo }),
      texto
    });
    if (resultado === 'descargado-copiado') {
      mostrarAvisoCompartir(t().compartir.descargado_copiado);
    } else if (resultado === 'descargado') {
      mostrarAvisoCompartir(t().compartir.descargado);
      mostrarCompartirManual(texto);
    } else if (resultado === 'fallo') {
      await compartirTexto(partida);
    }
  } finally {
    compartiendo = false;
    boton?.removeAttribute('aria-busy');
  }
}

// ---- Mensaje interceptado [18.4.7] ----
// Almacenes del reto: los reales o, con la prueba local, los de prueba (claves aparte) [18.1.2, 18.7.2].
function aplicarMensaje(archivo, cambio) {
  if (archivo) {
    const r = actualizarMensajeArchivo(cambio, datosMensajeArchivo, almacenMensajeLocal, almacenMensajeSesion, claveMensajeArchivo);
    datosMensajeArchivo = r.datos;
    marcarAlmacen(r.guardado);
  } else {
    const r = actualizarMensaje(cambio, datosMensaje, almacenMensajeLocal, almacenMensajeSesion, claveMensaje);
    datosMensaje = r.datos;
    marcarAlmacen(r.guardado);
  }
}

// La partida de mensajes de una fecha: en modo archivo, la del día o la del archivo.
function partidaMensajeGuardada(archivo, fecha) {
  if (archivo) return partidaMensajeDeCaso(datosMensaje, datosMensajeArchivo, fecha)?.partida ?? null;
  return datosMensaje?.partidas?.[fecha] ?? null;
}

// Caso de mensajes n: sus bloques ofuscados (nunca se descifran aquí). 404 o error -> null (sin caso) [18.4.7, punto 2].
async function cargarMensajeCaso(n) {
  if (lanzamientoMensaje === null || !Number.isInteger(n) || n < 1) return null;
  try {
    const dia = await cargarDiaMensajes(n, { raiz: RAIZ, carpeta: prueba?.carpeta ?? '' });
    if (dia === null) {
      if (prueba) console.info(`Prueba de Mensaje interceptado: falta ${prueba.carpeta}data/mensajes/${n}.json; ejecuta npm run mensajes -- --ejemplo.`);
      return null;
    }
    // version y pistas: el modo del día lo decide la versión del archivo, nunca un mensaje (21.1.2). Las pistas siguen ofuscadas.
    return { n, fecha: fechaDelDia(lanzamientoMensaje, n), clave: dia.clave, version: dia.version, textos: dia.textos, fichas: dia.fichas, traducciones: dia.traducciones, pistas: dia.pistas ?? null };
  } catch (e) {
    console.error(e);
    return null;
  }
}

function retoMensajeCargado(caso, archivo) {
  // Al cargar, la partida en curso de un día ya pasado se cierra con los pendientes a 0 [18.2.5].
  aplicarMensaje(false, (d) => cerrarMensajePasado(d, hoy()));
  if (!caso) return { caso: null, jugado: false, enCurso: null };
  const partida = partidaMensajeGuardada(archivo, caso.fecha);
  return { caso, jugado: partida?.estado === 'terminada', enCurso: resumenPartidaMensaje(partida) };
}

// Número de la tarjeta de Mensaje interceptado: "Message No. 2" o, antes del n.º 1, "Message No. 1 · fecha" [18.1.3].
function numeroDeMensaje(e) {
  const { caso } = e.retos.mensaje;
  const antes = lanzamientoMensaje !== null && (fechaCarga ?? hoy()) < lanzamientoMensaje;
  if (lanzamientoMensaje !== null && antes) {
    return rellenar(t().portada.tarjeta_mensaje_proxima, { fecha: formatearFechaCorta(lanzamientoMensaje, e.idioma) });
  }
  return lanzamientoMensaje !== null && caso ? rellenar(t().portada.tarjeta_mensaje, { n: caso.n }) : '';
}

// ARCHIVO de la tarjeta de Mensaje interceptado: solo con casos anteriores [3.5b].
function pintarBotonCasosMensaje() {
  const casos = $('reto-mensaje-casos');
  if (!casos) return;
  const antes = lanzamientoMensaje !== null && (fechaCarga ?? hoy()) < lanzamientoMensaje;
  casos.hidden = !(lanzamientoMensaje !== null && !antes && hayCasosAnteriores(nHoyMensaje, false));
}

// ---- Fuente del mensaje: una sola cara, 'mensaje-actual' [18.4.7, punto 5] ----
function quitarCaraMensaje() {
  if (caraMensaje) {
    try {
      document.fonts.delete(caraMensaje);
    } catch {
      // sin FontFaceSet: nada que quitar
    }
    caraMensaje = null;
  }
}

// Carga la fuente del mensaje (máximo 8 s). Si falla o tarda, se pinta con las de reserva [R78]. Nunca pide otra.
async function cargarCaraMensaje(id, vigente) {
  quitarCaraMensaje();
  const ruta = rutaFuenteMensaje(id);
  if (ruta === null) return;
  let reloj;
  try {
    const cara = new FontFace('mensaje-actual', `url("${deRaiz((prueba?.carpeta ?? '') + ruta)}")`);
    const limite = new Promise((_, rechazar) => {
      reloj = setTimeout(() => rechazar(new Error('Fuente del mensaje: tiempo agotado')), 8000);
    });
    await Promise.race([cara.load(), limite]);
    if (!vigente()) return;
    document.fonts.add(cara);
    caraMensaje = cara;
  } catch (e) {
    console.warn(e);
  } finally {
    clearTimeout(reloj);
  }
}

// ---- Ajuste de la letra de la ficha (18c.6): texto y traducción dentro de #mensaje-ficha-cuerpo, sin desplazar ----
let ajustando = false;
let ajusteProgramado = false;
let ultimaCajaFicha = '';

function valorCss(el, nombre, porDefecto) {
  const n = parseFloat(getComputedStyle(el).getPropertyValue(nombre));
  return Number.isFinite(n) ? n : porDefecto;
}

function ajustarFichaMensaje() {
  if (ajustando || estado.pantalla !== 'mensaje' || !estado.mensaje) return;
  const e = estado;
  const m = e.mensaje;
  const rev = m.fase === 'revelacion';
  const seccion = $('pantalla-mensaje');
  const cuerpo = $('mensaje-ficha-cuerpo');
  const texto = $('mensaje-texto');
  const tr = $('mensaje-traduccion-texto');
  if (!rev && !textoMensajeListo) return;
  if (cuerpo.clientHeight === 0 && cuerpo.scrollHeight === 0) return;
  ajustando = true;
  try {
    for (const el of [texto, tr]) {
      el.style.removeProperty('font-size');
      el.style.removeProperty('line-height');
    }
    seccion.dataset.traduccion = 'no';
    seccion.dataset.compacta = '0';
    seccion.dataset.desborde = 'no';
    const poner2 = (el, tam, il) => {
      el.style.fontSize = `${tam}px`;
      el.style.lineHeight = String(il);
    };
    const cabe = () => cuerpo.scrollHeight <= cuerpo.clientHeight + 1 && cuerpo.scrollWidth <= cuerpo.clientWidth + 1;
    const estadoTr = rev ? estadoTraduccion(m.ficha, m.traduccion, e.idioma) : 'nada';
    const vista = estadoTr === 'boton' && m.verTraduccion === true;
    const maxT = valorCss(texto, '--letra-max', 17);
    const minT = valorCss(texto, '--letra-min', 13);
    const recorte = valorCss(texto, '--recorte', 0);
    let modo = 'no';
    let compacta = 0;
    let desborde = false;
    if (!vista) {
      if (rev && recorte > 0) {
        // Móvil y apaisado bajo: la revelación recorta el texto a unas líneas, a la letra mínima.
        texto.style.fontSize = `${minT}px`;
      } else {
        const r = ajustarLetra((tam, il) => (poner2(texto, tam, il), cabe()), { max: maxT, min: minT });
        poner2(texto, r.tamano, r.interlineado);
        desborde = !r.cabe;
      }
    } else {
      let hecho = false;
      if (valorCss(seccion, '--traduccion-debajo', 0) === 1) {
        seccion.dataset.traduccion = 'debajo';
        const tamTr = (tam) => Math.max(10, Math.round(0.85 * tam * 2) / 2);
        const r = ajustarLetra((tam, il) => (poner2(texto, tam, il), poner2(tr, tamTr(tam), il), cabe()), { max: maxT, min: minT, suelo: minT, interlineados: [1.5, 1.4] });
        if (r.cabe) {
          poner2(texto, r.tamano, r.interlineado);
          poner2(tr, tamTr(r.tamano), r.interlineado);
          modo = 'debajo';
          hecho = true;
        }
      }
      if (!hecho) {
        texto.style.removeProperty('font-size');
        texto.style.removeProperty('line-height');
        modo = 'sustituye';
        seccion.dataset.traduccion = 'sustituye';
        const maxR = valorCss(tr, '--letra-max', 16);
        const minR = valorCss(tr, '--letra-min', 12);
        let r = null;
        for (const nivel of [0, 1, 2]) {
          compacta = nivel;
          seccion.dataset.compacta = String(nivel);
          r = ajustarLetra((tam, il) => (poner2(tr, tam, il), cabe()), { max: maxR, min: minR });
          if (r.cabe) break;
        }
        poner2(tr, r.tamano, r.interlineado);
        desborde = !r.cabe;
      }
    }
    seccion.dataset.traduccion = modo;
    seccion.dataset.compacta = String(compacta);
    seccion.dataset.desborde = desborde ? 'si' : 'no';
    pintarTextoBotonTraduccion(modo);
    ultimaCajaFicha = `${cuerpo.clientWidth}x${cuerpo.clientHeight}`;
  } finally {
    ajustando = false;
  }
}

// Texto del botón según el modo: ver / ocultar (debajo) / ver original (en su lugar).
function pintarTextoBotonTraduccion(modo) {
  const m = estado.mensaje;
  if (!m || m.fase !== 'revelacion') return;
  const g = t().mensaje;
  const vista = m.verTraduccion === true;
  poner('mensaje-traduccion-boton-texto', !vista ? g.ver_traduccion : modo === 'sustituye' ? g.ver_original : g.ocultar_traduccion);
}

// Reajuste agrupado en un fotograma.
function programarAjusteFicha() {
  if (ajusteProgramado) return;
  ajusteProgramado = true;
  requestAnimationFrame(() => {
    ajusteProgramado = false;
    ajustarFichaMensaje();
  });
}

if (typeof ResizeObserver === 'function') {
  const observadorFicha = new ResizeObserver(() => {
    const cuerpo = $('mensaje-ficha-cuerpo');
    if (!cuerpo || `${cuerpo.clientWidth}x${cuerpo.clientHeight}` === ultimaCajaFicha) return;
    programarAjusteFicha();
  });
  observadorFicha.observe($('mensaje-ficha-cuerpo'));
}

function anunciarMensaje(texto) {
  const el = $('mensaje-anuncio');
  if (el) el.textContent = texto;
}

// El encuadre automático de la revelación no se anuncia (no es una acción del jugador y pisaría los avisos de la traducción).
let encuadreSinAviso = false;
let relojEncuadreSinAviso = null;
function asegurarMapa() {
  if (mapa || !paises) return mapa;
  mapa = crearMapa($('mensaje-mapa'), {
    paises,
    alPunto: (p) => despachar({ tipo: 'MENSAJE_PUNTO', lat: p.lat, lon: p.lon }),
    alVista: ({ zoom }) => {
      const num = String(Math.round(zoom * 10) / 10);
      if (encuadreSinAviso) {
        encuadreSinAviso = false;
        return;
      }
      anunciarMensaje(rellenar(t().mensaje.anuncio_zoom, { zoom: estado.idioma === 'es' ? num.replace('.', ',') : num }));
    },
    movimientoReducido
  });
  mapa.bloquear(true);
  return mapa;
}

// Presenta el mensaje actual: carga su fuente, pinta el texto, lo ajusta y avisa al estado (MENSAJE_PINTADO).
async function presentarMensaje() {
  const mio = ++testigoMensaje;
  const indice = estado.mensaje.indice;
  const texto = estado.mensaje.texto;
  const el = $('mensaje-texto');
  textoMensajeListo = false;
  el.textContent = '';
  asegurarMapa()?.bloquear(true);
  const sigue = () => mio === testigoMensaje && estado.pantalla === 'mensaje' && estado.mensaje?.indice === indice && estado.mensaje.fase === 'responder';
  if (texto) await cargarCaraMensaje(texto.fuente, sigue);
  if (!sigue()) return;
  el.textContent = texto ? texto.texto : t().mensaje.no_disponible;
  textoMensajeListo = true;
  ajustarFichaMensaje();
  $('pantalla-mensaje').dataset.cargando = 'no';
  $('mensaje-cargando').hidden = true;
  await esperarPintado();
  if (!sigue()) return;
  despachar({ tipo: 'MENSAJE_PINTADO', indice });
  if (!sigue()) return;
  mapa?.bloquear(false);
  ponerFoco($('mensaje-etiqueta'));
  if (indice === 0 && !avisoOcultaDicho) {
    avisoOcultaDicho = true;
    anunciarMensaje(t().mensaje.aviso_oculta);
  }
}

// En la revelación de una partida reanudada el estado no trae el texto: se vuelve a descifrar el de ese mensaje.
async function presentarTextoRevelacion() {
  const mio = ++testigoMensaje;
  const i = estado.mensaje.indice;
  const caso = estado.retos.mensaje.caso;
  const texto = desofuscarTextoMensaje(caso?.textos?.[i], caso?.clave, caso?.n, i);
  const el = $('mensaje-texto');
  if (!texto) return;
  const sigue = () => mio === testigoMensaje && estado.pantalla === 'mensaje' && estado.mensaje?.indice === i && estado.mensaje.fase === 'revelacion';
  await cargarCaraMensaje(texto.fuente, sigue);
  if (!sigue()) return;
  el.textContent = texto.texto;
  textoMensajeListo = true;
  ajustarFichaMensaje();
}

// ---- Nombres, zonas y crédito de una revelación ----
function nombrePais(codigo, idioma) {
  try {
    return new Intl.DisplayNames([LOCALES[idioma]], { type: 'region' }).of(codigo) ?? codigo;
  } catch {
    return codigo;
  }
}

function textoZona(ficha, idioma) {
  const g = t().mensaje;
  if (ficha.p.length > 0) {
    const { codigos, resto } = paises
      ? paisesPrincipales(ficha, paises, 4)
      : { codigos: ficha.p.slice(0, 4), resto: Math.max(0, ficha.p.length - 4) };
    const lista = codigos.map((c) => nombrePais(c, idioma)).join(', ');
    return rellenar(g.se_habla, { paises: resto > 0 ? rellenar(g.y_mas, { paises: lista, k: resto }) : lista });
  }
  if (ficha.c.length > 0 && paises) {
    return rellenar(g.zona_circulo, { pais: nombrePais(paisDeCirculo(ficha.c[0], paises), idioma) });
  }
  return '';
}

// Lo que dice una revelación según el caso [18.6.3]; todo son datos o textos del idioma activo.
function textosRevelacion(ficha, respuesta, puntos, motivo, cercano, idioma) {
  const g = t().mensaje;
  const real = ficha.t === 0;
  const tipo = respuesta?.tipo ?? 'ausente';
  const km = cercano ? formatearMiles(Math.max(1, Math.round(cercano.km)), idioma) : '';
  const d = { banda: motivo === 'oculta' ? g.oculta : '', sello: '', titulo: '', zona: '', nota: '', cuenta: '', distancia: '' };
  if (real) {
    d.sello = g.sello_real;
    d.titulo = tipo === 'sello' ? rellenar(g.era_real, { idioma: ficha.l[idioma] }) : ficha.l[idioma];
    d.zona = textoZona(ficha, idioma);
    if (tipo === 'sello') d.cuenta = g.cuenta_sello_real;
    else if (tipo === 'punto' && cercano) {
      if (cercano.dentro) d.cuenta = g.dentro;
      else {
        d.cuenta = puntos === 0 ? g.lejos : rellenar(g.cuenta, { km });
        d.distancia = rellenar(g.distancia, { km });
      }
    }
  } else {
    d.sello = g.sello_titulo;
    d.titulo = tipo === 'sello' ? g.bien_visto : tipo === 'punto' ? g.colado : g.era_inventado;
    d.nota = ficha.x[idioma];
    if (tipo === 'punto') d.cuenta = g.cuenta_punto_inventado;
  }
  return d;
}

function enlaceExterno(href, texto, etiqueta) {
  const a = document.createElement('a');
  a.href = href;
  a.textContent = texto;
  a.target = '_blank';
  a.rel = 'noopener noreferrer external';
  a.setAttribute('aria-label', etiqueta);
  return a;
}

// Crédito con nodos (los autores son datos) [18.10.1, 18d.6]: etiqueta · autores (una frase: el autor es el enlace; varias:
// el autor como texto y un enlace numerado por frase) · licencia [· aviso de cadena].
function nodosCredito(etiqueta, frases, claveAria, { cc0, by, indirecta = false }) {
  const g = t().mensaje;
  const nodos = [document.createTextNode(`${etiqueta} · `)];
  agruparCredito(frases).forEach((grupo, k) => {
    if (k > 0) nodos.push(document.createTextNode(', '));
    const aria = (f) => rellenar(g[claveAria], { id: f.id, autor: grupo.autor });
    if (grupo.frases.length === 1) {
      const f = grupo.frases[0];
      nodos.push(enlaceExterno(URL_TATOEBA_FRASE + String(f.id), grupo.autor, aria(f)));
      return;
    }
    nodos.push(document.createTextNode(`${grupo.autor} (`));
    grupo.frases.forEach((f, j) => {
      if (j > 0) nodos.push(document.createTextNode(', '));
      nodos.push(enlaceExterno(URL_TATOEBA_FRASE + String(f.id), String(f.posicion), aria(f)));
    });
    nodos.push(document.createTextNode(')'));
  });
  nodos.push(document.createTextNode(' · '));
  const licencias = [];
  if (by) licencias.push(['CC BY 2.0 FR', URL_CC_BY_2_FR]);
  if (cc0) licencias.push(['CC0 1.0', URL_CC0]);
  licencias.forEach(([nombre, url], k) => {
    if (k > 0) nodos.push(document.createTextNode(' / '));
    nodos.push(enlaceExterno(url, nombre, rellenar(g.licencia_aria, { licencia: nombre })));
  });
  if (indirecta) nodos.push(document.createTextNode(` · ${g.traduccion_indirecta}`));
  return nodos;
}

// Crédito de la frase original. Solo reales con ficha v2.
function pintarCredito(el, ficha) {
  el.replaceChildren();
  if (ficha.t !== 0 || ficha.v !== 2 || !Array.isArray(ficha.s) || ficha.s.length === 0) return;
  const g = t().mensaje;
  el.append(
    ...nodosCredito(ficha.s.length === 1 ? g.credito_una : g.credito_varias, ficha.s.map(([id, autor]) => ({ id, autor })), 'credito_aria', {
      cc0: ficha.s.some((x) => x[2] === 1),
      by: ficha.s.some((x) => x[2] === 0)
    })
  );
}

// Crédito de la traducción [18c.5.4].
function pintarCreditoTraduccion(el, traduccion, idioma) {
  el.replaceChildren();
  const c = creditoTraduccion(traduccion, idioma);
  if (c === null) return;
  el.append(
    ...nodosCredito(t().mensaje.traduccion_credito, c.frases, 'traduccion_credito_aria', {
      cc0: c.licencia.includes('CC0'),
      by: c.licencia.includes('CC BY'),
      indirecta: c.indirecta
    })
  );
}

function ponerOculto(id, valor) {
  const el = poner(id, valor);
  if (el) el.hidden = valor === '';
}

// ---- Pista «Zona de búsqueda» (21.5) ----
// Puntos base de una respuesta con punto (determinista): solo para mostrar «Con pista: 932 → 466». null si no hay.
function puntosBaseDe(ficha, respuesta) {
  if (ficha?.t !== 0 || respuesta?.tipo !== 'punto' || !(paises instanceof Map)) return null;
  try {
    return puntuarMensaje({ ficha, respuesta, paises });
  } catch {
    return null;
  }
}

// Botón de la pista: oculto en días heredados y en la revelación; con data-pista y el estado según dónde se pidió.
function pintarBotonPista(e, heredado) {
  const m = e.mensaje;
  const g = t().mensaje;
  const rev = m.fase === 'revelacion';
  const boton = $('mensaje-pista');
  boton.hidden = rev || heredado;
  const uso = m.pistaUsada === null ? 'disponible' : m.pistaUsada === m.indice ? 'en_uso' : 'agotada';
  boton.dataset.pista = uso;
  boton.disabled = rev || !m.activo || uso !== 'disponible';
  boton.setAttribute('aria-keyshortcuts', teclaPista(e.idioma).toUpperCase());
  poner(
    'mensaje-pista-estado',
    uso === 'disponible' ? g.pista_disponible : uso === 'en_uso' ? g.pista_en_uso : e.archivo ? g.pista_agotada_archivo : g.pista_agotada
  );
  $('pantalla-mensaje').dataset.pistaVisible = m.pista && !rev ? 'si' : 'no';
}

// Dibuja el círculo de la pista (el estado solo lo trae si se pidió en este mensaje) y lo describe con texto.
function mostrarPistaEnMapa(m, { anunciar = true } = {}) {
  if (!m.pista || !asegurarMapa()) return;
  const { centro, radioKm } = m.pista;
  const rev = m.fase === 'revelacion';
  if (!rev) {
    // El encuadre del círculo no se anuncia como zoom: lo dice el texto de la pista.
    encuadreSinAviso = true;
    clearTimeout(relojEncuadreSinAviso);
    relojEncuadreSinAviso = setTimeout(() => {
      encuadreSinAviso = false;
    }, 1500);
  }
  mapa.mostrarPista({ centro, radioKm }, { atenuada: rev, encuadrar: !rev });
  if (anunciar && !rev) {
    const g = t().mensaje;
    anunciarMensaje(
      rellenar(g.anuncio_pista, {
        lat: formatearCoordenada(centro.lat, 'lat', estado.idioma, g.puntos_cardinales),
        lon: formatearCoordenada(centro.lon, 'lon', estado.idioma, g.puntos_cardinales),
        pais: paises ? nombrePais(paisDeCirculo([centro.lat, centro.lon], paises), estado.idioma) : ''
      })
    );
  }
}

// ---- Barra de puntos hacia 5.000 (21.8) ----
const DURACION_BARRA_MS = 900;
const DURACION_SELLO_NIVEL_MS = 2000;
let barraAnim = null; // {id, raf, indice}: la animación en curso del tramo y el contador
let relojSelloNivel = null;

function pararBarra() {
  if (barraAnim) {
    cancelAnimationFrame(barraAnim.raf);
    barraAnim = null;
  }
}

function quitarSelloNivel() {
  clearTimeout(relojSelloNivel);
  const el = $('mensaje-barra-sello');
  if (el) el.textContent = '';
}

// Tocar el sello lo quita (21.8.2 punto 3); también con Enter o espacio si tiene el foco.
$('mensaje-barra-sello')?.addEventListener('click', quitarSelloNivel);
$('mensaje-barra-sello')?.addEventListener('keydown', (ev) => {
  if (ev.key === 'Enter' || ev.key === ' ') quitarSelloNivel();
});

// El sello cae con la frase del nivel, se desvanece (CSS) y se quita a los 2 s. Sin movimiento reducido no se muestra.
function mostrarSelloNivel(k) {
  if (movimientoReducido()) return;
  const el = $('mensaje-barra-sello');
  quitarSelloNivel();
  void el.offsetWidth; // reinicia la animación de CSS si había otro
  el.textContent = String(t().tarjeta.frases_mensaje[k]).toLocaleUpperCase(LOCALES[estado.idioma]);
  relojSelloNivel = setTimeout(quitarSelloNivel, DURACION_SELLO_NIVEL_MS);
}

function encenderMarcasHasta(total) {
  for (const marca of $('mensaje-barra').querySelectorAll('.barra-marca')) {
    marca.dataset.encendida = Number(marca.dataset.umbral) <= total ? 'si' : 'no';
  }
}

function anunciarNivel(umbral) {
  const k = MARCAS_BARRA.indexOf(umbral) + 1;
  anunciarMensaje(rellenar(t().mensaje.anuncio_nivel, { nivel: t().mensaje[`nivel_${k}`] }));
}

function ponerPuntosChip(total, idioma) {
  poner('mensaje-chip-puntos', rellenar(t().mensaje.chip_puntos, { puntos: formatearMiles(total, idioma) }));
  // El LED cuenta con el chip, en el mismo fotograma [23.7.1].
  poner('mensaje-led-puntos', formatearMiles(total, idioma));
}

// Estado final de la barra, sin animar: tramos, marcas, total y pleno. Se usa al reanudar, recargar y repintar.
function pintarBarra(e) {
  const m = e.mensaje;
  if (barraAnim && barraAnim.indice === m.indice && m.fase === 'revelacion') return; // la anima despuesDeRenderMensaje
  pararBarra();
  const barra = $('mensaje-barra');
  const pista = barra.querySelector('.barra-pista');
  for (const viejo of pista.querySelectorAll('.barra-tramo')) viejo.remove();
  for (const tr of tramosBarra(m.puntos, m.pistaUsada)) {
    if (tr.ancho <= 0) continue;
    const span = document.createElement('span');
    span.className = 'barra-tramo';
    span.dataset.posicion = String(tr.posicion);
    span.dataset.tramo = tr.tramo;
    span.dataset.pista = tr.pista ? 'si' : 'no';
    span.style.setProperty('--inicio', String(tr.inicio));
    span.style.setProperty('--ancho', String(tr.ancho));
    pista.insertBefore(span, pista.firstChild);
  }
  const total = totalMensaje(m.puntos);
  encenderMarcasHasta(total);
  barra.dataset.pleno = total === 5000 ? 'si' : 'no';
  ponerPuntosChip(total, e.idioma);
}

// En vivo: el tramo del mensaje recién contestado crece en 900 ms (ease-out cúbico) mientras el total cuenta hacia arriba;
// al cruzar una marca se enciende, cae el sello y se anuncia; con 5.000 la barra se vuelve dorada con un destello.
function animarBarra(previo, nuevo) {
  const m = nuevo.mensaje;
  const idioma = nuevo.idioma;
  const antes = totalMensaje(previo.mensaje.puntos);
  const despues = totalMensaje(m.puntos);
  pararBarra();
  pintarBarra(nuevo);
  if (despues <= antes) return;
  const cruzadas = marcasCruzadas(antes, despues);
  if (movimientoReducido()) {
    for (const u of cruzadas) anunciarNivel(u);
    return;
  }
  const barra = $('mensaje-barra');
  const span = barra.querySelector(`.barra-tramo[data-posicion="${m.indice + 1}"]`);
  const ancho = (despues - antes) / 5000;
  const pleno = despues === 5000;
  if (!span) return;
  barra.dataset.pleno = 'no';
  barra.dataset.destello = 'no';
  encenderMarcasHasta(antes);
  span.style.setProperty('--ancho', '0');
  ponerPuntosChip(antes, idioma);
  const mia = { id: Symbol('barra'), raf: 0, indice: m.indice };
  barraAnim = mia;
  const hechas = new Set();
  let inicio = null;
  const paso = (ahora) => {
    if (barraAnim !== mia) return;
    inicio ??= ahora;
    const x = Math.min(1, Math.max(0, (ahora - inicio) / DURACION_BARRA_MS));
    const f = suavizarBarra(x);
    const valor = antes + (despues - antes) * f;
    span.style.setProperty('--ancho', String(ancho * f));
    ponerPuntosChip(Math.round(valor), idioma);
    for (const u of cruzadas) {
      if (hechas.has(u) || valor < u) continue;
      hechas.add(u);
      encenderMarcasHasta(u);
      mostrarSelloNivel(MARCAS_BARRA.indexOf(u) + 1);
      anunciarNivel(u);
    }
    if (x < 1) {
      mia.raf = requestAnimationFrame(paso);
      return;
    }
    barraAnim = null;
    span.style.setProperty('--ancho', String(ancho));
    ponerPuntosChip(despues, idioma);
    encenderMarcasHasta(despues);
    if (pleno) {
      barra.dataset.pleno = 'si';
      barra.dataset.destello = 'si';
    }
  };
  mia.raf = requestAnimationFrame(paso);
}

function vaciarBarra() {
  pararBarra();
  quitarSelloNivel();
  const barra = $('mensaje-barra');
  for (const tr of barra.querySelectorAll('.barra-tramo')) tr.remove();
  barra.dataset.pleno = 'no';
  barra.dataset.destello = 'no';
  encenderMarcasHasta(0);
  poner('mensaje-chip-mensaje', '');
  poner('mensaje-chip-puntos', '');
  poner('mensaje-led-puntos', '');
  for (const sel of ['#mensaje-led-etiqueta .largo', '#mensaje-led-etiqueta .corto']) {
    const el = document.querySelector(sel);
    if (el) el.textContent = '';
  }
  for (const li of $('mensaje-barra-lista').children) li.textContent = '';
  for (const li of $('mensaje-casillas')?.children ?? []) {
    li.dataset.estado = 'pendiente';
    li.textContent = '';
  }
}

// ---- Pantalla `mensaje` ----
function renderMensaje(e) {
  const m = e.mensaje;
  const g = t().mensaje;
  const rev = m.fase === 'revelacion';
  const i = m.indice;
  const seccion = $('pantalla-mensaje');
  mensajeEnDom = true;
  seccion.dataset.fase = rev ? 'revelacion' : 'responder';
  const tipoRespuesta = rev ? (m.respuestas[i]?.tipo ?? 'ausente') : (m.seleccion?.tipo ?? 'ninguna');
  seccion.dataset.eleccion = tipoRespuesta === 'punto' || tipoRespuesta === 'sello' ? tipoRespuesta : 'ninguna';
  const cargando = !rev && !textoMensajeListo;
  seccion.dataset.cargando = cargando ? 'si' : 'no';
  $('mensaje-cargando').hidden = !cargando;
  poner('mensaje-titulo-caso', rellenar(e.archivo ? g.caso_archivo : g.caso, { n: e.n }));
  // El día lo decide la versión del archivo (21.1.2): igual para los 5 mensajes, nunca el mensaje.
  const heredado = e.retos.mensaje.caso?.version !== 3;
  seccion.dataset.dia = heredado ? 'heredado' : 'v3';
  poner('mensaje-chip-mensaje', rellenar(g.chip_mensaje, { i: i + 1 }));
  // Etiqueta del LED de puntos: larga en ordenador y corta con el corte móvil (el CSS elige) [23.5.2].
  const casoLed = rellenar(e.archivo ? g.caso_archivo : g.caso, { n: e.n });
  const ledLargo = document.querySelector('#mensaje-led-etiqueta .largo');
  const ledCorto = document.querySelector('#mensaje-led-etiqueta .corto');
  if (ledLargo) ledLargo.textContent = rellenar(t().juego.led_mensaje, { caso: casoLed });
  if (ledCorto) ledCorto.textContent = rellenar(t().juego.led_mensaje_corto, { caso: casoLed, i: i + 1 });
  poner('mensaje-etiqueta', rellenar(g.etiqueta_texto, { i: i + 1 }));
  poner('mensaje-ficha-titulo', rellenar(g.ficha_titulo, { i: String(i + 1).padStart(2, '0') }));
  $('mensaje-aviso').hidden = !(i === 0 && !rev);
  poner('mensaje-consigna', heredado ? g.consigna_heredada : g.consigna);
  $('mensaje-consigna').hidden = rev;
  $('mensaje-revelacion').hidden = !rev;
  $('mensaje-mapa').setAttribute('aria-label', heredado ? g.mapa_etiqueta_heredada : g.mapa_etiqueta);

  const sello = $('mensaje-sello');
  sello.setAttribute('aria-pressed', !rev && m.seleccion?.tipo === 'sello' ? 'true' : 'false');
  sello.disabled = rev || !m.activo;
  sello.hidden = rev || !heredado;
  // Las palabras del sello solo existen en el DOM en los días heredados (21.8, M2): en los demás días la plantilla va vacía.
  poner('mensaje-sello-titulo', heredado ? g.sello_titulo : '');
  poner('mensaje-sello-desc', heredado ? g.sello_desc : '');
  poner('mensaje-ficha-sello-texto', heredado ? g.sello_titulo : '');
  pintarBotonPista(e, heredado);
  const confirmar = seccion.querySelector('[data-accion="mensaje-confirmar"]');
  confirmar.disabled = rev || !m.activo || m.seleccion === null;
  confirmar.hidden = rev;
  const siguiente = seccion.querySelector('[data-accion="siguiente"]');
  siguiente.hidden = !rev;
  poner('mensaje-siguiente-texto', i === 4 ? t().partida.boton_ver_resultado : g.siguiente);

  // Texto accesible de la barra: una línea por mensaje (la barra en sí es aria-hidden).
  const casillas = $('mensaje-barra-lista').children;
  const casillasPuntos = $('mensaje-casillas')?.children ?? [];
  for (let k = 0; k < 5; k++) {
    const hecho = m.puntos[k] !== null && m.puntos[k] !== undefined;
    const estadoCasilla = hecho ? 'hecho' : k === i ? 'actual' : 'pendiente';
    const puntos = hecho ? formatearMiles(m.puntos[k], e.idioma) : '—';
    if (casillasPuntos[k]) {
      casillasPuntos[k].dataset.estado = estadoCasilla;
      casillasPuntos[k].textContent = hecho ? puntos : String(k + 1);
    }
    casillas[k].textContent =
      estadoCasilla === 'hecho'
        ? rellenar(m.pistaUsada === k ? g.tira_hecho_pista : g.tira_hecho, { i: k + 1, puntos })
        : rellenar(estadoCasilla === 'actual' ? g.tira_actual : g.tira_pendiente, { i: k + 1 });
  }
  pintarBarra(e);

  if (rev) pintarRevelacion(e);
  else {
    vaciarRevelacion();
    mapa?.ponerChincheta(m.seleccion?.tipo === 'punto' ? m.seleccion : null);
  }
  pintarTraduccion(e);
  ajustarFichaMensaje();
}

function pintarRevelacion(e) {
  const m = e.mensaje;
  const i = m.indice;
  const ficha = m.ficha;
  if (!ficha) return;
  const puntos = m.puntos[i] ?? 0;
  // Con pista, los puntos guardados son los finales; los base se recalculan con la ficha y la respuesta [21.6].
  const conPista = m.pistaUsada === i;
  const base = conPista ? puntosBaseDe(ficha, m.respuestas[i]) : null;
  const d = textosRevelacion(ficha, m.respuestas[i], base ?? puntos, m.motivo, m.cercano, e.idioma);
  $('mensaje-revelacion').dataset.tramo = tramoPuntos(puntos);
  $('pantalla-mensaje').dataset.verdad = ficha.t === 0 ? 'autentica' : 'generada';
  ponerOculto('mensaje-revelacion-banda', d.banda);
  poner('mensaje-revelacion-sello', d.sello);
  poner('mensaje-revelacion-titulo', d.titulo);
  ponerOculto('mensaje-revelacion-zona', d.zona);
  ponerOculto('mensaje-revelacion-nota', d.nota);
  poner('mensaje-puntos', formatearMiles(puntos, e.idioma));
  ponerOculto('mensaje-pista-nota', base === null ? '' : rellenar(t().mensaje.con_pista, { antes: formatearMiles(base, e.idioma), despues: formatearMiles(puntos, e.idioma) }));
  ponerOculto('mensaje-cuenta', d.cuenta);
  ponerOculto('mensaje-distancia', d.distancia);
  pintarCredito($('mensaje-credito'), ficha);
  $('mensaje-credito').hidden = $('mensaje-credito').childNodes.length === 0;
}

// Traducción, frase fija y aviso bajo el texto [18c.5.3, 18d.5.1]. Solo con la revelación (ficha ya descifrada);
// en responder todo vacío, oculto y con los atributos neutros.
function pintarTraduccion(e) {
  const m = e.mensaje;
  const g = t().mensaje;
  const rev = m.fase === 'revelacion';
  const st = rev ? estadoTraduccion(m.ficha, m.traduccion, e.idioma) : 'nada';
  const vista = st === 'boton' && m.verTraduccion === true;
  const seccion = $('pantalla-mensaje');
  if (!vista) {
    seccion.dataset.traduccion = 'no';
    seccion.dataset.compacta = '0';
  }
  const boton = $('mensaje-traduccion-boton');
  boton.hidden = st !== 'boton';
  boton.setAttribute('aria-expanded', vista ? 'true' : 'false');
  poner('mensaje-traduccion-boton-texto', st === 'boton' ? (vista ? (seccion.dataset.traduccion === 'sustituye' ? g.ver_original : g.ocultar_traduccion) : g.ver_traduccion) : '');
  poner('mensaje-traduccion-frase', vista ? textoTraduccion(m.traduccion, e.idioma) : '');
  if (vista) pintarCreditoTraduccion($('mensaje-traduccion-credito'), m.traduccion, e.idioma);
  else $('mensaje-traduccion-credito').replaceChildren();
  $('mensaje-traduccion').hidden = !vista;
  ponerOculto('mensaje-traduccion-nula', st === 'inventado' ? g.traduccion_inventado : '');
  ponerOculto('mensaje-traduccion-aviso', st === 'sin' ? g.sin_traduccion : '');
}

function vaciarRevelacion() {
  const rev = $('mensaje-revelacion');
  rev.removeAttribute('data-tramo');
  $('pantalla-mensaje').removeAttribute('data-verdad');
  for (const id of ['banda', 'sello', 'titulo', 'zona', 'nota']) poner(`mensaje-revelacion-${id}`, '');
  for (const id of ['mensaje-puntos', 'mensaje-cuenta', 'mensaje-distancia']) poner(id, '');
  ponerOculto('mensaje-pista-nota', '');
  $('mensaje-credito').replaceChildren();
}

// Revelación en el mapa: zonas, línea y punto más cercano. Solo tras responder [18.5.4].
function mostrarRevelacionMapa(e) {
  const m = e.mensaje;
  const ficha = m.ficha;
  if (!ficha || !asegurarMapa()) return;
  mapa.redimensionar(); // la revelación cambia el reparto de la pantalla: el encuadre se calcula con el tamaño ya nuevo
  mapa.bloquear(true);
  const r = m.respuestas[m.indice];
  const pin = r?.tipo === 'punto' ? { lat: r.lat, lon: r.lon } : null;
  mapa.ponerChincheta(pin);
  // La pista pedida en este mensaje se queda debajo de las zonas, con la mitad de opacidad [21.5.4].
  if (m.pista) mostrarPistaEnMapa(m);
  else mapa.limpiarPista();
  if (ficha.t === 0) {
    const fuera = m.cercano && !m.cercano.dentro;
    encuadreSinAviso = true;
    clearTimeout(relojEncuadreSinAviso);
    relojEncuadreSinAviso = setTimeout(() => {
      encuadreSinAviso = false; // si el encuadre no cambió el zoom, no queda armado para el siguiente
    }, 1500);
    mapa.mostrarRevelacion({
      zonas: { p: ficha.p, c: ficha.c },
      chincheta: pin,
      cercano: m.cercano,
      km: m.cercano?.km,
      etiqueta: fuera ? rellenar(t().mensaje.km, { km: formatearMiles(Math.max(1, Math.round(m.cercano.km)), e.idioma) }) : undefined
    });
  }
}

function limpiarTraduccionDom() {
  const tr = $('mensaje-traduccion-texto');
  tr.style.removeProperty('font-size');
  tr.style.removeProperty('line-height');
  poner('mensaje-traduccion-frase', '');
  $('mensaje-traduccion-credito').replaceChildren();
  $('mensaje-traduccion').hidden = true;
  ponerOculto('mensaje-traduccion-nula', '');
  ponerOculto('mensaje-traduccion-aviso', '');
  poner('mensaje-traduccion-boton-texto', '');
  const boton = $('mensaje-traduccion-boton');
  boton.hidden = true;
  boton.setAttribute('aria-expanded', 'false');
}

// Al salir de `mensaje`: nada del mensaje queda en el DOM, ni su fuente, ni su revelación en el mapa [18.4.7, punto 14].
function limpiarMensaje() {
  testigoMensaje++;
  mensajeEnDom = false;
  textoMensajeListo = false;
  const seccion = $('pantalla-mensaje');
  seccion.dataset.fase = 'responder';
  seccion.dataset.eleccion = 'ninguna';
  seccion.dataset.cargando = 'no';
  const texto = $('mensaje-texto');
  texto.textContent = '';
  texto.style.removeProperty('font-size');
  texto.style.removeProperty('line-height');
  seccion.dataset.traduccion = 'no';
  seccion.dataset.compacta = '0';
  seccion.dataset.desborde = 'no';
  limpiarTraduccionDom();
  poner('mensaje-etiqueta', '');
  poner('mensaje-ficha-titulo', '');
  poner('mensaje-anuncio', '');
  vaciarRevelacion();
  vaciarBarra();
  seccion.dataset.pistaVisible = 'no';
  quitarCaraMensaje();
  if (mapa) {
    mapa.limpiarRevelacion();
    mapa.ponerChincheta(null);
    mapa.bloquear(true);
  }
  clearTimeout(relojAnuncioPunto);
}

// Efectos tras pintar: mapa, presentación, revelación y anuncios [18.4.7].
function despuesDeRenderMensaje(previo, nuevo) {
  const enMensaje = nuevo.pantalla === 'mensaje' && nuevo.mensaje;
  if (nuevo.pantalla === 'cargando' && nuevo.reto === 'mensaje' && previo.pantalla !== 'cargando') empezarMensaje();
  if (!enMensaje) return;
  const antes = previo.pantalla === 'mensaje' ? previo.mensaje : null;
  const m = nuevo.mensaje;
  asegurarMapa();
  const cambiaMensaje = !antes || antes.indice !== m.indice || antes.fase !== m.fase;
  if (m.fase === 'responder' && !m.activo && cambiaMensaje) {
    mapa?.redimensionar();
    mapa?.limpiarRevelacion();
    mapa?.ponerChincheta(null);
    presentarMensaje();
  }
  // Pista: se dibuja al pedirla (evento) o al volver a presentar el mensaje con la pista ya gastada (recarga) [21.5.1].
  if (m.fase === 'responder' && m.pista && (cambiaMensaje || !antes?.pista)) mostrarPistaEnMapa(m);
  if (antes && antes.indice === m.indice && antes.fase === 'responder' && m.fase === 'revelacion') animarBarra(previo, nuevo);
  if (m.fase === 'revelacion' && cambiaMensaje) {
    mostrarRevelacionMapa(nuevo);
    if (!m.texto && (antes === null || antes.indice !== m.indice)) presentarTextoRevelacion();
    else textoMensajeListo = true;
  }
  if (m.fase === 'revelacion' && !cambiaMensaje && previo.idioma !== nuevo.idioma && m.cercano && !m.cercano.dentro && m.ficha?.t === 0) {
    mapa?.ponerEtiqueta(rellenar(t().mensaje.km, { km: formatearMiles(Math.max(1, Math.round(m.cercano.km)), nuevo.idioma) }));
  }
  if (antes && antes.indice === m.indice && m.fase === 'responder' && antes.fase === 'responder') anunciarSeleccion(antes, m);
  // Al confirmar, el aviso de la chincheta (con retardo) ya no tiene sentido y pisaría el del nivel alcanzado.
  else if (m.fase !== 'responder') clearTimeout(relojAnuncioPunto);
}

function anunciarSeleccion(antes, ahora) {
  const g = t().mensaje;
  if (antes.seleccion === ahora.seleccion) return;
  if (ahora.seleccion?.tipo === 'punto') {
    clearTimeout(relojAnuncioPunto);
    const { lat, lon } = ahora.seleccion;
    relojAnuncioPunto = setTimeout(() => {
      anunciarMensaje(
        rellenar(g.anuncio_chincheta, {
          lat: formatearCoordenada(lat, 'lat', estado.idioma, g.puntos_cardinales),
          lon: formatearCoordenada(lon, 'lon', estado.idioma, g.puntos_cardinales)
        })
      );
    }, 400);
  } else if (ahora.seleccion?.tipo === 'sello') {
    anunciarMensaje(g.anuncio_sello_marcado);
  } else if (antes.seleccion?.tipo === 'sello') {
    anunciarMensaje(g.anuncio_sello_quitado);
  }
}

// Guardado antes de pintar: vista, respuesta y salida al volver [18.4.7, punto 10].
function antesDeRenderMensaje(previo, nuevo, evento) {
  if (previo.pantalla === 'mensaje' && previo.mensaje && evento.tipo === 'VOLVER_PORTADA') {
    // Con el mensaje presentado y sin responder, volver cuenta como salir: se apunta la hora [18.2.4].
    if (previo.mensaje.fase === 'responder' && previo.mensaje.activo) {
      aplicarMensaje(previo.archivo, (d) => registrarSalidaMensaje(d, previo.fecha, Date.now(), sesionMensaje));
    }
    return;
  }
  if (nuevo.pantalla !== 'mensaje' || !nuevo.mensaje || previo.pantalla !== 'mensaje' || !previo.mensaje) return;
  const antes = previo.mensaje;
  const ahora = nuevo.mensaje;
  const fecha = nuevo.fecha;
  if (!antes.activo && ahora.activo && ahora.fase === 'responder') {
    aplicarMensaje(nuevo.archivo, (d) => registrarVistaMensaje(d, fecha, ahora.indice, sesionMensaje));
  }
  // La pista se guarda antes de dibujar el círculo [21.7].
  if (antes.pistaUsada === null && ahora.pistaUsada === ahora.indice && ahora.fase === 'responder') {
    aplicarMensaje(nuevo.archivo, (d) => registrarPistaMensaje(d, fecha, ahora.indice, sesionMensaje));
  }
  if (antes.fase === 'responder' && ahora.fase === 'revelacion') {
    const i = ahora.indice;
    aplicarMensaje(nuevo.archivo, (d) => registrarRespuestaMensaje(d, fecha, { indice: i, respuesta: ahora.respuestas[i], puntos: ahora.puntos[i] }, sesionMensaje));
    if (i === 4) {
      terminadaMensajeAqui = true;
      apuntarEstadisticas(nuevo, 'mensaje', null, { total: totalMensaje(ahora.puntos) });
    }
  }
}

// Empezar o reanudar: ausencia, mapa, intento y MAPA_LISTO [18.4.7, punto 4].
async function empezarMensaje() {
  const mio = ++testigoMapa;
  const caso = estado.retos.mensaje.caso;
  if (!caso) return;
  const archivo = estado.archivo;
  const fecha = caso.fecha;
  let revelar = null;
  if (partidaMensajeGuardada(archivo, fecha)?.estado === 'en_curso') {
    const ahora = Date.now();
    aplicarMensaje(archivo, (d) => {
      const r = resolverAusenciaMensaje(d, fecha, ahora);
      revelar = r.revelar;
      return r.datos;
    });
  }
  try {
    paises ??= await cargarMapa({ raiz: RAIZ });
  } catch (e) {
    console.error(e);
    if (mio === testigoMapa && estado.pantalla === 'cargando' && estado.reto === 'mensaje') despachar({ tipo: 'MAPA_ERROR' });
    return;
  }
  if (mio !== testigoMapa || estado.pantalla !== 'cargando' || estado.reto !== 'mensaje') return;

  let registro = partidaMensajeGuardada(archivo, fecha);
  let enCurso = null;
  if (registro?.estado === 'terminada') {
    if (revelar === 4) {
      // La 5.ª quedó ausente al reanudar: la partida ya está terminada; se ve su revelación con 0 puntos.
      enCurso = { respuestas: registro.respuestas, puntos: registro.puntos, pista: registro.pista ?? null };
      terminadaMensajeAqui = true;
    } else {
      // Otra pestaña la terminó mientras tanto.
      despachar({ tipo: 'OTRA_PESTANA', reto: 'mensaje' });
      despachar({ tipo: 'MAPA_LISTO', fecha });
      return;
    }
  } else {
    if (!registro) {
      // El intento se gasta aquí, antes de pintar el primer mensaje.
      aplicarMensaje(archivo, (d) => registrarInicioMensaje(d, { fecha, n: caso.n, sesion: sesionMensaje }));
      registro = partidaMensajeGuardada(archivo, fecha);
    }
    if (registro?.estado === 'terminada') {
      despachar({ tipo: 'OTRA_PESTANA', reto: 'mensaje' });
      despachar({ tipo: 'MAPA_LISTO', fecha });
      return;
    }
    if (registro && registro.sesion !== sesionMensaje) {
      aplicarMensaje(archivo, (d) => tomarMensaje(d, fecha, sesionMensaje));
      registro = partidaMensajeGuardada(archivo, fecha);
    }
    enCurso = resumenPartidaMensaje(registro);
    terminadaMensajeAqui = false;
  }
  avisoOcultaDicho = false;
  despachar({ tipo: 'MAPA_LISTO', fecha, enCurso, revelar });
}

// Pide la pista (botón o tecla): gasta la pista en el estado; el almacén y el círculo los pone el render [21.5.1].
function pedirPista() {
  if (estado.pantalla !== 'mensaje') return;
  const antes = estado.mensaje?.pistaUsada;
  despachar({ tipo: 'MENSAJE_PISTA' });
  // El botón queda desactivado: el foco pasa al mapa para que el teclado siga sin perderse.
  if (antes === null && estado.mensaje?.pistaUsada !== null && document.activeElement === $('mensaje-pista')) ponerFoco($('mensaje-mapa'));
}

// ---- Teclado del mensaje [18.2.3] ----
function teclaMensaje(e) {
  const m = estado.mensaje;
  if (!m || !mapa) return;
  const tecla = e.key;
  if (tecla === '+' || tecla === '=' || e.code === 'NumpadAdd') {
    e.preventDefault();
    mapa.acercar();
    return;
  }
  if (tecla === '-' || e.code === 'NumpadSubtract') {
    e.preventDefault();
    mapa.alejar();
    return;
  }
  const flecha = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[tecla];
  const foco = document.activeElement;
  const control = foco?.closest?.('button, a, input, select, textarea, summary, [role="button"]');
  if (m.fase === 'revelacion') {
    if (flecha) {
      e.preventDefault();
      mapa.desplazarTeclado(flecha[0], flecha[1]);
    } else if (tecla === 'Enter') {
      if (control && !control.matches('[data-accion="siguiente"]')) return;
      e.preventDefault();
      despachar({ tipo: 'SIGUIENTE' });
    }
    return;
  }
  if (!m.activo) return;
  if (flecha) {
    e.preventDefault();
    let lat;
    let lon;
    if (m.seleccion?.tipo === 'punto') {
      const paso = pasoTeclado(mapa.zoom());
      lat = Math.max(-90, Math.min(90, m.seleccion.lat + flecha[1] * paso));
      lon = m.seleccion.lon + flecha[0] * paso;
    } else {
      ({ lat, lon } = mapa.centroVista() ?? { lat: 0, lon: 0 });
    }
    despachar({ tipo: 'MENSAJE_PUNTO', lat, lon });
    if (estado.mensaje?.seleccion?.tipo === 'punto') mapa.asegurarVisible(estado.mensaje.seleccion);
  } else if (tecla === 'f' || tecla === 'F') {
    // El sello solo existe en los días heredados (n.º 1 a 3); en los v3 la tecla no hace nada [21.5.5].
    if (estado.retos.mensaje.caso?.version === 3) return;
    e.preventDefault();
    despachar({ tipo: 'MENSAJE_SELLO' });
  } else if (tecla.length === 1 && tecla.toLowerCase() === teclaPista(estado.idioma)) {
    if (estado.retos.mensaje.caso?.version !== 3) return;
    e.preventDefault();
    pedirPista();
  } else if (tecla === 'Enter') {
    if (control && !control.matches('[data-accion="mensaje-confirmar"]')) return;
    e.preventDefault();
    if (m.seleccion !== null) despachar({ tipo: 'MENSAJE_CONFIRMAR', paises });
  }
}

// Otras pestañas [18.4.7, punto 15]: si toman mi partida o la terminan, paso a ya-jugado.
function sincronizarMensaje() {
  const lm = leerMensajeConRespaldo(almacenMensajeLocal, almacenMensajeSesion, claveMensaje);
  if (lm.disponible) datosMensaje = lm.datos;
  const la = leerMensajeArchivoConRespaldo(almacenMensajeLocal, almacenMensajeSesion, claveMensajeArchivo);
  if (la.disponible) datosMensajeArchivo = la.datos;
  const p = estado.pantalla;
  const { caso, jugado, enCurso } = estado.retos.mensaje;
  if (!caso || !(['mensaje', 'portada', 'instrucciones'].includes(p) || (p === 'cargando' && estado.reto === 'mensaje'))) return;
  const registro = partidaMensajeGuardada(estado.archivo, caso.fecha);
  if (!registro) return;
  if (p === 'mensaje' && estado.reto === 'mensaje') {
    const ajena = registro.sesion !== sesionMensaje;
    if (ajena || (registro.estado === 'terminada' && !terminadaMensajeAqui)) {
      despachar({ tipo: 'OTRA_PESTANA', reto: 'mensaje', enCurso: resumenPartidaMensaje(registro) });
    }
    return;
  }
  if (registro.estado === 'terminada') {
    if (!jugado) despachar({ tipo: 'OTRA_PESTANA', reto: 'mensaje' });
  } else if (JSON.stringify(resumenPartidaMensaje(registro)) !== JSON.stringify(enCurso)) {
    despachar({ tipo: 'OTRA_PESTANA', reto: 'mensaje', enCurso: resumenPartidaMensaje(registro) });
  }
}

// ---- Resultado, ya jugado y ficha del reto ----
function crearMiniaturasMensaje(e) {
  const lista = $('resultado-revision');
  lista.replaceChildren();
  const g = t().mensaje;
  for (let i = 0; i < 5; i++) {
    const puntos = e.mensaje.puntos[i] ?? 0;
    const texto = formatearMiles(puntos, e.idioma);
    const li = document.createElement('li');
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'miniatura';
    boton.dataset.accion = 'ver-ficha';
    boton.dataset.prueba = String(i + 1);
    boton.dataset.tramo = tramoPuntos(puntos);
    boton.setAttribute('aria-haspopup', 'dialog');
    const numero = crearSpan('mini-numero', String(i + 1).padStart(2, '0'), false);
    const pts = crearSpan('mini-puntos', texto, false);
    const conPista = e.mensaje.pistaUsada === i;
    const lector = crearSpan('solo-lectores', rellenar(conPista ? g.tira_hecho_pista : g.tira_hecho, { i: i + 1, puntos: texto }), false);
    boton.append(numero, pts, lector);
    for (const hijo of [numero, pts]) hijo.setAttribute('aria-hidden', 'true');
    if (conPista) {
      // Decisión del jugador, no del mensaje: la lupa y el atributo neutro solo dicen que se usó la pista [21.6].
      boton.dataset.pista = 'si';
      boton.append(crearSpan('mini-lupa', undefined, true));
    }
    li.append(boton);
    lista.append(li);
  }
}

function renderResultadoMensaje(e) {
  vaciarResultadoCaja();
  const g = t().mensaje;
  const total = totalMensaje(e.mensaje.puntos);
  $('resultado-sello').textContent = t().resultado.sello_cerrado;
  $('resultado-reto').textContent = etiquetaResultado([nombreReto('mensaje'), rellenar(e.archivo ? g.caso_archivo : g.caso, { n: e.n })]);
  $('resultado-aciertos').textContent = rellenar(g.total, { total: formatearMiles(total, e.idioma) });
  $('resultado-mensaje').textContent = t().tarjeta.frases_mensaje[fraseMensaje(total)];
  $('resultado-racha').textContent = String(datosMensaje.racha);
  $('resultado-mejor-racha').textContent = String(datosMensaje.mejorRacha);
  $('resultado-racha').closest('.cifra').hidden = e.archivo;
  $('resultado-mejor-racha').closest('.cifra').hidden = e.archivo;
  $('resultado-archivo').hidden = !e.archivo;
  $('resultado-proximo').hidden = e.archivo;
  $('resultado-nuevo-caso').hidden = true;
  pintarBotonCasosAnterior('resultado-casos-boton');
  crearMiniaturasMensaje(e);
}

function renderYaJugadoMensaje() {
  const fecha = estado.retos.mensaje.caso?.fecha ?? fechaCarga;
  const partida = partidaMensajeGuardada(estado.archivo, fecha);
  if (!partida) return;
  const archivo = estado.archivo;
  const enCurso = partida.estado !== 'terminada';
  const g = t().mensaje;
  $('ya-jugado-reto').textContent = etiquetaResultado([nombreReto('mensaje'), rellenar(archivo ? g.caso_archivo : g.caso, { n: partida.n })]);
  $('ya-jugado-texto').textContent = enCurso ? t().avisos.otra_pestana : archivo ? t().ya_jugado.texto_archivo : t().ya_jugado.texto;
  for (const id of ['ya-jugado-aciertos', 'ya-jugado-cuadros', 'ya-jugado-racha']) {
    $(id).hidden = enCurso || (archivo && id === 'ya-jugado-racha');
  }
  $('ya-jugado-modo').hidden = true;
  $('ya-jugado-modo').textContent = '';
  $('ya-jugado-codigo').hidden = true;
  $('ya-jugado-codigo').textContent = '';
  $('ya-jugado-archivo').hidden = !archivo || enCurso;
  $('ya-jugado-cuenta-atras').hidden = archivo;
  for (const b of $('pantalla-ya-jugado').querySelectorAll('[data-accion="compartir"]')) b.hidden = enCurso;
  pintarBotonCasosAnterior('ya-jugado-casos-boton', enCurso);
  if (enCurso) return;
  const total = formatearMiles(totalMensaje(partida.puntos), estado.idioma);
  $('ya-jugado-aciertos').textContent = rellenar(g.total, { total });
  const cuadrosEl = $('ya-jugado-cuadros');
  cuadrosEl.textContent = filaMensaje(partida.puntos);
  cuadrosEl.setAttribute('aria-label', rellenar(g.cuadros_etiqueta, { total }));
  if (!archivo) {
    $('ya-jugado-racha').textContent = rellenar(t().final.racha, { racha: calcularRacha(datosMensaje.partidas, fecha) });
  }
}

// Ficha de una casilla del resultado: se descifra ese texto y esa ficha y no se guardan [18.6.4].
async function abrirFichaMensaje(i, opener) {
  if (estado.pantalla !== 'resultado' || estado.reto !== 'mensaje' || fichaAbierta()) return;
  if (!Number.isInteger(i) || i < 0 || i > 4 || !estado.mensaje) return;
  const caso = estado.retos.mensaje.caso;
  if (!caso) return;
  const texto = desofuscarTextoMensaje(caso.textos?.[i], caso.clave, caso.n, i);
  const ficha = desofuscarFichaMensaje(caso.fichas?.[i], caso.clave, caso.n, i);
  const g = t().mensaje;
  const idioma = estado.idioma;
  const respuesta = estado.mensaje.respuestas[i];
  const puntos = estado.mensaje.puntos[i] ?? 0;
  $('ficha-titulo').textContent = rellenar(g.ficha_resultado, { i: i + 1 });
  $('ficha-img').hidden = true;
  $('ficha-afirmacion').hidden = true;
  $('ficha-era').textContent = '';
  $('ficha-confesion-titulo').hidden = true;
  $('ficha-texto').hidden = true;
  vaciarAclaracion($('ficha-aclaracion'), $('ficha-aclaracion-texto'), $('ficha-detalles'));
  const bloque = $('ficha-mensaje');
  bloque.hidden = false;
  if (ficha) {
    const d = textosRevelacion(ficha, respuesta, puntos, null, null, idioma);
    bloque.dataset.verdad = ficha.t === 0 ? 'autentica' : 'generada';
    $('ficha-mensaje-sello').textContent = d.sello;
    $('ficha-mensaje-titulo').textContent = d.titulo;
    $('ficha-mensaje-zona').textContent = d.zona;
    $('ficha-mensaje-zona').hidden = d.zona === '';
    $('ficha-mensaje-nota').textContent = d.nota;
    $('ficha-mensaje-nota').hidden = d.nota === '';
    pintarCredito($('ficha-mensaje-credito'), ficha);
    const traduccion = traduccionDe(ficha, caso.traducciones?.[i], caso.clave, caso.n, i);
    fichaTr = { ficha, traduccion, idioma, vista: false };
    pintarFichaTraduccion();
  }
  const textoRespuesta =
    respuesta?.tipo === 'punto'
      ? rellenar(g.respuesta_punto, {
          lat: formatearCoordenada(respuesta.lat, 'lat', idioma, g.puntos_cardinales),
          lon: formatearCoordenada(respuesta.lon, 'lon', idioma, g.puntos_cardinales)
        })
      : respuesta?.tipo === 'sello'
        ? g.respuesta_sello
        : g.respuesta_ausente;
  $('ficha-mensaje-respuesta').textContent = textoRespuesta;
  $('ficha-mensaje-puntos').textContent = `${formatearMiles(puntos, idioma)} ${g.puntos_etiqueta}`;
  const base = estado.mensaje.pistaUsada === i ? puntosBaseDe(ficha, respuesta) : null;
  const notaPista = $('ficha-mensaje-pista');
  notaPista.textContent = base === null ? '' : rellenar(g.con_pista, { antes: formatearMiles(base, idioma), despues: formatearMiles(puntos, idioma) });
  notaPista.hidden = base === null;
  botonDeFicha = opener ?? null;
  $('ficha').showModal();
  ponerFoco($('ficha-cerrar'));
  if (texto) {
    const mio = ++testigoMensaje;
    await cargarCaraMensaje(texto.fuente, () => mio === testigoMensaje && fichaAbierta());
    if (mio === testigoMensaje && fichaAbierta()) $('ficha-mensaje-texto').textContent = texto.texto;
  } else {
    $('ficha-mensaje-texto').textContent = g.no_disponible;
  }
}

// Traducción de la casilla abierta del resultado: siempre debajo; el estado es local y se borra al cerrar [18c.5.3].
let fichaTr = null;

function pintarFichaTraduccion() {
  const g = t().mensaje;
  const f = fichaTr;
  const st = f ? estadoTraduccion(f.ficha, f.traduccion, f.idioma) : 'nada';
  const vista = st === 'boton' && f.vista;
  const boton = $('ficha-mensaje-traduccion-boton');
  boton.hidden = st !== 'boton';
  boton.setAttribute('aria-expanded', vista ? 'true' : 'false');
  boton.querySelector('.boton-texto').textContent = st === 'boton' ? (vista ? g.ocultar_traduccion : g.ver_traduccion) : '';
  $('ficha-mensaje-traduccion-frase').textContent = vista ? textoTraduccion(f.traduccion, f.idioma) : '';
  if (vista) pintarCreditoTraduccion($('ficha-mensaje-traduccion-credito'), f.traduccion, f.idioma);
  else $('ficha-mensaje-traduccion-credito').replaceChildren();
  $('ficha-mensaje-traduccion').hidden = !vista;
  const nula = $('ficha-mensaje-traduccion-nula');
  nula.textContent = st === 'inventado' ? g.traduccion_inventado : '';
  nula.hidden = nula.textContent === '';
  const aviso = $('ficha-mensaje-traduccion-aviso');
  aviso.textContent = st === 'sin' ? g.sin_traduccion : '';
  aviso.hidden = aviso.textContent === '';
}

function vaciarFichaMensaje() {
  fichaTr = null;
  pintarFichaTraduccion();
  const bloque = $('ficha-mensaje');
  if (!bloque) return;
  bloque.hidden = true;
  bloque.removeAttribute('data-verdad');
  for (const id of ['texto', 'sello', 'titulo', 'zona', 'nota', 'respuesta', 'puntos']) {
    const el = $(`ficha-mensaje-${id}`);
    el.textContent = '';
    el.hidden = false;
  }
  $('ficha-mensaje-pista').textContent = '';
  $('ficha-mensaje-pista').hidden = true;
  $('ficha-mensaje-credito').replaceChildren();
  testigoMensaje++;
  quitarCaraMensaje();
}

// Copia bloqueada en el texto (freno casual, como D-102) [18.4.7, punto 13].
for (const id of ['mensaje-texto', 'ficha-mensaje-texto']) {
  for (const tipo of ['copy', 'cut', 'contextmenu', 'dragstart', 'selectstart']) {
    $(id)?.addEventListener(tipo, (ev) => ev.preventDefault());
  }
}

// El texto vuelve a ajustarse al cambiar el tamaño de la ventana.
window.addEventListener('resize', () => {
  if (estado.pantalla === 'mensaje') programarAjusteFicha();
});

// Cerrar la pestaña o recargar con el mensaje presentado: se apunta la hora, como al ocultarla [18.2.4].
window.addEventListener('pagehide', () => {
  if (ausencia !== null) return; // ya se apuntó al ocultarla: no se acorta la ausencia
  const m = estado.mensaje;
  if (estado.pantalla === 'mensaje' && m?.fase === 'responder' && m.activo) {
    aplicarMensaje(estado.archivo, (d) => registrarSalidaMensaje(d, estado.fecha, Date.now(), sesionMensaje));
  }
});

// ---- Entrada ----
const EVENTOS_ACCION = {
  siguiente: 'SIGUIENTE',
  reintentar: 'REINTENTAR',
  'volver-portada': 'VOLVER_PORTADA',
  'caja-notas': 'CAJA_NOTAS',
  'caja-borrar': 'CAJA_BORRAR',
  'caja-probar': 'CAJA_PROBAR'
};

// Durante una animación de la caja, un toque en la escena o el panel la salta y no hace nada más [15.7.3.4].
app.addEventListener(
  'click',
  (e) => {
    if (estado.pantalla !== 'caja' || !estado.caja || estado.caja.animacion === null) return;
    if (!e.target.closest('#pantalla-caja')) return;
    e.preventDefault();
    e.stopPropagation();
    despachar({ tipo: 'FIN_ANIMACION' });
  },
  true
);

// Con el ratón, las teclas y botones de la caja no se quedan el foco: Enter en un botón hace lo suyo
// (teclaCaja), y quien pulsa con el ratón y luego escribe y da Enter espera probar el código.
app.addEventListener('mousedown', (e) => {
  if (e.button !== 0 || estado.pantalla !== 'caja') return;
  if (e.target.closest('#pantalla-caja .caja-tecla, #pantalla-caja [data-accion^="caja-"]')) e.preventDefault();
});

app.addEventListener('click', (e) => {
  const tecla = e.target.closest('.caja-tecla[data-cifra]');
  if (tecla && app.contains(tecla)) {
    despachar({ tipo: 'CAJA_CIFRA', cifra: tecla.dataset.cifra });
    return;
  }
  const boton = e.target.closest('[data-voto], [data-accion]');
  if (!boton || !app.contains(boton)) return;
  const accion = boton.dataset.accion;
  // Lo desactivado de la barra no actúa [22.3.2].
  if (boton.closest('#barra-juego') && boton.getAttribute('aria-disabled') === 'true') return;
  if (accion === 'abrir-menu') {
    abrirMenu();
    return;
  }
  if (accion === 'cerrar-menu') {
    cerrarMenu(true);
    return;
  }
  if (accion === 'menu-reto') {
    menuReto(boton);
    return;
  }
  if (accion === 'ver-instrucciones') {
    verInstrucciones();
    return;
  }
  if (accion === 'abrir-casos' && boton.id === 'menu-juego-archivo') {
    if (boton.getAttribute('aria-disabled') === 'true') return;
    cerrarMenu(false);
    abrirCasos($('barra-menu'));
    return;
  }
  if (accion === 'abrir-reto') {
    if (boton.getAttribute('aria-disabled') === 'true') return;
    despachar({ tipo: 'ABRIR_RETO', reto: boton.dataset.retoBoton });
    return;
  }
  if (accion === 'idioma') {
    despachar({ tipo: 'CAMBIAR_IDIOMA', idioma: boton.dataset.idioma });
    return;
  }
  if (accion === 'abrir-casos') {
    abrirCasos(boton);
    return;
  }
  if (accion === 'cerrar-casos') {
    cerrarCasos(true);
    return;
  }
  if (accion === 'elegir-caso') {
    elegirCaso(Number(boton.dataset.caso));
    return;
  }
  if (accion === 'empezar') {
    empezar();
    return;
  }
  if (accion === 'compartir') {
    if (estado.pantalla === 'resultado' || estado.pantalla === 'ya-jugado') accionCompartir(boton);
    return;
  }
  if (accion === 'mensaje-acercar' || accion === 'mensaje-alejar') {
    if (estado.pantalla === 'mensaje') (accion === 'mensaje-acercar' ? mapa?.acercar() : mapa?.alejar());
    return;
  }
  if (accion === 'mensaje-sello') {
    despachar({ tipo: 'MENSAJE_SELLO' });
    return;
  }
  if (accion === 'mensaje-pista') {
    pedirPista();
    return;
  }
  if (accion === 'mensaje-traduccion') {
    const m = estado.mensaje;
    if (estado.pantalla !== 'mensaje' || m?.fase !== 'revelacion' || estadoTraduccion(m.ficha, m.traduccion, estado.idioma) !== 'boton') return;
    despachar({ tipo: 'MENSAJE_TRADUCCION' });
    anunciarMensaje(estado.mensaje.verTraduccion ? t().mensaje.anuncio_traduccion : t().mensaje.anuncio_original);
    return;
  }
  if (accion === 'ficha-mensaje-traduccion') {
    if (fichaTr) {
      fichaTr.vista = !fichaTr.vista;
      pintarFichaTraduccion();
    }
    return;
  }
  if (accion === 'mensaje-confirmar') {
    despachar({ tipo: 'MENSAJE_CONFIRMAR', paises });
    return;
  }
  if (accion === 'ver-ficha' && estado.reto === 'mensaje') {
    abrirFichaMensaje(Number(boton.dataset.prueba) - 1, boton);
    return;
  }
  if (accion === 'ver-ficha') {
    abrirFicha(Number(boton.dataset.prueba) - 1, true, boton);
    return;
  }
  if (accion === 'cerrar-ficha') {
    cerrarFicha(true);
    return;
  }
  if (boton.dataset.voto) {
    despachar({ tipo: 'VOTO', voto: boton.dataset.voto });
    return;
  }
  const tipo = EVENTOS_ACCION[accion];
  if (tipo) {
    const desde = estado.pantalla;
    despachar({ tipo });
    // Pasada la medianoche con el resultado o las instrucciones abiertos, la portada recarga el día nuevo [D-145].
    if (tipo === 'VOLVER_PORTADA' && ['resultado', 'instrucciones', 'caja'].includes(desde) && hoy() !== fechaCarga) {
      despachar({ tipo: 'MEDIANOCHE' });
    }
  }
});

app.addEventListener('change', (e) => {
  if (e.target.matches('input[name="modo"], input[name="modo-caja"]')) {
    despachar({ tipo: 'ELEGIR_MODO', modo: e.target.value });
  } else if (modoPrueba && e.target.id === 'selector-prueba-dia') {
    location.assign('?prueba=1&dia=' + e.target.value);
  }
});

document.addEventListener('keydown', (e) => {
  // Con Ctrl, Alt o Meta no se trata ninguna tecla del juego (Ctrl+F y Ctrl+K son del navegador).
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  // Las flechas del mapa sí se repiten al mantenerlas [18.2.3].
  if (e.repeat && !(estado.pantalla === 'mensaje' && e.key.startsWith('Arrow'))) return;
  if (fichaAbierta() || casosAbiertos() || menuAbierto()) return; // con un diálogo abierto no hay atajos (Escape lo cierra de forma nativa)
  if (estado.pantalla === 'mensaje') {
    teclaMensaje(e);
    return;
  }
  if (estado.pantalla === 'caja') {
    teclaCaja(e);
    return;
  }
  if (estado.pantalla === 'caso' && estado.fase === 'pregunta') {
    const voto = votoDeTecla(estado.reto, e.key, estado.idioma);
    if (voto !== null) despachar({ tipo: 'VOTO', voto });
  } else if (estado.pantalla === 'caso' && estado.fase === 'veredicto' && e.key === 'Enter') {
    const foco = document.activeElement;
    if (foco && foco.closest('button, a, summary')) return;
    e.preventDefault();
    despachar({ tipo: 'SIGUIENTE' });
  }
});

// Teclado físico de la caja [15.5.5, DP-136]: cifras (fila y numérico), Retroceso, Enter y N.
const TECLAS_NEUTRAS = new Set(['Tab', 'Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'NumLock', 'Escape']);

function teclaCaja(e) {
  const caja = estado.caja;
  if (!caja) return;
  if (caja.animacion !== null) {
    // Cualquier tecla salta la animación y se consume (no teclea).
    if (TECLAS_NEUTRAS.has(e.key)) return;
    e.preventDefault();
    despachar({ tipo: 'FIN_ANIMACION' });
    return;
  }
  // Teclado numérico con Bloq Num apagado: e.key no es la cifra, pero e.code sí la dice.
  const numerico = /^Numpad([0-9])$/.exec(e.code ?? '');
  if (/^[0-9]$/.test(e.key) || numerico) {
    e.preventDefault();
    despachar({ tipo: 'CAJA_CIFRA', cifra: /^[0-9]$/.test(e.key) ? e.key : numerico[1] });
  } else if (e.key === 'Backspace') {
    e.preventDefault();
    despachar({ tipo: 'CAJA_BORRAR' });
  } else if (e.key === 'Enter') {
    // Sobre un botón (tecla, Notas, Borrar, Volver) o un enlace, Enter hace lo suyo; solo se intercepta
    // con el foco fuera de los controles (body, la pantalla, el título) o en "Probar código" / "Ver resultado".
    const foco = document.activeElement;
    const control = foco?.closest?.('button, a, input, select, textarea, summary, [role="button"]');
    if (control && !control.matches('[data-accion="caja-probar"], [data-accion="siguiente"]')) return;
    e.preventDefault();
    despachar({ tipo: caja.final !== null ? 'SIGUIENTE' : 'CAJA_PROBAR' });
  } else if (e.key === 'n' || e.key === 'N') {
    e.preventDefault();
    despachar({ tipo: 'CAJA_NOTAS' });
  }
}

// La caja ante cambios de otra pestaña [15.6.3]: si toma mi partida o la termina, paso a ya-jugado;
// fuera de la partida, solo se actualiza si está jugada o en curso.
function sincronizarCaja() {
  const lc = leerCajaConRespaldo(almacenLocal, almacenSesion);
  if (lc.disponible) datosCaja = lc.datos;
  const la = leerCajaArchivoConRespaldo(almacenLocal, almacenSesion);
  if (la.disponible) datosCajaArchivo = la.datos;
  const p = estado.pantalla;
  const { caso, jugado, enCurso } = estado.retos.caja;
  if (!caso || !['caja', 'portada', 'instrucciones'].includes(p)) return;
  const registro = partidaCajaGuardada(estado.archivo, caso.fecha);
  if (!registro) return;
  if (p === 'caja' && estado.reto === 'caja') {
    const ajena = registro.sesion !== sesionCaja;
    if (ajena || (registro.estado === 'terminada' && !terminadaCajaAqui)) {
      despachar({ tipo: 'OTRA_PESTANA', reto: 'caja', enCurso: resumenPartidaCaja(registro) });
    }
    return;
  }
  if (registro.estado === 'terminada') {
    if (!jugado) despachar({ tipo: 'OTRA_PESTANA', reto: 'caja' });
  } else if (JSON.stringify(resumenPartidaCaja(registro)) !== JSON.stringify(enCurso)) {
    despachar({ tipo: 'OTRA_PESTANA', reto: 'caja', enCurso: resumenPartidaCaja(registro) });
  }
}

// Relee el almacén y reacciona, por reto, a lo que haya hecho otra pestaña [D-51, D-99].
function sincronizar() {
  const lectura = leer(almacenLocal);
  if (!lectura.disponible) return;
  datos = lectura.datos;
  const lecturaArchivo = leerArchivo(almacenLocal);
  if (lecturaArchivo.disponible) datosArchivo = lecturaArchivo.datos;
  sincronizarCaja();
  sincronizarMensaje();
  const p = estado.pantalla;
  if (p === 'ya-jugado') {
    renderYaJugado();
    return;
  }
  if (!['cuenta-atras', 'caso', 'caja', 'portada', 'instrucciones'].includes(p)) return;
  for (const reto of RETOS_PRUEBAS) {
    const actual = estado.retos[reto];
    if (!actual.caso) continue;
    const registro = partidaGuardada(estado.archivo, reto, actual.caso.fecha);
    if (!registro) continue;
    if (p === 'caso' && reto === estado.reto) {
      // Mi partida: solo cambia si otra pestaña la ha tomado o cerrado.
      if (registro.sesion !== sesion || (registro.estado === 'terminada' && !terminadaAqui)) {
        despachar({ tipo: 'OTRA_PESTANA', reto });
      }
    } else if (!actual.jugado) {
      despachar({ tipo: 'OTRA_PESTANA', reto });
    }
  }
  if (estado.pantalla === 'portada') renderPortada(estado);
}

// Pestaña oculta [D-78, D-115]. Images: sin efecto, el temporizador sigue por reloj.
// Fact or Fake: se apunta el inicio de la ausencia y se mide al volver, sin temporizadores.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    if (estado.pantalla === 'cuenta-atras') detenerCuentaAtras();
    if (
      ausencia === null &&
      estado.reto === 'afirmaciones' &&
      estado.pantalla === 'caso' &&
      estado.fase === 'pregunta' &&
      estado.activo
    ) {
      ausencia = { perf: performance.now(), fecha: Date.now(), indice: estado.indice };
    }
    // Mensaje interceptado: además se apunta la salida en el almacén, por si la pestaña se cierra oculta [18.2.4].
    if (
      ausencia === null &&
      estado.reto === 'mensaje' &&
      estado.pantalla === 'mensaje' &&
      estado.mensaje?.fase === 'responder' &&
      estado.mensaje.activo
    ) {
      ausencia = { perf: performance.now(), fecha: Date.now(), indice: estado.mensaje.indice };
      const { fecha: salida } = ausencia;
      const fechaCaso = estado.fecha;
      aplicarMensaje(estado.archivo, (d) => registrarSalidaMensaje(d, fechaCaso, salida, sesionMensaje));
    }
    return;
  }
  // Primero la ausencia (y su guardado); después, lo demás.
  if (ausencia !== null) {
    const inicio = ausencia;
    ausencia = null;
    const ocultoMs = medirOculta(inicio, { perf: performance.now(), fecha: Date.now() });
    despachar({ tipo: 'VOLVIO', ocultoMs, indice: inicio.indice });
    if (estado.pantalla === 'mensaje' && estado.mensaje?.fase === 'responder') {
      const fechaCaso = estado.fecha;
      aplicarMensaje(estado.archivo, (d) => limpiarSalidaMensaje(d, fechaCaso, sesionMensaje));
    }
  }
  if (['portada', 'instrucciones', 'ya-jugado', 'sin-casos'].includes(estado.pantalla) && hoy() !== fechaCarga) {
    despachar({ tipo: 'MEDIANOCHE' });
    return;
  }
  sincronizar();
  if (estado.pantalla === 'cuenta-atras') {
    iniciarCuentaAtras(); // se reinicia desde 3 [D-07, DP-29]
  } else if (temporizador && temporizador.activo()) {
    temporizador.comprobar(); // si el tiempo ya se agotó, sella en el acto
  }
});

if (!enMemoria || prueba) {
  window.addEventListener('storage', (e) => {
    // En la prueba local solo existen las dos claves de prueba de los mensajes [18.1.2].
    const claves = prueba ? [claveMensaje, claveMensajeArchivo] : [CLAVE, CLAVE_ARCHIVO, CLAVE_CAJA, CLAVE_CAJA_ARCHIVO, claveMensaje, claveMensajeArchivo];
    if (e.key !== null && !claves.includes(e.key)) return;
    sincronizar();
  });
}

// ---- Lista de casos de un reto: dialog#casos [16.5.3] ----
let focoAlCerrarCasos = true;

function casosAbiertos() {
  return $('casos').open;
}

function textoEstadoLista(situacion, aciertos) {
  const c = t().casos;
  if (situacion === 'jugado') return rellenar(c.estado_jugado, { aciertos });
  if (situacion === 'curso') return c.estado_en_curso;
  if (situacion === 'sin-caso') return c.estado_sin_caso;
  return c.estado_sin_jugar;
}

// Estado de un reto en una fila: lo guardado manda; sin partida, depende de si ese día tiene caso.
function situacionDeFila(fila, reto) {
  const disponible = reto === 'imagenes' ? fila.imagenes : fila.afirmaciones;
  const dia = partidaDe(datos, reto, fila.fecha);
  const archivo = partidaDe(datosArchivo, reto, fila.fecha);
  const lista = estadoEnLista(dia, archivo);
  let situacion = lista.situacion;
  // Hoy en curso en identifaiit.v3 sigue en curso (solo los días pasados cuentan como jugados).
  if (fila.hoy && dia?.estado === 'en_curso') situacion = 'curso';
  if (situacion === 'pendiente' && disponible === false) situacion = 'sin-caso';
  return { situacion, aciertos: lista.aciertos };
}

// Estado de la caja en una fila [15.7.5]: lo guardado manda; sin partida, si ese día tiene caja.
function textoCajaFila(fila) {
  const dia = datosCaja?.partidas?.[fila.fecha] ?? null;
  const archivo = datosCajaArchivo?.partidas?.[fila.fecha] ?? null;
  const lista = estadoEnListaCaja(dia, archivo);
  let situacion = lista.situacion;
  if (situacion === 'pendiente' && fila.caja === false) situacion = 'sin-caso';
  const c = t().casos;
  let texto;
  if (situacion === 'jugado') {
    texto = rellenar(lista.final === 'abierta' ? c.estado_caja_abierta : c.estado_caja_bloqueada, { usados: lista.usados, max: lista.max });
  } else {
    texto = textoEstadoLista(situacion, null);
  }
  return { situacion, texto };
}

function crearFila(fila) {
  const reto = retoLista ?? estado.reto;
  const deCaja = reto === 'caja';
  const deMensaje = reto === 'mensaje';
  const li = document.createElement('li');
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'caso-fila';
  boton.dataset.accion = 'elegir-caso';
  boton.dataset.caso = String(fila.n);
  if (fila.n === (pedido?.n ?? nHoyDe(reto))) boton.setAttribute('aria-current', 'true');
  const cabecera = crearSpan('caso-fila-cabecera', undefined, false);
  const numero = deCaja
    ? rellenar(t().caja.caso, { n: fila.n })
    : deMensaje
      ? rellenar(t().mensaje.caso, { n: fila.n })
      : rellenar(t().portada.etiqueta_caso, { n: fila.n });
  cabecera.append(crearSpan('caso-fila-numero', numero, false));
  if (fila.hoy) cabecera.append(crearSpan('caso-fila-hoy', t().casos.hoy, false));
  cabecera.append(crearSpan('caso-fila-fecha', formatearFecha(fila.fecha, estado.idioma), false));
  const tema = crearSpan('caso-fila-tema', deCaja || deMensaje ? '' : (fila.tema?.[estado.idioma] ?? ''), false);
  if (deCaja || deMensaje || !fila.tema) tema.hidden = true;
  const estados = crearSpan('caso-fila-estados', undefined, false);
  let situacion;
  let textoEstado;
  if (deCaja) {
    ({ situacion, texto: textoEstado } = textoCajaFila(fila));
  } else if (deMensaje) {
    const l = estadoEnListaMensaje(datosMensaje?.partidas?.[fila.fecha] ?? null, datosMensajeArchivo?.partidas?.[fila.fecha] ?? null);
    situacion = l.situacion;
    textoEstado =
      l.situacion === 'jugado'
        ? rellenar(t().casos.estado_mensaje_jugado, { total: formatearMiles(l.total, estado.idioma) })
        : l.situacion === 'curso'
          ? t().casos.estado_en_curso
          : t().casos.estado_sin_jugar;
  } else {
    const s = situacionDeFila(fila, reto);
    situacion = s.situacion;
    textoEstado = textoEstadoLista(s.situacion, s.aciertos);
  }
  const span = crearSpan('caso-fila-estado', rellenar(t().casos.estado_reto, { reto: nombreReto(reto), estado: textoEstado }), false);
  span.dataset.retoFila = reto;
  span.dataset.situacion = situacion;
  estados.append(span);
  boton.append(cabecera, tema, estados);
  li.append(boton);
  return li;
}

// Lista pequeña anclada al botón que la abrió (borde derecho, debajo; ancho >= 600 y alto >= 500), u hoja inferior [R22].
// Se llama con el diálogo ya abierto, para medir su ancho.
function posicionarCasos() {
  const dialogo = $('casos');
  if (window.innerWidth >= 600 && window.innerHeight >= 500 && botonCasos) {
    const rect = botonCasos.getBoundingClientRect();
    const ancho = dialogo.getBoundingClientRect().width || Math.min(448, window.innerWidth - 32);
    const izquierda = Math.max(16, Math.min(rect.right - ancho, window.innerWidth - ancho - 16));
    // Si no cabe debajo del botón, sube lo justo para caber entera.
    const arriba = rect.bottom + 4 + 240 <= window.innerHeight ? rect.bottom + 4 : Math.max(16, window.innerHeight - 256);
    dialogo.style.setProperty('--casos-arriba', `${Math.round(arriba)}px`);
    dialogo.style.setProperty('--casos-izquierda', `${Math.round(izquierda)}px`);
  } else {
    dialogo.style.removeProperty('--casos-arriba');
    dialogo.style.removeProperty('--casos-izquierda');
  }
}

function abrirCasos(boton) {
  if (!PANTALLAS_CASOS.includes(estado.pantalla) || modoPrueba || casosAbiertos() || !calendario) return;
  // Desde la portada manda el juego de la tarjeta; en las demás pantallas, el reto abierto.
  const deTarjeta = estado.pantalla === 'portada' ? boton?.dataset.reto : undefined;
  if (estado.pantalla === 'portada' && !RETOS.includes(deTarjeta)) return;
  const reto = deTarjeta ?? estado.reto;
  retoLista = reto;
  const deCaja = reto === 'caja';
  const deMensaje = reto === 'mensaje';
  const filas = deMensaje
    ? listaDeMensajes({ nHoy: nHoyMensaje, lanzamiento: lanzamientoMensaje })
    : deCaja
      ? listaDeCajas({ caja: cajaMesCargado, nHoy: nHoyCaja })
      : listaDeCasos({ calendario, afirmaciones: mesCargado, nHoy: nHoyCasos });
  botonCasos = boton ?? null;
  $('casos').dataset.reto = reto;
  poner('casos-titulo', deMensaje ? t().casos.titulo_mensaje : deCaja ? t().casos.titulo_caja : t().casos.titulo);
  poner('casos-vacia', deMensaje ? t().casos.vacia_mensaje : deCaja ? t().casos.vacia_caja : t().casos.vacia);
  $('casos-lista').replaceChildren(...filas.map(crearFila));
  $('casos-vacia').hidden = filas.length > 1;
  $('casos').showModal();
  posicionarCasos();
  botonCasos?.setAttribute('aria-expanded', 'true');
  ponerFoco($('casos-lista').querySelector('[aria-current]') ?? $('casos-lista').querySelector('.caso-fila'));
}

// conFoco: devolver el foco al botón que la abrió; false cuando cambia el contexto (lo pone la pantalla nueva).
function cerrarCasos(conFoco = true) {
  focoAlCerrarCasos = conFoco;
  if (casosAbiertos()) $('casos').close();
}

$('casos').addEventListener('close', () => {
  const opener = botonCasos;
  botonCasos = null;
  retoLista = null;
  opener?.setAttribute('aria-expanded', 'false');
  $('casos-lista').replaceChildren();
  const conFoco = focoAlCerrarCasos;
  focoAlCerrarCasos = true;
  if (conFoco && opener && PANTALLAS_CASOS.includes(estado.pantalla)) {
    ponerFoco(opener);
    // WebKit aún trata el fondo como inerte durante el evento close: se repite en el siguiente fotograma.
    requestAnimationFrame(() => {
      if (!casosAbiertos() && document.activeElement === document.body) ponerFoco(opener);
    });
  }
});

// El diálogo no tiene relleno: solo el fondo da este target.
$('casos').addEventListener('click', (ev) => {
  if (ev.target === $('casos')) cerrarCasos(true);
});

$('casos').addEventListener('keydown', (ev) => {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(ev.key)) return;
  const filas = [...$('casos-lista').querySelectorAll('.caso-fila')];
  if (filas.length === 0) return;
  const i = filas.indexOf(document.activeElement);
  let destino;
  if (ev.key === 'Home') destino = 0;
  else if (ev.key === 'End') destino = filas.length - 1;
  else if (ev.key === 'ArrowDown') destino = i < 0 ? 0 : Math.min(filas.length - 1, i + 1);
  else destino = i < 0 ? 0 : Math.max(0, i - 1);
  ev.preventDefault();
  ponerFoco(filas[destino]);
});

window.addEventListener('resize', () => {
  if (casosAbiertos()) posicionarCasos();
});

// Elegir un caso de la lista del reto abierto o volver a hoy (n >= nHoy de su serie) [16.3.4, 12.9].
function elegirCaso(n) {
  if (!PANTALLAS_CASOS.includes(estado.pantalla) || !Number.isInteger(n) || n < 1) return;
  const reto = retoLista ?? estado.reto;
  const nHoySerie = nHoyDe(reto);
  const destino = nHoySerie !== null && n >= nHoySerie ? null : { reto, n };
  if (mismoPedido(destino, pedido)) {
    // Ya es el caso cargado. Desde la portada, el de hoy entra en el reto como la tarjeta [3.5b].
    if (estado.pantalla === 'portada' && estado.retos[reto]?.caso) {
      cerrarCasos(false);
      despachar({ tipo: 'ABRIR_RETO', reto });
      return;
    }
    cerrarCasos(true);
    return;
  }
  cerrarCasos(false);
  if (destino === null) historia('replaceState', null);
  else historia(pedido === null ? 'pushState' : 'replaceState', destino);
  pedido = destino;
  abrir = reto;
  despachar({ tipo: 'ELEGIR_CASO', reto, n: destino?.n ?? null });
}

// Atrás y Adelante [12.9]: vuelve a hoy o al caso de la entrada, sin recargar la página.
window.addEventListener('popstate', (ev) => {
  if (modoPrueba) return;
  const p = estado.pantalla;
  const enPartida = ['cuenta-atras', 'caso', 'caja', 'cargando'].includes(p) || (p === 'error' && estado.error === 'imagenes');
  if (enPartida) {
    // La partida en curso no se abandona: se restaura la dirección del caso cargado.
    historia('pushState', pedido);
    return;
  }
  const st = ev.state;
  const deEstado = st && typeof st.reto === 'string' && Number.isInteger(st.caso) ? { reto: st.reto, n: st.caso } : null;
  const candidato = deEstado ?? leerPedido(location.search);
  const valido = candidato !== null && pedidoValido(candidato, nHoyDe(candidato.reto));
  const destino = valido ? candidato : null;
  // Deja la dirección en el idioma activo y sin reto ni caso erróneos.
  const url = direccion(destino);
  if (url !== location.href) {
    try {
      history.replaceState({ reto: destino?.reto ?? null, caso: destino?.n ?? null }, '', url);
    } catch {
      // sin historial
    }
  }
  if (mismoPedido(destino, pedido)) return;
  cerrarCasos(false);
  pedido = destino;
  abrir = null; // con un pedido, cargarDia abre su reto; sin él, la portada de hoy
  if (p === 'portada' || PANTALLAS_CASOS.includes(p)) despachar({ tipo: 'ELEGIR_CASO', reto: destino?.reto ?? estado.reto, n: destino?.n ?? null });
  else if (p === 'error') despachar({ tipo: 'REINTENTAR' });
  else if (p === 'iniciando') cargarDia();
  else despachar({ tipo: 'MEDIANOCHE' });
});

// ---- Idioma [D-154, 10.4.3] ----
// La dirección manda: el selector cambia /en/ <-> /es/ sin recargar ni añadir entrada al historial.
function cambiarDireccion(idioma) {
  try {
    const url = urlDeIdioma(location.href, idioma);
    if (url !== null) history.replaceState(history.state, '', url);
  } catch {
    // sin historial: no pasa nada
  }
}

// title, meta description y href de los a[data-enlace] en el idioma activo (relativos a la carpeta del idioma).
function pintarCabeceraYEnlaces(idioma) {
  document.title = TEXTOS[idioma].seo.titulo_juego;
  const descripcion = document.querySelector('meta[name="description"]');
  if (descripcion) descripcion.setAttribute('content', LANZAMIENTOS.mensaje !== undefined ? TEXTOS[idioma].seo.descripcion_juego_mensaje : TEXTOS[idioma].seo.descripcion_juego);
  for (const a of document.querySelectorAll('a[data-enlace]')) {
    const ruta = RUTAS[idioma][a.dataset.enlace];
    if (typeof ruta === 'string') a.setAttribute('href', ruta === '' ? './' : ruta);
  }
  // Enlace a la guía: una versión por idioma en el HTML generado (su dirección no está en js/); solo se ve la del idioma activo.
  for (const a of document.querySelectorAll('#portada-enlaces a[hreflang]')) a.hidden = a.lang !== idioma;
}

// noindex dinámico [10.7.5, DP-83]: lo pone o lo quita según el modo y la pantalla.
function actualizarRobots(e) {
  const quiere = debeNoIndexar({ modoPrueba, previsualizacion: fechaFija !== null || prueba !== null, pantalla: e.pantalla });
  const actual = document.head.querySelector('meta[name="robots"]');
  if (quiere && !actual) {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex';
    document.head.append(meta);
  } else if (!quiere && actual) {
    actual.remove();
  }
}

function rellenarTextos() {
  for (const el of document.querySelectorAll('[data-texto]')) {
    const valor = texto(el.dataset.texto);
    if (typeof valor === 'string') el.textContent = valor;
  }
  for (const el of document.querySelectorAll('[data-texto-aria]')) {
    const valor = texto(el.dataset.textoAria);
    if (typeof valor === 'string') el.setAttribute('aria-label', valor);
  }
}

// aria-pressed de las dos instancias del selector (portada e instrucciones).
function actualizarSelectorIdioma(idioma) {
  for (const boton of document.querySelectorAll('[data-accion="idioma"]')) {
    boton.setAttribute('aria-pressed', boton.dataset.idioma === idioma ? 'true' : 'false');
  }
}

// Texto estático de la portada [20.5.2 punto 5, D-404]: si su lang no es el del idioma, intercambia sus nodos con los
// del template del otro idioma. Solo mueve lo que escribió el generador; nunca escribe texto.
function intercambiarTextoPortada(idioma) {
  const seccion = $('portada-texto');
  const otro = $('portada-texto-otro');
  if (!seccion || !otro?.content || seccion.lang === idioma) return;
  const fuera = [...seccion.childNodes];
  const dentro = [...otro.content.childNodes];
  seccion.replaceChildren(...dentro);
  otro.content.replaceChildren(...fuera);
  const lang = seccion.lang;
  seccion.lang = otro.lang;
  otro.lang = lang;
}

// Todo lo que depende del idioma y no se repinta con la pantalla (la pantalla la repinta render).
function aplicarIdioma() {
  document.documentElement.lang = estado.idioma;
  rellenarTextos();
  actualizarSelectorIdioma(estado.idioma);
  pintarCabeceraYEnlaces(estado.idioma);
  intercambiarTextoPortada(estado.idioma);
  pintarAvisosFecha();
  pintarSelectorPrueba();
}

// ---- Arranque ----
function arrancar() {
  const lectura = leerConRespaldo(almacenLocal, almacenSesion);
  datos = lectura.datos;
  marcarAlmacen(lectura.disponible);
  datosArchivo = leerArchivoConRespaldo(almacenLocal, almacenSesion).datos;
  datosCaja = leerCajaConRespaldo(almacenLocal, almacenSesion).datos;
  datosCajaArchivo = leerCajaArchivoConRespaldo(almacenLocal, almacenSesion).datos;
  datosMensaje = leerMensajeConRespaldo(almacenMensajeLocal, almacenMensajeSesion, claveMensaje).datos;
  datosMensajeArchivo = leerMensajeArchivoConRespaldo(almacenMensajeLocal, almacenMensajeSesion, claveMensajeArchivo).datos;
  sesionCaja = sesionAleatoria();
  sesionMensaje = sesionAleatoria();
  // Manda la dirección (<html lang> lo pone el generador) [10.3, 10.4.4]. Visitar una dirección no cambia la preferencia.
  const idiomaPagina = idiomaValido(document.documentElement.lang) ? document.documentElement.lang : 'en';
  const lang = decidirLangEnPagina({ idiomaPagina, search: location.search, href: location.href });
  if (lang.guardar !== null) guardarIdioma(almacenIdioma(), lang.guardar);
  if (lang.accion === 'redirigir') {
    location.replace(lang.url);
    return; // el arranque se detiene: la otra dirección arranca por su cuenta
  }
  if (lang.accion === 'quitar') {
    try {
      history.replaceState(history.state, '', lang.url);
    } catch {
      // sin historial: no pasa nada
    }
  }
  const idioma = idiomaPagina;
  // ?reto=R&caso=N provisional: cargarDia lo valida contra el día de hoy [16.3.1]. En modo prueba se ignora.
  pedido = modoPrueba ? null : leerPedido(location.search);
  // estadoInicial valida modo, reto e idioma y usa los de por defecto si no valen.
  estado = estadoInicial({ modo: datos.ajustes.modo, modoCaja: datosCaja.ajustes.modo, reto: datos.ajustes.reto, idioma });
  // Los textos se pintan antes de mostrar ninguna pantalla: nunca se ven los del otro idioma.
  aplicarIdioma();
  app.dataset.modo = estado.modo;
  app.dataset.reto = estado.reto;
  actualizarRobots(estado);
  app.dataset.pantalla = 'iniciando';
  cargarDia();
  armarVigia();
}

arrancar();
