-- Links de comunicación por empresa (placas, flyers, redes sociales, prensa).
-- Idempotente: se puede correr más de una vez.
alter table public.eventos
  add column if not exists comunicaciones jsonb not null default
    '{"fyo":{"placas":"","flyers":"","redes":"","prensa":""},"amauta":{"placas":"","flyers":"","redes":"","prensa":""}}'::jsonb;

-- Refresca la caché de esquema de PostgREST para que la API REST vea la columna.
notify pgrst, 'reload schema';
