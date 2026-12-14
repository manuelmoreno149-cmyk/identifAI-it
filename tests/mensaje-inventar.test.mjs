// Textos inventados de Mensaje interceptado (spec 17.7, criterio 508). Sin red: corpus sintéticos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearGenerador, notaInventado, indiceCoincidencias, grafemas, normalizar, bienFormado, finalCreible, VENTANA_COINCIDENCIA } from '../herramientas/mensajes-inventar.mjs';
import { azarDe } from '../herramientas/mensajes-azar.mjs';
import { textoMensajeValido } from '../js/mensaje.js';

// Corpus con sílabas propias: frases de palabras al azar (deterministas).
function corpus(semilla, silabas, parrafos = 60) {
  const azar = azarDe(semilla);
  const uno = () => silabas[Math.floor(azar() * silabas.length)];
  const palabra = () => Array.from({ length: 1 + Math.floor(azar() * 3) }, uno).join('');
  const frase = () => {
    const f = Array.from({ length: 4 + Math.floor(azar() * 8) }, palabra).join(' ');
    return `${f[0].toUpperCase()}${f.slice(1)}.`;
  };
  return Array.from({ length: parrafos }, () => `${frase()} ${frase()}`);
}
const idioma = (grupo, en, es, parrafos, { familia = null, alfabeto = 'Latn', elegible = true } = {}) => ({
  grupo,
  nombre: { en, es },
  familia,
  elegible,
  corpus: [{ u: grupo, alfabeto, parrafos }],
  fragmentos: [
    { id: `${grupo}-1`, alfabeto, texto: 'x', grafemas: 120 },
    { id: `${grupo}-2`, alfabeto, texto: 'y', grafemas: 160 }
  ]
});

const banco = {
  idiomas: {
    aaa: idioma('aaa', 'Alpha', 'alfa', corpus('a', ['ka', 'lo', 'mi', 'su', 'ten', 'ar', 'po', 'ne', 'ri', 'du']), { familia: 'indo1319' }),
    bbb: idioma('bbb', 'Beta', 'beta', corpus('b', ['ma', 'ko', 'li', 'tu', 'sen', 'or', 'pa', 'no', 'ru', 'da']), { familia: 'indo1319' }),
    ccc: idioma('ccc', 'Gamma', 'gamma', corpus('c', ['za', 'ge', 'bo', 'wi', 'ul', 'es', 'ka', 'mo', 'ti', 'fa']), { familia: 'atla1278' }),
    geo: idioma('geo', 'Georgian', 'georgiano', corpus('g', ['ქა', 'რთ', 'ული', 'და', 'მე', 'სა', 'ვი', 'ნო', 'ხა', 'ტე']), { alfabeto: 'Geor' }),
    zho: idioma('zho', 'Chinese', 'chino', ['天地玄黄。'], { alfabeto: 'Hans' })
  }
};
const generador = crearGenerador(banco);
const ventanasDe = (texto) => {
  const g = grafemas(normalizar(texto));
  return Array.from({ length: g.length - VENTANA_COINCIDENCIA + 1 }, (_, k) => g.slice(k, k + VENTANA_COINCIDENCIA).join(''));
};
const completos = (alfabeto) =>
  Object.values(banco.idiomas).flatMap((i) => i.corpus.filter((c) => c.alfabeto === alfabeto).map((c) => normalizar(c.parrafos.join(' '))));

test('508 alfabetos con inventados: sin CJK', () => {
  assert.deepEqual(generador.alfabetos(), ['Geor', 'Latn']);
});

test('508 determinista, 100 a 250 grafemas, sin grafemas ajenos ni 20 seguidos de un texto real', () => {
  for (let k = 0; k < 12; k++) {
    const r = generador.generar({ alfabeto: 'Latn', semilla: `s${k}` });
    assert.ok(r, `s${k}`);
    assert.deepEqual(generador.generar({ alfabeto: 'Latn', semilla: `s${k}` }), r);
    assert.equal(generador.generarTexto({ mezcla: r.mezcla, alfabeto: 'Latn', semilla: r.semilla }), r.texto);
    assert.ok(textoMensajeValido(r.texto) && bienFormado(r.texto));
    assert.ok(r.mezcla.length >= 2 && r.mezcla.length <= 3 && new Set(r.mezcla).size === r.mezcla.length);
    const vistos = new Set(r.mezcla.flatMap((iso) => grafemas(banco.idiomas[iso].corpus[0].parrafos.join(' '))));
    for (const g of grafemas(r.texto)) assert.ok(vistos.has(g), g);
    for (const v of ventanasDe(r.texto)) assert.ok(!completos('Latn').some((t) => t.includes(v)), v);
  }
});

test('508 un corpus que solo permite copiar se rechaza y, agotados los intentos, no da texto', () => {
  // Todas las parejas de grafemas son distintas: el modelo de 3-gramas solo puede copiar la frase.
  const fija = Array.from({ length: 150 }, (_, k) => String.fromCodePoint(0x100 + k) + (k % 5 === 4 ? ' ' : '')).join('').trim() + '.';
  const uno = { idiomas: { aaa: idioma('aaa', 'Alpha', 'alfa', [fija]) } };
  assert.equal(crearGenerador(uno).generar({ alfabeto: 'Latn', semilla: 's' }), null);
  const indice = indiceCoincidencias([fija]);
  assert.equal(indice.coincide(`Zzz ${fija.slice(10, 30).toUpperCase()} zzz`), true);
  assert.equal(indice.coincide(fija.slice(10, 29)), false);
  assert.equal(indice.coincide('Un texto completamente distinto del anterior, sin nada común.'), false);
});

test('508 alfabeto con un solo grupo: imita ese idioma, con su nota', () => {
  const r = generador.generar({ alfabeto: 'Geor', semilla: 'g' });
  assert.deepEqual(r.mezcla, ['geo']);
  assert.ok(textoMensajeValido(r.texto));
  assert.deepEqual(notaInventado(banco, r.mezcla), {
    en: 'Invented text: a 3-gram model imitating Georgian.',
    es: 'Texto inventado: un modelo de 3-gramas que imita el georgiano.'
  });
  // Vetado el único grupo, no hay mezcla.
  assert.equal(generador.generar({ alfabeto: 'Geor', semilla: 'g', vetados: new Set(['geo']) }), null);
  // Con varios grupos en el alfabeto, nunca se queda con uno solo.
  assert.equal(generador.generar({ alfabeto: 'Latn', semilla: 'g', vetados: new Set(['aaa', 'bbb']) }), null);
});

test('508 la mezcla prefiere la misma familia y respeta los vetados', () => {
  for (let k = 0; k < 40; k++) {
    const m = generador.elegirMezcla('Latn', azarDe(`m${k}`));
    if (m.includes('aaa') && !m.includes('ccc')) assert.ok(m.includes('bbb'));
    assert.ok(!generador.elegirMezcla('Latn', azarDe(`m${k}`), new Set(['ccc'])).includes('ccc'));
  }
});

test('508 la nota nombra exactamente los idiomas mezclados, en los dos idiomas', () => {
  assert.deepEqual(notaInventado(banco, ['aaa', 'bbb']), {
    en: 'Invented text imitating Indo-European languages: a 3-gram model mixing Alpha and Beta.',
    es: 'Texto inventado que imita lenguas indoeuropeas: un modelo de 3-gramas que mezcla alfa y beta.'
  });
  assert.deepEqual(notaInventado(banco, ['aaa', 'bbb', 'ccc']), {
    en: 'Invented text: a 3-gram model mixing Alpha, Beta and Gamma.',
    es: 'Texto inventado: un modelo de 3-gramas que mezcla alfa, beta y gamma.'
  });
  const conI = { idiomas: { a: idioma('a', 'Swahili', 'suajili', []), b: idioma('b', 'English', 'inglés', []) } };
  assert.match(notaInventado(conI, ['a', 'b']).es, /suajili e inglés\.$/);
});

test('bienFormado', () => {
  assert.equal(bienFormado('Texto (con pareja) y «comillas».'), true);
  assert.equal(bienFormado('¿Pregunta?'), true);
  for (const malo of ['Texto (sin pareja.', 'Texto «sin cierre.', ', empieza mal.', 'ๆ โดย', 'Una " suelta.']) assert.equal(bienFormado(malo), false, malo);
});

test('508 el inventado acaba como los textos reales', () => {
  assert.equal(finalCreible('Una frase entera.', false), true);
  assert.equal(finalCreible('Una frase a medias', false), false);
  assert.equal(finalCreible('ሰብ፡ብዘርኢ፡እዩ፡፡', false), true);
  assert.equal(finalCreible('คนทุกคนมีสิทธิ', true), true);
  assert.equal(finalCreible('ဖြစ်စေ၊', true), false);
  assert.equal(finalCreible('ཡོད།', true), true);
  assert.equal(finalCreible('རང་དབང་', true), false);
  assert.equal(bienFormado('Con una {llave suelta.'), false);
});
