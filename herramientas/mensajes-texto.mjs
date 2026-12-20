// Mensaje interceptado: reglas de texto compartidas (escrituras y finales de frase). Sin dependencias.

export const ESCRITURAS = Object.entries({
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

// Para Unicode la coma birmana (၊) termina frase; aquí no.
export const FIN_COMPLETO = /(?:(?!၊)\p{Sentence_Terminal}|፡፡)[\p{Pe}\p{Pf}"'”’]*$/u;
// También la coma birmana y los separadores de sílaba o palabra del tibetano y del etíope.
export const FIN_CORTADO = /[,;:\-–—(\[«“、，；：፣፤፥፦፡၊་༌،؛]$/u;
export const INICIO_MALO = /^(?:[ๆฯໆ\p{M}]|\p{N}|[(\[.,;:)\]-]|\p{L}[).]\s)/u;
// Paréntesis (también los de ancho completo) en orden: ninguno se cierra antes de abrirse ni queda abierto.
export function parentesisEnOrden(texto) {
  let hondo = 0;
  for (const c of texto) {
    if (c === '(' || c === '（') hondo++;
    else if (c === ')' || c === '）') {
      if (--hondo < 0) return false;
    }
  }
  return hondo === 0;
}

// El georgiano corriente (mjedruli) es \p{Ll} en Unicode, pero no tiene mayúscula inicial de frase.
export const minusculaInicial = (t) => /^\p{Ll}/u.test(t) && !/^\p{Script=Georgian}/u.test(t);
