// Mensaje interceptado: descargas de Tatoeba (spec 17.5.1). Solo los exports oficiales de downloads.tatoeba.org:
// primero los listados (índice y uno por idioma) y después los archivos que cada idioma declara.
import { descargar, leerDescarga, leerManifiesto } from './mensajes-fuentes.mjs';

export const BASE_TATOEBA = 'https://downloads.tatoeba.org/exports';
export const SUFIJOS = Object.freeze(['sentences_detailed', 'sentences_base', 'sentences_CC0', 'tags', 'user_languages']);
// Con menos bytes comprimidos no caben 20 frases: no se baja.
export const MINIMO_BYTES = 400;
export const REVISIONES = 'tatoeba/users_sentences.csv';
const CODIGO = /^[a-z]{3}$/;

export const leerIndiceTatoeba = (html) => [...new Set([...html.matchAll(/<a href="([a-z]{3})\/">/g)].map((m) => m[1]))].sort();

// Listado de la carpeta de un idioma -> Map archivo -> bytes.
export function leerListado(html, iso) {
  if (!CODIGO.test(iso)) throw new Error('Código de idioma no válido.');
  const re = new RegExp(`<a href="(${iso}_[A-Za-z0-9_]+\\.tsv\\.bz2)">[^<]*</a>\\s+\\S+\\s+\\S+\\s+(\\d+)`, 'g');
  return new Map([...html.matchAll(re)].map((m) => [m[1], Number(m[2])]));
}

export const rutaTatoeba = (iso, sufijo) => `tatoeba/${iso}/${iso}_${sufijo}.tsv.bz2`;
const rutaListado = (iso) => `tatoeba/indices/${iso}.html`;

// Archivos a bajar según los listados.
export function listaArchivos(listados) {
  const salida = {};
  for (const [iso, archivos] of listados) {
    if ((archivos.get(`${iso}_sentences_detailed.tsv.bz2`) ?? 0) < MINIMO_BYTES) continue;
    for (const sufijo of SUFIJOS) {
      if (archivos.has(`${iso}_${sufijo}.tsv.bz2`)) salida[rutaTatoeba(iso, sufijo)] = `${BASE_TATOEBA}/per_language/${iso}/${iso}_${sufijo}.tsv.bz2`;
    }
  }
  return salida;
}

export async function descargarTatoeba(dir, opciones = {}) {
  const total = { nuevos: 0, repetidos: 0 };
  const bajar = async (lista) => {
    const r = await descargar(dir, lista, opciones);
    total.nuevos += r.nuevos;
    total.repetidos += r.repetidos;
  };
  await bajar({ 'tatoeba/indices/index.html': `${BASE_TATOEBA}/per_language/`, [REVISIONES]: `${BASE_TATOEBA}/users_sentences.csv` });
  const codigos = leerIndiceTatoeba(leerDescarga(dir, 'tatoeba/indices/index.html').toString('utf8'));
  if (codigos.length === 0) throw new Error('El índice de Tatoeba no tiene idiomas: ha cambiado su formato.');
  await bajar(Object.fromEntries(codigos.map((iso) => [rutaListado(iso), `${BASE_TATOEBA}/per_language/${iso}/`])));
  await bajar(listaArchivos(listadosDe(dir)));
  return total;
}

// Map iso -> Map(archivo -> bytes), de los listados ya descargados.
export function listadosDe(dir, manifiesto = leerManifiesto(dir)) {
  const texto = (r) => leerDescarga(dir, r, manifiesto).toString('utf8');
  return new Map(leerIndiceTatoeba(texto('tatoeba/indices/index.html')).map((iso) => [iso, leerListado(texto(rutaListado(iso)), iso)]));
}
