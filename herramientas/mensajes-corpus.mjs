// Mensaje interceptado: corpus completo por alfabeto (spec 17.7). Todas las frases leídas de Tatoeba, normalizadas, una
// por línea, en privado/mensajes/corpus/{alfabeto}.txt; los textos inventados se comparan contra él en una pasada, sin
// cargarlo en memoria.
import fs from 'node:fs';
import path from 'node:path';

const ANCLA = 12; // unidades UTF-16: menos que las 20 de cualquier ventana de 20 grafemas
const TROZO = 4 * 1024 * 1024;
const BUFER = 1 << 20;

export const rutaCorpus = (dir, alfabeto) => path.join(dir, `${alfabeto}.txt`);

export function escritorCorpus(dir, normalizar) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const abiertos = new Map(); // alfabeto -> {fd, trozos, largo}
  const volcar = (a) => {
    fs.writeSync(a.fd, a.trozos.join(''));
    a.trozos = [];
    a.largo = 0;
  };
  return {
    anadir(alfabeto, texto) {
      if (!/^[A-Z][a-z]{3}$/.test(alfabeto)) return;
      let a = abiertos.get(alfabeto);
      if (!a) abiertos.set(alfabeto, (a = { fd: fs.openSync(rutaCorpus(dir, alfabeto), 'w'), trozos: [], largo: 0 }));
      const linea = `${normalizar(texto)}\n`;
      a.trozos.push(linea);
      a.largo += linea.length;
      if (a.largo >= BUFER) volcar(a);
    },
    cerrar() {
      for (const a of abiertos.values()) {
        volcar(a);
        fs.closeSync(a.fd);
      }
      abiertos.clear();
    }
  };
}

const POTENCIA = (() => {
  let p = 1;
  for (let k = 0; k < ANCLA; k++) p = Math.imul(p, 31);
  return p;
})();
const huella = (s, desde) => {
  let h = 0;
  for (let k = 0; k < ANCLA; k++) h = (Math.imul(h, 31) + s.charCodeAt(desde + k)) | 0;
  return h;
};

// true si alguna de las ventanas (cadenas normalizadas de al menos 12 unidades) está en el archivo.
export function estaEnArchivo(ruta, ventanas) {
  const porHuella = new Map();
  const filtro = new Uint8Array(1 << 20);
  let maximo = ANCLA;
  for (const v of ventanas) {
    if (v.length < ANCLA) continue;
    const h = huella(v, 0);
    if (!porHuella.has(h)) porHuella.set(h, []);
    porHuella.get(h).push(v);
    filtro[h & 0xfffff] = 1;
    maximo = Math.max(maximo, v.length);
  }
  if (porHuella.size === 0) return false;
  const fd = fs.openSync(ruta, 'r');
  try {
    const bytes = Buffer.alloc(TROZO);
    const decodificador = new TextDecoder('utf-8');
    let resto = '';
    for (;;) {
      const leidos = fs.readSync(fd, bytes, 0, TROZO, null);
      const texto = resto + decodificador.decode(bytes.subarray(0, leidos), { stream: leidos > 0 });
      // Lo que no llega a tener `maximo` unidades por delante se mira en la vuelta siguiente.
      const limite = leidos > 0 ? texto.length - maximo : texto.length - ANCLA;
      if (limite >= 0 && texto.length >= ANCLA) {
        let h = huella(texto, 0);
        for (let k = 0; ; k++) {
          if (filtro[h & 0xfffff]) {
            const lista = porHuella.get(h);
            if (lista && lista.some((v) => texto.startsWith(v, k))) return true;
          }
          if (k >= limite || k + ANCLA >= texto.length) break;
          h = (Math.imul(h, 31) - Math.imul(texto.charCodeAt(k), POTENCIA) + texto.charCodeAt(k + ANCLA)) | 0;
        }
      }
      if (leidos === 0) return false;
      resto = texto.slice(Math.max(0, limite + 1));
    }
  } finally {
    fs.closeSync(fd);
  }
}
