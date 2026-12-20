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

const PROPIA = Object.freeze({ en: 'eng', es: 'spa' });

// Fragmentos de un idioma por id.
const indiceFragmentos = (banco) => {
  const cache = new Map();
  return (iso, id) => {
    if (!cache.has(iso)) cache.set(iso, new Map(banco.idiomas[iso].fragmentos.map((f) => [f.id, f])));
    return cache.get(iso).get(id);
  };
};

const mediana = (xs) => {
  const o = [...xs].sort((a, b) => a - b);
  return o.length ? o[Math.floor(o.length / 2)] : 0;
};

// Un año de días con una semilla: sin parar en el primer error (un día sin idiomas no entra en el historial). Además de
// los datos de 18c, la legibilidad de los reales (18d.1.2, punto 5): legible en x = con traducción a x o ya escrito en x.
export function simularAnio(banco, { semilla, dias = 365, generador = generadorFalso(banco) }) {
  const usos = [];
  const porDia = [];
  const fragmento = indiceFragmentos(banco);
  let errores = 0;
  let forzados = 0;
  let sinF = 0;
  let sinD = 0;
  let mensajesTotales = 0;
  const reales = { total: 0, ambas: 0, soloEn: 0, soloEs: 0, ninguna: 0, porRango: [0, 0, 0, 0, 0], cortos: 0, grafemas: [] };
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
    mensajesTotales += mensajes.length;
    const dia = mensajes.filter((m) => m.t === 0);
    const sorteados = cuantosInventados(azarDe(`${semilla}|${n}|inventados`));
    if (5 - dia.length > sorteados) forzados++;
    if (!dia.some((m) => m.dificultad === 'facil')) sinF++;
    if (!dia.some((m) => m.dificultad === 'dificil')) sinD++;
    porDia.push({ reales: dia.length, grupos: dia.map((m) => m.grupo) });
    for (const m of dia) {
      const f = fragmento(m.idioma, m.fragmento);
      const legible = (x) => m.idioma === PROPIA[x] || (f?.traducciones?.[x] ?? null) !== null;
      const en = legible('en');
      const es = legible('es');
      reales.total++;
      if (en && es) reales.ambas++;
      else if (en) reales.soloEn++;
      else if (es) reales.soloEs++;
      else reales.ninguna++;
      reales.porRango[f?.rango ?? 4]++;
      const g = f?.grafemas ?? 0;
      reales.grafemas.push(g);
      if (g < 100) reales.cortos++;
    }
  }
  let maxReales = 0;
  let minLibres = Infinity;
  const total = new Set(elegibles(banco).map(([, i]) => i.grupo)).size;
  for (let n = 0; n < dias; n++) {
    const ventana = porDia.slice(Math.max(0, n - VENTANA + 1), n + 1);
    maxReales = Math.max(maxReales, ventana.reduce((s, d) => s + d.reales, 0));
    if (n >= VENTANA) minLibres = Math.min(minLibres, total - new Set(porDia.slice(n - VENTANA + 1, n).flatMap((d) => d.grupos)).size);
  }
  const pct = (x, de) => (de > 0 ? (100 * x) / de : 0);
  return {
    semilla,
    errores,
    forzados,
    sinF,
    sinD,
    maxReales,
    minLibres: Number.isFinite(minLibres) ? minLibres : total,
    reales: reales.total,
    pctAmbas: pct(reales.ambas, reales.total),
    pctSoloEn: pct(reales.soloEn, reales.total),
    pctSoloEs: pct(reales.soloEs, reales.total),
    pctNinguna: pct(reales.ninguna, reales.total),
    pctRango: reales.porRango.map((x) => pct(x, reales.total)),
    pctCortos: pct(reales.cortos, reales.total),
    medianaGrafemas: mediana(reales.grafemas),
    pctAmbasDeTodos: pct(reales.ambas, mensajesTotales)
  };
}

// Distribución de longitudes de las que salen los inventados (18d.3.5): cada alfabeto con inventados pesa igual (se elige
// al azar) y dentro de él, sus fragmentos de rango <= 3 si son 20 o más, o todos.
export function longitudesInventados(banco, generador = generadorFalso(banco)) {
  const filas = []; // [grafemas, peso]
  const alfabetos = generador.alfabetos();
  for (const alfabeto of alfabetos) {
    const todos = elegibles(banco).flatMap(([, i]) => i.fragmentos.filter((f) => f.alfabeto === alfabeto && i.corpus.some((c) => c.alfabeto === alfabeto)));
    const con = todos.filter((f) => (f.rango ?? 4) <= 3);
    const pool = con.length >= 20 ? con : todos;
    for (const f of pool) filas.push([f.grafemas, 1 / pool.length / alfabetos.length]);
  }
  const corto = filas.filter(([g]) => g < 100).reduce((n, [, w]) => n + w, 0);
  let acumulado = 0;
  let med = 0;
  for (const [g, w] of filas.sort((a, b) => a[0] - b[0])) {
    acumulado += w;
    med = g;
    if (acumulado >= 0.5) break;
  }
  return { pctCortos: corto * 100, medianaGrafemas: med };
}

const media = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

// Informe del banco (puntos 1 a 5 de 18d.1.2; el 6 depende del lote de ejemplo y se mide aparte). Sin regla de parada:
// los problemas salen como `avisos`.
export function informeTraducciones(banco, { semillas = 8, dias = 365 } = {}) {
  const todos = Object.entries(banco.idiomas);
  const si = elegibles(banco);
  const grupos = new Set(si.map(([, i]) => i.grupo));
  const dif = gruposPorDificultad(banco);
  const alfabetosDe = (lista) => [...new Set(lista.map(([, i]) => i.alfabeto))].sort();
  const sumar = (campo) => todos.reduce((n, [, i]) => n + (i[campo] ?? 0), 0);
  const completas = sumar('frases_traducibles');
  const cadena = sumar('frases_cadena');
  const utilizables = sumar('frases');
  const parciales = sumar('frases_parciales');
  const fragmentos = si.flatMap(([, i]) => i.fragmentos);
  const generador = generadorFalso(banco);
  const q = (d) => Math.min(1, dif[d].size / VENTANA);
  const sinTraducido = si.filter(([, i]) => !i.fragmentos.some((f) => (f.rango ?? 4) < 4));
  const informe = {
    referencia: { idiomas: 241, grupos: 220, porDificultad: { facil: 50, media: 130, dificil: 61 }, alfabetos: 27, inventados: 24 },
    idiomas: { leidos: todos.length, elegibles: si.length },
    grupos: { total: grupos.size, porDificultad: { facil: dif.facil.size, media: dif.media.size, dificil: dif.dificil.size } },
    alfabetos: { elegibles: alfabetosDe(si), inventados: generador.alfabetos() },
    frases: { utilizables, completas, directas: completas - cadena, cadena, parciales, sin: utilizables - completas - parciales },
    fragmentos: {
      total: fragmentos.length,
      porRango: [0, 1, 2, 3, 4].map((r) => fragmentos.filter((f) => f.rango === r).length),
      porFase: [1, 2, 3, 4].map((x) => fragmentos.filter((f) => f.fase === x).length),
      de4o5: fragmentos.filter((f) => f.frases.length >= 4).length,
      largos: sumar('fragmentos_largos'),
      ficha: sumar('fragmentos_ficha'),
      idiomasSinTraducido: sinTraducido.length,
      alfabetosSinTraducido: alfabetosDe(sinTraducido)
    },
    margen: { contra180: grupos.size - MINIMO_GRUPOS, contra225: grupos.size - PEOR_CASO, huecoF: q('facil'), huecoD: q('dificil') },
    simulacion: [],
    inventados: longitudesInventados(banco, generador),
    avisos: []
  };
  for (let k = 1; k <= semillas; k++) informe.simulacion.push(simularAnio(banco, { semilla: `informe-${k}`, dias, generador }));
  const s = informe.simulacion;
  const diasConError = s.reduce((n, x) => n + x.errores, 0);
  if (diasConError > 0) informe.avisos.push(`AVISO: ${diasConError} días «Sin idiomas» en la simulación.`);
  if (informe.margen.contra180 < 0) informe.avisos.push(`AVISO: el margen frente a ${MINIMO_GRUPOS} es negativo (${informe.margen.contra180}).`);
  informe.resumen = Object.fromEntries(
    ['pctAmbas', 'pctSoloEn', 'pctSoloEs', 'pctNinguna', 'pctCortos', 'medianaGrafemas', 'pctAmbasDeTodos'].map((c) => [c, { min: Math.min(...s.map((x) => x[c])), max: Math.max(...s.map((x) => x[c])), media: media(s.map((x) => x[c])) }])
  );
  informe.resumen.pctRango = [0, 1, 2, 3, 4].map((r) => media(s.map((x) => x.pctRango[r])));
  return informe;
}

const pc = (x) => `${x.toFixed(1)} %`;
const pcr = (r) => `${r.media.toFixed(1)} % (${r.min.toFixed(1)}-${r.max.toFixed(1)})`;

// Líneas del informe: recuentos y nombres de alfabeto (nunca de idioma, texto ni autor).
export function lineasInforme(i) {
  const s = i.simulacion;
  const rango = (campo) => (s.length ? `${Math.min(...s.map((x) => x[campo]))}-${Math.max(...s.map((x) => x[campo]))}` : '-');
  const f = i.frases;
  const g = i.fragmentos;
  const r = i.resumen;
  const de = (x) => pc((100 * x) / Math.max(1, f.completas));
  return [
    `1. Idiomas leídos ${i.idiomas.leidos}, elegibles ${i.idiomas.elegibles} (2026-12-18: ${i.referencia.idiomas}); ${i.grupos.total} grupos (${i.referencia.grupos}): fácil ${i.grupos.porDificultad.facil}, media ${i.grupos.porDificultad.media}, difícil ${i.grupos.porDificultad.dificil} (${i.referencia.porDificultad.facil}/${i.referencia.porDificultad.media}/${i.referencia.porDificultad.dificil}).`,
    `   Alfabetos con algún elegible: ${i.alfabetos.elegibles.length} (${i.referencia.alfabetos}): ${i.alfabetos.elegibles.join(', ')}; con inventados: ${i.alfabetos.inventados.length} (${i.referencia.inventados}).`,
    `2. Margen de la ventana de ${VENTANA}: ${i.grupos.total} - ${MINIMO_GRUPOS} = ${i.margen.contra180}; ${i.grupos.total} - ${PEOR_CASO} = ${i.margen.contra225}. Cupos: días con hueco F ${pc(i.margen.huecoF * 100)}, con hueco D ${pc(i.margen.huecoD * 100)}.`,
    `3. Frases utilizables ${f.utilizables}: completas ${f.completas} (directas en todas las lenguas aplicables ${de(f.directas)}, con alguna cadena ${de(f.cadena)}), con traducción en una sola lengua ${f.parciales}, sin ninguna ${f.sin}.`,
    `4. Fragmentos de los elegibles ${g.total}: por rango 0-4 ${g.porRango.join('/')}; por fase (traducibles de 100 o más, traducibles de 60-99, resto, fallback) ${g.porFase.join('/')}; de 4 o 5 frases ${g.de4o5}; largos descartados ${g.largos}; no producidos por la ficha ${g.ficha}; idiomas elegibles sin ningún fragmento de rango menor que 4: ${g.idiomasSinTraducido} (${g.alfabetosSinTraducido.join(', ') || 'ninguno'}).`,
    `5. Simulación de 365 días con ${s.length} semillas: días con error "Sin idiomas" ${rango('errores')}, inventados forzados ${rango('forzados')}, días sin F ${rango('sinF')}, sin D ${rango('sinD')}, máximo de reales por ventana ${rango('maxReales')}, mínimo de grupos libres ${rango('minLibres')}.`,
    `   Reales legibles en en y es: ${pcr(r.pctAmbas)}; solo en: ${pcr(r.pctSoloEn)}; solo es: ${pcr(r.pctSoloEs)}; en ninguna: ${pcr(r.pctNinguna)}; por rango 0-4: ${r.pctRango.map((x) => x.toFixed(1)).join('/')} %.`,
    `   Textos de menos de 100 grafemas: ${pcr(r.pctCortos)}, mediana ${r.medianaGrafemas.media.toFixed(0)} grafemas; conjunto de los inventados: ${pc(i.inventados.pctCortos)}, mediana ${i.inventados.medianaGrafemas}. De todos los mensajes (inventados incluidos), legibles en las dos: ${pcr(r.pctAmbasDeTodos)}.`,
    ...i.avisos
  ];
}
