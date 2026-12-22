// Mensaje interceptado: propuesta de días (spec 17.6.4, paso 1, y 21.2) [D-330, D-414, D-415]. La propuesta nunca publica nada.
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
  ofuscarPistaMensaje,
  desofuscarPistaMensaje,
  pistaCorresponde,
  validarDiaMensajes,
  rutaMensajes,
  rutaFuenteMensaje
} from '../js/mensaje.js';
import { numeroDeReto, lanzamientoDeReto, fechaDelDia, LANZAMIENTOS } from '../js/diario.js';
import { contieneSubcadenaProhibida } from './temas.mjs';
import { FUENTES_NOTO, crearSubconjunto, textoLicenciaNoto } from './mensajes-fuentes-noto.mjs';
import { grupoDe } from './mensajes-banco.mjs';
import { sustituto, usoDe, vetosDe, VENTANA, MENSAJES_HEREDADOS_HASTA } from './mensajes-seleccion.mjs';
import { calcularPista } from './mensajes-pista.mjs';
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

// Lo que hay que saber de los días N..M que se van a rehacer (21.2.3): por mensaje, idioma, grupo, fuente y los ids de las
// frases de Tatoeba de su ficha. Se descifra de los archivos publicados; nada se imprime.
export function leerRetirables(dir, desde, hasta) {
  const salida = [];
  for (let n = desde; n <= hasta; n++) {
    const dia = JSON.parse(fs.readFileSync(path.join(dir, `${n}.json`), 'utf8'));
    if (!validarDiaMensajes(dia, n)) throw new Error(`data/mensajes/${n}.json no es válido: ejecuta npm run validar.`);
    dia.fichas.forEach((fi, i) => {
      const ficha = desofuscarFichaMensaje(fi, dia.clave, n, i);
      const texto = desofuscarTextoMensaje(dia.textos[i], dia.clave, n, i);
      if (ficha === null || texto === null) throw new Error(`data/mensajes/${n}.json: un mensaje no se puede descifrar.`);
      salida.push({ n, i, t: ficha.t, idioma: ficha.i, grupo: ficha.t === 0 ? grupoDe(ficha.i) : null, fuente: texto.fuente, frases: (ficha.s ?? []).map((s) => s[0]) });
    });
  }
  return salida;
}

// Usos con los días N..M marcados como retirados (no cuentan para la ventana, vetan sus fragmentos y frases) [D-414].
export function usosRehacer(usos, retirables, [desde, hasta]) {
  const dentro = (u) => u.n >= desde && u.n <= hasta;
  const marcados = [];
  for (const r of retirables) {
    const previo = usos.find((u) => dentro(u) && u.i === r.i && u.n === r.n && !u.retirado);
    marcados.push(
      previo
        ? { ...previo, retirado: true, ...(r.t === 0 ? { frases: r.frases } : {}) }
        : r.t === 0
          ? { n: r.n, t: 0, i: r.i, idioma: r.idioma, grupo: r.grupo, fuente: r.fuente, retirado: true, frases: r.frases }
          : { n: r.n, t: 1, i: r.i, fuente: r.fuente, retirado: true }
    );
  }
  // Los usos del banco en ese tramo sin archivo (no debería haberlos) también se retiran.
  const sueltos = usos.filter((u) => dentro(u) && !u.retirado && !retirables.some((r) => r.n === u.n && r.i === u.i)).map((u) => ({ ...u, retirado: true }));
  return [...usos.filter((u) => !dentro(u) || u.retirado), ...marcados, ...sueltos];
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

// Propuesta completa: crea las fuentes en `dir`, la pista de cada mensaje (21.3.2) y calcula la huella. `reemplaza` = [N, M]
// si rehace días ya publicados (21.2.3).
export async function construirPropuesta({ dias, semilla, creada, dir, leerNoto, ocupados, reemplaza = null }) {
  for (const dia of dias) {
    for (const m of dia.mensajes) await crearFuente(m, { dir, leerNoto, ocupados });
    dia.mensajes.forEach((m, i) => (m.pista = calcularPista(m.ficha, { semilla, n: dia.n, i })));
  }
  const propuesta = { version: 2, semilla, creada, desde: dias[0].n, hasta: dias[dias.length - 1].n, ...(reemplaza ? { reemplaza } : {}), vetados: [], descartes: 0, dias };
  propuesta.huella = huellaDe(propuesta);
  return propuesta;
}

// ---------- Descartar ----------

export const CAMBIADA = 'La propuesta ha cambiado desde la página de revisión: vuelve a generarla.';

export function comprobarPropuesta(propuesta, dir) {
  if (propuesta?.version !== 2 || !Array.isArray(propuesta.dias) || propuesta.dias.length === 0 || huellaDe(propuesta) !== propuesta.huella) {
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
export async function descartar({ propuesta, pedidos, banco, usos, dir, leerNoto, ocupados }) {
  comprobarPropuesta(propuesta, dir);
  const nueva = JSON.parse(JSON.stringify(propuesta));
  for (const d of nueva.dias) for (const m of d.mensajes) ocupados.add(m.fuente.id);
  for (const { n, posicion } of pedidos) {
    const dia = nueva.dias.find((d) => d.n === n);
    if (!dia || !Number.isInteger(posicion) || posicion < 1 || posicion > 5) throw new Error(`La propuesta no tiene el mensaje ${n}.${posicion}.`);
  }
  const viejas = [];
  for (const { n, posicion } of pedidos) {
    const dia = nueva.dias.find((d) => d.n === n);
    const anterior = dia.mensajes[posicion - 1];
    if (anterior.grupo) nueva.vetados.push(anterior.grupo);
    nueva.descartes++;
    const mensaje = sustituto({ banco, dias: nueva.dias, n, posicion, semilla: nueva.semilla, usos, vetados: nueva.vetados, vez: nueva.descartes });
    await crearFuente(mensaje, { dir, leerNoto, ocupados });
    mensaje.pista = calcularPista(mensaje.ficha, { semilla: nueva.semilla, n, i: posicion - 1 });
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
  for (const u of usos.filter((x) => x.t === 0 && !x.retirado).sort((a, b) => a.n - b.n)) {
    if (ultimo.has(u.grupo) && u.n - ultimo.get(u.grupo) < VENTANA) return true;
    ultimo.set(u.grupo, u.n);
  }
  return false;
}

// Los archivos de cada día (versión 3: 5 reales y pistas), comprobados (ida y vuelta) antes de escribir nada.
export function diasOfuscados(propuesta, { bytes = randomBytes, relleno = rellenoCripto } = {}) {
  return propuesta.dias.map(({ n, mensajes }) => {
    const clave = bytes(6).toString('base64');
    const dia = {
      version: 3,
      n,
      clave,
      textos: mensajes.map((m, i) => ofuscarTextoMensaje({ fuente: m.fuente.id, texto: m.texto }, clave, n, i, relleno)),
      fichas: mensajes.map((m, i) => ofuscarFichaMensaje(m.ficha, clave, n, i, relleno)),
      // Las 5 posiciones llevan siempre su bloque: los reales sin traducción, {"v":1,"en":null,"es":null} (18d.4).
      traducciones: mensajes.map((m, i) => ofuscarTraduccionMensaje(m.traduccion ?? { v: 1, en: null, es: null }, clave, n, i, relleno)),
      pistas: mensajes.map((m, i) => ofuscarPistaMensaje(m.pista, clave, n, i, relleno))
    };
    const vacia = { v: 1, en: null, es: null };
    const bien =
      mensajes.length === 5 &&
      mensajes.every((m) => m.t === 0) &&
      validarDiaMensajes(dia, n) &&
      mensajes.every(
        (m, i) =>
          desofuscarTextoMensaje(dia.textos[i], clave, n, i)?.texto === m.texto &&
          canonico(desofuscarFichaMensaje(dia.fichas[i], clave, n, i)) === canonico(m.ficha) &&
          canonico(desofuscarTraduccionMensaje(dia.traducciones[i], clave, n, i)) === canonico(m.traduccion ?? vacia) &&
          pistaCorresponde(desofuscarPistaMensaje(dia.pistas[i], clave, n, i), m.ficha)
      );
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

// Ningún fragmento ni frase de un día retirado vuelve a salir (21.2.3).
function comprobarVetos(nuevos, propuesta, usos) {
  const vetos = vetosDe(usos);
  if (vetos.fragmentos.size === 0 && vetos.frases.size === 0) return;
  const frasesDe = propuesta.dias.flatMap((d) => d.mensajes.map((m) => m.ficha.s?.map((s) => s[0]) ?? []));
  const toca = nuevos.some((u) => vetos.fragmentos.has(u.fragmento)) || frasesDe.some((ids) => ids.some((id) => vetos.frases.has(id)));
  if (toca) throw new Error('La propuesta usa un fragmento o una frase de un día retirado (vetados para siempre): usa --nueva.');
}

// Publica exactamente la propuesta revisada. No regenera nada: si algo no cuadra, no escribe.
export function publicar({ raiz, propuesta, dir, banco, licencia }) {
  comprobarPropuesta(propuesta, dir);
  if (propuesta.reemplaza) throw new Error('La propuesta rehace días ya publicados: se publica con publicarRehecho.');
  const publicados = leerPublicados(path.join(raiz, 'data', 'mensajes'));
  const ultimo = publicados.numeros.at(-1) ?? 0;
  if (propuesta.desde !== ultimo + 1 || propuesta.dias.some((d, k) => d.n !== propuesta.desde + k)) {
    throw new Error(`La propuesta empieza en el n.º ${propuesta.desde} y el siguiente sin publicar es el ${ultimo + 1}: usa --nueva.`);
  }
  if (!fs.existsSync(path.join(raiz, 'data', 'mapa.json'))) throw new Error('Falta data/mapa.json: ejecuta npm run mensajes -- --banco.');
  const nuevos = propuesta.dias.flatMap((d) => d.mensajes.map((m, i) => ({ ...usoDe(d.n, m), i, fuente: m.fuente.id })));
  if (ventanaRota([...historial(banco, publicados), ...nuevos])) throw new Error(`La propuesta repite un idioma en menos de ${VENTANA} números: usa --nueva.`);
  comprobarVetos(nuevos, propuesta, historial(banco, publicados));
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

// ---------- Rehacer días ya publicados [21.2.3, D-414] ----------

const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;

// Carpeta nueva privado/mensajes/retirados/{AAAA-MM-DD}[-k]: nunca se mezclan dos retiradas.
function carpetaRetirados(base, hoy) {
  let dir = path.join(base, hoy);
  for (let k = 2; fs.existsSync(dir); k++) dir = path.join(base, `${hoy}-${k}`);
  return dir;
}

// Condiciones de --rehacer-desde (también en --revisado): sin tocar nada.
export function comprobarRehacer({ desde, hoy, hastaPublicado }) {
  const nHoy = numeroDeReto('mensaje', hoy);
  if (nHoy === null || !Number.isInteger(desde) || desde <= nHoy) throw new Error(`--rehacer-desde exige un n.º posterior al de hoy (n.º ${nHoy ?? 0}): el de hoy ya es jugable. El de mañana (n.º ${(nHoy ?? 0) + 1}) solo se rehace si el merge llega a main antes de la medianoche de Madrid (decisión del usuario, 2026-12-23).`);
  if (desde <= MENSAJES_HEREDADOS_HASTA) throw new Error(`Los n.º 1 a ${MENSAJES_HEREDADOS_HASTA} (heredados) no se rehacen.`);
  if (hastaPublicado === null || desde > hastaPublicado) throw new Error(`No hay nada publicado desde el n.º ${desde}: no hay nada que rehacer.`);
}

// Retira N..M (copia en privado/mensajes/retirados/, los quita de data/ y fonts/, marca sus usos) y escribe los días nuevos,
// de forma atómica: si algo falla, data/, fonts/ y el banco quedan como estaban. `escribirBanco` guarda el banco ya cambiado.
export function publicarRehecho({ raiz, propuesta, dir, banco, licencia, hoy, escribirBanco = () => {}, simularFallo = null }) {
  if (!FECHA_ISO.test(hoy)) throw new Error('Fecha de hoy no válida.');
  comprobarPropuesta(propuesta, dir);
  const [N, M] = Array.isArray(propuesta.reemplaza) ? propuesta.reemplaza : [];
  const dirDatos = path.join(raiz, 'data', 'mensajes');
  const publicados = leerPublicados(dirDatos);
  comprobarRehacer({ desde: N, hoy, hastaPublicado: publicados.numeros.at(-1) ?? null });
  const esperado = Array.from({ length: M - N + 1 }, (_, k) => N + k);
  const hastaNuevo = propuesta.hasta;
  if (M !== publicados.numeros.at(-1) || !esperado.every((n) => publicados.numeros.includes(n))) throw new Error(`Los días publicados ya no son los de la propuesta (n.º ${N}–${M}): usa --nueva.`);
  if (propuesta.desde !== N || hastaNuevo < M || propuesta.dias.some((d, k) => d.n !== N + k)) throw new Error(`La propuesta no cubre los n.º ${N}–${M} seguidos: usa --nueva.`);
  if (!fs.existsSync(path.join(raiz, 'data', 'mapa.json'))) throw new Error('Falta data/mapa.json: ejecuta npm run mensajes -- --banco.');

  const retirables = leerRetirables(dirDatos, N, M);
  const antes = usosRehacer(historial(banco, publicados), retirables, [N, M]);
  const nuevos = propuesta.dias.flatMap((d) => d.mensajes.map((m, i) => ({ ...usoDe(d.n, m), i, fuente: m.fuente.id })));
  if (ventanaRota([...antes, ...nuevos])) throw new Error(`La propuesta repite un idioma en menos de ${VENTANA} números: usa --nueva.`);
  comprobarVetos(nuevos, propuesta, antes);
  const ids = nuevos.map((u) => u.fuente);
  const viejos = new Set(antes.map((u) => u.fuente).filter(Boolean));
  if (new Set(ids).size !== ids.length || ids.some((id) => viejos.has(id) || fs.existsSync(path.join(raiz, rutaFuenteMensaje(id))))) throw new Error('Hay una fuente que ya existe: usa --nueva.');
  const dias = diasOfuscados(propuesta);
  const fuentesViejas = retirables.map((r) => r.fuente);
  for (const id of fuentesViejas) if (!fs.existsSync(path.join(raiz, rutaFuenteMensaje(id)))) throw new Error('Falta la fuente de un día que se va a retirar: ejecuta npm run validar.');

  // 1. Copia (solo añade). 2. Borra. 3. Escribe. Cualquier fallo deshace 2 y 3 desde la copia.
  const destinoRetirados = carpetaRetirados(path.join(raiz, 'privado', 'mensajes', 'retirados'), hoy);
  fs.mkdirSync(destinoRetirados, { recursive: true });
  for (const n of esperado) fs.copyFileSync(path.join(dirDatos, `${n}.json`), path.join(destinoRetirados, `${n}.json`), fs.constants.COPYFILE_EXCL);
  for (const id of fuentesViejas) fs.copyFileSync(path.join(raiz, rutaFuenteMensaje(id)), path.join(destinoRetirados, `${id}.woff2`), fs.constants.COPYFILE_EXCL);
  const bancoAntes = JSON.stringify(banco);
  const escritos = [];
  try {
    for (const n of esperado) fs.rmSync(path.join(dirDatos, `${n}.json`));
    for (const id of fuentesViejas) fs.rmSync(path.join(raiz, rutaFuenteMensaje(id)));
    simularFallo?.();
    escribirLote({ destino: raiz, dias, ids, dir });
    escritos.push(...dias.map((d) => path.join(raiz, rutaMensajes(d.n))), ...ids.map((id) => path.join(raiz, rutaFuenteMensaje(id))));
    const rutaLicencia = path.join(raiz, 'fonts', 'OFL-noto.txt');
    if (!fs.existsSync(rutaLicencia)) fs.writeFileSync(rutaLicencia, textoLicenciaNoto(licencia()));
    banco.usos = [...antes, ...nuevos];
    escribirBanco();
  } catch (e) {
    for (const d of dias) fs.rmSync(path.join(raiz, rutaMensajes(d.n)), { force: true });
    for (const id of ids) fs.rmSync(path.join(raiz, rutaFuenteMensaje(id)), { force: true });
    for (const n of esperado) fs.copyFileSync(path.join(destinoRetirados, `${n}.json`), path.join(dirDatos, `${n}.json`));
    for (const id of fuentesViejas) fs.copyFileSync(path.join(destinoRetirados, `${id}.woff2`), path.join(raiz, rutaFuenteMensaje(id)));
    banco.usos = JSON.parse(bancoAntes).usos;
    try {
      escribirBanco();
    } catch {
      // El banco no llegó a cambiar en disco si la escritura es lo que falló.
    }
    throw e;
  }
  return { dias: dias.length, desde: N, hasta: hastaNuevo, retirados: path.relative(raiz, destinoRetirados).split(path.sep).join('/') };
}
