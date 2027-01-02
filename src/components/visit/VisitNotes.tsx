'use client'
import { useState } from 'react'
import Link from 'next/link'
import { MessageSquarePlus, Pencil, Trash2, Heart } from 'lucide-react'
import { cn } from '@/lib/utils'
import { RATING_STEP, ratingLabel, ratingTone } from '@/lib/visitReview'

/**
 * Comentario editable en el lugar: por ítem, por sección o general.
 *
 * Antes la nota era un link gris de 10px y lo escrito se veía en una línea
 * cortada. Ahora el comentario se lee entero, como una cita, y se edita o se
 * borra con un toque. Cmd/Ctrl + Enter guarda; Esc cancela.
 */
export function NoteEditor({
  value, onSave, addLabel, placeholder, size = 'sm', ariaLabel,
}: {
  value?: string
  onSave: (text: string) => void
  addLabel: string
  placeholder: string
  size?: 'sm' | 'md'
  ariaLabel: string
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')

  const open = () => { setDraft(value ?? ''); setEditing(true) }
  const save = () => { onSave(draft); setEditing(false) }

  if (editing) {
    return (
      <div className="mt-2 space-y-1.5">
        <textarea
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save() }
            if (e.key === 'Escape') setEditing(false)
          }}
          rows={size === 'md' ? 4 : 3}
          maxLength={2000}
          placeholder={placeholder}
          aria-label={ariaLabel}
          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 bg-white focus:outline-none focus:border-brand-400 resize-y"
          autoFocus
        />
        <div className="flex gap-1.5">
          <button onClick={save} className="flex-1 bg-slate-900 text-white text-xs font-bold py-2 rounded-lg">
            Guardar
          </button>
          <button onClick={() => setEditing(false)} className="px-3 bg-slate-100 text-slate-600 text-xs rounded-lg">
            Cancelar
          </button>
          {value && (
            <button
              onClick={() => { onSave(''); setEditing(false) }}
              className="px-3 bg-slate-100 text-slate-500 hover:text-red-600 text-xs rounded-lg inline-flex items-center gap-1"
              aria-label="Borrar comentario"
            >
              <Trash2 size={12} aria-hidden="true" /> Borrar
            </button>
          )}
        </div>
      </div>
    )
  }

  if (value) {
    return (
      <button
        onClick={open}
        className="group mt-2 w-full text-left flex items-start gap-2 rounded-xl bg-brand-50/60 border border-brand-100 px-3 py-2 hover:border-brand-300 transition-colors"
        aria-label={`Editar: ${ariaLabel}`}
      >
        <span className={cn('flex-1 text-slate-700 whitespace-pre-line leading-relaxed', size === 'md' ? 'text-sm' : 'text-xs')}>
          {value}
        </span>
        <Pencil size={12} className="text-slate-300 group-hover:text-brand-600 flex-shrink-0 mt-0.5" aria-hidden="true" />
      </button>
    )
  }

  return (
    <button
      onClick={open}
      className="inline-flex items-center gap-1.5 mt-2 text-xs font-medium text-slate-500 hover:text-brand-700 transition-colors"
    >
      <MessageSquarePlus size={13} aria-hidden="true" /> {addLabel}
    </button>
  )
}

const TONE_TEXT = { ok: 'text-emerald-700', mid: 'text-amber-700', low: 'text-red-600' } as const

/**
 * "¿Cuánto te gustó?" — la nota propia de la casa, de 0 a 100.
 *
 * No reemplaza al score de visita (cuánto revisaste); lo complementa con lo que
 * ningún checklist mide: si te ves viviendo ahí.
 */
export function RatingCard({
  rating, onChange, general, onSaveGeneral, comments, linkedToCompare,
}: {
  rating?: number
  onChange: (r: number | undefined) => void
  general?: string
  onSaveGeneral: (text: string) => void
  comments: number
  linkedToCompare: boolean
}) {
  const hasRating = typeof rating === 'number'
  const tone = hasRating ? ratingTone(rating) : 'mid'

  return (
    <section aria-labelledby="mi-valoracion" className="bg-white rounded-2xl border border-slate-200/70 shadow-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p id="mi-valoracion" className="text-xs font-bold text-slate-400 uppercase tracking-wide">Tu valoración de la casa</p>
          <p className="text-xs text-slate-500 mt-1 max-w-md">
            El score de arriba mide cuánto revisaste. Esto es lo que te pareció a vos.
          </p>
        </div>
        {hasRating && (
          <div className="text-right flex-shrink-0">
            <p className={cn('text-3xl font-extrabold tabular-nums', TONE_TEXT[tone])}>
              {rating}<span className="text-lg text-slate-400">/100</span>
            </p>
            <p className={cn('text-xs font-semibold', TONE_TEXT[tone])}>{ratingLabel(rating)}</p>
          </div>
        )}
      </div>

      {hasRating ? (
        <div className="mt-4">
          <input
            type="range" min={0} max={100} step={RATING_STEP} value={rating}
            onChange={e => onChange(Number(e.target.value))}
            aria-label="Tu valoración de la casa, de 0 a 100"
            aria-valuetext={`${rating} de 100: ${ratingLabel(rating)}`}
            className="w-full accent-[var(--color-brand-600)] cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-slate-400 mt-0.5" aria-hidden="true">
            <span>0 · La descarto</span><span>50</span><span>100 · Me encantó</span>
          </div>
          <button onClick={() => onChange(undefined)} className="mt-2 text-[11px] text-slate-400 hover:text-slate-600">
            Quitar valoración
          </button>
        </div>
      ) : (
        <button
          onClick={() => onChange(50)}
          className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-white bg-brand-900 hover:bg-brand-800 rounded-full px-4 py-2.5 transition-colors"
        >
          <Heart size={14} aria-hidden="true" /> Ponerle nota a la casa
        </button>
      )}

      <div className="mt-4 pt-4 border-t border-slate-100">
        <p className="text-xs font-semibold text-slate-700">Comentario general</p>
        <NoteEditor
          value={general}
          onSave={onSaveGeneral}
          size="md"
          addLabel="Agregar comentario general"
          placeholder="Qué te gustó, qué no, qué le preguntarías al vendedor..."
          ariaLabel="Comentario general de la visita"
        />
      </div>

      <p className="text-[11px] text-slate-400 mt-3">
        {comments > 0 ? `${comments} ${comments === 1 ? 'comentario' : 'comentarios'} en esta visita. ` : ''}
        {linkedToCompare
          ? <>Tu valoración se suma en <Link href="/comparar" className="underline hover:text-slate-600">Comparar</Link>.</>
          : <>Para verla en Comparar, <Link href="/propiedades" className="underline hover:text-slate-600">cargá la casa</Link> y elegila arriba.</>}
      </p>
    </section>
  )
}
