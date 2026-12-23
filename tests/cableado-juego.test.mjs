// Cableado de main.js con la plantilla (22.6.2, tarea 285): todo id literal que pide main.js existe en el HTML del juego,
// las acciones nuevas están tratadas y el LED se pinta dentro del tick que ya existe (sin otro reloj).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const main = fs.readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const plantilla = fs.readFileSync(new URL('../herramientas/plantillas/juego.html', import.meta.url), 'utf8');

test('285: todo $(\'id\') literal de main.js existe en la plantilla del juego', () => {
  const ids = new Set([...main.matchAll(/\$\('([a-z0-9-]+)'\)/g)].map((m) => m[1]));
  // Opcionales o creados por JS desde antes del rediseño (modo prueba, posición): no cuentan.
  const OPCIONALES = new Set(['posicion-anuncio', 'selector-prueba-dia', 'portada-etiqueta']);
  const faltan = [...ids].filter((id) => !OPCIONALES.has(id) && !plantilla.includes(`id="${id}"`));
  assert.deepEqual(faltan, []);
});

test('285: las acciones nuevas de la barra y del menú están en la plantilla y en main.js', () => {
  for (const accion of ['abrir-menu', 'cerrar-menu', 'menu-reto', 'ver-instrucciones']) {
    assert.ok(plantilla.includes(`data-accion="${accion}"`), `plantilla: ${accion}`);
    assert.ok(main.includes(`accion === '${accion}'`), `main.js: ${accion}`);
  }
});

test('285: el LED del tiempo se escribe en el alTick existente y main.js no crea relojes nuevos para él', () => {
  assert.match(main, /alTick: \(restante, fraccion\) => \{[\s\S]*?textoLed\(restante\)/);
  assert.ok(!/setInterval\([^)]*caso-led/.test(main));
});

test('285/711: PANTALLAS_BLOQUEO, PANTALLAS_MENU, PANTALLAS_PARCIAL y RETOS_REDISENO según 23.7.1', () => {
  assert.match(main, /const PANTALLAS_BLOQUEO = \['cargando', 'cuenta-atras', 'caso'\];/);
  assert.match(main, /const PANTALLAS_MENU = \['instrucciones', 'resultado', 'ya-jugado', 'caja', 'mensaje'\];/);
  assert.match(main, /const PANTALLAS_PARCIAL = \['caja', 'mensaje'\];/);
  assert.match(main, /const RETOS_REDISENO = \['imagenes', 'afirmaciones', 'caja', 'mensaje'\];/);
});

test("711: la zona de salto de la animación es closest('#pantalla-caja')", () => {
  assert.ok(main.includes("closest('#pantalla-caja')"));
  assert.ok(!main.includes("closest('#caja-escena, #caja-panel')"));
});

test('23.7: la barra tiene el estado parcial y el menú desactiva ARCHIVO en la partida', () => {
  assert.match(main, /barra\.dataset\.bloqueada = bloqueada \? 'si' : parcial \? 'parcial' : 'no'/);
  assert.match(main, /PANTALLAS_PARCIAL\.includes\(estado\.pantalla\)\) archivo\.setAttribute\('aria-disabled', 'true'\)/);
});

test('23.7: el LED de puntos se escribe junto al chip (sin otro reloj) y limpiarCaja y vaciarBarra vacían los marcadores', () => {
  assert.match(main, /function ponerPuntosChip[\s\S]*?poner\('mensaje-chip-puntos'[\s\S]*?poner\('mensaje-led-puntos'/);
  assert.match(main, /'caja-chip', 'caja-titulo-caso', 'caja-modo', 'caja-led-intento'/);
  const vaciar = main.slice(main.indexOf('function vaciarBarra'), main.indexOf('// ---- Pantalla `mensaje`'));
  for (const id of ['mensaje-led-puntos', 'mensaje-led-etiqueta', 'mensaje-casillas']) assert.ok(vaciar.includes(id), id);
  assert.ok(!/setInterval/.test(vaciar));
});

test('23.7: la plantilla ya no tiene los botones volver de la caja ni del mensaje ni .instrucciones-cabecera', () => {
  for (const id of ['pantalla-caja', 'pantalla-mensaje']) {
    const ini = plantilla.indexOf(`id="${id}"`);
    const fin = plantilla.indexOf('</section>', ini);
    assert.ok(!plantilla.slice(ini, fin).includes('data-accion="volver-portada"'), id);
  }
  assert.ok(!plantilla.includes('instrucciones-cabecera'));
});
