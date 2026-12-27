import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TEXTOS, RUTAS } from '../js/textos.js';
import { IDIOMAS } from '../js/diario.js';

const CLAVES = {
  juego: ['menu','menu_cerrar','menu_portada','menu_juegos','menu_paginas','logo_aria','bloqueado','caso_hoy','caso_anterior','pregunta_imagenes','pregunta_afirmaciones','led_prueba','led_afirmacion','led_tiempo','led_pestana','led_vigilada','casilla_imagenes','casilla_corta_imagenes','casilla_afirmaciones','casilla_corta_afirmaciones','mesa_luz','teletipo','teletipo_pregunta','teletipo_agencia','led_intento','modo_caja','led_mensaje','led_mensaje_corto','logo_mensaje_corto'],
  portada: [
    'titulo', 'lema', 'idioma', 'sello_ilustracion', 'etiqueta_caso',
    'reto_imagenes', 'reto_afirmaciones', 'estado_sin_caso', 'estado_sin_caso_archivo',
    'modo_investigador', 'modo_normal', 'modo_perro', 'desc_investigador', 'desc_normal', 'desc_perro',
    // 15.9: La caja fuerte y portada con cuatro retos
    'reto_caja', 'reto_mensaje', 'estado_caja_abierta', 'estado_caja_bloqueada', 'proximamente',
    // 20.11: portada con scroll (botón principal por estado, cuenta atrás; retiradas abrir, desc_* y estado_*)
    'boton_imagenes', 'boton_afirmaciones', 'boton_caja', 'boton_mensaje', 'boton_resultado',
    'resultado_caja_abierta', 'resultado_caja_bloqueada', 'resultado_mensaje', 'boton_continuar', 'boton_otra_pestana',
    'nuevos_casos', 'nuevos_casos_sin_hora',
    // 16.8 (numeración por juego): tarjetas con su número
    'tarjeta_caso', 'tarjeta_caja', 'tarjeta_caja_proxima',
    'caja_proxima_aria',
    // 3.5b: botón "Casos anteriores" dentro de cada tarjeta (la flecha la pone el CSS, no el texto)
    'casos_tarjeta', 'casos_tarjeta_aria',
    // 18.8.1: Mensaje interceptado (tarjeta 04 y casos anteriores)
    'tarjeta_mensaje', 'tarjeta_mensaje_proxima'
  ],
  instrucciones: [
    'volver', 'membrete', 'frase_imagenes', 'frase_afirmaciones', 'pasos_afirmaciones', 'firma',
    'metodo', 'reglas', 'ejemplo_etiqueta', 'ejemplo', 'boton_empezar', 'aviso_titulo', 'pestana_imagenes', 'pestana_afirmaciones',
    'membrete_archivo',
    'membrete_caja', 'membrete_archivo_caja', 'frase_caja', 'pasos_caja', 'metodo_caja', 'cifras_caja', 'ejemplo_caja', 'pestana_caja',
    // 18.8.1: instrucciones de Mensaje interceptado
    'pestana_mensaje', 'frase_mensaje', 'membrete_mensaje', 'membrete_archivo_mensaje', 'pasos_mensaje', 'puntos_mensaje_titulo',
    'puntos_mensaje',
    // 21.11.3: pasos y puntos de los días heredados (n.º 1 a 3, con sello)
    'pasos_mensaje_heredado', 'puntos_mensaje_heredado'
  ],
  // 18.8.1: grupo mensaje (plantilla, main.js y compartir.js)
  mensaje: [
    // 21.11.1: chip en dos partes (sustituye a chip); consigna y mapa_etiqueta con sus versiones heredadas (21.11.3)
    'volver', 'caso', 'caso_archivo', 'chip_mensaje', 'chip_puntos', 'etiqueta_texto', 'ficha_titulo', 'alto_secreto', 'descifrando', 'no_disponible',
    'consigna', 'consigna_heredada', 'aviso_oculta', 'sello_titulo', 'sello_desc', 'confirmar', 'siguiente', 'ayuda', 'ayuda_corta', 'mapa_etiqueta',
    'mapa_etiqueta_heredada', 'zoom', 'acercar', 'alejar', 'tira', 'tira_hecho', 'tira_hecho_pista', 'tira_actual', 'tira_pendiente', 'puntos_cardinales', 'anuncio_chincheta',
    'anuncio_sello_marcado', 'anuncio_sello_quitado', 'anuncio_zoom', 'anuncio_pista', 'anuncio_nivel', 'sello_real', 'se_habla', 'y_mas', 'zona_circulo', 'era_real',
    'bien_visto', 'colado', 'era_inventado', 'oculta', 'puntos_etiqueta', 'cuenta', 'dentro', 'lejos', 'cuenta_sello_real',
    'cuenta_punto_inventado', 'distancia', 'km', 'credito_una', 'credito_varias', 'credito_aria', 'licencia_aria', 'total',
    'cuadros_etiqueta', 'ficha_resultado', 'respuesta_punto', 'respuesta_sello', 'respuesta_ausente',
    // 21.11.1: pista «Zona de búsqueda» y niveles de la barra
    'pista_boton', 'pista_disponible', 'pista_en_uso', 'pista_agotada', 'pista_agotada_archivo', 'con_pista',
    'nivel_1', 'nivel_2', 'nivel_3', 'nivel_4',
    // 18c.5.6 y 18d.5.3: traducción de Tatoeba en la revelación (botón, crédito, líneas y anuncios)
    'ver_traduccion', 'ocultar_traduccion', 'ver_original', 'traduccion_etiqueta', 'traduccion_credito', 'traduccion_credito_aria',
    'traduccion_indirecta', 'traduccion_inventado', 'anuncio_traduccion', 'anuncio_original', 'sin_traduccion'
  ],
  cargando: ['texto', 'texto_mensaje'],
  cuenta_atras: ['aviso'],
  partida: [
    'caso_del_dia', 'caso_archivo', 'marca', 'etiqueta_prueba', 'marcador', 'alt_prueba', 'boton_autentica', 'boton_generada', 'sello_autentica',
    'sello_generada', 'quedan', 'boton_siguiente', 'boton_ver_resultado', 'sobre_texto', 'sobre_anuncio',
    'modo_etiqueta', 'voto_autentica', 'voto_generada'
  ],
  afirmaciones: [
    'etiqueta_prueba', 'boton_autentica', 'boton_generada', 'sello_autentica', 'sello_generada', 'marca', 'oculta',
    'aviso_oculta', 'no_disponible', 'aclaracion_no_disponible', 'estado_prueba',
    'voto_autentica', 'voto_generada', 'boton_siguiente'
  ],
  revelacion: [
    'titulo_afirmacion', 'titulo_imagenes', 'titulo_afirmaciones', 'resumen_autentica', 'resumen_generada',
    'etiqueta_prueba', 'banda_acierto', 'banda_fallo', 'banda_oculta'
  ],
  veredictos: ['acierto', 'fallo'],
  confesion: ['titulo', 'nota', 'leer_entera', 'no_disponible'],
  ficha: ['cerrar'],
  fichas: ['autentica'],
  final: [
    'alt_prueba', 'reto', 'boton_volver', 'mensajes', 'mensajes_afirmaciones', 'aciertos', 'racha', 'mejor_racha', 'era', 'cuadros_etiqueta',
    'estado_prueba', 'estados'
  ],
  resultado: [
    'sello_cerrado', 'nota_imagenes', 'nota_afirmaciones', 'etiqueta_racha', 'etiqueta_mejor_racha',
    'siguiente_caso', 'nuevo_caso', 'boton_nuevo_caso', 'dijiste', 'nota_archivo', 'nota_caja', 'etiqueta_abiertas', 'nota_mensaje'
  ],
  ya_jugado: ['titulo', 'texto', 'proximo', 'modo', 'texto_archivo'],
  casos: [
    'titulo', 'cerrar', 'hoy', 'estado_reto', 'estado_jugado', 'estado_sin_jugar', 'estado_en_curso',
    'estado_sin_caso', 'vacia', 'etiqueta_archivo',
    'estado_caja_abierta', 'estado_caja_bloqueada',
    // 16.8: casos anteriores dentro de cada juego y cajas anteriores
    'boton_caso', 'boton_aria', 'jugar_anterior', 'titulo_caja', 'vacia_caja',
    // 18.8.1: casos anteriores de Mensaje interceptado
    'titulo_mensaje', 'vacia_mensaje', 'estado_mensaje_jugado'
  ],
  caja: [
    'volver', 'caso', 'caso_archivo', 'chip', 'modo_facil', 'modo_normal', 'modo_extremo', 'desc_facil', 'desc_normal',
    'desc_extremo', 'registro', 'repetido', 'leyenda_exacta', 'leyenda_desplazada', 'leyenda_ausente', 'teclado', 'notas', 'borrar',
    'probar', 'tecla_tachada', 'tecla_marcada', 'lcd_etiqueta', 'fila_lector', 'anuncio_intento', 'anim_fallo',
    'anim_abierta', 'anim_codigo', 'sello_abierta', 'sello_bloqueada', 'codigo_revelado', 'estado_abierta_texto',
    'estado_bloqueada_texto', 'cuadros_etiqueta', 'cuadros_etiqueta_bloqueada', 'cuadros_etiqueta_bloqueada_uno', 'frases'
  ],
  sin_casos: ['texto', 'sin_lanzamiento'],
  errores: ['calendario', 'imagenes', 'boton_reintentar', 'mapa'],
  avisos: ['sin_guardar', 'otra_pestana', 'previsualizacion', 'prueba', 'prueba_mensaje'],
  prueba: ['etiqueta', 'opcion'],
  compartir: [
    'boton', 'copiado', 'manual', 'plantilla', 'plantilla_afirmaciones', 'plantilla_archivo', 'plantilla_afirmaciones_archivo',
    'texto_png', 'descargado_copiado', 'descargado', 'plantilla_caja', 'plantilla_caja_archivo', 'texto_png_caja',
    // 18.8.1: texto y plantillas de Mensaje interceptado
    'texto_png_mensaje', 'plantilla_mensaje', 'plantilla_mensaje_archivo'
  ],
  tarjeta: [
    'caso', 'caso_archivo', 'pestana_imagenes', 'pestana_afirmaciones', 'tema', 'sello', 'sello_pleno', 'nota', 'racha',
    'racha_uno', 'racha_pleno', 'racha_pleno_uno', 'archivo', 'archivo_pleno', 'web', 'frases_imagenes', 'frases_afirmaciones',
    'pestana_caja', 'sello_caja_abierta', 'sello_caja_bloqueada', 'caja', 'caja_archivo',
    // 18.8.1: tarjeta de Mensaje interceptado
    'pestana_mensaje', 'mensaje', 'mensaje_archivo', 'total_sobre', 'frases_mensaje'
  ],
  // 21.11.1: porcentaje de jugadores (estadisticas.*); el separador lleva espacios a propósito
  estadisticas: ['posicion', 'pleno', 'pocos', 'separador'],
  creditos: [
    'titulo_pagina', 'titulo', 'intro', 'tipografias', 'imagenes', 'imagenes_intro', 'sin_imagenes',
    'afirmaciones', 'afirmaciones_texto', 'ver_licencia', 'volver', 'otro_idioma',
    // 18.8.1 y 18.10.2: créditos de Mensaje interceptado (mensajes_cambios es una clave añadida; mensajes_inventados se retiró en 21.11.2)
    'mensajes', 'mensajes_intro', 'mensajes_cambios', 'mensajes_fuentes'
  ],
  pie: [
    'etiqueta', 'sobre', 'como_jugar', 'metodo', 'guia_imagenes', 'guia_desinformacion', 'archivo', 'preguntas',
    'creditos', 'privacidad', 'cookies', 'contacto', 'corto_sobre', 'corto_como_jugar', 'corto_archivo',
    'corto_privacidad', 'corto_guia_imagenes', 'corto_creditos', 'corto_guia_desinformacion', 'corto_contacto', 'aviso_legal', 'consentimiento'
  ],
  raiz: ['lema', 'lema_mensaje', 'jugar'],
  paginas: ['saltar', 'menu', 'jugar'],
  seo: [
    'titulo_raiz', 'descripcion_raiz', 'titulo_juego', 'descripcion_juego', 'descripcion_juego_mensaje', 'titulo_archivo', 'descripcion_archivo',
    'titulo_dia', 'descripcion_dia', 'og_alt', 'titulo_archivo_caja', 'descripcion_archivo_caja'
  ],
  archivo: [
    'titulo_dia', 'alt_prueba', 'vacio', 'sin_reto', 'anterior', 'siguiente', 'indice', 'jugar_hoy',
    'ejemplos_titulo', 'ver_dia', 'meses', 'fecha', 'mes', 'intro_titulo', 'intro_1', 'resumen_ia', 'resumen_falsas', 'intro_2',
    'destacado', 'intro_guias', 'guia_imagenes_enlace', 'guia_bulos_enlace', 'jugar_enlace', 'titulo_imagen', 'titulo_afirmacion',
    'resumen_caja',
    // 16.8: página de la caja y apartados del índice
    'apartado_casos', 'caja_indice', 'caja_enlace', 'caja_h1', 'caja_intro', 'caja_vacia', 'caja_tabla', 'caja_col_n',
    'caja_col_fecha', 'caja_col_4', 'caja_col_5', 'caja_fila', 'caja_jugar', 'caja_volver'
  ],
  anuncios: ['etiqueta'],
  no_encontrada: ['titulo', 'texto', 'enlace'],
  noscript: ['aviso']
};

// Claves que se retiraron en la 3.0 (no deben existir en ningún idioma).
const RETIRADAS = {
  portada: [
    'pie', 'elige_reto', 'boton_empezar', 'boton_ver_informe', 'regla_afirmaciones', 'elige_modo', 'tema', 'racha', 'empezar_imagenes',
    'empezar_afirmaciones', 'informe_imagenes', 'informe_afirmaciones', 'tiempo_investigador', 'tiempo_normal', 'tiempo_perro',
    // 16.8 (tarea 198): expedientes y casos anteriores con el botón general de la portada.
    'expediente_imagenes', 'expediente_afirmaciones', 'expediente_caja', 'expediente_mensaje',
    'expediente_corto_imagenes', 'expediente_corto_afirmaciones', 'expediente_corto_caja', 'expediente_corto_mensaje',
    'caso_hoy', 'caso_archivo', 'numero_caso'
  ],
  fichas: ['sin_prompt'],
  prueba: ['boton'],
  casos: ['elegir', 'elegir_corto', 'volver_hoy', 'aviso'],
  // [3.4b] y 16.8: códigos de la caja en la página de cada día (retirados).
  archivo: ['codigo_caja', 'codigo_modos', 'codigo_caja_4', 'codigo_caja_5']
};

function cadenas(valor, ruta = '') {
  if (typeof valor === 'string') return [[ruta, valor]];
  if (Array.isArray(valor)) return valor.flatMap((v, i) => cadenas(v, `${ruta}[${i}]`));
  return Object.entries(valor).flatMap(([k, v]) => cadenas(v, ruta ? `${ruta}.${k}` : k));
}

// Esqueleto de un árbol: claves, longitud de los arrays y marcadores {x} de cada cadena.
function esqueleto(valor) {
  if (typeof valor === 'string') return (valor.match(/\{\w+\}/g) ?? []).sort();
  if (Array.isArray(valor)) return valor.map(esqueleto);
  return Object.fromEntries(Object.keys(valor).sort().map((k) => [k, esqueleto(valor[k])]));
}

// Valores de relleno de 3.1 (D-118), por idioma.
const masLargo = (lista) => lista.reduce((m, c) => ([...c].length > [...m].length ? c : m));
function rellenoDe(idioma) {
  const T = TEXTOS[idioma];
  return {
    aciertos: '5',
    i: '5',
    n: '999',
    caso: '999',
    racha: '999',
    s: '9',
    tiempo: '00:00:00',
    tema: 'x'.repeat(30),
    fecha: idioma === 'es' ? '30 nov 2026' : 'Nov 30, 2026',
    d: '30',
    k: '2',
    ab: idioma === 'es' ? '«' : '“',
    cierre: idioma === 'es' ? '»' : '”',
    afirmacion: 'x'.repeat(80),
    verdad: 'x'.repeat(120),
    guia_imagenes: 'x'.repeat(30),
    guia_bulos: 'x'.repeat(30),
    jugar: 'x'.repeat(25),
    mes: idioma === 'es' ? 'septiembre' : 'September',
    a: '2026',
    // 15.9: marcadores de La caja fuerte ([3.4b] Fácil: 12 intentos; Extremo: 5 cifras).
    usados: '12',
    max: '12',
    codigo: '12345',
    codigo4: '1234',
    codigo5: '12345',
    cifra: '9',
    cifras: '12345',
    exactas: '5',
    desplazadas: '5',
    ausentes: '5',
    numero: '12',
    modo: masLargo(['modo_investigador', 'modo_normal', 'modo_perro'].map((k) => T.portada[k])),
    reto: masLargo(['reto_imagenes', 'reto_afirmaciones', 'reto_caja'].map((k) => T.portada[k])),
    estado: masLargo(Object.values(T.final.estados)),
    sello: masLargo([T.partida.sello_autentica, T.partida.sello_generada, T.afirmaciones.sello_autentica, T.afirmaciones.sello_generada]),
    voto: masLargo([T.partida.voto_autentica, T.partida.voto_generada, T.afirmaciones.voto_autentica, T.afirmaciones.voto_generada]),
    // 18.8.1: marcadores de Mensaje interceptado (el relleno mide lo peor que puede salir)
    total: '5.000',
    // 20.11: portada con scroll
    resultado: '4.350 pts',
    tiempo: '05:12:33',
    puntos: '1.000',
    km: '4.000',
    lat: '-89,99° S',
    lon: '-179,99° O',
    id: '1234567',
    autor: 'x'.repeat(20),
    licencia: 'CC BY 2.0 FR / CC0 1.0',
    pais: 'x'.repeat(24),
    paises: 'x'.repeat(40),
    idioma: 'x'.repeat(24),
    zoom: '24',
    // 21.11.1: porcentaje, pista y niveles de la barra
    x: '99',
    y: '99',
    antes: '4.999',
    despues: '4.999',
    nivel: masLargo(['nivel_1', 'nivel_2', 'nivel_3', 'nivel_4'].map((k) => T.mensaje[k]))
  };
}

// En las claves de La caja fuerte, {modo} es un modo de la caja (Fácil, Normal, Extremo), no de Images.
const esClaveCaja = (ruta) => /^caja.|^tarjeta.pestana_caja$|^compartir.plantilla_caja/.test(ruta);

function rellena(idioma, ruta, valor) {
  const relleno = rellenoDe(idioma);
  if (esClaveCaja(ruta)) {
    relleno.modo = masLargo(['modo_facil', 'modo_normal', 'modo_extremo'].map((k) => TEXTOS[idioma].caja[k].toUpperCase()));
  }
  // 3.5b: la tarjeta de la caja antes de su n.º 1 lleva la fecha corta, sin año (cabe en una línea móvil).
  if (ruta === 'portada.tarjeta_caja_proxima') relleno.fecha = idioma === 'es' ? '12 dic' : 'Dec 12';
  return valor.replace(/\{(\w+)\}/g, (marca, k) => {
    assert.ok(Object.hasOwn(relleno, k), `${idioma}.${ruta}: marcador ${marca} sin valor de relleno`);
    return relleno[k];
  });
}

// Las plantillas de compartir y compartir.texto_png(_caja) están exentas de límite (14.3.5, 15.9).
const esPlantillaCompartir = (ruta) => ruta.startsWith('compartir.plantilla') || /^compartir\.texto_png(_caja|_mensaje)?$/.test(ruta);

const rellenadas = (idioma) =>
  cadenas(TEXTOS[idioma]).map(([ruta, valor]) => [ruta, esPlantillaCompartir(ruta) ? valor : rellena(idioma, ruta, valor)]);

const medida = (idioma, ruta) => {
  const par = rellenadas(idioma).find(([r]) => r === ruta);
  assert.ok(par, `no existe ${idioma}.${ruta}`);
  return [...par[1]].length;
};

test('38. TEXTOS tiene exactamente los idiomas en y es', () => {
  assert.deepEqual(Object.keys(TEXTOS).sort(), [...IDIOMAS].sort());
});

test('38. están todas las claves de 3.1 en los dos idiomas y no quedan las retiradas', () => {
  for (const idioma of IDIOMAS) {
    const T = TEXTOS[idioma];
    assert.deepEqual(Object.keys(T).sort(), Object.keys(CLAVES).sort(), idioma);
    for (const [grupo, claves] of Object.entries(CLAVES)) {
      assert.deepEqual(Object.keys(T[grupo]).sort(), [...claves].sort(), `${idioma}.${grupo}`);
    }
    for (const [grupo, claves] of Object.entries(RETIRADAS)) {
      for (const k of claves) assert.equal(k in T[grupo], false, `${idioma}.${grupo}.${k}`);
    }
    assert.equal('como_jugar' in T, false, `${idioma}.como_jugar`);
  }
});

test('38. los dos árboles son paralelos: mismas claves, mismos arrays y mismos marcadores', () => {
  assert.deepEqual(esqueleto(TEXTOS.es), esqueleto(TEXTOS.en));
  // Todas las cadenas son no vacías y sin espacios sobrantes en los extremos.
  for (const idioma of IDIOMAS) {
    for (const [ruta, valor] of cadenas(TEXTOS[idioma])) {
      // estadisticas.separador (21.11.1) lleva espacios a propósito: « · ».
      if (ruta === 'estadisticas.separador') continue;
      assert.ok(valor.length > 0, `${idioma}.${ruta} vacío`);
      assert.equal(valor, valor.trim(), `${idioma}.${ruta} con espacios en los extremos`);
    }
  }
});

test('38. valores exactos en inglés', () => {
  const T = TEXTOS.en;
  assert.equal(T.portada.lema, 'Daily games to spot AI images, fake news and more');
  assert.equal('enlace_creditos' in T.portada, false);
  assert.equal(T.portada.reto_imagenes, 'Images');
  assert.equal(T.portada.reto_afirmaciones, 'Fact or Fake');
  assert.equal(T.portada.boton_otra_pestana, 'In another tab');
  assert.equal(T.portada.modo_investigador, 'Investigator');
  assert.equal(T.portada.modo_normal, 'Normal');
  assert.equal(T.portada.modo_perro, 'Extreme');
  assert.equal(T.portada.desc_investigador, 'No time limit');
  assert.equal(T.portada.desc_normal, '3 seconds to examine');
  assert.equal(T.portada.desc_perro, '1 second to examine');
  assert.equal(T.portada.etiqueta_caso, 'Case #{n}');
  assert.equal(T.instrucciones.volver, 'All case files');
  assert.equal(T.instrucciones.membrete, 'Briefing · Case #{n} · {tema}');
  assert.equal(T.instrucciones.firma, 'One try per day. — The Chief');
  assert.equal(T.instrucciones.metodo, 'METHOD OF INVESTIGATION');
  assert.equal(T.instrucciones.reglas, 'HOUSE RULES');
  assert.equal(T.instrucciones.boton_empezar, 'Open the case');
  assert.equal(T.confesion.titulo, "The suspect's confession");
  assert.equal(T.fichas.autentica, 'Real photograph');
  assert.equal(T.partida.boton_autentica, 'REAL');
  assert.equal(T.partida.boton_generada, 'AI');
  assert.equal(T.afirmaciones.boton_autentica, 'FACT');
  assert.equal(T.afirmaciones.boton_generada, 'FAKE');
  assert.equal(T.afirmaciones.sello_autentica, 'FACT');
  assert.equal(T.afirmaciones.sello_generada, 'FAKE');
  assert.equal(T.afirmaciones.marca, 'identifAI-it · Fact or Fake?');
  assert.equal(T.afirmaciones.aviso_oculta, 'Leaving the page for more than a few seconds counts as a miss.');
  assert.ok(Array.isArray(T.afirmaciones.oculta) && T.afirmaciones.oculta.length >= 2);
  assert.equal(
    T.creditos.afirmaciones_texto,
    'Claims are written for this game from public sources. The fakes are invented and always debunked after you answer.'
  );
  assert.equal(T.creditos.afirmaciones, 'Fact or Fake');
  assert.equal(T.creditos.otro_idioma, 'Español');
  assert.equal(T.creditos.volver, 'Back to the front page');
  assert.equal(T.sin_casos.sin_lanzamiento, 'The precinct opens soon. No cases on file yet.');
  assert.equal(T.final.reto, '{reto} · Case #{n}');
  assert.equal(T.avisos.prueba, 'Test mode · Day {n}: nothing gets saved.');
  assert.equal(T.avisos.previsualizacion, 'Preview of {fecha}: nothing gets saved.');
  assert.equal(T.final.mensajes.length, 6);
  assert.equal(T.final.mensajes_afirmaciones.length, 6);
  assert.equal(T.instrucciones.pasos_imagenes, undefined);
  assert.equal(T.instrucciones.pasos_afirmaciones.length, 4);
  assert.deepEqual(T.final.estados, { acierto: 'correct', fallo: 'wrong' });
  assert.equal(T.partida.caso_del_dia, 'Case of the day: {tema}');
  assert.equal(T.final.cuadros_etiqueta, '{aciertos} out of 5 correct');
  assert.equal(T.compartir.boton, 'Share result');
  assert.equal(T.resultado.sello_cerrado, 'CASE CLOSED');
  assert.equal(T.prueba.opcion, 'Day {n}: {tema}');
});

test('38. valores exactos en español', () => {
  const T = TEXTOS.es;
  assert.equal(T.portada.reto_imagenes, 'Imágenes');
  assert.equal(T.portada.reto_afirmaciones, '¿Dato o Bulo?');
  assert.equal(T.partida.boton_autentica, 'REAL');
  assert.equal(T.partida.boton_generada, 'IA');
  assert.equal(T.partida.sello_autentica, 'REAL');
  assert.equal(T.partida.sello_generada, 'IA');
  assert.equal(T.afirmaciones.boton_autentica, 'DATO');
  assert.equal(T.afirmaciones.boton_generada, 'BULO');
  assert.equal(T.afirmaciones.sello_autentica, 'DATO');
  assert.equal(T.afirmaciones.sello_generada, 'BULO');
  assert.equal(T.portada.modo_investigador, 'Investigador');
  assert.equal(T.portada.modo_normal, 'Normal');
  assert.equal(T.portada.modo_perro, 'Extremo');
  assert.equal(T.afirmaciones.marca, 'identifAI-it · ¿Dato o Bulo?');
  assert.equal(T.fichas.autentica, 'Fotografía real');
  assert.equal(T.creditos.otro_idioma, 'English');
  assert.equal(T.final.mensajes.length, 6);
  assert.equal(T.final.mensajes_afirmaciones.length, 6);
  assert.equal(T.instrucciones.pasos_imagenes, undefined);
  assert.equal(T.instrucciones.pasos_afirmaciones.length, 4);
  assert.ok(T.veredictos.acierto.length >= 4 && T.veredictos.fallo.length >= 4);
});

test('38. el inglés y el español no se mezclan en lo que ve el jugador', () => {
  // Las etiquetas de cada idioma son distintas (salvo nombres que coinciden en los dos: Normal, REAL, el título).
  const iguales = new Set(['juego.led_mensaje_corto', 'portada.titulo', 'portada.modo_normal', 'partida.boton_autentica', 'partida.sello_autentica',
    'partida.voto_autentica', 'final.aciertos', 'partida.voto_autentica', 'pie.cookies', 'seo.titulo_raiz', 'seo.descripcion_raiz', 'casos.estado_reto', 'casos.estado_jugado',
    'tarjeta.web', 'tarjeta.nota',
    // 15.9: símbolo con cifras (igual en los dos idiomas) y el modo Normal de la caja.
    'casos.estado_caja_abierta', 'casos.estado_caja_bloqueada', 'caja.modo_normal',
    // 18.8.1: Mensaje interceptado. Mismo símbolo, cifra o palabra en los dos idiomas.
    'mensaje.km', 'mensaje.zoom', 'mensaje.anuncio_zoom', 'casos.estado_mensaje_jugado',
    // 21.11.1: «Meh» es el mismo nivel en los dos idiomas; «{puntos} pts» es la misma abreviatura.
    'mensaje.nivel_2', 'mensaje.chip_puntos',
    // 20.11: marcadores iguales en los dos idiomas.
    'portada.resultado_caja_abierta', 'portada.resultado_mensaje']);
  for (const [ruta, valor] of cadenas(TEXTOS.en)) {
    const otra = cadenas(TEXTOS.es).find(([r]) => r === ruta)[1];
    if (valor === otra) assert.ok(iguales.has(ruta) || /^[^a-z]*$/.test(valor), `${ruta} idéntica en en y es: ${valor}`);
  }
});

test('39. límites de longitud de 3.1, medidos con el texto rellenado, en cada idioma', () => {
  const max = {
    'portada.modo_investigador': 14, 'portada.modo_normal': 14, 'portada.modo_perro': 14,
    'portada.desc_investigador': 26, 'portada.desc_normal': 26, 'portada.desc_perro': 26,
    'partida.sobre_texto': 16, 'confesion.titulo': 30, 'confesion.leer_entera': 24, 'ficha.cerrar': 16,
    'prueba.opcion': 50,
    'portada.reto_imagenes': 14, 'portada.reto_afirmaciones': 14,
    'portada.idioma': 20,
    'portada.boton_imagenes': 28, 'portada.boton_afirmaciones': 28, 'portada.boton_caja': 28, 'portada.boton_mensaje': 28,
    'portada.boton_resultado': 32, 'portada.boton_continuar': 28, 'portada.boton_otra_pestana': 28, 'portada.nuevos_casos': 30, 'portada.nuevos_casos_sin_hora': 60,
    'portada.lema': 70, 'portada.estado_sin_caso': 18,
    'portada.tarjeta_caja_proxima': 24, 'portada.casos_tarjeta': 24, 'portada.casos_tarjeta_aria': 60,
    'instrucciones.volver': 24, 'instrucciones.membrete': 70, 'instrucciones.frase_imagenes': 70,
    'instrucciones.frase_afirmaciones': 70, 'instrucciones.firma': 40, 'instrucciones.metodo': 30,
    'instrucciones.reglas': 30, 'instrucciones.boton_empezar': 20, 'instrucciones.ejemplo': 80,
    'instrucciones.aviso_titulo': 30, 'instrucciones.ejemplo_etiqueta': 30,
    'instrucciones.pestana_imagenes': 30, 'instrucciones.pestana_afirmaciones': 30,
    'final.boton_volver': 16, 'afirmaciones.etiqueta_prueba': 16,
    'afirmaciones.boton_autentica': 12, 'afirmaciones.boton_generada': 12,
    'afirmaciones.sello_autentica': 12, 'afirmaciones.sello_generada': 12,
    'afirmaciones.marca': 40, 'avisos.prueba': 70, 'afirmaciones.aviso_oculta': 70
  };
  for (const idioma of IDIOMAS) {
    for (const [ruta, valor] of rellenadas(idioma)) {
      if (ruta.startsWith('fichas.') || esPlantillaCompartir(ruta)) continue;
      const largo = [...valor].length;
      if (ruta.startsWith('instrucciones.pasos_')) assert.ok(largo <= 80, `${idioma}.${ruta} mide ${largo}`);
      else if (ruta === 'creditos.afirmaciones_texto' || ruta === 'noscript.aviso') assert.ok(largo <= 120, `${idioma}.${ruta} mide ${largo}`);
      else if (/^archivo\.(intro_1|intro_2|destacado|intro_guias)$/.test(ruta)) assert.ok(largo <= 420, `${idioma}.${ruta} mide ${largo}`);
      else if (ruta === 'archivo.caja_intro') assert.ok(largo <= 400, `${idioma}.${ruta} mide ${largo}`);
      else if (/^seo\.titulo_/.test(ruta)) assert.ok(largo <= 60, `${idioma}.${ruta} mide ${largo}`);
      else if (/^seo\.descripcion_/.test(ruta)) assert.ok(largo >= 70 && largo <= 155, `${idioma}.${ruta} mide ${largo}`);
      else if (ruta === 'instrucciones.ejemplo') assert.ok(largo <= 80, `${idioma}.${ruta} mide ${largo}`);
      // 18.8.1 y D-376: mensaje.ayuda en es es el texto literal del encargo (exacto) y pasa de 90; excepción de longitud (≤ 120).
      else if (ruta === 'mensaje.ayuda' && idioma === 'es') assert.ok(largo <= 120, `${idioma}.${ruta} mide ${largo}`);
      // 18c.9 y 18d.5.3: la introducción de los créditos de Mensaje (solo con lanzamiento) lleva varias frases; excepción de longitud (≤ 600).
      else if (ruta === 'creditos.mensajes_intro') assert.ok(largo <= 600, `${idioma}.${ruta} mide ${largo}`);
      else assert.ok(largo <= 90, `${idioma}.${ruta} mide ${largo}`);
    }
    for (const [ruta, limite] of Object.entries(max)) {
      assert.ok(medida(idioma, ruta) <= limite, `${idioma}.${ruta} mide ${medida(idioma, ruta)} (máx. ${limite})`);
    }
    TEXTOS[idioma].afirmaciones.oculta.forEach((t, i) => assert.ok([...t].length <= 90, `${idioma}.oculta[${i}]`));
    // Las fichas fijas caben en un bloque de ficha (510 bytes) y no tienen espacios sobrantes.
    const autentica = TEXTOS[idioma].fichas.autentica;
    assert.ok(autentica.length > 0);
    assert.equal(autentica, autentica.trim());
    assert.ok(new TextEncoder().encode(autentica).length <= 510);
  }
  assert.equal(medida('en', 'portada.boton_resultado'), [...'See result · 4.350 pts'].length);
  assert.equal(medida('es', 'portada.boton_resultado'), [...'Ver resultado · 4.350 pts'].length);
  assert.notEqual(TEXTOS.en.fichas.autentica, TEXTOS.es.fichas.autentica);
});

test('39. un marcador sin valor de relleno hace fallar el test, y el relleno no deja marcadores', () => {
  assert.throws(() => rellena('en', 'x.y', 'hola {desconocido}'), /en\.x\.y: marcador \{desconocido\} sin valor/);
  for (const idioma of IDIOMAS) {
    for (const [ruta, valor] of rellenadas(idioma)) {
      if (!esPlantillaCompartir(ruta)) assert.equal(/\{\w+\}/.test(valor), false, `${idioma}.${ruta}`);
    }
  }
  assert.equal(rellena('en', 'x', TEXTOS.en.avisos.prueba), 'Test mode · Day 999: nothing gets saved.');
  assert.equal(rellena('es', 'x', TEXTOS.es.avisos.previsualizacion).includes('30 nov 2026'), true);
});

test('39. ningún texto inglés menciona los modos antiguos ni los de otro tiempo', () => {
  // Easy es un modo de La caja fuerte (15.9): solo se permite en sus claves, nunca en Images.
  // 16.8: la página y el índice de la caja también nombran Easy (y Normal) en sus textos.
  const modosCaja = /^(caja\.|archivo\.caja_|archivo\.codigo_caja_4$|seo\.descripcion_archivo_caja$)/;
  for (const [ruta, valor] of cadenas(TEXTOS.en)) {
    if (modosCaja.test(ruta)) {
      assert.equal(/time.?s up|hidden tab|\bhard\b|\bmedium\b/i.test(valor), false, ruta);
      continue;
    }
    assert.equal(/time.?s up|hidden tab|\beasy\b|\bhard\b|\bmedium\b/i.test(valor.replace(TEXTOS.en.partida.sobre_anuncio, '')), false, ruta);
  }
});

test('40. las plantillas de compartir son exactamente las de la sección 7, por idioma', () => {
  assert.equal(
    TEXTOS.en.compartir.plantilla,
    'identifAI-it Images #{caso}\nMode: {modo}\n{aciertos}/5 {cuadros}\nStreak: {racha}\n{url}'
  );
  assert.equal(
    TEXTOS.en.compartir.plantilla_afirmaciones,
    'identifAI-it Fact or Fake #{caso}\n{aciertos}/5 {cuadros}\nStreak: {racha}\n{url}'
  );
  assert.equal(
    TEXTOS.es.compartir.plantilla,
    'identifAI-it Imágenes #{caso}\nModo: {modo}\n{aciertos}/5 {cuadros}\nRacha: {racha}\n{url}'
  );
  assert.equal(
    TEXTOS.es.compartir.plantilla_afirmaciones,
    'identifAI-it ¿Dato o Bulo? #{caso}\n{aciertos}/5 {cuadros}\nRacha: {racha}\n{url}'
  );
});

test('180. el aviso de salir de Fact or Fake va en aviso_oculta (no en los pasos); Images no habla de salir de la página', () => {
  const frases = { en: /more than a few seconds/i, es: /más de unos segundos/i };
  const salir = { en: /\b(leave|leaving|away|tab|page)\b/i, es: /\b(salir|saliste|fuera|pestaña|página)\b/i };
  for (const idioma of IDIOMAS) {
    const T = TEXTOS[idioma];
    // El aviso se muestra en la página derecha (aviso_oculta); los pasos no lo repiten.
    assert.equal(T.instrucciones.pasos_afirmaciones.some((t) => frases[idioma].test(t)), false, `${idioma} pasos repite el aviso`);
    for (const t of T.afirmaciones.oculta) assert.ok(frases[idioma].test(t), t);
    assert.ok(frases[idioma].test(T.afirmaciones.aviso_oculta), `${idioma} aviso`);
    const images = [
      T.instrucciones.frase_imagenes, T.portada.desc_investigador, T.portada.desc_normal,
      T.portada.desc_perro, T.partida.sobre_anuncio
    ];
    for (const t of images) assert.equal(salir[idioma].test(t), false, t);
  }
});

test('180. los pasos no repiten lo de la firma ni los modos (van a la página derecha)', () => {
  const repite = { en: /\b(a day|one try|attempt|investigator|normal|extreme|modes?)\b/i, es: /\b(al día|intento|investigador|extremo|normal|modos?)\b/i };
  for (const idioma of IDIOMAS) {
    for (const k of ['pasos_afirmaciones']) {
      TEXTOS[idioma].instrucciones[k].forEach((t) => assert.equal(repite[idioma].test(t), false, `${idioma}.${k}: ${t}`));
    }
  }
});

test('180. instrucciones: valores exactos (en y es) y teclas de cada idioma en los pasos', () => {
  const en = TEXTOS.en.instrucciones;
  const es = TEXTOS.es.instrucciones;
  assert.equal(en.frase_afirmaciones, 'A true fact or a clever lie?');
  assert.equal(es.frase_afirmaciones, '¿Una verdad o una mentira ingeniosa?');
  assert.deepEqual(en.pasos_afirmaciones, [
    'Five claims about the day\'s theme, one at a time.',
    'Make your call on each: FACT or FAKE (keys F and K).',
    'No timer: take your time.',
    'Once you answer, you uncover the truth.'
  ]);
  assert.deepEqual(es.pasos_afirmaciones, [
    'Cinco afirmaciones sobre el tema del día, una a una.',
    'Decide en cada una: DATO o BULO (teclas D y B).',
    'Sin cronómetro: tómate tu tiempo.',
    'Al responder, descubres la verdad.'
  ]);
  assert.equal(en.frase_imagenes, 'Real or AI? Study each photo and give your verdict.');
  assert.equal(es.frase_imagenes, '¿Real o IA? Mira cada foto y da tu veredicto.');
  assert.equal(en.aviso_titulo, 'Stay on the case');
  assert.equal(es.aviso_titulo, 'No te muevas del caso');
  assert.equal(en.ejemplo_etiqueta, 'EXHIBIT FOR TRAINING PURPOSES');
  assert.equal(es.ejemplo_etiqueta, 'PRUEBA DE ENTRENAMIENTO');
  assert.equal(en.pestana_imagenes, 'Images');
  assert.equal(es.pestana_imagenes, 'Imágenes');
  assert.equal(en.pestana_afirmaciones, 'Fact or Fake');
  assert.equal(es.pestana_afirmaciones, '¿Dato o Bulo?');
});

test('final.mensajes_afirmaciones no habla de IA, imágenes ni fotos, y difiere de los de Images (los dos idiomas)', () => {
  const prohibido = { en: /\b(AI|images?|photos?|pictures?)\b/i, es: /\b(IA|im[aá]genes?|fotos?|fotograf[ií]as?)\b/i };
  for (const idioma of IDIOMAS) {
    TEXTOS[idioma].final.mensajes_afirmaciones.forEach((m, i) => {
      assert.notEqual(m, TEXTOS[idioma].final.mensajes[i]);
      assert.equal(prohibido[idioma].test(m), false, `${idioma}[${i}]: ${m}`);
    });
  }
});

test('"IA" solo aparece como palabra suelta en los sitios permitidos del español', () => {
  const permitidas = [
    /^partida\./, /^juego\.pregunta_imagenes$/, /^portada\.sello_ilustracion$/, /^revelacion\.resumen_generada$/, /^confesion\./, /^tarjeta\.frases_imagenes\[0\]$/,
    /^final\.mensajes\[/, /^portada\.desc_(reto|corta)_imagenes$/, /^instrucciones\.(frase|pasos)_imagenes/, /^pie\.(guia|corto_guia)_imagenes$/, /^portada\.lema$/, /^raiz\.lema(_mensaje)?$/, /^seo\./, /^archivo\./
  ];
  for (const [ruta, valor] of cadenas(TEXTOS.es)) {
    if (/\bIA\b/.test(valor)) assert.ok(permitidas.some((re) => re.test(ruta)), `${ruta}: ${valor}`);
  }
});

test('palabras prohibidas: las claves de texto no son rutas ni ids, pero los textos de portada no llevan la respuesta', () => {
  // El tema de ejemplo de las instrucciones no es ninguna afirmación del juego: es una frase de muestra fija.
  for (const idioma of IDIOMAS) {
    const ejemplo = TEXTOS[idioma].instrucciones.ejemplo;
    assert.ok(ejemplo.endsWith('.'), `${idioma}: el ejemplo es una frase`);
    assert.equal(ejemplo.includes('\n'), false);
  }
});

test('avisos.previsualizacion: un marcador y longitud en los dos idiomas', () => {
  for (const idioma of IDIOMAS) {
    const t = TEXTOS[idioma].avisos.previsualizacion;
    assert.deepEqual(t.match(/\{[^}]+\}/g), ['{fecha}']);
    assert.ok(rellena(idioma, 'avisos.previsualizacion', t).length <= 90);
  }
});

test('prueba.*: marcadores, longitud y palabras prohibidas (los dos idiomas)', async () => {
  const { contienePalabraProhibida } = await import('../herramientas/temas.mjs');
  for (const idioma of IDIOMAS) {
    const t = TEXTOS[idioma].prueba;
    assert.deepEqual(t.opcion.match(/\{[^}]+\}/g), ['{n}', '{tema}']);
    assert.ok(t.opcion.replace('{n}', '99').replace('{tema}', 'x'.repeat(30)).length <= 50);
    for (const k of ['etiqueta', 'opcion']) {
      assert.ok(t[k].length <= 90);
      assert.equal(contienePalabraProhibida(t[k]), null, `${idioma}.${k}`);
    }
  }
});

test('366. casos anteriores: plantillas exactas y estado_jugado exacto', () => {
  assert.equal(TEXTOS.en.casos.estado_jugado, '✓ {aciertos}/5');
  assert.equal(TEXTOS.es.casos.estado_jugado, '✓ {aciertos}/5');
  assert.equal(TEXTOS.en.compartir.plantilla_archivo, 'identifAI-it Images #{caso} (archive)\nMode: {modo}\n{aciertos}/5 {cuadros}\n{url}');
  assert.equal(TEXTOS.en.compartir.plantilla_afirmaciones_archivo, 'identifAI-it Fact or Fake #{caso} (archive)\n{aciertos}/5 {cuadros}\n{url}');
  assert.equal(TEXTOS.es.compartir.plantilla_archivo, 'identifAI-it Imágenes #{caso} (archivo)\nModo: {modo}\n{aciertos}/5 {cuadros}\n{url}');
  assert.equal(TEXTOS.es.compartir.plantilla_afirmaciones_archivo, 'identifAI-it ¿Dato o Bulo? #{caso} (archivo)\n{aciertos}/5 {cuadros}\n{url}');
});

test('401 pie.aviso_legal y pie.consentimiento: textos de 13.11, hasta 40 caracteres, en los dos idiomas', () => {
  assert.equal(TEXTOS.en.pie.aviso_legal, 'Legal notice');
  assert.equal(TEXTOS.es.pie.aviso_legal, 'Aviso legal');
  assert.equal(TEXTOS.en.pie.consentimiento, 'Manage consent');
  assert.equal(TEXTOS.es.pie.consentimiento, 'Gestionar consentimiento');
  for (const idioma of ['en', 'es']) {
    for (const k of ['aviso_legal', 'consentimiento']) assert.ok(TEXTOS[idioma].pie[k].length <= 40, `${idioma}.pie.${k}`);
  }
});

test('417. grupo tarjeta (14.3.5): frases exactas, 6 por reto, límites de 40 (frases 50) y sin modos antiguos', () => {
  assert.deepEqual(TEXTOS.en.tarjeta.frases_imagenes, [
    "You don't even know what AI stands for", 'Time to get those glasses checked', "You've got a lot to work on",
    'Not bad, but not good enough', "You're close to unbeatable", 'Nothing gets past you'
  ]);
  assert.deepEqual(TEXTOS.en.tarjeta.frases_afirmaciones, [
    'Looks like you did that on purpose', "You're in real trouble", "You've got a lot to work on",
    'Not bad, but not good enough', "You're close to unbeatable", 'Nothing gets past you'
  ]);
  assert.deepEqual(TEXTOS.es.tarjeta.frases_imagenes, [
    'No sabes ni qué significa IA', 'Hay que graduar esas gafas', 'Tienes que mejorar mucho',
    'No está mal, pero no es suficiente', 'Estás cerca de ser imbatible', 'Nada se te resiste'
  ]);
  assert.deepEqual(TEXTOS.es.tarjeta.frases_afirmaciones, [
    'Parece que lo has hecho queriendo', 'Estás realmente mal', 'Tienes que mejorar mucho',
    'No está mal, pero no es suficiente', 'Estás cerca de ser imbatible', 'Nada se te resiste'
  ]);
  assert.equal(TEXTOS.en.compartir.texto_png, 'Can you beat it? {url}');
  assert.equal(TEXTOS.es.compartir.texto_png, '¿Puedes superarlo? {url}');
  for (const idioma of IDIOMAS) {
    for (const [ruta, valor] of rellenadas(idioma)) {
      if (!ruta.startsWith('tarjeta.')) continue;
      const limite = ruta.startsWith('tarjeta.frases_') ? 50 : 40;
      assert.ok([...valor].length <= limite, `${idioma}.${ruta} mide ${[...valor].length}`);
    }
  }
  for (const [ruta, valor] of cadenas(TEXTOS)) {
    assert.equal(/bloodhound|sabueso/i.test(valor), false, ruta);
  }
});

test('450 [3.4b]. La caja fuerte: valores exactos, 7 frases y claves retiradas', () => {
  const en = TEXTOS.en;
  const es = TEXTOS.es;
  assert.equal(es.instrucciones.cifras_caja, 'Todas las cifras del código son distintas.');
  assert.equal(en.instrucciones.cifras_caja, 'All the digits in the code are different.');
  assert.equal(es.instrucciones.ejemplo_caja, 'Código 1234, intento 1352 → ●1 ◐2 ○1');
  assert.equal(en.instrucciones.ejemplo_caja, 'Code 1234, guess 1352 → ●1 ◐2 ○1');
  assert.equal(es.caja.desc_facil, '4 cifras · 12 intentos');
  assert.equal(en.caja.desc_facil, '4 digits · 12 attempts');
  assert.equal(es.caja.registro, 'REGISTRO DE INTENTOS');
  assert.equal(en.caja.registro, 'ATTEMPT LOG');
  assert.equal(es.caja.repetido, 'Ya has probado este código');
  assert.equal(en.caja.repetido, "You've already tried this code");
  assert.equal(en.caja.anim_abierta, 'Safe cracked');
  assert.equal(en.caja.sello_abierta, 'SAFE CRACKED');
  assert.equal(en.tarjeta.sello_caja_abierta, 'SAFE CRACKED');
  assert.equal(es.tarjeta.sello_caja_abierta, 'CAJA ABIERTA');
  for (const idioma of IDIOMAS) {
    const T = TEXTOS[idioma];
    assert.equal(T.caja.frases.length, 7, idioma);
    T.caja.frases.forEach((f) => assert.ok([...f].length <= 50, `${idioma}: ${f}`));
    assert.equal('codigo_caja' in T.archivo, false);
    assert.equal('codigo_modos' in T.archivo, false);
    assert.deepEqual(T.archivo.resumen_caja.match(/\{\w+\}/g), ['{codigo4}', '{codigo5}']);
    }
  assert.equal(en.caja.frases[6], "Shift's over");
  assert.equal(es.caja.frases[6], 'Se acabó el turno');
  assert.equal(en.caja.frases[5], 'The alarm went off');
  assert.equal(es.caja.frases[5], 'Ha saltado la alarma');
});

test('487 [3.5]. numeración por juego: valores exactos de 16.8, pestañas sin expediente y rutas del archivo de la caja', () => {
  const en = TEXTOS.en;
  const es = TEXTOS.es;
  assert.equal(en.portada.tarjeta_caso, 'Case No. {n} · {tema}');
  assert.equal(es.portada.tarjeta_caso, 'Caso n.º {n} · {tema}');
  assert.equal(en.portada.tarjeta_caja, 'Safe No. {n}');
  assert.equal(es.portada.tarjeta_caja, 'Caja n.º {n}');
  assert.equal(en.portada.tarjeta_caja_proxima, 'Safe No. 1 · {fecha}');
  assert.equal(es.portada.tarjeta_caja_proxima, 'Caja n.º 1 · {fecha}');
  assert.equal(en.portada.caja_proxima_aria, 'Opens at midnight, Spanish time.');
  assert.equal(es.portada.caja_proxima_aria, 'Se activa a medianoche, hora de España.');
  assert.equal(en.casos.boton_caso, 'Case No. {n}');
  assert.equal(es.casos.boton_caso, 'Caso n.º {n}');
  assert.equal(en.casos.jugar_anterior, 'Play a past case');
  assert.equal(es.casos.jugar_anterior, 'Jugar un caso anterior');
  assert.equal(en.caja.caso, 'Safe No. {n}');
  assert.equal(es.caja.caso, 'Caja n.º {n}');
  assert.equal(en.tarjeta.caja, 'SAFE No. {n} · {fecha}');
  assert.equal(es.tarjeta.caja, 'CAJA N.º {n} · {fecha}');
  assert.equal(en.tarjeta.pestana_imagenes, 'IMAGES · {modo} MODE');
  assert.equal(es.tarjeta.pestana_imagenes, 'IMÁGENES · MODO {modo}');
  assert.equal(en.tarjeta.pestana_afirmaciones, 'FACT OR FAKE');
  assert.equal(es.tarjeta.pestana_afirmaciones, '¿DATO O BULO?');
  assert.equal(en.tarjeta.pestana_caja, 'THE SAFE · {modo} MODE');
  assert.equal(es.tarjeta.pestana_caja, 'LA CAJA FUERTE · MODO {modo}');
  assert.equal(en.compartir.plantilla_caja, 'identifAI-it Safe No. {caso}\nMode: {modo}\n{estado} {usados}/{max}\n{filas}\nStreak: {racha}\n{url}');
  assert.equal(es.compartir.plantilla_caja, 'identifAI-it Caja n.º {caso}\nModo: {modo}\n{estado} {usados}/{max}\n{filas}\nRacha: {racha}\n{url}');
  assert.equal(en.compartir.plantilla_caja_archivo.startsWith('identifAI-it Safe No. {caso} (archive)\n'), true);
  assert.equal(es.compartir.plantilla_caja_archivo.startsWith('identifAI-it Caja n.º {caso} (archivo)\n'), true);
  assert.equal(es.archivo.intro_1.includes('dos retos'), true);
  assert.equal(/caja/i.test(es.archivo.intro_1), false);
  assert.equal(/safe/i.test(en.archivo.intro_1), false);
  for (const idioma of IDIOMAS) {
    const T = TEXTOS[idioma];
    for (const k of ['pestana_imagenes', 'pestana_afirmaciones', 'pestana_caja']) {
      assert.equal(/\bEXP\b|FILE|Expediente|Case file/.test(T.tarjeta[k]), false, `${idioma}.tarjeta.${k}`);
      assert.equal(/\bEXP\b|FILE|Expediente|Case file/.test(T.instrucciones[k]), false, `${idioma}.instrucciones.${k}`);
    }
    assert.ok([...T.seo.titulo_archivo_caja].length <= 60, `${idioma}.seo.titulo_archivo_caja`);
    assert.ok(T.archivo.caja_intro.length > 0 && [...T.archivo.caja_intro].length <= 400, `${idioma}.archivo.caja_intro`);
    assert.ok([...T.archivo.caja_vacia].length <= 90, `${idioma}.archivo.caja_vacia`);
  }
  assert.equal(RUTAS.en.archivo_caja, 'archive/safe/');
  assert.equal(RUTAS.es.archivo_caja, 'archivo/caja/');
  // 16.8 (tarea 198): las claves retiradas ya no existen en ningún idioma (archivo.resumen_caja sigue en uso).
  const retiradas = [
    'portada.expediente_imagenes', 'portada.expediente_afirmaciones', 'portada.expediente_caja', 'portada.expediente_mensaje',
    'portada.expediente_corto_imagenes', 'portada.expediente_corto_afirmaciones', 'portada.expediente_corto_caja',
    'portada.expediente_corto_mensaje', 'portada.caso_hoy', 'portada.caso_archivo', 'portada.numero_caso',
    'casos.elegir', 'casos.elegir_corto', 'casos.volver_hoy', 'casos.aviso', 'archivo.codigo_caja_4', 'archivo.codigo_caja_5'
  ];
  for (const idioma of IDIOMAS) {
    for (const ruta of retiradas) {
      const [grupo, clave] = ruta.split('.');
      assert.equal(Object.hasOwn(TEXTOS[idioma][grupo], clave), false, `${idioma}.${ruta}`);
    }
  }
});

test('3.5b. tarjetas: botón "Casos anteriores" (valores exactos, sin flecha en el texto, marcador {reto}) y fecha corta de la caja sin año', () => {
  assert.equal(TEXTOS.en.portada.casos_tarjeta, 'Archive');
  assert.equal(TEXTOS.es.portada.casos_tarjeta, 'Archivo');
  assert.equal(TEXTOS.en.portada.casos_tarjeta_aria, 'Past cases: {reto}');
  assert.equal(TEXTOS.es.portada.casos_tarjeta_aria, 'Casos anteriores de {reto}');
  for (const idioma of IDIOMAS) {
    const T = TEXTOS[idioma].portada;
    // La flecha ▾ la pone el CSS (.boton-casos-flecha), como en el botón de las instrucciones.
    assert.equal(T.casos_tarjeta.includes('▾'), false, `${idioma}.casos_tarjeta`);
    assert.deepEqual(T.casos_tarjeta_aria.match(/\{\w+\}/g), ['{reto}'], `${idioma}.casos_tarjeta_aria`);
    assert.deepEqual(T.tarjeta_caja_proxima.match(/\{\w+\}/g), ['{fecha}'], `${idioma}.tarjeta_caja_proxima`);
    // La fecha de la tarjeta de la caja va sin año: se rellena con la forma corta y no queda ningún año de cuatro cifras.
    const proxima = rellena(idioma, 'portada.tarjeta_caja_proxima', T.tarjeta_caja_proxima);
    assert.equal(/\d{4}/.test(proxima), false, `${idioma}: ${proxima}`);
    assert.ok([...proxima].length <= 24, `${idioma}: ${proxima}`);
    assert.ok([...rellena(idioma, 'portada.casos_tarjeta_aria', T.casos_tarjeta_aria)].length <= 60, `${idioma}.casos_tarjeta_aria`);
    for (const reto of ['The Safe', 'Images', 'Fact or Fake', 'La caja fuerte', 'Imágenes', '¿Dato o Bulo?']) {
      assert.ok(rellena(idioma, 'portada.casos_tarjeta_aria', T.casos_tarjeta_aria.replace('{reto}', reto)).length <= 90);
    }
  }
  assert.equal(TEXTOS.en.portada.tarjeta_caja_proxima, 'Safe No. 1 · {fecha}');
  assert.equal(TEXTOS.es.portada.tarjeta_caja_proxima, 'Caja n.º 1 · {fecha}');
  assert.equal(rellena('en', 'portada.tarjeta_caja_proxima', TEXTOS.en.portada.tarjeta_caja_proxima), 'Safe No. 1 · Dec 12');
  assert.equal(rellena('es', 'portada.tarjeta_caja_proxima', TEXTOS.es.portada.tarjeta_caja_proxima), 'Caja n.º 1 · 12 dic');
});

// Claves de Mensaje interceptado (18.8.1) que llevan cifras: las que van a mostrarse con números.
const RUTA_MENSAJE = /^(mensaje\.|portada\.(tarjeta_mensaje)|casos\.(titulo_mensaje|vacia_mensaje|estado_mensaje)|instrucciones\.(\w*mensaje)|tarjeta\.(mensaje|total_sobre|frases_mensaje|pestana_mensaje)|compartir\.(texto_png_mensaje|plantilla_mensaje)|creditos\.mensajes|avisos\.prueba_mensaje|errores\.mapa|resultado\.nota_mensaje)/;

test('536. Mensaje interceptado (18.8.1): valores exactos, conteos, límites y formato de miles (1.000 en es, 1,000 en en)', () => {
  // Literales del encargo (frases por total, texto compartido y chip).
  assert.deepEqual(TEXTOS.en.tarjeta.frases_mensaje, [
    'Better stick to a translator', 'Lost among languages', 'Meh, nothing special',
    'Not bad at all', 'Language expert', 'You should work as a translator'
  ]);
  assert.deepEqual(TEXTOS.es.tarjeta.frases_mensaje, [
    'Mejor usa el traductor', 'Perdido en los idiomas', 'Meh, sin más',
    'No se te da mal', 'Experto en idiomas', 'Deberías trabajar como traductor'
  ]);
  assert.equal(TEXTOS.en.compartir.texto_png_mensaje, 'Where is it from? {url}');
  assert.equal(TEXTOS.es.compartir.texto_png_mensaje, '¿De dónde viene? {url}');
  assert.equal(TEXTOS.en.tarjeta.pestana_mensaje, 'INTERCEPTED MESSAGE');
  assert.equal(TEXTOS.es.tarjeta.pestana_mensaje, 'MENSAJE INTERCEPTADO');
  assert.equal(TEXTOS.en.mensaje.chip_mensaje, 'Message {i}/5');
  assert.equal(TEXTOS.es.mensaje.chip_mensaje, 'Mensaje {i}/5');
  assert.equal(TEXTOS.en.mensaje.chip_puntos, '{puntos} pts');
  assert.equal(TEXTOS.es.mensaje.chip_puntos, '{puntos} pts');
  // Valores exactos de 18.8.1 (es y en) que no cambian.
  assert.equal(TEXTOS.es.mensaje.consigna, '¿DE DÓNDE VIENE ESTE MENSAJE? SEÑÁLALO EN EL MAPA.');
  assert.equal(TEXTOS.en.mensaje.consigna, 'WHERE DOES THIS MESSAGE COME FROM? POINT TO IT ON THE MAP.');
  assert.equal(TEXTOS.es.mensaje.consigna_heredada, '¿IDIOMA REAL? SEÑALA EN EL MAPA DE DÓNDE VIENE. ¿INVENTADO? MARCA EL SELLO.');
  assert.equal(TEXTOS.en.mensaje.consigna_heredada, 'REAL LANGUAGE? POINT TO WHERE IT COMES FROM ON THE MAP. MADE UP? MARK THE STAMP.');
  assert.equal(TEXTOS.es.mensaje.sello_titulo, 'FALSIFICACIÓN');
  assert.equal(TEXTOS.en.mensaje.sello_titulo, 'FORGERY');
  assert.equal(TEXTOS.es.mensaje.sello_real, 'IDIOMA REAL');
  assert.equal(TEXTOS.es.mensaje.bien_visto, '¡Bien visto! Era inventado');
  assert.equal(TEXTOS.es.mensaje.colado, 'Te la han colado: era inventado');
  assert.equal(TEXTOS.es.mensaje.confirmar, 'Confirmar origen');
  assert.equal(TEXTOS.es.mensaje.siguiente, 'Siguiente mensaje →');
  assert.equal(TEXTOS.es.mensaje.era_real, 'Era real: {idioma}');
  assert.equal(TEXTOS.es.mensaje.se_habla, 'Se habla en: {paises}');
  assert.equal(TEXTOS.es.mensaje.credito_una, 'Frase de Tatoeba');
  assert.equal(TEXTOS.es.mensaje.cuenta, '1.000 × (1 − {km} / 4.000)');
  assert.equal(TEXTOS.en.mensaje.cuenta, '1,000 × (1 − {km} / 4,000)');
  assert.equal(TEXTOS.es.mensaje.total, '{total} / 5.000');
  assert.equal(TEXTOS.en.mensaje.total, '{total} / 5,000');
  assert.equal(TEXTOS.en.mensaje.km, '{km} km');
  assert.equal(TEXTOS.es.mensaje.km, '{km} km');
  assert.equal(TEXTOS.es.creditos.mensajes, 'Mensaje interceptado');
  assert.equal(TEXTOS.en.creditos.mensajes, 'Intercepted message');

  for (const idioma of IDIOMAS) {
    const T = TEXTOS[idioma];
    // Conteos de 18.8.1.
    assert.equal(T.tarjeta.frases_mensaje.length, 6, idioma);
    assert.equal(T.instrucciones.pasos_mensaje.length, 4, idioma);
    assert.equal(T.instrucciones.puntos_mensaje.length, 3, idioma);
    // Límites de 18.8.1, medidos con el texto rellenado.
    assert.ok(medida(idioma, 'mensaje.consigna') <= 90, `${idioma} consigna`);
    assert.ok(medida(idioma, 'mensaje.ayuda_corta') <= 45, `${idioma} ayuda_corta`);
    assert.ok(medida(idioma, 'mensaje.chip_mensaje') <= 30, `${idioma} chip_mensaje`);
    assert.ok(medida(idioma, 'mensaje.chip_puntos') <= 30, `${idioma} chip_puntos`);
    assert.ok(medida(idioma, 'mensaje.sello_desc') <= 20, `${idioma} sello_desc`);
    for (const k of ['mensaje.bien_visto', 'mensaje.colado', 'mensaje.era_real', 'mensaje.sello_titulo', 'mensaje.era_inventado']) {
      assert.ok(medida(idioma, k) <= 40, `${idioma}.${k}`);
    }
    for (const f of T.tarjeta.frases_mensaje) assert.ok([...f].length <= 40, `${idioma}: ${f}`);
    // Ninguna cifra de cuatro dígitos sin separador, y el separador de cada idioma.
    for (const [ruta, valor] of cadenas(T)) {
      if (!RUTA_MENSAJE.test(ruta)) continue;
      assert.equal(/\d{4}/.test(valor), false, `${idioma}.${ruta}: ${valor}`);
      if (idioma === 'es') assert.equal(/\d,\d{3}\b/.test(valor), false, `${idioma}.${ruta}: ${valor}`);
      else assert.equal(/\d\.\d{3}\b/.test(valor), false, `${idioma}.${ruta}: ${valor}`);
    }
  }
});

// ---------- Traducción de Tatoeba y contenido (spec 18c y 18d) ----------

const LEER = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8');
const valorDe = (T, ruta) => ruta.split('.').reduce((v, k) => v?.[k], T);

// Claves que main.js pinta en la revelación y en la ficha del resultado (18c.5.3, 18d.5.2).
const CLAVES_TRADUCCION = [
  'ver_traduccion', 'ocultar_traduccion', 'ver_original', 'traduccion_etiqueta', 'traduccion_credito', 'traduccion_credito_aria',
  'traduccion_indirecta', 'traduccion_inventado', 'anuncio_traduccion', 'anuncio_original', 'sin_traduccion'
];

test('584. claves de traducción (18c.5.6 y 18d.5.3): existen en en y es, valores exactos, marcadores y límites', () => {
  const exactos = {
    en: { ver_traduccion: 'Show translation', traduccion_inventado: "This text means nothing: it's a forgery.", sin_traduccion: 'No translation available' },
    es: {
      ver_traduccion: 'Ver traducción',
      traduccion_credito: 'Traducción de Tatoeba',
      traduccion_inventado: 'Este texto no significa nada: es una falsificación.',
      sin_traduccion: 'Sin traducción disponible'
    }
  };
  for (const idioma of IDIOMAS) {
    const M = TEXTOS[idioma].mensaje;
    for (const k of CLAVES_TRADUCCION) assert.equal(typeof M[k], 'string', `${idioma}.mensaje.${k}`);
    for (const [k, v] of Object.entries(exactos[idioma])) assert.equal(M[k], v, `${idioma}.mensaje.${k}`);
    for (const k of ['ver_traduccion', 'ocultar_traduccion', 'ver_original']) {
      assert.ok([...M[k]].length <= 22, `${idioma}.mensaje.${k} mide ${[...M[k]].length} (máx. 22)`);
    }
    assert.ok([...M.traduccion_indirecta].length <= 50, `${idioma}.mensaje.traduccion_indirecta`);
    assert.ok([...M.sin_traduccion].length <= 30, `${idioma}.mensaje.sin_traduccion`);
    assert.deepEqual(M.traduccion_credito_aria.match(/\{\w+\}/g), ['{id}', '{autor}'], `${idioma}.mensaje.traduccion_credito_aria`);
    assert.deepEqual(M.traduccion_etiqueta.match(/\{\w+\}/g), null, `${idioma}.mensaje.traduccion_etiqueta`);
  }
  assert.equal(TEXTOS.en.mensaje.traduccion_credito_aria, 'Translation {id} by {autor} on Tatoeba (opens in a new tab)');
  assert.equal(TEXTOS.es.mensaje.traduccion_credito_aria, 'Traducción {id} de {autor} en Tatoeba (se abre en otra pestaña)');
});

test('584. las claves que usa la plantilla y las que pinta main.js existen en los dos idiomas', () => {
  const plantilla = LEER('../herramientas/plantillas/juego.html');
  const rutas = new Set([...plantilla.matchAll(/data-texto(?:-aria)?="([^"]+)"/g)].map((m) => m[1]));
  for (const m of plantilla.matchAll(/\[\[(?:en:|es:)?([^\]]+)\]\]/g)) rutas.add(m[1]);
  for (const k of CLAVES_TRADUCCION) rutas.add(`mensaje.${k}`);
  rutas.add('mensaje.descifrando');
  for (const idioma of IDIOMAS) {
    for (const r of rutas) assert.notEqual(valorDe(TEXTOS[idioma], r), undefined, `${idioma}.${r} no existe (plantilla o main.js)`);
  }
});

test('585. «Cómo jugar» (en y es): lo nuevo de Mensaje va en solo-mensaje y el aviso de próximamente en sin-mensaje', () => {
  for (const idioma of IDIOMAS) {
    const texto = LEER(`../herramientas/contenido/${idioma}/como_jugar.html`);
    const cuerpo = texto.slice(texto.indexOf('\n-->') + 4);
    let dentro = null;
    let abiertas = 0;
    const lineas = [];
    for (const linea of cuerpo.split('\n')) {
      const t = linea.trim();
      if (t === '<!-- solo-mensaje -->' || t === '<!-- sin-mensaje -->') {
        assert.equal(dentro, null, `${idioma}: marca anidada`);
        dentro = t.includes('solo') ? 'solo-mensaje' : 'sin-mensaje';
        abiertas++;
      } else if (t === '<!-- /solo-mensaje -->' || t === '<!-- /sin-mensaje -->') {
        assert.equal(dentro, t.includes('/solo') ? 'solo-mensaje' : 'sin-mensaje', `${idioma}: cierre sin apertura`);
        dentro = null;
      } else lineas.push([linea, dentro]);
    }
    assert.equal(dentro, null, `${idioma}: marca sin cerrar`);
    assert.ok(abiertas > 0, `${idioma}: sin marcas`);
    for (const [linea, tipo] of lineas) {
      if (/Intercepted message|Mensaje interceptado/.test(linea)) assert.notEqual(tipo, null, `${idioma} fuera de marca: ${linea}`);
      if (/Show translation|Ver traducción/.test(linea)) assert.equal(tipo, 'solo-mensaje', `${idioma} traducción fuera de solo-mensaje: ${linea}`);
      if (/coming soon|llegará pronto/.test(linea)) assert.equal(tipo, 'sin-mensaje', `${idioma} próximamente fuera de sin-mensaje: ${linea}`);
    }
  }
});

test('608. sin_traduccion exacto y creditos.mensajes_intro: «de dos a cinco» / «two to five» y «cuando Tatoeba la tiene» / «when Tatoeba has one»', () => {
  assert.equal(TEXTOS.en.mensaje.sin_traduccion, 'No translation available');
  assert.equal(TEXTOS.es.mensaje.sin_traduccion, 'Sin traducción disponible');
  assert.ok(TEXTOS.en.creditos.mensajes_intro.includes('two to five'));
  assert.ok(TEXTOS.en.creditos.mensajes_intro.includes('when Tatoeba has one'));
  assert.ok(TEXTOS.es.creditos.mensajes_intro.includes('de dos a cinco'));
  assert.ok(TEXTOS.es.creditos.mensajes_intro.includes('cuando Tatoeba la tiene'));
});
