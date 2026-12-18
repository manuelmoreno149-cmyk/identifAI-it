// Selección de cada día y propuesta de Mensaje interceptado (spec 17.6.4 y 17.6.5, criterio 509). Banco sintético.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seleccionarDias, huecosDe, cuantosInventados, SinIdiomas, VENTANA } from '../herramientas/mensajes-seleccion.mjs';
import { azarDe } from '../herramientas/mensajes-azar.mjs';
import { idFuente, canonico, huellaDe } from '../herramientas/mensajes-propuesta.mjs';

const nombre = (k) => String.fromCharCode(97 + Math.floor(k / 676), 97 + (Math.floor(k / 26) % 26), 97 + (k % 26));
const texto = 'Una frase de prueba para el banco sintético, con la longitud justa que pide el formato de los mensajes.';

// `cuantos` = {facil, media, dificil}: un idioma por grupo, con 3 fragmentos en 2 artículos.
function banco(cuantos) {
  const idiomas = {};
  let k = 0;
  for (const [dificultad, total] of Object.entries(cuantos)) {
    for (let j = 0; j < total; j++) {
      const iso = nombre(k++);
      idiomas[iso] = {
        grupo: iso,
        nombre: { en: `N ${iso}`, es: `N ${iso}` },
        familia: null,
        dificultad,
        elegible: true,
        paises: ['LT'],
        circulos: [],
        corpus: [],
        fragmentos: [1, 2, 3].map((f) => ({ id: `${iso}-${f}`, u: iso, art: f === 3 ? 2 : 1, alfabeto: 'Latn', texto, grafemas: 103 }))
      };
    }
  }
  return { idiomas, usos: [] };
}
const generadorFalso = (b) => ({
  alfabetos: () => ['Latn'],
  generar: ({ semilla }) => ({ texto, mezcla: Object.keys(b.idiomas).slice(0, 2), alfabeto: 'Latn', semilla })
});
const elegirDias = (b, hasta, semilla = 's') => seleccionarDias({ banco: b, generador: generadorFalso(b), desde: 1, hasta, semilla, usos: b.usos });

function comprobarVentana(dias) {
  const ultimo = new Map();
  for (const { n, mensajes } of dias) {
    for (const m of mensajes.filter((x) => x.t === 0)) {
      assert.ok(!ultimo.has(m.grupo) || n - ultimo.get(m.grupo) >= VENTANA, `${m.grupo} repetido en ${n} (antes en ${ultimo.get(m.grupo)})`);
      ultimo.set(m.grupo, n);
    }
  }
}

test('inventados del día: 0, 1 y 2 en proporción 25, 50 y 25 %', () => {
  const cuenta = [0, 0, 0];
  for (let k = 0; k < 8000; k++) cuenta[cuantosInventados(azarDe(`x${k}`))]++;
  [0.25, 0.5, 0.25].forEach((p, k) => assert.ok(Math.abs(cuenta[k] / 8000 - p) < 0.02, `${k}: ${cuenta[k]}`));
});

test('huecos y cupos', () => {
  const todos = { facil: 100, dificil: 100 };
  assert.deepEqual(huecosDe(1, 3, todos), ['F', 'D', 'M']);
  assert.deepEqual(huecosDe(7, 5, todos), ['F', 'D', 'M', 'M', 'M']);
  const conF = (n, p) => huecosDe(n, 4, { facil: p, dificil: 0 })[0] === 'F';
  for (const p of [1, 30, 37, 44]) {
    const dias = Array.from({ length: 450 }, (_, k) => conF(k + 1, p)).filter(Boolean).length;
    assert.equal(dias, p * 10);
  }
  assert.ok(Array.from({ length: 45 }, (_, k) => conF(k + 1, 45)).every(Boolean), 'con 45 (la ventana), todos los días');
  assert.ok(Array.from({ length: 45 }, (_, k) => conF(k + 1, 0)).every((x) => !x), 'con 0, ninguno');
});

test('509: 400 grupos durante 200 días, sin repetir en 45 números; 0 a 2 inventados; cupos', () => {
  const b = banco({ facil: 30, media: 220, dificil: 150 });
  const { dias, error } = elegirDias(b, 200);
  assert.equal(error, null);
  assert.equal(dias.length, 200);
  comprobarVentana(dias);
  const huecos = [];
  for (const { n, mensajes } of dias) {
    assert.equal(mensajes.length, 5);
    const inventados = mensajes.filter((m) => m.t === 1).length;
    assert.ok(inventados >= 0 && inventados <= 2);
    assert.equal(inventados, cuantosInventados(azarDe(`s|${n}|inventados`)));
    const reales = mensajes.filter((m) => m.t === 0);
    assert.equal(new Set(reales.map((m) => m.grupo)).size, reales.length);
    for (const m of reales) assert.equal(m.relajado, false);
    huecos.push(reales.map((m) => m.hueco).sort().join(''));
    // Con 30 fáciles y ventana de 45, 2 de cada 3 días tienen fácil; con 150 difíciles, todos tienen difícil.
    assert.equal(reales.filter((m) => m.dificultad === 'facil').length, Math.floor((n * 30) / VENTANA) > Math.floor(((n - 1) * 30) / VENTANA) ? 1 : 0, `día ${n}`);
    assert.equal(reales.filter((m) => m.dificultad === 'dificil').length, 1);
  }
  assert.ok(new Set(huecos).size > 2);
  // La posición del inventado no es siempre la misma.
  assert.equal(new Set(dias.flatMap((d) => d.mensajes.map((m, i) => (m.t === 1 ? i : null)).filter((x) => x !== null))).size, 5);
});

test('509: los fragmentos menos usados van primero', () => {
  const b = banco({ facil: 0, media: 5, dificil: 0 });
  b.usos = [{ n: 1, t: 0, idioma: 'aaa', grupo: 'aaa', fragmento: 'aaa-1' }];
  const { dias } = seleccionarDias({ banco: b, generador: generadorFalso(b), desde: 100, hasta: 100, semilla: 's', usos: b.usos });
  const deAaa = dias[0].mensajes.find((m) => m.idioma === 'aaa');
  if (deAaa) assert.notEqual(deAaa.fragmento, 'aaa-1');
});

test('509: con 150 grupos, el error "Sin idiomas" sale exactamente el día que toca', () => {
  const b = banco({ facil: 20, media: 80, dificil: 50 });
  // Día esperado, calculado aparte: cada día gasta 5 - inventados grupos (o los que queden, si son 3 o 4); falla el
  // primer día con menos de 3 grupos libres (dos inventados como mucho).
  const gastados = [];
  let esperado = 0;
  for (let n = 1; esperado === 0; n++) {
    const libres = 150 - gastados.slice(Math.max(0, n - VENTANA), n - 1).reduce((s, x) => s + x, 0);
    if (libres < 3) esperado = n;
    else gastados.push(Math.min(5 - cuantosInventados(azarDe(`s|${n}|inventados`)), libres));
  }
  assert.ok(esperado > 25 && esperado < 45, `día ${esperado}`);
  const { dias, error } = elegirDias(b, 100);
  assert.ok(error instanceof SinIdiomas);
  assert.equal(error.n, esperado);
  assert.equal(error.message, `Sin idiomas para el Mensaje n.º ${esperado}: amplía el banco o revisa ajustes.json`);
  assert.equal(dias.length, esperado - 1);
  comprobarVentana(dias);
  assert.equal(elegirDias(b, esperado - 1).error, null);
});

test('509: misma semilla, misma propuesta; otra semilla, otra', () => {
  const b = banco({ facil: 30, media: 80, dificil: 60 });
  assert.deepEqual(elegirDias(b, 10, 'a'), elegirDias(b, 10, 'a'));
  assert.notDeepEqual(elegirDias(b, 10, 'a'), elegirDias(b, 10, 'b'));
});

test('ids de fuente aleatorios, sin palabras prohibidas y sin repetir; huella canónica', () => {
  const ocupados = new Set();
  let k = 0;
  // El primer intento sale "ia...": se descarta.
  const guion = [8, 0, 1, 1, 1, 1, 1, 1, 1, 1];
  const primero = idFuente(ocupados, (max) => (k < guion.length ? guion[k++] : (k++, 2) % max));
  assert.equal(primero, 'cccccccccc');
  for (let j = 0; j < 500; j++) {
    const id = idFuente(ocupados);
    assert.match(id, /^[a-z0-9]{10}$/);
    assert.ok(!/real|ia|ai|fake|dato|bulo|falso|falsa|verdader/.test(id));
    assert.ok(!ocupados.has(id));
    ocupados.add(id);
  }
  assert.equal(canonico({ b: 1, a: [{ d: 2, c: 'x' }] }), '{"a":[{"c":"x","d":2}],"b":1}');
  assert.equal(huellaDe({ a: 1, huella: 'z' }), huellaDe({ a: 1 }));
});
