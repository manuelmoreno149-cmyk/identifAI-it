// Herramienta de La caja fuerte (spec 15.2.4, criterios 451 y 452; 3.4b, data/caja v2). Nunca imprime códigos en la salida.
import { test } from 'node:test';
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
  const datos = { calendario: calendarioDe(rango(1, 500)), mesesFacts: [] };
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
  const { meses } = completarCajas({ calendario: calendarioDe(rango(1, 1000)) });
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
  const { meses } = completarCajas({ calendario: calendarioDe([1]), azar: () => 0, bytes: bytesFalsos });
  assert.equal(codigosDe(meses, 4).get(1), '0123');
  assert.equal(codigosDe(meses, 5).get(1), '01234');
});

test('el código no depende del número del día ni de la fecha: solo del azar', () => {
  const a = completarCajas({ calendario: calendarioDe([1, 2, 3]), azar: cicloAzar(), bytes: bytesFalsos });
  const b = completarCajas({ calendario: calendarioDe([20, 21, 22], '2027-03-05'), azar: cicloAzar(), bytes: bytesFalsos });
  for (const l of [4, 5]) assert.deepEqual([...codigosDe(a.meses, l).values()], [...codigosDe(b.meses, l).values()]);
});

test('diasConCaso: unión ordenada de calendario y facts', () => {
  assert.deepEqual(diasConCaso({ calendario: calendarioDe([3, 1]), mesesFacts: factsDe([2, 3, 4]) }), [1, 2, 3, 4]);
  assert.deepEqual(diasConCaso({}), []);
});

test('452 calendario 1–49 y facts 1–49 sin cajas → 1–30 en 2026-11 y 31–49 en 2026-12, todos válidos', () => {
  const { meses, nuevos, regenerados } = completarCajas({ calendario: calendarioDe(rango(1, 49)), mesesFacts: factsDe(rango(1, 49)) });
  assert.deepEqual(nuevos, rango(1, 49));
  assert.deepEqual(regenerados, []);
  assert.deepEqual(meses.map((m) => m.mes), ['2026-11', '2026-12']);
  assert.deepEqual(meses[0].dias.map((d) => d.n), rango(1, 30));
  assert.deepEqual(meses[1].dias.map((d) => d.n), rango(31, 49));
  for (const m of meses) {
    assert.equal(m.version, 2);
    assert.ok(validarCaja(m, m.mes));
    for (const d of m.dias) {
      assert.match(desofuscarCodigo(d.bloque4, d.clave, d.n, 4) ?? '', /^\d{4}$/);
      assert.match(desofuscarCodigo(d.bloque5, d.clave, d.n, 5) ?? '', /^\d{5}$/);
    }
  }
});

test('452 con cajas de 1–40 conserva 1–40 byte a byte y añade 41–49; caja sin día → lanza', () => {
  const previas = completarCajas({ calendario: calendarioDe(rango(1, 40)) }).meses;
  const { meses, nuevos } = completarCajas({ calendario: calendarioDe(rango(1, 49)), mesesFacts: factsDe(rango(1, 45)), mesesCaja: previas });
  assert.deepEqual(nuevos, rango(41, 49));
  const antes = new Map(previas.flatMap((m) => m.dias.map((d) => [d.n, JSON.stringify(d)])));
  for (const m of meses) for (const d of m.dias) if (d.n <= 40) assert.equal(JSON.stringify(d), antes.get(d.n));
  assert.equal(json(meses[0]), json(previas[0]));
  assert.throws(() => completarCajas({ calendario: calendarioDe(rango(1, 39)), mesesCaja: previas }), /día 40 tiene caja pero no tiene caso/);
  assert.throws(() => completarCajas({ calendario: calendarioDe(rango(1, 40)), mesesCaja: [{ ...previas[0], codigo: 'x' }] }), /no es válido/);
});

test('452 --regenerar: un archivo v1 sin regenerar lanza; con regenerar, solo si todos son v1, y nunca con v2', () => {
  const datos = { calendario: calendarioDe(rango(1, 49)), mesesFacts: factsDe(rango(1, 49)) };
  const v1 = [mesV1('2026-11', rango(1, 30)), mesV1('2026-12', rango(31, 49))];
  assert.throws(
    () => completarCajas({ ...datos, mesesCaja: v1 }),
    { message: 'data/caja/2026-11.json es de la versión 1: ejecuta npm run caja -- --regenerar (solo antes de publicar la caja)' }
  );
  const r = completarCajas({ ...datos, mesesCaja: v1, regenerar: true });
  assert.deepEqual(r.regenerados, rango(1, 49));
  assert.deepEqual(r.nuevos, []);
  for (const m of r.meses) {
    assert.ok(validarCaja(m, m.mes));
    for (const d of m.dias) assert.ok(d.bloque4 !== v1[0].dias[0].bloque && d.bloque5 !== v1[0].dias[0].bloque);
  }
  // Con algún archivo v2, --regenerar lanza (D-266); también si son todos v2.
  const v2 = completarCajas(datos).meses;
  assert.throws(() => completarCajas({ ...datos, mesesCaja: [v1[0], v2[1]], regenerar: true }), { message: 'Hay códigos v2: no se regeneran (D-266).' });
  assert.throws(() => completarCajas({ ...datos, mesesCaja: v2, regenerar: true }), { message: 'Hay códigos v2: no se regeneran (D-266).' });
  // Sin archivos no hay nada que regenerar.
  assert.throws(() => completarCajas({ ...datos, regenerar: true }), /nada que regenerar/);
});

test('452 ejecutar --regenerar: migra v1 a v2 una sola vez y no imprime códigos', () => {
  raizTemporal((raiz) => {
    escribe(raiz, 'data/calendario.json', calendarioDe(rango(1, 40)));
    escribe(raiz, 'data/caja/2026-11.json', mesV1('2026-11', rango(1, 30)));
    escribe(raiz, 'data/caja/2026-12.json', mesV1('2026-12', rango(31, 40)));
    const leer = (m) => fs.readFileSync(path.join(raiz, 'data', 'caja', `${m}.json`), 'utf8');
    const sinRegenerar = ejecutar([], { raiz });
    assert.equal(sinRegenerar.codigo, 1);
    assert.match(sinRegenerar.mensajes[0], /es de la versión 1: ejecuta npm run caja -- --regenerar/);
    const sim = ejecutar(['--regenerar', '--simular'], { raiz });
    assert.equal(sim.codigo, 0);
    assert.equal(JSON.parse(leer('2026-11')).version, 1);
    const r = ejecutar(['--regenerar'], { raiz });
    assert.equal(r.codigo, 0);
    assert.equal(r.mensajes[0], 'Cajas: regenerados 40 días (1–40) en la versión 2.');
    const meses = [JSON.parse(leer('2026-11')), JSON.parse(leer('2026-12'))];
    for (const m of meses) assert.ok(validarCaja(m, m.mes));
    sinFuga([...sim.mensajes, ...r.mensajes], meses);
    // Una segunda vez ya no se puede: hay códigos v2.
    const otra = ejecutar(['--regenerar'], { raiz });
    assert.equal(otra.codigo, 1);
    assert.match(otra.mensajes[0], /Hay códigos v2: no se regeneran \(D-266\)\./);
    assert.equal(leer('2026-11'), json(meses[0]));
    assert.equal(ejecutar([], { raiz }).mensajes[0], 'Cajas: 0 días nuevos; 40 ya existían.');
  });
});

test('452 ejecutar: genera, es idempotente, --simular no escribe y la salida nunca lleva códigos', () => {
  raizTemporal((raiz) => {
    escribe(raiz, 'data/calendario.json', calendarioDe(rango(1, 40)));
    escribe(raiz, 'data/facts/2026-12.json', { version: 2, mes: '2026-12', dias: rango(31, 45).map((n) => ({ n })) });
    assert.equal(diasSinCaja(raiz), 45);

    const sim = ejecutar(['--simular'], { raiz });
    assert.equal(sim.codigo, 0);
    assert.ok(!fs.existsSync(path.join(raiz, 'data', 'caja')));

    const r1 = ejecutar([], { raiz });
    assert.equal(r1.codigo, 0);
    assert.equal(r1.mensajes[0], 'Cajas: 45 días nuevos (1–45); 0 ya existían.');
    assert.equal(diasSinCaja(raiz), 0);
    const leer = (m) => fs.readFileSync(path.join(raiz, 'data', 'caja', `${m}.json`), 'utf8');
    const antes = { nov: leer('2026-11'), dic: leer('2026-12') };
    const meses = [JSON.parse(antes.nov), JSON.parse(antes.dic)];
    sinFuga([...sim.mensajes, ...r1.mensajes], meses);

    const r2 = ejecutar([], { raiz });
    assert.equal(r2.mensajes[0], 'Cajas: 0 días nuevos; 45 ya existían.');
    assert.equal(leer('2026-11'), antes.nov);
    assert.equal(leer('2026-12'), antes.dic);

    // Más días: se añaden sin tocar los existentes.
    escribe(raiz, 'data/calendario.json', calendarioDe(rango(1, 49)));
    const r3 = ejecutar([], { raiz });
    assert.equal(r3.mensajes[0], 'Cajas: 4 días nuevos (46–49); 45 ya existían.');
    assert.equal(leer('2026-11'), antes.nov);
    const dic = JSON.parse(leer('2026-12'));
    assert.deepEqual(dic.dias.slice(0, 15), meses[1].dias);
    sinFuga(r3.mensajes, [dic]);

    // CLI real (sobre el repositorio, sin escribir): la consola tampoco lleva códigos.
    const salida = execFileSync(process.execPath, [path.join(REPO, 'herramientas', 'caja.mjs'), '--simular'], { cwd: REPO, encoding: 'utf8' });
    assert.ok(!/\d{5}/.test(salida));
    const delRepo = fs.readdirSync(path.join(REPO, 'data', 'caja')).map((f) => JSON.parse(fs.readFileSync(path.join(REPO, 'data', 'caja', f), 'utf8')));
    sinFuga([salida], delRepo);

    // Una caja de un día sin caso detiene la herramienta sin escribir.
    escribe(raiz, 'data/calendario.json', calendarioDe(rango(1, 48)));
    escribe(raiz, 'data/facts/2026-12.json', { version: 2, mes: '2026-12', dias: [] });
    const r4 = ejecutar([], { raiz });
    assert.equal(r4.codigo, 1);
    assert.match(r4.mensajes[0], /día 49 tiene caja pero no tiene caso/);
    assert.equal(leer('2026-11'), antes.nov);
  });
});

test('escribirCajas: un archivo por mes con JSON de 2 espacios y salto final', () => {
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
