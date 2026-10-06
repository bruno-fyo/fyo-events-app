-- 006 · Tipos de participación y costos propios de Amauta en un mismo evento.
-- Correr DESPUÉS del 005. Se puede correr más de una vez sin romper nada.
--
-- Los eventos que ya existen no se tocan: si un evento es solo de Amauta,
-- el sitio sigue leyendo sus tipos y costos de las columnas de siempre
-- (participacion / costo_detalle) hasta que se edite y se guarde de nuevo.

alter table public.eventos
  add column if not exists participacion_amauta jsonb not null default '[]'::jsonb;

alter table public.eventos
  add column if not exists costo_detalle_amauta jsonb not null
    default '{"directos": {}, "indirectos": {}}'::jsonb;
