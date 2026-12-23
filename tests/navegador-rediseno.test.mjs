// Pruebas de navegador del rediseño de Imágenes y ¿Dato o Bulo? (spec 22.12, criterios 679 a 709; tarea 287).
//   npx --yes -p playwright node --test tests/navegador-rediseno.test.mjs
// Sin Playwright (npm test normal) se salta. Variables opcionales (separadas por comas):
//   MOTORES=chromium,webkit  IDIOMAS=en,es  TAMANOS=360x640,390x844  CAPTURAS=0 (no guarda PNG)
// Recorre, con un contexto limpio por reto/modo (un solo intento al día), las pantallas de Imágenes (instrucciones,
// partida en Investigador, Normal y Extremo con el sobre sellado, revelación, resultado, ya jugado) y de ¿Dato o Bulo?
// y comprueba en cada una: sin scroll, controles >= 44 px, sin errores de consola propios, anti-trampas en nombres
// y nada de verdad en el DOM durante la partida. Los fallos no paran el recorrido: se acumulan y se resumen al final
// (y en capturas/rediseno/informe.json). Capturas: capturas/rediseno/{juego}-{pantalla}-{motor}-{idioma}-{ancho}x{alto}.png.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { contienePalabraProhibida } from '../herramientas/temas.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(RAIZ, 'capturas/rediseno');
const GRABAR = process.env.CAPTURAS !== '0';
const lista = (v, def) => (v ? v.split(',').map((x) => x.trim()).filter(Boolean) : def);
const TAMANOS = lista(process.env.TAMANOS, ['360x640', '390x844', '640x360', '1280x720', '1920x1080']).map((x) => x.split('x').map(Number));
const IDIOMAS = lista(process.env.IDIOMAS, ['en', 'es']);
const MOTORES = lista(process.env.MOTORES, ['chromium', 'webkit']);

function cargarPlaywright() {
  try {
    const bin = process.env.PATH.split(path.delimiter).find((d) => /node_modules[\\/]\.bin$/.test(d) && fs.existsSync(path.join(d, '..', 'playwright')));
    return bin ? createRequire(path.join(bin, '..', 'x.js'))('playwright') : null;
  } catch {
    return null;
  }
}

function buscarEjecutable(prefijo, nombres) {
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
      for (const c of fs.readdirSync(base).filter((x) => x.startsWith(prefijo)).sort().reverse()) {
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
const saltar = pw === null ? 'Playwright no está disponible' : false;

async function lanzar(tipo) {
  try {
    return await pw[tipo].launch();
  } catch (e) {
    const exe = tipo === 'chromium' ? buscarEjecutable('chromium_headless_shell', ['chrome-headless-shell.exe', 'chrome-headless-shell', 'chrome.exe', 'chrome']) : buscarEjecutable('webkit-', ['Playwright.exe', 'pw_run.sh']);
    if (exe) {
      try {
        return await pw[tipo].launch({ executablePath: exe });
      } catch {
        // sin navegador
      }
    }
    console.log(`# ${tipo} no se pudo lanzar: ${String(e.message).split('\n')[0]}`);
    return null;
  }
}

// ---- Servidor estático ----
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.txt': 'text/plain', '.xml': 'application/xml' };
function servir() {
  const s = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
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

// ---- Comprobaciones dentro de la página ----
function medirEnPagina() {
  const visible = (el) => {
    if (!el.getClientRects().length) return false;
    if (typeof el.checkVisibility === 'function' && !el.checkVisibility({ checkVisibilityCSS: true })) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const se = document.scrollingElement;
  const res = {
    pantalla: document.getElementById('app')?.dataset.pantalla ?? null,
    ventana: [innerWidth, innerHeight],
    documento: { alto: se.scrollHeight, ancho: se.scrollWidth },
    secciones: [],
    pequenos: [],
    nombres: [],
    verdades: document.querySelectorAll('[data-verdad]').length
  };
  for (const s of document.querySelectorAll('.pantalla')) {
    if (visible(s) && s.scrollHeight > s.clientHeight + 1) res.secciones.push({ id: s.id, scrollHeight: s.scrollHeight, clientHeight: s.clientHeight });
  }
  const dentroDeDialogoCerrado = (el) => !!el.closest('dialog:not([open])');
  const objetivos = document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button], [tabindex="0"]');
  for (const el of objetivos) {
    if (dentroDeDialogoCerrado(el) || el.closest('.solo-lectores') || el.closest('[aria-hidden="true"]')) continue;
    let caja = el;
    if (el.matches('input[type=radio], input[type=checkbox]')) {
      const et = el.labels && el.labels[0];
      if (et) caja = et;
    }
    if (!visible(caja)) continue;
    const r = caja.getBoundingClientRect();
    const minAlto = el.matches('[data-voto]') && innerHeight <= 360 ? 48 : 44;
    if (r.height < minAlto - 0.5 || r.width < 44 - 0.5) {
      res.pequenos.push({ el: (el.id ? '#' + el.id : el.tagName.toLowerCase()) + (el.dataset.accion ? `[${el.dataset.accion}]` : '') + (el.dataset.voto ? '[voto]' : ''), ancho: Math.round(r.width * 10) / 10, alto: Math.round(r.height * 10) / 10, minAlto });
    }
  }
  const vistos = new Set();
  const anota = (tipo, valor) => {
    const k = tipo + '|' + valor;
    if (valor && !vistos.has(k)) {
      vistos.add(k);
      res.nombres.push({ tipo, valor });
    }
  };
  for (const el of document.querySelectorAll('*')) {
    if (el.id) anota('id', el.id);
    for (const c of el.classList) anota('clase', c);
    if (el.hasAttribute('alt')) anota('alt', el.getAttribute('alt'));
    for (const a of el.attributes) {
      if (a.name.startsWith('data-') && a.name !== 'data-verdad') {
        anota('data-nombre', a.name);
        anota('data-valor ' + a.name, a.value);
      }
    }
  }
  return res;
}

// Que durante la partida no hay verdad en el DOM (22.12, 691, 692, 703).
function secretosEnPagina() {
  const vacios = ['veredicto-resumen', 'veredicto-aclaracion-texto', 'veredicto-confesion-texto', 'veredicto-sello', 'afirmacion-sello', 'prueba-sello', 'prueba-etiqueta', 'veredicto-banda-texto', 'veredicto-texto'];
  const problemas = [];
  if (document.querySelectorAll('[data-verdad]').length) problemas.push('hay data-verdad antes de responder');
  for (const id of vacios) {
    const el = document.getElementById(id);
    if (el && el.textContent.trim()) problemas.push(`#${id} no está vacío: «${el.textContent.trim().slice(0, 40)}»`);
  }
  const det = document.getElementById('veredicto-detalles');
  if (det && det.children.length) problemas.push('#veredicto-detalles tiene detalles');
  const rev = document.getElementById('resultado-revision');
  if (rev && rev.children.length) problemas.push('#resultado-revision ya tiene pruebas');
  const veredicto = document.getElementById('veredicto');
  if (veredicto && !veredicto.hidden && veredicto.getClientRects().length) problemas.push('#veredicto visible');
  if (document.querySelectorAll('#afirmacion-texto').length > 1) problemas.push('más de una afirmación en el DOM');
  return problemas;
}

// ---- Recorrido ----
const fallos = [];
const filas = [];

function esErrorAjeno(msg, origen) {
  const url = msg.location()?.url ?? '';
  const texto = msg.text();
  if (/googlesyndication|adsbygoogle|cloudflare|cloudflareinsights|Content[- ]Security|violates the following|Refused to/i.test(texto + ' ' + url)) return true;
  if (url && !url.startsWith(origen)) return true;
  if (/Failed to load resource/i.test(texto) && url && !url.startsWith(origen)) return true;
  return false;
}

async function recorrer(motor, navegador, idioma, [ancho, alto], origen) {
  const etiqueta = `${motor}-${idioma}-${ancho}x${alto}`;
  const base = `${origen}/${idioma}/`;

  async function contexto(juego) {
    const ctx = await navegador.newContext({ viewport: { width: ancho, height: alto }, locale: idioma === 'es' ? 'es-ES' : 'en-US' });
    const page = await ctx.newPage();
    const errores = [];
    page.on('pageerror', (e) => errores.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error' && !esErrorAjeno(m, origen)) errores.push(`console: ${m.text().slice(0, 160)}`);
    });
    await page.route('**/*', (route) => (route.request().url().startsWith(origen) ? route.continue() : route.abort()));
    return { ctx, page, errores, juego };
  }

  async function revisar(c, pantalla, { partida = false } = {}) {
    const { page, juego } = c;
    await page.waitForTimeout(450);
    const nombre = `${juego}-${pantalla}-${etiqueta}`;
    const captura = path.join('capturas/rediseno', `${nombre}.png`);
    if (GRABAR) await page.screenshot({ path: path.join(RAIZ, captura) });
    const m = await page.evaluate(medirEnPagina);
    const anota = (tipo, detalle) => fallos.push({ juego, pantalla, motor, idioma, tamano: `${ancho}x${alto}`, tipo, detalle, captura });
    const total = fallos.length;
    if (m.documento.alto > m.ventana[1] + 1 || m.documento.ancho > m.ventana[0] + 1) anota('scroll', `documento scrollHeight ${m.documento.alto} vs innerHeight ${m.ventana[1]}; scrollWidth ${m.documento.ancho} vs ${m.ventana[0]}`);
    for (const s of m.secciones) anota('scroll', `${s.id} scrollHeight ${s.scrollHeight} vs clientHeight ${s.clientHeight}`);
    for (const p of m.pequenos) anota('objetivo', `${p.el} mide ${p.ancho}x${p.alto} (mínimo 44x${p.minAlto})`);
    for (const n of m.nombres) {
      const hallada = contienePalabraProhibida(n.valor);
      if (hallada) anota('anti-trampas', `${n.tipo} «${n.valor}» contiene «${hallada}»`);
    }
    if (partida) for (const p of await page.evaluate(secretosEnPagina)) anota('secreto', p);
    for (const e of c.errores.splice(0)) anota('consola', e);
    filas.push({ juego, pantalla, motor, idioma, tamano: `${ancho}x${alto}`, ok: fallos.length === total, captura });
  }

  const pantallaActual = (page) => page.evaluate(() => document.getElementById('app').dataset.pantalla);
  const esperar = (page, p, timeout = 20000) => page.waitForFunction((x) => document.getElementById('app').dataset.pantalla === x, p, { timeout });
  async function pulsar(c, selector) {
    const loc = c.page.locator(selector).first();
    try {
      await loc.click({ timeout: 4000 });
    } catch {
      fallos.push({ juego: c.juego, pantalla: await pantallaActual(c.page), motor, idioma, tamano: `${ancho}x${alto}`, tipo: 'clic', detalle: `${selector} no se pudo pulsar con el ratón (se fuerza)`, captura: '' });
      await loc.evaluate((el) => el.click());
    }
  }
  async function abrirReto(c, reto) {
    await c.page.goto(base, { waitUntil: 'load' });
    await esperar(c.page, 'portada');
    await pulsar(c, `[data-reto-boton="${reto}"]`);
  }

  // Responde todas las pruebas de un caso en curso. Revisa la primera pregunta, su revelación y (si procede) el sobre.
  async function jugar(c, { sufijo, sobre }) {
    const { page } = c;
    await esperar(page, 'caso', 30000);
    await page.waitForFunction(() => { const s = document.getElementById('pantalla-caso'); if (s.dataset.fase !== 'pregunta') return false; const t = document.getElementById('afirmacion-texto'); const img = document.querySelector('#prueba-marco .prueba-img'); return (t && t.textContent.trim().length > 0 && document.getElementById('app').dataset.reto === 'afirmaciones') || (!!img && img.complete && img.naturalWidth > 0); }, null, { timeout: 15000 }).catch(() => {});
    await revisar(c, `caso-${sufijo}`, { partida: true });
    if (sobre) {
      const hay = await page.waitForFunction(() => document.getElementById('pantalla-caso').dataset.tapada === 'si', null, { timeout: 8000 }).then(() => true, () => false);
      if (hay) await revisar(c, `sobre-${sufijo}`, { partida: true });
      else fallos.push({ juego: c.juego, pantalla: `sobre-${sufijo}`, motor, idioma, tamano: `${ancho}x${alto}`, tipo: 'sobre', detalle: 'el sobre no apareció en 8 s', captura: '' });
    }
    for (let i = 1; i <= 5; i++) {
      await page.waitForFunction(() => { const s = document.getElementById('pantalla-caso'); if (s.dataset.fase !== 'pregunta') return false; const t = document.getElementById('afirmacion-texto'); const img = document.querySelector('#prueba-marco .prueba-img'); return (t && t.textContent.trim().length > 0 && document.getElementById('app').dataset.reto === 'afirmaciones') || (!!img && img.complete && img.naturalWidth > 0); }, null, { timeout: 15000 });
      await page.waitForTimeout(150);
      if (i > 1 && i < 5) {
        const probs = await page.evaluate(secretosEnPagina);
        for (const p of probs) fallos.push({ juego: c.juego, pantalla: `caso-${sufijo}-${i}`, motor, idioma, tamano: `${ancho}x${alto}`, tipo: 'secreto', detalle: p, captura: '' });
      }
      await page.evaluate(() => document.querySelector('#caso-botones [data-voto]').click());
      await page.waitForFunction(() => document.getElementById('pantalla-caso').dataset.fase !== 'pregunta', null, { timeout: 8000 });
      if (i === 1) await revisar(c, `revelacion-${sufijo}`);
      if (i === 1) {
        const verdad = await page.evaluate(() => document.querySelectorAll('[data-verdad]').length);
        if (!verdad) fallos.push({ juego: c.juego, pantalla: `revelacion-${sufijo}`, motor, idioma, tamano: `${ancho}x${alto}`, tipo: 'revelación', detalle: 'no hay data-verdad tras responder', captura: '' });
      }
      await page.evaluate(() => document.querySelector('#pantalla-caso [data-accion="siguiente"]').click());
    }
    await esperar(page, 'resultado', 15000);
    await revisar(c, `resultado-${sufijo}`);
  }

  async function yaJugado(c, reto) {
    await abrirReto(c, reto);
    let p = await pantallaActual(c.page);
    for (let i = 0; i < 6 && p !== 'ya-jugado'; i++) {
      if (p === 'instrucciones') await pulsar(c, '#pantalla-instrucciones [data-accion="empezar"]');
      await c.page.waitForTimeout(300);
      p = await pantallaActual(c.page);
    }
    if (p !== 'ya-jugado') {
      fallos.push({ juego: c.juego, pantalla: 'ya-jugado', motor, idioma, tamano: `${ancho}x${alto}`, tipo: 'flujo', detalle: `no se llegó a ya-jugado (pantalla ${p})`, captura: '' });
      return;
    }
    await revisar(c, 'ya-jugado');
  }

  // Imágenes: instrucciones + Investigador (+ ya jugado), Normal y Extremo
  const modos = [['investigador', 'investigador', false], ['normal', 'normal', true], ['perro', 'extremo', true]];
  for (const [valor, sufijo, sobre] of modos) {
    const c = await contexto('imagenes');
    try {
      await abrirReto(c, 'imagenes');
      await esperar(c.page, 'instrucciones');
      if (valor === 'investigador') await revisar(c, 'instrucciones');
      await pulsar(c, `#modo-${valor}`);
      await pulsar(c, '#pantalla-instrucciones [data-accion="empezar"]');
      await jugar(c, { sufijo, sobre });
      if (valor === 'investigador') await yaJugado(c, 'imagenes');
    } catch (e) {
      fallos.push({ juego: 'imagenes', pantalla: `flujo-${sufijo}`, motor, idioma, tamano: `${ancho}x${alto}`, tipo: 'excepción', detalle: String(e.message).split('\n')[0], captura: '' });
    } finally {
      await c.ctx.close();
    }
  }

  // ¿Dato o Bulo?
  const c = await contexto('afirmaciones');
  try {
    await abrirReto(c, 'afirmaciones');
    await esperar(c.page, 'instrucciones');
    await revisar(c, 'instrucciones');
    await pulsar(c, '#pantalla-instrucciones [data-accion="empezar"]');
    await jugar(c, { sufijo: 'partida', sobre: false });
    await yaJugado(c, 'afirmaciones');
  } catch (e) {
    fallos.push({ juego: 'afirmaciones', pantalla: 'flujo', motor, idioma, tamano: `${ancho}x${alto}`, tipo: 'excepción', detalle: String(e.message).split('\n')[0], captura: '' });
  } finally {
    await c.ctx.close();
  }
}

test('rediseño de las pantallas de Imágenes y ¿Dato o Bulo? (22.12, 679 a 709)', { skip: saltar, timeout: 3 * 60 * 60 * 1000 }, async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const servidor = await servir();
  const origen = `http://127.0.0.1:${servidor.address().port}`;
  const motoresUsados = [];
  try {
    await Promise.all(
      MOTORES.map(async (motor) => {
        const navegador = await lanzar(motor);
        if (!navegador) return;
        motoresUsados.push(motor);
        try {
          for (const idioma of IDIOMAS) for (const tam of TAMANOS) await recorrer(motor, navegador, idioma, tam, origen);
        } finally {
          await navegador.close();
        }
      })
    );
  } finally {
    servidor.close();
  }
  fs.writeFileSync(path.join(DIR, 'informe.json'), JSON.stringify({ motores: motoresUsados, fallos, filas }, null, 1));
  console.log(`# pantallas revisadas: ${filas.length}; con fallos: ${filas.filter((f) => !f.ok).length}; fallos: ${fallos.length}`);
  for (const f of fallos) console.log(`# FALLO ${f.juego}/${f.pantalla} ${f.motor} ${f.idioma} ${f.tamano} [${f.tipo}] ${f.detalle} ${f.captura}`);
  assert.ok(motoresUsados.length > 0, 'ningún navegador disponible');
  assert.deepEqual(fallos, []);
});
