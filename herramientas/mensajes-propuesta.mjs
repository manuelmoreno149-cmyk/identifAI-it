// Mensaje interceptado: propuesta de días (spec 17.6.4, paso 1) [D-330]. La propuesta nunca publica nada.
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { desofuscarFichaMensaje, validarDiaMensajes } from '../js/mensaje.js';
import { numeroDeReto, lanzamientoDeReto, fechaDelDia, LANZAMIENTOS } from '../js/diario.js';
import { contieneSubcadenaProhibida } from './temas.mjs';
import { FUENTES_NOTO, crearSubconjunto } from './mensajes-fuentes-noto.mjs';
import { grupoDe } from './mensajes-banco.mjs';
import { leerAfirmacionesMensuales } from './afirmaciones.mjs';

export const ARCHIVO_DIA = /^([1-9]\d{0,4})\.json$/;
export const sha256 = (datos) => createHash('sha256').update(datos).digest('hex');

// JSON con las claves ordenadas, para la huella.
export function canonico(x) {
  if (Array.isArray(x)) return `[${x.map(canonico).join(',')}]`;
  if (x !== null && typeof x === 'object') {
    return `{${Object.keys(x)
      .filter((k) => x[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonico(x[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(x);
}

export function huellaDe(propuesta) {
  const { huella, ...resto } = propuesta;
  return sha256(canonico(resto));
}

// ---------- Lo publicado ----------

// {numeros, usos}: de data/mensajes/ (la ficha basta para reconstruir el historial sin el banco).
export function leerPublicados(dir) {
  const numeros = [];
  const usos = [];
  if (!fs.existsSync(dir)) return { numeros, usos };
  for (const nombre of fs.readdirSync(dir)) {
    const m = ARCHIVO_DIA.exec(nombre);
    if (!m) continue;
    const n = Number(m[1]);
    numeros.push(n);
    const dia = JSON.parse(fs.readFileSync(path.join(dir, nombre), 'utf8'));
    if (!validarDiaMensajes(dia, n)) throw new Error(`data/mensajes/${nombre} no es válido: ejecuta npm run validar.`);
    dia.fichas.forEach((f, i) => {
      const ficha = desofuscarFichaMensaje(f, dia.clave, n, i);
      if (ficha === null) throw new Error(`data/mensajes/${nombre}: una ficha no se puede descifrar.`);
      if (ficha.t === 0) usos.push({ n, t: 0, idioma: ficha.i, grupo: grupoDe(ficha.i) });
    });
  }
  numeros.sort((a, b) => a - b);
  return { numeros, usos };
}

// Publicados (manda el grupo del banco, que guarda además el fragmento) más los usos del banco.
export function historial(banco, publicados) {
  const delBanco = banco.usos ?? [];
  const cubiertos = new Set(delBanco.map((u) => u.n));
  return [...delBanco, ...publicados.usos.filter((u) => !cubiertos.has(u.n))];
}

// Último número con día en el calendario o en data/facts/ (tras el lanzamiento); null sin lanzamiento.
export function ultimoNumeroDelCalendario(raiz) {
  if (lanzamientoDeReto('mensaje') === null) return null;
  const rutaCal = path.join(raiz, 'data', 'calendario.json');
  const calendario = fs.existsSync(rutaCal) ? JSON.parse(fs.readFileSync(rutaCal, 'utf8')) : { dias: [] };
  const lanzamiento = calendario.lanzamiento ?? LANZAMIENTOS.imagenes;
  const meses = leerAfirmacionesMensuales(path.join(raiz, 'data', 'facts')).map((a) => a.contenido);
  const fechas = [calendario, ...meses]
    .flatMap((c) => c?.dias ?? [])
    .map((d) => fechaDelDia(lanzamiento, d.n))
    .filter(Boolean)
    .sort();
  return fechas.length === 0 ? null : numeroDeReto('mensaje', fechas[fechas.length - 1]);
}

// ---------- Fuentes de la propuesta ----------

const ALFABETO_ID = 'abcdefghijklmnopqrstuvwxyz0123456789';

export function idFuente(ocupados, azar = (max) => randomInt(0, max)) {
  for (;;) {
    const id = Array.from({ length: 10 }, () => ALFABETO_ID[azar(36)]).join('');
    if (!contieneSubcadenaProhibida(id) && !ocupados.has(id)) return id;
  }
}

export const semillaNueva = () => randomBytes(12).toString('hex');

export function idsOcupados(raiz, banco) {
  const dir = path.join(raiz, 'fonts', 'mensajes');
  const enDisco = fs.existsSync(dir) ? fs.readdirSync(dir).map((f) => f.replace(/\.woff2$/, '')) : [];
  return new Set([...enDisco, ...(banco.usos ?? []).map((u) => u.fuente)]);
}

// Crea el subconjunto de un mensaje en `dir` y le añade su campo `fuente`.
export async function crearFuente(mensaje, { dir, leerNoto, ocupados }) {
  const alfabeto = mensaje.ficha.a;
  const woff2 = await crearSubconjunto(leerNoto(alfabeto), mensaje.texto);
  const id = idFuente(ocupados);
  ocupados.add(id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${id}.woff2`), woff2);
  mensaje.fuente = { id, familia: FUENTES_NOTO[alfabeto].familia, bytes: woff2.length, sha256: sha256(woff2) };
  return mensaje;
}

// Propuesta completa: crea las fuentes en `dir` y calcula la huella.
export async function construirPropuesta({ dias, semilla, creada, dir, leerNoto, ocupados }) {
  for (const dia of dias) for (const m of dia.mensajes) await crearFuente(m, { dir, leerNoto, ocupados });
  const propuesta = { version: 1, semilla, creada, desde: dias[0].n, hasta: dias[dias.length - 1].n, vetados: [], descartes: 0, dias };
  propuesta.huella = huellaDe(propuesta);
  return propuesta;
}
