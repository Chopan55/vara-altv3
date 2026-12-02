-- ════════════════════════════════════════════════════════════════════════
-- VARA Visit: el cliente puede VER las fotos de su visita.
--
-- El reporte promete fotos, pero la política original (20260927000000) solo deja leer y escribir
-- a quien las subió (el partner). Esta política suma SOLO lectura para quien pidió esa visita.
-- Las fotos viven en '<user_id del partner>/<booking_id>/archivo' (segundo segmento = reserva).
-- Solo se muestran si la carpeta es del partner ASIGNADO a esa reserva: un partner no puede
-- «colar» fotos en la reserva de otra persona subiéndolas a su carpeta con un id ajeno.
--
-- Idempotente. Solo agrega una política; no cambia las existentes.
-- Si falla con "must be owner of table objects", crearla a mano desde el dashboard
-- (Storage → Policies → visit-photos).
-- ════════════════════════════════════════════════════════════════════════

drop policy if exists "visit_photos_requester_read" on storage.objects;
create policy "visit_photos_requester_read"
  on storage.objects for select
  using (
    bucket_id = 'visit-photos'
    and exists (
      select 1 from public.visit_bookings b
      join public.visit_partners vp on vp.id = b.assigned_partner_id
      where b.id::text = (storage.foldername(name))[2]
        and b.requester_user_id = auth.uid()
        and vp.user_id::text = (storage.foldername(name))[1]
    )
  );
