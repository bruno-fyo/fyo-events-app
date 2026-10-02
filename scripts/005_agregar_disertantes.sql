-- Agrega el campo "Disertantes" (usado en webinars). Idempotente.
alter table public.eventos
  add column if not exists disertantes text not null default '';
