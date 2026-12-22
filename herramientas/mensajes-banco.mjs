// Mensaje interceptado: banco privado de idiomas (spec 17.3 y 17.5.2) [D-323, D-326, D-327, D-335].
// Puro salvo lo que recibe: el índice, los artículos, CLDR, Glottolog, los países del mapa, los ajustes y la cobertura
// de las fuentes entran como argumentos, para poder probarlo con miniaturas.
import { contarGrafemas, textoMensajeValido } from '../js/mensaje.js';
import { extraerArticulos, UMBRAL_STAGE, limpiarTexto } from './mensajes-fuentes.mjs';
import { FUENTES_NOTO } from './mensajes-fuentes-noto.mjs';
import { paisesDe, porcentaje } from './mensajes-zonas.mjs';
import { nombresQueDelatan } from './mensajes-nombres.mjs';
import { delatores, frasesUtiles, fragmentosDeFrases, MIN_FRASES, MAX_FRAGMENTOS, TRADUCIBLE_MIN, TRADUCIBLE_FRASES_MAX } from './mensajes-tatoeba.mjs';
import { PIVOTES, MAX_SALTOS, TRADUCCION_MAX_GRAFEMAS, traducirFrases, traducirGrupo, traducirGrupoPorLengua, esCompleta, esParcial, tieneCadena, rangoTraduccion } from './mensajes-traduccion.mjs';
import { ESCRITURAS, FIN_COMPLETO, FIN_CORTADO, INICIO_MALO, minusculaInicial } from './mensajes-texto.mjs';

export { FIN_COMPLETO, FIN_CORTADO };

// Números que han de pasar entre dos mensajes del mismo grupo de idiomas [D-341].
export const VENTANA = 45;

// Fuente de los textos. La UDHR queda desactivada hasta tener permiso escrito de la ONU: el código se conserva y solo se
// usa con FUENTE_UDHR = true. Con false, los textos (y los inventados) salen de Tatoeba.
export const FUENTE_UDHR = false;
export { UMBRAL_PAIS } from './mensajes-zonas.mjs';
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

// {paises, hablantes, codigo, macrolengua, origen}. Países: oficial principal o lengua materna >= 20 % (mensajes-zonas).
export function datosCldr(iso, { territorios, alias }) {
  let codigo = codigoCldr(iso, alias);
  let macrolengua = alias.get(iso)?.motivo === 'macrolanguage';
  let prestado = false;
  const hay = (c) => [...territorios.values()].some((t) => porcentaje(t.lenguas, c) !== null);
  if (!hay(codigo) && MACRO_DE.has(iso)) {
    const deMacro = codigoCldr(MACRO_DE.get(iso), alias);
    if (hay(deMacro)) {
      codigo = deMacro;
      macrolengua = true;
      // El miembro principal (suajili, malayo estándar...) sí es la macrolengua a estos efectos.
      prestado = MIEMBRO_PRINCIPAL[MACRO_DE.get(iso)] !== iso;
    }
  }
  let hablantes = 0;
  for (const t of territorios.values()) hablantes += (t.poblacion * (porcentaje(t.lenguas, codigo) ?? 0)) / 100;
  const { principal, materna, origen } = paisesDe(codigo, territorios, { prestado, iso });
  const paises = [...new Set([...principal, ...materna])].sort();
  return { codigo, paises, hablantes: Math.round(hablantes), macrolengua, origen: { principal, materna, tabla: origen } };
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

const delSistema = (idioma, codigo) => {
  visores ??= Object.fromEntries(['en', 'es'].map((i) => [i, new Intl.DisplayNames([i], { type: 'language', fallback: 'none' })]));
  try {
    const v = visores[idioma].of(codigo);
    return v === codigo ? undefined : v;
  } catch {
    return undefined;
  }
};

// Nombres en inglés y en español: los de cldr-localenames (`cldr` = {en: Map, es: Map}; sin él, los de Intl). Si no
// hay nombre en español, sirve el inglés como reserva y se marca con `sinTraducir`.
export function nombreDe(codigos, glottolog, cldr = null) {
  const lista = [...new Set([codigos].flat())];
  const buscar = (idioma) => {
    for (const c of lista) {
      const v = cldr ? cldr[idioma].get(c) : delSistema(idioma, c);
      if (v) return v;
    }
    return null;
  };
  const en = buscar('en') ?? glottolog?.nombre ?? null;
  const es = buscar('es');
  const corto = (v) => (v ? String(v).slice(0, 60) : null);
  return { nombre: { en: corto(en), es: corto(es ?? en) }, sinTraducir: es === null };
}

// ---------- Alfabetos ----------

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

const CLAVES_AJUSTE = ['dificultad', 'radio_km', 'circulos_extra', 'nombre', 'excluido', 'motivo', 'paises'];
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
    if (a.paises !== undefined && !(Array.isArray(a.paises) && a.paises.every((c) => typeof c === 'string' && /^[A-Z]{2}$/.test(c)))) mal('paises debe ser una lista de códigos de país de 2 letras');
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
  excluido: 'excluido en ajustes.json',
  frases: `menos de ${MIN_FRASES} frases utilizables`,
  antigua: 'lengua antigua o clásica',
  sin_origen: 'sin coordenadas de origen (la pista las necesita)'
});

// Lenguas construidas y antiguas o clásicas que Tatoeba tiene y que no se hablan hoy como lengua materna en un lugar.
export const CONSTRUIDAS_TATOEBA = new Set('afh avk bzt dws epo ido igs ile ina isv jbo ldn lfn nov qya sjn tlh tok tzl vol'.split(' '));
export const ANTIGUAS = new Set('ang chg cpi enm frm fro got grc hbo jpa lat lzh non oar ofs orv osp osx ota otk pal phn pli prg san sux syc tmr tpn xqa'.split(' '));
// Macrolenguas sin punto propio en Glottolog: el del miembro principal.
export const MIEMBRO_PRINCIPAL = Object.freeze({ ara: 'arb', aym: 'ayr', aze: 'azj', est: 'ekk', grn: 'gug', kur: 'kmr', mlg: 'plt', mon: 'khk', msa: 'zsm', nah: 'nhe', oji: 'ojg', ori: 'ory', orm: 'gaz', que: 'quz', sqi: 'als', srd: 'sro', swa: 'swh', uzb: 'uzn', yid: 'ydd', zho: 'cmn', zza: 'diq' });

const redondear = (x) => Math.round(x * 100) / 100;

const VARIEDAD_NUMERADA = /^\d{3}$/;

// Zona, nombre y avisos de un idioma (comunes a las dos fuentes de texto).
function fichaDeIdioma(iso, { territorios, alias, glottolog, paisesMapa, ajustes, nombres }) {
  const ajuste = ajustes[iso] ?? {};
  const avisos = [];
  const cldr = datosCldr(iso, { territorios, alias });
  const propio = glottolog.get(iso);
  const miembro = MIEMBRO_PRINCIPAL[iso] ? glottolog.get(MIEMBRO_PRINCIPAL[iso]) : undefined;
  const g = propio && propio.lat !== null ? propio : (miembro ?? propio);
  const candidatos = ajuste.paises ?? cldr.paises;
  const paises = candidatos.filter((c) => paisesMapa.has(c)).sort();
  const sinGeometria = candidatos.filter((c) => !paisesMapa.has(c));
  if (sinGeometria.length > 0) avisos.push(`territorios sin geometría descartados: ${sinGeometria.join(', ')}`);
  if (cldr.macrolengua) avisos.push(`datos de CLDR de la macrolengua "${cldr.codigo}"`);
  if (cldr.origen.tabla === 'ninguno') avisos.push('variedad sin datos propios en CLDR: sin países, solo el círculo');
  const circulos = [];
  if (g && g.lat !== null) circulos.push([redondear(g.lat), redondear(g.lon), ajuste.radio_km ?? RADIO_KM]);
  for (const c of ajuste.circulos_extra ?? []) circulos.push([redondear(c[0]), redondear(c[1]), c[2]]);

  const automatico = nombreDe([codigoNombre(iso, alias), iso], g, nombres);
  const nombre = ajuste.nombre ?? automatico.nombre;
  const sinEs = !ajuste.nombre && automatico.sinTraducir;
  if (sinEs) avisos.push('sin nombre en español en CLDR (se usa el inglés)');
  const origen = { ...cldr.origen, ajustado: ajuste.paises !== undefined };
  return { ajuste, avisos, cldr, g, paises, circulos, nombre, sinEs, origen };
}

function entrada(iso, base, { alfabeto, motivos, extra }) {
  const { ajuste, avisos, cldr, g, paises, circulos, nombre, sinEs, origen } = base;
  if (paises.length + circulos.length === 0) motivos.unshift(MOTIVOS.zona);
  if (!nombre.en || !nombre.es) motivos.push(MOTIVOS.nombre);
  if (CONSTRUIDAS.has(iso) || CONSTRUIDAS_TATOEBA.has(iso)) motivos.push(MOTIVOS.construida);
  if (ANTIGUAS.has(iso) && !FUENTE_UDHR) motivos.push(MOTIVOS.antigua);
  // Sin punto de Glottolog (ni de su miembro principal) no hay origen para la pista (21.3.4, DP-221).
  if (!g || g.lat === null || g.lat === undefined) motivos.push(MOTIVOS.sin_origen);
  if (ajuste.excluido) motivos.push(ajuste.motivo ? `${MOTIVOS.excluido}: ${ajuste.motivo}` : MOTIVOS.excluido);
  const auto = dificultadDe(cldr.hablantes, alfabeto);
  return {
    grupo: grupoDe(iso),
    cldr: cldr.codigo,
    nombre,
    sin_es: sinEs,
    alfabeto,
    fuente: FUENTES_NOTO[alfabeto]?.familia ?? null,
    familia: g?.familia ?? null,
    hablantes: cldr.hablantes,
    paises,
    origen_paises: origen,
    circulos,
    dificultad_auto: auto,
    dificultad: ajuste.dificultad ?? auto,
    ...extra,
    avisos,
    elegible: motivos.length === 0,
    motivos
  };
}

const mayoritario = (fragmentos) => {
  const cuenta = new Map();
  for (const f of fragmentos) cuenta.set(f.alfabeto, (cuenta.get(f.alfabeto) ?? 0) + 1);
  return [...cuenta].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
};

// Fuente UDHR (desactivada, ver FUENTE_UDHR). `fuentes` = {cubre(alfabeto, texto)}; `leerUdhr(f)` = XML de la traducción;
// `paisesMapa` = Set de códigos.
export function construirBanco({ indice, leerUdhr, territorios, alias, glottolog, paisesMapa, ajustes = {}, fuentes, anterior = null, fecha, manifiesto = '', nombres = null }) {
  comprobarAjustes(ajustes);
  const porIso = new Map();
  for (const e of indice) {
    if (e.stage < UMBRAL_STAGE || NO_SON_LENGUAS.has(e.iso)) continue;
    if (!porIso.has(e.iso)) porIso.set(e.iso, []);
    porIso.get(e.iso).push(e);
  }
  const idiomas = {};
  for (const iso of [...porIso.keys()].sort()) {
    const todas = porIso.get(iso);
    // Los ficheros numerados de la UDHR (068, francés welche; 062, chimwiini como suajili) son variedades que no
    // representan al idioma: solo cuentan si no hay otra traducción de ese ISO.
    const conNombre = todas.filter((e) => !VARIEDAD_NUMERADA.test(e.f));
    const permitidas = (conNombre.length > 0 ? conNombre : todas).filter(
      (e) => (!SOLO_OHCHR || e.ohchr !== '') && !Object.hasOwn(TRADUCCIONES_RESTRINGIDAS, e.f)
    );
    const motivos = [];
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
    const alfabeto = mayoritario(fragmentos) ?? corpus[0]?.alfabeto ?? todas[0].alfabeto;
    if (permitidas.length > 0 && !corpus.some((c) => FUENTES_NOTO[c.alfabeto])) motivos.push(MOTIVOS.fuente);
    else if (permitidas.length > 0 && fragmentos.length < MIN_FRAGMENTOS) motivos.push(MOTIVOS.fragmentos);
    const base = fichaDeIdioma(iso, { territorios, alias, glottolog, paisesMapa, ajustes, nombres });
    idiomas[iso] = entrada(iso, base, { alfabeto, motivos, extra: { traducciones: permitidas.map((e) => e.f), fragmentos } });
  }
  return { version: 1, creado: fecha, manifiesto, fuente_textos: 'udhr', idiomas, usos: anterior?.usos ?? [] };
}

// ---------- Banco con Tatoeba ----------

const WEB_REGIONES = new Map();
function nombresDeRegiones(idiomas, paises) {
  const salida = [];
  for (const idioma of idiomas) {
    if (!WEB_REGIONES.has(idioma)) {
      let visor = null;
      try {
        if (Intl.DisplayNames.supportedLocalesOf([idioma]).length > 0) visor = new Intl.DisplayNames([idioma], { type: 'region', fallback: 'none' });
      } catch {
        visor = null;
      }
      WEB_REGIONES.set(idioma, visor);
    }
    const visor = WEB_REGIONES.get(idioma);
    if (visor) for (const c of paises) salida.push(visor.of(c));
  }
  return salida;
}

// Nombres que el propio idioma se da y que Intl no conoce o escribe de otra forma.
const AUTONIMOS = Object.freeze({ zh: ['中文', '汉语', '漢語', '普通话', '中国', '中國'], yue: ['廣東話', '粵語', '广东话', '粤语'], ja: ['日本語', '日本'], ko: ['한국', '우리말'] });

// Nombres que delatan [D-341]: el idioma en todas las lenguas de CLDR (el suyo y el de su macrolengua), su autónimo, el de
// Glottolog y los países donde se habla (zona del banco antes de filtrar por el mapa) en todas las lenguas de CLDR. Una
// variedad con país claro o una gran lengua solo nombra los países de su lista; el resto, también los de Glottolog.
function nombresPropios(iso, base, territorios, indices, alias, gentilicios = null) {
  const codigo = base.cldr.codigo;
  let autonimo = null;
  try {
    if (Intl.DisplayNames.supportedLocalesOf([codigo]).length > 0) autonimo = new Intl.DisplayNames([codigo], { type: 'language', fallback: 'none' }).of(codigo);
  } catch {
    autonimo = null;
  }
  const zona = base.ajuste.paises ?? [...base.origen.principal, ...base.origen.materna];
  const estricta = ['manual', 'variante'].includes(base.origen.tabla) || base.ajuste.paises !== undefined;
  const paises = [...new Set([...zona, ...(estricta ? [] : (base.g?.paises ?? []))])];
  const macro = MACRO_DE.get(iso);
  const codigos = [iso, codigo, codigoNombre(iso, alias), ...(macro ? [macro, codigoCldr(macro, alias)] : [])];
  const propios = [base.nombre.en, base.nombre.es, autonimo, base.g?.nombre, ...(AUTONIMOS[codigo] ?? [])];
  // Idiomas oficiales (también regionales) de los países de la zona.
  const oficiales = [...new Set(paises.flatMap((c) => [...(territorios.get(c)?.oficiales ?? []), ...(territorios.get(c)?.regionales ?? [])].map((o) => o.split('_')[0])))];
  if (indices) return nombresQueDelatan({ indices, codigos, paises, oficiales, gentilicios, extra: propios });
  return [...propios, ...nombresDeRegiones(new Set(['en', 'es', codigo, ...oficiales]), paises)];
}

// `codigos` = códigos ISO 639-3 de Tatoeba; `leerFrases(iso, contar)` = frases (leerFrases de mensajes-tatoeba), o null
// si el idioma no tiene exports; `traduccion` = fuente de traducciones (mensajes-traduccion.mjs, 18c.1). `todas(alfabeto, texto)` recibe cada frase, para la comprobación de coincidencias.
export function construirBancoTatoeba({ codigos, leerFrases, traduccion, territorios, alias, glottolog, paisesMapa, nombres, nombresCldr = null, gentilicios = null, ajustes = {}, fuentes, anterior = null, fecha, manifiesto = '' }) {
  comprobarAjustes(ajustes);
  const idiomas = {};
  const descartes = {};
  const contar = (motivo) => (descartes[motivo] = (descartes[motivo] ?? 0) + 1);
  for (const iso of [...codigos].sort()) {
    if (!/^[a-z]{3}$/.test(iso) || NO_SON_LENGUAS.has(iso)) continue;
    const base = fichaDeIdioma(iso, { territorios, alias, glottolog, paisesMapa, ajustes, nombres });
    const nombresDelatores = nombresPropios(iso, base, territorios, nombresCldr, alias, gentilicios);
    const leidas = leerFrases(iso, contar);
    const utiles = leidas
      ? frasesUtiles(leidas, {
          iso,
          contar,
          delata: delatores(nombresDelatores),
          cubre: (alfabeto, texto) => Boolean(FUENTES_NOTO[alfabeto]) && fuentes.cubre(alfabeto, texto)
        })
      : [];
    // La traducción es opcional (18d): con ella se prefieren los fragmentos traducibles; sin ella, los de siempre.
    const traducida = utiles.length >= MIN_FRASES;
    if (traducida) traducirFrases(utiles, iso, traduccion);
    const largos = new Set();
    const fichas = new Set();
    const largo = (k) => largos.add(k);
    const cabeFicha = (grupo) =>
      Buffer.byteLength(JSON.stringify({ v: 2, t: 0, i: iso, s: grupo.map((f) => [f.id, f.autor, f.cc0 ? 1 : 0]), l: base.nombre, a: grupo[0].alfabeto, p: base.paises, c: base.circulos, x: null, m: null })) <= 1022;
    const crudos = fragmentosDeFrases(utiles, MAX_FRAGMENTOS, {
      traducir: traducida ? (g) => traducirGrupo(g, { largo }) : null,
      traducirPorLengua: traducida ? (g) => traducirGrupoPorLengua(g, { largo }) : null,
      cabeFicha,
      contar: (tipo, id) => tipo === 'ficha' && fichas.add(id)
    });
    const fragmentos = crudos.map((f) => {
      const traducciones = f.traducciones ?? { en: null, es: null };
      return { ...f, traducciones, rango: rangoTraduccion(traducciones, iso) };
    });
    const motivos = [];
    if (utiles.length < MIN_FRASES) motivos.push(MOTIVOS.frases);
    else if (fragmentos.length < MIN_FRAGMENTOS) motivos.push(MOTIVOS.fragmentos);
    const alfabeto = mayoritario(fragmentos) ?? mayoritario(utiles) ?? 'Latn';
    const completas = traducida ? utiles.filter(esCompleta) : [];
    const porRango = [0, 1, 2, 3, 4].map((r) => fragmentos.filter((f) => f.rango === r).length);
    idiomas[iso] = entrada(iso, base, {
      alfabeto,
      motivos,
      extra: {
        frases: utiles.length,
        frases_traducibles: completas.length,
        frases_cadena: completas.filter(tieneCadena).length,
        frases_parciales: traducida ? utiles.filter(esParcial).length : 0,
        fragmentos_largos: largos.size,
        fragmentos_ficha: fichas.size,
        fragmentos_por_rango: porRango,
        fragmentos,
        delata: motivos.length ? [] : nombresDelatores
      }
    });
    for (const f of utiles) {
      delete f.cand;
      delete f.peso;
    }
  }
  return {
    version: 1,
    creado: fecha,
    manifiesto,
    fuente_textos: 'tatoeba',
    traducciones: { pivotes: [...PIVOTES], max_saltos: MAX_SALTOS, max_grafemas: TRADUCCION_MAX_GRAFEMAS, min_traducible: TRADUCIBLE_MIN, frases_traducible: TRADUCIBLE_FRASES_MAX },
    descartes,
    idiomas,
    usos: anterior?.usos ?? []
  };
}

// Elegible = marcado como tal y con origen (primer círculo, el de Glottolog): la pista lo necesita (21.3.4). El filtro de
// los círculos cubre un banco anterior a `sin_origen`.
export const elegibles = (banco) => Object.entries(banco.idiomas).filter(([, i]) => i.elegible && (i.circulos?.length ?? 0) > 0);

export function gruposPorDificultad(banco) {
  const salida = Object.fromEntries(DIFICULTADES.map((d) => [d, new Set()]));
  for (const [, i] of elegibles(banco)) salida[i.dificultad].add(i.grupo);
  return salida;
}

const contar = (lista) => lista.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map());
const enLinea = (mapa) => [...mapa].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k, v]) => `${k} ${v}`).join(', ');

// Resumen de las traducciones (18d.1.2): solo recuentos.
export function resumenTraducciones(banco, nGrupos) {
  if (!banco.traducciones) return [];
  const todos = Object.values(banco.idiomas);
  const suma = (campo) => todos.reduce((n, i) => n + (i[campo] ?? 0), 0);
  const completas = suma('frases_traducibles');
  const cadena = suma('frases_cadena');
  const utilizables = suma('frases');
  const parciales = suma('frases_parciales');
  const q = (d) => `${(Math.min(1, gruposPorDificultad(banco)[d].size / VENTANA) * 100).toFixed(0)} %`;
  const signo = (n) => (n >= 0 ? '+' : '') + n;
  return [
    `Frases utilizables ${utilizables}: completas ${completas} (directas en todas las lenguas aplicables ${completas - cadena}, con alguna cadena ${cadena}), con traducción en una sola lengua ${parciales}, sin ninguna ${utilizables - completas - parciales}.`,
    `Fragmentos descartados por largos: ${suma('fragmentos_largos')}; no producidos por la ficha: ${suma('fragmentos_ficha')}.`,
    `Margen de la ventana de ${VENTANA} con 5 reales al día: ${nGrupos} grupos elegibles frente a ${VENTANA * 5}: ${signo(nGrupos - VENTANA * 5)}. Días con hueco F: ${q('facil')}, con hueco D: ${q('dificil')}.`
  ];
}

// Líneas del resumen de --banco: solo recuentos.
export function resumenBanco(banco) {
  const todos = Object.values(banco.idiomas);
  const si = elegibles(banco).map(([, i]) => i);
  const grupos = new Set(si.map((i) => i.grupo));
  const porDif = gruposPorDificultad(banco);
  const P = (d) => porDif[d].size;
  const fraccion = (d) => `${(Math.min(1, P(d) / VENTANA) * 100).toFixed(0)} %`;
  const salida = [
    `Idiomas leídos: ${todos.length}; elegibles: ${si.length} (${grupos.size} grupos).`,
    ...(banco.fuente_textos === 'tatoeba'
      ? [
          `Frases de Tatoeba. Si se exigieran 20 fragmentos: ${si.filter((i) => i.fragmentos.length >= 20).length} elegibles (${new Set(si.filter((i) => i.fragmentos.length >= 20).map((i) => i.grupo)).size} grupos).`,
          `Elegibles sin nombre en español: ${si.filter((i) => i.sin_es).length}.`,
          ...resumenTraducciones(banco, grupos.size)
        ]
      : []),
    `Elegibles por dificultad: fácil ${si.filter((i) => i.dificultad === 'facil').length}, media ${si.filter((i) => i.dificultad === 'media').length}, difícil ${si.filter((i) => i.dificultad === 'dificil').length}.`,
    `Grupos elegibles por dificultad: fácil ${P('facil')}, media ${P('media')}, difícil ${P('dificil')}.`,
    `Elegibles por alfabeto: ${enLinea(contar(si.map((i) => i.alfabeto)))}.`,
    `Excluidos: ${todos.length - si.length}.`,
    ...[...contar(todos.flatMap((i) => i.motivos.map((m) => m.split(':')[0])))].sort((a, b) => b[1] - a[1]).map(([m, n]) => `  ${m}: ${n}`),
    `Cupos (regla de ${VENTANA} números): días con un fácil ${fraccion('facil')}, con un difícil ${fraccion('dificil')}.`
  ];
  // 5 reales al día durante VENTANA días: con menos grupos la regla de no repetir no se sostiene.
  if (grupos.size < VENTANA * 5) salida.push(`AVISO: ${grupos.size} grupos elegibles (menos de ${VENTANA * 5}): habrá días sin idiomas.`);
  return salida;
}
