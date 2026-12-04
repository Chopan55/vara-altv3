-- ════════════════════════════════════════════════════════════════════════
-- VARA Visit: perfil de marca personal del Visit Partner.
--
-- Campos nuevos del perfil PÚBLICO (y el guardián cubre también nombre, zonas e idiomas): titular, especialidades y tres respuestas de «sobre mí».
-- Además, un guardián en el servidor sobre TODO el texto público (también la bio y la profesión,
-- que hasta ahora se podían escribir sin ningún control):
--   · nada que permita contactar fuera de VARA (teléfono, mail, redes, enlaces, «escribime al…»);
--   · nada que prometa resultados o garantías.
-- El contacto con el partner se mantiene dentro de VARA: es la defensa contra cerrar por fuera.
--
-- Mismas reglas que src/lib/varaVisit/profile.ts (el navegador las muestra en vivo; la base manda).
-- Idempotente. No toca datos existentes.
-- ════════════════════════════════════════════════════════════════════════

alter table visit_partners
  add column if not exists headline      text check (headline is null or char_length(headline) <= 120),
  add column if not exists specialties   text[] not null default '{}' check (cardinality(specialties) <= 8),
  add column if not exists about_why     text check (about_why is null or char_length(about_why) <= 400),
  add column if not exists about_first   text check (about_first is null or char_length(about_first) <= 400),
  add column if not exists about_promise text check (about_promise is null or char_length(about_promise) <= 400);

/* Normaliza antes de mirar: unifica variantes Unicode (dígitos anchos, letras especiales) y saca los
   caracteres invisibles que se meten entre letras o números para esquivar el filtro. */
create or replace function private.profile_text_problem(p_text text)
returns text language plpgsql immutable as $$
declare t text;
begin
  if p_text is null or btrim(p_text) = '' then return null; end if;
  t := regexp_replace(normalize(p_text, NFKC), '[\u200B-\u200F\u2060\uFEFF\u00AD]', '', 'g');
  if t ~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}' then return 'contacto'; end if;
  if t ~* '(^|[^a-z0-9])@[a-z0-9_.]{3,}' then return 'contacto'; end if;
  if t ~* '(https?://|www\.|\.(com|net|org|ar|mx|io|me|ly|co)([^a-z]|$))' then return 'contacto'; end if;
  /* 9 o más dígitos aunque estén separados por espacios, puntos, guiones o paréntesis («2015-2020» no entra). */
  if t ~ '(\d[\s().-]*){9,}' then return 'contacto'; end if;
  if t ~* '(whatsapp|wasap|watsap|telegram|instagram|insta[^a-z]|facebook|linkedin|tiktok|twitter|arroba|punto com|guion bajo|gui[oó]n bajo|mandame un mensaje|escribime al|llamame al)' then return 'contacto'; end if;
  if t ~* '(garantiz|garant[ií]a|100 ?%|sin riesgo|riesgo cero|resultado asegurado|aseguro que|seguro que (vend|compr))' then return 'promesa'; end if;
  return null;
end $$;

/* Solo la API pública; el SQL Editor y service_role (arreglos internos) pasan. */
create or replace function private.visit_partners_profile_guard()
returns trigger language plpgsql as $$
declare
  v_problem text;
  v_item text;
begin
  if not private.is_external() then return new; end if;
  if is_admin() then return new; end if;

  v_problem := coalesce(
    private.profile_text_problem(new.headline), private.profile_text_problem(new.bio),
    private.profile_text_problem(new.profession), private.profile_text_problem(new.about_why),
    private.profile_text_problem(new.about_first), private.profile_text_problem(new.about_promise),
    private.profile_text_problem(new.display_name), private.profile_text_problem(new.home_zone_label));
  foreach v_item in array coalesce(new.specialties, '{}') || coalesce(new.coverage_zones, '{}') || coalesce(new.languages, '{}') loop
    if char_length(v_item) > 40 then
      perform private.deny('Cada especialidad, zona o idioma puede tener hasta 40 caracteres');
    end if;
    v_problem := coalesce(v_problem, private.profile_text_problem(v_item));
  end loop;

  if v_problem = 'contacto' then
    perform private.deny('El perfil no puede incluir teléfonos, mails, redes ni enlaces: el contacto se mantiene dentro de VARA');
  elsif v_problem = 'promesa' then
    perform private.deny('El perfil no puede prometer resultados ni garantías');
  end if;
  return new;
end $$;

drop trigger if exists visit_partners_c_profile on visit_partners;
create trigger visit_partners_c_profile
  before insert or update of headline, specialties, about_why, about_first, about_promise, bio, profession,
    display_name, home_zone_label, coverage_zones, languages on visit_partners
  for each row execute function private.visit_partners_profile_guard();

notify pgrst, 'reload schema';
