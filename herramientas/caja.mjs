// La caja fuerte: generación de los códigos diarios (spec 15.2.4) [D-265, D-266, D-267].
// npm run caja [-- --simular]
// Cada día con caso (calendario ∪ facts) recibe un código de 5 cifras tomado solo de crypto (nunca de la fecha,
// del número ni del tema), ofuscado con js/caja.js en data/caja/AAAA-MM.json. Nunca regenera un código existente.
// Nunca imprime códigos, claves ni bloques: la consola de la Action es pública.

import fs from 'node:fs';
import path from 'node:path';
import { randomInt, randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { MES_PATRON, mesDeNumero } from '../js/diario.js';
import { ofuscarCodigo, validarCaja, CAJA_CARPETA } from '../js/caja.js';

// Provisional hasta la tarea 180 (3.4b): js/caja.js ya no exporta CODIGO_LARGO.
const CODIGO_LARGO = 5;
import { leerAfirmacionesMensuales } from './afirmaciones.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ARCHIVO_MES_CAJA = /^(\d{4}-(?:0[1-9]|1[0-2]))\.json$/;

const azarCripto = (max) => randomInt(0, max);
const rellenoCripto = () => randomInt(2 ** 32) / 2 ** 32;

export function generarCodigo(azar = azarCripto) {
  let codigo = '';
  for (let i = 0; i < CODIGO_LARGO; i++) {
    const cifra = azar(10);
    if (!Number.isInteger(cifra) || cifra < 0 || cifra > 9) throw new RangeError('El azar debe dar un entero de 0 a 9.');
    codigo += String(cifra);
  }
  return codigo;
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

// Pura salvo el azar inyectado. Conserva tal cual los días existentes y añade los que falten.
export function completarCajas({ calendario, mesesFacts = [], mesesCaja = [], azar = azarCripto, bytes = randomBytes, relleno = rellenoCripto } = {}) {
  const lanzamiento = calendario?.lanzamiento ?? null;
  const dias = diasConCaso({ calendario, mesesFacts });
  const conCaso = new Set(dias);
  const existentes = new Map();
  for (const m of mesesCaja ?? []) {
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
  for (const n of dias) {
    const mes = mesDeNumero(lanzamiento, n);
    if (mes === null) throw new Error(`No se puede calcular el mes del día ${n}.`);
    let dia = existentes.get(n);
    if (!dia) {
      const clave = generarClave(bytes);
      dia = { n, clave, bloque: ofuscarCodigo(generarCodigo(azar), clave, n, relleno) };
      nuevos.push(n);
    }
    if (!porMes.has(mes)) porMes.set(mes, []);
    porMes.get(mes).push(dia);
  }
  const meses = [...porMes.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([mes, lista]) => ({ version: 1, mes, dias: lista }));
  for (const m of meses) {
    if (!validarCaja(m, m.mes)) throw new Error(`El archivo de ${m.mes} resultante no es válido (¿días no consecutivos?); no se escribe nada.`);
  }
  return { meses, nuevos };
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

// Lee data/caja/*.json. Lanza si un archivo no tiene nombre AAAA-MM.json o no es JSON.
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
    if (!validarCaja(contenido, m[1])) throw new Error(`data/caja/${nombre}: no tiene la estructura de la versión 1 o su mes no coincide con el nombre.`);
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
    const con = new Set(mesesCaja.flatMap((m) => m.dias.map((d) => d.n)));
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
  const desconocidas = argv.filter((a) => a !== '--simular');
  if (desconocidas.length > 0) return { codigo: 1, mensajes: [`Opción desconocida: ${desconocidas.join(' ')}. Uso: npm run caja [-- --simular]`] };
  let datos;
  let resultado;
  try {
    datos = leerDatos(raiz);
    resultado = completarCajas({ ...datos, azar, bytes, relleno });
  } catch (e) {
    return { codigo: 1, mensajes: [`ERROR: ${e.message}`] };
  }
  const { meses, nuevos } = resultado;
  const total = meses.reduce((s, m) => s + m.dias.length, 0);
  const mensajes = [];
  mensajes.push(
    `Cajas: ${nuevos.length} códigos nuevos${nuevos.length ? ` (días ${rangos(nuevos)})` : ''}; ${total - nuevos.length} ya existían.`
  );
  const nuevosSet = new Set(nuevos);
  for (const m of meses) {
    const anadidos = m.dias.filter((d) => nuevosSet.has(d.n)).length;
    if (anadidos > 0) mensajes.push(`  ${m.mes}: ${anadidos} días añadidos.`);
  }
  if (simular) {
    mensajes.push('Simulación: no se ha escrito nada.');
  } else if (nuevos.length > 0) {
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
