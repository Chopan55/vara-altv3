-- VARA Visit · 4 partners de EJEMPLO para probar el marketplace, la reserva y el panel de admin.
--
-- NO es una migración: no corre sola. Se pega a mano en el SQL Editor de Supabase.
-- Son personas ficticias: nombre con «(ejemplo)», mail @vara-demo.invalid (dominio que no existe) y SIN clave,
-- así que nadie puede entrar con ellas. Se ven como partners ACTIVOS: mientras existan, un cliente real
-- podría verlas al pedir una visita. Para quitarlas: supabase/seed/visit_partners_ejemplo_quitar.sql
-- Tarifas en USD y dentro de la banda de VARA Visit (hoy se cobra solo en dólares).
-- Es idempotente: correrlo dos veces no duplica nada.

do $seed$
declare
  r record;
  v_uid uuid;
begin
  for r in
    select * from (values
      (1, 'Lucía Ferrero (ejemplo)',   'LF', 'Arquitecta',          9, '{es,en}'::text[], 'Palermo, CABA',
          '{Palermo,Belgrano,Colegiales,Villa Crespo}'::text[], 8,  '{SHOW_PROPERTY,ACCOMPANY_VISIT}'::visit_service_type[],
          '{"mon":["09:00-13:00","15:00-19:00"],"wed":["09:00-13:00"],"fri":["10:00-18:00"],"sat":["10:00-14:00"]}'::jsonb,
          48, 'USD', 'EXPERT'::partner_tier, 112, 108, 3, 104, 517.0, 108, 0,
          'Arquitecta que acompaña visitas para mirar lo que no se ve en las fotos',
          '{Estructura y humedad,Instalaciones,Orientación y luz}'::text[],
          'Me di cuenta de que mucha gente compra sin saber qué mirar y se entera tarde.',
          'Una pareja que compraba su primer depto: les ayudé a ver una filtración que el vendedor no había mencionado.',
          'Te cuento lo que veo, bueno y malo, sin empujarte a comprar ni a descartar.'),
      (2, 'Martín Quiroga (ejemplo)',  'MQ', 'Martillero y corredor',14, '{es}'::text[],    'Pilar, GBA Norte',
          '{Pilar,Del Viso,Escobar,Nordelta}'::text[],             25, '{SHOW_PROPERTY}'::visit_service_type[],
          '{"tue":["09:00-17:00"],"thu":["09:00-17:00"],"sat":["09:00-13:00"],"sun":["10:00-13:00"]}'::jsonb,
          42, 'USD', 'PRO'::partner_tier,    64,  60, 4,  57, 285.0,  60, 0,
          'Muestro tu propiedad en Pilar y alrededores como si fuera la mía',
          '{Casas y barrios cerrados,Lotes,Zona norte}'::text[],
          'Conozco la zona hace años y vi cómo se pierden ventas por una mala visita.',
          'Mostré una casa que llevaba meses publicada: con una buena presentación se vendió en tres semanas.',
          'Atiendo a cada visitante con puntualidad y te mando un reporte de cómo fue.'),
      (3, 'Camila Roldán (ejemplo)',   'CR', 'Estudiante de Ingeniería Civil', 2, '{es,en}'::text[], 'Nueva Córdoba, Córdoba',
          '{Nueva Córdoba,Güemes,Alberdi,Cofico}'::text[],          6,  '{ACCOMPANY_VISIT}'::visit_service_type[],
          '{"mon":["14:00-20:00"],"tue":["14:00-20:00"],"thu":["14:00-20:00"],"sat":["09:00-14:00"]}'::jsonb,
          28, 'USD', 'TRAINEE'::partner_tier, 3,   2, 0,   2,   9.5,   2, 0,
          'Recién empiezo: voy con vos a ver el depto con una lista de control',
          '{Departamentos chicos,Alquiler a estudiantes}'::text[],
          'Quiero aprender el oficio y ayudar a quien compra por primera vez.',
          'Mi primera visita fue con una familia que nunca había comprado; usamos el checklist de VARA punto por punto.',
          'Voy a ser clara cuando no sepa algo y lo consulto antes de decirte una cosa por otra.'),
      (4, 'Diego Salazar (ejemplo)',   'DS', 'Valuador inmobiliario',   11, '{es,en}'::text[], 'Polanco, Ciudad de México',
          '{Polanco,Roma Norte,Condesa,Narvarte}'::text[],          12, '{SHOW_PROPERTY,ACCOMPANY_VISIT}'::visit_service_type[],
          '{"mon":["09:00-18:00"],"wed":["09:00-18:00"],"fri":["09:00-15:00"]}'::jsonb,
          38, 'USD', 'VERIFIED'::partner_tier, 41,  38, 2,  35, 181.0,  38, 0,
          'Acompaño visitas en la Ciudad de México y reviso lo que importa antes del apartado',
          '{Valuación,Revisión de documentos,Departamentos en condominio}'::text[],
          'Trabajo con valuaciones y vi compras que salieron caras por no mirar a tiempo.',
          'Acompañé a un comprador que iba a apartar un depto con adeudos de mantenimiento; lo detectamos en la visita.',
          'Te digo lo que veo con claridad y siempre te recomiendo confirmar lo legal con tu notario.')
    ) as t(n, nombre, iniciales, profesion, anios, idiomas, zona, cobertura, radio, servicios, disponibilidad,
           tarifa, moneda, nivel, tot, comp, canc, puntual, rating, resenas, incid,
           titular, especialidades, porque, primera, promesa)
  loop
    select id into v_uid from auth.users where email = format('ejemplo-partner-%s@vara-demo.invalid', r.n);
    if v_uid is null then
      v_uid := gen_random_uuid();
      insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
      values (v_uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
              format('ejemplo-partner-%s@vara-demo.invalid', r.n), now(),
              '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('full_name', r.nombre), now(), now());
    end if;

    update profiles set full_name = r.nombre, role = 'PARTNER' where id = v_uid;

    insert into visit_partners (
      user_id, display_name, initials, profession, experience_years, languages, home_zone_label, coverage_zones,
      max_travel_radius_km, service_types, availability, rate_per_visit, currency, status, tier, onboarding_status,
      verified_identity, verified_document, verified_phone, verified_email, certified,
      total_visits, completed_visits, cancelled_visits, on_time_visits, rating_sum, review_count, incident_count,
      headline, specialties, about_why, about_first, about_promise)
    values (
      v_uid, r.nombre, r.iniciales, r.profesion, r.anios, r.idiomas, r.zona, r.cobertura,
      r.radio, r.servicios, r.disponibilidad, r.tarifa, r.moneda::currency_code, 'ACTIVE', r.nivel, 'APPROVED',
      true, true, true, true, true,
      r.tot, r.comp, r.canc, r.puntual, r.rating, r.resenas, r.incid,
      r.titular, r.especialidades, r.porque, r.primera, r.promesa)
    on conflict (user_id) do nothing;
  end loop;
end
$seed$;

select display_name, tier, status, home_zone_label, rate_per_visit, currency from visit_partners
where display_name like '%(ejemplo)' order by display_name;
