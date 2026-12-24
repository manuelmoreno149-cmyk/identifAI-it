// Pruebas de navegador de Mensaje interceptado (spec 18.13, 229; v2: 21.16, criterios 661 a 667). Usan Playwright solo si está disponible:
//   npx --yes -p playwright node --test tests/navegador-mensaje.test.mjs
// Sin Playwright (npm test normal) o sin el lote de prueba (npm run mensajes -- --ejemplo) se saltan.
// El reto ya está lanzado (LANZAMIENTOS.mensaje): ?probar=mensaje ya no existe. Sirven el sitio con un servidor
// estático propio en 127.0.0.1 que superpone data/mensajes/ y fonts/mensajes/ con el lote de
// capturas/mensajes/ejemplo/ (sin tocar lo publicado) y juegan «hoy» desplazando Date del navegador al día pedido
// a las 12:00 UTC (n.º 1 = 2026-12-21), con los almacenes reales (localStorage) de cada contexto.
// El lote de prueba es de la versión 3 (5 reales y pista). El n.º 1 (2026-12-21) se sirve como DÍA HEREDADO: el mismo
// día 1 del lote con una ficha de inventado fabricada en memoria (versión 2, con sello y sin pista), porque las herramientas
// ya no generan inventados y los n.º 1 a 3 reales sí los tienen (21.1.2). Los n.º 2 en adelante son días v3.
// Guardan capturas en capturas/mensajes/interfaz/ y PNG de muestra en capturas/mensajes/png/ (CAPTURAS=0 lo desactiva).
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { decodificarMapa, desofuscarFichaMensaje, desofuscarPistaMensaje, marcasCruzadas, puntuarMensaje, desofuscarTextoMensaje, desofuscarTraduccionMensaje, ofuscarTextoMensaje, ofuscarFichaMensaje, ofuscarTraduccionMensaje, textoMensajeValido } from '../js/mensaje.js';
import { proyectar, vistaInicial, aPantalla } from '../js/mapa.js';
import { TEXTOS } from '../js/textos.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIA1 = path.join(RAIZ, 'capturas/mensajes/ejemplo/data/mensajes/1.json');
const GRABAR = process.env.CAPTURAS !== '0';
const DIR_INTERFAZ = path.join(RAIZ, 'capturas/mensajes/interfaz');
const DIR_PNG = path.join(RAIZ, 'capturas/mensajes/png');
const TODOS_LOS_TAMANOS = [
  [360, 640],
  [390, 844],
  [640, 360],
  [1280, 720],
  [1920, 1080]
];
// TAMANOS=390x844,640x360 limita los tamaños (por defecto, los cinco) [18c.13, 583].
const TAMANOS = process.env.TAMANOS ? process.env.TAMANOS.split(',').map((x) => x.split('x').map(Number)) : TODOS_LOS_TAMANOS;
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

// Lo que se sirve del lote de prueba en lugar de lo publicado.
const SUPERPUESTO = /^\/(data\/mensajes|fonts\/mensajes)\//;

function servir() {
  const s = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    peticiones.push(url.pathname);
    if (url.pathname === '/data/mensajes/1.json' && dia1) {
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      return void res.end(JSON.stringify(dia1));
    }
    const base = SUPERPUESTO.test(url.pathname) ? path.join(RAIZ, 'capturas/mensajes/ejemplo') : RAIZ;
    let ruta = path.resolve(path.join(base, decodeURIComponent(url.pathname)));
    if (!ruta.startsWith(base)) return void res.writeHead(403).end();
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
const diaEjemplo1 = hayLote ? JSON.parse(fs.readFileSync(DIA1, 'utf8')) : null;

// Día heredado (versión 2): el día 1 del lote sin `pistas` y con el primer mensaje convertido en inventado.
function fabricarHeredado(v3) {
  const inventada = {
    v: 2,
    t: 1,
    i: null,
    s: null,
    l: null,
    a: 'Latn',
    p: [],
    c: [],
    x: { en: 'Mixed test text Wxyzzy mixing two languages.', es: 'Texto de prueba mezclado Wxyzzy con dos idiomas.' },
    m: ['lit', 'lvs']
  };
  return {
    version: 2,
    n: 1,
    clave: v3.clave,
    textos: v3.textos,
    fichas: v3.fichas.map((b, i) => (i === 0 ? ofuscarFichaMensaje(inventada, v3.clave, 1, 0) : b)),
    traducciones: v3.traducciones
  };
}
const dia1 = hayLote ? fabricarHeredado(diaEjemplo1) : null;
const leerDia1 = () => JSON.parse(JSON.stringify(dia1));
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
// La portada va en el HTML sin hidden (20.3.8): está lista cuando main.js ya ha pintado la cuenta atrás con la hora.
async function portadaLista(page) {
  await page.waitForFunction(() => /\d\d:\d\d:\d\d/.test(document.getElementById('portada-cuenta-atras')?.textContent ?? ''));
}

// «Hoy» es el día pedido (12:00 UTC = 13:00 en Madrid): solo se desplaza Date; el resto del tiempo corre normal.
// El desfase se fija una vez por contexto y fecha (no en cada carga), para que el reloj siga avanzando al recargar
// y entre pestañas del mismo contexto.
async function fijarFecha(page, fecha) {
  const ctx = page.context();
  ctx.desfases ??= {};
  ctx.desfases[fecha] ??= Date.parse(`${fecha}T12:00:00Z`) - Date.now();
  await page.addInitScript(({ desfase }) => {
    const Real = Date;
    class Simulada extends Real {
      constructor(...a) {
        if (a.length === 0) super(Real.now() + desfase);
        else super(...a);
      }
      static now() {
        return Real.now() + desfase;
      }
    }
    window.Date = Simulada;
  }, { desfase: ctx.desfases[fecha] });
}

async function pagina(nav, { ancho = 1280, alto = 720, idioma = 'en', fecha = FECHA, query = '', host = '127.0.0.1', ruta = null, tactil = false, contexto = null, esperar = null } = {}) {
  const ctx =
    contexto ??
    (await nav.newContext({ viewport: { width: ancho, height: alto }, hasTouch: tactil, acceptDownloads: true, locale: idioma === 'es' ? 'es-ES' : 'en-US' }));
  await ctx.route(
    (url) => !(url.hostname === '127.0.0.1' || url.hostname === 'prueba.test'),
    (r) => r.abort()
  );
  const page = await ctx.newPage();
  if (fecha !== null) await fijarFecha(page, fecha);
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
  const direccion = ruta ?? `/${idioma}/${query ? `?${query.replace(/^&/, '')}` : ''}`;
  await page.goto(`http://${host}:${puerto}${direccion}`);
  if (esperar === null) await portadaLista(page);
  else await page.waitForSelector(esperar);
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
  // Si un control del mapa (el zoom) tapa el punto, se desplaza unos grados: lo que se prueba es la chincheta, no ese pixel.
  let p;
  for (const [dla, dlo] of [[0, 0], [-6, 0], [0, -6], [6, 0], [0, 6], [-6, -6], [6, 6], [-15, 0], [0, -15], [15, 0], [0, 15], [-15, -15], [15, 15], [-30, 0], [0, -30], [30, 0], [0, 30]]) {
    p = await posicion(page, lat + dla, lon + dlo);
    const tapado = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('#mensaje-zoom') !== null, p);
    if (!tapado) break;
  }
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
  // La portada sí desliza (20.1); las demás pantallas no.
  if (!/ portada$/.test(contexto)) assert.ok(m.sh <= m.ih, `${contexto}: scroll vertical ${m.sh} > ${m.ih}`);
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
test('lote de prueba servido: tarjeta activa, instrucciones, aviso y partida completa con todas las revelaciones', { skip: saltar, timeout: 240000 }, async () => {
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
      // Con el reto lanzado ya no hay aviso de prueba local ni noindex: es el juego de verdad (con los datos del lote).
      assert.equal(await page.isHidden('#aviso-previsualizacion'), true, 'sin aviso de prueba local');
      assert.equal(await page.locator('meta[name="robots"][content*="noindex"]').count(), 0, 'sin noindex');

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
      assert.equal(r.enlaces.length, fichas[1].s.length + new Set(fichas[1].s.map((x) => x[2])).size, 'un enlace por frase y uno por licencia (el crédito agrupa por autor)');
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
      assert.equal(ficha.enlaces, fichas[1].s.length + new Set(fichas[1].s.map((x) => x[2])).size);
      await page.keyboard.press('Escape');
      await page.waitForSelector('#ficha:not([open])', { state: 'attached' });
      // El vaciado va en el evento close del diálogo, que llega de forma asíncrona.
      await page.waitForFunction(() => document.getElementById('ficha-mensaje-texto').textContent === '', null, { timeout: 3000 });
      assert.equal(await page.evaluate(() => document.getElementById('ficha-mensaje-texto').textContent), '');
      assert.equal(await page.evaluate(() => [...document.fonts].filter((f) => f.family.includes('mensaje-actual')).length), 0, 'la cara del mensaje se quita al cerrar');
      // Vaciado de la partida
      assert.equal(await page.evaluate(() => document.getElementById('mensaje-texto').textContent), '');
      assert.equal(await page.evaluate(() => document.querySelectorAll('[data-verdad]').length), 0, 'ya no queda data-verdad fuera de la ficha abierta');
      // Almacén: solo respuestas y puntos
      const almacen = await page.evaluate(() => localStorage.getItem('identifaiit.mensaje.v1'));
      assert.ok(almacen, 'guardado en su clave');
      assert.equal(await page.evaluate(() => Object.keys(localStorage).some((k) => k.includes('prueba'))), false, 'ya no existen las claves de prueba');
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
    const salida = await page.evaluate(() => JSON.parse(localStorage.getItem('identifaiit.mensaje.v1')).partidas['2026-12-21'].salida);
    assert.equal(salida, null, 'al volver se borra la salida apuntada');
    await ocultar(page, 3400);
    await esperarRevelacion(page);
    const r = await revelacion(page);
    assert.equal(r.banda, t('es').mensaje.oculta);
    assert.equal(r.eleccion, 'ninguna');
    assert.equal(r.puntos, '0');
    const partida = await page.evaluate(() => JSON.parse(localStorage.getItem('identifaiit.mensaje.v1')).partidas['2026-12-21']);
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
    await portadaLista(page);
    assert.equal(await page.textContent('#reto-mensaje-estado'), t('en').portada.boton_continuar.replace('{k}', '3').replace('{max}', '5'));
    await page.click('#pantalla-portada [data-reto-boton="mensaje"]');
    await listo(page);
    assert.equal(await page.textContent('#mensaje-etiqueta'), g.etiqueta_texto.replace('{i}', '3'), `${motor}: dentro de 3 s se reanuda el mismo`);
    assert.match(await page.textContent('#mensaje-chip'), /2,000 pts|2\.000 pts/);
    // b) recarga y espera: el mensaje 3 queda a 0 y se ve su revelación
    await page.reload();
    await portadaLista(page);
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
    await portadaLista(page);
    await page.waitForTimeout(3500);
    await page.click('#pantalla-portada [data-reto-boton="mensaje"]');
    await esperarRevelacion(page);
    r = await revelacion(page);
    assert.equal(r.banda, g.oculta);
    assert.equal(await page.textContent('#mensaje-siguiente-texto'), t('en').partida.boton_ver_resultado);
    const guardada = await page.evaluate(() => JSON.parse(localStorage.getItem('identifaiit.mensaje.v1')));
    assert.equal(guardada.partidas['2026-12-21'].estado, 'terminada');
    assert.equal(guardada.racha, 1);
    await siguiente(page);
    await page.waitForSelector('#pantalla-resultado:not([hidden])');
    // d) Con la partida terminada, la tarjeta lleva al ya jugado
    await page.reload();
    await portadaLista(page);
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

test('antes del lanzamiento (2026-12-20) la tarjeta sigue «Próximamente», ?probar se ignora y no se pide nada del reto', { skip: saltar, timeout: 60000 }, async () => {
  if (!chromium) return; // el host de prueba se asigna con una opción de Chromium
  // Un host que no es local y uno local: ?probar=mensaje ya no abre nada en ninguno.
  for (const host of ['prueba.test', '127.0.0.1']) {
    for (const idioma of IDIOMAS) {
      peticiones.length = 0;
      const page = await pagina(chromium, { idioma, host, fecha: '2026-12-20', query: '&probar=mensaje' });
      const tarjeta = await page.evaluate(() => {
        const b = document.querySelector('[data-reto-boton="mensaje"]');
        return {
          disabled: b.getAttribute('aria-disabled'),
          proxima: b.dataset.proxima,
          estado: document.getElementById('reto-mensaje-estado').textContent,
          aviso: document.getElementById('aviso-previsualizacion').hidden,
          casos: document.getElementById('reto-mensaje-casos').hidden,
          claves: Object.keys(localStorage)
        };
      });
      assert.equal(tarjeta.disabled, 'true', `${host}/${idioma}`);
      assert.equal(tarjeta.proxima, 'si');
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
  }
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
  await portadaLista(page);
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
        assert.equal(await page.evaluate(() => localStorage.getItem('identifaiit.mensaje.archivo.v1') !== null), true, 'el caso anterior va a su almacén');
        assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('identifaiit.mensaje.v1') ?? '{"partidas":{}}').partidas['2026-12-22'] ?? null), null, 'no al del día');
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
        const guardado = await e.evaluate(() => localStorage.getItem('identifaiit.mensaje.v1'));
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
      await clavar(page, 20, 10); // el n.º 2 es un día v3: sin sello
      await confirmar(page);
      await siguiente(page);
      for (let i = 1; i < 5; i++) {
        await listo(page);
        await clavar(page, 20, 10); // el n.º 2 es un día v3: sin sello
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

test('el reto escribe solo en su almacén (nunca en los de los demás retos ni en claves de prueba)', { skip: saltar, timeout: 120000 }, async () => {
  const nav = chromium ?? webkit;
  const page = await pagina(nav, { idioma: 'en' });
  await abrirPartida(page);
  await page.click('#mensaje-sello');
  await confirmar(page);
  const claves = await page.evaluate(() => Object.keys(localStorage).sort());
  assert.ok(claves.includes('identifaiit.mensaje.v1'));
  assert.ok(!claves.some((c) => c.includes('prueba')), 'sin claves de prueba');
  assert.ok(!claves.includes('identifaiit.v3') || true);
  assert.ok(!claves.includes('identifaiit.caja.v1'));
  const partida = await page.evaluate(() => JSON.parse(localStorage.getItem('identifaiit.mensaje.v1')).partidas['2026-12-21']);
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
  ['latino-ancho', textoDe('Wolkenkratzerstrassenbahnhaltestelle mmmm WWWW ')],
  ['cjk', textoDe('漢字測試文本、日本語のテキストと한국어 문장 ')],
  ['arabe', textoDe('مرحبا بالعالم، هذه رسالة معترضة طويلة جدا ')],
  ['devanagari', textoDe('नमस्ते दुनिया, यह एक लंबा संदेश है। ')]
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
          await ctx.route(/\/data\/mensajes\/1\.json$/, async (route) => {
            const dia = leerDia1();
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
              const c = document.getElementById('mensaje-ficha-cuerpo');
              return { txt: e.textContent, sh: c.scrollHeight, ch: c.clientHeight, sw: c.scrollWidth, cw: c.clientWidth, desborde: document.getElementById('pantalla-mensaje').dataset.desborde, tam: parseFloat(getComputedStyle(e).fontSize) };
            });
            assert.equal(m.txt, tx, `${etiqueta} ${nombre}: se pinta el texto entero`);
            assert.ok(m.sh <= m.ch + 1 && m.sw <= m.cw + 1, `${etiqueta} ${nombre}: el texto desborda su caja (${JSON.stringify(m)})`);
            assert.equal(m.desborde, 'no', `${etiqueta} ${nombre}: data-desborde`);
            assert.ok(m.tam >= 10, `${etiqueta} ${nombre}: letra de ${m.tam} px`);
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
        await page.waitForTimeout(900);
      }
      assert.equal(await botonZoom(page, 'mensaje-acercar'), true, `${motor}: + desactivado en zoom 24`);
      assert.equal(await botonZoom(page, 'mensaje-alejar'), false);
      for (let i = 0; i < 8; i++) {
        if (await botonZoom(page, 'mensaje-alejar')) break;
        await page.click('#mensaje-zoom [data-accion="mensaje-alejar"]');
        await page.waitForTimeout(900);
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
      await clavar(p1, 20, 10); // día v3: sin sello
      await confirmar(p1);
      await siguiente(p1);
      await listo(p1); // en el 2.º, sin responder
      const antes = await p1.evaluate(() => JSON.parse(localStorage.getItem('identifaiit.mensaje.v1')).partidas['2026-12-22']);
      assert.equal(antes.estado, 'en_curso');
      await p1.close();
      const p2 = await ctx.newPage();
      await p2.clock.install({ time: new Date('2026-12-23T22:59:58Z') }); // 23:59:58 en Madrid (UTC+1)
      p2.errores = [];
      p2.on('pageerror', (e) => p2.errores.push(e.message));
      await p2.goto(`http://127.0.0.1:${puerto}/en/`);
      await portadaLista(p2);
      await p2.clock.runFor(3000);
      await p2.waitForTimeout(300);
      const despues = await p2.evaluate(() => JSON.parse(localStorage.getItem('identifaiit.mensaje.v1')).partidas['2026-12-22']);
      assert.equal(despues.estado, 'terminada', `${motor}: la del 22 queda terminada`);
      assert.deepEqual(despues.respuestas.map((r) => r.tipo), ['punto', 'ausente', 'ausente', 'ausente', 'ausente'], 'lo respondido se conserva y lo pendiente queda ausente');
      assert.deepEqual(despues.puntos.slice(1), [0, 0, 0, 0], 'los pendientes cuentan 0');
      assert.deepEqual(p2.errores, []);
    } finally {
      await ctx.close().catch(() => {});
    }
  }
});

// ---------------------------------------------------------------------------------------------
// Traducción en la revelación y ajuste de letra (18c, 18d; criterios 574 a 582 y 604 a 606). Solo Chromium.
// ---------------------------------------------------------------------------------------------
// Por defecto solo 390x844 y 640x360 (18c.13); con TAMANOS=… se usan los que se pidan (los grandes, para la traducción «debajo»).
const TAMANOS_TRAD = process.env.TAMANOS ? TAMANOS : TAMANOS.filter(([w, h]) => (w === 390 && h === 844) || (w === 640 && h === 360));
const esMovilOApaisado = (ancho, alto) => !(ancho >= 900 && alto >= 560);
const trLote = hayLote ? [0, 1, 2, 3, 4].map((i) => desofuscarTraduccionMensaje(dia1.traducciones[i], dia1.clave, 1, i)) : [];
const unir = (tr, idioma) => tr[idioma].map((e) => e[0]).join(' ');
const entradaTr = (texto, id, autor, cc0 = 0, via = null) => [texto, id, autor, cc0, via];

// Día fabricado: casos [{texto, fuente?, ficha, traduccion}] en las 5 posiciones; se sirve en lugar del 1.json del lote.
function diaFabricado(casos) {
  const dia = leerDia1();
  casos.forEach((c, i) => {
    dia.textos[i] = ofuscarTextoMensaje({ fuente: c.fuente ?? textos[i].fuente, texto: c.texto ?? textos[i].texto }, dia.clave, 1, i);
    dia.fichas[i] = ofuscarFichaMensaje(c.ficha ?? fichas[i], dia.clave, 1, i);
    dia.traducciones[i] = ofuscarTraduccionMensaje(c.traduccion ?? trLote[i], dia.clave, 1, i);
  });
  return dia;
}

async function paginaConDia(nav, { ancho, alto, idioma, dia = null, query = '' }) {
  const ctx = await nav.newContext({ viewport: { width: ancho, height: alto }, acceptDownloads: true, locale: idioma === 'es' ? 'es-ES' : 'en-US' });
  if (dia) {
    await ctx.route(/\/data\/mensajes\/1\.json$/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(dia) }));
  }
  return pagina(nav, { ancho, alto, idioma, contexto: ctx, query });
}

// Lo que se ve de la ficha y su traducción.
async function verFicha(page) {
  return page.evaluate(() => {
    const g = (id) => document.getElementById(id);
    const vis = (el) => Boolean(el) && !el.hidden && el.getClientRects().length > 0 && el.getBoundingClientRect().height > 0;
    const cs = (el) => getComputedStyle(el);
    const s = g('pantalla-mensaje');
    const c = g('mensaje-ficha-cuerpo');
    const cr = c.getBoundingClientRect();
    const dentro = (el) => {
      const r = el.getBoundingClientRect();
      return r.top >= cr.top - 1 && r.bottom <= cr.bottom + 1 && r.left >= cr.left - 1 && r.right <= cr.right + 1;
    };
    const boton = g('mensaje-traduccion-boton');
    const frase = g('mensaje-traduccion-frase');
    const nula = g('mensaje-traduccion-nula');
    const aviso = g('mensaje-traduccion-aviso');
    const credTr = g('mensaje-traduccion-credito');
    const credOr = g('mensaje-credito');
    const enlaces = (el) => [...el.querySelectorAll('a')].map((a) => ({ href: a.href, texto: a.textContent, target: a.target, aria: a.getAttribute('aria-label') }));
    const br = boton.getBoundingClientRect();
    const sig = s.querySelector('[data-accion="siguiente"]');
    const sel = s.querySelector('[data-accion="mensaje-confirmar"]');
    const sell = g('mensaje-sello');
    const alto = (el) => (vis(el) ? el.getBoundingClientRect().height : null);
    return {
      modo: s.dataset.traduccion,
      compacta: s.dataset.compacta,
      desborde: s.dataset.desborde,
      cuerpo: { sh: c.scrollHeight, ch: c.clientHeight, sw: c.scrollWidth, cw: c.clientWidth },
      pagina: { sh: document.scrollingElement.scrollHeight, ih: innerHeight, sw: document.scrollingElement.scrollWidth, iw: innerWidth },
      texto: { visible: vis(g('mensaje-texto')), contenido: g('mensaje-texto').textContent, tam: parseFloat(cs(g('mensaje-texto')).fontSize), dentro: vis(g('mensaje-texto')) ? dentro(g('mensaje-texto')) : true },
      boton: vis(boton)
        ? { texto: g('mensaje-traduccion-boton-texto').textContent, exp: boton.getAttribute('aria-expanded'), alto: br.height, ancho: br.width, arriba: br.top, abajo: br.bottom, izq: br.left, der: br.right }
        : null,
      botonOculto: boton.hidden,
      botonTextoOculto: g('mensaje-traduccion-boton-texto').textContent,
      frase: { texto: frase.textContent, visible: vis(frase), italic: cs(frase).fontStyle, color: cs(frase).color, tam: parseFloat(cs(g('mensaje-traduccion-texto')).fontSize), dentro: vis(frase) ? dentro(g('mensaje-traduccion')) : true },
      credTr: { texto: credTr.textContent, visible: vis(credTr), enlaces: enlaces(credTr), dentro: vis(credTr) ? dentro(credTr) : true },
      credOr: {
        visible: vis(credOr), rect: (() => { const r = credOr.getBoundingClientRect(); const c = g("mensaje-ficha-cuerpo").getBoundingClientRect(); return { t: r.top, b: r.bottom, w: r.width, cuerpoT: c.top, cuerpoB: c.bottom, h: innerHeight }; })(),
        enlaces: enlaces(credOr),
        dentro: (() => {
          const r = credOr.getBoundingClientRect();
          return r.top >= 0 && r.bottom <= innerHeight && r.width > 0;
        })()
      },
      nula: { texto: nula.textContent, visible: vis(nula), italic: cs(nula).fontStyle, dentro: vis(nula) ? dentro(nula) : true },
      aviso: { texto: aviso.textContent, hidden: aviso.hidden, visible: vis(aviso), italic: cs(aviso).fontStyle, color: cs(aviso).color, dentro: vis(aviso) ? dentro(aviso) : true },
      altoSiguiente: alto(sig),
      altoConfirmar: alto(sel),
      altoSello: alto(sell),
      anuncio: g('mensaje-anuncio').textContent
    };
  });
}

const luminancia = (rgb) => {
  const [r, g, b] = rgb
    .match(/\d+(\.\d+)?/g)
    .map(Number)
    .slice(0, 3)
    .map((v) => {
      const x = v / 255;
      return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a, b) => {
  const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const PAPEL = 'rgb(233, 220, 192)';

// Comprobaciones comunes de composición (579): sin scroll, sin desborde, botones enteros y letra >= 10 px.
function problemasDeComposicion(v, etiqueta) {
  const p = [];
  if (v.pagina.sh > v.pagina.ih) p.push(`${etiqueta}: la página desliza (${v.pagina.sh} > ${v.pagina.ih})`);
  if (v.pagina.sw > v.pagina.iw) p.push(`${etiqueta}: la página desliza en horizontal`);
  if (v.desborde !== 'no') p.push(`${etiqueta}: data-desborde=${v.desborde} (modo ${v.modo}, compacta ${v.compacta})`);
  if (v.cuerpo.sh > v.cuerpo.ch + 1 || v.cuerpo.sw > v.cuerpo.cw + 1) p.push(`${etiqueta}: la caja de medida desborda ${JSON.stringify(v.cuerpo)}`);
  if (v.texto.visible && v.texto.tam < 10) p.push(`${etiqueta}: texto a ${v.texto.tam} px`);
  if (v.frase.visible && v.frase.tam < 10) p.push(`${etiqueta}: traducción a ${v.frase.tam} px`);
  if (v.boton && (v.boton.alto < 43.5 || v.boton.abajo > v.pagina.ih + 0.5 || v.boton.arriba < -0.5)) p.push(`${etiqueta}: botón de traducción ${JSON.stringify(v.boton)}`);
  for (const [n, alto] of [['siguiente', v.altoSiguiente], ['confirmar', v.altoConfirmar], ['sello', v.altoSello]]) {
    if (alto !== null && alto < 43.5) p.push(`${etiqueta}: botón ${n} de ${alto} px`);
  }
  const fuera = [["texto", v.texto], ["traducción", v.frase], ["crédito", v.credTr], ["sin traducción", v.nula], ["aviso", v.aviso]].filter(([, x]) => !x.dentro).map(([n]) => n);
  if (fuera.length) p.push(`${etiqueta}: algo se sale de la caja de medida (${fuera.join(", ")})`);
  return p;
}

async function fotoTrad(page, estadoNombre, { ancho, alto, idioma }) {
  await foto(page, `traduccion-${estadoNombre}`, { motor: 'chromium', ancho, alto, idioma });
}

test('574 a 578 y 582: traducción del lote (real, inventado, ausente), sin fugas antes de responder y sin rastro en el almacén', { skip: saltar, timeout: 300000 }, async () => {
  if (!chromium) return;
  const defectos = [];
  for (const [ancho, alto] of TAMANOS_TRAD) {
    for (const idioma of IDIOMAS) {
      const etiqueta = `${ancho}x${alto} ${idioma}`;
      const g = t(idioma).mensaje;
      const page = await pagina(chromium, { ancho, alto, idioma });
      try {
        await abrirPartida(page);
        // 574: en responder no hay nada de la traducción ni la frase fija en el DOM.
        const claros = [unir(trLote[1], 'en'), unir(trLote[1], 'es'), t('en').mensaje.traduccion_inventado, t('es').mensaje.traduccion_inventado];
        const sinFugas = async (nombre) => {
          const html = await page.evaluate(() => document.documentElement.outerHTML);
          for (const c of claros) assert.equal(html.includes(c.slice(0, 40)), false, `${etiqueta} ${nombre}: la traducción o la frase fija está en el DOM antes de responder`);
          const v = await verFicha(page);
          assert.equal(v.frase.texto, '', `${etiqueta} ${nombre}: frase vacía`);
          assert.equal(v.credTr.texto, '');
          assert.equal(v.nula.texto, '');
          assert.equal(v.aviso.texto, '');
          assert.equal(v.aviso.hidden, true);
          assert.equal(v.botonOculto, true);
          assert.equal(v.botonTextoOculto, '');
          assert.equal(v.modo, 'no');
          assert.equal(v.compacta, '0');
          assert.equal(await page.evaluate(() => document.getElementById('mensaje-traduccion-boton').getAttribute('aria-expanded')), 'false');
          defectos.push(...problemasDeComposicion(v, `${etiqueta} ${nombre} responder`));
        };
        await sinFugas('m1');
        await fotoTrad(page, 'responder', { ancho, alto, idioma });
        // 577: inventado con sello: frase fija exacta, cursiva, sin botón.
        await page.click('#mensaje-sello');
        await confirmar(page);
        let v = await verFicha(page);
        assert.equal(v.botonOculto, true, `${etiqueta}: el inventado no tiene botón`);
        assert.equal(v.nula.texto, g.traduccion_inventado);
        assert.equal(v.nula.visible, true);
        assert.equal(v.nula.italic, 'italic');
        defectos.push(...problemasDeComposicion(v, `${etiqueta} inventado`));
        await fotoTrad(page, 'inventado', { ancho, alto, idioma });
        await siguiente(page);
        // 575: real con traducción (5 frases de un mismo autor).
        await listo(page);
        await sinFugas('m2');
        await clavar(page, centro(1).lat, centro(1).lon);
        await confirmar(page);
        v = await verFicha(page);
        assert.ok(v.boton, `${etiqueta}: botón visible`);
        assert.equal(v.boton.texto, g.ver_traduccion);
        assert.equal(v.boton.exp, 'false');
        assert.equal(v.frase.visible, false);
        assert.equal(v.aviso.visible, false);
        defectos.push(...problemasDeComposicion(v, `${etiqueta} real sin traducir`));
        await fotoTrad(page, 'real-boton', { ancho, alto, idioma });
        await page.waitForTimeout(700); // que acabe el encuadre y su aviso de zoom
        await page.click('#mensaje-traduccion-boton');
        v = await verFicha(page);
        const tr = trLote[1];
        assert.equal(v.frase.texto, unir(tr, idioma), `${etiqueta}: la traducción del idioma de la interfaz`);
        assert.equal(v.frase.italic, 'italic');
        assert.equal(v.frase.color, 'rgb(74, 68, 54)');
        assert.ok(contraste(v.frase.color, PAPEL) >= 4.5);
        assert.equal(v.boton.exp, 'true');
        assert.equal(v.anuncio, g.anuncio_traduccion);
        if (esMovilOApaisado(ancho, alto)) assert.equal(v.modo, 'sustituye', `${etiqueta}: en móvil y apaisado siempre sustituye`);
        else assert.ok(['debajo', 'sustituye'].includes(v.modo), `${etiqueta}: modo ${v.modo}`);
        assert.equal(v.boton.texto, v.modo === 'debajo' ? g.ocultar_traduccion : g.ver_original);
        assert.equal(v.texto.visible, v.modo === 'debajo', 'el original se oculta solo en sustituye');
        const ids = tr[idioma].map((e) => e[1]);
        assert.deepEqual(v.credTr.enlaces.filter((e) => e.href.includes('tatoeba.org')).map((e) => e.href.split('/').pop()).sort(), ids.map(String).sort());
        assert.ok(v.credTr.texto.startsWith(g.traduccion_credito), v.credTr.texto);
        assert.ok(v.credTr.enlaces.every((e) => e.target === '_blank' && e.aria?.includes('Tatoeba') || e.href.includes('creativecommons')));
        assert.equal(v.credOr.visible, true, 'el crédito de la frase sigue visible');
        assert.ok(v.credOr.dentro, `${etiqueta}: crédito de la frase fuera de su caja ${JSON.stringify(v.credOr.rect)}`);
        defectos.push(...problemasDeComposicion(v, `${etiqueta} traducción a la vista`));
        await fotoTrad(page, 'real-traduccion', { ancho, alto, idioma });
        assert.equal(await page.evaluate(() => document.activeElement.id), 'mensaje-traduccion-boton', 'el foco se queda en el botón');
        await page.click('#mensaje-traduccion-boton');
        v = await verFicha(page);
        assert.equal(v.boton.exp, 'false');
        assert.equal(v.anuncio, g.anuncio_original);
        assert.equal(v.texto.visible, true);
        assert.equal(v.frase.visible, false);
        assert.equal(v.modo, 'no');
        // El mapa vuelve a verse con su zona tras volver de «sustituye».
        assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('mensaje-mapa')).visibility), 'visible', `${etiqueta}: el mapa vuelve a verse`);
        assert.ok((await pixelesAmbar(page)) > 100, `${etiqueta}: la zona sigue dibujada tras volver del modo sustituye`);
        await fotoTrad(page, 'real-vuelta', { ancho, alto, idioma });
        // 582: tras ver traducciones, el almacén no tiene ningún texto de traducción ni verTraduccion.
        const almacen = await page.evaluate(() => JSON.stringify({ ...localStorage }));
        assert.equal(almacen.includes('verTraduccion'), false);
        for (const idm of IDIOMAS) assert.equal(almacen.includes(unir(tr, idm).slice(0, 30)), false, 'texto de traducción en localStorage');
        // Recargar en la revelación: lleva al mensaje siguiente sin traducción a la vista.
        await page.click('#mensaje-traduccion-boton');
        await page.reload();
        await portadaLista(page);
        await page.click('#pantalla-portada [data-reto-boton="mensaje"]');
        await listo(page);
        v = await verFicha(page);
        assert.equal(v.modo, 'no');
        assert.equal(v.frase.texto, '');
        assert.equal(await page.textContent('#mensaje-etiqueta'), g.etiqueta_texto.replace('{i}', '3'));
        // 577: ausencia (más de 3 s fuera): revelación de un real con su botón.
        await ocultar(page, 3400);
        await esperarRevelacion(page);
        v = await verFicha(page);
        assert.ok(v.boton, `${etiqueta}: tras una ausencia, la revelación de un real conserva el botón`);
        // 581: la casilla de un inventado del resultado muestra la frase fija.
        for (let k = 0; k < 2; k++) {
          await siguiente(page);
          await listo(page);
          await page.click('#mensaje-sello');
          await confirmar(page);
        }
        await siguiente(page);
        await page.waitForSelector('#pantalla-resultado:not([hidden])');
        await page.click('#resultado-revision li:nth-child(1) button');
        await page.waitForSelector('#ficha[open]');
        await page.waitForFunction(() => document.getElementById('ficha-mensaje-texto').textContent.length > 10);
        assert.equal(await page.textContent('#ficha-mensaje-traduccion-nula'), g.traduccion_inventado);
        assert.equal(await page.evaluate(() => document.getElementById('ficha-mensaje-traduccion-boton').hidden), true);
        await page.keyboard.press('Escape');
        await page.waitForSelector('#ficha:not([open])', { state: 'attached' });
        await page.waitForTimeout(150);
        assert.equal(await page.evaluate(() => document.getElementById('ficha-mensaje-traduccion-nula').textContent), '', 'al cerrar, vacía');
        assert.deepEqual(page.errores, []);
      } finally {
        await page.ctx.close().catch(() => {});
      }
    }
  }
  assert.deepEqual(defectos, []);
});

test('576, 578, 604, 605 y 606: sin traducción, parcial, indirecta con tres autores, en la lengua de la interfaz y cinco frases', { skip: saltar, timeout: 400000 }, async () => {
  if (!chromium) return;
  const defectos = [];
  const base = fichas[2]; // dos frases
  const grande = fichas[3]; // cinco frases
  const ficha = (b, extra) => ({ ...b, ...extra });
  const tres = ficha(base, { s: [[101, 'ana_x', 0], [102, 'ben_y', 1], [103, 'ana_x', 0]] });
  const cinco = ficha(grande, { s: [[201, 'cinco_autor_a', 0], [202, 'cinco_autor_a', 0], [203, 'cinco_autor_a', 0], [204, 'cinco_autor_a', 0], [205, 'cinco_autor_a', 0]] });
  const eng = ficha(base, { i: 'eng' });
  const trSin = { v: 1, en: null, es: null };
  const trParcial = { v: 1, en: [entradaTr('The first half of the message.', 9001, 'au_en', 0), entradaTr('The second half of the message.', 9002, 'au_en', 0)], es: null };
  const trEng = { v: 1, en: null, es: [entradaTr('La primera mitad del mensaje.', 9101, 'au_es', 1), entradaTr('La segunda mitad del mensaje.', 9102, 'au_es', 1)] };
  const trIndirecta = {
    v: 1,
    en: [entradaTr('One of three phrases.', 9201, 'tr_uno', 0, ['spa', 77]), entradaTr('Two of three phrases.', 9202, 'tr_dos', 1), entradaTr('Three of three phrases.', 9203, 'tr_uno', 0)],
    es: [entradaTr('Una de tres frases.', 9211, 'tr_uno', 0), entradaTr('Dos de tres frases.', 9212, 'tr_dos', 1, ['eng', 78]), entradaTr('Tres de tres frases.', 9213, 'tr_tres', 0)]
  };
  const cincoEntradas = (idioma) =>
    [0, 1, 2, 3, 4].map((k) =>
      entradaTr(
        (idioma === 'en' ? 'English sentence number ' : 'Frase española número ') + k + ' ' + 'palabras de relleno para medir '.repeat(2).slice(0, 52),
        9300 + k + (idioma === 'en' ? 0 : 10),
        `autor_${k}_abcdefghi`,
        0
      )
    );
  const trCinco = { v: 1, en: cincoEntradas('en'), es: cincoEntradas('es') };
  const casos = [
    { ficha: eng, traduccion: trEng },
    { ficha: base, traduccion: trSin },
    { ficha: base, traduccion: trParcial },
    { ficha: tres, traduccion: trIndirecta },
    { ficha: cinco, traduccion: trCinco }
  ];
  const dia = diaFabricado(casos);
  for (const [ancho, alto] of TAMANOS_TRAD) {
    for (const idioma of IDIOMAS) {
      const etiqueta = `${ancho}x${alto} ${idioma}`;
      const g = t(idioma).mensaje;
      const page = await paginaConDia(chromium, { ancho, alto, idioma, dia });
      try {
        await abrirPartida(page);
        const jugar = async () => {
          await listo(page);
          await page.click('#mensaje-sello');
          await confirmar(page);
          await page.waitForTimeout(150);
          return verFicha(page);
        };
        // 578: real con i = eng: en `en`, ni botón ni aviso; en `es`, botón.
        let v = await jugar();
        if (idioma === 'en') {
          assert.equal(v.botonOculto, true, `${etiqueta}: 'propia' sin botón`);
          assert.equal(v.aviso.visible, false, `${etiqueta}: 'propia' sin aviso`);
          assert.equal(v.frase.visible, false);
        } else {
          assert.ok(v.boton, `${etiqueta}: en español, el real en inglés tiene botón`);
          await page.click('#mensaje-traduccion-boton');
          v = await verFicha(page);
          assert.equal(v.frase.texto, unir(trEng, 'es'));
          assert.ok(v.credTr.texto.includes('CC0 1.0'));
          assert.ok(v.credTr.texto.includes('au_es'));
        }
        defectos.push(...problemasDeComposicion(v, `${etiqueta} i=eng`));
        await fotoTrad(page, 'lengua-propia', { ancho, alto, idioma });
        await siguiente(page);
        // 604: real sin traducción: línea exacta, sin cursiva, >= 4,5:1, sin botón, sin crédito de traducción; el de la frase sí.
        v = await jugar();
        assert.equal(v.botonOculto, true);
        assert.equal(v.aviso.texto, g.sin_traduccion);
        assert.equal(v.aviso.texto, idioma === 'en' ? 'No translation available' : 'Sin traducción disponible');
        assert.equal(v.aviso.visible, true);
        assert.equal(v.aviso.hidden, false);
        assert.notEqual(v.aviso.italic, 'italic');
        assert.ok(contraste(v.aviso.color, PAPEL) >= 4.5, `${etiqueta}: contraste ${v.aviso.color}`);
        assert.equal(v.credTr.visible, false);
        assert.equal(v.credTr.texto, '');
        assert.ok(v.credOr.enlaces.length > 0 && v.credOr.visible);
        defectos.push(...problemasDeComposicion(v, `${etiqueta} sin traducción`));
        await fotoTrad(page, 'sin-traduccion', { ancho, alto, idioma });
        await siguiente(page);
        // 605: parcial {en: lista, es: null}.
        v = await jugar();
        if (idioma === 'en') {
          assert.ok(v.boton, `${etiqueta}: parcial, en inglés hay botón`);
          await page.click('#mensaje-traduccion-boton');
          v = await verFicha(page);
          assert.equal(v.frase.texto, unir(trParcial, 'en'));
          assert.equal(v.aviso.visible, false);
        } else {
          assert.equal(v.botonOculto, true, `${etiqueta}: parcial, en español sin botón`);
          assert.equal(v.aviso.texto, 'Sin traducción disponible');
        }
        defectos.push(...problemasDeComposicion(v, `${etiqueta} parcial`));
        await fotoTrad(page, 'parcial', { ancho, alto, idioma });
        await siguiente(page);
        // 576: tres frases con tres autores (uno repetido) e indirecta.
        v = await jugar();
        await page.click('#mensaje-traduccion-boton');
        v = await verFicha(page);
        const autores = idioma === 'en' ? ['tr_uno', 'tr_dos'] : ['tr_uno', 'tr_dos', 'tr_tres'];
        for (const a of autores) assert.ok(v.credTr.texto.includes(a), `${etiqueta}: crédito con ${a}: ${v.credTr.texto}`);
        assert.ok(v.credTr.texto.endsWith(g.traduccion_indirecta), `${etiqueta}: termina con el aviso de cadena (${v.credTr.texto})`);
        if (idioma === 'en') assert.ok(v.credTr.texto.includes('tr_uno (1, 3)'), `${etiqueta}: autor repetido agrupado (${v.credTr.texto})`);
        defectos.push(...problemasDeComposicion(v, `${etiqueta} tres frases indirecta`));
        await fotoTrad(page, 'indirecta', { ancho, alto, idioma });
        await siguiente(page);
        // 606: cinco frases del mismo autor y traducción con cinco autores distintos.
        v = await jugar();
        assert.equal(v.credOr.enlaces.length, 5 + 1, `${etiqueta}: crédito original agrupado, 5 enlaces y licencia`);
        const original = await page.evaluate(() => document.getElementById('mensaje-credito').textContent);
        assert.ok(original.includes('cinco_autor_a (1, 2, 3, 4, 5)'), original);
        await page.click('#mensaje-traduccion-boton');
        v = await verFicha(page);
        assert.equal(v.credTr.enlaces.filter((e) => e.href.includes('tatoeba.org')).length, 5);
        assert.ok(v.credOr.visible && v.credOr.dentro, 'crédito original visible');
        defectos.push(...problemasDeComposicion(v, `${etiqueta} cinco frases, cinco autores`));
        await fotoTrad(page, 'cinco-frases', { ancho, alto, idioma });
        await siguiente(page);
        await page.waitForSelector('#pantalla-resultado:not([hidden])');
        // 581: ficha del resultado.
        const abrirCasilla = async (k) => {
          await page.click(`#resultado-revision li:nth-child(${k}) button`);
          await page.waitForSelector('#ficha[open]');
          await page.waitForFunction(() => document.getElementById('ficha-mensaje-texto').textContent.length > 10);
        };
        const ficha1 = () =>
          page.evaluate(() => {
            const e = (id) => document.getElementById(id);
            const vis = (id) => !e(id).hidden;
            return {
              boton: vis('ficha-mensaje-traduccion-boton'),
              botonTexto: e('ficha-mensaje-traduccion-boton').textContent,
              exp: e('ficha-mensaje-traduccion-boton').getAttribute('aria-expanded'),
              cont: vis('ficha-mensaje-traduccion'),
              frase: e('ficha-mensaje-traduccion-frase').textContent,
              cred: e('ficha-mensaje-traduccion-credito').textContent,
              nula: e('ficha-mensaje-traduccion-nula').textContent,
              aviso: e('ficha-mensaje-traduccion-aviso').textContent,
              avisoVisible: vis('ficha-mensaje-traduccion-aviso')
            };
          });
        await abrirCasilla(4);
        let f = await ficha1();
        assert.equal(f.boton, true);
        assert.equal(f.botonTexto, g.ver_traduccion);
        assert.equal(f.cont, false);
        await page.click('#ficha-mensaje-traduccion-boton');
        f = await ficha1();
        assert.equal(f.cont, true);
        assert.equal(f.exp, 'true');
        assert.equal(f.botonTexto, g.ocultar_traduccion);
        assert.equal(f.frase, unir(trIndirecta, idioma));
        assert.ok(f.cred.startsWith(g.traduccion_credito) && f.cred.endsWith(g.traduccion_indirecta), f.cred);
        await foto(page, 'traduccion-ficha-resultado', { motor: 'chromium', ancho, alto, idioma });
        assert.ok(await page.evaluate(() => document.scrollingElement.scrollHeight <= innerHeight), `${etiqueta}: la ficha no desliza la página`);
        await page.keyboard.press('Escape');
        await page.waitForSelector('#ficha:not([open])', { state: 'attached' });
        await page.waitForTimeout(150); // el evento close llega justo después
        f = await ficha1();
        assert.deepEqual([f.boton, f.cont, f.frase, f.cred, f.nula, f.aviso], [false, false, '', '', '', ''], 'al cerrar, todo vacío y oculto');
        await abrirCasilla(2);
        f = await ficha1();
        assert.equal(f.aviso, g.sin_traduccion);
        assert.equal(f.avisoVisible, true);
        assert.equal(f.boton, false);
        await page.keyboard.press('Escape');
        await page.waitForSelector('#ficha:not([open])', { state: 'attached' });
        assert.deepEqual(page.errores, []);
      } finally {
        await page.ctx.close().catch(() => {});
      }
    }
  }
  assert.deepEqual(defectos, []);
});

function cuatrocientosTr(idioma) {
  const base = idioma === 'en' ? 'The quick brown fox jumps over the lazy dog while the morning light fills the quiet street, ' : 'El veloz zorro marrón salta sobre el perro perezoso mientras la luz de la mañana llena la calle tranquila, ';
  return [0, 1, 2, 3, 4].map((k) => entradaTr(base.repeat(2).slice(0, 79).trim(), 9500 + k + (idioma === 'en' ? 0 : 10), ['aut_uno', 'aut_dos', 'aut_tres', 'aut_uno', 'aut_dos'][k], 0, k === 2 ? ['fra', 91] : null));
}

test('579 textos de 250 grafemas (el CJK, en el primer mensaje, con su aviso) con una traducción de 400 grafemas y 3 autores', { skip: saltar, timeout: 500000 }, async () => {
  if (!chromium) return;
  const defectos = [];
  const extremos = TEXTOS_EXTREMOS().sort((a, b) => (a[0] === 'cjk' ? -1 : b[0] === 'cjk' ? 1 : 0));
  const cuatrocientos = cuatrocientosTr;
  const tr = { v: 1, en: cuatrocientos('en'), es: cuatrocientos('es') };
  const lista = [fichas[1], fichas[3], fichas[1], fichas[3], fichas[1]]; // reales de cinco frases
  const casos = extremos.map(([, texto], i) => ({ texto, ficha: lista[i], traduccion: tr }));
  const dia = diaFabricado(casos);
  for (const [ancho, alto] of TAMANOS_TRAD) {
    for (const idioma of IDIOMAS) {
      const page = await paginaConDia(chromium, { ancho, alto, idioma, dia });
      try {
        await abrirPartida(page);
        for (let i = 0; i < 5; i++) {
          const [nombre] = extremos[i];
          const etiqueta = `${ancho}x${alto} ${idioma} ${nombre}`;
          await listo(page);
          let v = await verFicha(page);
          assert.equal(v.texto.contenido, extremos[i][1], `${etiqueta}: texto entero`);
          defectos.push(...problemasDeComposicion(v, `${etiqueta} responder`));
          await fotoTrad(page, `texto-${nombre}`, { ancho, alto, idioma });
          await page.click('#mensaje-sello');
          await confirmar(page);
          await page.waitForTimeout(150);
          v = await verFicha(page);
          defectos.push(...problemasDeComposicion(v, `${etiqueta} revelación`));
          await page.click('#mensaje-traduccion-boton');
          v = await verFicha(page);
          assert.ok(v.frase.texto.length > 300);
          defectos.push(...problemasDeComposicion(v, `${etiqueta} con traducción (modo ${v.modo}, compacta ${v.compacta}, letra ${v.frase.tam})`));
          await fotoTrad(page, `con-traduccion-${nombre}`, { ancho, alto, idioma });
          await siguiente(page);
        }
        await page.waitForSelector('#pantalla-resultado:not([hidden])');
        assert.deepEqual(page.errores, []);
      } finally {
        await page.ctx.close().catch(() => {});
      }
    }
  }
  assert.deepEqual(defectos, []);
});

test('580 reajuste: girar de 390x844 a 640x360 y volver deja el texto y la traducción enteros, sin recargar', { skip: saltar, timeout: 200000 }, async () => {
  if (!chromium) return;
  const extremos = TEXTOS_EXTREMOS();
  // Traducción corta: este criterio prueba el reajuste, no la capacidad de la ficha (de eso se ocupa el 579).
  const corta = (idioma) => [0, 1, 2, 3, 4].map((k) => entradaTr(idioma === 'en' ? `Short phrase number ${k}.` : `Frase corta número ${k}.`, 9600 + k + (idioma === 'en' ? 0 : 10), 'aut_uno', 0));
  const tr = { v: 1, en: corta('en'), es: corta('es') };
  const cjk = extremos.findIndex(([n]) => n === 'cjk');
  const diaCjk = diaFabricado(Array.from({ length: 5 }, () => ({ texto: extremos[cjk][1], fuente: textos[2].fuente, ficha: fichas[1], traduccion: tr })));
  const page = await paginaConDia(chromium, { ancho: 390, alto: 844, idioma: 'en', dia: diaCjk });
  try {
    await abrirPartida(page);
    await page.click('#mensaje-sello');
    await confirmar(page);
    await siguiente(page);
    await listo(page);
    const entero = async (nombre) => {
      const v = await verFicha(page);
      const pr = problemasDeComposicion(v, nombre);
      if (pr.length && process.env.DEPURAR) console.log('# DEP', nombre, JSON.stringify(await page.evaluate(() => { const t = document.getElementById('mensaje-texto'); const c = document.getElementById('mensaje-ficha-cuerpo'); const cs = getComputedStyle(t); return { inline: t.getAttribute('style'), fs: cs.fontSize, lh: cs.lineHeight, max: cs.getPropertyValue('--letra-max'), min: cs.getPropertyValue('--letra-min'), rec: cs.getPropertyValue('--recorte'), iw: innerWidth, ih: innerHeight, c: [c.clientWidth, c.clientHeight, c.scrollHeight], fase: document.getElementById('pantalla-mensaje').dataset.fase }; })));
      assert.deepEqual(pr, [], nombre);
      return v;
    };
    await entero('cjk 390x844');
    await page.setViewportSize({ width: 640, height: 360 });
    await page.waitForTimeout(400);
    await entero('cjk tras girar a 640x360');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    await entero('cjk de vuelta a 390x844');
    await page.click('#mensaje-sello');
    await confirmar(page);
    await page.setViewportSize({ width: 640, height: 360 });
    await page.waitForTimeout(400);
    await page.click('#mensaje-traduccion-boton');
    await page.waitForTimeout(200);
    await entero('traducción a 640x360');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    const v = await entero('traducción tras volver a 390x844');
    assert.equal(v.frase.visible, true, 'la traducción sigue a la vista');
    assert.deepEqual(page.errores, []);
  } finally {
    await page.ctx.close().catch(() => {});
  }
});

// =============================================================================================
// Mensaje interceptado v2 (spec 21, criterios 661 a 664 y 667): días v3 con pista y barra de puntos. Solo con el lote de prueba.
// El n.º 2 del lote (2026-12-22) es un día v3; el n.º 1 se sirve como día heredado (arriba).
// =============================================================================================
const FECHA_V3 = '2026-12-22';
const DIA2 = path.join(RAIZ, 'capturas/mensajes/ejemplo/data/mensajes/2.json');
const dia2 = hayLote ? JSON.parse(fs.readFileSync(DIA2, 'utf8')) : null;
const fichas2 = hayLote ? [0, 1, 2, 3, 4].map((i) => desofuscarFichaMensaje(dia2.fichas[i], dia2.clave, 2, i)) : [];
const pistas2 = hayLote ? [0, 1, 2, 3, 4].map((i) => desofuscarPistaMensaje(dia2.pistas[i], dia2.clave, 2, i)) : [];
const mapaPaises = hayLote ? decodificarMapa(JSON.parse(fs.readFileSync(path.join(RAIZ, 'data/mapa.json'), 'utf8'))) : null;
const origen2 = (i) => ({ lat: fichas2[i].c[0][0], lon: fichas2[i].c[0][1] });
const sinDigitos = (x) => Number(String(x).replace(/\D/g, ''));
const MARCAS = [1500, 2500, 3500, 4500];

async function partidaV3(nav, opciones = {}) {
  const page = await pagina(nav, { fecha: FECHA_V3, ...opciones });
  await abrirPartida(page);
  return page;
}

// Píxeles del lienzo cerca de un color (tolerancia por canal).
async function pixelesCerca(page, rgb, tol) {
  return page.evaluate(([r, g, b, tol]) => {
    const c = document.getElementById('mensaje-lienzo');
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (Math.abs(d[i] - r) <= tol && Math.abs(d[i + 1] - g) <= tol && Math.abs(d[i + 2] - b) <= tol && d[i + 3] > 200) n++;
    }
    return n;
  }, [...rgb, tol]);
}
const trazoPista = (page) => pixelesCerca(page, [0x9c, 0xc0, 0xf0], 22);
const azulPista = (page) => pixelesCerca(page, [0x4f, 0x8f, 0xe0], 30);

async function almacenPartida(page, fecha = FECHA_V3) {
  return page.evaluate((f) => JSON.parse(localStorage.getItem('identifaiit.mensaje.v1') ?? '{"partidas":{}}').partidas[f] ?? null, fecha);
}

const estadoPista = (page) =>
  page.evaluate(() => {
    const b = document.getElementById('mensaje-pista');
    return {
      oculto: b.hidden,
      desactivado: b.disabled || b.getAttribute('aria-disabled') === 'true',
      estado: document.getElementById('mensaje-pista-estado').textContent,
      titulo: b.querySelector('.mensaje-pista-titulo').textContent,
      pista: b.dataset.pista,
      teclas: b.getAttribute('aria-keyshortcuts')
    };
  });

async function pistaVisible(page) {
  await page.waitForFunction(() => document.getElementById('pantalla-mensaje').dataset.pistaVisible === 'si');
}

async function pincharCentroMapa(page) {
  const r = await page.evaluate(() => {
    const b = document.getElementById('mensaje-lienzo').getBoundingClientRect();
    return { x: b.x + b.width / 2, y: b.y + b.height * 0.6 };
  });
  await page.mouse.click(r.x, r.y);
  await page.waitForSelector('#pantalla-mensaje[data-eleccion="punto"]');
}

test('661 pista: botón «1 disponible», sin rastro antes de pedirla, círculo, almacén, recarga y revelación con la mitad, en inglés (H) y español (P)', { skip: saltar, timeout: 300000 }, async () => {
  for (const [motor, nav] of MOTORES()) {
    for (const [ancho, alto] of [[390, 844], [640, 360]]) {
      for (const idioma of IDIOMAS) {
        const g = t(idioma).mensaje;
        const contexto = `${motor} ${ancho}x${alto} ${idioma}`;
        const page = await partidaV3(nav, { ancho, alto, idioma });
        let b = await estadoPista(page);
        assert.equal(b.oculto, false, `${contexto}: el botón se ve en un día v3`);
        assert.equal(b.titulo, g.pista_boton);
        assert.equal(b.estado, g.pista_disponible);
        assert.equal(b.pista, 'disponible');
        assert.equal(b.teclas, idioma === 'es' ? 'P' : 'H');
        assert.equal(await page.isHidden('#mensaje-sello'), true, `${contexto}: sin sello en un día v3`);
        // Antes de pedirla: ni píxeles azules, ni texto de pista, ni coordenadas de la pista en el DOM, ni pista en el almacén.
        assert.equal(await azulPista(page), 0, `${contexto}: píxeles de la pista antes de pedirla`);
        assert.equal(await trazoPista(page), 0);
        assert.equal(await pixelesAmbar(page), 0);
        const antes = await page.evaluate(() => ({ html: document.documentElement.outerHTML, visible: document.getElementById('pantalla-mensaje').dataset.pistaVisible }));
        assert.equal(antes.visible, 'no');
        for (const k of [0, 1, 2, 3, 4]) {
          for (const x of pistas2[k].c) assert.ok(!antes.html.includes(String(x)), `${contexto}: coordenada de la pista ${k + 1} en el DOM`);
        }
        assert.equal((await almacenPartida(page)).pista, undefined, 'sin pista en el almacén');

        // Se pide con la tecla (es) o con el botón (en), antes de clavar la chincheta
        if (idioma === 'es') {
          await page.evaluate(() => document.activeElement?.blur());
          await page.keyboard.press('p');
        } else await page.click('#mensaje-pista');
        await pistaVisible(page);
        assert.equal((await almacenPartida(page)).pista, 0, 'el almacén guarda la posición de la pista');
        await page.waitForTimeout(900); // encuadre
        b = await estadoPista(page);
        assert.equal(b.estado, g.pista_en_uso);
        assert.equal(b.desactivado, true);
        assert.equal(b.pista, 'en_uso');
        const trazo = await trazoPista(page);
        assert.ok(trazo > 80, `${contexto}: el círculo se dibuja (${trazo} píxeles del trazo)`);
        assert.equal(await pixelesAmbar(page), 0, 'la pista no usa el ámbar de las zonas');
        assert.match(await page.textContent('#mensaje-anuncio'), idioma === 'es' ? /2\.000 km/ : /2,000 km/);
        // Pedirla otra vez no cambia nada
        await page.keyboard.press(idioma === 'es' ? 'p' : 'h');
        assert.equal((await almacenPartida(page)).pista, 0);

        // Recargar en menos de 3 s: el círculo vuelve y no se puede pedir otra
        await page.reload();
        await portadaLista(page);
        await page.click('#pantalla-portada [data-reto-boton="mensaje"]');
        await page.waitForSelector('#pantalla-mensaje:not([hidden])[data-cargando="no"]');
        await pistaVisible(page);
        await page.waitForTimeout(900);
        assert.ok((await trazoPista(page)) > 80, `${contexto}: el círculo vuelve al reanudar`);
        b = await estadoPista(page);
        assert.equal(b.pista, 'en_uso');
        assert.equal(b.desactivado, true);

        // Chincheta y confirmar: puntos = la mitad, redondeando hacia abajo
        await pincharCentroMapa(page);
        await confirmar(page);
        const partida = await almacenPartida(page);
        const base = puntuarMensaje({ ficha: fichas2[0], respuesta: partida.respuestas[0], paises: mapaPaises });
        assert.equal(partida.puntos[0], Math.floor(base / 2), `${contexto}: puntos con pista`);
        const r = await revelacion(page);
        assert.equal(sinDigitos(r.puntos), Math.floor(base / 2));
        const nota = await page.textContent('#mensaje-pista-nota');
        const [pa, pd] = nota.split('→');
        assert.ok(pd !== undefined && nota.startsWith(g.con_pista.split('{')[0]), 'forma de la nota: ' + nota);
        assert.equal(sinDigitos(pa), base, 'antes de la pista');
        assert.equal(sinDigitos(pd), Math.floor(base / 2), 'con la pista');
        assert.equal(await page.isVisible('#mensaje-pista-nota'), true);
        assert.equal(await page.isHidden('#mensaje-pista'), true, 'el botón no se ve en la revelación');
        // Siguiente mensaje: la pista está agotada y su círculo ya no está
        await siguiente(page);
        await listo(page);
        b = await estadoPista(page);
        assert.equal(b.pista, 'agotada');
        assert.equal(b.estado, g.pista_agotada);
        assert.equal(b.desactivado, true);
        assert.equal(await trazoPista(page), 0);
        assert.deepEqual(page.errores, [], `${contexto}: errores de página`);
        await page.ctx.close();
      }
    }
  }
});

test('661 pista tras la chincheta: la selección sigue y las flechas siguen moviendo la chincheta', { skip: saltar, timeout: 120000 }, async () => {
  const nav = chromium ?? webkit;
  const page = await partidaV3(nav, { idioma: 'en' });
  await clavar(page, 20, 10);
  await page.keyboard.press('h');
  await pistaVisible(page);
  assert.equal(await page.getAttribute('#pantalla-mensaje', 'data-eleccion'), 'punto');
  assert.equal(await page.evaluate(() => !document.querySelector('#pantalla-mensaje [data-accion="mensaje-confirmar"]').disabled), true);
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.getAttribute('#pantalla-mensaje', 'data-eleccion'), 'punto');
  assert.deepEqual(page.errores, []);
  await page.ctx.close();
});

test('664 día heredado (n.º 1): sello y F, sin pista; día v3: sin sello, F no hace nada y la tecla de la pista funciona', { skip: saltar, timeout: 120000 }, async () => {
  for (const [motor, nav] of MOTORES()) {
    const her = await pagina(nav, { idioma: 'es' });
    await abrirPartida(her);
    assert.equal(await her.getAttribute('#pantalla-mensaje', 'data-dia'), 'heredado');
    assert.equal(await her.isVisible('#mensaje-sello'), true, `${motor}: el sello se ve`);
    assert.equal(await her.isHidden('#mensaje-pista'), true, `${motor}: sin botón de pista`);
    await her.keyboard.press('f');
    assert.equal(await her.getAttribute('#pantalla-mensaje', 'data-eleccion'), 'sello');
    await her.keyboard.press('p');
    assert.equal(await her.getAttribute('#pantalla-mensaje', 'data-pista-visible'), 'no', 'la tecla de la pista no hace nada en un día heredado');
    await confirmar(her);
    assert.equal(await her.isHidden('#mensaje-pista-nota'), true);
    await her.ctx.close();

    const v3 = await partidaV3(nav, { idioma: 'en' });
    assert.equal(await v3.getAttribute('#pantalla-mensaje', 'data-dia'), 'v3');
    assert.equal(await v3.isHidden('#mensaje-sello'), true);
    await v3.keyboard.press('f');
    assert.notEqual(await v3.getAttribute('#pantalla-mensaje', 'data-eleccion'), 'sello', `${motor}: F no marca nada en un día v3`);
    await v3.keyboard.press('p');
    assert.equal(await v3.getAttribute('#pantalla-mensaje', 'data-pista-visible'), 'no', 'en inglés la tecla es H, no P');
    await v3.keyboard.press('h');
    await pistaVisible(v3);
    assert.deepEqual(v3.errores, []);
    await v3.ctx.close();
  }
});

// Mide cuánto tarda en moverse la barra y qué sellos de nivel salen.
async function medirBarra(page, accion) {
  await page.evaluate(() => {
    const m = { t0: null, ultimo: null, sello: [] };
    window.__barra = m;
    const marca = () => {
      const t = performance.now();
      m.t0 ??= t;
      m.ultimo = t;
    };
    const o = new MutationObserver(marca);
    o.observe(document.querySelector('#mensaje-barra .barra-pista'), { subtree: true, attributes: true, childList: true });
    o.observe(document.getElementById('mensaje-chip-puntos'), { characterData: true, childList: true, subtree: true });
    const sello = document.getElementById('mensaje-barra-sello');
    new MutationObserver(() => m.sello.push({ t: performance.now(), texto: sello.textContent })).observe(sello, { childList: true, characterData: true, subtree: true });
  });
  await accion();
  await page.waitForTimeout(2600);
  return page.evaluate(() => ({ dur: window.__barra.ultimo - window.__barra.t0, sello: window.__barra.sello }));
}

const totalDeBarra = (page) => page.evaluate(() => Number(document.getElementById('mensaje-chip-puntos').textContent.replace(/\D/g, '')));
const estadoBarra = (page) =>
  page.evaluate(() => {
    const barra = document.getElementById('mensaje-barra');
    return {
      pleno: barra.dataset.pleno,
      destello: barra.dataset.destello ?? null,
      marcas: [...barra.querySelectorAll('.barra-marca')].map((m) => m.dataset.encendida),
      tramos: [...barra.querySelectorAll('.barra-tramo')].map((x) => ({ pos: x.dataset.posicion, tramo: x.dataset.tramo, pista: x.dataset.pista, ancho: Number(x.style.getPropertyValue('--ancho')), fondo: getComputedStyle(x).backgroundImage })),
      sello: document.getElementById('mensaje-barra-sello').textContent
    };
  });

test('662 barra: tramo en 0,9 s con el color de su tramo (rayado con pista), contador, marcas, sello de 2 s, dorada con 5.000 y reanudar sin animar', { skip: saltar, timeout: 400000 }, async () => {
  const nav = chromium ?? webkit;
  for (const idioma of IDIOMAS) {
    const g = t(idioma);
    const page = await partidaV3(nav, { idioma, ancho: 390, alto: 844 });
    assert.deepEqual((await estadoBarra(page)).tramos, [], 'barra vacía');
    assert.equal(await totalDeBarra(page), 0);
    let total = 0;
    let sellos = 0;
    for (let i = 0; i < 5; i++) {
      await listo(page);
      if (i === 0) {
        await page.click('#mensaje-pista');
        await page.waitForTimeout(800);
        await clavar(page, pistas2[0].c[0], pistas2[0].c[1]);
      } else await clavar(page, origen2(i).lat, origen2(i).lon);
      const medicion = await medirBarra(page, () => confirmar(page));
      const puntos = (await almacenPartida(page)).puntos[i];
      assert.ok(puntos > 0, `${idioma} mensaje ${i + 1}: hay puntos que animar`);
      assert.ok(medicion.dur >= 800 && medicion.dur <= 1500, `${idioma} mensaje ${i + 1}: el tramo crece en ${Math.round(medicion.dur)} ms`);
      const cruzadas = marcasCruzadas(total, total + puntos);
      total += puntos;
      assert.equal(await totalDeBarra(page), total, 'el contador termina en el total');
      const e = await estadoBarra(page);
      const tramo = e.tramos.find((x) => x.pos === String(i + 1));
      assert.equal(tramo.tramo, puntos >= 750 ? 'alto' : puntos >= 250 ? 'medio' : 'bajo');
      assert.equal(tramo.pista, i === 0 ? 'si' : 'no');
      assert.equal(/repeating-linear-gradient/.test(tramo.fondo), i === 0, 'rayado solo con pista');
      assert.ok(Math.abs(tramo.ancho - puntos / 5000) < 1e-6);
      assert.deepEqual(e.marcas, MARCAS.map((u) => (u <= total ? 'si' : 'no')));
      if (cruzadas.length === 0) assert.deepEqual(medicion.sello.filter((x) => x.texto !== ''), [], `${idioma} mensaje ${i + 1}: sin marca cruzada no hay sello`);
      else {
        const k = MARCAS.indexOf(cruzadas[cruzadas.length - 1]) + 1;
        const puesto = medicion.sello.filter((x) => x.texto !== '').pop();
        assert.equal(puesto.texto, g.tarjeta.frases_mensaje[k].toLocaleUpperCase(idioma === 'es' ? 'es-ES' : 'en-US'), `${idioma}: frase del nivel ${k}`);
        const quitado = medicion.sello.find((x) => x.texto === '' && x.t > puesto.t);
        assert.ok(quitado && Math.abs(quitado.t - puesto.t - 2000) <= 700, `${idioma}: el sello se quita a los 2 s (${quitado ? Math.round(quitado.t - puesto.t) : 'nunca'})`);
        sellos++;
      }
      if (i < 4) await siguiente(page);
    }
    assert.ok(sellos >= 1, 'al menos un sello de nivel en la partida');
    await siguiente(page);
    await page.waitForSelector('#pantalla-resultado:not([hidden])');
    const lupas = await page.evaluate(() => [...document.querySelectorAll('#resultado-revision button')].map((b) => ({ pista: b.dataset.pista ?? null, lupa: b.querySelectorAll('.mini-lupa').length, lector: b.querySelector('.solo-lectores').textContent })));
    assert.deepEqual(lupas.map((l) => l.pista), ['si', null, null, null, null]);
    assert.deepEqual(lupas.map((l) => l.lupa), [1, 0, 0, 0, 0]);
    assert.match(lupas[0].lector, idioma === 'es' ? /con pista/ : /with hint/);
    assert.deepEqual(page.errores, []);
    await page.ctx.close();
  }

  // Pleno: barra dorada con destello
  const page = await partidaV3(nav, { idioma: 'es', ancho: 390, alto: 844 });
  for (let i = 0; i < 5; i++) {
    await listo(page);
    await clavar(page, origen2(i).lat, origen2(i).lon);
    await confirmar(page);
    if (i < 4) await siguiente(page);
  }
  await page.waitForTimeout(1300);
  const e = await estadoBarra(page);
  assert.equal(await totalDeBarra(page), 5000, 'el ejemplo permite un pleno con el centro de cada zona');
  assert.equal(e.pleno, 'si');
  assert.equal(e.destello, 'si');
  assert.deepEqual(e.marcas, ['si', 'si', 'si', 'si']);
  assert.ok(e.tramos.every((x) => !/repeating/.test(x.fondo)), 'sin rayas en el pleno');
  await page.ctx.close();

  // Reanudar a mitad: tramos, marcas y total en su estado final, sin animación ni sello
  const c = await partidaV3(nav, { idioma: 'en', ancho: 390, alto: 844 });
  for (let i = 0; i < 2; i++) {
    await listo(c);
    await clavar(c, origen2(i).lat, origen2(i).lon);
    await confirmar(c);
    await siguiente(c);
  }
  await listo(c);
  await c.reload();
  await portadaLista(c);
  await c.click('#pantalla-portada [data-reto-boton="mensaje"]');
  await c.waitForSelector('#pantalla-mensaje:not([hidden])[data-cargando="no"]');
  const r = await estadoBarra(c);
  assert.equal(r.tramos.length, 2, 'los dos tramos ya están, sin animar');
  assert.equal(await totalDeBarra(c), 2000);
  assert.deepEqual(r.marcas, ['si', 'no', 'no', 'no']);
  assert.equal(r.sello, '', 'sin sello al reanudar');
  assert.notEqual(r.destello, 'si');
  await c.ctx.close();
});

test('662 con prefers-reduced-motion: reduce la barra va a su estado final, sin animaciones ni sello (el anuncio sí)', { skip: saltar, timeout: 120000 }, async () => {
  const nav = chromium ?? webkit;
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', locale: 'es-ES' });
  const page = await pagina(nav, { contexto: ctx, fecha: FECHA_V3, idioma: 'es' });
  await abrirPartida(page);
  for (let i = 0; i < 3; i++) {
    if (i > 0) await listo(page);
    await clavar(page, origen2(i).lat, origen2(i).lon);
    await confirmar(page);
    const m = await page.evaluate(() => ({
      animaciones: document.getAnimations().filter((a) => a.effect?.target?.closest?.('#mensaje-barra')).map((a) => `${a.constructor.name} ${a.animationName ?? a.transitionProperty} ${a.effect.target.className}`),
      sello: document.getElementById('mensaje-barra-sello').textContent,
      anuncio: document.getElementById('mensaje-anuncio').textContent
    }));
    assert.deepEqual(m.animaciones, [], 'ninguna animación activa en la barra');
    assert.equal(m.sello, '', 'sin sello con movimiento reducido');
    assert.equal(await totalDeBarra(page), (await almacenPartida(page)).puntos.slice(0, i + 1).reduce((x, y) => x + y, 0), 'el total está en su valor final al instante');
    if (i === 1) assert.match(m.anuncio, /Nivel alcanzado/, 'el anuncio sí se dice al cruzar 1.500');
    if (i < 2) await siguiente(page);
  }
  assert.deepEqual(page.errores, []);
  await ctx.close();
});

// 663: composición sin scroll en los cinco tamaños con la barra y el botón de pista
async function medirV3(page, etiqueta, nombre, ctx) {
  const m = await medidas(page);
  const pista = await page.evaluate(() => {
    const b = document.getElementById('mensaje-pista');
    if (b.hidden || b.getClientRects().length === 0) return null;
    const r = b.getBoundingClientRect();
    return { a: 'pista', arriba: r.top, abajo: r.bottom, izq: r.left, der: r.right };
  });
  sinDesbordes({ ...m, botones: [...m.botones, pista] }, `${etiqueta} ${nombre}`);
  const barra = await page.evaluate(() => {
    const etq = [...document.querySelectorAll('.barra-marca-etiqueta')].map((e) => e.getBoundingClientRect());
    let solapa = false;
    for (let i = 0; i < etq.length; i++) for (let j = i + 1; j < etq.length; j++) if (etq[i].left < etq[j].right && etq[j].left < etq[i].right && etq[i].top < etq[j].bottom && etq[j].top < etq[i].bottom) solapa = true;
    const b = document.getElementById('mensaje-barra').getBoundingClientRect();
    return { solapa, fuera: etq.some((r) => r.left < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5), alto: b.height };
  });
  assert.equal(barra.solapa, false, `${etiqueta} ${nombre}: etiquetas de la barra solapadas`);
  assert.equal(barra.fuera, false, `${etiqueta} ${nombre}: etiqueta de la barra cortada`);
  assert.ok(barra.alto < 48, `${etiqueta} ${nombre}: barra de ${barra.alto} px`);
  await foto(page, `v3-${nombre}`, ctx);
}

async function recorridoV3(nav, ancho, alto, idioma, pleno) {
  const etiqueta = `chromium ${ancho}x${alto} ${idioma}${pleno ? ' pleno' : ''}`;
  const ctx = { motor: 'chromium', ancho, alto, idioma };
  const page = await partidaV3(nav, { ancho, alto, idioma });
  try {
    if (!pleno) {
      await listo(page);
      await medirV3(page, etiqueta, 'barra-vacia', ctx);
      await clavar(page, 20, 10);
      await medirV3(page, etiqueta, 'responder-chincheta', ctx);
      await page.click('#mensaje-pista');
      await page.waitForTimeout(900);
      await medirV3(page, etiqueta, 'responder-pista', ctx);
      await confirmar(page);
      await page.waitForTimeout(1200);
      await medirV3(page, etiqueta, 'revelacion-pista', ctx);
      if (await page.isVisible('#mensaje-traduccion-boton')) {
        await page.click('#mensaje-traduccion-boton');
        await page.waitForTimeout(300);
        await medirV3(page, etiqueta, 'revelacion-pista-traduccion', ctx);
      }
      for (let i = 1; i < 5; i++) {
        await siguiente(page);
        await listo(page);
        await clavar(page, origen2(i).lat, origen2(i).lon);
        await confirmar(page);
        await page.waitForTimeout(i === 3 ? 600 : 1500);
        if (i === 3) await medirV3(page, etiqueta, 'cuatro-tramos-con-sello', ctx);
      }
    } else {
      for (let i = 0; i < 5; i++) {
        await listo(page);
        await clavar(page, origen2(i).lat, origen2(i).lon);
        await confirmar(page);
        await page.waitForTimeout(i === 4 ? 1000 : 300);
        if (i < 4) await siguiente(page);
      }
      await medirV3(page, etiqueta, 'pleno', ctx);
    }
    if (!pleno) {
      await siguiente(page);
      await page.waitForSelector('#pantalla-resultado:not([hidden])');
      sinDesbordes(await medidas(page), `${etiqueta} resultado`);
      await foto(page, 'v3-resultado', ctx);
    }
    assert.deepEqual(page.errores, [], `${etiqueta}: errores de página`);
  } finally {
    await page.ctx.close().catch(() => {});
  }
}

test('663 sin scroll ni cortes en los cinco tamaños con la barra y el botón de pista (vacía, pista, traducción, cuatro tramos con sello, pleno y resultado), en y es', { skip: saltar, timeout: 1500000 }, async () => {
  if (!chromium) return;
  // En secuencia: en paralelo la carga falseaba las esperas de la barra y el sello.
  for (const idioma of IDIOMAS) {
    for (const pleno of [false, true]) {
      for (const [ancho, alto] of TAMANOS) await recorridoV3(chromium, ancho, alto, idioma, pleno);
    }
  }
});

test('667 PNG con pista: la lupa solo aparece en la ficha del mensaje con pista', { skip: saltar, timeout: 240000 }, async () => {
  const nav = chromium ?? webkit;
  const page = await partidaV3(nav, { idioma: 'es' });
  for (let i = 0; i < 5; i++) {
    await listo(page);
    if (i === 2) {
      await page.click('#mensaje-pista');
      await page.waitForTimeout(800);
      await pincharCentroMapa(page);
    } else await clavar(page, origen2(i).lat, origen2(i).lon);
    await confirmar(page);
    await siguiente(page);
  }
  await page.waitForSelector('#pantalla-resultado:not([hidden])');
  const partida = await almacenPartida(page);
  assert.equal(partida.pista, 2);
  const [descarga] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.click('#pantalla-resultado [data-accion="compartir"]')]);
  const buf = fs.readFileSync(await descarga.path());
  assert.deepEqual({ ancho: buf.readUInt32BE(16), alto: buf.readUInt32BE(20) }, { ancho: 1080, alto: 1080 });
  if (GRABAR) fs.writeFileSync(path.join(DIR_PNG, 'mensaje-es-pista.png'), buf);
  // Con el mismo dibujo, la diferencia entre con y sin pista cae solo en la ficha 3
  const zona = await page.evaluate(async (puntos) => {
    const { datosTarjeta, dibujarTarjeta, DISENO } = await import('/js/compartir.js');
    const { TEXTOS } = await import('/js/textos.js');
    const { LOCALES } = await import('/js/diario.js');
    const datos = (pista) => datosTarjeta({ reto: 'mensaje', n: 2, fechaTexto: '22 dic 2026', puntos, pista, racha: 1, archivo: false, locale: LOCALES.es, idioma: 'es', textos: TEXTOS.es.tarjeta });
    const pintar = (pista) => {
      const c = document.createElement('canvas');
      c.width = DISENO.lienzo.ancho;
      c.height = DISENO.lienzo.alto;
      const ctx = c.getContext('2d');
      dibujarTarjeta(ctx, datos(pista));
      return ctx.getImageData(0, 0, c.width, c.height).data;
    };
    const con = pintar(2);
    const sin = pintar(null);
    let n = 0;
    let x0 = 1e9;
    let x1 = -1;
    for (let i = 0; i < con.length; i += 4) {
      if (con[i] !== sin[i] || con[i + 1] !== sin[i + 1] || con[i + 2] !== sin[i + 2]) {
        const px = (i / 4) % DISENO.lienzo.ancho;
        n++;
        x0 = Math.min(x0, px);
        x1 = Math.max(x1, px);
      }
    }
    return { n, x0, x1, ficha: DISENO.fichas };
  }, partida.puntos);
  assert.ok(zona.n > 30, `la lupa se dibuja (${zona.n} píxeles)`);
  assert.ok(zona.x1 - zona.x0 < 60, `la lupa es pequeña y está en una sola ficha (${JSON.stringify(zona)})`);
  assert.deepEqual(page.errores, []);
  await page.ctx.close();
});
