-- Cambios pendientes de la encuesta de feedback:
--   1. Pregunta opcional "¿Realizaste algún negocio en el marco del evento?"
--   2. Campo opcional de fotos y videos + bucket privado donde se guardan.
-- Idempotente: se puede correr más de una vez sin romper nada.

alter table public.feedback_respuestas
  add column if not exists negocio text not null default '';

alter table public.feedback_respuestas
  add column if not exists archivos jsonb not null default '[]'::jsonb;

-- Bucket privado: se sube y se lee solo con URLs firmadas generadas por el servidor.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('feedback-media', 'feedback-media', false, 52428800, array['image/*', 'video/*'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

notify pgrst, 'reload schema';
