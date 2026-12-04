import { LlavecitaMascot } from '@/components/auth/LlavecitaMascot'

/**
 * Ilustración del panel de marca del login (solo cliente, solo pantallas anchas): un barrio chico con
 * un edificio de ciudad, una torre y una casa, donde Llavecita espera junto a la puerta con la luz prendida.
 * Es decoración pura: aria-hidden, sin texto, y las animaciones se apagan con "menos movimiento".
 * Las casas son genéricas a propósito: sirven para Argentina y México.
 */
const WINDOW_ROWS = [0, 1, 2, 3, 4, 5]
// Ventanas encendidas (fila, columna) del edificio: el resto queda apagado.
const LIT = new Set(['0-1', '1-0', '2-2', '3-1', '4-0', '4-2', '5-1'])

export function LoginBarrio({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" data-testid="login-barrio" className={`pointer-events-none ${className}`}>
      <div className="absolute bottom-0 right-0 origin-bottom-right" style={{ width: 280, height: 400, transform: 'scale(0.76)' }}>
      <svg viewBox="0 0 280 400" width="280" height="400" fill="none">
        {/* Luna y nubes */}
        <circle cx="224" cy="46" r="20" fill="#fde68a" opacity="0.85" />
        <circle cx="232" cy="40" r="17" fill="#4748cf" />
        <g className="vara-drift" style={{ transformOrigin: '60px 70px' }} opacity="0.35">
          <rect x="30" y="64" width="62" height="14" rx="7" fill="#fff" />
          <rect x="48" y="55" width="34" height="14" rx="7" fill="#fff" />
        </g>

        {/* Torre */}
        <rect x="128" y="96" width="62" height="264" rx="6" fill="#fff" opacity="0.2" />
        <rect x="146" y="80" width="26" height="22" rx="4" fill="#fff" opacity="0.2" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((r) => (
          <g key={r}>
            <rect x="140" y={116 + r * 28} width="14" height="14" rx="3" fill="#fff" opacity="0.28" />
            <rect x="164" y={116 + r * 28} width="14" height="14" rx="3" fill={r % 3 === 1 ? '#fcd34d' : '#fff'} opacity={r % 3 === 1 ? 0.9 : 0.28} />
          </g>
        ))}

        {/* Edificio de ciudad (a la izquierda) */}
        <rect x="14" y="170" width="104" height="190" rx="6" fill="#fff" opacity="0.28" />
        <rect x="14" y="170" width="104" height="10" rx="4" fill="#fff" opacity="0.35" />
        {WINDOW_ROWS.map((r) =>
          [0, 1, 2].map((c) => {
            const lit = LIT.has(`${r}-${c}`)
            return (
              <rect
                key={`${r}-${c}`}
                x={28 + c * 30}
                y={192 + r * 27}
                width="18"
                height="16"
                rx="3"
                fill={lit ? '#fcd34d' : '#fff'}
                opacity={lit ? 0.95 : 0.3}
                className={lit ? 'vara-twinkle' : undefined}
                style={lit ? { animationDelay: `${(r * 3 + c) * -0.9}s` } : undefined}
              />
            )
          }),
        )}

        {/* Casa con techo a dos aguas */}
        <path d="M176 262 L226 214 L276 262 Z" fill="#fb923c" opacity="0.95" />
        <rect x="186" y="262" width="80" height="98" fill="#fff" opacity="0.92" />
        <rect x="236" y="286" width="22" height="22" rx="3" fill="#fcd34d" className="vara-twinkle" />
        <path d="M236 297 H258 M247 286 V308" stroke="#fb923c" strokeWidth="2" opacity="0.7" />
        {/* Puerta con luz */}
        <rect x="200" y="304" width="30" height="56" rx="15" fill="#fcd34d" opacity="0.95" />
        <circle cx="222" cy="334" r="2.4" fill="#4748cf" />
        <rect x="205" y="288" width="20" height="8" rx="4" fill="#fcd34d" opacity="0.35" />
        {/* Chimenea */}
        <rect x="244" y="224" width="12" height="26" rx="2" fill="#fb923c" opacity="0.8" />

        {/* Cartel "se vende" con tilde */}
        <rect x="171" y="330" width="3" height="30" fill="#fff" opacity="0.6" />
        <rect x="150" y="322" width="46" height="22" rx="5" fill="#10b981" />
        <path d="M162 333 l5 5 l11 -11" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

        {/* Árbol */}
        <rect x="270" y="318" width="4" height="42" fill="#fff" opacity="0.5" />
        <circle cx="270" cy="312" r="16" fill="#34d399" opacity="0.85" />

        {/* Vereda */}
        <rect x="0" y="360" width="280" height="40" fill="#3a3bb0" />
        <rect x="0" y="360" width="280" height="4" fill="#fff" opacity="0.25" />
        <path d="M20 382 H60 M110 382 H150 M200 382 H240" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.3" />
      </svg>

      {/* Llavecita espera junto a la puerta */}
      <div className="absolute" style={{ left: 154, top: 280 }}>
        <LlavecitaMascot size={52} />
      </div>
      </div>
    </div>
  )
}
