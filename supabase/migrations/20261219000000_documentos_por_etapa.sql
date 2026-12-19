-- Documentos y notas por etapa de la operación.
--
-- Las tareas de una compra o venta salen de una plantilla (ids como «stage-01»), no de operation_tasks,
-- así que `task_id` (que apunta a esa tabla) no sirve para atar un archivo a una etapa.
-- `stage_key` guarda el id de la etapa tal como lo muestra la app. Es opcional: los documentos que ya
-- existen y los que se suben desde la solapa Documentos quedan en null (= de la operación entera).
-- Cambio aditivo: no toca datos ni políticas, y el código anterior lo ignora.
alter table operation_documents add column if not exists stage_key text;
create index if not exists operation_documents_stage_key_idx on operation_documents(operation_id, stage_key);
