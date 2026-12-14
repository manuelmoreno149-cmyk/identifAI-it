// Mensaje interceptado (spec 17.6): npm run mensajes. La consola nunca muestra textos, idiomas, zonas ni notas.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARCHIVOS_FIJOS, descargar, leerDescarga, leerIndiceUdhr, listaUdhr } from './mensajes-fuentes.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const rutas = (raiz = RAIZ) => {
  const privado = path.join(raiz, 'privado', 'mensajes');
  return { privado, descargas: path.join(privado, 'descargas') };
};

export async function ordenDescargar({ raiz = RAIZ, pedir, pausaMs, extra = {} } = {}) {
  const { descargas } = rutas(raiz);
  const opciones = { pedir, pausaMs };
  const fijos = await descargar(descargas, { ...ARCHIVOS_FIJOS, ...extra }, opciones);
  const indice = leerIndiceUdhr(leerDescarga(descargas, 'udhr/index.xml').toString('utf8'));
  const traducciones = await descargar(descargas, listaUdhr(indice), opciones);
  return {
    nuevos: fijos.nuevos + traducciones.nuevos,
    repetidos: fijos.repetidos + traducciones.repetidos
  };
}

const USO = 'Uso: npm run mensajes [-- --descargar]';

export async function ejecutar(argv = [], opciones = {}) {
  try {
    if (argv.length === 1 && argv[0] === '--descargar') {
      const r = await ordenDescargar(opciones);
      return { codigo: 0, mensajes: [`Descargas: ${r.nuevos} archivos nuevos, ${r.repetidos} ya estaban.`] };
    }
    return { codigo: 1, mensajes: [`Opción no reconocida. ${USO}`] };
  } catch (e) {
    return { codigo: 1, mensajes: [`ERROR: ${e.message}`] };
  }
}

const esPrincipal = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (esPrincipal) {
  const { codigo, mensajes } = await ejecutar(process.argv.slice(2));
  for (const m of mensajes) (codigo === 0 ? console.log : console.error)(m);
  process.exit(codigo);
}
