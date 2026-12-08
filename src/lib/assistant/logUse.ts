import { createClient } from '@/lib/supabase/server'

/**
 * Anota que la persona usó el asistente (por chat o por voz) para las estadísticas del admin.
 * Guarda solo quién, el canal y cuándo: nunca lo que se dijo. Es de mejor esfuerzo: si falla
 * (por ejemplo, la migración todavía no corrió) no rompe ni demora la respuesta.
 */
export async function logAssistantUse(channel: 'chat' | 'voice'): Promise<void> {
  try {
    const supabase = await createClient()
    // Función nueva que los tipos generados todavía no conocen.
    const rpc = supabase.rpc.bind(supabase) as unknown as (fn: string, args?: Record<string, unknown>) => Promise<unknown>
    await rpc('log_assistant_use', { p_channel: channel })
  } catch {
    /* mejor esfuerzo */
  }
}
