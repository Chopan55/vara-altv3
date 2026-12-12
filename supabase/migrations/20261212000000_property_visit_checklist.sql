-- Checklist de visita por casa.
--
-- Hasta ahora el checklist vivía en la operación (operations.stages_state),
-- así que tres casas visitadas dentro de la misma búsqueda compartían tildes,
-- comentarios y valoración. Ahora cada propiedad guarda el suyo.
--
-- Forma del JSON (la valida la app al leer): { checked: string[], notes: {id: texto},
-- updatedAt: ISO, review?: { rating?: 0-100, general?: texto, sections?: {sección: texto} } }
--
-- Aditiva y reversible: `alter table properties drop column visit_checklist;`
-- RLS: la tabla ya tiene "properties_own" (cada persona ve y edita solo lo suyo).

alter table properties
  add column if not exists visit_checklist jsonb;

notify pgrst, 'reload schema';
