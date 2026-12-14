// Mensaje interceptado: países de cada idioma (spec 17.3) [D-323]. Cuenta un país si el idioma es allí la lengua
// oficial principal o la lengua materna de al menos el 20 % de la población. No cuentan las segundas lenguas.
//
// Qué sale de CLDR (territoryInfo) y qué es manual:
// - "Oficial principal": CLDR. De las lenguas con officialStatus official o de_facto_official del territorio, la de
//   mayor populationPercent. (official_regional no cuenta.)
// - "Materna >= 20 %": CLDR NO distingue lengua materna de segunda lengua (populationPercent incluye a quien la usa).
//   Para las lenguas francas y multinacionales manda la tabla manual NATIVOS; para el resto, populationPercent >= 20.
// La tabla es una estimación hecha a mano (censos y referencias generales), pendiente de revisión por el usuario, y se
// corrige por idioma en ajustes.json ({"iso": {"paises": ["XX", ...]}}).

export const UMBRAL_PAIS = 20;
const OFICIAL = new Set(['official', 'de_facto_official']);
export const esOficial = (estado) => OFICIAL.has(estado);

const lista = (s) => (s === '' ? [] : s.split(' '));

// Código CLDR -> países donde al menos el 20 % la tiene como lengua materna.
export const NATIVOS = Object.freeze({
  en: lista('AG AI AU BB BM BS BZ CA DM FK GB GD GG GI GU GY IE IM IO JE JM KN KY LC MS NF NZ SG SH TC TT US VC VG VI'),
  fr: lista('BE BL CA CH FR GF GP MC MF MQ PM RE'),
  es: lista('AD AR BO BZ CL CO CR CU DO EC ES GI GT HN MX NI PA PE PR PY SV UY VE'),
  ar: lista('AE BH DZ EG EH IL IQ JO KW LB LY MA MR OM PS QA SA SD SY TN YE'),
  pt: lista('AO BR PT ST TL'),
  ru: lista('BY EE KZ LV RU UA'),
  de: lista('AT CH DE LI'),
  sw: lista(''),
  ms: lista('BN MY'),
  hi: lista('IN'),
  fa: lista('AF IR'),
  it: lista('IT SM'),
  id: lista('')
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

// Países de `codigo` -> {principal: [...], materna: [...], origen: 'manual' | 'cldr' | 'ninguno'}. Una variedad que solo
// toma prestados los datos de su macrolengua (árabe del Golfo, quechua de Ayacucho) no recibe países: ni es la oficial
// ni se sabe dónde es materna; le queda el círculo.
export function paisesDe(codigo, territorios, { prestado = false } = {}) {
  if (prestado) return { principal: [], materna: [], origen: 'ninguno' };
  const principal = [];
  for (const [territorio, t] of territorios) if (oficialPrincipal(t) === codigo) principal.push(territorio);
  const manual = Object.hasOwn(NATIVOS, codigo);
  const materna = manual
    ? [...NATIVOS[codigo]]
    : [...territorios].filter(([, t]) => (porcentaje(t.lenguas, codigo) ?? 0) >= UMBRAL_PAIS).map(([c]) => c);
  return { principal: principal.sort(), materna: materna.sort(), origen: manual ? 'manual' : 'cldr' };
}
