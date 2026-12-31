-- Dos pasos nuevos del embudo: guardó la propiedad y tocó «seguir la compra» (camino a la cuenta).
-- NO APLICAR EN PRODUCCIÓN sin OK de Pancho. Hasta aplicarla, la base rechaza esos dos pasos y la web sigue igual.
-- No borra ni cambia datos. Se puede correr más de una vez.
begin;
alter table public.funnel_events drop constraint if exists funnel_events_name_check;
alter table public.funnel_events
  add constraint funnel_events_name_check check (name in (
    'visit', 'analyze_start', 'analyze_done', 'share', 'shared_view',
    'operation_created', 'invite_sent', 'plan_viewed', 'plan_selected_simulation',
    'property_saved', 'follow_started'));
commit;
