// Servicio de estadísticas (spec 21.13). Rutas, CORS, límites, huella y D1. Sin registros: nunca se escribe nada de la petición.
// La validación y el percentil salen de js/estadisticas.js (la misma que usa el juego); wrangler lo empaqueta.
import { validarEnvio, validarCampos, maximoEstadistica, valoresPleno, SIN_MODO } from '../../js/estadisticas.js';
import { fechaMadrid, sumarDias } from '../../js/diario.js';

export const MAX_CUERPO_BYTES = 512;

export const SQL = Object.freeze({
  insertarEnvio: 'INSERT INTO envios (huella, fecha, modo, valor) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (huella) DO NOTHING',
  sumarHistograma:
    "INSERT INTO histogramas (juego, fecha, modo, conteos) SELECT ?1, ?2, ?3, ?4 WHERE changes() = 1 ON CONFLICT (juego, fecha, modo) DO UPDATE SET conteos = json_replace(conteos, '$[' || ?5 || ']', json_extract(conteos, '$[' || ?5 || ']') + 1)",
  leerEnvio: 'SELECT modo, valor FROM envios WHERE huella = ?1',
  borrarEnvio: 'DELETE FROM envios WHERE huella = ?1',
  leerHistograma: 'SELECT conteos FROM histogramas WHERE juego = ?1 AND fecha = ?2 AND modo = ?3',
  limpiar: 'DELETE FROM envios WHERE fecha < ?1'
});

const encoder = new TextEncoder();

// Lee el cuerpo en streaming con tope: null si lo supera (con o sin Content-Length).
async function leerCuerpoLimitado(request, maximo) {
  if (!request.body) return '';
  const lector = request.body.getReader();
  const trozos = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    total += value.byteLength;
    if (total > maximo) {
      await lector.cancel().catch(() => {});
      return null;
    }
    trozos.push(value);
  }
  const todo = new Uint8Array(total);
  let pos = 0;
  for (const t of trozos) {
    todo.set(t, pos);
    pos += t.byteLength;
  }
  return new TextDecoder().decode(todo);
}

async function sha256Hex(texto) {
  const resumen = await crypto.subtle.digest('SHA-256', encoder.encode(texto));
  return [...new Uint8Array(resumen)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// {n, peores, plenos} de un histograma (lista de max+1 enteros) para un valor. null si el histograma no es válido.
export function resumenHistograma(conteos, juego, modo, valor) {
  const max = maximoEstadistica(juego, modo === SIN_MODO ? null : modo);
  if (max === null || !Array.isArray(conteos) || conteos.length !== max + 1 || !conteos.every((c) => Number.isInteger(c) && c >= 0)) return null;
  const suma = (valores) => valores.reduce((a, v) => a + conteos[v], 0);
  const todos = conteos.map((_, v) => v);
  return {
    n: suma(todos),
    peores: suma(todos.filter((v) => v < valor)),
    plenos: suma(valoresPleno(juego, modo === SIN_MODO ? null : modo))
  };
}

export function crearManejador(env, { ahora = () => Date.now() } = {}) {
  const origen = env.ORIGEN;

  const cabeceras = () => ({
    'Access-Control-Allow-Origin': origen,
    Vary: 'Origin',
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json'
  });
  const responder = (estado, cuerpo) => new Response(JSON.stringify(cuerpo), { status: estado, headers: cabeceras() });
  const error = (estado, motivo) => responder(estado, { error: motivo });

  // Rate limiting nativo; la clave es un hash de la IP con la sal: el binding y este código nunca guardan la IP.
  async function dentroDelLimite(limitador, request) {
    if (!limitador || typeof limitador.limit !== 'function') return true;
    const clave = await sha256Hex(`${env.SAL}|${request.headers.get('CF-Connecting-IP') ?? ''}`);
    const { success } = await limitador.limit({ key: clave });
    return success !== false;
  }

  async function estadisticasDe(juego, fecha, modo, valor) {
    const fila = await env.DB.prepare(SQL.leerHistograma).bind(juego, fecha, modo).first();
    if (!fila) return { n: 0, peores: 0, plenos: 0 };
    let conteos;
    try {
      conteos = JSON.parse(fila.conteos);
    } catch {
      return null;
    }
    return resumenHistograma(conteos, juego, modo, valor);
  }

  async function postResultado(request) {
    if (!(await dentroDelLimite(env.LIMITE_ENVIOS, request))) return error(429, 'limite');
    const declarado = Number(request.headers.get('Content-Length'));
    if (Number.isFinite(declarado) && declarado > MAX_CUERPO_BYTES) return error(400, 'invalido');
    const texto = await leerCuerpoLimitado(request, MAX_CUERPO_BYTES);
    if (texto === null) return error(400, 'invalido');
    let obj;
    try {
      obj = JSON.parse(texto);
    } catch {
      return error(400, 'invalido');
    }
    const envio = validarEnvio(obj, ahora());
    if (envio === null) return error(400, 'invalido');
    if (typeof env.SAL !== 'string' || env.SAL === '') return error(500, 'interno');

    const huella = (await sha256Hex(`${env.SAL}|${envio.dispositivo}|${envio.juego}|${envio.fecha}`)).slice(0, 32);
    const max = maximoEstadistica(envio.juego, envio.modo === SIN_MODO ? null : envio.modo);
    const ceros = new Array(max + 1).fill(0);
    ceros[envio.valor] = 1;
    // Un lote es una transacción: o se apunta el envío y se cuenta, o ninguna de las dos cosas.
    const [alta] = await env.DB.batch([
      env.DB.prepare(SQL.insertarEnvio).bind(huella, envio.fecha, envio.modo, envio.valor),
      env.DB.prepare(SQL.sumarHistograma).bind(envio.juego, envio.fecha, envio.modo, JSON.stringify(ceros), envio.valor)
    ]);
    let modo = envio.modo;
    let valor = envio.valor;
    let estado = 'nuevo';
    if (alta?.meta?.changes === 1) {
      // nuevo: ya contado en el lote
    } else {
      const guardado = await env.DB.prepare(SQL.leerEnvio).bind(huella).first();
      if (!guardado) return error(500, 'interno');
      modo = guardado.modo;
      valor = guardado.valor;
      estado = 'repetido';
    }
    const resumen = await estadisticasDe(envio.juego, envio.fecha, modo, valor);
    if (resumen === null) return error(500, 'interno');
    return responder(200, estado === 'nuevo' ? { estado, ...resumen } : { estado, ...resumen, modo, valor });
  }

  async function getPercentil(url, request) {
    if (!(await dentroDelLimite(env.LIMITE_CONSULTAS, request))) return error(429, 'limite');
    const p = url.searchParams;
    const textoValor = p.get('valor');
    if (typeof textoValor !== 'string' || !/^\d{1,4}$/.test(textoValor)) return error(400, 'invalido');
    const modoPedido = p.get('modo');
    const campos = validarCampos(
      { juego: p.get('juego'), fecha: p.get('fecha'), modo: modoPedido === SIN_MODO ? null : modoPedido, valor: Number(textoValor) },
      ahora()
    );
    if (campos === null) return error(400, 'invalido');
    const resumen = await estadisticasDe(campos.juego, campos.fecha, campos.modo, campos.valor);
    if (resumen === null) return error(500, 'interno');
    return responder(200, resumen);
  }

  return {
    async fetch(request) {
      try {
        const url = new URL(request.url);
        const ruta = url.pathname;
        const conocida = ruta === '/v1/resultado' || ruta === '/v1/percentil' || ruta === '/v1/salud';
        if (request.method === 'OPTIONS') {
          return new Response(null, {
            status: 204,
            headers: { ...cabeceras(), 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' }
          });
        }
        if (!conocida) return error(404, 'no_encontrado');
        if (ruta === '/v1/salud') {
          if (request.method !== 'GET') return error(405, 'metodo');
          return responder(200, { limite: Boolean(env.LIMITE_ENVIOS && env.LIMITE_CONSULTAS) });
        }
        if (request.method !== (ruta === '/v1/resultado' ? 'POST' : 'GET')) return error(405, 'metodo');
        if (request.headers.get('Origin') !== origen) return error(403, 'origen');
        return ruta === '/v1/resultado' ? await postResultado(request) : await getPercentil(url, request);
      } catch {
        return error(500, 'interno'); // sin registros: nada de la petición sale de aquí
      }
    },

    // Borra los envíos de hace más de 2 días (los histogramas, solo recuentos, se quedan).
    async scheduled() {
      await env.DB.prepare(SQL.limpiar).bind(sumarDias(fechaMadrid(ahora()), -2)).run();
    }
  };
}
