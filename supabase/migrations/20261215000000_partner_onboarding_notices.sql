-- ════════════════════════════════════════════════════════════════════════
-- VARA Visit: avisos al partner por cada cambio de estado de su alta.
--
-- Cada vez que VARA verifica o rechaza identidad, referencias o entrevista, confirma la
-- certificación, suma una visita supervisada o activa/suspende al partner, queda un aviso.
-- El partner los ve en su portal; un cron los manda por email cuando está encendido
-- (PARTNER_NOTICES_EMAIL_ENABLED=1, ver src/app/api/partners/notices/cron/route.ts).
--
-- Los escriben solo los triggers (security definer). El partner lee y marca como leídos los suyos.
-- Idempotente. No toca datos existentes.
-- ════════════════════════════════════════════════════════════════════════

create table if not exists partner_onboarding_notices (
  id          uuid primary key default gen_random_uuid(),
  partner_id  uuid not null references visit_partners(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  kind        text not null,
  title       text not null,
  body        text not null,
  step        text,
  created_at  timestamptz not null default now(),
  read_at     timestamptz,
  emailed_at  timestamptz
);

create index if not exists partner_onboarding_notices_user_idx on partner_onboarding_notices (user_id, created_at desc);
create index if not exists partner_onboarding_notices_pending_email_idx on partner_onboarding_notices (created_at) where emailed_at is null;

alter table partner_onboarding_notices enable row level security;

drop policy if exists partner_notices_select_own on partner_onboarding_notices;
create policy partner_notices_select_own on partner_onboarding_notices
  for select to authenticated using (user_id = auth.uid());

-- Nadie escribe desde la API: solo los triggers de abajo. Marcar como leído va por RPC.
revoke insert, update, delete on partner_onboarding_notices from anon, authenticated;

create or replace function public.mark_partner_notices_read()
returns void language sql security definer set search_path = public, pg_catalog as $$
  update partner_onboarding_notices set read_at = now() where user_id = auth.uid() and read_at is null
$$;
revoke all on function public.mark_partner_notices_read() from public, anon;
grant execute on function public.mark_partner_notices_read() to authenticated;

create or replace function private.add_partner_notice(
  p_partner_id uuid, p_user_id uuid, p_kind text, p_step text, p_title text, p_body text
) returns void language sql security definer set search_path = public, pg_catalog as $$
  insert into partner_onboarding_notices (partner_id, user_id, kind, step, title, body)
  values (p_partner_id, p_user_id, p_kind, p_step, p_title, p_body)
$$;

/* Identidad, referencias, entrevista y visitas supervisadas. */
create or replace function private.partner_verifications_notice()
returns trigger language plpgsql security definer set search_path = public, pg_catalog as $$
declare
  o_identity text := case when tg_op = 'UPDATE' then old.identity_status::text end;
  o_refs text := case when tg_op = 'UPDATE' then old.reference_check_status::text end;
  o_interview text := case when tg_op = 'UPDATE' then old.interview_status::text end;
  o_supervised int := case when tg_op = 'UPDATE' then old.supervised_visits_completed else 0 end;
begin
  if new.identity_status::text is distinct from o_identity then
    if new.identity_status = 'VERIFIED' then
      perform private.add_partner_notice(new.partner_id, new.user_id, 'IDENTITY_VERIFIED', 'IDENTITY',
        'Tu identidad está verificada', 'Una persona de VARA verificó tu identidad. Seguís con las referencias y la entrevista.');
    elsif new.identity_status = 'REJECTED' then
      perform private.add_partner_notice(new.partner_id, new.user_id, 'IDENTITY_REJECTED', 'IDENTITY',
        'No pudimos verificar tu identidad', 'VARA te va a contactar para resolverlo.');
    end if;
  end if;

  if new.reference_check_status::text is distinct from o_refs then
    if new.reference_check_status = 'VERIFIED' then
      perform private.add_partner_notice(new.partner_id, new.user_id, 'REFERENCES_VERIFIED', 'REFERENCES',
        'Confirmamos tus referencias', 'Tus referencias están confirmadas.');
    elsif new.reference_check_status = 'REJECTED' then
      perform private.add_partner_notice(new.partner_id, new.user_id, 'REFERENCES_REJECTED', 'REFERENCES',
        'No pudimos confirmar tus referencias', 'Entrá a tu alta y cargá otras referencias.');
    end if;
  end if;

  if new.interview_status::text is distinct from o_interview then
    if new.interview_status = 'IN_REVIEW' then
      perform private.add_partner_notice(new.partner_id, new.user_id, 'INTERVIEW_SCHEDULED', 'INTERVIEW',
        'Tu entrevista está agendada', 'VARA te contacta con el día y la hora.');
    elsif new.interview_status = 'VERIFIED' then
      perform private.add_partner_notice(new.partner_id, new.user_id, 'INTERVIEW_VERIFIED', 'INTERVIEW',
        'Aprobaste la entrevista', 'Si todavía no la hiciste, seguís con la capacitación.');
    elsif new.interview_status = 'REJECTED' then
      perform private.add_partner_notice(new.partner_id, new.user_id, 'INTERVIEW_REJECTED', 'INTERVIEW',
        'La entrevista no fue aprobada', 'Gracias por tu tiempo. Si querés más detalle, escribile a soporte de VARA.');
    end if;
  end if;

  if coalesce(new.supervised_visits_completed, 0) > coalesce(o_supervised, 0) then
    perform private.add_partner_notice(new.partner_id, new.user_id, 'SUPERVISED_VISIT', 'SUPERVISED_VISITS',
      'Sumaste una visita supervisada',
      format('Llevás %s de 3 visitas supervisadas.', least(new.supervised_visits_completed, 3)));
  end if;
  return new;
end $$;

drop trigger if exists partner_verifications_notice on partner_verifications;
create trigger partner_verifications_notice after insert or update on partner_verifications
  for each row execute function private.partner_verifications_notice();

/* Capacitación: examen aprobado (espera confirmación) y certificación. */
create or replace function private.partner_training_notice()
returns trigger language plpgsql security definer set search_path = public, pg_catalog as $$
begin
  if new.certification_status is not distinct from old.certification_status then return new; end if;
  if new.certification_status = 'QUIZ_PENDING' then
    perform private.add_partner_notice(new.partner_id, new.user_id, 'QUIZ_PASSED', 'TRAINING',
      'Aprobaste el examen', 'VARA tiene que confirmar tu certificación. Te avisamos cuando esté.');
  elsif new.certification_status = 'CERTIFIED' then
    perform private.add_partner_notice(new.partner_id, new.user_id, 'CERTIFIED', 'TRAINING',
      'Tu capacitación está certificada', 'El último paso son tus primeras visitas acompañadas. Las coordina VARA.');
  end if;
  return new;
end $$;

drop trigger if exists partner_training_notice on partner_training;
create trigger partner_training_notice after update of certification_status on partner_training
  for each row execute function private.partner_training_notice();

/* Activación y suspensión. La pausa propia no avisa: la hizo el partner. */
create or replace function private.visit_partners_status_notice()
returns trigger language plpgsql security definer set search_path = public, pg_catalog as $$
begin
  if new.status is not distinct from old.status then return new; end if;
  if new.status = 'ACTIVE' and old.status in ('DRAFT', 'PENDING_APPROVAL') then
    perform private.add_partner_notice(new.id, new.user_id, 'ACTIVATED', null,
      'Ya podés recibir visitas', 'Tu alta está completa. Las visitas que te pidan te aparecen en el portal.');
  elsif new.status = 'SUSPENDED' then
    perform private.add_partner_notice(new.id, new.user_id, 'SUSPENDED', null,
      'Tu cuenta está en revisión', 'Mientras dure la revisión no se te asignan visitas. Soporte de VARA te va a contactar.');
  end if;
  return new;
end $$;

drop trigger if exists visit_partners_status_notice on visit_partners;
create trigger visit_partners_status_notice after update of status on visit_partners
  for each row execute function private.visit_partners_status_notice();

notify pgrst, 'reload schema';
