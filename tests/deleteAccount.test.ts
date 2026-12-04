import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { USER_BUCKETS, deletionBlockedReason, emailMatches, purgeUserFiles, type StorageLike } from '@/lib/account/deleteAccount'

/** Storage falso en memoria: carpetas (id null) y archivos (id con valor). */
function fakeStorage(files: Record<string, string[]>, failBucket?: string) {
  const store = new Map(Object.entries(files).map(([b, f]) => [b, new Set(f)]))
  const removed: string[] = []
  const storage: StorageLike = {
    from: bucket => ({
      async list(path, { limit, offset }) {
        if (bucket === failBucket) return { data: null, error: { message: 'boom' } }
        const all = [...(store.get(bucket) ?? [])].filter(f => f.startsWith(path + '/'))
        const names = new Map<string, boolean>()
        for (const f of all) {
          const rest = f.slice(path.length + 1)
          const [head, ...tail] = rest.split('/')
          names.set(head, tail.length === 0)
        }
        const entries = [...names].map(([name, isFile]) => ({ name, id: isFile ? `id-${name}` : null }))
        return { data: entries.slice(offset, offset + limit), error: null }
      },
      async remove(paths) {
        for (const p of paths) { store.get(bucket)?.delete(p); removed.push(`${bucket}:${p}`) }
        return { error: null }
      },
    }),
  }
  return { storage, store, removed }
}

describe('eliminar cuenta', () => {
  it('solo una cuenta de cliente se elimina sola', () => {
    expect(deletionBlockedReason('CLIENT')).toBeNull()
    expect(deletionBlockedReason(undefined)).toMatch(/Escribinos/)
    expect(deletionBlockedReason(null)).toMatch(/Escribinos/)
    expect(deletionBlockedReason('ADMIN')).toMatch(/Escribinos/)
    expect(deletionBlockedReason('PARTNER')).toMatch(/Escribinos/)
  })

  it('exige el email exacto (sin importar mayúsculas)', () => {
    expect(emailMatches(' Ana@Test.com ', 'ana@test.com')).toBe(true)
    expect(emailMatches('otra@test.com', 'ana@test.com')).toBe(false)
    expect(emailMatches(undefined, 'ana@test.com')).toBe(false)
    expect(emailMatches('', '')).toBe(false)
  })

  it('borra todo lo del usuario (con subcarpetas) en los 4 buckets y nada de otras personas', async () => {
    const mine = 'u-1'
    const { storage, store } = fakeStorage({
      'property-photos': [`${mine}/p1/a.jpg`, `${mine}/p1/b.jpg`, 'u-2/x.jpg'],
      documents: [`${mine}/op/escritura.pdf`],
      'visit-photos': [],
      identity: [`${mine}/dni.jpg`, 'u-2/dni.jpg'],
    })
    const r = await purgeUserFiles(storage, mine)
    expect(r.failedBuckets).toEqual([])
    expect(r.removed).toBe(4)
    expect([...store.get('property-photos')!]).toEqual(['u-2/x.jpg'])
    expect([...store.get('identity')!]).toEqual(['u-2/dni.jpg'])
    expect(USER_BUCKETS).toHaveLength(4)
  })

  it('si un bucket falla lo informa y sigue con los demás', async () => {
    const { storage, store } = fakeStorage({ 'property-photos': ['u-1/a.jpg'], documents: ['u-1/b.pdf'], 'visit-photos': [], identity: [] }, 'property-photos')
    const r = await purgeUserFiles(storage, 'u-1')
    expect(r.failedBuckets).toEqual(['property-photos'])
    expect(store.get('documents')!.size).toBe(0)
  })

  it('una carpeta más profunda que el límite se informa como falla, no se ignora', async () => {
    const deep = 'u-1/a/b/c/d/e/f/g/x.jpg'
    const { storage } = fakeStorage({ 'property-photos': [deep], documents: [], 'visit-photos': [], identity: [] })
    expect((await purgeUserFiles(storage, 'u-1')).failedBuckets).toEqual(['property-photos'])
  })

  it('la ruta pide sesión, email, contraseña y rol cliente, y verifica antes de borrar', () => {
    const src = readFileSync(join(process.cwd(), 'src/app/api/cuenta/eliminar/route.ts'), 'utf8')
    for (const needle of ['getCurrentUser', 'emailMatches', 'signInWithPassword', 'deletionBlockedReason', 'allowRequest', 'confirmed']) expect(src).toContain(needle)
    expect(src.indexOf('signInWithPassword')).toBeLessThan(src.indexOf('deleteUser'))
    expect(src.indexOf('deleteUser')).toBeLessThan(src.indexOf('purgeUserFiles('))
    expect(src).not.toMatch(/NEXT_PUBLIC_[A-Z_]*SECRET/)
  })

  it('«Pedí tu escribano» ya no está en el menú de inicio ni en la guía', () => {
    expect(readFileSync(join(process.cwd(), 'src/app/page.tsx'), 'utf8')).not.toContain('Pedí tu escribano')
    expect(readFileSync(join(process.cwd(), 'src/app/como-usar/page.tsx'), 'utf8')).not.toContain('Pedí tu escribano')
  })
})
