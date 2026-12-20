// Mensaje interceptado: selección determinista de cada día (spec 17.6.5) [D-328]. Puro: sin disco ni red.
import { fichaMensajeValida, textoMensajeValido } from '../js/mensaje.js';
import { elegibles, gruposPorDificultad, VENTANA } from './mensajes-banco.mjs';
import { notaInventado } from './mensajes-inventar.mjs';
import { azarDe, barajar, elegir } from './mensajes-azar.mjs';

export { VENTANA };
export const HUECOS = Object.freeze({ F: 'facil', M: 'media', D: 'dificil' });
export const LETRA_DE = Object.freeze({ facil: 'F', media: 'M', dificil: 'D' });

export class SinIdiomas extends Error {
  constructor(n) {
    super(`Sin idiomas para el Mensaje n.º ${n}: amplía el banco o revisa ajustes.json`);
    this.n = n;
  }
}

// Inventados del día: 0, 1 o 2 con 25, 50 y 25 % [DP-160].
export function cuantosInventados(azar) {
  const r = azar();
  return r < 0.25 ? 0 : r < 0.75 ? 1 : 2;
}

// Huecos de los reales tras los cupos: `P` = grupos elegibles fáciles y difíciles [DP-163].
export function huecosDe(n, reales, P) {
  const toca = (p) => {
    const q = Math.min(p, VENTANA);
    return Math.floor((n * q) / VENTANA) > Math.floor(((n - 1) * q) / VENTANA);
  };
  const F = toca(P.facil) ? 'F' : 'M';
  const D = toca(P.dificil) ? 'D' : 'M';
  return [F, D, ...Array(reales - 2).fill('M')];
}

// ---------- Historial ----------

// `usos` = [{n, t, grupo?, fragmento?}]: publicados y días anteriores de la propuesta.
function ultimoUso(usos, n, simetrico) {
  const vetadosPorVentana = new Set();
  const ultimo = new Map();
  for (const u of usos) {
    if (u.t !== 0) continue;
    const distancia = simetrico ? Math.abs(n - u.n) : n - u.n;
    if (distancia >= 0 && distancia < VENTANA) vetadosPorVentana.add(u.grupo);
    if (u.n < n) ultimo.set(u.grupo, Math.max(ultimo.get(u.grupo) ?? -Infinity, u.n));
  }
  return { vetadosPorVentana, ultimo };
}

const usosDeFragmentos = (usos) => usos.reduce((m, u) => (u.fragmento ? m.set(u.fragmento, (m.get(u.fragmento) ?? 0) + 1) : m), new Map());

// Fragmento: traducción al azar; artículo al azar entre los que tienen fragmentos menos usados; fragmento al azar en él.
// Con Tatoeba, `art` es el nivel del fragmento (1 = original de autor nativo) y `rango` su traducción (18d.2.2).
function elegirFragmento(idioma, usados, azar) {
  const traducciones = [...new Set(idioma.fragmentos.map((f) => f.u))].sort();
  const u = elegir(traducciones, azar);
  const propios = idioma.fragmentos.filter((f) => f.u === u);
  const veces = (f) => usados.get(f.id) ?? 0;
  const minimo = Math.min(...propios.map(veces));
  const libres = propios.filter((f) => veces(f) === minimo);
  if (u === 'tatoeba') {
    // Rotación primero (los menos usados), después la traducción (rango 0 a 4, 18d.2), el nivel y el azar.
    const rango = (f) => f.rango ?? 4;
    const mejorRango = Math.min(...libres.map(rango));
    const delRango = libres.filter((f) => rango(f) === mejorRango);
    const art = Math.min(...delRango.map((f) => f.art));
    return elegir(
      delRango.filter((f) => f.art === art).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
      azar
    );
  }
  const articulos = [...new Set(libres.map((f) => f.art))].sort((a, b) => a - b);
  const art = elegir(articulos, azar);
  return elegir(
    libres.filter((f) => f.art === art),
    azar
  );
}

// Un idioma real de esa dificultad: el grupo menos recientemente usado (empates al azar), o null.
export function elegirReal(banco, dificultad, { usos, n, ocupados, simetrico = false, azar }) {
  const { vetadosPorVentana, ultimo } = ultimoUso(usos, n, simetrico);
  const porGrupo = new Map();
  for (const [iso, idioma] of elegibles(banco)) {
    if (idioma.dificultad !== dificultad || vetadosPorVentana.has(idioma.grupo) || ocupados.has(idioma.grupo)) continue;
    if (!porGrupo.has(idioma.grupo)) porGrupo.set(idioma.grupo, []);
    porGrupo.get(idioma.grupo).push(iso);
  }
  if (porGrupo.size === 0) return null;
  const antiguedad = (g) => ultimo.get(g) ?? -Infinity;
  const minimo = Math.min(...[...porGrupo.keys()].map(antiguedad));
  const grupo = elegir([...porGrupo.keys()].filter((g) => antiguedad(g) === minimo).sort(), azar);
  const iso = elegir(porGrupo.get(grupo).sort(), azar);
  const fragmento = elegirFragmento(banco.idiomas[iso], usosDeFragmentos(usos), azar);
  return { iso, grupo, fragmento };
}

export function mensajeReal(banco, { iso, fragmento }, hueco, relajado = false) {
  const idioma = banco.idiomas[iso];
  // Versión 2 (Tatoeba): `s` = [[id, autor, 1 si es CC0]] de cada frase. Versión 1 (UDHR): traducción y artículo.
  const origen = fragmento.frases ? { v: 2, t: 0, i: iso, s: fragmento.frases.map((f) => [f.id, f.autor, f.cc0 ? 1 : 0]) } : { v: 1, t: 0, i: iso, u: fragmento.u, art: fragmento.art };
  const ficha = {
    ...origen,
    l: { en: idioma.nombre.en, es: idioma.nombre.es },
    a: fragmento.alfabeto,
    p: [...idioma.paises],
    c: idioma.circulos.map((c) => [...c]),
    x: null,
    m: null
  };
  if (!fichaMensajeValida(ficha) || !textoMensajeValido(fragmento.texto)) throw new Error(`Datos del banco no válidos en un idioma (${fragmento.id.length} car.); revisa ajustes.json.`);
  const traduccion = { v: 1, en: fragmento.traducciones?.en ?? null, es: fragmento.traducciones?.es ?? null };
  return { t: 0, idioma: iso, grupo: idioma.grupo, dificultad: idioma.dificultad, hueco, relajado, fragmento: fragmento.id, texto: fragmento.texto, ficha, traduccion, rango: fragmento.rango ?? 4 };
}

// Un inventado en un alfabeto al azar (si no sale, se prueba con los demás); null si ninguno puede.
export function mensajeInventado(banco, generador, { semilla, vetados }) {
  const azar = azarDe(`${semilla}|alfabeto`);
  for (const alfabeto of barajar(generador.alfabetos(), azar)) {
    const r = generador.generar({ alfabeto, semilla, vetados });
    if (r === null) continue;
    const comun = { l: null, a: alfabeto, p: [], c: [], x: notaInventado(banco, r.mezcla), m: r.mezcla };
    const ficha = banco.fuente_textos === 'tatoeba' ? { v: 2, t: 1, i: null, s: null, ...comun } : { v: 1, t: 1, i: null, u: null, art: null, ...comun };
    if (!fichaMensajeValida(ficha)) continue;
    return { t: 1, idioma: null, grupo: null, dificultad: null, hueco: 'I', relajado: false, mezcla: r.mezcla, semilla: r.semilla, alfabeto, texto: r.texto, ficha, traduccion: { v: 1, en: null, es: null }, rango: null };
  }
  return null;
}

// Los 5 mensajes del número n, ya barajados. `usos` = publicados y días anteriores de la propuesta.
export function seleccionarDia({ banco, generador, n, semilla, usos, vetados = new Set() }) {
  const gruposDe = gruposPorDificultad(banco);
  const P = { facil: gruposDe.facil.size, dificil: gruposDe.dificil.size };
  let inventados = cuantosInventados(azarDe(`${semilla}|${n}|inventados`));
  const huecos = huecosDe(n, 5 - inventados, P);
  const ocupados = new Set(vetados);
  const mensajes = [];
  // Primero los huecos escasos (F, D): los demás se llenan con lo que queda.
  const orden = [...huecos].sort((a, b) => (a === 'M') - (b === 'M'));
  for (const [k, hueco] of orden.entries()) {
    const azar = azarDe(`${semilla}|${n}|real-${k}`);
    const intentos = hueco === 'M' ? ['M', 'D', 'F'] : [hueco, 'M', 'D', 'F'];
    let hecho = null;
    for (const letra of intentos) {
      const r = elegirReal(banco, HUECOS[letra], { usos, n, ocupados, azar });
      if (r) {
        hecho = mensajeReal(banco, r, letra, letra !== hueco);
        break;
      }
    }
    if (!hecho) {
      if (inventados >= 2) throw new SinIdiomas(n);
      inventados++;
      continue;
    }
    ocupados.add(hecho.grupo);
    mensajes.push(hecho);
  }
  const deHoy = new Set([...vetados, ...mensajes.map((m) => m.grupo)]);
  for (let k = 0; mensajes.length < 5; k++) {
    const m = mensajeInventado(banco, generador, { semilla: `${semilla}|${n}|inventado-${k}`, vetados: deHoy });
    if (m) {
      mensajes.push(m);
      continue;
    }
    // Sin inventado posible: se intenta un real más.
    const r = elegirReal(banco, 'media', { usos, n, ocupados, azar: azarDe(`${semilla}|${n}|recambio-${k}`) });
    if (!r) throw new SinIdiomas(n);
    const hecho = mensajeReal(banco, r, 'M', true);
    ocupados.add(hecho.grupo);
    mensajes.push(hecho);
  }
  return barajar(mensajes, azarDe(`${semilla}|${n}|orden`));
}

export const usoDe = (n, m) =>
  m.t === 0 ? { n, t: 0, idioma: m.idioma, grupo: m.grupo, fragmento: m.fragmento } : { n, t: 1, mezcla: m.mezcla, semilla: m.semilla, alfabeto: m.alfabeto };

// Días n = desde..hasta. Se para en el primero sin idiomas: {dias, error}.
export function seleccionarDias({ banco, generador, desde, hasta, semilla, usos = [] }) {
  const todos = [...usos];
  const dias = [];
  for (let n = desde; n <= hasta; n++) {
    let mensajes;
    try {
      mensajes = seleccionarDia({ banco, generador, n, semilla, usos: todos });
    } catch (e) {
      if (!(e instanceof SinIdiomas)) throw e;
      return { dias, error: e };
    }
    mensajes.forEach((m) => todos.push(usoDe(n, m)));
    dias.push({ n, mensajes });
  }
  return { dias, error: null };
}

// Sustituto del mensaje en (n, posición) de una propuesta, del mismo tipo y hueco (--descartar).
export function sustituto({ banco, generador, dias, n, posicion, semilla, usos, vetados, vez, inventar = false }) {
  const dia = dias.find((d) => d.n === n);
  const actual = dia.mensajes[posicion - 1];
  const demas = dia.mensajes.filter((_, k) => k !== posicion - 1);
  const semillaNueva = `${semilla}|${n}|descarte-${posicion}-${vez}`;
  const otros = [...usos, ...dias.flatMap((d) => d.mensajes.filter((m) => m !== actual).map((m) => usoDe(d.n, m)))];
  const ocupados = new Set([...vetados, ...demas.map((m) => m.grupo).filter(Boolean)]);
  // inventar: cambia un real por un inventado (--inventar); sin él, el sustituto es del mismo tipo
  if (actual.t === 1 || inventar) {
    const nuevo = mensajeInventado(banco, generador, { semilla: semillaNueva, vetados: ocupados });
    if (!nuevo) throw new Error(`No sale otro texto inventado para el n.º ${n}.`);
    return nuevo;
  }
  const r = elegirReal(banco, actual.dificultad, { usos: otros, n, ocupados, simetrico: true, azar: azarDe(semillaNueva) });
  if (!r) throw new Error(`No queda otro idioma del mismo hueco de dificultad para el n.º ${n}: usa --nueva.`);
  return mensajeReal(banco, r, actual.hueco, actual.relajado);
}
