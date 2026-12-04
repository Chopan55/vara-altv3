import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

/**
 * Lector anterior de escrituras: RETIRADO (2026-11-30).
 * Enviaba el PDF completo a OpenAI, sin límites de tamaño, páginas ni tiempo, y sin ocultar datos personales.
 * Lo reemplaza POST /api/documents/read (texto extraído en el servidor, datos ocultos, límites y citas por página).
 * Se deja la ruta respondiendo 410 para que ningún cliente viejo gaste plata ni mande documentos enteros.
 */
export async function POST() {
  return NextResponse.json({ error: 'ai_unavailable' }, { status: 410 })
}
