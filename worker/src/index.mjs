// Entrada del Worker: toda la lógica está en manejador.mjs (probada con un D1 falso).
import { crearManejador } from './manejador.mjs';

export default {
  fetch(request, env) {
    return crearManejador(env).fetch(request);
  },
  scheduled(_evento, env, ctx) {
    ctx.waitUntil(crearManejador(env).scheduled());
  }
};
