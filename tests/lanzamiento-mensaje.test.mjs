// Simulación del lanzamiento de Mensaje interceptado (docs/LANZAMIENTO-MENSAJE.md): la fecha ficticia solo existe en memoria
// (generarSitio admite `lanzamientos`); no se escribe ni se toca nada del repositorio.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { leerEntradas, generarSitio } from '../herramientas/paginas.mjs';
import { creditosParaBanco } from '../herramientas/creditos.mjs';
import { LANZAMIENTOS } from '../js/diario.js';
import { TEXTOS } from '../js/textos.js';

const REPO = path.resolve(import.meta.dirname, '..');
const ENTRADAS = leerEntradas(REPO);
const AHORA = Date.parse('2026-12-20T12:00:00Z');

const generar = (lanzamientos) => generarSitio({ entradas: ENTRADAS, ahoraMs: AHORA, limiteN: 3, lanzamientos });
// «con» es el lanzamiento real del repositorio; «sin» lo simula en memoria sin la entrada mensaje (detector y pruebas de no publicar nada sin fecha).
const { mensaje: _m, ...SIN_MENSAJE } = LANZAMIENTOS;
const sin = generar(SIN_MENSAJE);
const con = generar({ ...LANZAMIENTOS });

// Texto visible aproximado: sin scripts ni estilos; el sello inerte de la tarjeta (lo muestra el CSS solo hasta el día 1) no cuenta.
const visible = (h) =>
  h
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<script(?![^>]*ld\+json)[\s\S]*?<\/script>/g, ' ')
    .replace(/<span class="reto-sello-proximo"[\s\S]*?<\/span>/g, ' ');

const CUENTAS_VIEJAS = [
  /\bthree\s+(daily\s+)?(challenges|cases|games)\b/i,
  /\bthe three (challenges|cases|games)\b/i,
  /\ball three (challenges|cases|games)\b/i,
  /\bon the same day\b[^.]*\ball three\b/i,
  /\b3\s+daily\b/i,
  /\btres\s+(retos|casos|juegos)\b/i,
  /\blos tres (retos|casos|juegos)\b/i,
  /\ba los tres el mismo día\b/i
];
const ANUNCIOS_PROXIMOS = [/coming soon/i, /próximamente/i, /llegará pronto/i, /será pronto/i];

test('lanzamiento real: el sitio gana Mensaje interceptado sin cambiar la lista de páginas', () => {
  assert.ok(LANZAMIENTOS.mensaje, 'el repositorio ya tiene fecha de Mensaje interceptado');
  assert.deepEqual([...con.keys()], [...sin.keys()]);
});

test('lanzamiento real: no queda «tres/three challenges» ni anuncio de «próximamente» en ninguna página', () => {
  const fallos = [];
  for (const [r, texto] of con) {
    if (!/\.html$/.test(r)) continue;
    // El archivo de casos habla de los dos retos de cada día cerrado (Images y Fact or Fake): no cuenta.
    if (/archive\/case-|archivo\/caso-/.test(r)) continue;
    const v = visible(texto);
    for (const re of [...CUENTAS_VIEJAS, ...ANUNCIOS_PROXIMOS]) {
      const m = re.exec(v);
      if (m) fallos.push(`${r}: «${m[0]}»`);
    }
  }
  assert.deepEqual(fallos, []);
});

test('lanzamiento real: la tarjeta de la portada sale activa y las descripciones dicen cuatro', () => {
  for (const idioma of ['en', 'es']) {
    const r = `${idioma}/index.html`;
    assert.match(sin.get(r), /data-reto-boton="mensaje" aria-disabled="true" data-proxima="si"/);
    assert.ok(!/data-reto-boton="mensaje" aria-disabled/.test(con.get(r)), `${r}: la tarjeta sigue desactivada`);
    assert.ok(con.get(r).includes(TEXTOS[idioma].seo.descripcion_juego_mensaje), `${r}: descripción`);
    assert.ok(!con.get(r).includes(TEXTOS[idioma].seo.descripcion_juego), `${r}: descripción vieja`);
  }
  assert.ok(con.get('index.html').includes(TEXTOS.en.raiz.lema_mensaje));
  assert.ok(con.get('index.html').includes(TEXTOS.es.raiz.lema_mensaje));
  assert.ok(!sin.get('index.html').includes('lema_mensaje') && sin.get('index.html').includes(TEXTOS.en.raiz.lema));
});

test('lanzamiento real: sobre, preguntas y cómo jugar hablan del cuarto reto; créditos con las seis fuentes', () => {
  for (const [idioma, claves] of [['en', ['sobre', 'preguntas', 'como_jugar']], ['es', ['sobre', 'preguntas', 'como_jugar']]]) {
    for (const clave of claves) {
      const r = Object.keys(Object.fromEntries(con)).find((k) => k.startsWith(`${idioma}/`) && k.includes(clave === 'sobre' ? (idioma === 'en' ? 'about' : 'sobre-el-juego') : clave === 'preguntas' ? (idioma === 'en' ? 'faq' : 'preguntas-frecuentes') : idioma === 'en' ? 'how-to-play' : 'como-jugar'));
      assert.ok(r, `${idioma}/${clave}`);
      assert.match(con.get(r), /ntercepted message|ensaje interceptado/, r);
    }
  }
  for (const r of ['en/about/index.html', 'es/sobre-el-juego/index.html']) {
    assert.match(con.get(r), /four challenges|cuatro retos/i, r);
    assert.ok(!/three challenges|tres retos/i.test(con.get(r)), r);
  }
  const banco = { version: 3, imagenes: [{ fuente: 'Fuente A', licencia: 'CC0' }] };
  for (const idioma of ['en', 'es']) {
    // creditos.mjs recibe el lanzamiento como parámetro (hayLanzamientoMensaje lo lee del repositorio): aquí, el ficticio.
    const html = creditosParaBanco(banco, idioma, undefined, undefined, true);
    const vieja = creditosParaBanco(banco, idioma, undefined, undefined, false);
    for (const nombre of ['Tatoeba', 'CLDR', 'Glottolog', 'Natural Earth', 'Wikidata', 'Noto']) {
      assert.ok(html.includes(nombre), `créditos ${idioma}: ${nombre}`);
      assert.ok(!vieja.includes(nombre), `créditos ${idioma} sin lanzamiento: ${nombre}`);
    }
  }
  // Preguntas: las de Mensaje interceptado salen solo con lanzamiento (no hay JSON-LD FAQPage: la página usa Article).
  for (const r of ['en/faq/index.html', 'es/preguntas-frecuentes/index.html']) {
    assert.ok(/Tatoeba/.test(con.get(r)), `${r}: preguntas de Mensaje interceptado`);
    assert.ok(!/Tatoeba/.test(sin.get(r)), `${r}: sin lanzamiento`);
  }
});

test('el detector funciona: sin lanzamiento sí encuentra «tres/three challenges» y el aviso de próximamente', () => {
  const sobre = visible(sin.get('en/about/index.html'));
  assert.ok(CUENTAS_VIEJAS.some((re) => re.test(sobre)));
  assert.ok(ANUNCIOS_PROXIMOS.some((re) => re.test(visible(sin.get('en/how-to-play/index.html')))));
});

test('lanzamiento real: el juego solo cambia en lo previsto (descripciones y tarjeta), no en los textos propios del reto', () => {
  for (const idioma of ['en', 'es']) {
    const r = `${idioma}/index.html`;
    const quitar = (h) =>
      h
        .replaceAll(TEXTOS[idioma].seo.descripcion_juego_mensaje, '#')
        .replaceAll(TEXTOS[idioma].seo.descripcion_juego, '#')
        .replace(/ aria-disabled="true" data-proxima="si"/g, '')
        .replace(/"description":"[^"]*"/, '"description":"#"')
        // Texto estático de la portada: con lanzamiento, el título y el enlace «Cómo se juega» de Mensaje interceptado llevan ancla (spec 20).
        .replace(/(<h3[^>]*>)<a [^>]*>([^<]*)<\/a>(<\/h3>)/g, '$1$2$3')
        .replace(/<p><a href="[^"]*#como-jugar-mensaje">[^<]*<\/a><\/p>\n?/g, '');
    // La descripción pasa por escaparHtml en las metaetiquetas: se compara sin ellas.
    const sinMeta = (h) => quitar(h).replace(/<meta [^>]*description[^>]*>/g, '');
    assert.equal(sinMeta(con.get(r)), sinMeta(sin.get(r)), `${r}: diferencias inesperadas`);
  }
});
