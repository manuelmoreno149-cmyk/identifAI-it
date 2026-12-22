// Mensaje interceptado: página de revisión (spec 17.8 y 21.4). HTML estático, sin JS ni peticiones externas: solo local, en
// capturas/ (fuera de git). Todo texto que viene de las descargas se escapa.
import { decodificarMapa, RADIO_TIERRA_KM, normalizarLon, contarGrafemas, PISTA_RADIO_KM } from '../js/mensaje.js';
import { desplazamientoKm } from './mensajes-pista.mjs';

export const LISTA_REVISION_MENSAJES = Object.freeze([
  'Cada texto se ve entero, sin cuadros ni caracteres raros.',
  'Cada texto es del idioma indicado y no nombra el idioma ni el país de forma que lo delate.',
  'Ningún texto contiene palabras ofensivas en ningún idioma reconocible.',
  'Las zonas del mapa (países en rojo y círculo de Glottolog) son razonables para cada idioma.',
  'Cada zona de búsqueda (círculo azul discontinuo) contiene el origen y no apunta a un sitio engañoso.',
  'Los nombres de idioma en inglés y en español son correctos.',
  'La mezcla de dificultades de cada día es aceptable.',
  'La traducción al inglés y al español de cada texto que la tenga corresponde al texto, frase a frase, y está bien escrita.',
  'Los textos cortos (menos de 100 grafemas) y los que unen 4 o 5 frases se leen como un mensaje razonable y no se repiten entre sí.'
]);

const LENGUA = Object.freeze({ en: { iso: 'eng', nombre: 'inglés' }, es: { iso: 'spa', nombre: 'español' } });

// Estado de traducción de un mensaje real (18d.3.4): completa directa o con cadena, solo una lengua, sin traducción o ya en
// la lengua.
export function estadoTraducciones(m) {
  const t = m.traduccion ?? { en: null, es: null };
  const aplicables = Object.keys(LENGUA).filter((x) => LENGUA[x].iso !== m.idioma);
  const con = aplicables.filter((x) => t[x] !== null);
  const cadena = con.some((x) => t[x].some((e) => e[4] !== null));
  const propia = Object.keys(LENGUA).find((x) => LENGUA[x].iso === m.idioma);
  const base = con.length === aplicables.length ? `completa: ${cadena ? 'con cadena' : 'directa'}` : con.length === 0 ? 'sin traducción' : `solo ${LENGUA[con[0]].nombre}`;
  return propia ? `ya en ${LENGUA[propia].nombre}${con.length ? ` (traducción ${cadena ? 'con cadena' : 'directa'})` : ' (sin traducción a la otra lengua)'}` : base;
}

// Reales legibles en las dos lenguas (con traducción a cada una o ya escritos en ella).
export const legiblesEnLasDos = (mensajes) => mensajes.filter((m) => m.t === 0 && ['en', 'es'].every((x) => LENGUA[x].iso === m.idioma || (m.traduccion?.[x] ?? null) !== null)).length;

const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapar = (t) => String(t).replace(/[&<>"']/g, (c) => ENTIDADES[c]);

const DIFICULTAD = { facil: 'fácil', media: 'media', dificil: 'difícil' };
const HUECO = { F: 'fácil', M: 'medio', D: 'difícil' };

// Equirectangular de 720 x 360.
const X = (lon) => Math.round((lon + 180) * 20) / 10;
const Y = (lat) => Math.round((90 - lat) * 20) / 10;

const anilloPath = (anillo) => `M${anillo.map(([lon, lat]) => `${X(lon)} ${Y(lat)}`).join('L')}Z`;
const paisPath = (poligonos) => poligonos.flatMap((p) => p.map(anilloPath)).join('');

// Círculo geodésico de 64 puntos; las longitudes siguen al centro (pueden salirse de ±180).
export function puntosCirculo([lat, lon, radio], lados = 64) {
  const rad = Math.PI / 180;
  const d = radio / RADIO_TIERRA_KM;
  const f = lat * rad;
  return Array.from({ length: lados }, (_, k) => {
    const rumbo = (2 * Math.PI * k) / lados;
    const f2 = Math.asin(Math.sin(f) * Math.cos(d) + Math.cos(f) * Math.sin(d) * Math.cos(rumbo));
    const l2 = Math.atan2(Math.sin(rumbo) * Math.sin(d) * Math.cos(f), Math.cos(d) - Math.sin(f) * Math.sin(f2)) / rad;
    return [lon + normalizarLon(l2), f2 / rad];
  });
}

// Copias desplazadas para lo que cruza el antimeridiano.
function circuloSvg(c, clase = 'circulo') {
  const puntos = puntosCirculo(c);
  const vueltas = [0];
  if (puntos.some(([x]) => x > 180)) vueltas.push(-360);
  if (puntos.some(([x]) => x < -180)) vueltas.push(360);
  return vueltas.map((v) => `<path class="${clase}" d="${anilloPath(puntos.map(([x, y]) => [x + v, y]))}"/>`).join('');
}

// Círculo de la pista: 2.000 km alrededor de su centro.
const circuloPista = (pista) => [pista.c[0], pista.c[1], pista.r ?? PISTA_RADIO_KM];

// Recorte del mapa alrededor de la zona, o null si ocupa demasiado para que merezca la pena.
function recorte(ficha, paises, pista = null) {
  const xs = [];
  const ys = [];
  for (const c of ficha.p) for (const pol of paises.get(c) ?? []) for (const [x, y] of pol[0]) (xs.push(X(x)), ys.push(Y(y)));
  for (const c of ficha.c) for (const [x, y] of puntosCirculo(c, 16)) (xs.push(X(x)), ys.push(Y(y)));
  if (pista) for (const [x, y] of puntosCirculo(circuloPista(pista), 16)) (xs.push(X(x)), ys.push(Y(y)));
  if (xs.length === 0) return null;
  const x0 = xs.reduce((a, b) => Math.min(a, b));
  const x1 = xs.reduce((a, b) => Math.max(a, b));
  const y0 = ys.reduce((a, b) => Math.min(a, b));
  const y1 = ys.reduce((a, b) => Math.max(a, b));
  let ancho = Math.max((x1 - x0) * 1.6, (y1 - y0) * 1.6 * 1.5, 60);
  if (ancho > 360) return null;
  const alto = ancho / 1.5;
  return [(x0 + x1) / 2 - ancho / 2, (y0 + y1) / 2 - alto / 2, ancho, alto].map((v) => Math.round(v * 10) / 10).join(' ');
}

function mapaSvg(ficha, paises, pista = null) {
  const origen = ficha.c.length > 0 ? `<circle class="origen" cx="${X(ficha.c[0][1])}" cy="${Y(ficha.c[0][0])}" r="2.2"/>` : '';
  const capas = `<use href="#mundo" class="mundo"/>${ficha.p.map((c) => `<use href="#p-${c}" class="zona"/>`).join('')}${ficha.c.map((c) => circuloSvg(c)).join('')}${pista ? circuloSvg(circuloPista(pista), 'pista') : ''}${origen}`;
  const mundo = `<svg class="mapa" viewBox="0 0 720 360" width="720" height="360" role="img" aria-label="Zona en el mapamundi">${capas}</svg>`;
  const caja = recorte(ficha, paises, pista);
  return caja ? `${mundo}<svg class="mapa" viewBox="${caja}" width="360" height="240" role="img" aria-label="Zona ampliada">${capas}</svg>` : mundo;
}

let regiones = null;
const nombrePais = (c) => {
  regiones ??= new Intl.DisplayNames(['es'], { type: 'region' });
  try {
    return regiones.of(c) ?? c;
  } catch {
    return c;
  }
};

const fila = (nombre, valor) => `<dt>${nombre}</dt><dd>${valor}</dd>`;

const NIVEL = { 1: 'originales de autor nativo', 2: 'originales', 3: 'traducción de autor nativo', 4: 'traducción u origen desconocido' };

// Ids y autores de las frases de Tatoeba (ficha v2) o traducción y artículo de la UDHR (v1).
function origenHtml(m) {
  if (!m.ficha.s) return fila('UDHR', `${escapar(m.ficha.u)}, artículo ${m.ficha.art}`);
  const frases = m.ficha.s.map(([id, autor, cc0]) => `#${id} de ${escapar(autor)} (${cc0 ? 'CC0 1.0' : 'CC BY 2.0 FR'})`).join('; ');
  return fila('Tatoeba', frases);
}

const licencia = (cc0) => (cc0 ? 'CC0 1.0' : 'CC BY 2.0 FR');

// Una tabla por frase de origen con su traducción en en y es (18c.8 y 18d.3.4), y la traducción unida en cursiva.
function traduccionHtml(m, textos) {
  const t = m.traduccion ?? { en: null, es: null };
  const filas = m.ficha.s
    .map(([id, autor, cc0], k) => {
      const celda = (x) => {
        if (LENGUA[x].iso === m.idioma) return 'el texto ya está en esta lengua';
        const e = t[x]?.[k];
        if (!e) return 'sin traducción';
        return `${escapar(e[0])}<br><small>#${e[1]} de ${escapar(e[2])} (${licencia(e[3])}), ${e[4] ? `por cadena, vía ${escapar(e[4][0])} n.º ${e[4][1]}` : 'directa'}</small>`;
      };
      return `<tr><td>${k + 1}</td><td>${escapar(textos?.[k] ?? '')}<br><small>#${id} de ${escapar(autor)} (${licencia(cc0)})</small></td><td>${celda('en')}</td><td>${celda('es')}</td></tr>`;
    })
    .join('\n');
  const unida = (x) => (t[x] ? `<em>${t[x].map((e) => escapar(e[0])).join(' ')}</em>` : '—');
  return `<table class="traduccion"><thead><tr><th>#</th><th>Frase de origen</th><th>Inglés</th><th>Español</th></tr></thead><tbody>
${filas}
</tbody></table>
<p>Inglés tal como lo verá el jugador: ${unida('en')}</p>
<p>Español tal como lo verá el jugador: ${unida('es')}</p>`;
}

function mensajeHtml(m, n, i, banco, paises) {
  const familia = `m-${n}-${i}`;
  const texto = `<p class="texto" dir="auto" style="font-family:'${familia}', sans-serif">${escapar(m.texto)}</p>`;
  const fragmento = m.ficha.s ? banco.idiomas[m.idioma]?.fragmentos.find((f) => f.id === m.fragmento) : undefined;
  const nivel = fragmento?.art;
  const grafemas = contarGrafemas(m.texto);
  const marcas = [grafemas < 100 ? '<strong class="aviso">corto (60–99)</strong>' : '', (m.ficha.s?.length ?? 0) >= 4 ? '<strong class="aviso">4–5 frases</strong>' : ''].filter(Boolean).join(' ');
  const comun = [fila('Alfabeto', escapar(m.ficha.a)), fila('Fuente', `${escapar(m.fuente.familia)}, ${m.fuente.bytes.toLocaleString('es-ES')} bytes`)];
  const idioma = banco.idiomas[m.idioma];
  const pista = m.pista ?? null;
  const cuerpo = `<dl>
${fila('Idioma', `${escapar(m.ficha.l.es)} / ${escapar(m.ficha.l.en)} (ISO ${escapar(m.idioma)}, grupo ${escapar(m.grupo)})${idioma?.sin_es ? ' <strong class="aviso">(sin nombre en español)</strong>' : ''}`)}
${fila('Dificultad', `${DIFICULTAD[m.dificultad]} (automática: ${DIFICULTAD[idioma?.dificultad_auto] ?? '?'}); hueco ${HUECO[m.hueco]}${m.relajado ? ' <strong>(relajado)</strong>' : ''}`)}
${fila('Longitud', `${grafemas} grafemas, ${m.ficha.s?.length ?? 1} ${(m.ficha.s?.length ?? 1) === 1 ? 'frase' : 'frases'} ${marcas}`)}
${fila('Traducción', escapar(estadoTraducciones(m)))}
${origenHtml(m)}
${nivel ? fila('Calidad', NIVEL[nivel]) : ''}
${comun.join('\n')}
${fila('Países', m.ficha.p.length ? m.ficha.p.map((c) => `${c} ${escapar(nombrePais(c))}`).join(', ') : 'ninguno')}
${fila('Círculos', m.ficha.c.length ? m.ficha.c.map(([lat, lon, r]) => `${lat}, ${lon} (${r} km)`).join('; ') : 'ninguno')}
${pista ? fila('Zona de búsqueda', `círculo de ${pista.r} km alrededor de ${pista.c[0]}, ${pista.c[1]}; desplazamiento: ${Math.round(desplazamientoKm(pista, m.ficha))} km`) : ''}
${(idioma?.avisos ?? []).length ? fila('Avisos', idioma.avisos.map(escapar).join('; ')) : ''}
</dl>
<div class="mapas">${mapaSvg(m.ficha, paises, pista)}</div>
${m.ficha.s ? traduccionHtml(m, fragmento?.frases.map((f) => f.texto)) : ''}`;
  return `<article>
<h3>${n}.${i + 1} <span class="de-verdad">REAL</span></h3>
${texto}
${cuerpo}
</article>`;
}

export function recuentoDia(mensajes) {
  const letras = mensajes.map((m) => ({ facil: 'F', media: 'M', dificil: 'D' })[m.dificultad]).sort((a, b) => 'FMD'.indexOf(a) - 'FMD'.indexOf(b));
  return `${mensajes.length} reales (${letras.join(', ')})`;
}

// Idiomas elegibles que no tienen nombre en español, para que el usuario los nombre en ajustes.json.
function avisoSinEs(propuesta, banco) {
  const sin = Object.entries(banco.idiomas).filter(([, i]) => i.elegible && i.sin_es);
  if (sin.length === 0) return '';
  return `<p class="aviso">Elegibles sin nombre en español (${sin.length}): ${sin.map(([iso, i]) => `${escapar(i.nombre.en)} (${escapar(iso)})`).join(', ')}.</p>`;
}

// `leerFuente(id)` devuelve el WOFF2 de la propuesta.
export function paginaRevision({ propuesta, banco, mapa, leerFuente, ejemplo = false }) {
  const paises = decodificarMapa(mapa);
  const usados = new Set(propuesta.dias.flatMap((d) => d.mensajes.flatMap((m) => m.ficha.p)));
  const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<path id="mundo" vector-effect="non-scaling-stroke" d="${[...paises.values()].map(paisPath).join('')}"/>
${[...usados].sort().map((c) => `<path id="p-${c}" vector-effect="non-scaling-stroke" d="${paisPath(paises.get(c))}"/>`).join('\n')}
</defs></svg>`;
  const fuentes = propuesta.dias
    .flatMap((d) => d.mensajes.map((m, i) => `@font-face{font-family:'m-${d.n}-${i}';src:url(data:font/woff2;base64,${leerFuente(m.fuente.id).toString('base64')}) format('woff2')}`))
    .join('\n');
  const dias = propuesta.dias
    .map((d) => {
      const relajados = d.mensajes.filter((m) => m.relajado).length;
      return `<section>
<h2>Mensaje n.º ${d.n}: ${recuentoDia(d.mensajes)}</h2>
<p>Legibles en inglés y en español: ${legiblesEnLasDos(d.mensajes)} de ${d.mensajes.length}.${d.mensajes.some((m) => m.t === 0 && m.ficha.s && m.traduccion && [m.traduccion.en, m.traduccion.es].some((l) => l?.some((e) => e[4] !== null))) ? ' <strong class="aviso">Algún mensaje lleva traducción por cadena.</strong>' : ''}</p>
${relajados ? `<p class="aviso">Huecos relajados: ${relajados}.</p>` : ''}
${d.mensajes.map((m, i) => mensajeHtml(m, d.n, i, banco, paises)).join('\n')}
</section>`;
    })
    .join('\n');
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Mensaje interceptado: ${ejemplo ? 'revisión de PRUEBA' : 'revisión'}</title>
<style>
${fuentes}
body{font:16px/1.5 system-ui,sans-serif;margin:0 auto;max-width:1120px;padding:16px;background:#fff;color:#111}
h2{border-top:3px solid #111;padding-top:12px;margin-top:40px}
article{border:1px solid #999;border-radius:6px;padding:12px;margin:12px 0}
.texto{font-size:26px;line-height:1.8;background:#f4efe2;padding:14px;border-radius:4px;overflow-wrap:anywhere}
dl{display:grid;grid-template-columns:max-content 1fr;gap:2px 12px;margin:8px 0}
dt{font-weight:600}dd{margin:0;overflow-wrap:anywhere}
.mapas{display:flex;flex-wrap:wrap;gap:8px}
.mapa{max-width:100%;height:auto;background:#dbe9f4;border:1px solid #999}
.mundo{fill:#e9e6dc;stroke:#888;stroke-width:.7}
.zona{fill:#c0392b;stroke:#5c1a12;stroke-width:.7}
.circulo{fill:#c0392b;fill-opacity:.45;stroke:#5c1a12;stroke-width:1;vector-effect:non-scaling-stroke}
.pista{fill:#1f6fd1;fill-opacity:.22;stroke:#0b3d78;stroke-width:1.5;stroke-dasharray:6 4;vector-effect:non-scaling-stroke}
.origen{fill:#111;stroke:#fff;stroke-width:.6}
.de-verdad{color:#14612c}
.aviso{color:#8a4b00;font-weight:600}
table.traduccion{border-collapse:collapse;width:100%;margin:8px 0}
.traduccion th,.traduccion td{border:1px solid #bbb;padding:4px 8px;text-align:left;vertical-align:top;overflow-wrap:anywhere}
</style>
</head>
<body>
${defs}
<h1>Mensaje interceptado: ${ejemplo ? 'revisión de PRUEBA (no publica nada)' : 'revisión antes de publicar'}</h1>
<p>Huella <strong>${escapar(propuesta.huella.slice(0, 12))}</strong>. Semilla ${escapar(propuesta.semilla)}. Mensajes n.º ${propuesta.desde} a ${propuesta.hasta}.</p>
${Array.isArray(propuesta.reemplaza) ? `<p class="aviso">Rehace los n.º ${propuesta.reemplaza[0]}–${propuesta.reemplaza[1]} publicados (sus fragmentos quedan vetados).</p>` : ''}
<h2>Lista de revisión</h2>
<ol>
${LISTA_REVISION_MENSAJES.map((x) => `<li>${escapar(x)}</li>`).join('\n')}
</ol>
<p>Países en rojo: variante con país claro (tabla manual), gran lengua internacional (solo su lista manual de países de lengua materna) o, en las demás, lengua oficial principal o materna de al menos el 20 % (CLDR). Círculo rojo: alrededor de las coordenadas de Glottolog; el punto negro es el origen. Círculo azul discontinuo: la zona de búsqueda de la pista (2.000 km, con el centro desplazado del origen).</p>
${avisoSinEs(propuesta, banco)}
${ejemplo ? '' : '<p>Si todo se cumple: <code>npm run mensajes -- --revisado</code>. Para cambiar un mensaje: <code>npm run mensajes -- --descartar=N.P</code>.</p>'}
${dias}
</body>
</html>
`;
}
