// La caja fuerte: generación de los códigos diarios (spec 15.2.4) [D-265, D-266, D-267; 3.4b, D-292, D-293].
// npm run caja [-- --simular] [-- --regenerar]
// Cada día con caso (calendario ∪ facts) recibe dos códigos con todas las cifras distintas, sorteados por separado
// solo con crypto (nunca de la fecha, del número ni del tema): uno de 4 cifras (Fácil y Normal) y otro de 5 (Extremo),
// ofuscados con js/caja.js en data/caja/AAAA-MM.json (versión 2). Nunca regenera un código v2 existente.
// --regenerar es la migración única de v1 a v2, solo antes de publicar la caja (D-293).
// Nunca imprime códigos, claves ni bloques: la consola de la Action es pública.

import fs from 'node:fs';
import path from 'node:path';
import { randomInt, randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { MES_PATRON, mesDeNumero } from '../js/diario.js';
import { ofuscarCodigo, validarCaja, CAJA_CARPETA } from '../js/caja.js';
import { leerAfirmacionesMensuales } from './afirmaciones.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ARCHIVO_MES_CAJA = /^(\d{4}-(?:0[1-9]|1[0-2]))\.json$/;

const azarCripto = (max) => randomInt(0, max);
const rellenoCripto = () => randomInt(2 ** 32) / 2 ** 32;

// [3.4b] Fisher-Yates parcial sobre las diez cifras: siempre distintas; puede empezar por 0.
export function generarCodigo(longitud, azar = azarCripto) {
  if (longitud !== 4 && longitud !== 5) throw new TypeError('La longitud del código debe ser 4 o 5.');
  const cifras = '0123456789'.split('');
  for (let i = 0; i < longitud; i++) {
    const r = azar(10 - i);
    if (!Number.isInteger(r) || r < 0 || r >= 10 - i) throw new RangeError(`El azar debe dar un entero de 0 a ${9 - i}.`);
    const j = i + r;
    [cifras[i], cifras[j]] = [cifras[j], cifras[i]];
  }
  return cifras.slice(0, longitud).join('');
}

export function generarClave(bytes = randomBytes) {
  return bytes(6).toString('base64');
}

// n ordenados de la unión de los días del calendario de Images y de los archivos mensuales de Fact or Fake.
export function diasConCaso({ calendario, mesesFacts = [] } = {}) {
  const ns = new Set();
  for (const d of calendario?.dias ?? []) if (Number.isInteger(d?.n)) ns.add(d.n);
  for (const m of mesesFacts ?? []) for (const d of m?.dias ?? []) if (Number.isInteger(d?.n)) ns.add(d.n);
  return [...ns].sort((a, b) => a - b);
}

const esV1 = (m) => m !== null && typeof m === 'object' && m.version === 1;
export const mensajeV1 = (mes) =>
  `data/caja/${mes ?? '?'}.json es de la versión 1: ejecuta npm run caja -- --regenerar (solo antes de publicar la caja)`;

// Un día v2 nuevo: una clave y dos sorteos independientes (nunca un código a partir del otro).
function diaNuevo(n, { azar, bytes, relleno }) {
  const clave = generarClave(bytes);
  const bloque4 = ofuscarCodigo(generarCodigo(4, azar), clave, n, relleno);
  const bloque5 = ofuscarCodigo(generarCodigo(5, azar), clave, n, relleno);
  return { n, clave, bloque4, bloque5 };
}

// Pura salvo el azar inyectado. Conserva tal cual los días v2 existentes y añade los que falten.
// Con regenerar (migración única v1 → v2): todos los archivos deben ser v1 y se generan todos los días de nuevo.
export function completarCajas({
  calendario,
  mesesFacts = [],
  mesesCaja = [],
  azar = azarCripto,
  bytes = randomBytes,
  relleno = rellenoCripto,
  regenerar = false,
} = {}) {
  const lanzamiento = calendario?.lanzamiento ?? null;
  const dias = diasConCaso({ calendario, mesesFacts });
  const conCaso = new Set(dias);
  const existentes = new Map();
  const previos = mesesCaja ?? [];
  if (regenerar) {
    if (previos.length === 0) throw new Error('No hay archivos de la versión 1 en data/caja/: no hay nada que regenerar (usa npm run caja).');
    for (const m of previos) {
      if (esV1(m)) continue;
      if (validarCaja(m)) throw new Error('Hay códigos v2: no se regeneran (D-266).');
      throw new Error(`data/caja/${m?.mes ?? '?'}.json no es válido; no se toca nada.`);
    }
  }
  for (const m of regenerar ? [] : previos) {
    if (esV1(m)) throw new Error(mensajeV1(m.mes));
    if (!validarCaja(m)) throw new Error(`data/caja/${m?.mes ?? '?'}.json no es válido; no se toca nada.`);
    for (const d of m.dias) {
      if (mesDeNumero(lanzamiento, d.n) !== m.mes) throw new Error(`data/caja/${m.mes}.json: el día ${d.n} no pertenece a ese mes.`);
      if (existentes.has(d.n)) throw new Error(`El día ${d.n} tiene caja en dos archivos.`);
      if (!conCaso.has(d.n)) throw new Error(`El día ${d.n} tiene caja pero no tiene caso (ni imágenes ni afirmaciones).`);
      existentes.set(d.n, d);
    }
  }
  const porMes = new Map();
  const nuevos = [];
  const regenerados = [];
  for (const n of dias) {
    const mes = mesDeNumero(lanzamiento, n);
    if (mes === null) throw new Error(`No se puede calcular el mes del día ${n}.`);
    let dia = existentes.get(n);
    if (!dia) {
      dia = diaNuevo(n, { azar, bytes, relleno });
      (regenerar ? regenerados : nuevos).push(n);
    }
    if (!porMes.has(mes)) porMes.set(mes, []);
    porMes.get(mes).push(dia);
  }
  const meses = [...porMes.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([mes, lista]) => ({ version: 2, mes, dias: lista }));
  for (const m of meses) {
    if (!validarCaja(m, m.mes)) throw new Error(`El archivo de ${m.mes} resultante no es válido (¿días no consecutivos?); no se escribe nada.`);
  }
  return { meses, nuevos, regenerados };
}

export function escribirCajas(meses, raiz = RAIZ) {
  const dir = path.join(raiz, CAJA_CARPETA);
  fs.mkdirSync(dir, { recursive: true });
  const escritos = [];
  for (const m of meses) {
    if (typeof m?.mes !== 'string' || !MES_PATRON.test(m.mes)) throw new RangeError('Archivo de caja sin un mes válido.');
    const ruta = path.join(dir, `${m.mes}.json`);
    const texto = JSON.stringify(m, null, 2) + '\n';
    if (fs.existsSync(ruta) && fs.readFileSync(ruta, 'utf8') === texto) continue;
    fs.writeFileSync(ruta, texto, 'utf8');
    escritos.push(`${m.mes}.json`);
  }
  return escritos;
}

// Lee data/caja/*.json. Lanza si un archivo no tiene nombre AAAA-MM.json o no es JSON, o si no es ni v2 válido
// ni v1 de ese mes (los v1 se devuelven tal cual: completarCajas decide si se regeneran o es un error).
export function leerCajas(raiz = RAIZ) {
  const dir = path.join(raiz, CAJA_CARPETA);
  if (!fs.existsSync(dir)) return [];
  const nombres = fs.readdirSync(dir).filter((f) => !f.startsWith('.')).sort();
  return nombres.map((nombre) => {
    const m = ARCHIVO_MES_CAJA.exec(nombre);
    if (!m) throw new Error(`data/caja/${nombre}: el nombre debe ser AAAA-MM.json.`);
    let contenido;
    try {
      contenido = JSON.parse(fs.readFileSync(path.join(dir, nombre), 'utf8'));
    } catch {
      throw new Error(`data/caja/${nombre}: no es JSON válido.`);
    }
    if (esV1(contenido) && contenido.mes === m[1]) return contenido;
    if (!validarCaja(contenido, m[1])) throw new Error(`data/caja/${nombre}: no tiene la estructura de la versión 2 o su mes no coincide con el nombre.`);
    return contenido;
  });
}

function leerDatos(raiz) {
  const rutaCal = path.join(raiz, 'data', 'calendario.json');
  const calendario = fs.existsSync(rutaCal) ? JSON.parse(fs.readFileSync(rutaCal, 'utf8')) : { lanzamiento: null, dias: [] };
  const mesesFacts = leerAfirmacionesMensuales(path.join(raiz, 'data', 'facts'))
    .map((a) => a.contenido)
    .filter((c) => c && Array.isArray(c.dias));
  return { calendario, mesesFacts, mesesCaja: leerCajas(raiz) };
}

// Para los importadores: cuántos días con caso no tienen caja (null si no se puede saber). Nunca lanza.
export function diasSinCaja(raiz = RAIZ) {
  try {
    const { calendario, mesesFacts, mesesCaja } = leerDatos(raiz);
    const con = new Set(mesesCaja.filter((m) => !esV1(m)).flatMap((m) => m.dias.map((d) => d.n)));
    return diasConCaso({ calendario, mesesFacts }).filter((n) => !con.has(n)).length;
  } catch {
    return null;
  }
}

export const RECORDATORIO_CAJA = 'Ejecuta npm run caja.';

function rangos(ns) {
  const partes = [];
  for (let i = 0; i < ns.length; i++) {
    let j = i;
    while (j + 1 < ns.length && ns[j + 1] === ns[j] + 1) j++;
    partes.push(i === j ? `${ns[i]}` : `${ns[i]}–${ns[j]}`);
    i = j;
  }
  return partes.join(', ');
}

// CLI. Devuelve {codigo, mensajes}; los mensajes nunca llevan códigos, claves ni bloques.
export function ejecutar(argv = [], { raiz = RAIZ, azar, bytes, relleno } = {}) {
  const simular = argv.includes('--simular');
  const regenerar = argv.includes('--regenerar');
  const desconocidas = argv.filter((a) => a !== '--simular' && a !== '--regenerar');
  if (desconocidas.length > 0) {
    return { codigo: 1, mensajes: [`Opción desconocida: ${desconocidas.join(' ')}. Uso: npm run caja [-- --simular] [-- --regenerar]`] };
  }
  let resultado;
  try {
    const datos = leerDatos(raiz);
    resultado = completarCajas({ ...datos, azar, bytes, relleno, regenerar });
  } catch (e) {
    return { codigo: 1, mensajes: [`ERROR: ${e.message}`] };
  }
  const { meses, nuevos, regenerados } = resultado;
  const total = meses.reduce((s, m) => s + m.dias.length, 0);
  const cambiados = new Set([...nuevos, ...regenerados]);
  const mensajes = [];
  if (regenerar) {
    mensajes.push(`Cajas: regenerados ${regenerados.length} días${regenerados.length ? ` (${rangos(regenerados)})` : ''} en la versión 2.`);
  } else {
    mensajes.push(`Cajas: ${nuevos.length} días nuevos${nuevos.length ? ` (${rangos(nuevos)})` : ''}; ${total - nuevos.length} ya existían.`);
  }
  for (const m of meses) {
    const k = m.dias.filter((d) => cambiados.has(d.n)).length;
    if (k > 0) mensajes.push(`  ${m.mes}: ${k} días ${regenerar ? 'regenerados' : 'añadidos'}.`);
  }
  if (simular) {
    mensajes.push('Simulación: no se ha escrito nada.');
  } else if (cambiados.size > 0) {
    const escritos = escribirCajas(meses, raiz);
    mensajes.push(`Archivos escritos: ${escritos.map((f) => `data/caja/${f}`).join(', ') || 'ninguno'}.`);
    mensajes.push('Después: npm run validar y npm run paginas.');
  }
  return { codigo: 0, mensajes };
}

const esPrincipal = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (esPrincipal) {
  const { codigo, mensajes } = ejecutar(process.argv.slice(2));
  for (const m of mensajes) (codigo === 0 ? console.log : console.error)(m);
  process.exit(codigo);
}
