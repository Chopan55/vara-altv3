'use client'
import { useCallback, useRef, useState } from 'react'
import { useLoad } from '@/hooks/useLoad'
import { isEnabled } from '@/lib/flags'
import { isSupabaseConfigured } from '@/lib/supabase/client'
import { hasSession } from '@/lib/supabase/visits'
import { getMyStatus } from '@/lib/supabase/beta'
import type { BetaStatus } from '@/lib/beta/rules'

/**
 * Estado de la beta para quien tiene sesión. Sin sesión, con la flag apagada o con la beta apagada
 * en la base no hace pedidos de más: la app queda igual que antes de la beta.
 * Cualquier error se ignora (la beta nunca puede romper la app).
 */
export function useBetaStatus(pathname: string): BetaStatus | null {
  const [status, setStatus] = useState<BetaStatus | null>(null)
  const last = useRef<BetaStatus | null>(null)

  const load = useCallback(async () => {
    if (!isEnabled('betaFounders') || !isSupabaseConfigured) return
    // Beta apagada en la base: no se vuelve a preguntar hasta recargar.
    if (last.current?.signedIn && last.current.enabled === false) return
    if (!(await hasSession())) { last.current = null; setStatus(null); return }
    try {
      const r = await getMyStatus()
      last.current = r.data ?? null
      setStatus(r.data ?? null)
    } catch { /* la beta nunca rompe la app */ }
    // pathname: se vuelve a leer al navegar (por ejemplo, justo después de canjear una invitación).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  useLoad(load)
  return status
}
