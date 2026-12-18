// Mensaje interceptado: países de cada idioma (spec 17.3) [D-323, D-341]. Tres reglas, por este orden:
// 1. Variantes con país claro (VARIANTES, por código ISO 639-3): el árabe egipcio es Egipto, el marroquí Marruecos...
//    Lo que dice la tabla es lo único que cuenta de CLDR; el círculo de Glottolog se añade igual.
// 2. Grandes lenguas internacionales (GRANDES, por código CLDR): SOLO la lista hecha a mano de países donde es lengua
//    materna de una parte importante de la población. No se aplica la regla de "lengua oficial principal" (el inglés no
//    es de Nigeria ni de la India) ni el 20 % de CLDR.
// 3. El resto: lengua oficial principal del país (CLDR: de las lenguas official o de_facto_official, la de mayor
//    populationPercent) o lengua materna de al menos el 20 % (CLDR no distingue materna de segunda lengua: aquí se usa
//    populationPercent >= 20), más el círculo de Glottolog.
// Las tablas son estimaciones hechas a mano (censos y referencias generales), pendientes de revisión por el usuario, y
// se corrigen por idioma en ajustes.json ({"iso": {"paises": ["XX", ...]}}), que manda sobre todo lo anterior.

export const UMBRAL_PAIS = 20;
const OFICIAL = new Set(['official', 'de_facto_official']);
export const esOficial = (estado) => OFICIAL.has(estado);

const lista = (s) => (s === '' ? [] : s.split(' '));

// Código CLDR -> países donde es lengua materna de una parte importante de la población.
export const GRANDES = Object.freeze({
  en: lista('AG AI AU BB BM BS BZ CA DM FK GB GD GG GI GU GY IE IM JE JM KN KY LC MS NF NZ PN SG SH TC TT US VC VG VI'),
  fr: lista('BE BL CA CH FR GF GP LU MC MF MQ NC PF PM RE'),
  es: lista('AD AR BO BZ CL CO CR CU DO EC ES GQ GT HN MX NI PA PE PR PY SV UY VE'),
  pt: lista('AO BR MZ PT ST'),
  ar: lista('AE BH DZ EG EH IL IQ JO KW LB LY MA MR OM PS QA SA SD SY TN YE'),
  ru: lista('BY EE KZ LV RU UA'),
  de: lista('AT CH DE LI'),
  zh: lista('CN SG TW'),
  it: lista('IT SM VA'),
  nl: lista('BE NL SR'),
  hi: lista('IN'),
  ur: lista('PK'),
  bn: lista('BD'),
  fa: lista('AF IR'),
  tr: lista('TR'),
  ms: lista('BN MY'),
  id: lista('ID'),
  sw: lista('KE TZ'),
  ro: lista('MD RO'),
  el: lista('CY GR'),
  sr: lista('BA ME RS'),
  hr: lista('BA HR'),
  bs: lista('BA')
});

// Código ISO 639-3 -> países de una variedad con país claro (se suman al círculo de Glottolog).
export const VARIANTES = Object.freeze({
  // Árabe: variedades con un país claro (el árabe estándar es "ar" en GRANDES).
  acm: lista('IQ'),
  acq: lista('YE'),
  acw: lista('SA'),
  acx: lista('OM'),
  adf: lista('OM'),
  aeb: lista('TN'),
  afb: lista('AE BH KW QA'),
  ajp: lista('JO PS'),
  apc: lista('LB SY'),
  apd: lista('SD'),
  arq: lista('DZ'),
  ars: lista('SA'),
  ary: lista('MA'),
  arz: lista('EG'),
  ayh: lista('YE'),
  ayl: lista('LY'),
  ayn: lista('YE'),
  ayp: lista('IQ'),
  mey: lista('EH MR'),
  shu: lista('TD'),
  // Alemán y variedades germánicas con país claro.
  bar: lista('AT'),
  gsw: lista('CH LI'),
  nds: lista('DE'),
  swg: lista('DE'),
  pfl: lista('DE'),
  frr: lista('DE'),
  stq: lista('DE'),
  // Chino: variedades no mandarín.
  yue: lista('HK MO'),
  nan: lista('TW'),
  // Italia y vecinos.
  fur: lista('IT'),
  lij: lista('IT'),
  lmo: lista('IT'),
  nap: lista('IT'),
  pms: lista('IT'),
  scn: lista('IT'),
  vec: lista('IT'),
  roh: lista('CH'),
  ltz: lista('LU'),
  // Países Bajos.
  fry: lista('NL'),
  gos: lista('NL'),
  lim: lista('NL'),
  zea: lista('NL'),
  // Criollos y otras con un país claro.
  crs: lista('SC'),
  mfe: lista('MU'),
  hrx: lista('BR'),
  pdc: lista('US')
});

const base = (codigo) => codigo.split(/[-_]/)[0];

// Porcentaje de un idioma en un territorio: el mayor entre sus variantes de escritura (zh, zh_Hant...).
export function porcentaje(lenguas, codigo) {
  let max = null;
  for (const [k, v] of lenguas) if (base(k) === codigo && (max === null || v > max)) max = v;
  return max;
}

// Código base de la lengua oficial principal del territorio, o null.
export function oficialPrincipal(t) {
  let mejor = null;
  let max = -1;
  for (const k of t.oficiales ?? []) {
    const pct = t.lenguas.get(k) ?? 0;
    if (pct > max || (pct === max && k < mejor)) {
      mejor = k;
      max = pct;
    }
  }
  return mejor === null ? null : base(mejor);
}

// Países de `codigo` (código CLDR) -> {principal, materna, origen: 'variante' | 'manual' | 'cldr' | 'ninguno'}. Una
// variedad con país claro (`iso` en VARIANTES) recibe solo esos países. Una variedad que solo toma prestados los datos
// de su macrolengua (árabe del Golfo, quechua de Ayacucho) y no está en VARIANTES no recibe países: le queda el círculo.
export function paisesDe(codigo, territorios, { prestado = false, iso = null } = {}) {
  if (iso !== null && Object.hasOwn(VARIANTES, iso)) return { principal: [], materna: [...VARIANTES[iso]].sort(), origen: 'variante' };
  if (prestado) return { principal: [], materna: [], origen: 'ninguno' };
  if (Object.hasOwn(GRANDES, codigo)) return { principal: [], materna: [...GRANDES[codigo]].sort(), origen: 'manual' };
  const principal = [];
  for (const [territorio, t] of territorios) if (oficialPrincipal(t) === codigo) principal.push(territorio);
  const materna = [...territorios].filter(([, t]) => (porcentaje(t.lenguas, codigo) ?? 0) >= UMBRAL_PAIS).map(([c]) => c);
  return { principal: principal.sort(), materna: materna.sort(), origen: 'cldr' };
}
