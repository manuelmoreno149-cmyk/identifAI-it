// Mensaje interceptado: descargas y lectores (spec 17.5.1) [D-331].
// Todo lo descargado son datos no fiables: solo https a los dominios de la lista, tamaño máximo, sin redirecciones,
// nunca se ejecuta ni se importa, y se lee con lectores estrictos que rechazan lo inesperado.

import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

export const DOMINIOS = Object.freeze(['raw.githubusercontent.com', 'downloads.tatoeba.org', 'query.wikidata.org']);
export const TAMANO_MAXIMO = 200 * 1024 * 1024;
export const PAUSA_MS = 200;
export const AGENTE = 'mensajes-fetch/1.0';

const RAW = 'https://raw.githubusercontent.com';

// Versiones fijadas. UDHR in Unicode dejó de alojarla Unicode en enero de 2024; unicode-org/udhr redirige a
// eric-muller/udhr (el proyecto "UDHR in XML" de su mantenedor), que es el repositorio que se usa.
export const VERSIONES = Object.freeze({
  udhr: 'e6a1b6f8cb048fba115d6b81bab47875a4eca0d8',
  cldr: '49.0.0',
  glottolog: 'v5.4',
  naturalEarth: 'v5.1.2',
  noto: '697036293e33348e51314b5faaf0ae280b42b25d',
  notoCjk: 'f8d157532fbfaeda587e826d4cd5b21a49186f7c'
});

const CONSULTA_GENTILICIOS = 'SELECT ?cc ?d WHERE { ?c wdt:P297 ?cc . ?c wdt:P1549 ?d . }';
export const GENTILICIOS_URL = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(CONSULTA_GENTILICIOS)}`;

export const BASES = Object.freeze({
  udhr: `${RAW}/eric-muller/udhr/${VERSIONES.udhr}/data/udhr`,
  cldr: `${RAW}/unicode-org/cldr-json/${VERSIONES.cldr}`,
  glottolog: `${RAW}/glottolog/glottolog-cldf/${VERSIONES.glottolog}`,
  naturalEarth: `${RAW}/nvkelso/natural-earth-vector/${VERSIONES.naturalEarth}`,
  noto: `${RAW}/notofonts/notofonts.github.io/${VERSIONES.noto}`,
  notoCjk: `${RAW}/notofonts/noto-cjk/${VERSIONES.notoCjk}/Sans`
});

// Archivos fijos: ruta local (dentro de descargas/) -> URL. Los XML de cada traducción salen del índice.
export const ARCHIVOS_FIJOS = Object.freeze({
  'udhr/index.xml': `${BASES.udhr}/index.xml`,
  'cldr/territoryInfo.json': `${BASES.cldr}/cldr-json/cldr-core/supplemental/territoryInfo.json`,
  'cldr/aliases.json': `${BASES.cldr}/cldr-json/cldr-core/supplemental/aliases.json`,
  'cldr/locales.json': `${BASES.cldr}/cldr-json/cldr-core/availableLocales.json`,
  // Gentilicios (propiedad P1549 de Wikidata, CC0 1.0): CLDR no los tiene [D-345].
  'wikidata/gentilicios.json': GENTILICIOS_URL,
  'cldr/LICENSE': `${BASES.cldr}/LICENSE`,
  'cldr/languages_es.json': `${BASES.cldr}/cldr-json/cldr-localenames-full/main/es/languages.json`,
  'cldr/languages_en.json': `${BASES.cldr}/cldr-json/cldr-localenames-full/main/en/languages.json`,
  'glottolog/languages.csv': `${BASES.glottolog}/cldf/languages.csv`,
  'glottolog/LICENSE': `${BASES.glottolog}/LICENSE`,
  'naturalearth/ne_10m_admin_0_countries.geojson': `${BASES.naturalEarth}/geojson/ne_10m_admin_0_countries.geojson`,
  'naturalearth/LICENSE.md': `${BASES.naturalEarth}/LICENSE.md`
});

export const UMBRAL_STAGE = 4; // escala real de index.xml: 1 a 4; 4 = convertida entera a XML
export const ID_UDHR = /^[A-Za-z0-9_-]{2,40}$/;

export function comprobarUrl(url) {
  let u;
  try {
    u = new URL(url);
  } catch {
    throw new Error(`URL no válida: ${url}`);
  }
  if (u.protocol !== 'https:' || u.username || u.password || u.port || !DOMINIOS.includes(u.hostname)) {
    throw new Error(`URL fuera de la lista de dominios permitidos: ${url}`);
  }
  return u.href;
}

const sha256 = (datos) => createHash('sha256').update(datos).digest('hex');
const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms));

// Ruta relativa segura dentro de descargas/.
function destinoSeguro(dir, relativa) {
  if (!/^[A-Za-z0-9_-]+(\/[A-Za-z0-9_-]+(\.[A-Za-z0-9]+)*)+$/.test(relativa)) throw new Error(`Ruta de descarga no válida: ${relativa}`);
  return path.join(dir, ...relativa.split('/'));
}

async function bajar(url, pedir) {
  const respuesta = await pedir(comprobarUrl(url), { redirect: 'error', headers: { 'User-Agent': AGENTE }, signal: AbortSignal.timeout(180000) });
  if (!respuesta.ok) throw new Error(`${url}: respuesta ${respuesta.status}`);
  const declarado = Number(respuesta.headers?.get?.('content-length') ?? 0);
  if (declarado > TAMANO_MAXIMO) throw new Error(`${url}: supera el tamaño máximo`);
  const trozos = [];
  let total = 0;
  for await (const trozo of respuesta.body) {
    total += trozo.length;
    if (total > TAMANO_MAXIMO) throw new Error(`${url}: supera el tamaño máximo`);
    trozos.push(trozo);
  }
  return Buffer.concat(trozos);
}

export function leerManifiesto(dir) {
  const ruta = path.join(dir, 'manifiesto.json');
  if (!fs.existsSync(ruta)) return { version: 1, archivos: {} };
  const m = JSON.parse(fs.readFileSync(ruta, 'utf8'));
  if (m?.version !== 1 || typeof m.archivos !== 'object') throw new Error('descargas/manifiesto.json no es válido.');
  return m;
}

function guardarManifiesto(dir, m) {
  const orden = Object.fromEntries(Object.entries(m.archivos).sort(([a], [b]) => (a < b ? -1 : 1)));
  fs.writeFileSync(path.join(dir, 'manifiesto.json'), JSON.stringify({ version: 1, archivos: orden }, null, 1) + '\n');
}

// Descarga en serie lo que falte o no coincida. `lista` = {rutaRelativa: url}. Devuelve {nuevos, repetidos}.
export async function descargar(dir, lista, { pedir = fetch, pausaMs = PAUSA_MS, fecha = new Date().toISOString().slice(0, 10) } = {}) {
  fs.mkdirSync(dir, { recursive: true });
  const manifiesto = leerManifiesto(dir);
  let nuevos = 0;
  let repetidos = 0;
  try {
    for (const [relativa, url] of Object.entries(lista)) {
      const destino = destinoSeguro(dir, relativa);
      comprobarUrl(url);
      const previo = manifiesto.archivos[relativa];
      if (previo && previo.url === url && fs.existsSync(destino) && sha256(fs.readFileSync(destino)) === previo.sha256) {
        repetidos++;
        continue;
      }
      if (nuevos > 0 && pausaMs > 0) await pausa(pausaMs);
      const datos = await bajar(url, pedir);
      fs.mkdirSync(path.dirname(destino), { recursive: true });
      fs.writeFileSync(destino, datos);
      manifiesto.archivos[relativa] = { url, fecha, bytes: datos.length, sha256: sha256(datos) };
      nuevos++;
      if (nuevos % 50 === 0) guardarManifiesto(dir, manifiesto);
    }
  } finally {
    guardarManifiesto(dir, manifiesto);
  }
  return { nuevos, repetidos };
}

// Lee un archivo descargado comprobando su huella contra el manifiesto.
export function leerDescarga(dir, relativa, manifiesto = leerManifiesto(dir)) {
  const destino = destinoSeguro(dir, relativa);
  const previo = manifiesto.archivos[relativa];
  if (!previo || !fs.existsSync(destino)) throw new Error(`Falta la descarga ${relativa}: ejecuta npm run mensajes -- --descargar.`);
  const datos = fs.readFileSync(destino);
  if (sha256(datos) !== previo.sha256) throw new Error(`La descarga ${relativa} no coincide con el manifiesto: ejecuta npm run mensajes -- --descargar.`);
  return datos;
}

// ---------- XML mínimo ----------

const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function entidades(texto) {
  return texto.replace(/&([^&;<\s]{0,12});?/g, (todo, nombre) => {
    if (!todo.endsWith(';')) throw new Error('XML: "&" sin escapar.');
    if (Object.hasOwn(ENTIDADES, nombre)) return ENTIDADES[nombre];
    const m = /^#(?:x([0-9A-Fa-f]+)|([0-9]+))$/.exec(nombre);
    if (m) {
      const punto = parseInt(m[1] ?? m[2], m[1] ? 16 : 10);
      if (punto > 0 && punto <= 0x10ffff && !(punto >= 0xd800 && punto <= 0xdfff)) return String.fromCodePoint(punto);
    }
    throw new Error(`XML: entidad no admitida &${nombre};`);
  });
}

const NOMBRE_XML = '[A-Za-z_][A-Za-z0-9_.:-]*';
const RE_APERTURA = new RegExp(`^<(${NOMBRE_XML})((?:\\s+${NOMBRE_XML}\\s*=\\s*(?:"[^"<]*"|'[^'<]*'))*)\\s*(/?)>`);
const RE_ATRIBUTO = new RegExp(`(${NOMBRE_XML})\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'g');
const RE_CIERRE = new RegExp(`^</(${NOMBRE_XML})\\s*>`);

// Árbol {nombre, atributos, hijos: [nodo | cadena]}. Sin DOCTYPE, sin entidades propias.
export function leerXml(texto) {
  if (/<!DOCTYPE|<!ENTITY/i.test(texto)) throw new Error('XML: DOCTYPE y entidades propias no se admiten.');
  let k = texto.charCodeAt(0) === 0xfeff ? 1 : 0;
  const pila = [{ nombre: null, atributos: {}, hijos: [] }];
  const saltarHasta = (fin, desde) => {
    const j = texto.indexOf(fin, desde);
    if (j < 0) throw new Error('XML: bloque sin cerrar.');
    return j + fin.length;
  };
  while (k < texto.length) {
    const arriba = pila[pila.length - 1];
    if (texto[k] !== '<') {
      let j = texto.indexOf('<', k);
      if (j < 0) j = texto.length;
      const trozo = texto.slice(k, j);
      if (pila.length > 1) arriba.hijos.push(entidades(trozo));
      else if (trozo.trim() !== '') throw new Error('XML: texto fuera de la raíz.');
      k = j;
    } else if (texto.startsWith('<!--', k)) {
      k = saltarHasta('-->', k + 4);
    } else if (texto.startsWith('<?', k)) {
      k = saltarHasta('?>', k + 2);
    } else if (texto.startsWith('<![CDATA[', k)) {
      const fin = saltarHasta(']]>', k + 9);
      arriba.hijos.push(texto.slice(k + 9, fin - 3));
      k = fin;
    } else {
      const fin = texto.indexOf('>', k);
      if (fin < 0) throw new Error('XML: etiqueta sin cerrar.');
      const resto = texto.slice(k, k + 4000);
      let m = RE_CIERRE.exec(resto);
      if (m) {
        if (pila.length < 2 || arriba.nombre !== m[1]) throw new Error('XML: cierre que no corresponde.');
        pila.pop();
      } else {
        m = RE_APERTURA.exec(resto);
        if (!m) throw new Error('XML: etiqueta no válida.');
        const atributos = Object.create(null);
        for (const a of m[2].matchAll(RE_ATRIBUTO)) atributos[a[1]] = entidades(a[2] ?? a[3]);
        const nodo = { nombre: m[1], atributos, hijos: [] };
        arriba.hijos.push(nodo);
        if (m[3] !== '/') pila.push(nodo);
        if (pila.length > 40) throw new Error('XML: demasiada profundidad.');
      }
      k += m[0].length;
    }
  }
  if (pila.length !== 1) throw new Error('XML: faltan cierres.');
  const raices = pila[0].hijos.filter((h) => typeof h !== 'string');
  if (raices.length !== 1) throw new Error('XML: debe haber un solo elemento raíz.');
  return raices[0];
}

const elementos = (nodo) => nodo.hijos.filter((h) => typeof h !== 'string');
const textoPlano = (nodo) => nodo.hijos.map((h) => (typeof h === 'string' ? h : textoPlano(h))).join('');

// Espacios seguidos (saltos incluidos) en uno, sin marcas de orden de byte, en NFC.
export const limpiarTexto = (t) =>
  t
    .replace(/\ufeff/g, '')
    .replace(/[\s\u0085\u2028\u2029]+/g, ' ')
    .trim()
    .normalize('NFC');

// index.xml -> [{f, iso, alfabeto, bcp47, stage, nombre, ohchr}]
export function leerIndiceUdhr(texto) {
  const raiz = leerXml(texto);
  if (raiz.nombre !== 'udhrs') throw new Error('index.xml: la raíz debe ser <udhrs>.');
  return elementos(raiz)
    .filter((e) => e.nombre === 'udhr')
    .map((e) => {
      const a = e.atributos;
      const entrada = { f: a.f, iso: a['iso639-3'], alfabeto: a.iso15924, bcp47: a.bcp47, stage: Number(a.stage), nombre: a.n ?? '', ohchr: a.ohchr ?? '' };
      if (!ID_UDHR.test(entrada.f ?? '') || !/^[a-z]{3}$/.test(entrada.iso ?? '') || !Number.isInteger(entrada.stage)) {
        throw new Error('index.xml: entrada con datos no válidos.');
      }
      return entrada;
    });
}

// udhr_{f}.xml -> [{art, parrafos: [..]}] de los artículos 1 a 30. Sin títulos, notas ni preámbulo.
export function extraerArticulos(texto) {
  const raiz = leerXml(texto);
  if (raiz.nombre !== 'udhr') throw new Error('UDHR: la raíz debe ser <udhr>.');
  const salida = new Map();
  const parrafosDe = (nodo, lista) => {
    for (const h of elementos(nodo)) {
      if (h.nombre === 'title' || h.nombre === 'note') continue;
      if (h.nombre === 'para' || (h.nombre === 'listitem' && !elementos(h).some((x) => x.nombre === 'para' || x.nombre === 'orderedlist'))) {
        const t = limpiarTexto(textoPlano(h));
        if (t !== '') lista.push(t);
      } else parrafosDe(h, lista);
    }
    return lista;
  };
  const recorrer = (nodo) => {
    for (const h of elementos(nodo)) {
      if (h.nombre === 'preamble') continue;
      if (h.nombre !== 'article') {
        recorrer(h);
        continue;
      }
      const art = Number(h.atributos.number);
      if (!Number.isInteger(art) || art < 1 || art > 30) continue;
      const parrafos = parrafosDe(h, []);
      if (parrafos.length > 0) salida.set(art, [...(salida.get(art) ?? []), ...parrafos]);
    }
  };
  recorrer(raiz);
  return [...salida.entries()].sort(([a], [b]) => a - b).map(([art, parrafos]) => ({ art, parrafos }));
}

// Archivos XML de las traducciones utilizables del índice.
export function listaUdhr(indice) {
  return Object.fromEntries(indice.filter((e) => e.stage >= UMBRAL_STAGE).map((e) => [`udhr/udhr_${e.f}.xml`, `${BASES.udhr}/udhr_${e.f}.xml`]));
}

// ---------- CSV ----------

// CSV con cabecera y comillas (RFC 4180): campos con comas, comillas dobladas y saltos de línea.
export function leerCsv(texto) {
  const filas = [];
  let fila = [];
  let campo = '';
  let comillas = false;
  let cerrado = false;
  const t = texto.charCodeAt(0) === 0xfeff ? texto.slice(1) : texto;
  const cerrarCampo = () => {
    fila.push(campo);
    campo = '';
    cerrado = false;
  };
  for (let k = 0; k < t.length; k++) {
    const c = t[k];
    if (comillas) {
      if (c !== '"') campo += c;
      else if (t[k + 1] === '"') {
        campo += '"';
        k++;
      } else {
        comillas = false;
        cerrado = true;
      }
    } else if (c === ',') cerrarCampo();
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[k + 1] === '\n') k++;
      cerrarCampo();
      filas.push(fila);
      fila = [];
    } else if (c === '"' && campo === '' && !cerrado) comillas = true;
    else if (c === '"' || cerrado) throw new Error(`CSV: comillas mal colocadas en la fila ${filas.length + 1}.`);
    else campo += c;
  }
  if (comillas) throw new Error('CSV: comillas sin cerrar.');
  if (campo !== '' || cerrado || fila.length > 0) {
    cerrarCampo();
    filas.push(fila);
  }
  const [cabecera, ...resto] = filas;
  if (!cabecera) throw new Error('CSV vacío.');
  return resto.map((f, n) => {
    if (f.length !== cabecera.length) throw new Error(`CSV: la fila ${n + 2} no tiene ${cabecera.length} campos.`);
    return Object.fromEntries(cabecera.map((c, k) => [c, f[k]]));
  });
}

// languages.csv de Glottolog -> Map iso -> {glottocode, nombre, lat, lon, familia, paises}
export function leerGlottolog(texto) {
  const filas = leerCsv(texto);
  for (const campo of ['ID', 'Name', 'Latitude', 'Longitude', 'ISO639P3code', 'Level', 'Family_ID']) {
    if (!filas[0] || !Object.hasOwn(filas[0], campo)) throw new Error(`Glottolog: falta la columna ${campo}.`);
  }
  const salida = new Map();
  for (const f of filas) {
    const iso = f.ISO639P3code;
    if (!/^[a-z]{3}$/.test(iso)) continue;
    const lat = f.Latitude === '' ? null : Number(f.Latitude);
    const lon = f.Longitude === '' ? null : Number(f.Longitude);
    const coordenadas = Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
    const previo = salida.get(iso);
    // Si varios languoids comparten ISO, manda el de nivel lengua.
    if (previo && !(f.Level === 'language' && !previo.lengua)) continue;
    salida.set(iso, {
      glottocode: f.ID,
      nombre: f.Name,
      lat: coordenadas ? lat : null,
      lon: coordenadas ? lon : null,
      familia: /^[a-z0-9]{8}$/.test(f.Family_ID) ? f.Family_ID : null,
      paises: String(f.Countries ?? '')
        .split(';')
        .filter((c) => /^[A-Z]{2}$/.test(c)),
      lengua: f.Level === 'language'
    });
  }
  return salida;
}

// ---------- CLDR y GeoJSON ----------

const esObjeto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

export function leerJson(texto, nombre = 'JSON') {
  try {
    return JSON.parse(texto);
  } catch {
    throw new Error(`${nombre}: no es JSON válido.`);
  }
}

// territoryInfo.json -> Map territorio -> {poblacion, lenguas: Map(codigoCLDR -> porcentaje), oficiales: Set(codigoCLDR)}
// (officialStatus official o de_facto_official). CLDR no distingue lengua materna de segunda lengua.
export function leerTerritorios(texto) {
  const info = leerJson(texto, 'territoryInfo.json')?.supplemental?.territoryInfo;
  if (!esObjeto(info)) throw new Error('territoryInfo.json: estructura no reconocida.');
  const salida = new Map();
  for (const [territorio, d] of Object.entries(info)) {
    const poblacion = Number(d?._population);
    if (!/^[A-Z]{2}$/.test(territorio) || !Number.isFinite(poblacion)) continue;
    const lenguas = new Map();
    const oficiales = new Set();
    const regionales = new Set();
    for (const [codigo, l] of Object.entries(d.languagePopulation ?? {})) {
      if (l?._officialStatus === 'official_regional') regionales.add(codigo);
      const pct = Number(l?._populationPercent);
      if (Number.isFinite(pct)) lenguas.set(codigo, pct);
      if (l?._officialStatus === 'official' || l?._officialStatus === 'de_facto_official') oficiales.add(codigo);
    }
    salida.set(territorio, { poblacion, lenguas, oficiales, regionales });
  }
  if (salida.size === 0) throw new Error('territoryInfo.json: sin territorios.');
  return salida;
}

// aliases.json -> Map alias -> {destino, motivo}
export function leerAlias(texto) {
  const alias = leerJson(texto, 'aliases.json')?.supplemental?.metadata?.alias?.languageAlias;
  if (!esObjeto(alias)) throw new Error('aliases.json: estructura no reconocida.');
  return new Map(
    Object.entries(alias)
      .filter(([, v]) => typeof v?._replacement === 'string')
      .map(([k, v]) => [k, { destino: v._replacement, motivo: String(v._reason ?? '') }])
  );
}

// cldr-localenames: languages.json de un idioma -> Map codigo -> nombre (sin las variantes -alt-).
export function leerNombresCldr(texto, idioma) {
  const nombres = leerJson(texto, `languages_${idioma}.json`)?.main?.[idioma]?.localeDisplayNames?.languages;
  if (!esObjeto(nombres)) throw new Error(`languages_${idioma}.json: estructura no reconocida.`);
  return new Map(Object.entries(nombres).filter(([k, v]) => !k.includes('-alt-') && typeof v === 'string' && v !== ''));
}

// GeoJSON de países -> [{propiedades, poligonos}] (poligonos: listas de anillos [lon, lat]).
export function leerGeoJson(texto) {
  const g = leerJson(texto, 'GeoJSON');
  if (g?.type !== 'FeatureCollection' || !Array.isArray(g.features)) throw new Error('GeoJSON: se esperaba una FeatureCollection.');
  const punto = (p) => Array.isArray(p) && p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Math.abs(p[0]) <= 180.0001 && Math.abs(p[1]) <= 90.0001;
  return g.features.map((f) => {
    const geo = f?.geometry;
    const poligonos = geo?.type === 'Polygon' ? [geo.coordinates] : geo?.type === 'MultiPolygon' ? geo.coordinates : null;
    if (!poligonos || !esObjeto(f.properties)) throw new Error('GeoJSON: entidad sin propiedades o con una geometría no admitida.');
    if (!poligonos.every((pol) => Array.isArray(pol) && pol.every((an) => Array.isArray(an) && an.every(punto)))) {
      throw new Error('GeoJSON: coordenadas no válidas.');
    }
    return { propiedades: f.properties, poligonos };
  });
}
