'use client'
import { useRef, useState, type ReactNode } from 'react'
import { Camera, Loader2 } from 'lucide-react'
import { setPropertyPhoto } from '@/lib/candidates/rename'
import { photoFromFile } from '@/lib/scrape/listingPhoto'
import type { UserProperty } from '@/lib/userProperties'

/** La foto de un aviso. Si el portal ya no la entrega, muestra lo mismo que cuando no hay foto en vez de un ícono roto. */
export function ListingPhoto({ src, alt, className, fallback, children }: {
  src?: string; alt: string; className: string; fallback: ReactNode
  /** Lo que acompaña a la foto solo cuando se ve. */
  children?: ReactNode
}) {
  const [broken, setBroken] = useState<string>()
  if (!src || broken === src) return fallback
  // Sin «referrer»: varios portales no entregan la imagen si el pedido llega desde otra página.
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} referrerPolicy="no-referrer" onError={() => setBroken(src)} className={className} />
      {children}
    </>
  )
}

/** Foto principal en la ficha, con la opción de sumar o cambiar. */
export function PropertyPhoto({ property, onSaved }: { property: Pick<UserProperty, 'id' | 'sourceUrl' | 'images' | 'title'>; onSaved: () => void }) {
  const picker = useRef<HTMLInputElement>(null)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  async function save(file: File) {
    setSaving(true)
    setFailed(false)
    const photo = await photoFromFile(file)
    const ok = photo ? await setPropertyPhoto(property, photo) : false
    setSaving(false)
    if (ok) onSaved()
    else setFailed(true)
  }

  const button = (label: string, className: string) => (
    <button type="button" disabled={saving} onClick={() => picker.current?.click()}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold disabled:opacity-60 ${className}`}>
      {saving ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Camera size={16} aria-hidden="true" />}
      {saving ? 'Guardando…' : label}
    </button>
  )
  const empty = (
    <div className="flex flex-col items-center gap-2 px-4 py-6 text-center">
      <p className="text-sm text-slate-600">Suma una foto para reconocer esta propiedad de un vistazo.</p>
      {button('Agregar foto', 'border border-slate-300 bg-white text-slate-800')}
    </div>
  )

  return (
    <section aria-label="Foto de la propiedad" className="relative overflow-hidden rounded-2xl bg-white shadow-sm">
      <input ref={picker} type="file" accept="image/jpeg,image/png,image/webp" hidden aria-label="Elegir foto de la propiedad"
        onChange={e => {
          const file = e.currentTarget.files?.[0]
          e.currentTarget.value = ''
          if (file) void save(file)
        }} />
      <ListingPhoto src={property.images[0]} alt={`Foto de ${property.title}`} className="h-56 w-full bg-slate-100 object-cover sm:h-72" fallback={empty}>
        <div className="flex justify-end px-3 py-2">{button('Cambiar foto', 'border border-slate-300 bg-white text-slate-800')}</div>
      </ListingPhoto>
      {failed && <p role="alert" className="px-4 pb-3 text-sm text-rose-700">No pudimos guardar la foto. Prueba con otra imagen JPG o PNG.</p>}
    </section>
  )
}
