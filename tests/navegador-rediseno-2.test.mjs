// Pruebas de navegador del rediseño de La caja fuerte y Mensaje interceptado (spec 23.13, criterios 720 a 748; tarea 297).
//   npx --yes -p playwright node --test tests/navegador-rediseno-2.test.mjs
// Sin Playwright (npm test normal) o sin el lote de prueba del mensaje (npm run mensajes -- --ejemplo) se salta.
// Variables opcionales (separadas por comas):
//   MOTORES=chromium,webkit  IDIOMAS=en,es  TAMANOS=360x640,390x844  CAPTURAS=0 (no guarda PNG)
//   PANTALLAS=caja,mensaje  (solo esos juegos o pantallas: por prefijo de «juego-pantalla»; vacío = todas)
// Sirve el sitio con dos servidores estáticos locales: uno con lo publicado (la caja de hoy; el mensaje heredado n.º 3,
// 2026-12-23) y otro que superpone data/mensajes/ y fonts/mensajes/ con el lote de capturas/mensajes/ejemplo/ (mensajes
// v3 con pista, 2026-12-22). «Hoy» se fija desplazando Date del navegador a las 12:00 UTC del día pedido.
// En cada pantalla comprueba: sin scroll de página ni de sección, controles >= 44 px, sin errores de consola propios,
// nombres sin palabras prohibidas, columna y fondo (721, 722), barra (723, 724, 725) y, en las partidas, que no hay
// secretos en el DOM ni en el almacén (738, 739). Los fallos no paran el recorrido: se acumulan y se resumen al final
// y en capturas/rediseno-2/informe.json. Capturas: capturas/rediseno-2/{juego}-{pantalla}-{motor}-{idioma}-{ancho}x{alto}.png.
// No cubre (se comprueban a mano o en otros tests): contraste medido (741), foco con Tab (742), PNG de compartir (746)
// y los instantes de las animaciones (728, salvo movimiento reducido).
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { contienePalabraProhibida } from '../herramientas/temas.mjs';
import { palabraDeMensaje } from '../herramientas/paginas.mjs';
import { desofuscarFichaMensaje } from '../js/mensaje.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(RAIZ, 'capturas/rediseno-2');
const LOTE = path.join(RAIZ, 'capturas/mensajes/ejemplo');
const GRABAR = process.env.CAPTURAS !== '0';
const lista = (v, def) => (v ? v.split(',').map((x) => x.trim()).filter(Boolean) : def);
const TAMANOS = lista(process.env.TAMANOS, ['360x640', '390x844', '640x360', '1280x720', '1920x1080']).map((x) => x.split('x').map(Number));
const IDIOMAS = lista(process.env.IDIOMAS, ['en', 'es']);
const MOTORES = lista(process.env.MOTORES, ['chromium', 'webkit']);
const PANTALLAS = lista(process.env.PANTALLAS, []);
const quiere = (nombre) => PANTALLAS.length === 0 || PANTALLAS.some((f) => nombre.startsWith(f));
const FECHA_CAJA = '2026-12-23';
const FECHA_V3 = '2026-12-22'; // Mensaje n.º 2 del lote de prueba (versión 3, con pista)
const FECHA_HEREDADA = '2026-12-23'; // Mensaje n.º 3 publicado (versión 2, con sello)
const N_V3 = 2;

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
const hayLote = fs.existsSync(path.join(LOTE, `data/mensajes/${N_V3}.json`));
const saltar = pw === null ? 'Playwright no está disponible' : !hayLote ? 'falta el lote de prueba (npm run mensajes -- --ejemplo)' : false;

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
    console.log(`# ${tipo} no se pudo lanzar: ${String(e.message).split('\n').slice(0, 9).join(' ').slice(0, 700)}`);
    return null;
  }
}

// ---- Servidores estáticos (publicado y con el lote de prueba superpuesto) ----
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.txt': 'text/plain', '.xml': 'application/xml' };
const SUPERPUESTO = /^\/(data\/mensajes|fonts\/mensajes)\//;
function servir(conLote) {
  const s = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    const base = conLote && SUPERPUESTO.test(url.pathname) ? LOTE : RAIZ;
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

// ---- Comprobaciones dentro de la página ----
function medirEnPagina() {
  const visible = (el) => {
    if (!el.getClientRects().length) return false;
    if (typeof el.checkVisibility === 'function' && !el.checkVisibility({ checkVisibilityCSS: true })) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const app = document.getElementById('app');
  const se = document.scrollingElement;
  const rect = (el) => (el ? el.getBoundingClientRect() : null);
  const barra = document.getElementById('barra-juego');
  const seccion = [...document.querySelectorAll('#app > .pantalla')].find(visible) ?? null;
  const res = {
    pantalla: app.dataset.pantalla ?? null,
    reto: app.dataset.reto ?? null,
    ventana: [innerWidth, innerHeight],
    documento: { alto: se.scrollHeight, ancho: se.scrollWidth },
    secciones: [],
    pequenos: [],
    nombres: [],
    verdades: [...document.querySelectorAll('[data-verdad]')].map((e) => e.id || e.tagName),
    barra: barra && visible(barra) ? { ancho: rect(barra).width, izq: rect(barra).left, bloqueada: barra.dataset.bloqueada, logo: document.getElementById('barra-logo')?.getAttribute('aria-disabled'), menu: document.getElementById('barra-menu')?.getAttribute('aria-disabled'), archivo: document.getElementById('barra-archivo')?.getAttribute('aria-disabled'), ayuda: document.getElementById('barra-ayuda')?.getAttribute('aria-disabled'), idioma: [...barra.querySelectorAll('[data-accion="idioma"]')].map((b) => b.getAttribute('aria-disabled')), nombreLogo: [...document.querySelectorAll('#barra-logo [data-reto-nombre]')].filter(visible).map((e) => { const h = [...e.querySelectorAll('.logo-largo, .logo-corto')].filter(visible); return (h.length ? h.map((x) => x.textContent) : [e.textContent]).join('').trim(); }).join('|'), unaLinea: (() => { const l = document.getElementById('barra-logo'); return l ? l.scrollWidth <= l.clientWidth + 1 : true; })() } : null,
    seccion: seccion ? { id: seccion.id, ancho: rect(seccion).width, izq: rect(seccion).left } : null,
    fondo: getComputedStyle(app).backgroundImage,
    fondoTam: getComputedStyle(app).backgroundSize
  };
  for (const s of document.querySelectorAll('.pantalla')) {
    if (visible(s) && s.scrollHeight > s.clientHeight + 1) res.secciones.push({ id: s.id, scrollHeight: s.scrollHeight, clientHeight: s.clientHeight });
  }
  const objetivos = document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button], [tabindex="0"]');
  for (const el of objetivos) {
    if (el.closest('dialog:not([open])') || el.closest('.solo-lectores') || el.closest('[aria-hidden="true"]')) continue;
    let caja = el;
    if (el.matches('input[type=radio], input[type=checkbox]')) {
      const et = el.labels && el.labels[0];
      if (et) caja = et;
    }
    if (!visible(caja)) continue;
    if (el.id === 'mensaje-mapa') continue; // el mapa es una zona, no un botón
    // El crédito de Tatoeba es texto con enlaces (no un botón): fuera del criterio de objetivos.
    if (el.closest('#mensaje-credito, #mensaje-traduccion-credito, #ficha-mensaje-credito')) continue;
    const r = caja.getBoundingClientRect();
    if (r.height < 43.5 || r.width < 43.5) {
      res.pequenos.push({ el: (el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ')[0] : '')) + (el.dataset.accion ? `[${el.dataset.accion}]` : ''), ancho: Math.round(r.width * 10) / 10, alto: Math.round(r.height * 10) / 10 });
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

// Valores de la caja: LED, modo, filas y teclas.
function medirCaja() {
  const g = (id) => document.getElementById(id);
  const vis = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const r = (el) => el.getBoundingClientRect();
  const filas = [...document.querySelectorAll('#caja-registro li')].map((li) => ({ tipo: li.dataset.fila, alto: r(li).height, visible: vis(li) }));
  const registro = g('caja-registro');
  return {
    led: g('caja-led-intento').textContent,
    chip: g('caja-chip').textContent,
    modo: g('caja-modo').textContent,
    modoVisible: vis(g('caja-modo')),
    caso: g('caja-titulo-caso').textContent,
    ledOculto: g('caja-led').getAttribute('aria-hidden'),
    filas: filas.length,
    altoMinFila: Math.min(...filas.map((f) => f.alto)),
    registroScroll: registro.scrollHeight > registro.clientHeight + 1,
    lcdVisible: vis(g('caja-lcd')) && r(g('caja-lcd')).width > 20,
    teclas: [...document.querySelectorAll('.caja-tecla')].map((t) => ({ c: t.dataset.cifra, nota: t.dataset.nota, dis: t.getAttribute('aria-disabled'), ancho: r(t).width, alto: r(t).height, visible: vis(t) })),
    probar: g('caja-acciones') ? (() => { const b = document.querySelector('[data-accion="caja-probar"]'); return b ? { texto: b.textContent.trim(), alto: r(b).height, visible: vis(b), disabled: b.disabled } : null; })() : null,
    animacion: g('pantalla-caja').dataset.animacion,
    final: g('pantalla-caja').dataset.final
  };
}

// Valores del mensaje: panel radio, LED, pista, casillas, mapa y zoom.
function medirMensaje() {
  const g = (id) => document.getElementById(id);
  const vis = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).display !== 'none';
  const r = (el) => el.getBoundingClientRect();
  const rr = (el) => { const b = r(el); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
  const cas = g('mensaje-casillas');
  const pista = g('mensaje-pista');
  const largo = document.querySelector('#mensaje-led-etiqueta .largo');
  const corto = document.querySelector('#mensaje-led-etiqueta .corto');
  const zoom = [...document.querySelectorAll('#mensaje-zoom button')].map((b) => ({ a: b.getAttribute('data-accion'), ancho: r(b).width, alto: r(b).height }));
  const mapa = g('mensaje-mapa');
  const zoomR = r(g('mensaje-zoom'));
  const mapaR = r(mapa);
  return {
    fase: g('pantalla-mensaje').dataset.fase,
    ledPuntos: g('mensaje-led-puntos').textContent,
    chipPuntos: g('mensaje-chip-puntos').textContent,
    etiqueta: vis(largo) ? largo.textContent : corto.textContent,
    etiquetaLarga: vis(largo),
    casillasVisibles: vis(cas) && r(cas).height > 5,
    casillas: [...cas.children].map((li) => ({ estado: li.dataset.estado, texto: li.textContent, atributos: li.getAttributeNames().join(',') })),
    radio: rr(g('mensaje-radio')),
    pista: pista && vis(pista) ? { ...rr(pista), texto: pista.textContent.replace(/\s+/g, ' ').trim(), estado: g('mensaje-pista-estado')?.textContent ?? '', disabled: pista.disabled } : null,
    mapa: { ancho: mapaR.width, alto: mapaR.height, tipo: mapaR.width / mapaR.height },
    zoom,
    zoomDentro: zoomR.left >= mapaR.left - 1 && zoomR.right <= mapaR.right + 1 && zoomR.top >= mapaR.top - 1 && zoomR.bottom <= mapaR.bottom + 1,
    confirmar: (() => { const b = document.querySelector('[data-accion="mensaje-confirmar"]'); return b && vis(b) ? { alto: r(b).height, texto: b.textContent.trim(), disabled: b.disabled, tam: parseFloat(getComputedStyle(b).fontSize) } : null; })(),
    ficha: (() => { const f = g('mensaje-ficha'); return f && vis(f) ? { alto: r(f).height, fondo: getComputedStyle(f).backgroundColor, giro: getComputedStyle(f).transform } : null; })(),
    sello: (() => { const b = g('mensaje-sello'); return b && vis(b) ? { alto: r(b).height, ancho: r(b).width } : null; })(),
    cuerpoFicha: (() => { const c = g('mensaje-ficha-cuerpo'); return { sh: c.scrollHeight, ch: c.clientHeight, sw: c.scrollWidth, cw: c.clientWidth }; })(),
    textoLang: g('mensaje-texto').hasAttribute('lang'),
    textoDir: g('mensaje-texto').getAttribute('dir'),
    textoTranslate: g('mensaje-texto').getAttribute('translate')
  };
}

const esErrorAjeno = (msg, origenes) => {
  const url = msg.location()?.url ?? '';
  const texto = msg.text();
  if (/googlesyndication|adsbygoogle|cloudflare|cloudflareinsights|Content[- ]Security|violates the following|Refused to/i.test(texto + ' ' + url)) return true;
  if (url && !origenes.some((o) => url.startsWith(o))) return true;
  if (/Failed to load resource/i.test(texto)) return true;
  return false;
};

// ---- Recorrido ----
const fallos = [];
const filas = [];
const medidas = [];

async function recorrer(motor, navegador, idioma, [ancho, alto], origenes) {
  const { real, lote } = origenes;
  const etiqueta = `${motor}-${idioma}-${ancho}x${alto}`;
  const tam = `${ancho}x${alto}`;
  const movil = ancho <= 767 || alto <= 420;
  const ordenador = ancho >= 900 && alto >= 560;
  const apaisadoBajo = alto <= 559 && ancho > alto;

  async function contexto(juego, { fecha, origen, reducido = false }) {
    const ctx = await navegador.newContext({ viewport: { width: ancho, height: alto }, locale: idioma === 'es' ? 'es-ES' : 'en-US', reducedMotion: reducido ? 'reduce' : 'no-preference' });
    const desfase = Date.parse(`${fecha}T12:00:00Z`) - Date.now();
    await ctx.addInitScript(({ desfase }) => {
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
    const page = await ctx.newPage();
    const errores = [];
    const peticiones = [];
    page.on('pageerror', (e) => errores.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error' && !esErrorAjeno(m, [real, lote])) errores.push(`console: ${m.text().slice(0, 160)}`);
    });
    await page.route('**/*', (route) => {
      const u = route.request().url();
      if (u.startsWith(real) || u.startsWith(lote)) {
        peticiones.push(u);
        return route.continue();
      }
      return route.abort();
    });
    await page.goto(`${origen}/${idioma}/`, { waitUntil: 'load' });
    await page.waitForFunction(() => /\d\d:\d\d:\d\d/.test(document.getElementById('portada-cuenta-atras')?.textContent ?? ''));
    return { ctx, page, errores, juego, peticiones, origen };
  }

  const anotaFallo = (c, pantalla, tipo, detalle, captura = '') => fallos.push({ juego: c.juego, pantalla, motor, idioma, tamano: tam, tipo, detalle, captura });

  // Revisión común de una pantalla: captura + medidas + criterios 720–723 y 740.
  async function revisar(c, pantalla, op = {}) {
    const { page, juego } = c;
    if (!quiere(`${juego}-${pantalla}`)) return null;
    await page.waitForTimeout(op.espera ?? 450);
    const nombre = `${juego}-${pantalla}-${etiqueta}`;
    const captura = path.join('capturas/rediseno-2', `${nombre}.png`);
    if (GRABAR) await page.screenshot({ path: path.join(RAIZ, captura) });
    const m = await page.evaluate(medirEnPagina);
    const anota = (tipo, detalle) => anotaFallo(c, pantalla, tipo, detalle, captura);
    const total = fallos.length;
    if (m.documento.alto > m.ventana[1] + 1 || m.documento.ancho > m.ventana[0] + 1) anota('scroll', `documento scrollHeight ${m.documento.alto} vs innerHeight ${m.ventana[1]}; scrollWidth ${m.documento.ancho} vs innerWidth ${m.ventana[0]}`);
    for (const s of m.secciones) anota('scroll', `${s.id} scrollHeight ${s.scrollHeight} vs clientHeight ${s.clientHeight}`);
    for (const p of m.pequenos) anota('objetivo', `${p.el} mide ${p.ancho}x${p.alto} (mínimo 44x44)`);
    for (const n of m.nombres) {
      const hallada = contienePalabraProhibida(n.valor) ?? palabraDeMensaje(n.valor);
      if (hallada) anota('anti-trampas', `${n.tipo} «${n.valor}» contiene «${hallada}»`);
    }
    // 721: fondo del juego (también en cargando para el mensaje), mismo origen, ninguna petición nueva.
    const fondoEsperado = juego === 'caja' ? 'fondo-caja.svg' : 'fondo-mensaje.svg';
    if (m.reto === juego && pantalla !== 'error' && !m.fondo.includes(fondoEsperado)) anota('fondo', `background-image de #app = ${m.fondo.slice(0, 80)} (esperado ${fondoEsperado})`);
    if (m.reto === juego && m.fondoTam !== 'cover') anota('fondo', `background-size = ${m.fondoTam} (esperado cover)`);
    // 722: columna central.
    if (m.seccion && m.barra) {
      const centradaB = Math.abs(m.barra.izq + m.barra.ancho / 2 - ancho / 2);
      const centradaS = Math.abs(m.seccion.izq + m.seccion.ancho / 2 - ancho / 2);
      let esperado = null;
      if (ancho === 1280 && alto === 720) esperado = 940;
      else if (ancho === 1920) esperado = juego === 'mensaje' ? 1100 : 940;
      else if (ancho === 360 || ancho === 390) esperado = ancho - 24;
      if (esperado !== null && (Math.abs(m.barra.ancho - esperado) > 1.5 || Math.abs(m.seccion.ancho - esperado) > 1.5)) anota('columna', `barra ${Math.round(m.barra.ancho)} y sección ${Math.round(m.seccion.ancho)} px (esperado ${esperado})`);
      if (centradaB > 1.5 || centradaS > 1.5) anota('columna', `descentrada: barra ${Math.round(centradaB * 10) / 10} px, sección ${Math.round(centradaS * 10) / 10} px`);
    }
    // 723: barra visible u oculta; logo del reto, en una línea.
    if (op.barra === 'visible') {
      if (!m.barra) anota('barra', 'la barra no está visible');
      else {
        const esperadoLogo = juego === 'caja' ? (idioma === 'es' ? 'LA CAJA FUERTE' : 'THE SAFE') : movil ? (idioma === 'es' ? 'MENSAJE' : 'MESSAGE') : idioma === 'es' ? 'MENSAJE INTERCEPTADO' : 'INTERCEPTED MESSAGE';
        if (m.barra.nombreLogo.toLowerCase() !== esperadoLogo.toLowerCase()) anota('barra', `logo «${m.barra.nombreLogo}» (esperado «${esperadoLogo}»)`);
        if (!m.barra.unaLinea) anota('barra', 'el logo se corta o no cabe en una línea');
      }
    } else if (op.barra === 'oculta' && m.barra) anota('barra', 'la barra debería estar oculta');
    // 724/725: estado de la barra.
    if (op.bloqueada && m.barra) {
      if (m.barra.bloqueada !== op.bloqueada) anota('barra', `data-bloqueada=${m.barra.bloqueada} (esperado ${op.bloqueada})`);
      if (op.bloqueada === 'parcial') {
        if (m.barra.menu !== null || m.barra.logo !== null) anota('barra', `menú/logo con aria-disabled (${m.barra.menu}/${m.barra.logo})`);
        if (m.barra.archivo !== 'true' || m.barra.ayuda !== 'true' || m.barra.idioma.some((x) => x !== 'true')) anota('barra', `ARCHIVO/CÓMO JUGAR/idioma no desactivados (${m.barra.archivo}/${m.barra.ayuda}/${m.barra.idioma})`);
      }
    }
    if (op.sinVerdad && m.verdades.length) anota('secreto', `data-verdad antes de responder en ${m.verdades.join(', ')}`);
    if (op.extra) await op.extra(m, anota);
    for (const e of c.errores.splice(0)) anota('consola', e);
    filas.push({ juego, pantalla, motor, idioma, tamano: tam, ok: fallos.length === total, captura });
    return m;
  }

  const esperarPantalla = (page, p, timeout = 20000) => page.waitForFunction((x) => document.getElementById('app').dataset.pantalla === x, p, { timeout });
  async function pulsar(c, selector) {
    const loc = c.page.locator(selector).first();
    try {
      await loc.click({ timeout: 4000 });
    } catch {
      anotaFallo(c, 'clic', 'clic', `${selector} no se pudo pulsar con el ratón (se fuerza)`);
      await loc.evaluate((el) => el.click());
    }
  }
  const abrirReto = async (c, reto) => {
    await pulsar(c, `[data-reto-boton="${reto}"]`);
    await esperarPantalla(c.page, 'instrucciones');
  };

  // ---------------- La caja fuerte ----------------
  const medirCajaYComprobar = async (c, pantalla, op = {}) =>
    revisar(c, pantalla, {
      barra: 'visible',
      bloqueada: pantalla.startsWith('instrucciones') || pantalla === 'resultado' || pantalla.startsWith('ya-jugado') ? 'no' : 'parcial',
      ...op,
      extra: async (m, anota) => {
        if (!['partida', 'fallo', 'abierta', 'bloqueada', 'notas', 'repetido', 'menu', 'doce'].some((p) => pantalla.startsWith(p))) return;
        const k = await c.page.evaluate(medirCaja);
        if (k.led !== (k.chip.match(/(\d+\/\d+)/)?.[1] ?? '?')) anota('led', `#caja-led-intento «${k.led}» distinto de #caja-chip «${k.chip}»`);
        if (!k.modo) anota('led', '#caja-modo vacío');
        if (movil && alto >= 700 && !k.modoVisible && ancho <= 767 && alto >= 700) anota('led', '#caja-modo oculto en móvil con alto >= 700');
        if (k.ledOculto !== 'true') anota('a11y', '#caja-led sin aria-hidden');
        if (k.registroScroll) anota('scroll', `#caja-registro desliza con ${k.filas} filas`);
        const tecladoVisible = k.teclas.filter((t) => t.visible);
        for (const t of tecladoVisible) {
          const minAlto = ordenador ? 49.5 : 43.5;
          if (t.alto < minAlto || t.ancho < 43.5) anota('objetivo', `tecla ${t.c} mide ${Math.round(t.ancho)}x${Math.round(t.alto)}`);
        }
        if (k.probar && k.probar.visible && !/PROBAR CÓDIGO|TRY CODE/i.test(k.probar.texto)) anota('texto', `botón de probar dice «${k.probar.texto}»`);
        if (movil && !apaisadoBajo && alto >= 560 && !k.lcdVisible && k.final === 'no') anota('lcd', '#caja-lcd no es visible en móvil');
        if (ancho === 360 && k.filas >= 12 && k.altoMinFila < 19.5) anota('filas', `filas de ${k.altoMinFila} px con 12 filas`);
        if (op.extraCaja) await op.extraCaja(k, anota);
        medidas.push({ juego: 'caja', pantalla, motor, idioma, tamano: tam, led: k.led, filas: k.filas, altoMinFila: k.altoMinFila, modoVisible: k.modoVisible });
      }
    });

  const tecleo = async (c, cifras) => {
    for (const d of cifras) await c.page.locator(`#caja-teclado [data-cifra="${d}"]`).click({ timeout: 4000 });
  };
  const saltarAnimacion = async (c) => {
    for (let i = 0; i < 40; i++) {
      if ((await c.page.getAttribute('#pantalla-caja', 'data-animacion')) === 'no') return;
      await c.page.locator('#pantalla-caja').click({ position: { x: 5, y: 5 }, force: true });
      await c.page.waitForTimeout(60);
    }
  };
  const probar = async (c, codigo) => {
    await c.page.waitForSelector('#pantalla-caja[data-animacion="no"]');
    await tecleo(c, codigo);
    await c.page.locator('#pantalla-caja [data-accion="caja-probar"]').click({ timeout: 4000 });
  };
  const elegirModoCaja = async (c, modo) => {
    await c.page.locator(`label[for="modo-caja-${modo}"]`).click({ timeout: 4000, force: true });
  };
  const empezarCaja = async (c) => {
    await c.page.locator('#pantalla-instrucciones [data-accion="empezar"]').click({ timeout: 4000 });
    await esperarPantalla(c.page, 'caja');
  };
  const permutaciones = (n) => {
    const out = [];
    const gen = (pre) => {
      if (pre.length === n) return void out.push(pre);
      for (let d = 0; d < 10; d++) if (!pre.includes(String(d))) gen(pre + d);
    };
    gen('');
    return out;
  };
  const pistasDe = (a, b) => {
    let ex = 0;
    let de = 0;
    for (let i = 0; i < a.length; i++) {
      if (a[i] === b[i]) ex++;
      else if (b.includes(a[i])) de++;
    }
    return [ex, de];
  };
  // Resuelve el código con las pistas de la propia pantalla (como un jugador). Devuelve el código revelado o null.
  async function resolverCaja(c, longitud, primero) {
    let candidatos = permutaciones(longitud);
    let intento = primero;
    for (let k = 0; k < 12; k++) {
      await probar(c, intento);
      if (k === 0) {
        await c.page.waitForSelector('#pantalla-caja:not([data-animacion="no"])', { timeout: 3000 }).catch(() => {});
        await revisar(c, 'fallo-inicio', { barra: 'visible', bloqueada: 'parcial', espera: 250 });
      }
      await saltarAnimacion(c);
      if ((await c.page.getAttribute('#pantalla-caja', 'data-final')) !== 'no') return c.page.evaluate(() => document.querySelector('#caja-lcd span[aria-hidden]')?.textContent.replace(/[^0-9]/g, '') ?? null);
      const filasHechas = await c.page.evaluate(() => [...document.querySelectorAll('#caja-registro li[data-fila="hecha"]')].map((li) => [li.querySelector('.caja-fila-cifras').textContent, [...li.querySelectorAll('.pista')].map((p) => Number(p.lastChild.textContent))]));
      const [ci, [e, d]] = filasHechas.at(-1);
      candidatos = candidatos.filter((x) => {
        const [a, b] = pistasDe(ci, x);
        return a === e && b === d;
      });
      if (!candidatos.length) return null;
      intento = candidatos[0];
    }
    return null;
  }

  async function recorrerCaja() {
    let codigo4 = null;
    // --- Normal: instrucciones, notas, fallo, abierta, menú, resultado y ya jugado ---
    {
      const c = await contexto('caja', { fecha: FECHA_CAJA, origen: real });
      try {
        await abrirReto(c, 'caja');
        for (const modo of ['facil', 'normal', 'extremo']) {
          await elegirModoCaja(c, modo);
          if (modo === 'normal' || quiere(`caja-instrucciones-${modo}`)) await revisar(c, `instrucciones-${modo}`, { barra: 'visible', bloqueada: 'no' });
        }
        await elegirModoCaja(c, 'normal');
        await empezarCaja(c);
        await medirCajaYComprobar(c, 'partida-inicio', { sinVerdad: false });
        // Modo notas con una tecla marcada, una tachada y una usada a la vez (730).
        await tecleo(c, '01');
        await c.page.locator('[data-accion="caja-notas"]').click();
        await tecleo(c, '7');
        await tecleo(c, '88');
        const k = await medirCajaYComprobar(c, 'notas', {
          extraCaja: async (k2, anota) => {
            const nota = (d) => k2.teclas.find((t) => t.c === d);
            if (nota('7').nota === nota('8').nota) anota('notas', `las teclas 7 y 8 tienen la misma nota (${nota('7').nota}) tras 1 y 2 pulsaciones`);
            if (nota('7').nota === 'no' || nota('8').nota === 'no') anota('notas', 'las teclas 7 y 8 no tienen nota');
          }
        });
        if (k && (await c.page.getAttribute('#pantalla-caja', 'data-notas')) !== 'si') anotaFallo(c, 'notas', 'estado', 'data-notas no es «si» con el modo notas activo');
        await c.page.locator('[data-accion="caja-notas"]').click();
        // Fuera del modo notas: la cifra usada (aria-disabled) convive con las notas marcada y tachada (730).
        await medirCajaYComprobar(c, 'notas-y-usadas', {
          extraCaja: async (k2, anota) => {
            const t = (d) => k2.teclas.find((x) => x.c === d);
            if (t('0').dis !== 'true' || t('1').dis !== 'true') anota('notas', 'las cifras 0 y 1 del intento no están aria-disabled');
            if (t('7').nota === 'no' || t('8').nota === 'no') anota('notas', 'se pierden las notas al salir del modo notas');
            if (t('0').alto < 43.5) anota('notas', 'la tecla desactivada es menor de 44 px');
          }
        });
        await c.page.locator('[data-accion="caja-borrar"]').click();
        await c.page.locator('[data-accion="caja-borrar"]').click();
        // Menú abierto en la partida (726): ARCHIVO desactivado, activo = La caja fuerte.
        await c.page.locator('#barra-menu').click();
        await c.page.waitForFunction(() => document.getElementById('menu-juego').open);
        await medirCajaYComprobar(c, 'menu', {
          extraCaja: async (k2, anota) => {
            const menu = await c.page.evaluate(() => ({ arch: document.getElementById('menu-juego-archivo').getAttribute('aria-disabled'), cur: document.querySelector('#menu-juego [aria-current="true"]')?.dataset.retoDestino, foco: document.activeElement?.closest('#menu-juego') !== null }));
            if (menu.arch !== 'true') anota('menu', '#menu-juego-archivo sin aria-disabled en la partida');
            if (menu.cur !== 'caja') anota('menu', `juego activo del menú = ${menu.cur}`);
            if (!menu.foco) anota('menu', 'el foco no está dentro del menú');
            await c.page.keyboard.press('1');
            const tras = await c.page.evaluate(() => document.getElementById('caja-led-intento').textContent + '|' + [...document.querySelectorAll('#caja-registro li[data-fila="actual"] .caja-fila-cifras')].map((e) => e.textContent).join());
            if (/1/.test(tras.split('|')[1] ?? '')) anota('menu', 'una cifra del juego entró con el menú abierto');
          }
        });
        await c.page.keyboard.press('Escape');
        await c.page.waitForFunction(() => !document.getElementById('menu-juego').open);
        // Fallo + resolución hasta abrir.
        codigo4 = await resolverCaja(c, 4, '0123');
        await c.page.waitForSelector('#pantalla-caja:not([data-final="no"])');
        await medirCajaYComprobar(c, 'abierta-final', { espera: 300 });
        await c.page.locator('#pantalla-caja [data-accion="siguiente"]:not([hidden])').click({ timeout: 6000 });
        await esperarPantalla(c.page, 'resultado');
        await revisar(c, 'resultado-abierta', { barra: 'visible', bloqueada: 'no' });
        await c.page.reload({ waitUntil: 'load' });
        await c.page.waitForFunction(() => /\d\d:\d\d:\d\d/.test(document.getElementById('portada-cuenta-atras')?.textContent ?? ''));
        await pulsar(c, '[data-reto-boton="caja"]');
        await esperarPantalla(c.page, 'ya-jugado');
        await revisar(c, 'ya-jugado', { barra: 'visible', bloqueada: 'no' });
      } catch (e) {
        anotaFallo(c, 'flujo-normal', 'excepción', String(e.message).split('\n').slice(0, 9).join(' ').slice(0, 700));
      } finally {
        await c.ctx.close();
      }
    }
    // --- Fácil: 12 filas y caja bloqueada; el código de 4 cifras no está en el DOM ni en el almacén antes de acabar (739) ---
    {
      const c = await contexto('caja', { fecha: FECHA_CAJA, origen: real });
      try {
        await abrirReto(c, 'caja');
        await elegirModoCaja(c, 'facil');
        await empezarCaja(c);
        const intentos = ['0123', '4567', '8901', '2345', '6789', '1357', '2468', '3579', '0246', '1368', '0479'].filter((x) => x !== codigo4);
        let terminado = false;
        for (const x of intentos.slice(0, 11)) {
          await probar(c, x);
          await saltarAnimacion(c);
          if ((await c.page.getAttribute('#pantalla-caja', 'data-final')) !== 'no') {
            terminado = true;
            break;
          }
        }
        if (!terminado) {
          await tecleo(c, '57');
          await medirCajaYComprobar(c, 'doce-filas');
          if (codigo4) {
            const fuga = await c.page.evaluate((cod) => ({ html: document.documentElement.outerHTML.includes(cod), almacen: JSON.stringify({ ...localStorage, ...sessionStorage }).includes(cod) }), codigo4);
            if (fuga.html || fuga.almacen) anotaFallo(c, 'doce-filas', 'secreto', `el código de 4 cifras aparece antes de terminar (DOM ${fuga.html}, almacén ${fuga.almacen})`);
          }
          await c.page.locator('[data-accion="caja-borrar"]').click();
          await c.page.locator('[data-accion="caja-borrar"]').click();
          // Último intento: la caja se bloquea (animación a 500 ms y final).
          const ultimo = ['8765', '9753', '1470', '2580'].find((x) => x !== codigo4 && !intentos.includes(x));
          await c.page.locator('#pantalla-caja [data-accion="caja-borrar"]').click();
          await c.page.locator('#pantalla-caja [data-accion="caja-borrar"]').click();
          await tecleo(c, ultimo);
          await c.page.locator('#pantalla-caja [data-accion="caja-probar"]').click();
          await c.page.waitForTimeout(500);
          await medirCajaYComprobar(c, 'bloqueada-500ms', { espera: 0 });
          await saltarAnimacion(c);
          await medirCajaYComprobar(c, 'bloqueada-final', { espera: 300 });
          await c.page.locator('#pantalla-caja [data-accion="siguiente"]:not([hidden])').click({ timeout: 6000 });
          await esperarPantalla(c.page, 'resultado');
          await revisar(c, 'resultado-bloqueada', { barra: 'visible', bloqueada: 'no' });
        }
      } catch (e) {
        anotaFallo(c, 'flujo-facil', 'excepción', String(e.message).split('\n').slice(0, 9).join(' ').slice(0, 700));
      } finally {
        await c.ctx.close();
      }
    }
    // --- Extremo (5 cifras) con el aviso de código repetido ---
    {
      const c = await contexto('caja', { fecha: FECHA_CAJA, origen: real });
      try {
        await abrirReto(c, 'caja');
        await elegirModoCaja(c, 'extremo');
        await empezarCaja(c);
        await probar(c, '01234');
        await saltarAnimacion(c);
        await probar(c, '01234');
        await c.page.waitForSelector('#caja-aviso[data-visible="si"]', { timeout: 3000 }).catch(() => anotaFallo(c, 'repetido', 'aviso', 'no sale el aviso de código repetido'));
        await medirCajaYComprobar(c, 'repetido');
      } catch (e) {
        anotaFallo(c, 'flujo-extremo', 'excepción', String(e.message).split('\n').slice(0, 9).join(' ').slice(0, 700));
      } finally {
        await c.ctx.close();
      }
    }
    // --- Movimiento reducido (728): tras un intento fallido, ninguna animación de más de 1 ms ---
    if (motor === 'chromium' && ((ancho === 390 && alto === 844) || (ancho === 1280 && alto === 720)) && quiere('caja-reducido')) {
      const c = await contexto('caja', { fecha: FECHA_CAJA, origen: real, reducido: true });
      try {
        await abrirReto(c, 'caja');
        await empezarCaja(c);
        await tecleo(c, '0123');
        await c.page.locator('[data-accion="caja-probar"]').click();
        await c.page.waitForTimeout(150);
        const largas = await c.page.evaluate(() => document.getAnimations().filter((a) => a.effect?.target?.closest?.('#pantalla-caja') && a.effect.getComputedTiming().duration > 1 && a.playState === 'running').map((a) => `${a.animationName ?? a.transitionProperty} ${a.effect.target.className}`));
        if (largas.length) anotaFallo(c, 'reducido', 'movimiento', `animaciones activas con movimiento reducido: ${largas.join('; ')}`);
        const anim = await c.page.getAttribute('#pantalla-caja', 'data-animacion');
        if (anim !== 'no' && anim !== 'fallo') anotaFallo(c, 'reducido', 'movimiento', `data-animacion=${anim}`);
      } catch (e) {
        anotaFallo(c, 'reducido', 'excepción', String(e.message).split('\n').slice(0, 9).join(' ').slice(0, 700));
      } finally {
        await c.ctx.close();
      }
    }
  }

  // ---------------- Mensaje interceptado ----------------
  const diaLote = JSON.parse(fs.readFileSync(path.join(LOTE, `data/mensajes/${N_V3}.json`), 'utf8'));
  const fichaLote = (i) => desofuscarFichaMensaje(diaLote.fichas[i], diaLote.clave, N_V3, i);

  const listoMensaje = async (c) => {
    await c.page.waitForSelector('#pantalla-mensaje:not([hidden])[data-fase="responder"][data-cargando="no"]', { timeout: 30000 });
    await c.page.waitForFunction(() => !document.querySelector('[data-accion="mensaje-confirmar"]').hidden, null, { timeout: 5000 }).catch(() => {});
    await c.page.waitForTimeout(500);
  };
  const clavarMensaje = async (c, fx = 0.4, fy = 0.6) => {
    const r = await c.page.evaluate(() => { const b = document.getElementById('mensaje-lienzo').getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
    await c.page.mouse.click(r.x + r.w * fx, r.y + r.h * fy);
    await c.page.waitForSelector('#pantalla-mensaje[data-eleccion="punto"]', { timeout: 5000 });
  };
  const confirmarMensaje = async (c) => {
    await c.page.locator('#pantalla-mensaje [data-accion="mensaje-confirmar"]').click({ timeout: 4000 });
    await c.page.waitForSelector('#pantalla-mensaje[data-fase="revelacion"]', { timeout: 8000 });
  };

  // Antes de responder: nada de la ficha, idioma ni zonas en el DOM ni en el almacén (738).
  async function sinFugasMensaje(c, i, pantalla) {
    const f = fichaLote(i);
    const nombres = f?.l ? [f.l.en, f.l.es].filter(Boolean) : [];
    const r = await c.page.evaluate(() => {
      const g = (id) => document.getElementById(id);
      const s = g('pantalla-mensaje');
      return {
        html: document.documentElement.outerHTML,
        almacen: JSON.stringify({ ...localStorage, ...sessionStorage }),
        verdad: document.querySelectorAll('[data-verdad]').length,
        revelacionVisible: !g('mensaje-revelacion').hidden,
        vaciosConTexto: ['mensaje-revelacion-titulo', 'mensaje-revelacion-zona', 'mensaje-revelacion-nota', 'mensaje-revelacion-sello', 'mensaje-puntos', 'mensaje-credito', 'mensaje-traduccion-frase'].filter((id) => g(id) && g(id).textContent.trim()),
        traduccionAttr: s.dataset.traduccion,
        casillas: [...g('mensaje-casillas').children].map((li) => li.getAttributeNames().join(',')),
        lang: g('mensaje-texto').hasAttribute('lang')
      };
    });
    const anota = (d) => anotaFallo(c, pantalla, 'secreto', d);
    if (r.verdad) anota('hay data-verdad antes de responder');
    if (r.revelacionVisible) anota('#mensaje-revelacion visible antes de responder');
    if (r.vaciosConTexto.length) anota(`con texto antes de responder: ${r.vaciosConTexto.join(', ')}`);
    for (const n of nombres) {
      if (r.html.includes(n)) anota(`el nombre del idioma «${n}» está en el DOM`);
      if (r.almacen.includes(n)) anota(`el nombre del idioma «${n}» está en el almacén`);
    }
    if (r.casillas.some((a) => a !== 'data-estado')) anota(`casillas con más atributos: ${r.casillas.join(' | ')}`);
    if (r.lang) anota('#mensaje-texto lleva lang');
    const pideNada = /<\w[^>]*(inventad|falsific|forger|made-up)/i.test(r.html);
    if (pideNada) anota('etiqueta con palabra de inventado en el DOM');
  }

  async function medirMensajeYComprobar(c, pantalla, op = {}) {
    return revisar(c, pantalla, {
      barra: 'visible',
      bloqueada: ['instrucciones', 'resultado', 'ya-jugado'].some((p) => pantalla.startsWith(p)) ? 'no' : 'parcial',
      ...op,
      extra: async (m, anota) => {
        if (!op.mensaje) return;
        const k = await c.page.evaluate(medirMensaje);
        // 732: LED = chip (mismo total)
        const nChip = k.chipPuntos.replace(/\D/g, '');
        const nLed = k.ledPuntos.replace(/\D/g, '');
        if (nChip !== nLed) anota('led', `LED «${k.ledPuntos}» distinto del chip «${k.chipPuntos}»`);
        const esperadoEtiqueta = movil ? /· \d\/5$/ : /· (Points|Puntos)$/;
        if (!esperadoEtiqueta.test(k.etiqueta)) anota('led', `etiqueta del LED «${k.etiqueta}»`);
        // 734: mapa, zoom, ficha, confirmar.
        if (k.mapa.ancho < 259.5) anota('mapa', `mapa de ${Math.round(k.mapa.ancho)} px de ancho (mínimo 260)`);
        const minAltoMapa = k.fase === 'revelacion' ? 119.5 : 139.5;
        if (k.mapa.alto < minAltoMapa) anota('mapa', `mapa de ${Math.round(k.mapa.alto)} px de alto (mínimo ${minAltoMapa + 0.5})`);
        if (ordenador && k.mapa.tipo > 1.45) anota('mapa', `mapa de ${Math.round(k.mapa.ancho)}x${Math.round(k.mapa.alto)} (${Math.round(k.mapa.tipo * 100) / 100}:1, máximo 1,4:1 en ordenador)`);
        for (const z of k.zoom) if (z.ancho < 43.5 || z.alto < 43.5) anota('zoom', `${z.a} mide ${Math.round(z.ancho)}x${Math.round(z.alto)}`);
        if (!k.zoomDentro) anota('zoom', '#mensaje-zoom no está dentro de #mensaje-mapa');
        if (k.confirmar && k.confirmar.alto < 43.5) anota('objetivo', `Confirmar de ${k.confirmar.alto} px`);
        if (k.confirmar && !/CONFIRMAR ORIGEN|CONFIRM ORIGIN/i.test(k.confirmar.texto)) anota('texto', `Confirmar dice «${k.confirmar.texto}»`);
        if (k.confirmar && k.confirmar.tam < 18.6) anota('texto', `Confirmar a ${k.confirmar.tam} px (mínimo 18,66)`);
        if (k.ficha && k.ficha.fondo !== 'rgb(243, 236, 217)') anota('ficha', `fondo de la ficha ${k.ficha.fondo} (esperado #f3ecd9)`);
        if (k.ficha && !/matrix/.test(k.ficha.giro)) anota('ficha', 'la ficha no está girada');
        if (k.textoLang || k.textoDir !== 'auto' || k.textoTranslate !== 'no') anota('ficha', `#mensaje-texto lang=${k.textoLang} dir=${k.textoDir} translate=${k.textoTranslate}`);
        if (k.cuerpoFicha.sh > k.cuerpoFicha.ch + 1 && !op.admiteDesborde) anota('ficha', `#mensaje-ficha-cuerpo desborda (sh ${k.cuerpoFicha.sh}, ch ${k.cuerpoFicha.ch})`);
        // 733: pista en el panel radio (ordenador y apaisado bajo) o abajo (móvil)
        if (op.pista && k.fase === 'responder') {
          if (!k.pista) anota('pista', '#mensaje-pista no está visible');
          else {
            if (k.pista.alto < 43.5) anota('pista', `#mensaje-pista de ${Math.round(k.pista.h)} px`);
            if (!/PEDIR PISTA \(−50 %\)|GET A HINT \(−50%\)/i.test(k.pista.texto)) anota('pista', `texto de la pista «${k.pista.texto}»`);
            if (!/disponible|available|En uso|In use|usada|used/i.test(k.pista.estado)) anota('pista', `estado de la pista «${k.pista.estado}»`);
            if (!movil || apaisadoBajo) {
              const R = k.radio;
              if (k.pista.x < R.x - 1 || k.pista.x + k.pista.w > R.x + R.w + 1 || k.pista.y < R.y - 1 || k.pista.y + k.pista.h > R.y + R.h + 1) anota('pista', `#mensaje-pista (${Math.round(k.pista.x)},${Math.round(k.pista.y)} ${Math.round(k.pista.w)}x${Math.round(k.pista.h)}) sale de #mensaje-radio (${Math.round(R.x)},${Math.round(R.y)} ${Math.round(R.w)}x${Math.round(R.h)})`);
            }
          }
        }
        // 735: casillas solo en vertical con alto >= 700
        const deberianVerse = ancho <= 767 && alto >= 700 && ancho < alto;
        if (k.casillasVisibles !== deberianVerse) anota('casillas', `casillas ${k.casillasVisibles ? 'visibles' : 'ocultas'} (esperado ${deberianVerse ? 'visibles' : 'ocultas'})`);
        if (op.casillas) {
          const esperadas = op.casillas;
          const real2 = k.casillas.map((x) => `${x.estado}:${x.texto}`);
          if (JSON.stringify(real2) !== JSON.stringify(esperadas)) anota('casillas', `casillas ${real2.join(' ')} (esperado ${esperadas.join(' ')})`);
        }
        medidas.push({ juego: 'mensaje', pantalla, motor, idioma, tamano: tam, mapa: k.mapa, radio: k.radio, pista: k.pista, led: k.ledPuntos, etiqueta: k.etiqueta });
        if (op.extraMensaje) await op.extraMensaje(k, anota);
      }
    });
  }

  async function recorrerMensaje() {
    // --- v3 con pista (lote de prueba) ---
    {
      const c = await contexto('mensaje', { fecha: FECHA_V3, origen: lote });
      try {
        await abrirReto(c, 'mensaje');
        await revisar(c, 'instrucciones', { barra: 'visible', bloqueada: 'no' });
        await c.page.locator('#pantalla-instrucciones [data-accion="empezar"]').click({ timeout: 4000 });
        await listoMensaje(c);
        await sinFugasMensaje(c, 0, 'responder-vacio');
        await medirMensajeYComprobar(c, 'responder-vacio', { mensaje: true, pista: true, sinVerdad: true, casillas: ['actual:1', 'pendiente:2', 'pendiente:3', 'pendiente:4', 'pendiente:5'] });
        await clavarMensaje(c);
        await medirMensajeYComprobar(c, 'responder-chincheta', { mensaje: true, pista: true, sinVerdad: true });
        await c.page.locator('#mensaje-pista').click({ timeout: 4000 });
        await c.page.waitForTimeout(300);
        await sinFugasMensaje(c, 0, 'responder-pista');
        await medirMensajeYComprobar(c, 'responder-pista', {
          mensaje: true,
          sinVerdad: true,
          extraMensaje: async (k, anota) => {
            if (!k.pista || !k.pista.disabled) anota('pista', '#mensaje-pista no queda desactivada tras usarla');
            if (k.pista && !/En uso|In use|Ya usada|Already used|used/i.test(k.pista.estado)) anota('pista', `estado tras usarla «${k.pista.estado}»`);
          }
        });
        // Menú en responder: se abre, no cuenta como salir y las teclas del juego no actúan (725, 726, 738).
        await c.page.locator('#barra-menu').click();
        await c.page.waitForFunction(() => document.getElementById('menu-juego').open);
        await sinFugasMensaje(c, 0, 'menu');
        await medirMensajeYComprobar(c, 'menu', {
          sinVerdad: true
        });
        const cur = await c.page.evaluate(() => ({ arch: document.getElementById('menu-juego-archivo').getAttribute('aria-disabled'), cur: document.querySelector('#menu-juego [aria-current="true"]')?.dataset.retoDestino }));
        if (cur.arch !== 'true' || cur.cur !== 'mensaje') anotaFallo(c, 'menu', 'menu', `ARCHIVO aria-disabled=${cur.arch}, activo=${cur.cur}`);
        await c.page.keyboard.press('ArrowLeft');
        await c.page.keyboard.press('Escape');
        await c.page.waitForFunction(() => !document.getElementById('menu-juego').open);
        // Confirmar y revelación.
        await confirmarMensaje(c);
        await c.page.waitForTimeout(1100);
        await medirMensajeYComprobar(c, 'revelacion-con-pista', {
          mensaje: true,
          admiteDesborde: false
        });
        const dentroRev = await c.page.evaluate(() => { const rev = document.getElementById('mensaje-revelacion'); const z = document.getElementById('mensaje-zona-ficha'); return { rev: rev.scrollHeight > rev.clientHeight + 1, sello: document.getElementById('mensaje-revelacion-sello').textContent, pistaNota: document.getElementById('mensaje-pista-nota').textContent, verdad: document.getElementById('pantalla-mensaje').getAttribute('data-verdad'), credito: document.querySelectorAll('#mensaje-credito a').length, ok: z.scrollHeight <= z.clientHeight + 1 }; });
        if (!/(IDIOMA REAL|REAL LANGUAGE)/i.test(dentroRev.sello)) anotaFallo(c, 'revelacion-con-pista', 'revelacion', `sello «${dentroRev.sello}»`);
        if (!dentroRev.pistaNota) anotaFallo(c, 'revelacion-con-pista', 'revelacion', 'sin «Con pista: a → b»');
        if (!dentroRev.verdad) anotaFallo(c, 'revelacion-con-pista', 'revelacion', 'sin data-verdad en la revelación');
        if (dentroRev.rev) anotaFallo(c, 'revelacion-con-pista', 'scroll', '#mensaje-revelacion desliza por dentro (reserva R13)');
        if (!dentroRev.ok) anotaFallo(c, 'revelacion-con-pista', 'scroll', '#mensaje-zona-ficha desliza');
        if (await c.page.locator('#mensaje-traduccion-boton:not([hidden])').count()) {
          await c.page.locator('#mensaje-traduccion-boton').click({ timeout: 4000 });
          await medirMensajeYComprobar(c, 'revelacion-traduccion', { mensaje: true });
        }
        // Segundo mensaje sin pista (la pista ya está gastada): casillas en 390x844.
        await c.page.locator('#pantalla-mensaje [data-accion="siguiente"]').click({ timeout: 4000 });
        await listoMensaje(c);
        await sinFugasMensaje(c, 1, 'responder-2');
        await medirMensajeYComprobar(c, 'responder-2', {
          mensaje: true,
          sinVerdad: true,
          extraMensaje: async (k, anota) => {
            if (k.pista && !k.pista.disabled) anota('pista', 'la pista sigue disponible en el 2.º mensaje (solo una por partida)');
            if (k.casillas[0].estado !== 'hecho' || k.casillas[1].estado !== 'actual' || k.casillas[1].texto !== '2') anota('casillas', `casillas ${JSON.stringify(k.casillas.map((x) => x.estado + ':' + x.texto))}`);
          }
        });
        await clavarMensaje(c, 0.5, 0.55);
        await confirmarMensaje(c);
        await c.page.waitForTimeout(1100);
        await medirMensajeYComprobar(c, 'revelacion-2', { mensaje: true });
        for (let i = 2; i < 5; i++) {
          await c.page.locator('#pantalla-mensaje [data-accion="siguiente"]').click({ timeout: 4000 });
          await listoMensaje(c);
          if (i === 2) await sinFugasMensaje(c, 2, 'responder-3');
          await clavarMensaje(c, 0.55, 0.5);
          if (i === 2 && ancho === 390) {
            await medirMensajeYComprobar(c, 'responder-3', { mensaje: true, sinVerdad: true });
          }
          await confirmarMensaje(c);
          await c.page.waitForTimeout(i === 4 ? 1100 : 300);
        }
        await medirMensajeYComprobar(c, 'revelacion-5', { mensaje: true });
        await c.page.locator('#pantalla-mensaje [data-accion="siguiente"]').click({ timeout: 4000 });
        await esperarPantalla(c.page, 'resultado');
        await revisar(c, 'resultado', { barra: 'visible', bloqueada: 'no', sinVerdad: false });
        await c.page.locator('#resultado-revision .miniatura').first().click({ timeout: 4000 });
        await c.page.waitForFunction(() => document.getElementById('ficha').open);
        await revisar(c, 'ficha', { barra: 'visible' });
        await c.page.keyboard.press('Escape');
        await c.page.reload({ waitUntil: 'load' });
        await c.page.waitForFunction(() => /\d\d:\d\d:\d\d/.test(document.getElementById('portada-cuenta-atras')?.textContent ?? ''));
        await pulsar(c, '[data-reto-boton="mensaje"]');
        await esperarPantalla(c.page, 'ya-jugado');
        await revisar(c, 'ya-jugado', { barra: 'visible', bloqueada: 'no' });
      } catch (e) {
        anotaFallo(c, 'flujo-v3', 'excepción', String(e.message).split('\n').slice(0, 9).join(' ').slice(0, 700));
      } finally {
        await c.ctx.close();
      }
    }
    // --- Heredado n.º 3 publicado (versión 2): sello, sin pista, revelación ---
    {
      const c = await contexto('mensaje', { fecha: FECHA_HEREDADA, origen: real });
      try {
        await abrirReto(c, 'mensaje');
        await c.page.locator('#pantalla-instrucciones [data-accion="empezar"]').click({ timeout: 4000 });
        await listoMensaje(c);
        await medirMensajeYComprobar(c, 'heredado-responder', {
          mensaje: true,
          sinVerdad: true,
          extraMensaje: async (k, anota) => {
            if (!k.sello) anota('sello', 'el botón sello no se ve en un día heredado');
            else if (k.sello.alto < 43.5) anota('sello', `sello de ${Math.round(k.sello.alto)} px`);
            if (k.pista) anota('pista', 'hay pista en un día heredado');
          }
        });
        await c.page.locator('#mensaje-sello').click({ timeout: 4000 });
        await confirmarMensaje(c);
        await c.page.waitForTimeout(600);
        await medirMensajeYComprobar(c, 'heredado-revelacion', { mensaje: true });
      } catch (e) {
        anotaFallo(c, 'flujo-heredado', 'excepción', String(e.message).split('\n').slice(0, 9).join(' ').slice(0, 700));
      } finally {
        await c.ctx.close();
      }
    }
    // --- Movimiento reducido (728): la barra sin animaciones ni sello ---
    if (motor === 'chromium' && ((ancho === 390 && alto === 844) || (ancho === 1280 && alto === 720)) && quiere('mensaje-reducido')) {
      const c = await contexto('mensaje', { fecha: FECHA_V3, origen: lote, reducido: true });
      try {
        await abrirReto(c, 'mensaje');
        await c.page.locator('#pantalla-instrucciones [data-accion="empezar"]').click({ timeout: 4000 });
        await listoMensaje(c);
        await clavarMensaje(c);
        await confirmarMensaje(c);
        const m = await c.page.evaluate(() => ({ anim: document.getAnimations().filter((a) => a.effect?.target?.closest?.('#mensaje-barra') && a.effect.getComputedTiming().duration > 1).map((a) => `${a.animationName ?? a.transitionProperty} ${a.effect.target.className}`), sello: document.getElementById('mensaje-barra-sello').textContent, led: document.getElementById('mensaje-led-puntos').textContent, chip: document.getElementById('mensaje-chip-puntos').textContent }));
        if (m.anim.length) anotaFallo(c, 'reducido', 'movimiento', `animaciones en la barra: ${m.anim.join('; ')}`);
        if (m.sello) anotaFallo(c, 'reducido', 'movimiento', 'sello de nivel con movimiento reducido');
        if (m.led.replace(/\D/g, '') !== m.chip.replace(/\D/g, '')) anotaFallo(c, 'reducido', 'led', `LED ${m.led} y chip ${m.chip}`);
      } catch (e) {
        anotaFallo(c, 'reducido', 'excepción', String(e.message).split('\n').slice(0, 9).join(' ').slice(0, 700));
      } finally {
        await c.ctx.close();
      }
    }
  }

  if (quiere('caja')) await recorrerCaja();
  if (quiere('mensaje')) await recorrerMensaje();
}

test('rediseño de La caja fuerte y Mensaje interceptado (23.13, 720 a 748)', { skip: saltar, timeout: 4 * 60 * 60 * 1000 }, async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const sReal = await servir(false);
  const sLote = await servir(true);
  const origenes = { real: `http://127.0.0.1:${sReal.address().port}`, lote: `http://127.0.0.1:${sLote.address().port}` };
  const motoresUsados = [];
  try {
    for (const motor of MOTORES) {
      const navegador = await lanzar(motor);
      if (!navegador) continue;
      motoresUsados.push(motor);
      try {
        for (const idioma of IDIOMAS) for (const tam of TAMANOS) await recorrer(motor, navegador, idioma, tam, origenes);
      } finally {
        await navegador.close();
      }
    }
  } finally {
    sReal.close();
    sLote.close();
  }
  fs.writeFileSync(path.join(DIR, 'informe.json'), JSON.stringify({ motores: motoresUsados, fallos, filas, medidas }, null, 1));
  console.log(`# pantallas revisadas: ${filas.length}; con fallos: ${filas.filter((f) => !f.ok).length}; fallos: ${fallos.length}`);
  for (const f of fallos) console.log(`# FALLO ${f.juego}/${f.pantalla} ${f.motor} ${f.idioma} ${f.tamano} [${f.tipo}] ${f.detalle} ${f.captura}`);
  assert.ok(motoresUsados.length > 0, 'ningún navegador disponible');
  assert.deepEqual(fallos, []);
});
