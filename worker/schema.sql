-- Esquema de D1 del servicio de estadísticas (spec 21.13.1). Sin IP, agente de usuario, idioma, país ni hora exacta.
CREATE TABLE IF NOT EXISTS envios (
  huella TEXT PRIMARY KEY,        -- SHA-256 (hex, 32 car.) de SAL|dispositivo|juego|fecha
  fecha  TEXT NOT NULL,           -- AAAA-MM-DD (Madrid)
  modo   TEXT NOT NULL,           -- '-' si el juego no tiene modos
  valor  INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS envios_fecha ON envios (fecha);

CREATE TABLE IF NOT EXISTS histogramas (
  juego   TEXT NOT NULL,
  fecha   TEXT NOT NULL,
  modo    TEXT NOT NULL,
  conteos TEXT NOT NULL,          -- JSON: lista de max+1 enteros; conteos[v] = partidas con valor v
  PRIMARY KEY (juego, fecha, modo)
) WITHOUT ROWID;
