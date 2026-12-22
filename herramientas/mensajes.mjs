// Mensaje interceptado (spec 17.6 y 21): npm run mensajes. La consola nunca muestra textos, idiomas, zonas ni centros de pista.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import {
  ARCHIVOS_FIJOS,
  descargar,
  leerDescarga,
  leerManifiesto,
  leerIndiceUdhr,
  listaUdhr,
  leerTerritorios,
  leerAlias,
  leerGlottolog,
  leerGeoJson,
  leerNombresCldr,
  leerJson
} from './mensajes-fuentes.mjs';
import { leerLocales, archivosNombres, indicesNombres, leerGentilicios, LOCALES_CLDR } from './mensajes-nombres.mjs';
import { descargarTatoeba, listadosDe, listaArchivos, rutaTatoeba, rutaEnlaces, REVISIONES, SUFIJOS } from './mensajes-tatoeba-descargas.mjs';
import { mapaDestino } from './mensajes-traduccion.mjs';
import { leerFrases, leerIdsValidos, leerEnlaces, leerRevisiones } from './mensajes-tatoeba.mjs';
import { FUENTES_NOTO, listaNoto, puntosDeCmap, textoCubierto } from './mensajes-fuentes-noto.mjs';
import { construirMapa, textoMapa, MAPA_MAX_BYTES } from './mensajes-mapa.mjs';
import { construirBanco, construirBancoTatoeba, resumenBanco, FUENTE_UDHR } from './mensajes-banco.mjs';
import { seleccionarDias } from './mensajes-seleccion.mjs';
import { informeTraducciones, lineasInforme } from './mensajes-informe.mjs';
import {
  construirPropuesta,
  descartar,
  publicar,
  leerPublicados,
  historial,
  ultimoNumeroDelCalendario,
  idsOcupados,
  semillaNueva,
  diasOfuscados,
  escribirLote,
  leerRetirables,
  usosRehacer,
  comprobarRehacer,
  publicarRehecho
} from './mensajes-propuesta.mjs';
import { paginaRevision, recuentoDia, LISTA_REVISION_MENSAJES } from './mensajes-revision.mjs';
import { validarMapa } from '../js/mensaje.js';
import { fechaMadrid } from '../js/diario.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const rutas = (raiz = RAIZ) => {
  const privado = path.join(raiz, 'privado', 'mensajes');
  return {
    privado,
    descargas: path.join(privado, 'descargas'),
    banco: path.join(privado, 'banco.json'),
    anterior: path.join(privado, 'banco.anterior.json'),
    ajustes: path.join(privado, 'ajustes.json'),
    propuesta: path.join(privado, 'propuesta.json'),
    fuentesPropuesta: path.join(privado, 'propuesta'),
    mapa: path.join(raiz, 'data', 'mapa.json'),
    mensajes: path.join(raiz, 'data', 'mensajes'),
    revision: path.join(raiz, 'capturas', 'mensajes'),
    ejemplo: path.join(raiz, 'capturas', 'mensajes', 'ejemplo')
  };
};

export async function ordenDescargar({ raiz = RAIZ, pedir, pausaMs, extra = listaNoto() } = {}) {
  const { descargas } = rutas(raiz);
  const opciones = { pedir, pausaMs };
  const sinUdhr = Object.entries(ARCHIVOS_FIJOS).filter(([r]) => FUENTE_UDHR || !r.startsWith('udhr/'));
  const fijos = await descargar(descargas, { ...Object.fromEntries(sinUdhr), ...extra }, opciones);
  // Nombres de idiomas y países en todas las lenguas de CLDR (17.5.3).
  const locales = leerLocales(leerDescarga(descargas, LOCALES_CLDR).toString('utf8'));
  const nombres = await descargar(descargas, archivosNombres(locales), opciones);
  fijos.nuevos += nombres.nuevos;
  fijos.repetidos += nombres.repetidos;
  let textos;
  if (FUENTE_UDHR) {
    const indice = leerIndiceUdhr(leerDescarga(descargas, 'udhr/index.xml').toString('utf8'));
    textos = await descargar(descargas, listaUdhr(indice), opciones);
  } else textos = await descargarTatoeba(descargas, opciones);
  return { nuevos: fijos.nuevos + textos.nuevos, repetidos: fijos.repetidos + textos.repetidos };
}

// Cobertura de las fuentes descargadas, leída una sola vez por archivo.
export function coberturaNoto(descargas, manifiesto = leerManifiesto(descargas)) {
  const cache = new Map();
  const puntos = (alfabeto) => {
    const { archivo } = FUENTES_NOTO[alfabeto];
    if (!cache.has(archivo)) cache.set(archivo, puntosDeCmap(leerDescarga(descargas, archivo, manifiesto)));
    return cache.get(archivo);
  };
  return { cubre: (alfabeto, texto) => textoCubierto(texto, puntos(alfabeto)) };
}

export const hayDiasPublicados = (dir) => fs.existsSync(dir) && fs.readdirSync(dir).some((f) => /^\d+\.json$/.test(f));

const lf = (s) => s.replace(/\r\n?/g, '\n');

export function escribirMapa(r, mapa, forzado = false) {
  if (!validarMapa(mapa)) throw new Error('El mapa generado no es válido; no se escribe.');
  const texto = textoMapa(mapa);
  if (fs.existsSync(r.mapa) && lf(fs.readFileSync(r.mapa, 'utf8')) === texto) return 'sin cambios';
  if (fs.existsSync(r.mapa) && hayDiasPublicados(r.mensajes) && !forzado) {
    throw new Error('data/mapa.json cambiaría y ya hay mensajes publicados (cambiaría su puntuación). Con una decisión registrada: --banco --mapa-forzado.');
  }
  fs.mkdirSync(path.dirname(r.mapa), { recursive: true });
  fs.writeFileSync(r.mapa, texto);
  return 'escrito';
}

// Lector de las frases de cada idioma a partir de las descargas (cada archivo se comprueba contra el manifiesto).
function lectorTatoeba(descargas, manifiesto) {
  const listados = listadosDe(descargas, manifiesto);
  const disponibles = listaArchivos(listados);
  const archivo = (r) => {
    leerDescarga(descargas, r, manifiesto);
    return path.join(descargas, ...r.split('/'));
  };
  const dudosas = leerRevisiones(archivo(REVISIONES));
  const nombres = { sentences_detailed: 'detallado', sentences_base: 'base', sentences_CC0: 'cc0', tags: 'etiquetas', user_languages: 'niveles' };
  const rutasDe = (iso) => {
    if (!Object.hasOwn(disponibles, rutaTatoeba(iso, 'sentences_detailed'))) return null;
    const de = {};
    for (const sufijo of SUFIJOS) if (Object.hasOwn(disponibles, rutaTatoeba(iso, sufijo))) de[nombres[sufijo]] = archivo(rutaTatoeba(iso, sufijo));
    return de;
  };
  return {
    codigos: [...listados.keys()],
    leerFrases(iso, contar) {
      const de = rutasDe(iso);
      return de ? leerFrases(de, iso, { dudosas, contar }) : null;
    },
    traduccion: fuenteTraducciones({ rutasDe, enlace: (origen, destino) => (Object.hasOwn(disponibles, rutaEnlaces(origen, destino)) ? archivo(rutaEnlaces(origen, destino)) : null), dudosas })
  };
}

// Primer índice de `ids` (ordenado) con valor >= x.
function primero(ids, x) {
  let a = 0;
  let b = ids.length;
  while (a < b) {
    const m = (a + b) >>> 1;
    if (ids[m] < x) a = m + 1;
    else b = m;
  }
  return a;
}

// Fuente de traducciones (18c.1.5) con memoria acotada: las frases de destino válidas de eng y spa (con su texto), los ids de
// las frases intermedias válidas de cada pivote (listas ordenadas de enteros) y los enlaces pivote -> destino como pares
// ordenados; los enlaces de cada idioma se leen de uno en uno.
export function fuenteTraducciones({ rutasDe, enlace, dudosas }) {
  const destinos = new Map();
  const intermedias = new Map();
  const saltos = new Map();
  const destino = (T) => {
    if (!destinos.has(T)) {
      const de = rutasDe(T);
      destinos.set(T, de ? mapaDestino(leerFrases(de, T, { dudosas })) : new Map());
    }
    return destinos.get(T);
  };
  const idsDe = (X) => {
    if (!intermedias.has(X)) {
      const de = rutasDe(X);
      intermedias.set(X, de ? leerIdsValidos(de, X, { dudosas }) : new Uint32Array(0));
    }
    return intermedias.get(X);
  };
  const intermedia = (X, id) => {
    const ids = idsDe(X);
    const k = primero(ids, id);
    return k < ids.length && ids[k] === id;
  };
  const paresDe = (X, T) => {
    const clave = `${X}-${T}`;
    if (!saltos.has(clave)) {
      const ruta = enlace(X, T);
      const validos = destino(T);
      const xs = [];
      const ts = [];
      if (ruta) {
        for (const [x, t] of leerEnlaces(ruta, clave)) {
          if (validos.has(t) && intermedia(X, x)) {
            xs.push(x);
            ts.push(t);
          }
        }
      }
      const orden = Uint32Array.from(xs.keys()).sort((a, b) => xs[a] - xs[b] || ts[a] - ts[b]);
      saltos.set(clave, { xs: Uint32Array.from(orden, (k) => xs[k]), ts: Uint32Array.from(orden, (k) => ts[k]) });
    }
    return saltos.get(clave);
  };
  return {
    destino,
    intermedia,
    saltos(X, T, x) {
      const { xs, ts } = paresDe(X, T);
      const salida = [];
      for (let k = primero(xs, x); k < xs.length && xs[k] === x; k++) salida.push(ts[k]);
      return salida;
    },
    enlaces(L, X, ids) {
      const mapa = new Map();
      const ruta = enlace(L, X);
      if (!ruta) return mapa;
      for (const [s, y] of leerEnlaces(ruta, `${L}-${X}`)) {
        if (!ids.has(s)) continue;
        const lista = mapa.get(s);
        if (lista) lista.push(y);
        else mapa.set(s, [y]);
      }
      return mapa;
    }
  };
}

export function ordenBanco({ raiz = RAIZ, forzado = false, fecha = new Date().toISOString().slice(0, 10) } = {}) {
  const r = rutas(raiz);
  const manifiesto = leerManifiesto(r.descargas);
  const leer = (f) => leerDescarga(r.descargas, f, manifiesto).toString('utf8');
  const { mapa, descartadas } = construirMapa(leerGeoJson(leer('naturalearth/ne_10m_admin_0_countries.geojson')));
  const ajustes = fs.existsSync(r.ajustes) ? leerJson(fs.readFileSync(r.ajustes, 'utf8'), 'ajustes.json') : {};
  const anterior = fs.existsSync(r.banco) ? leerJson(fs.readFileSync(r.banco, 'utf8'), 'banco.json') : null;
  const cobertura = coberturaNoto(r.descargas, manifiesto);
  const comun = {
    territorios: leerTerritorios(leer('cldr/territoryInfo.json')),
    alias: leerAlias(leer('cldr/aliases.json')),
    glottolog: leerGlottolog(leer('glottolog/languages.csv')),
    nombres: { en: leerNombresCldr(leer('cldr/languages_en.json'), 'en'), es: leerNombresCldr(leer('cldr/languages_es.json'), 'es') },
    nombresCldr: FUENTE_UDHR ? null : indicesNombres(leer, leerLocales(leer(LOCALES_CLDR))),
    gentilicios: FUENTE_UDHR ? null : leerGentilicios(leer('wikidata/gentilicios.json')),
    paisesMapa: new Set(Object.keys(mapa.paises)),
    ajustes,
    fuentes: cobertura,
    anterior,
    fecha,
    manifiesto: createHash('sha256').update(fs.readFileSync(path.join(r.descargas, 'manifiesto.json'))).digest('hex')
  };
  const banco = FUENTE_UDHR
    ? construirBanco({ ...comun, indice: leerIndiceUdhr(leer('udhr/index.xml')), leerUdhr: (f) => leer(`udhr/udhr_${f}.xml`) })
    : construirBancoTatoeba({ ...comun, ...lectorTatoeba(r.descargas, manifiesto) });
  const estadoMapa = escribirMapa(r, mapa, forzado);
  if (anterior) fs.copyFileSync(r.banco, r.anterior);
  fs.writeFileSync(r.banco, JSON.stringify(banco) + '\n');
  const bytes = Buffer.byteLength(textoMapa(mapa));
  const mensajes = [
    `data/mapa.json: ${estadoMapa}, ${Object.keys(mapa.paises).length} países, ${Math.round(bytes / 1024)} KB (${descartadas.length} entidades de Natural Earth sin código descartadas).`,
    ...resumenBanco(banco)
  ];
  if (bytes > MAPA_MAX_BYTES) mensajes.push('AVISO: el mapa supera los 600 KB: sube la tolerancia y regístralo.');
  return { banco, mensajes };
}

// ---------- Propuesta, revisión y publicación ----------

function leerBanco(r) {
  if (!fs.existsSync(r.banco)) throw new Error('No hay banco: ejecuta npm run mensajes -- --descargar y -- --banco.');
  const banco = leerJson(fs.readFileSync(r.banco, 'utf8'), 'banco.json');
  if (banco.version !== 1 || !banco.idiomas) throw new Error('privado/mensajes/banco.json no es válido.');
  if (banco.fuente_textos === 'tatoeba' && !banco.traducciones) throw new Error('El banco no tiene traducciones: ejecuta npm run mensajes -- --banco.');
  return banco;
}

// Fuentes Noto descargadas: cobertura y bytes. En las pruebas se sustituye por `opciones.noto`.
function notoDe(r, noto) {
  if (noto) return noto;
  const manifiesto = leerManifiesto(r.descargas);
  return {
    ...coberturaNoto(r.descargas, manifiesto),
    leer: (alfabeto) => leerDescarga(r.descargas, FUENTES_NOTO[alfabeto].archivo, manifiesto),
    licencia: () => leerDescarga(r.descargas, 'noto/LICENSE', manifiesto).toString('utf8')
  };
}

const leerMapa = (r) => {
  if (!fs.existsSync(r.mapa)) throw new Error('Falta data/mapa.json: ejecuta npm run mensajes -- --banco.');
  return leerJson(fs.readFileSync(r.mapa, 'utf8'), 'mapa.json');
};

const borrarFuentes = (dir) => {
  if (!fs.existsSync(dir)) return;
  for (const f of fs.readdirSync(dir)) if (/^[a-z0-9]{10}\.woff2$/.test(f)) fs.rmSync(path.join(dir, f));
};

function escribirPropuesta(carpeta, rutaPropuesta, propuesta, banco, mapa, dirFuentes, ejemplo) {
  fs.mkdirSync(carpeta, { recursive: true });
  const html = paginaRevision({ propuesta, banco, mapa, ejemplo, leerFuente: (id) => fs.readFileSync(path.join(dirFuentes, `${id}.woff2`)) });
  fs.writeFileSync(rutaPropuesta, `${JSON.stringify(propuesta, null, 1)}\n`);
  fs.writeFileSync(path.join(carpeta, 'revision.html'), html);
}

const resumenDias = (propuesta) =>
  propuesta.dias.flatMap((d) => {
    const relajados = d.mensajes.filter((m) => m.relajado).length;
    return [`Mensaje n.º ${d.n}: ${recuentoDia(d.mensajes)}`, ...(relajados ? [`  AVISO: ${relajados} huecos relajados.`] : [])];
  });

const relativa = (raiz, ruta) => path.relative(raiz, ruta).split(path.sep).join('/');

async function proponer({ raiz = RAIZ, dias = null, nueva = false, ejemplo = false, rehacerDesde = null, noto, semilla, fecha = new Date().toISOString().slice(0, 10), hoy = fechaMadrid(new Date()) }) {
  const r = rutas(raiz);
  if (!ejemplo && !nueva && fs.existsSync(r.propuesta)) {
    const p = leerJson(fs.readFileSync(r.propuesta, 'utf8'), 'propuesta.json');
    throw new Error(`Hay una propuesta pendiente (n.º ${p.desde}–${p.hasta}): publícala con --revisado, cámbiala con --descartar o rehazla con --nueva.`);
  }
  let desde = 1;
  let hasta = 7;
  let publicados = { numeros: [], usos: [] };
  let reemplaza = null;
  let retirables = [];
  if (!ejemplo) {
    publicados = leerPublicados(r.mensajes);
    desde = (publicados.numeros.at(-1) ?? 0) + 1;
    if (rehacerDesde !== null) {
      // Rehace N..M (21.2.3): nunca hoy ni mañana ni los heredados.
      const ultimo = publicados.numeros.at(-1) ?? null;
      comprobarRehacer({ desde: rehacerDesde, hoy, hastaPublicado: ultimo });
      if (!Array.from({ length: ultimo - rehacerDesde + 1 }, (_, k) => rehacerDesde + k).every((n) => publicados.numeros.includes(n))) throw new Error(`Faltan días publicados entre el n.º ${rehacerDesde} y el ${ultimo}: ejecuta npm run validar.`);
      desde = rehacerDesde;
      hasta = dias !== null ? desde + dias - 1 : ultimo;
      if (hasta < ultimo) throw new Error(`--dias=${dias} no llega al último día publicado (n.º ${ultimo}): quedaría un hueco.`);
      reemplaza = [rehacerDesde, ultimo];
      retirables = leerRetirables(r.mensajes, rehacerDesde, ultimo);
    } else if (dias !== null) hasta = desde + dias - 1;
    else {
      const ultimo = ultimoNumeroDelCalendario(raiz);
      if (ultimo === null) return ['Mensaje interceptado no tiene fecha de lanzamiento: nada que proponer (usa --dias=K o --ejemplo).'];
      hasta = ultimo;
      if (hasta < desde) return ['No hay días nuevos que proponer.'];
    }
  }
  const banco = leerBanco(r);
  const mapa = leerMapa(r);
  const fuentes = notoDe(r, noto);
  const semillaUsada = ejemplo ? 'ejemplo' : (semilla ?? semillaNueva());
  const usos = ejemplo ? [] : reemplaza ? usosRehacer(historial(banco, publicados), retirables, reemplaza) : historial(banco, publicados);
  const seleccion = seleccionarDias({ banco, desde, hasta, semilla: semillaUsada, usos });
  if (seleccion.dias.length === 0) throw seleccion.error;
  if (reemplaza && seleccion.error) throw seleccion.error; // un rehecho a medias dejaría un hueco

  const carpeta = ejemplo ? r.ejemplo : r.revision;
  const dirFuentes = ejemplo ? path.join(r.ejemplo, 'fuentes') : r.fuentesPropuesta;
  const rutaPropuesta = ejemplo ? path.join(r.ejemplo, 'propuesta.json') : r.propuesta;
  borrarFuentes(dirFuentes);
  if (!ejemplo) fs.rmSync(r.propuesta, { force: true });
  const propuesta = await construirPropuesta({
    dias: seleccion.dias,
    semilla: semillaUsada,
    creada: fecha,
    dir: dirFuentes,
    leerNoto: fuentes.leer,
    ocupados: idsOcupados(raiz, banco),
    reemplaza
  });
  escribirPropuesta(carpeta, rutaPropuesta, propuesta, banco, mapa, dirFuentes, ejemplo);
  if (ejemplo) {
    // Lote de prueba para el juego en local (18.11.1): mismo formato y mismo código que --revisado.
    for (const sub of ['data', 'fonts']) {
      // En Windows un navegador puede tener abierta una fuente vieja (EPERM/EBUSY): se deja ahí, es local y no se publica.
      try { fs.rmSync(path.join(r.ejemplo, sub), { recursive: true, force: true }); } catch (e) { if (!['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) throw e; }
    }
    const ids = propuesta.dias.flatMap((d) => d.mensajes.map((m) => m.fuente.id));
    escribirLote({ destino: r.ejemplo, dias: diasOfuscados(propuesta), ids, dir: dirFuentes });
  }
  return [
    ...(reemplaza ? [`Rehace los n.º ${reemplaza[0]}–${reemplaza[1]} ya publicados (se retiran a privado/mensajes/retirados/ al publicar; sus fragmentos y frases quedan vetados).`] : []),
    ...resumenDias(propuesta),
    ...(seleccion.error ? [`AVISO: ${seleccion.error.message}. Se proponen los días anteriores.`] : []),
    `Página de revisión${ejemplo ? ' de PRUEBA (no publica nada)' : ''}: ${relativa(raiz, path.join(carpeta, 'revision.html'))} (huella ${propuesta.huella.slice(0, 12)}).`,
    ...(ejemplo
      ? [`Lote de prueba: ${propuesta.dias.length} días en ${relativa(raiz, r.ejemplo)}/ (data/mensajes y fonts/mensajes). Pruébalo con npx serve y ?probar=mensaje&fecha=2026-12-21.`]
      : [])
  ];
}

function leerPendiente(r) {
  if (!fs.existsSync(r.propuesta)) throw new Error('No hay ninguna propuesta pendiente: ejecuta npm run mensajes.');
  return leerJson(fs.readFileSync(r.propuesta, 'utf8'), 'propuesta.json');
}

async function ordenDescartar({ raiz = RAIZ, pedidos, noto }) {
  const r = rutas(raiz);
  const banco = leerBanco(r);
  const fuentes = notoDe(r, noto);
  const pendiente = leerPendiente(r);
  const publicados = leerPublicados(r.mensajes);
  const usos = Array.isArray(pendiente.reemplaza) ? usosRehacer(historial(banco, publicados), leerRetirables(r.mensajes, ...pendiente.reemplaza), pendiente.reemplaza) : historial(banco, publicados);
  const { propuesta, viejas } = await descartar({
    propuesta: pendiente,
    pedidos,
    banco,
    usos,
    dir: r.fuentesPropuesta,
    leerNoto: fuentes.leer,
    ocupados: idsOcupados(raiz, banco)
  });
  for (const id of viejas) fs.rmSync(path.join(r.fuentesPropuesta, `${id}.woff2`), { force: true });
  escribirPropuesta(r.revision, r.propuesta, propuesta, banco, leerMapa(r), r.fuentesPropuesta, false);
  return [`Cambiados ${pedidos.length} mensajes.`, ...resumenDias(propuesta), `Vuelve a revisar ${relativa(raiz, path.join(r.revision, 'revision.html'))} (huella ${propuesta.huella.slice(0, 12)}).`];
}

function ordenPublicar({ raiz = RAIZ, noto, hoy = fechaMadrid(new Date()), simularFallo = null }) {
  const r = rutas(raiz);
  const propuesta = leerPendiente(r);
  const banco = leerBanco(r);
  const fuentes = notoDe(r, noto);
  const certificada = ['Lista de revisión certificada:', ...LISTA_REVISION_MENSAJES.map((x, k) => `  ${k + 1}. ${x}`)];
  if (propuesta.reemplaza) {
    const escribirBanco = () => fs.writeFileSync(r.banco, `${JSON.stringify(banco)}\n`);
    const hecho = publicarRehecho({ raiz, propuesta, dir: r.fuentesPropuesta, banco, licencia: fuentes.licencia, hoy, escribirBanco, simularFallo });
    borrarFuentes(r.fuentesPropuesta);
    fs.rmSync(r.propuesta);
    return [...certificada, `Mensajes: rehechos ${hecho.dias} días (n.º ${hecho.desde}–${hecho.hasta}), retirados a ${hecho.retirados}/. Ejecuta npm run validar.`];
  }
  const total = publicar({ raiz, propuesta, dir: r.fuentesPropuesta, banco, licencia: fuentes.licencia });
  fs.writeFileSync(r.banco, `${JSON.stringify(banco)}\n`);
  borrarFuentes(r.fuentesPropuesta);
  fs.rmSync(r.propuesta);
  return [...certificada, `Mensajes: publicados ${total} días (n.º ${propuesta.desde}–${propuesta.hasta}). Ejecuta npm run validar.`];
}

// Informe del banco y simulación de 365 días con 8 semillas (21.2.5): solo recuentos. Devuelve también si hay que parar.
function ordenInforme({ raiz = RAIZ }) {
  const informe = informeTraducciones(leerBanco(rutas(raiz)));
  return { mensajes: lineasInforme(informe), parada: informe.parada };
}

const USO = 'Uso: npm run mensajes [-- --descargar | --banco [--mapa-forzado] | --informe | --dias=K | --nueva | --rehacer-desde=N [--dias=K] [--nueva] | --descartar=N.P[,N.P] | --revisado | --ejemplo]';

// Opciones de propuesta -> mensajes, o null si la combinación no es válida.
async function ordenDiaria(argv, opciones) {
  if (argv.includes('--ejemplo')) {
    if (argv.length !== 1) throw new Error('--ejemplo no admite otras opciones (no publica ni descarta nada).');
    return proponer({ ...opciones, ejemplo: true });
  }
  if (argv.length === 1 && argv[0] === '--revisado') return ordenPublicar(opciones);
  if (argv.length === 1 && argv[0].startsWith('--descartar=')) {
    const pedidos = argv[0].slice('--descartar='.length).split(',').map((x) => /^([1-9]\d{0,4})\.([1-5])$/.exec(x));
    if (pedidos.some((m) => m === null)) throw new Error('--descartar espera N.P[,N.P…] (número de mensaje y posición de 1 a 5).');
    return ordenDescartar({ ...opciones, pedidos: pedidos.map((m) => ({ n: Number(m[1]), posicion: Number(m[2]) })) });
  }
  let dias = null;
  let nueva = false;
  let rehacerDesde = null;
  for (const a of argv) {
    const m = /^--dias=([1-9]\d?)$/.exec(a);
    const r = /^--rehacer-desde=([1-9]\d{0,4})$/.exec(a);
    if (a === '--nueva' && !nueva) nueva = true;
    else if (m && dias === null && Number(m[1]) <= 60) dias = Number(m[1]);
    else if (r && rehacerDesde === null) rehacerDesde = Number(r[1]);
    else return null;
  }
  return proponer({ ...opciones, dias, nueva, rehacerDesde });
}

export async function ejecutar(argv = [], opciones = {}) {
  try {
    if (argv.length === 1 && argv[0] === '--descargar') {
      const r = await ordenDescargar(opciones);
      return { codigo: 0, mensajes: [`Descargas: ${r.nuevos} archivos nuevos, ${r.repetidos} ya estaban.`] };
    }
    if (argv.length === 1 && argv[0] === '--informe') {
      const { mensajes, parada } = ordenInforme(opciones);
      return { codigo: parada ? 2 : 0, mensajes };
    }
    if (argv[0] === '--banco' && argv.slice(1).every((a) => a === '--mapa-forzado')) {
      const { mensajes } = ordenBanco({ ...opciones, forzado: argv.includes('--mapa-forzado') });
      return { codigo: 0, mensajes };
    }
    const mensajes = await ordenDiaria(argv, opciones);
    if (mensajes) return { codigo: 0, mensajes };
    return { codigo: 1, mensajes: [`Opción no reconocida. ${USO}`] };
  } catch (e) {
    return { codigo: 1, mensajes: [`ERROR: ${e.message}`] };
  }
}

const esPrincipal = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (esPrincipal) {
  const { codigo, mensajes } = await ejecutar(process.argv.slice(2));
  for (const m of mensajes) (codigo === 0 ? console.log : console.error)(m);
  process.exit(codigo);
}
