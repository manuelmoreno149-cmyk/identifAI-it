// Mensaje interceptado en `npm run validar` (spec 17.9). Ningún mensaje de aquí lleva textos, idiomas, países ni notas:
// solo números de mensaje, posiciones y rutas.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import {
  ID_FUENTE,
  desofuscarFichaMensaje,
  desofuscarTextoMensaje,
  desofuscarTraduccionMensaje,
  desofuscarPistaMensaje,
  pistaCorresponde,
  traduccionCorresponde,
  contarGrafemas,
  validarDiaMensajes,
  validarMapa,
  rutaFuenteMensaje
} from '../js/mensaje.js';
import { LANZAMIENTOS, diasEntre, fechaDelDia } from '../js/diario.js';
import { contieneSubcadenaProhibida } from './temas.mjs';
import { VENTANA, MENSAJES_HEREDADOS_HASTA } from './mensajes-seleccion.mjs';
import { resolverMarcasMensaje, comprobarPalabrasMensaje, palabraDeMensaje } from './paginas.mjs';
import { ARCHIVOS_CREDITOS } from './creditos.mjs';

// ---------- Reglas de la interfaz [18.11.4] ----------

// Las únicas URL externas admitidas en js/ (18.10.1): tres constantes de js/mensaje.js, comparadas literalmente por línea.
export const LINEAS_URL_PERMITIDAS = Object.freeze([
  "export const URL_TATOEBA_FRASE = 'https://tatoeba.org/en/sentences/show/';",
  "export const URL_CC_BY_2_FR = 'https://creativecommons.org/licenses/by/2.0/fr/';",
  "export const URL_CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/';"
]);

// Texto de un archivo de js/ sin esas tres líneas (solo en js/mensaje.js); lo demás con URL sigue siendo error.
export function sinUrlsPermitidas(rutaRelativa, texto) {
  if (rutaRelativa === 'js/estadisticas.js') {
    return texto.split(/\r?\n/).filter((l) => !/^export const URL_ESTADISTICAS = 'https:\/\/[a-z0-9.-]+';\s*$/.test(l)).join('\n');
  }
  if (rutaRelativa !== 'js/mensaje.js') return texto;
  return texto
    .split(/\r?\n/)
    .filter((l) => !LINEAS_URL_PERMITIDAS.includes(l.trimEnd()))
    .join('\n');
}

// Selectores de un CSS (sin comentarios ni reglas @): lo que va antes de cada "{".
export function selectoresCss(css) {
  return [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)].map((m) => m[1].trim()).filter((x) => x && !x.startsWith('@'));
}

export function comprobarCssMensaje(ruta, css) {
  const errores = [];
  for (const sel of selectoresCss(css)) {
    for (const m of sel.matchAll(/#[\w-]+|\.[\w-]+|\[[^\]]*\]/g)) {
      const w = palabraDeMensaje(m[0]);
      if (w) errores.push(`${ruta}: el selector "${m[0]}" contiene "${w}".`);
    }
  }
  return errores;
}

// Marcas solo-mensaje de herramientas/contenido/: emparejadas y sin anidar, con archivo y línea.
export function comprobarMarcasContenido(raiz) {
  const errores = [];
  for (const idioma of ['en', 'es']) {
    const dir = join(raiz, 'herramientas', 'contenido', idioma);
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.html')).sort()) {
      try {
        resolverMarcasMensaje(readFileSync(join(dir, f), 'utf8'), false);
      } catch (e) {
        errores.push(`herramientas/contenido/${idioma}/${f}: ${e.message}`);
      }
    }
  }
  return errores;
}

// Reglas 1 a 5 de 18.11.4 que no dependen de los datos del reto. `lanzado`: hay LANZAMIENTOS.mensaje.
export function reglasInterfazMensaje({ raiz, lanzado }) {
  const p = (...r) => join(raiz, ...r);
  const errores = [];
  const error = (m) => errores.push(m);
  const listar = (dir) => (existsSync(p(dir)) ? readdirSync(p(dir)).filter((x) => !x.startsWith('.')) : []);
  const recorrer = (dir) =>
    existsSync(p(dir)) ? readdirSync(p(dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? recorrer(`${dir}/${e.name}`) : [`${dir}/${e.name}`])) : [];
  const paginas = [...['index.html', '404.html', 'sitemap.xml'].filter((f) => existsSync(p(f))), ...recorrer('en'), ...recorrer('es')].filter((f) => /\.(html|xml)$/.test(f));

  // 1. Nada sin fecha / con fecha.
  if (!lanzado) {
    const sobran = [...listar('data/mensajes').filter((f) => f.endsWith('.json')).map((f) => `data/mensajes/${f}`), ...listar('fonts/mensajes').filter((f) => f.endsWith('.woff2')).map((f) => `fonts/mensajes/${f}`), ...(existsSync(p('fonts', 'OFL-noto.txt')) ? ['fonts/OFL-noto.txt'] : [])];
    if (sobran.length > 0) error('Mensaje interceptado no tiene fecha de lanzamiento: data/mensajes/ y fonts/mensajes/ no se publican todavía.');
    for (const f of paginas) {
      const t = readFileSync(p(f), 'utf8');
      if (/Tatoeba|id="creditos-mensajes"|solo-mensaje|sin-mensaje/.test(t)) error(`${f}: habla de Mensaje interceptado (Tatoeba, creditos-mensajes o solo-mensaje) y no tiene fecha de lanzamiento.`);
    }
    if (existsSync(p('sitemap.xml')) && /<loc>[^<]*(?:mensaje|message|intercept)[^<]*<\/loc>/i.test(readFileSync(p('sitemap.xml'), 'utf8'))) {
      error('sitemap.xml: tiene una dirección de Mensaje interceptado y no tiene fecha de lanzamiento.');
    }
  } else {
    if (!existsSync(p('fonts', 'OFL-noto.txt'))) error('Falta fonts/OFL-noto.txt (Mensaje interceptado ya tiene fecha de lanzamiento).');
    for (const idioma of ['en', 'es']) {
      const nombre = ARCHIVOS_CREDITOS[idioma];
      if (existsSync(p(nombre)) && !readFileSync(p(nombre), 'utf8').includes('id="creditos-mensajes"')) {
        error(`${nombre}: falta la sección de créditos de Mensaje interceptado (ejecuta npm run creditos).`);
      }
    }
  }

  // 2. Prueba local.
  if (existsSync(p('js', 'mensaje.js'))) {
    const carpeta = /PRUEBA_MENSAJE\s*=\s*Object\.freeze\(\{[^}]*carpeta:\s*'([^']*)'/.exec(readFileSync(p('js', 'mensaje.js'), 'utf8'));
    if (carpeta === null || !carpeta[1].startsWith('capturas/')) error('js/mensaje.js: PRUEBA_MENSAJE.carpeta debe empezar por capturas/.');
  }
  for (const f of recorrer('js').filter((x) => /\.m?js$/.test(x) && x !== 'js/mensaje.js')) {
    if (/(['"`])probar\1/.test(readFileSync(p(f), 'utf8'))) error(`${f}: lee el parámetro "probar" por su cuenta; solo js/mensaje.js (pruebaMensaje) puede.`);
  }
  if (existsSync(p('js', 'main.js'))) {
    const main = readFileSync(p('js', 'main.js'), 'utf8');
    if (/from\s+['"]\.\/mensaje\.js['"]/.test(main) && !/\bpruebaMensaje\b/.test(main)) error('js/main.js usa js/mensaje.js pero no pruebaMensaje (la prueba local de 18.1.2).');
  }

  // 4. Nombres neutros.
  for (const f of ['herramientas/plantillas/juego.html', 'en/index.html', 'es/index.html']) {
    if (existsSync(p(f))) for (const e of comprobarPalabrasMensaje(f, readFileSync(p(f), 'utf8'), { sinVerdad: f.startsWith('herramientas/') })) error(e);
  }
  for (const f of recorrer('css').filter((x) => x.endsWith('.css'))) for (const e of comprobarCssMensaje(f, readFileSync(p(f), 'utf8'))) error(e);

  // 5. Contenido condicionado.
  for (const e of comprobarMarcasContenido(raiz)) error(e);
  return errores;
}

const MAPA_AVISO_BYTES = 600 * 1024;
const GRAFEMAS_BUSCADOS = 40;
const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapado = (t) => t.replace(/[&<>"']/g, (c) => ENTIDADES[c]);

const principio = (texto) => {
  let r = '';
  let k = 0;
  for (const { segment } of new Intl.Segmenter('und', { granularity: 'grapheme' }).segment(texto)) {
    if (k++ === GRAFEMAS_BUSCADOS) break;
    r += segment;
  }
  return r;
};

export function validarMensajes({ raiz, estricto = false, git = true, lanzamiento = null, dias = [], diasFact = [], lanzamientoMensaje = LANZAMIENTOS.mensaje ?? null }) {
  const p = (...r) => join(raiz, ...r);
  const errores = [];
  const avisos = [];
  const error = (m) => errores.push(m);
  const aviso = (m) => avisos.push(m);
  const listar = (dir) => (existsSync(p(dir)) ? readdirSync(p(dir)).sort() : []);
  const json = (rel) => {
    try {
      return JSON.parse(readFileSync(p(rel), 'utf8'));
    } catch {
      error(`${rel}: no es JSON válido.`);
      return null;
    }
  };

  // ---------- Interfaz [18.11.4] ----------

  for (const e of reglasInterfazMensaje({ raiz, lanzado: lanzamientoMensaje !== null })) error(e);

  // ---------- Archivos ----------

  const numeros = [];
  for (const f of listar('data/mensajes').filter((x) => !x.startsWith('.'))) {
    const m = /^([1-9]\d{0,4})\.json$/.exec(f);
    if (m) numeros.push(Number(m[1]));
    else error(`data/mensajes/${f}: solo puede haber archivos n.json.`);
  }
  numeros.sort((a, b) => a - b);

  let mapa = null;
  if (existsSync(p('data', 'mapa.json'))) {
    const obj = json('data/mapa.json');
    if (obj !== null && validarMapa(obj)) mapa = obj;
    else if (obj !== null) error('data/mapa.json no cumple la estructura del mapa (17.2.4).');
    const bytes = statSync(p('data', 'mapa.json')).size;
    if (bytes > MAPA_AVISO_BYTES) aviso(`data/mapa.json pesa ${Math.round(bytes / 1024)} KB (más de 600).`);
  } else if (numeros.length > 0) {
    error('Falta data/mapa.json: hay mensajes publicados.');
  }

  numeros.forEach((n, k) => {
    if (n !== k + 1 && (k === 0 || numeros[k - 1] !== n - 1)) error(`data/mensajes/: falta el n.º ${k === 0 ? 1 : numeros[k - 1] + 1} (los números van seguidos desde 1).`);
  });

  // ---------- Contenido ----------

  const mensajes = []; // {n, i, texto, ficha, fuente}
  for (const n of numeros) {
    const obj = json(`data/mensajes/${n}.json`);
    if (obj === null) continue;
    if (!validarDiaMensajes(obj, n)) {
      error(`data/mensajes/${n}.json: no cumple la estructura (versión 2 o 3).`);
      continue;
    }
    // Versión 2 solo en los días heredados (n.º 1 a 3); desde el 4, versión 3 con pistas y sin inventados (21.2.4).
    const heredado = n <= MENSAJES_HEREDADOS_HASTA;
    if (obj.version === 2 && !heredado) error(`Mensaje n.º ${n}: versión 2 desde el n.º ${MENSAJES_HEREDADOS_HASTA + 1} (debe ser la versión 3, con pistas).`);
    let inventados = 0;
    for (let i = 0; i < 5; i++) {
      const t = desofuscarTextoMensaje(obj.textos[i], obj.clave, n, i);
      const ficha = desofuscarFichaMensaje(obj.fichas[i], obj.clave, n, i);
      if (t === null) error(`Mensaje n.º ${n}.${i + 1}: el texto no se puede descifrar.`);
      if (ficha === null) error(`Mensaje n.º ${n}.${i + 1}: la ficha no se puede descifrar.`);
      const traduccion = desofuscarTraduccionMensaje(obj.traducciones[i], obj.clave, n, i);
      if (traduccion === null) error(`Mensaje n.º ${n}.${i + 1}: la traducción no se puede descifrar.`);
      else if (ficha !== null && !traduccionCorresponde(traduccion, ficha)) error(`Mensaje n.º ${n}.${i + 1}: la traducción no corresponde a su ficha.`);
      // Un real de menos de 100 grafemas solo vale con traducción completa (18d.3.4): legible en en y en es.
      if (t !== null && ficha?.t === 0 && traduccion !== null && contarGrafemas(t.texto) < 100) {
        const legible = (x, iso) => ficha.i === iso || traduccion[x] !== null;
        if (!legible('en', 'eng') || !legible('es', 'spa')) error(`Mensaje n.º ${n}, posición ${i + 1}: texto de menos de 100 grafemas sin traducción completa.`);
      }
      if (ficha?.t === 1) {
        inventados++;
        if (obj.version === 3 || !heredado) error(`Mensaje n.º ${n}.${i + 1}: un día de la versión 3 (o desde el n.º ${MENSAJES_HEREDADOS_HASTA + 1}) no puede tener inventados.`);
      }
      if (obj.version === 3) {
        const pista = desofuscarPistaMensaje(obj.pistas[i], obj.clave, n, i);
        if (pista === null) error(`Mensaje n.º ${n}.${i + 1}: la pista no se puede descifrar.`);
        else if (ficha !== null && !pistaCorresponde(pista, ficha)) error(`Mensaje n.º ${n}.${i + 1}: la pista no contiene el origen de su idioma.`);
      }
      if (ficha !== null && mapa !== null && ficha.p.some((c) => !Object.hasOwn(mapa.paises, c))) {
        error(`Mensaje n.º ${n}.${i + 1}: la zona tiene un país que no está en data/mapa.json.`);
      }
      if (t !== null) mensajes.push({ n, i, texto: t.texto, fuente: t.fuente, ficha, traduccion });
    }
    if (inventados > 2) error(`Mensaje n.º ${n}: tiene ${inventados} inventados (máximo 2; los días heredados).`);
  }

  // ---------- Fuentes ----------

  const fuentes = listar('fonts/mensajes').filter((x) => !x.startsWith('.'));
  for (const f of fuentes) {
    if (!ID_FUENTE.test(f.replace(/\.woff2$/, '')) || !f.endsWith('.woff2')) error(`fonts/mensajes/${f}: el nombre no es un id de 10 caracteres [a-z0-9] con extensión .woff2.`);
    const sub = contieneSubcadenaProhibida(f.replace(/\.woff2$/, ''));
    if (sub) error(`fonts/mensajes/${f}: el nombre contiene "${sub}".`);
  }
  const usadas = new Set();
  for (const { n, i, fuente } of mensajes) {
    if (usadas.has(fuente)) error(`Mensaje n.º ${n}.${i + 1}: repite la fuente de otro mensaje.`);
    usadas.add(fuente);
    if (!existsSync(p(rutaFuenteMensaje(fuente)))) error(`Mensaje n.º ${n}.${i + 1}: falta su fuente en fonts/mensajes/.`);
  }
  if ((fuentes.length > 0 || usadas.size > 0) && !existsSync(p('fonts', 'OFL-noto.txt'))) error('Falta fonts/OFL-noto.txt (licencia de las fuentes de fonts/mensajes/).');

  // ---------- No fugas ----------

  if (git) {
    try {
      const rastreados = execFileSync('git', ['ls-files', 'privado', 'capturas'], { cwd: raiz, stdio: 'pipe' }).toString().trim();
      if (rastreados) error('Hay archivos de privado/ o capturas/ rastreados por git.');
    } catch {
      // validar.mjs ya avisa de que no se puede consultar git.
    }
  }

  const agujas = mensajes.flatMap(({ n, i, texto, ficha, traduccion }) => {
    const de = `el texto del mensaje n.º ${n}.${i + 1}`;
    const nota = `la nota del mensaje n.º ${n}.${i + 1}`;
    return [
      { que: de, s: principio(texto) },
      ...['en', 'es'].flatMap((x) => {
        const unida = traduccion?.[x]?.map((e) => e[0]).join(' ') ?? '';
        return contarGrafemas(unida) >= GRAFEMAS_BUSCADOS ? [{ que: `la traducción (${x}) del mensaje n.º ${n}.${i + 1}`, s: principio(unida) }] : [];
      }),
      ...(ficha?.x ? [{ que: nota, s: ficha.x.en }, { que: nota, s: ficha.x.es }] : [])
    ];
  });
  if (agujas.length > 0) {
    const recorrer = (dir) =>
      existsSync(p(dir))
        ? readdirSync(p(dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? recorrer(`${dir}/${e.name}`) : [`${dir}/${e.name}`]))
        : [];
    const publicados = [
      ...readdirSync(raiz, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name),
      ...['en', 'es', 'js', 'data', 'herramientas'].flatMap(recorrer)
    ].filter((f) => /\.(html|xml|m?js|json)$/.test(f) && !f.startsWith('data/mensajes/') && !/^herramientas\/(banco|lote)/.test(f));
    for (const f of publicados) {
      const t = readFileSync(p(f), 'utf8');
      const vistas = new Set();
      for (const { que, s } of agujas) {
        if (!vistas.has(que) && (t.includes(s) || t.includes(escapado(s)))) {
          error(`${f}: contiene en claro ${que}.`);
          vistas.add(que);
        }
      }
    }
  }

  // ---------- Idiomas repetidos ----------

  const ultimo = new Map();
  for (const { n, ficha } of mensajes) {
    if (ficha?.t !== 0) continue;
    if (ultimo.has(ficha.i) && n - ultimo.get(ficha.i) < VENTANA) {
      error(`Mensaje n.º ${n}: repite un idioma del n.º ${ultimo.get(ficha.i)} (menos de ${VENTANA} números).`);
    }
    ultimo.set(ficha.i, n);
  }

  // ---------- Lanzamiento ----------

  if (lanzamientoMensaje !== null && lanzamiento !== null) {
    const hay = new Set(numeros);
    const fechas = new Set([...dias, ...diasFact].map((d) => fechaDelDia(lanzamiento, d.n)));
    for (const fecha of [...fechas].sort()) {
      const n = diasEntre(lanzamientoMensaje, fecha) + 1;
      if (n >= 1 && !hay.has(n)) error(`Mensaje n.º ${n} sin datos: ejecuta npm run mensajes.`);
    }
  }

  // ---------- Con el banco privado ----------

  let banco = null;
  if (numeros.length > 0 && existsSync(p('privado', 'mensajes', 'banco.json'))) banco = json('privado/mensajes/banco.json');
  else if (estricto && numeros.length > 0) error('Falta privado/mensajes/banco.json (modo --estricto).');

  if (banco) {
    const sinF = [];
    const sinD = [];
    for (const n of numeros) {
      const niveles = mensajes.filter((m) => m.n === n && m.ficha?.t === 0).map((m) => banco.idiomas?.[m.ficha.i]?.dificultad);
      if (niveles.length === 0 || niveles.includes(undefined)) continue;
      if (!niveles.includes('facil')) sinF.push(n);
      if (!niveles.includes('dificil')) sinD.push(n);
    }
    const lista = (l) => `${l.slice(0, 8).join(', ')}${l.length > 8 ? ', …' : ''}`;
    if (sinF.length > 0) aviso(`${sinF.length} mensaje(s) sin ningún idioma fácil (n.º ${lista(sinF)}).`);
    if (sinD.length > 0) aviso(`${sinD.length} mensaje(s) sin ningún idioma difícil (n.º ${lista(sinD)}).`);
  }

  if (estricto && banco) {
    // Los usos `retirado` (días rehechos, 21.2.3) ya no cuentan: solo vetan fragmentos y frases.
    const usos = new Map((banco.usos ?? []).filter((u) => !u.retirado).map((u) => [`${u.n}.${u.i}`, u]));
    const porGrupo = new Map();
    const frasesRetiradas = new Set((banco.usos ?? []).filter((u) => u.retirado).flatMap((u) => u.frases ?? []));
    const fuentesRetiradas = new Set((banco.usos ?? []).filter((u) => u.retirado).map((u) => u.fuente));
    for (const { n, i, fuente, ficha } of mensajes) {
      if (ficha === null) continue;
      if (ficha.s?.some((s) => frasesRetiradas.has(s[0]))) error(`Mensaje n.º ${n}.${i + 1}: usa una frase de un día retirado (vetada para siempre).`);
      if (fuentesRetiradas.has(fuente)) error(`Mensaje n.º ${n}.${i + 1}: reutiliza la fuente de un día retirado.`);
      const u = usos.get(`${n}.${i}`);
      const mismos =
        u !== undefined && u.t === ficha.t && u.fuente === fuente && (ficha.t === 0 ? u.idioma === ficha.i : JSON.stringify(u.mezcla) === JSON.stringify(ficha.m));
      if (!mismos) error(`Mensaje n.º ${n}.${i + 1}: no coincide con los usos de banco.json.`);
      if (ficha.t !== 0) continue;
      const grupo = banco.idiomas?.[ficha.i]?.grupo ?? u?.grupo ?? ficha.i;
      if (porGrupo.has(grupo) && porGrupo.get(grupo) !== n && n - porGrupo.get(grupo) < VENTANA) {
        error(`Mensaje n.º ${n}: repite un grupo de idiomas del n.º ${porGrupo.get(grupo)} (menos de ${VENTANA} números).`);
      }
      porGrupo.set(grupo, n);
    }
    const publicados = new Set(numeros);
    const sobran = new Set((banco.usos ?? []).filter((u) => !u.retirado && !publicados.has(u.n)).map((u) => u.n));
    for (const n of sobran) error(`banco.json tiene usos del n.º ${n}, que no está publicado.`);
    for (const f of fuentes) if (!usadas.has(f.replace(/\.woff2$/, ''))) error(`fonts/mensajes/${f}: fuente huérfana (ningún mensaje la usa).`);
  }

  return { errores, avisos, total: numeros.length };
}
