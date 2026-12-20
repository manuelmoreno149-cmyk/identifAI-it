// Mensaje interceptado: tabla de fuentes Noto por alfabeto y lectura de su cobertura (spec 17.6.3) [D-325].
// Se usan las compilaciones "full": las "unhinted" de muchas escrituras no traen ni el punto ni la coma.
// Las fuentes descargadas son datos no fiables: solo se lee su tabla cmap y se pasan a subset-font.
import subsetFont from 'subset-font';
import { BASES } from './mensajes-fuentes.mjs';

const noto = (familia, nombre) => ({
  familia: nombre,
  archivo: `noto/${familia}-Regular.ttf`,
  url: `${BASES.noto}/fonts/${familia}/full/ttf/${familia}-Regular.ttf`
});
const cjk = (region, nombre) => ({
  familia: nombre,
  archivo: `noto/NotoSans${region}-Regular.otf`,
  url: `${BASES.notoCjk}/SubsetOTF/${region}/NotoSans${region}-Regular.otf`
});

const SANS = noto('NotoSans', 'Noto Sans');
const simple = (sufijo, nombre = sufijo) => noto(`NotoSans${sufijo}`, `Noto Sans ${nombre}`);

export const FUENTES_NOTO = Object.freeze({
  Latn: SANS,
  Cyrl: SANS,
  Grek: SANS,
  Arab: noto('NotoNaskhArabic', 'Noto Naskh Arabic'),
  Hebr: simple('Hebrew'),
  Deva: simple('Devanagari'),
  Beng: simple('Bengali'),
  Guru: simple('Gurmukhi'),
  Gujr: simple('Gujarati'),
  Orya: simple('Oriya'),
  Taml: simple('Tamil'),
  Telu: simple('Telugu'),
  Knda: simple('Kannada'),
  Mlym: simple('Malayalam'),
  Sinh: simple('Sinhala'),
  Thai: simple('Thai'),
  Laoo: simple('Lao'),
  Khmr: simple('Khmer'),
  Mymr: simple('Myanmar'),
  Geor: simple('Georgian'),
  Armn: simple('Armenian'),
  Ethi: simple('Ethiopic'),
  Hans: cjk('SC', 'Noto Sans SC'),
  Hant: cjk('TC', 'Noto Sans TC'),
  Jpan: cjk('JP', 'Noto Sans JP'),
  Kore: cjk('KR', 'Noto Sans KR'),
  Tibt: noto('NotoSerifTibetan', 'Noto Serif Tibetan'),
  Cher: simple('Cherokee'),
  Cans: simple('CanadianAboriginal', 'Canadian Aboriginal'),
  Thaa: simple('Thaana'),
  Tfng: simple('Tifinagh'),
  Vaii: simple('Vai'),
  Nkoo: simple('NKo'),
  Mong: simple('Mongolian'),
  Yiii: simple('Yi'),
  Syrc: simple('Syriac'),
  Adlm: simple('Adlam'),
  Java: simple('Javanese'),
  Lana: simple('TaiTham', 'Tai Tham'),
  Tavt: simple('TaiViet', 'Tai Viet'),
  Cakm: simple('Chakma'),
  Gran: simple('Grantha'),
  Sund: simple('Sundanese'),
  Bugi: simple('Buginese'),
  Bali: simple('Balinese'),
  Olck: simple('OlChiki', 'Ol Chiki'),
  Mtei: simple('MeeteiMayek', 'Meetei Mayek')
});

export const LICENCIAS_NOTO = Object.freeze({
  'noto/LICENSE': `${BASES.noto}/fonts/LICENSE`,
  'noto/LICENSE-cjk': `${BASES.notoCjk}/LICENSE`
});

// {rutaLocal: url} de todas las fuentes y sus licencias, para --descargar.
export function listaNoto() {
  return { ...Object.fromEntries(Object.values(FUENTES_NOTO).map((f) => [f.archivo, f.url])), ...LICENCIAS_NOTO };
}

// Puntos de código que cubre una fuente TTF/OTF (tabla cmap, formatos 4 y 12).
export function puntosDeCmap(buf) {
  const tablas = buf.readUInt16BE(4);
  let cmap = -1;
  for (let k = 0; k < tablas; k++) {
    const r = 12 + k * 16;
    if (buf.toString('latin1', r, r + 4) === 'cmap') cmap = buf.readUInt32BE(r + 8);
  }
  if (cmap < 0) throw new Error('Fuente sin tabla cmap.');
  const salida = new Set();
  const n = buf.readUInt16BE(cmap + 2);
  let leidas = 0;
  for (let k = 0; k < n; k++) {
    const r = cmap + 4 + k * 8;
    const plataforma = buf.readUInt16BE(r);
    if (plataforma !== 0 && plataforma !== 3) continue;
    const t = cmap + buf.readUInt32BE(r + 4);
    const formato = buf.readUInt16BE(t);
    if (formato === 4) {
      leidas++;
      const segmentos = buf.readUInt16BE(t + 6) / 2;
      const fines = t + 14;
      const inicios = fines + segmentos * 2 + 2;
      const deltas = inicios + segmentos * 2;
      const rangos = deltas + segmentos * 2;
      for (let s = 0; s < segmentos; s++) {
        const inicio = buf.readUInt16BE(inicios + s * 2);
        const fin = buf.readUInt16BE(fines + s * 2);
        const delta = buf.readInt16BE(deltas + s * 2);
        const rango = buf.readUInt16BE(rangos + s * 2);
        for (let c = inicio; c <= fin && c !== 0xffff; c++) {
          let glifo;
          if (rango === 0) glifo = (c + delta) & 0xffff;
          else {
            glifo = buf.readUInt16BE(rangos + s * 2 + rango + (c - inicio) * 2);
            if (glifo !== 0) glifo = (glifo + delta) & 0xffff;
          }
          if (glifo !== 0) salida.add(c);
        }
      }
    } else if (formato === 12) {
      leidas++;
      const grupos = buf.readUInt32BE(t + 12);
      if (grupos > 100000) throw new Error('cmap: demasiados grupos.');
      for (let g = 0; g < grupos; g++) {
        const r2 = t + 16 + g * 12;
        const inicio = buf.readUInt32BE(r2);
        const fin = buf.readUInt32BE(r2 + 4);
        if (fin < inicio || fin > 0x10ffff) throw new Error('cmap: rango no válido.');
        for (let c = inicio; c <= fin; c++) salida.add(c);
      }
    }
  }
  if (leidas === 0) throw new Error('Fuente sin un cmap de formato 4 o 12.');
  return salida;
}

// Todo carácter que no sea espacio ni invisible por defecto (ZWJ, marcas de dirección...) debe estar en el conjunto.
export function textoCubierto(texto, puntos) {
  for (const c of texto) {
    if (/[\s\p{Default_Ignorable_Code_Point}]/u.test(c)) continue;
    if (!puntos.has(c.codePointAt(0))) return false;
  }
  return true;
}

// Además del texto, las piezas en que el navegador lo descompone al componerlo: las vocales partidas de las escrituras
// índicas (\u09CC = \u09C7 + \u09D7), las jemeres (llevan además \u17C1), las am tailandesa y lao, y el círculo de
// puntos. Sin ellas se ven huecos o letras de otra fuente.
export function conPiezas(texto) {
  const jemer = /[\u17BE-\u17C0\u17C4\u17C5]/.test(texto) ? '\u17C1' : '';
  return `${texto} ${texto.normalize('NFD')}${texto.normalize('NFKD')}${jemer}\u25CC`;
}

// Subconjunto WOFF2 con los caracteres del texto (más el espacio) y su cierre de conformación (GSUB/GPOS). Comprueba
// en la propia salida que todo carácter visible está en su cmap. Los nombres 0, 13 y 14 (copyright y licencia) se conservan.
export async function crearSubconjunto(fuente, texto) {
  const woff2 = await subsetFont(fuente, conPiezas(texto), { targetFormat: 'woff2', preserveNameIds: [0, 13, 14] });
  let cubierto = false;
  try {
    cubierto = textoCubierto(texto, puntosDeCmap(await subsetFont(woff2, `${texto} `, { targetFormat: 'sfnt' })));
  } catch {
    // Una fuente sin ninguno de los caracteres da un subconjunto que HarfBuzz no puede volver a leer.
  }
  if (!cubierto) throw new Error('El subconjunto de la fuente no cubre todo el texto.');
  return woff2;
}

// fonts/OFL-noto.txt a partir de las licencias descargadas.
export function textoLicenciaNoto(licencia) {
  return [
    'Licencia de las fuentes de fonts/mensajes/ (subconjuntos de Noto, SIL Open Font License 1.1).',
    'Noto Sans, Noto Naskh Arabic, Noto Serif Tibetan y demás: Copyright 2022 The Noto Project Authors.',
    'Noto Sans SC, TC, JP y KR (Noto CJK): (c) 2014-2021 Adobe (http://www.adobe.com/).',
    '',
    licencia.replace(/\r\n?/g, '\n').trimEnd(),
    ''
  ].join('\n');
}
