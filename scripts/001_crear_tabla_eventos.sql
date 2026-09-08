-- ============================================================================
-- fyo eventos — creación de la tabla en una base Supabase vacía
-- Ejecutar en Supabase → SQL Editor (o vía psql con la connection string).
-- Idempotente: se puede correr más de una vez sin romper nada.
-- ============================================================================

create table if not exists public.eventos (
  id                    bigint generated always as identity primary key,
  nombre                text        not null,
  nombre_corto          text,
  fecha                 text        not null default '',
  fecha_inicio          date,
  fecha_fin             date,
  -- Cronograma día por día: [{ fecha, horaInicio, horaFin }]
  dias                  jsonb       not null default '[]'::jsonb,
  mes                   text        not null default '',
  ejercicio             text        not null default '25-26',
  -- Ejercicio al que se imputan los costos (24-25 / 25-26 / 26-27)
  ejercicio_costos      text        not null default '',
  horario               text        not null default '',
  hora_inicio           text        not null default '',
  hora_fin              text        not null default '',
  ubicacion             text        not null default '',
  tipo_accion           text        not null default '',
  participacion         jsonb       not null default '[]'::jsonb,
  costo_total           bigint      not null default 0,
  costo_directo         bigint      not null default 0,
  costo_indirecto       bigint      not null default 0,
  -- histórico, dormido en la base (ya no se usa en la UI)
  costo_2324            bigint      not null default 0,
  costo_2526            bigint      not null default 0,
  -- Detalle línea por línea: { directos: {clave: monto}, indirectos: {...} }
  costo_detalle         jsonb       not null default '{"directos":{},"indirectos":{}}'::jsonb,
  web                   text        not null default '',
  estado                text        not null default 'planned',
  cats                  jsonb       not null default '[]'::jsonb,
  primary_cat           text        not null default '',
  descripcion           text        not null default '',
  propuesta             text        not null default '',
  perfil_asistentes     text        not null default '',
  auspiciantes          text        not null default '',
  contacto              jsonb       not null default '{"nombre":"","email":""}'::jsonb,
  outlook_link          text        not null default '',
  forms_link            text        not null default '',
  sp_link               text        not null default '',
  power_bi_link         text        not null default '',
  leads                 jsonb       not null default '[]'::jsonb,
  encuestas_respuestas  jsonb       not null default '[]'::jsonb,
  orden                 integer     not null default 0,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

-- Índices para los filtros y ordenamientos más usados en la app.
create index if not exists eventos_ejercicio_idx        on public.eventos (ejercicio);
create index if not exists eventos_ejercicio_costos_idx  on public.eventos (ejercicio_costos);
create index if not exists eventos_mes_idx               on public.eventos (mes);
create index if not exists eventos_estado_idx            on public.eventos (estado);
create index if not exists eventos_primary_cat_idx       on public.eventos (primary_cat);
create index if not exists eventos_orden_idx             on public.eventos (orden);

-- ----------------------------------------------------------------------------
-- updated_at automático en cada UPDATE
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists eventos_set_updated_at on public.eventos;
create trigger eventos_set_updated_at
  before update on public.eventos
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Row Level Security
-- La app se conecta por connection string directa (rol con privilegios), que
-- IGNORA RLS: la app sigue funcionando. Activamos RLS SIN políticas para que
-- la API pública (PostgREST con anon/authenticated) quede cerrada por defecto.
-- Si más adelante querés exponer datos vía la API de Supabase, agregá políticas.
-- ----------------------------------------------------------------------------
alter table public.eventos enable row level security;
