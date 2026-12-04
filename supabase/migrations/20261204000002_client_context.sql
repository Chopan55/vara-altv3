-- VARA · Situación de la persona en cada operación («Mi situación»).
--
-- Para qué: el asistente aconseja mejor si sabe POR QUÉ la persona compra o vende, qué le duele
-- hoy, qué quiere lograr, con quién vive y qué le gusta. Todo es opcional y lo completa ella.
-- Es una tabla nueva y aditiva: no toca ninguna otra. Si todavía no existe en la base, la app
-- sigue funcionando sin esta información (el asistente simplemente no la tiene).
--
-- Seguridad: solo la dueña de la operación lee y escribe su fila (RLS). Son datos personales
-- (familia, motivos): nunca se cruzan entre personas ni se muestran a partners o administración.

create table if not exists operation_client_context (
  operation_id  uuid primary key references operations(id) on delete cascade,
  user_id       uuid not null references auth.users(id) on delete cascade,
  motivo        text check (motivo is null or char_length(motivo) <= 40),
  dolor         text check (dolor is null or char_length(dolor) <= 400),
  objetivo      text check (objetivo is null or char_length(objetivo) <= 400),
  familia       text check (familia is null or char_length(familia) <= 400),
  urgencia      text check (urgencia is null or char_length(urgencia) <= 40),
  gustos        text[] not null default '{}' check (cardinality(gustos) <= 20),
  notas         text check (notas is null or char_length(notas) <= 600),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

drop trigger if exists operation_client_context_updated_at on operation_client_context;
create trigger operation_client_context_updated_at before update on operation_client_context
  for each row execute function set_updated_at();

alter table operation_client_context enable row level security;

drop policy if exists "operation_client_context_own" on operation_client_context;
create policy "operation_client_context_own" on operation_client_context
  for all
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (select 1 from operations o where o.id = operation_id and o.user_id = auth.uid())
  );

revoke all on operation_client_context from anon;
grant select, insert, update, delete on operation_client_context to authenticated;
-- Supabase da por defecto más permisos de los necesarios (truncate, references, trigger): se recortan.
revoke truncate, references, trigger on operation_client_context from authenticated, anon;
