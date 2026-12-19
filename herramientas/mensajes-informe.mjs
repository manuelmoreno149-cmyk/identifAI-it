// Mensaje interceptado: informe de las traducciones del banco (spec 18c.2.3). Solo recuentos y alfabetos: nunca textos,
// autores ni nombres de idioma. La simulación usa un generador falso de inventados (como la de D-341) y no relaja nada.
import { elegibles, gruposPorDificultad, CJK, VENTANA } from './mensajes-banco.mjs';
import { seleccionarDia, usoDe, cuantosInventados, SinIdiomas } from './mensajes-seleccion.mjs';
import { azarDe, barajar, elegir } from './mensajes-azar.mjs';

export const MINIMO_GRUPOS = VENTANA * 4; // media de reales de una ventana de 45 días
export const PEOR_CASO = VENTANA * 5;

// Generador de inventados que no entrena nada: mismos alfabetos que el real y una mezcla de 1 a 3 idiomas elegibles.
export function generadorFalso(banco) {
  const porAlfabeto = new Map();
  for (const [iso, idioma] of elegibles(banco)) {
    for (const alfabeto of new Set(idioma.corpus.map((c) => c.alfabeto))) {
      if (CJK.includes(alfabeto) || !idioma.fragmentos.some((f) => f.alfabeto === alfabeto)) continue;
      if (!porAlfabeto.has(alfabeto)) porAlfabeto.set(alfabeto, []);
      porAlfabeto.get(alfabeto).push(iso);
    }
  }
  return {
    alfabetos: () => [...porAlfabeto.keys()].sort(),
    generar({ alfabeto, semilla, vetados = new Set() }) {
      const azar = azarDe(`${semilla}|${alfabeto}|falso`);
      const libres = (porAlfabeto.get(alfabeto) ?? []).filter((iso) => !vetados.has(banco.idiomas[iso].grupo));
      if (libres.length === 0) return null;
      const mezcla = barajar(libres, azar).slice(0, 1 + Math.floor(azar() * 3)).sort();
      return { texto: 'x'.repeat(120), mezcla, semilla: `${semilla}|falso` };
    }
  };
}

// Un año de días con una semilla: sin parar en el primer error (un día sin idiomas no entra en el historial).
export function simularAnio(banco, { semilla, dias = 365, generador = generadorFalso(banco) }) {
  const usos = [];
  const porDia = [];
  let errores = 0;
  let forzados = 0;
  let sinF = 0;
  let sinD = 0;
  for (let n = 1; n <= dias; n++) {
    let mensajes;
    try {
      mensajes = seleccionarDia({ banco, generador, n, semilla, usos });
    } catch (e) {
      if (!(e instanceof SinIdiomas)) throw e;
      errores++;
      porDia.push({ reales: 0, grupos: [] });
      continue;
    }
    mensajes.forEach((m) => usos.push(usoDe(n, m)));
    const reales = mensajes.filter((m) => m.t === 0);
    const sorteados = cuantosInventados(azarDe(`${semilla}|${n}|inventados`));
    if (5 - reales.length > sorteados) forzados++;
    if (!reales.some((m) => m.dificultad === 'facil')) sinF++;
    if (!reales.some((m) => m.dificultad === 'dificil')) sinD++;
    porDia.push({ reales: reales.length, grupos: reales.map((m) => m.grupo) });
  }
  let maxReales = 0;
  let minLibres = Infinity;
  const total = new Set(elegibles(banco).map(([, i]) => i.grupo)).size;
  for (let n = 0; n < dias; n++) {
    const ventana = porDia.slice(Math.max(0, n - VENTANA + 1), n + 1);
    maxReales = Math.max(maxReales, ventana.reduce((s, d) => s + d.reales, 0));
    if (n >= VENTANA) minLibres = Math.min(minLibres, total - new Set(porDia.slice(n - VENTANA + 1, n).flatMap((d) => d.grupos)).size);
  }
  return { semilla, errores, forzados, sinF, sinD, maxReales, minLibres: Number.isFinite(minLibres) ? minLibres : total };
}

// Informe del banco (puntos 1 a 4 de 18c.2.3; el 5 depende del lote de ejemplo y se mide aparte).
export function informeTraducciones(banco, { semillas = 8, dias = 365 } = {}) {
  const todos = Object.entries(banco.idiomas);
  const si = elegibles(banco);
  const perdidos = todos.filter(([, i]) => i.motivos.length === 1 && i.motivos[0].startsWith('menos de 20 frases con traducción'));
  const grupos = new Set(si.map(([, i]) => i.grupo));
  const dif = gruposPorDificultad(banco);
  const alfabetosDe = (lista) => [...new Set(lista.map(([, i]) => i.alfabeto))].sort();
  const elegiblesA = alfabetosDe(si);
  const antes = alfabetosDe([...si, ...perdidos]);
  const sumar = (campo) => todos.reduce((n, [, i]) => n + (i[campo] ?? 0), 0);
  const traducibles = sumar('frases_traducibles');
  const cadena = sumar('frases_cadena');
  const conCadena = si.reduce((n, [, i]) => n + i.fragmentos.filter((f) => (f.traducciones?.en ?? []).concat(f.traducciones?.es ?? []).some((e) => e?.[4])).length, 0);
  const generador = generadorFalso(banco);
  const q = (d) => Math.min(1, dif[d].size / VENTANA);
  const informe = {
    idiomas: { leidos: todos.length, elegibles: si.length, perdidos: perdidos.length },
    grupos: { total: grupos.size, porDificultad: { facil: dif.facil.size, media: dif.media.size, dificil: dif.dificil.size } },
    alfabetos: { elegibles: elegiblesA, inventados: generador.alfabetos(), perdidos: antes.filter((a) => !elegiblesA.includes(a)), antes: antes.length },
    traducibles: { total: traducibles, cadena, directas: traducibles - cadena, utilizables: sumar('frases'), largos: sumar('fragmentos_largos'), fragmentosConCadena: conCadena, fragmentos: si.reduce((n, [, i]) => n + i.fragmentos.length, 0) },
    margen: { contra180: grupos.size - MINIMO_GRUPOS, contra225: grupos.size - PEOR_CASO, huecoF: q('facil'), huecoD: q('dificil') },
    simulacion: []
  };
  for (let k = 1; k <= semillas; k++) informe.simulacion.push(simularAnio(banco, { semilla: `informe-${k}`, dias, generador }));
  informe.parada = grupos.size < MINIMO_GRUPOS || informe.simulacion.some((s) => s.errores > 0);
  return informe;
}

const pc = (x) => `${(x * 100).toFixed(1)} %`;

// Líneas del informe: recuentos y nombres de alfabeto (nunca de idioma).
export function lineasInforme(i) {
  const s = i.simulacion;
  const rango = (campo) => (s.length ? `${Math.min(...s.map((x) => x[campo]))}-${Math.max(...s.map((x) => x[campo]))}` : '-');
  return [
    `1. Idiomas leídos ${i.idiomas.leidos}, elegibles ${i.idiomas.elegibles} (se pierden ${i.idiomas.perdidos} por falta de traducción); ${i.grupos.total} grupos: fácil ${i.grupos.porDificultad.facil}, media ${i.grupos.porDificultad.media}, difícil ${i.grupos.porDificultad.dificil}.`,
    `   Alfabetos con algún elegible: ${i.alfabetos.elegibles.length} (${i.alfabetos.elegibles.join(', ')}); con inventados: ${i.alfabetos.inventados.length}; antes de exigir traducción: ${i.alfabetos.antes}; perdidos: ${i.alfabetos.perdidos.join(', ') || 'ninguno'}.`,
    `2. Frases traducibles ${i.traducibles.total} de ${i.traducibles.utilizables} utilizables: directas en las dos lenguas ${pc(i.traducibles.directas / Math.max(1, i.traducibles.total))}, con alguna cadena ${pc(i.traducibles.cadena / Math.max(1, i.traducibles.total))}; fragmentos de los elegibles con alguna cadena ${i.traducibles.fragmentosConCadena} de ${i.traducibles.fragmentos}; fragmentos largos descartados ${i.traducibles.largos}.`,
    `3. Margen de la ventana de ${VENTANA}: ${i.grupos.total} - ${MINIMO_GRUPOS} = ${i.margen.contra180}; ${i.grupos.total} - ${PEOR_CASO} = ${i.margen.contra225}. Cupos: días con hueco F ${pc(i.margen.huecoF)}, con hueco D ${pc(i.margen.huecoD)}.`,
    `4. Simulación de 365 días con ${s.length} semillas: días con error "Sin idiomas" ${rango('errores')}, inventados forzados ${rango('forzados')}, días sin F ${rango('sinF')}, sin D ${rango('sinD')}, máximo de reales por ventana ${rango('maxReales')}, mínimo de grupos libres ${rango('minLibres')}.`,
    i.parada ? 'PARADA (DP-191): menos de 180 grupos elegibles o algún día sin idiomas en la simulación. No se relaja nada.' : 'Margen positivo y sin días con error: se puede seguir.'
  ];
}
