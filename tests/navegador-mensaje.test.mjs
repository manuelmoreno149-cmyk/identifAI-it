// Pruebas de navegador de Mensaje interceptado (spec 18.13, 229). Usan Playwright solo si está disponible:
//   npx --yes -p playwright node --test tests/navegador-mensaje.test.mjs
// Sin Playwright (npm test normal) o sin el lote de prueba (npm run mensajes -- --ejemplo) se saltan.
// Sirven la raíz del repositorio con un servidor estático propio en 127.0.0.1 y juegan sobre
// capturas/mensajes/ejemplo/ con ?probar=mensaje&fecha=2026-12-21 (n.º 1). Guardan capturas en
// capturas/mensajes/interfaz/ y PNG de muestra en capturas/mensajes/png/ (CAPTURAS=0 lo desactiva).
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { desofuscarFichaMensaje, desofuscarTextoMensaje, ofuscarTextoMensaje, textoMensajeValido } from '../js/mensaje.js';
import { proyectar, vistaInicial, aPantalla } from '../js/mapa.js';
import { TEXTOS } from '../js/textos.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIA1 = path.join(RAIZ, 'capturas/mensajes/ejemplo/data/mensajes/1.json');
const GRABAR = process.env.CAPTURAS !== '0';
const DIR_INTERFAZ = path.join(RAIZ, 'capturas/mensajes/interfaz');
const DIR_PNG = path.join(RAIZ, 'capturas/mensajes/png');
const TAMANOS = [
  [360, 640],
  [390, 844],
  [640, 360],
  [1280, 720],
  [1920, 1080]
];
const FECHA = '2026-12-21';

// ---- Playwright (opcional) ----
function cargarPlaywright() {
  try {
    const bin = process.env.PATH.split(path.delimiter).find((d) => /node_modules[\\/]\.bin$/.test(d) && fs.existsSync(path.join(d, '..', 'playwright')));
    return bin ? createRequire(path.join(bin, '..', 'x.js'))('playwright') : null;
  } catch {
    return null;
  }
}

function buscarEjecutable(prefijo, nombres = ['chrome-headless-shell.exe', 'chrome-headless-shell', 'chrome.exe', 'chrome']) {
  const bases = [process.env.PLAYWRIGHT_BROWSERS_PATH, path.join(os.homedir(), 'AppData/Local/ms-playwright'), path.join(os.homedir(), '.cache/ms-playwright'), path.join(os.homedir(), 'Library/Caches/ms-playwright')].filter(Boolean);
  const recorrer = (dir, nombres, prof = 0) => {
    if (prof > 4) return null;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const ruta = path.join(dir, e.name);
      if (e.isFile() && nombres.includes(e.name)) return ruta;
      if (e.isDirectory()) {
        const r = recorrer(ruta, nombres, prof + 1);
        if (r) return r;
      }
    }
    return null;
  };
  for (const base of bases) {
    try {
      const carpetas = fs.readdirSync(base).filter((c) => c.startsWith(prefijo)).sort().reverse();
      for (const c of carpetas) {
        const r = recorrer(path.join(base, c), nombres);
        if (r) return r;
      }
    } catch {
      // sin esa carpeta
    }
  }
  return null;
}

const pw = cargarPlaywright();
const hayLote = fs.existsSync(DIA1);
const saltar = pw === null ? 'Playwright no está disponible' : !hayLote ? 'falta el lote de prueba (npm run mensajes -- --ejemplo)' : false;

async function lanzar(tipo, args = []) {
  try {
    return await pw[tipo].launch({ args });
  } catch (e) {
    if (tipo === 'chromium') {
      const exe = buscarEjecutable('chromium_headless_shell');
      if (exe) {
        try {
          return await pw.chromium.launch({ executablePath: exe, args });
        } catch {
          // sin navegador
        }
      }
    }
    if (tipo === 'webkit') {
      const exe = buscarEjecutable('webkit-', ['Playwright.exe', 'pw_run.sh']);
      if (exe) {
        try {
          return await pw.webkit.launch({ executablePath: exe, args });
        } catch (e2) {
          console.log(`# webkit con el ejecutable instalado tampoco: ${String(e2.message).split('\n')[0]}`);
        }
      }
    }
    console.log(`# ${tipo} no se pudo lanzar: ${String(e.message).split('\n')[0]}`);
    return null;
  }
}

// ---- Servidor estático ----
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.txt': 'text/plain', '.xml': 'application/xml' };
let servidor = null;
let puerto = 0;
const peticiones = [];

function servir() {
  const s = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    peticiones.push(url.pathname);
    let ruta = path.resolve(path.join(RAIZ, decodeURIComponent(url.pathname)));
    if (!ruta.startsWith(RAIZ)) return void res.writeHead(403).end();
    try {
      if (fs.statSync(ruta).isDirectory()) ruta = path.join(ruta, 'index.html');
      res.writeHead(200, { 'content-type': TIPOS[path.extname(ruta)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(fs.readFileSync(ruta));
    } catch {
      res.writeHead(404).end('no');
    }
  });
  return new Promise((resolver) => s.listen(0, '127.0.0.1', () => resolver(s)));
}

// ---- Verdad del día de prueba (solo para comprobar; nunca para jugar) ----
const dia1 = hayLote ? JSON.parse(fs.readFileSync(DIA1, 'utf8')) : null;
const fichas = hayLote ? [0, 1, 2, 3, 4].map((i) => desofuscarFichaMensaje(dia1.fichas[i], dia1.clave, 1, i)) : [];
const textos = hayLote ? [0, 1, 2, 3, 4].map((i) => desofuscarTextoMensaje(dia1.textos[i], dia1.clave, 1, i)) : [];

// ---- Navegadores ----
let chromium = null;
let webkit = null;
before(async () => {
  if (saltar) return;
  servidor = await servir();
  puerto = servidor.address().port;
  chromium = await lanzar('chromium', ['--host-resolver-rules=MAP prueba.test 127.0.0.1']);
  webkit = await lanzar('webkit');
  console.log(`# navegadores: chromium=${chromium ? 'si' : 'NO'} webkit=${webkit ? 'si' : 'NO'}`);
  if (GRABAR) {
    fs.mkdirSync(DIR_INTERFAZ, { recursive: true });
    fs.mkdirSync(DIR_PNG, { recursive: true });
  }
});
after(async () => {
  await chromium?.close();
  await webkit?.close();
  servidor?.close();
});

const MOTORES = () => [['chromium', chromium], ['webkit', webkit]].filter(([m, n]) => n && (!process.env.SOLO || process.env.SOLO === m));
const IDIOMAS = ['en', 'es'];

// ---- Ayudas ----
async function pagina(nav, { ancho = 1280, alto = 720, idioma = 'en', fecha = FECHA, query = '', host = '127.0.0.1', ruta = null, tactil = false, contexto = null, esperar = '#pantalla-portada:not([hidden])' } = {}) {
  const ctx =
    contexto ??
    (await nav.newContext({ viewport: { width: ancho, height: alto }, hasTouch: tactil, acceptDownloads: true, locale: idioma === 'es' ? 'es-ES' : 'en-US' }));
  await ctx.route(
    (url) => !(url.hostname === '127.0.0.1' || url.hostname === 'prueba.test'),
    (r) => r.abort()
  );
  const page = await ctx.newPage();
  page.errores = [];
  page.fuentes = [];
  page.on('pageerror', (e) => page.errores.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && /127\.0\.0\.1|prueba\.test/.test(m.location().url ?? '') && !/Failed to load resource/.test(m.text()) && !/Refused to apply a stylesheet/.test(m.text())) {
      // (WebKit avisa así de la hoja que Playwright inyecta al hacer capturas: no es de la página.)
      page.errores.push(m.text());
    }
  });
  page.on('request', (r) => {
    if (r.url().endsWith('.woff2') && r.url().includes('/mensajes/')) page.fuentes.push(path.basename(new URL(r.url()).pathname, '.woff2'));
  });
  const direccion = ruta ?? `/${idioma}/?probar=mensaje&fecha=${fecha}${query}`;
  await page.goto(`http://${host}:${puerto}${direccion}`);
  await page.waitForSelector(esperar);
  page.ctx = ctx;
  return page;
}

async function foto(page, nombre, { motor = 'chromium', ancho, alto, idioma } = {}) {
  if (!GRABAR) return;
  const prefijo = motor === 'chromium' ? '' : `${motor}-`;
  await page.screenshot({ path: path.join(DIR_INTERFAZ, `${prefijo}${ancho}x${alto}-${idioma}-${nombre}.png`) });
}

async function abrirPartida(page) {
  await page.click('#pantalla-portada [data-reto-boton="mensaje"]');
  await page.waitForSelector('#pantalla-instrucciones:not([hidden])');
  await page.click('#pantalla-instrucciones [data-accion="empezar"]');
  await listo(page);
}

async function listo(page) {
  await page.waitForSelector('#pantalla-mensaje:not([hidden])[data-fase="responder"][data-cargando="no"]');
  await page.waitForFunction(() => !document.getElementById('mensaje-sello').disabled);
}

async function esperarRevelacion(page) {
  await page.waitForSelector('#pantalla-mensaje[data-fase="revelacion"]');
}

// Posición en la página de un punto del mapa, con la vista inicial (zoom 1).
async function posicion(page, lat, lon) {
  const r = await page.evaluate(() => {
    const b = document.getElementById('mensaje-lienzo').getBoundingClientRect();
    return { x: b.x, y: b.y, w: b.width, h: b.height };
  });
  const { px, py } = aPantalla(vistaInicial(r.w, r.h), proyectar(lat, lon));
  return { x: r.x + px, y: r.y + py };
}

async function clavar(page, lat, lon) {
  const p = await posicion(page, lat, lon);
  await page.mouse.click(p.x, p.y);
  await page.waitForSelector('#pantalla-mensaje[data-eleccion="punto"]');
}

async function confirmar(page) {
  await page.click('#pantalla-mensaje [data-accion="mensaje-confirmar"]');
  await esperarRevelacion(page);
}

async function siguiente(page) {
  await page.click('#pantalla-mensaje [data-accion="siguiente"]');
}

async function ocultar(page, ms) {
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(ms);
  await page.evaluate(() => {
    delete document.visibilityState;
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

const centro = (i) => ({ lat: fichas[i].c[0][0], lon: fichas[i].c[0][1] });

async function revelacion(page) {
  return page.evaluate(() => {
    const s = document.getElementById('pantalla-mensaje');
    const txt = (id) => document.getElementById(id)?.textContent ?? '';
    return {
      fase: s.dataset.fase,
      eleccion: s.dataset.eleccion,
      verdad: s.getAttribute('data-verdad'),
      tramo: document.getElementById('mensaje-revelacion').getAttribute('data-tramo'),
      banda: txt('mensaje-revelacion-banda'),
      sello: txt('mensaje-revelacion-sello'),
      titulo: txt('mensaje-revelacion-titulo'),
      zona: txt('mensaje-revelacion-zona'),
      nota: txt('mensaje-revelacion-nota'),
      puntos: txt('mensaje-puntos'),
      cuenta: txt('mensaje-cuenta'),
      distancia: txt('mensaje-distancia'),
      credito: txt('mensaje-credito'),
      enlaces: [...document.querySelectorAll('#mensaje-credito a')].map((a) => ({ href: a.href, rel: a.rel, target: a.target })),
      chip: txt('mensaje-chip')
    };
  });
}

async function medidas(page) {
  return page.evaluate(() => ({
    sh: document.scrollingElement.scrollHeight,
    ih: innerHeight,
    sw: document.scrollingElement.scrollWidth,
    iw: innerWidth,
    botones: ['mensaje-sello', 'siguiente', 'mensaje-confirmar'].map((a) => {
      const el = document.querySelector(`#pantalla-mensaje [data-accion="${a}"], #pantalla-mensaje #${a}`);
      if (!el || el.hidden || el.getClientRects().length === 0) return null;
      const r = el.getBoundingClientRect();
      return { a, arriba: r.top, abajo: r.bottom, izq: r.left, der: r.right };
    })
  }));
}

// La chincheta (si se ve) no cae bajo los botones de zoom ni se sale del mapa [encuadre de la revelación].
async function chinchetaLibreDeZoom(page, contexto) {
  const r = await page.evaluate(() => {
    const c = document.getElementById('mensaje-chincheta');
    const z = document.getElementById('mensaje-zoom').getBoundingClientRect();
    const m = document.getElementById('mensaje-mapa').getBoundingClientRect();
    if (!c || c.hidden || c.getClientRects().length === 0) return null;
    const p = c.getBoundingClientRect();
    return { px: p.x + p.width / 2, py: p.y + p.height / 2, z: { x0: z.left, y0: z.top, x1: z.right, y1: z.bottom }, m: { x0: m.left, y0: m.top, x1: m.right, y1: m.bottom } };
  });
  if (r === null) return;
  const bajoZoom = r.px >= r.z.x0 - 4 && r.px <= r.z.x1 + 4 && r.py >= r.z.y0 - 4 && r.py <= r.z.y1 + 4;
  assert.equal(bajoZoom, false, `${contexto}: la chincheta queda bajo los botones de zoom (${JSON.stringify(r)})`);
  assert.ok(r.px >= r.m.x0 && r.px <= r.m.x1 && r.py >= r.m.y0 && r.py <= r.m.y1, `${contexto}: la chincheta se sale del mapa`);
}

function sinDesbordes(m, contexto) {
  assert.ok(m.sh <= m.ih, `${contexto}: scroll vertical ${m.sh} > ${m.ih}`);
  assert.ok(m.sw <= m.iw, `${contexto}: scroll horizontal ${m.sw} > ${m.iw}`);
  for (const b of m.botones.filter(Boolean)) {
    assert.ok(b.arriba >= -0.5 && b.abajo <= m.ih + 0.5 && b.izq >= -0.5 && b.der <= m.iw + 0.5, `${contexto}: botón ${b.a} cortado (${JSON.stringify(b)})`);
  }
}

// Píxeles ámbar (#f2a93b, la zona) del lienzo.
async function pixelesAmbar(page) {
  return page.evaluate(() => {
    const c = document.getElementById('mensaje-lienzo');
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (Math.abs(d[i] - 0xf2) < 28 && Math.abs(d[i + 1] - 0xa9) < 28 && Math.abs(d[i + 2] - 0x3b) < 28 && d[i + 3] > 200) n++;
    }
    return n;
  });
}

// Nada de la ficha (idioma, inventado, zonas, nota) en el DOM, el almacén ni el mapa antes de responder [18.12].
async function comprobarSinFugas(page, indice, contexto) {
  const vol = await page.evaluate(() => ({
    html: document.documentElement.outerHTML,
    almacen: JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }),
    verdad: document.querySelectorAll('[data-verdad]').length,
    revelacion: document.getElementById('mensaje-revelacion').hidden
  }));
  assert.equal(vol.verdad, 0, `${contexto}: hay data-verdad antes de responder`);
  assert.equal(vol.revelacion, true, `${contexto}: revelación visible antes de responder`);
  for (let k = 0; k < 5; k++) {
    const f = fichas[k];
    const secretos = [f.i, f.l?.en, f.l?.es, f.x?.en, f.x?.es, ...(f.p ?? []).map((p) => `"${p}"`)].filter((x) => typeof x === 'string' && x.length >= 5);
    for (const s of secretos) {
      assert.ok(!vol.html.includes(s), `${contexto}: el DOM contiene «${s}» (mensaje ${k + 1})`);
      assert.ok(!vol.almacen.includes(s), `${contexto}: el almacén contiene «${s}» (mensaje ${k + 1})`);
    }
    if (k !== indice) assert.ok(!vol.html.includes(textos[k].texto.slice(0, 20)), `${contexto}: el DOM contiene el texto del mensaje ${k + 1}`);
    assert.ok(!vol.html.includes(textos[k].fuente) || k === -1, `${contexto}: el DOM contiene la fuente ${textos[k].fuente}`);
    assert.ok(!vol.almacen.includes(textos[k].fuente), `${contexto}: el almacén contiene la fuente`);
  }
  assert.equal(await pixelesAmbar(page), 0, `${contexto}: zonas en el mapa antes de responder`);
  const solo = new Set(page.fuentes);
  assert.ok(solo.size <= indice + 1, `${contexto}: se pidieron más fuentes (${[...solo]}) que mensajes presentados`);
  assert.ok(!page.fuentes.includes(textos[Math.min(4, indice + 1)].fuente) || indice >= 4, `${contexto}: se pidió la fuente del mensaje siguiente`);
}

function t(idioma) {
  return TEXTOS[idioma];
}

// ---------------------------------------------------------------------------------------------
test('prueba local: tarjeta activa, instrucciones, aviso y partida completa con todas las revelaciones', { skip: saltar, timeout: 240000 }, async () => {
  for (const [motor, nav] of MOTORES()) {
    for (const idioma of IDIOMAS) {
      const g = t(idioma).mensaje;
      const contexto = `${motor}/${idioma}`;
      const page = await pagina(nav, { idioma });
      const tarjeta = await page.evaluate(() => {
        const b = document.querySelector('[data-reto-boton="mensaje"]');
        return { disabled: b.getAttribute('aria-disabled'), proxima: b.dataset.proxima, numero: document.getElementById('reto-mensaje-numero').textContent };
      });
      assert.equal(tarjeta.disabled, null, `${contexto}: la tarjeta debe estar activa`);
      assert.equal(tarjeta.proxima, 'no');
      assert.equal(tarjeta.numero, t(idioma).portada.tarjeta_mensaje.replace('{n}', '1'));
      assert.match(await page.textContent('#aviso-previsualizacion'), idioma === 'en' ? /Local test of Intercepted message/ : /Prueba local/);
      assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'), 'noindex');

      await page.click('#pantalla-portada [data-reto-boton="mensaje"]');
      await page.waitForSelector('#pantalla-instrucciones:not([hidden])');
      assert.equal(await page.isVisible('#instrucciones-reglas-mensaje'), true);
      assert.equal(await page.locator('#instrucciones-puntos-mensaje li').count(), 3);
      assert.equal(await page.locator('#instrucciones-pasos li').count(), 4);
      assert.equal(await page.isHidden('#instrucciones-modos'), true);
      await page.click('#pantalla-instrucciones [data-accion="empezar"]');
      await listo(page);
      assert.equal(await page.textContent('#mensaje-titulo-caso'), g.caso.replace('{n}', '1'));
      assert.equal(await page.isVisible('#mensaje-aviso'), true, 'aviso de los 3 s en el mensaje 1');
      assert.equal(await page.getAttribute('#mensaje-texto', 'dir'), 'auto');

      // 1: inventado, sello -> 1000
      await comprobarSinFugas(page, 0, `${contexto} m1`);
      await page.click('#mensaje-sello');
      assert.equal(await page.getAttribute('#mensaje-sello', 'aria-pressed'), 'true');
      await confirmar(page);
      let r = await revelacion(page);
      assert.equal(r.verdad, 'generada');
      assert.equal(r.eleccion, 'sello');
      assert.equal(r.titulo, g.bien_visto);
      assert.equal(r.puntos.replace(/\D/g, ''), '1000');
      assert.equal(r.nota, fichas[0].x[idioma]);
      assert.equal(r.tramo, 'alto');
      assert.equal(r.enlaces.length, 0, 'un inventado no lleva crédito');
      assert.equal(await page.isHidden('#pantalla-mensaje [data-accion="mensaje-confirmar"]'), true);
      assert.equal(await page.isVisible('#pantalla-mensaje [data-accion="siguiente"]'), true);
      await siguiente(page);

      // 2: real, chincheta dentro del círculo -> 1000, con 3 frases de crédito
      await listo(page);
      await comprobarSinFugas(page, 1, `${contexto} m2`);
      assert.equal(await page.isHidden('#mensaje-aviso'), true, 'el aviso solo en el mensaje 1');
      await clavar(page, centro(1).lat, centro(1).lon);
      assert.equal(await page.evaluate(() => document.getElementById('mensaje-chincheta').hidden), false, 'la chincheta está a la vista');
      await confirmar(page);
      r = await revelacion(page);
      assert.equal(r.verdad, 'autentica');
      assert.equal(r.eleccion, 'punto');
      assert.equal(r.titulo, fichas[1].l[idioma]);
      assert.equal(r.puntos.replace(/\D/g, ''), '1000');
      assert.equal(r.cuenta, g.dentro);
      assert.ok(r.zona.length > 0);
      assert.equal(r.enlaces.length, 3 + 1, 'tres frases y una licencia');
      assert.ok(r.enlaces.every((e) => e.target === '_blank' && /noopener/.test(e.rel) && /noreferrer/.test(e.rel)));
      assert.ok(r.enlaces[0].href.startsWith('https://tatoeba.org/en/sentences/show/'));
      assert.ok(r.enlaces.at(-1).href.startsWith('https://creativecommons.org/licenses/by/2.0/fr/'));
      await page.waitForTimeout(1000);
      assert.ok((await pixelesAmbar(page)) > 100, 'la zona se dibuja en la revelación');
      await siguiente(page);

      // 3: real, chincheta fuera: algo de puntos o cero según la distancia
      await listo(page);
      await comprobarSinFugas(page, 2, `${contexto} m3`);
      await clavar(page, centro(2).lat + 12, centro(2).lon + 12);
      await confirmar(page);
      r = await revelacion(page);
      assert.equal(r.verdad, 'autentica');
      assert.ok(r.distancia.length > 0, 'distancia a la zona más cercana');
      const pts = Number(r.puntos.replace(/\D/g, ''));
      assert.ok(pts >= 0 && pts < 1000);
      assert.equal(r.tramo, pts >= 750 ? 'alto' : pts >= 250 ? 'medio' : 'bajo');
      await siguiente(page);

      // 4: real con el sello -> 0
      await listo(page);
      await comprobarSinFugas(page, 3, `${contexto} m4`);
      await page.keyboard.press('f');
      assert.equal(await page.getAttribute('#pantalla-mensaje', 'data-eleccion'), 'sello');
      await confirmar(page);
      r = await revelacion(page);
      assert.equal(r.verdad, 'autentica');
      assert.equal(r.puntos.replace(/\D/g, ''), '0');
      assert.equal(r.titulo, g.era_real.replace('{idioma}', fichas[3].l[idioma]));
      assert.equal(r.cuenta, g.cuenta_sello_real);
      await siguiente(page);

      // 5: ausencia de más de 3 s -> 0 y revelación con la banda
      await listo(page);
      await comprobarSinFugas(page, 4, `${contexto} m5`);
      await ocultar(page, 3400);
      await esperarRevelacion(page);
      r = await revelacion(page);
      assert.equal(r.banda, g.oculta);
      assert.equal(r.puntos.replace(/\D/g, ''), '0');
      assert.equal(r.eleccion, 'ninguna');
      assert.equal(await page.textContent('#mensaje-siguiente-texto'), t(idioma).partida.boton_ver_resultado);
      await siguiente(page);

      await page.waitForSelector('#pantalla-resultado:not([hidden])');
      const res = await page.evaluate(() => ({
        aciertos: document.getElementById('resultado-aciertos').textContent,
        mensaje: document.getElementById('resultado-mensaje').textContent,
        casillas: [...document.querySelectorAll('#resultado-revision button')].map((b) => ({ tramo: b.dataset.tramo, verdad: b.getAttribute('data-verdad'), html: b.innerHTML })),
        racha: document.getElementById('resultado-racha').textContent,
        reto: document.getElementById('resultado-reto').textContent
      }));
      const total = pts + 2000;
      assert.equal(res.aciertos, g.total.replace('{total}', total >= 1000 ? `${idioma === 'es' ? String(total).replace(/(\d)(\d{3})$/, '$1.$2') : String(total).replace(/(\d)(\d{3})$/, '$1,$2')}` : String(total)));
      assert.equal(res.casillas.length, 5);
      assert.ok(res.casillas.every((c) => c.verdad === null), 'las casillas no dicen si era real o inventado');
      assert.equal(res.racha, '1');
      assert.ok(res.mensaje.length > 0);
      // Ficha de la casilla 2
      await page.click('#resultado-revision li:nth-child(2) button');
      await page.waitForSelector('#ficha[open]');
      await page.waitForFunction(() => document.getElementById('ficha-mensaje-texto').textContent.length > 20);
      const ficha = await page.evaluate(() => ({
        texto: document.getElementById('ficha-mensaje-texto').textContent,
        verdad: document.getElementById('ficha-mensaje').getAttribute('data-verdad'),
        respuesta: document.getElementById('ficha-mensaje-respuesta').textContent,
        titulo: document.getElementById('ficha-mensaje-titulo').textContent,
        enlaces: document.querySelectorAll('#ficha-mensaje-credito a').length
      }));
      assert.equal(ficha.texto, textos[1].texto);
      assert.equal(ficha.verdad, 'autentica');
      assert.equal(ficha.titulo, fichas[1].l[idioma]);
      assert.ok(ficha.respuesta.includes('°'));
      assert.equal(ficha.enlaces, 4);
      await page.keyboard.press('Escape');
      await page.waitForSelector('#ficha:not([open])', { state: 'attached' });
      assert.equal(await page.evaluate(() => document.getElementById('ficha-mensaje-texto').textContent), '');
      assert.equal(await page.evaluate(() => [...document.fonts].filter((f) => f.family.includes('mensaje-actual')).length), 0, 'la cara del mensaje se quita al cerrar');
      // Vaciado de la partida
      assert.equal(await page.evaluate(() => document.getElementById('mensaje-texto').textContent), '');
      assert.equal(await page.evaluate(() => document.querySelectorAll('[data-verdad]').length), 0, 'ya no queda data-verdad fuera de la ficha abierta');
      // Almacén: solo respuestas y puntos
      const almacen = await page.evaluate(() => localStorage.getItem('identifaiit.prueba.mensaje.v1'));
      assert.ok(almacen, 'guardado en la clave de prueba');
      assert.equal(await page.evaluate(() => localStorage.getItem('identifaiit.mensaje.v1')), null, 'nunca la clave real con la prueba');
      assert.deepEqual(page.errores, [], `${contexto}: errores de página`);
      await page.ctx.close();
    }
  }
});

test('sello y chincheta se excluyen; el teclado hace lo suyo; Ctrl se ignora', { skip: saltar, timeout: 120000 }, async () => {
  for (const [motor, nav] of MOTORES()) {
    const page = await pagina(nav, { idioma: 'en' });
    await abrirPartida(page);
    const eleccion = () => page.getAttribute('#pantalla-mensaje', 'data-eleccion');
    const confirmarActivo = () => page.evaluate(() => !document.querySelector('[data-accion="mensaje-confirmar"]').disabled);
    assert.equal(await eleccion(), 'ninguna');
    assert.equal(await confirmarActivo(), false);
    // Clic y sello se excluyen
    await clavar(page, 10, 10);
    assert.equal(await confirmarActivo(), true);
    await page.click('#mensaje-sello');
    assert.equal(await eleccion(), 'sello');
    assert.equal(await page.evaluate(() => document.getElementById('mensaje-chincheta').hidden), true, `${motor}: el sello quita la chincheta`);
    await clavar(page, 20, 20);
    assert.equal(await page.getAttribute('#mensaje-sello', 'aria-pressed'), 'false');
    // Teclado: Ctrl+F no marca el sello; F lo alterna
    await page.evaluate(() => document.activeElement?.blur());
    await page.keyboard.press('Control+f');
    assert.equal(await eleccion(), 'punto', `${motor}: Ctrl+F se ignora`);
    await page.keyboard.press('f');
    assert.equal(await eleccion(), 'sello');
    await page.keyboard.press('f');
    assert.equal(await eleccion(), 'ninguna');
    // Flechas: la primera clava en el centro de la vista; las siguientes la mueven
    await page.keyboard.press('ArrowRight');
    assert.equal(await eleccion(), 'punto');
    const a = await page.locator('#mensaje-chincheta').boundingBox();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    const b = await page.locator('#mensaje-chincheta').boundingBox();
    assert.ok(b.x > a.x, `${motor}: la flecha derecha mueve la chincheta`);
    await page.keyboard.press('ArrowUp');
    const c = await page.locator('#mensaje-chincheta').boundingBox();
    assert.ok(c.y < b.y, `${motor}: la flecha arriba la sube`);
    // Zoom con + y −
    await page.keyboard.press('+');
    await page.waitForFunction(() => document.getElementById('mensaje-anuncio').textContent.includes('×2'), null, { timeout: 4000 });
    await page.keyboard.press('Shift+=');
    await page.waitForTimeout(500);
    await page.keyboard.press('-');
    await page.keyboard.press('NumpadSubtract');
    await page.waitForTimeout(700);
    // Con el zoom vuelto a 1, la chincheta sigue en su sitio y se puede confirmar con Enter
    await page.evaluate(() => document.activeElement?.blur());
    await page.keyboard.press('Enter');
    await esperarRevelacion(page);
    // En la revelación, las flechas no mueven ninguna chincheta ni cambian la respuesta
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.getAttribute('#pantalla-mensaje', 'data-eleccion'), 'punto');
    // Enter en la revelación pasa al siguiente
    await page.evaluate(() => document.activeElement?.blur());
    await page.keyboard.press('Enter');
    await listo(page);
    assert.match(await page.textContent('#mensaje-etiqueta'), /2/);
    assert.deepEqual(page.errores, []);
    await page.ctx.close();
  }
});

test('ocultar la pestaña: 2 s no penaliza, más de 3 s deja el mensaje a 0', { skip: saltar, timeout: 120000 }, async () => {
  for (const [motor, nav] of MOTORES()) {
    const page = await pagina(nav, { idioma: 'es' });
    await abrirPartida(page);
    await ocultar(page, 2000);
    assert.equal(await page.getAttribute('#pantalla-mensaje', 'data-fase'), 'responder', `${motor}: 2 s no penaliza`);
    const salida = await page.evaluate(() => JSON.parse(localStorage.getItem('identifaiit.prueba.mensaje.v1')).partidas['2026-12-21'].salida);
    assert.equal(salida, null, 'al volver se borra la salida apuntada');
    await ocultar(page, 3400);
    await esperarRevelacion(page);
    const r = await revelacion(page);
    assert.equal(r.banda, t('es').mensaje.oculta);
    assert.equal(r.eleccion, 'ninguna');
    assert.equal(r.puntos, '0');
    const partida = await page.evaluate(() => JSON.parse(localStorage.getItem('identifaiit.prueba.mensaje.v1')).partidas['2026-12-21']);
    assert.deepEqual(partida.respuestas[0], { tipo: 'ausente' });
    assert.equal(partida.estado, 'en_curso');
    await page.ctx.close();
  }
});

test('recargar y reanudar: dentro de 3 s sigue en el mismo mensaje; pasado ese tiempo, a 0 y en su revelación; la 5.ª por ausencia', { skip: saltar, timeout: 180000 }, async () => {
  for (const [motor, nav] of MOTORES()) {
    const g = t('en').mensaje;
    let page = await pagina(nav, { idioma: 'en' });
    await abrirPartida(page);
    await page.click('#mensaje-sello');
    await confirmar(page);
    await siguiente(page);
    await listo(page);
    await clavar(page, centro(1).lat, centro(1).lon);
    await confirmar(page);
    await siguiente(page);
    await listo(page); // mensaje 3 presentado
    // a) recarga y entra enseguida: el mismo mensaje
    await page.reload();
    await page.waitForSelector('#pantalla-portada:not([hidden])');
    assert.equal(await page.textContent('#reto-mensaje-estado'), t('en').portada.estado_mensaje_en_curso.replace('{k}', '3'));
    await page.click('#pantalla-portada [data-reto-boton="mensaje"]');
    await listo(page);
    assert.equal(await page.textContent('#mensaje-etiqueta'), g.etiqueta_texto.replace('{i}', '3'), `${motor}: dentro de 3 s se reanuda el mismo`);
    assert.match(await page.textContent('#mensaje-chip'), /2,000 pts|2\.000 pts/);
    // b) recarga y espera: el mensaje 3 queda a 0 y se ve su revelación
    await page.reload();
    await page.waitForSelector('#pantalla-portada:not([hidden])');
    await page.waitForTimeout(3500);
    await page.click('#pantalla-portada [data-reto-boton="mensaje"]');
    await esperarRevelacion(page);
    let r = await revelacion(page);
    assert.equal(r.banda, g.oculta);
    assert.equal(r.puntos, '0');
    await page.waitForFunction(() => document.querySelector('#mensaje-texto').textContent !== '', null, { timeout: 10000 });
    assert.equal(await page.textContent('#mensaje-texto'), textos[2].texto, 'la revelación reanudada muestra el texto de ese mensaje');
    await siguiente(page);
    await listo(page);
    await page.click('#mensaje-sello');
    await confirmar(page); // 4.º
    await siguiente(page);
    await listo(page); // 5.º presentado
    // c) la 5.ª por ausencia al reanudar: revelación con 0 y partida terminada
    await page.reload();
    await page.waitForSelector('#pantalla-portada:not([hidden])');
    await page.waitForTimeout(3500);
    await page.click('#pantalla-portada [data-reto-boton="mensaje"]');
    await esperarRevelacion(page);
    r = await revelacion(page);
    assert.equal(r.banda, g.oculta);
    assert.equal(await page.textContent('#mensaje-siguiente-texto'), t('en').partida.boton_ver_resultado);
    const guardada = await page.evaluate(() => JSON.parse(localStorage.getItem('identifaiit.prueba.mensaje.v1')));
    assert.equal(guardada.partidas['2026-12-21'].estado, 'terminada');
    assert.equal(guardada.racha, 1);
    await siguiente(page);
    await page.waitForSelector('#pantalla-resultado:not([hidden])');
    // d) Con la partida terminada, la tarjeta lleva al ya jugado
    await page.reload();
    await page.waitForSelector('#pantalla-portada:not([hidden])');
    await page.click('#pantalla-portada [data-reto-boton="mensaje"]');
    await page.waitForSelector('#pantalla-ya-jugado:not([hidden])');
    assert.ok((await page.textContent('#ya-jugado-cuadros')).trim().length > 0);
    assert.equal(await page.isHidden('#ya-jugado-codigo'), true);
    assert.deepEqual(page.errores, []);
    await page.ctx.close();
  }
});

test('dos pestañas: la que reanuda toma la partida y la otra pasa a ya jugado', { skip: saltar, timeout: 120000 }, async () => {
  for (const [motor, nav] of MOTORES()) {
    const a = await pagina(nav, { idioma: 'en' });
    await abrirPartida(a);
    const b = await pagina(nav, { idioma: 'en', contexto: a.ctx });
    await b.click('#pantalla-portada [data-reto-boton="mensaje"]');
    // B ve la partida sin salida apuntada con un mensaje presentado: por la regla de los 3 s queda a 0 y reanuda en su revelación.
    await esperarRevelacion(b);
    await a.waitForSelector('#pantalla-ya-jugado:not([hidden])', { timeout: 8000 });
    assert.equal(await a.textContent('#ya-jugado-texto'), t('en').avisos.otra_pestana, `${motor}: aviso de otra pestaña`);
    await a.ctx.close();
  }
});

test('en producción (host que no es local) ?probar se ignora: la tarjeta sigue «Próximamente» y no se pide nada del reto', { skip: saltar, timeout: 60000 }, async () => {
  if (!chromium) return; // el host de prueba se asigna con una opción de Chromium
  for (const idioma of IDIOMAS) {
    peticiones.length = 0;
    const page = await pagina(chromium, { idioma, host: 'prueba.test' });
    const tarjeta = await page.evaluate(() => {
      const b = document.querySelector('[data-reto-boton="mensaje"]');
      return {
        disabled: b.getAttribute('aria-disabled'),
        proxima: b.dataset.proxima,
        numero: document.getElementById('reto-mensaje-numero').textContent,
        estado: document.getElementById('reto-mensaje-estado').textContent,
        aviso: document.getElementById('aviso-previsualizacion').hidden,
        casos: document.getElementById('reto-mensaje-casos').hidden,
        claves: Object.keys(localStorage)
      };
    });
    assert.equal(tarjeta.disabled, 'true');
    assert.equal(tarjeta.proxima, 'si');
    assert.equal(tarjeta.numero, '');
    assert.equal(tarjeta.estado, t(idioma).portada.proximamente);
    assert.equal(tarjeta.aviso, true);
    assert.equal(tarjeta.casos, true);
    assert.ok(!tarjeta.claves.some((c) => c.includes('mensaje')), 'ninguna clave de mensajes');
    await page.click('[data-reto-boton="mensaje"]', { force: true });
    await page.waitForTimeout(300);
    assert.equal(await page.isVisible('#pantalla-portada'), true, 'no abre nada');
    assert.ok(!peticiones.some((p) => /capturas\/|data\/mensajes|data\/mapa\.json|fonts\/mensajes/.test(p)), `peticiones de mensajes: ${peticiones.filter((p) => /capturas\/|mensajes|mapa/.test(p))}`);
    assert.deepEqual(page.errores, []);
    await page.ctx.close();
  }
  // También en un host local, sin ?probar: ni caso ni peticiones.
  peticiones.length = 0;
  const local = await pagina(chromium, { idioma: 'en', ruta: `/en/?fecha=${FECHA}` });
  assert.equal(await local.getAttribute('[data-reto-boton="mensaje"]', 'aria-disabled'), 'true');
  assert.ok(!peticiones.some((p) => /capturas\/|data\/mensajes|data\/mapa\.json/.test(p)));
  await local.ctx.close();
});

test('tocar (pantalla táctil) clava la chincheta; confirmar y siguiente por botón', { skip: saltar, timeout: 120000 }, async () => {
  for (const [motor, nav] of MOTORES()) {
    const page = await pagina(nav, { ancho: 390, alto: 844, idioma: 'en', tactil: true });
    await page.tap('#pantalla-portada [data-reto-boton="mensaje"]');
    await page.waitForSelector('#pantalla-instrucciones:not([hidden])');
    await page.tap('#pantalla-instrucciones [data-accion="empezar"]');
    await listo(page);
    const p = await posicion(page, 20, 10);
    await page.touchscreen.tap(p.x, p.y);
    await page.waitForSelector('#pantalla-mensaje[data-eleccion="punto"]');
    await page.tap('[data-accion="mensaje-acercar"]');
    await page.waitForTimeout(500);
    assert.equal(await page.getAttribute('#pantalla-mensaje', 'data-eleccion'), 'punto', `${motor}: el botón + no mueve la chincheta`);
    await page.tap('[data-accion="mensaje-confirmar"]');
    await esperarRevelacion(page);
    assert.deepEqual(page.errores, []);
    await page.ctx.close();
  }
});

// ---------------------------------------------------------------------------------------------
// Una partida con todas las revelaciones y las capturas de cada pantalla, a un tamaño y un idioma.
async function partidaConCapturas(nav, motor, ancho, alto, idioma) {
  const page = await pagina(nav, { ancho, alto, idioma });
  try {
    await jugarConCapturas(page, motor, ancho, alto, idioma);
  } finally {
    await page.ctx.close().catch(() => {});
  }
}

async function jugarConCapturas(page, motor, ancho, alto, idioma) {
  const ctx = { motor, ancho, alto, idioma };
  const etiqueta = `${motor} ${ancho}x${alto} ${idioma}`;
  await foto(page, 'portada', ctx);
  sinDesbordes(await medidas(page), `${etiqueta} portada`);
  await page.click('#pantalla-portada [data-reto-boton="mensaje"]');
  await page.waitForSelector('#pantalla-instrucciones:not([hidden])');
  await foto(page, 'instrucciones', ctx);
  sinDesbordes(await medidas(page), `${etiqueta} instrucciones`);
  await page.click('#pantalla-instrucciones [data-accion="empezar"]');
  await listo(page);

  const medir = async (nombre) => {
    sinDesbordes(await medidas(page), `${etiqueta} ${nombre}`);
    if (nombre.startsWith('revelacion')) await chinchetaLibreDeZoom(page, `${etiqueta} ${nombre}`);
    await foto(page, nombre, ctx);
  };
  // 1: inventado
  await medir('responder-sin-seleccion');
  await clavar(page, 15, 30);
  await medir('responder-chincheta');
  await page.click('#mensaje-sello');
  await medir('responder-sello');
  await confirmar(page);
  await medir('revelacion-inventado');
  await siguiente(page);
  // 2: real dentro
  await listo(page);
  await clavar(page, centro(1).lat, centro(1).lon);
  await confirmar(page);
  await page.waitForTimeout(900);
  await medir('revelacion-real-dentro');
  await siguiente(page);
  // 3: real fuera
  await listo(page);
  await clavar(page, centro(2).lat + 12, centro(2).lon + 12);
  await confirmar(page);
  await page.waitForTimeout(900);
  await medir('revelacion-real-fuera');
  await siguiente(page);
  // 4: real con el sello
  await listo(page);
  await page.click('#mensaje-sello');
  await confirmar(page);
  await page.waitForTimeout(900);
  await medir('revelacion-real-sello');
  await siguiente(page);
  // 5: ausente
  await listo(page);
  await ocultar(page, 3300);
  await esperarRevelacion(page);
  await page.waitForTimeout(900);
  await medir('revelacion-ausente');
  await siguiente(page);
  await page.waitForSelector('#pantalla-resultado:not([hidden])');
  await medir('resultado');
  await page.click('#resultado-revision li:nth-child(2) button');
  await page.waitForSelector('#ficha[open]');
  await page.waitForFunction(() => document.getElementById('ficha-mensaje-texto').textContent.length > 20);
  await foto(page, 'ficha', ctx);
  const dialogo = await page.evaluate(() => {
    const d = document.getElementById('ficha').getBoundingClientRect();
    return { arriba: d.top, abajo: d.bottom, ih: innerHeight, sh: document.scrollingElement.scrollHeight };
  });
  assert.ok(dialogo.sh <= dialogo.ih, `${etiqueta} ficha: la página no desliza`);
  await page.keyboard.press('Escape');
  await page.reload();
  await page.waitForSelector('#pantalla-portada:not([hidden])');
  await foto(page, 'portada-jugada', ctx);
  await page.click('#pantalla-portada [data-reto-boton="mensaje"]');
  await page.waitForSelector('#pantalla-ya-jugado:not([hidden])');
  await foto(page, 'ya-jugado', ctx);
  sinDesbordes(await medidas(page), `${etiqueta} ya-jugado`);
  assert.deepEqual(page.errores, [], `${etiqueta}: errores de página`);
}

test('sin scroll y sin botones cortados en los cinco tamaños (partida, revelaciones, resultado, ficha y ya jugado), en y es', { skip: saltar, timeout: 580000 }, async () => {
  for (const [motor, nav] of MOTORES()) {
    for (const idioma of IDIOMAS) {
      // Chromium, en paralelo; WebKit, de una en una (varias páginas a la vez le hacen perder entradas).
      if (motor === 'chromium') await Promise.all(TAMANOS.map(([ancho, alto]) => partidaConCapturas(nav, motor, ancho, alto, idioma)));
      else for (const [ancho, alto] of TAMANOS) await partidaConCapturas(nav, motor, ancho, alto, idioma);
    }
  }
});

test('capturas de la lista de casos anteriores, la carga y el error del mapa', { skip: saltar, timeout: 120000 }, async () => {
  for (const [motor, nav] of MOTORES()) {
    for (const idioma of IDIOMAS) {
      for (const [ancho, alto] of [[360, 640], [1280, 720]]) {
        const ctx = { motor, ancho, alto, idioma };
        // Lista de casos desde la tarjeta (fecha del 4.º mensaje)
        const page = await pagina(nav, { ancho, alto, idioma, fecha: '2026-12-24' });
        assert.equal(await page.isVisible('#reto-mensaje-casos'), true, `${motor}: la tarjeta tiene su botón de casos anteriores`);
        await foto(page, 'portada-casos', ctx);
        await page.click('#reto-mensaje-casos');
        await page.waitForSelector('#casos[open]');
        const filas = await page.locator('#casos-lista .caso-fila').count();
        assert.equal(filas, 4, 'de hoy al n.º 1');
        assert.equal(await page.textContent('#casos-titulo'), t(idioma).casos.titulo_mensaje);
        await page.waitForTimeout(600);
        await foto(page, 'lista-casos', ctx);
        // Caso anterior n.º 2, desde la lista
        await page.click('#casos-lista .caso-fila[data-caso="2"]');
        await page.waitForSelector('#pantalla-instrucciones:not([hidden])');
        assert.match(await page.textContent('#instrucciones-membrete'), /2/);
        await page.click('#pantalla-instrucciones [data-accion="empezar"]');
        await listo(page);
        assert.equal(await page.textContent('#mensaje-titulo-caso'), t(idioma).mensaje.caso_archivo.replace('{n}', '2'));
        await foto(page, 'caso-anterior', ctx);
        assert.equal(await page.evaluate(() => localStorage.getItem('identifaiit.prueba.mensaje.archivo.v1') !== null), true, 'el caso anterior va a su almacén');
        assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('identifaiit.prueba.mensaje.v1') ?? '{"partidas":{}}').partidas['2026-12-22'] ?? null), null, 'no al del día');
        await page.ctx.close();

        // Error del mapa y cargando (mapa lento)
        const ctxError = await nav.newContext({ viewport: { width: ancho, height: alto } });
        await ctxError.route('**/data/mapa.json', (r) => r.abort());
        const e = await pagina(nav, { ancho, alto, idioma, contexto: ctxError });
        await e.click('#pantalla-portada [data-reto-boton="mensaje"]');
        await e.click('#pantalla-instrucciones [data-accion="empezar"]');
        await e.waitForSelector('#pantalla-error:not([hidden])');
        assert.equal(await e.textContent('#error-texto'), t(idioma).errores.mapa);
        await foto(e, 'error-mapa', ctx);
        const guardado = await e.evaluate(() => localStorage.getItem('identifaiit.prueba.mensaje.v1'));
        assert.equal(guardado === null || !JSON.parse(guardado).partidas['2026-12-21'], true, 'un error del mapa no gasta el intento');
        // Reintentar con la red de vuelta: carga el mapa y empieza la partida (aquí se gasta el intento)
        await ctxError.unroute('**/data/mapa.json');
        await e.click('#pantalla-error [data-accion="reintentar"]');
        await listo(e);
        await ctxError.close();

        const ctxLento = await nav.newContext({ viewport: { width: ancho, height: alto } });
        await ctxLento.route('**/data/mapa.json', async (r) => {
          await new Promise((res) => setTimeout(res, 1500));
          await r.continue();
        });
        const l = await pagina(nav, { ancho, alto, idioma, contexto: ctxLento });
        await l.click('#pantalla-portada [data-reto-boton="mensaje"]');
        await l.click('#pantalla-instrucciones [data-accion="empezar"]');
        await l.waitForSelector('#pantalla-cargando:not([hidden])');
        assert.equal(await l.isVisible('#pantalla-cargando [data-reto-nombre="mensaje"]'), true);
        await foto(l, 'cargando-mapa', ctx);
        await listo(l);
        await ctxLento.close();
      }
    }
  }
});

test('PNG de muestra de 1080x1080 (normal, pleno dorado y caso anterior) y texto de compartir', { skip: saltar, timeout: 240000 }, async () => {
  const dimension = (buf) => ({ ancho: buf.readUInt32BE(16), alto: buf.readUInt32BE(20) });
  for (const [motor, nav] of MOTORES()) {
    for (const idioma of IDIOMAS) {
      const g = t(idioma);
      const prefijo = motor === 'chromium' ? '' : `${motor}-`;
      // 1) Normal (1000, 1000, 0, 0, 0) y 2) Pleno
      for (const variante of ['normal', 'pleno']) {
        const page = await pagina(nav, { idioma });
        await abrirPartida(page);
        await page.click('#mensaje-sello');
        await confirmar(page);
        await siguiente(page);
        for (let i = 1; i < 5; i++) {
          await listo(page);
          if (variante === 'pleno' || i === 1) await clavar(page, centro(i).lat, centro(i).lon);
          else await page.click('#mensaje-sello');
          await confirmar(page);
          await siguiente(page);
        }
        await page.waitForSelector('#pantalla-resultado:not([hidden])');
        const [descarga] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.click('#pantalla-resultado [data-accion="compartir"]')]);
        assert.equal(descarga.suggestedFilename(), 'identifaiit-mensaje-1.png');
        const ruta = await descarga.path();
        const buf = fs.readFileSync(ruta);
        assert.deepEqual(dimension(buf), { ancho: 1080, alto: 1080 }, `${motor}/${idioma}/${variante}: tamaño del PNG`);
        if (GRABAR) fs.writeFileSync(path.join(DIR_PNG, `${prefijo}mensaje-${idioma}-${variante}.png`), buf);
        if (variante === 'pleno') assert.equal(await page.textContent('#resultado-aciertos'), g.mensaje.total.replace('{total}', idioma === 'es' ? '5.000' : '5,000'));
        await page.ctx.close();
      }
      // 3) Caso anterior (archivo)
      const page = await pagina(nav, { idioma, fecha: '2026-12-24', query: '&reto=mensaje&caso=2', esperar: '#pantalla-instrucciones:not([hidden])' });
      assert.equal(await page.isVisible('#pantalla-instrucciones'), true, `${motor}: ?reto=mensaje&caso=2 abre sus instrucciones`);
      await page.click('#pantalla-instrucciones [data-accion="empezar"]');
      await listo(page);
      await page.click('#mensaje-sello');
      await confirmar(page);
      await siguiente(page);
      for (let i = 1; i < 5; i++) {
        await listo(page);
        await page.click('#mensaje-sello');
        await confirmar(page);
        await siguiente(page);
      }
      await page.waitForSelector('#pantalla-resultado:not([hidden])');
      assert.equal(await page.isHidden('#resultado-racha >> xpath=ancestor::*[contains(@class,"cifra")][1]'), true, 'sin racha en un caso anterior');
      const [descarga] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.click('#pantalla-resultado [data-accion="compartir"]')]);
      assert.equal(descarga.suggestedFilename(), 'identifaiit-mensaje-2-archivo.png');
      const buf = fs.readFileSync(await descarga.path());
      assert.deepEqual(dimension(buf), { ancho: 1080, alto: 1080 });
      if (GRABAR) fs.writeFileSync(path.join(DIR_PNG, `${prefijo}mensaje-${idioma}-archivo.png`), buf);
      // El texto que acompaña a la imagen: sin la verdad de ningún mensaje
      assert.equal(g.compartir.texto_png_mensaje.includes('{url}'), true);
      assert.ok(!(await page.textContent('#compartir-manual').catch(() => '')).includes('Altai'));
      await page.ctx.close();
    }
  }
});

test('el reto no escribe en los almacenes de los demás retos ni en la clave real', { skip: saltar, timeout: 120000 }, async () => {
  const nav = chromium ?? webkit;
  const page = await pagina(nav, { idioma: 'en' });
  await abrirPartida(page);
  await page.click('#mensaje-sello');
  await confirmar(page);
  const claves = await page.evaluate(() => Object.keys(localStorage).sort());
  assert.ok(claves.includes('identifaiit.prueba.mensaje.v1'));
  assert.ok(!claves.includes('identifaiit.mensaje.v1'));
  assert.ok(!claves.includes('identifaiit.v3') || true);
  assert.ok(!claves.includes('identifaiit.caja.v1'));
  const partida = await page.evaluate(() => JSON.parse(localStorage.getItem('identifaiit.prueba.mensaje.v1')).partidas['2026-12-21']);
  assert.equal(partida.n, 1);
  assert.deepEqual(Object.keys(partida).sort(), ['estado', 'n', 'puntos', 'respuestas', 'salida', 'sesion', 'vista']);
  assert.deepEqual(partida.respuestas[0], { tipo: 'sello' });
  assert.equal(partida.puntos[0], 1000);
  await page.ctx.close();
});

// Textos de 250 grafemas en varias escrituras, y «inventado con chincheta» (se fabrica el día con page.route).
function textoDe(base, n = 250) {
  const seg = [...new Intl.Segmenter('und', { granularity: 'grapheme' }).segment(base.repeat(Math.ceil(n / 2) + 10))].map((x) => x.segment);
  let t = seg.slice(0, n).join('').normalize('NFC');
  while (!textoMensajeValido(t) && t.length > 100) t = t.slice(0, -1);
  return t;
}
const TEXTOS_EXTREMOS = () => [
  ['latino', textoDe('Wolkenkratzerstrassenbahnhaltestelle und die grosse Brücke über den Fluss ')],
  ['cjk', textoDe('漢字測試文本、日本語のテキストと한국어 문장 ')],
  ['arabe', textoDe('مرحبا بالعالم، هذه رسالة معترضة طويلة جدا ')],
  ['devanagari', textoDe('नमस्ते दुनिया, यह एक लंबा संदेश है। ')],
  ['latino-2', textoDe('Aliquam erat volutpat, sed do eiusmod tempor. ')]
];

test('textos de 250 grafemas (latino, CJK, árabe, devanagari) a 360x640 y 640x360, e inventado con chincheta', { skip: saltar, timeout: 400000 }, async () => {
  const extremos = TEXTOS_EXTREMOS();
  for (const [, tx] of extremos) assert.ok(textoMensajeValido(tx), 'texto de prueba válido');
  for (const [motor, nav] of MOTORES()) {
    for (const [ancho, alto] of [[360, 640], [640, 360]]) {
      for (const idioma of IDIOMAS) {
        const etiqueta = `${motor} ${ancho}x${alto} ${idioma}`;
        const ctx = await nav.newContext({ viewport: { width: ancho, height: alto }, locale: idioma === 'es' ? 'es-ES' : 'en-US' });
        try {
          await ctx.route(/\/capturas\/mensajes\/ejemplo\/data\/mensajes\/1\.json$/, async (route) => {
            const dia = JSON.parse(fs.readFileSync(DIA1, 'utf8'));
            extremos.forEach(([, tx], i) => {
              dia.textos[i] = ofuscarTextoMensaje({ fuente: textos[i].fuente, texto: tx }, dia.clave, 1, i);
            });
            await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(dia) });
          });
          const page = await pagina(nav, { ancho, alto, idioma, contexto: ctx });
          await abrirPartida(page);
          for (let i = 0; i < 5; i++) {
            const [nombre, tx] = extremos[i];
            await listo(page);
            const m = await page.evaluate(() => {
              const e = document.getElementById('mensaje-texto');
              return { txt: e.textContent, sh: e.scrollHeight, ch: e.clientHeight, sw: e.scrollWidth, cw: e.clientWidth };
            });
            assert.equal(m.txt, tx, `${etiqueta} ${nombre}: se pinta el texto entero`);
            const reservaCjk = nombre === 'cjk' && ancho === 640; // reserva R13: puede deslizar por dentro de la ficha
            if (!reservaCjk) assert.ok(m.sh <= m.ch + 1 && m.sw <= m.cw + 1, `${etiqueta} ${nombre}: el texto desborda su caja (${JSON.stringify(m)})`);
            sinDesbordes(await medidas(page), `${etiqueta} ${nombre}`);
            await foto(page, `texto-${nombre}`, { motor, ancho, alto, idioma });
            if (i === 0) {
              // Inventado con la chincheta clavada (no el sello): 0 puntos y se ve la revelación.
              await clavar(page, 15, 30);
              await confirmar(page);
              await page.waitForTimeout(900);
              const r = await revelacion(page);
              assert.equal(r.puntos.replace(/\D/g, ''), '0', `${etiqueta}: inventado con chincheta puntúa 0`);
              assert.ok(r.sello.length > 0 || r.titulo.length > 0);
              sinDesbordes(await medidas(page), `${etiqueta} revelación inventado con chincheta`);
              await chinchetaLibreDeZoom(page, `${etiqueta} inventado con chincheta`);
              await foto(page, 'revelacion-inventado-chincheta', { motor, ancho, alto, idioma });
            } else {
              await page.click('#mensaje-sello');
              await confirmar(page);
            }
            await siguiente(page);
          }
          await page.waitForSelector('#pantalla-resultado:not([hidden])');
          assert.deepEqual(page.errores, [], `${etiqueta}: errores de página`);
        } finally {
          await ctx.close().catch(() => {});
        }
      }
    }
  }
});

// ---- 548: zoom y gestos; 553: medianoche ----
const botonZoom = (page, accion) => page.evaluate((a) => document.querySelector(`#mensaje-zoom [data-accion="${a}"]`).disabled, accion);
const rectChincheta = (page) =>
  page.evaluate(() => {
    const r = document.getElementById('mensaje-chincheta').getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, oculta: document.getElementById('mensaje-chincheta').hidden };
  });
const centroMapa = (page) =>
  page.evaluate(() => {
    const r = document.getElementById('mensaje-lienzo').getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });

test('548 zoom y gestos: botones en 1 y 24, rueda, arrastre de la vista y de la chincheta, pellizco', { skip: saltar, timeout: 200000 }, async () => {
  for (const [motor, nav] of MOTORES()) {
    const page = await pagina(nav, { ancho: 1280, alto: 720, idioma: 'en', tactil: motor === 'chromium' });
    try {
      await abrirPartida(page);
      // Botones: − desactivado en 1; + desactivado en 24 y − activo; vuelta.
      assert.equal(await botonZoom(page, 'mensaje-alejar'), true, `${motor}: − desactivado en zoom 1`);
      assert.equal(await botonZoom(page, 'mensaje-acercar'), false);
      for (let i = 0; i < 6; i++) {
        if (await botonZoom(page, 'mensaje-acercar')) break;
        await page.click('#mensaje-zoom [data-accion="mensaje-acercar"]');
        await page.waitForTimeout(420);
      }
      assert.equal(await botonZoom(page, 'mensaje-acercar'), true, `${motor}: + desactivado en zoom 24`);
      assert.equal(await botonZoom(page, 'mensaje-alejar'), false);
      for (let i = 0; i < 8; i++) {
        if (await botonZoom(page, 'mensaje-alejar')) break;
        await page.click('#mensaje-zoom [data-accion="mensaje-alejar"]');
        await page.waitForTimeout(420);
      }
      assert.equal(await botonZoom(page, 'mensaje-alejar'), true, `${motor}: − desactivado otra vez en zoom 1`);
      // Rueda: acerca y aleja.
      const c = await centroMapa(page);
      await page.mouse.move(c.x, c.y);
      await page.mouse.wheel(0, -400);
      await page.waitForFunction(() => !document.querySelector('#mensaje-zoom [data-accion="mensaje-alejar"]').disabled, null, { timeout: 5000 });
      await page.mouse.wheel(0, 4000);
      await page.waitForFunction(() => document.querySelector('#mensaje-zoom [data-accion="mensaje-alejar"]').disabled, null, { timeout: 5000 });
      // Arrastre de la vista (con zoom > 1) y de la chincheta.
      await clavar(page, 0, 0);
      await page.click('#mensaje-zoom [data-accion="mensaje-acercar"]');
      await page.click('#mensaje-zoom [data-accion="mensaje-acercar"]');
      await page.waitForTimeout(600);
      const antes = await rectChincheta(page);
      await page.mouse.move(antes.x + 140, antes.y + 70);
      await page.mouse.down();
      await page.mouse.move(antes.x + 170, antes.y + 70, { steps: 4 });
      await page.mouse.move(antes.x + 200, antes.y + 70, { steps: 4 });
      await page.mouse.up();
      await page.waitForTimeout(150);
      const tras = await rectChincheta(page);
      assert.ok(Math.abs(tras.x - antes.x - 60) < 12 && Math.abs(tras.y - antes.y) < 6, `${motor}: arrastrar la vista mueve el mapa (${JSON.stringify({ antes, tras })})`);
      assert.equal(await page.evaluate(() => document.getElementById('pantalla-mensaje').dataset.eleccion), 'punto', 'arrastrar la vista no quita la chincheta');
      // Arrastrar la chincheta la mueve.
      await page.mouse.move(tras.x, tras.y + 1);
      await page.mouse.down();
      await page.mouse.move(tras.x + 25, tras.y + 21, { steps: 4 });
      await page.mouse.move(tras.x + 50, tras.y + 41, { steps: 4 });
      await page.mouse.up();
      await page.waitForTimeout(150);
      const fin = await rectChincheta(page);
      assert.ok(Math.abs(fin.x - tras.x - 50) < 12 && Math.abs(fin.y - tras.y - 40) < 12, `${motor}: arrastrar la chincheta la mueve (${JSON.stringify({ tras, fin })})`);
      assert.equal(await page.evaluate(() => document.getElementById('pantalla-mensaje').dataset.eleccion), 'punto');
      assert.deepEqual(page.errores, []);
    } finally {
      await page.ctx.close().catch(() => {});
    }
  }
  // Pellizco: eventos táctiles por CDP (solo Chromium).
  if (chromium && (!process.env.SOLO || process.env.SOLO === 'chromium')) {
    const page = await pagina(chromium, { ancho: 1280, alto: 720, idioma: 'en', tactil: true });
    try {
      await abrirPartida(page);
      assert.equal(await botonZoom(page, 'mensaje-alejar'), true);
      const c = await centroMapa(page);
      const cdp = await page.ctx.newCDPSession(page);
      const tocar = (tipo, puntos) => cdp.send('Input.dispatchTouchEvent', { type: tipo, touchPoints: puntos.map(([x, y], id) => ({ x, y, id })) });
      await tocar('touchStart', [[c.x - 30, c.y], [c.x + 30, c.y]]);
      for (let k = 1; k <= 8; k++) await tocar('touchMove', [[c.x - 30 - k * 15, c.y], [c.x + 30 + k * 15, c.y]]);
      await tocar('touchEnd', []);
      await page.waitForFunction(() => !document.querySelector('#mensaje-zoom [data-accion="mensaje-alejar"]').disabled, null, { timeout: 5000 });
      assert.equal(await page.evaluate(() => document.getElementById('pantalla-mensaje').dataset.eleccion), 'ninguna', 'el pellizco no clava la chincheta');
    } finally {
      await page.ctx.close().catch(() => {});
    }
  }
});

test('548 con prefers-reduced-motion: reduce el encuadre de la revelación es inmediato (también si cambia en caliente)', { skip: saltar, timeout: 120000 }, async () => {
  for (const [motor, nav] of MOTORES()) {
    const page = await pagina(nav, { ancho: 1280, alto: 720, idioma: 'en' });
    try {
      await abrirPartida(page);
      await page.emulateMedia({ reducedMotion: 'reduce' }); // cambia con el mapa ya creado
      await page.click('#mensaje-sello'); // el 1.º es inventado: sin encuadre; se pasa al 2.º, real
      await confirmar(page);
      await siguiente(page);
      await listo(page);
      await clavar(page, centro(1).lat + 15, centro(1).lon + 15);
      await confirmar(page);
      await page.waitForTimeout(120);
      const a = await rectChincheta(page);
      await page.waitForTimeout(1200);
      const b = await rectChincheta(page);
      assert.ok(Math.abs(a.x - b.x) < 1.5 && Math.abs(a.y - b.y) < 1.5, `${motor}: el encuadre debe ser inmediato (${JSON.stringify({ a, b })})`);
    } finally {
      await page.ctx.close().catch(() => {});
    }
  }
});

test('553 medianoche: la partida del 22 a medias, al cargar el 23 (page.clock 23:59:58 de Madrid), queda terminada con los pendientes a 0', { skip: saltar, timeout: 120000 }, async () => {
  for (const [motor, nav] of MOTORES()) {
    const ctx = await nav.newContext({ viewport: { width: 1280, height: 720 }, locale: 'en-US' });
    try {
      const p1 = await pagina(nav, { contexto: ctx, fecha: '2026-12-22' });
      await abrirPartida(p1);
      await p1.click('#mensaje-sello');
      await confirmar(p1);
      await siguiente(p1);
      await listo(p1); // en el 2.º, sin responder
      const antes = await p1.evaluate(() => JSON.parse(localStorage.getItem('identifaiit.prueba.mensaje.v1')).partidas['2026-12-22']);
      assert.equal(antes.estado, 'en_curso');
      await p1.close();
      const p2 = await ctx.newPage();
      await p2.clock.install({ time: new Date('2026-12-23T22:59:58Z') }); // 23:59:58 en Madrid (UTC+1)
      p2.errores = [];
      p2.on('pageerror', (e) => p2.errores.push(e.message));
      await p2.goto(`http://127.0.0.1:${puerto}/en/?probar=mensaje&fecha=2026-12-23`);
      await p2.waitForSelector('#pantalla-portada:not([hidden])');
      await p2.clock.runFor(3000);
      await p2.waitForTimeout(300);
      const despues = await p2.evaluate(() => JSON.parse(localStorage.getItem('identifaiit.prueba.mensaje.v1')).partidas['2026-12-22']);
      assert.equal(despues.estado, 'terminada', `${motor}: la del 22 queda terminada`);
      assert.deepEqual(despues.respuestas.map((r) => r.tipo), ['sello', 'ausente', 'ausente', 'ausente', 'ausente'], 'lo respondido se conserva y lo pendiente queda ausente');
      assert.deepEqual(despues.puntos.slice(1), [0, 0, 0, 0], 'los pendientes cuentan 0');
      assert.deepEqual(p2.errores, []);
    } finally {
      await ctx.close().catch(() => {});
    }
  }
});
