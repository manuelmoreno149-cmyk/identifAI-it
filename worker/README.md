# Servicio de estadísticas

Cloudflare Worker + D1 que calcula el porcentaje de jugadores de cada juego (spec 21.13). No guarda la IP, no usa cookies y no tiene ningún dato de los casos.
Se despliega con `npx wrangler@4` (sin dependencias en el repositorio). Guion completo: `docs/especificacion/21-mensaje-v2.md`, apartado 21.18.

```
npx wrangler@4 login
npx wrangler@4 d1 create identifaiit-estadisticas        # copia el database_id en wrangler.toml (sustituye PENDIENTE)
npm run estadisticas:esquema                              # crea las tablas (worker/schema.sql)
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
npx wrangler@4 secret put SAL --config worker/wrangler.toml   # pega la cadena; nunca va al repositorio
npm run estadisticas:desplegar                            # imprime la URL de workers.dev
```

Después se pone esa URL en `URL_ESTADISTICAS` de `js/estadisticas.js` y se ejecutan `npm run paginas` y `npm run creditos`.
Hasta entonces (`URL_ESTADISTICAS = null`) el juego no envía ni pide nada.

Rutas: `POST /v1/resultado`, `GET /v1/percentil`, `GET /v1/salud`. Pruebas sin red: `node --test tests/worker.test.mjs`.
