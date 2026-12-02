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

revoke all on user_guided_journey from anon;
grant select, insert, update, delete on user_guided_journey to authenticated;

notify pgrst, 'reload schema';
