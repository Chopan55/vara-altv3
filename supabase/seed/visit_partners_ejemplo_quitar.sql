-- Quita los 4 partners de ejemplo de VARA Visit (y todo lo que cuelga de ellos).
-- Borra SOLO las cuentas con mail ejemplo-partner-N@vara-demo.invalid; borrar la cuenta borra el partner,
-- su perfil y sus datos por cascada. Si algún cliente llegó a reservar una visita con uno de ellos, esa
-- reserva queda sin partner asignado: revisalo antes (primera consulta).

select b.id, b.status, v.display_name
from visit_bookings b join visit_partners v on v.id = b.assigned_partner_id
where v.display_name like '%(ejemplo)';

delete from auth.users where email like 'ejemplo-partner-%@vara-demo.invalid';

select count(*) as partners_de_ejemplo_que_quedan from visit_partners where display_name like '%(ejemplo)';
