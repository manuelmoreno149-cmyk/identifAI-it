// Portada con scroll (spec 20.12, criterios 617 a 626). Lee el HTML generado de /en/ y /es/ y las funciones puras.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { TEXTOS } from '../js/textos.js';
import { IDIOMAS, formatearMiles } from '../js/diario.js';
import { botonTarjeta, RETOS } from '../js/juego.js';
import { contienePalabraProhibida } from '../herramientas/temas.mjs';
import { palabraDeMensaje } from '../herramientas/paginas.mjs';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const html = Object.fromEntries(IDIOMAS.map((i) => [i, leer(`${i}/index.html`)]));
const portada = (i) => /<section class="pantalla" id="pantalla-portada"[\s\S]*?<\/section>\s*(?=<section)/.exec(html[i])?.[0] ?? html[i];

test('617. portada generada: sin hidden, cuatro tarjetas en orden, SVG limpios y ganchos', () => {
  for (const idioma of IDIOMAS) {
    const h = html[idioma];
    assert.match(h, /<section class="pantalla" id="pantalla-portada">/, idioma);
    const tarjetas = [...h.matchAll(/<article class="reto-tarjeta" data-reto-tarjeta="(\w+)"/g)].map((m) => m[1]);
    assert.deepEqual(tarjetas, ['imagenes', 'afirmaciones', 'caja', 'mensaje'], idioma);
    for (const r of RETOS) {
      assert.match(h, new RegExp(`<h2 class="reto-nombre" id="reto-${r}-nombre"`), `${idioma} ${r}`);
      assert.match(h, new RegExp(`<p class="reto-numero" id="reto-${r}-numero"`), `${idioma} ${r}`);
      assert.match(h, new RegExp(`<span class="reto-estado" id="reto-${r}-estado">${TEXTOS[idioma].portada[`boton_${r}`]}</span>`), `${idioma} ${r}`);
      assert.match(h, new RegExp(`<button[^>]*id="reto-${r}-casos"[^>]*hidden`), `${idioma} ${r}`);
      assert.doesNotMatch(h, new RegExp(`reto-${r}-desc`), `${idioma} ${r}`);
    }
    assert.equal((h.match(/<div class="reto-ilustracion" aria-hidden="true">\s*<svg/g) ?? []).length, 4, idioma);
    assert.doesNotMatch(h, /<metadata|c2pa/i, idioma);
    for (const svg of h.match(/<svg class="ilustracion-portada"[\s\S]*?<\/svg>/g)) {
      assert.doesNotMatch(svg, /role="img"|aria-label/, idioma);
      for (const [, id] of svg.matchAll(/\sid="([^"]+)"/g)) assert.match(id, /^ilu-/, `${idioma} id ${id}`);
    }
  }
});

test('622. nav#portada-enlaces: orden de los enlaces y botón de consentimiento oculto el último', () => {
  const esperado = ['sobre', 'como_jugar', 'metodo', 'GUIA-en', 'GUIA-es', 'DESINF-en', 'DESINF-es', 'archivo', 'creditos', 'privacidad', 'cookies', 'BOTON'];
  for (const idioma of IDIOMAS) {
    const nav = /<nav id="portada-enlaces"[\s\S]*?<\/nav>/.exec(html[idioma])[0];
    const orden = [...nav.matchAll(/<(?:a|button)\b[^>]*>/g)].map((m) => {
      const e = m[0];
      const enlace = /data-enlace="(\w+)"/.exec(e)?.[1];
      if (enlace) return enlace;
      const id = /id="([^"]+)"/.exec(e)?.[1];
      if (id === 'portada-guia-en' || id === 'portada-guia-es') return `GUIA-${id.slice(-2)}`;
      if (id === 'portada-guia-desinformacion-en' || id === 'portada-guia-desinformacion-es') return `DESINF-${id.slice(-2)}`;
      return id === 'portada-consentimiento' ? 'BOTON' : e;
    });
    assert.deepEqual(orden, esperado, idioma);
    // Solo se ve el par del idioma de la página.
    for (const par of ['portada-guia', 'portada-guia-desinformacion']) {
      for (const otro of IDIOMAS) {
        const etiqueta = new RegExp(`<a id="${par}-${otro}"[^>]*>`).exec(nav)[0];
        assert.equal(/\shidden[\s>]/.test(etiqueta), otro !== idioma, `${idioma} ${par}-${otro}`);
      }
    }
    assert.match([...nav.matchAll(/<button[^>]*>/g)].at(-1)[0], /\shidden[\s>]/, idioma);
  }
});

test('623. tres huecos de anuncio vacíos y ocultos; main.js y el CSS no les dan espacio', () => {
  for (const idioma of IDIOMAS) {
    const huecos = [...html[idioma].matchAll(/<aside id="(anuncio-portada[\w-]*)" class="([^"]*)"[^>]*><\/aside>/g)];
    assert.deepEqual(huecos.map((m) => m[1]), ['anuncio-portada-izquierda', 'anuncio-portada', 'anuncio-portada-derecha'], idioma);
    for (const m of huecos) assert.match(m[0], /\shidden>/, `${idioma} ${m[1]}`);
    assert.equal((html[idioma].match(/<aside[^>]*class="anuncio[^"]*"/g) ?? []).length, 4, `${idioma}: tres de portada y uno de resultado`);
  }
  const main = leer('js/main.js');
  assert.doesNotMatch(main, /anuncio-portada|\.anuncio\b/);
  assert.match(main, /const ANUNCIOS_ACTIVOS = false;/);
  for (const f of readdirSync(new URL('../css/', import.meta.url))) {
    for (const regla of leer(`css/${f}`).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (/\.anuncio\b|\.anuncio-lateral|anuncio-portada/.test(regla[1])) assert.doesNotMatch(regla[2], /display\s*:/, `${f}: ${regla[1].trim()}`);
    }
  }
});

test('624. ningún id, clase ni data-* nuevo de la portada lleva palabras prohibidas ni de Mensaje interceptado', () => {
  const nombres = ['reto-tarjeta', 'reto-acciones', 'ilustracion-portada', 'ilu-imagenes-luz', 'ilu-imagenes-lupa', 'ilu-afirmaciones-luz',
    'ilu-caja-luz', 'ilu-mensaje-luz', 'portada-marco', 'portada-columna', 'portada-inferior', 'portada-cuenta', 'portada-cuenta-atras',
    'portada-texto', 'portada-texto-otro', 'portada-guia-desinformacion-en', 'portada-guia-desinformacion-es', 'anuncio-lateral',
    'anuncio-portada-izquierda', 'anuncio-portada-derecha', 'data-reto-texto'];
  for (const n of nombres) {
    assert.ok(!contienePalabraProhibida(n), n);
    assert.equal(palabraDeMensaje(n), null, n);
  }
  for (const idioma of IDIOMAS) {
    const p = portada(idioma);
    for (const [, valor] of p.matchAll(/\s(?:id|class|data-[\w-]+)="([^"]*)"/g)) {
      // data-texto="..." y data-enlace son claves de textos o de páginas; el resto, nombres propios de la portada.
      if (/^(?:portada|reto|pie|afirmaciones|anuncios)\.[\w.]+$/.test(valor)) continue;
      assert.equal(palabraDeMensaje(valor), null, `${idioma}: ${valor}`);
    }
  }
});

const T = (idioma) => TEXTOS[idioma].portada;

test('625. botonTarjeta: textos de la tabla 20.3.4 en los dos idiomas', () => {
  const caso = (idioma, info) => botonTarjeta(info, T(idioma));
  for (const idioma of IDIOMAS) {
    const es = idioma === 'es';
    for (const r of RETOS) assert.deepEqual(caso(idioma, { reto: r, situacion: 'nuevo' }), { texto: T(idioma)[`boton_${r}`], desactivado: false });
    assert.equal(caso(idioma, { reto: 'imagenes', situacion: 'nuevo' }).texto, es ? 'Empezar a analizar' : 'Start analyzing');
    assert.equal(caso(idioma, { reto: 'mensaje', situacion: 'nuevo' }).texto, es ? 'Empezar a rastrear' : 'Start tracing');
    assert.equal(caso(idioma, { reto: 'imagenes', situacion: 'terminada', aciertos: 4 }).texto, es ? 'Ver resultado · 4/5' : 'See result · 4/5');
    assert.equal(caso(idioma, { reto: 'afirmaciones', situacion: 'terminada', aciertos: 0 }).texto, es ? 'Ver resultado · 0/5' : 'See result · 0/5');
    assert.equal(caso(idioma, { reto: 'caja', situacion: 'terminada', abierta: true, usados: 6, max: 8 }).texto, es ? 'Ver resultado · 6/8' : 'See result · 6/8');
    assert.equal(caso(idioma, { reto: 'caja', situacion: 'terminada', abierta: true, usados: 8, max: 8 }).texto, es ? 'Ver resultado · 8/8' : 'See result · 8/8');
    assert.equal(caso(idioma, { reto: 'caja', situacion: 'terminada', abierta: false, usados: 8, max: 8 }).texto, es ? 'Ver resultado · Bloqueada' : 'See result · Locked');
    assert.equal(caso(idioma, { reto: 'mensaje', situacion: 'terminada', total: formatearMiles(4350, idioma) }).texto, es ? 'Ver resultado · 4.350 pts' : 'See result · 4,350 pts');
    assert.equal(caso(idioma, { reto: 'caja', situacion: 'en_curso', k: 3, max: 8 }).texto, es ? 'Continuar · 3/8' : 'Continue · 3/8');
    assert.equal(caso(idioma, { reto: 'mensaje', situacion: 'en_curso', k: 3, max: 5 }).texto, es ? 'Continuar · 3/5' : 'Continue · 3/5');
    assert.equal(caso(idioma, { reto: 'imagenes', situacion: 'otra_pestana' }).texto, es ? 'En otra pestaña' : 'In another tab');
    assert.deepEqual(caso(idioma, { reto: 'imagenes', situacion: 'sin_caso' }), { texto: T(idioma).estado_sin_caso, desactivado: true });
    assert.deepEqual(caso(idioma, { reto: 'caja', situacion: 'proxima' }), { texto: T(idioma).proximamente, desactivado: true });
    for (const info of [
      { reto: 'imagenes', situacion: 'terminada', aciertos: 3 },
      { reto: 'caja', situacion: 'en_curso', k: 1, max: 12 },
      { reto: 'afirmaciones', situacion: 'otra_pestana' }
    ]) assert.equal(caso(idioma, info).desactivado, false);
  }
});

test('625b. botonTarjeta: reto, situación o valores que faltan lanzan TypeError', () => {
  const malos = [
    { reto: 'otro', situacion: 'nuevo' },
    { reto: 'imagenes', situacion: 'otra' },
    { situacion: 'nuevo' },
    { reto: 'imagenes' },
    { reto: 'imagenes', situacion: 'terminada' },
    { reto: 'caja', situacion: 'terminada' },
    { reto: 'caja', situacion: 'terminada', abierta: true, usados: 6 },
    { reto: 'mensaje', situacion: 'terminada' },
    { reto: 'caja', situacion: 'en_curso', k: 3 },
    { reto: 'mensaje', situacion: 'en_curso', max: 5 },
    { reto: 'imagenes', situacion: 'en_curso', k: 1, max: 5 },
    null
  ];
  for (const info of malos) assert.throws(() => botonTarjeta(info, T('en')), TypeError, JSON.stringify(info));
});

test('626. claves de la portada con scroll: valores exactos, sin las retiradas, límites y sin «analysing»', () => {
  const en = TEXTOS.en.portada;
  const es = TEXTOS.es.portada;
  const exactos = {
    lema: ['Daily games to spot AI images, fake news and more', 'Juegos diarios para detectar imágenes de IA, bulos y mucho más'],
    boton_imagenes: ['Start analyzing', 'Empezar a analizar'],
    boton_afirmaciones: ['Start verifying', 'Empezar a verificar'],
    boton_caja: ['Start cracking', 'Empezar a descifrar'],
    boton_mensaje: ['Start tracing', 'Empezar a rastrear'],
    boton_resultado: ['See result · {resultado}', 'Ver resultado · {resultado}'],
    resultado_caja_abierta: ['{usados}/{max}', '{usados}/{max}'],
    resultado_caja_bloqueada: ['Locked', 'Bloqueada'],
    resultado_mensaje: ['{total} pts', '{total} pts'],
    boton_continuar: ['Continue · {k}/{max}', 'Continuar · {k}/{max}'],
    boton_otra_pestana: ['In another tab', 'En otra pestaña'],
    casos_tarjeta: ['Archive', 'Archivo'],
    nuevos_casos: ['New cases in {tiempo}', 'Nuevos casos en {tiempo}']
  };
  for (const [clave, [a, b]] of Object.entries(exactos)) {
    assert.equal(en[clave], a, `en.${clave}`);
    assert.equal(es[clave], b, `es.${clave}`);
  }
  assert.equal(es.nuevos_casos_sin_hora.startsWith('Casos nuevos cada día a medianoche'), true);
  const retiradas = ['abrir', 'abrir_corto', 'estado_jugado', 'estado_en_curso', 'estado_mensaje_jugado', 'estado_mensaje_en_curso', 'estado_caja_en_curso',
    ...['imagenes', 'afirmaciones', 'caja', 'mensaje'].flatMap((r) => [`desc_reto_${r}`, `desc_corta_${r}`])];
  for (const idioma of IDIOMAS) {
    for (const k of retiradas) assert.equal(Object.hasOwn(TEXTOS[idioma].portada, k), false, `${idioma}.${k}`);
    // Se quedan las que usan ya-jugado y las tarjetas.
    for (const k of ['estado_caja_abierta', 'estado_caja_bloqueada', 'estado_sin_caso', 'proximamente', 'casos_tarjeta_aria', 'sello_ilustracion']) {
      assert.equal(typeof TEXTOS[idioma].portada[k], 'string', `${idioma}.${k}`);
    }
    const p = TEXTOS[idioma].portada;
    for (const k of ['boton_imagenes', 'boton_afirmaciones', 'boton_caja', 'boton_mensaje', 'boton_otra_pestana']) assert.ok([...p[k]].length <= 28, `${idioma}.${k}`);
    assert.ok([...p.boton_resultado.replace('{resultado}', '4.350 pts')].length <= 32, `${idioma}.boton_resultado`);
    assert.ok([...p.boton_continuar.replace('{k}', '3').replace('{max}', '12')].length <= 28, `${idioma}.boton_continuar`);
    assert.ok([...p.nuevos_casos.replace('{tiempo}', '05:12:33')].length <= 30, `${idioma}.nuevos_casos`);
    assert.ok([...p.nuevos_casos_sin_hora].length <= 60, `${idioma}.nuevos_casos_sin_hora`);
    assert.ok([...p.lema].length <= 70, `${idioma}.lema`);
    for (const v of Object.values(p)) assert.equal(/analysing/i.test(v), false);
  }
});

test('main.js: sin código de la portada antigua y con los ganchos nuevos', () => {
  const main = leer('js/main.js');
  assert.doesNotMatch(main, /reto-\$\{[a-z]+\}-desc|reto-abrir|\.reto-desc|portada\.(abrir|desc_)/);
  assert.match(main, /portada-cuenta-atras/);
  assert.match(main, /portada-texto-otro/);
  assert.match(main, /window\.scrollTo\(0, 0\)/);
  assert.match(main, /botonTarjeta/);
  // Nada de texto escrito en #portada-texto ni direcciones de guías en js/.
  assert.doesNotMatch(main, /\$\('portada-texto'\)\.(textContent|innerHTML)|portada-texto'\)\.textContent/);
});
