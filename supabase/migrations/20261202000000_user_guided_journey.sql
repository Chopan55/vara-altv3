-- Avance del recorrido guiado, por persona.
--
-- Hasta ahora vivía solo en el navegador: al cambiar de celular a computadora se perdía, y en un
-- navegador compartido lo podía heredar otra persona. Con esta tabla el avance acompaña a la
-- cuenta. Una fila por persona; cada una ve y cambia SOLO la suya.
-- El código funciona igual si esta tabla todavía no existe (sigue usando el navegador), así que
-- correr este SQL no tiene apuro ni orden.

create table if not exists user_guided_journey (
  user_id    uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  state      jsonb not null check (jsonb_typeof(state) = 'object' and pg_column_size(state) <= 4000),
  updated_at timestamptz not null default now()
);

alter table user_guided_journey enable row level security;

drop policy if exists "user_guided_journey_own" on user_guided_journey;
create policy "user_guided_journey_own" on user_guided_journey
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Supabase da por defecto TODOS los permisos a «authenticated» en tablas nuevas (incluido TRUNCATE, que se saltea RLS):
-- se quitan todos y se devuelven solo los cuatro que la app necesita.
revoke all on user_guided_journey from public, anon, authenticated;
grant select, insert, update, delete on user_guided_journey to authenticated;

-- El servidor decide la fecha de guardado y descarta una escritura más vieja que la que ya hay
-- (por ejemplo, otra pestaña con el avance desactualizado): nunca se pisa un avance nuevo con uno viejo.
create or replace function user_guided_journey_guard() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  old_ts numeric := 0;
  new_ts numeric := 0;
begin
  begin old_ts := coalesce((old.state ->> 'updatedAt')::numeric, 0); exception when others then old_ts := 0; end;
  begin new_ts := coalesce((new.state ->> 'updatedAt')::numeric, 0); exception when others then new_ts := 0; end;
  if new_ts < old_ts then
    return old;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists user_guided_journey_guard on user_guided_journey;
create trigger user_guided_journey_guard
  before update on user_guided_journey
  for each row execute function user_guided_journey_guard();

notify pgrst, 'reload schema';
