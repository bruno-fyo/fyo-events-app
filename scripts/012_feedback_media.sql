-- Campo opcional de fotos y videos en la encuesta de feedback.
-- Idempotente: se puede correr más de una vez sin romper nada.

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
