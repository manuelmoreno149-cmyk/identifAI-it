import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ = new URL('../', import.meta.url);
const NOMBRES = ['imagenes', 'afirmaciones', 'caja', 'mensaje'];
const PROHIBIDAS = /real|\bia\b|\bai\b|fake|dato|bulo|falso|falsa|verdadero|verdadera/i;

function leer(nombre) {
  return readFileSync(new URL(`img/ui/fondos/fondo-${nombre}.svg`, RAIZ), 'utf8');
}

test('670. fondos de escenario: existen y pesan poco', () => {
  let total = 0;
  for (const n of NOMBRES) {
    const bytes = statSync(new URL(`img/ui/fondos/fondo-${n}.svg`, RAIZ)).size;
    assert.ok(bytes <= 10240, `${n}: ${bytes} bytes`);
    total += bytes;
  }
  assert.ok(total <= 32768, `total ${total} bytes`);
});

test('670. fondos de escenario: contenido permitido', () => {
  for (const n of NOMBRES) {
    const s = leer(n);
    assert.ok(s.trimStart().startsWith('<svg'), n);
    assert.ok(s.includes('viewBox="0 0 1280 800"'), n);
    assert.ok(s.includes('preserveAspectRatio="xMidYMid slice"'), n);
    for (const mal of ['<script', '<style', '<text', '<image', '<foreignObject', '<metadata', 'c2pa', 'href="http', 'style=', '<!--']) {
      assert.ok(!s.toLowerCase().includes(mal.toLowerCase()), `${n}: ${mal}`);
    }
    for (const m of s.matchAll(/\bid="([^"]*)"/g)) assert.ok(!PROHIBIDAS.test(m[1]), `${n}: id ${m[1]}`);
  }
});

test('670. ninguna ruta publicada de img/ lleva dato ni bulo', () => {
  const rec = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? rec(join(dir, e.name)) : [join(dir, e.name)]));
  for (const f of rec(new URL('img/', RAIZ).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) {
    assert.ok(!/dato|bulo/i.test(f.replace(/^.*[\\/]img[\\/]/, '')), f);
  }
});
