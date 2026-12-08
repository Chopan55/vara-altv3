'use client'
import { useState } from 'react'
import Image from 'next/image'
import { Tabs } from '@/components/ui/Tabs'
import { ButtonLink } from '@/components/ui/Button'

const COPY = {
  comprar: { line: '¿Estás comparando propiedades? Seguí con la guía de compra de VARA.', cta: 'Ver el recorrido de compra', href: '#comprar' },
  vender: { line: 'Prepará tu propiedad, publicala y negociá con el control en tus manos.', cta: 'Ver el recorrido de venta', href: '#vender' },
} as const

/** Selector Comprar / Vender del hero: cambia la bajada y a dónde lleva el botón amarillo. Llavecita siempre entera. */
export function HeroPicker() {
  const [side, setSide] = useState<keyof typeof COPY>('comprar')
  const c = COPY[side]
  return (
    <div className="mx-auto mt-8 flex max-w-3xl flex-col items-center gap-5">
      <Tabs tabs={[{ id: 'comprar', label: 'Quiero comprar' }, { id: 'vender', label: 'Quiero vender' }]} value={side} onChange={v => setSide(v as keyof typeof COPY)} idPrefix="hero" />
      <div role="tabpanel" id="hero-panel" aria-labelledby={`hero-tab-${side}`} className="flex flex-col items-center gap-5">
        <p className="max-w-xl text-base text-ink-soft" aria-live="polite">{c.line}</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <ButtonLink href={c.href} variant="primary" size="lg">{c.cta}</ButtonLink>
          <ButtonLink href="#como-funciona" variant="secondary" size="lg">Cómo funciona</ButtonLink>
        </div>
      </div>
    </div>
  )
}

/** Brújula saluda en la parte alta del hero (imagen completa, nunca recortada). */
export function HeroLlavecita() {
  return (
    <div className="mx-auto flex items-center justify-center gap-3">
      <Image src="/vara/guide.png" alt="Brújula, la guía de VARA, señalando el próximo paso" width={160} height={160} priority className="vara-avatar-float size-28 object-contain drop-shadow-[0_12px_18px_rgba(38,42,86,0.18)] sm:size-32" />
      <p className="rounded-2xl rounded-bl-sm bg-pastel-lilac px-4 py-2 text-left text-sm font-semibold text-brand-900">¡Hola! Soy Brújula.<br />Te acompaño paso a paso.</p>
    </div>
  )
}
