'use client'
import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import 'driver.js/dist/driver.css'
import { currentStep, isFinished, isStepDone, type GuidedState } from '@/lib/onboarding/guidedJourney'
import { hrefAfterNext, hrefAfterPrev, onStepRoute, spotlightCopy, targetSelectors } from '@/lib/onboarding/spotlight'

/** Pedido de volver a mostrar el foco del paso actual (lo manda la barra). */
export const REPLAY_SPOTLIGHT_EVENT = 'vara-spotlight-replay'
export const replaySpotlight = () => { try { window.dispatchEvent(new Event(REPLAY_SPOTLIGHT_EVENT)) } catch {} }

const PAUSED_KEY = 'vara_spotlight_paused'
const readPaused = () => { try { return sessionStorage.getItem(PAUSED_KEY) } catch { return null } }
const writePaused = (id: string | null) => {
  try { if (id) sessionStorage.setItem(PAUSED_KEY, id); else sessionStorage.removeItem(PAUSED_KEY) } catch { /* sin storage: se vuelve a mostrar al recargar */ }
}

/** Espera a que el elemento exista y se vea; si no aparece a tiempo, devuelve null (el cartel sale centrado). */
function waitForTarget(selectors: string[], timeoutMs: number, isCancelled: () => boolean): Promise<Element | null> {
  return new Promise(resolve => {
    const started = Date.now()
    const look = () => {
      for (const sel of selectors) {
        const el = document.querySelector(sel)
        if (el) {
          const r = el.getBoundingClientRect()
          if (r.width > 0 && r.height > 0) return el
        }
      }
      return null
    }
    const tick = () => {
      if (isCancelled()) return resolve(null)
      const el = look()
      if (el) return resolve(el)
      if (Date.now() - started >= timeoutMs) return resolve(null)
      setTimeout(tick, 150)
    }
    tick()
  })
}

interface Props {
  state: GuidedState | null
  /** El diálogo grande está abierto: no se muestra el foco encima. */
  suspended: boolean
  onNext: () => void
  onPrev: () => void
  /** Avisa si el cartel está en pantalla (la barra de abajo se esconde mientras tanto). */
  onVisibleChange?: (visible: boolean) => void
}

/**
 * Cuando la persona está en la pantalla del paso, oscurece el resto y marca dónde mirar,
 * con un cartel que explica el paso y dice qué hacer. «Entendido, seguir» la lleva sola a la
 * pantalla del paso siguiente. «Seguir después» pausa sin perder el avance.
 * Motor visual: Driver.js (MIT). El estado del recorrido es el propio de VARA.
 */
export function GuidedSpotlight({ state, suspended, onNext, onPrev, onVisibleChange }: Props) {
  const pathname = usePathname()
  const router = useRouter()
  const stateRef = useRef(state)
  useEffect(() => { stateRef.current = state }, [state])
  const [replayTick, setReplayTick] = useState(0)

  useEffect(() => {
    const onReplay = () => { writePaused(null); setReplayTick(t => t + 1) }
    window.addEventListener(REPLAY_SPOTLIGHT_EVENT, onReplay)
    return () => window.removeEventListener(REPLAY_SPOTLIGHT_EVENT, onReplay)
  }, [])

  const step = state ? currentStep(state) : null
  const stepId = step?.id ?? null
  const active = !!state && !state.dismissed && !isFinished(state) && !suspended && !!step && onStepRoute(pathname, step)

  useEffect(() => {
    if (!active || !stepId) return
    if (readPaused() === stepId) return
    let cancelled = false
    let destroy: (() => void) | null = null

    ;(async () => {
      const el = await waitForTarget(targetSelectors({ id: stepId }), 5000, () => cancelled)
      if (cancelled) return
      const current = stateRef.current
      const cur = current ? currentStep(current) : null
      if (!current || !cur || cur.id !== stepId) return
      const { driver } = await import('driver.js')
      if (cancelled) return

      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
      const copy = spotlightCopy(current, cur)
      const go = (href: string | null) => { if (href) router.push(href) }
      const goNext = () => {
        const s = stateRef.current
        const href = s ? hrefAfterNext(s) : null
        d.destroy()
        onNext()
        go(href)
      }
      const goPrev = () => {
        const s = stateRef.current
        const href = s ? hrefAfterPrev(s) : null
        d.destroy()
        if (s && s.index > 0) { onPrev(); go(href) }
      }
      const pause = () => { writePaused(stepId); d.destroy() }
      // Teclado propio: con un solo paso, Driver.js cierra con las flechas/Escape sin avisarnos.
      // Las flechas no se usan si la persona está escribiendo (por ejemplo, pegando el link).
      const onKey = (ev: KeyboardEvent) => {
        const t = ev.target as HTMLElement | null
        const typing = !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
        if (ev.key === 'Escape') pause()
        else if (!typing && ev.key === 'ArrowRight') goNext()
        else if (!typing && ev.key === 'ArrowLeft') goPrev()
      }

      const d = driver({
        animate: !reduced,
        smoothScroll: !reduced,
        overlayColor: '#0b1437',
        overlayOpacity: 0.62,
        stagePadding: 10,
        stageRadius: 14,
        popoverClass: 'vara-driver',
        showProgress: true,
        showButtons: ['previous', 'next', 'close'],
        nextBtnText: 'Entendido, seguir',
        prevBtnText: 'Anterior',
        doneBtnText: 'Entendido, seguir',
        allowKeyboardControl: false,
        onDestroyed: () => { window.removeEventListener('keydown', onKey); onVisibleChange?.(false) },
        onPopoverRender: (popover) => {
          popover.progress.textContent = ''
          const label = document.createElement('span')
          label.textContent = copy.progressLabel
          const bar = document.createElement('span')
          bar.className = 'vara-driver-bar'
          const fill = document.createElement('span')
          fill.style.width = `${copy.percent}%`
          bar.appendChild(fill)
          popover.progress.append(label, bar)
          // El avance va en su propia fila, arriba de los botones.
          popover.wrapper.insertBefore(popover.progress, popover.footer)
          const stateNow = stateRef.current
          if (stateNow && stateNow.index > 0) {
            popover.previousButton.removeAttribute('disabled')
            popover.previousButton.classList.remove('driver-popover-btn-disabled')
          }
          // «Seguir después»: pausa sin perder el avance.
          const later = document.createElement('button')
          later.type = 'button'
          later.className = 'vara-driver-later'
          later.textContent = 'Seguir después'
          later.addEventListener('click', pause)
          popover.footer.prepend(later)
        },
        onCloseClick: pause,
        onNextClick: goNext,
        onPrevClick: goPrev,
      })
      destroy = () => d.destroy()
      d.setSteps([{
        element: el ?? undefined,
        popover: {
          title: copy.title,
          description: `<p>${cur.body}</p><p class="vara-driver-do"><strong>Ahora:</strong> ${cur.action}</p>${isStepDone(current, cur.id) ? '<p class="vara-driver-done">✓ Ya lo hiciste</p>' : ''}`,
          side: 'bottom',
          align: 'start',
        },
      }])
      if (el && window.matchMedia?.('(max-width: 640px)').matches) {
        el.scrollIntoView({ block: 'start' })
        window.scrollBy(0, -72)
      }
      window.addEventListener('keydown', onKey)
      d.drive()
      onVisibleChange?.(true)
    })()

    return () => { cancelled = true; destroy?.(); onVisibleChange?.(false) }
  }, [active, stepId, pathname, replayTick, router, onNext, onPrev, onVisibleChange])

  return null
}
