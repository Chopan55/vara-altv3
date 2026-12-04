-- El examen lo corrige la base. ETAPA 2 de 2: correr DESPUÉS de desplegar la app que usa partner_submit_quiz
-- (20261204000000_partner_quiz_server.sql). Con la app vieja en producción, esta guarda rechazaría su escritura directa.
--
-- 1) El partner ya no escribe puntaje, intentos ni QUIZ_PENDING/FAILED por su cuenta.
-- 2) El partner ya no puede BORRAR su fila de capacitación: borrar y recrear reiniciaba los intentos.
--    (El borrado en cascada al eliminar un partner o una cuenta no pasa por RLS y sigue funcionando.)
-- Idempotente. No cambia datos existentes.

create or replace function private.partner_training_guard()
returns trigger language plpgsql as $$
begin
  if not private.is_external() or is_admin() then return new; end if;

  if not private.partner_owned_by(new.partner_id, auth.uid()) then
    perform private.deny('partner_training: el partner no es tuyo');
  end if;

  if tg_op = 'INSERT' then
    new.certification_status := 'NOT_STARTED';
    new.quiz_score := null;
    new.quiz_attempts := 0;
    new.certification_date := null;
    new.expiration_date := null;
    return new;
  end if;

  if new.partner_id is distinct from old.partner_id or new.user_id is distinct from old.user_id then
    perform private.deny('partner_training: claves inmutables');
  end if;
  if new.certification_date is distinct from old.certification_date
     or new.expiration_date is distinct from old.expiration_date then
    perform private.deny('La fecha de certificación la fija VARA');
  end if;
  if new.quiz_score is distinct from old.quiz_score
     or new.quiz_attempts is distinct from old.quiz_attempts then
    perform private.deny('El examen lo corrige VARA');
  end if;
  -- El partner puede avanzar, nunca aprobarse, fallarse, certificarse ni vencerse a sí mismo.
  if new.certification_status is distinct from old.certification_status
     and new.certification_status in ('CERTIFIED', 'EXPIRED') then
    perform private.deny('Certificar es decisión de VARA');
  end if;
  if new.certification_status is distinct from old.certification_status
     and new.certification_status in ('QUIZ_PENDING', 'FAILED') then
    perform private.deny('El examen lo corrige VARA');
  end if;
  if old.certification_status in ('CERTIFIED', 'EXPIRED')
     and new.certification_status is distinct from old.certification_status then
    perform private.deny('Una certificación vigente no la baja el partner');
  end if;
  return new;
end $$;

notify pgrst, 'reload schema';

drop policy if exists "partner_training_own" on partner_training;
drop policy if exists "partner_training_select" on partner_training;
drop policy if exists "partner_training_insert" on partner_training;
drop policy if exists "partner_training_update" on partner_training;
drop policy if exists "partner_training_admin_delete" on partner_training;

create policy "partner_training_select" on partner_training
  for select using (user_id = auth.uid() or is_admin());
create policy "partner_training_insert" on partner_training
  for insert with check (user_id = auth.uid() or is_admin());
create policy "partner_training_update" on partner_training
  for update using (user_id = auth.uid() or is_admin())
  with check (user_id = auth.uid() or is_admin());
create policy "partner_training_admin_delete" on partner_training
  for delete using (is_admin());

notify pgrst, 'reload schema';
