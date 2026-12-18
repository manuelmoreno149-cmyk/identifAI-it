// Mensaje interceptado: nombres de idiomas y de países en todas las lenguas de CLDR (spec 17.5.3) [D-341].
// Sirven para descartar los textos que nombran su idioma o un país donde se habla. Todo lo descargado es no fiable: se
// lee con lectores estrictos (solo cadenas, longitud acotada) y nunca se ejecuta.

import { leerJson } from './mensajes-fuentes.mjs';

const BASE = 'https://raw.githubusercontent.com/unicode-org/cldr-json/49.0.0/cldr-json';
export const LOCALES_CLDR = 'cldr/locales.json';
export const URL_LOCALES = `${BASE}/cldr-core/availableLocales.json`;

const esObjeto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

// Idiomas de CLDR (full) con su escritura si la llevan (sr-Cyrl, zh-Hant), sin las variantes por región (ar-EG, en-AU):
// éstas solo repiten los nombres del idioma con matices regionales. Devuelve la lista ordenada.
export function leerLocales(texto) {
  const lista = leerJson(texto, 'availableLocales.json')?.availableLocales?.full;
  if (!Array.isArray(lista)) throw new Error('availableLocales.json: estructura no reconocida.');
  return [...new Set(lista.filter((l) => typeof l === 'string' && /^[a-z]{2,3}(-[A-Z][a-z]{3})?$/.test(l) && !/^(?:und|mul|zxx)(?:-|$)/.test(l)))].sort();
}

export const rutaNombres = (locale, tipo) => `cldr/nombres/${locale}_${tipo}.json`;

// {ruta local: URL} de los archivos de nombres de idiomas y de países de cada locale.
export function archivosNombres(locales) {
  const salida = {};
  for (const l of locales) {
    for (const tipo of ['languages', 'territories']) salida[rutaNombres(l, tipo)] = `${BASE}/cldr-localenames-full/main/${l}/${tipo}.json`;
  }
  return salida;
}

const anadir = (mapa, clave, valor) => {
  if (typeof valor !== 'string' || valor === '' || valor.length > 200) return;
  if (!mapa.has(clave)) mapa.set(clave, new Set());
  mapa.get(clave).add(valor.normalize('NFC').toLocaleLowerCase('und'));
};

// {idiomas: Map(código base -> Set de nombres), territorios: Map(código de país -> Set de nombres)} con todos los
// nombres (también autónimos y variantes -alt-) de todos los locales. `leer(ruta)` devuelve el texto de un archivo.
export function indicesNombres(leer, locales) {
  const idiomas = new Map();
  const territorios = new Map();
  for (const l of locales) {
    const pares = [
      ['languages', idiomas, (k) => (/^[a-z]{2,3}(?:[-_]|$)/.test(k) && !/^(?:und|mul|mis|zxx)(?:[-_]|$)/.test(k) ? k.split(/[-_]/)[0] : null)],
      ['territories', territorios, (k) => (/^[A-Z]{2}(?:-alt-[a-z]+)?$/.test(k) ? k.slice(0, 2) : null)]
    ];
    for (const [tipo, destino, claveDe] of pares) {
      const nombres = leerJson(leer(rutaNombres(l, tipo)), `${tipo}.json de ${l}`)?.main?.[l]?.localeDisplayNames?.[tipo];
      if (!esObjeto(nombres)) throw new Error(`${tipo}.json de ${l}: estructura no reconocida.`);
      for (const [k, v] of Object.entries(nombres)) {
        const c = claveDe(k);
        if (c !== null) anadir(destino, c, v);
      }
    }
  }
  return { idiomas, territorios };
}

// Nombres (minúsculas, NFC) que no deben aparecer en un texto de un idioma: sus nombres en todas las lenguas, su
// autónimo y los nombres de sus países en todas las lenguas. `codigos` = códigos CLDR/ISO del idioma y de su macrolengua;
// `paises` = códigos de país; `extra` = otros nombres sueltos (Glottolog, Intl).
export function nombresQueDelatan({ indices, codigos, paises, extra = [] }) {
  const salida = new Set();
  const nfc = (s) => (typeof s === 'string' ? s.normalize('NFC').toLocaleLowerCase('und').trim() : '');
  for (const c of new Set(codigos)) for (const n of indices?.idiomas.get(c) ?? []) salida.add(n);
  for (const p of new Set(paises)) for (const n of indices?.territorios.get(p) ?? []) salida.add(n);
  for (const n of extra) if (nfc(n)) salida.add(nfc(n));
  return [...salida].sort();
}
