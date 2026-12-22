// Mensaje interceptado: selección determinista de cada día (spec 17.6.5 con k = 0, 21.2) [D-328, D-412]. Puro: sin disco ni
// red. Desde el n.º 4 los 5 mensajes de cada día son reales: no hay inventados.
import { fichaMensajeValida, textoMensajeValido } from '../js/mensaje.js';
import { elegibles, gruposPorDificultad, VENTANA } from './mensajes-banco.mjs';
import { azarDe, barajar, elegir } from './mensajes-azar.mjs';

export { VENTANA };
// Los n.º 1 a 3 se publicaron con inventados (versión 2): no se tocan y se juegan en modo heredado (21.1.2).
export const MENSAJES_HEREDADOS_HASTA = 3;
export const HUECOS = Object.freeze({ F: 'facil', M: 'media', D: 'dificil' });
export const LETRA_DE = Object.freeze({ facil: 'F', media: 'M', dificil: 'D' });

export class SinIdiomas extends Error {
  constructor(n) {
    super(`Sin idiomas para el Mensaje n.º ${n}: amplía el banco o revisa ajustes.json`);
    this.n = n;
  }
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

// `usos` = [{n, t, grupo?, fragmento?, retirado?, frases?}]: publicados y días anteriores de la propuesta. Los usos
// `retirado` (días rehechos, 21.2.3) no cuentan para la ventana, pero vetan para siempre sus fragmentos y frases.
function ultimoUso(usos, n, simetrico) {
  const vetadosPorVentana = new Set();
  const ultimo = new Map();
  for (const u of usos) {
    if (u.t !== 0 || u.retirado) continue;
    const distancia = simetrico ? Math.abs(n - u.n) : n - u.n;
    if (distancia >= 0 && distancia < VENTANA) vetadosPorVentana.add(u.grupo);
    if (u.n < n) ultimo.set(u.grupo, Math.max(ultimo.get(u.grupo) ?? -Infinity, u.n));
  }
  return { vetadosPorVentana, ultimo };
}

const usosDeFragmentos = (usos) => usos.reduce((m, u) => (u.fragmento ? m.set(u.fragmento, (m.get(u.fragmento) ?? 0) + 1) : m), new Map());

// Fragmentos y frases de Tatoeba vetados para siempre: los de los usos retirados [D-414].
export function vetosDe(usos) {
  const fragmentos = new Set();
  const frases = new Set();
  for (const u of usos) {
    if (!u.retirado) continue;
    if (u.fragmento) fragmentos.add(u.fragmento);
    for (const id of u.frases ?? []) frases.add(id);
  }
  return { fragmentos, frases };
}

// Fragmentos del idioma que no tocan nada retirado (ni el fragmento ni ninguna de sus frases).
const fragmentosLibres = (idioma, vetos) =>
  vetos.fragmentos.size === 0 && vetos.frases.size === 0 ? idioma.fragmentos : idioma.fragmentos.filter((f) => !vetos.fragmentos.has(f.id) && !(f.frases ?? []).some((s) => vetos.frases.has(s.id)));

// Fragmento: traducción al azar; artículo al azar entre los que tienen fragmentos menos usados; fragmento al azar en él.
// Con Tatoeba, `art` es el nivel del fragmento (1 = original de autor nativo) y `rango` su traducción (18d.2.2).
function elegirFragmento(disponibles, usados, azar) {
  const traducciones = [...new Set(disponibles.map((f) => f.u))].sort();
  const u = elegir(traducciones, azar);
  const propios = disponibles.filter((f) => f.u === u);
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
  const vetos = vetosDe(usos);
  const porGrupo = new Map();
  for (const [iso, idioma] of elegibles(banco)) {
    if (idioma.dificultad !== dificultad || vetadosPorVentana.has(idioma.grupo) || ocupados.has(idioma.grupo)) continue;
    if (fragmentosLibres(idioma, vetos).length === 0) continue;
    if (!porGrupo.has(idioma.grupo)) porGrupo.set(idioma.grupo, []);
    porGrupo.get(idioma.grupo).push(iso);
  }
  if (porGrupo.size === 0) return null;
  const antiguedad = (g) => ultimo.get(g) ?? -Infinity;
  const minimo = Math.min(...[...porGrupo.keys()].map(antiguedad));
  const grupo = elegir([...porGrupo.keys()].filter((g) => antiguedad(g) === minimo).sort(), azar);
  const iso = elegir(porGrupo.get(grupo).sort(), azar);
  const fragmento = elegirFragmento(fragmentosLibres(banco.idiomas[iso], vetos), usosDeFragmentos(usos), azar);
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

// Los 5 mensajes del número n, ya barajados, todos reales. `usos` = publicados y días anteriores de la propuesta. Un hueco sin
// candidato ya no pasa a inventado: es el error «Sin idiomas» (21.2.5).
export function seleccionarDia({ banco, n, semilla, usos, vetados = new Set() }) {
  const gruposDe = gruposPorDificultad(banco);
  const P = { facil: gruposDe.facil.size, dificil: gruposDe.dificil.size };
  const huecos = huecosDe(n, 5, P);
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
    if (!hecho) throw new SinIdiomas(n);
    ocupados.add(hecho.grupo);
    mensajes.push(hecho);
  }
  return barajar(mensajes, azarDe(`${semilla}|${n}|orden`));
}

export const usoDe = (n, m) => ({ n, t: 0, idioma: m.idioma, grupo: m.grupo, fragmento: m.fragmento });

// Días n = desde..hasta. Se para en el primero sin idiomas: {dias, error}.
export function seleccionarDias({ banco, desde, hasta, semilla, usos = [] }) {
  const todos = [...usos];
  const dias = [];
  for (let n = desde; n <= hasta; n++) {
    let mensajes;
    try {
      mensajes = seleccionarDia({ banco, n, semilla, usos: todos });
    } catch (e) {
      if (!(e instanceof SinIdiomas)) throw e;
      return { dias, error: e };
    }
    mensajes.forEach((m) => todos.push(usoDe(n, m)));
    dias.push({ n, mensajes });
  }
  return { dias, error: null };
}

// Sustituto del mensaje en (n, posición) de una propuesta, de la misma dificultad y hueco (--descartar).
export function sustituto({ banco, dias, n, posicion, semilla, usos, vetados, vez }) {
  const dia = dias.find((d) => d.n === n);
  const actual = dia.mensajes[posicion - 1];
  const demas = dia.mensajes.filter((_, k) => k !== posicion - 1);
  const semillaNueva = `${semilla}|${n}|descarte-${posicion}-${vez}`;
  const otros = [...usos, ...dias.flatMap((d) => d.mensajes.filter((m) => m !== actual).map((m) => usoDe(d.n, m)))];
  const ocupados = new Set([...vetados, ...demas.map((m) => m.grupo).filter(Boolean)]);
  const r = elegirReal(banco, actual.dificultad, { usos: otros, n, ocupados, simetrico: true, azar: azarDe(semillaNueva) });
  if (!r) throw new Error(`No queda otro idioma del mismo hueco de dificultad para el n.º ${n}: usa --nueva.`);
  return mensajeReal(banco, r, actual.hueco, actual.relajado);
}
