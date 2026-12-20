// Mensaje interceptado: propuesta de días (spec 17.6.4, paso 1) [D-330]. La propuesta nunca publica nada.
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import {
  desofuscarFichaMensaje,
  desofuscarTextoMensaje,
  desofuscarTraduccionMensaje,
  ofuscarFichaMensaje,
  ofuscarTraduccionMensaje,
  ofuscarTextoMensaje,
  validarDiaMensajes,
  rutaMensajes,
  rutaFuenteMensaje
} from '../js/mensaje.js';
import { numeroDeReto, lanzamientoDeReto, fechaDelDia, LANZAMIENTOS } from '../js/diario.js';
import { contieneSubcadenaProhibida } from './temas.mjs';
import { FUENTES_NOTO, crearSubconjunto, textoLicenciaNoto } from './mensajes-fuentes-noto.mjs';
import { grupoDe } from './mensajes-banco.mjs';
import { sustituto, usoDe, VENTANA } from './mensajes-seleccion.mjs';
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

// ---------- Descartar ----------

export const CAMBIADA = 'La propuesta ha cambiado desde la página de revisión: vuelve a generarla.';

export function comprobarPropuesta(propuesta, dir) {
  if (propuesta?.version !== 1 || !Array.isArray(propuesta.dias) || propuesta.dias.length === 0 || huellaDe(propuesta) !== propuesta.huella) {
    throw new Error(CAMBIADA);
  }
  for (const d of propuesta.dias) {
    for (const m of d.mensajes) {
      const ruta = path.join(dir, `${m.fuente?.id}.woff2`);
      if (rutaFuenteMensaje(m.fuente?.id) === null || !fs.existsSync(ruta) || sha256(fs.readFileSync(ruta)) !== m.fuente.sha256) throw new Error(CAMBIADA);
    }
  }
}

// `pedidos` = [{n, posicion}]. Devuelve la propuesta nueva; solo cambian esas posiciones.
export async function descartar({ propuesta, pedidos, banco, generador, usos, dir, leerNoto, ocupados }) {
  comprobarPropuesta(propuesta, dir);
  const nueva = JSON.parse(JSON.stringify(propuesta));
  for (const d of nueva.dias) for (const m of d.mensajes) ocupados.add(m.fuente.id);
  for (const { n, posicion } of pedidos) {
    const dia = nueva.dias.find((d) => d.n === n);
    if (!dia || !Number.isInteger(posicion) || posicion < 1 || posicion > 5) throw new Error(`La propuesta no tiene el mensaje ${n}.${posicion}.`);
  }
  const viejas = [];
  for (const { n, posicion, inventar = false } of pedidos) {
    const dia = nueva.dias.find((d) => d.n === n);
    const anterior = dia.mensajes[posicion - 1];
    if (anterior.grupo) nueva.vetados.push(anterior.grupo);
    if (inventar && (anterior.t === 1 || dia.mensajes.filter((m) => m.t === 1).length >= 2)) throw new Error(`El n.º ${n}.${posicion} ya es inventado o el día ya tiene 2 inventados.`);
    nueva.descartes++;
    const mensaje = sustituto({ banco, generador, dias: nueva.dias, n, posicion, semilla: nueva.semilla, usos, vetados: nueva.vetados, vez: nueva.descartes, inventar });
    await crearFuente(mensaje, { dir, leerNoto, ocupados });
    dia.mensajes[posicion - 1] = mensaje;
    viejas.push(anterior.fuente.id);
  }
  nueva.huella = huellaDe(nueva);
  return { propuesta: nueva, viejas };
}

// ---------- Publicar [17.6.4, paso 4] ----------

const rellenoCripto = () => randomInt(2 ** 32) / 2 ** 32;

function ventanaRota(usos) {
  const ultimo = new Map();
  for (const u of usos.filter((x) => x.t === 0).sort((a, b) => a.n - b.n)) {
    if (ultimo.has(u.grupo) && u.n - ultimo.get(u.grupo) < VENTANA) return true;
    ultimo.set(u.grupo, u.n);
  }
  return false;
}

// Los archivos de cada día, comprobados (ida y vuelta) antes de escribir nada.
export function diasOfuscados(propuesta, { bytes = randomBytes, relleno = rellenoCripto } = {}) {
  return propuesta.dias.map(({ n, mensajes }) => {
    const clave = bytes(6).toString('base64');
    const dia = {
      version: 2,
      n,
      clave,
      textos: mensajes.map((m, i) => ofuscarTextoMensaje({ fuente: m.fuente.id, texto: m.texto }, clave, n, i, relleno)),
      fichas: mensajes.map((m, i) => ofuscarFichaMensaje(m.ficha, clave, n, i, relleno)),
      // Las 5 posiciones llevan siempre su bloque: inventados y reales sin traducción, {"v":1,"en":null,"es":null} (18d.4).
      traducciones: mensajes.map((m, i) => ofuscarTraduccionMensaje(m.traduccion ?? { v: 1, en: null, es: null }, clave, n, i, relleno))
    };
    const bien =
      mensajes.length === 5 &&
      mensajes.filter((m) => m.t === 1).length <= 2 &&
      validarDiaMensajes(dia, n) &&
      mensajes.every((m, i) => desofuscarTextoMensaje(dia.textos[i], clave, n, i)?.texto === m.texto && canonico(desofuscarFichaMensaje(dia.fichas[i], clave, n, i)) === canonico(m.ficha) && canonico(desofuscarTraduccionMensaje(dia.traducciones[i], clave, n, i)) === canonico(m.traduccion ?? { v: 1, en: null, es: null }));
    if (!bien) throw new Error(`El n.º ${n} de la propuesta no es publicable.`);
    return dia;
  });
}

// Escritura común del lote real y del de prueba (18.11.1): días ofuscados y fuentes bajo `destino`.
// Nunca sobrescribe: si algo ya existe, falla.
export function escribirLote({ destino, dias, ids, dir }) {
  fs.mkdirSync(path.join(destino, 'fonts', 'mensajes'), { recursive: true });
  fs.mkdirSync(path.join(destino, 'data', 'mensajes'), { recursive: true });
  for (const id of ids) fs.copyFileSync(path.join(dir, `${id}.woff2`), path.join(destino, rutaFuenteMensaje(id)), fs.constants.COPYFILE_EXCL);
  for (const dia of dias) fs.writeFileSync(path.join(destino, rutaMensajes(dia.n)), `${JSON.stringify(dia, null, 1)}\n`, { flag: 'wx' });
}

// Publica exactamente la propuesta revisada. No regenera nada: si algo no cuadra, no escribe.
export function publicar({ raiz, propuesta, dir, banco, licencia }) {
  comprobarPropuesta(propuesta, dir);
  const publicados = leerPublicados(path.join(raiz, 'data', 'mensajes'));
  const ultimo = publicados.numeros.at(-1) ?? 0;
  if (propuesta.desde !== ultimo + 1 || propuesta.dias.some((d, k) => d.n !== propuesta.desde + k)) {
    throw new Error(`La propuesta empieza en el n.º ${propuesta.desde} y el siguiente sin publicar es el ${ultimo + 1}: usa --nueva.`);
  }
  if (!fs.existsSync(path.join(raiz, 'data', 'mapa.json'))) throw new Error('Falta data/mapa.json: ejecuta npm run mensajes -- --banco.');
  const nuevos = propuesta.dias.flatMap((d) => d.mensajes.map((m, i) => ({ ...usoDe(d.n, m), i, fuente: m.fuente.id })));
  if (ventanaRota([...historial(banco, publicados), ...nuevos])) throw new Error(`La propuesta repite un idioma en menos de ${VENTANA} números: usa --nueva.`);
  const ids = nuevos.map((u) => u.fuente);
  const usados = new Set((banco.usos ?? []).map((u) => u.fuente));
  if (new Set(ids).size !== ids.length || ids.some((id) => usados.has(id) || fs.existsSync(path.join(raiz, rutaFuenteMensaje(id))))) {
    throw new Error('Hay una fuente que ya existe: usa --nueva.');
  }
  if (propuesta.dias.some((d) => fs.existsSync(path.join(raiz, rutaMensajes(d.n))))) throw new Error('Hay un número ya publicado: usa --nueva.');
  const dias = diasOfuscados(propuesta);

  escribirLote({ destino: raiz, dias, ids, dir });
  const rutaLicencia = path.join(raiz, 'fonts', 'OFL-noto.txt');
  if (!fs.existsSync(rutaLicencia)) fs.writeFileSync(rutaLicencia, textoLicenciaNoto(licencia()));
  banco.usos = [...(banco.usos ?? []), ...nuevos];
  return dias.length;
}
