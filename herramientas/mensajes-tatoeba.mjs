// Mensaje interceptado: frases de Tatoeba (spec 17.5.3): lectura de los exports, filtros, fragmentos y corpus.
// Los exports son datos no fiables. Los oficiales ya excluyen las frases sin licencia y las no aprobadas
// (weekly_exports.sql: correctness > -1 AND license != ''); la licencia es CC0 1.0 si la frase está en el export CC0 y
// CC BY 2.0 FR en otro caso.
import { contarGrafemas, textoMensajeValido } from '../js/mensaje.js';
import { lineas, campo } from './mensajes-bz2.mjs';
import { ESCRITURAS, FIN_COMPLETO, FIN_CORTADO, INICIO_MALO, minusculaInicial, parentesisEnOrden } from './mensajes-texto.mjs';
import { semillaDe } from './mensajes-azar.mjs';

export const MIN_FRASES = 20;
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

const SIN_ESPACIOS = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}\p{Script=Tibetan}]/u;
const WEB = /https?:|www\.|\S@\S|\.(?:com|org|net|info|edu|gov)(?![\p{L}\p{N}])|tatoeba/iu;
const INICIO_DE_PALABRA = /(?<![\p{L}\p{M}])\p{L}/gu;
const LETRA_EN = /[\p{L}\p{M}]/uy;
const sigueLetra = (t, k) => {
  LETRA_EN.lastIndex = k;
  return LETRA_EN.test(t);
};

// Las lenguas con casos cambian la terminación (Україна, України): a un nombre largo se le quitan una o dos letras.
const raiz = (n) => (n.length >= 7 ? n.slice(0, -2) : n.length === 6 ? n.slice(0, -1) : n);

// Función que dice si un texto delata: URL, correo o alguno de los nombres. Un nombre cuenta al principio de palabra
// (admite desinencias detrás y cambios en las últimas letras) y, si tiene menos de 4 letras, solo como palabra entera; en las escrituras sin espacios,
// en cualquier sitio. Se buscan por la primera letra: con cientos de nombres, una sola expresión sería muy lenta.
export function delatores(nombres) {
  const sueltos = new Set();
  const porLetra = new Map();
  for (const nombre of new Set(nombres)) {
    const n = String(nombre ?? '').replace(/\s*\(.*?\)\s*/g, ' ').trim().toLocaleLowerCase('und');
    if (n.length < 2) continue;
    if (SIN_ESPACIOS.test(n)) sueltos.add(n);
    else {
      const letra = n[0];
      if (!porLetra.has(letra)) porLetra.set(letra, new Set());
      porLetra.get(letra).add(raiz(n));
    }
  }
  const enCualquierSitio = [...sueltos];
  return (texto) => {
    if (WEB.test(texto)) return true;
    const t = texto.toLocaleLowerCase('und');
    if (enCualquierSitio.some((n) => t.includes(n))) return true;
    if (porLetra.size === 0) return false;
    INICIO_DE_PALABRA.lastIndex = 0;
    for (let m = INICIO_DE_PALABRA.exec(t); m !== null; m = INICIO_DE_PALABRA.exec(t)) {
      const candidatos = porLetra.get(t[m.index]);
      if (!candidatos) continue;
      for (const n of candidatos) if (t.startsWith(n, m.index) && (n.length >= 4 || !sigueLetra(t, m.index + n.length))) return true;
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

// Export de un idioma. `rutas` = {detallado, base?, cc0?, etiquetas?, niveles?}. Devuelve las frases con su origen
// (`original`), el nivel declarado del autor y la licencia; sin las dudosas.
export function* leerFrases(rutas, iso, { dudosas = new Set(), contar = () => {} } = {}) {
  const origen = new Map();
  if (rutas.base) {
    for (const l of lineas(rutas.base)) {
      const [id, base] = l.split('\t');
      origen.set(Number(id), base === '0');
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
    yield { id, texto: campo(partes[2]) ?? '', autor, original: origen.get(id) === true, nativo: niveles.get(autor) === NIVEL_NATIVO, cc0: cc0.has(id) };
  }
}

// 1: original de autor nativo; 2: original; 3: traducción de autor nativo; 4: el resto.
export const nivelDe = (f) => (f.original ? (f.nativo ? 1 : 2) : f.nativo ? 3 : 4);

// ---------- Fragmentos ----------

const SIN_ESPACIO_ENTRE_FRASES = new Set(['Hans', 'Hant', 'Jpan']);
export const unirFrases = (frases, alfabeto) => frases.map((f) => f.texto).join(SIN_ESPACIO_ENTRE_FRASES.has(alfabeto) ? '' : ' ');

// Orden barajado pero estable.
const orden = (a, b) => a.h - b.h || a.id - b.id;

// Fragmentos de 100 a 250 grafemas: frases largas sueltas o grupos de 2 o 3 del mismo autor (y, si con eso no salen
// MIN_FRASES, también de autores distintos). Ninguna frase entra en dos fragmentos. Por niveles: primero los mejores.
export function fragmentosDeFrases(frases, max = MAX_FRAGMENTOS) {
  const salida = [];
  const usadas = new Set();
  const listas = frases.map((f) => ({ ...f, h: semillaDe(String(f.id)) })).sort((a, b) => a.nivel - b.nivel || orden(a, b));
  const largo = (f) => (f.g ??= contarGrafemas(f.texto));
  const emitir = (grupo) => {
    const alfabeto = grupo[0].alfabeto;
    const texto = unirFrases(grupo, alfabeto);
    if (!textoMensajeValido(texto)) return false;
    for (const f of grupo) usadas.add(f.id);
    salida.push({
      id: grupo.map((f) => f.id).join('+'),
      u: 'tatoeba',
      art: Math.max(...grupo.map((f) => f.nivel)),
      frases: grupo.map((f) => ({ id: f.id, autor: f.autor, cc0: f.cc0 })),
      texto,
      grafemas: contarGrafemas(texto),
      alfabeto
    });
    return true;
  };
  const sueltas = (nivel) => {
    for (const f of listas) {
      if (salida.length >= max) return;
      if (f.nivel === nivel && !usadas.has(f.id) && f.texto.length >= 100 && largo(f) >= 100) emitir([f]);
    }
  };
  // Grupos dentro de cada clave: se toman seguidas en el orden barajado hasta llegar a 100 grafemas (máximo 3).
  const agrupar = (nivel, clave) => {
    const porClave = new Map();
    for (const f of listas) {
      if (salida.length >= max) return;
      if (f.nivel !== nivel || usadas.has(f.id)) continue;
      const k = clave(f);
      const grupo = porClave.get(k) ?? [];
      grupo.push(f);
      const total = grupo.reduce((s, x) => s + largo(x), 0);
      if (total >= 100 && grupo.length >= 2) {
        if (!emitir(grupo)) grupo.pop();
        else grupo.length = 0;
      } else if (grupo.length === 3) {
        grupo.splice(grupo.indexOf(grupo.reduce((a, b) => (largo(a) <= largo(b) ? a : b))), 1);
      }
      porClave.set(k, grupo);
    }
  };
  const niveles = [...new Set(listas.map((f) => f.nivel))].sort();
  for (const nivel of niveles) {
    sueltas(nivel);
    agrupar(nivel, (f) => `${f.autor}|${f.alfabeto}`);
  }
  if (salida.length < MIN_FRASES) for (const nivel of niveles) agrupar(nivel, (f) => f.alfabeto);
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
const RARO = /[\p{Cc}�\[\]{}<>_*|]/u;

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
      salida.push({ id: f.id, texto, autor: f.autor, cc0: f.cc0, nivel: nivelDe(f), alfabeto });
    }
  }
  return salida;
}
