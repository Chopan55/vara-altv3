'use client'
import { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { LoopVideo } from '@/components/ui/LoopVideo'
import { postLoginTarget } from '@/lib/auth/entryJourney'
import { Mail, Lock, User, ArrowRight, Loader2, CheckCircle2, Calculator, ShieldCheck, Sparkles, Eye, EyeOff, Briefcase, ClipboardCheck, KeyRound, MapPin, Scale, Layers, Compass, Home, FileText } from 'lucide-react'
import { VaraLogo, VaraMark } from '@/components/ui/VaraLogo'
import { VaraVisitLogo } from '@/components/ui/VaraVisitLogo'
import { FaroAvatar } from '@/components/ai/FaroAvatar'
import { LoginBarrio } from '@/components/auth/LoginBarrio'
import { tryCreateClient, isSupabaseConfigured } from '@/lib/supabase/client'

type Mode = 'login' | 'signup' | 'reset'

/**
 * A quién le habla la pantalla. El cliente (compra o vende) y el Visit Partner
 * (muestra propiedades o acompaña visitas) son dos puertas distintas del mismo
 * producto: misma autenticación, pero cada uno con sus textos, sus beneficios y
 * su destino después de entrar.
 */
export type AuthAudience = 'client' | 'partner'

/**
 * VARA Visit tiene que verse como otra cosa que VARA: otro logo y otra paleta
 * (verde azulado en lugar del índigo). Acá están las clases que cambian por público.
 */
const THEME = {
  client: { btn: 'bg-brand-600 hover:bg-brand-700', link: 'text-brand-600', focus: 'focus:border-brand-400' },
  partner: { btn: 'bg-teal-700 hover:bg-teal-800', link: 'text-teal-700', focus: 'focus:border-teal-500' },
} as const

const FIELD_BASE =
  'w-full pl-11 py-3.5 rounded-2xl border-2 border-slate-100 outline-none text-slate-800 text-sm placeholder:text-slate-300 transition-all duration-200 focus:shadow-[0_0_0_4px_rgba(110,111,237,0.15)]'

function translateError(raw: string): string {
  const m = raw.toLowerCase()
  if (m.includes('invalid login credentials')) return 'Correo electrónico o contraseña incorrectos.'
  if (m.includes('email not confirmed')) return 'Aún no has confirmado tu correo electrónico. Revisa tu bandeja de entrada.'
  if (m.includes('user already registered')) return 'Ese correo electrónico ya está registrado. Intenta iniciar sesión.'
  if (m.includes('password should be at least')) return 'La contraseña necesita al menos 6 caracteres.'
  if (m.includes('unable to validate email')) return 'Ingresa un correo electrónico válido.'
  // El límite de mails de Supabase es por hora, no por minuto: decir "esperá un
  // minuto" mandaba a reintentar justo lo que va a volver a fallar.
  if (m.includes('email rate limit')) return 'Se alcanzó el límite de correos de confirmación por hora. Inténtalo más tarde.'
  if (m.includes('rate limit') || m.includes('too many')) return 'Demasiados intentos. Inténtalo más tarde.'
  if (m.includes('error sending') && m.includes('email')) return 'No pudimos enviar el correo de confirmación. Inténtalo más tarde.'
  return raw
}

type Titles = Record<Mode, { heading: string; sub: string; cta: string }>

const PARTNER_TITLES: Titles = {
  login: {
    heading: 'Accede a tu portal',
    sub: 'Tus visitas, tu disponibilidad y tus reportes en un solo lugar.',
    cta: 'Entrar',
  },
  signup: {
    heading: 'Únete como Visit Partner',
    sub: 'Crea tu cuenta e inicia el proceso de incorporación. El equipo de VARA revisará cada paso.',
    cta: 'Crear mi cuenta',
  },
  reset: {
    heading: 'Recupera tu contraseña',
    sub: 'Ingresa tu correo electrónico para recibir un enlace y crear una nueva contraseña.',
    cta: 'Enviar enlace',
  },
}

const TITLES: Titles = {
  login: {
    heading: 'Accede a tu operación',
    sub: 'Tus operaciones, documentos y propiedades donde las dejaste.',
    cta: 'Entrar',
  },
  signup: {
    heading: 'Crea tu cuenta',
    sub: 'Guarda tu operación y accede desde cualquier dispositivo.',
    cta: 'Crear cuenta',
  },
  reset: {
    heading: 'Recupera tu contraseña',
    sub: 'Ingresa tu correo electrónico para recibir un enlace y crear una nueva contraseña.',
    cta: 'Enviar enlace',
  },
}

/** Lo que dice Faro en cada pantalla. Nada de promesas ni montos: solo compañía. */
const MASCOT_SAYS: Record<Mode, string> = {
  login: '¡Hola, soy Faro! Qué bueno verte de nuevo. Tu operación te está esperando.',
  signup: '¡Vamos! Yo te acompaño en cada paso.',
  reset: 'Te ayudo a recuperar el acceso a tu cuenta.',
}

function LoginForm({ audience }: { audience: AuthAudience }) {
  const router = useRouter()
  const params = useSearchParams()
  // Después de entrar: el cliente va a /dashboard y el partner a /partner (o a un `next` seguro). /empezar queda como flujo experimental.
  const next = postLoginTarget(audience, params.get('next'))
  const th = THEME[audience]
  const field = `${FIELD_BASE} ${th.focus}`
  // `?mode=signup` abre directo "Crear cuenta" (la invitación "Guardá tu operación" del dashboard).
  const [mode, setMode] = useState<Mode>(params.get('mode') === 'signup' ? 'signup' : 'login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(params.get('error'))
  const [sentTo, setSentTo] = useState<{ email: string; mode: Mode } | null>(null)

  const switchTo = (m: Mode) => { setMode(m); setError(null); setShowPassword(false) }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const supabase = tryCreateClient()
    if (!supabase) {
      setError('El servicio de acceso no está disponible en este momento.')
      return
    }

    setLoading(true); setError(null)

    try {
      if (mode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth/callback?next=/auth/nueva-clave`,
        })
        if (error) throw error
        setSentTo({ email: email.trim(), mode: 'reset' })
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: name.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
          },
        })

        if (error) throw error

        // Con un mail que ya tiene cuenta Supabase responde "éxito" sin mandar nada. La pantalla no lo
        // distingue a propósito: decir "ese mail ya existe" permite averiguar quién tiene cuenta en VARA.
        // El aviso de abajo ("¿ya tenés cuenta? entrá o recuperá tu contraseña") cubre ambos casos.

        // Si el proyecto no exige confirmar el mail, el registro ya trae sesión.
        if (data.session) {
          router.push(next)
          router.refresh()
          return
        }

        setSentTo({ email: email.trim(), mode: 'signup' })
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (error) throw error
        router.push(next)
        router.refresh()
      }
    } catch (err) {
      setError(translateError(err instanceof Error ? err.message : 'Algo salió mal.'))
    } finally {
      setLoading(false)
    }
  }

  if (sentTo) {
    const isReset = sentTo.mode === 'reset'
    return (
      <div className="text-center space-y-4">
        <div className="vara-pop w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center mx-auto">
          <CheckCircle2 size={28} className="text-emerald-500" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 mb-1">Revisa tu correo electrónico</h1>
          <p className="text-sm text-slate-500 leading-relaxed">
            Te enviamos {isReset ? 'un enlace para cambiar la contraseña' : 'un enlace de confirmación'} a{' '}
            <span className="font-semibold text-slate-700">{sentTo.email}</span>.{' '}
            {isReset ? 'Abre el enlace y elige una nueva contraseña.' : 'Abre el enlace para acceder a tu cuenta.'}
          </p>
          {/* Confirmar el mail puede tardar y la operación del invitado vive en este navegador: se lo decimos para que no la dé por perdida. */}
          {!isReset && audience === 'client' && (
            <p className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-xs leading-relaxed text-brand-800" data-testid="guest-kept-note">
              Tu operación sigue guardada en este dispositivo. Abre el enlace desde este dispositivo para agregarla a tu cuenta.
            </p>
          )}
        </div>
        <p className="text-xs text-slate-500">
          ¿No recibiste el correo? Revisa la carpeta de correo no deseado o promociones. Si ya tienes una cuenta con esa dirección, inicia sesión o recupera tu contraseña. También puedes{' '}
          <button
            onClick={() => { setSentTo(null); switchTo(sentTo.mode) }}
            className={`${th.link} font-semibold hover:underline`}
          >
            intentar con otro correo electrónico
          </button>.
        </p>
      </div>
    )
  }

  const t = (audience === 'partner' ? PARTNER_TITLES : TITLES)[mode]

  return (
    <>
      <div key={`head-${mode}`} className="vara-rise mb-7">
        {(
          <div className="mb-5 flex items-end gap-3">
            <FaroAvatar state="greeting" size={56} />
            <p
              className="relative rounded-2xl rounded-bl-sm bg-brand-50 px-3.5 py-2.5 text-[13px] font-medium leading-snug text-brand-800"
              data-testid="mascot-says"
            >
              {audience === 'partner' ? 'Soy Faro. Te acompaño a acceder a tu cuenta de Visit Partner.' : MASCOT_SAYS[mode]}
            </p>
          </div>
        )}
        <h1 className="text-2xl font-extrabold text-slate-900 mb-1">{t.heading}</h1>
        <p className="text-slate-500 text-sm">{t.sub}</p>
      </div>

      <form key={`form-${mode}`} onSubmit={submit} className="vara-stagger space-y-3">
        {mode === 'signup' && (
          <div className="relative">
            <label htmlFor="name" className="sr-only">Tu nombre</label>
            <User size={16} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
            <input
              id="name" type="text" value={name} onChange={e => setName(e.target.value)}
              placeholder="Tu nombre" autoComplete="name" autoFocus
              className={`${field} pr-4`}
            />
          </div>
        )}

        <div className="relative">
          <label htmlFor="email" className="sr-only">Correo electrónico</label>
          <Mail size={16} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
          <input
            id="email" type="email" value={email} onChange={e => setEmail(e.target.value)}
            placeholder="nombre@ejemplo.com" required autoComplete="email"
            autoFocus={mode !== 'signup'}
            className={`${field} pr-4`}
          />
        </div>

        {mode !== 'reset' && (
          <div className="relative">
            <label htmlFor="password" className="sr-only">Contraseña</label>
            <Lock size={16} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
            <input
              id="password" type={showPassword ? 'text' : 'password'}
              value={password} onChange={e => setPassword(e.target.value)}
              placeholder={mode === 'signup' ? 'Contraseña (mín. 6 caracteres)' : 'Tu contraseña'}
              required minLength={6}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              className={`${field} pr-12`}
            />
            <button
              type="button" onClick={() => setShowPassword(v => !v)}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              className="absolute right-1 top-1/2 -translate-y-1/2 flex size-11 items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        )}

        <div aria-live="polite">
          {error && (
            <div role="alert" className="vara-shake flex items-start gap-2 bg-red-50 border border-red-100 rounded-xl px-3 py-2.5">
              <FaroAvatar state="error" size={36} />
              <p className="text-xs text-red-700">{error}</p>
            </div>
          )}
        </div>

        <button
          type="submit" disabled={loading}
          className={`group relative w-full overflow-hidden ${th.btn} disabled:opacity-50 text-white font-bold text-base py-4 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-black/10 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 active:scale-[0.99]`}
        >
          {!loading && <span aria-hidden="true" className="vara-shine pointer-events-none absolute inset-0 z-0" />}
          <span className="relative z-10 flex items-center justify-center gap-2">
            {loading
              ? <><Loader2 size={18} aria-hidden="true" className="animate-spin" /> Procesando…</>
              : <>{t.cta} <ArrowRight size={18} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1" /></>}
          </span>
        </button>
      </form>

      {mode === 'login' && (
        <p className="mt-3 text-center">
          <button onClick={() => switchTo('reset')} className="inline-flex min-h-11 items-center px-3 text-xs text-slate-500 hover:text-slate-600 hover:underline">
            Olvidé mi contraseña
          </button>
        </p>
      )}

      <p className="mt-5 text-center text-sm text-slate-500">
        {mode === 'reset' ? (
          <button onClick={() => switchTo('login')} className={`${th.link} inline-flex min-h-11 items-center px-2 font-semibold hover:underline`}>
            Volver a entrar
          </button>
        ) : (
          <>
            {mode === 'login' ? '¿Aún no tienes cuenta?' : '¿Ya tienes cuenta?'}{' '}
            <button
              onClick={() => switchTo(mode === 'login' ? 'signup' : 'login')}
              className={`${th.link} inline-flex min-h-11 items-center px-2 font-semibold hover:underline`}
            >
              {mode === 'login' ? 'Crea una' : 'Inicia sesión'}
            </button>
          </>
        )}
      </p>

      {audience === 'partner' ? (
        <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-500">
          ¿Quieres comprar o vender?{' '}
          <Link href="/login" className="font-semibold text-brand-600 hover:underline">
            Accede a VARA
          </Link>
        </div>
      ) : (
        <>
          {/* La puerta de los Visit Partners. Entran por acá y no desde adentro de la
              cuenta de quien compra o vende: son otra cara del producto. */}
          <div className="mt-6 border-t border-slate-100 pt-5">
            <Link
              href="/partner/entrar"
              className="group flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 transition-colors hover:border-brand-300 hover:bg-brand-50/40"
            >
              <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition-colors group-hover:bg-brand-100 group-hover:text-brand-700">
                <Briefcase size={16} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-slate-800">Soy Visit Partner</span>
                <span className="block text-xs text-slate-500">Muestra propiedades o acompaña visitas con VARA</span>
              </span>
              <ArrowRight size={15} className="flex-shrink-0 text-slate-300 transition-colors group-hover:text-brand-600" aria-hidden="true" />
            </Link>
          </div>
        </>
      )}
    </>
  )
}

/**
 * Lo que se promete acá tiene que existir del otro lado del login.
 * Nada de "tasaciones automáticas" ni métricas: solo lo que la app hace hoy.
 */
const CLIENT_HEADING = 'VARA empieza donde terminan los portales.'
const CLIENT_SUB =
  'Encontrar una propiedad ya es digital. Comprar o venderla todavía no. VARA no necesita que compres esa propiedad: necesita ayudarte a tomar una buena decisión.'
const CLIENT_NOT =
  'VARA no es un portal, ni un chatbot inmobiliario, ni una inmobiliaria digital: es una capa de inteligencia, coordinación y ejecución. Puede convivir con tu inmobiliaria.'
const PARTNER_HEADING = 'Muestra propiedades y acompaña visitas con respaldo.'
const PARTNER_SUB = 'Tu función es acompañar la visita, sin actuar como agente inmobiliario ni participar en la negociación.'

const CLIENT_VALUE_PROPS = [
  {
    icon: Compass,
    title: 'Qué falta, qué riesgo hay y qué hacer ahora',
    detail: 'Convierte información en acción con Next Best Action. Una buena recomendación puede ser “no avances”.',
  },
  {
    icon: Scale,
    title: 'Compara según tus prioridades',
    detail: 'No existe la mejor propiedad: existe la mejor para ti. Con criterios transparentes.',
  },
  {
    icon: Calculator,
    title: 'Los costos reales, no solo el precio de publicación',
    detail: 'Sellos, escribano e impuestos calculados con la normativa de tu provincia.',
  },
  {
    icon: ShieldCheck,
    title: 'Documentos y riesgos en lenguaje humano',
    detail: 'Sin reemplazar al escribano, al abogado ni a otros profesionales.',
  },
  {
    icon: Layers,
    title: 'Toda la operación en un solo lugar',
    detail: 'Hoy vive dispersa entre WhatsApp, correos electrónicos, PDF y portales. Aquí queda organizada, con el historial y los próximos pasos.',
  },
  {
    icon: Sparkles,
    title: 'Tú decides. VARA te da el control.',
    detail: 'La IA explica y prepara; no inventa hechos ni decide por ti.',
  },
]

/**
 * Lo que se le promete a un Visit Partner también tiene que existir hoy:
 * alta con identidad, referencias y capacitación; checklist y reporte por visita;
 * PIN para empezar; zona y horarios propios. Sin ingresos ni cifras prometidas.
 */
const PARTNER_VALUE_PROPS = [
  {
    icon: ShieldCheck,
    title: 'Un estándar alto, a propósito',
    detail: 'Ingresas a la vivienda de otra persona. Verificamos identidad, referencias y capacitación antes de habilitarte.',
  },
  {
    icon: ClipboardCheck,
    title: 'Lista de verificación e informe de cada visita',
    detail: 'Registra lo que ocurrió con hechos, no opiniones, y VARA lo suma a la operación.',
  },
  {
    icon: KeyRound,
    title: 'Un PIN para empezar cada visita',
    detail: 'El cliente te da un código de cuatro dígitos: así los dos saben con quién están.',
  },
  {
    icon: MapPin,
    title: 'Tu zona y tus horarios',
    detail: 'Elige dónde y cuándo puedes atender visitas.',
  },
]

export function AuthScreen({ audience = 'client' }: { audience?: AuthAudience }) {
  const partner = audience === 'partner'
  const valueProps = partner ? PARTNER_VALUE_PROPS : CLIENT_VALUE_PROPS
  return (
    <div className="min-h-screen bg-[var(--background)] lg:grid lg:grid-cols-2">
      {/* Panel de marca. En celular se esconde: ahí lo único que importa es el formulario. */}
      <aside
        className={`relative hidden lg:flex flex-col justify-between text-white p-10 xl:p-14 ${partner ? '' : 'bg-brand-700'}`}
        style={partner ? { background: 'linear-gradient(160deg,#0b3f3c 0%,#115e59 55%,#0f766e 100%)' } : undefined}
      >
        {/* Fondo vivo: manchas de luz que se mueven despacio y cosas de la operación flotando. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {/* Foto de fondo generada con IA, muy tenue para que el texto se lea siempre. */}
          <Image src={partner ? '/marketing/ia/login-partner.webp' : '/marketing/ia/login-cliente.webp'} alt="" fill sizes="50vw" className="object-cover opacity-[0.18] mix-blend-luminosity" />
          {/* Video en bucle (se descarga recién al verse) + velo para que el texto blanco cumpla contraste AA. */}
          <LoopVideo src={partner ? '/marketing/video/fondo-partner.mp4' : '/marketing/video/fondo-cliente.mp4'} className="absolute inset-0 h-full w-full object-cover opacity-[0.18] mix-blend-luminosity" />
          <span className={`absolute inset-0 ${partner ? 'bg-teal-950/35' : 'bg-brand-900/35'}`} />
          <span className={`vara-drift absolute -left-24 -top-24 h-80 w-80 rounded-full blur-3xl ${partner ? 'bg-teal-300/25' : 'bg-fuchsia-400/30'}`} />
          <span className={`vara-drift absolute -bottom-28 -right-20 h-96 w-96 rounded-full blur-3xl ${partner ? 'bg-emerald-300/20' : 'bg-sky-400/25'}`} style={{ animationDelay: '-6s' }} />
          <span className="vara-float absolute right-14 top-24 text-white/20" style={{ ['--r' as string]: '-8deg' }}><Home size={46} /></span>
          <span className="vara-float absolute bottom-40 right-24 text-white/15" style={{ ['--r' as string]: '10deg', animationDelay: '-2s' }}><KeyRound size={38} /></span>
          <span className="vara-float absolute right-1/3 top-1/2 text-white/10" style={{ ['--r' as string]: '4deg', animationDelay: '-4s' }}><FileText size={34} /></span>
        </div>

        {/* Barrio ilustrado con Faro: solo cliente y solo en pantallas de 1450 px o más, donde el texto deja lugar a la derecha. */}
        {!partner && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 hidden w-[213px] min-[1450px]:block">
            {/* Pegado al borde de abajo de la ventana aunque el panel sea más alto que ella. */}
            <div className="sticky top-[calc(100vh-300px)]">
              <LoginBarrio className="relative h-[300px] w-[213px] overflow-hidden" />
            </div>
          </div>
        )}

        <div className="relative">{partner ? <VaraVisitLogo size={56} tone="light" /> : <VaraMark size={30} color="currentColor" />}</div>

        <div className="relative max-w-md">
          {partner && (
            <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <Briefcase size={12} aria-hidden="true" /> Para Visit Partners
            </p>
          )}
          <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-balance">
            {partner ? PARTNER_HEADING : CLIENT_HEADING}
          </h2>
          <p className={`mt-3 leading-relaxed ${partner ? 'text-teal-100' : 'text-brand-200'}`}>
            {partner ? PARTNER_SUB : CLIENT_SUB}
          </p>

          <ul className="vara-stagger mt-9 space-y-5">
            {valueProps.map(({ icon: Icon, title, detail }) => (
              <li key={title} className="flex gap-3.5">
                <span className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <Icon size={15} aria-hidden="true" />
                </span>
                <div>
                  <p className="font-semibold text-sm">{title}</p>
                  <p className={`text-[13px] leading-relaxed mt-0.5 ${partner ? 'text-teal-100' : 'text-brand-200'}`}>{detail}</p>
                </div>
              </li>
            ))}
          </ul>

          {!partner && <p className="mt-7 text-[13px] leading-relaxed text-brand-200">{CLIENT_NOT}</p>}
        </div>

        <p className={`relative max-w-md text-xs ${partner ? 'text-teal-200' : 'text-brand-300'}`}>
          {partner
            ? 'El proceso de incorporación tiene siete pasos obligatorios. Cargar documentos no es suficiente para obtener la habilitación.'
            : 'Software cuando alcanza. Personas cuando agregan valor. Especialistas cuando hacen falta. Tu cuenta guarda operaciones, documentos y fotos; sin cuenta, todo vive solo en este navegador.'}
        </p>
      </aside>

      <main id="main-content" tabIndex={-1} className="flex flex-col justify-center px-6 py-12 lg:px-12">
        <div className="w-full max-w-sm mx-auto">
          <div className="mb-8 lg:hidden">
            {partner ? <VaraVisitLogo size={44} /> : <VaraLogo size={26} />}
          </div>

          {!isSupabaseConfigured ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center">
              <p className="font-bold text-slate-800 text-sm mb-1">Las cuentas todavía no están activas</p>
              <p className="text-xs text-slate-500">
                Estamos terminando de activarlas. Inténtalo más tarde.
              </p>
            </div>
          ) : (
            <div className="rounded-3xl bg-white border border-slate-200/70 shadow-elevated p-7">
              <Suspense fallback={<div className="h-64" />}>
                <LoginForm audience={audience} />
              </Suspense>
            </div>
          )}

          {/* En celular el panel de marca se esconde: este bloque cuenta lo mismo, debajo del formulario. */}
          <section className="mt-10 lg:hidden" aria-label={partner ? 'Para Visit Partners' : 'Por qué VARA'}>
            <h2 className="text-base font-extrabold text-slate-800 text-balance">{partner ? PARTNER_HEADING : CLIENT_HEADING}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{partner ? PARTNER_SUB : CLIENT_SUB}</p>
            <ul className="mt-5 space-y-4">
              {valueProps.map(({ icon: Icon, title, detail }) => (
                <li key={title} className="flex gap-3">
                  <span
                    className={`mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl ${partner ? 'bg-teal-50 text-teal-700' : 'bg-brand-50 text-brand-600'}`}
                  >
                    <Icon size={15} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{detail}</p>
                  </div>
                </li>
              ))}
            </ul>
            {!partner && <p className="mt-5 text-xs leading-relaxed text-slate-500">{CLIENT_NOT}</p>}
          </section>
        </div>
      </main>
    </div>
  )
}
