'use client'

export type ClaviMood = 'friendly' | 'firm' | 'difficult' | 'collaborative' | 'caution'
export type ClaviState = 'idle' | 'listening' | 'thinking' | 'speaking'

/** Clavi vectorial: cada parte está separada para que el movimiento sea real, no un cambio de PNG. */
export function ClaviAnimated({ className = '', mood = 'friendly', state = 'idle' }: {
  className?: string
  mood?: ClaviMood
  state?: ClaviState
}) {
  return (
    <span className={`clavi-vector ${className}`} data-mood={mood} data-state={state} role="img" aria-label="Clavi, la guía de VARA">
      <svg viewBox="0 0 260 360" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="clavi-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe5a8" /><stop offset=".48" stopColor="#e6ad4b" /><stop offset="1" stopColor="#b97823" /></linearGradient>
          <linearGradient id="clavi-cloth" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#706ff0" /><stop offset="1" stopColor="#3d3f9d" /></linearGradient>
          <filter id="clavi-shadow" x="-30%" y="-20%" width="160%" height="160%"><feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#262a56" floodOpacity=".18" /></filter>
        </defs>
        <g className="clavi-body" filter="url(#clavi-shadow)">
          <path d="M124 188h18v103c0 9-7 16-16 16s-16-7-16-16V188h14z" fill="url(#clavi-gold)" />
          <path d="M87 289c-1 17-3 30-10 42h35c4-13 6-27 5-42zM158 289c-1 15 1 29 7 42h35c-9-13-12-27-12-42z" fill="url(#clavi-gold)" />
          <path d="M72 327c8-8 30-8 43 0l-4 16H65zM157 327c12-8 34-8 43 0l7 16h-55z" fill="#262a56" />
          <path d="M72 339h40v7H65c0-3 3-6 7-7zM159 339h46c4 1 7 4 7 7h-56z" fill="#fbf7ee" />
          <path d="M101 172h58v50c-6 13-17 20-29 20s-23-7-29-20z" fill="url(#clavi-gold)" />
          <path d="M71 96c0-33 27-60 60-60s60 27 60 60v59c0 33-27 50-60 50s-60-17-60-50z" fill="url(#clavi-gold)" />
          <circle cx="131" cy="38" r="15" fill="none" stroke="#b97823" strokeWidth="7" />
          <path d="M65 174c22 8 44 12 66 12s44-4 66-12l-5 25c-19 17-39 25-61 25s-42-8-61-25z" fill="url(#clavi-cloth)" />
          <path d="M72 190c4 22 3 37-9 54 18-5 31-14 42-29l-12-30z" fill="#4b4bb2" />
          <path className="clavi-arm clavi-arm-left" d="M75 199c-16 11-25 25-30 43" fill="none" stroke="url(#clavi-gold)" strokeWidth="13" strokeLinecap="round" />
          <circle cx="42" cy="247" r="10" fill="url(#clavi-gold)" />
          <path className="clavi-arm clavi-arm-right" d="M187 197c19 8 28 17 34 29" fill="none" stroke="url(#clavi-gold)" strokeWidth="13" strokeLinecap="round" />
          <g className="clavi-hand"><path d="M218 226c-8-8-7-19 1-23l8-4-3-13c-1-5 6-7 9-3l5 9 2-12c1-5 8-4 9 1l1 12 5-8c3-5 9-1 7 4l-5 14c-3 9-10 16-18 19z" fill="url(#clavi-gold)" /></g>
          <path className="clavi-brow clavi-brow-left" d="M98 105q11-9 22 0" fill="none" stroke="#262a56" strokeWidth="6" strokeLinecap="round" />
          <path className="clavi-brow clavi-brow-right" d="M143 105q11-9 22 0" fill="none" stroke="#262a56" strokeWidth="6" strokeLinecap="round" />
          <g className="clavi-eye clavi-eye-left"><ellipse cx="111" cy="124" rx="9" ry="13" fill="#262a56" /><circle cx="114" cy="120" r="3" fill="white" /></g>
          <g className="clavi-eye clavi-eye-right"><ellipse cx="153" cy="124" rx="9" ry="13" fill="#262a56" /><circle cx="156" cy="120" r="3" fill="white" /></g>
          <path className="clavi-mouth" d="M117 148q14 13 28 0" fill="none" stroke="#262a56" strokeWidth="5" strokeLinecap="round" />
          <circle cx="131" cy="181" r="11" fill="#f9b233" /><path d="M131 175v12M125 181h12" stroke="#262a56" strokeWidth="2" strokeLinecap="round" />
        </g>
      </svg>
    </span>
  )
}
