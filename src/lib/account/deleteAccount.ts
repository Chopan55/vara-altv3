/**
 * Eliminación de cuenta (lógica pura e inyectable, sin red propia).
 *
 * Los datos de las tablas se borran en cascada al borrar el usuario de Auth (todas cuelgan de auth.users).
 * Los archivos de Storage NO tienen cascada: se borran acá, carpeta por carpeta (`<uid>/...`).
 */

export const USER_BUCKETS = ['property-photos', 'documents', 'visit-photos', 'identity'] as const

type Entry = { name: string; id: string | null }
export type StorageLike = {
  from(bucket: string): {
    list(path: string, opts: { limit: number; offset: number }): Promise<{ data: Entry[] | null; error: { message: string } | null }>
    remove(paths: string[]): Promise<{ error: { message: string } | null }>
  }
}

const PAGE = 100
const MAX_FILES_PER_BUCKET = 5000
const MAX_DEPTH = 6

/** Solo cuentas de cliente se eliminan solas. Admin y partners tienen datos de otras personas atados: pasan por una persona. */
export function deletionBlockedReason(role: string | null | undefined): string | null {
  if (role === 'CLIENT') return null
  return 'Tu cuenta tiene un rol especial (equipo o partner). Escribinos y la damos de baja con vos.'
}

export function emailMatches(typed: unknown, actual: string | null | undefined): boolean {
  return typeof typed === 'string' && Boolean(actual) && typed.trim().toLowerCase() === (actual as string).toLowerCase()
}

async function collect(storage: StorageLike, bucket: string, prefix: string, depth: number, out: string[]): Promise<boolean> {
  let offset = 0
  for (;;) {
    const { data, error } = await storage.from(bucket).list(prefix, { limit: PAGE, offset })
    if (error) return false
    const entries = data ?? []
    for (const e of entries) {
      const path = `${prefix}/${e.name}`
      if (e.id) out.push(path)
      else if (depth >= MAX_DEPTH) return false // carpeta demasiado profunda: no se puede garantizar el borrado, se informa como falla
      else if (!(await collect(storage, bucket, path, depth + 1, out))) return false
      if (out.length >= MAX_FILES_PER_BUCKET) return true
    }
    if (entries.length < PAGE) return true
    offset += PAGE
  }
}

/** Borra todo lo que el usuario subió. Devuelve cuántos archivos se borraron y en qué buckets falló algo. */
export async function purgeUserFiles(storage: StorageLike, uid: string): Promise<{ removed: number; failedBuckets: string[] }> {
  let removed = 0
  const failedBuckets: string[] = []
  for (const bucket of USER_BUCKETS) {
    let guard = 0
    // Se repite hasta vaciar la carpeta: el listado se acota por páginas y por tope de seguridad.
    for (;;) {
      const files: string[] = []
      if (!(await collect(storage, bucket, uid, 0, files))) { failedBuckets.push(bucket); break }
      if (files.length === 0) break
      let bad = false
      for (let i = 0; i < files.length; i += PAGE) {
        const { error } = await storage.from(bucket).remove(files.slice(i, i + PAGE))
        if (error) { bad = true; break }
        removed += Math.min(PAGE, files.length - i)
      }
      if (bad || ++guard >= 20) { failedBuckets.push(bucket); break }
    }
  }
  return { removed, failedBuckets }
}
