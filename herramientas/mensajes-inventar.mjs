// Mensaje interceptado: textos inventados (spec 17.7) [D-329].
// Modelo de 3-gramas de grafemas entrenado con 2 o 3 idiomas del mismo alfabeto (o con el único que lo usa), que nunca
// repite 20 grafemas seguidos de ningún texto real del banco.
import { contarGrafemas, textoMensajeValido } from '../js/mensaje.js';
import { frases, sinSignos, CJK, elegibles, FIN_COMPLETO, FIN_CORTADO } from './mensajes-banco.mjs';
import { parentesisEnOrden } from './mensajes-texto.mjs';
import { delatores } from './mensajes-tatoeba.mjs';
import { azarDe, elegir, semillaDe } from './mensajes-azar.mjs';

export const VENTANA_COINCIDENCIA = 20;
export const INTENTOS = 200;
export const MEZCLAS = 5;

// Tabla manual de familias para la nota (glottocode de la familia).
export const FAMILIAS = Object.freeze({
  indo1319: { en: 'Indo-European', es: 'indoeuropeas' },
  atla1278: { en: 'Atlantic-Congo', es: 'atlántico-congoleñas' },
  aust1307: { en: 'Austronesian', es: 'austronesias' },
  turk1311: { en: 'Turkic', es: 'túrquicas' },
  afro1255: { en: 'Afro-Asiatic', es: 'afroasiáticas' },
  sino1245: { en: 'Sino-Tibetan', es: 'sinotibetanas' },
  quec1387: { en: 'Quechuan', es: 'quechuas' },
  ural1272: { en: 'Uralic', es: 'urálicas' },
  maya1287: { en: 'Mayan', es: 'mayas' },
  pano1259: { en: 'Pano-Tacanan', es: 'pano-tacanas' },
  araw1281: { en: 'Arawakan', es: 'arahuacas' },
  mand1469: { en: 'Mande', es: 'mandé' },
  otom1299: { en: 'Otomanguean', es: 'otomangues' },
  nilo1247: { en: 'Nilotic', es: 'nilóticas' },
  tung1282: { en: 'Tungusic', es: 'tunguses' },
  tupi1275: { en: 'Tupian', es: 'tupíes' },
  drav1251: { en: 'Dravidian', es: 'drávidas' },
  taik1256: { en: 'Tai-Kadai', es: 'taikadai' },
  aust1305: { en: 'Austroasiatic', es: 'austroasiáticas' }
});

const INICIO = '\u0002';
const FIN = '\u0003';

let segmentador = null;
export function grafemas(texto) {
  segmentador ??= new Intl.Segmenter('und', { granularity: 'grapheme' });
  return Array.from(segmentador.segment(texto), (s) => s.segment);
}

// Normalización para comparar: NFC, minúsculas y espacios seguidos en uno.
export const normalizar = (s) => s.normalize('NFC').toLocaleLowerCase('und').replace(/\s+/g, ' ');

// ---------- Coincidencias ----------

// Grafemas de un texto largo, palabra a palabra y con memoria: segmentar de una vez cientos de miles de caracteres
// es muy lento, y ningún grafema cruza un espacio.
const memoria = new Map();
function grafemasLargo(texto) {
  const salida = [];
  const palabras = texto.split(' ');
  for (let k = 0; k < palabras.length; k++) {
    if (k > 0) salida.push(' ');
    let g = memoria.get(palabras[k]);
    if (!g) memoria.set(palabras[k], (g = grafemas(palabras[k])));
    for (const x of g) salida.push(x);
  }
  return salida;
}

export function* ventanas(texto) {
  const g = grafemasLargo(normalizar(texto));
  for (let k = 0; k + VENTANA_COINCIDENCIA <= g.length; k++) yield g.slice(k, k + VENTANA_COINCIDENCIA).join('');
}

// Índice de todas las ventanas de 20 grafemas de los textos completos; con huellas y confirmación exacta.
export function indiceCoincidencias(textos) {
  const huellas = new Set();
  const completos = textos.map(normalizar);
  for (const t of completos) for (const v of ventanas(t)) huellas.add(semillaDe(v));
  return {
    coincide(texto) {
      for (const v of ventanas(texto)) if (huellas.has(semillaDe(v)) && completos.some((c) => c.includes(v))) return true;
      return false;
    }
  };
}

// ---------- Modelo ----------

// Frases (como listas de grafemas) de un corpus de párrafos.
function frasesDe(parrafos) {
  const porEspacios = sinSignos(parrafos);
  return parrafos
    .flatMap((p) => frases(p, porEspacios))
    .map((f) => grafemas(f.trim()))
    .filter((f) => f.length > 0);
}

// P(g | dos anteriores) con el mismo peso para cada corpus (cada uno normalizado al mismo total).
export function entrenar(corpus) {
  const tabla = new Map();
  for (const parrafos of corpus) {
    const lista = frasesDe(parrafos);
    const total = lista.reduce((s, f) => s + f.length + 1, 0);
    if (total === 0) continue;
    const peso = 1 / total;
    for (const f of lista) {
      let a = INICIO;
      let b = INICIO;
      for (const g of [...f, FIN]) {
        const clave = a + b;
        let fila = tabla.get(clave);
        if (!fila) tabla.set(clave, (fila = new Map()));
        fila.set(g, (fila.get(g) ?? 0) + peso);
        a = b;
        b = g;
      }
    }
  }
  return { tabla, porEspacios: corpus.every((c) => sinSignos(c)) };
}

function siguiente(fila, azar) {
  let total = 0;
  for (const p of fila.values()) total += p;
  let r = azar() * total;
  let ultimo = null;
  for (const [g, p] of fila) {
    ultimo = g;
    r -= p;
    if (r < 0) return g;
  }
  return ultimo;
}

function frase(modelo, azar, max) {
  let a = INICIO;
  let b = INICIO;
  const salida = [];
  while (salida.length <= max) {
    const g = siguiente(modelo.tabla.get(a + b), azar);
    if (g === FIN) return salida;
    salida.push(g);
    a = b;
    b = g;
  }
  return null;
}

// Un intento: frases completas hasta llegar a la longitud objetivo, sin pasar de 250 grafemas.
function intento(modelo, objetivo, azar) {
  let texto = '';
  for (let k = 0; k < 40; k++) {
    const f = frase(modelo, azar, 260);
    if (f === null) return null;
    texto = `${texto} ${f.join('')}`.trim().normalize('NFC');
    const n = contarGrafemas(texto);
    if (n > 250) return null;
    if (n >= objetivo) return texto;
  }
  return null;
}

// Un principio de signo suelto, unos paréntesis o comillas sin pareja o un signo ajeno a la prosa delatarían el invento.
const PAREJAS = [['(', ')'], ['[', ']'], ['«', '»'], ['“', '”']];
export function bienFormado(texto) {
  if (/^[\p{P}\p{M}\p{Z}ๆฯໆ]/u.test(texto) && !/^[¿¡«“("']/.test(texto)) return false;
  if (PAREJAS.some(([a, b]) => texto.split(a).length !== texto.split(b).length) || !parentesisEnOrden(texto)) return false;
  if (/[\p{Cc}\uFFFD{}<>_*|]/u.test(texto)) return false;
  return (texto.split('"').length - 1) % 2 === 0;
}

// Como los reales: acaba en signo de fin de frase, salvo en las escrituras que no tienen (allí, sin quedarse a medias).
// El tibetano cierra con shad (།), que Unicode no cuenta como fin de frase y que se omite tras ག.
export const finalCreible = (texto, porEspacios) =>
  /\p{Script=Tibetan}/u.test(texto) ? /[།༎ག]$/u.test(texto) : FIN_COMPLETO.test(texto) || (porEspacios && !FIN_CORTADO.test(texto));

// ---------- Idiomas y mezclas ----------

const corpusDe = (idioma, alfabeto) => idioma.corpus.filter((c) => c.alfabeto === alfabeto).flatMap((c) => c.parrafos);

export function crearGenerador(banco, fuentes = { cubre: () => true }) {
  const porAlfabeto = new Map(); // alfabeto -> [[iso, idioma]] elegibles con corpus en él
  for (const [iso, idioma] of elegibles(banco)) {
    for (const alfabeto of new Set(idioma.corpus.map((c) => c.alfabeto))) {
      if (CJK.includes(alfabeto) || !idioma.fragmentos.some((f) => f.alfabeto === alfabeto)) continue;
      if (!porAlfabeto.has(alfabeto)) porAlfabeto.set(alfabeto, []);
      porAlfabeto.get(alfabeto).push([iso, idioma]);
    }
  }
  const indices = new Map();
  const indiceDe = (alfabeto) => {
    if (!indices.has(alfabeto)) {
      const textos = Object.values(banco.idiomas).flatMap((i) => i.corpus.filter((c) => c.alfabeto === alfabeto).map((c) => c.parrafos.join(' ')));
      indices.set(alfabeto, indiceCoincidencias(textos));
    }
    return indices.get(alfabeto);
  };
  // Longitud objetivo (18d.3.5): de los fragmentos que la selección favorece (rango de traducción <= 3) si el alfabeto tiene al menos 20; si no, de todos.
  const longitudes = (alfabeto) => {
    const todos = porAlfabeto.get(alfabeto).flatMap(([, i]) => i.fragmentos.filter((f) => f.alfabeto === alfabeto));
    const con = todos.filter((f) => (f.rango ?? 4) <= 3);
    return (con.length >= 20 ? con : todos).map((f) => f.grafemas);
  };
  const cacheLongitudes = new Map();
  // Los inventados tampoco nombran el idioma ni los países de ninguno de los idiomas de su mezcla [D-341].
  const cacheDelata = new Map();
  const delataDe = (mezcla) => {
    const clave = mezcla.join('+');
    if (!cacheDelata.has(clave)) cacheDelata.set(clave, delatores(mezcla.flatMap((iso) => banco.idiomas[iso].delata ?? [])));
    return cacheDelata.get(clave);
  };

  // Mismo alfabeto, mezcla y semilla -> mismo texto (o null tras INTENTOS intentos).
  function generarTexto({ mezcla, alfabeto, semilla }) {
    const modelo = entrenar(mezcla.map((iso) => corpusDe(banco.idiomas[iso], alfabeto)));
    if (modelo.tabla.size === 0) return null;
    if (!cacheLongitudes.has(alfabeto)) cacheLongitudes.set(alfabeto, longitudes(alfabeto));
    const azar = azarDe(`${semilla}|${alfabeto}|${mezcla.join('+')}`);
    for (let k = 0; k < INTENTOS; k++) {
      const texto = intento(modelo, elegir(cacheLongitudes.get(alfabeto), azar), azar);
      if (texto === null || !textoMensajeValido(texto) || !bienFormado(texto) || !finalCreible(texto, modelo.porEspacios) || !fuentes.cubre(alfabeto, texto)) continue;
      // Primero la muestra del banco (rápida) y después todas las frases del alfabeto, si se han dado.
      if (delataDe(mezcla)(texto)) continue;
      if (indiceDe(alfabeto).coincide(texto) || fuentes.existe?.(alfabeto, [...ventanas(texto)])) continue;
      return texto;
    }
    return null;
  }

  const disponibles = (alfabeto, vetados) => (porAlfabeto.get(alfabeto) ?? []).filter(([, i]) => !vetados.has(i.grupo));
  const gruposDe = (lista) => new Set(lista.map(([, i]) => i.grupo)).size;

  // 2 idiomas (70 %) o 3 (30 %) de grupos distintos, de la misma familia si hay al menos dos; uno solo si el alfabeto
  // no tiene más que un grupo.
  function elegirMezcla(alfabeto, azar, vetados = new Set()) {
    const todos = disponibles(alfabeto, vetados);
    if (todos.length === 0) return null;
    if (gruposDe(porAlfabeto.get(alfabeto)) === 1) return [elegir(todos, azar)[0]];
    if (gruposDe(todos) < 2) return null;
    const cuantos = azar() < 0.7 ? 2 : 3;
    const primero = elegir(todos, azar);
    const deFamilia = todos.filter(([, i]) => primero[1].familia !== null && i.familia === primero[1].familia);
    const reserva = gruposDe(deFamilia) >= 2 ? deFamilia : todos;
    const mezcla = [primero];
    const grupos = new Set([primero[1].grupo]);
    while (mezcla.length < cuantos) {
      const candidatos = reserva.filter(([, i]) => !grupos.has(i.grupo));
      if (candidatos.length === 0) break;
      const otro = elegir(candidatos, azar);
      mezcla.push(otro);
      grupos.add(otro[1].grupo);
    }
    return mezcla.map(([iso]) => iso);
  }

  return {
    // Alfabetos con algún grupo elegible y sin contar CJK, en orden estable.
    alfabetos: () => [...porAlfabeto.keys()].sort(),
    idiomasDe: (alfabeto) => (porAlfabeto.get(alfabeto) ?? []).map(([iso]) => iso),
    elegirMezcla,
    generarTexto,
    // Hasta MEZCLAS mezclas; null si ninguna da un texto válido.
    generar({ alfabeto, semilla, vetados = new Set() }) {
      const azar = azarDe(`${semilla}|mezcla|${alfabeto}`);
      for (let m = 0; m < MEZCLAS; m++) {
        const mezcla = elegirMezcla(alfabeto, azar, vetados);
        if (mezcla === null) return null;
        const semillaTexto = `${semilla}|${m}`;
        const texto = generarTexto({ mezcla, alfabeto, semilla: semillaTexto });
        if (texto !== null) return { texto, mezcla, alfabeto, semilla: semillaTexto };
      }
      return null;
    }
  };
}

// ---------- Nota "cómo se inventó" [DP-169] ----------

const unir = (nombres, y) => {
  if (nombres.length === 1) return nombres[0];
  const ultimo = nombres[nombres.length - 1];
  // En español, "y" pasa a "e" ante el sonido i: "suajili e inglés".
  const nexo = y === 'y' && /^h?i(?![aeouáéóú])/i.test(ultimo) ? 'e' : y;
  return `${nombres.slice(0, -1).join(', ')} ${nexo} ${ultimo}`;
};

export function notaInventado(banco, mezcla) {
  const idiomas = mezcla.map((iso) => banco.idiomas[iso]);
  const familia = idiomas.length > 1 && idiomas.every((i) => i.familia === idiomas[0].familia) ? FAMILIAS[idiomas[0].familia] : undefined;
  const en = unir(
    idiomas.map((i) => i.nombre.en),
    'and'
  );
  const es = unir(
    idiomas.map((i) => i.nombre.es),
    'y'
  );
  if (idiomas.length === 1) {
    return { en: `Invented text: a 3-gram model imitating ${en}.`, es: `Texto inventado: un modelo de 3-gramas que imita el ${es}.` };
  }
  return {
    en: `${familia ? `Invented text imitating ${familia.en} languages` : 'Invented text'}: a 3-gram model mixing ${en}.`,
    es: `${familia ? `Texto inventado que imita lenguas ${familia.es}` : 'Texto inventado'}: un modelo de 3-gramas que mezcla ${es}.`
  };
}
