-- Eliminar una cuenta no puede quedar trabado porque esa persona revisó algo.
--
-- Tres columnas `reviewed_by` apuntaban a auth.users SIN ON DELETE: si un admin que revisó verificaciones o
-- incidentes se elimina, Postgres rechaza el borrado del usuario. Pasan a ON DELETE SET NULL (la revisión se
-- conserva, sin quién la hizo). Idempotente; solo toca columnas llamadas reviewed_by que apunten a auth.users.

do $$
declare r record;
begin
  for r in
    select c.conname, c.conrelid::regclass as tbl
      from pg_constraint c
      join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
     where c.contype = 'f'
       and c.confrelid = 'auth.users'::regclass
       and a.attname = 'reviewed_by'
       and c.confdeltype <> 'n'
       and c.connamespace = 'public'::regnamespace
  loop
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
    execute format('alter table %s add constraint %I foreign key (reviewed_by) references auth.users(id) on delete set null', r.tbl, r.conname);
  end loop;
end $$;
