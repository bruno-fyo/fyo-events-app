-- Provincia del evento (se usa para filtrar los eventos de Amauta).
ALTER TABLE eventos ADD COLUMN IF NOT EXISTS provincia text NOT NULL DEFAULT '';
