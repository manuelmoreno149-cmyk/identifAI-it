// La caja fuerte: generación de los códigos diarios (spec 15.2.4) [D-265, D-266, D-267; 3.4b, D-292, D-293].
// npm run caja [-- --simular] [-- --regenerar]
// Cada día con caso (calendario ∪ facts) recibe dos códigos con todas las cifras distintas, sorteados por separado
// solo con crypto (nunca de la fecha, del número ni del tema): uno de 4 cifras (Fácil y Normal) y otro de 5 (Extremo),
// ofuscados con js/caja.js en data/caja/AAAA-MM.json (versión 3, numeración propia de la caja desde 2026-12-12, spec 16.2). Nunca regenera un código v3.
// --regenerar es la migración única a v3, solo antes de publicar la caja y sin ningún archivo v3.
// Nunca imprime códigos, claves ni bloques: la consola de la Action es pública.

import fs from 'node:fs';
import path from 'node:path';
import { randomInt, randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { MES_PATRON, LANZAMIENTOS, fechaDelDia, numeroDeReto, mesDeReto } from '../js/diario.js';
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

// Números de caja ordenados: uno por cada fecha de un día de calendario ∪ facts con fecha ≥ LANZAMIENTOS.caja [16.2.1].
export function cajasConDia({ calendario, mesesFacts = [] } = {}) {
  const lanz = calendario?.lanzamiento ?? LANZAMIENTOS.imagenes;
  const ns = new Set();
  const anadir = (d) => {
    if (!Number.isInteger(d?.n)) return;
    const fecha = fechaDelDia(lanz, d.n);
    if (fecha === null || fecha < LANZAMIENTOS.caja) return;
    const c = numeroDeReto('caja', fecha);
    if (c !== null) ns.add(c);
  };
  for (const d of calendario?.dias ?? []) anadir(d);
  for (const m of mesesFacts ?? []) for (const d of m?.dias ?? []) anadir(d);
  return [...ns].sort((a, b) => a - b);
}

const esAntigua = (m) => m !== null && typeof m === 'object' && (m.version === 1 || m.version === 2);
const esV3 = (m) => m !== null && typeof m === 'object' && m.version === 3;
export const mensajeAntigua = (mes, version) =>
  `data/caja/${mes ?? '?'}.json es de la versión ${version} (numeración común): ejecuta npm run caja -- --regenerar (solo antes de publicar la caja)`;

// Una caja v3 nueva: una clave y dos sorteos independientes (nunca un código a partir del otro).
function diaNuevo(n, { azar, bytes, relleno }) {
  const clave = generarClave(bytes);
  const bloque4 = ofuscarCodigo(generarCodigo(4, azar), clave, n, relleno);
  const bloque5 = ofuscarCodigo(generarCodigo(5, azar), clave, n, relleno);
  return { n, clave, bloque4, bloque5 };
}

// Pura salvo el azar inyectado. Conserva tal cual las cajas v3 existentes y añade las que falten.
// Con regenerar (migración única, solo sin ningún v3): se generan todas de nuevo y los archivos antiguos son obsoletos.
export function completarCajas({
  calendario,
  mesesFacts = [],
  mesesCaja = [],
  azar = azarCripto,
  bytes = randomBytes,
  relleno = rellenoCripto,
  regenerar = false,
} = {}) {
  const ns = cajasConDia({ calendario, mesesFacts });
  const conCaja = new Set(ns);
  const existentes = new Map();
  const previos = mesesCaja ?? [];
  const obsoletos = [];
  if (regenerar) {
    if (previos.some(esV3)) throw new Error('Hay códigos v3: no se regeneran (D-266).');
    for (const m of previos) {
      if (!esAntigua(m)) throw new Error(`data/caja/${m?.mes ?? '?'}.json no es válido; no se toca nada.`);
      obsoletos.push(m.mes);
    }
  } else {
    for (const m of previos) {
      if (esAntigua(m)) throw new Error(mensajeAntigua(m.mes, m.version));
      if (!validarCaja(m)) throw new Error(`data/caja/${m?.mes ?? '?'}.json no es válido; no se toca nada.`);
      for (const d of m.dias) {
        if (mesDeReto('caja', d.n) !== m.mes) throw new Error(`data/caja/${m.mes}.json: la caja ${d.n} no pertenece a ese mes.`);
        if (existentes.has(d.n)) throw new Error(`La caja ${d.n} existe en dos archivos.`);
        if (!conCaja.has(d.n)) throw new Error(`La caja ${d.n} existe pero no corresponde a ningún día con caso.`);
        existentes.set(d.n, d);
      }
    }
  }
  const porMes = new Map();
  const nuevos = [];
  const regenerados = [];
  for (const n of ns) {
    const mes = mesDeReto('caja', n);
    if (mes === null) throw new Error(`No se puede calcular el mes de la caja ${n}.`);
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
    .map(([mes, lista]) => ({ version: 3, mes, dias: lista }));
  for (const m of meses) {
    if (!validarCaja(m, m.mes)) throw new Error(`El archivo de ${m.mes} resultante no es válido (¿cajas no consecutivas?); no se escribe nada.`);
  }
  return { meses, nuevos, regenerados, obsoletos: obsoletos.filter((mes) => !meses.some((m) => m.mes === mes)) };
}

export function escribirCajas(meses, raiz = RAIZ, obsoletos = []) {
  const dir = path.join(raiz, CAJA_CARPETA);
  fs.mkdirSync(dir, { recursive: true });
  const escritos = [];
  for (const mes of obsoletos) {
    if (!MES_PATRON.test(mes)) continue;
    fs.rmSync(path.join(dir, `${mes}.json`), { force: true });
  }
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
    if (esAntigua(contenido) && contenido.mes === m[1]) return contenido;
    if (!validarCaja(contenido, m[1])) throw new Error(`data/caja/${nombre}: no tiene la estructura de la versión 3 o su mes no coincide con el nombre.`);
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

// Para los importadores: cuántas cajas de cajasConDia no existen (null si no se puede saber). Nunca lanza.
export function cajasQueFaltan(raiz = RAIZ) {
  try {
    const { calendario, mesesFacts, mesesCaja } = leerDatos(raiz);
    const con = new Set(mesesCaja.filter((m) => esV3(m)).flatMap((m) => m.dias.map((d) => d.n)));
    return cajasConDia({ calendario, mesesFacts }).filter((n) => !con.has(n));
  } catch {
    return null;
  }
}
export const diasSinCaja = (raiz = RAIZ) => {
  const f = cajasQueFaltan(raiz);
  return f === null ? null : f.length;
};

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
  const { meses, nuevos, regenerados, obsoletos } = resultado;
  const total = meses.reduce((s, m) => s + m.dias.length, 0);
  const cambiados = new Set([...nuevos, ...regenerados]);
  const mensajes = [];
  if (regenerar) {
    mensajes.push(`Cajas: regeneradas ${regenerados.length} cajas${regenerados.length ? ` (n.º ${rangos(regenerados)})` : ''} en la versión 3${obsoletos.length ? `; borrados: ${obsoletos.map((o) => `data/caja/${o}.json`).join(', ')}` : ''}.`);
  } else {
    mensajes.push(`Cajas: ${nuevos.length} cajas nuevas${nuevos.length ? ` (n.º ${rangos(nuevos)})` : ''}; ${total - nuevos.length} ya existían.`);
  }
  for (const m of meses) {
    const k = m.dias.filter((d) => cambiados.has(d.n)).length;
    if (k > 0) mensajes.push(`  ${m.mes}: ${k} cajas ${regenerar ? 'regeneradas' : 'añadidas'}.`);
  }
  if (simular) {
    mensajes.push('Simulación: no se ha escrito nada.');
  } else if (cambiados.size > 0 || obsoletos.length > 0) {
    const escritos = escribirCajas(meses, raiz, obsoletos);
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
