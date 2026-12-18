// Mensaje interceptado: nombres de idiomas y países en todas las lenguas de CLDR (17.5.3) [D-341].
import test from 'node:test';
import assert from 'node:assert/strict';
import { leerLocales, archivosNombres, indicesNombres, nombresQueDelatan, rutaNombres, leerGentilicios } from '../herramientas/mensajes-nombres.mjs';
import { comprobarUrl } from '../herramientas/mensajes-fuentes.mjs';
import { delatores } from '../herramientas/mensajes-tatoeba.mjs';
import { GRANDES } from '../herramientas/mensajes-zonas.mjs';

const LOCALES = JSON.stringify({ availableLocales: { modern: [], full: ['ar', 'ar-EG', 'en', 'en-AU', 'sr-Cyrl', 'sr-Cyrl-BA', 'es', 'root', '../x'] } });

test('517 locales: sin variantes por región ni nombres raros; URL y rutas permitidas', () => {
  const locales = leerLocales(LOCALES);
  assert.deepEqual(locales, ['ar', 'en', 'es', 'sr-Cyrl']);
  const lista = archivosNombres(locales);
  assert.equal(Object.keys(lista).length, 8);
  for (const [ruta, url] of Object.entries(lista)) {
    assert.match(ruta, /^cldr\/nombres\/[A-Za-z-]+_(languages|territories)\.json$/);
    comprobarUrl(url);
  }
  assert.throws(() => leerLocales('{}'), /estructura/);
});

const json = (l, tipo, nombres) => JSON.stringify({ main: { [l]: { localeDisplayNames: { [tipo]: nombres } } } });
const ARCHIVOS = {
  [rutaNombres('en', 'languages')]: json('en', 'languages', { ar: 'Arabic', 'ar-001': 'Modern Standard Arabic', arz: 'Egyptian Arabic', 'en-alt-x': 'x', und: 'Unknown' }),
  [rutaNombres('en', 'territories')]: json('en', 'territories', { EG: 'Egypt', 'EG-alt-variant': 'Misr', '001': 'World', XK: 'Kosovo' }),
  [rutaNombres('ar', 'languages')]: json('ar', 'languages', { ar: 'العربية', arz: 'العربية المصرية' }),
  [rutaNombres('ar', 'territories')]: json('ar', 'territories', { EG: 'مصر' })
};

test('517 índices: nombres de todos los locales, también variantes -alt-, en minúsculas', () => {
  const i = indicesNombres((r) => ARCHIVOS[r], ['en', 'ar']);
  assert.deepEqual([...i.idiomas.get('ar')].sort(), ['arabic', 'modern standard arabic', 'العربية'].sort());
  assert.ok(i.idiomas.get('arz').has('egyptian arabic') && i.idiomas.get('en').has('x') && !i.idiomas.has('und'));
  assert.deepEqual([...i.territorios.get('EG')].sort(), ['egypt', 'misr', 'مصر'].sort());
  assert.equal(i.territorios.has('001'), false);
  assert.throws(() => indicesNombres(() => '{"main":{}}', ['en']), /estructura/);
  assert.throws(() => indicesNombres(() => 'no es json', ['en']), /no es JSON/);
});

test('517 nombresQueDelatan: idioma, macrolengua, países y extras; el filtro los usa', () => {
  const i = indicesNombres((r) => ARCHIVOS[r], ['en', 'ar']);
  const nombres = nombresQueDelatan({ indices: i, codigos: ['arz', 'ar'], paises: ['EG'], extra: ['Masri', null] });
  for (const n of ['egyptian arabic', 'arabic', 'العربية', 'egypt', 'مصر', 'masri']) assert.ok(nombres.includes(n), n);
  const d = delatores(nombres);
  assert.ok(d('He lives in Egypt.') && d('Speaks Arabic daily.') && d('تكلم بالعربية المصرية') && d('Ella dijo Egipto: Egypt.'));
  assert.ok(!d('He lives in Spain.') && !d('The sky is blue.'));
});

test('518 gentilicios de Wikidata e idiomas oficiales de la zona delatan', () => {
  const fila = (cc, d, lang = 'es') => ({ cc: { type: 'literal', value: cc }, d: { 'xml:lang': lang, type: 'literal', value: d } });
  const g = leerGentilicios(JSON.stringify({ results: { bindings: [fila('EG', 'Egipcio'), fila('EG', 'Egyptian', 'en'), fila('xx', 'mal'), fila('EG', 'eg')] } }));
  assert.deepEqual([...g.get('EG')].sort(), ['eg', 'egipcio', 'egyptian']);
  assert.equal(g.has('xx'), false);
  assert.throws(() => leerGentilicios('{}'), /estructura/);
  const i = indicesNombres((r) => ARCHIVOS[r], ['en', 'ar']);
  const nombres = nombresQueDelatan({ indices: i, codigos: ['xyz'], paises: ['EG'], oficiales: ['ar'], gentilicios: g });
  const d = delatores(nombres);
  assert.ok(d('Un egipcio llegó.') && d('He is Egyptian.') && d('She speaks Arabic.') && !d('Un gato llegó.'));
  assert.ok(!d('Eg is short.'), 'los de 1 o 2 letras se ignoran');
  assert.deepEqual(GRANDES.sw, ['KE', 'TZ']);
  assert.ok(GRANDES.pt.includes('MZ') && GRANDES.fr.includes('LU') && GRANDES.ur.includes('PK') && GRANDES.id.includes('ID'));
});
