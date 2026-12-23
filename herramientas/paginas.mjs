// Generador de las páginas (spec 10): raíz, juego en en/ y es/, páginas de contenido, archivo de casos,
// 404, redirecciones de créditos, robots.txt y sitemap.xml. Node 20+, sin dependencias.
// Determinista byte a byte: UTF-8 sin BOM, LF, sin fechas de generación y sin Intl [10.6.1].
// Nunca lee entrada/ ni herramientas/banco*.json.
import fs from 'node:fs';
import path from 'node:path';
import { posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEXTOS, RUTAS } from '../js/textos.js';
import {
  IDIOMAS,
  sumarDias,
  fechaMadrid,
  fechaDelDia,
  desofuscar,
  desofuscarFicha,
  desofuscarAfirmacion,
  desofuscarAclaracion,
  fechaDeReto,
  LANZAMIENTOS
} from '../js/diario.js';
import { desofuscarCodigo } from '../js/caja.js';

import { contienePalabraProhibida, analizarAnunciosActivos } from './temas.mjs';
import { leerCajas } from './caja.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// ---------- Constantes [10.1, 10.6.4] ----------

export const DOMINIO = 'https://identifaiit.com/';
export const CORREO = 'contacto@301juegodiario.es';
// Origen del servicio de estadísticas (21.13.9): https, sin ruta ni barra final.
export const RE_URL_ESTADISTICAS = /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+$/;

// script-src admite solo los scripts de AdSense (D-248) y de Cloudflare Web Analytics (D-251); connect-src solo el envío de
// Cloudflare y, solo con URL_ESTADISTICAS, el origen del servicio de estadísticas (21.14, D-426).
export function cspDe(estadisticas = null) {
  const origen = typeof estadisticas === 'string' && RE_URL_ESTADISTICAS.test(estadisticas) ? ` ${estadisticas}` : '';
  return `default-src 'self'; script-src 'self' https://pagead2.googlesyndication.com https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com${origen}; base-uri 'none'; object-src 'none'; form-action 'none'`;
}
// La de hoy (sin servicio de estadísticas).
export const CSP = cspDe(null);

// {url, errores} de js/estadisticas.js: `export const URL_ESTADISTICAS = null;` o con el origen del Worker. Nunca lanza.
export function analizarEstadisticas(texto) {
  const archivo = 'js/estadisticas.js';
  if (typeof texto !== 'string') return { url: null, errores: [`${archivo} no es un texto.`] };
  const definiciones = texto.match(/\bURL_ESTADISTICAS\s*=/g) ?? [];
  const m = /^export const URL_ESTADISTICAS = (null|'([^'\n]*)');[ \t]*\r?$/m.exec(texto);
  if (m === null || definiciones.length !== 1) {
    return { url: null, errores: [`${archivo}: debe definir una sola vez \`export const URL_ESTADISTICAS = null;\` (o con el origen del Worker entre comillas simples).`] };
  }
  if (m[1] === 'null') return { url: null, errores: [] };
  if (!RE_URL_ESTADISTICAS.test(m[2])) return { url: null, errores: [`${archivo}: URL_ESTADISTICAS debe ser null o un origen https sin ruta ni barra final (https://servicio.subdominio.workers.dev).`] };
  return { url: m[2], errores: [] };
}

// Sin js/estadisticas.js (aún no creado) no hay servicio: {url: null, errores: []}.
export function leerEstadisticas(raiz = RAIZ) {
  const f = path.join(raiz, 'js', 'estadisticas.js');
  return fs.existsSync(f) ? analizarEstadisticas(fs.readFileSync(f, 'utf8')) : { url: null, errores: [] };
}

function congelar(o) {
  for (const v of Object.values(o)) if (v && typeof v === 'object') congelar(v);
  return Object.freeze(o);
}

export const RUTAS_GUIAS = congelar({
  en: { guia_imagenes: 'how-to-spot-ai-images/', guia_desinformacion: 'how-to-spot-fake-news/' },
  es: { guia_imagenes: 'como-saber-si-una-imagen-es-ia/', guia_desinformacion: 'como-detectar-un-bulo/' }
});

export const DIRECCIONES_EXCEPTUADAS = Object.freeze([
  'en/how-to-spot-ai-images/',
  'en/how-to-spot-fake-news/',
  'es/como-saber-si-una-imagen-es-ia/',
  'es/como-detectar-un-bulo/'
]);

// Subcadenas que el juego (plantilla, en/index.html, es/index.html y js/) no puede contener [10.1.1].
export const SUBCADENAS_GUIAS = Object.freeze([
  'how-to-spot-ai-images',
  'how-to-spot-fake-news',
  'como-saber-si-una-imagen-es-ia',
  'como-detectar-un-bulo'
]);

// Claves publicadas en el orden del pie [10.6.4].
export const PAGINAS = Object.freeze([
  'sobre',
  'como_jugar',
  'metodo',
  'guia_imagenes',
  'guia_desinformacion',
  'archivo',
  'preguntas',
  'creditos',
  'privacidad',
  'cookies',
  'contacto'
]);

// Páginas cuyo cuerpo sale de herramientas/contenido/{idioma}/{clave}.html (créditos las escribe creditos.mjs).
export const CLAVES_CONTENIDO = Object.freeze(PAGINAS.filter((c) => c !== 'creditos'));
const GUIAS = Object.freeze(['guia_imagenes', 'guia_desinformacion']);
// Texto estático de la portada del juego (tipo bloque): se lee de contenido/{idioma}/portada.html pero no es página [20.6, 20.10].
export const CLAVE_PORTADA = 'portada';
export const ENLACES_PORTADA = Object.freeze(['https://301juegodiario.com/', 'https://oddy.today/']);
const RETOS_PORTADA = Object.freeze(['imagenes', 'afirmaciones', 'caja', 'mensaje']);
const PLANTILLAS = Object.freeze(['juego', 'raiz', 'pagina', 'archivo-dia', 'archivo-indice', 'archivo-caja', '404']);
const NOMBRE_IDIOMA = Object.freeze({ en: 'English', es: 'Español' });
const LOCALE_OG = Object.freeze({ en: 'en_US', es: 'es_ES' });
const SUFIJO_TITULO = ' · identifAI-it';
export const ARCHIVOS_CREDITOS_REDIRECCION = Object.freeze({ en: 'creditos.html', es: 'creditos.es.html' });
export const ARCHIVOS_CREDITOS_PAGINA = Object.freeze({ en: 'en/credits/index.html', es: 'es/creditos/index.html' });

// ---------- AdSense: configuración, huecos y aviso legal [spec 13] ----------

export const RE_EDITOR = /^ca-pub-\d{16}$/;
export const RE_HUECO = /(?<!\[)\[[A-ZÁÉÍÓÚÜÑ][A-ZÁÉÍÓÚÜÑ0-9 ,.;:'’()\/_-]*\](?!\])/gu;
// Subcadenas que nada publicado ni js/ puede contener mientras ANUNCIOS_ACTIVOS = false [13.2.1].
export const SUBCADENAS_GOOGLE = Object.freeze(['adsbygoogle', 'googlesyndication', 'googletagservices', 'doubleclick', 'fundingchoices']);
export const AJUSTES_NULOS = Object.freeze({ editor: null, anunciosActivos: false, publicable: false, estadisticas: null });
export const RE_ADS_TXT = /^google\.com, pub-\d{16}, DIRECT, f08c47fec0942fa0\n$/;

// {editor, errores}. Nunca lanza.
export function analizarAdsense(texto) {
  try {
    const o = JSON.parse(texto);
    if (o === null || typeof o !== 'object' || Array.isArray(o)) return { editor: null, errores: ['herramientas/adsense.json debe ser un objeto JSON.'] };
    const errores = [];
    if (o.version !== 1) errores.push('herramientas/adsense.json: version debe ser 1.');
    if (!Object.hasOwn(o, 'editor')) errores.push('herramientas/adsense.json: falta editor.');
    else if (o.editor !== null && !(typeof o.editor === 'string' && RE_EDITOR.test(o.editor))) {
      errores.push('herramientas/adsense.json: editor debe ser null o ca-pub- seguido de 16 dígitos.');
    }
    for (const c of Object.keys(o)) if (c !== 'version' && c !== 'editor') errores.push(`herramientas/adsense.json: sobra el campo ${c}.`);
    return { editor: errores.length === 0 ? o.editor : null, errores };
  } catch (e) {
    return { editor: null, errores: [`herramientas/adsense.json no es JSON válido (${e.message}).`] };
  }
}

export function leerAdsense(raiz = RAIZ) {
  const f = path.join(raiz, 'herramientas', 'adsense.json');
  if (!fs.existsSync(f)) return { editor: null, errores: ['Falta herramientas/adsense.json.'] };
  return analizarAdsense(fs.readFileSync(f, 'utf8'));
}

export function metaAdsense(editor) {
  return typeof editor === 'string' && RE_EDITOR.test(editor) ? `<meta name="google-adsense-account" content="${editor}">` : '';
}

// Script oficial de AdSense, tal como lo da Google (D-248). Solo en <head>, sin bloques de anuncio.
export const RE_SCRIPT_ADSENSE = /<script async src="https:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-\d{16}" crossorigin="anonymous"><\/script>/g;
export const RE_SRC_ADSENSE = /^https:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-\d{16}$/;
export function scriptAdsense(editor) {
  return typeof editor === 'string' && RE_EDITOR.test(editor)
    ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${editor}" crossorigin="anonymous"></script>`
    : '';
}

// Cloudflare Web Analytics (D-251): sin cookies, en <head> de todas las páginas, tal como lo da Cloudflare.
export const SCRIPT_CLOUDFLARE = `<!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "ddb95841742f462589f1845666d5e0e9"}'></script><!-- End Cloudflare Web Analytics -->`;
export const RE_SCRIPT_CLOUDFLARE = /<!-- Cloudflare Web Analytics --><script type='module' src='https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js' data-cf-beacon='\{"token": "[0-9a-f]{32}"\}'><\/script><!-- End Cloudflare Web Analytics -->/g;

export function contenidoAdsTxt(editor) {
  return typeof editor === 'string' && RE_EDITOR.test(editor) ? `google.com, ${editor.slice(3)}, DIRECT, f08c47fec0942fa0\n` : null;
}

// Huecos "[NIF]" sin rellenar, en orden y sin repetir. Nunca lanza.
export function huecosSinRellenar(texto) {
  if (typeof texto !== 'string') return [];
  return [...new Set([...texto.matchAll(RE_HUECO)].map((m) => m[0]))];
}

// true solo con ANUNCIOS_ACTIVOS === true y el aviso legal de los dos idiomas sin huecos [13.7.3].
export function avisoLegalPublicable({ anunciosActivos, contenido } = {}) {
  if (anunciosActivos !== true) return false;
  return IDIOMAS.every((i) => typeof contenido?.[i]?.aviso_legal === 'string' && huecosSinRellenar(contenido[i].aviso_legal).length === 0);
}

export function paginasPublicadas(publicable) {
  return publicable ? [...PAGINAS, 'aviso_legal'] : PAGINAS;
}

// {editor, anunciosActivos, publicable} a partir de las entradas (o de lo que inyecten los tests).
export function ajustesDe({ adsense, anunciosActivos, contenido, estadisticas = null } = {}) {
  const editor = typeof adsense?.editor === 'string' && RE_EDITOR.test(adsense.editor) ? adsense.editor : null;
  const activos = anunciosActivos === true;
  const url = typeof estadisticas === 'string' && RE_URL_ESTADISTICAS.test(estadisticas) ? estadisticas : null;
  return { editor, anunciosActivos: activos, publicable: avisoLegalPublicable({ anunciosActivos: activos, contenido }), estadisticas: url };
}

// Ajustes de AdSense de un proyecto sin leer el calendario (los usa creditos.mjs): {editor, anunciosActivos, publicable, errores}.
export function leerAjustes(raiz = RAIZ) {
  const adsense = leerAdsense(raiz);
  const contenido = {};
  for (const idioma of IDIOMAS) {
    const fa = path.join(raiz, 'herramientas', 'contenido', idioma, 'aviso_legal.html');
    contenido[idioma] = fs.existsSync(fa) ? { aviso_legal: lf(fs.readFileSync(fa, 'utf8')) } : {};
  }
  const fMain = path.join(raiz, 'js', 'main.js');
  const anunciosActivos = fs.existsSync(fMain) ? analizarAnunciosActivos(fs.readFileSync(fMain, 'utf8')) === true : false;
  const stats = leerEstadisticas(raiz);
  return { ...ajustesDe({ adsense, anunciosActivos, contenido, estadisticas: stats.url }), errores: [...adsense.errores, ...stats.errores] };
}

// Recursos que las páginas enlazan y que aún no existen (comprobarSitio no los da por error y validar solo avisa).
// Vacía desde la fase 5: js/raiz.js ya existe.
export const RECURSOS_PENDIENTES = Object.freeze([]);

export const ROBOTS = `User-agent: *
Disallow: /docs/
Disallow: /herramientas/
Disallow: /tests/

Sitemap: ${DOMINIO}sitemap.xml
`;

export const DESOFUSCADORES = Object.freeze({
  bit: desofuscar,
  ficha: desofuscarFicha,
  afirmacion: desofuscarAfirmacion,
  aclaracion: desofuscarAclaracion,
  codigo: desofuscarCodigo
});

// ---------- Rutas ----------

export function rutasDe(idioma) {
  return { ...RUTAS[idioma], ...RUTAS_GUIAS[idioma] };
}

export function rutaExceptuada(ruta) {
  if (typeof ruta !== 'string') return false;
  return DIRECCIONES_EXCEPTUADAS.some((d) => ruta === d || ruta === `${d}index.html`);
}

export function palabraProhibidaEnRuta(ruta) {
  if (typeof ruta !== 'string') return false;
  return contienePalabraProhibida(ruta) !== null && !rutaExceptuada(ruta);
}

// Ruta desde la raíz del sitio, sin / inicial: ruta('es', 'archivo_dia', 12) = 'es/archivo/caso-12/'.
export function ruta(idioma, clave, n) {
  const r = rutasDe(idioma)?.[clave];
  if (typeof r !== 'string') throw new RangeError(`Página desconocida: ${idioma}/${clave}`);
  if (r.includes('{n}')) {
    if (!Number.isInteger(n)) throw new RangeError(`La página ${clave} necesita el número de caso.`);
    return `${idioma}/${r.replace('{n}', String(n))}`;
  }
  return `${idioma}/${r}`;
}

export function prefijo(profundidad) {
  return '../'.repeat(profundidad);
}

// Href relativo entre dos carpetas del sitio: relativa('es/como-jugar/', 'es/archivo/') = '../archivo/'.
export function relativa(desde, hasta) {
  const a = desde.split('/').filter(Boolean);
  const b = hasta.split('/').filter(Boolean);
  let comun = 0;
  while (comun < a.length && comun < b.length && a[comun] === b[comun]) comun++;
  const subir = '../'.repeat(a.length - comun);
  const resto = b.slice(comun).join('/');
  const bajar = resto === '' ? '' : `${resto}${hasta.endsWith('/') ? '/' : ''}`;
  return `${subir}${bajar}` || './';
}

// ---------- Textos y HTML ----------

export function escaparHtml(texto) {
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function desescaparHtml(texto) {
  return texto.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

export function rellenar(plantilla, valores) {
  return String(plantilla).replace(/\{(\w+)\}/g, (marca, clave) => (Object.hasOwn(valores, clave) ? String(valores[clave]) : marca));
}

const lf = (t) => String(t).replace(/\r\n?/g, '\n');
const conSaltoFinal = (t) => `${t.replace(/\n+$/, '')}\n`;

// Claves con variante `<clave>_mensaje` que sustituye a la clave cuando hay lanzamiento de Mensaje interceptado [18.11.2].
// Lista cerrada: otras claves `*_mensaje` (cargando.texto_mensaje, casos.vacia_mensaje...) son textos propios del reto, no variantes.
const CLAVES_CON_VARIANTE_MENSAJE = Object.freeze(new Set(['raiz.lema', 'seo.descripcion_juego']));
function textoDe(idioma, clave, mensaje = false) {
  if (mensaje && CLAVES_CON_VARIANTE_MENSAJE.has(clave)) {
    let alt = TEXTOS[idioma];
    for (const parte of `${clave}_mensaje`.split('.')) alt = alt?.[parte];
    if (typeof alt === 'string') return alt;
  }
  let v = TEXTOS[idioma];
  for (const parte of clave.split('.')) v = v?.[parte];
  if (typeof v !== 'string') throw new Error(`Texto inexistente o no es una cadena: ${idioma}.${clave}`);
  return v;
}

// Solo para marcadores {{enlace:clave}}: las del juego no incluyen las guías.
const CLAVES_ENLACE = new Set(['juego', ...PAGINAS]);

// DP-201: anclas neutras de las secciones por juego de Cómo jugar. {{enlace:como_jugar#imagenes}} -> .../como-jugar/#como-jugar-imagenes.
const idAnclaComoJugar = (reto) => `como-jugar-${reto}`;
function anclaDeEnlace(clave, ancla) {
  if (ancla === undefined) return '';
  if (clave !== 'como_jugar' || !RETOS_PORTADA.includes(ancla)) throw new Error(`Ancla de enlace no válida: {{enlace:${clave}#${ancla}}}`);
  return `#${idAnclaComoJugar(ancla)}`;
}

/**
 * Sustituye en una pasada {{marca}} y [[texto]]:
 *  - {{enlace:clave}} y {{enlace:idioma:clave}}: href relativo desde `carpeta`.
 *  - {{pulsado:idioma}}: "true" si es el idioma de la página.
 *  - {{otra}}: valor de `valores`. Una marca desconocida lanza (nunca queda ninguna sin sustituir).
 *  - [[grupo.clave]], [[en:grupo.clave]], [[es:grupo.clave]]: TEXTOS escapado.
 * Lo insertado no se vuelve a analizar.
 */
function llenar(plantilla, { idioma, carpeta, valores = {}, soloJuego = false, mensaje = false }) {
  return plantilla.replace(/\{\{([^{}]+)\}\}|\[\[([^[\]]+)\]\]/g, (_, marca, texto) => {
    if (texto !== undefined) {
      const m = /^(en|es):(.+)$/.exec(texto);
      return escaparHtml(m ? textoDe(m[1], m[2], mensaje) : textoDe(idioma, texto, mensaje));
    }
    const partes = marca.split(':');
    if (partes[0] === 'enlace') {
      const lang = partes.length === 3 ? partes[1] : idioma;
      const [clave, ancla] = partes[partes.length - 1].split('#');
      if (!CLAVES_ENLACE.has(clave) || !IDIOMAS.includes(lang)) throw new Error(`Marcador de enlace no válido: {{${marca}}}`);
      if (soloJuego && Object.hasOwn(RUTAS_GUIAS[lang], clave)) {
        throw new Error(`El juego no puede enlazar a las guías: {{${marca}}}`);
      }
      return relativa(carpeta, ruta(lang, clave)) + anclaDeEnlace(clave, ancla);
    }
    if (partes[0] === 'pulsado' && partes.length === 2) return String(idioma === partes[1]);
    if (Object.hasOwn(valores, marca)) return String(valores[marca]);
    throw new Error(`Marcador desconocido: {{${marca}}}`);
  });
}

// Cada etiqueta con data-texto-aria="g.c" recibe aria-label con su valor [10.4.1].
function ponerAriaLabels(html, idioma) {
  return html.replace(/(<[a-zA-Z][^<>]*?\sdata-texto-aria="([^"]+)")([^<>]*>)/g, (_, ini, clave, fin) => {
    return `${ini} aria-label="${escaparHtml(textoDe(idioma, clave))}"${fin}`;
  });
}

// ---------- Cabecera [10.7.1] ----------

function jsonLd(obj) {
  return `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;
}

const ORGANIZACION = { '@type': 'Organization', name: 'identifAI-it', url: DOMINIO };

function jsonLdWebSite(inLanguage, description) {
  return { '@context': 'https://schema.org', '@type': 'WebSite', name: 'identifAI-it', alternateName: ['identifaiit', 'IdentifAI-it', 'identifai it', 'IdentifAI'], url: DOMINIO, inLanguage, description };
}

export function cabecera({ idioma, titulo, descripcion, ruta: rutaCanonica, alternativas, xDefault, noindex = false, og = 'website', pref, css, jsonld = null, editor = null, estadisticas = null }) {
  const e = escaparHtml;
  const otro = idioma === 'en' ? 'es' : 'en';
  const url = (r) => `${DOMINIO}${r}`;
  const lineas = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
    `<meta http-equiv="Content-Security-Policy" content="${cspDe(estadisticas)}">`,
    `<title>${e(titulo)}</title>`,
    `<meta name="description" content="${e(descripcion)}">`
  ];
  if (noindex) lineas.push('<meta name="robots" content="noindex">');
  lineas.push(SCRIPT_CLOUDFLARE);
  if (metaAdsense(editor)) lineas.push(metaAdsense(editor), scriptAdsense(editor));
  lineas.push(
    `<link rel="canonical" href="${url(rutaCanonica)}">`,
    `<link rel="alternate" hreflang="en" href="${url(alternativas.en)}">`,
    `<link rel="alternate" hreflang="es" href="${url(alternativas.es)}">`,
    `<link rel="alternate" hreflang="x-default" href="${url(xDefault)}">`,
    `<meta property="og:type" content="${og}">`,
    '<meta property="og:site_name" content="identifAI-it">',
    `<meta property="og:title" content="${e(titulo)}">`,
    `<meta property="og:description" content="${e(descripcion)}">`,
    `<meta property="og:url" content="${url(rutaCanonica)}">`,
    `<meta property="og:image" content="${url(`img/og/portada-${idioma}.png`)}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${e(TEXTOS[idioma].seo.og_alt)}">`,
    `<meta property="og:locale" content="${LOCALE_OG[idioma]}">`,
    `<meta property="og:locale:alternate" content="${LOCALE_OG[otro]}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<link rel="icon" href="${pref}img/ui/icono.svg" type="image/svg+xml">`
  );
  for (const c of css) lineas.push(`<link rel="stylesheet" href="${pref}css/${c}.css">`);
  if (jsonld) lineas.push(jsonLd(jsonld));
  return lineas.join('\n');
}

// ---------- Contenidos [10.6.3] ----------

const TAGS_CONTENIDO = new Set(['h2', 'h3', 'p', 'ul', 'ol', 'li', 'a', 'strong', 'em', 'blockquote', 'dl', 'dt', 'dd']);
const CAMPOS_COMUNES = ['titulo', 'descripcion', 'h1', 'tipo'];
const CAMPOS_ARTICULO = ['publicado', 'modificado'];
const RE_ISO = /^\d{4}-\d{2}-\d{2}$/;
const largo = (s) => [...s].length;

// Marcas de contenido condicionado: solo-mensaje (solo con lanzamiento) y sin-mensaje (solo sin él) de Mensaje interceptado;
// solo-estadisticas (solo con URL_ESTADISTICAS, 21.11.2) y sin-estadisticas (solo sin ella, para frases que cambian).
const MARCAS = ['solo-mensaje', 'sin-mensaje', 'solo-estadisticas', 'sin-estadisticas'];

/**
 * Contenido condicionado de Mensaje interceptado [18.11.2, 18c.10.1]: entre <!-- solo-mensaje --> y <!-- /solo-mensaje -->,
 * sin lanzamiento se quita el bloque (marcas incluidas) y con él solo las marcas; entre <!-- sin-mensaje --> y
 * <!-- /sin-mensaje --> es al revés. Lanza un Error con la línea si no están emparejadas o se anidan (ni dentro de sí mismas
 * ni un tipo dentro del otro).
 */
export function resolverMarcasMensaje(texto, lanzado, estadisticas = false) {
  const visible = (tipo) => (tipo === 'solo-mensaje' ? lanzado : tipo === 'sin-mensaje' ? !lanzado : tipo === 'solo-estadisticas' ? estadisticas : !estadisticas);
  const salida = [];
  let abierta = null; // {tipo, linea}
  const lineas = lf(texto).split('\n');
  lineas.forEach((linea, k) => {
    const t = linea.trim();
    const m = MARCAS.map((tipo) => [tipo, t === `<!-- ${tipo} -->` ? 'abre' : t === `<!-- /${tipo} -->` ? 'cierra' : null]).find(([, x]) => x !== null);
    if (!m) {
      const mala = MARCAS.find((tipo) => linea.includes(tipo));
      if (mala) throw new Error(`línea ${k + 1}: marca ${mala} mal escrita (debe ir sola en su línea).`);
      if (abierta === null || visible(abierta.tipo)) salida.push(linea);
      return;
    }
    const [tipo, accion] = m;
    if (accion === 'abre') {
      if (abierta !== null) throw new Error(`línea ${k + 1}: marca ${tipo} anidada (${abierta.tipo} abre en la línea ${abierta.linea}).`);
      abierta = { tipo, linea: k + 1 };
    } else {
      if (abierta === null || abierta.tipo !== tipo) throw new Error(`línea ${k + 1}: cierre de ${tipo} sin apertura.`);
      abierta = null;
    }
  });
  if (abierta !== null) throw new Error(`línea ${abierta.linea}: apertura de ${abierta.tipo} sin cierre.`);
  return salida.join('\n');
}

export function analizarContenido(texto, rutaArchivo = 'contenido', lanzado = LANZAMIENTOS.mensaje !== undefined, estadisticas = false) {
  const errores = [];
  const err = (m) => errores.push(`${rutaArchivo}: ${m}`);
  try {
    if (typeof texto !== 'string') return { meta: {}, cuerpo: '', errores: [`${rutaArchivo}: el contenido no es un texto.`] };
    let t = lf(texto).replace(/^\uFEFF/, '');
    try {
      t = resolverMarcasMensaje(t, lanzado, estadisticas);
    } catch (e) {
      return { meta: {}, cuerpo: '', errores: [`${rutaArchivo}: ${e.message}`] };
    }
    const m = /^<!--\n([\s\S]*?)\n-->\n?([\s\S]*)$/.exec(t);
    if (!m) return { meta: {}, cuerpo: '', errores: [`${rutaArchivo}: falta la cabecera de metadatos entre <!-- y -->.`] };
    const meta = {};
    for (const linea of m[1].split('\n')) {
      const campo = /^(\w+):[ \t]*(.*)$/.exec(linea);
      if (!campo) {
        err(`línea de cabecera no válida: "${linea}".`);
        continue;
      }
      if (Object.hasOwn(meta, campo[1])) err(`campo repetido: ${campo[1]}.`);
      meta[campo[1]] = campo[2].trim();
    }
    // descripcion_mensaje [18.8.2]: opcional; con lanzamiento sustituye a descripcion, sin él se ignora.
    const descMensaje = meta.descripcion_mensaje;
    delete meta.descripcion_mensaje;
    if (descMensaje !== undefined) {
      if (descMensaje === '' || largo(descMensaje) < 70 || largo(descMensaje) > 155) err(`descripcion_mensaje mide ${largo(descMensaje)} caracteres (debe medir entre 70 y 155).`);
      else if (lanzado) meta.descripcion = descMensaje;
    }
    // titulo_mensaje y h1_mensaje (18c.10.1): como descripcion_mensaje, con las mismas comprobaciones que titulo y h1.
    for (const [campo, destino] of [['titulo_mensaje', 'titulo'], ['h1_mensaje', 'h1']]) {
      const v = meta[campo];
      delete meta[campo];
      if (v === undefined) continue;
      if (v === '') err(`${campo} está vacío.`);
      else if (destino === 'titulo' && largo(v + SUFIJO_TITULO) > 60) err(`${campo} con el sufijo mide ${largo(v + SUFIJO_TITULO)} caracteres (máximo 60).`);
      else if (lanzado) meta[destino] = v;
    }
    const cuerpo = m[2].trim();
    const base = path.basename(String(rutaArchivo)).replace(/\.html$/, '');
    const esBloque = meta.tipo === 'bloque';
    if (meta.tipo !== undefined && meta.tipo !== 'articulo' && meta.tipo !== 'pagina' && !esBloque) err(`tipo desconocido: "${meta.tipo}".`);
    if (esBloque && base !== CLAVE_PORTADA) err('el tipo bloque solo vale para portada.');
    if (!esBloque && base === CLAVE_PORTADA) err('portada debe ser de tipo bloque.');
    const permitidos = esBloque ? ['tipo'] : [...CAMPOS_COMUNES, ...(meta.tipo === 'articulo' ? CAMPOS_ARTICULO : [])];
    for (const c of permitidos) if (meta[c] === undefined || meta[c] === '') err(`falta el campo ${c}.`);
    for (const c of Object.keys(meta)) if (!permitidos.includes(c)) err(`sobra el campo ${c}.`);
    if (CLAVES_CONTENIDO.includes(base) && (meta.tipo === 'articulo' || meta.tipo === 'pagina')) {
      const esperado = GUIAS.includes(base) ? 'articulo' : 'pagina';
      if (meta.tipo !== esperado) err(GUIAS.includes(base) ? 'las guías son de tipo articulo.' : 'solo las guías son de tipo articulo.');
    }
    if (meta.tipo === 'articulo') {
      for (const c of CAMPOS_ARTICULO) if (meta[c] && !RE_ISO.test(meta[c])) err(`${c} debe ser una fecha AAAA-MM-DD.`);
    }
    if (meta.titulo && largo(meta.titulo + SUFIJO_TITULO) > 60) err(`el título con el sufijo mide ${largo(meta.titulo + SUFIJO_TITULO)} caracteres (máximo 60).`);
    if (meta.descripcion && (largo(meta.descripcion) < 70 || largo(meta.descripcion) > 155)) {
      err(`la descripción mide ${largo(meta.descripcion)} caracteres (debe medir entre 70 y 155).`);
    }

    // Cuerpo: etiquetas, atributos y marcadores permitidos.
    if (/<!--/.test(cuerpo)) err('contiene un comentario HTML.');
    for (const tag of cuerpo.matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^>]*)>/g)) {
      const [, cierre, nombre, resto] = tag;
      const n = nombre.toLowerCase();
      if (!TAGS_CONTENIDO.has(n)) {
        err(`etiqueta no permitida: <${n}>.`);
        continue;
      }
      if (cierre) continue;
      const attrs = [...resto.matchAll(/([a-zA-Z_:][\w:.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)];
      const nombres = attrs.map((a) => a[1].toLowerCase());
      for (const a of nombres) {
        if (n === 'a' && (a === 'href' || a === 'rel')) continue;
        err(`atributo no permitido en <${n}>: ${a}.`);
      }
      if (n === 'a') {
        const href = attrs.find((a) => a[1].toLowerCase() === 'href');
        const rel = attrs.find((a) => a[1].toLowerCase() === 'rel');
        const valor = href ? (href[2] ?? href[3] ?? href[4] ?? '') : null;
        if (valor === null) err('un enlace no tiene href.');
        else if (valor === '{{correo}}') {
          /* correcto */
        } else if (/^\{\{enlace:\w+(?:#\w+)?\}\}$/.test(valor)) {
          /* se comprueba abajo */
        } else if (/^https:\/\//i.test(valor)) {
          if (esBloque && !ENLACES_PORTADA.includes(valor)) err(`el enlace externo ${valor} no está en la lista blanca de la portada.`);
          const relValor = rel ? (rel[2] ?? rel[3] ?? rel[4] ?? '') : '';
          if (!relValor.split(/\s+/).includes('noopener')) err(`el enlace externo ${valor} necesita rel="noopener".`);
        } else err(`enlace no permitido: "${valor}" (solo {{enlace:clave}}, {{correo}} o https://).`);
      }
    }
    for (const marca of cuerpo.matchAll(/\{\{([^{}]*)\}\}/g)) {
      const x = marca[1];
      const e = /^enlace:(\w+)(?:#(\w+))?$/.exec(x);
      if (e) {
        if (!CLAVES_ENLACE.has(e[1])) err(`{{${x}}} no existe.`);
        else if (e[2] !== undefined && !(e[1] === 'como_jugar' && RETOS_PORTADA.includes(e[2]))) err(`{{${x}}}: ancla no válida.`);
      } else if (x === 'ejemplos') {
        if (base !== 'guia_imagenes') err('{{ejemplos}} solo vale en guia_imagenes.');
      } else if (x !== 'correo') err(`marcador desconocido {{${x}}}.`);
    }
    if (/\{\{[^{}]*$/.test(cuerpo) || /\[\[/.test(cuerpo)) err('marcador mal formado.');
    if (esBloque && base === CLAVE_PORTADA) {
      // Cuatro h3 de juego, uno por reto, con el nombre exacto del idioma [20.6.2].
      const deRuta = /contenido[\\/](en|es)[\\/]/.exec(String(rutaArchivo))?.[1];
      const h3 = [...cuerpo.matchAll(/<h3>([\s\S]*?)<\/h3>/g)].map((x) => desescaparHtml(x[1].replace(/<[^>]*>/g, '')).trim());
      const cuentas = (i) => RETOS_PORTADA.map((r) => h3.filter((t) => t === TEXTOS[i].portada[`reto_${r}`]).length);
      if (!(deRuta ? [deRuta] : IDIOMAS).some((i) => cuentas(i).every((c) => c === 1))) {
        const i = deRuta ?? 'en';
        cuentas(i).forEach((c, k) => {
          if (c !== 1) err(`el h3 de juego "${TEXTOS[i].portada[`reto_${RETOS_PORTADA[k]}`]}" debe aparecer exactamente una vez (aparece ${c}).`);
        });
      }
    }
    return { meta, cuerpo, errores };
  } catch (e) {
    return { meta: {}, cuerpo: '', errores: [...errores, `${rutaArchivo}: no se pudo analizar (${e.message}).`] };
  }
}

// ---------- Archivo: qué días y datos [10.8] ----------

export function ultimoDiaArchivable(ahoraMs) {
  // [11.5.1] El día es el mismo para todos: hoy en Madrid es D, archivable hasta D-1.
  return sumarDias(fechaMadrid(ahoraMs), -1);
}

function diasDeMeses(meses) {
  return (meses ?? []).flatMap((m) => (Array.isArray(m?.dias) ? m.dias : []));
}

// Unión de los días de Images y Fact or Fake [16.9.1]; la caja tiene su propia página (cajasTerminadas).
export function diasArchivables({ calendario, meses, ahoraMs }) {
  const lanzamiento = calendario?.lanzamiento ?? null;
  if (lanzamiento === null) return [];
  const ultimo = ultimoDiaArchivable(ahoraMs);
  const ns = new Set([...(calendario?.dias ?? []).map((d) => d.n), ...diasDeMeses(meses).map((d) => d.n)]);
  return [...ns]
    .sort((a, b) => a - b)
    .map((n) => ({ n, fecha: fechaDelDia(lanzamiento, n) }))
    .filter((d) => d.fecha !== null && d.fecha <= ultimo);
}

// Solo se llama con días de diasArchivables: es lo único que se descifra [10.8.2].
export function datosDelDia({ calendario, meses, n, desofuscadores = DESOFUSCADORES }) {
  const fecha = fechaDelDia(calendario?.lanzamiento ?? null, n);
  const dImg = (calendario?.dias ?? []).find((d) => d.n === n) ?? null;
  const dFact = diasDeMeses(meses).find((d) => d.n === n) ?? null;
  const falla = (que) => {
    throw new Error(`No se puede descifrar ${que} del día ${n}.`);
  };
  const tipo = (bit) => (bit === 1 ? 'generada' : 'autentica');
  let imagenes = null;
  if (dImg) {
    imagenes = dImg.pruebas.map((id, i) => {
      const ficha = {};
      for (const idioma of IDIOMAS) {
        ficha[idioma] = desofuscadores.ficha(dImg.fichas[idioma][i], dImg.clave, n, i, idioma);
        if (ficha[idioma] === null) falla(`la ficha ${i + 1} (${idioma})`);
      }
      return { id, verdad: tipo(desofuscadores.bit(dImg.clave, n, i)), ficha };
    });
  }
  let afirmaciones = null;
  if (dFact) {
    afirmaciones = [0, 1, 2, 3, 4].map((i) => {
      const texto = {};
      const aclaracion = {};
      for (const idioma of IDIOMAS) {
        texto[idioma] = desofuscadores.afirmacion(dFact.textos[idioma][i], dFact.clave, n, i, idioma);
        aclaracion[idioma] = desofuscadores.aclaracion(dFact.fichas[idioma][i], dFact.clave, n, i, idioma);
        if (texto[idioma] === null || aclaracion[idioma] === null) falla(`la afirmación ${i + 1} (${idioma})`);
      }
      return { verdad: tipo(desofuscadores.bit(dFact.clave, n, i)), texto, aclaracion };
    });
  }
  const tema = (dImg ?? dFact)?.tema ?? null;
  if (tema === null) throw new Error(`El día ${n} no tiene imágenes ni afirmaciones (sin tema): no se puede archivar.`);
  return { n, fecha, tema, imagenes, afirmaciones };
}

// ---------- Páginas ----------

function fechaVisible(fechaISO, idioma) {
  const [a, m, d] = fechaISO.split('-').map(Number);
  const T = TEXTOS[idioma].archivo;
  return rellenar(T.fecha, { d, mes: T.meses[m - 1], a });
}

function carpetaDeRuta(r) {
  return r;
}

// Menú de la cabecera de las páginas de contenido: lo esencial a un toque (portada, reglas, guías, archivo, contacto).
const CLAVES_MENU = Object.freeze([['sobre', 'corto_sobre'], ['como_jugar', 'corto_como_jugar'], ['guia_imagenes', 'corto_guia_imagenes'], ['guia_desinformacion', 'corto_guia_desinformacion'], ['archivo', 'corto_archivo'], ['contacto', 'corto_contacto']]);

function enlacesMenu(idioma, carpeta, actual) {
  return CLAVES_MENU.map(([clave, texto]) => {
    const cur = clave === actual ? ' aria-current="page"' : '';
    return `  <a href="${relativa(carpeta, ruta(idioma, clave))}"${cur}>${escaparHtml(TEXTOS[idioma].pie[texto])}</a>`;
  }).join('\n');
}

function enlacesPie(idioma, carpeta, actual, ajustes = AJUSTES_NULOS) {
  const lis = paginasPublicadas(ajustes.publicable).map((clave) => {
    const href = relativa(carpeta, ruta(idioma, clave));
    const cur = clave === actual ? ' aria-current="page"' : '';
    return `      <li><a href="${href}"${cur}>${escaparHtml(TEXTOS[idioma].pie[clave])}</a></li>`;
  });
  if (ajustes.anunciosActivos) {
    lis.push(`      <li><a href="${relativa(carpeta, ruta(idioma, 'cookies'))}" data-consentimiento="">${escaparHtml(TEXTOS[idioma].pie.consentimiento)}</a></li>`);
  }
  return lis.join('\n');
}

/**
 * Página con la plantilla de contenido (cabecera, pie, enlace al otro idioma). La usan el contenido, el archivo y los créditos.
 * `cuerpo` ya lleva su h1. `clave`/`n` fijan la dirección y la pareja en el otro idioma.
 */
export function generarPagina({
  idioma,
  clave,
  n,
  titulo,
  descripcion,
  cuerpo,
  plantillas,
  contenedor = 'div',
  dataPagina = 'contenido',
  noindex = false,
  jsonld = null,
  conSufijo = true,
  editor,
  ajustes
}) {
  ajustes = ajustes ?? { ...AJUSTES_NULOS, editor: editor ?? null };
  const otro = idioma === 'en' ? 'es' : 'en';
  const rutaPropia = ruta(idioma, clave, n);
  const carpeta = carpetaDeRuta(rutaPropia);
  const pref = prefijo(carpeta.split('/').filter(Boolean).length);
  const rutaEn = ruta('en', clave, n);
  const tituloFinal = conSufijo ? `${titulo}${SUFIJO_TITULO}` : titulo;
  const cab = cabecera({
    idioma,
    titulo: tituloFinal,
    descripcion,
    ruta: rutaPropia,
    alternativas: { en: rutaEn, es: ruta('es', clave, n) },
    xDefault: rutaEn,
    noindex,
    og: jsonld?.['@type'] === 'Article' ? 'article' : 'website',
    pref,
    css: ['variables', 'base', 'paginas'],
    jsonld,
    editor: ajustes.editor,
    estadisticas: ajustes.estadisticas ?? null
  });
  const html = llenar(plantillas.pagina, {
    idioma,
    carpeta,
    valores: {
      idioma,
      cabecera: cab,
      pagina: dataPagina,
      contenedor,
      cuerpo,
      pie: enlacesPie(idioma, carpeta, clave, ajustes),
      menu: enlacesMenu(idioma, carpeta, clave),
      enlace_otro: relativa(carpeta, ruta(otro, clave, n)),
      otro_idioma: otro,
      otro_nombre: NOMBRE_IDIOMA[otro],
      correo: `mailto:${CORREO}`,
      correo_texto: CORREO
    }
  });
  return conSaltoFinal(html);
}

function cuerpoDeContenido(cuerpo, { idioma, carpeta, ejemplos }) {
  return cuerpo
    .replace(/\{\{enlace:(\w+)(?:#(\w+))?\}\}/g, (_, clave, ancla) => relativa(carpeta, ruta(idioma, clave)) + anclaDeEnlace(clave, ancla))
    .replace(/\{\{correo\}\}/g, `mailto:${CORREO}`)
    .replace(/\{\{ejemplos\}\}\n?/g, () => (ejemplos ? `${ejemplos}\n` : ''));
}

function analizarOFalla(texto, rutaArchivo, ajustes = AJUSTES_NULOS) {
  const a = analizarContenido(texto, rutaArchivo, ajustes.mensaje === true, (ajustes.estadisticas ?? null) !== null);
  if (a.errores.length > 0) throw new Error(a.errores.join('\n'));
  return a;
}

/**
 * Bloque de texto estático de la portada [20.6, 20.10]. Pura. Los {{enlace:…}} (guías incluidas) se resuelven desde la carpeta
 * del juego de SU idioma ('en/' o 'es/'), {{correo}} y data-reto-texto en los cuatro h3 de juego (por orden de los retos).
 */
export function bloquePortada({ idioma, texto, lanzado = LANZAMIENTOS.mensaje !== undefined, estadisticas = false }) {
  const a = analizarContenido(texto, `herramientas/contenido/${idioma}/${CLAVE_PORTADA}.html`, lanzado, estadisticas);
  if (a.errores.length > 0) throw new Error(a.errores.join('\n'));
  const nombres = RETOS_PORTADA.map((r) => TEXTOS[idioma].portada[`reto_${r}`]);
  const cuerpo = cuerpoDeContenido(a.cuerpo, { idioma, carpeta: ruta(idioma, 'juego'), ejemplos: '' });
  return cuerpo.replace(/<h3>([\s\S]*?)<\/h3>/g, (todo, interior) => {
    const k = nombres.indexOf(desescaparHtml(interior.replace(/<[^>]*>/g, '')).trim());
    return k < 0 ? todo : `<h3 data-reto-texto="${RETOS_PORTADA[k]}">${interior}</h3>`;
  });
}

// DP-201: los h2 de los cuatro juegos de Cómo jugar reciben un id neutro (por el nombre exacto del juego en el idioma).
export function ponerIdsComoJugar(html, idioma) {
  const nombres = RETOS_PORTADA.map((r) => TEXTOS[idioma].portada[`reto_${r}`]);
  return html.replace(/<h2>([\s\S]*?)<\/h2>/g, (todo, interior) => {
    const k = nombres.indexOf(desescaparHtml(interior.replace(/<[^>]*>/g, '')).trim());
    return k < 0 ? todo : `<h2 id="${idAnclaComoJugar(RETOS_PORTADA[k])}">${interior}</h2>`;
  });
}

// Página de contenido (claves de CLAVES_CONTENIDO salvo el índice del archivo).
export function generarPaginaContenido({ idioma, clave, texto, plantillas, ejemplos = '', ajustes = AJUSTES_NULOS }) {
  const a = analizarOFalla(texto, `herramientas/contenido/${idioma}/${clave}.html`, ajustes);
  const carpeta = ruta(idioma, clave);
  const articulo = a.meta.tipo === 'articulo';
  let interior = cuerpoDeContenido(a.cuerpo, { idioma, carpeta, ejemplos });
  if (clave === 'como_jugar') interior = ponerIdsComoJugar(interior, idioma);
  const cuerpo = `<h1>${escaparHtml(a.meta.h1)}</h1>\n${interior}`;
  const jsonld = articulo
    ? {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: a.meta.h1,
        description: a.meta.descripcion,
        inLanguage: idioma,
        datePublished: a.meta.publicado,
        dateModified: a.meta.modificado,
        image: `${DOMINIO}img/og/portada-${idioma}.png`,
        author: ORGANIZACION,
        publisher: ORGANIZACION,
        mainEntityOfPage: `${DOMINIO}${ruta(idioma, clave)}`
      }
    : null;
  return generarPagina({
    idioma,
    clave,
    titulo: a.meta.titulo,
    descripcion: a.meta.descripcion,
    cuerpo,
    plantillas,
    contenedor: articulo ? 'article' : 'div',
    jsonld,
    ajustes
  });
}

// `portada`: {en: texto, es: texto} de herramientas/contenido/{idioma}/portada.html (sin analizar).
export function generarJuego({ idioma, plantillas, ajustes = AJUSTES_NULOS, portada }) {
  const T = TEXTOS[idioma];
  for (const i of IDIOMAS) if (typeof portada?.[i] !== 'string') throw new Error(`Falta herramientas/contenido/${i}/portada.html`);
  const otro = idioma === 'en' ? 'es' : 'en';
  const carpeta = ruta(idioma, 'juego');
  const descripcion = textoDe(idioma, 'seo.descripcion_juego', ajustes.mensaje === true);
  const cab = cabecera({
    idioma,
    titulo: T.seo.titulo_juego,
    descripcion,
    ruta: carpeta,
    alternativas: { en: 'en/', es: 'es/' },
    xDefault: '',
    pref: prefijo(1),
    css: ['variables', 'base', 'componentes', 'rediseno'],
    jsonld: jsonLdWebSite(idioma, descripcion),
    editor: ajustes.editor,
    estadisticas: ajustes.estadisticas ?? null
  });
  const html = llenar(plantillas.juego, {
    idioma,
    carpeta,
    soloJuego: true,
    mensaje: ajustes.mensaje === true,
    valores: {
      idioma,
      cabecera: cab,
      raiz: prefijo(1),
      noscript: escaparHtml(T.noscript.aviso),
      enlace_otro: relativa(carpeta, ruta(otro, 'juego')),
      // Único enlace del juego a las guías (el pie de la portada): válido desde /en/ y /es/ porque el selector cambia la dirección sin recargar.
      guia_en: `../${ruta('en', 'guia_imagenes')}`,
      guia_es: `../${ruta('es', 'guia_imagenes')}`,
      // Guía de desinformación: mismo mecanismo de par de ids en el pie (D-403, D-407).
      guia_desinformacion_en: `../${ruta('en', 'guia_desinformacion')}`,
      guia_desinformacion_es: `../${ruta('es', 'guia_desinformacion')}`,
      texto_portada: bloquePortada({ idioma, texto: portada[idioma], lanzado: ajustes.mensaje === true, estadisticas: (ajustes.estadisticas ?? null) !== null }),
      texto_portada_otro: bloquePortada({ idioma: otro, texto: portada[otro], lanzado: ajustes.mensaje === true, estadisticas: (ajustes.estadisticas ?? null) !== null }),
      oculta_en: idioma === 'en' ? '' : ' hidden',
      oculta_es: idioma === 'es' ? '' : ' hidden',
      otro_idioma: otro,
      otro_nombre: NOMBRE_IDIOMA[otro]
    }
  });
  // Con lanzamiento, la tarjeta de Mensaje interceptado ya no sale desactivada de fábrica: main.js la deja «Próximamente» solo hasta el día 1 [18.1.1].
  const activa = ajustes.mensaje === true ? html.replace(/(data-reto-boton="mensaje") aria-disabled="true" data-proxima="si"/, '$1') : html;
  return conSaltoFinal(ponerAriaLabels(activa, idioma));
}

// Pie de la raíz [13.7.4]: las seis líneas de siempre y, solo si toca, aviso legal y consentimiento.
export function pieRaiz(ajustes = AJUSTES_NULOS) {
  const li = (idioma, clave, extra = '') =>
    `      <li><a href="${relativa('', ruta(idioma, clave === 'consentimiento' ? 'cookies' : clave))}" hreflang="${idioma}" lang="${idioma}"${extra}>${escaparHtml(TEXTOS[idioma].pie[clave])}</a></li>`;
  const lineas = [];
  for (const idioma of IDIOMAS) {
    for (const clave of ['privacidad', 'cookies', 'contacto']) lineas.push(li(idioma, clave));
    if (ajustes.publicable) lineas.push(li(idioma, 'aviso_legal'));
    if (ajustes.anunciosActivos) lineas.push(li(idioma, 'consentimiento', ' data-consentimiento=""'));
  }
  return lineas.join('\n');
}

export function generarRaiz({ plantillas, ajustes = AJUSTES_NULOS }) {
  const T = TEXTOS.en;
  const cab = cabecera({
    idioma: 'en',
    titulo: T.seo.titulo_raiz,
    descripcion: T.seo.descripcion_raiz,
    ruta: '',
    alternativas: { en: 'en/', es: 'es/' },
    xDefault: '',
    pref: '',
    css: ['variables', 'base', 'paginas'],
    jsonld: jsonLdWebSite(['en', 'es'], T.seo.descripcion_raiz),
    editor: ajustes.editor,
    estadisticas: ajustes.estadisticas ?? null
  });
  return conSaltoFinal(llenar(plantillas.raiz, { idioma: 'en', carpeta: '', mensaje: ajustes.mensaje === true, valores: { cabecera: cab, pie_raiz: pieRaiz(ajustes) } }));
}

export function generarNoEncontrada({ plantillas, editor = null, estadisticas = null }) {
  let html = llenar(plantillas['404'], { idioma: 'en', carpeta: '', valores: { dominio: DOMINIO, csp: cspDe(estadisticas) } });
  const meta = metaAdsense(editor);
  if (meta) html = html.replace('<meta name="robots" content="noindex">', () => `<meta name="robots" content="noindex">\n${meta}\n${scriptAdsense(editor)}`);
  return conSaltoFinal(html);
}

// Redirección de créditos.html / creditos.es.html a sus nuevas direcciones [10.10].
export function generarRedireccion(idioma, editor = null, estadisticas = null) {
  const e = escaparHtml;
  const meta = metaAdsense(editor);
  const script = scriptAdsense(editor);
  const destino = ruta(idioma, 'creditos');
  const nombre = TEXTOS[idioma].pie.creditos;
  return `<!doctype html>
<html lang="${idioma}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${cspDe(estadisticas)}">
<meta http-equiv="refresh" content="0; url=${destino}">
<title>${e(nombre)}${SUFIJO_TITULO}</title>
${meta ? `${meta}\n${script}\n` : ''}<link rel="canonical" href="${DOMINIO}${destino}">
</head>
<body data-pagina="redireccion">
<p><a href="${destino}">${e(nombre)}</a></p>
</body>
</html>
`;
}

export function generarSitemap(rutas) {
  const filas = rutas.map((r) => `  <url><loc>${escaparHtml(`${DOMINIO}${r}`)}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${filas}\n</urlset>\n`;
}

// ---------- Archivo: páginas ----------

const COMILLAS = Object.freeze({ en: ['“', '”'], es: ['«', '»'] });

function altPrueba(idioma, i, n) {
  return rellenar(TEXTOS[idioma].archivo.alt_prueba, { i: i + 1, n });
}

function parrafos(texto) {
  return texto
    .split(/\n+/)
    .filter((l) => l.trim() !== '')
    .map((l) => `<p>${escaparHtml(l)}</p>`)
    .join('');
}

function figuraPrueba({ idioma, n, i, prueba, prof, perezosa }) {
  const T = TEXTOS[idioma];
  const e = escaparHtml;
  const gen = prueba.verdad === 'generada';
  const carga = perezosa ? ' loading="lazy" decoding="async"' : '';
  const pie = gen
    ? `<p class="archivo-sello">${e(T.partida.sello_generada)}</p>\n<p class="archivo-confesion">${e(T.confesion.titulo)}</p>\n<blockquote>${parrafos(prueba.ficha[idioma])}</blockquote>`
    : `<p class="archivo-sello">${e(T.partida.sello_autentica)}</p>\n<p class="archivo-confesion">${e(T.fichas.autentica)}</p>`;
  return `<figure>\n<img src="${prefijo(prof)}casos/${prueba.id}.webp" alt="${e(altPrueba(idioma, i, n))}" width="1080" height="1350"${carga}>\n<figcaption>\n${pie}\n</figcaption>\n</figure>`;
}

function seccionImagenes(datos, idioma) {
  const T = TEXTOS[idioma];
  const e = escaparHtml;
  if (!datos.imagenes) {
    return `<section>\n<h2>${e(T.portada.reto_imagenes)}</h2>\n<p>${e(rellenar(T.archivo.sin_reto, { reto: T.portada.reto_imagenes }))}</p>\n</section>`;
  }
  const items = datos.imagenes
    .map((p, i) => `<li class="archivo-prueba">\n<h3 class="archivo-prueba-titulo">${e(rellenar(T.archivo.titulo_imagen, { i: i + 1 }))}</h3>\n${figuraPrueba({ idioma, n: datos.n, i, prueba: p, prof: 3, perezosa: i > 0 })}\n</li>`)
    .join('\n');
  return `<section>\n<h2>${e(T.portada.reto_imagenes)}</h2>\n<ol class="archivo-pruebas">\n${items}\n</ol>\n</section>`;
}

function seccionAfirmaciones(datos, idioma) {
  const T = TEXTOS[idioma];
  const e = escaparHtml;
  if (!datos.afirmaciones) {
    return `<section>\n<h2>${e(T.portada.reto_afirmaciones)}</h2>\n<p>${e(rellenar(T.archivo.sin_reto, { reto: T.portada.reto_afirmaciones }))}</p>\n</section>`;
  }
  const [ab, cierre] = COMILLAS[idioma];
  const items = datos.afirmaciones
    .map((a, i) => {
      const sello = a.verdad === 'generada' ? T.afirmaciones.sello_generada : T.afirmaciones.sello_autentica;
      const ac = a.aclaracion[idioma];
      const detalles = ac.detalles.length > 0 ? `\n<ul class="archivo-detalles">\n${ac.detalles.map((d) => `<li>${e(d)}</li>`).join('\n')}\n</ul>` : '';
      return `<li class="archivo-prueba">\n<h3 class="archivo-prueba-titulo">${e(rellenar(T.archivo.titulo_afirmacion, { i: i + 1 }))}</h3>\n<p class="archivo-afirmacion"><strong class="archivo-sello">${e(sello)}</strong> ${ab}${e(a.texto[idioma])}${cierre}</p>\n<p class="archivo-aclaracion">${e(ac.aclaracion)}</p>${detalles}\n</li>`;
    })
    .join('\n');
  return `<section>\n<h2>${e(T.portada.reto_afirmaciones)}</h2>\n<ol class="archivo-pruebas">\n${items}\n</ol>\n</section>`;
}

// ---------- La caja fuerte: una sola página con todas las cajas terminadas [16.9.2] ----------

// Cajas con su día ya terminado en Madrid (n < nHoyCaja), de la más reciente a la más antigua. Descifra solo esas.
export function cajasTerminadas({ cajas = [], ahoraMs, desofuscadores = DESOFUSCADORES }) {
  const ultimo = ultimoDiaArchivable(ahoraMs);
  const filas = [];
  for (const m of cajas) {
    if (m?.version !== 3) continue;
    for (const d of diasDeMeses([m])) {
      const fecha = fechaDeReto('caja', d.n);
      if (fecha === null || fecha > ultimo) continue;
      const codigo4 = desofuscadores.codigo(d.bloque4, d.clave, d.n, 4);
      const codigo5 = desofuscadores.codigo(d.bloque5, d.clave, d.n, 5);
      if (codigo4 === null || codigo5 === null) throw new Error(`No se puede descifrar el código de la caja ${d.n}.`);
      filas.push({ n: d.n, fecha, codigo4, codigo5 });
    }
  }
  return filas.sort((a, b) => b.n - a.n);
}

export function generarArchivoCaja({ idioma, filas, plantillas, ajustes = AJUSTES_NULOS }) {
  const T = TEXTOS[idioma];
  const A = T.archivo;
  const e = escaparHtml;
  const carpeta = ruta(idioma, 'archivo_caja');
  let tabla;
  if (filas.length === 0) {
    tabla = `<p class="archivo-vacio archivo-caja-vacia">${e(A.caja_vacia)}</p>`;
  } else {
    const trs = filas
      .map(
        (f) =>
          `    <tr data-caja="${f.n}"><th scope="row">${e(rellenar(A.caja_fila, { n: f.n }))}</th><td><time datetime="${f.fecha}">${e(fechaVisible(f.fecha, idioma))}</time></td><td class="archivo-codigo" data-longitud="4">${f.codigo4}</td><td class="archivo-codigo" data-longitud="5">${f.codigo5}</td></tr>`
      )
      .join('\n');
    tabla = `<table class="archivo-cajas">\n  <caption>${e(A.caja_tabla)}</caption>\n  <thead><tr><th scope="col">${e(A.caja_col_n)}</th><th scope="col">${e(A.caja_col_fecha)}</th><th scope="col">${e(A.caja_col_4)}</th><th scope="col">${e(A.caja_col_5)}</th></tr></thead>\n  <tbody>\n${trs}\n  </tbody>\n</table>`;
  }
  const cuerpo = llenar(plantillas['archivo-caja'], {
    idioma,
    carpeta,
    valores: {
      h1: e(A.caja_h1),
      intro: e(A.caja_intro),
      tabla,
      enlace_juego: relativa(carpeta, ruta(idioma, 'juego')),
      jugar: e(A.caja_jugar),
      enlace_indice: relativa(carpeta, ruta(idioma, 'archivo')),
      volver: e(A.caja_volver)
    }
  });
  return generarPagina({
    idioma,
    clave: 'archivo_caja',
    titulo: T.seo.titulo_archivo_caja,
    descripcion: T.seo.descripcion_archivo_caja,
    cuerpo,
    plantillas,
    dataPagina: 'archivo',
    noindex: filas.length === 0,
    ajustes
  });
}

// Introducción propia de cada día: tema, fecha, cuántas fueron IA y falsas, un bulo puesto en su sitio y enlaces a las guías.
function introduccionDia({ datos, idioma, carpeta }) {
  const T = TEXTOS[idioma].archivo;
  const e = escaparHtml;
  const enlace = (clave, texto) => `<a href="${relativa(carpeta, ruta(idioma, clave))}">${e(texto)}</a>`;
  const partes = [`<p>${e(rellenar(T.intro_1, { n: datos.n, fecha: fechaVisible(datos.fecha, idioma), tema: datos.tema[idioma] }))}</p>`];
  const resumen = [];
  if (datos.imagenes) resumen.push(rellenar(T.resumen_ia, { k: datos.imagenes.filter((p) => p.verdad === 'generada').length }));
  if (datos.afirmaciones) resumen.push(rellenar(T.resumen_falsas, { k: datos.afirmaciones.filter((a) => a.verdad === 'generada').length }));
  if (resumen.length > 0) partes.push(`<ul class="archivo-resumen">\n${resumen.map((r) => `<li>${e(r)}</li>`).join('\n')}\n</ul>`);
  partes.push(`<p>${e(T.intro_2)}</p>`);
  const falsa = datos.afirmaciones?.find((a) => a.verdad === 'generada');
  if (falsa) {
    const [ab, cierre] = COMILLAS[idioma];
    partes.push(`<p>${e(rellenar(T.destacado, { ab, afirmacion: falsa.texto[idioma], cierre, verdad: falsa.aclaracion[idioma].aclaracion }))}</p>`);
  }
  const guias = e(T.intro_guias)
    .replace('{guia_imagenes}', () => enlace('guia_imagenes', T.guia_imagenes_enlace))
    .replace('{guia_bulos}', () => enlace('guia_desinformacion', T.guia_bulos_enlace))
    .replace('{jugar}', () => enlace('juego', T.jugar_enlace));
  partes.push(`<p>${guias}</p>`);
  return `<section class="archivo-intro">\n<h2>${e(T.intro_titulo)}</h2>\n${partes.join('\n')}\n</section>`;
}

export function generarArchivoDia({ idioma, datos, anterior = null, siguiente = null, plantillas, ajustes = AJUSTES_NULOS }) {
  const T = TEXTOS[idioma];
  const e = escaparHtml;
  const n = datos.n;
  const tema = datos.tema[idioma];
  const carpeta = ruta(idioma, 'archivo_dia', n);
  const enlace = (clave, num) => relativa(carpeta, ruta(idioma, clave, num));
  const nav = [];
  if (anterior !== null) nav.push(`  <a href="${enlace('archivo_dia', anterior)}">${e(T.archivo.anterior)}</a>`);
  if (siguiente !== null) nav.push(`  <a href="${enlace('archivo_dia', siguiente)}">${e(T.archivo.siguiente)}</a>`);
  nav.push(`  <a href="${enlace('archivo')}">${e(T.archivo.indice)}</a>`);
  nav.push(`  <a href="${enlace('guia_imagenes')}">${e(T.pie.guia_imagenes)}</a>`);
  nav.push(`  <a href="${enlace('guia_desinformacion')}">${e(T.pie.guia_desinformacion)}</a>`);
  nav.push(`  <a href="${enlace('juego')}">${e(T.archivo.jugar_hoy)}</a>`);
  const h1 = rellenar(T.archivo.titulo_dia, { n, tema });
  const cuerpo = llenar(plantillas['archivo-dia'], {
    idioma,
    carpeta,
    valores: {
      fecha_iso: datos.fecha,
      fecha: e(fechaVisible(datos.fecha, idioma)),
      h1: e(h1),
      secciones: `${introduccionDia({ datos, idioma, carpeta })}\n${seccionImagenes(datos, idioma)}\n${seccionAfirmaciones(datos, idioma)}`,
      navegacion: nav.join('\n')
    }
  });
  return generarPagina({
    idioma,
    clave: 'archivo_dia',
    n,
    titulo: rellenar(T.seo.titulo_dia, { n, tema }),
    descripcion: rellenar(T.seo.descripcion_dia, { n, tema }),
    cuerpo,
    plantillas,
    dataPagina: 'archivo',
    ajustes
  });
}

export function generarIndiceArchivo({ idioma, dias, texto, plantillas, ajustes = AJUSTES_NULOS }) {
  const T = TEXTOS[idioma];
  const e = escaparHtml;
  const a = analizarOFalla(texto, `herramientas/contenido/${idioma}/archivo.html`, ajustes);
  const carpeta = ruta(idioma, 'archivo');
  let lista;
  if (dias.length === 0) {
    lista = `<p class="archivo-vacio">${e(T.archivo.vacio)}</p>`;
  } else {
    const porMes = new Map();
    for (const d of [...dias].sort((x, y) => y.n - x.n)) {
      const mes = d.fecha.slice(0, 7);
      if (!porMes.has(mes)) porMes.set(mes, []);
      porMes.get(mes).push(d);
    }
    lista = [...porMes.keys()]
      .sort()
      .reverse()
      .map((mes) => {
        const [anio, m] = mes.split('-').map(Number);
        const items = porMes
          .get(mes)
          .map((d) => {
            const href = relativa(carpeta, ruta(idioma, 'archivo_dia', d.n));
            const titulo = rellenar(T.archivo.titulo_dia, { n: d.n, tema: d.tema[idioma] });
            return `<li><a href="${href}">${e(titulo)}</a> <time datetime="${d.fecha}">${e(fechaVisible(d.fecha, idioma))}</time></li>`;
          })
          .join('\n');
        return `<h2 class="archivo-mes">${e(rellenar(T.archivo.mes, { mes: T.archivo.meses[m - 1], a: anio }))}</h2>\n<ul>\n${items}\n</ul>`;
      })
      .join('\n');
  }
  const apartadoCaja = `<section class="archivo-apartado" data-serie="caja">\n<h2>${e(T.portada.reto_caja)}</h2>\n<p>${e(T.archivo.caja_indice)}</p>\n<p><a href="${relativa(carpeta, ruta(idioma, 'archivo_caja'))}">${e(T.archivo.caja_enlace)}</a></p>\n</section>`;
  lista = `<section class="archivo-apartado" data-serie="casos">\n<h2>${e(T.archivo.apartado_casos)}</h2>\n${lista}\n</section>\n${apartadoCaja}`;
  const cuerpo = llenar(plantillas['archivo-indice'], {
    idioma,
    carpeta,
    valores: {
      h1: e(a.meta.h1),
      introduccion: cuerpoDeContenido(a.cuerpo, { idioma, carpeta, ejemplos: '' }),
      lista
    }
  });
  return generarPagina({
    idioma,
    clave: 'archivo',
    titulo: T.seo.titulo_archivo,
    descripcion: T.seo.descripcion_archivo,
    cuerpo,
    plantillas,
    dataPagina: 'archivo',
    noindex: dias.length === 0,
    ajustes
  });
}

// Bloque {{ejemplos}} de la guía de imágenes [10.8.6]: hasta 3 imágenes generadas de los 3 últimos días con Images.
export function generarEjemplos({ idioma, ejemplos, carpeta }) {
  if (ejemplos.length === 0) return '';
  const T = TEXTOS[idioma];
  const e = escaparHtml;
  const items = ejemplos
    .map((x) => {
      const href = relativa(carpeta, ruta(idioma, 'archivo_dia', x.n));
      return `<li>\n<figure>\n<img src="${prefijo(carpeta.split('/').filter(Boolean).length)}casos/${x.id}.webp" alt="${e(altPrueba(idioma, x.i, x.n))}" width="1080" height="1350" loading="lazy" decoding="async">\n<figcaption>\n<p class="archivo-sello">${e(T.partida.sello_generada)}</p>\n<blockquote>${parrafos(x.prompt[idioma])}</blockquote>\n<p><a href="${href}">${e(rellenar(T.archivo.ver_dia, { n: x.n }))}</a></p>\n</figcaption>\n</figure>\n</li>`;
    })
    .join('\n');
  return `<section class="archivo-ejemplos">\n<h2>${e(T.archivo.ejemplos_titulo)}</h2>\n<ul>\n${items}\n</ul>\n</section>`;
}

// ---------- El sitio entero ----------

/**
 * Todo lo que escribe paginas.mjs: Map<ruta, contenido> en orden fijo.
 * entradas: {plantillas, contenido: {en: {clave: texto}, es: {...}}, calendario, meses}.
 * limiteN: solo se archivan días con n <= limiteN (lo usa validar para no fallar por un día que la Action aún no ha añadido).
 */
export function generarSitio({ entradas, ahoraMs, limiteN = Infinity, desofuscadores = DESOFUSCADORES, lanzamientos = LANZAMIENTOS }) {
  if (!Number.isFinite(ahoraMs)) throw new TypeError('generarSitio necesita ahoraMs.');
  const { plantillas, contenido, calendario, meses } = entradas;
  const cajas = entradas.cajas ?? [];
  const filasCaja = cajasTerminadas({ cajas, ahoraMs, desofuscadores });
  const ajustes = { ...ajustesDe(entradas), mensaje: lanzamientos?.mensaje !== undefined };
  const { editor } = ajustes;
  const archivados = diasArchivables({ calendario, meses, ahoraMs }).filter((d) => d.n <= limiteN);
  const cache = new Map();
  const datos = (n) => {
    if (!cache.has(n)) cache.set(n, datosDelDia({ calendario, meses, n, desofuscadores }));
    return cache.get(n);
  };
  const ns = archivados.map((d) => d.n);
  const vacio = archivados.length === 0;

  // Ejemplos de la guía: la primera generada de cada uno de los 3 últimos días con Images.
  const ejemplos = [];
  for (const n of [...ns].reverse()) {
    if (ejemplos.length >= 3) break;
    const img = datos(n).imagenes;
    const i = img ? img.findIndex((p) => p.verdad === 'generada') : -1;
    if (i >= 0) ejemplos.push({ n, i, id: img[i].id, prompt: img[i].ficha });
  }

  const mapa = new Map();
  mapa.set('index.html', generarRaiz({ plantillas, ajustes }));
  mapa.set('404.html', generarNoEncontrada({ plantillas, editor, estadisticas: ajustes.estadisticas }));
  for (const idioma of IDIOMAS) mapa.set(ARCHIVOS_CREDITOS_REDIRECCION[idioma], generarRedireccion(idioma, editor, ajustes.estadisticas));
  for (const idioma of IDIOMAS) {
    mapa.set(`${ruta(idioma, 'juego')}index.html`, generarJuego({ idioma, plantillas, ajustes, portada: { en: contenido.en?.[CLAVE_PORTADA], es: contenido.es?.[CLAVE_PORTADA] } }));
    // Preparado: el aviso legal se analiza (sus errores son errores) pero no se genera [13.7.3].
    if (!ajustes.publicable && typeof contenido[idioma]?.aviso_legal === 'string') {
      analizarOFalla(contenido[idioma].aviso_legal, `herramientas/contenido/${idioma}/aviso_legal.html`, ajustes);
    }
    for (const clave of [...CLAVES_CONTENIDO, ...(ajustes.publicable ? ['aviso_legal'] : [])]) {
      const texto = contenido[idioma]?.[clave];
      if (typeof texto !== 'string') throw new Error(`Falta herramientas/contenido/${idioma}/${clave}.html`);
      const destino = `${ruta(idioma, clave)}index.html`;
      if (clave === 'archivo') {
        const dias = archivados.map((d) => ({ n: d.n, fecha: d.fecha, tema: datos(d.n).tema }));
        mapa.set(destino, generarIndiceArchivo({ idioma, dias, texto, plantillas, ajustes }));
      } else if (clave === 'guia_imagenes') {
        const carpeta = ruta(idioma, clave);
        mapa.set(destino, generarPaginaContenido({ idioma, clave, texto, plantillas, ejemplos: generarEjemplos({ idioma, ejemplos: vacio ? [] : ejemplos, carpeta }), ajustes }));
      } else {
        mapa.set(destino, generarPaginaContenido({ idioma, clave, texto, plantillas, ajustes }));
      }
    }
    mapa.set(`${ruta(idioma, 'archivo_caja')}index.html`, generarArchivoCaja({ idioma, filas: filasCaja, plantillas, ajustes }));
    ns.forEach((n, k) => {
      mapa.set(
        `${ruta(idioma, 'archivo_dia', n)}index.html`,
        generarArchivoDia({ idioma, datos: datos(n), anterior: ns[k - 1] ?? null, siguiente: ns[k + 1] ?? null, plantillas, ajustes })
      );
    });
  }
  mapa.set('robots.txt', ROBOTS);
  const adsTxt = contenidoAdsTxt(editor);
  if (adsTxt !== null) mapa.set('ads.txt', adsTxt);

  const urls = [''];
  for (const idioma of IDIOMAS) {
    urls.push(ruta(idioma, 'juego'));
    for (const clave of paginasPublicadas(ajustes.publicable)) if (!(clave === 'archivo' && vacio)) urls.push(ruta(idioma, clave));
  }
  for (const n of ns) for (const idioma of IDIOMAS) urls.push(ruta(idioma, 'archivo_dia', n));
  if (filasCaja.length > 0) for (const idioma of IDIOMAS) urls.push(ruta(idioma, 'archivo_caja'));
  mapa.set('sitemap.xml', generarSitemap(urls));
  return mapa;
}

// ---------- Comprobación [10.6.4] ----------

function etiquetasDe(html) {
  const r = [];
  for (const m of html.matchAll(/<([a-zA-Z][a-zA-Z0-9]*)((?:\s[^<>]*)?)>/g)) {
    const attrs = [];
    for (const a of m[2].matchAll(/([a-zA-Z_:][\w:.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
      attrs.push([a[1].toLowerCase(), a[2] ?? a[3] ?? a[4] ?? '']);
    }
    r.push({ nombre: m[1].toLowerCase(), attrs, get: (k) => attrs.find((x) => x[0] === k)?.[1] });
  }
  return r;
}

const esJuego = (r) => r === 'en/index.html' || r === 'es/index.html';

/**
 * Errores de atributos de un HTML: manejadores en línea, palabras prohibidas en id, class, alt y data-* (nombre y valor),
 * clases que empiezan por dato y data-verdad fuera del juego [10.5.4]. La usan comprobarSitio y validar (plantilla del juego).
 */
// Única aparición permitida de una guía en el juego: el enlace del pie de la portada (D-216).
const ENLACE_GUIA_JUEGO = /<a id="portada-guia-(?:desinformacion-)?(?:en|es)"[^>]*>/g;
// Zonas del juego con texto estático (D-407): section#portada-texto y template#portada-texto-otro.
const RE_ZONA_PORTADA = /(<(section|template) id="portada-texto(-otro)?"([^>]*)>)([\s\S]*?)(<\/\2>)/g;

export function comprobarAtributos(rutaPagina, html, { juego = false } = {}) {
  const errores = [];
  const err = (m) => errores.push(`${rutaPagina}: ${m}`);
  for (const t of etiquetasDe(html)) {
    for (const [nombre, valor] of t.attrs) {
      if (nombre.startsWith('on')) err(`atributo ${nombre} (manejador en línea).`);
      if (nombre.startsWith('data-')) {
        const pn = contienePalabraProhibida(nombre);
        if (pn) err(`el atributo ${nombre} contiene "${pn}".`);
        if (nombre === 'data-verdad' && !juego) err('data-verdad solo puede estar en el juego.');
      }
      if (nombre === 'id' || nombre === 'class' || nombre === 'alt' || nombre.startsWith('data-')) {
        const pv = contienePalabraProhibida(desescaparHtml(valor));
        if (pv) err(`${nombre}="${valor}" contiene la palabra prohibida "${pv}".`);
        if (nombre === 'class' && valor.split(/s+/).some((c) => /^dato/i.test(c))) {
          err(`class="${valor}" contiene una clase que empieza por dato.`);
        }
      }
    }
  }
  return errores;
}

// Nombres neutros de Mensaje interceptado [18.11.4, punto 4]: ningún id, clase ni data-* (nombre o valor) las dice.
export const PALABRAS_MENSAJE = Object.freeze(['invent', 'falsific', 'forger', 'madeup', 'made-up']);
export const palabraDeMensaje = (texto) => PALABRAS_MENSAJE.find((w) => String(texto).toLowerCase().includes(w)) ?? null;

/** Errores de nombres no neutros (PALABRAS_MENSAJE) en id, class y data-* de un HTML, y data-verdad si `sinVerdad`. */
export function comprobarPalabrasMensaje(rutaPagina, html, { sinVerdad = false } = {}) {
  const errores = [];
  const err = (m) => errores.push(`${rutaPagina}: ${m}`);
  for (const t of etiquetasDe(html)) {
    for (const [nombre, valor] of t.attrs) {
      if (nombre === 'data-verdad' && sinVerdad) err('data-verdad no puede estar en la plantilla (solo lo pone main.js).');
      if (nombre !== 'id' && nombre !== 'class' && !nombre.startsWith('data-')) continue;
      const pn = nombre.startsWith('data-') ? palabraDeMensaje(nombre) : null;
      if (pn) err(`el atributo ${nombre} contiene "${pn}".`);
      const pv = palabraDeMensaje(desescaparHtml(valor));
      if (pv) err(`${nombre}="${valor}" contiene "${pv}".`);
    }
  }
  return errores;
}

/** Lista blanca exacta de direcciones de las guías y rutas del juego sin palabras prohibidas [10.1.1]. */
export function comprobarListaBlanca({ direcciones = DIRECCIONES_EXCEPTUADAS, guias = RUTAS_GUIAS, rutas = RUTAS } = {}) {
  const errores = [];
  const esperadas = [
    'en/how-to-spot-ai-images/',
    'en/how-to-spot-fake-news/',
    'es/como-saber-si-una-imagen-es-ia/',
    'es/como-detectar-un-bulo/'
  ];
  if (!Array.isArray(direcciones) || direcciones.length !== 4 || direcciones.some((d, i) => d !== esperadas[i])) {
    errores.push('DIRECCIONES_EXCEPTUADAS no son exactamente las cuatro direcciones de la spec (10.1.1); cambiarlas exige permiso del usuario y cambiar CLAUDE.md.');
  }
  const deGuias = IDIOMAS.flatMap((i) => ['guia_imagenes', 'guia_desinformacion'].map((c) => `${i}/${guias?.[i]?.[c]}`));
  if (!Array.isArray(direcciones) || deGuias.length !== direcciones.length || deGuias.some((d, i) => d !== direcciones[i])) {
    errores.push('DIRECCIONES_EXCEPTUADAS no coincide con RUTAS_GUIAS (idioma + valor).');
  }
  for (const idioma of IDIOMAS) {
    for (const [clave, valor] of Object.entries(rutas?.[idioma] ?? {})) {
      const p = contienePalabraProhibida(valor);
      if (p) errores.push(`RUTAS.${idioma}.${clave} ("${valor}") contiene la palabra prohibida "${p}".`);
    }
  }
  return errores;
}

/**
 * Errores de un conjunto de páginas generadas. `mapa`: Map<ruta, contenido>; `existentes`: rutas de archivos que existen fuera
 * del mapa (css/, js/, img/, fonts/, casos/, data/ y los créditos). `pendientes`: recursos que aún no existen y no se exigen.
 */
export function comprobarSitio(mapa, existentes = [], { pendientes = [], estadisticas = null } = {}) {
  const csp = cspDe(estadisticas);
  const errores = [];
  const err = (r, m) => errores.push(`${r}: ${m}`);
  const fuera = new Set(existentes);
  const aplazados = new Set(pendientes);
  const existe = (r) => mapa.has(r) || fuera.has(r) || aplazados.has(r);

  // Resuelve una URL interna (relativa a `carpeta` o absoluta de DOMINIO) a una ruta del sitio; null si no es interna.
  const resolver = (rutaPagina, carpeta, valor, etiqueta, contexto) => {
    let v = valor.split(/[?#]/)[0];
    let destino;
    if (v.startsWith(DOMINIO)) {
      destino = v.slice(DOMINIO.length);
    } else if (/^[a-z][a-z0-9+.-]*:/i.test(v) || v.startsWith('//')) {
      return null;
    } else if (v.startsWith('/')) {
      err(rutaPagina, `${etiqueta}="${valor}" empieza por /; las rutas deben ser relativas.`);
      return null;
    } else {
      destino = posix.normalize(posix.join(carpeta, v));
      if (destino === '.' || destino === './') destino = '';
      if (destino.startsWith('..')) {
        err(rutaPagina, `${etiqueta}="${valor}" sale del sitio.`);
        return null;
      }
      v = destino;
    }
    const archivo = destino === '' || destino.endsWith('/') ? `${destino}index.html` : destino;
    if (!existe(archivo)) {
      if (existe(`${destino}/index.html`)) err(rutaPagina, `${etiqueta}="${valor}" no acaba en / (todas las direcciones acaban en barra).`);
      else err(rutaPagina, `${etiqueta}="${valor}" no existe${contexto ? ` (${contexto})` : ''}.`);
    }
    const ancla = valor.includes('#') ? valor.split('#')[1].split('?')[0] : '';
    if (ancla !== '' && mapa.has(archivo) && !new RegExp(`\\sid="${ancla.replace(/[^\w-]/g, '')}"`).test(mapa.get(archivo))) {
      err(rutaPagina, `${etiqueta}="${valor}": el ancla #${ancla} no existe en la página de destino.`);
    }
    if (palabraProhibidaEnRuta(destino)) {
      err(rutaPagina, `${etiqueta}="${valor}" lleva una palabra prohibida (${contienePalabraProhibida(destino)}) en la ruta.`);
    }
    return destino;
  };

  for (const [rutaPagina, texto] of mapa) {
    if (palabraProhibidaEnRuta(rutaPagina)) err(rutaPagina, `la ruta lleva una palabra prohibida (${contienePalabraProhibida(rutaPagina)}).`);
    if (typeof texto === 'string') {
      // El script de AdSense y la CSP que lo admite son lo único permitido de Google en lo publicado (D-248).
      const minusculas = texto.replace(RE_SCRIPT_ADSENSE, '').replace(RE_SCRIPT_CLOUDFLARE, '').split(csp).join('').toLowerCase();
      for (const s of SUBCADENAS_GOOGLE) if (minusculas.includes(s)) err(rutaPagina, `contiene "${s}" (prohibido mientras ANUNCIOS_ACTIVOS = false).`);
      if (rutaPagina.endsWith('.html')) for (const h of huecosSinRellenar(texto)) err(rutaPagina, `hueco sin rellenar ${h}.`);
    }
    if (rutaPagina === 'ads.txt') {
      if (!RE_ADS_TXT.test(texto)) err(rutaPagina, 'no es el ads.txt de la spec (una línea: google.com, pub-<16 dígitos>, DIRECT, f08c47fec0942fa0).');
      continue;
    }
    if (rutaPagina === 'robots.txt') {
      if (texto !== ROBOTS) err(rutaPagina, 'no es el robots.txt de la spec.');
      continue;
    }
    if (rutaPagina === 'sitemap.xml') {
      for (const m of texto.matchAll(/<loc>([^<]*)<\/loc>/g)) {
        const loc = m[1];
        if (!loc.startsWith(DOMINIO)) {
          err(rutaPagina, `<loc>${loc}</loc> no es una URL de ${DOMINIO}`);
          continue;
        }
        const destino = loc.slice(DOMINIO.length);
        if (destino !== '' && !destino.endsWith('/')) err(rutaPagina, `<loc>${loc}</loc> no acaba en /.`);
        if (palabraProhibidaEnRuta(destino)) err(rutaPagina, `<loc>${loc}</loc> lleva una palabra prohibida en la ruta.`);
        const pagina = `${destino}index.html`;
        if (!existe(pagina)) err(rutaPagina, `<loc>${loc}</loc> no existe.`);
        const html = mapa.get(pagina);
        if (html !== undefined && /<meta name="robots" content="noindex">/.test(html)) err(rutaPagina, `<loc>${loc}</loc> es una página noindex.`);
        if (html !== undefined && /data-pagina="redireccion"/.test(html)) err(rutaPagina, `<loc>${loc}</loc> es una redirección.`);
      }
      continue;
    }
    if (!rutaPagina.endsWith('.html')) continue;

    const carpeta = posix.dirname(rutaPagina) === '.' ? '' : `${posix.dirname(rutaPagina)}/`;
    const es404 = rutaPagina === '404.html';
    const juego = esJuego(rutaPagina);
    let html = texto;

    // Zonas de texto estático de la portada (D-407): se comprueban aparte, con la carpeta de su idioma, y se descuentan del resto.
    if (juego) {
      const zonas = [];
      html = html.replace(RE_ZONA_PORTADA, (todo, ini, etiqueta, otro, attrs, interior, fin) => {
        zonas.push({ etiqueta, otro: otro === '-otro', lang: /\slang="([^"]*)"/.exec(attrs)?.[1], interior });
        return `${ini}${fin}`;
      });
      const idiomaPagina = rutaPagina.slice(0, 2);
      if (zonas.length !== 2 || zonas.filter((z) => z.etiqueta === 'section' && !z.otro).length !== 1 || zonas.filter((z) => z.etiqueta === 'template' && z.otro).length !== 1) {
        err(rutaPagina, 'faltan section#portada-texto o template#portada-texto-otro (o están repetidos).');
      }
      for (const z of zonas) {
        const esperado = z.otro ? (idiomaPagina === 'en' ? 'es' : 'en') : idiomaPagina;
        if (z.lang !== esperado) err(rutaPagina, `${z.etiqueta}#portada-texto${z.otro ? '-otro' : ''} debe llevar lang="${esperado}".`);
        if (!IDIOMAS.includes(z.lang)) continue;
        const carpetaZona = ruta(z.lang, 'juego');
        if (/data-texto|\[\[|\{\{|<script|<img|<link|\sstyle=|\sclass=|\sid=/i.test(z.interior)) err(rutaPagina, `${z.etiqueta}#portada-texto${z.otro ? '-otro' : ''} lleva data-texto, marcadores sin resolver, scripts, imágenes, id, class o style.`);
        for (const t of etiquetasDe(z.interior)) {
          if (t.nombre !== 'a') continue;
          const v = desescaparHtml(t.get('href') ?? '');
          if (/^https:\/\//i.test(v)) {
            if (!ENLACES_PORTADA.includes(v)) err(rutaPagina, `el enlace externo ${v} no está en la lista blanca de la portada.`);
            if (!(t.get('rel') ?? '').split(/\s+/).includes('noopener')) err(rutaPagina, `el enlace externo ${v} necesita rel="noopener".`);
            if (t.get('target') !== undefined) err(rutaPagina, `el enlace externo ${v} no puede llevar target.`);
          } else if (v.startsWith('mailto:')) {
            if (v !== `mailto:${CORREO}`) err(rutaPagina, `mailto no permitido (${v}).`);
          } else if (v === '') err(rutaPagina, 'enlace sin href en el texto de la portada.');
          else resolver(rutaPagina, carpetaZona, v, 'href');
        }
        errores.push(...comprobarAtributos(rutaPagina, z.interior, { juego: false }));
        const hs = [...z.interior.matchAll(/<h3 data-reto-texto="(\w+)">/g)].map((m) => m[1]);
        if (hs.join(',') !== RETOS_PORTADA.join(',')) err(rutaPagina, `${z.etiqueta}#portada-texto${z.otro ? '-otro' : ''}: los h3 de juego no son los cuatro en orden (${hs.join(',')}).`);
      }
    }

    if (/\{\{|\}\}|\[\[|\]\]/.test(html)) err(rutaPagina, 'quedan marcadores sin sustituir ({{…}} o [[…]]).');
    const cspPagina = /<meta http-equiv="Content-Security-Policy" content="([^"]*)">/.exec(html)?.[1];
    if (cspPagina === undefined || cspPagina !== csp) err(rutaPagina, 'la CSP no es la de la spec.');
    if (juego) {
      for (const s of SUBCADENAS_GUIAS) if (html.replace(ENLACE_GUIA_JUEGO, '').includes(s)) err(rutaPagina, `el juego contiene la dirección de una guía (${s}).`);
    }
    if (rutaPagina === 'index.html' && /id="app"/.test(html)) err(rutaPagina, 'la raíz no puede contener id="app".');

    errores.push(...comprobarAtributos(rutaPagina, html, { juego }));
    for (const t of etiquetasDe(html)) {
      if (es404 && ['canonical', 'alternate'].includes(t.get('rel')) && t.nombre === 'link') err(rutaPagina, 'la 404 no lleva canonical ni hreflang.');
      const esAdsense = t.nombre === 'script' && RE_SRC_ADSENSE.test(t.get('src') ?? '') && t.get('async') !== undefined && t.get('crossorigin') === 'anonymous';
      const esCloudflare = t.nombre === 'script' && t.get('src') === 'https://static.cloudflareinsights.com/beacon.min.js' && t.get('type') === 'module';
      for (const nombre of ['href', 'src']) {
        const valor = t.get(nombre);
        if (valor === undefined) continue;
        if (esAdsense || esCloudflare) continue;
        const v = desescaparHtml(valor);
        if (es404) {
          if (!v.startsWith(DOMINIO)) err(rutaPagina, `${nombre}="${valor}" debe empezar por ${DOMINIO} (la 404 usa URL absolutas).`);
          else resolver(rutaPagina, carpeta, v, nombre);
          continue;
        }
        if (v === '' || v.startsWith('#') || v.startsWith('mailto:')) continue;
        if (v.startsWith(DOMINIO)) {
          const rel = (t.get('rel') ?? '').split(/\s+/);
          if (t.nombre === 'link' && (rel.includes('canonical') || rel.includes('alternate'))) resolver(rutaPagina, carpeta, v, nombre);
          else err(rutaPagina, `${nombre}="${valor}" es una URL absoluta del dominio fuera de los metadatos (usa una ruta relativa).`);
        } else if (/^https:\/\//i.test(v)) {
          if (t.nombre !== 'a') err(rutaPagina, `${nombre}="${valor}" carga un recurso externo.`);
          else {
            if (!(t.get('rel') ?? '').split(/\s+/).includes('noopener')) err(rutaPagina, `el enlace externo ${valor} necesita rel="noopener".`);
            if (t.get('target') !== undefined) err(rutaPagina, `el enlace externo ${valor} no puede llevar target.`);
            if (juego) err(rutaPagina, `el juego no puede enlazar a sitios externos (${valor}).`);
          }
        } else if (/^[a-z][a-z0-9+.-]*:/i.test(v) || v.startsWith('//')) {
          err(rutaPagina, `${nombre}="${valor}" usa un esquema o un origen no permitido.`);
        } else {
          resolver(rutaPagina, carpeta, v, nombre);
        }
      }
      if (t.nombre === 'meta') {
        const prop = t.get('property');
        const contenido = t.get('content') ?? '';
        if (!es404 && (prop === 'og:url' || prop === 'og:image')) {
          if (!contenido.startsWith(DOMINIO)) err(rutaPagina, `${prop} debe ser una URL absoluta de ${DOMINIO}`);
          else resolver(rutaPagina, carpeta, contenido, prop);
        }
        if (t.get('http-equiv')?.toLowerCase() === 'refresh') {
          const u = /url=(.+)$/i.exec(contenido)?.[1];
          if (u) resolver(rutaPagina, carpeta, u.trim(), 'refresh');
        }
      }
    }

    // JSON-LD
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      if (es404) err(rutaPagina, 'la 404 no lleva JSON-LD.');
      try {
        const urls = [];
        const recorrer = (x) => {
          if (typeof x === 'string' && x.startsWith(DOMINIO)) urls.push(x);
          else if (x && typeof x === 'object') Object.values(x).forEach(recorrer);
        };
        recorrer(JSON.parse(m[1]));
        for (const u of urls) resolver(rutaPagina, carpeta, u, 'JSON-LD');
      } catch {
        err(rutaPagina, 'el JSON-LD no es JSON válido.');
      }
    }

    if (es404) {
      if (!/<meta name="robots" content="noindex">/.test(html)) err(rutaPagina, 'la 404 debe llevar noindex.');
      if (/<script/i.test(html.replace(RE_SCRIPT_ADSENSE, '').replace(RE_SCRIPT_CLOUDFLARE, ''))) err(rutaPagina, 'la 404 no puede llevar <script> (salvo el de AdSense y el de Cloudflare).');
      if (/<meta name="description"|property="og:|rel="canonical"|hreflang="(en|es|x-default)" href/.test(html)) {
        err(rutaPagina, 'la 404 no lleva description, Open Graph, canonical ni hreflang de cabecera.');
      }
      if (!/<html lang="en">/.test(html) || !/lang="es"/.test(html) || !/data-pagina="no-encontrada"/.test(html)) {
        err(rutaPagina, 'la 404 debe ser <html lang="en"> con un bloque lang="es" y data-pagina="no-encontrada".');
      }
    }
  }
  return errores;
}

// Avisos (no errores): título > 60 o descripción fuera de 70-155, salvo la 404 [10.6.5].
export function avisosMeta(mapa) {
  const avisos = [];
  for (const [r, html] of mapa) {
    if (!r.endsWith('.html') || r === '404.html') continue;
    if (/data-pagina="redireccion"/.test(html)) continue;
    const titulo = /<title>([^<]*)<\/title>/.exec(html)?.[1];
    const desc = /<meta name="description" content="([^"]*)">/.exec(html)?.[1];
    if (titulo !== undefined && largo(desescaparHtml(titulo)) > 60) avisos.push(`${r}: el título mide ${largo(desescaparHtml(titulo))} caracteres (más de 60).`);
    if (desc !== undefined) {
      const l = largo(desescaparHtml(desc));
      if (l < 70 || l > 155) avisos.push(`${r}: la descripción mide ${l} caracteres (debe medir entre 70 y 155).`);
    }
  }
  return avisos;
}

// ---------- Lectura y escritura ----------

export function leerPlantillas(raiz = RAIZ) {
  const r = {};
  for (const nombre of PLANTILLAS) r[nombre] = lf(fs.readFileSync(path.join(raiz, 'herramientas', 'plantillas', `${nombre}.html`), 'utf8'));
  return r;
}

export function leerEntradas(raiz = RAIZ) {
  const contenido = {};
  for (const idioma of IDIOMAS) {
    contenido[idioma] = {};
    for (const clave of CLAVES_CONTENIDO) {
      const f = path.join(raiz, 'herramientas', 'contenido', idioma, `${clave}.html`);
      if (fs.existsSync(f)) contenido[idioma][clave] = lf(fs.readFileSync(f, 'utf8'));
    }
    const fp = path.join(raiz, 'herramientas', 'contenido', idioma, `${CLAVE_PORTADA}.html`);
    if (fs.existsSync(fp)) contenido[idioma][CLAVE_PORTADA] = lf(fs.readFileSync(fp, 'utf8'));
    // El aviso legal se lee siempre, aunque no se publique [13.7.3].
    const fa = path.join(raiz, 'herramientas', 'contenido', idioma, 'aviso_legal.html');
    if (fs.existsSync(fa)) contenido[idioma].aviso_legal = lf(fs.readFileSync(fa, 'utf8'));
  }
  const adsense = leerAdsense(raiz);
  const fMain = path.join(raiz, 'js', 'main.js');
  const anunciosActivos = fs.existsSync(fMain) ? analizarAnunciosActivos(fs.readFileSync(fMain, 'utf8')) === true : false;
  const calendario = JSON.parse(fs.readFileSync(path.join(raiz, 'data', 'calendario.json'), 'utf8'));
  const dirFacts = path.join(raiz, 'data', 'facts');
  const meses = fs.existsSync(dirFacts)
    ? fs
        .readdirSync(dirFacts)
        .filter((f) => /^\d{4}-\d{2}\.json$/.test(f))
        .sort()
        .map((f) => JSON.parse(fs.readFileSync(path.join(dirFacts, f), 'utf8')))
    : [];
  return { plantillas: leerPlantillas(raiz), contenido, calendario, meses, cajas: leerCajas(raiz), adsense, anunciosActivos, estadisticas: leerEstadisticas(raiz).url };
}

// Mayor número de caso con página en disco (0 si no hay).
export function ultimoArchivadoEnDisco(raiz = RAIZ) {
  let max = 0;
  for (const [idioma, patron] of [['en', /^case-(\d+)$/], ['es', /^caso-(\d+)$/]]) {
    const dir = path.join(raiz, idioma, idioma === 'en' ? 'archive' : 'archivo');
    if (!fs.existsSync(dir)) continue;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const m = e.isDirectory() ? patron.exec(e.name) : null;
      if (m) max = Math.max(max, Number(m[1]));
    }
  }
  return max;
}

// Rutas de los archivos que existen fuera del mapa y que enlazan las páginas.
export function existentesDeDisco(raiz = RAIZ) {
  const r = [];
  const recorrer = (dir) => {
    const abs = path.join(raiz, dir);
    if (!fs.existsSync(abs)) return;
    for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
      const rel = `${dir}/${e.name}`;
      if (e.isDirectory()) recorrer(rel);
      else r.push(rel);
    }
  };
  for (const d of ['css', 'js', 'img', 'fonts', 'casos', 'data']) recorrer(d);
  for (const f of Object.values(ARCHIVOS_CREDITOS_PAGINA)) if (fs.existsSync(path.join(raiz, f))) r.push(f);
  return r;
}

const DIRS_DIAS = [['en', 'archive', /^case-\d+$/], ['es', 'archivo', /^caso-\d+$/]];

/**
 * Escribe el mapa bajo `raiz`. Solo toca lo que cambia (CRLF y LF cuentan como iguales) y borra las carpetas de días de archivo
 * que ya no correspondan (solo dentro de en/archive/ y es/archivo/). Devuelve {escritas, sinCambios, borradas}.
 */
export function escribirSitio(mapa, raiz = RAIZ, { simular = false } = {}) {
  const escritas = [];
  const sinCambios = [];
  for (const [r, contenido] of mapa) {
    const destino = path.join(raiz, ...r.split('/'));
    const actual = fs.existsSync(destino) ? lf(fs.readFileSync(destino, 'utf8')) : null;
    if (actual === contenido) {
      sinCambios.push(r);
      continue;
    }
    escritas.push(r);
    if (!simular) {
      fs.mkdirSync(path.dirname(destino), { recursive: true });
      fs.writeFileSync(destino, contenido, 'utf8');
    }
  }
  const borradas = [];
  // Las únicas rutas que se borran fuera de los días del archivo: ads.txt y el aviso legal si no tocan [13.5, 13.7.3].
  if (!mapa.has('ads.txt') && fs.existsSync(path.join(raiz, 'ads.txt'))) {
    borradas.push('ads.txt');
    if (!simular) fs.rmSync(path.join(raiz, 'ads.txt'), { force: true });
  }
  for (const idioma of IDIOMAS) {
    const dirAviso = ruta(idioma, 'aviso_legal');
    if (mapa.has(`${dirAviso}index.html`) || !fs.existsSync(path.join(raiz, ...dirAviso.split('/').filter(Boolean)))) continue;
    borradas.push(dirAviso);
    if (!simular) fs.rmSync(path.join(raiz, ...dirAviso.split('/').filter(Boolean)), { recursive: true, force: true });
  }
  for (const [idioma, carpeta, patron] of DIRS_DIAS) {
    const dir = path.join(raiz, idioma, carpeta);
    if (!fs.existsSync(dir)) continue;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!e.isDirectory() || !patron.test(e.name)) continue;
      if (mapa.has(`${idioma}/${carpeta}/${e.name}/index.html`)) continue;
      borradas.push(`${idioma}/${carpeta}/${e.name}/`);
      if (!simular) fs.rmSync(path.join(dir, e.name), { recursive: true, force: true });
    }
  }
  return { escritas, sinCambios, borradas };
}

// ---------- CLI [10.6.2] ----------

export function analizarArgumentosPaginas(argv) {
  const r = { simular: false, ultimo: false, ahora: null, salida: null, errores: [] };
  for (const a of argv) {
    if (a === '--simular') r.simular = true;
    else if (a === '--ultimo') r.ultimo = true;
    else if (a.startsWith('--ahora=')) {
      const ms = Date.parse(a.slice('--ahora='.length));
      if (Number.isNaN(ms) || !a.includes('T')) r.errores.push(`--ahora no es una fecha y hora ISO válida: ${a.slice(8)}.`);
      else r.ahora = ms;
    } else if (a.startsWith('--salida=') && a.length > '--salida='.length) r.salida = a.slice('--salida='.length);
    else r.errores.push(`Argumento desconocido: ${a}.`);
  }
  if (r.ahora !== null && r.salida === null) {
    r.errores.push('--ahora exige --salida=<carpeta> (así no se escribe por error un archivo "del futuro" en lo publicado).');
  }
  return r;
}

// La carpeta de salida no puede estar dentro del repositorio salvo en capturas/ (en .gitignore).
export function salidaPermitida(salida, raiz = RAIZ) {
  const rel = path.relative(raiz, path.resolve(salida));
  const dentro = rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
  if (!dentro) return true;
  const partes = rel.split(path.sep);
  return partes[0] === 'capturas' && partes.length > 1;
}

export function ejecutar(argv, { raiz = RAIZ, ahoraMs = Date.now(), log = console.log, error = console.error } = {}) {
  const args = analizarArgumentosPaginas(argv);
  if (args.errores.length > 0) {
    args.errores.forEach((e) => error(e));
    return 1;
  }
  if (args.salida !== null && !salidaPermitida(args.salida, raiz)) {
    error('--salida no puede estar dentro del repositorio (salvo en capturas/): contendría páginas que no son las publicadas.');
    return 1;
  }
  let mapa;
  let entradas;
  try {
    entradas = leerEntradas(raiz);
    if (entradas.adsense.errores.length > 0) {
      entradas.adsense.errores.forEach((e) => error(`ERROR: ${e}`));
      error('No se escribe nada.');
      return 1;
    }
    mapa = generarSitio({ entradas, ahoraMs: args.ahora ?? ahoraMs });
  } catch (e) {
    error(`No se pueden generar las páginas: ${e.message}`);
    return 1;
  }
  const archivados = diasArchivables({ calendario: entradas.calendario, meses: entradas.meses, ahoraMs: args.ahora ?? ahoraMs });
  const ultimo = archivados.length ? archivados[archivados.length - 1].n : 0;
  if (args.ultimo) {
    log(String(ultimo));
    return 0;
  }
  const errores = comprobarSitio(mapa, [...existentesDeDisco(raiz), ...Object.values(ARCHIVOS_CREDITOS_PAGINA)], { pendientes: RECURSOS_PENDIENTES });
  if (errores.length > 0) {
    errores.forEach((e) => error(`ERROR: ${e}`));
    error('No se escribe nada.');
    return 1;
  }
  const destino = args.salida === null ? raiz : path.resolve(args.salida);
  const r = escribirSitio(mapa, destino, { simular: args.simular });
  if (args.simular) {
    log('Simulación (no se escribe nada):');
    r.escritas.forEach((f) => log(`  cambiaría ${f}`));
    r.borradas.forEach((f) => log(`  borraría ${f}`));
  }
  log(
    `${r.escritas.length} páginas ${args.simular ? 'cambiarían' : 'escritas'}, ${r.sinCambios.length} sin cambios, ${archivados.length} días archivados (hasta el caso n.º ${ultimo}).` +
      (r.borradas.length ? ` ${r.borradas.length} elementos borrados (días del archivo, ads.txt o aviso legal).` : '')
  );
  for (const a of avisosMeta(mapa)) log(`AVISO: ${a}`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = ejecutar(process.argv.slice(2));
}
