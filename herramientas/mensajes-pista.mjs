// Mensaje interceptado: pista «Zona de búsqueda» (spec 21.3.2) [D-416]. Puro: sin disco ni red. Nada de aquí se imprime:
// el centro de una pista revela el idioma aproximado.
import { destinoGeodesico, distanciaKm, pistaCorresponde, PISTA_DESPLAZAMIENTO_MAX_KM, PISTA_RADIO_KM, redondearPunto } from '../js/mensaje.js';
import { azarDe } from './mensajes-azar.mjs';

// Centro de la pista de un mensaje real: el origen (centro del primer círculo de la ficha, Glottolog) desplazado con rumbo
// uniforme y distancia `1200 · √u` km (uniforme sobre el disco: con `1200 · u` el origen quedaría casi siempre cerca del
// centro y la pista diría demasiado). 2 decimales. `semilla` = semilla privada de la propuesta; `i` = posición (0 a 4).
export function calcularPista(ficha, { semilla, n, i }) {
  if (ficha?.t !== 0 || !Array.isArray(ficha.c) || ficha.c.length < 1) throw new Error(`El mensaje ${n}.${i + 1} no tiene origen para la pista.`);
  const origen = { lat: ficha.c[0][0], lon: ficha.c[0][1] };
  const azar = azarDe(`${semilla}|${n}|${i}|pista`);
  const rumbo = 360 * azar();
  const km = PISTA_DESPLAZAMIENTO_MAX_KM * Math.sqrt(azar());
  const centro = redondearPunto(destinoGeodesico(origen, rumbo, km));
  const pista = { v: 1, c: [centro.lat, centro.lon], r: PISTA_RADIO_KM };
  if (!(distanciaKm(centro, origen) <= PISTA_DESPLAZAMIENTO_MAX_KM + 1) || !pistaCorresponde(pista, ficha)) {
    throw new Error(`La pista del mensaje ${n}.${i + 1} no contiene su origen (error de la herramienta).`);
  }
  return pista;
}

// Desplazamiento origen-centro en km (para la página de revisión).
export const desplazamientoKm = (pista, ficha) => distanciaKm({ lat: pista.c[0], lon: pista.c[1] }, { lat: ficha.c[0][0], lon: ficha.c[0][1] });
