// Mensaje interceptado (spec 17.6): npm run mensajes. La consola nunca muestra textos, idiomas, zonas ni notas.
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
  leerJson
} from './mensajes-fuentes.mjs';
import { FUENTES_NOTO, listaNoto, puntosDeCmap, textoCubierto } from './mensajes-fuentes-noto.mjs';
import { construirMapa, textoMapa, MAPA_MAX_BYTES } from './mensajes-mapa.mjs';
import { construirBanco, resumenBanco } from './mensajes-banco.mjs';
import { crearGenerador } from './mensajes-inventar.mjs';
import { validarMapa } from '../js/mensaje.js';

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
    mensajes: path.join(raiz, 'data', 'mensajes')
  };
};

export async function ordenDescargar({ raiz = RAIZ, pedir, pausaMs, extra = listaNoto() } = {}) {
  const { descargas } = rutas(raiz);
  const opciones = { pedir, pausaMs };
  const fijos = await descargar(descargas, { ...ARCHIVOS_FIJOS, ...extra }, opciones);
  const indice = leerIndiceUdhr(leerDescarga(descargas, 'udhr/index.xml').toString('utf8'));
  const traducciones = await descargar(descargas, listaUdhr(indice), opciones);
  return {
    nuevos: fijos.nuevos + traducciones.nuevos,
    repetidos: fijos.repetidos + traducciones.repetidos
  };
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

// Comprueba que cada alfabeto con idiomas elegibles puede dar un texto inventado (17.7).
export function resumenInventados(banco, cobertura) {
  const generador = crearGenerador(banco, cobertura);
  const con = [];
  const sin = [];
  for (const alfabeto of generador.alfabetos()) (generador.generar({ alfabeto, semilla: 'comprobacion' }) ? con : sin).push(alfabeto);
  const salida = [`Alfabetos con inventados: ${con.length} (${con.join(', ')}).`];
  if (sin.length > 0) salida.push(`AVISO: sin inventados posibles: ${sin.join(', ')}.`);
  return salida;
}

export function ordenBanco({ raiz = RAIZ, forzado = false, fecha = new Date().toISOString().slice(0, 10) } = {}) {
  const r = rutas(raiz);
  const manifiesto = leerManifiesto(r.descargas);
  const leer = (f) => leerDescarga(r.descargas, f, manifiesto).toString('utf8');
  const { mapa, descartadas } = construirMapa(leerGeoJson(leer('naturalearth/ne_10m_admin_0_countries.geojson')));
  const ajustes = fs.existsSync(r.ajustes) ? leerJson(fs.readFileSync(r.ajustes, 'utf8'), 'ajustes.json') : {};
  const anterior = fs.existsSync(r.banco) ? leerJson(fs.readFileSync(r.banco, 'utf8'), 'banco.json') : null;
  const cobertura = coberturaNoto(r.descargas, manifiesto);
  const banco = construirBanco({
    indice: leerIndiceUdhr(leer('udhr/index.xml')),
    leerUdhr: (f) => leer(`udhr/udhr_${f}.xml`),
    territorios: leerTerritorios(leer('cldr/territoryInfo.json')),
    alias: leerAlias(leer('cldr/aliases.json')),
    glottolog: leerGlottolog(leer('glottolog/languages.csv')),
    paisesMapa: new Set(Object.keys(mapa.paises)),
    ajustes,
    fuentes: cobertura,
    anterior,
    fecha,
    manifiesto: createHash('sha256').update(fs.readFileSync(path.join(r.descargas, 'manifiesto.json'))).digest('hex')
  });
  const estadoMapa = escribirMapa(r, mapa, forzado);
  if (anterior) fs.copyFileSync(r.banco, r.anterior);
  fs.writeFileSync(r.banco, JSON.stringify(banco) + '\n');
  const bytes = Buffer.byteLength(textoMapa(mapa));
  const mensajes = [
    `data/mapa.json: ${estadoMapa}, ${Object.keys(mapa.paises).length} países, ${Math.round(bytes / 1024)} KB (${descartadas.length} entidades de Natural Earth sin código descartadas).`,
    ...resumenBanco(banco),
    ...resumenInventados(banco, cobertura)
  ];
  if (bytes > MAPA_MAX_BYTES) mensajes.push('AVISO: el mapa supera los 600 KB: sube la tolerancia y regístralo.');
  return { banco, mensajes };
}

const USO = 'Uso: npm run mensajes [-- --descargar | --banco [--mapa-forzado]]';

export async function ejecutar(argv = [], opciones = {}) {
  try {
    if (argv.length === 1 && argv[0] === '--descargar') {
      const r = await ordenDescargar(opciones);
      return { codigo: 0, mensajes: [`Descargas: ${r.nuevos} archivos nuevos, ${r.repetidos} ya estaban.`] };
    }
    if (argv[0] === '--banco' && argv.slice(1).every((a) => a === '--mapa-forzado')) {
      const { mensajes } = ordenBanco({ ...opciones, forzado: argv.includes('--mapa-forzado') });
      return { codigo: 0, mensajes };
    }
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
