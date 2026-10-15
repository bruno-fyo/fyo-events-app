-- Encuesta de feedback de colaboradores: envíos (un link único por persona) y respuestas.
-- Idempotente: se puede correr más de una vez sin romper nada.

create table if not exists public.feedback_envios (
  id bigserial primary key,
  evento_id integer not null references public.eventos(id) on delete cascade,
  email text not null,
  token text not null unique,
  enviado_por text not null default '',
  enviado_at timestamptz not null default now(),
  recordatorio_at timestamptz,
  respondido_at timestamptz,
  unique (evento_id, email)
);

create index if not exists feedback_envios_evento_idx on public.feedback_envios (evento_id);

create table if not exists public.feedback_respuestas (
  id bigserial primary key,
  envio_id bigint not null unique references public.feedback_envios(id) on delete cascade,
  evento_id integer not null references public.eventos(id) on delete cascade,
  email text not null,
  calificacion smallint not null check (calificacion between 1 and 5),
  sin_clientes boolean not null default false,
  contactos jsonb not null default '[]'::jsonb,
  comentario text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists feedback_respuestas_evento_idx on public.feedback_respuestas (evento_id);

-- Solo la app (service_role) accede: RLS activo y sin políticas para anon/authenticated.
alter table public.feedback_envios enable row level security;
alter table public.feedback_respuestas enable row level security;

notify pgrst, 'reload schema';
