// Generador de las páginas de créditos en/credits/ y es/creditos/ (spec 4.5, 2.7, 4.23 y 10.10).
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import {
  AJUSTES_NULOS,
  ARCHIVOS_CREDITOS_PAGINA,
  escaparHtml as escaparHtmlPagina,
  generarPagina,
  leerAjustes,
  leerPlantillas,
  prefijo
} from './paginas.mjs';
import { TEXTOS } from '../js/textos.js';
import { IDIOMAS, LANZAMIENTOS } from '../js/diario.js';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export const TIPOGRAFIAS = [
  { familia: 'Oswald', licencia: 'SIL Open Font License 1.1', archivo: 'fonts/OFL-oswald.txt' },
  { familia: 'Special Elite', licencia: 'Apache License 2.0', archivo: 'fonts/LICENSE-special-elite.txt' },
  { familia: 'Share Tech Mono', licencia: 'SIL Open Font License 1.1', archivo: 'fonts/OFL-share-tech-mono.txt' }
];

// Mensaje interceptado (spec 17.10 y 18.10.2): solo se publica con lanzamiento (LANZAMIENTOS.mensaje); sin él, la página no cambia.
export const TIPOGRAFIA_MENSAJES = Object.freeze({ familia: 'Noto', licencia: 'SIL Open Font License 1.1', archivo: 'fonts/OFL-noto.txt' });

// Créditos de las frases que han salido publicadas: id, autor y licencia de cada una, sacados de las fichas (v2).
// Para el archivo de la fase 3 [DP-183]; la página de créditos no lista frases.
export function frasesDeFichas(fichas) {
  const vistas = new Map();
  for (const f of fichas) {
    for (const [id, autor, cc0] of f?.s ?? []) {
      vistas.set(id, {
        id,
        autor,
        licencia: cc0 ? 'CC0 1.0' : 'CC BY 2.0 FR',
        url: `https://tatoeba.org/en/sentences/show/${id}`,
        licenciaUrl: cc0 ? 'https://creativecommons.org/publicdomain/zero/1.0/' : 'https://creativecommons.org/licenses/by/2.0/fr/'
      });
    }
  }
  return [...vistas.values()].sort((a, b) => a.id - b.id);
}

// La UDHR está desactivada (FUENTE_UDHR en mensajes-banco) hasta tener permiso escrito de la ONU.
export const CREDITO_UDHR = Object.freeze({
  nombre: 'UDHR in Unicode / OHCHR',
  licencia: 'OHCHR: reproduction with a link to the source',
  url: 'https://www.ohchr.org/en/human-rights/universal-declaration/universal-declaration-human-rights/about-universal-declaration-human-rights-translation-project',
  atribucion: 'Universal Declaration of Human Rights translations: Office of the United Nations High Commissioner for Human Rights (OHCHR), in the XML edition of the UDHR in Unicode project.'
});

export const FUENTES_MENSAJES = Object.freeze(
  [
    {
      nombre: 'Tatoeba',
      licencia: 'CC BY 2.0 FR; some sentences CC0 1.0',
      url: 'https://tatoeba.org',
      atribucion: 'Sentences from Tatoeba (https://tatoeba.org) by their authors, CC BY 2.0 FR (https://creativecommons.org/licenses/by/2.0/fr/) unless marked CC0 1.0. Translations into English and Spanish, when Tatoeba has one, are also Tatoeba sentences with their own authors and licenses; some are indirect, through a third language. Changes: some messages join two to five sentences by the same author; spacing and Unicode form normalised. Invented texts are generated from a statistical model of Tatoeba sentences.'
    },
    {
      nombre: 'Unicode CLDR',
      licencia: 'Unicode License v3',
      url: 'https://www.unicode.org/license.txt',
      atribucion: 'Unicode CLDR data: Copyright © Unicode, Inc. Distributed under the Unicode License v3.'
    },
    {
      nombre: 'Glottolog 5.4',
      licencia: 'CC BY 4.0',
      url: 'https://glottolog.org',
      atribucion: 'Hammarström, Harald & Forkel, Robert & Haspelmath, Martin & Bank, Sebastian. 2026. Glottolog 5.4. Leipzig: Max Planck Institute for Evolutionary Anthropology. (Available online at https://glottolog.org). CC BY 4.0. Coordinates used to draw 250 km zones.'
    },
    {
      nombre: 'Natural Earth',
      licencia: 'Public domain',
      url: 'https://www.naturalearthdata.com/about/terms-of-use/',
      atribucion: 'Made with Natural Earth.'
    },
    {
      nombre: 'Noto',
      licencia: 'SIL Open Font License 1.1',
      url: 'https://openfontlicense.org',
      atribucion: 'Noto fonts: Copyright 2022 The Noto Project Authors; Noto CJK: © 2014-2021 Adobe. SIL Open Font License 1.1.'
    },
    {
      nombre: 'Wikidata',
      licencia: 'CC0 1.0',
      url: 'https://www.wikidata.org',
      atribucion: 'Demonyms (property P1549) from Wikidata (https://www.wikidata.org), CC0 1.0, used only to filter out texts that name a language or a country.'
    }
  ].map((f) => Object.freeze(f))
);

// Página de créditos de cada idioma [10.10]: creditos.html y creditos.es.html ya solo redirigen (los escribe paginas.mjs).
export const ARCHIVOS_CREDITOS = ARCHIVOS_CREDITOS_PAGINA;

export const escaparHtml = escaparHtmlPagina;

export function parejasCreditos(banco) {
  const vistas = new Map();
  for (const img of banco?.imagenes ?? []) {
    const fuente = String(img.fuente).trim();
    const licencia = String(img.licencia).trim();
    vistas.set(`${fuente}\u0000${licencia}`, { fuente, licencia });
  }
  return [...vistas.values()].sort(
    (a, b) => a.fuente.localeCompare(b.fuente, 'en-US') || a.licencia.localeCompare(b.licencia, 'en-US')
  );
}

// Sección de Mensaje interceptado [18.10.2]: solo con lanzamiento (LANZAMIENTOS.mensaje definido; los tests lo inyectan con `mensaje`).
export const hayLanzamientoMensaje = (lanzamientos = LANZAMIENTOS) => lanzamientos?.mensaje !== undefined;

export function seccionMensajes(c) {
  const e = escaparHtml;
  const fuentes = FUENTES_MENSAJES.map(
    (f) =>
      `      <li><a href="${e(f.url)}" rel="noopener">${e(f.nombre)}</a> · ${e(f.licencia)} · ${e(f.atribucion)}</li>`
  ).join('\n');
  return `
  <section id="creditos-mensajes" aria-labelledby="creditos-mensajes-titulo">
    <h2 id="creditos-mensajes-titulo">${e(c.mensajes)}</h2>
    <p>${e(c.mensajes_intro)}</p>
    <p>${e(c.mensajes_cambios)}</p>
    <h3>${e(c.mensajes_fuentes)}</h3>
    <ul>
${fuentes}
    </ul>
  </section>`;
}

export function generarCreditosHtml({ parejas, idioma = 'en', textos = TEXTOS[idioma], tipografias = TIPOGRAFIAS, plantillas = leerPlantillas(), editor = null, ajustes, mensaje = hayLanzamientoMensaje() }) {
  if (!IDIOMAS.includes(idioma)) throw new TypeError(`Idioma no válido: ${String(idioma)}`);
  const c = textos.creditos;
  const e = escaparHtml;
  const tipos = (mensaje ? [...tipografias, TIPOGRAFIA_MENSAJES] : tipografias)
    .map((t) => `      <li>${e(t.familia)} · ${e(t.licencia)} (<a href="${prefijo(2)}${e(t.archivo)}">${e(c.ver_licencia)}</a>)</li>`)
    .join('\n');
  const imagenes =
    parejas.length > 0
      ? `    <p>${e(c.imagenes_intro)}</p>
    <ul id="creditos-lista">
${parejas.map((p) => `      <li>${e(p.fuente)} · ${e(p.licencia)}</li>`).join('\n')}
    </ul>`
      : `    <p>${e(c.sin_imagenes)}</p>`;
  const cuerpo = `<h1>${e(c.titulo)}</h1>
<p>${e(c.intro)}</p>
<section aria-labelledby="creditos-tipografias">
    <h2 id="creditos-tipografias">${e(c.tipografias)}</h2>
    <ul>
${tipos}
    </ul>
  </section>
  <section aria-labelledby="creditos-imagenes">
    <h2 id="creditos-imagenes">${e(c.imagenes)}</h2>
${imagenes}
  </section>
  <section id="creditos-afirmaciones">
    <h2>${e(c.afirmaciones)}</h2>
    <p>${e(c.afirmaciones_texto)}</p>
  </section>${mensaje ? seccionMensajes(c) : ''}`;
  return generarPagina({
    idioma,
    clave: 'creditos',
    titulo: c.titulo,
    descripcion: `${c.intro} ${c.imagenes_intro}`,
    cuerpo,
    plantillas,
    dataPagina: 'creditos',
    ajustes: ajustes ?? { ...AJUSTES_NULOS, editor }
  });
}

// `ajustes` ({editor, anunciosActivos, publicable}, de ajustesDe) o, más simple, solo `editor`.
export function creditosParaBanco(banco, idioma = 'en', plantillas = leerPlantillas(), ajustes = AJUSTES_NULOS, mensaje = hayLanzamientoMensaje()) {
  return generarCreditosHtml({ idioma, parejas: parejasCreditos(banco), plantillas, ajustes, mensaje });
}

// Editor de AdSense, ANUNCIOS_ACTIVOS y aviso legal de la raíz (spec 13): la cabecera y el pie de los créditos dependen de ellos.
export function ajustesDeRaiz(raiz = RAIZ) {
  const { editor, anunciosActivos, publicable, estadisticas } = leerAjustes(raiz);
  return { editor, anunciosActivos, publicable, estadisticas };
}

// Escribe las dos páginas (creditos.html y creditos.es.html). `raiz` permite probarlo en una carpeta temporal.
export function escribirCreditos({ banco, raiz = RAIZ, ajustes = ajustesDeRaiz(raiz), mensaje = hayLanzamientoMensaje() }) {
  const plantillas = leerPlantillas();
  for (const idioma of IDIOMAS) {
    const destino = resolve(raiz, ...ARCHIVOS_CREDITOS[idioma].split('/'));
    mkdirSync(dirname(destino), { recursive: true });
    writeFileSync(destino, creditosParaBanco(banco, idioma, plantillas, ajustes, mensaje), { encoding: 'utf8' });
  }
}

// ---------- CLI ----------

function hayImagenes() {
  const dir = resolve(RAIZ, 'casos');
  return existsSync(dir) && readdirSync(dir).some((f) => f.toLowerCase().endsWith('.webp'));
}

function principal() {
  const errAdsense = leerAjustes(RAIZ).errores;
  if (errAdsense.length > 0) {
    errAdsense.forEach((e) => console.error(e));
    process.exit(1);
  }
  const rutaBanco = resolve(RAIZ, 'herramientas', 'banco.json');
  if (!existsSync(rutaBanco)) {
    if (hayImagenes()) {
      console.error(
        'No se encuentra herramientas/banco.json; no se regeneran en/credits/ ni es/creditos/ para no borrar los créditos publicados.'
      );
      process.exit(1);
    }
    escribirCreditos({ banco: { version: 2, imagenes: [] } });
    console.log('en/credits/ y es/creditos/ generados sin imágenes.');
    return;
  }
  const banco = JSON.parse(readFileSync(rutaBanco, 'utf8'));
  escribirCreditos({ banco });
  console.log(`en/credits/ y es/creditos/ generados con ${parejasCreditos(banco).length} fuente(s).`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) principal();
