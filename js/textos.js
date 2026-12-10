// Textos del juego, en dos idiomas con el mismo árbol de claves [D-155].
// en: inglés americano (en-US), voz de novela negra, tuteo (you).
// es: español de España, mismo tono, tuteo.
// Las claves con {x} son plantillas: las rellena el código que las usa.
// Los valores marcados como exactos en docs/especificacion/3-modulos.md no se cambian sin permiso.

export const TEXTOS = {
  en: {
    portada: {
      titulo: 'identifAI-it',
      lema: 'A daily game to spot AI-generated images and fake facts',
      idioma: 'Language',
      abrir: 'Open file',
      sello_ilustracion: 'AI?',
      etiqueta_caso: 'Case #{n}',
      caso_hoy: "Today's case:",
      caso_archivo: 'Archived case:',
      numero_caso: 'No. {n}',
      reto_imagenes: 'Images',
      reto_afirmaciones: 'Fact or Fake',
      estado_jugado: 'Filed · {aciertos}/5',
      estado_en_curso: 'In another tab',
      estado_sin_caso: 'No case today',
      estado_sin_caso_archivo: 'No case that day',
      modo_investigador: 'Investigator',
      modo_normal: 'Normal',
      modo_perro: 'Extreme',
      desc_investigador: 'No time limit',
      desc_normal: '3 seconds to examine',
      desc_perro: '1 second to examine',
      expediente_imagenes: 'CASE FILE · 01/02',
      expediente_afirmaciones: 'CASE FILE · 02/02',
      desc_reto_imagenes: 'Five photos. Spot the AI ones.',
      desc_reto_afirmaciones: 'Five claims. Spot the fakes.'
    },

    casos: {
      elegir: 'Play past cases',
      titulo: 'Case files',
      cerrar: 'Close',
      hoy: 'Today',
      estado_reto: '{reto}: {estado}',
      estado_jugado: '✓ {aciertos}/5',
      estado_sin_jugar: 'Not played',
      estado_en_curso: 'In progress',
      estado_sin_caso: 'No case',
      aviso: 'Case date: {fecha}',
      volver_hoy: 'Back to today',
      vacia: 'No earlier cases yet.',
      etiqueta_archivo: 'Case #{n} (archive)'
    },

    instrucciones: {
      volver: 'All case files',
      membrete: 'Briefing · Case #{n} · {tema}',
      membrete_archivo: 'Archive · Case #{n} · {tema}',
      frase_imagenes: 'Five photos. One call each: real or AI.',
      frase_afirmaciones: 'A true fact or a clever lie?',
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
      firma: 'One try per day. — The Chief',
      metodo: 'METHOD OF INVESTIGATION',
      reglas: 'HOUSE RULES',
      aviso_titulo: 'Stay on the case',
      ejemplo_etiqueta: 'EXHIBIT FOR TRAINING PURPOSES',
      ejemplo: 'Bronze is an alloy of copper and tin, used for tools long before iron.',
      pestana_imagenes: 'Case file 01 · Images',
      pestana_afirmaciones: 'Case file 02 · Fact or Fake',
      boton_empezar: 'Open the case'
    },

    cargando: {
      texto: 'Preparing the case evidence...'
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
      etiqueta_racha: 'Streak',
      etiqueta_mejor_racha: 'Best streak',
      siguiente_caso: 'Next case in',
      nuevo_caso: 'New case available',
      boton_nuevo_caso: 'Play',
      dijiste: 'You said {voto}',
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
      boton_reintentar: 'Retry'
    },

    avisos: {
      sin_guardar: 'This device\'s file is sealed. Today\'s attempt won\'t be recorded.',
      otra_pestana: 'This case is open in another tab. Finish the examination there.',
      previsualizacion: 'Preview of {fecha}: nothing gets saved.',
      prueba: 'Test mode · Day {n}: nothing gets saved.'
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
      texto_png: 'Can you beat it? {url}',
      descargado_copiado: 'Image downloaded and text copied',
      descargado: 'Image downloaded'
    },

    tarjeta: {
      caso: 'CASE No. {n} · {fecha}',
      caso_archivo: 'CASE No. {n} (ARCHIVE) · {fecha}',
      pestana_imagenes: 'FILE 01 · IMAGES · {modo} MODE',
      pestana_afirmaciones: 'FILE 02 · FACT OR FAKE',
      tema: 'THEME: {tema}',
      sello: 'CASE CLOSED',
      sello_pleno: 'PERFECT',
      nota: '{aciertos}/5',
      racha: 'STREAK · {racha} DAYS',
      racha_uno: 'STREAK · 1 DAY',
      racha_pleno: 'PERFECT · STREAK {racha} DAYS',
      racha_pleno_uno: 'PERFECT · STREAK 1 DAY',
      archivo: 'ARCHIVED CASE',
      archivo_pleno: 'PERFECT · ARCHIVED CASE',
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
      otro_idioma: 'Español'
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
      lema: 'Two cases a day: spot the AI images and the fake facts.',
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
      descripcion_juego: 'A daily game to spot AI-generated images and fake facts: five real-or-AI photos and five fact-or-fake claims. Free, no account.',
      titulo_archivo: 'Case archive',
      descripcion_archivo: 'Every closed case: five images with their answers and prompts, and five claims with their truth. New days join it every day.',
      titulo_dia: 'Case #{n} · {tema}: answers',
      descripcion_dia: 'The 5 images and the 5 claims of case #{n} ({tema}), with their answers, confessions and truths.',
      og_alt: 'identifAI-it: a daily case file with photos and claims to judge.'
    },

    archivo: {
      titulo_dia: 'Case #{n} · {tema}',
      alt_prueba: 'Exhibit {i}, case #{n}',
      intro_titulo: 'About this case',
      intro_1: 'Case #{n} is closed. It was the daily case for {fecha} and its theme was {tema}. The detectives of that day had two challenges: five images to judge as real photographs or AI-made pictures, and five one-sentence claims to judge as facts or fakes.',
      resumen_ia: 'AI-generated images: {k} of 5',
      resumen_falsas: 'Fake claims: {k} of 5',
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
      mes: '{mes} {a}'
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
      lema: 'Juego diario para identificar imágenes hechas con IA y detectar bulos',
      idioma: 'Idioma',
      abrir: 'Abrir expediente',
      sello_ilustracion: '¿IA?',
      etiqueta_caso: 'Caso n.º {n}',
      caso_hoy: 'Caso del día:',
      caso_archivo: 'Caso del archivo:',
      numero_caso: 'N.º {n}',
      reto_imagenes: 'Imágenes',
      reto_afirmaciones: '¿Dato o Bulo?',
      estado_jugado: 'Archivado · {aciertos}/5',
      estado_en_curso: 'En otra pestaña',
      estado_sin_caso: 'Sin caso hoy',
      estado_sin_caso_archivo: 'Sin caso ese día',
      modo_investigador: 'Investigador',
      modo_normal: 'Normal',
      modo_perro: 'Extremo',
      desc_investigador: 'Sin límite de tiempo',
      desc_normal: '3 segundos para examinar',
      desc_perro: '1 segundo para examinar',
      expediente_imagenes: 'EXPEDIENTE · 01/02',
      expediente_afirmaciones: 'EXPEDIENTE · 02/02',
      desc_reto_imagenes: 'Cinco fotos. Separa las reales de las generadas.',
      desc_reto_afirmaciones: 'Cinco afirmaciones. Separa el dato del bulo.'
    },

    casos: {
      elegir: 'Elegir casos anteriores',
      titulo: 'Casos',
      cerrar: 'Cerrar',
      hoy: 'Hoy',
      estado_reto: '{reto}: {estado}',
      estado_jugado: '✓ {aciertos}/5',
      estado_sin_jugar: 'Sin jugar',
      estado_en_curso: 'En curso',
      estado_sin_caso: 'Sin caso',
      aviso: 'Fecha del caso: {fecha}',
      volver_hoy: 'Volver a hoy',
      vacia: 'Aún no hay casos anteriores.',
      etiqueta_archivo: 'Caso n.º {n} (archivo)'
    },

    instrucciones: {
      volver: 'Todos los expedientes',
      membrete: 'Informe · Caso n.º {n} · {tema}',
      membrete_archivo: 'Archivo · Caso n.º {n} · {tema}',
      frase_imagenes: 'Cinco fotos. Decide cuáles son reales y cuáles hizo una máquina.',
      frase_afirmaciones: '¿Una verdad o una mentira ingeniosa?',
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
      firma: 'Un intento al día. — El Jefe',
      metodo: 'MÉTODO DE INVESTIGACIÓN',
      reglas: 'NORMAS DE LA CASA',
      aviso_titulo: 'No te muevas del caso',
      ejemplo_etiqueta: 'PRUEBA DE ENTRENAMIENTO',
      ejemplo: 'El bronce es una aleación de cobre y estaño. Se usó antes que el hierro.',
      pestana_imagenes: 'Expediente 01 · Imágenes',
      pestana_afirmaciones: 'Expediente 02 · ¿Dato o Bulo?',
      boton_empezar: 'Abrir el caso'
    },

    cargando: {
      texto: 'Preparando las pruebas del caso...'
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
      etiqueta_racha: 'Racha',
      etiqueta_mejor_racha: 'Mejor racha',
      siguiente_caso: 'Próximo caso en',
      nuevo_caso: 'Nuevo caso disponible',
      boton_nuevo_caso: 'Jugar',
      dijiste: 'Dijiste {voto}',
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
      boton_reintentar: 'Reintentar'
    },

    avisos: {
      sin_guardar: 'Expediente sellado en este equipo. El intento de hoy no se registrará.',
      otra_pestana: 'Este caso está abierto en otra pestaña. Termina el examen allí.',
      previsualizacion: 'Vista previa del {fecha}: no se guarda nada.',
      prueba: 'Modo prueba · Día {n}: no se guarda nada.'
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
      texto_png: '¿Puedes superarlo? {url}',
      descargado_copiado: 'Imagen descargada y texto copiado',
      descargado: 'Imagen descargada'
    },

    tarjeta: {
      caso: 'CASO N.º {n} · {fecha}',
      caso_archivo: 'CASO N.º {n} (ARCHIVO) · {fecha}',
      pestana_imagenes: 'EXP. 01 · IMÁGENES · MODO {modo}',
      pestana_afirmaciones: 'EXP. 02 · ¿DATO O BULO?',
      tema: 'TEMA: {tema}',
      sello: 'CASO CERRADO',
      sello_pleno: 'PLENO',
      nota: '{aciertos}/5',
      racha: 'RACHA · {racha} DÍAS',
      racha_uno: 'RACHA · 1 DÍA',
      racha_pleno: 'PLENO · RACHA {racha} DÍAS',
      racha_pleno_uno: 'PLENO · RACHA 1 DÍA',
      archivo: 'CASO DEL ARCHIVO',
      archivo_pleno: 'PLENO · CASO DEL ARCHIVO',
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
      otro_idioma: 'English'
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
      lema: 'Dos casos al día: caza las imágenes de IA y los bulos.',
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
      descripcion_juego: 'Juego diario para detectar imágenes de IA y bulos: cinco fotos reales o IA y cinco afirmaciones de dato o bulo. Gratis, sin cuentas.',
      titulo_archivo: 'Archivo de casos',
      descripcion_archivo: 'Todos los casos ya cerrados: cinco imágenes con sus respuestas y sus instrucciones, y cinco afirmaciones con su verdad. Cada día se suman más.',
      titulo_dia: 'Caso n.º {n} · {tema}: soluciones',
      descripcion_dia: 'Las 5 imágenes y las 5 afirmaciones del caso n.º {n} ({tema}), con sus respuestas, confesiones y verdades.',
      og_alt: 'identifAI-it: un expediente diario con fotos y afirmaciones que juzgar.'
    },

    archivo: {
      titulo_dia: 'Caso n.º {n} · {tema}',
      alt_prueba: 'Prueba {i} del caso n.º {n}',
      intro_titulo: 'Sobre este caso',
      intro_1: 'El caso n.º {n} está cerrado. Fue el caso diario del {fecha} y su tema fue {tema}. Los detectives de aquel día tuvieron dos retos: cinco imágenes que clasificar en fotografías reales y generadas por IA, y cinco afirmaciones de una frase que clasificar en datos y bulos.',
      resumen_ia: 'Imágenes generadas por IA: {k} de 5',
      resumen_falsas: 'Bulos: {k} de 5',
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
      mes: '{mes} de {a}'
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
    preguntas: 'preguntas-frecuentes/',
    creditos: 'creditos/',
    privacidad: 'privacidad/',
    cookies: 'cookies/',
    contacto: 'contacto/',
    aviso_legal: 'aviso-legal/'
  })
});
