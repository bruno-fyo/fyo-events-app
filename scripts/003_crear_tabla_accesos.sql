-- Accesos por email al Sitio de Eventos.
-- El administrador principal (jmontechiano@fyo.com) está fijo en el código y
-- no necesita fila. Niveles:
--   costos    → ve los costos de cada evento y la comparativa de costos
--   marketing → lo anterior + "Administrar datos" + "Generar agenda del mes"
-- Correr una vez en el SQL Editor de la Supabase corporativa (idempotente).

create table if not exists public.accesos_usuarios (
  email        text primary key check (email = lower(email)),
  nivel        text not null check (nivel in ('costos', 'marketing')),
  agregado_por text,
  created_at   timestamptz not null default now()
);

-- La app accede solo desde el servidor con service_role (que bypasea RLS).
-- Dejamos RLS activo y sin políticas: anon/authenticated no pueden leer ni escribir.
alter table public.accesos_usuarios enable row level security;

notify pgrst, 'reload schema';
