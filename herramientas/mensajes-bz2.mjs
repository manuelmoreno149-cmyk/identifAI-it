// Lector de bzip2 propio (los exports de Tatoeba vienen así y no se añaden dependencias). Los datos son no fiables:
// cada estructura se comprueba, cada bloque se verifica con su CRC y nada crece sin límite.
import fs from 'node:fs';

const CRC = new Uint32Array(256).map((_, i) => {
  let c = i << 24;
  for (let k = 0; k < 8; k++) c = c & 0x80000000 ? (c << 1) ^ 0x04c11db7 : c << 1;
  return c >>> 0;
});

const mal = (que) => {
  throw new Error(`bzip2 no válido: ${que}.`);
};

// Bloques descomprimidos de un búfer .bz2 (admite varios flujos seguidos).
export function* bloquesBz2(datos) {
  let pos = 0; // byte siguiente
  let cola = 0;
  let quedan = 0;
  const bits = (n) => {
    let v = 0;
    while (n > 0) {
      if (quedan === 0) {
        if (pos >= datos.length) mal('fin inesperado');
        cola = datos[pos++];
        quedan = 8;
      }
      const k = n < quedan ? n : quedan;
      v = v * (1 << k) + ((cola >>> (quedan - k)) & ((1 << k) - 1));
      quedan -= k;
      n -= k;
    }
    return v;
  };

  let primero = true;
  while (primero || pos < datos.length) {
    primero = false;
    quedan = 0;
    if (bits(8) !== 0x42 || bits(8) !== 0x5a || bits(8) !== 0x68) mal('cabecera');
    const nivel = bits(8) - 0x30;
    if (nivel < 1 || nivel > 9) mal('tamaño de bloque');
    const maximo = nivel * 100000;
    const tt = new Uint32Array(maximo);
    let combinado = 0;
    for (;;) {
      const magia = bits(24);
      const magia2 = bits(24);
      if (magia === 0x177245 && magia2 === 0x385090) {
        if (bits(32) >>> 0 !== combinado >>> 0) mal('CRC del flujo');
        break;
      }
      if (magia !== 0x314159 || magia2 !== 0x265359) mal('marca de bloque');
      const crcBloque = bits(32) >>> 0;
      if (bits(1) !== 0) mal('bloque aleatorizado (formato antiguo)');
      const origen = bits(24);

      // Bytes usados.
      const usados = [];
      const mapa = bits(16);
      for (let i = 0; i < 16; i++) {
        if (!(mapa & (0x8000 >> i))) continue;
        const m = bits(16);
        for (let j = 0; j < 16; j++) if (m & (0x8000 >> j)) usados.push(i * 16 + j);
      }
      if (usados.length === 0) mal('sin símbolos');
      const simbolos = usados.length + 2;
      const grupos = bits(3);
      if (grupos < 2 || grupos > 6) mal('número de tablas');
      const selectores = bits(15);
      if (selectores < 1) mal('sin selectores');
      const orden = [0, 1, 2, 3, 4, 5].slice(0, grupos);
      const selector = new Uint8Array(selectores);
      for (let i = 0; i < selectores; i++) {
        let j = 0;
        while (bits(1)) if (++j >= grupos) mal('selector');
        const g = orden[j];
        orden.splice(j, 1);
        orden.unshift(g);
        selector[i] = g;
      }

      // Tablas de Huffman canónicas.
      const tablas = [];
      for (let g = 0; g < grupos; g++) {
        const largos = new Uint8Array(simbolos);
        let largo = bits(5);
        for (let s = 0; s < simbolos; s++) {
          for (;;) {
            if (largo < 1 || largo > 20) mal('longitud de código');
            if (!bits(1)) break;
            largo += bits(1) ? -1 : 1;
          }
          largos[s] = largo;
        }
        const cuenta = new Int32Array(21);
        for (const l of largos) cuenta[l]++;
        const permutacion = [];
        for (let l = 1; l <= 20; l++) for (let s = 0; s < simbolos; s++) if (largos[s] === l) permutacion.push(s);
        const limite = new Int32Array(21);
        const base = new Int32Array(21);
        let codigo = 0;
        let indice = 0;
        let minimo = 0;
        for (let l = 1; l <= 20; l++) {
          base[l] = indice - codigo;
          codigo += cuenta[l];
          indice += cuenta[l];
          limite[l] = codigo - 1;
          codigo <<= 1;
          if (!minimo && cuenta[l]) minimo = l;
        }
        tablas.push({ cuenta, limite, base, permutacion, minimo });
      }

      // Huffman, RUNA/RUNB y MTF inverso.
      const mtf = usados.slice();
      const frecuencia = new Int32Array(256);
      const fin = simbolos - 1;
      let n = 0;
      let racha = 0;
      let peso = 1;
      let grupo = 0;
      let enGrupo = 0;
      let t = null;
      const meter = (byte, veces) => {
        if (n + veces > maximo) mal('bloque demasiado grande');
        frecuencia[byte] += veces;
        tt.fill(byte, n, n + veces);
        n += veces;
      };
      for (;;) {
        if (enGrupo === 0) {
          if (grupo >= selectores) mal('faltan selectores');
          t = tablas[selector[grupo++]];
          enGrupo = 50;
        }
        enGrupo--;
        let l = t.minimo;
        let codigo = bits(l);
        while (l <= 20 && (t.cuenta[l] === 0 || codigo > t.limite[l])) {
          codigo = codigo * 2 + bits(1);
          l++;
        }
        if (l > 20) mal('código de Huffman');
        const s = t.permutacion[t.base[l] + codigo];
        if (s === undefined) mal('símbolo');
        if (s <= 1) {
          racha += peso << s;
          peso <<= 1;
          if (racha > maximo) mal('racha demasiado larga');
          continue;
        }
        if (racha > 0) {
          meter(mtf[0], racha);
          racha = 0;
          peso = 1;
        }
        if (s === fin) break;
        const j = s - 1;
        if (j >= mtf.length) mal('índice MTF');
        const byte = mtf[j];
        mtf.copyWithin(1, 0, j);
        mtf[0] = byte;
        meter(byte, 1);
      }
      if (origen >= n) mal('puntero de origen');

      // BWT inversa (los 8 bits bajos de tt guardan el byte; el resto, el enlace).
      const inicio = new Int32Array(256);
      for (let i = 0, suma = 0; i < 256; i++) {
        inicio[i] = suma;
        suma += frecuencia[i];
      }
      for (let i = 0; i < n; i++) {
        const byte = tt[i] & 0xff;
        tt[inicio[byte]] |= i << 8;
        inicio[byte]++;
      }

      // Deshace la codificación de rachas inicial y calcula el CRC.
      let salida = new Uint8Array(Math.ceil(n * 1.3) + 1024);
      let largo = 0;
      let crc = 0xffffffff;
      let p = tt[origen] >>> 8;
      let anterior = -1;
      let iguales = 0;
      for (let i = 0; i < n; i++) {
        const v = tt[p];
        const byte = v & 0xff;
        p = v >>> 8;
        const veces = iguales === 4 ? byte : 1;
        const valor = iguales === 4 ? anterior : byte;
        if (largo + veces > salida.length) {
          const mayor = new Uint8Array(salida.length * 2 + veces);
          mayor.set(salida);
          salida = mayor;
        }
        for (let k = 0; k < veces; k++) {
          salida[largo++] = valor;
          crc = ((crc << 8) ^ CRC[((crc >>> 24) ^ valor) & 0xff]) >>> 0;
        }
        if (iguales === 4) {
          iguales = 0;
        } else if (byte === anterior) {
          iguales++;
        } else {
          anterior = byte;
          iguales = 1;
        }
      }
      crc = (crc ^ 0xffffffff) >>> 0;
      if (crc !== crcBloque) mal('CRC de bloque');
      combinado = (((combinado << 1) | (combinado >>> 31)) ^ crc) >>> 0;
      yield salida.subarray(0, largo);
    }
  }
}

// Líneas de un archivo TSV exportado por MySQL (comprimido con bzip2 o no). Una barra invertida al final de la línea
// escapa el salto: la línea sigue en la siguiente.
export function* lineas(ruta) {
  const datos = fs.readFileSync(ruta);
  const decodificador = new TextDecoder('utf-8');
  let resto = '';
  let previa = '';
  function* partir(texto, ultima) {
    const partes = (resto + texto).split('\n');
    resto = ultima ? '' : partes.pop();
    for (const parte of partes) {
      const linea = previa + (parte.endsWith('\r') ? parte.slice(0, -1) : parte);
      let barras = 0;
      while (barras < linea.length && linea[linea.length - 1 - barras] === '\\') barras++;
      if (barras % 2 === 1 && linea.length < 100000) {
        previa = `${linea.slice(0, -1)} `;
        continue;
      }
      previa = '';
      if (linea !== '') yield linea;
    }
  }
  const trozos = datos.length >= 3 && datos[0] === 0x42 && datos[1] === 0x5a && datos[2] === 0x68 ? bloquesBz2(datos) : [datos];
  for (const trozo of trozos) yield* partir(decodificador.decode(trozo, { stream: true }), false);
  yield* partir(decodificador.decode(), true);
}

const ESCAPES = { t: ' ', n: ' ', r: ' ', 0: '' };
// Campo de MySQL: \N es nulo; las demás barras escapan el carácter siguiente.
export const campo = (c) => (c === undefined || c === '\\N' || c === 'NULL' ? null : c.includes('\\') ? c.replace(/\\(.)/g, (_, x) => ESCAPES[x] ?? x) : c);
