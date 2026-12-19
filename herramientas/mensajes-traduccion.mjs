// Mensaje interceptado: traducciones de Tatoeba (spec 18c.1.3 a 18c.1.6 y 18c.2.1). Puro: las fuentes (frases de destino,
// enlaces) las da quien llama, así los tests no necesitan archivos ni red.
//
// Fuente (`fuente`):
//   destino(T)            -> Map id -> frase de destino válida {id, texto, autor, cc0, nativo, base} (ya filtrada)
//   enlaces(L, X, ids)    -> Map origen -> [destinos], del archivo L-X, solo con origen en `ids`
//   intermedia(X, id)     -> true si `id` es una frase intermedia válida de la lengua X
//   saltos(X, T, id)      -> [ids de T] enlazados desde la frase `id` de X (archivo X-T)
import { contarGrafemas } from '../js/mensaje.js';
import { AUTOR_VALIDO, RARO, limpiarFrase, noEsProsa } from './mensajes-tatoeba.mjs';
import { FIN_COMPLETO, INICIO_MALO, minusculaInicial } from './mensajes-texto.mjs';
import { PIVOTES } from './mensajes-tatoeba-descargas.mjs';

export { PIVOTES };
export const MAX_SALTOS = 2;
export const TRADUCCION_MAX_GRAFEMAS = 400;
export const TRADUCCION_FRASE_MAX_GRAFEMAS = 300;
export const TRADUCCION_MAX_BYTES = 1534;
// Idioma de la interfaz -> lengua de destino de Tatoeba.
export const DESTINOS = Object.freeze({ en: 'eng', es: 'spa' });
// Candidatas que se guardan por frase y lengua (la primera es la elegida; el resto, por si otra frase del fragmento la usa).
export const CANDIDATAS = 4;

// Frase de destino válida (18c.1.3): `f` sale de leerFrases (sin dudosas ni etiquetas). Devuelve la frase limpia o null.
export function destinoValido(f) {
  if (f.autor === null || !AUTOR_VALIDO.test(f.autor)) return null;
  const texto = limpiarFrase(f.texto);
  if (texto === '' || RARO.test(texto) || noEsProsa(texto) || !FIN_COMPLETO.test(texto) || INICIO_MALO.test(texto) || minusculaInicial(texto)) return null;
  if (texto.length > 4 * TRADUCCION_FRASE_MAX_GRAFEMAS || contarGrafemas(texto) > TRADUCCION_FRASE_MAX_GRAFEMAS) return null;
  return { id: f.id, texto, autor: f.autor, cc0: f.cc0, nativo: f.nativo, base: f.base ?? null };
}

// Map id -> frase de destino válida.
export function mapaDestino(frases) {
  const mapa = new Map();
  for (const f of frases) {
    const v = destinoValido(f);
    if (v) mapa.set(v.id, v);
  }
  return mapa;
}

// Orden de elección (18c.1.4): gana la menor tupla.
const claveDe = (c) => [c.saltos, c.t.nativo ? 0 : 1, c.saltos === 1 && c.relacion ? 0 : 1, c.t.base === 0 ? 0 : 1, c.saltos === 2 ? c.pivote : 0, c.t.id, c.x ?? 0];
function comparar(a, b) {
  const ka = claveDe(a);
  const kb = claveDe(b);
  for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
  return 0;
}

// Candidatas de la frase `s` (de la lengua L) hacia la lengua T, mejores primero. Las cadenas solo se buscan si no hay
// ninguna directa. `enlaces[X]` = Map origen -> [ids de X] (archivo L-X).
export function candidatasDe(s, L, T, fuente, enlaces) {
  const destinos = fuente.destino(T);
  const directas = [];
  for (const y of enlaces[T]?.get(s.id) ?? []) {
    const t = destinos.get(y);
    if (t) directas.push({ saltos: 1, t, x: null, pivote: -1, relacion: t.base === s.id || s.base === t.id, via: null });
  }
  if (directas.length > 0) return directas.sort(comparar).slice(0, CANDIDATAS);
  const cadenas = [];
  PIVOTES.forEach((X, pivote) => {
    if (X === L || X === T) return;
    for (const x of enlaces[X]?.get(s.id) ?? []) {
      if (!fuente.intermedia(X, x)) continue;
      for (const y of fuente.saltos(X, T, x)) {
        const t = destinos.get(y);
        if (t) cadenas.push({ saltos: 2, t, x, pivote, relacion: false, via: [X, x] });
      }
    }
  });
  return cadenas.sort(comparar).slice(0, CANDIDATAS);
}

// A cada frase útil de la lengua L le pone `cand = {en, es}` por lengua de destino: null si no es aplicable (su lengua
// propia), [] si no tiene ninguna candidata o la lista de las mejores (18d.3.2). Devuelve todas las útiles.
export function traducirFrases(utiles, L, fuente) {
  const ids = new Set(utiles.map((f) => f.id));
  const enlaces = {};
  for (const X of PIVOTES) if (X !== L) enlaces[X] = fuente.enlaces(L, X, ids);
  for (const s of utiles) {
    const cand = {};
    for (const [clave, T] of Object.entries(DESTINOS)) cand[clave] = T === L ? null : candidatasDe(s, L, T, fuente, enlaces);
    s.cand = cand;
    s.peso = Object.values(cand).reduce((n, c) => n + (c?.length ? contarGrafemas(c[0].t.texto) : 0), 0);
  }
  return utiles;
}

// Frase completa: candidata en cada lengua aplicable.
export const esCompleta = (f) => Object.values(f.cand).every((c) => c === null || c.length > 0);
// Frase parcial: candidata en alguna lengua aplicable pero no en todas.
export const esParcial = (f) => !esCompleta(f) && Object.values(f.cand).some((c) => c !== null && c.length > 0);

// Formato de una traducción elegida (18c.1.6): [texto, id, autor, cc0, via].
export const entradaDe = (c) => [c.t.texto, c.t.id, c.t.autor, c.t.cc0 ? 1 : 0, c.via];

// Alguna de las dos lenguas de destino usa una cadena en su mejor candidata.
export const tieneCadena = (f) => Object.values(f.cand).some((c) => c?.length > 0 && c[0].saltos === 2);

// Traducción de un grupo de frases (un fragmento): cada frase toma su mejor candidata no usada por otra frase del grupo en
// la misma lengua. Devuelve {en, es} (listas alineadas con el grupo, null en la lengua propia) o null si no se puede o si
// pasa de 400 grafemas o de 1.534 bytes (en ese caso llama a `largo(idDelGrupo)`).
export function traducirGrupo(grupo, { largo = () => {} } = {}) {
  const salida = {};
  for (const clave of Object.keys(DESTINOS)) {
    if (grupo[0].cand[clave] === null) {
      salida[clave] = null;
      continue;
    }
    const usadas = new Set();
    const lista = [];
    for (const f of grupo) {
      const c = f.cand[clave].find((x) => !usadas.has(x.t.id));
      if (!c) return null;
      usadas.add(c.t.id);
      lista.push(entradaDe(c));
    }
    salida[clave] = lista;
  }
  for (const lista of Object.values(salida)) {
    if (lista !== null && contarGrafemas(lista.map((e) => e[0]).join(' ')) > TRADUCCION_MAX_GRAFEMAS) {
      largo(grupo.map((f) => f.id).join('+'));
      return null;
    }
  }
  if (Buffer.byteLength(JSON.stringify({ v: 1, ...salida })) > TRADUCCION_MAX_BYTES) {
    largo(grupo.map((f) => f.id).join('+'));
    return null;
  }
  return salida;
}

// Traducción de un grupo por lengua (fases de resto, 18d.3.2): por cada lengua aplicable, la lista (cada frase su mejor
// candidata no usada por otra frase del grupo) o null si alguna no tiene candidata libre o si la unida pasa de 400
// grafemas (entonces `largo(idDelGrupo)`). Si el JSON pasa de 1.534 bytes se anula la lengua de más bytes. Nunca devuelve
// null entero.
export function traducirGrupoPorLengua(grupo, { largo = () => {} } = {}) {
  const salida = {};
  for (const clave of Object.keys(DESTINOS)) {
    if (grupo[0].cand[clave] === null) {
      salida[clave] = null;
      continue;
    }
    const usadas = new Set();
    const lista = [];
    let ok = true;
    for (const f of grupo) {
      const c = f.cand[clave].find((x) => !usadas.has(x.t.id));
      if (!c) {
        ok = false;
        break;
      }
      usadas.add(c.t.id);
      lista.push(entradaDe(c));
    }
    if (ok && contarGrafemas(lista.map((e) => e[0]).join(' ')) > TRADUCCION_MAX_GRAFEMAS) {
      largo(grupo.map((f) => f.id).join('+'));
      ok = false;
    }
    salida[clave] = ok ? lista : null;
  }
  const bytes = () => Buffer.byteLength(JSON.stringify({ v: 1, ...salida }));
  while (bytes() > TRADUCCION_MAX_BYTES) {
    const [mayor] = Object.entries(salida).filter(([, l]) => l !== null).sort((a, b) => Buffer.byteLength(JSON.stringify(b[1])) - Buffer.byteLength(JSON.stringify(a[1])));
    largo(grupo.map((f) => f.id).join('+'));
    salida[mayor[0]] = null;
  }
  return salida;
}

// Rango de traducción de un fragmento (18d.2.1): 0 (mejor) a 4. `iso` es el idioma del fragmento.
export function rangoTraduccion(traducciones, iso) {
  const estado = (l) => (l === null || l === undefined ? 'nula' : l.some((e) => e[4] !== null) ? 'cadena' : 'directa');
  const aplicables = Object.entries(DESTINOS).filter(([, T]) => T !== iso).map(([clave]) => estado(traducciones?.[clave]));
  if (aplicables.length === 1) return { directa: 0, cadena: 2, nula: 4 }[aplicables[0]];
  const n = (e) => aplicables.filter((x) => x === e).length;
  if (n('nula') === 2) return 4;
  if (n('nula') === 1) return 3;
  return n('cadena') === 2 ? 2 : n('cadena') === 1 ? 1 : 0;
}
