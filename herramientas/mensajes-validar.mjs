// Mensaje interceptado en `npm run validar` (spec 17.9). Ningún mensaje de aquí lleva textos, idiomas, países ni notas:
// solo números de mensaje, posiciones y rutas.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import {
  ID_FUENTE,
  desofuscarFichaMensaje,
  desofuscarTextoMensaje,
  validarDiaMensajes,
  validarMapa,
  rutaFuenteMensaje
} from '../js/mensaje.js';
import { LANZAMIENTOS, diasEntre, fechaDelDia } from '../js/diario.js';
import { contieneSubcadenaProhibida } from './temas.mjs';
import { VENTANA } from './mensajes-seleccion.mjs';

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
      error(`data/mensajes/${n}.json: no cumple la estructura de la versión 1.`);
      continue;
    }
    let inventados = 0;
    for (let i = 0; i < 5; i++) {
      const t = desofuscarTextoMensaje(obj.textos[i], obj.clave, n, i);
      const ficha = desofuscarFichaMensaje(obj.fichas[i], obj.clave, n, i);
      if (t === null) error(`Mensaje n.º ${n}.${i + 1}: el texto no se puede descifrar.`);
      if (ficha === null) error(`Mensaje n.º ${n}.${i + 1}: la ficha no se puede descifrar.`);
      if (ficha?.t === 1) inventados++;
      if (ficha !== null && mapa !== null && ficha.p.some((c) => !Object.hasOwn(mapa.paises, c))) {
        error(`Mensaje n.º ${n}.${i + 1}: la zona tiene un país que no está en data/mapa.json.`);
      }
      if (t !== null) mensajes.push({ n, i, texto: t.texto, fuente: t.fuente, ficha });
    }
    if (inventados > 2) error(`Mensaje n.º ${n}: tiene ${inventados} inventados (máximo 2).`);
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

  const agujas = mensajes.flatMap(({ n, i, texto, ficha }) => {
    const de = `el texto del mensaje n.º ${n}.${i + 1}`;
    const nota = `la nota del mensaje n.º ${n}.${i + 1}`;
    return [
      { que: de, s: principio(texto) },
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
    const usos = new Map((banco.usos ?? []).map((u) => [`${u.n}.${u.i}`, u]));
    const porGrupo = new Map();
    for (const { n, i, fuente, ficha } of mensajes) {
      if (ficha === null) continue;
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
    const sobran = new Set((banco.usos ?? []).filter((u) => !publicados.has(u.n)).map((u) => u.n));
    for (const n of sobran) error(`banco.json tiene usos del n.º ${n}, que no está publicado.`);
    for (const f of fuentes) if (!usadas.has(f.replace(/\.woff2$/, ''))) error(`fonts/mensajes/${f}: fuente huérfana (ningún mensaje la usa).`);
  }

  return { errores, avisos, total: numeros.length };
}
