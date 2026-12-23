// Textos del juego, en dos idiomas con el mismo árbol de claves [D-155].
// en: inglés americano (en-US), voz de novela negra, tuteo (you).
// es: español de España, mismo tono, tuteo.
// Las claves con {x} son plantillas: las rellena el código que las usa.
// Los valores marcados como exactos en docs/especificacion/3-modulos.md no se cambian sin permiso.

export const TEXTOS = {
  en: {
    portada: {
      titulo: 'identifAI-it',
      lema: 'Daily games to spot AI images, fake news and more',
      idioma: 'Language',
      sello_ilustracion: 'AI?',
      etiqueta_caso: 'Case #{n}',
      reto_imagenes: 'Images',
      reto_afirmaciones: 'Fact or Fake',
      reto_caja: 'The Safe',
      reto_mensaje: 'Intercepted message',
      estado_sin_caso: 'No case today',
      estado_sin_caso_archivo: 'No case that day',
      estado_caja_abierta: 'Opened · {usados}/{max}',
      estado_caja_bloqueada: 'Locked · {usados}/{max}',
      modo_investigador: 'Investigator',
      modo_normal: 'Normal',
      modo_perro: 'Extreme',
      desc_investigador: 'No time limit',
      desc_normal: '3 seconds to examine',
      desc_perro: '1 second to examine',
      proximamente: 'COMING SOON',
      tarjeta_caso: 'Case No. {n} · {tema}',
      tarjeta_caja: 'Safe No. {n}',
      tarjeta_caja_proxima: 'Safe No. 1 · {fecha}',
      caja_proxima_aria: 'Opens at midnight, Spanish time.',
      casos_tarjeta: 'Archive',
      casos_tarjeta_aria: 'Past cases: {reto}',
      tarjeta_mensaje: 'Message No. {n}',
      tarjeta_mensaje_proxima: 'Message No. 1 · {fecha}',
      // Portada con scroll (20.11, D-408): botón principal, cuenta atrás y estados.
      boton_imagenes: 'Start analyzing',
      boton_afirmaciones: 'Start verifying',
      boton_caja: 'Start cracking',
      boton_mensaje: 'Start tracing',
      boton_resultado: 'See result · {resultado}',
      resultado_caja_abierta: '{usados}/{max}',
      resultado_caja_bloqueada: 'Locked',
      resultado_mensaje: '{total} pts',
      boton_continuar: 'Continue · {k}/{max}',
      boton_otra_pestana: 'In another tab',
      nuevos_casos: 'New cases in {tiempo}',
      nuevos_casos_sin_hora: 'New cases every day at midnight, Spanish time'
    },

    casos: {
      titulo: 'Case files',
      cerrar: 'Close',
      hoy: 'Today',
      estado_reto: '{reto}: {estado}',
      estado_jugado: '✓ {aciertos}/5',
      estado_sin_jugar: 'Not played',
      estado_en_curso: 'In progress',
      estado_sin_caso: 'No case',
      estado_caja_abierta: '✓ {usados}/{max}',
      estado_caja_bloqueada: '✗ {usados}/{max}',
      vacia: 'No earlier cases yet.',
      etiqueta_archivo: 'Case #{n} (archive)',
      boton_caso: 'Case No. {n}',
      boton_aria: '{numero}: choose another case',
      jugar_anterior: 'Play a past case',
      titulo_caja: 'Past safes',
      vacia_caja: 'No earlier safes yet.',
      titulo_mensaje: 'Past messages',
      vacia_mensaje: 'No earlier messages yet.',
      estado_mensaje_jugado: '✓ {total}'
    },

    instrucciones: {
      volver: 'All case files',
      membrete: 'Briefing · Case #{n} · {tema}',
      membrete_archivo: 'Archive · Case #{n} · {tema}',
      membrete_caja: 'Briefing · Safe No. {n}',
      membrete_archivo_caja: 'Archive · Safe No. {n}',
      frase_imagenes: 'Five photos. One call each: real or AI.',
      frase_afirmaciones: 'A true fact or a clever lie?',
      frase_caja: 'One code. Every attempt leaves a clue.',
      pasos_imagenes: [
        'Study them one at a time. Same evidence for everyone.',
        'Verdict on each: REAL (R) or AI (I).',
        'Time runs out? The photo gets sealed. Answer when you like.',
        'Once you answer, the file tells you what it really was.'
      ],
      pasos_afirmaciones: [
        'Five claims about the day\'s theme, one at a time.',
        'Make your call on each: FACT or FAKE (keys F and K).',
        'No timer: take your time.',
        'Once you answer, you uncover the truth.'
      ],
      pasos_caja: [
        'Choose your mode and open the case.',
        'Type a code and press Try code.',
        'Read the clues: ● in place, ◐ elsewhere, ○ not in the code.',
        'Open it before you run out of attempts. You can leave the tab.'
      ],
      firma: 'One try per day. — The Chief',
      metodo: 'METHOD OF INVESTIGATION',
      metodo_caja: 'METHOD OF ENTRY',
      reglas: 'HOUSE RULES',
      aviso_titulo: 'Stay on the case',
      ejemplo_etiqueta: 'EXHIBIT FOR TRAINING PURPOSES',
      ejemplo: 'Bronze is an alloy of copper and tin, used for tools long before iron.',
      cifras_caja: 'All the digits in the code are different.',
      ejemplo_caja: 'Code 1234, guess 1352 → ●1 ◐2 ○1',
      pestana_imagenes: 'Images',
      pestana_afirmaciones: 'Fact or Fake',
      pestana_caja: 'The Safe',
      boton_empezar: 'Open the case',
      pestana_mensaje: 'Intercepted message',
      frase_mensaje: 'Where does each message come from?',
      membrete_mensaje: 'Briefing · Message No. {n}',
      membrete_archivo_mensaje: 'Archive · Message No. {n}',
      pasos_mensaje: [
        'Five intercepted messages, one at a time.',
        'Drop the pin where you think the language is spoken.',
        'Stuck? One hint a day: a 2,000 km circle (that message scores half).',
        'Up to 1,000 points each: the closer, the more.'
      ],
      // Días heredados (Mensajes n.º 1 a 3, versión 2, 21.1.2): se conservan mientras se jueguen.
      pasos_mensaje_heredado: [
        'Five intercepted messages, one at a time.',
        'Real language? Drop the pin where it\'s spoken.',
        'Made up? Mark the FORGERY stamp (key F).',
        'Up to 1,000 points each: the closer, the more.'
      ],
      puntos_mensaje_titulo: 'SCORING',
      puntos_mensaje: [
        'Pin inside the language\'s area: 1,000 points.',
        'Outside: fewer points the farther away; 4,000 km or more scores 0.',
        'With the hint, that message scores half.'
      ],
      puntos_mensaje_heredado: [
        'Pin inside the language\'s area: 1,000 points.',
        'Outside: fewer points the farther away; 4,000 km or more scores 0.',
        'Stamp on a made-up language: 1,000; on a real one, 0.'
      ]
    },

    cargando: {
      texto: 'Preparing the case evidence...',
      texto_mensaje: 'Unfolding the map...'
    },

    cuenta_atras: {
      aviso: 'Steady your eyes. The first piece of evidence arrives in:'
    },

    partida: {
      caso_del_dia: 'Case of the day: {tema}',
      caso_archivo: 'Archive case: {tema}',
      marca: 'identifAI-it · Real or AI?',
      etiqueta_prueba: 'Evidence {i}/5',
      marcador: 'Correct: {aciertos}',
      alt_prueba: 'Evidence {i} of 5',
      boton_autentica: 'REAL',
      boton_generada: 'AI',
      sello_autentica: 'REAL',
      sello_generada: 'AI',
      quedan: '{s} s left',
      boton_siguiente: 'Next evidence',
      modo_etiqueta: '{modo} mode',
      voto_autentica: 'Real',
      voto_generada: 'AI',
      boton_ver_resultado: 'See result',
      sobre_texto: 'SEALED EVIDENCE',
      sobre_anuncio: 'Observation time is up. The evidence is sealed: answer whenever you like.'
    },

    afirmaciones: {
      etiqueta_prueba: 'Claim {i}/5',
      boton_autentica: 'FACT',
      boton_generada: 'FAKE',
      sello_autentica: 'FACT',
      sello_generada: 'FAKE',
      marca: 'identifAI-it · Fact or Fake?',
      oculta: [
        'You were away from the file for more than a few seconds. That\'s a miss.',
        'The suspect slipped out while you were gone. More than a few seconds: miss.',
        'Too long off the case. Gone more than a few seconds means a miss.'
      ],
      aviso_oculta: 'Leaving the page for more than a few seconds counts as a miss.',
      no_disponible: 'This file can\'t be read. Try reloading the page.',
      aclaracion_no_disponible: 'The record on this claim got lost in the paperwork.',
      estado_prueba: 'Claim {i}: {estado}',
      voto_autentica: 'Fact',
      voto_generada: 'Fake',
      boton_siguiente: 'Next claim'
    },

    caja: {
      volver: 'All case files',
      caso: 'Safe No. {n}',
      caso_archivo: 'Safe No. {n} (archive)',
      chip: '{modo} · attempt {k}/{max}',
      modo_facil: 'Easy',
      modo_normal: 'Normal',
      modo_extremo: 'Extreme',
      desc_facil: '4 digits · 12 attempts',
      desc_normal: '4 digits · 8 attempts',
      desc_extremo: '5 digits · 6 attempts',
      registro: 'ATTEMPT LOG',
      repetido: 'You\'ve already tried this code',
      leyenda_exacta: 'in place',
      leyenda_desplazada: 'elsewhere',
      leyenda_ausente: 'not in the code',
      teclado: 'Keypad',
      notas: 'Notes',
      borrar: 'Delete',
      probar: 'Try code',
      tecla_tachada: '{cifra}, crossed out',
      tecla_marcada: '{cifra}, marked',
      lcd_etiqueta: 'Code entered: {cifras}',
      fila_lector: 'Attempt {k}: {cifras}, {exactas} in place, {desplazadas} elsewhere, {ausentes} not in the code',
      anuncio_intento: 'Attempt {k}: {exactas} in place, {desplazadas} elsewhere, {ausentes} not in the code.',
      anim_fallo: 'Click · click · locked',
      anim_abierta: 'Safe cracked',
      anim_codigo: 'THE CODE WAS {codigo}',
      sello_abierta: 'SAFE CRACKED',
      sello_bloqueada: 'SAFE LOCKED',
      codigo_revelado: 'Code: {codigo}',
      estado_abierta_texto: 'Opened',
      estado_bloqueada_texto: 'Locked',
      cuadros_etiqueta: 'Opened in {usados} of {max} attempts',
      cuadros_etiqueta_bloqueada: 'Locked after {usados} attempts',
      cuadros_etiqueta_bloqueada_uno: 'Locked after 1 attempt',
      frases: [
        'Who tipped you off?',
        'Code expert',
        'Job successfully completed',
        'Sweating, but it\'s open',
        'By a hair',
        'The alarm went off',
        'Shift\'s over'
      ]
    },

    // Mensaje interceptado (18.8.1, 21.11). Las claves con marcadores van con el mismo marcador en es.
    mensaje: {
      volver: 'All case files',
      caso: 'Message No. {n}',
      caso_archivo: 'Message No. {n} (archive)',
      chip_mensaje: 'Message {i}/5',
      chip_puntos: '{puntos} pts',
      etiqueta_texto: 'Message {i} of 5',
      ficha_titulo: 'INTERCEPTED TRANSMISSION · {i}/05',
      alto_secreto: 'TOP SECRET',
      descifrando: 'Decoding the transmission...',
      no_disponible: "This transmission can't be read. Try reloading the page.",
      consigna: 'WHERE DOES THIS MESSAGE COME FROM? POINT TO IT ON THE MAP.',
      consigna_heredada: 'REAL LANGUAGE? POINT TO WHERE IT COMES FROM ON THE MAP. MADE UP? MARK THE STAMP.',
      aviso_oculta: 'Leaving the page for more than a few seconds scores 0 for that message.',
      // Sello, solo para los días heredados (Mensajes n.º 1 a 3, 21.1.2).
      sello_titulo: 'FORGERY',
      sello_desc: 'made-up language',
      confirmar: 'Confirm origin',
      siguiente: 'Next message →',
      // Propuesta en: el texto es de 18.8.1 (es exacto) y se acorta para no pasar de 90 caracteres.
      ayuda: 'Tap the map to drop the pin. Pinch or use + / − to zoom. Move the pin before confirming.',
      ayuda_corta: 'Tap to drop the pin. Pinch to zoom.',
      mapa_etiqueta: 'World map. Arrows: move the pin; + and −: zoom; H: hint; Enter: confirm.',
      mapa_etiqueta_heredada: 'World map. Arrows: move the pin; + and −: zoom; F: stamp; Enter: confirm.',
      zoom: 'Zoom',
      acercar: 'Zoom in',
      alejar: 'Zoom out',
      // La barra de puntos (21.8.1) usa estas claves: tira rotula la barra y la lista accesible.
      tira: 'Points toward 5,000',
      tira_hecho: 'Message {i}: {puntos} points',
      tira_hecho_pista: 'Message {i}: {puntos} points, with hint',
      tira_actual: 'Message {i}: in progress',
      tira_pendiente: 'Message {i}: pending',
      puntos_cardinales: { n: 'N', s: 'S', e: 'E', o: 'W' },
      anuncio_chincheta: 'Pin at {lat}, {lon}',
      anuncio_sello_marcado: 'FORGERY stamp marked',
      anuncio_sello_quitado: 'Stamp removed',
      anuncio_zoom: 'Zoom ×{zoom}',
      anuncio_pista: 'Search area: 2,000 km around {lat}, {lon} ({pais}). Worth half.',
      anuncio_nivel: 'Level reached: {nivel}',
      sello_real: 'REAL LANGUAGE',
      se_habla: 'Spoken in: {paises}',
      y_mas: '{paises} and {k} more',
      zona_circulo: 'Spoken in part of {pais}',
      era_real: 'It was real: {idioma}',
      bien_visto: 'Well spotted! It was made up',
      colado: 'You fell for it: it was made up',
      era_inventado: 'It was made up',
      oculta: 'You left the page for more than a few seconds: 0 points.',
      puntos_etiqueta: 'points',
      cuenta: '1,000 × (1 − {km} / 4,000)',
      dentro: 'Inside the area: 1,000',
      lejos: '4,000 km or more: 0',
      cuenta_sello_real: 'The stamp only scores on made-up texts',
      cuenta_punto_inventado: 'A pin scores nothing on a made-up text',
      distancia: '{km} km to the nearest area',
      km: '{km} km',
      credito_una: 'Sentence from Tatoeba',
      credito_varias: 'Sentences from Tatoeba',
      credito_aria: 'Sentence {id} by {autor} on Tatoeba (opens in a new tab)',
      licencia_aria: 'License {licencia} (opens in a new tab)',
      total: '{total} / 5,000',
      cuadros_etiqueta: '{total} of 5,000 points',
      ficha_resultado: 'Message {i}/5',
      respuesta_punto: 'Your pin: {lat}, {lon}',
      respuesta_sello: 'You marked the stamp',
      respuesta_ausente: 'No answer: you left the page',
      // Pista «Zona de búsqueda» (21.5, 21.11.1).
      pista_boton: 'Get a hint (−50%)',
      pista_disponible: '1 available',
      pista_en_uso: 'In use · this message scores half',
      pista_agotada: 'Used today',
      pista_agotada_archivo: 'Used in this case',
      con_pista: 'With hint: {antes} → {despues}',
      // Niveles de la barra (21.8): marcas en 1.500, 2.500, 3.500 y 4.500.
      nivel_1: 'Lost',
      nivel_2: 'Meh',
      nivel_3: 'Not bad',
      nivel_4: 'Expert',
      // 18c.5.6 y 18d.5.3 (propuesta; el botón y las líneas los pone main.js)
      ver_traduccion: 'Show translation',
      ocultar_traduccion: 'Hide translation',
      ver_original: 'Show original',
      traduccion_etiqueta: 'Translation:',
      traduccion_credito: 'Translation from Tatoeba',
      traduccion_credito_aria: 'Translation {id} by {autor} on Tatoeba (opens in a new tab)',
      traduccion_indirecta: 'indirect translation, via another language',
      traduccion_inventado: "This text means nothing: it's a forgery.",
      anuncio_traduccion: 'Translation shown',
      anuncio_original: 'Original text shown',
      sin_traduccion: 'No translation available'
    },

    // Pantallas de juego con el rediseño de 3.12 (22.11): barra, menú, LED, casillas, mesa de luz y teletipo.
    juego: {
      menu: 'Menu',
      menu_cerrar: 'Close menu',
      menu_portada: 'Home: all games',
      menu_juegos: 'Games',
      menu_paginas: 'About identifAI-it',
      logo_aria: '{reto}: back to home',
      bloqueado: 'Available once you close the case',
      caso_hoy: 'Today\'s case · No. {n}',
      caso_anterior: 'Past case · No. {n}',
      pregunta_imagenes: 'Real photo or AI-generated?',
      pregunta_afirmaciones: 'Real fact or fake news?',
      led_prueba: 'Evidence',
      led_afirmacion: 'Claim',
      led_tiempo: 'Time · {modo}',
      led_pestana: 'Tab',
      led_vigilada: 'Watched',
      casilla_imagenes: 'Evidence {i}',
      casilla_corta_imagenes: 'Ev. {i}',
      casilla_afirmaciones: 'Claim {i}',
      casilla_corta_afirmaciones: 'Cl. {i}',
      mesa_luz: 'Light table · Evidence No. {i}',
      teletipo: '— Teletype · Claim {i}/5 —',
      teletipo_pregunta: 'Fact or fake?',
      teletipo_agencia: 'identifAI-it newswire',
      // 23.11 (3.13): LED de la caja y del mensaje, modo de la caja y logo corto del mensaje.
      led_intento: 'Attempt',
      modo_caja: '{modo} mode',
      led_mensaje: '{caso} · Points',
      led_mensaje_corto: '{caso} · {i}/5',
      logo_mensaje_corto: 'Message'
    },

    revelacion: {
      titulo_afirmacion: 'The claim',
      titulo_imagenes: 'The verdict',
      titulo_afirmaciones: 'The truth',
      resumen_autentica: 'This is a real photograph.',
      resumen_generada: 'This photo was generated by AI.',
      etiqueta_prueba: 'Exhibit {i}/5',
      banda_acierto: 'Right call · you said {voto}',
      banda_fallo: 'Wrong call · you said {voto}',
      banda_oculta: 'Missed call · you left the page'
    },

    veredictos: {
      acierto: [
        'Good eye, detective. This one goes in the file.',
        'Right. The evidence didn\'t fool you.',
        'Dead on. Log it in the case file.',
        'Nailed it. Nothing gets past you.'
      ],
      fallo: [
        'Bad call. The evidence played you.',
        'Wrong. Log it in the file and keep moving.',
        'Rookie mistake. Time to check the alibi again.',
        'It wasn\'t what it seemed. Keep going.'
      ]
    },

    confesion: {
      titulo: 'The suspect\'s confession',
      nota: 'The prompt used to create this image.',
      leer_entera: 'Read full confession',
      no_disponible: 'The confession got lost in the paperwork. Convenient.'
    },

    ficha: {
      cerrar: 'Close'
    },

    fichas: {
      autentica: 'Real photograph'
    },

    final: {
      alt_prueba: 'Evidence {n}',
      reto: '{reto} · Case #{n}',
      boton_volver: 'Back',
      mensajes: [
        'The AI has you beat. Zero hits. The case goes cold in the archive.',
        'One hit. Too many shadows for one detective. Come back tomorrow with sharper eyes.',
        'Two hits. You fumbled through the fog. Sharpen your eye for the next case.',
        'Three hits. Good work, though the suspect still has a secret or two.',
        'Four hits. Almost clean: one piece of evidence slipped through your fingers.',
        'Five for five. Not even the AI fooled you. Case closed, file spotless.'
      ],
      mensajes_afirmaciones: [
        'The paperwork beat you. Not one call survived. The file goes in the drawer, face down.',
        'One call held up. The other lies outfoxed you. Study every claim under a magnifying glass.',
        'Two right calls. A fake in a good suit got past you. Check the source before you sign.',
        'Three right calls. Solid instincts, but two lies still slipped past your desk.',
        'Four right calls. One lie got away. Read every claim like a suspect\'s alibi.',
        'Every fact confirmed, every fake exposed. No loose ends in this file.'
      ],
      aciertos: '{aciertos}/5',
      racha: 'Streak: {racha}',
      mejor_racha: 'Best streak: {racha}',
      era: 'It was: {sello}',
      cuadros_etiqueta: '{aciertos} out of 5 correct',
      estado_prueba: 'Evidence {i}: {estado}',
      estados: {
        acierto: 'correct',
        fallo: 'wrong'
      }
    },

    resultado: {
      sello_cerrado: 'CASE CLOSED',
      nota_imagenes: 'Tap a photo to see its file',
      nota_afirmaciones: 'Tap a claim to read the truth again',
      nota_caja: 'Compare your attempts with the code',
      etiqueta_racha: 'Streak',
      etiqueta_mejor_racha: 'Best streak',
      etiqueta_abiertas: 'Opened',
      siguiente_caso: 'Next case in',
      nuevo_caso: 'New case available',
      boton_nuevo_caso: 'Play',
      dijiste: 'You said {voto}',
      nota_mensaje: 'Tap a message to see it again',
      nota_archivo: 'Archive cases don\'t count toward your streak.'
    },

    ya_jugado: {
      titulo: 'Case closed',
      texto: 'You\'ve already filed today\'s case. Come back tomorrow. Crime never sleeps.',
      proximo: 'Next case in {tiempo}',
      modo: 'Mode: {modo}',
      texto_archivo: 'You\'ve already filed this case.'
    },

    sin_casos: {
      texto: 'No case today. Come back when the file has evidence.',
      sin_lanzamiento: 'The precinct opens soon. No cases on file yet.'
    },

    errores: {
      calendario: 'The case calendar wouldn\'t load. Check your connection.',
      imagenes: 'The evidence wouldn\'t load. Try again.',
      boton_reintentar: 'Retry',
      mapa: 'The map could not be loaded. Check your connection.'
    },

    avisos: {
      sin_guardar: 'This device\'s file is sealed. Today\'s attempt won\'t be recorded.',
      otra_pestana: 'This case is open in another tab. Finish the examination there.',
      previsualizacion: 'Preview of {fecha}: nothing gets saved.',
      prueba: 'Test mode · Day {n}: nothing gets saved.',
      prueba_mensaje: 'Local test of Intercepted message · Message No. {n} ({fecha}). Saved separately.'
    },

    prueba: {
      etiqueta: 'Test day',
      opcion: 'Day {n}: {tema}'
    },

    compartir: {
      boton: 'Share result',
      copiado: 'Copied to clipboard',
      manual: 'Copy this text:',
      plantilla: 'identifAI-it Images #{caso}\nMode: {modo}\n{aciertos}/5 {cuadros}\nStreak: {racha}\n{url}',
      plantilla_afirmaciones: 'identifAI-it Fact or Fake #{caso}\n{aciertos}/5 {cuadros}\nStreak: {racha}\n{url}',
      plantilla_archivo: 'identifAI-it Images #{caso} (archive)\nMode: {modo}\n{aciertos}/5 {cuadros}\n{url}',
      plantilla_afirmaciones_archivo: 'identifAI-it Fact or Fake #{caso} (archive)\n{aciertos}/5 {cuadros}\n{url}',
      plantilla_caja: 'identifAI-it Safe No. {caso}\nMode: {modo}\n{estado} {usados}/{max}\n{filas}\nStreak: {racha}\n{url}',
      plantilla_caja_archivo: 'identifAI-it Safe No. {caso} (archive)\nMode: {modo}\n{estado} {usados}/{max}\n{filas}\n{url}',
      texto_png: 'Can you beat it? {url}',
      texto_png_caja: 'Can you crack it? {url}',
      descargado_copiado: 'Image downloaded and text copied',
      descargado: 'Image downloaded',
      texto_png_mensaje: 'Where is it from? {url}',
      plantilla_mensaje: 'identifAI-it Message No. {caso}\n{total}/5,000\n{cuadros}\nStreak: {racha}\n{url}',
      plantilla_mensaje_archivo: 'identifAI-it Message No. {caso} (archive)\n{total}/5,000\n{cuadros}\n{url}'
    },

    tarjeta: {
      caso: 'CASE No. {n} · {fecha}',
      caso_archivo: 'CASE No. {n} (ARCHIVE) · {fecha}',
      pestana_imagenes: 'IMAGES · {modo} MODE',
      pestana_afirmaciones: 'FACT OR FAKE',
      pestana_caja: 'THE SAFE · {modo} MODE',
      caja: 'SAFE No. {n} · {fecha}',
      caja_archivo: 'SAFE No. {n} (ARCHIVE) · {fecha}',
      tema: 'THEME: {tema}',
      sello: 'CASE CLOSED',
      sello_pleno: 'PERFECT',
      sello_caja_abierta: 'SAFE CRACKED',
      sello_caja_bloqueada: 'SAFE LOCKED',
      nota: '{aciertos}/5',
      racha: 'STREAK · {racha} DAYS',
      racha_uno: 'STREAK · 1 DAY',
      racha_pleno: 'PERFECT · STREAK {racha} DAYS',
      racha_pleno_uno: 'PERFECT · STREAK 1 DAY',
      archivo: 'ARCHIVED CASE',
      archivo_pleno: 'PERFECT · ARCHIVED CASE',
      pestana_mensaje: 'INTERCEPTED MESSAGE',
      mensaje: 'MESSAGE No. {n} · {fecha}',
      mensaje_archivo: 'MESSAGE No. {n} (ARCHIVE) · {fecha}',
      total_sobre: '/ 5,000',
      frases_mensaje: [
        'Better stick to a translator',
        'Lost among languages',
        'Meh, nothing special',
        'Not bad at all',
        'Language expert',
        'You should work as a translator'
      ],
      web: 'identifaiit.com',
      frases_imagenes: [
        'You don\'t even know what AI stands for',
        'Time to get those glasses checked',
        'You\'ve got a lot to work on',
        'Not bad, but not good enough',
        'You\'re close to unbeatable',
        'Nothing gets past you'
      ],
      frases_afirmaciones: [
        'Looks like you did that on purpose',
        'You\'re in real trouble',
        'You\'ve got a lot to work on',
        'Not bad, but not good enough',
        'You\'re close to unbeatable',
        'Nothing gets past you'
      ]
    },

    estadisticas: {
      posicion: 'You beat {x}% of today\'s players',
      pleno: 'Perfect score, like {y}%',
      pocos: 'Not many detectives yet today: come back later to see where you stand',
      separador: ' · '
    },

    creditos: {
      titulo_pagina: 'Credits · identifAI-it',
      titulo: 'Credits',
      intro: 'Free fonts and the sources cited below.',
      tipografias: 'Fonts',
      imagenes: 'Images',
      imagenes_intro: 'The evidence comes from these sources. The list doesn\'t say which image came from where.',
      sin_imagenes: 'No images published yet.',
      afirmaciones: 'Fact or Fake',
      afirmaciones_texto: 'Claims are written for this game from public sources. The fakes are invented and always debunked after you answer.',
      ver_licencia: 'license',
      volver: 'Back to the front page',
      otro_idioma: 'Español',
      mensajes: 'Intercepted message',
      mensajes_intro: 'The real messages are sentences from Tatoeba by their authors (CC BY 2.0 FR; some CC0 1.0). Once you answer, each real message shows its author with a link to the sentence and, when Tatoeba has one, its English or Spanish translation, also from Tatoeba, with its own author and license; some translations are indirect, through a third language. Changes: some messages join two to five sentences by the same author; spacing and Unicode form are normalized.',
      mensajes_cambios: 'Changes: some messages join two to five sentences; spacing and Unicode are normalized.',
      mensajes_fuentes: 'Data sources'
    },

    pie: {
      etiqueta: 'Site',
      sobre: 'About the game',
      como_jugar: 'How to play',
      metodo: 'How we pick the cases',
      guia_imagenes: 'Guide: spotting AI images',
      guia_desinformacion: 'Guide: spotting fake news',
      archivo: 'Case archive',
      preguntas: 'Frequently asked questions',
      creditos: 'Credits',
      privacidad: 'Privacy policy',
      cookies: 'Cookies',
      contacto: 'Contact',
      aviso_legal: 'Legal notice',
      consentimiento: 'Manage consent',
      corto_sobre: 'About',
      corto_como_jugar: 'Rules',
      corto_archivo: 'Archive',
      corto_privacidad: 'Privacy',
      corto_guia_imagenes: 'Spot AI',
      corto_creditos: 'Credits',
      corto_guia_desinformacion: 'Spot fakes',
      corto_contacto: 'Contact'
    },

    raiz: {
      lema: 'Three cases a day: AI images, fake facts and a safe to crack.',
      // Con el lanzamiento de Mensaje interceptado (LANZAMIENTOS.mensaje) sustituye a lema.
      lema_mensaje: 'Four cases a day: AI images, fake facts, a safe to crack and intercepted messages.',
      jugar: 'Play in English'
    },

    paginas: {
      saltar: 'Skip to content',
      menu: 'Main menu',
      jugar: 'Play the game'
    },

    seo: {
      titulo_raiz: 'identifAI-it · Daily AI image and fact game · Juego diario',
      descripcion_raiz: 'Wordle-style daily game to spot AI images and fake facts. Juego diario tipo Wordle para cazar imágenes de IA y bulos.',
      titulo_juego: 'AI or Real? Daily game to spot AI images | identifAI-it',
      descripcion_juego: 'A daily game with three cases: spot AI images, catch fake facts and crack the safe\'s code. Free, no account.',
      // Con el lanzamiento de Mensaje interceptado sustituye a descripcion_juego (HTML generado y main.js).
      descripcion_juego_mensaje: 'A daily game with four cases: spot AI images, catch fake facts, crack the safe\'s code and trace intercepted messages. Free, no account.',
      titulo_archivo: 'Case archive',
      descripcion_archivo: 'Every closed case: five images with their answers and prompts, five claims with their truth, and the safe codes. New days join it every day.',
      titulo_dia: 'Case #{n} · {tema}: answers',
      descripcion_dia: 'The 5 images, the 5 claims and the safe codes of case #{n} ({tema}), with their answers and truths.',
      og_alt: 'identifAI-it: a daily case file with photos and claims to judge.',
      titulo_archivo_caja: 'The Safe archive: past codes',
      descripcion_archivo_caja: 'Every finished safe of identifAI-it with its date and its two codes: 4 digits for Easy and Normal, 5 for Extreme.'
    },

    archivo: {
      titulo_dia: 'Case #{n} · {tema}',
      alt_prueba: 'Exhibit {i}, case #{n}',
      intro_titulo: 'About this case',
      intro_1: 'Case #{n} is closed. It was the daily case for {fecha} and its theme was {tema}. The detectives of that day had two challenges: five images to judge as real photographs or AI-made pictures, and five one-sentence claims to judge as facts or fakes.',
      resumen_ia: 'AI-generated images: {k} of 5',
      resumen_falsas: 'Fake claims: {k} of 5',
      resumen_caja: 'Safe codes: {codigo4} and {codigo5}',
      intro_2: 'Below you will find every answer. Each AI-generated image comes with the prompt that produced it, and each claim with the truth behind it and the details worth remembering, so you can check what you missed.',
      destacado: 'One of the fakes: {ab}{afirmacion}{cierre} The truth: {verdad}',
      intro_guias: 'Want to sharpen your eye? Read our {guia_imagenes} or our {guia_bulos}, then {jugar}.',
      guia_imagenes_enlace: 'guide to spotting AI images',
      guia_bulos_enlace: 'guide to spotting fake news',
      jugar_enlace: "play today's case",
      titulo_imagen: 'Image {i}',
      titulo_afirmacion: 'Claim {i}',
      vacio: 'No closed cases yet. Come back when the first one wraps up.',
      sin_reto: 'No {reto} case for this day.',
      anterior: 'Previous case',
      siguiente: 'Next case',
      indice: 'All closed cases',
      jugar_hoy: 'Play today\'s case',
      ejemplos_titulo: 'Recent cases from the archive',
      ver_dia: 'See case #{n}',
      meses: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
      fecha: '{mes} {d}, {a}',
      mes: '{mes} {a}',
      apartado_casos: 'Images and Fact or Fake',
      caja_indice: 'Every finished safe and its two codes are listed on one page.',
      caja_enlace: 'See the safe archive',
      caja_h1: 'The Safe: past codes',
      caja_intro: 'The safe holds a code of different digits. Each attempt gives clues: ● in place, ◐ elsewhere, ○ not in the code. Easy and Normal share a 4-digit code, with 12 and 8 attempts; Extreme has its own 5-digit code and 6 attempts. One safe a day since December 12, 2026. Each one is archived at midnight, Spanish time.',
      caja_vacia: 'No safe has closed yet. Each one is archived at midnight, Spanish time.',
      caja_tabla: 'Finished safes',
      caja_col_n: 'Safe',
      caja_col_fecha: 'Date',
      caja_col_4: 'Easy and Normal (4 digits)',
      caja_col_5: 'Extreme (5 digits)',
      caja_fila: 'No. {n}',
      caja_jugar: "Play today's safe",
      caja_volver: 'Back to the case archive'
    },

    anuncios: {
      etiqueta: 'Advertisement'
    },

    noscript: {
      aviso: "identifAI-it needs JavaScript to run. Turn it on in your browser to examine today's evidence."
    },

    no_encontrada: {
      titulo: 'Page not found',
      texto: 'This file isn\'t in our records.',
      enlace: 'Back to the game'
    }
  },

  es: {
    portada: {
      titulo: 'identifAI-it',
      lema: 'Juegos diarios para detectar imágenes de IA, bulos y mucho más',
      idioma: 'Idioma',
      sello_ilustracion: '¿IA?',
      etiqueta_caso: 'Caso n.º {n}',
      reto_imagenes: 'Imágenes',
      reto_afirmaciones: '¿Dato o Bulo?',
      reto_caja: 'La caja fuerte',
      reto_mensaje: 'Mensaje interceptado',
      estado_sin_caso: 'Sin caso hoy',
      estado_sin_caso_archivo: 'Sin caso ese día',
      estado_caja_abierta: 'Abierta · {usados}/{max}',
      estado_caja_bloqueada: 'Bloqueada · {usados}/{max}',
      modo_investigador: 'Investigador',
      modo_normal: 'Normal',
      modo_perro: 'Extremo',
      desc_investigador: 'Sin límite de tiempo',
      desc_normal: '3 segundos para examinar',
      desc_perro: '1 segundo para examinar',
      proximamente: 'PRÓXIMAMENTE',
      tarjeta_caso: 'Caso n.º {n} · {tema}',
      tarjeta_caja: 'Caja n.º {n}',
      tarjeta_caja_proxima: 'Caja n.º 1 · {fecha}',
      caja_proxima_aria: 'Se activa a medianoche, hora de España.',
      casos_tarjeta: 'Archivo',
      casos_tarjeta_aria: 'Casos anteriores de {reto}',
      tarjeta_mensaje: 'Mensaje n.º {n}',
      tarjeta_mensaje_proxima: 'Mensaje n.º 1 · {fecha}',
      // Portada con scroll (20.11, D-408): botón principal, cuenta atrás y estados.
      boton_imagenes: 'Empezar a analizar',
      boton_afirmaciones: 'Empezar a verificar',
      boton_caja: 'Empezar a descifrar',
      boton_mensaje: 'Empezar a rastrear',
      boton_resultado: 'Ver resultado · {resultado}',
      resultado_caja_abierta: '{usados}/{max}',
      resultado_caja_bloqueada: 'Bloqueada',
      resultado_mensaje: '{total} pts',
      boton_continuar: 'Continuar · {k}/{max}',
      boton_otra_pestana: 'En otra pestaña',
      nuevos_casos: 'Nuevos casos en {tiempo}',
      nuevos_casos_sin_hora: 'Casos nuevos cada día a medianoche, hora de España'
    },

    casos: {
      titulo: 'Casos',
      cerrar: 'Cerrar',
      hoy: 'Hoy',
      estado_reto: '{reto}: {estado}',
      estado_jugado: '✓ {aciertos}/5',
      estado_sin_jugar: 'Sin jugar',
      estado_en_curso: 'En curso',
      estado_sin_caso: 'Sin caso',
      estado_caja_abierta: '✓ {usados}/{max}',
      estado_caja_bloqueada: '✗ {usados}/{max}',
      vacia: 'Aún no hay casos anteriores.',
      etiqueta_archivo: 'Caso n.º {n} (archivo)',
      boton_caso: 'Caso n.º {n}',
      boton_aria: '{numero}: elegir otro caso',
      jugar_anterior: 'Jugar un caso anterior',
      titulo_caja: 'Cajas anteriores',
      vacia_caja: 'Aún no hay cajas anteriores.',
      titulo_mensaje: 'Mensajes anteriores',
      vacia_mensaje: 'Aún no hay mensajes anteriores.',
      estado_mensaje_jugado: '✓ {total}'
    },

    instrucciones: {
      volver: 'Todos los expedientes',
      membrete: 'Informe · Caso n.º {n} · {tema}',
      membrete_archivo: 'Archivo · Caso n.º {n} · {tema}',
      membrete_caja: 'Informe · Caja n.º {n}',
      membrete_archivo_caja: 'Archivo · Caja n.º {n}',
      frase_imagenes: 'Cinco fotos. Decide cuáles son reales y cuáles hizo una máquina.',
      frase_afirmaciones: '¿Una verdad o una mentira ingeniosa?',
      frase_caja: 'Un código. Cada intento deja una pista.',
      pasos_imagenes: [
        'Estúdialas una a una. Las mismas pruebas para todo el mundo.',
        'Veredicto por foto: REAL (R) o IA (I).',
        '¿Se acaba el tiempo? La foto se sella. Responde cuando quieras.',
        'Al responder, el expediente te dice qué era en realidad.'
      ],
      pasos_afirmaciones: [
        'Cinco afirmaciones sobre el tema del día, una a una.',
        'Decide en cada una: DATO o BULO (teclas D y B).',
        'Sin cronómetro: tómate tu tiempo.',
        'Al responder, descubres la verdad.'
      ],
      pasos_caja: [
        'Elige el modo y abre el caso.',
        'Teclea un código y pulsa Probar código.',
        'Lee las pistas: ● en su sitio, ◐ en otro sitio, ○ no está.',
        'Ábrela antes de quedarte sin intentos. Puedes salir de la pestaña.'
      ],
      firma: 'Un intento al día. — El Jefe',
      metodo: 'MÉTODO DE INVESTIGACIÓN',
      metodo_caja: 'MÉTODO DE APERTURA',
      reglas: 'NORMAS DE LA CASA',
      aviso_titulo: 'No te muevas del caso',
      ejemplo_etiqueta: 'PRUEBA DE ENTRENAMIENTO',
      ejemplo: 'El bronce es una aleación de cobre y estaño. Se usó antes que el hierro.',
      cifras_caja: 'Todas las cifras del código son distintas.',
      ejemplo_caja: 'Código 1234, intento 1352 → ●1 ◐2 ○1',
      pestana_imagenes: 'Imágenes',
      pestana_afirmaciones: '¿Dato o Bulo?',
      pestana_caja: 'La caja fuerte',
      boton_empezar: 'Abrir el caso',
      pestana_mensaje: 'Mensaje interceptado',
      frase_mensaje: '¿De dónde viene cada mensaje?',
      membrete_mensaje: 'Informe · Mensaje n.º {n}',
      membrete_archivo_mensaje: 'Archivo · Mensaje n.º {n}',
      pasos_mensaje: [
        'Cinco mensajes interceptados, uno a uno.',
        'Clava la chincheta donde crees que se habla el idioma.',
        '¿Atascado? Una pista al día: un círculo de 2.000 km (ese mensaje vale la mitad).',
        'Hasta 1.000 puntos cada uno: cuanto más cerca, más.'
      ],
      // Días heredados (Mensajes n.º 1 a 3, versión 2, 21.1.2): se conservan mientras se jueguen.
      pasos_mensaje_heredado: [
        'Cinco mensajes interceptados, uno a uno.',
        '¿Idioma real? Clava la chincheta donde se habla.',
        '¿Inventado? Marca el sello FALSIFICACIÓN (tecla F).',
        'Hasta 1.000 puntos cada uno: cuanto más cerca, más.'
      ],
      puntos_mensaje_titulo: 'PUNTUACIÓN',
      puntos_mensaje: [
        'Chincheta dentro de la zona del idioma: 1.000 puntos.',
        'Fuera: menos cuanto más lejos; a 4.000 km o más, 0.',
        'Con la pista, ese mensaje vale la mitad.'
      ],
      puntos_mensaje_heredado: [
        'Chincheta dentro de la zona del idioma: 1.000 puntos.',
        'Fuera: menos cuanto más lejos; a 4.000 km o más, 0.',
        'Sello en un idioma inventado: 1.000; en uno real, 0.'
      ]
    },

    cargando: {
      texto: 'Preparando las pruebas del caso...',
      texto_mensaje: 'Desplegando el mapa...'
    },

    cuenta_atras: {
      aviso: 'Aclara la vista. La primera prueba llega en:'
    },

    partida: {
      caso_del_dia: 'Caso del día: {tema}',
      caso_archivo: 'Caso del archivo: {tema}',
      marca: 'identifAI-it · ¿Real o IA?',
      etiqueta_prueba: 'Prueba {i}/5',
      marcador: 'Aciertos: {aciertos}',
      alt_prueba: 'Prueba {i} de 5',
      boton_autentica: 'REAL',
      boton_generada: 'IA',
      sello_autentica: 'REAL',
      sello_generada: 'IA',
      quedan: 'Quedan {s} s',
      boton_siguiente: 'Siguiente prueba',
      modo_etiqueta: 'Modo {modo}',
      voto_autentica: 'Real',
      voto_generada: 'IA',
      boton_ver_resultado: 'Ver resultado',
      sobre_texto: 'PRUEBA SELLADA',
      sobre_anuncio: 'Se acabó el tiempo de observación. La prueba queda sellada: responde cuando quieras.'
    },

    afirmaciones: {
      etiqueta_prueba: 'Afirmación {i}/5',
      boton_autentica: 'DATO',
      boton_generada: 'BULO',
      sello_autentica: 'DATO',
      sello_generada: 'BULO',
      marca: 'identifAI-it · ¿Dato o Bulo?',
      oculta: [
        'Estuviste fuera del expediente más de unos segundos. Eso es un fallo.',
        'El sospechoso se escabulló mientras no mirabas. Más de unos segundos: fallo.',
        'Demasiado tiempo fuera del caso. Más de unos segundos se cuenta como fallo.'
      ],
      aviso_oculta: 'Salir de la página más de unos segundos cuenta como fallo.',
      no_disponible: 'Este expediente no se puede leer. Prueba a recargar la página.',
      aclaracion_no_disponible: 'El registro de esta afirmación se perdió entre papeles.',
      estado_prueba: 'Afirmación {i}: {estado}',
      voto_autentica: 'Dato',
      voto_generada: 'Bulo',
      boton_siguiente: 'Siguiente afirmación'
    },

    caja: {
      volver: 'Todos los expedientes',
      caso: 'Caja n.º {n}',
      caso_archivo: 'Caja n.º {n} (archivo)',
      chip: '{modo} · intento {k}/{max}',
      modo_facil: 'Fácil',
      modo_normal: 'Normal',
      modo_extremo: 'Extremo',
      desc_facil: '4 cifras · 12 intentos',
      desc_normal: '4 cifras · 8 intentos',
      desc_extremo: '5 cifras · 6 intentos',
      registro: 'REGISTRO DE INTENTOS',
      repetido: 'Ya has probado este código',
      leyenda_exacta: 'en su sitio',
      leyenda_desplazada: 'en otro sitio',
      leyenda_ausente: 'no está',
      teclado: 'Teclado',
      notas: 'Notas',
      borrar: 'Borrar',
      probar: 'Probar código',
      tecla_tachada: '{cifra}, tachada',
      tecla_marcada: '{cifra}, marcada',
      lcd_etiqueta: 'Código tecleado: {cifras}',
      fila_lector: 'Intento {k}: {cifras}, {exactas} en su sitio, {desplazadas} en otro sitio, {ausentes} no están',
      anuncio_intento: 'Intento {k}: {exactas} en su sitio, {desplazadas} en otro sitio, {ausentes} no están.',
      anim_fallo: 'Clic · clic · cerrada',
      anim_abierta: 'Caja abierta',
      anim_codigo: 'EL CÓDIGO ERA {codigo}',
      sello_abierta: 'CAJA ABIERTA',
      sello_bloqueada: 'CAJA BLOQUEADA',
      codigo_revelado: 'Código: {codigo}',
      estado_abierta_texto: 'Abierta',
      estado_bloqueada_texto: 'Bloqueada',
      cuadros_etiqueta: 'Abierta en {usados} de {max} intentos',
      cuadros_etiqueta_bloqueada: 'Bloqueada tras {usados} intentos',
      cuadros_etiqueta_bloqueada_uno: 'Bloqueada tras 1 intento',
      frases: [
        '¿Quién te ha chivado el código?',
        'Experto en códigos',
        'Trabajo completado con éxito',
        'Sudando, pero abierta',
        'Por los pelos',
        'Ha saltado la alarma',
        'Se acabó el turno'
      ]
    },

    // Mensaje interceptado (18.8.1, 21.11). Las claves con marcadores van con el mismo marcador en en.
    mensaje: {
      volver: 'Todos los expedientes',
      caso: 'Mensaje n.º {n}',
      caso_archivo: 'Mensaje n.º {n} (archivo)',
      chip_mensaje: 'Mensaje {i}/5',
      chip_puntos: '{puntos} pts',
      etiqueta_texto: 'Mensaje {i} de 5',
      ficha_titulo: 'TRANSMISIÓN INTERCEPTADA · {i}/05',
      alto_secreto: 'ALTO SECRETO',
      descifrando: 'Descifrando la transmisión...',
      no_disponible: 'Esta transmisión no se puede leer. Prueba a recargar la página.',
      consigna: '¿DE DÓNDE VIENE ESTE MENSAJE? SEÑÁLALO EN EL MAPA.',
      consigna_heredada: '¿IDIOMA REAL? SEÑALA EN EL MAPA DE DÓNDE VIENE. ¿INVENTADO? MARCA EL SELLO.',
      aviso_oculta: 'Salir de la página más de unos segundos deja ese mensaje a 0.',
      // Sello, solo para los días heredados (Mensajes n.º 1 a 3, 21.1.2).
      sello_titulo: 'FALSIFICACIÓN',
      sello_desc: 'idioma inventado',
      confirmar: 'Confirmar origen',
      siguiente: 'Siguiente mensaje →',
      // Exacto (literal del encargo, D-376): pasa de 90 caracteres; la excepción de longitud (≤ 120) está en tests/textos.test.mjs.
      ayuda: 'Toca el mapa para clavar la chincheta. Pellizca o usa + / − para acercarte. Puedes moverla antes de confirmar.',
      ayuda_corta: 'Toca para clavar. Pellizca para acercarte.',
      mapa_etiqueta: 'Mapamundi. Flechas: mover la chincheta; + y −: zoom; P: pista; Intro: confirmar.',
      mapa_etiqueta_heredada: 'Mapamundi. Flechas: mover la chincheta; + y −: zoom; F: sello; Intro: confirmar.',
      zoom: 'Zoom',
      acercar: 'Acercar',
      alejar: 'Alejar',
      // La barra de puntos (21.8.1) usa estas claves: tira rotula la barra y la lista accesible.
      tira: 'Puntos hacia 5.000',
      tira_hecho: 'Mensaje {i}: {puntos} puntos',
      tira_hecho_pista: 'Mensaje {i}: {puntos} puntos, con pista',
      tira_actual: 'Mensaje {i}: en curso',
      tira_pendiente: 'Mensaje {i}: pendiente',
      puntos_cardinales: { n: 'N', s: 'S', e: 'E', o: 'O' },
      anuncio_chincheta: 'Chincheta en {lat}, {lon}',
      anuncio_sello_marcado: 'Sello FALSIFICACIÓN marcado',
      anuncio_sello_quitado: 'Sello quitado',
      anuncio_zoom: 'Zoom ×{zoom}',
      anuncio_pista: 'Círculo de 2.000 km en {lat}, {lon} ({pais}). Vale la mitad.',
      anuncio_nivel: 'Nivel alcanzado: {nivel}',
      sello_real: 'IDIOMA REAL',
      se_habla: 'Se habla en: {paises}',
      y_mas: '{paises} y {k} más',
      zona_circulo: 'Se habla en una zona de {pais}',
      era_real: 'Era real: {idioma}',
      bien_visto: '¡Bien visto! Era inventado',
      colado: 'Te la han colado: era inventado',
      era_inventado: 'Era inventado',
      oculta: 'Saliste de la página más de unos segundos: 0 puntos.',
      puntos_etiqueta: 'puntos',
      cuenta: '1.000 × (1 − {km} / 4.000)',
      dentro: 'Dentro de la zona: 1.000',
      lejos: 'A 4.000 km o más: 0',
      cuenta_sello_real: 'El sello solo puntúa en los inventados',
      cuenta_punto_inventado: 'La chincheta no puntúa en un inventado',
      distancia: '{km} km hasta la zona más cercana',
      km: '{km} km',
      credito_una: 'Frase de Tatoeba',
      credito_varias: 'Frases de Tatoeba',
      credito_aria: 'Frase {id} de {autor} en Tatoeba (se abre en otra pestaña)',
      licencia_aria: 'Licencia {licencia} (se abre en otra pestaña)',
      total: '{total} / 5.000',
      cuadros_etiqueta: '{total} de 5.000 puntos',
      ficha_resultado: 'Mensaje {i}/5',
      respuesta_punto: 'Tu chincheta: {lat}, {lon}',
      respuesta_sello: 'Marcaste el sello',
      respuesta_ausente: 'Sin respuesta: saliste de la página',
      // Pista «Zona de búsqueda» (21.5, 21.11.1).
      pista_boton: 'Pedir pista (−50 %)',
      pista_disponible: '1 disponible',
      pista_en_uso: 'En uso · este mensaje vale la mitad',
      pista_agotada: 'Ya usada hoy',
      pista_agotada_archivo: 'Ya usada en este caso',
      con_pista: 'Con pista: {antes} → {despues}',
      // Niveles de la barra (21.8): marcas en 1.500, 2.500, 3.500 y 4.500.
      nivel_1: 'Perdido',
      nivel_2: 'Meh',
      nivel_3: 'No se te da mal',
      nivel_4: 'Experto',
      // 18c.5.6 y 18d.5.3 (propuesta; el botón y las líneas los pone main.js)
      ver_traduccion: 'Ver traducción',
      ocultar_traduccion: 'Ocultar traducción',
      ver_original: 'Ver original',
      traduccion_etiqueta: 'Traducción:',
      traduccion_credito: 'Traducción de Tatoeba',
      traduccion_credito_aria: 'Traducción {id} de {autor} en Tatoeba (se abre en otra pestaña)',
      traduccion_indirecta: 'traducción indirecta, a través de otro idioma',
      traduccion_inventado: 'Este texto no significa nada: es una falsificación.',
      anuncio_traduccion: 'Traducción a la vista',
      anuncio_original: 'Texto original a la vista',
      sin_traduccion: 'Sin traducción disponible'
    },

    // Pantallas de juego con el rediseño de 3.12 (22.11): barra, menú, LED, casillas, mesa de luz y teletipo.
    juego: {
      menu: 'Menú',
      menu_cerrar: 'Cerrar el menú',
      menu_portada: 'Portada: todos los juegos',
      menu_juegos: 'Juegos',
      menu_paginas: 'Sobre identifAI-it',
      logo_aria: '{reto}: volver a la portada',
      bloqueado: 'Disponible al terminar el caso',
      caso_hoy: 'Caso de hoy · N.º {n}',
      caso_anterior: 'Caso anterior · N.º {n}',
      pregunta_imagenes: '¿Fotografía real o generada con IA?',
      pregunta_afirmaciones: '¿Dato real o bulo?',
      led_prueba: 'Prueba',
      led_afirmacion: 'Afirmación',
      led_tiempo: 'Tiempo · {modo}',
      led_pestana: 'Pestaña',
      led_vigilada: 'Vigilada',
      casilla_imagenes: 'Prueba {i}',
      casilla_corta_imagenes: 'Pr. {i}',
      casilla_afirmaciones: 'Afirm. {i}',
      casilla_corta_afirmaciones: 'Af. {i}',
      mesa_luz: 'Mesa de luz · Prueba n.º {i}',
      teletipo: '— Teletipo · Afirmación {i}/5 —',
      teletipo_pregunta: '¿Dato o bulo?',
      teletipo_agencia: 'Agencia · identifAI-it',
      // 23.11 (3.13): LED de la caja y del mensaje, modo de la caja y logo corto del mensaje.
      led_intento: 'Intento',
      modo_caja: 'Modo {modo}',
      led_mensaje: '{caso} · Puntos',
      led_mensaje_corto: '{caso} · {i}/5',
      logo_mensaje_corto: 'Mensaje'
    },

    revelacion: {
      titulo_afirmacion: 'La afirmación',
      titulo_imagenes: 'El veredicto',
      titulo_afirmaciones: 'La verdad',
      resumen_autentica: 'Esta es una fotografía real.',
      resumen_generada: 'Esta foto la generó una IA.',
      etiqueta_prueba: 'Pieza {i}/5',
      banda_acierto: 'Acierto · dijiste {voto}',
      banda_fallo: 'Fallo · dijiste {voto}',
      banda_oculta: 'Fallo · saliste de la página'
    },

    veredictos: {
      acierto: [
        'Buen ojo, detective. Este caso va al archivo.',
        'Acertaste. La prueba no te engañó.',
        'En el blanco. Anótalo en el expediente.',
        'Clavado. Aquí no se te escapa nada.'
      ],
      fallo: [
        'Mal juicio. La prueba te la jugó.',
        'Fallaste. Anótalo y sigue con el caso.',
        'Error de novato. Repasa la coartada otra vez.',
        'No era lo que parecía. Sigue adelante.'
      ]
    },

    confesion: {
      titulo: 'La confesión del sospechoso',
      nota: 'La instrucción con la que se creó esta imagen.',
      leer_entera: 'Leer entera',
      no_disponible: 'La confesión se perdió entre papeles. Qué oportuno.'
    },

    ficha: {
      cerrar: 'Cerrar'
    },

    fichas: {
      autentica: 'Fotografía real'
    },

    final: {
      alt_prueba: 'Prueba {n}',
      reto: '{reto} · Caso n.º {n}',
      boton_volver: 'Volver',
      mensajes: [
        'La IA te ha dado una paliza. Cero aciertos. El caso se enfría en el archivo.',
        'Un acierto. Demasiadas sombras para un solo detective. Vuelve mañana con mejor vista.',
        'Dos aciertos. Te perdiste en la niebla. Afila la vista para el próximo caso.',
        'Tres aciertos. Buen trabajo, aunque el sospechoso aún guarda un secreto o dos.',
        'Cuatro aciertos. Casi limpio: una prueba se te escurrió entre los dedos.',
        'Cinco de cinco. Ni la IA te engañó. Caso cerrado, expediente impecable.'
      ],
      mensajes_afirmaciones: [
        'El papeleo te ganó. Ni una respuesta sobrevivió. La carpeta, boca abajo en el cajón.',
        'Una se sostuvo. Las otras mentiras fueron más listas que tú. Lee cada afirmación con lupa.',
        'Dos aciertos. Un bulo con buen traje se te coló. Revisa la fuente antes de firmar.',
        'Tres aciertos. Buen instinto, pero dos mentiras aún se colaron en tu mesa.',
        'Cuatro aciertos. Una mentira se escapó. Lee cada afirmación como una coartada.',
        'Todo dato confirmado, todo bulo al descubierto. Ningún cabo suelto en el expediente.'
      ],
      aciertos: '{aciertos}/5',
      racha: 'Racha: {racha}',
      mejor_racha: 'Mejor racha: {racha}',
      era: 'Era: {sello}',
      cuadros_etiqueta: '{aciertos} de 5 acertados',
      estado_prueba: 'Prueba {i}: {estado}',
      estados: {
        acierto: 'acertada',
        fallo: 'fallida'
      }
    },

    resultado: {
      sello_cerrado: 'EXPEDIENTE CERRADO',
      nota_imagenes: 'Toca una foto para ver su ficha',
      nota_afirmaciones: 'Toca una afirmación para releer la verdad',
      nota_caja: 'Compara tus intentos con el código',
      etiqueta_racha: 'Racha',
      etiqueta_mejor_racha: 'Mejor racha',
      etiqueta_abiertas: 'Abiertas',
      siguiente_caso: 'Próximo caso en',
      nuevo_caso: 'Nuevo caso disponible',
      boton_nuevo_caso: 'Jugar',
      dijiste: 'Dijiste {voto}',
      nota_mensaje: 'Toca un mensaje para volver a verlo',
      nota_archivo: 'Los casos del archivo no cuentan para la racha.'
    },

    ya_jugado: {
      titulo: 'Caso cerrado',
      texto: 'Ya archivaste el caso de hoy. Vuelve mañana. El crimen nunca duerme.',
      proximo: 'Próximo caso en {tiempo}',
      modo: 'Modo: {modo}',
      texto_archivo: 'Ya cerraste este caso.'
    },

    sin_casos: {
      texto: 'Hoy no hay caso. Vuelve cuando el expediente tenga pruebas.',
      sin_lanzamiento: 'La comisaría abre pronto. Aún no hay casos archivados.'
    },

    errores: {
      calendario: 'No se pudo cargar el calendario de casos. Revisa tu conexión.',
      imagenes: 'Las pruebas no se han cargado. Inténtalo de nuevo.',
      boton_reintentar: 'Reintentar',
      mapa: 'No se pudo cargar el mapa. Revisa tu conexión.'
    },

    avisos: {
      sin_guardar: 'Expediente sellado en este equipo. El intento de hoy no se registrará.',
      otra_pestana: 'Este caso está abierto en otra pestaña. Termina el examen allí.',
      previsualizacion: 'Vista previa del {fecha}: no se guarda nada.',
      prueba: 'Modo prueba · Día {n}: no se guarda nada.',
      prueba_mensaje: 'Prueba local de Mensaje interceptado · Mensaje n.º {n} ({fecha}). Se guarda aparte.'
    },

    prueba: {
      etiqueta: 'Día de prueba',
      opcion: 'Día {n}: {tema}'
    },

    compartir: {
      boton: 'Compartir resultado',
      copiado: 'Copiado al portapapeles',
      manual: 'Copia este texto:',
      plantilla: 'identifAI-it Imágenes #{caso}\nModo: {modo}\n{aciertos}/5 {cuadros}\nRacha: {racha}\n{url}',
      plantilla_afirmaciones: 'identifAI-it ¿Dato o Bulo? #{caso}\n{aciertos}/5 {cuadros}\nRacha: {racha}\n{url}',
      plantilla_archivo: 'identifAI-it Imágenes #{caso} (archivo)\nModo: {modo}\n{aciertos}/5 {cuadros}\n{url}',
      plantilla_afirmaciones_archivo: 'identifAI-it ¿Dato o Bulo? #{caso} (archivo)\n{aciertos}/5 {cuadros}\n{url}',
      plantilla_caja: 'identifAI-it Caja n.º {caso}\nModo: {modo}\n{estado} {usados}/{max}\n{filas}\nRacha: {racha}\n{url}',
      plantilla_caja_archivo: 'identifAI-it Caja n.º {caso} (archivo)\nModo: {modo}\n{estado} {usados}/{max}\n{filas}\n{url}',
      texto_png: '¿Puedes superarlo? {url}',
      texto_png_caja: '¿Puedes abrirla? {url}',
      descargado_copiado: 'Imagen descargada y texto copiado',
      descargado: 'Imagen descargada',
      texto_png_mensaje: '¿De dónde viene? {url}',
      plantilla_mensaje: 'identifAI-it Mensaje n.º {caso}\n{total}/5.000\n{cuadros}\nRacha: {racha}\n{url}',
      plantilla_mensaje_archivo: 'identifAI-it Mensaje n.º {caso} (archivo)\n{total}/5.000\n{cuadros}\n{url}'
    },

    tarjeta: {
      caso: 'CASO N.º {n} · {fecha}',
      caso_archivo: 'CASO N.º {n} (ARCHIVO) · {fecha}',
      pestana_imagenes: 'IMÁGENES · MODO {modo}',
      pestana_afirmaciones: '¿DATO O BULO?',
      pestana_caja: 'LA CAJA FUERTE · MODO {modo}',
      caja: 'CAJA N.º {n} · {fecha}',
      caja_archivo: 'CAJA N.º {n} (ARCHIVO) · {fecha}',
      tema: 'TEMA: {tema}',
      sello: 'CASO CERRADO',
      sello_pleno: 'PLENO',
      sello_caja_abierta: 'CAJA ABIERTA',
      sello_caja_bloqueada: 'CAJA BLOQUEADA',
      nota: '{aciertos}/5',
      racha: 'RACHA · {racha} DÍAS',
      racha_uno: 'RACHA · 1 DÍA',
      racha_pleno: 'PLENO · RACHA {racha} DÍAS',
      racha_pleno_uno: 'PLENO · RACHA 1 DÍA',
      archivo: 'CASO DEL ARCHIVO',
      archivo_pleno: 'PLENO · CASO DEL ARCHIVO',
      pestana_mensaje: 'MENSAJE INTERCEPTADO',
      mensaje: 'MENSAJE N.º {n} · {fecha}',
      mensaje_archivo: 'MENSAJE N.º {n} (ARCHIVO) · {fecha}',
      total_sobre: '/ 5.000',
      frases_mensaje: [
        'Mejor usa el traductor',
        'Perdido en los idiomas',
        'Meh, sin más',
        'No se te da mal',
        'Experto en idiomas',
        'Deberías trabajar como traductor'
      ],
      web: 'identifaiit.com',
      frases_imagenes: [
        'No sabes ni qué significa IA',
        'Hay que graduar esas gafas',
        'Tienes que mejorar mucho',
        'No está mal, pero no es suficiente',
        'Estás cerca de ser imbatible',
        'Nada se te resiste'
      ],
      frases_afirmaciones: [
        'Parece que lo has hecho queriendo',
        'Estás realmente mal',
        'Tienes que mejorar mucho',
        'No está mal, pero no es suficiente',
        'Estás cerca de ser imbatible',
        'Nada se te resiste'
      ]
    },

    estadisticas: {
      posicion: 'Has superado al {x} % de los jugadores de hoy',
      pleno: 'Pleno, como el {y} %',
      pocos: 'Aún hay pocos detectives hoy: vuelve más tarde para ver tu posición',
      separador: ' · '
    },

    creditos: {
      titulo_pagina: 'Créditos · identifAI-it',
      titulo: 'Créditos',
      intro: 'Tipografías libres y las fuentes citadas abajo.',
      tipografias: 'Tipografías',
      imagenes: 'Imágenes',
      imagenes_intro: 'Las pruebas proceden de estas fuentes. La lista no dice qué imagen viene de dónde.',
      sin_imagenes: 'Todavía no hay imágenes publicadas.',
      afirmaciones: '¿Dato o Bulo?',
      afirmaciones_texto: 'Afirmaciones escritas para este juego con fuentes públicas. Los bulos son inventados y se desmienten tras responder.',
      ver_licencia: 'licencia',
      volver: 'Volver a la portada',
      otro_idioma: 'English',
      mensajes: 'Mensaje interceptado',
      mensajes_intro: 'Los mensajes reales son frases de Tatoeba de sus autores (CC BY 2.0 FR; algunas, CC0 1.0). Al responder, cada mensaje real muestra su autor con un enlace a la frase y, cuando Tatoeba la tiene, su traducción al inglés o al español, también de Tatoeba, con su autor y su licencia; algunas traducciones son indirectas, a través de un tercer idioma. Cambios: algunos mensajes unen de dos a cinco frases del mismo autor; se normalizan los espacios y la forma Unicode.',
      mensajes_cambios: 'Cambios: algunos mensajes unen de dos a cinco frases; se normalizan espacios y Unicode.',
      mensajes_fuentes: 'Fuentes de datos'
    },

    pie: {
      etiqueta: 'Sitio',
      sobre: 'Sobre el juego',
      como_jugar: 'Cómo jugar',
      metodo: 'Cómo elegimos los casos',
      guia_imagenes: 'Guía: detectar imágenes de IA',
      guia_desinformacion: 'Guía: detectar un bulo',
      archivo: 'Archivo de casos',
      preguntas: 'Preguntas frecuentes',
      creditos: 'Créditos',
      privacidad: 'Política de privacidad',
      cookies: 'Cookies',
      contacto: 'Contacto',
      aviso_legal: 'Aviso legal',
      consentimiento: 'Gestionar consentimiento',
      corto_sobre: 'Sobre',
      corto_como_jugar: 'Normas',
      corto_archivo: 'Archivo',
      corto_privacidad: 'Privacidad',
      corto_guia_imagenes: 'Detectar IA',
      corto_creditos: 'Créditos',
      corto_guia_desinformacion: 'Detectar bulos',
      corto_contacto: 'Contacto'
    },

    raiz: {
      lema: 'Tres casos al día: imágenes de IA, bulos y una caja fuerte.',
      lema_mensaje: 'Cuatro casos al día: imágenes de IA, bulos, una caja fuerte y mensajes interceptados.',
      jugar: 'Jugar en español'
    },

    paginas: {
      saltar: 'Saltar al contenido',
      menu: 'Menú principal',
      jugar: 'Ir al juego'
    },

    seo: {
      titulo_raiz: 'identifAI-it · Daily AI image and fact game · Juego diario',
      descripcion_raiz: 'Wordle-style daily game to spot AI images and fake facts. Juego diario tipo Wordle para cazar imágenes de IA y bulos.',
      titulo_juego: 'Juego para identificar imágenes de IA y bulos | identifAI-it',
      descripcion_juego: 'Juego diario con tres casos: detecta imágenes de IA, caza bulos y descifra el código de la caja fuerte. Gratis, sin cuentas.',
      descripcion_juego_mensaje: 'Juego diario con cuatro casos: detecta imágenes de IA, caza bulos, descifra la caja fuerte y localiza mensajes interceptados. Gratis, sin cuentas.',
      titulo_archivo: 'Archivo de casos',
      descripcion_archivo: 'Todos los casos cerrados: cinco imágenes con su respuesta, cinco afirmaciones con su verdad y los códigos de la caja fuerte. Cada día, uno más.',
      titulo_dia: 'Caso n.º {n} · {tema}: soluciones',
      descripcion_dia: 'Las 5 imágenes, las 5 afirmaciones y los códigos de la caja fuerte del caso n.º {n} ({tema}), con sus respuestas y verdades.',
      og_alt: 'identifAI-it: un expediente diario con fotos y afirmaciones que juzgar.',
      titulo_archivo_caja: 'La caja fuerte: archivo de códigos',
      descripcion_archivo_caja: 'Todas las cajas terminadas de identifAI-it con su fecha y sus dos códigos: 4 cifras para Fácil y Normal, 5 para Extremo.'
    },

    archivo: {
      titulo_dia: 'Caso n.º {n} · {tema}',
      alt_prueba: 'Prueba {i} del caso n.º {n}',
      intro_titulo: 'Sobre este caso',
      intro_1: 'El caso n.º {n} está cerrado. Fue el caso diario del {fecha} y su tema fue {tema}. Los detectives de aquel día tuvieron dos retos: cinco imágenes que clasificar en fotografías reales y generadas por IA, y cinco afirmaciones de una frase que clasificar en datos y bulos.',
      resumen_ia: 'Imágenes generadas por IA: {k} de 5',
      resumen_falsas: 'Bulos: {k} de 5',
      resumen_caja: 'Códigos de la caja fuerte: {codigo4} y {codigo5}',
      intro_2: 'Aquí tienes todas las respuestas. Cada imagen generada por IA trae el prompt que la creó, y cada afirmación, la verdad que hay detrás y los detalles que merece la pena recordar, para que compruebes qué se te escapó.',
      destacado: 'Uno de los bulos: {ab}{afirmacion}{cierre} La verdad: {verdad}',
      intro_guias: '¿Quieres afinar la vista? Lee nuestra {guia_imagenes} o nuestra {guia_bulos} y luego {jugar}.',
      guia_imagenes_enlace: 'guía para detectar imágenes de IA',
      guia_bulos_enlace: 'guía para detectar un bulo',
      jugar_enlace: 'juega el caso de hoy',
      titulo_imagen: 'Imagen {i}',
      titulo_afirmacion: 'Afirmación {i}',
      vacio: 'Todavía no hay casos cerrados. Vuelve cuando termine el primero.',
      sin_reto: 'Este día no tiene caso de {reto}.',
      anterior: 'Caso anterior',
      siguiente: 'Caso siguiente',
      indice: 'Todos los casos archivados',
      jugar_hoy: 'Juega el caso de hoy',
      ejemplos_titulo: 'Casos recientes del archivo',
      ver_dia: 'Ver el caso n.º {n}',
      meses: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
      fecha: '{d} de {mes} de {a}',
      mes: '{mes} de {a}',
      apartado_casos: 'Imágenes y ¿Dato o Bulo?',
      caja_indice: 'Todas las cajas terminadas y sus dos códigos están en una sola página.',
      caja_enlace: 'Ver el archivo de la caja fuerte',
      caja_h1: 'La caja fuerte: códigos anteriores',
      caja_intro: 'La caja fuerte guarda un código de cifras distintas. Cada intento da pistas: ● en su sitio, ◐ en otro sitio, ○ no está. Fácil y Normal comparten código de 4 cifras, con 12 y 8 intentos; Extremo tiene el suyo, de 5 cifras, con 6 intentos. Hay una caja al día desde el 12 de diciembre de 2026. Cada una se archiva a medianoche, hora de España (CET).',
      caja_vacia: 'Todavía no hay ninguna caja terminada. Se archivan a medianoche, hora de España (CET).',
      caja_tabla: 'Cajas terminadas',
      caja_col_n: 'Caja',
      caja_col_fecha: 'Fecha',
      caja_col_4: 'Fácil y Normal (4 cifras)',
      caja_col_5: 'Extremo (5 cifras)',
      caja_fila: 'n.º {n}',
      caja_jugar: 'Jugar a la caja de hoy',
      caja_volver: 'Volver al archivo de casos'
    },

    anuncios: {
      etiqueta: 'Publicidad'
    },

    noscript: {
      aviso: 'identifAI-it necesita JavaScript para funcionar. Actívalo en tu navegador para examinar las pruebas de hoy.'
    },

    no_encontrada: {
      titulo: 'Página no encontrada',
      texto: 'Este expediente no consta en nuestros archivos.',
      enlace: 'Volver al juego'
    }
  }
};

// Direcciones de las páginas del juego, relativas a la carpeta del idioma [D-172, D-176, D-187].
// Las dos guías están en RUTAS_GUIAS (herramientas/paginas.mjs), no aquí: el juego nunca las enlaza.
export const RUTAS = Object.freeze({
  en: Object.freeze({
    juego: '',
    sobre: 'about/',
    como_jugar: 'how-to-play/',
    metodo: 'how-we-pick-cases/',
    archivo: 'archive/',
    archivo_dia: 'archive/case-{n}/',
    archivo_caja: 'archive/safe/',
    preguntas: 'faq/',
    creditos: 'credits/',
    privacidad: 'privacy/',
    cookies: 'cookies/',
    contacto: 'contact/',
    aviso_legal: 'legal-notice/'
  }),
  es: Object.freeze({
    juego: '',
    sobre: 'sobre-el-juego/',
    como_jugar: 'como-jugar/',
    metodo: 'como-elegimos-los-casos/',
    archivo: 'archivo/',
    archivo_dia: 'archivo/caso-{n}/',
    archivo_caja: 'archivo/caja/',
    preguntas: 'preguntas-frecuentes/',
    creditos: 'creditos/',
    privacidad: 'privacidad/',
    cookies: 'cookies/',
    contacto: 'contacto/',
    aviso_legal: 'aviso-legal/'
  })
});
