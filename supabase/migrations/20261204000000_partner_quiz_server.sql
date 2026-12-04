-- El examen de certificación del Visit Partner lo corrige la base, no el navegador. ETAPA 1 de 2 (aditiva).
--
-- Antes el navegador calculaba el puntaje y mandaba «aprobé» + el puntaje: un partner podía mandar
-- aprobado con 0 %, o reiniciar sus intentos. Esta etapa agrega, sin romper la app vigente:
--   1) la clave de respuestas y la lista de módulos en el esquema `private` (el navegador no las lee);
--   2) `partner_submit_quiz`, que corrige, aplica el máximo de intentos y fija el estado.
-- ETAPA 2 (20261204000001_partner_quiz_guard.sql): se corre DESPUÉS de desplegar la app que llama a la función;
-- recién ahí la base rechaza que el partner escriba el resultado por su cuenta.
-- La clave debe coincidir con QUIZ_QUESTIONS / TRAINING_MODULES de src/data/visitTraining.ts: un test lo comprueba.
-- Constantes espejadas de src/types/varaVisit.ts: QUIZ_PASSING_SCORE = 0.85, MAX_QUIZ_ATTEMPTS = 3.
-- Idempotente. No cambia datos existentes.

create table if not exists private.partner_quiz_key (
  question_id   text primary key,
  correct_index int  not null check (correct_index >= 0)
);

create table if not exists private.partner_training_modules (
  module_id text primary key
);

revoke all on private.partner_quiz_key from public, anon, authenticated;
revoke all on private.partner_training_modules from public, anon, authenticated;

insert into private.partner_quiz_key (question_id, correct_index) values
  ('q01', 1),
  ('q02', 2),
  ('q03', 2),
  ('q04', 1),
  ('q05', 2),
  ('q06', 1),
  ('q07', 1),
  ('q08', 2),
  ('q09', 1),
  ('q10', 2),
  ('q11', 2),
  ('q12', 1),
  ('q13', 2),
  ('q14', 1),
  ('q15', 2),
  ('q16', 2),
  ('q17', 2),
  ('q18', 1),
  ('q19', 2),
  ('q20', 1)
on conflict (question_id) do update set correct_index = excluded.correct_index;

insert into private.partner_training_modules (module_id) values
  ('seguridad'),
  ('acceso'),
  ('conducta'),
  ('privacidad'),
  ('promesas'),
  ('recibir'),
  ('checklist'),
  ('visit-mode'),
  ('llaves'),
  ('observaciones'),
  ('incidentes'),
  ('checkout')
on conflict (module_id) do nothing;

create or replace function public.partner_submit_quiz(p_partner_id uuid, p_answers jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  t         partner_training%rowtype;
  v_total   int;
  v_correct int;
  v_score   numeric;
  v_passed  boolean;
  v_wrong   jsonb;
begin
  if auth.uid() is null then
    raise exception 'Sin sesión' using errcode = '42501';
  end if;
  if not private.partner_owned_by(p_partner_id, auth.uid()) then
    raise exception 'partner_training: el partner no es tuyo' using errcode = '42501';
  end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then
    raise exception 'Respuestas inválidas' using errcode = '22023';
  end if;

  select * into t from partner_training where partner_id = p_partner_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'NO_TRAINING');
  end if;
  if t.certification_status in ('CERTIFIED', 'QUIZ_PENDING') then
    return jsonb_build_object('ok', false, 'reason', 'ALREADY_PASSED');
  end if;
  if t.certification_status = 'EXPIRED' then
    return jsonb_build_object('ok', false, 'reason', 'EXPIRED');
  end if;
  if t.quiz_attempts >= 3 then
    return jsonb_build_object('ok', false, 'reason', 'NO_ATTEMPTS');
  end if;
  if exists (select 1 from private.partner_training_modules m where not (m.module_id = any (t.modules_completed))) then
    return jsonb_build_object('ok', false, 'reason', 'MODULES_PENDING');
  end if;

  -- Una respuesta cuenta solo si es un entero de 1 o 2 cifras igual a la clave; faltante o rara = incorrecta.
  select count(*),
         count(*) filter (where g.ok),
         coalesce(jsonb_agg(g.question_id order by g.question_id) filter (where not g.ok), '[]'::jsonb)
    into v_total, v_correct, v_wrong
    from (
      select k.question_id,
             case when (p_answers ->> k.question_id) ~ '^[0-9]{1,2}$'
                  then (p_answers ->> k.question_id)::int = k.correct_index
                  else false end as ok
        from private.partner_quiz_key k
    ) g;

  v_score  := case when v_total = 0 then 0 else round(v_correct::numeric / v_total, 3) end;
  v_passed := v_score >= 0.85;

  update partner_training
     set quiz_score = v_score,
         quiz_attempts = t.quiz_attempts + 1,
         certification_status = (case when v_passed then 'QUIZ_PENDING' else 'FAILED' end)::certification_status
   where partner_id = p_partner_id;

  return jsonb_build_object(
    'ok', true, 'score', v_score, 'correct', v_correct, 'total', v_total,
    'passed', v_passed, 'wrong', v_wrong, 'attemptsLeft', 3 - (t.quiz_attempts + 1));
end $$;

revoke all on function public.partner_submit_quiz(uuid, jsonb) from public, anon;
grant execute on function public.partner_submit_quiz(uuid, jsonb) to authenticated;

notify pgrst, 'reload schema';
