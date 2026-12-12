import { tryCreateClient } from './client'
import { sanitizeContext, type ClientContext } from '@/lib/clientContext'
import { getSessionUser } from '@/lib/supabase/sessionUser'

/**
 * «Mi situación» de una operación. La fila es de la dueña (RLS).
 * Si la tabla todavía no existe en la base, devolvemos 'unavailable' en vez de mostrar un formulario que no guarda.
 */
export type ContextLoad =
  | { status: 'ok'; context: ClientContext | null }
  | { status: 'signed_out' }
  | { status: 'unavailable' }

export async function loadClientContext(operationId: string): Promise<ContextLoad> {
  const supabase = tryCreateClient()
  if (!supabase || !operationId) return { status: 'unavailable' }
  const { data: u } = await getSessionUser(supabase)
  if (!u.user) return { status: 'signed_out' }
  const { data, error } = await supabase
    .from('operation_client_context')
    .select('motivo, dolor, objetivo, familia, urgencia, gustos, notas')
    .eq('operation_id', operationId)
    .eq('user_id', u.user.id)
    .maybeSingle()
  if (error) return { status: 'unavailable' }
  return { status: 'ok', context: data ? sanitizeContext(data) : null }
}

export async function saveClientContext(operationId: string, raw: ClientContext): Promise<boolean> {
  const supabase = tryCreateClient()
  if (!supabase || !operationId) return false
  const { data: u } = await getSessionUser(supabase)
  if (!u.user) return false
  const c = sanitizeContext(raw)
  const { error } = await supabase.from('operation_client_context').upsert({
    operation_id: operationId,
    user_id: u.user.id,
    motivo: c.motivo,
    dolor: c.dolor || null,
    objetivo: c.objetivo || null,
    familia: c.familia || null,
    urgencia: c.urgencia,
    gustos: c.gustos,
    notas: c.notas || null,
  }, { onConflict: 'operation_id' })
  return !error
}
