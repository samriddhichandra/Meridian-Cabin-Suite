import React from 'react'
import { COLORS } from '../../utils/config'

const line = { fill: 'none', stroke: '#CFCBC1', strokeWidth: 1, vectorEffect: 'non-scaling-stroke', strokeDasharray: '6 6', style: { animation: 'ms-dash 1.6s linear infinite' } }

export default function SceneSkeleton() {
  return (
    <div role="status" aria-label="Loading suite" className="absolute inset-0 overflow-hidden" style={{ background: COLORS.paper }}>
      <style>{`
        @keyframes ms-dash { to { stroke-dashoffset: -24 } }
        @keyframes ms-sweep { from { transform: translateX(-100%) } to { transform: translateX(100%) } }
        @media (prefers-reduced-motion: reduce) { .ms-anim, .ms-anim * { animation: none !important } }
      `}</style>
      <svg className="ms-anim absolute inset-0 h-full w-full" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <g transform="translate(0 20)">
          <ellipse cx="400" cy="440" rx="270" ry="82" {...line} />
          <ellipse cx="400" cy="425" rx="270" ry="82" {...line} />
          <path d="M130 425 V 440 M670 425 V 440" {...line} />
          <path d="M250 400 C 250 250, 300 170, 400 150 C 500 170, 560 250, 560 380" {...line} />
          <rect x="296" y="258" width="38" height="70" rx="19" {...line} />
          <path d="M360 360 L 460 330 L 520 360 L 420 392 Z" {...line} />
          <path d="M370 350 L 380 270 L 440 255 L 452 322" {...line} />
          <path d="M500 330 L 580 306 L 600 320 L 522 346 Z" {...line} />
        </g>
      </svg>
      <div className="ms-anim pointer-events-none absolute inset-0" style={{ animation: 'ms-sweep 2.2s ease-in-out infinite', background: 'linear-gradient(100deg, transparent 35%, rgba(255,255,255,.55) 50%, transparent 65%)' }} />
    </div>
  )
}
