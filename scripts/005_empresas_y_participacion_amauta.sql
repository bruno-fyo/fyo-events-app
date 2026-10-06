-- ============================================================================
-- fyo eventos — empresas por evento (fyo / Amauta / ambas)
-- Un mismo evento se carga una sola vez aunque participen las dos empresas.
-- Ejecutar en Supabase → SQL Editor. Idempotente.
-- ============================================================================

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
