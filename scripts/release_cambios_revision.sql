-- ============================================================================
-- fyo eventos · Script único de la revisión (junta 005 + 006 + 007 + 008)
-- Ejecutar en Supabase → SQL Editor, todo de una vez.
-- Se puede correr más de una vez sin romper nada (idempotente).
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 005 · Empresas por evento (fyo / Amauta / ambas) + participación de Amauta
-- ---------------------------------------------------------------------------

-- Empresas que participan del evento: ["fyo"], ["amauta"] o ["fyo","amauta"]
alter table public.eventos
  add column if not exists empresas jsonb not null default '[]'::jsonb;

-- Participación de Amauta (la de fyo sigue en `propuesta`)
alter table public.eventos
  add column if not exists propuesta_amauta text not null default '';

-- Completar empresas en los eventos ya cargados a partir de la categoría
update public.eventos
set empresas = case
  when primary_cat = 'amauta' and not (cats ? 'sector' or cats ? 'fyofoods' or cats ? 'fyocapital')
    then '["amauta"]'::jsonb
  when primary_cat = 'amauta' or cats ? 'amauta'
    then '["fyo","amauta"]'::jsonb
  else '["fyo"]'::jsonb
end
where empresas = '[]'::jsonb;

-- En los eventos solo de Amauta, la participación estaba en `propuesta`
update public.eventos
set propuesta_amauta = propuesta
where empresas = '["amauta"]'::jsonb
  and propuesta_amauta = ''
  and coalesce(propuesta, '') <> '';

-- ---------------------------------------------------------------------------
-- 006 · Tipos de participación y costos propios de Amauta
-- ---------------------------------------------------------------------------

alter table public.eventos
  add column if not exists participacion_amauta jsonb not null default '[]'::jsonb;

alter table public.eventos
  add column if not exists costo_detalle_amauta jsonb not null
    default '{"directos": {}, "indirectos": {}}'::jsonb;

-- ---------------------------------------------------------------------------
-- 007 · Subtipo del evento (Tipo / Localidad según la categoría)
-- ---------------------------------------------------------------------------

alter table public.eventos
  add column if not exists subtipo text not null default '';

-- ---------------------------------------------------------------------------
-- 008 · Contacto responsable de Amauta, separado del de fyo
-- ---------------------------------------------------------------------------

alter table public.eventos
  add column if not exists contacto_amauta jsonb not null
    default '{"nombre":"","email":""}'::jsonb;

-- Eventos solo de Amauta: su responsable estaba en "contacto". Se copia a la columna nueva.
update public.eventos
set contacto_amauta = contacto
where empresas ? 'amauta'
  and not (empresas ? 'fyo')
  and coalesce(contacto_amauta->>'nombre', '') = ''
  and coalesce(contacto_amauta->>'email', '') = ''
  and (coalesce(contacto->>'nombre', '') <> '' or coalesce(contacto->>'email', '') <> '');

commit;

-- ---------------------------------------------------------------------------
-- Verificación (opcional): debería devolver las 6 columnas nuevas
-- ---------------------------------------------------------------------------
select column_name, data_type
from information_schema.columns
where table_schema = 'public'
  and table_name = 'eventos'
  and column_name in (
    'empresas', 'propuesta_amauta', 'participacion_amauta',
    'costo_detalle_amauta', 'subtipo', 'contacto_amauta'
  )
order by column_name;
