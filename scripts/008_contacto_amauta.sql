-- 008: contacto responsable de Amauta, separado del de fyo.
-- Se puede correr más de una vez.

ALTER TABLE eventos
  ADD COLUMN IF NOT EXISTS contacto_amauta jsonb NOT NULL DEFAULT '{"nombre":"","email":""}'::jsonb;

-- Eventos solo de Amauta: su responsable estaba en "contacto". Se copia a la columna nueva.
UPDATE eventos
SET contacto_amauta = contacto
WHERE NOT ('fyo' = ANY (empresas))
  AND 'amauta' = ANY (empresas)
  AND (contacto_amauta->>'nombre' = '' AND contacto_amauta->>'email' = '')
  AND (coalesce(contacto->>'nombre', '') <> '' OR coalesce(contacto->>'email', '') <> '');
