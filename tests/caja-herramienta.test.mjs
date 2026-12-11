// Herramienta de La caja fuerte (spec 15.2.4, criterios 451 y 452; 3.4b, data/caja v3, 16.2). Nunca imprime códigos en la salida.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { generarCodigo, generarClave, cajasConDia, completarCajas, escribirCajas, ejecutar, diasSinCaja, cajasQueFaltan } from '../herramientas/caja.mjs';
import { desofuscarCodigo, validarCaja } from '../js/caja.js';

const REPO = path.resolve(import.meta.dirname, '..');
const LANZAMIENTO = '2026-11-01';
const json = (o) => JSON.stringify(o, null, 2) + '\n';
const rango = (a, b) => Array.from({ length: b - a + 1 }, (_, k) => a + k);
const calendarioDe = (ns, lanzamiento = LANZAMIENTO) => ({ version: 5, lanzamiento, dias: ns.map((n) => ({ n })) });
const factsDe = (ns) => [{ version: 2, mes: 'x', dias: ns.map((n) => ({ n })) }];
const codigosDe = (meses, longitud = 5) =>
  new Map(meses.flatMap((m) => m.dias.map((d) => [d.n, desofuscarCodigo(longitud === 4 ? d.bloque4 : d.bloque5, d.clave, d.n, longitud)])));
const sinRepetidas = (c) => new Set(c).size === c.length;
// Un archivo v1 como los que había antes de la 3.4b (bloques con formato válido; su contenido no importa).
const mesV1 = (mes, ns) => ({ version: 1, mes, dias: ns.map((n) => ({ n, clave: 'AAAAAAAA', bloque: 'A'.repeat(86) + '==' })) });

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
// Los mensajes nunca contienen un código (de 4 ni de 5 cifras), una clave ni un bloque.
function sinFuga(mensajes, meses) {
  const texto = mensajes.join('\n');
  assert.ok(!/\d{5}/.test(texto), 'la salida no tiene 5 cifras seguidas');
  const codigos = [...codigosDe(meses, 4).values(), ...codigosDe(meses, 5).values()];
  for (const c of codigos) assert.ok(!new RegExp(`(?<![0-9])${c}(?![0-9])`).test(texto), 'la salida no contiene códigos');
  for (const m of meses) {
    for (const d of m.dias) {
      assert.ok(!texto.includes(d.bloque4) && !texto.includes(d.bloque5), 'la salida no contiene bloques');
      assert.ok(!texto.includes(d.clave), 'la salida no contiene claves');
    }
  }
}

test('451 generarCodigo: azar siempre 0 → 0123 y 01234; longitud distinta de 4 o 5 → TypeError; azar fuera de rango → RangeError', () => {
  assert.equal(generarCodigo(4, () => 0), '0123');
  assert.equal(generarCodigo(5, () => 0), '01234');
  // Fisher-Yates parcial: j = i + azar(10 − i).
  assert.equal(generarCodigo(4, (max) => max - 1), '9012');
  for (const l of [3, 6, undefined, '4']) assert.throws(() => generarCodigo(l, () => 0), TypeError);
  assert.throws(() => generarCodigo(4, () => 10), RangeError);
  assert.throws(() => generarCodigo(5, (max) => max), RangeError);
  assert.match(generarCodigo(4), /^\d{4}$/);
  assert.match(generarCodigo(5), /^\d{5}$/);
});

test('generarClave: 8 caracteres base64 de 6 bytes', () => {
  assert.match(generarClave(), /^[A-Za-z0-9+/]{8}$/);
  assert.equal(generarClave(bytesFalsos), Buffer.alloc(6, 7).toString('base64'));
});

test('451 con crypto real, 10 000 códigos de cada longitud: ninguno repite cifras y cada cifra de cada posición sale entre 800 y 1 200 veces', () => {
  for (const longitud of [4, 5]) {
    const cuentas = Array.from({ length: longitud }, () => new Array(10).fill(0));
    for (let k = 0; k < 10000; k++) {
      const c = generarCodigo(longitud);
      assert.ok(sinRepetidas(c));
      for (let i = 0; i < longitud; i++) cuentas[i][c.charCodeAt(i) - 48]++;
    }
    for (const pos of cuentas) for (const x of pos) assert.ok(x >= 800 && x <= 1200, `posición con ${x} apariciones`);
  }
});

test('451 dos ejecuciones sobre los mismos datos dan códigos distintos en al menos el 99 % de los días', () => {
  const datos = { calendario: calendarioDe(rango(42, 541)), mesesFacts: [] };
  const [ma, mb] = [completarCajas(datos).meses, completarCajas(datos).meses];
  for (const longitud of [4, 5]) {
    const a = codigosDe(ma, longitud);
    const b = codigosDe(mb, longitud);
    let distintos = 0;
    for (const [n, c] of a) if (b.get(n) !== c) distintos++;
    assert.ok(distintos >= 495);
  }
});

test('452 independencia: en 1 000 días, como mucho 6 con el código de 4 igual al principio del de 5', () => {
  const { meses } = completarCajas({ calendario: calendarioDe(rango(42, 1041)) });
  const c4 = codigosDe(meses, 4);
  const c5 = codigosDe(meses, 5);
  let prefijos = 0;
  for (const [n, c] of c4) {
    assert.ok(sinRepetidas(c) && sinRepetidas(c5.get(n)));
    if (c5.get(n).startsWith(c)) prefijos++;
  }
  // Esperanza 0,2 (1/5040 por día); con 6 como tope la probabilidad de fallo por azar es ~1e-9.
  assert.ok(prefijos <= 6, `${prefijos} días con prefijo`);
});

test('dos sorteos por día: el azar se consume primero para el código de 4 y después, aparte, para el de 5', () => {
  // Con un azar siempre 0, los dos salen de su propio sorteo desde las cifras ordenadas.
  const { meses } = completarCajas({ calendario: calendarioDe([42]), azar: () => 0, bytes: bytesFalsos });
  assert.equal(codigosDe(meses, 4).get(1), '0123');
  assert.equal(codigosDe(meses, 5).get(1), '01234');
});

test('el código no depende del número del día ni de la fecha: solo del azar', () => {
  const a = completarCajas({ calendario: calendarioDe([42, 43, 44]), azar: cicloAzar(), bytes: bytesFalsos });
  const b = completarCajas({ calendario: calendarioDe([20, 21, 22], '2027-03-05'), azar: cicloAzar(), bytes: bytesFalsos });
  for (const l of [4, 5]) assert.deepEqual([...codigosDe(a.meses, l).values()], [...codigosDe(b.meses, l).values()]);
});

test('488 cajasConDia: calendario y facts 1–49 → [1..8]; con facts hasta 52 → [1..11]; solo cuentan días desde 2026-12-12', () => {
  assert.deepEqual(cajasConDia({ calendario: calendarioDe(rango(1, 49)), mesesFacts: factsDe(rango(1, 49)) }), rango(1, 8));
  assert.deepEqual(cajasConDia({ calendario: calendarioDe(rango(1, 49)), mesesFacts: factsDe(rango(1, 52)) }), rango(1, 11));
  assert.deepEqual(cajasConDia({ calendario: calendarioDe(rango(1, 41)) }), []);
  assert.deepEqual(cajasConDia({ calendario: calendarioDe([44, 42]), mesesFacts: factsDe([43, 44]) }), [1, 2, 3]);
  assert.deepEqual(cajasConDia({}), []);
});

const antiguoMes = (version, mes, ns) => ({ version, mes, dias: ns.map((n) => ({ n, clave: 'AAAAAAAA', bloque: 'A'.repeat(86) + '==' })) });
const DATOS = { calendario: calendarioDe(rango(1, 49)), mesesFacts: factsDe(rango(1, 49)) };

test('488 completarCajas sin cajas → 2026-12 v3 con n 1–8, todos válidos', () => {
  const { meses, nuevos, regenerados, obsoletos } = completarCajas(DATOS);
  assert.deepEqual(nuevos, rango(1, 8));
  assert.deepEqual([regenerados, obsoletos], [[], []]);
  assert.deepEqual(meses.map((m) => [m.version, m.mes]), [[3, '2026-12']]);
  assert.deepEqual(meses[0].dias.map((d) => d.n), rango(1, 8));
  assert.ok(validarCaja(meses[0], '2026-12'));
  for (const d of meses[0].dias) {
    assert.match(desofuscarCodigo(d.bloque4, d.clave, d.n, 4) ?? '', /^\d{4}$/);
    assert.match(desofuscarCodigo(d.bloque5, d.clave, d.n, 5) ?? '', /^\d{5}$/);
  }
});

test('488 v3 1–8 y facts hasta 52 → conserva 1–8 byte a byte y añade 9–11; caja sin día → lanza', () => {
  const previas = completarCajas(DATOS).meses;
  const { meses, nuevos } = completarCajas({ calendario: calendarioDe(rango(1, 52)), mesesCaja: previas });
  assert.deepEqual(nuevos, rango(9, 11));
  const antes = new Map(previas[0].dias.map((d) => [d.n, JSON.stringify(d)]));
  for (const d of meses[0].dias) if (d.n <= 8) assert.equal(JSON.stringify(d), antes.get(d.n));
  assert.throws(() => completarCajas({ calendario: calendarioDe(rango(1, 48)), mesesCaja: previas }), /La caja 8 existe pero no corresponde/);
  assert.throws(() => completarCajas({ ...DATOS, mesesCaja: [{ ...previas[0], codigo: 'x' }] }), /no es válido/);
});

test('488 archivos v1/v2 sin regenerar lanzan; con regenerar → v3 1–8 y obsoletos; con un v3, regenerar lanza', () => {
  const v2 = [antiguoMes(2, '2026-11', rango(1, 30)), antiguoMes(2, '2026-12', rango(31, 49))];
  assert.throws(
    () => completarCajas({ ...DATOS, mesesCaja: v2 }),
    { message: 'data/caja/2026-11.json es de la versión 2 (numeración común): ejecuta npm run caja -- --regenerar (solo antes de publicar la caja)' }
  );
  assert.throws(() => completarCajas({ ...DATOS, mesesCaja: [antiguoMes(1, '2026-11', [1])] }), /versión 1/);
  const r = completarCajas({ ...DATOS, mesesCaja: v2, regenerar: true });
  assert.deepEqual(r.regenerados, rango(1, 8));
  assert.deepEqual(r.nuevos, []);
  assert.deepEqual(r.obsoletos, ['2026-11']);
  assert.deepEqual(r.meses.map((m) => m.mes), ['2026-12']);
  assert.ok(validarCaja(r.meses[0], '2026-12'));
  assert.throws(() => completarCajas({ ...DATOS, mesesCaja: r.meses, regenerar: true }), { message: 'Hay códigos v3: no se regeneran (D-266).' });
  assert.throws(() => completarCajas({ ...DATOS, mesesCaja: [v2[0], ...r.meses], regenerar: true }), /Hay códigos v3/);
});

test('488 ejecutar --regenerar: borra lo antiguo, escribe 2026-12 v3 una sola vez y no imprime códigos', () => {
  raizTemporal((raiz) => {
    escribe(raiz, 'data/calendario.json', calendarioDe(rango(1, 49)));
    escribe(raiz, 'data/caja/2026-11.json', antiguoMes(2, '2026-11', rango(1, 30)));
    escribe(raiz, 'data/caja/2026-12.json', antiguoMes(2, '2026-12', rango(31, 49)));
    const dir = path.join(raiz, 'data', 'caja');
    const leer = (m) => fs.readFileSync(path.join(dir, `${m}.json`), 'utf8');
    const sin = ejecutar([], { raiz });
    assert.equal(sin.codigo, 1);
    assert.match(sin.mensajes[0], /es de la versión 2 \(numeración común\): ejecuta npm run caja -- --regenerar/);
    assert.equal(ejecutar(['--regenerar', '--simular'], { raiz }).codigo, 0);
    assert.equal(JSON.parse(leer('2026-11')).version, 2);
    const r = ejecutar(['--regenerar'], { raiz });
    assert.equal(r.codigo, 0);
    assert.equal(r.mensajes[0], 'Cajas: regeneradas 8 cajas (n.º 1–8) en la versión 3; borrados: data/caja/2026-11.json.');
    assert.deepEqual(fs.readdirSync(dir), ['2026-12.json']);
    const m = JSON.parse(leer('2026-12'));
    assert.ok(validarCaja(m, '2026-12'));
    sinFuga(r.mensajes, [m]);
    const otra = ejecutar(['--regenerar'], { raiz });
    assert.equal(otra.codigo, 1);
    assert.match(otra.mensajes[0], /Hay códigos v3: no se regeneran \(D-266\)\./);
    assert.equal(leer('2026-12'), json(m));
    assert.equal(ejecutar([], { raiz }).mensajes[0], 'Cajas: 0 cajas nuevas; 8 ya existían.');
  });
});

test('488 ejecutar: genera, es idempotente, --simular no escribe y la salida nunca lleva códigos', () => {
  raizTemporal((raiz) => {
    escribe(raiz, 'data/calendario.json', calendarioDe(rango(1, 49)));
    escribe(raiz, 'data/facts/2026-12.json', { version: 2, mes: '2026-12', dias: rango(40, 50).map((n) => ({ n })) });
    assert.equal(diasSinCaja(raiz), 9);
    assert.deepEqual(cajasQueFaltan(raiz), rango(1, 9));
    const sim = ejecutar(['--simular'], { raiz });
    assert.equal(sim.codigo, 0);
    assert.ok(!fs.existsSync(path.join(raiz, 'data', 'caja')));
    const r1 = ejecutar([], { raiz });
    assert.equal(r1.mensajes[0], 'Cajas: 9 cajas nuevas (n.º 1–9); 0 ya existían.');
    assert.equal(diasSinCaja(raiz), 0);
    const leer = () => fs.readFileSync(path.join(raiz, 'data', 'caja', '2026-12.json'), 'utf8');
    const antes = leer();
    sinFuga([...sim.mensajes, ...r1.mensajes], [JSON.parse(antes)]);
    assert.equal(ejecutar([], { raiz }).mensajes[0], 'Cajas: 0 cajas nuevas; 9 ya existían.');
    assert.equal(leer(), antes);
    escribe(raiz, 'data/calendario.json', calendarioDe(rango(1, 52)));
    const r3 = ejecutar([], { raiz });
    assert.equal(r3.mensajes[0], 'Cajas: 2 cajas nuevas (n.º 10–11); 9 ya existían.');
    assert.deepEqual(JSON.parse(leer()).dias.slice(0, 9), JSON.parse(antes).dias);
    const salida = execFileSync(process.execPath, [path.join(REPO, 'herramientas', 'caja.mjs'), '--simular'], { cwd: REPO, encoding: 'utf8' });
    assert.ok(!/\d{5}/.test(salida));
    const delRepo = fs.readdirSync(path.join(REPO, 'data', 'caja')).map((x) => JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'caja', x), 'utf8')));
    sinFuga([salida], delRepo);
  });
});

test('escribirCajas: un archivo por mes con JSON de 2 espacios y salto final; borra los obsoletos', () => {
  raizTemporal((raiz) => {
    const { meses } = completarCajas({ calendario: calendarioDe([42, 43]) });
    escribe(raiz, 'data/caja/2026-11.json', { version: 2 });
    assert.deepEqual(escribirCajas(meses, raiz, ['2026-11']), ['2026-12.json']);
    assert.equal(fs.readFileSync(path.join(raiz, 'data', 'caja', '2026-12.json'), 'utf8'), json(meses[0]));
    assert.ok(!fs.existsSync(path.join(raiz, 'data', 'caja', '2026-11.json')));
    assert.deepEqual(escribirCajas(meses, raiz), []);
  });
});

test('opción desconocida: error sin escribir', () => {
  raizTemporal((raiz) => {
    assert.equal(ejecutar(['--confirmar'], { raiz }).codigo, 1);
  });
});
