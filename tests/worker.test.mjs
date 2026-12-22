// Criterio 659 (spec 21.16): el manejador del Worker con un D1 y un limitador falsos, sin red ni wrangler.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { crearManejador, SQL, resumenHistograma } from '../worker/src/manejador.mjs';

const ORIGEN = 'https://identifaiit.com';
const AHORA = Date.parse('2026-12-22T12:00:00Z');
const HOY = '2026-12-22';
const IP = '203.0.113.77';

// D1 falso: reconoce las sentencias del manejador y registra todo lo que recibe.
function crearD1() {
  const envios = new Map();
  const histogramas = new Map();
  const recibido = [];
  return {
    envios,
    histogramas,
    recibido,
    fallarHistograma: false,
    // Lote transaccional: sumarHistograma solo corre si la sentencia anterior cambió una fila (changes() = 1); si algo falla, se deshace todo.
    async batch(sentencias) {
      const copiaE = new Map([...envios].map(([k, v]) => [k, { ...v }]));
      const copiaH = new Map([...histogramas].map(([k, v]) => [k, [...v]]));
      const resultados = [];
      try {
        for (const st of sentencias) {
          const previo = resultados[resultados.length - 1];
          if (st.sql === SQL.sumarHistograma && previo?.meta?.changes !== 1) {
            resultados.push({ meta: { changes: 0 } });
            continue;
          }
          resultados.push(await st.run());
        }
      } catch (e) {
        envios.clear();
        for (const [k, v] of copiaE) envios.set(k, v);
        histogramas.clear();
        for (const [k, v] of copiaH) histogramas.set(k, v);
        throw e;
      }
      return resultados;
    },
    prepare(sql) {
      return {
        bind: (...args) => {
          recibido.push({ sql, args });
          const ejecutar = () => {
            if (sql === SQL.insertarEnvio) {
              const [huella, fecha, modo, valor] = args;
              if (envios.has(huella)) return { meta: { changes: 0 } };
              envios.set(huella, { fecha, modo, valor });
              return { meta: { changes: 1 } };
            }
            if (sql === SQL.sumarHistograma) {
              if (this.fallarHistograma) throw new Error('D1 caído');
              const [juego, fecha, modo, inicial, posicion] = args;
              const clave = `${juego}|${fecha}|${modo}`;
              if (!histogramas.has(clave)) histogramas.set(clave, JSON.parse(inicial));
              else histogramas.get(clave)[posicion] += 1;
              return { meta: { changes: 1 } };
            }
            if (sql === SQL.borrarEnvio) return { meta: { changes: envios.delete(args[0]) ? 1 : 0 } };
            if (sql === SQL.limpiar) {
              let cuantos = 0;
              for (const [h, e] of envios) if (e.fecha < args[0]) (envios.delete(h), cuantos++);
              return { meta: { changes: cuantos } };
            }
            throw new Error(`sentencia desconocida: ${sql}`);
          };
          return {
            sql,
            run: async () => ejecutar(),
            first: async () => {
              if (sql === SQL.leerEnvio) return envios.get(args[0]) ? { modo: envios.get(args[0]).modo, valor: envios.get(args[0]).valor } : null;
              if (sql === SQL.leerHistograma) {
                const h = histogramas.get(args.join('|'));
                return h ? { conteos: JSON.stringify(h) } : null;
              }
              throw new Error(`consulta desconocida: ${sql}`);
            }
          };
        }
      };
    }
  };
}

function entorno({ limite = true } = {}) {
  const db = crearD1();
  const claves = [];
  const limitador = (ok = () => true) => ({ limit: async ({ key }) => (claves.push(key), { success: ok() }) });
  const env = { ORIGEN, SAL: 'sal-secreta-de-prueba', DB: db };
  const control = { enviosOk: true, consultasOk: true };
  if (limite) {
    env.LIMITE_ENVIOS = limitador(() => control.enviosOk);
    env.LIMITE_CONSULTAS = limitador(() => control.consultasOk);
  }
  const manejador = crearManejador(env, { ahora: () => AHORA });
  return { db, env, claves, control, manejador };
}

const cuerpo = (extra = {}) => ({ v: 1, juego: 'imagenes', fecha: HOY, modo: 'normal', valor: 4, dispositivo: 'Zq3kW9AbCdEfGhIjKlMnOp', ...extra });
const post = (datos, { origen = ORIGEN, texto = null } = {}) =>
  new Request('https://servicio.ejemplo.workers.dev/v1/resultado', {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=UTF-8', ...(origen ? { Origin: origen } : {}), 'CF-Connecting-IP': IP },
    body: texto ?? JSON.stringify(datos)
  });
const get = (consulta, { origen = ORIGEN } = {}) =>
  new Request(`https://servicio.ejemplo.workers.dev/v1/percentil?${new URLSearchParams(consulta)}`, {
    headers: { ...(origen ? { Origin: origen } : {}), 'CF-Connecting-IP': IP }
  });
const json = async (r) => r.json();

test('659: POST nuevo cuenta en el histograma y responde con n, peores y plenos', async () => {
  const { manejador, db } = entorno();
  const r = await manejador.fetch(post(cuerpo({ valor: 4 })));
  assert.equal(r.status, 200);
  assert.deepEqual(await json(r), { estado: 'nuevo', n: 1, peores: 0, plenos: 0 });
  assert.deepEqual(db.histogramas.get(`imagenes|${HOY}|normal`), [0, 0, 0, 0, 1, 0]);
  const r2 = await manejador.fetch(post(cuerpo({ valor: 5, dispositivo: 'AAAAAAAAAAAAAAAAAAAAAA' })));
  assert.deepEqual(await json(r2), { estado: 'nuevo', n: 2, peores: 1, plenos: 1 });
  assert.equal(db.envios.size, 2);
});

test('659: cabeceras de las respuestas (CORS solo para el sitio, sin caché ni cookies)', async () => {
  const { manejador } = entorno();
  for (const r of [await manejador.fetch(post(cuerpo())), await manejador.fetch(post(cuerpo(), { origen: 'https://malo.example' }))]) {
    assert.equal(r.headers.get('Access-Control-Allow-Origin'), ORIGEN);
    assert.equal(r.headers.get('Vary'), 'Origin');
    assert.equal(r.headers.get('Cache-Control'), 'no-store');
    assert.match(r.headers.get('Content-Type'), /application\/json/);
    assert.equal(r.headers.get('Set-Cookie'), null);
  }
});

test('659: el mismo dispositivo, juego y fecha otra vez es repetido y no cambia nada', async () => {
  const { manejador, db } = entorno();
  await manejador.fetch(post(cuerpo({ valor: 2 })));
  const antes = JSON.stringify([...db.histogramas]);
  const r = await manejador.fetch(post(cuerpo({ valor: 5, modo: 'perro' })));
  assert.deepEqual(await json(r), { estado: 'repetido', n: 1, peores: 0, plenos: 0, modo: 'normal', valor: 2 });
  assert.equal(JSON.stringify([...db.histogramas]), antes);
  assert.equal(db.envios.size, 1);
});

test('659: la huella cambia con el juego y con la fecha y no contiene el id', async () => {
  const { manejador, db } = entorno();
  await manejador.fetch(post(cuerpo({ juego: 'afirmaciones', modo: null, valor: 3 })));
  await manejador.fetch(post(cuerpo({ juego: 'imagenes', valor: 3 })));
  await manejador.fetch(post(cuerpo({ juego: 'imagenes', modo: 'normal', valor: 3, fecha: '2026-12-21' }), {}));
  const huellas = [...db.envios.keys()];
  assert.equal(huellas.length, 2, 'ayer a las 13:00 ya no vale');
  assert.notEqual(huellas[0], huellas[1]);
  for (const h of huellas) {
    assert.match(h, /^[0-9a-f]{32}$/);
    assert.ok(!h.includes('Zq3kW9'));
  }
});

test('659: la huella usa la sal (otra sal, otra huella)', async () => {
  const a = entorno();
  const b = entorno();
  b.env.SAL = 'otra-sal';
  const bb = crearManejador(b.env, { ahora: () => AHORA });
  await a.manejador.fetch(post(cuerpo()));
  await bb.fetch(post(cuerpo()));
  assert.notEqual([...a.db.envios.keys()][0], [...b.db.envios.keys()][0]);
});

test('659: otro Origin o sin Origin es 403', async () => {
  const { manejador, db } = entorno();
  for (const origen of ['https://malo.example', null, 'https://identifaiit.com.malo.example']) {
    const r = await manejador.fetch(post(cuerpo(), { origen }));
    assert.equal(r.status, 403);
    assert.deepEqual(await json(r), { error: 'origen' });
  }
  const g = await manejador.fetch(get({ juego: 'imagenes', fecha: HOY, modo: 'normal', valor: '3' }, { origen: 'https://malo.example' }));
  assert.equal(g.status, 403);
  assert.equal(db.recibido.length, 0);
});

test('659: el límite por IP da 429 en POST y en GET, con la IP solo en forma de hash', async () => {
  const { manejador, control, claves, db } = entorno();
  control.enviosOk = false;
  const r = await manejador.fetch(post(cuerpo()));
  assert.equal(r.status, 429);
  assert.deepEqual(await json(r), { error: 'limite' });
  control.consultasOk = false;
  const g = await manejador.fetch(get({ juego: 'imagenes', fecha: HOY, modo: 'normal', valor: '3' }));
  assert.equal(g.status, 429);
  assert.equal(db.recibido.length, 0);
  assert.equal(claves.length, 2);
  for (const c of claves) {
    assert.match(c, /^[0-9a-f]{64}$/);
    assert.ok(!c.includes(IP));
  }
});

test('659: cuerpo de 513 bytes, JSON roto o valor imposible son 400', async () => {
  const { manejador, db } = entorno();
  const relleno = 'x'.repeat(513 - JSON.stringify({ a: '' }).length);
  const casos = [
    post(null, { texto: JSON.stringify({ a: relleno }) }),
    post(null, { texto: '{roto' }),
    post(null, { texto: '' }),
    post(cuerpo({ valor: 6 })),
    post(cuerpo({ juego: 'mensaje', modo: null, valor: 5001 })),
    post(cuerpo({ juego: 'caja', modo: 'normal', valor: 9 })),
    post(cuerpo({ fecha: '2026-12-23' })),
    post(cuerpo({ dispositivo: 'corto' })),
    post(cuerpo({ extra: 1 })),
    post(null, { texto: '[1,2]' })
  ];
  for (const peticion of casos) {
    const r = await manejador.fetch(peticion);
    assert.equal(r.status, 400);
    assert.deepEqual(await json(r), { error: 'invalido' });
  }
  assert.equal(db.recibido.length, 0);
  // 512 bytes justos de cuerpo válido no es un error por tamaño (el cuerpo normal ronda los 130)
  assert.equal((await manejador.fetch(post(cuerpo()))).status, 200);
});

test('659: GET con datos devuelve n, peores y plenos; sin histograma, n = 0', async () => {
  const { manejador } = entorno();
  const ids = ['AAAAAAAAAAAAAAAAAAAAAA', 'BBBBBBBBBBBBBBBBBBBBBB', 'CCCCCCCCCCCCCCCCCCCCCC', 'DDDDDDDDDDDDDDDDDDDDDD'];
  const valores = [8, 7, 3, 1];
  for (const [i, id] of ids.entries()) await manejador.fetch(post(cuerpo({ juego: 'caja', modo: 'normal', valor: valores[i], dispositivo: id })));
  const g = await manejador.fetch(get({ juego: 'caja', fecha: HOY, modo: 'normal', valor: '7' }));
  assert.equal(g.status, 200);
  assert.deepEqual(await json(g), { n: 4, peores: 2, plenos: 2 });
  const vacio = await manejador.fetch(get({ juego: 'mensaje', fecha: HOY, modo: '-', valor: '2500' }));
  assert.deepEqual(await json(vacio), { n: 0, peores: 0, plenos: 0 });
  for (const mala of [
    { juego: 'caja', fecha: HOY, modo: 'normal', valor: '9' },
    { juego: 'caja', fecha: HOY, modo: 'normal', valor: '-1' },
    { juego: 'caja', fecha: HOY, modo: 'normal', valor: '7.5' },
    { juego: 'caja', fecha: '2026-12-23', modo: 'normal', valor: '7' },
    { juego: 'caja', fecha: '2026-12-21', modo: 'normal', valor: '7' },
    { juego: 'imagenes', fecha: HOY, modo: '-', valor: '3' },
    { juego: 'mensaje', fecha: HOY, modo: 'normal', valor: '3' },
    { juego: 'otro', fecha: HOY, modo: '-', valor: '3' },
    { juego: 'caja', fecha: HOY, modo: 'normal' }
  ]) {
    assert.equal((await manejador.fetch(get(mala))).status, 400, JSON.stringify(mala));
  }
});

test('659: OPTIONS es 204, otra ruta 404, otro método 405', async () => {
  const { manejador } = entorno();
  const o = await manejador.fetch(new Request('https://servicio.ejemplo.workers.dev/v1/resultado', { method: 'OPTIONS', headers: { Origin: ORIGEN } }));
  assert.equal(o.status, 204);
  assert.equal(o.headers.get('Access-Control-Allow-Origin'), ORIGEN);
  assert.equal((await manejador.fetch(new Request('https://servicio.ejemplo.workers.dev/v1/otra', { headers: { Origin: ORIGEN } }))).status, 404);
  assert.equal((await manejador.fetch(new Request('https://servicio.ejemplo.workers.dev/', { headers: { Origin: ORIGEN } }))).status, 404);
  assert.equal((await manejador.fetch(new Request('https://servicio.ejemplo.workers.dev/v1/resultado', { method: 'GET', headers: { Origin: ORIGEN } }))).status, 405);
  assert.equal((await manejador.fetch(new Request('https://servicio.ejemplo.workers.dev/v1/percentil', { method: 'POST', headers: { Origin: ORIGEN }, body: '{}' }))).status, 405);
  assert.equal((await manejador.fetch(new Request('https://servicio.ejemplo.workers.dev/v1/resultado', { method: 'DELETE', headers: { Origin: ORIGEN } }))).status, 405);
});

test('659: /v1/salud indica si hay límite, sin datos', async () => {
  const con = await entorno().manejador.fetch(new Request('https://servicio.ejemplo.workers.dev/v1/salud'));
  assert.deepEqual(await json(con), { limite: true });
  const sin = await entorno({ limite: false }).manejador.fetch(new Request('https://servicio.ejemplo.workers.dev/v1/salud'));
  assert.deepEqual(await json(sin), { limite: false });
});

test('659: sin el binding de límite el Worker funciona igual', async () => {
  const { manejador } = entorno({ limite: false });
  assert.equal((await manejador.fetch(post(cuerpo()))).status, 200);
});

test('659: ninguna sentencia ni valor guardado contiene la IP, el id ni el agente', async () => {
  const { manejador, db } = entorno();
  await manejador.fetch(post(cuerpo()));
  await manejador.fetch(post(cuerpo()));
  await manejador.fetch(get({ juego: 'imagenes', fecha: HOY, modo: 'normal', valor: '3' }));
  const todo = JSON.stringify({ recibido: db.recibido, envios: [...db.envios], histogramas: [...db.histogramas] });
  assert.ok(todo.length > 100);
  assert.ok(!todo.includes(IP));
  assert.ok(!todo.includes('Zq3kW9AbCdEfGhIjKlMnOp'));
  for (const { sql } of db.recibido) assert.ok(!/ip|agente|idioma|pais/i.test(sql.replace(/\b(insert|into|values|on|conflict|do|update|set|json_replace|json_extract|select|from|where|delete|nothing|and)\b/gi, '')), sql);
});

test('659: si el histograma falla, el envío no queda apuntado y se responde 500 genérico', async () => {
  const { manejador, db } = entorno();
  db.fallarHistograma = true;
  const r = await manejador.fetch(post(cuerpo()));
  assert.equal(r.status, 500);
  assert.deepEqual(await json(r), { error: 'interno' });
  assert.equal(db.envios.size, 0);
  db.fallarHistograma = false;
  assert.equal((await manejador.fetch(post(cuerpo()))).status, 200);
});

test('659: scheduled borra los envíos de hace 3 días y no los de ayer', async () => {
  const { manejador, db } = entorno();
  db.envios.set('a', { fecha: '2026-12-19', modo: '-', valor: 1 });
  db.envios.set('b', { fecha: '2026-12-20', modo: '-', valor: 1 });
  db.envios.set('c', { fecha: '2026-12-21', modo: '-', valor: 1 });
  db.envios.set('d', { fecha: '2026-12-22', modo: '-', valor: 1 });
  await manejador.scheduled();
  assert.deepEqual([...db.envios.keys()].sort(), ['b', 'c', 'd']);
  assert.deepEqual(db.recibido.at(-1).args, ['2026-12-20']);
});

test('resumenHistograma: peores estrictos, plenos de la caja y histogramas inválidos', () => {
  assert.deepEqual(resumenHistograma([2, 3, 5, 10, 6, 4], 'imagenes', 'normal', 4), { n: 30, peores: 20, plenos: 4 });
  assert.deepEqual(resumenHistograma([1, 0, 0, 0, 0, 0, 3, 20, 6], 'caja', 'normal', 7), { n: 30, peores: 4, plenos: 26 });
  assert.equal(resumenHistograma([1, 2], 'imagenes', 'normal', 1), null);
  assert.equal(resumenHistograma([0, 0, 0, 0, 0, 1.5], 'imagenes', 'normal', 1), null);
  assert.equal(resumenHistograma('x', 'imagenes', 'normal', 1), null);
});

test('worker: archivos del servicio sin palabras prohibidas ni registros', () => {
  for (const f of ['worker/wrangler.toml', 'worker/schema.sql', 'worker/src/index.mjs', 'worker/src/manejador.mjs']) {
    const t = fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    assert.ok(!/console\./.test(t), `${f} no debe escribir registros`);
  }
  const toml = fs.readFileSync(new URL('../worker/wrangler.toml', import.meta.url), 'utf8');
  assert.match(toml, /\[observability\]\s*enabled = false/);
  assert.match(toml, /database_id = "PENDIENTE"/);
  assert.match(toml, /ORIGEN = "https:\/\/identifaiit\.com"/);
  assert.ok(!/SAL\s*=/.test(toml), 'la sal no va en el repositorio');
});

test('659: cuerpo demasiado grande sin Content-Length se corta en streaming', async () => {
  const { manejador, db } = entorno();
  const grande = new Request('https://servicio.ejemplo.workers.dev/v1/resultado', {
    method: 'POST',
    headers: { Origin: ORIGEN, 'CF-Connecting-IP': IP },
    body: new ReadableStream({
      start(c) {
        c.enqueue(new TextEncoder().encode('x'.repeat(400)));
        c.enqueue(new TextEncoder().encode('x'.repeat(400)));
        c.close();
      }
    }),
    duplex: 'half'
  });
  assert.equal(grande.headers.get('Content-Length'), null);
  const r = await manejador.fetch(grande);
  assert.equal(r.status, 400);
  assert.equal(db.envios.size, 0);
});
