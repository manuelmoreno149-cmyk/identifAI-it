// Validador (spec 4.4.3, 4.12 y 4.22). Código 1 si hay errores; los avisos no fallan (salvo lo que dice --estricto).
// Lógica en `validar({raiz, estricto, hoyISO, git})` para poder probarla con raíces temporales; no lee entrada/ [D-139].
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join, posix } from 'node:path';
import sharp from 'sharp';
import {
  DETALLES_MAX,
  IDIOMAS,
  desofuscar,
  desofuscarAclaracion,
  desofuscarAfirmacion,
  desofuscarFicha,
  diasEntre,
  fechaDelDia,
  fechaMadrid,
  mesDeNumero,
  LANZAMIENTOS,
  mesDeReto,
  fechaDeReto,
  numeroDelDia,
  sumarDias,
  validarCalendario
} from '../js/diario.js';
import { TEXTOS } from '../js/textos.js';
import { validarCaja, desofuscarCodigo } from '../js/caja.js';
import { cajasConDia } from './caja.mjs';
import { validarMensajes, sinUrlsPermitidas } from './mensajes-validar.mjs';
import {
  contienePalabraProhibida,
  contieneSubcadenaProhibida,
  analizarPesos,
  avisosPesoPorDia,
  avisosPesoMediana,
  mensajePeso,
  POSICIONES_RECORTE,
  avisosMezcla,
  analizarPruebasAbiertas,
  distanciaHamming,
  FUENTES,
  analizarAnunciosActivos,
  comprobarReutilizacion
} from './temas.mjs';
import {
  ACLARACION_MAX,
  AFIRMACION_MAX,
  DETALLE_MAX,
  avisosLongitud,
  leerAfirmacionesMensuales,
  normalizarParaDuplicados,
  unirMeses
} from './afirmaciones.mjs';
import { TIPOGRAFIAS, ARCHIVOS_CREDITOS, creditosParaBanco } from './creditos.mjs';
import {
  ARCHIVOS_CREDITOS_REDIRECCION,
  cspDe,
  RECURSOS_PENDIENTES,
  SUBCADENAS_GOOGLE,
  RE_SCRIPT_ADSENSE,
  RE_SCRIPT_CLOUDFLARE,
  scriptAdsense,
  SUBCADENAS_GUIAS,
  leerAjustes,
  leerEstadisticas,
  contenidoAdsTxt,
  huecosSinRellenar,
  leerAdsense,
  avisosMeta,
  comprobarAtributos,
  comprobarPalabrasMensaje,
  comprobarListaBlanca,
  bloquePortada,
  CLAVE_PORTADA,
  comprobarSitio,
  diasArchivables,
  escaparHtml,
  rellenar,
  existentesDeDisco,
  generarSitio,
  leerEntradas,
  palabraProhibidaEnRuta,
  ultimoArchivadoEnDisco
} from './paginas.mjs';

const RAIZ_REAL = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const puntos = (t) => Array.from(t).length;
const normalizarLf = (s) => s.replace(/\r\n?/g, '\n');
const NOMBRE_IDIOMA = { en: 'inglés', es: 'español' };
// La fecha del antiguo lanzamiento fijo no puede aparecer en el código [D-95]; se arma por partes para que este archivo no la contenga.
const FECHA_FIJA_ANTIGUA = ['2026', '11', '01'].join('-');

// SVG en línea de las cuatro tarjetas de la portada [20.3.3]: sin metadatos (C2PA), sin role/aria-label/style y con ids ilu-*.
function comprobarIlustraciones(r, html) {
  const errores = [];
  const err = (m) => errores.push(r + ': ' + m);
  if (/<metadata|c2pa/i.test(html)) err('lleva <metadata> o c2pa (los SVG publicados no pueden llevar metadatos).');
  const svgs = [...html.matchAll(/<svg\b[^>]*class="ilustracion-portada"[^>]*>[\s\S]*?<\/svg>/g)].map((m) => m[0]);
  if (svgs.length !== 4) err('debe haber exactamente 4 svg.ilustracion-portada (hay ' + svgs.length + ').');
  for (const svg of svgs) {
    if (/\srole=|\saria-label=|\sstyle=|<style|\sxmlns:|\swidth="100%"|<script|<image|<foreignObject/i.test(svg)) err('un svg de portada lleva role, aria-label, style, xmlns:*, tamaño fijo, script o imagen.');
    for (const id of svg.matchAll(/\sid="([^"]*)"/g)) if (!id[1].startsWith('ilu-')) err('el id "' + id[1] + '" de un svg de portada no empieza por ilu-.');
    if (!/aria-hidden/.test(html)) err('las ilustraciones deben ir en un contenedor aria-hidden.');
  }
  return errores;
}

function fechaIso(x) {
  return typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x)) && sumarDias(x, 0) === x;
}

// 0/1 (1 = generada o falsa) o null si la clave no se puede leer.
function generadaDe(d, i) {
  try {
    return desofuscar(d.clave, d.n, i);
  } catch {
    return null;
  }
}

const esTexto = (x) => typeof x === 'string';

function diaImagenesUtil(d) {
  return (
    d &&
    Number.isInteger(d.n) &&
    esTexto(d.clave) &&
    Array.isArray(d.pruebas) &&
    d.pruebas.length === 5 &&
    d.pruebas.every(esTexto)
  );
}

function listaDias(n) {
  if (n.length === 1) return `el día ${n[0]}`;
  const rango = n.length === 2 ? `${n[0]} y ${n[1]}` : `${n[0]} a ${n[n.length - 1]}`;
  return `los días ${rango}`;
}

export async function validar({ raiz = RAIZ_REAL, estricto = false, hoyISO = fechaMadrid(new Date()), ahoraMs = Date.now(), git = true, comprobarLanzamientos = true, lanzamientoMensaje: lanzamientoMensajeInyectado } = {}) {
  const lanzamientoMensaje = lanzamientoMensajeInyectado === undefined ? (LANZAMIENTOS.mensaje ?? null) : lanzamientoMensajeInyectado;
  const p = (...r) => join(raiz, ...r);
  const errores = [];
  const avisos = [];
  const error = (m) => errores.push(m);
  const aviso = (m) => avisos.push(m);
  const leer = (ruta) => readFileSync(p(ruta), 'utf8');
  const listar = (dir) => (existsSync(p(dir)) ? readdirSync(p(dir)) : []);
  const hoy = hoyISO;

  // ---------- Calendario ----------

  let calendario = null;
  if (!existsSync(p('data', 'calendario.json'))) {
    error('No existe data/calendario.json.');
  } else {
    try {
      calendario = JSON.parse(leer('data/calendario.json'));
    } catch (e) {
      error(`data/calendario.json no es JSON válido: ${e.message}`);
    }
  }

  let lanzamiento = null; // solo si es válido
  const dias = [];
  if (calendario && typeof calendario === 'object') {
    if (calendario.version === 2) {
      error('data/calendario.json es de la versión 2 (sin fichas): reimporta con npm run importar -- --reimportar --confirmar.');
    } else if (calendario.version === 3) {
      error('data/calendario.json es de la versión 3: conviértelo con npm run lanzamiento.');
    } else if (calendario.version === 4) {
      error('data/calendario.json es de la versión 4: rehazlo con npm run importar -- --reimportar --confirmar.');
    } else if (calendario.version !== 5) {
      error(`data/calendario.json: version debe ser 5 (es ${calendario.version}).`);
    } else {
      if (calendario.lanzamiento === null) lanzamiento = null;
      else if (fechaIso(calendario.lanzamiento)) lanzamiento = calendario.lanzamiento;
      else error(`data/calendario.json: lanzamiento debe ser null o una fecha ISO válida (es ${JSON.stringify(calendario.lanzamiento)}).`);
      if (!validarCalendario(calendario)) {
        error('data/calendario.json no cumple la estructura de la versión 5 (campos, tema y fichas en inglés y español, 5 ids distintos, clave de 5 bytes, sin fecha por día).');
      }
    }
    if (calendario.version === 5 && Array.isArray(calendario.dias)) dias.push(...calendario.dias.filter(diaImagenesUtil));
  }
  const version5 = calendario?.version === 5;

  const vistos = new Map();
  for (const d of dias) {
    const etiqueta = `Día ${d.n}`;
    for (const idioma of IDIOMAS) {
      const pal = contienePalabraProhibida(d.tema?.[idioma] ?? '');
      if (pal) error(`${etiqueta}: el tema en ${NOMBRE_IDIOMA[idioma]} contiene la palabra prohibida "${pal}".`);
    }
    let g = 0;
    d.pruebas.forEach((id, i) => {
      if (vistos.has(id)) error(`${etiqueta}: el id ${id} ya aparece en el día ${vistos.get(id)}.`);
      vistos.set(id, d.n);
      const sub = contieneSubcadenaProhibida(id);
      if (sub) error(`${etiqueta}: el id ${id} contiene "${sub}".`);
      g += generadaDe(d, i) ?? 0;
    });
    if (g < 1 || g > 4) error(`${etiqueta}: tiene ${g} generadas; debe tener entre 1 y 4.`);
  }

  // ---------- Fichas de Images [D-86, D-87, 4.22] ----------

  {
    const autentica = Object.fromEntries(IDIOMAS.map((i) => [i, TEXTOS?.[i]?.fichas?.autentica]));
    const textoOk = (t) => typeof t === 'string' && t.trim() !== '';
    if (!IDIOMAS.every((i) => textoOk(autentica[i])) || autentica.en === autentica.es) {
      error('TEXTOS.{en,es}.fichas.autentica (js/textos.js) no es válido: debe existir en los dos idiomas, no estar vacío y ser distinto entre idiomas.');
    } else if (version5) {
      for (const d of dias) {
        if (!d.fichas || typeof d.fichas !== 'object') continue;
        for (const idioma of IDIOMAS) {
          if (!Array.isArray(d.fichas[idioma])) continue;
          let descifrables = true;
          let descuadre = false;
          d.pruebas.forEach((_, i) => {
            const texto = desofuscarFicha(d.fichas[idioma][i], d.clave, d.n, i, idioma);
            if (texto === null) {
              descifrables = false;
              error(`La ficha ${i + 1} del día ${d.n} (${NOMBRE_IDIOMA[idioma]}) no se puede descifrar.`);
              return;
            }
            const gen = generadaDe(d, i);
            if (gen === null) return;
            // Las auténticas son exactamente la ficha del idioma; las generadas no son la de ninguno de los dos.
            if (gen === 0 && texto !== autentica[idioma]) descuadre = true;
            if (gen === 1 && IDIOMAS.some((o) => texto === autentica[o])) descuadre = true;
          });
          if (descifrables && descuadre) error(`El día ${d.n} tiene fichas (${NOMBRE_IDIOMA[idioma]}) que no cuadran con su clave.`);
        }
      }
    }
  }

  // ---------- Imágenes ----------

  const tamanos = new Map();
  for (const [id, n] of vistos) {
    const ruta = p('casos', `${id}.webp`);
    if (!existsSync(ruta)) {
      error(`Día ${n}: falta casos/${id}.webp.`);
      continue;
    }
    tamanos.set(id, statSync(ruta).size);
    try {
      const m = await sharp(readFileSync(ruta)).metadata();
      if (m.format !== 'webp') error(`casos/${id}.webp no es WebP (es ${m.format}).`);
      if (m.width !== 1080 || m.height !== 1350) error(`casos/${id}.webp mide ${m.width} x ${m.height}; debe medir 1080 x 1350.`);
      for (const campo of ['exif', 'xmp', 'icc', 'iptc']) {
        if (m[campo]) error(`casos/${id}.webp conserva metadatos (${campo}).`);
      }
    } catch (e) {
      error(`casos/${id}.webp no se puede leer: ${e.message}`);
    }
  }
  const enCasos = listar('casos');
  for (const f of enCasos) {
    const sub = contieneSubcadenaProhibida(f);
    if (sub) error(`casos/${f}: el nombre contiene "${sub}".`);
    if (!/^[a-z0-9]{10}\.webp$/.test(f)) error(`casos/${f}: el nombre no es un id de 10 caracteres [a-z0-9] con extensión .webp.`);
    if (!vistos.has(f.replace(/\.webp$/, ''))) aviso(`casos/${f} no aparece en el calendario.`);
  }

  // ---------- Fact or Fake: data/facts/ [4.12, D-131, D-139] ----------

  if (existsSync(p('data', 'titulares')) || existsSync(p('data', 'titulares.json'))) {
    error('Headlines ya no existe: borra data/titulares/.');
  }

  const temasImagenes = new Map(dias.map((d) => [d.n, d.tema]));
  const { dias: diasFact, errores: erroresFact } = unirMeses(leerAfirmacionesMensuales(p('data', 'facts')), {
    lanzamiento,
    comprobarMes: true
  });
  for (const e of erroresFact) error(e);

  const fakesPorDia = [];
  const longitudes = [];
  const vistasAfirmaciones = { en: new Map(), es: new Map() };
  for (const d of diasFact) {
    const etiqueta = `Día ${d.n} de Fact or Fake`;
    for (const idioma of IDIOMAS) {
      const pal = contienePalabraProhibida(d.tema?.[idioma] ?? '');
      if (pal) error(`${etiqueta}: el tema en ${NOMBRE_IDIOMA[idioma]} contiene la palabra prohibida "${pal}".`);
      if (temasImagenes.has(d.n) && temasImagenes.get(d.n)?.[idioma] !== d.tema?.[idioma]) {
        error(`El tema en ${NOMBRE_IDIOMA[idioma]} del día ${d.n} no coincide entre Images y Fact or Fake.`);
      }
    }
    let falsas = 0;
    for (let i = 0; i < 5; i++) if (generadaDe(d, i) === 1) falsas++;
    const porIdioma = {};
    const detalles = {};
    for (const idioma of IDIOMAS) {
      const afirmaciones = [];
      const de = NOMBRE_IDIOMA[idioma];
      for (let i = 0; i < 5; i++) {
        const esFalsa = generadaDe(d, i) === 1;
        const claim = desofuscarAfirmacion(d.textos[idioma][i], d.clave, d.n, i, idioma);
        if (claim === null) {
          error(`La afirmación ${i + 1} del día ${d.n} de Fact or Fake (${de}) no se puede descifrar.`);
        } else {
          if (puntos(claim) > AFIRMACION_MAX) error(`La afirmación ${i + 1} del día ${d.n} de Fact or Fake (${de}) supera ${AFIRMACION_MAX} caracteres.`);
          afirmaciones.push({ tipo: esFalsa ? 'generada' : 'autentica', afirmacion: claim });
          const clave = normalizarParaDuplicados(claim);
          const previa = vistasAfirmaciones[idioma].get(clave);
          if (previa) {
            error(`Afirmación repetida en Fact or Fake (${de}): la ${i + 1} del día ${d.n} es igual a la ${previa.i + 1} del día ${previa.n}.`);
          } else {
            vistasAfirmaciones[idioma].set(clave, { n: d.n, i });
          }
        }
        const ficha = desofuscarAclaracion(d.fichas[idioma][i], d.clave, d.n, i, idioma);
        if (ficha === null) {
          error(`La aclaración ${i + 1} del día ${d.n} de Fact or Fake (${de}) no se puede descifrar.`);
        } else {
          (detalles[i] ??= {})[idioma] = ficha.detalles.length;
          if (puntos(ficha.aclaracion) > ACLARACION_MAX) error(`La aclaración ${i + 1} del día ${d.n} de Fact or Fake (${de}) supera ${ACLARACION_MAX} caracteres.`);
          if (ficha.detalles.length > DETALLES_MAX) error(`La aclaración ${i + 1} del día ${d.n} de Fact or Fake (${de}) tiene más de ${DETALLES_MAX} detalles.`);
          if (ficha.detalles.some((t) => puntos(t) > DETALLE_MAX)) {
            error(`La aclaración ${i + 1} del día ${d.n} de Fact or Fake (${de}) tiene un detalle de más de ${DETALLE_MAX} caracteres.`);
          }
        }
      }
      porIdioma[idioma] = afirmaciones;
    }
    for (const [i, cuenta] of Object.entries(detalles)) {
      if (cuenta.en !== undefined && cuenta.es !== undefined && cuenta.en !== cuenta.es) {
        aviso(`La prueba ${Number(i) + 1} del día ${d.n} de Fact or Fake tiene distinto número de detalles en inglés y en español.`);
      }
    }
    if (falsas < 1 || falsas > 4) error(`${etiqueta}: tiene ${falsas} falsas; debe tener entre 1 y 4.`);
    fakesPorDia.push(falsas);
    longitudes.push({ n: d.n, afirmaciones: porIdioma });
  }
  // Solo avisos, nunca errores, tampoco con --estricto [D-140].
  for (const a of avisosLongitud(longitudes)) aviso(a.replace(/^AVISO: /, ''));
  for (const a of avisosMezcla(fakesPorDia)) {
    aviso(`Fact or Fake: ${a.replace(/^AVISO: /, '').replace(/generadas/g, 'falsas').replace(/auténticas/g, 'verdaderas')}`);
  }

  // ---------- La caja fuerte: data/caja/ [15.2.1, 15.10.2, puntos 1 y 2] ----------
  // Nunca se escribe un código, una clave ni un bloque en los mensajes.

  const nsCaja = new Set();
  const mesesCaja = [];
  const codigosCaja = new Map(); // n → {c4, c5} (los dos se descifran bien): solo para comparar, nunca para mostrar
  for (const nombre of listar('data/caja').filter((f) => !f.startsWith('.')).sort()) {
    const ruta = `data/caja/${nombre}`;
    const m = /^(\d{4}-(?:0[1-9]|1[0-2]))\.json$/.exec(nombre);
    if (!m) {
      error(`${ruta}: el nombre debe ser AAAA-MM.json.`);
      continue;
    }
    let obj;
    try {
      obj = JSON.parse(leer(ruta));
    } catch {
      error(`${ruta}: no es JSON válido.`);
      continue;
    }
    if (obj !== null && typeof obj === 'object' && (obj.version === 1 || obj.version === 2)) {
      error(`${ruta} es de la versión ${obj.version} (numeración común): ejecuta npm run caja -- --regenerar`);
      continue;
    }
    if (!validarCaja(obj, m[1])) {
      error(`${ruta}: no tiene la estructura de la versión 3 de La caja fuerte o su mes no coincide con el nombre.`);
      continue;
    }
    mesesCaja.push(m[1]);
    for (const d of obj.dias) {
      if (mesDeReto('caja', d.n) !== m[1]) error(`${ruta}: la caja ${d.n} no pertenece a ese mes.`);
      if (nsCaja.has(d.n)) error(`La caja ${d.n} está en más de un archivo de data/caja/.`);
      nsCaja.add(d.n);
      // [3.4b] Cada bloque se descifra a su longitud con todas las cifras distintas (desofuscarCodigo da null si no).
      const c4 = desofuscarCodigo(d.bloque4, d.clave, d.n, 4);
      const c5 = desofuscarCodigo(d.bloque5, d.clave, d.n, 5);
      if (c4 === null) error(`Día ${d.n}: el código de 4 cifras no es válido o repite cifras (${ruta}).`);
      if (c5 === null) error(`Día ${d.n}: el código de 5 cifras no es válido o repite cifras (${ruta}).`);
      if (c4 !== null && c5 !== null) codigosCaja.set(d.n, { c4, c5 });
    }
  }
  // [3.4b] Aviso: dos sorteos independientes casi nunca dan el de 4 igual al principio del de 5 (1 de cada 5 040 días).
  const prefijos = [...codigosCaja.values()].filter(({ c4, c5 }) => c5.startsWith(c4)).length;
  if (prefijos >= 2) aviso(`${prefijos} días con el código de 4 igual al principio del de 5: comprueba que se generan por separado.`);
  for (let k = 1; k < mesesCaja.length; k++) {
    const siguiente = sumarDias(`${mesesCaja[k - 1]}-01`, 31).slice(0, 7);
    if (mesesCaja[k] !== siguiente) error(`data/caja/: los meses no son consecutivos (${mesesCaja[k - 1]} y ${mesesCaja[k]}).`);
  }
  // [16.10.1-3] Las cajas son exactamente cajasConDia y el lanzamiento del calendario coincide con LANZAMIENTOS.
  if (comprobarLanzamientos && lanzamiento !== null && (lanzamiento !== LANZAMIENTOS.imagenes || lanzamiento !== LANZAMIENTOS.afirmaciones)) error('calendario.lanzamiento no coincide con LANZAMIENTOS (imágenes y afirmaciones) de js/diario.js.');
  const nsEsperadas = lanzamiento === null ? [] : cajasConDia({ calendario: { lanzamiento, dias }, mesesFacts: [{ dias: diasFact }] });
  const setEsperadas = new Set(nsEsperadas);
  for (const n of nsEsperadas) if (!nsCaja.has(n)) error(`Caja ${n} sin crear: ejecuta npm run caja.`);
  for (const n of [...nsCaja].sort((a, b) => a - b)) if (!setEsperadas.has(n)) error(`La caja ${n} no corresponde a ningún día con caso (ni imágenes ni afirmaciones desde ${LANZAMIENTOS.caja}).`);

  // ---------- Archivos publicados ----------

  const REQUERIDOS = ['.nojekyll', 'index.html', '404.html', 'robots.txt', 'sitemap.xml', ...Object.values(ARCHIVOS_CREDITOS_REDIRECCION), ...Object.values(ARCHIVOS_CREDITOS)];
  for (const f of REQUERIDOS) {
    if (!existsSync(p(f))) error(`Falta ${f}${f.includes('/') ? '' : ' en la raíz'}.`);
  }

  for (const t of TIPOGRAFIAS) {
    if (!existsSync(p(t.archivo)) || statSync(p(t.archivo)).size === 0) error(`Falta el archivo de licencia ${t.archivo} o está vacío.`);
  }
  if (existsSync(p('css', 'base.css'))) {
    for (const m of leer('css/base.css').matchAll(/url\(\s*["']?\.\.\/(fonts\/[^"')]+\.woff2)/g)) {
      if (!existsSync(p(m[1]))) error(`css/base.css referencia ${m[1]}, que no existe.`);
    }
  }

  // Nombres de archivos publicados.
  const recorrer = (dir) => {
    if (!existsSync(p(dir))) return [];
    const r = [];
    for (const e of readdirSync(p(dir), { withFileTypes: true })) {
      const rel = `${dir}/${e.name}`;
      if (e.isDirectory()) r.push(...recorrer(rel));
      else r.push(rel);
    }
    return r;
  };
  for (const f of [...recorrer('css'), ...recorrer('js'), ...recorrer('img'), ...recorrer('fonts'), ...recorrer('data')]) {
    const pn = contienePalabraProhibida(f.split('/').pop());
    if (pn) error(`${f}: el nombre de archivo contiene "${pn}".`);
  }
  for (const f of [...recorrer('css'), ...recorrer('js'), ...recorrer('img'), ...recorrer('fonts'), ...recorrer('data'), ...recorrer('casos')]) {
    if (palabraProhibidaEnRuta(f)) error(`${f}: la ruta contiene una palabra prohibida.`);
  }

  // URL externas (los HTML se comprueban en comprobarSitio) y fecha de lanzamiento fija.
  for (const f of [...recorrer('css'), ...recorrer('js')]) {
    if (!existsSync(p(f))) continue;
    const t = leer(f);
    if (/https?:\/\//i.test(sinUrlsPermitidas(f, t))) error(`${f}: contiene una URL externa (http:// o https://).`);
    if (/(?:href|src)\s*=\s*["']\/\//i.test(t) || /url\(\s*["']?\/\//i.test(t) || /@import/i.test(t)) {
      error(`${f}: referencia un recurso externo o importado.`);
    }
  }
  for (const f of [...recorrer('js'), ...recorrer('herramientas')].filter((x) => /\.m?js$/.test(x))) {
    if (leer(f).replace(/export const LANZAMIENTOS = Object\.freeze\(\{[^}]*\}\);/, '').includes(FECHA_FIJA_ANTIGUA)) error(`${f}: contiene la fecha fija ${FECHA_FIJA_ANTIGUA}; el lanzamiento vive solo en data/calendario.json [D-95].`);
  }

  // herramientas/adsense.json y ads.txt [13.3, 13.5]
  const adsense = leerAdsense(raiz);
  for (const e of adsense.errores) error(e);
  const editor = adsense.editor;
  const ajustesCreditos = leerAjustes(raiz);
  for (const e of ajustesCreditos.errores ?? []) if (!adsense.errores.includes(e)) error(e);
  const urlEstadisticas = leerEstadisticas(raiz).url;
  const CSP = cspDe(urlEstadisticas);
  {
    const esperado = contenidoAdsTxt(editor);
    const hay = existsSync(p('ads.txt'));
    if (esperado === null && hay) error('Existe ads.txt pero herramientas/adsense.json no tiene editor: ejecuta npm run paginas (lo borra).');
    else if (esperado !== null && !hay) error('Falta ads.txt: hay editor en herramientas/adsense.json; ejecuta npm run paginas.');
    else if (esperado !== null && normalizarLf(leer('ads.txt')) !== esperado) error('ads.txt no coincide con el editor de herramientas/adsense.json: ejecuta npm run paginas.');
  }

  // en/credits/ (lang en) y es/creditos/ (lang es): páginas de contenido que escribe creditos.mjs [10.10]
  for (const idioma of IDIOMAS) {
    const nombre = ARCHIVOS_CREDITOS[idioma];
    if (!existsSync(p(nombre))) continue;
    const c = leer(nombre);
    if (!c.includes('<html lang="' + idioma + '">')) error(nombre + ': falta <html lang="' + idioma + '">.');
    if (!/<title>[^<]+<\/title>/.test(c)) error(nombre + ': falta <title>.');
    if (!/<meta name="viewport"/.test(c)) error(nombre + ': falta el viewport.');
    if (!c.includes('<meta http-equiv="Content-Security-Policy" content="' + CSP + '">')) error(nombre + ': la CSP no es la de la spec.');
    if (!c.includes('data-pagina="creditos"')) error(nombre + ': falta data-pagina="creditos".');
    if (/<script/i.test(c.replace(RE_SCRIPT_ADSENSE, '').replace(RE_SCRIPT_CLOUDFLARE, ''))) error(nombre + ': contiene <script>.');
    const metas = c.split('<meta name="google-adsense-account"').length - 1;
    if (editor !== null && metas !== 1) error(nombre + ': debe llevar una metaetiqueta google-adsense-account (hay editor): ejecuta npm run creditos.');
    if (editor === null && metas > 0) error(nombre + ': lleva la metaetiqueta google-adsense-account pero no hay editor: ejecuta npm run creditos.');
    const scripts = c.match(RE_SCRIPT_ADSENSE)?.length ?? 0;
    if (editor !== null && !c.includes(scriptAdsense(editor))) error(nombre + ': debe llevar el script de AdSense (hay editor): ejecuta npm run creditos.');
    if (editor === null && scripts > 0) error(nombre + ': lleva el script de AdSense pero no hay editor: ejecuta npm run creditos.');
    if (/\sstyle\s*=/i.test(c)) error(nombre + ': contiene atributo style.');
    for (const id of vistos.keys()) if (c.includes(id)) error(nombre + ': contiene el id de imagen ' + id + '.');
    if (!c.endsWith('\n') || c.endsWith('\n\n') || c.includes('\r')) error(nombre + ': debe usar LF y terminar con un único salto de línea.');
  }

  // ---------- Páginas generadas por paginas.mjs [10.6.5] ----------

  const codigoMain = existsSync(p('js', 'main.js')) ? leer('js/main.js') : '';
  const anunciosActivos = analizarAnunciosActivos(codigoMain);
  if (existsSync(p('js', 'main.js'))) {
    if (anunciosActivos === null) error('js/main.js debe declarar una sola vez const ANUNCIOS_ACTIVOS = false; (10.13).');
    else if (anunciosActivos) error('ANUNCIOS_ACTIVOS vale true en js/main.js: activar anuncios exige una versión nueva de la spec (10.13).');
  }
  // Aviso legal: preparado frente a publicado [13.7.3]
  {
    const fuentes = {};
    for (const idioma of IDIOMAS) {
      const f = 'herramientas/contenido/' + idioma + '/aviso_legal.html';
      if (!existsSync(p(f))) error('Falta ' + f + '.');
      else fuentes[idioma] = { aviso_legal: normalizarLf(leer(f)) };
    }
    const huecos = IDIOMAS.map((idioma) => [idioma, huecosSinRellenar(fuentes[idioma]?.aviso_legal)]);
    if (anunciosActivos === true) {
      for (const [idioma, h] of huecos) {
        if (h.length > 0) error('No se pueden activar los anuncios sin aviso legal: quedan huecos ' + h.join(', ') + ' en herramientas/contenido/' + idioma + '/aviso_legal.html.');
      }
    } else if (anunciosActivos === false) {
      if (existsSync(p('es', 'aviso-legal')) || existsSync(p('en', 'legal-notice'))) {
        error('El aviso legal solo se publica con ANUNCIOS_ACTIVOS = true y sin huecos (13.7.3).');
      }
      if (IDIOMAS.every((i) => fuentes[i]) && huecos.every(([, h]) => h.length === 0)) {
        aviso('El aviso legal ya no tiene huecos pero no se publica hasta activar los anuncios; esos datos ya están en el repositorio público si los has subido.');
      }
    }
  }

  for (const e of comprobarListaBlanca()) error(e);
  for (const f of recorrer('js').filter((x) => /\.m?js$/.test(x))) {
    const codigo = leer(f);
    for (const s of SUBCADENAS_GUIAS) if (codigo.includes(s)) error(f + ': contiene la dirección de una guía (' + s + '); el juego no puede enlazarlas.');
    for (const s of SUBCADENAS_GOOGLE) if (codigo.toLowerCase().includes(s)) error(f + ': contiene "' + s + '" (prohibido mientras ANUNCIOS_ACTIVOS = false, 13.2.1).');
  }
  const PLANTILLA_JUEGO = 'herramientas/plantillas/juego.html';
  if (existsSync(p(PLANTILLA_JUEGO))) {
    const plantilla = leer(PLANTILLA_JUEGO);
    for (const s of SUBCADENAS_GUIAS) if (plantilla.includes(s)) error(PLANTILLA_JUEGO + ': contiene la dirección de una guía (' + s + ').');
    for (const e of comprobarAtributos(PLANTILLA_JUEGO, plantilla, { juego: true })) error(e);
  } else {
    error('Falta ' + PLANTILLA_JUEGO + '.');
  }

  // Texto estático de la portada (tipo bloque) y SVG en línea de las tarjetas [20.10, 20.3.3]
  for (const idioma of IDIOMAS) {
    const f = 'herramientas/contenido/' + idioma + '/' + CLAVE_PORTADA + '.html';
    if (!existsSync(p(f))) {
      error('Falta ' + f + '.');
      continue;
    }
    try {
      const bloque = bloquePortada({ idioma, texto: normalizarLf(leer(f)), lanzado: lanzamientoMensaje !== null });
      if (/data-texto|\[\[|\{\{/.test(bloque)) error(f + ': el bloque lleva data-texto o marcadores sin resolver.');
      for (const e of comprobarAtributos(f, bloque)) error(e);
      for (const e of comprobarPalabrasMensaje(f, bloque)) error(e);
    } catch (e) {
      for (const linea of String(e.message).split('\n')) error(linea);
    }
  }
  if (existsSync(p(PLANTILLA_JUEGO))) {
    const plantilla = leer(PLANTILLA_JUEGO);
    for (const e of comprobarPalabrasMensaje(PLANTILLA_JUEGO, plantilla, { sinVerdad: true })) error(e);
    for (const e of comprobarIlustraciones(PLANTILLA_JUEGO, plantilla)) error(e);
  }

  const normalizar = (s) => s.replace(/\r\n?/g, '\n');
  const DIRS_DIAS = [['en', 'archive', /^case-(\d+)$/], ['es', 'archivo', /^caso-(\d+)$/]];
  const publicado = new Map(); // lo que hay (o debería haber) publicado, para comprobarSitio
  let entradas = null;
  let mapa = null;
  if (version5 && calendario && validarCalendario(calendario)) {
    const enDisco = ultimoArchivadoEnDisco(raiz);
    try {
      entradas = leerEntradas(raiz);
      entradas.estadisticas = urlEstadisticas;
      mapa = generarSitio({ entradas, ahoraMs, limiteN: enDisco, lanzamientos: lanzamientoMensaje === null ? {} : { mensaje: lanzamientoMensaje } });
    } catch (e) {
      error('No se pueden regenerar las páginas: ' + e.message);
    }
  }
  if (mapa && entradas) {
    // Días de archivo que no deberían existir todavía (o sin lanzamiento) [324].
    const archivables = new Set(diasArchivables({ calendario, meses: entradas.meses, ahoraMs }).map((d) => d.n));
    const diasFuera = new Set(); // carpetas de día de más
    for (const [idioma, carpeta, patron] of DIRS_DIAS) {
      for (const nombre of listar(idioma + '/' + carpeta)) {
        const m = patron.exec(nombre);
        if (!m || archivables.has(Number(m[1]))) continue;
        diasFuera.add(idioma + '/' + carpeta + '/' + nombre + '/');
        const fecha = fechaDelDia(lanzamiento, Number(m[1]));
        error(
          'El caso n.º ' + m[1] + ' (' + idioma + '/' + carpeta + '/' + nombre + '/) está archivado pero ' +
            (lanzamiento === null ? 'aún no hay fecha de lanzamiento' : 'su fecha (' + fecha + ') no ha terminado según la hora de España') +
            ': nada de hoy ni del futuro puede estar en el archivo (10.8.2).'
        );
      }
    }
    // Páginas desactualizadas: se regenera en memoria y se compara con lo escrito (CRLF y LF son iguales).
    const desactualizadas = [];
    for (const [r, contenido] of mapa) {
      const abs = p(...r.split('/'));
      const actual = existsSync(abs) ? normalizar(readFileSync(abs, 'utf8')) : null;
      if (actual !== contenido) desactualizadas.push(r);
      publicado.set(r, actual ?? contenido);
    }
    if (desactualizadas.length > 0) {
      const muestra = desactualizadas.slice(0, 8).join(', ');
      error('Páginas desactualizadas: ejecuta npm run paginas. (' + desactualizadas.length + ': ' + muestra + (desactualizadas.length > 8 ? ', …' : '') + ')');
    }
    // Lo que sobra en en/ y es/.
    const propios = new Set(Object.values(ARCHIVOS_CREDITOS));
    for (const f of [...recorrer('en'), ...recorrer('es')]) {
      if (mapa.has(f) || propios.has(f) || [...diasFuera].some((d) => f.startsWith(d))) continue;
      error('Archivo inesperado en lo publicado: ' + f + ' (no lo genera paginas.mjs).');
      publicado.set(f, /\.(html|xml|txt)$/.test(f) ? leer(f) : '');
    }
    for (const nombre of propios) if (existsSync(p(nombre))) publicado.set(nombre, leer(nombre));
    const existentes = existentesDeDisco(raiz);
    for (const e of comprobarSitio(publicado, existentes, { pendientes: RECURSOS_PENDIENTES, estadisticas: urlEstadisticas })) error(e);
    for (const r of ['en/index.html', 'es/index.html']) {
      if (publicado.has(r)) for (const e of comprobarIlustraciones(r, publicado.get(r))) error(e);
    }
    const faltan = RECURSOS_PENDIENTES.filter((r) => !existsSync(p(r)));
    if (faltan.length > 0) {
      const msg = 'Faltan recursos que enlazan las páginas y que crean las fases 4 y 5: ' + faltan.join(', ') + '.';
      if (estricto) error(msg);
      else aviso(msg);
    }
    for (const a of avisosMeta(publicado)) aviso(a);

    // ---------- La caja fuerte en lo publicado [16.9.4, puntos 4 a 6] ----------
    // Una sola página por idioma con una fila por caja terminada. Nunca se escribe un código en los mensajes.
    const ultimoCaja = sumarDias(fechaMadrid(ahoraMs), -1);
    const terminadasCaja = [...codigosCaja.keys()].filter((n) => { const fc = fechaDeReto('caja', n); return fc !== null && fc <= ultimoCaja; }).sort((x, y) => y - x);
    const noTerminadas = [...codigosCaja].filter(([n]) => !terminadasCaja.includes(n));
    const publicadosCaja = ['index.html', '404.html', 'sitemap.xml', ...Object.values(ARCHIVOS_CREDITOS_REDIRECCION), ...recorrer('en'), ...recorrer('es')].filter(
      (f) => /\.(html|xml)$/.test(f) && existsSync(p(f))
    );
    // [3.4b] El de 4 cifras solo se busca en el juego, el archivo y el sitemap (en guías y normas salen años de 4 cifras).
    const buscaCuatro = (f) => /^(?:en|es)\/index\.html$|^(?:en\/archive|es\/archivo)\/|^sitemap\.xml$/.test(f);
    const conClase = (clases) => clases.split(/\s+/).includes('archivo-codigo');
    const PAGINAS_CAJA = { en: 'en/archive/safe/index.html', es: 'es/archivo/caja/index.html' };
    const sitemapCaja = existsSync(p('sitemap.xml')) ? leer('sitemap.xml') : '';
    for (const f of publicadosCaja) {
      const t = leer(f);
      const idiomaCaja = Object.keys(PAGINAS_CAJA).find((i) => PAGINAS_CAJA[i] === f) ?? null;
      const marcas = [...t.matchAll(/<[a-z0-9]+\b[^>]*\bclass="([^"]*)"[^>]*>/gi)].filter((m) => conClase(m[1]));
      if (idiomaCaja === null) {
        if (marcas.length > 0) error(`${f}: lleva el código de La caja fuerte (archivo-codigo) y no es la página de la caja (16.9.4).`);
      } else {
        // Punto 5: un tr[data-caja] por caja terminada, descendente, con dos td.archivo-codigo (data-longitud 4 y 5).
        const filas = [...t.matchAll(/<tr\b[^>]*\bdata-caja="(\d+)"[^>]*>([\s\S]*?)<\/tr>/gi)];
        const ns = filas.map((m) => Number(m[1]));
        if (ns.length !== terminadasCaja.length || ns.some((n, i) => n !== terminadasCaja[i])) {
          error(`${f}: las filas de la caja (${ns.join(', ') || 'ninguna'}) no son exactamente las cajas terminadas (${terminadasCaja.join(', ') || 'ninguna'}), de la más reciente a la más antigua: ejecuta npm run paginas.`);
        }
        if (marcas.length !== filas.length * 2) error(`${f}: debe haber exactamente dos td.archivo-codigo por fila (16.9.4).`);
        for (const [, nf, cuerpo] of filas) {
          const codigos = codigosCaja.get(Number(nf));
          const tds = [...cuerpo.matchAll(/<td\b([^>]*)>([\s\S]*?)<\/td>/gi)].filter((m) => /\bclass="[^"]*"/.test(m[1]) && conClase(/\bclass="([^"]*)"/.exec(m[1])[1]));
          if (codigos === undefined || tds.length !== 2) {
            error(`${f}: la fila de la caja ${nf} no tiene dos td.archivo-codigo con una caja existente.`);
            continue;
          }
          [['4', codigos.c4], ['5', codigos.c5]].forEach(([longitud, codigo], i) => {
            const dl = /\bdata-longitud="([^"]*)"/.exec(tds[i][1]);
            if (dl === null || dl[1] !== longitud) error(`${f}: el código n.º ${i + 1} de la caja ${nf} debe llevar data-longitud="${longitud}".`);
            else if (tds[i][2].replace(/<[^>]*>/g, '').trim() !== codigo) error(`${f}: el código de ${longitud} cifras de la caja ${nf} no es el de esa caja.`);
          });
        }
        // Vacía ⇔ noindex ⇔ fuera del sitemap.
        const vacia = filas.length === 0;
        const noindex = /<meta name="robots" content="noindex">/.test(t);
        const enSitemap = sitemapCaja.includes(`<loc>https://identifaiit.com/${f.replace(/index\.html$/, '')}</loc>`);
        if (vacia !== noindex || vacia === enSitemap) error(`${f}: la página de la caja debe ser (vacía ⇔ noindex ⇔ fuera del sitemap) (16.9.2).`);
      }
      // Aviso, nunca error: el código de hoy o de un día futuro aparece como número (puede ser una coincidencia).
      for (const [nf, { c4, c5 }] of noTerminadas) {
        const comoPalabra = (c) => new RegExp(`(?<![0-9])${c}(?![0-9])`).test(t);
        if (comoPalabra(c5) || (buscaCuatro(f) && comoPalabra(c4))) {
          aviso(`${f}: aparece como número el código de la caja ${nf} (hoy o futuro); revisa a mano, puede ser una coincidencia.`);
        }
      }
    }
    // El sitemap solo enlaza días terminados.
    for (const m of sitemapCaja.matchAll(/\/(?:en\/archive\/case|es\/archivo\/caso)-(\d+)\//g)) {
      if (!archivables.has(Number(m[1]))) error(`sitemap.xml: enlaza el caso n.º ${m[1]}, que no ha terminado según la hora de España.`);
    }
  }

  // Ningún código de La caja fuerte como literal entre comillas en js/ ni en las plantillas [15.10.2, punto 5].
  for (const f of [...recorrer('js'), ...recorrer('herramientas/plantillas')].filter((x) => /\.(m?js|html)$/.test(x))) {
    const t = leer(f);
    for (const [n, { c4, c5 }] of codigosCaja) {
      if ([c4, c5].some((codigo) => new RegExp(`(['"\`])${codigo}\\1`).test(t))) error(`${f}: contiene entre comillas el código de La caja fuerte del día ${n} (15.10.2).`);
    }
  }

  // ---------- Git e ignorados (no se lee entrada/) ----------

  const PRIVADOS = ['herramientas/banco.json', 'herramientas/banco.anterior.json', 'herramientas/lote.json'];
  try {
    const gi = leer('.gitignore').split(/\r?\n/).map((l) => l.trim());
    for (const f of [...PRIVADOS, 'entrada/']) if (!gi.includes(f)) error(`.gitignore no incluye ${f}.`);
  } catch {
    error('No se puede leer .gitignore.');
  }
  if (git) {
    try {
      for (const f of PRIVADOS) {
        let rastreado = true;
        try {
          execFileSync('git', ['ls-files', '--error-unmatch', f], { cwd: raiz, stdio: 'pipe' });
        } catch {
          rastreado = false;
        }
        if (rastreado) error(`${f} está rastreado por git; debe quitarse del índice (sus rutas o tipos revelarían las respuestas).`);
      }
      const entrada = execFileSync('git', ['ls-files', 'entrada'], { cwd: raiz, stdio: 'pipe' }).toString().trim();
      if (entrada) error('Hay archivos de entrada/ rastreados por git.');
      const txt = execFileSync('git', ['ls-files', '*.txt'], { cwd: raiz, stdio: 'pipe' })
        .toString()
        .split(/\r?\n/)
        .map((x) => x.trim())
        .filter((x) => x && !x.startsWith('fonts/') && x !== 'robots.txt' && x !== 'ads.txt');
      if (txt.length > 0) error(`Hay ${txt.length} archivo(s) .txt rastreados por git fuera de fonts/, robots.txt y ads.txt (podrían ser prompts, afirmaciones o notas).`);
    } catch {
      aviso('No se pudo consultar git; se omiten las comprobaciones de archivos rastreados.');
    }
  }

  // ---------- Avisos de calendario (por reto) ----------

  const fechaDe = (n) => fechaDelDia(lanzamiento, n);
  const cuentaFutura = (lista) => (lanzamiento === null ? lista.length : lista.filter((d) => fechaDe(d.n) >= hoy).length);
  for (const [reto, lista] of [['Images', dias], ['Fact or Fake', diasFact]]) {
    const futuros = cuentaFutura(lista);
    if (futuros < 7) {
      aviso(
        lanzamiento === null
          ? `${reto} tiene menos de 7 días de calendario (${futuros}) y aún no hay fecha de lanzamiento.`
          : `Quedan menos de 7 días de calendario de ${reto} a partir de hoy (${futuros}).`
      );
    }
  }
  if (dias.length !== diasFact.length) {
    const [mas, menos, nMas, nMenos] =
      dias.length > diasFact.length ? ['Images', 'Fact or Fake', dias.length, diasFact.length] : ['Fact or Fake', 'Images', diasFact.length, dias.length];
    const extra = Array.from({ length: nMas - nMenos }, (_, k) => nMenos + k + 1);
    const plural = (n) => (n === 1 ? '1 día' : `${n} días`);
    aviso(`${menos} tiene ${plural(nMenos)} ${mas === 'Images' ? 'e' : 'y'} ${mas} ${nMas}: ${listaDias(extra)} solo ${extra.length === 1 ? 'tendrá' : 'tendrán'} ${mas}.`);
  }

  // Interruptor del modo prueba [D-71, D-97]
  {
    let abiertas = null;
    try {
      abiertas = analizarPruebasAbiertas(leer('js/main.js'));
    } catch {
      error('No se puede leer js/main.js para comprobar PRUEBAS_ABIERTAS.');
    }
    const lanzado = lanzamiento !== null && diasEntre(hoy, lanzamiento) <= 0;
    if (abiertas === null) {
      if (existsSync(p('js', 'main.js'))) error('js/main.js debe declarar una sola vez const PRUEBAS_ABIERTAS = true; o const PRUEBAS_ABIERTAS = false; (D-71).');
    } else if (abiertas && (estricto || lanzado)) {
      error('El modo prueba sigue abierto: pon const PRUEBAS_ABIERTAS = false; en js/main.js antes de publicar (D-71).');
    } else if (abiertas) {
      aviso(`el modo prueba está abierto (PRUEBAS_ABIERTAS = true en js/main.js). Ponlo a false antes del lanzamiento (${lanzamiento ?? 'aún sin fecha'}).`);
    }
  }

  const generadasPorDia = dias.map((d) => d.pruebas.reduce((s, _, i) => s + (generadaDe(d, i) ?? 0), 0));
  for (const a of avisosMezcla(generadasPorDia)) aviso(`Images: ${a.replace(/^AVISO: /, '')}`);

  // Peso por día (D-149): sustituye al aviso de más del doble de la media global, que queda cubierto por la mediana de cada día.
  const desofPeso = (c, n, i) => generadaDe({ clave: c, n }, i);
  for (const a of avisosPesoPorDia({ dias, tamanos, desofuscar: desofPeso })) aviso(a);
  for (const a of avisosPesoMediana({ dias, tamanos })) aviso(a);

  const resumenPeso = analizarPesos({ dias, tamanos, desofuscar: (c, n, i) => generadaDe({ clave: c, n }, i) });
  const msgPeso = mensajePeso(resumenPeso);
  if (msgPeso) aviso(msgPeso.replace(/^AVISO: /, ''));

  // ---------- Con banco de imágenes (versión 3) ----------

  let banco = null;
  if (existsSync(p('herramientas', 'banco.json'))) {
    try {
      banco = JSON.parse(leer('herramientas/banco.json'));
    } catch (e) {
      error(`herramientas/banco.json no es JSON válido: ${e.message}`);
    }
  } else if (estricto) {
    error('herramientas/banco.json no encontrado (modo --estricto).');
  } else {
    aviso(
      'herramientas/banco.json no encontrado; se omiten las comprobaciones que dependen del banco (coherencia de tipos, temas y fuentes, duplicados y créditos completos).'
    );
  }

  if (banco) {
    if (banco.version === 2) {
      error('herramientas/banco.json es de la versión 2: conviértelo con npm run lanzamiento.');
    } else if (banco.version !== 3 || !Array.isArray(banco.imagenes)) {
      error('herramientas/banco.json no es de la versión 3.');
    } else {
      const porId = new Map(banco.imagenes.map((i) => [i.id, i]));
      const porDia = new Map();
      for (const i of banco.imagenes) porDia.set(i.dia, (porDia.get(i.dia) ?? 0) + 1);
      for (const d of dias) {
        if (porDia.get(d.n) !== 5) error(`Banco: el día ${d.n} tiene ${porDia.get(d.n) ?? 0} imágenes; debe tener 5.`);
        d.pruebas.forEach((id, i) => {
          const e = porId.get(id);
          if (!e) return error(`Banco: falta el id ${id} (día ${d.n}).`);
          if (e.dia !== d.n) error(`Banco: ${id} tiene un día distinto al del calendario.`);
          if (e.tema !== d.tema?.en) error(`Banco: ${id} tiene el tema "${e.tema}" y el calendario "${d.tema?.en}".`);
          const tipo = generadaDe(d, i) === 1 ? 'generada' : 'autentica';
          if (e.tipo !== tipo) error(`Banco: ${id} es "${e.tipo}" pero la clave del día ${d.n} dice "${tipo}".`);
          if (!FUENTES.some((f) => f.fuente === e.fuente && f.licencia === e.licencia && f.tipo === e.tipo)) {
            error(`Banco: ${id} tiene una fuente/licencia no válida para su tipo (${e.fuente} · ${e.licencia}).`);
          }
        });
      }
      for (const n of porDia.keys()) if (!dias.some((d) => d.n === n)) error(`Banco: el día ${n} no está en el calendario.`);
      for (let a = 0; a < banco.imagenes.length; a++) {
        for (let b = a + 1; b < banco.imagenes.length; b++) {
          if (distanciaHamming(banco.imagenes[a].dhash, banco.imagenes[b].dhash) <= 5) {
            error(`Banco: ${banco.imagenes[a].id} y ${banco.imagenes[b].id} son casi duplicadas (dHash).`);
          }
        }
      }
      const sinRecorte = banco.imagenes.filter((i) => i.recorte === undefined).length;
      for (const i of banco.imagenes) {
        if (i.recorte !== undefined && i.recorte !== 'atencion' && !Object.hasOwn(POSICIONES_RECORTE, i.recorte)) {
          error(`Banco: ${i.id} tiene un recorte no válido (${JSON.stringify(i.recorte)}).`);
        }
      }
      if (sinRecorte > 0) {
        aviso(
          `${sinRecorte} imágenes del banco no tienen recorte registrado (importadas antes de D-65). Reimporta con --reimportar si quieres aplicar el recorte por atención.`
        );
      }
      for (const f of enCasos) if (!porId.has(f.replace(/\.webp$/, ''))) aviso(`casos/${f} no está en el banco.`);
      for (const idioma of IDIOMAS) {
        const nombre = ARCHIVOS_CREDITOS[idioma];
        if (existsSync(p(nombre)) && leer(nombre) !== creditosParaBanco(banco, idioma, undefined, ajustesCreditos, lanzamientoMensaje !== null)) {
          error(`${nombre} no coincide con lo que generaría creditos.mjs con el banco actual (ejecuta npm run creditos).`);
        }
      }
    }
  }

  // Una imagen de un día ya llegado no vuelve en un día futuro [10.8.7]. Siempre, también sin banco.
  if (version5 && calendario && validarCalendario(calendario)) {
    const huellas = new Map();
    const dhashes = new Map((banco?.version === 3 && Array.isArray(banco.imagenes) ? banco.imagenes : []).map((i) => [i.id, i.dhash]));
    for (const d of dias) {
      for (const id of d.pruebas) {
        const ruta = p('casos', id + '.webp');
        if (!existsSync(ruta)) continue;
        huellas.set(id, { sha256: createHash('sha256').update(readFileSync(ruta)).digest('hex'), dhash: dhashes.get(id) ?? null });
      }
    }
    const diasFecha = dias.map((d) => ({ n: d.n, fecha: fechaDe(d.n), pruebas: d.pruebas }));
    for (const e of comprobarReutilizacion({ dias: diasFecha, huellas, hoyISO: hoy })) error(e);
  }

  // ---------- Mensaje interceptado [17.9] ----------

  const mensajes = validarMensajes({ raiz, estricto, git, lanzamiento, dias, diasFact, lanzamientoMensaje });
  for (const e of mensajes.errores) error(e);
  for (const a of mensajes.avisos) aviso(a);

  // ---------- Resultado ----------

  const informe = [];
  const ultimo = dias.length ? fechaDe(dias[dias.length - 1].n) : null;
  informe.push(
    `Días de Images: ${dias.length}${dias.length ? (ultimo ? ` (hasta ${ultimo})` : ' (sin fecha de lanzamiento)') : ''}.`
  );
  informe.push(`Días de Fact or Fake: ${diasFact.length}.`);
  informe.push(`Días de La caja fuerte: ${nsCaja.size}.`);
  if (mensajes.total > 0) informe.push(`Días de Mensaje interceptado: ${mensajes.total}.`);
  if (resumenPeso.global) {
    const kb = (b) => (b / 1024).toFixed(0);
    informe.push(
      `Peso medio: ${kb(resumenPeso.global.mediaAutentica)} KB las auténticas, ${kb(resumenPeso.global.mediaGenerada)} KB las generadas (diferencia ${(resumenPeso.global.diferencia * 100).toFixed(1)} %).`
    );
  }
  return { codigo: errores.length > 0 ? 1 : 0, errores, avisos, informe };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = await validar({ estricto: process.argv.includes('--estricto') });
  for (const l of r.informe) console.log(l);
  for (const a of r.avisos) console.log(`AVISO: ${a}`);
  for (const e of r.errores) console.error(`ERROR: ${e}`);
  if (r.errores.length > 0) {
    console.error(`\nValidación fallida: ${r.errores.length} error(es).`);
    process.exit(1);
  }
  console.log(`\nValidación correcta${r.avisos.length ? ` (${r.avisos.length} aviso(s))` : ''}.`);
}
