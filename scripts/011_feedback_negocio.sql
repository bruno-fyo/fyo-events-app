-- Pregunta opcional "¿Realizaste algún negocio en el marco del evento?" en la encuesta de feedback.
-- Idempotente: se puede correr más de una vez sin romper nada.

alter table public.feedback_respuestas
  add column if not exists negocio text not null default '';

notify pgrst, 'reload schema';
