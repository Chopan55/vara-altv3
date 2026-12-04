-- Avisos que la persona suma para comparar («Sumar un aviso parecido»).
--
-- Hasta ahora vivían solo en el navegador. Con esta tabla pasan a la cuenta al
-- iniciar sesión y se ven desde otros dispositivos. Cada persona ve y cambia
-- SOLO sus filas. El código funciona igual si esta tabla todavía no existe
-- (sigue usando el navegador), así que correr este SQL no tiene apuro ni orden.

create table if not exists user_comparables (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  listing_id text not null check (char_length(listing_id) <= 200),
  listing    jsonb not null check (jsonb_typeof(listing) = 'object' and pg_column_size(listing) <= 20000),
  created_at timestamptz not null default now(),
  unique (user_id, listing_id)
);

create index if not exists user_comparables_user_idx on user_comparables (user_id, created_at desc);

alter table user_comparables enable row level security;

drop policy if exists "user_comparables_own" on user_comparables;
create policy "user_comparables_own" on user_comparables
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

revoke all on user_comparables from anon;
grant select, insert, update, delete on user_comparables to authenticated;

notify pgrst, 'reload schema';
