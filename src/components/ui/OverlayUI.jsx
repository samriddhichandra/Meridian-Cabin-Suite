import React, { useCallback, useEffect, useRef, useState } from 'react'
import { COLORS, VIEWS } from '../../utils/config'
import { PINS, suite, useSuite } from '../3d/CabinSuite'

const DAY = { ink: '#18181B', slate: COLORS.slate, hair: COLORS.hair, paper: '#F5F4F0', glass: 'rgba(255,255,255,.66)', card: 'rgba(255,255,255,.88)', track: '#CFCBC1', seg: 'rgba(24,24,27,.05)', scrim: 'rgba(24,24,27,.28)', shadow: '0 8px 30px rgba(24,24,27,.06)', big: '0 20px 60px rgba(24,24,27,.12)' }
const NIGHT = { ink: '#F4EFE6', slate: 'rgba(244,239,230,.68)', hair: 'rgba(255,255,255,.14)', paper: '#0E1116', glass: 'rgba(22,26,33,.62)', card: 'rgba(18,22,29,.86)', track: '#3B414C', seg: 'rgba(255,255,255,.07)', scrim: 'rgba(0,0,0,.55)', shadow: '0 8px 30px rgba(0,0,0,.35)', big: '0 20px 60px rgba(0,0,0,.5)' }
const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[currentColor]'
const tr = 'transition-colors duration-500'
const LIE = /lie|flat|bed/i
const SPECS = [['78″', 'Full-flat bed'], ['24″ 4K', 'OLED display'], ['48″', 'Privacy door'], ['2', 'Panoramic windows']]

const useEnter = () => {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const r = requestAnimationFrame(() => setOn(true))
    return () => cancelAnimationFrame(r)
  }, [])
  return on
}

function Switch({ P, on, onChange, label }) {
  return (
    <button role="switch" aria-checked={on} onClick={() => onChange(!on)}
      className={`flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-full py-2 pl-3 pr-4 text-[13px] font-medium ${tr} ${focus}`} style={{ color: P.ink }}>
      <span className="relative h-[18px] w-8 rounded-full transition-colors" style={{ background: on ? P.ink : P.track }}>
        <span className="absolute top-[2px] h-[14px] w-[14px] rounded-full transition-all" style={{ left: on ? 16 : 2, background: on ? P.paper : '#FFFFFF' }} />
      </span>
      {label}
    </button>
  )
}

function Mode({ P, day, onDay }) {
  return (
    <div role="group" aria-label="Lighting mode" className={`flex shrink-0 items-center rounded-full p-0.5 ${tr}`} style={{ background: P.seg }}>
      {[[true, 'Daylight'], [false, 'Starlight']].map(([v, l]) => (
        <button key={l} aria-pressed={day === v} onClick={() => onDay(v)}
          className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-medium ${tr} ${focus}`}
          style={{ background: day === v ? P.ink : 'transparent', color: day === v ? P.paper : P.slate }}>{l}</button>
      ))}
    </div>
  )
}

const Divider = ({ P }) => <span className={`mx-1.5 h-5 w-px shrink-0 ${tr}`} style={{ background: P.hair }} />

function SpecCard({ i, P, onBook }) {
  const p = PINS[i], on = useEnter()
  return (
    <aside aria-live="polite" className="absolute inset-x-4 bottom-24 z-40 sm:inset-x-auto sm:bottom-auto sm:right-10 sm:top-1/2 sm:w-[340px] sm:-translate-y-1/2">
      <div className="relative rounded-3xl p-6 backdrop-blur-xl"
        style={{ background: P.card, border: `1px solid ${P.hair}`, boxShadow: P.big, color: P.ink, opacity: on ? 1 : 0, transform: on ? 'translateY(0)' : 'translateY(12px)', transition: 'opacity .5s, transform .5s' }}>
        <button aria-label="Close" onClick={() => suite.go(null)} className={`absolute right-4 top-4 flex h-7 w-7 items-center justify-center rounded-full text-[16px] ${focus}`} style={{ color: P.slate }}>×</button>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: P.slate }}>{p.kicker} · 0{p.n} / 0{PINS.length}</p>
        <h2 className="mt-3 pr-6 text-[24px] font-medium leading-[1.1] tracking-[-0.02em]">{p.title}</h2>
        <p className="mt-3 text-[14px] leading-6" style={{ color: P.slate }}>{p.body}</p>
        <div className="my-5 h-px" style={{ background: P.hair }} />
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => suite.go((i + 1) % PINS.length)} className={`rounded-full px-5 py-2.5 text-[13px] font-medium ${focus}`} style={{ background: P.ink, color: P.paper }}>Next Feature →</button>
          <button onClick={onBook} className={`rounded-full px-5 py-2.5 text-[13px] font-medium ${focus}`} style={{ border: `1px solid ${P.hair}`, color: P.ink }}>Book / Inquire Suite</button>
        </div>
      </div>
    </aside>
  )
}

function Booking({ P, onClose }) {
  const [done, setDone] = useState(false), [email, setEmail] = useState('')
  const box = useRef(), on = useEnter()
  useEffect(() => { box.current.focus() }, [])
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div aria-hidden="true" onClick={onClose} className="absolute inset-0 backdrop-blur-md" style={{ background: P.scrim, opacity: on ? 1 : 0, transition: 'opacity .4s' }} />
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="book-title"
        className="relative w-full max-w-[440px] rounded-[28px] p-7 outline-none backdrop-blur-xl"
        style={{ background: P.card, border: `1px solid ${P.hair}`, boxShadow: P.big, color: P.ink, opacity: on ? 1 : 0, transform: on ? 'translateY(0) scale(1)' : 'translateY(16px) scale(.98)', transition: 'opacity .4s, transform .4s' }}>
        <button aria-label="Close" onClick={onClose} className={`absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full text-[18px] ${focus}`} style={{ color: P.slate }}>×</button>
        {done ? (
          <div className="py-4 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full" style={{ background: P.ink, color: P.paper }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            </span>
            <h2 id="book-title" className="mt-5 text-[24px] font-medium tracking-[-0.02em]">Inquiry received</h2>
            <p className="mt-2 text-[14px] leading-6" style={{ color: P.slate }}>
              Suite 1A · BOM → LHR is on hold for you. {email ? `We will reply to ${email}.` : 'Our suite team will be in touch shortly.'}
            </p>
            <button onClick={onClose} className={`mt-6 rounded-full px-6 py-2.5 text-[13px] font-medium ${focus}`} style={{ background: P.ink, color: P.paper }}>Done</button>
          </div>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); setDone(true) }}>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: P.slate }}>Suite 1A · Reservation</p>
            <h2 id="book-title" className="mt-3 text-[26px] font-medium leading-[1.1] tracking-[-0.02em]">Reserve your private room.</h2>
            <div className="mt-6 flex items-center gap-3">
              <div><p className="text-[30px] font-medium leading-none tracking-[-0.03em]">BOM</p><p className="mt-1 text-[12px]" style={{ color: P.slate }}>Mumbai</p></div>
              <svg viewBox="0 0 120 20" className="h-5 flex-1" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" aria-hidden="true" style={{ color: P.slate }}>
                <path d="M4 16 Q60 -10 116 16" strokeDasharray="3 4" /><circle cx="4" cy="16" r="2" fill="currentColor" /><circle cx="116" cy="16" r="2" fill="currentColor" />
              </svg>
              <div className="text-right"><p className="text-[30px] font-medium leading-none tracking-[-0.03em]">LHR</p><p className="mt-1 text-[12px]" style={{ color: P.slate }}>London Heathrow</p></div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-2">
              {SPECS.map(([a, b]) => (
                <div key={b} className="rounded-2xl px-4 py-3" style={{ border: `1px solid ${P.hair}` }}>
                  <p className="text-[18px] font-medium tracking-[-0.02em]">{a}</p>
                  <p className="mt-0.5 text-[12px]" style={{ color: P.slate }}>{b}</p>
                </div>
              ))}
            </div>
            <label htmlFor="inq-email" className="mt-6 block text-[12px] font-medium" style={{ color: P.slate }}>Email (optional)</label>
            <input id="inq-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email"
              className={`mt-2 w-full rounded-full bg-transparent px-4 py-2.5 text-[14px] placeholder:opacity-50 ${focus}`} style={{ border: `1px solid ${P.hair}`, color: P.ink }} />
            <button type="submit" className={`mt-4 w-full rounded-full px-5 py-3 text-[14px] font-medium ${focus}`} style={{ background: P.ink, color: P.paper }}>Confirm inquiry</button>
          </form>
        )}
      </div>
    </div>
  )
}

export default function OverlayUI({ view, onView, day, onDay }) {
  const { pins, door, bed, active } = useSuite()
  const [booking, setBooking] = useState(false)
  const closeBook = useCallback(() => setBooking(false), [])
  const P = day ? DAY : NIGHT
  const pick = (v) => { suite.set({ active: null, bed: LIE.test(`${v.id} ${v.label}`) }); onView(v) }
  return (
    <>
      <header className="pointer-events-none absolute left-6 top-6 sm:left-10 sm:top-9 max-w-lg pr-6">
        <div className={`flex items-center gap-2.5 ${tr}`} style={{ color: P.ink }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
            <circle cx="12" cy="12" r="10" /><ellipse cx="12" cy="12" rx="4.5" ry="10" />
          </svg>
          <span className="text-[15px] font-semibold tracking-tight">Meridian</span>
        </div>
        <h1 className={`mt-8 text-[34px] sm:text-[46px] font-medium leading-[1.03] tracking-[-0.03em] ${tr} duration-700`} style={{ color: P.ink }}>
          A private room<br />at 38,000 feet.
        </h1>
        <p className={`mt-4 text-[14px] leading-6 ${tr} duration-700`} style={{ color: P.slate }}>Full-flat bed, your own window, and walnut where plastic used to be.</p>
      </header>

      <button onClick={() => setBooking(true)}
        className={`absolute right-6 top-6 z-30 rounded-full px-4 py-2 text-[13px] font-medium backdrop-blur-xl sm:right-10 sm:top-9 ${tr} ${focus}`}
        style={{ background: P.glass, border: `1px solid ${P.hair}`, color: P.ink, boxShadow: P.shadow }}>Book Suite 1A →</button>

      {active !== null && <SpecCard key={active} i={active} P={P} onBook={() => setBooking(true)} />}

      <nav aria-label="Camera and light" className={`absolute bottom-5 sm:bottom-7 left-1/2 z-30 flex max-w-[calc(100vw-20px)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-full p-1.5 backdrop-blur-xl ${tr}`}
        style={{ background: P.glass, border: `1px solid ${P.hair}`, boxShadow: P.shadow }}>
        {VIEWS.map((v) => {
          const on = v.id === view.id && active === null
          return (
            <button key={v.id} aria-pressed={on} onClick={() => pick(v)}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-[13px] font-medium ${tr} ${focus}`}
              style={{ background: on ? P.ink : 'transparent', color: on ? P.paper : P.slate }}>{v.label}</button>
          )
        })}
        <Divider P={P} />
        <Mode P={P} day={day} onDay={onDay} />
        <Divider P={P} />
        <Switch P={P} on={door} onChange={(v) => suite.set({ door: v })} label="Suite Door" />
        <Switch P={P} on={bed} onChange={(v) => suite.set({ bed: v })} label="Bed Mode" />
        <Divider P={P} />
        <button aria-pressed={!pins} onClick={() => suite.set({ pins: !pins })}
          className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-[13px] font-medium ${tr} ${focus}`} style={{ color: P.ink }}>
          {pins ? 'Hide Pins' : 'Show Pins'}
        </button>
      </nav>

      {booking && <Booking P={P} onClose={closeBook} />}
    </>
  )
}