// Mensaje interceptado: frases de Tatoeba (spec 17.5.3): lectura de los exports, filtros, fragmentos y corpus.
// Los exports son datos no fiables. Los oficiales ya excluyen las frases sin licencia y las no aprobadas
// (weekly_exports.sql: correctness > -1 AND license != ''); la licencia es CC0 1.0 si la frase está en el export CC0 y
// CC BY 2.0 FR en otro caso.
import path from 'node:path';
import { contarGrafemas, textoMensajeValido } from '../js/mensaje.js';
import { lineas, campo } from './mensajes-bz2.mjs';
import { ESCRITURAS, FIN_COMPLETO, FIN_CORTADO, INICIO_MALO, minusculaInicial, parentesisEnOrden } from './mensajes-texto.mjs';
import { semillaDe } from './mensajes-azar.mjs';

export const MIN_FRASES = 20;
export const FRAGMENTO_MIN = 100;
export const FRAGMENTO_MAX = 250;
export const FRASES_MAX = 3;
export const TRADUCIBLE_MIN = 60;
export const TRADUCIBLE_FRASES_MAX = 5;
export const MAX_FRAGMENTOS = 150; // por idioma
export const MAX_CORPUS = 2000; // frases por idioma y alfabeto para el modelo de n-gramas
export const NIVEL_NATIVO = 5;
export const AUTOR_VALIDO = /^[A-Za-z0-9_.-]{1,40}$/;

// Etiquetas con las que la comunidad marca una frase como dudosa.
export const ETIQUETAS_DUDOSAS = /^@(?:change|check|needs.?native.?check|delete|unapproved|duplicate|wrong|flag)|^@?(?:incorrect|unnatural|ungrammatical|wrong flag)/i;

// ---------- Escrituras ----------

const ESCRITURA = new Map(); // punto de código -> código ISO 15924 | null

export function escriturasDe(texto, escrituras) {
  const cuenta = new Map();
  let letras = 0;
  for (const c of texto) {
    const punto = c.codePointAt(0);
    let e = ESCRITURA.get(punto);
    if (e === undefined) {
      e = /\p{L}/u.test(c) ? (escrituras.find(([re]) => re.test(c))?.[1] ?? 'Zzzz') : null;
      ESCRITURA.set(punto, e);
    }
    if (e === null) continue;
    letras++;
    cuenta.set(e, (cuenta.get(e) ?? 0) + 1);
  }
  return { cuenta, letras };
}

// Formas propias del chino tradicional muy frecuentes: basta una para tratar la frase como Hant (heurística).
const TRADICIONAL = /[們這個來說國會對學時過為麼還點後發經見現實與開關長門問間車馬魚鳥龍頭話語請謝讀書寫嗎樣聽買賣錢飯麵]/u;
const CJK_LETRAS = ['Hani', 'Hira', 'Kana', 'Hang'];

// Escritura de una frase: la de al menos el 80 % de sus letras, o null. `iso` decide entre las variantes CJK.
export function escrituraDeFrase(texto, iso, escrituras) {
  const { cuenta, letras } = escriturasDe(texto, escrituras);
  if (letras === 0) return null;
  const cjk = CJK_LETRAS.reduce((s, e) => s + (cuenta.get(e) ?? 0), 0);
  if (cjk >= letras * 0.8) {
    if (iso === 'jpn' || cuenta.has('Hira') || cuenta.has('Kana')) return 'Jpan';
    if (iso === 'kor' || cuenta.has('Hang')) return 'Kore';
    return TRADICIONAL.test(texto) ? 'Hant' : 'Hans';
  }
  let mayor = null;
  let max = 0;
  for (const [e, n] of cuenta) if (n > max) [mayor, max] = [e, n];
  return max >= letras * 0.8 && mayor !== 'Zzzz' ? mayor : null;
}

// ---------- Lo que delata ----------
// Criterio [D-341]: se descarta todo texto que contenga el nombre del idioma (en cualquier lengua de CLDR, con su
// autónimo y sus variantes) o el de un país donde se habla (en cualquier lengua de CLDR). Una frase con una URL, un
// correo o "tatoeba" también.
// Cómo se compara (minúsculas, NFC):
// - Alfabetos con espacios: el nombre cuenta al principio de una palabra y admite desinencias detrás. A un nombre de 6 o
//   más letras se le quitan una o dos, o todas las que pasen de 8 (Україна/України, dolnoserbšćina/dolnoserbski); uno de 4 o 5 admite hasta 2 letras más (Ghana/Ghanas, pero no
//   "malicious" por "Mali"); uno de 3 solo cuenta como palabra entera. Los de 1 o 2 letras se ignoran: darían falsos
//   positivos absurdos (Ga, Ewe sí, pero "Ga", "Fa", "Ho" no).
// - Latino, cirílico y griego se comparan sin diacríticos y con las letras repetidas fundidas en una ("Drèents" = "Drents", "Ellada" = "Elada"): las grafías cambian de una variedad a otra y el nombre sin diacríticos delata igual.
// - Chino, japonés, coreano, tailandés, lao, jemer, birmano y tibetano: el nombre cuenta en cualquier sitio del texto
//   (no hay palabras separadas o la lengua es aglutinante) si tiene 2 o más caracteres; los de 1 se ignoran.
// - Árabe y hebreo: los de 4 o más letras cuentan en cualquier sitio (llevan prefijos pegados: بالفرنسية); los más cortos,
//   como en los alfabetos con espacios.
const SIN_ESPACIOS = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}\p{Script=Tibetan}]/u;
const PREFIJADA = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;
const HAY_SUBCADENA = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}\p{Script=Tibetan}\p{Script=Arabic}\p{Script=Hebrew}]/u;
const WEB = /https?:|www\.|\S@\S|\.(?:com|org|net|info|edu|gov)(?![\p{L}\p{N}])|tatoeba/iu;
const INICIO_DE_PALABRA = /(?<![\p{L}\p{M}])\p{L}/gu;
const LETRA_EN = /[\p{L}\p{M}]/uy;
const sigueLetra = (t, k) => {
  LETRA_EN.lastIndex = k;
  return LETRA_EN.test(t);
};
// Letras seguidas desde k, hasta `tope` + 1.
const letrasDesde = (t, k, tope) => {
  let n = 0;
  while (n <= tope && sigueLetra(t, k + n)) n++;
  return n;
};

// Latino, cirílico y griego: sin diacríticos y con las letras repetidas fundidas en una. Las demás escrituras no se tocan
// (en las índicas, las vocales son marcas).
const DIACRITICO = /(?<=[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}])\p{M}+/gu;
const REPETIDA = /([\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}])\1+/gu;
const plegar = (s) => s.normalize('NFD').replace(DIACRITICO, '').normalize('NFC').replace(REPETIDA, '$1');

// Las lenguas con casos cambian la terminación: a un nombre largo se le quitan una o dos letras.
const raiz = (n) => (n.length >= 9 ? n.slice(0, 8) : n.length >= 7 ? n.slice(0, -2) : n.length === 6 ? n.slice(0, -1) : n);

// Función que dice si un texto delata (criterio de arriba). Con miles de nombres, se buscan por sus 3 primeros caracteres
// (alfabetos con espacios) o por el primero (subcadenas).
export function delatores(nombres) {
  const subcadenas = new Map(); // primer carácter -> nombres
  const porPrefijo = new Map(); // 3 primeros caracteres de la raíz -> [{r, extra}]
  for (const nombre of new Set(nombres)) {
    const n = plegar(String(nombre ?? '').normalize('NFC').replace(/\s*\(.*?\)\s*/g, ' ').trim().toLocaleLowerCase('und'));
    const largo = [...n].length;
    if (SIN_ESPACIOS.test(n) || (PREFIJADA.test(n) && largo >= 4)) {
      if (largo < 2) continue;
      const c = String.fromCodePoint(n.codePointAt(0));
      if (!subcadenas.has(c)) subcadenas.set(c, new Set());
      subcadenas.get(c).add(n);
      continue;
    }
    if (n.length < 3) continue;
    const r = raiz(n);
    const extra = n.length === 3 ? 0 : n.length <= 5 ? 2 : Infinity;
    const clave = r.slice(0, 3);
    if (!porPrefijo.has(clave)) porPrefijo.set(clave, new Map());
    const previo = porPrefijo.get(clave).get(r);
    porPrefijo.get(clave).set(r, previo === undefined ? extra : Math.max(previo, extra));
  }
  return (texto) => {
    if (WEB.test(texto)) return true;
    const t = plegar(texto.normalize('NFC').toLocaleLowerCase('und'));
    if (subcadenas.size > 0 && HAY_SUBCADENA.test(t)) {
      for (let k = 0; k < t.length; ) {
        const c = String.fromCodePoint(t.codePointAt(k));
        const candidatos = subcadenas.get(c);
        if (candidatos) for (const n of candidatos) if (t.startsWith(n, k)) return true;
        k += c.length;
      }
    }
    if (porPrefijo.size === 0) return false;
    INICIO_DE_PALABRA.lastIndex = 0;
    for (let m = INICIO_DE_PALABRA.exec(t); m !== null; m = INICIO_DE_PALABRA.exec(t)) {
      const candidatos = porPrefijo.get(t.slice(m.index, m.index + 3));
      if (!candidatos) continue;
      for (const [r, extra] of candidatos) {
        if (!t.startsWith(r, m.index)) continue;
        if (extra === Infinity || letrasDesde(t, m.index + r.length, extra) <= extra) return true;
      }
    }
    return false;
  };
}

// ---------- Lectura ----------

// Set de ids con alguna revisión de usuarios "no correcta" (-1) o "dudosa" (0).
export function leerRevisiones(ruta) {
  const dudosas = new Set();
  for (const linea of lineas(ruta)) {
    const [, id, valor] = linea.split('\t');
    if (valor === '-1' || valor === '0') dudosas.add(Number(id));
  }
  return dudosas;
}

// Enlaces de traducción `L-X_links.tsv.bz2` (18c.1.2): dos enteros >= 1 por línea, `id_origen\tid_destino` (el primero
// de L, el segundo de X). Cualquier otra forma es un cambio de formato: error, sin adivinar. Se leen en flujo, como pares
// [origen, destino]; los enlaces son no dirigidos y solo se lee el archivo de la carpeta de L.
const ENTERO = /^[1-9][0-9]{0,15}$/;
export function* leerEnlaces(ruta, par = path.basename(ruta).replace(/_links\.tsv\.bz2$/, '')) {
  for (const linea of lineas(ruta)) {
    const partes = linea.split('\t');
    if (partes.length !== 2 || !ENTERO.test(partes[0]) || !ENTERO.test(partes[1])) {
      throw new Error(`Enlaces de Tatoeba ${par}: ha cambiado su formato.`);
    }
    yield [Number(partes[0]), Number(partes[1])];
  }
}

// Ids (ordenados, sin repetir) de las frases de `iso` sin revisiones dudosas ni etiquetas de duda: valen como frase
// intermedia de una cadena de traducciones (18c.1.3). Su autor y su licencia no importan.
export function leerIdsValidos(rutas, iso, { dudosas = new Set() } = {}) {
  const marcadas = new Set();
  if (rutas.etiquetas) {
    for (const l of lineas(rutas.etiquetas)) {
      const [id, etiqueta] = l.split('\t');
      if (ETIQUETAS_DUDOSAS.test(etiqueta ?? '')) marcadas.add(Number(id));
    }
  }
  const ids = [];
  for (const l of lineas(rutas.detallado)) {
    const partes = l.split('\t');
    if (partes.length < 4 || partes[1] !== iso) continue;
    const id = Number(partes[0]);
    if (Number.isInteger(id) && id >= 1 && !dudosas.has(id) && !marcadas.has(id)) ids.push(id);
  }
  return Uint32Array.from(ids).sort();
}

// Export de un idioma. `rutas` = {detallado, base?, cc0?, etiquetas?, niveles?}. Devuelve las frases con su origen
// (`original`), el nivel declarado del autor y la licencia; sin las dudosas.
export function* leerFrases(rutas, iso, { dudosas = new Set(), contar = () => {} } = {}) {
  const origen = new Map(); // id -> id de la frase de la que se tradujo (0 = original; null = desconocido)
  if (rutas.base) {
    for (const l of lineas(rutas.base)) {
      const [id, base] = l.split('\t');
      origen.set(Number(id), /^[0-9]{1,16}$/.test(base ?? '') ? Number(base) : null);
    }
  }
  const cc0 = new Set();
  if (rutas.cc0) for (const l of lineas(rutas.cc0)) cc0.add(Number(l.slice(0, l.indexOf('\t'))));
  const marcadas = new Set();
  if (rutas.etiquetas) {
    for (const l of lineas(rutas.etiquetas)) {
      const [id, etiqueta] = l.split('\t');
      if (ETIQUETAS_DUDOSAS.test(etiqueta ?? '')) marcadas.add(Number(id));
    }
  }
  const niveles = new Map();
  if (rutas.niveles) {
    for (const l of lineas(rutas.niveles)) {
      const [lang, nivel, usuario] = l.split('\t');
      if (lang === iso) niveles.set(campo(usuario), Number(campo(nivel)));
    }
  }
  for (const l of lineas(rutas.detallado)) {
    const partes = l.split('\t');
    if (partes.length < 4 || partes[1] !== iso) continue;
    const id = Number(partes[0]);
    if (!Number.isInteger(id) || id < 1) continue;
    contar('leidas');
    if (dudosas.has(id) || marcadas.has(id)) {
      contar('dudosas');
      continue;
    }
    const autor = campo(partes[3]);
    if (autor === null || !AUTOR_VALIDO.test(autor)) {
      contar('sin autor');
      continue;
    }
    yield { id, texto: campo(partes[2]) ?? '', autor, original: origen.get(id) === 0, base: origen.get(id) ?? null, nativo: niveles.get(autor) === NIVEL_NATIVO, cc0: cc0.has(id) };
  }
}

// 1: original de autor nativo; 2: original; 3: traducción de autor nativo; 4: el resto.
export const nivelDe = (f) => (f.original ? (f.nativo ? 1 : 2) : f.nativo ? 3 : 4);

// ---------- Fragmentos ----------

const SIN_ESPACIO_ENTRE_FRASES = new Set(['Hans', 'Hant', 'Jpan']);
export const unirFrases = (frases, alfabeto) => frases.map((f) => f.texto).join(SIN_ESPACIO_ENTRE_FRASES.has(alfabeto) ? '' : ' ');

// Orden barajado pero estable.
const orden = (a, b) => a.h - b.h || a.id - b.id;

// Fragmentos en tres fases (18d.3.3). Ninguna frase entra en dos fragmentos. Por niveles: primero los mejores.
//  1. Traducibles completos (frases con `esCompleta`; traducción con `traducir`, que debe dar todas las lenguas aplicables): 1a de
//     100 a 250 grafemas y hasta 5 frases; 1b (rescate) de 60 a 99 grafemas.
//  2. El resto, de 100 a 250 grafemas y hasta 3 frases del mismo autor y nivel, con la traducción que tenga cada lengua
//     (`traducirPorLengua`, nunca descarta por la traducción).
//  3. Si hay menos de MIN_FRASES, grupos de autores distintos con las reglas de la fase 2.
// `cabeFicha(grupo)` dice si la ficha del grupo cabe en su bloque. Cada fragmento lleva `fase` (1 a 4 según 1a, 1b, 2 y 3).
export function fragmentosDeFrases(frases, max = MAX_FRAGMENTOS, { traducir = null, traducirPorLengua = null, cabeFicha = () => true, contar = () => {} } = {}) {
  const salida = [];
  const usadas = new Set();
  const vistos = new Set();
  const listas = frases.map((f) => ({ ...f, h: semillaDe(String(f.id)) })).sort((a, b) => a.nivel - b.nivel || orden(a, b));
  const largo = (f) => (f.g ??= contarGrafemas(f.texto));
  const grafemas = (grupo) => (grupo.length === 1 ? largo(grupo[0]) : contarGrafemas(unirFrases(grupo, grupo[0].alfabeto)));
  const completa = (f) => Boolean(f.cand) && Object.values(f.cand).every((c) => c === null || c.length > 0);
  // Intenta emitir un grupo; devuelve null si sale o el motivo por el que no ('texto', 'traduccion', 'ficha').
  const emitir = (grupo, { fase, minimo, traduccion }) => {
    const alfabeto = grupo[0].alfabeto;
    const texto = unirFrases(grupo, alfabeto);
    const n = contarGrafemas(texto);
    if (n > 250) return 'largo';
    if (n < minimo || !textoMensajeValido(texto) || vistos.has(texto)) return 'texto';
    let traducciones;
    if (traduccion === 'completa') {
      traducciones = traducir(grupo);
      if (traducciones === null) return 'traduccion';
    } else if (traduccion === 'lengua') traducciones = traducirPorLengua(grupo);
    if (!cabeFicha(grupo)) {
      contar('ficha', grupo.map((f) => f.id).join('+'));
      return 'ficha';
    }
    for (const f of grupo) usadas.add(f.id);
    vistos.add(texto);
    salida.push({
      id: grupo.map((f) => f.id).join('+'),
      u: 'tatoeba',
      art: Math.max(...grupo.map((f) => f.nivel)),
      fase,
      frases: grupo.map((f) => ({ id: f.id, autor: f.autor, cc0: f.cc0, texto: f.texto })),
      ...(traducciones === undefined ? {} : { traducciones }),
      texto,
      grafemas: n,
      alfabeto
    });
    return null;
  };
  const llena = () => salida.length >= max;
  const sueltas = (nivel, { pool, desde, hasta, fase, traduccion }) => {
    for (const f of listas) {
      if (llena()) return;
      if (f.nivel !== nivel || usadas.has(f.id) || !pool(f)) continue;
      const n = largo(f);
      if (n >= desde && n <= hasta) emitir([f], { fase, minimo: desde, traduccion });
    }
  };
  // Grupos dentro de cada clave: se toman seguidas en el orden barajado hasta llegar al mínimo (máximo `maxFrases`).
  const agrupar = (nivel, clave, { pool, minimo, maxFrases, fase, traduccion }) => {
    const porClave = new Map();
    for (const f of listas) {
      if (llena()) return;
      if (f.nivel !== nivel || usadas.has(f.id) || !pool(f)) continue;
      const k = clave(f);
      const grupo = porClave.get(k) ?? [];
      grupo.push(f);
      porClave.set(k, grupo);
      if (grupo.length >= 2 && grafemas(grupo) >= minimo) {
        const fallo = emitir(grupo, { fase, minimo, traduccion });
        if (fallo === null) grupo.length = 0;
        else if (fallo === 'traduccion') grupo.splice(grupo.reduce((m, x, i) => ((x.peso ?? 0) >= (grupo[m].peso ?? 0) ? i : m), 0), 1);
        else grupo.pop();
      } else if (grupo.length === maxFrases) {
        grupo.splice(grupo.indexOf(grupo.reduce((a, b) => (largo(a) <= largo(b) ? a : b))), 1);
      }
    }
  };
  const niveles = [...new Set(listas.map((f) => f.nivel))].sort();
  const autorYAlfabeto = (f) => `${f.autor}|${f.alfabeto}`;
  if (traducir) {
    const pool = (f) => completa(f);
    for (const nivel of niveles) {
      sueltas(nivel, { pool, desde: FRAGMENTO_MIN, hasta: FRAGMENTO_MAX, fase: 1, traduccion: 'completa' });
      agrupar(nivel, autorYAlfabeto, { pool, minimo: FRAGMENTO_MIN, maxFrases: TRADUCIBLE_FRASES_MAX, fase: 1, traduccion: 'completa' });
    }
    for (const nivel of niveles) {
      sueltas(nivel, { pool, desde: TRADUCIBLE_MIN, hasta: FRAGMENTO_MIN - 1, fase: 2, traduccion: 'completa' });
      agrupar(nivel, autorYAlfabeto, { pool, minimo: TRADUCIBLE_MIN, maxFrases: TRADUCIBLE_FRASES_MAX, fase: 2, traduccion: 'completa' });
    }
  }
  const resto = traducirPorLengua ? 'lengua' : null;
  const siempre = () => true;
  for (const nivel of niveles) {
    sueltas(nivel, { pool: siempre, desde: FRAGMENTO_MIN, hasta: FRAGMENTO_MAX, fase: 3, traduccion: resto });
    agrupar(nivel, autorYAlfabeto, { pool: siempre, minimo: FRAGMENTO_MIN, maxFrases: FRASES_MAX, fase: 3, traduccion: resto });
  }
  if (salida.length < MIN_FRASES) for (const nivel of niveles) agrupar(nivel, (f) => f.alfabeto, { pool: siempre, minimo: FRAGMENTO_MIN, maxFrases: FRASES_MAX, fase: 4, traduccion: resto });
  return salida;
}

// Frases para el modelo de n-gramas: hasta MAX_CORPUS por alfabeto, barajadas de forma estable.
export function corpusDeFrases(frases, max = MAX_CORPUS) {
  const porAlfabeto = new Map();
  for (const f of frases) {
    if (!porAlfabeto.has(f.alfabeto)) porAlfabeto.set(f.alfabeto, []);
    porAlfabeto.get(f.alfabeto).push({ id: f.id, texto: f.texto, h: semillaDe(`corpus${f.id}`) });
  }
  return [...porAlfabeto].map(([alfabeto, lista]) => ({
    u: 'tatoeba',
    alfabeto,
    parrafos: lista
      .sort(orden)
      .slice(0, max)
      .map((f) => f.texto)
  }));
}

// ---------- Filtros ----------

// Escrituras sin signo de fin de frase obligatorio.
const SIN_SIGNO = new Set(['Thai', 'Laoo', 'Khmr', 'Mymr', 'Tibt']);
export const RARO = /[\p{Cc}�\[\]{}<>_*|]/u;

export const limpiarFrase = (t) => t.replace(/\ufeff/g, '').replace(/[\s\u0085\u2028\u2029]+/g, ' ').trim().normalize('NFC');

// Lo que en Tatoeba no es una frase de prosa: rayas de separación, listas numeradas, glosas en mayúsculas.
const SEPARADORES = /[-:=~#]{3}|\.{4}/;
const ENUMERADO = /(?:^|\s)\p{N}{1,2}[.)](?=\s)/gu;
export function noEsProsa(texto) {
  if (SEPARADORES.test(texto) || (texto.match(ENUMERADO)?.length ?? 0) >= 2 || !parentesisEnOrden(texto)) return true;
  const mayusculas = texto.match(/\p{Lu}/gu)?.length ?? 0;
  return mayusculas > 8 && mayusculas > (texto.match(/\p{Ll}/gu)?.length ?? 0) && /\p{Ll}|[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}]/u.test(texto);
}

// Frases utilizables de un idioma, con su escritura y su nivel. `cubre(alfabeto, texto)` = la fuente lo tiene entero;
// `delata(texto)` = URL o nombre del idioma o de sus países; `todas(alfabeto, texto)` recibe cada frase leída, para la
// comprobación de coincidencias de los inventados.
export function frasesUtiles(frases, { iso, cubre = () => true, delata = () => false, contar = () => {}, todas = null }) {
  const salida = [];
  const vistas = new Set();
  for (const f of frases) {
    const texto = limpiarFrase(f.texto);
    const alfabeto = texto === '' ? null : escrituraDeFrase(texto, iso, ESCRITURAS);
    if (alfabeto === null) {
      contar('escritura');
      continue;
    }
    todas?.(alfabeto, texto);
    const completa = SIN_SIGNO.has(alfabeto) ? !FIN_CORTADO.test(texto) : FIN_COMPLETO.test(texto);
    if (!completa || INICIO_MALO.test(texto) || minusculaInicial(texto) || RARO.test(texto) || noEsProsa(texto)) contar('forma');
    else if (texto.length > 250 && contarGrafemas(texto) > 250) contar('larga');
    else if (delata(texto)) contar('delata');
    else if (vistas.has(texto)) contar('repetida');
    else if (!cubre(alfabeto, texto)) contar('sin fuente');
    else {
      vistas.add(texto);
      salida.push({ id: f.id, texto, autor: f.autor, cc0: f.cc0, nivel: nivelDe(f), alfabeto, base: f.base ?? null });
    }
  }
  return salida;
}
