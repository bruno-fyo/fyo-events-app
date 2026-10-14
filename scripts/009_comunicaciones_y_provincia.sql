-- Cambios pendientes en la tabla de eventos.
-- Idempotente: se puede correr más de una vez sin romper nada.

-- 1) Material de difusión por empresa: un link a la carpeta de OneDrive / SharePoint.
alter table public.eventos
  add column if not exists comunicaciones jsonb not null default
    '{"fyo":{"carpeta":""},"amauta":{"carpeta":""}}'::jsonb;

-- 2) Provincia del evento (se usa para filtrar los eventos de Amauta).
alter table public.eventos
  add column if not exists provincia text not null default '';

-- Refresca la caché de esquema de la API REST para que vea las columnas nuevas.
notify pgrst, 'reload schema';
