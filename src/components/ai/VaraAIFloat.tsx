'use client'

/**
 * VARA AI flotante — disponible desde cualquier pantalla.
 *
 * Punto de entrada rápido para el usuario sin navegar a /asistente.
 * Usa el mismo endpoint /api/chat con contexto de la página actual.
 *
 * Diseño: FAB fijo abajo-derecha. Click abre panel slide-up de 340px.
 * Máx. 8 mensajes visibles. No persiste entre sesiones de navegador.
 */

import { useState, useRef, useEffect } from 'react'
import { ChevronDown, ArrowUp, Loader2, Mic, Square, AudioLines, Receipt, FileText, Clock } from 'lucide-react'
import { FaroAvatar, type FaroMood } from '@/components/ai/FaroAvatar'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useVaraState } from '@/hooks/useVaraState'
import { useRealtimeVoice } from '@/hooks/useRealtimeVoice'
import { isErrorMessage } from '@/lib/assistant/voice'
import { liveErrorMessage, liveLabel } from '@/lib/assistant/realtime'
import { getPageContext } from '@/lib/assistant/pageContext'
import { useJourneyAction } from '@/hooks/useJourneyAction'
import { sanitizeJourneyAction } from '@/lib/assistant/guidedJourney'
import type { FinalPayload } from '@/lib/assistant/chatStream'

interface Message {
  /** Botón que ofrece el asistente (empezar o retomar el recorrido). */
  journeyAction?: FinalPayload['journeyAction']
  role: 'user' | 'assistant'
  content: string
}

/** Sugerencia débil (sólo es-MX / es-AR); el servidor prioriza operación y perfil. */
function browserCountry(): 'AR' | 'MX' | undefined {
  const lang = typeof navigator === 'undefined' ? '' : navigator.language
  return /^es-MX$/i.test(lang) ? 'MX' : /^es-AR$/i.test(lang) ? 'AR' : undefined
}

const QUICK_QUESTIONS = [
  { q: '¿Cuánto pago de sellos?', Icon: Receipt },
  { q: '¿Qué es el boleto de compraventa?', Icon: FileText },
  { q: '¿Cuánto tarda una escritura?', Icon: Clock },
]

export function VaraAIFloat() {
  const pathname = usePathname()
  const journey = useJourneyAction()
  const vara = useVaraState()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [inputFocused, setInputFocused] = useState(false)
  const launcherRef = useRef<HTMLButtonElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const messagesRef = useRef<Message[]>([])
  useEffect(() => { messagesRef.current = messages }, [messages])
  const pageContext = getPageContext(pathname)
  const live = useRealtimeVoice({
    onFinal: entries => setMessages(prev => [...prev, ...entries.map(e => ({ role: e.role, content: e.text }))]),
    getHistory: () => messagesRef.current,
    isError: isErrorMessage,
  })
  const liveActive = live.status !== 'off' && live.status !== 'error'
  const faroMood: FaroMood = live.status === 'error' ? 'error' : loading || live.status === 'connecting' ? 'thinking' : live.status === 'off' ? 'idle' : live.status

  // Rutas sin el chat: sin sesión, o con su propio asistente. En /operacion/ queda sólo el botón de voz.
  const noAssistantRoute =
    pathname === '/' ||
    pathname === '/onboarding' ||
    pathname === '/login' ||
    pathname === '/partner/entrar' ||
    pathname === '/asistente' ||
    pathname.startsWith('/visit/')
  const voiceOnlyRoute = pathname.startsWith('/operacion/')

  // La voz no puede quedar activa en una pantalla donde ya no hay botón para cortarla.
  const stopLive = live.stop
  useEffect(() => {
    if (noAssistantRoute) stopLive()
  }, [noAssistantRoute, stopLive])

  function closePanel() {
    // La voz sigue activa con el panel cerrado: el botón de voz siempre visible es el que la corta.
    setOpen(false)
    // Devuelve el foco al botón que abrió el chat (teclado y lector de pantalla).
    setTimeout(() => launcherRef.current?.focus(), 0)
  }

  function toggleLive() {
    if (liveActive) { live.stop(); return }
    setInputFocused(false)
    void live.start(vara.operationId || undefined, pageContext, browserCountry())
  }

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  if (noAssistantRoute) return null

  async function send(text?: string) {
    const content = (text ?? input).trim()
    if (!content || loading) return

    const next: Message[] = [...messages, { role: 'user', content }]
    live.stop()
    setMessages(next)
    setInput('')
    setLoading(true)

    try {
      const context = getPageContext(pathname)
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // El estado del recorrido viaja para que el asistente sepa en qué paso está; el servidor lo valida como dato sin verificar.
        body: JSON.stringify({ messages: next, context, journey: journey.journeyState ?? undefined }),
      })
      const data = await res.json() as { message?: string; reply?: string; content?: string; journeyAction?: FinalPayload['journeyAction'] }
      const reply = data.message ?? data.reply ?? data.content ?? 'Sin respuesta.'
      setMessages(prev => [...prev, { role: 'assistant', content: reply, journeyAction: sanitizeJourneyAction(data.journeyAction) ?? undefined }])
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'No pude conectarme ahora. Probá de nuevo.' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {open && !voiceOnlyRoute && (
        <div
          role="dialog"
          aria-label="Asistente VARA AI"
          className={cn(
            'fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-20 right-4 z-50',
            'w-[min(380px,calc(100vw-1rem))] max-w-[calc(100vw-1rem)]',
            'bg-white rounded-3xl border border-cream-line shadow-[0_24px_64px_-16px_rgba(38,42,86,0.30)] flex flex-col overflow-hidden',
          )}
          style={{ maxHeight: 'min(620px, calc(100dvh - 7rem))' }}
        >
          <div className="flex items-center justify-between px-4 py-3.5 flex-shrink-0 bg-gradient-to-b from-cream to-white border-b border-cream-line">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center flex-shrink-0 shadow-sm">
                  <FaroAvatar state={faroMood} size={36} levelRef={live.levelRef} audio={live.status === 'speaking'} />
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 leading-none">Faro · VARA AI</p>
                <p className="text-[11px] text-slate-600 mt-1">Tu asistente para la operación</p>
              </div>
            </div>
            <button
              onClick={closePanel}
              className="text-slate-500 hover:text-slate-800 min-h-11 min-w-11 inline-flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              aria-label="Minimizar"
            >
              <ChevronDown size={18} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-3 space-y-2 min-h-0" aria-live="polite" aria-atomic="false">
            {messages.length === 0 ? (
              <div className="pt-1">
                <div className="flex items-end gap-2">
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center flex-shrink-0">
                    <FaroAvatar size={22} />
                  </div>
                  <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-cream px-3 py-2.5 text-xs leading-relaxed text-slate-800">
                    Hola, soy Faro, tu asistente de VARA. Te ayudo a entender cada paso de tu operación. ¿Por dónde empezamos?
                  </div>
                </div>
                <p className="mt-4 mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-600">Preguntas frecuentes</p>
                <div className="space-y-1.5">
                  {QUICK_QUESTIONS.map(({ q, Icon }) => (
                    <button
                      key={q}
                      onClick={() => send(q)}
                      className="w-full min-h-11 flex items-center gap-2.5 text-left text-xs font-medium text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 bg-white border border-cream-line hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 px-3 py-2 rounded-2xl transition-colors"
                    >
                      <Icon size={14} className="text-brand-600 flex-shrink-0" aria-hidden="true" />
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.slice(-8).map((m, i) => (
                <div key={i} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
                  <div className={cn(
                    'max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap',
                    m.role === 'user'
                      ? 'bg-brand-600 text-white rounded-br-sm'
                      : 'bg-slate-100 text-slate-800 rounded-bl-sm'
                  )}>
                    {m.content}
                    {m.journeyAction && (
                      <button
                        type="button"
                        onClick={() => journey.run(m.journeyAction!, () => setOpen(false))}
                        className="mt-2 block min-h-11 w-full rounded-xl bg-brand-600 px-3 py-2 text-left text-xs font-bold text-white hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                      >
                        {m.journeyAction.label}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
            {live.partial.map(entry => (
              <div key={entry.id} className={cn('flex', entry.role === 'user' ? 'justify-end' : 'justify-start')}>
                <div className={cn('max-w-[88%] rounded-2xl px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap opacity-80', entry.role === 'user' ? 'bg-brand-600 text-white rounded-br-sm' : 'bg-slate-100 text-slate-800 rounded-bl-sm')}>
                  {entry.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-slate-100 rounded-2xl rounded-bl-sm px-3 py-2.5">
                  <Loader2 size={12} className="animate-spin text-slate-400" />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="px-3 pb-3 pt-2 flex-shrink-0 border-t border-slate-50">
            <div className="mb-2 flex items-center gap-2">
              <button
                type="button"
                onClick={toggleLive}
                disabled={live.status === 'connecting'}
                aria-pressed={liveActive}
                className={cn('min-h-11 flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:opacity-60', liveActive ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-brand-50 text-brand-700 hover:bg-brand-100')}
              >
                {liveActive ? <Square size={14} aria-hidden="true" /> : live.status === 'connecting' ? <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" /> : <Mic size={14} aria-hidden="true" />}
                {liveActive ? 'Terminar conversación' : live.status === 'connecting' ? 'Conectando…' : 'Hablar con VARA'}
              </button>
              <span className="sr-only" role="status">{liveLabel(live.status)}</span>
            </div>
            {live.status === 'error' && live.errorCode && <p role="status" className="mb-2 text-center text-[11px] text-amber-800">{liveErrorMessage(live.errorCode)}</p>}
            <div className="flex items-center gap-2 bg-white rounded-full border border-slate-300 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100 transition-colors pl-4 pr-1.5 py-1">
              <input
                ref={inputRef}
                onFocus={() => setInputFocused(true)}
                onBlur={() => setInputFocused(false)}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
                placeholder="Escribí tu consulta…"
                disabled={loading}
                className="flex-1 min-h-11 text-base sm:text-xs text-slate-700 bg-transparent outline-none placeholder:text-slate-500 disabled:opacity-50 min-w-0"
              />
              <button
                onClick={() => send()}
                disabled={!input.trim() || loading}
                className="h-11 w-11 inline-flex items-center justify-center rounded-full bg-brand-600 text-white hover:bg-brand-700 disabled:bg-slate-200 disabled:text-slate-400 flex-shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                aria-label="Enviar"
              >
                <ArrowUp size={16} aria-hidden="true" />
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mt-2 text-center">
              Para historial completo:{' '}
              <a href="/asistente" className="hover:text-brand-500 underline">Asistente VARA</a>
            </p>
          </div>
        </div>
      )}

      {/* Botón de voz: siempre visible (no se oculta con el teclado ni con el panel), pensado sólo para hablar. */}
      <button
        type="button"
        onClick={toggleLive}
        aria-pressed={liveActive}
        aria-label={liveActive ? 'Terminar conversación con VARA' : 'Hablar con VARA'}
        className={cn(
          'fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-4 z-50 h-12 gap-2.5 rounded-full pl-4 pr-5 shadow-xl ring-1 ring-white/10',
          voiceOnlyRoute ? 'right-4' : 'right-[4.5rem]',
          'inline-flex items-center justify-center text-sm font-medium tracking-tight text-white transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500',
          liveActive ? 'bg-brand-600 hover:bg-brand-700' : 'bg-slate-900 hover:bg-slate-800',
        )}
      >
        {live.status === 'connecting'
          ? <Loader2 size={18} className="motion-safe:animate-spin" aria-hidden="true" />
          : liveActive
            ? <span className="flex h-[18px] items-center gap-[3px]" aria-hidden="true"><i className="vara-eq-bar" /><i className="vara-eq-bar" /><i className="vara-eq-bar" /><i className="vara-eq-bar" /></span>
            : <AudioLines size={18} aria-hidden="true" />}
        <span>{live.status === 'connecting' ? 'Conectando…' : liveActive ? 'Terminar' : 'Hablar con VARA'}</span>
      </button>
      {(liveActive || live.status === 'connecting' || (live.status === 'error' && live.errorCode)) && (
        <p
          role="status"
          className="fixed bottom-[calc(8.25rem+env(safe-area-inset-bottom))] lg:bottom-[4.75rem] right-4 z-50 max-w-[min(18rem,calc(100vw-2rem))] rounded-xl bg-slate-900 px-3 py-2 text-xs text-white shadow-lg"
        >
          {live.status === 'error' && live.errorCode ? liveErrorMessage(live.errorCode) : liveLabel(live.status)}
        </p>
      )}

      <button
        ref={launcherRef}
        onClick={() => (open ? closePanel() : setOpen(true))}
        className={cn(
          'fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:bottom-4 right-4 z-50 w-12 h-12 min-w-12 rounded-full shadow-[0_8px_24px_-4px_rgba(99,102,216,0.55)] ring-4 ring-white/70',
          'flex items-center justify-center transition-all duration-200',
          inputFocused && 'hidden',
          voiceOnlyRoute && 'hidden',
          open
            ? 'bg-slate-700 hover:bg-slate-800 text-white'
            : 'bg-gradient-to-br from-brand-500 to-brand-700 hover:from-brand-600 hover:to-brand-800 text-white hover:-translate-y-0.5'
        )}
        aria-label={open ? 'Cerrar VARA AI' : 'Abrir VARA AI'}
      >
        {open ? <ChevronDown size={20} aria-hidden="true" /> : <FaroAvatar state={faroMood} size={44} levelRef={live.levelRef} audio={live.status === 'speaking'} />}
      </button>
    </>
  )
}
