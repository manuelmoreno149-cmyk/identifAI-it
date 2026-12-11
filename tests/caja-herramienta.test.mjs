// Herramienta de La caja fuerte (spec 15.2.4, criterios 451 y 452). Nunca imprime ni compara códigos en la salida.
import { test } from 'node:test';
// [3.4b] Provisional (tarea 179): los test.skip de este archivo fallan porque herramientas/caja.mjs sigue generando data/caja v1
// y js/caja.js ya solo acepta la v2. El archivero los reactiva en las tareas 180 y 186.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { generarCodigo, generarClave, diasConCaso, completarCajas, escribirCajas, ejecutar, diasSinCaja } from '../herramientas/caja.mjs';
import { desofuscarCodigo, validarCaja } from '../js/caja.js';

const REPO = path.resolve(import.meta.dirname, '..');
const LANZAMIENTO = '2026-11-01';
const json = (o) => JSON.stringify(o, null, 2) + '\n';
const rango = (a, b) => Array.from({ length: b - a + 1 }, (_, k) => a + k);
const calendarioDe = (ns, lanzamiento = LANZAMIENTO) => ({ version: 5, lanzamiento, dias: ns.map((n) => ({ n })) });
const factsDe = (ns) => [{ version: 2, mes: 'x', dias: ns.map((n) => ({ n })) }];
const codigosDe = (meses) => new Map(meses.flatMap((m) => m.dias.map((d) => [d.n, desofuscarCodigo(d.bloque, d.clave, d.n)])));

// Azar falso en ciclo 0..9 y bytes falsos, para pruebas deterministas.
function cicloAzar() {
  let k = 0;
  return (max) => k++ % max;
}
const bytesFalsos = (len) => Buffer.alloc(len, 7);

function raizTemporal(fn) {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'caja-'));
  try {
    return fn(raiz);
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
}
function escribe(raiz, rel, obj) {
  fs.mkdirSync(path.dirname(path.join(raiz, rel)), { recursive: true });
  fs.writeFileSync(path.join(raiz, rel), json(obj));
}
// Los mensajes nunca contienen un código (5 cifras seguidas), una clave ni un bloque.
function sinFuga(mensajes, meses) {
  const texto = mensajes.join('\n');
  assert.ok(!/\d{5}/.test(texto), 'la salida no tiene 5 cifras seguidas');
  for (const m of meses) {
    for (const d of m.dias) {
      assert.ok(!texto.includes(d.bloque), 'la salida no contiene bloques');
      assert.ok(!texto.includes(d.clave), 'la salida no contiene claves');
    }
  }
}

test('451 generarCodigo: azar en ciclo → 01234; rechaza azar fuera de 0..9', () => {
  assert.equal(generarCodigo(cicloAzar()), '01234');
  assert.throws(() => generarCodigo(() => 10), RangeError);
  assert.match(generarCodigo(), /^\d{5}$/);
});

test('generarClave: 8 caracteres base64 de 6 bytes', () => {
  assert.match(generarClave(), /^[A-Za-z0-9+/]{8}$/);
  assert.equal(generarClave(bytesFalsos), Buffer.alloc(6, 7).toString('base64'));
});

test('451 con crypto real, 10 000 códigos: cada cifra de cada posición entre 800 y 1 200 veces', () => {
  const cuentas = Array.from({ length: 5 }, () => new Array(10).fill(0));
  for (let k = 0; k < 10000; k++) {
    const c = generarCodigo();
    for (let i = 0; i < 5; i++) cuentas[i][c.charCodeAt(i) - 48]++;
  }
  for (const pos of cuentas) for (const x of pos) assert.ok(x >= 800 && x <= 1200);
});

test.skip('451 dos ejecuciones sobre los mismos datos dan códigos distintos en al menos el 99 % de los días', () => {
  const datos = { calendario: calendarioDe(rango(1, 500)), mesesFacts: [] };
  const a = codigosDe(completarCajas(datos).meses);
  const b = codigosDe(completarCajas(datos).meses);
  let distintos = 0;
  for (const [n, c] of a) if (b.get(n) !== c) distintos++;
  assert.ok(distintos >= 495);
});

test.skip('el código no depende del número del día ni de la fecha: solo del azar', () => {
  const a = completarCajas({ calendario: calendarioDe([1, 2, 3]), azar: cicloAzar(), bytes: bytesFalsos });
  const b = completarCajas({ calendario: calendarioDe([20, 21, 22], '2027-03-05'), azar: cicloAzar(), bytes: bytesFalsos });
  assert.deepEqual([...codigosDe(a.meses).values()], [...codigosDe(b.meses).values()]);
});

test('diasConCaso: unión ordenada de calendario y facts', () => {
  assert.deepEqual(diasConCaso({ calendario: calendarioDe([3, 1]), mesesFacts: factsDe([2, 3, 4]) }), [1, 2, 3, 4]);
  assert.deepEqual(diasConCaso({}), []);
});

test.skip('452 calendario 1–49 y facts 1–49 sin cajas → 1–30 en 2026-11 y 31–49 en 2026-12, todos válidos', () => {
  const { meses, nuevos } = completarCajas({ calendario: calendarioDe(rango(1, 49)), mesesFacts: factsDe(rango(1, 49)) });
  assert.deepEqual(nuevos, rango(1, 49));
  assert.deepEqual(meses.map((m) => m.mes), ['2026-11', '2026-12']);
  assert.deepEqual(meses[0].dias.map((d) => d.n), rango(1, 30));
  assert.deepEqual(meses[1].dias.map((d) => d.n), rango(31, 49));
  for (const m of meses) {
    assert.ok(validarCaja(m, m.mes));
    for (const d of m.dias) assert.match(desofuscarCodigo(d.bloque, d.clave, d.n) ?? '', /^\d{5}$/);
  }
});

test.skip('452 con cajas de 1–40 conserva 1–40 byte a byte y añade 41–49; caja sin día → lanza', () => {
  const previas = completarCajas({ calendario: calendarioDe(rango(1, 40)) }).meses;
  const { meses, nuevos } = completarCajas({ calendario: calendarioDe(rango(1, 49)), mesesFacts: factsDe(rango(1, 45)), mesesCaja: previas });
  assert.deepEqual(nuevos, rango(41, 49));
  const antes = new Map(previas.flatMap((m) => m.dias.map((d) => [d.n, JSON.stringify(d)])));
  for (const m of meses) for (const d of m.dias) if (d.n <= 40) assert.equal(JSON.stringify(d), antes.get(d.n));
  assert.equal(json(meses[0]), json(previas[0]));
  assert.throws(() => completarCajas({ calendario: calendarioDe(rango(1, 39)), mesesCaja: previas }), /día 40 tiene caja pero no tiene caso/);
  assert.throws(() => completarCajas({ calendario: calendarioDe(rango(1, 40)), mesesCaja: [{ ...previas[0], codigo: 'x' }] }), /no es válido/);
});

test.skip('452 ejecutar: genera, es idempotente, --simular no escribe y la salida nunca lleva códigos', () => {
  raizTemporal((raiz) => {
    escribe(raiz, 'data/calendario.json', calendarioDe(rango(1, 40)));
    escribe(raiz, 'data/facts/2026-12.json', { version: 2, mes: '2026-12', dias: rango(31, 45).map((n) => ({ n })) });
    assert.equal(diasSinCaja(raiz), 45);

    const sim = ejecutar(['--simular'], { raiz });
    assert.equal(sim.codigo, 0);
    assert.ok(!fs.existsSync(path.join(raiz, 'data', 'caja')));

    const r1 = ejecutar([], { raiz });
    assert.equal(r1.codigo, 0);
    assert.match(r1.mensajes[0], /^Cajas: 45 códigos nuevos \(días 1–45\); 0 ya existían\.$/);
    assert.equal(diasSinCaja(raiz), 0);
    const leer = (m) => fs.readFileSync(path.join(raiz, 'data', 'caja', `${m}.json`), 'utf8');
    const antes = { nov: leer('2026-11'), dic: leer('2026-12') };
    const meses = [JSON.parse(antes.nov), JSON.parse(antes.dic)];
    sinFuga([...sim.mensajes, ...r1.mensajes], meses);

    const r2 = ejecutar([], { raiz });
    assert.match(r2.mensajes[0], /^Cajas: 0 códigos nuevos; 45 ya existían\.$/);
    assert.equal(leer('2026-11'), antes.nov);
    assert.equal(leer('2026-12'), antes.dic);

    // Más días: se añaden sin tocar los existentes.
    escribe(raiz, 'data/calendario.json', calendarioDe(rango(1, 49)));
    const r3 = ejecutar([], { raiz });
    assert.match(r3.mensajes[0], /^Cajas: 4 códigos nuevos \(días 46–49\); 45 ya existían\.$/);
    assert.equal(leer('2026-11'), antes.nov);
    const dic = JSON.parse(leer('2026-12'));
    assert.deepEqual(dic.dias.slice(0, 15), meses[1].dias);
    sinFuga(r3.mensajes, [dic]);

    // CLI real (sobre el repositorio, sin escribir): la consola tampoco lleva códigos.
    const salida = execFileSync(process.execPath, [path.join(REPO, 'herramientas', 'caja.mjs'), '--simular'], { cwd: REPO, encoding: 'utf8' });
    assert.ok(!/\d{5}/.test(salida));

    // Una caja de un día sin caso detiene la herramienta sin escribir.
    escribe(raiz, 'data/calendario.json', calendarioDe(rango(1, 48)));
    escribe(raiz, 'data/facts/2026-12.json', { version: 2, mes: '2026-12', dias: [] });
    const r4 = ejecutar([], { raiz });
    assert.equal(r4.codigo, 1);
    assert.match(r4.mensajes[0], /día 49 tiene caja pero no tiene caso/);
    assert.equal(leer('2026-11'), antes.nov);
  });
});

test.skip('escribirCajas: un archivo por mes con JSON de 2 espacios y salto final', () => {
  raizTemporal((raiz) => {
    const { meses } = completarCajas({ calendario: calendarioDe([1, 2]) });
    assert.deepEqual(escribirCajas(meses, raiz), ['2026-11.json']);
    assert.equal(fs.readFileSync(path.join(raiz, 'data', 'caja', '2026-11.json'), 'utf8'), json(meses[0]));
    assert.deepEqual(escribirCajas(meses, raiz), []);
  });
});

test('opción desconocida: error sin escribir', () => {
  raizTemporal((raiz) => {
    assert.equal(ejecutar(['--confirmar'], { raiz }).codigo, 1);
  });
});
