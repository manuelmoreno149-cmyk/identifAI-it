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

test('285: PANTALLAS_BLOQUEO y PANTALLAS_MENU según 22.6.2', () => {
  assert.match(main, /const PANTALLAS_BLOQUEO = \['cargando', 'cuenta-atras', 'caso'\];/);
  assert.match(main, /const PANTALLAS_MENU = \['instrucciones', 'resultado', 'ya-jugado'\];/);
  assert.match(main, /const RETOS_REDISENO = \['imagenes', 'afirmaciones'\];/);
});
