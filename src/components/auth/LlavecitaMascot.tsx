/**
 * Llavecita: la mascota de VARA (llave antigua con carita, hilo violeta y la V del logo en la caña).
 * Es solo decoración: va con aria-hidden y las animaciones se apagan solas si la persona pidió menos movimiento.
 */
export function LlavecitaMascot({ size = 64, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size * 1.3}
      viewBox="0 0 120 156"
      fill="none"
      aria-hidden="true"
      className={`vara-wobble ${className}`}
    >
      {/* Hilo violeta que cuelga de la llave */}
      <path d="M60 132 C48 140 74 146 62 154" stroke="#8a8cf0" strokeWidth="3" strokeLinecap="round" />
      {/* Paleta y dientes */}
      <rect x="53" y="72" width="14" height="62" rx="7" fill="#5b5ceb" />
      <rect x="64" y="104" width="18" height="9" rx="3.5" fill="#5b5ceb" />
      <rect x="64" y="119" width="12" height="9" rx="3.5" fill="#5b5ceb" />
      {/* Anilla de la llave = la cara */}
      <circle cx="60" cy="40" r="35" fill="#5b5ceb" />
      <circle cx="60" cy="40" r="29" fill="#ffffff" />
      {/* La V del logo, chica y en la caña: en la frente, sobre los ojos, se leía como ceja fruncida */}
      <path d="M56 86 L60 91.5 L64 86" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      {/* Ojos que parpadean */}
      <g className="vara-blink" style={{ transformOrigin: '60px 41px' }}>
        <ellipse cx="49" cy="41" rx="4" ry="5.5" fill="#262a56" />
        <ellipse cx="71" cy="41" rx="4" ry="5.5" fill="#262a56" />
        <circle cx="50.3" cy="39" r="1.3" fill="#ffffff" />
        <circle cx="72.3" cy="39" r="1.3" fill="#ffffff" />
      </g>
      {/* Mejillas y sonrisa */}
      <circle cx="41" cy="52" r="4.5" fill="#fbcfe8" opacity="0.8" />
      <circle cx="79" cy="52" r="4.5" fill="#fbcfe8" opacity="0.8" />
      <path d="M52 52 Q60 61 68 52" stroke="#262a56" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
