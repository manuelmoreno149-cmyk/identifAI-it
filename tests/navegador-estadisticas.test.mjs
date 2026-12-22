// Pruebas de navegador del porcentaje de jugadores (spec 21.16, criterios 665 y 666). Usan Playwright solo si está disponible:
//   npx --yes -p playwright node --test tests/navegador-estadisticas.test.mjs
// Sin Playwright (npm test normal) se saltan. El repositorio no se edita: el servidor estático propio sirve js/estadisticas.js
// con URL_ESTADISTICAS y HOSTS_ESTADISTICAS cambiados (127.0.0.1) y la CSP de las páginas con el origen del servicio simulado
// (como la generaría paginas.mjs con URL), y el servicio se simula con page.route. Mensaje interceptado usa el lote de prueba de
// capturas/mensajes/ejemplo/ (npm run mensajes -- --ejemplo); sin él, solo se salta ese juego.
// Guarda capturas en capturas/mensajes/v2/ (CAPTURAS=0 lo desactiva).
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { CSP, cspDe } from '../herramientas/paginas.mjs';
import { TEXTOS } from '../js/textos.js';
import { proyectar, vistaInicial, aPantalla } from '../js/mapa.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EJEMPLO = path.join(RAIZ, 'capturas/mensajes/ejemplo');
const GRABAR = process.env.CAPTURAS !== '0';
const DIR = path.join(RAIZ, 'capturas/mensajes/v2');
const URL_SERVICIO = 'https://estadisticas.prueba.test';
const HOY = '2026-12-22'; // Mensaje n.º 2 (el primer día v3 del lote de prueba)
const TAMANOS = [
  [390, 844],
  [640, 360]
];

function cargarPlaywright() {
  try {
    const bin = process.env.PATH.split(path.delimiter).find((d) => /node_modules[\\/]\.bin$/.test(d) && fs.existsSync(path.join(d, '..', 'playwright')));
    return bin ? createRequire(path.join(bin, '..', 'x.js'))('playwright') : null;
  } catch {
    return null;
  }
}

function buscarEjecutable() {
  const nombres = ['chrome-headless-shell.exe', 'chrome-headless-shell', 'chrome.exe', 'chrome'];
  const bases = [process.env.PLAYWRIGHT_BROWSERS_PATH, path.join(os.homedir(), 'AppData/Local/ms-playwright'), path.join(os.homedir(), '.cache/ms-playwright'), path.join(os.homedir(), 'Library/Caches/ms-playwright')].filter(Boolean);
  const recorrer = (dir, prof = 0) => {
    if (prof > 4) return null;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const ruta = path.join(dir, e.name);
      if (e.isFile() && nombres.includes(e.name)) return ruta;
      if (e.isDirectory()) {
        const r = recorrer(ruta, prof + 1);
        if (r) return r;
      }
    }
    return null;
  };
  for (const base of bases) {
    try {
      for (const c of fs.readdirSync(base).filter((x) => x.startsWith('chromium_headless_shell')).sort().reverse()) {
        const r = recorrer(path.join(base, c));
        if (r) return r;
      }
    } catch {
      // sin esa carpeta
    }
  }
  return null;
}

const pw = cargarPlaywright();
const hayLote = fs.existsSync(path.join(EJEMPLO, 'data/mensajes/2.json'));
const saltar = pw === null ? 'Playwright no está disponible' : false;

async function lanzar() {
  try {
    return await pw.chromium.launch({});
  } catch {
    const exe = buscarEjecutable();
    if (exe) {
      try {
        return await pw.chromium.launch({ executablePath: exe });
      } catch {
        // sin navegador
      }
    }
    return null;
  }
}

// ---- Servidor estático con lo cambiado solo en memoria ----
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.txt': 'text/plain', '.xml': 'application/xml' };
const SUPERPUESTO = /^\/(data\/mensajes|fonts\/mensajes)\//;
let servidor = null;
let puerto = 0;
let cspOriginal = true;

function servir() {
  const s = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    const base = SUPERPUESTO.test(url.pathname) && hayLote ? EJEMPLO : RAIZ;
    let ruta = path.resolve(path.join(base, decodeURIComponent(url.pathname)));
    if (!ruta.startsWith(base)) return void res.writeHead(403).end();
    try {
      if (fs.statSync(ruta).isDirectory()) ruta = path.join(ruta, 'index.html');
      let cuerpo = fs.readFileSync(ruta);
      if (url.pathname === '/js/estadisticas.js') {
        cuerpo = cuerpo
          .toString('utf8')
          .replace('export const URL_ESTADISTICAS = null;', `export const URL_ESTADISTICAS = '${URL_SERVICIO}';`)
          .replace("['identifaiit.com']", "['127.0.0.1']");
      } else if (path.extname(ruta) === '.html') {
        let html = cuerpo.toString('utf8');
        if (html.includes(CSP)) html = html.replace(CSP, cspDe(URL_SERVICIO));
        else cspOriginal = false;
        cuerpo = html;
      }
      res.writeHead(200, { 'content-type': TIPOS[path.extname(ruta)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(cuerpo);
    } catch {
      res.writeHead(404).end('no');
    }
  });
  return new Promise((resolver) => s.listen(0, '127.0.0.1', () => resolver(s)));
}

let chromium = null;
before(async () => {
  if (saltar) return;
  servidor = await servir();
  puerto = servidor.address().port;
  chromium = await lanzar();
  console.log(`# chromium=${chromium ? 'si' : 'NO'} lote-mensajes=${hayLote ? 'si' : 'NO'}`);
  if (GRABAR) fs.mkdirSync(DIR, { recursive: true });
});
after(async () => {
  await chromium?.close();
  servidor?.close();
});

// Los saltos se deciden al ejecutar (el navegador se lanza en before).
function prueba(nombre, { extra = null, ...opciones }, fn) {
  test(nombre, opciones, async (t) => {
    const motivo = saltar || (chromium ? false : 'Chromium no se pudo lanzar') || (typeof extra === 'function' ? extra() : false);
    if (motivo) return void t.skip(motivo);
    await fn(t);
  });
}

// ---- Servicio simulado ----
const DORMIR = (ms) => new Promise((r) => setTimeout(r, ms));
async function servicioFalso(ctx, { post = { estado: 'nuevo', n: 143, peores: 96, plenos: 11 }, consulta = { n: 143, peores: 96, plenos: 11 }, retardoMs = 0, fallar = false } = {}) {
  const peticiones = [];
  await ctx.route(`${URL_SERVICIO}/**`, async (route) => {
    const r = route.request();
    const dato = { metodo: r.method(), url: r.url(), tipo: r.headers()['content-type'] ?? '', cuerpo: r.postData() ?? null };
    peticiones.push(dato);
    if (retardoMs) await DORMIR(retardoMs);
    if (fallar) return void route.abort().catch(() => {});
    await route
      .fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: JSON.stringify(r.method() === 'POST' ? post : consulta) })
      .catch(() => {});
  });
  return peticiones;
}

// «Hoy» es el día pedido (12:00 UTC = 13:00 en Madrid): solo se desplaza Date.
async function fijarFecha(page, fecha) {
  const desfase = Date.parse(`${fecha}T12:00:00Z`) - Date.now();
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
  }, { desfase });
}

async function contexto({ ancho, alto, idioma }) {
  const ctx = await chromium.newContext({ viewport: { width: ancho, height: alto }, locale: idioma === 'es' ? 'es-ES' : 'en-US' });
  await ctx.route(
    (url) => !(url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.hostname === 'estadisticas.prueba.test'),
    (r) => r.abort()
  );
  return ctx;
}

async function abrir(ctx, ruta, { fecha = HOY, host = '127.0.0.1', esperar = null } = {}) {
  const page = await ctx.newPage();
  page.errores = [];
  page.on('pageerror', (e) => page.errores.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.errores.push(m.text());
  });
  if (fecha !== null) await fijarFecha(page, fecha);
  await page.goto(`http://${host}:${puerto}${ruta}`);
  if (esperar) await page.waitForSelector(esperar);
  else await page.waitForFunction(() => /\d\d:\d\d:\d\d/.test(document.getElementById('portada-cuenta-atras')?.textContent ?? ''));
  return page;
}

// ---- Jugar ----
async function empezar(page, reto) {
  await page.click(`#pantalla-portada [data-reto-boton="${reto}"]`);
  await page.waitForSelector('#pantalla-instrucciones:not([hidden])');
  await page.click('#pantalla-instrucciones [data-accion="empezar"]');
}

async function jugarPruebas(page, reto) {
  await empezar(page, reto);
  for (let i = 0; i < 5; i++) {
    await page.waitForSelector('#pantalla-caso:not([hidden])[data-fase="pregunta"]');
    await page.click('#caso-botones [data-voto="autentica"]');
    await page.waitForSelector('#pantalla-caso[data-fase="veredicto"]');
    await page.click('#pantalla-caso [data-accion="siguiente"]');
  }
  await page.waitForSelector('#pantalla-resultado:not([hidden])');
}

async function jugarCaja(page) {
  await empezar(page, 'caja');
  await page.waitForSelector('#pantalla-caja:not([hidden])');
  const intentos = ['1234', '5678', '9012', '3456', '7890', '2345', '6789', '0123', '4567', '8901', '1357', '2468'];
  for (const intento of intentos) {
    if (await page.locator('#pantalla-caja[data-final="no"]').count() === 0) break;
    await page.waitForSelector('#pantalla-caja[data-animacion="no"]');
    for (const c of intento) await page.click(`#caja-teclado [data-cifra="${c}"]`);
    await page.click('#pantalla-caja [data-accion="caja-probar"]');
    await page.waitForTimeout(150);
    if (await page.locator('#pantalla-caja[data-animacion]:not([data-animacion="no"])').count()) await page.click('#pantalla-caja');
  }
  try {
    await page.waitForSelector('#pantalla-caja [data-accion="siguiente"]:not([hidden])', { timeout: 15000 });
  } catch (e) {
    await foto(page, 'fallo-caja');
    throw e;
  }
  // La animación final se salta tocando; el botón responde cuando ya no hay animación.
  for (let k = 0; k < 20 && (await page.locator('#pantalla-caja[data-animacion="no"]').count()) === 0; k++) {
    await page.mouse.click(5, 5).catch(() => {});
    await page.waitForTimeout(250);
  }
  await page.click('#pantalla-caja [data-accion="siguiente"]');
  try {
    await page.waitForSelector('#pantalla-resultado:not([hidden])', { timeout: 6000 });
  } catch (e) {
    await foto(page, 'fallo-caja-resultado');
    throw e;
  }
}

async function jugarMensaje(page) {
  await empezar(page, 'mensaje');
  for (let i = 0; i < 5; i++) {
    await page.waitForSelector('#pantalla-mensaje:not([hidden])[data-fase="responder"][data-cargando="no"]');
    // El mensaje está presentado (activo) cuando la pista se puede pedir.
    await page.waitForFunction(() => !document.getElementById('mensaje-pista').disabled);
    const r = await page.evaluate(() => {
      const b = document.getElementById('mensaje-lienzo').getBoundingClientRect();
      return { x: b.x, y: b.y, w: b.width, h: b.height };
    });
    // Un punto de Europa; si un control del mapa lo tapa, se desplaza unos grados.
    let p = null;
    for (const [dla, dlo] of [[0, 0], [-6, 0], [0, -6], [6, 0], [0, 6]]) {
      const { px, py } = aPantalla(vistaInicial(r.w, r.h), proyectar(48 + dla, 10 + dlo));
      p = { x: r.x + px, y: r.y + py };
      if (!(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('#mensaje-zoom') != null, p))) break;
    }
    await page.mouse.click(p.x, p.y);
    await page.waitForSelector('#pantalla-mensaje[data-eleccion="punto"]');
    await page.click('#pantalla-mensaje [data-accion="mensaje-confirmar"]');
    await page.waitForSelector('#pantalla-mensaje[data-fase="revelacion"]');
    await page.click('#pantalla-mensaje [data-accion="siguiente"]');
  }
  await page.waitForSelector('#pantalla-resultado:not([hidden])');
}

const JUEGOS = [
  ['imagenes', (p) => jugarPruebas(p, 'imagenes'), 'normal'],
  ['afirmaciones', (p) => jugarPruebas(p, 'afirmaciones'), null],
  ['caja', jugarCaja, 'normal'],
  ['mensaje', jugarMensaje, null]
];

const sinScroll = (page) => page.evaluate(() => ({ scroll: document.documentElement.scrollHeight, alto: window.innerHeight, ancho: document.documentElement.scrollWidth, anchoV: window.innerWidth }));
const textoPosicion = (page, id = 'resultado-posicion') => page.evaluate((i) => (document.getElementById(i).hidden ? null : document.getElementById(i).textContent), id);
const posts = (peticiones) => peticiones.filter((p) => p.metodo === 'POST');
const gets = (peticiones) => peticiones.filter((p) => p.metodo === 'GET');

async function foto(page, nombre) {
  if (GRABAR) await page.screenshot({ path: path.join(DIR, `${nombre}.png`) });
}

// ---- 665: el resultado con porcentaje, los cuatro juegos ----
for (const [ancho, alto, idioma] of [[390, 844, 'en'], [640, 360, 'es']]) {
  for (const [juego, jugar, modo] of JUEGOS) {
    prueba(`665: ${juego} muestra «superado al 67 %», un solo POST y sin scroll (${ancho}x${alto}, ${idioma})`, { extra: () => (juego === 'mensaje' && !hayLote ? 'falta el lote de prueba de mensajes' : false), timeout: 90000 }, async () => {
      const ctx = await contexto({ ancho, alto, idioma });
      const peticiones = await servicioFalso(ctx);
      const page = await abrir(ctx, `/${idioma}/`);
      await jugar(page);
      await page.waitForSelector('#resultado-posicion:not([hidden])', { timeout: 6000 });
      const esperado = TEXTOS[idioma].estadisticas.posicion.replace('{x}', '67');
      assert.equal(await textoPosicion(page), esperado);
      assert.equal(await page.locator('#resultado-posicion .posicion-cifra').first().textContent(), '67');
      // 96/143 -> 67: la cifra va en ámbar con la clase del contrato
      const envio = posts(peticiones);
      assert.equal(envio.length, 1, 'un solo POST');
      assert.match(envio[0].tipo, /^text\/plain/);
      const cuerpo = JSON.parse(envio[0].cuerpo);
      assert.deepEqual(Object.keys(cuerpo).sort(), ['fecha', 'juego', 'modo', 'partida', 'v', 'valor']);
      assert.equal(cuerpo.juego, juego);
      assert.equal(cuerpo.fecha, HOY);
      assert.equal(cuerpo.modo, modo);
      assert.ok(Number.isInteger(cuerpo.valor) && cuerpo.valor >= 0 && cuerpo.valor <= (juego === 'mensaje' ? 5000 : juego === 'caja' ? 8 : 5));
      assert.match(cuerpo.partida, /^[A-Za-z0-9_-]{22}$/);
      // DP-216: ninguna clave de estadísticas y el id de la partida ya no está en el almacenamiento (envío confirmado)
      const guardado = await page.evaluate(() => ({ claves: Object.keys(localStorage), volcado: JSON.stringify(localStorage) }));
      assert.deepEqual(guardado.claves.filter((k) => /estad/i.test(k)), [], 'sin clave de estadísticas');
      assert.equal(guardado.volcado.includes(cuerpo.partida), false, 'el id de la partida no queda guardado');
      assert.match(guardado.volcado, /est\\":\{\\"estado\\":\\"enviado/);
      const m = await sinScroll(page);
      assert.ok(m.scroll <= m.alto, `scroll vertical ${m.scroll} > ${m.alto}`);
      assert.ok(m.ancho <= m.anchoV, 'scroll horizontal');
      assert.deepEqual(page.errores, []);
      await foto(page, `${ancho}x${alto}-${idioma}-posicion-${juego}`);

      // Recargar: ya-jugado consulta con GET y no manda otro POST
      await page.reload();
      await page.waitForFunction(() => /\d\d:\d\d:\d\d/.test(document.getElementById('portada-cuenta-atras')?.textContent ?? ''));
      await page.click(`#pantalla-portada [data-reto-boton="${juego}"]`);
      await page.waitForSelector('#pantalla-ya-jugado:not([hidden])');
      await page.waitForSelector('#ya-jugado-posicion:not([hidden])', { timeout: 6000 });
      assert.equal(await textoPosicion(page, 'ya-jugado-posicion'), esperado);
      assert.equal(posts(peticiones).length, 1, 'recargar no manda otro POST');
      assert.ok(gets(peticiones).length >= 1);
      const m2 = await sinScroll(page);
      assert.ok(m2.scroll <= m2.alto, `ya-jugado: scroll vertical ${m2.scroll} > ${m2.alto}`);
      await foto(page, `${ancho}x${alto}-${idioma}-posicion-${juego}-ya-jugado`);
      await ctx.close();
    });
  }
}

prueba('665: con pleno (valor guardado = máximo) se añade «Pleno, como el 8 %»; la línea más larga cabe sin scroll', { timeout: 90000 }, async () => {
  for (const [ancho, alto] of TAMANOS) {
    for (const idioma of ['en', 'es']) {
      const ctx = await contexto({ ancho, alto, idioma });
      await servicioFalso(ctx);
      const page = await abrir(ctx, `/${idioma}/`);
      await jugarPruebas(page, 'afirmaciones');
      await page.waitForSelector('#resultado-posicion:not([hidden])', { timeout: 6000 });
      // Se deja guardado un pleno (5 aciertos) como si hubiera salido así y se vuelve a la pantalla de ya jugado.
      await page.evaluate(() => {
        const k = 'identifaiit.v3';
        const r = JSON.parse(localStorage.getItem(k));
        for (const p of Object.values(r.retos.afirmaciones.partidas)) p.est = { estado: 'enviado', modo: '-', valor: 5 };
        localStorage.setItem(k, JSON.stringify(r));
      });
      await page.reload();
      await page.waitForFunction(() => /\d\d:\d\d:\d\d/.test(document.getElementById('portada-cuenta-atras')?.textContent ?? ''));
      await page.click('#pantalla-portada [data-reto-boton="afirmaciones"]');
      await page.waitForSelector('#ya-jugado-posicion:not([hidden])', { timeout: 6000 });
      const textos = TEXTOS[idioma].estadisticas;
      const esperado = textos.posicion.replace('{x}', '67') + textos.separador + textos.pleno.replace('{y}', '8');
      assert.equal(await textoPosicion(page, 'ya-jugado-posicion'), esperado);
      assert.deepEqual(await page.locator('#ya-jugado-posicion .posicion-cifra').allTextContents(), ['67', '8']);
      const m = await sinScroll(page);
      assert.ok(m.scroll <= m.alto, `ya-jugado ${idioma} ${ancho}x${alto}: ${m.scroll} > ${m.alto}`);
      await foto(page, `${ancho}x${alto}-${idioma}-posicion-pleno-ya-jugado`);
      // La misma línea en el resultado (se fuerza el texto más largo en el elemento real del resultado)
      await page.click('#pantalla-ya-jugado [data-accion="volver-portada"]');
      await page.evaluate(() => {
        // Sin pasar por el servicio: se pone el texto más largo en el elemento del resultado y se muestra esa pantalla.
        for (const s of document.querySelectorAll('.pantalla')) s.hidden = s.id !== 'pantalla-resultado';
      });
      await page.evaluate((t) => {
        const el = document.getElementById('resultado-posicion');
        el.textContent = t;
        el.hidden = false;
      }, esperado);
      const m2 = await sinScroll(page);
      assert.ok(m2.scroll <= m2.alto, `resultado ${idioma} ${ancho}x${alto}: ${m2.scroll} > ${m2.alto}`);
      await foto(page, `${ancho}x${alto}-${idioma}-posicion-pleno-resultado`);
      await ctx.close();
    }
  }
});

prueba('665: con pocos jugadores se ve el aviso de pocos detectives', { timeout: 60000 }, async () => {
  for (const idioma of ['en', 'es']) {
    const ctx = await contexto({ ancho: 390, alto: 844, idioma });
    await servicioFalso(ctx, { post: { estado: 'nuevo', n: 12, peores: 6, plenos: 1 } });
    const page = await abrir(ctx, `/${idioma}/`);
    await jugarPruebas(page, 'afirmaciones');
    await page.waitForSelector('#resultado-posicion:not([hidden])', { timeout: 6000 });
    assert.equal(await textoPosicion(page), TEXTOS[idioma].estadisticas.pocos);
    const m = await sinScroll(page);
    assert.ok(m.scroll <= m.alto);
    await ctx.close();
  }
});

prueba('665: con el servicio caído o sin respuesta no se ve nada y el juego sigue igual', { timeout: 90000 }, async () => {
  const lento = await contexto({ ancho: 390, alto: 844, idioma: 'en' });
  const pLento = await servicioFalso(lento, { retardoMs: 6000 });
  const a = await abrir(lento, '/en/');
  const t0 = Date.now();
  await jugarPruebas(a, 'afirmaciones');
  assert.ok(Date.now() - t0 < 30000);
  // El resultado se pinta ya, sin esperar al servicio
  assert.equal(await a.locator('#resultado-aciertos').isVisible(), true);
  await a.waitForTimeout(4800); // pasan los 4 s del tiempo máximo
  assert.equal(await textoPosicion(a), null);
  assert.equal(await a.locator('#resultado-posicion').isHidden(), true);
  assert.ok(posts(pLento).length >= 1);
  const m = await sinScroll(a);
  assert.ok(m.scroll <= m.alto);
  const finLento = await a.evaluate(() => document.getElementById('resultado-racha').textContent);
  assert.match(finLento, /^\d+$/);
  await lento.close();

  const caido = await contexto({ ancho: 390, alto: 844, idioma: 'es' });
  const pCaido = await servicioFalso(caido, { fallar: true });
  const b = await abrir(caido, '/es/');
  await jugarPruebas(b, 'afirmaciones');
  await b.waitForTimeout(800);
  assert.equal(await textoPosicion(b), null);
  assert.ok(posts(pCaido).length >= 1);
  assert.deepEqual(b.errores, []);
  await caido.close();
});

prueba('665: un caso anterior, la previsualización y localhost sin parchear no hacen ninguna petición al servicio', { timeout: 90000 }, async () => {
  const ctx = await contexto({ ancho: 390, alto: 844, idioma: 'en' });
  const peticiones = await servicioFalso(ctx);
  // Caso anterior: ?reto=R&caso=N
  const a = await abrir(ctx, '/en/?reto=afirmaciones&caso=1', { esperar: '#pantalla-instrucciones:not([hidden])' });
  await a.waitForSelector('#pantalla-instrucciones:not([hidden])');
  await a.click('#pantalla-instrucciones [data-accion="empezar"]');
  for (let i = 0; i < 5; i++) {
    await a.waitForSelector('#pantalla-caso:not([hidden])[data-fase="pregunta"]');
    await a.click('#caso-botones [data-voto="autentica"]');
    await a.waitForSelector('#pantalla-caso[data-fase="veredicto"]');
    await a.click('#pantalla-caso [data-accion="siguiente"]');
  }
  await a.waitForSelector('#pantalla-resultado:not([hidden])');
  await a.waitForTimeout(800);
  assert.equal(await textoPosicion(a), null);
  assert.equal(await a.evaluate(() => JSON.stringify(localStorage).includes('\\"est\\":')), false, 'sin estado de envío');
  await a.close();
  // Previsualización de un día con ?fecha=
  const b = await abrir(ctx, '/en/?fecha=2026-12-20', { fecha: null, esperar: '#pantalla-portada:not([hidden])' });
  await jugarPruebas(b, 'afirmaciones');
  await b.waitForTimeout(800);
  assert.equal(await textoPosicion(b), null);
  assert.equal(await b.evaluate(() => JSON.stringify(localStorage).includes('\\"est\\":')), false);
  await b.close();
  // localhost (no está en HOSTS_ESTADISTICAS de la copia de prueba)
  const c = await abrir(ctx, '/en/', { host: 'localhost' });
  await jugarPruebas(c, 'afirmaciones');
  await c.waitForTimeout(800);
  assert.equal(await textoPosicion(c), null);
  assert.equal(await c.evaluate(() => JSON.stringify(localStorage).includes('\\"est\\":')), false);
  assert.equal(peticiones.length, 0, `peticiones al servicio: ${JSON.stringify(peticiones)}`);
  await ctx.close();
});

// ---- 666: CSP ----
prueba('666: la CSP de la copia lleva el origen del servicio en connect-src y sin URL es la de hoy', { timeout: 30000 }, async () => {
  assert.equal(cspOriginal, true, 'las páginas generadas llevan la CSP sin URL (la de hoy)');
  assert.ok(cspDe(URL_SERVICIO).includes(`connect-src 'self' https://cloudflareinsights.com ${URL_SERVICIO};`));
  assert.equal(CSP, cspDe(null));
  for (const idioma of ['en', 'es']) {
    const html = fs.readFileSync(path.join(RAIZ, idioma, 'index.html'), 'utf8');
    assert.ok(html.includes(`content="${CSP}"`), `${idioma}/index.html: CSP de hoy`);
    assert.ok(!html.includes('workers.dev') && !html.includes('prueba.test'));
  }
  const ctx = await contexto({ ancho: 390, alto: 844, idioma: 'en' });
  await servicioFalso(ctx);
  const page = await abrir(ctx, '/en/');
  const meta = await page.evaluate(() => document.querySelector('meta[http-equiv="Content-Security-Policy"]').content);
  assert.equal(meta, cspDe(URL_SERVICIO));
  await jugarPruebas(page, 'afirmaciones');
  await page.waitForSelector('#resultado-posicion:not([hidden])', { timeout: 6000 });
  assert.deepEqual(page.errores, [], 'el POST no da error de CSP');
  await ctx.close();
});
