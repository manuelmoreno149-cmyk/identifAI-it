// Contraste real (WCAG AA) y foco con Tab de La caja fuerte y Mensaje interceptado (spec 23.9, criterios 741 y 742).
//   npx --yes -p playwright node --test tests/navegador-contraste.test.mjs
// Sin Playwright o sin el lote de prueba del mensaje (npm run mensajes -- --ejemplo) se salta. Variables opcionales:
//   TAMANOS=360x640,1280x720  IDIOMAS=es  MOTORES=chromium  CAPTURAS=0 (no guarda PNG de foco)
// Contraste: en cada pantalla se listan los elementos con texto visible (color con alfa y opacidad efectiva), se pone
// todo el texto en transparente, se captura la ventana y se toma el fondo real en varios puntos de cada línea de texto;
// el ratio WCAG usa el color compuesto sobre ese fondo. Falla si el cuartil bajo de los puntos no llega a 4,5:1 (3:1 si el
// texto es grande: >= 24 px o >= 18,66 px en negrita). El informe va a capturas/rediseno-2/contraste.json.
// Foco: recorre con Tab y Mayús+Tab las pantallas de juego, comprueba el orden, que nada oculto o fuera de pantalla se enfoque,
// que Mayús+Tab deshaga el recorrido y que el indicador (outline o box-shadow) mida >= 2 px, contraste >= 3:1 con su fondo y
// no lo recorte un ancestro con overflow. Informe: capturas/rediseno-2/foco.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { desofuscarFichaMensaje } from '../js/mensaje.js';
import { proyectar, vistaInicial, aPantalla } from '../js/mapa.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(RAIZ, 'capturas/rediseno-2');
const LOTE = path.join(RAIZ, 'capturas/mensajes/ejemplo');
const lista = (v, def) => (v ? v.split(',').map((x) => x.trim()).filter(Boolean) : def);
const TAMANOS = lista(process.env.TAMANOS, ['360x640', '1280x720']).map((x) => x.split('x').map(Number));
const IDIOMAS = lista(process.env.IDIOMAS, ['es']);
const MOTORES = lista(process.env.MOTORES, ['chromium']);
const GRABAR = process.env.CAPTURAS !== '0';
const FECHA_CAJA = '2026-12-23';
const FECHA_V3 = '2026-12-22';
const FECHA_HEREDADA = '2026-12-23';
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
    console.log(`# ${tipo} no se pudo lanzar: ${String(e.message).split('\n')[0]}`);
    return null;
  }
}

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

// ---- Dentro de la página del juego: lista de textos visibles con su color y los puntos a muestrear ----
function recogerTextos() {
  const lienzo = document.createElement('canvas').getContext('2d');
  const rgba = (c) => {
    lienzo.fillStyle = '#000';
    lienzo.fillStyle = c;
    const v = lienzo.fillStyle;
    if (v.startsWith('#')) return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16), 1];
    const m = v.match(/rgba?\(([^)]+)\)/);
    const p = m[1].split(',').map((x) => parseFloat(x));
    return [p[0], p[1], p[2], p[3] ?? 1];
  };
  const out = [];
  const W = innerWidth;
  const H = innerHeight;
  const raiz = document.body;
  const recorre = (el) => {
    for (const n of el.children) {
      if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'CANVAS', 'SVG'].includes(n.tagName.toUpperCase())) continue;
      recorre(n);
    }
    if (el.closest('.solo-lectores') || el.closest('dialog:not([open])') || el.closest('[hidden]')) return;
    const textos = [...el.childNodes].filter((t) => t.nodeType === 3 && t.textContent.trim());
    if (!textos.length) return;
    if (typeof el.checkVisibility === 'function' && !el.checkVisibility({ checkVisibilityCSS: true })) return;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || parseFloat(cs.fontSize) === 0) return;
    let opac = 1;
    for (let a = el; a; a = a.parentElement) opac *= parseFloat(getComputedStyle(a).opacity);
    const fill = cs.webkitTextFillColor && cs.webkitTextFillColor !== cs.color ? cs.webkitTextFillColor : cs.color;
    const pts = [];
    for (const t of textos) {
      const r = document.createRange();
      r.selectNodeContents(t);
      for (const q of r.getClientRects()) {
        if (q.width < 2 || q.height < 4) continue;
        const gira = (() => { for (let a = el; a; a = a.parentElement) { const t = getComputedStyle(a).transform; if (t && t !== 'none') return true; } return false; })();
        for (const fx of gira ? [0.4, 0.5, 0.6] : [0.15, 0.5, 0.85]) for (const fy of gira ? [0.5] : [0.35, 0.65]) {
          const x = Math.round(q.left + q.width * fx);
          const y = Math.round(q.top + q.height * fy);
          if (x >= 0 && y >= 0 && x < W && y < H) pts.push([x, y]);
        }
      }
    }
    if (!pts.length) return;
    // El punto debe caer sobre este elemento (no tapado por otro de encima, p. ej. un diálogo).
    const visibles = pts.filter(([x, y]) => { const e = document.elementFromPoint(x, y); return e && (el.contains(e) || e.contains(el)); });
    if (!visibles.length) return;
    const id = el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.classList[0] ? '.' + el.classList[0] : '');
    const pad = el.parentElement?.id ? '#' + el.parentElement.id + ' > ' : '';
    out.push({
      sel: pad + id + (el.dataset?.accion ? `[${el.dataset.accion}]` : '') + (el.dataset?.nota && el.dataset.nota !== 'no' ? `[nota=${el.dataset.nota}]` : ''),
      texto: textos.map((t) => t.textContent.trim()).join(' ').slice(0, 40),
      color: rgba(fill),
      opac,
      fs: parseFloat(cs.fontSize),
      fw: parseInt(cs.fontWeight, 10) || 400,
      desactivado: el.closest('[disabled], [aria-disabled="true"]') !== null,
      pts: visibles
    });
  };
  recorre(raiz);
  return out;
}

// En una página en blanco (sin CSP): decodifica la captura y calcula los ratios.
function analizarImagen({ b64, items }) {
  return new Promise((resolver) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      const lum = (r, gg, b) => {
        const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
        return 0.2126 * f(r) + 0.7152 * f(gg) + 0.0722 * f(b);
      };
      const res = items.map((it) => {
        const ratios = [];
        let bgSum = [0, 0, 0];
        for (const [x, y] of it.pts) {
          const d = g.getImageData(x, y, 1, 1).data;
          const a = it.color[3] * it.opac;
          const fg = [0, 1, 2].map((k) => it.color[k] * a + d[k] * (1 - a));
          const l1 = lum(...fg);
          const l2 = lum(d[0], d[1], d[2]);
          ratios.push((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05));
          for (let k = 0; k < 3; k++) bgSum[k] += d[k];
        }
        ratios.sort((p, q) => p - q);
        const n = ratios.length;
        return { ...it, pts: undefined, min: ratios[0], p25: ratios[Math.floor((n - 1) * 0.25)], med: ratios[Math.floor((n - 1) / 2)], bg: bgSum.map((v) => Math.round(v / n)), n };
      });
      resolver(res);
    };
    img.src = 'data:image/png;base64,' + b64;
  });
}

const contraste = [];
const focos = [];
const fallosContraste = [];
const avisosDesactivado = [];
const pistaMedidas = [];
const fallosFoco = [];
const anillos = [];

async function recorrer(motor, navegador, idioma, [ancho, alto], origenes, etapas) {
  const etiqueta = `${motor}-${idioma}-${ancho}x${alto}`;
  const tam = `${ancho}x${alto}`;
  const ctxAnalisis = await navegador.newContext();
  const paginaAnalisis = await ctxAnalisis.newPage();
  await paginaAnalisis.goto('about:blank');

  async function contexto(juego, { fecha, origen }) {
    const ctx = await navegador.newContext({ viewport: { width: ancho, height: alto }, locale: idioma === 'es' ? 'es-ES' : 'en-US' });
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
    await page.route('**/*', (route) => {
      const u = route.request().url();
      return u.startsWith(origenes.real) || u.startsWith(origenes.lote) ? route.continue() : route.abort();
    });
    await page.goto(`${origen}/${idioma}/`, { waitUntil: 'load' });
    await page.waitForFunction(() => /\d\d:\d\d:\d\d/.test(document.getElementById('portada-cuenta-atras')?.textContent ?? ''));
    return { ctx, page, juego };
  }

  // Contraste de la pantalla actual.
  async function medir(c, pantalla, rapido = false) {
    const { page } = c;
    if (!rapido) await page.waitForTimeout(450);
    if (!rapido) await page.evaluate(() => { for (const a of document.getAnimations()) { try { a.finish(); } catch { /* infinita */ } } });
    if (!rapido) await page.waitForTimeout(60);
    if (GRABAR && /ficha|nivel|resultado-bloqueada/.test(pantalla)) fs.writeFileSync(path.join(DIR, `contraste-${c.juego}-${pantalla}-${tam}.png`), await page.screenshot());
    const items = (await page.evaluate(recogerTextos)).filter((i) => i.opac >= 0.05 && (!rapido || i.sel.includes('barra-sello')));
    await page.evaluate(() => {
      const sh = new CSSStyleSheet();
      sh.replaceSync('*, *::before, *::after { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; caret-color: transparent !important; }');
      window.__sinTexto = sh;
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh];
    });
    await page.waitForTimeout(60);
    const png = await page.screenshot();
    await page.evaluate(() => { document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== window.__sinTexto); });
    const res = await paginaAnalisis.evaluate(analizarImagen, { b64: png.toString('base64'), items });
    for (const r of res) {
      const grande = r.fs >= 24 || (r.fs >= 18.66 && r.fw >= 600);
      const umbral = grande ? 3 : 4.5;
      const fila = { motor, idioma, tamano: tam, juego: c.juego, pantalla, sel: r.sel, texto: r.texto, color: r.color.map((v, i) => (i < 3 ? Math.round(v) : Math.round(v * 100) / 100)).join(','), opacidad: Math.round(r.opac * 100) / 100, fondo: r.bg.join(','), fs: r.fs, fw: r.fw, grande, umbral, min: Math.round(r.min * 100) / 100, p25: Math.round(r.p25 * 100) / 100, med: Math.round(r.med * 100) / 100, desactivado: r.desactivado };
      contraste.push(fila);
      if (r.p25 < umbral) (r.desactivado ? avisosDesactivado : fallosContraste).push(fila);
    }
  }

  // Foco con Tab y Mayús+Tab.
  async function foco(c, pantalla, esperados = []) {
    const { page } = c;
    await page.waitForTimeout(450);
    await page.evaluate(() => { document.activeElement?.blur?.(); window.scrollTo(0, 0); document.getSelection()?.removeAllRanges(); document.body.tabIndex = -1; document.body.focus(); document.body.removeAttribute('tabindex'); });
    const leer = () => page.evaluate(() => {
      const a = document.activeElement;
      if (!a || a === document.body) return null;
      const e = a.type === 'radio' && a.labels?.[0] ? a.labels[0] : a;
      const r = e.getBoundingClientRect();
      const cs = getComputedStyle(e);
      const id = a.id ? '#' + a.id : a.tagName.toLowerCase() + (a.dataset?.cifra ? `[cifra=${a.dataset.cifra}]` : '') + (a.dataset?.accion ? `[${a.dataset.accion}]` : '') + (a.dataset?.idioma ? `[${a.dataset.idioma}]` : '') + (a.dataset?.retoDestino ? `[${a.dataset.retoDestino}]` : '');
      const visible = e.getClientRects().length > 0 && r.width > 0 && r.height > 0 && cs.visibility !== 'hidden';
      const dentro = r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
      // Anillo: outline o box-shadow sin desplazamiento (cuenta como borde).
      const ow = parseFloat(cs.outlineWidth) || 0;
      const outline = cs.outlineStyle !== 'none' && ow > 0 ? { ancho: ow, offset: parseFloat(cs.outlineOffset) || 0, color: cs.outlineColor } : null;
      const sombra = cs.boxShadow !== 'none' ? cs.boxShadow : null;
      // ¿Lo recorta un ancestro con overflow?
      const anillo = (outline ? Math.max(0, outline.ancho + outline.offset) : 0) + 0.5;
      let recortado = null;
      for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
        const o = getComputedStyle(p);
        if (['hidden', 'auto', 'scroll', 'clip'].some((v) => o.overflowX === v || o.overflowY === v)) {
          const q = p.getBoundingClientRect();
          if (r.left - anillo < q.left - 0.5 || r.right + anillo > q.right + 0.5 || r.top - anillo < q.top - 0.5 || r.bottom + anillo > q.bottom + 0.5) {
            recortado = (p.id ? '#' + p.id : p.tagName.toLowerCase() + '.' + p.classList[0]) + ' [' + [q.left, q.top, q.right, q.bottom].map(Math.round).join(',') + '] overflow ' + getComputedStyle(p).overflow + ' vs boton [' + [r.left, r.top, r.right, r.bottom].map(Math.round).join(',') + '] anillo ' + anillo;
            break;
          }
        }
      }
      const sel = a.id ? '#' + a.id : a.tagName.toLowerCase() + (a.dataset?.accion ? `[data-accion="${a.dataset.accion}"]` : '') + (a.dataset?.cifra ? `[data-cifra="${a.dataset.cifra}"]` : '') + (a.dataset?.idioma ? `[data-idioma="${a.dataset.idioma}"]` : '');
      return { id, sel, visible, dentro, rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], outline, sombra, focusVisible: a.matches(':focus-visible'), recortado, dialogo: a.closest('dialog')?.id ?? null };
    });
    const seq = [];
    let ciclo = false;
    for (let i = 0; i < 45; i++) {
      await page.keyboard.press('Tab');
      const f = await leer();
      if (!f) {
        if (i > 0) seq.push(null);
        break;
      }
      if (seq.some((x) => x && x.id === f.id)) { ciclo = true; break; } // ciclo cerrado
      seq.push(f);
    }
    const ids = seq.filter(Boolean).map((f) => f.id);
    const atras = [];
    // Mayús+Tab desde el último: debe deshacer el recorrido.
    const salio = seq.at(-1) === null || ciclo;
    for (let i = 0; i < (salio ? ids.length : ids.length - 1); i++) {
      await page.keyboard.press('Shift+Tab');
      const f = await leer();
      atras.push(f?.id ?? null);
    }
    const esperadoAtras = (salio ? ids : ids.slice(0, -1)).slice().reverse();
    const nombre = `${c.juego}-${pantalla}`;
    const anota = (tipo, detalle) => fallosFoco.push({ motor, idioma, tamano: tam, pantalla: nombre, tipo, detalle });
    if (!ids.length) anota('foco', 'Tab no enfoca nada');
    if (JSON.stringify(atras) !== JSON.stringify(esperadoAtras)) anota('orden', `Mayús+Tab no deshace el recorrido: ${atras.join(' ')} (esperado ${esperadoAtras.join(' ')})`);
    for (const e of esperados) {
      const i = ids.findIndex((x) => x.startsWith(e));
      if (i < 0) anota('orden', `falta ${e} en el recorrido: ${ids.join(' ')}`);
    }
    // Orden relativo de los esperados.
    const pos = esperados.map((e) => ids.findIndex((x) => x.startsWith(e)));
    if (pos.every((p) => p >= 0) && pos.some((p, k) => k > 0 && p < pos[k - 1])) anota('orden', `orden inesperado: ${ids.join(' ')} (esperado ${esperados.join(' → ')})`);
    for (const f of seq.filter(Boolean)) {
      if (!f.visible) anota('oculto', `${f.id} se enfoca sin estar visible`);
      else if (!f.dentro && !f.dialogo) anota('fuera', `${f.id} se enfoca fuera de la ventana (${f.rect.join(',')})`);
      if (!f.focusVisible) anota('indicador', `${f.id} no cumple :focus-visible con el teclado`);
      const anillo = f.outline ? f.outline.ancho : 0;
      if (!f.outline && !f.sombra) anota('indicador', `${f.id} sin outline ni box-shadow`);
      else if (f.outline && f.outline.ancho < 2 && !f.sombra) anota('indicador', `${f.id} outline de ${f.outline.ancho} px`);
      if (f.recortado && anillo && f.outline && f.outline.offset >= 0) anota('recorte', `${f.id}: el anillo lo recorta ${f.recortado}`);
    }
    // Contraste del anillo: se mide con el foco puesto contra el fondo justo fuera del anillo.
    for (const f of seq.filter(Boolean)) {
      if (!f.outline || !f.visible) continue;
      await page.evaluate((sel) => document.querySelector(sel)?.focus?.({ focusVisible: true }), f.id.startsWith('#') ? f.id : null).catch(() => {});
    }
    focos.push({ motor, idioma, tamano: tam, pantalla: nombre, tab: seq.filter(Boolean).map((f) => ({ id: f.id, outline: f.outline ? `${f.outline.ancho}px ${f.outline.color} off ${f.outline.offset}` : null, sombra: f.sombra ? f.sombra.slice(0, 60) : null })), atras });
    if (GRABAR && seq.length) {
      await page.evaluate(() => document.activeElement?.blur?.());
    }
    return seq;
  }

  async function contrasteAnillo(c, pantalla, seq) {
    const { page } = c;
    const ids = [...new Set(seq.filter((x) => x && x.visible && x.sel && x.sel !== 'a').map((x) => x.sel))];
    if (!ids.length) return;
    const info = [];
    for (const id of ids) {
      const i = await page.evaluate(async (id) => {
        const el0 = [...document.querySelectorAll(id)].find((e) => e.getClientRects().length > 0);
        if (!el0) return null;
        el0.focus({ focusVisible: true });
        await new Promise((r) => setTimeout(r, 350)); // transiciones de la sombra
        const el = el0.type === 'radio' && el0.labels?.[0] ? el0.labels[0] : el0;
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        const lienzo = document.createElement('canvas').getContext('2d');
        const rgba = (col) => {
          lienzo.fillStyle = '#000';
          lienzo.fillStyle = col;
          const v = lienzo.fillStyle;
          if (v.startsWith('#')) return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16), 1];
          const p = v.match(/rgba?\(([^)]+)\)/)[1].split(',').map(parseFloat);
          return [p[0], p[1], p[2], p[3] ?? 1];
        };
        const colores = [];
        if (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) colores.push(rgba(cs.outlineColor));
        // Sombras separadas por comas de nivel superior; la que lleva «inset» es el aro interior.
        const sombras = cs.boxShadow.split(/,(?![^(]*\))/).map((x) => x.trim());
        const interior = sombras.find((x) => /\binset\b/.test(x));
        const colorInterior = interior && interior.match(/rgba?\([^)]+\)/);
        if (colorInterior) colores.push(rgba(colorInterior[0]));
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const dentro = Math.min(9, r.width / 2 - 1, r.height / 2 - 1);
        const filtra = (a) => a.map(([x, y]) => [Math.round(x), Math.round(y)]).filter(([x, y]) => x >= 0 && y >= 0 && x < innerWidth && y < innerHeight);
        const ptsDentro = filtra([[cx, r.top + dentro], [cx, r.bottom - dentro], [r.left + dentro, cy], [r.right - dentro, cy]]);
        const ptsFuera = filtra([[cx, r.top - 3], [cx, r.bottom + 3], [r.left - 3, cy], [r.right + 3, cy]]);
        return { id, colores, ptsDentro, ptsFuera, raw: cs.boxShadow };
      }, id);
      if (i) info.push(i);
    }
    if (GRABAR) {
      for (const it of info.filter((x) => /barra-menu|mensaje-pista|mensaje-mapa|traduccion-boton|modo-caja|cifra="1"|mensaje-confirmar|resultado-casos|compartir/.test(x.id))) {
        await page.evaluate((id) => [...document.querySelectorAll(id)].find((e) => e.getClientRects().length > 0).focus({ focusVisible: true }), it.id);
        const r = await page.evaluate((id) => { const e = [...document.querySelectorAll(id)].find((x) => x.getClientRects().length > 0); const b = (e.type === 'radio' && e.labels?.[0] ? e.labels[0] : e).getBoundingClientRect(); return { x: Math.max(0, b.x - 24), y: Math.max(0, b.y - 24), width: Math.min(innerWidth - Math.max(0, b.x - 24), b.width + 48), height: Math.min(innerHeight - Math.max(0, b.y - 24), b.height + 48) }; }, it.id);
        await page.waitForTimeout(40);
        fs.writeFileSync(path.join(DIR, `foco-${c.juego}-${pantalla}-${tam}-${it.id.replace(/[^a-z0-9]+/gi, '_')}.png`), await page.screenshot({ clip: r }));
      }
    }
    await page.evaluate(() => {
      const sh = new CSSStyleSheet();
      sh.replaceSync('*:focus, *:focus-visible { outline-color: transparent !important; box-shadow: none !important; }');
      window.__sinAnillo = sh;
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh];
    });
    for (const it of info) {
      await page.evaluate((id) => [...document.querySelectorAll(id)].find((e) => e.getClientRects().length > 0).focus({ focusVisible: true }), it.id);
      await page.waitForTimeout(40);
      const png = await page.screenshot();
      const mk = (col, pts, k) => ({ sel: k, texto: '', color: col, opac: 1, fs: 16, fw: 400, desactivado: false, pts });
      const items = [];
      it.colores.forEach((col, n) => {
        if (it.ptsDentro.length) items.push(mk(col, it.ptsDentro, `d${n}`));
        if (it.ptsFuera.length) items.push(mk(col, it.ptsFuera, `f${n}`));
      });
      const res = await paginaAnalisis.evaluate(analizarImagen, { b64: png.toString('base64'), items });
      let entre = Infinity;
      if (it.colores.length === 2) {
        const L = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
        const lum = (q) => 0.2126 * L(q[0]) + 0.7152 * L(q[1]) + 0.0722 * L(q[2]);
        const [a, b] = it.colores.map(lum);
        entre = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      }
      const mejor = Math.max(0, ...res.map((r) => r.med));
      const detalle = `${it.id} [${it.raw}]: colores ${it.colores.map((q) => q.slice(0, 3).join(',')).join(' / ')}, entre sí ${entre === Infinity ? 'n/a' : entre.toFixed(2)}, mejor contra el fondo ${mejor.toFixed(2)} (dentro/fuera: ${res.map((r) => r.sel + '=' + r.med.toFixed(2)).join(' ')})`;
      anillos.push({ motor, idioma, tamano: tam, pantalla: `${c.juego}-${pantalla}`, detalle });
      if (!it.colores.length) fallosFoco.push({ motor, idioma, tamano: tam, pantalla: `${c.juego}-${pantalla}`, tipo: 'contraste-anillo', detalle: `${it.id}: sin outline ni sombra inset` });
      else if (entre < 3 || mejor < 3) fallosFoco.push({ motor, idioma, tamano: tam, pantalla: `${c.juego}-${pantalla}`, tipo: 'contraste-anillo', detalle });
    }
    await page.evaluate(() => { document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== window.__sinAnillo); });
  }


  const esperarPantalla = (page, p) => page.waitForFunction((x) => document.getElementById('app').dataset.pantalla === x, p, { timeout: 20000 });
  const abrirReto = async (c, reto) => {
    await c.page.locator(`[data-reto-boton="${reto}"]`).first().click({ timeout: 4000 });
    await esperarPantalla(c.page, 'instrucciones');
  };
  const analizar = async (c, pantalla, opciones = {}) => {
    if (etapas.contraste) await medir(c, pantalla, opciones.rapido);
    if (etapas.foco && opciones.foco) {
      const seq = await foco(c, pantalla, opciones.foco);
      await contrasteAnillo(c, pantalla, seq);
    }
  };

  // ------- Caja -------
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
  async function resolverCaja(c) {
    let candidatos = permutaciones(4);
    let intento = '0123';
    for (let k = 0; k < 8; k++) {
      await probar(c, intento);
      await saltarAnimacion(c);
      if ((await c.page.getAttribute('#pantalla-caja', 'data-final')) !== 'no') return;
      const filas = await c.page.evaluate(() => [...document.querySelectorAll('#caja-registro li[data-fila="hecha"]')].map((li) => [li.querySelector('.caja-fila-cifras').textContent, [...li.querySelectorAll('.pista')].map((p) => Number(p.lastChild.textContent))]));
      const [ci, [e, d]] = filas.at(-1);
      candidatos = candidatos.filter((x) => {
        const [a, b] = pistasDe(ci, x);
        return a === e && b === d;
      });
      intento = candidatos[0];
    }
  }
  // ARCHIVO solo es un botón de la barra en pantallas anchas; en móvil vive dentro de ☰ (menu-solo-movil).
  const BARRA = ['#barra-menu', '#barra-logo', 'button[idioma]', ...(ancho > 640 ? ['#barra-archivo'] : []), '#barra-ayuda'];

  async function recorrerCaja() {
    let c = await contexto('caja', { fecha: FECHA_CAJA, origen: origenes.real });
    try {
      await abrirReto(c, 'caja');
      await analizar(c, 'instrucciones', { foco: [...BARRA, '#modo-caja', 'button[empezar]'] });
      await c.page.locator('label[for="modo-caja-extremo"]').click({ timeout: 4000, force: true });
      await analizar(c, 'instrucciones-extremo');
      await c.page.locator('label[for="modo-caja-normal"]').click({ timeout: 4000, force: true });
      await c.page.locator('#pantalla-instrucciones [data-accion="empezar"]').click({ timeout: 4000 });
      await esperarPantalla(c.page, 'caja');
      await analizar(c, 'partida-inicio', { foco: [...BARRA, 'button[cifra=1]', 'button[cifra=0]', 'button[caja-notas]', 'button[caja-borrar]'] });
      await tecleo(c, '01');
      await c.page.locator('[data-accion="caja-notas"]').click();
      await tecleo(c, '7');
      await tecleo(c, '88');
      await analizar(c, 'partida-notas-activas');
      await c.page.locator('[data-accion="caja-notas"]').click();
      await tecleo(c, '2');
      await analizar(c, 'partida-usadas-y-notas', { foco: [...BARRA] });
      await c.page.locator('[data-accion="caja-borrar"]').click();
      await c.page.locator('[data-accion="caja-borrar"]').click();
      await c.page.locator('[data-accion="caja-borrar"]').click();
      await c.page.locator('#barra-menu').click();
      await c.page.waitForFunction(() => document.getElementById('menu-juego').open);
      await analizar(c, 'menu');
      await c.page.keyboard.press('Escape');
      await c.page.waitForFunction(() => !document.getElementById('menu-juego').open);
      await probar(c, '0123');
      await c.page.waitForTimeout(350);
      await analizar(c, 'fallo-animacion');
      await saltarAnimacion(c);
      await analizar(c, 'tras-fallo');
      // Resolver hasta abrir (la primera probada ya está en el registro: se continúa con las pistas).
      const filas = await c.page.evaluate(() => [...document.querySelectorAll('#caja-registro li[data-fila="hecha"]')].map((li) => [li.querySelector('.caja-fila-cifras').textContent, [...li.querySelectorAll('.pista')].map((p) => Number(p.lastChild.textContent))]));
      let candidatos = permutaciones(4);
      for (const [ci, [e, d]] of filas) candidatos = candidatos.filter((x) => { const [a, b] = pistasDe(ci, x); return a === e && b === d; });
      let intento = candidatos[0];
      for (let k = 0; k < 7 && intento; k++) {
        await probar(c, intento);
        await saltarAnimacion(c);
        if ((await c.page.getAttribute('#pantalla-caja', 'data-final')) !== 'no') break;
        const fs2 = await c.page.evaluate(() => [...document.querySelectorAll('#caja-registro li[data-fila="hecha"]')].map((li) => [li.querySelector('.caja-fila-cifras').textContent, [...li.querySelectorAll('.pista')].map((p) => Number(p.lastChild.textContent))]));
        const [ci, [e, d]] = fs2.at(-1);
        candidatos = candidatos.filter((x) => { const [a, b] = pistasDe(ci, x); return a === e && b === d; });
        intento = candidatos[0];
      }
      await analizar(c, 'abierta-final', { foco: [...BARRA, 'button[siguiente]'] });
      await c.page.locator('#pantalla-caja [data-accion="siguiente"]:not([hidden])').click({ timeout: 6000 });
      await esperarPantalla(c.page, 'resultado');
      await analizar(c, 'resultado', { foco: [...BARRA] });
      await c.page.reload({ waitUntil: 'load' });
      await c.page.waitForFunction(() => /\d\d:\d\d:\d\d/.test(document.getElementById('portada-cuenta-atras')?.textContent ?? ''));
      await c.page.locator('[data-reto-boton="caja"]').first().click({ timeout: 4000 });
      await esperarPantalla(c.page, 'ya-jugado');
      await analizar(c, 'ya-jugado', { foco: [...BARRA] });
    } catch (e) {
      fallosContraste.push({ motor, idioma, tamano: tam, juego: 'caja', pantalla: 'EXCEPCIÓN', sel: '', texto: String(e.message).split('\n').slice(0, 3).join(' ').slice(0, 250), p25: 0, umbral: 0 });
    } finally {
      await c.ctx.close();
    }
    // Bloqueada con 12 filas.
    c = await contexto('caja', { fecha: FECHA_CAJA, origen: origenes.real });
    try {
      await abrirReto(c, 'caja');
      await c.page.locator('label[for="modo-caja-facil"]').click({ timeout: 4000, force: true });
      await c.page.locator('#pantalla-instrucciones [data-accion="empezar"]').click({ timeout: 4000 });
      await esperarPantalla(c.page, 'caja');
      for (const x of ['0123', '4567', '8901', '2345', '6789', '1357', '2468', '3579', '0246', '1368', '0479']) {
        await probar(c, x);
        await saltarAnimacion(c);
        if ((await c.page.getAttribute('#pantalla-caja', 'data-final')) !== 'no') break;
      }
      await tecleo(c, '57');
      await analizar(c, 'doce-filas');
      await c.page.locator('[data-accion="caja-borrar"]').click();
      await c.page.locator('[data-accion="caja-borrar"]').click();
      if ((await c.page.getAttribute('#pantalla-caja', 'data-final')) === 'no') {
        await probar(c, '8765');
        await saltarAnimacion(c);
      }
      await c.page.locator('#pantalla-caja [data-accion="siguiente"]:not([hidden])').click({ timeout: 6000 });
      await esperarPantalla(c.page, 'resultado');
      await analizar(c, 'resultado-bloqueada');
    } catch (e) {
      fallosContraste.push({ motor, idioma, tamano: tam, juego: 'caja', pantalla: 'EXCEPCIÓN-facil', sel: '', texto: String(e.message).split('\n').slice(0, 3).join(' ').slice(0, 250), p25: 0, umbral: 0 });
    } finally {
      await c.ctx.close();
    }
  }

  // ------- Mensaje -------
  const diaLote = JSON.parse(fs.readFileSync(path.join(LOTE, `data/mensajes/${N_V3}.json`), 'utf8'));
  const centro = (i) => {
    const f = desofuscarFichaMensaje(diaLote.fichas[i], diaLote.clave, N_V3, i);
    return { lat: f.c[0][0], lon: f.c[0][1] };
  };
  const listoMensaje = async (c) => {
    await c.page.waitForSelector('#pantalla-mensaje:not([hidden])[data-fase="responder"][data-cargando="no"]', { timeout: 30000 });
    await c.page.waitForTimeout(500);
  };
  async function clavarEn(c, lat, lon) {
    let p;
    for (const [dla, dlo] of [[0, 0], [-6, 0], [0, -6], [6, 0], [0, 6], [-15, 0], [0, -15], [15, 0], [0, 15], [-30, 0], [0, -30]]) {
      const r = await c.page.evaluate(() => { const b = document.getElementById('mensaje-lienzo').getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
      const { px, py } = aPantalla(vistaInicial(r.w, r.h), proyectar(lat + dla, lon + dlo));
      p = { x: r.x + px, y: r.y + py };
      const tapado = await c.page.evaluate(({ x, y }) => { const e = document.elementFromPoint(x, y); return !e || e.closest('#mensaje-zoom') !== null || e.id !== 'mensaje-lienzo'; }, p);
      if (!tapado) break;
    }
    await c.page.mouse.click(p.x, p.y);
    await c.page.waitForSelector('#pantalla-mensaje[data-eleccion="punto"]', { timeout: 5000 });
  }
  const confirmarMensaje = async (c) => {
    await c.page.locator('#pantalla-mensaje [data-accion="mensaje-confirmar"]').click({ timeout: 4000 });
    await c.page.waitForSelector('#pantalla-mensaje[data-fase="revelacion"]', { timeout: 8000 });
  };

  async function recorrerMensaje() {
    let c = await contexto('mensaje', { fecha: FECHA_V3, origen: origenes.lote });
    try {
      await abrirReto(c, 'mensaje');
      await analizar(c, 'instrucciones', { foco: [...BARRA] });
      await c.page.locator('#pantalla-instrucciones [data-accion="empezar"]').click({ timeout: 4000 });
      await listoMensaje(c);
      await analizar(c, 'responder-vacio-aviso', { foco: [...BARRA, '#mensaje-mapa', 'button[mensaje-acercar]', '#mensaje-pista'] });
      await clavarEn(c, centro(0).lat, centro(0).lon);
      await analizar(c, 'responder-chincheta', { foco: [...BARRA, '#mensaje-mapa', 'button[mensaje-acercar]', '#mensaje-pista', 'button[mensaje-confirmar]'] });
      await c.page.locator('#mensaje-pista').click({ timeout: 4000 });
      await c.page.waitForTimeout(300);
      await analizar(c, 'responder-pista-en-uso');
      if (etapas.contraste) {
        const cortes = await c.page.evaluate(() => ['mensaje-pista', 'mensaje-pista-estado'].map((id) => { const e = document.getElementById(id); const t = e?.querySelector('.mensaje-pista-titulo'); return { id, sw: e?.scrollWidth, cw: e?.clientWidth, sh: e?.scrollHeight, ch: e?.clientHeight, titulo: t ? [t.scrollWidth, t.clientWidth] : null, texto: e?.textContent.trim().slice(0, 40) }; }));
        for (const k of cortes) if (k.sw > k.cw || k.sh > k.ch || (k.titulo && k.titulo[0] > k.titulo[1])) fallosContraste.push({ motor, idioma, tamano: tam, juego: 'mensaje', pantalla: 'pista-en-uso-cortada', sel: k.id, texto: JSON.stringify(k), p25: 0, umbral: 0 });
        pistaMedidas.push({ tamano: tam, idioma, cortes });
      }
      await confirmarMensaje(c);
      await c.page.waitForTimeout(1100);
      await analizar(c, 'revelacion', { foco: [...BARRA] });
      if (await c.page.locator('#mensaje-traduccion-boton:not([hidden])').count()) {
        await c.page.locator('#mensaje-traduccion-boton').click({ timeout: 4000 });
        await analizar(c, 'revelacion-traduccion');
      }
      await c.page.locator('#pantalla-mensaje [data-accion="siguiente"]').click({ timeout: 4000 });
      await listoMensaje(c);
      await clavarEn(c, centro(1).lat, centro(1).lon);
      await confirmarMensaje(c);
      await c.page.waitForSelector('#mensaje-barra-sello:not(:empty)', { timeout: 8000, state: 'attached' }).catch(() => {});
      await c.page.waitForTimeout(450); // sello de nivel ya estampado
      await analizar(c, 'revelacion-2-nivel', { rapido: true });
      for (let i = 2; i < 5; i++) {
        await c.page.locator('#pantalla-mensaje [data-accion="siguiente"]').click({ timeout: 4000 });
        await listoMensaje(c);
        await clavarEn(c, centro(i).lat, centro(i).lon);
        await confirmarMensaje(c);
        await c.page.waitForTimeout(1100);
      }
      await analizar(c, 'revelacion-pleno');
      await c.page.locator('#pantalla-mensaje [data-accion="siguiente"]').click({ timeout: 4000 });
      await esperarPantalla(c.page, 'resultado');
      await analizar(c, 'resultado', { foco: [...BARRA] });
      await c.page.locator('#resultado-revision .miniatura').first().click({ timeout: 4000 });
      await c.page.waitForFunction(() => document.getElementById('ficha').open);
      await analizar(c, 'ficha');
      await c.page.keyboard.press('Escape');
      await c.page.reload({ waitUntil: 'load' });
      await c.page.waitForFunction(() => /\d\d:\d\d:\d\d/.test(document.getElementById('portada-cuenta-atras')?.textContent ?? ''));
      await c.page.locator('[data-reto-boton="mensaje"]').first().click({ timeout: 4000 });
      await esperarPantalla(c.page, 'ya-jugado');
      await analizar(c, 'ya-jugado', { foco: [...BARRA] });
    } catch (e) {
      fallosContraste.push({ motor, idioma, tamano: tam, juego: 'mensaje', pantalla: 'EXCEPCIÓN', sel: '', texto: String(e.message).split('\n').slice(0, 3).join(' ').slice(0, 250), p25: 0, umbral: 0 });
    } finally {
      await c.ctx.close();
    }
    c = await contexto('mensaje', { fecha: FECHA_HEREDADA, origen: origenes.real });
    try {
      await abrirReto(c, 'mensaje');
      await c.page.locator('#pantalla-instrucciones [data-accion="empezar"]').click({ timeout: 4000 });
      await listoMensaje(c);
      await analizar(c, 'heredado-responder', { foco: [...BARRA, '#mensaje-mapa', 'button[mensaje-acercar]', '#mensaje-sello'] });
      await c.page.locator('#mensaje-sello').click({ timeout: 4000 });
      await analizar(c, 'heredado-sello-marcado');
      await confirmarMensaje(c);
      await c.page.waitForTimeout(600);
      await analizar(c, 'heredado-revelacion');
    } catch (e) {
      fallosContraste.push({ motor, idioma, tamano: tam, juego: 'mensaje', pantalla: 'EXCEPCIÓN-heredado', sel: '', texto: String(e.message).split('\n').slice(0, 3).join(' ').slice(0, 250), p25: 0, umbral: 0 });
    } finally {
      await c.ctx.close();
    }
  }

  try {
    await recorrerCaja();
    await recorrerMensaje();
  } finally {
    await ctxAnalisis.close();
  }
}

async function ejecutar(etapas) {
  fs.mkdirSync(DIR, { recursive: true });
  const sReal = await servir(false);
  const sLote = await servir(true);
  const origenes = { real: `http://127.0.0.1:${sReal.address().port}`, lote: `http://127.0.0.1:${sLote.address().port}` };
  try {
    for (const motor of MOTORES) {
      const navegador = await lanzar(motor);
      if (!navegador) continue;
      try {
        for (const idioma of IDIOMAS) for (const tam of TAMANOS) await recorrer(motor, navegador, idioma, tam, origenes, etapas);
      } finally {
        await navegador.close();
      }
    }
  } finally {
    sReal.close();
    sLote.close();
  }
}

test('contraste AA real de la caja y el mensaje (23.9, 741)', { skip: saltar, timeout: 3 * 60 * 60 * 1000 }, async () => {
  if (process.env.SOLO_FOCO === '1') return;
  contraste.length = 0;
  fallosContraste.length = 0;
  avisosDesactivado.length = 0;
  await ejecutar({ contraste: true, foco: false });
  fs.writeFileSync(path.join(DIR, 'contraste.json'), JSON.stringify({ fallos: fallosContraste, desactivados: avisosDesactivado, medidas: contraste }, null, 1));
  console.log('# pista en uso: ' + JSON.stringify(pistaMedidas));
  console.log(`# contraste: ${contraste.length} textos medidos; por debajo del mínimo: ${fallosContraste.length}`);
  for (const f of fallosContraste) console.log(`# CONTRASTE ${f.juego}/${f.pantalla} ${f.idioma} ${f.tamano} ${f.sel} «${f.texto}» color ${f.color} (op ${f.opacidad}) fondo ${f.fondo} ${f.fs}px/${f.fw}${f.desactivado ? ' [desactivado]' : ''}: p25 ${f.p25} min ${f.min} (mínimo ${f.umbral})`);
  const unicos = new Map();
  for (const f of avisosDesactivado) unicos.set(f.sel + f.tamano, f);
  for (const f of unicos.values()) console.log('# DESACTIVADO (exento por WCAG 1.4.3) ' + f.juego + '/' + f.pantalla + ' ' + f.tamano + ' ' + f.sel + ' «' + f.texto + '» ' + f.color + ' op ' + f.opacidad + ' fondo ' + f.fondo + ': ' + f.p25);
  assert.deepEqual(fallosContraste, []);
});

test('foco con Tab y Mayús+Tab en la caja y el mensaje (23.10, 742)', { skip: saltar, timeout: 3 * 60 * 60 * 1000 }, async () => {
  if (process.env.SOLO_CONTRASTE === '1') return;
  focos.length = 0;
  fallosFoco.length = 0;
  await ejecutar({ contraste: false, foco: true });
  fs.writeFileSync(path.join(DIR, 'foco.json'), JSON.stringify({ fallos: fallosFoco, anillos, recorridos: focos }, null, 1));
  console.log(`# foco: ${focos.length} pantallas recorridas; fallos: ${fallosFoco.length}`);
  for (const f of fallosFoco) console.log(`# FOCO ${f.pantalla} ${f.idioma} ${f.tamano} [${f.tipo}] ${f.detalle}`);
  assert.deepEqual(fallosFoco, []);
});
