/**
 * El nombre con el que la persona identifica una propiedad («La del patio», «La de la abuela»).
 * Reemplaza el título del aviso. Con cuenta se guarda en la base; sin cuenta, en el navegador.
 */
import { IMPORTED_KEY, IMPORTED_LIST_KEY, type ImportedProperty, type UserProperty } from '@/lib/userProperties'
import { patchCandidate } from './store'

export const NAME_MAX = 80

/** Las copias «importadas» del navegador las leen Comparar y la ficha del invitado: llevan el mismo nombre. */
function renameImportedCopies(id: string, sourceUrl: string | undefined, title: string): boolean {
  const same = (imp: ImportedProperty) =>
    `imported-${imp.importedAt ?? 0}` === id || (!!sourceUrl && imp.url === sourceUrl)
  const rename = (imp: ImportedProperty) => ({ ...imp, data: { ...imp.data, title } })
  let found = false
  try {
    for (const key of [IMPORTED_LIST_KEY, IMPORTED_KEY]) {
      const raw = localStorage.getItem(key)
      if (!raw) continue
      const stored = JSON.parse(raw) as ImportedProperty | ImportedProperty[]
      const next = (Array.isArray(stored) ? stored : [stored]).map(imp => {
        if (!imp?.data || !same(imp)) return imp
        found = true
        return rename(imp)
      })
      localStorage.setItem(key, JSON.stringify(Array.isArray(stored) ? next : next[0]))
    }
  } catch { return false }
  return found
}

/** false si el nombre está vacío o no se pudo guardar. */
export async function renameProperty(property: Pick<UserProperty, 'id' | 'sourceUrl'>, name: string): Promise<boolean> {
  const title = name.trim().slice(0, NAME_MAX)
  if (!title) return false
  const updated = await patchCandidate(property.id, { title })
  const copied = renameImportedCopies(property.id, property.sourceUrl, title)
  return Boolean(updated) || copied
}
