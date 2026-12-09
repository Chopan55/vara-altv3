'use client'

export type ClaviPremiumState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'joy' | 'surprise' | 'doubt' | 'empathy'
export type ClaviPremiumMood = 'friendly' | 'collaborative' | 'firm' | 'difficult' | 'caution'

/**
 * Layered vector master for Clavi's next visual pass.
 * Kept separate from the existing fallback until the motion audit is complete.
 */
export function ClaviPremium({ state = 'idle', mood = 'friendly', className = '' }: {
  state?: ClaviPremiumState
  mood?: ClaviPremiumMood
  className?: string
}) {
  return (
    <span className={`clavi-premium clavi-premium--${state} clavi-premium--${mood} ${className}`} role="img" aria-label="Clavi, la guía de VARA">
      <svg viewBox="0 0 240 420" width="100%" height="100%" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="claviGold" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#FFE08A" />
            <stop offset="0.52" stopColor="#E8AF3E" />
            <stop offset="1" stopColor="#C98525" />
          </linearGradient>
          <linearGradient id="claviFace" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#FFF0B0" />
            <stop offset="1" stopColor="#F5C95E" />
          </linearGradient>
          <filter id="claviShadow" x="-30%" y="-20%" width="160%" height="170%">
            <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#B77720" floodOpacity=".24" />
          </filter>
        </defs>

        <g className="clavi-premium__character" filter="url(#claviShadow)">
          <g className="clavi-premium__legs">
            <path d="M91 335c-2 18-2 30-3 44" fill="none" stroke="url(#claviGold)" strokeLinecap="round" strokeWidth="15" />
            <path d="M149 335c2 18 2 30 3 44" fill="none" stroke="url(#claviGold)" strokeLinecap="round" strokeWidth="15" />
            <path className="clavi-premium__shoe clavi-premium__shoe--left" d="M78 380c9-8 28-8 39 1 7 6 7 14-2 17H77c-11-2-10-12 1-18Z" fill="#5148D9" />
            <path className="clavi-premium__shoe clavi-premium__shoe--right" d="M123 381c11-9 30-9 39-1 11 6 12 16 1 18h-38c-9-3-9-11-2-17Z" fill="#5148D9" />
            <path d="M82 394h30M128 394h30" stroke="#FFF8EC" strokeLinecap="round" strokeWidth="4" />
          </g>

          <g className="clavi-premium__body">
            <path d="M91 188h58v143c0 10-8 18-18 18h-22c-10 0-18-8-18-18Z" fill="url(#claviGold)" />
            <path d="M149 224h28v19h-28M149 261h28v19h-28" fill="url(#claviGold)" />
            <path d="M93 214h54" stroke="#FFF0AE" strokeLinecap="round" strokeOpacity=".45" strokeWidth="5" />
          </g>

          <g className="clavi-premium__arms">
            <g className="clavi-premium__arm clavi-premium__arm--left">
              <path d="M91 218c-15 9-20 22-24 39" fill="none" stroke="url(#claviGold)" strokeLinecap="round" strokeWidth="15" />
              <path d="M65 257c-7-5-15-3-17 4-2 7 5 12 11 10 2 8 10 8 13 2 7 2 12-4 8-10-2-4-8-5-15-6Z" fill="url(#claviFace)" />
            </g>
            <g className="clavi-premium__arm clavi-premium__arm--right">
              <path d="M149 218c15 9 20 22 24 39" fill="none" stroke="url(#claviGold)" strokeLinecap="round" strokeWidth="15" />
              <path d="M175 257c7-5 15-3 17 4 2 7-5 12-11 10-2 8-10 8-13 2-7 2-12-4-8-10 2-4 8-5 15-6Z" fill="url(#claviFace)" />
            </g>
          </g>

          <g className="clavi-premium__scarf">
            <path d="M75 190c12 18 78 18 90 0l-6 22c-18 12-60 12-78 0Z" fill="#5C52DA" />
            <path d="M151 207c12 6 20 13 25 24-13-3-23-7-31-15Z" fill="#5148D9" />
          </g>

          <g className="clavi-premium__face">
            <path d="M66 120c0-38 24-67 54-67s54 29 54 67c0 37-24 65-54 65s-54-28-54-65Z" fill="url(#claviGold)" />
            <path d="M81 119c0-26 17-46 39-46s39 20 39 46c0 25-17 45-39 45s-39-20-39-45Z" fill="url(#claviFace)" />
            <g className="clavi-premium__eyes">
              <ellipse className="clavi-premium__eye" cx="105" cy="117" rx="7" ry="11" fill="#292650" />
              <ellipse className="clavi-premium__eye" cx="135" cy="117" rx="7" ry="11" fill="#292650" />
              <circle cx="103" cy="113" r="2.2" fill="#FFF" /><circle cx="133" cy="113" r="2.2" fill="#FFF" />
            </g>
            <path className="clavi-premium__brow clavi-premium__brow--left" d="M96 99c5-5 10-5 15-1" fill="none" stroke="#5148A7" strokeLinecap="round" strokeWidth="3" />
            <path className="clavi-premium__brow clavi-premium__brow--right" d="M129 98c5-4 10-4 15 1" fill="none" stroke="#5148A7" strokeLinecap="round" strokeWidth="3" />
            <path className="clavi-premium__mouth" d="M113 137c5 5 10 5 15 0" fill="none" stroke="#292650" strokeLinecap="round" strokeWidth="3" />
          </g>
        </g>
      </svg>
    </span>
  )
}
