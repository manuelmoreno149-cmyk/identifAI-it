// Azar determinista de Mensaje interceptado: mulberry32 sembrado con el FNV-1a de una cadena (17.6.5, 17.7).
// No sirve para claves ni identificadores: esos salen de node:crypto.

export function semillaDe(cadena) {
  let h = 0x811c9dc5;
  for (let k = 0; k < cadena.length; k++) h = Math.imul(h ^ cadena.charCodeAt(k), 0x01000193) >>> 0;
  return h;
}

export function azarDe(cadena) {
  let a = semillaDe(cadena);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const elegir = (lista, azar) => lista[Math.floor(azar() * lista.length)];

export function barajar(lista, azar) {
  const salida = [...lista];
  for (let k = salida.length - 1; k > 0; k--) {
    const j = Math.floor(azar() * (k + 1));
    [salida[k], salida[j]] = [salida[j], salida[k]];
  }
  return salida;
}
