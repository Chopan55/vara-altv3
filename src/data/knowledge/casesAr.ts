/**
 * Casos reales de la Justicia argentina sobre reserva, seña y negociación, sin nombres de las partes.
 * Fuente de cada uno en `sources`. Se leyeron notas y un extracto del fallo, no los expedientes: confianza «media».
 */
import type { KnowledgeEntry } from '../knowledgeTypes'

const base: Pick<KnowledgeEntry, 'kind' | 'botOnly' | 'confidence' | 'reviewed' | 'confirmWith'> = { kind: 'risk', botOnly: true, confidence: 'media', reviewed: '2026-12-28', confirmWith: ['abogado', 'escribano'] }

export const CASES_AR_KNOWLEDGE: KnowledgeEntry[] = [
  {
    ...base,
    id: 'caso-reserva-atada-a-credito',
    title: 'Caso real: reserva atada a un crédito que no alcanzó',
    terms: ['reserva con credito', 'no me dieron el credito', 'no me alcanza el credito', 'devolucion de la reserva', 'se cayo el credito', 'me devuelven la reserva'],
    audience: 'BOTH',
    summary: 'La Justicia ordenó devolver la reserva: el papel decía que se devolvía si la operación no prosperaba por un motivo ajeno al comprador.',
    body: 'Qué pasó: se reservó un departamento con la operación sujeta a un crédito hipotecario. Hubo una devaluación, el préstamo dejó de alcanzar y la compra no se hizo. La inmobiliaria no quiso devolver la reserva.\n\nQué se resolvió: la Cámara confirmó que debía devolverla. Pesó que la reserva decía que las sumas volvían si la operación no prosperaba por un tema ajeno a los compradores, y que no detallaba las condiciones del crédito.\n\nQué llevarte a la negociación: antes de entregar plata, escribí a qué crédito está atada la operación, por qué monto, en qué plazo, qué pasa si el banco aprueba menos o cambian las condiciones, y que en ese caso se devuelve. No alcanza con hablarlo. Antes de firmar, que lo revise tu escribano o un abogado.',
    watchOut: ['La reserva no dice qué pasa si el crédito no sale o sale por menos.', 'Te dicen «eso después lo vemos» sobre las condiciones del crédito.'],
    sources: ['Cámara Nacional de Apelaciones en lo Civil, Sala B, fallo del 5 de febrero de 2026', 'Código Civil y Comercial, art. 1353'],
  },
  {
    ...base,
    id: 'caso-aceptacion-sin-avisar',
    title: 'Caso real: el dueño aceptó la oferta pero el comprador no se enteró',
    terms: ['aceptaron mi oferta', 'no me avisaron', 'retirar la oferta', 'aceptacion de la oferta', 'plata de la reserva', 'vendio a otro'],
    audience: 'BOTH',
    summary: 'La Justicia ordenó a la inmobiliaria devolver una reserva: la entregó al dueño sin probar que el comprador supiera que la oferta había sido aceptada.',
    body: 'Qué pasó: una persona reservó una casa con un plazo para que el dueño aceptara. El dueño firmó que aceptaba y recibió el dinero, pero el interesado dijo que se enteró meses después, cuando pidió la devolución.\n\nQué se resolvió: la Cámara confirmó que la inmobiliaria debía devolver la reserva. Aceptar no basta si la aceptación no le llega de forma clara a quien ofertó, y la intermediaria debía guardar el dinero hasta entonces.\n\nQué llevarte a la negociación: poné en la reserva cuántos días vale, cómo se comunica la respuesta (por escrito, a qué correo o teléfono), quién guarda el dinero y cuándo puede entregarlo. Si vendés, avisá tu aceptación por escrito y guardá la constancia. Antes de firmar, que lo revise tu escribano o un abogado.',
    watchOut: ['La reserva no dice cómo te van a comunicar la respuesta.', 'Tu dinero pasa al dueño antes de que te confirmen la aceptación.'],
    sources: ['Cámara de Apelación en lo Civil y Comercial de San Martín, Sala III (publicado en 2026)', 'Código Civil y Comercial, art. 971'],
  },
  {
    ...base,
    id: 'caso-reserva-que-ya-era-boleto',
    title: 'Caso real: una «reserva» que la Justicia trató como compraventa',
    terms: ['la reserva es un boleto', 'sena o reserva', 'el vendedor se arrepintio', 'sena doblada', 'cayo la venta', 'efectos de sena'],
    audience: 'BOTH',
    summary: 'El nombre del papel no decide: con inmueble, precio, forma de pago, fecha y seña pactada, la vendedora tuvo que pagar otro tanto de lo recibido.',
    body: 'Qué pasó: hubo reserva, aceptación al día siguiente y un refuerzo con «efectos de seña». La escribanía pidió documentos y explicaciones porque el precio había subido mucho en menos de un año (control de prevención de lavado). No se completaron, el banco no dio el préstamo y se devolvió lo entregado.\n\nQué se resolvió: en primera instancia se la consideró una reserva y se rechazó el reclamo. La Cámara lo revocó: había compraventa, la vendedora no colaboró y debía pagar además otro importe igual, como estaba pactado.\n\nQué llevarte a la negociación: leé si el papel permite arrepentirse y a qué costo. Si vendés, tené listos los papeles y el origen de cualquier diferencia de precio antes de aceptar. Antes de firmar, que lo revise tu escribano o un abogado.',
    watchOut: ['El recibo dice «reserva» pero habla de efectos de seña.', 'Aceptás una oferta sin tener la documentación para escriturar.'],
    sources: ['Cámara Nacional de Apelaciones en lo Civil, Sala C (publicado en 2026)', 'Código Civil y Comercial, art. 1059'],
  },
  {
    ...base,
    id: 'caso-embargos-apto-credito',
    title: 'Caso real: publicada como «apto crédito» y tenía embargos',
    terms: ['apto credito', 'embargo', 'no se pudo escriturar', 'informe antes de reservar', 'la inmobiliaria no reviso', 'embargada'],
    audience: 'BOTH',
    summary: 'La Justicia hizo responsables al corredor y al dueño: se publicó como apta para crédito y el banco descubrió dos embargos.',
    body: 'Qué pasó: una compradora reservó, consiguió el crédito y, al ir a escriturar, el banco detectó dos embargos. El dueño había declarado que no tenía impedimentos.\n\nQué se resolvió: la Cámara repartió la responsabilidad. El corredor no podía publicar la propiedad como libre sin pedir informes registrales, y el dueño no debía aceptar la oferta callando los embargos.\n\nQué llevarte a la negociación: «apto crédito» y «sin deudas» no son pruebas. Antes de reservar pedí el informe de dominio e inhibiciones, o dejá escrito que la reserva se devuelve si aparece un gravamen. Si vendés, revisá tu situación antes de publicar. Antes de firmar, que lo revise tu escribano o un abogado.',
    watchOut: ['Te apuran a reservar sin mostrar informes.', 'El dueño dice que no hay impedimentos pero no entrega la documentación.'],
    sources: ['Cámara Nacional de Apelaciones en lo Civil, Sala B (publicado en 2026)', 'Ley 17.801 del Registro de la Propiedad'],
  },
]
