// Mensaje interceptado: banco privado de idiomas (spec 17.3 y 17.5.2) [D-323, D-326, D-327, D-335].
// Puro salvo lo que recibe: el índice, los artículos, CLDR, Glottolog, los países del mapa, los ajustes y la cobertura
// de las fuentes entran como argumentos, para poder probarlo con miniaturas.
import { contarGrafemas, textoMensajeValido } from '../js/mensaje.js';
import { extraerArticulos, UMBRAL_STAGE, limpiarTexto } from './mensajes-fuentes.mjs';
import { FUENTES_NOTO, textoCubierto } from './mensajes-fuentes-noto.mjs';

export const UMBRAL_PAIS = 20;
export const RADIO_KM = 250;
export const MIN_FRAGMENTOS = 3;
export const DIFICULTADES = Object.freeze(['facil', 'media', 'dificil']);

// Solo traducciones que están en el sitio de OHCHR (atributo `ohchr` del índice): son las que cubre su permiso de
// reproducción con enlace. Ver DP-171.
export const SOLO_OHCHR = true;
// Traducciones cuya nota propia pone restricciones (17.10).
export const TRADUCCIONES_RESTRINGIDAS = Object.freeze({ yrk: 'su nota dice que la edición es no comercial' });
const NO_SON_LENGUAS = new Set(['und', 'zxx', 'mis', 'mul']);
// Lenguas construidas: no se hablan en ningún lugar, así que no hay punto del mapa justo (DP-172).
export const CONSTRUIDAS = new Set(['epo', 'ido', 'ina', 'ile', 'vol', 'jbo', 'tlh']);

// ---------- Grupos (macrolenguas ISO 639-3) [DP-161] ----------

const lista = (s) => s.split(' ');
export const MACROLENGUAS = Object.freeze({
  aka: lista('fat twi'),
  ara: lista('aao abh abv acm acq acw acx acy adf aeb aec afb apc apd arb arq ars ary arz auz avl ayh ayl ayn ayp pga shu ssh'),
  aym: lista('ayc ayr'),
  aze: lista('azb azj'),
  bik: lista('bcl bln bto cts fbl lbl rbl ubl'),
  cre: lista('crj crk crl crm csw cwd'),
  est: lista('ekk vro'),
  fas: lista('pes prs'),
  ful: lista('ffm fub fuc fue fuf fuh fui fuq fuv'),
  grn: lista('gnw gug gui gun nhd'),
  hbs: lista('bos cnr hrv srp'),
  hmn: lista('cqd hea hma hmc hmd hme hmg hmh hmi hmj hml hmm hmp hmq hms hmw hmy hmz hnj hrm huj mmr muq mww sfm'),
  iku: lista('ike ikt'),
  kau: lista('kby knc krt'),
  kok: lista('gom knn'),
  kom: lista('koi kpv'),
  kon: lista('kng kwy ldi'),
  kpe: lista('gkp xpe'),
  kur: lista('ckb kmr sdh'),
  lav: lista('ltg lvs'),
  man: lista('emk mku mlq mnk msc mwk myq'),
  mlg: lista('bhr bjq bmm bzc msh plt skg tdx tkg txy xmv xmw'),
  mon: lista('khk mvf'),
  msa: lista('bjn btj bve bvu coa dup hji ind jak jax kvb kvr kxd lce lcf liw max meo mfa mfb min mly mqg msi mui orn ors pel pse tmw urk vkk vkt xmm zlm zmi zsm'),
  nep: lista('dty npi'),
  nor: lista('nno nob'),
  oji: lista('ciw ojb ojc ojg ojs ojw otw'),
  ori: lista('ory spv'),
  orm: lista('gax gaz hae orc'),
  pus: lista('pbt pbu pst'),
  que: lista('cqu qub qud quf qug quh quk qul qup qur qus quw qux quy quz qva qvc qve qvh qvi qvj qvl qvm qvn qvo qvp qvs qvw qvz qwa qwc qwh qws qxa qxc qxh qxl qxn qxo qxp qxr qxt qxu qxw'),
  sqi: lista('aae aat aln als'),
  srd: lista('sdn src sro'),
  swa: lista('swc swh'),
  tmh: lista('taq thv thz ttq'),
  uzb: lista('uzn uzs'),
  yid: lista('ydd yih'),
  zap: lista('zab zac zad zae zaf zai zam zao zar zas zat zav zaw zax zca zoo zpa zpb zpc zpd zpe zpf zpg zph zpi zpj zpk zpl zpm zpn zpo zpp zpq zpr zps zpt zpu zpv zpw zpx zpy zpz ztg ztn ztp ztq zts ztt ztu ztx zty'),
  zha: lista('zch zeh zgb zgm zgn zhd zhn zlj zln zlq zqe zyb zyg zyj zyn zzj'),
  zho: lista('cdo cjy cmn cnp cpx csp czh czo gan hak hsn lzh mnp nan wuu yue'),
  zza: lista('diq kiu')
});

const MACRO_DE = new Map(Object.entries(MACROLENGUAS).flatMap(([macro, miembros]) => miembros.map((m) => [m, macro])));

export const grupoDe = (iso) => MACRO_DE.get(iso) ?? iso;

// ---------- CLDR ----------

const base = (codigo) => codigo.split(/[-_]/)[0];

export function codigoCldr(iso, alias) {
  return base(alias.get(iso)?.destino ?? iso);
}

// Porcentaje de un idioma en un territorio: el mayor entre sus variantes de escritura (zh, zh_Hant...).
function porcentaje(lenguas, codigo) {
  let max = null;
  for (const [k, v] of lenguas) if (base(k) === codigo && (max === null || v > max)) max = v;
  return max;
}

// {paises (>= 20 %), hablantes, codigo, macrolengua}
export function datosCldr(iso, { territorios, alias }) {
  let codigo = codigoCldr(iso, alias);
  let macrolengua = alias.get(iso)?.motivo === 'macrolanguage';
  const hay = (c) => [...territorios.values()].some((t) => porcentaje(t.lenguas, c) !== null);
  if (!hay(codigo) && MACRO_DE.has(iso)) {
    const deMacro = codigoCldr(MACRO_DE.get(iso), alias);
    if (hay(deMacro)) {
      codigo = deMacro;
      macrolengua = true;
    }
  }
  const paises = [];
  let hablantes = 0;
  for (const [territorio, t] of territorios) {
    const pct = porcentaje(t.lenguas, codigo);
    if (pct === null) continue;
    hablantes += (t.poblacion * pct) / 100;
    if (pct >= UMBRAL_PAIS) paises.push(territorio);
  }
  return { codigo, paises: paises.sort(), hablantes: Math.round(hablantes), macrolengua };
}

// ---------- Nombres ----------

// Código con el que pedir el nombre: el de la macrolengua solo si CLDR identifica así el idioma (arb -> ar); un alias
// con región (prs -> fa-AF, cnr -> sr-ME) o un préstamo de datos de la macrolengua no cambian su nombre.
export function codigoNombre(iso, alias) {
  const a = alias.get(iso);
  if (!a || (a.motivo !== 'macrolanguage' && /[-_]/.test(a.destino))) return iso;
  return base(a.destino);
}

let visores = null;

export function nombreDe(codigo, glottolog) {
  visores ??= Object.fromEntries(['en', 'es'].map((i) => [i, new Intl.DisplayNames([i], { type: 'language', fallback: 'none' })]));
  const nombre = {};
  let sinTraducir = false;
  for (const i of ['en', 'es']) {
    let v;
    try {
      v = visores[i].of(codigo);
    } catch {
      v = undefined;
    }
    if (!v || v === codigo) {
      v = glottolog?.nombre;
      sinTraducir = true;
    }
    nombre[i] = v ? String(v).slice(0, 60) : null;
  }
  return { nombre, sinTraducir };
}

// ---------- Alfabetos ----------

const ESCRITURAS = Object.entries({
  Latin: 'Latn',
  Cyrillic: 'Cyrl',
  Greek: 'Grek',
  Arabic: 'Arab',
  Hebrew: 'Hebr',
  Devanagari: 'Deva',
  Bengali: 'Beng',
  Gurmukhi: 'Guru',
  Gujarati: 'Gujr',
  Oriya: 'Orya',
  Tamil: 'Taml',
  Telugu: 'Telu',
  Kannada: 'Knda',
  Malayalam: 'Mlym',
  Sinhala: 'Sinh',
  Thai: 'Thai',
  Lao: 'Laoo',
  Khmer: 'Khmr',
  Myanmar: 'Mymr',
  Georgian: 'Geor',
  Armenian: 'Armn',
  Ethiopic: 'Ethi',
  Tibetan: 'Tibt',
  Cherokee: 'Cher',
  Canadian_Aboriginal: 'Cans',
  Thaana: 'Thaa',
  Tifinagh: 'Tfng',
  Vai: 'Vaii',
  Nko: 'Nkoo',
  Mongolian: 'Mong',
  Yi: 'Yiii',
  Syriac: 'Syrc',
  Adlam: 'Adlm',
  Javanese: 'Java',
  Tai_Tham: 'Lana',
  Tai_Viet: 'Tavt',
  Chakma: 'Cakm',
  Grantha: 'Gran',
  Sundanese: 'Sund',
  Buginese: 'Bugi',
  Balinese: 'Bali',
  Ol_Chiki: 'Olck',
  Meetei_Mayek: 'Mtei',
  Han: 'Hani',
  Hiragana: 'Hira',
  Katakana: 'Kana',
  Hangul: 'Hang'
}).map(([nombre, codigo]) => [new RegExp(`\\p{Script=${nombre}}`, 'u'), codigo]);

export const CJK = Object.freeze(['Hans', 'Hant', 'Jpan', 'Kore']);

export function alfabetoDe(texto, { bcp47 = '', alfabeto = '' } = {}) {
  const cuenta = new Map();
  for (const [c] of texto.matchAll(/\p{L}/gu)) {
    const codigo = ESCRITURAS.find(([re]) => re.test(c))?.[1];
    if (codigo) cuenta.set(codigo, (cuenta.get(codigo) ?? 0) + 1);
  }
  const mayor = [...cuenta].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  if (!['Hani', 'Hira', 'Kana', 'Hang'].includes(mayor)) return mayor;
  if (alfabeto === 'Jpan' || bcp47.startsWith('ja')) return 'Jpan';
  if (mayor === 'Hang' || alfabeto === 'Kore' || bcp47.startsWith('ko')) return 'Kore';
  if (alfabeto === 'Hans' || bcp47.includes('Hans')) return 'Hans';
  if (alfabeto === 'Hant' || bcp47.includes('Hant')) return 'Hant';
  return 'Hans';
}

// ---------- Fragmentos [D-335] ----------

// El tigriña cierra la frase con dos separadores etíopes (፡፡), que Unicode no cuenta como signo de fin de frase.
const TERMINADOR = /\p{Sentence_Terminal}|፡፡/u;
// Para Unicode la coma birmana (၊) termina frase; aquí no.
export const FIN_COMPLETO = /(?:(?!၊)\p{Sentence_Terminal}|፡፡)[\p{Pe}\p{Pf}"'”’]*$/u;
// También la coma birmana y los separadores de sílaba o palabra del tibetano y del etíope.
export const FIN_CORTADO = /[,;:\-–—(\[«“、，；：፣፤፥፦፡၊་༌،؛]$/u;
const INICIO_MALO = /^(?:[ๆฯໆ\p{M}]|\p{N}|[(\[.,;:)\]-]|\p{L}[).]\s)/u;
// El georgiano corriente (mjedruli) es \p{Ll} en Unicode, pero no tiene mayúscula inicial de frase.
const minusculaInicial = (t) => /^\p{Ll}/u.test(t) && !/^\p{Script=Georgian}/u.test(t);

let porFrases = null;

// Frases de un párrafo. Con `porEspacios` (escrituras sin signo de fin de frase) los cortes van en los espacios.
export function frases(parrafo, porEspacios = false) {
  if (porEspacios) return parrafo.split(' ').map((s, k, t) => (k < t.length - 1 ? `${s} ` : s));
  porFrases ??= new Intl.Segmenter('und', { granularity: 'sentence' });
  const salida = [];
  for (const { segment } of porFrases.segment(parrafo)) {
    // Un corte antes de una minúscula es una abreviatura, no un fin de frase.
    if (salida.length > 0 && minusculaInicial(segment)) salida[salida.length - 1] += segment;
    else salida.push(...segment.split(/(?<=፡፡)/));
  }
  return salida;
}

export const sinSignos = (parrafos) => parrafos.filter((p) => TERMINADOR.test(p)).length < parrafos.length * 0.2;

// Todas las series de frases completas consecutivas de cada párrafo que miden entre 100 y 250 grafemas.
export function fragmentosDe(u, articulos, cubre = () => true) {
  const porEspacios = sinSignos(articulos.flatMap((a) => a.parrafos));
  // Si casi todos los párrafos acaban en signo de fin de frase, uno que no lo lleve está cortado; si no, el final de
  // párrafo cuenta como final de frase.
  const todos = articulos.flatMap((a) => a.parrafos);
  const exigirFin = todos.filter((p) => FIN_COMPLETO.test(p)).length >= todos.length * 0.8;
  const salida = [];
  const vistos = new Set();
  for (const { art, parrafos } of articulos) {
    let k = 0;
    for (const parrafo of parrafos) {
      const trozos = frases(parrafo, porEspacios);
      for (let i = 0; i < trozos.length; i++) {
        let acumulado = '';
        for (let j = i; j < trozos.length; j++) {
          acumulado += trozos[j];
          const texto = acumulado.trim();
          const n = contarGrafemas(texto);
          if (n > 250) break;
          if (n < 100 || vistos.has(texto)) continue;
          const completo = porEspacios ? !FIN_CORTADO.test(texto) : FIN_COMPLETO.test(texto) || (!exigirFin && j === trozos.length - 1 && !FIN_CORTADO.test(texto));
          if (!completo || INICIO_MALO.test(texto) || minusculaInicial(texto) || /[\p{Cc}�\[\]{}<>_*|]/u.test(texto)) continue;
          if (!textoMensajeValido(texto) || !cubre(texto)) continue;
          vistos.add(texto);
          salida.push({ id: `${u}-${art}-${++k}`, u, art, texto, grafemas: n });
        }
      }
    }
  }
  return salida;
}

// ---------- Dificultad [D-327] ----------

export function dificultadDe(hablantes, alfabeto) {
  const h = hablantes >= 1e8 ? 0 : hablantes >= 2e7 ? 1 : hablantes >= 2e6 ? 2 : hablantes >= 2e5 ? 3 : 4;
  const a = ['Latn', 'Cyrl', 'Grek', 'Arab', 'Hebr', 'Hans', 'Hant', 'Jpan', 'Kore'].includes(alfabeto)
    ? 0
    : ['Deva', 'Beng', 'Thai', 'Geor', 'Armn', 'Ethi'].includes(alfabeto)
      ? 1
      : 2;
  return h + a <= 1 ? 'facil' : h + a <= 3 ? 'media' : 'dificil';
}

// ---------- ajustes.json ----------

const CLAVES_AJUSTE = ['dificultad', 'radio_km', 'circulos_extra', 'nombre', 'excluido', 'motivo'];
const esObjeto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const circulo = (c) =>
  Array.isArray(c) && c.length === 3 && Number.isFinite(c[0]) && Math.abs(c[0]) <= 90 && Number.isFinite(c[1]) && Math.abs(c[1]) <= 180 && Number.isInteger(c[2]) && c[2] >= 1 && c[2] <= 2000;

export function comprobarAjustes(ajustes) {
  if (!esObjeto(ajustes)) throw new Error('ajustes.json debe ser un objeto {iso: {...}}.');
  for (const [iso, a] of Object.entries(ajustes)) {
    const mal = (que) => {
      throw new Error(`ajustes.json: ${iso}: ${que}.`);
    };
    if (!/^[a-z]{3}$/.test(iso) || !esObjeto(a)) mal('entrada no válida');
    for (const k of Object.keys(a)) if (!CLAVES_AJUSTE.includes(k)) mal(`campo desconocido "${k}"`);
    if (a.dificultad !== undefined && !DIFICULTADES.includes(a.dificultad)) mal('dificultad debe ser facil, media o dificil');
    if (a.radio_km !== undefined && !(Number.isInteger(a.radio_km) && a.radio_km >= 1 && a.radio_km <= 2000)) mal('radio_km debe ser un entero de 1 a 2000');
    if (a.circulos_extra !== undefined && !(Array.isArray(a.circulos_extra) && a.circulos_extra.length <= 2 && a.circulos_extra.every(circulo))) mal('circulos_extra: hasta 2 círculos [lat, lon, radioKm]');
    if (a.nombre !== undefined && !(esObjeto(a.nombre) && ['en', 'es'].every((i) => typeof a.nombre[i] === 'string' && a.nombre[i].length > 0 && a.nombre[i].length <= 60))) mal('nombre debe ser {en, es}');
    if (a.excluido !== undefined && typeof a.excluido !== 'boolean') mal('excluido debe ser true o false');
  }
  return ajustes;
}

// ---------- Banco ----------

export const MOTIVOS = Object.freeze({
  permiso: 'sin traducción publicada por OHCHR',
  restringida: 'traducción con restricciones',
  zona: 'sin zona en el mapa',
  fragmentos: `menos de ${MIN_FRAGMENTOS} fragmentos válidos`,
  nombre: 'sin nombre',
  fuente: 'sin fuente Noto para su alfabeto',
  construida: 'lengua construida',
  excluido: 'excluido en ajustes.json'
});

const redondear = (x) => Math.round(x * 100) / 100;

const VARIEDAD_NUMERADA = /^\d{3}$/;

// `fuentes` = {cubre(alfabeto, texto)}; `leerUdhr(f)` = XML de la traducción; `paisesMapa` = Set de códigos.
export function construirBanco({ indice, leerUdhr, territorios, alias, glottolog, paisesMapa, ajustes = {}, fuentes, anterior = null, fecha, manifiesto = '' }) {
  comprobarAjustes(ajustes);
  const porIso = new Map();
  for (const e of indice) {
    if (e.stage < UMBRAL_STAGE || NO_SON_LENGUAS.has(e.iso)) continue;
    if (!porIso.has(e.iso)) porIso.set(e.iso, []);
    porIso.get(e.iso).push(e);
  }
  const idiomas = {};
  for (const iso of [...porIso.keys()].sort()) {
    const ajuste = ajustes[iso] ?? {};
    const todas = porIso.get(iso);
    // Los ficheros numerados de la UDHR (068, francés welche; 062, chimwiini como suajili) son variedades que no
    // representan al idioma: solo cuentan si no hay otra traducción de ese ISO.
    const conNombre = todas.filter((e) => !VARIEDAD_NUMERADA.test(e.f));
    const permitidas = (conNombre.length > 0 ? conNombre : todas).filter(
      (e) => (!SOLO_OHCHR || e.ohchr !== '') && !Object.hasOwn(TRADUCCIONES_RESTRINGIDAS, e.f)
    );
    const motivos = [];
    const avisos = [];
    if (permitidas.length === 0) motivos.push(todas.some((e) => Object.hasOwn(TRADUCCIONES_RESTRINGIDAS, e.f)) ? MOTIVOS.restringida : MOTIVOS.permiso);

    const corpus = [];
    const fragmentos = [];
    const vistos = new Set();
    for (const e of permitidas) {
      const articulos = extraerArticulos(leerUdhr(e.f));
      const parrafos = articulos.flatMap((a) => a.parrafos.map(limpiarTexto));
      const alfabeto = alfabetoDe(parrafos.join(' '), e);
      if (alfabeto === null) continue;
      corpus.push({ u: e.f, alfabeto, parrafos });
      if (!FUENTES_NOTO[alfabeto]) continue;
      for (const f of fragmentosDe(e.f, articulos, (t) => fuentes.cubre(alfabeto, t))) {
        if (vistos.has(f.texto)) continue;
        vistos.add(f.texto);
        fragmentos.push({ ...f, alfabeto });
      }
    }
    // Alfabeto del idioma: el que más fragmentos reúne (o, sin fragmentos, el de su primera traducción).
    const cuenta = new Map();
    for (const f of fragmentos) cuenta.set(f.alfabeto, (cuenta.get(f.alfabeto) ?? 0) + 1);
    const alfabeto = [...cuenta].sort((a, b) => b[1] - a[1])[0]?.[0] ?? corpus[0]?.alfabeto ?? todas[0].alfabeto;

    const cldr = datosCldr(iso, { territorios, alias });
    const g = glottolog.get(iso);
    const paises = cldr.paises.filter((c) => paisesMapa.has(c));
    const sinGeometria = cldr.paises.filter((c) => !paisesMapa.has(c));
    if (sinGeometria.length > 0) avisos.push(`territorios sin geometría descartados: ${sinGeometria.join(', ')}`);
    if (cldr.macrolengua) avisos.push(`datos de CLDR de la macrolengua "${cldr.codigo}"`);
    const circulos = [];
    if (g && g.lat !== null) circulos.push([redondear(g.lat), redondear(g.lon), ajuste.radio_km ?? RADIO_KM]);
    for (const c of ajuste.circulos_extra ?? []) circulos.push([redondear(c[0]), redondear(c[1]), c[2]]);

    const automatico = nombreDe(codigoNombre(iso, alias), g);
    const nombre = ajuste.nombre ?? automatico.nombre;
    if (!ajuste.nombre && automatico.sinTraducir) avisos.push('nombre sin traducir (el de Glottolog)');

    if (paises.length + circulos.length === 0) motivos.push(MOTIVOS.zona);
    if (permitidas.length > 0 && !corpus.some((c) => FUENTES_NOTO[c.alfabeto])) motivos.push(MOTIVOS.fuente);
    else if (permitidas.length > 0 && fragmentos.length < MIN_FRAGMENTOS) motivos.push(MOTIVOS.fragmentos);
    if (!nombre.en || !nombre.es) motivos.push(MOTIVOS.nombre);
    if (CONSTRUIDAS.has(iso)) motivos.push(MOTIVOS.construida);
    if (ajuste.excluido) motivos.push(ajuste.motivo ? `${MOTIVOS.excluido}: ${ajuste.motivo}` : MOTIVOS.excluido);

    const auto = dificultadDe(cldr.hablantes, alfabeto);
    idiomas[iso] = {
      grupo: grupoDe(iso),
      cldr: cldr.codigo,
      nombre,
      alfabeto,
      fuente: FUENTES_NOTO[alfabeto]?.familia ?? null,
      familia: g?.familia ?? null,
      hablantes: cldr.hablantes,
      paises,
      circulos,
      dificultad_auto: auto,
      dificultad: ajuste.dificultad ?? auto,
      traducciones: permitidas.map((e) => e.f),
      fragmentos,
      corpus,
      avisos,
      elegible: motivos.length === 0,
      motivos
    };
  }
  return { version: 1, creado: fecha, manifiesto, idiomas, usos: anterior?.usos ?? [] };
}

export const elegibles = (banco) => Object.entries(banco.idiomas).filter(([, i]) => i.elegible);

export function gruposPorDificultad(banco) {
  const salida = Object.fromEntries(DIFICULTADES.map((d) => [d, new Set()]));
  for (const [, i] of elegibles(banco)) salida[i.dificultad].add(i.grupo);
  return salida;
}

const contar = (lista) => lista.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map());
const enLinea = (mapa) => [...mapa].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k, v]) => `${k} ${v}`).join(', ');

// Líneas del resumen de --banco: solo recuentos.
export function resumenBanco(banco) {
  const todos = Object.values(banco.idiomas);
  const si = elegibles(banco).map(([, i]) => i);
  const grupos = new Set(si.map((i) => i.grupo));
  const porDif = gruposPorDificultad(banco);
  const P = (d) => porDif[d].size;
  const fraccion = (d) => `${(Math.min(1, P(d) / 60) * 100).toFixed(0)} %`;
  const salida = [
    `Idiomas leídos: ${todos.length}; elegibles: ${si.length} (${grupos.size} grupos).`,
    `Elegibles por dificultad: fácil ${si.filter((i) => i.dificultad === 'facil').length}, media ${si.filter((i) => i.dificultad === 'media').length}, difícil ${si.filter((i) => i.dificultad === 'dificil').length}.`,
    `Grupos elegibles por dificultad: fácil ${P('facil')}, media ${P('media')}, difícil ${P('dificil')}.`,
    `Elegibles por alfabeto: ${enLinea(contar(si.map((i) => i.alfabeto)))}.`,
    `Excluidos: ${todos.length - si.length}.`,
    ...[...contar(todos.flatMap((i) => i.motivos.map((m) => m.split(':')[0])))].sort((a, b) => b[1] - a[1]).map(([m, n]) => `  ${m}: ${n}`),
    `Cupos (regla de 60 números): días con un fácil ${fraccion('facil')}, con un difícil ${fraccion('dificil')}.`
  ];
  if (grupos.size < 180) salida.push(`AVISO: ${grupos.size} grupos elegibles (menos de 180): habrá días con más inventados o sin idiomas.`);
  return salida;
}
