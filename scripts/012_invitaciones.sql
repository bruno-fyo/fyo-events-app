-- Historial de mails "Invitación a clientes" por evento y marca.
-- Guarda destinatarios, la tabla de confirmados enviada (para marcar los NUEVOS
-- en la próxima actualización) y el id del mail para responder en el mismo hilo.
-- Idempotente: se puede correr más de una vez.

create table if not exists public.invitaciones_envios (
  id bigint generated always as identity primary key,
  evento_id bigint not null,
  marca text not null check (marca in ('fyo', 'amauta')),
  tipo text not null check (tipo in ('primer', 'actualizacion', 'confirmados')),
  para text[] not null default '{}',
  cc text[] not null default '{}',
  confirmados jsonb not null default '[]'::jsonb,
  asunto text,
  internet_message_id text,
  conversation_id text,
  enviado_por text not null,
  enviado_at timestamptz not null default now()
);

-- Responsable comercial del taller (se carga a mano en cada envío).
alter table public.invitaciones_envios add column if not exists responsable_comercial text;

-- Envío final "Confirmados" (por si la tabla ya existía con el check viejo).
alter table public.invitaciones_envios drop constraint if exists invitaciones_envios_tipo_check;
alter table public.invitaciones_envios
  add constraint invitaciones_envios_tipo_check check (tipo in ('primer', 'actualizacion', 'confirmados'));

create index if not exists invitaciones_envios_evento_idx
  on public.invitaciones_envios (evento_id, marca, enviado_at desc);

-- Solo la usa el servidor con la service role; sin policies nadie más la lee.
alter table public.invitaciones_envios enable row level security;
