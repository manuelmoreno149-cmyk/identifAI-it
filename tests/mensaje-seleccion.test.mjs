// Selección de cada día y propuesta de Mensaje interceptado (spec 17.6.4 y 17.6.5 con k = 0, 21.2; criterios 509 y 642). Banco sintético.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seleccionarDias, seleccionarDia, huecosDe, vetosDe, SinIdiomas, VENTANA, MENSAJES_HEREDADOS_HASTA } from '../herramientas/mensajes-seleccion.mjs';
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
        circulos: [[54.5, 24.5, 250]],
        fragmentos: [1, 2, 3].map((f) => ({ id: `${iso}-${f}`, u: iso, art: f === 3 ? 2 : 1, alfabeto: 'Latn', texto, grafemas: 103 }))
      };
    }
  }
  return { idiomas, usos: [] };
}
const elegirDias = (b, hasta, semilla = 's') => seleccionarDias({ banco: b, desde: 1, hasta, semilla, usos: b.usos });

function comprobarVentana(dias) {
  const ultimo = new Map();
  for (const { n, mensajes } of dias) {
    for (const m of mensajes) {
      assert.ok(!ultimo.has(m.grupo) || n - ultimo.get(m.grupo) >= VENTANA, `${m.grupo} repetido en ${n} (antes en ${ultimo.get(m.grupo)})`);
      ultimo.set(m.grupo, n);
    }
  }
}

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

test('509 y 642: 260 grupos durante 200 días, 5 reales cada día sin repetir en 45 números; cupos', () => {
  const b = banco({ facil: 30, media: 130, dificil: 100 });
  const { dias, error } = elegirDias(b, 200);
  assert.equal(error, null);
  assert.equal(dias.length, 200);
  comprobarVentana(dias);
  const huecos = [];
  for (const { n, mensajes } of dias) {
    assert.equal(mensajes.length, 5);
    assert.ok(mensajes.every((m) => m.t === 0), 'ningún inventado');
    assert.equal(new Set(mensajes.map((m) => m.grupo)).size, 5);
    huecos.push(mensajes.map((m) => m.hueco).sort().join(''));
    // Con 30 fáciles y ventana de 45, 2 de cada 3 días tienen fácil; con 100 difíciles, todos tienen difícil.
    assert.equal(mensajes.filter((m) => m.dificultad === 'facil').length, Math.floor((n * 30) / VENTANA) > Math.floor(((n - 1) * 30) / VENTANA) ? 1 : 0, `día ${n}`);
    // El hueco medio pide 3 por día (135 en la ventana) y hay 130: el sobrante se cubre con difíciles (21.2.5).
    assert.ok(mensajes.filter((m) => m.dificultad === 'dificil').length >= 1);
  }
  assert.ok(new Set(huecos).size >= 2);
  // Ninguna propuesta contiene inventados ni la forma de su ficha.
  assert.ok(dias.every((d) => d.mensajes.every((m) => m.ficha.t === 0 && m.mezcla === undefined)));
});

test('509: los fragmentos menos usados van primero', () => {
  const b = banco({ facil: 0, media: 5, dificil: 0 });
  b.usos = [{ n: 1, t: 0, idioma: 'aaa', grupo: 'aaa', fragmento: 'aaa-1' }];
  const { dias } = seleccionarDias({ banco: b, desde: 100, hasta: 100, semilla: 's', usos: b.usos });
  const deAaa = dias[0].mensajes.find((m) => m.idioma === 'aaa');
  if (deAaa) assert.notEqual(deAaa.fragmento, 'aaa-1');
});

test('642: con 220 grupos el error "Sin idiomas" sale exactamente el día que toca (el 45) y no antes', () => {
  const b = banco({ facil: 20, media: 120, dificil: 80 });
  const { dias, error } = elegirDias(b, 100);
  assert.ok(error instanceof SinIdiomas);
  // Cada día gasta 5 grupos: tras 44 días (220) no queda ninguno libre en la ventana de 45.
  assert.equal(error.n, 45);
  assert.equal(error.message, 'Sin idiomas para el Mensaje n.º 45: amplía el banco o revisa ajustes.json');
  assert.equal(dias.length, 44);
  comprobarVentana(dias);
  assert.equal(elegirDias(b, 44).error, null);
  // Con 224 grupos falla el 45 (quedan 4 libres, hacen falta 5).
  assert.equal(elegirDias(banco({ facil: 20, media: 124, dificil: 80 }), 100).error.n, 45);
  assert.equal(elegirDias(banco({ facil: 20, media: 125, dificil: 80 }), 100).error, null);
});

test('642: un banco sin origen (sin círculos) no es elegible: no hay pista posible', () => {
  const b = banco({ facil: 0, media: 4, dificil: 0 });
  assert.equal(seleccionarDias({ banco: b, desde: 1, hasta: 1, semilla: 's' }).dias.length, 0, 'solo 4 grupos: Sin idiomas');
  const b2 = banco({ facil: 0, media: 12, dificil: 0 });
  for (const i of Object.values(b2.idiomas)) i.circulos = [];
  assert.ok(seleccionarDias({ banco: b2, desde: 1, hasta: 1, semilla: 's' }).error instanceof SinIdiomas);
});

test('643: los usos retirados no cuentan para la ventana, pero vetan para siempre sus fragmentos y frases', () => {
  const b = banco({ facil: 0, media: 6, dificil: 0 });
  // Cada fragmento lleva una frase de Tatoeba; el primero del grupo "aaa" y su frase quedan retirados.
  for (const [iso, i] of Object.entries(b.idiomas)) i.fragmentos.forEach((f, k) => (f.frases = [{ id: 1000 * (k + 1) + iso.charCodeAt(2), autor: 'x', cc0: false }]));
  const usos = [{ n: 4, t: 0, idioma: 'aaa', grupo: 'aaa', fragmento: 'aaa-1', retirado: true, frases: [1000 + 97] }];
  const vetos = vetosDe(usos);
  assert.deepEqual([vetos.fragmentos.has('aaa-1'), vetos.frases.has(1097)], [true, true]);
  // No cuenta para la ventana: "aaa" puede salir en el n.º 5 (con 6 grupos y 5 al día, casi siempre sale).
  const veces = new Set();
  for (let k = 0; k < 30; k++) {
    for (const m of seleccionarDia({ banco: b, n: 5, semilla: `v${k}`, usos })) {
      if (m.idioma === 'aaa') veces.add(m.fragmento);
    }
  }
  assert.ok(veces.size > 0 && !veces.has('aaa-1'), 'aaa sale y nunca con su fragmento vetado');
  // Una frase retirada veta cualquier fragmento que la contenga, aunque tenga otro id.
  b.idiomas.aaa.fragmentos[1].frases.push({ id: 1097, autor: 'x', cc0: false });
  const vistos = new Set();
  for (let k = 0; k < 30; k++) for (const m of seleccionarDia({ banco: b, n: 5, semilla: `w${k}`, usos })) if (m.idioma === 'aaa') vistos.add(m.fragmento);
  assert.deepEqual([...vistos], ['aaa-3']);
  // Sin ningún fragmento libre, el idioma deja de ser candidato.
  const todos = [{ ...usos[0], fragmento: 'aaa-3', frases: [3097] }, { ...usos[0], fragmento: 'aaa-2', frases: [2097] }, usos[0]];
  assert.ok(seleccionarDia({ banco: b, n: 5, semilla: 'z', usos: todos }).every((m) => m.idioma !== 'aaa'));
  assert.equal(MENSAJES_HEREDADOS_HASTA, 3);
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
