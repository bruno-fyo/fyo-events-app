-- 007 · Subtipo del evento (Tipo / Localidad según la categoría).
-- Se usa en los filtros de Eventos propios, Talleres, Jornadas Junior y
-- Capacitaciones especiales. Correr DESPUÉS del 006. Se puede correr más de
-- una vez sin romper nada.
--
-- Los talleres viejos sin localidad cargada se siguen filtrando por su
-- ubicación, así que no hace falta completar datos a mano.

alter table public.eventos
  add column if not exists subtipo text not null default '';
