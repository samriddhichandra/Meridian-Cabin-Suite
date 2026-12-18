import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { AdditiveBlending, CanvasTexture, DoubleSide, ExtrudeGeometry, MathUtils, MeshBasicMaterial, MeshStandardMaterial, Object3D, Shape, ShapeGeometry, SphereGeometry, SpriteMaterial, SRGBColorSpace, Vector2 } from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Html, RoundedBox } from '@react-three/drei'
import { createMaterials, disposeMaterials } from '../../utils/materials'
import { FLOOR } from '../../utils/config'

let state = { pins: true, door: false, bed: false, active: null }
const subs = new Set()
export const suite = {
  get: () => state,
  set: (p) => { state = { ...state, ...p }; subs.forEach((f) => f()) },
  go: (i) => suite.set(i === null ? { active: null } : { active: i, bed: i === 0 }),
  subscribe: (f) => { subs.add(f); return () => subs.delete(f) }
}
export const useSuite = () => useSyncExternalStore(suite.subscribe, suite.get, suite.get)

export const tone = { n: 0 }
export const SUITE_POS = [0.3, -0.15, 0]
const W = (a) => [a[0] + SUITE_POS[0], a[1] + SUITE_POS[1], a[2] + SUITE_POS[2]]

export const PINS = [
  {
    id: 'bed', n: 1, title: '78" Full-Flat Bed', kicker: 'Rest',
    body: 'Zero-gravity recline into a 6\'6" flatbed with memory-foam mattress topper & Merino throw.',
    at: [0.22, FLOOR + 0.75, 0.0], cam: W([2.4, FLOOR + 1.7, 2.3]), target: W([0.22, FLOOR + 0.5, -0.1])
  },
  {
    id: 'dining', n: 2, title: 'Royal Indian Dining', kicker: 'Dine',
    body: 'On-demand chef-curated Indian thali service on hammered brass & bone china, paired with Kesar mango lassi.',
    at: [0.22, FLOOR + 1.0, 0.3], cam: W([1.9, FLOOR + 1.5, 2.3]), target: W([0.22, FLOOR + 0.75, 0.3])
  },
  {
    id: 'ife', n: 3, title: '24" 4K OLED & Acoustic Privacy', kicker: 'Escape',
    body: '48-inch high sliding privacy door with acoustic walnut slats and Bluetooth-paired 4K cinema display.',
    at: [0.22, FLOOR + 1.64, 1.5], cam: W([2.0, FLOOR + 1.5, 3.2]), target: W([0.4, FLOOR + 1.0, 1.3])
  },
  {
    id: 'windows', n: 4, title: 'Dual Panoramic Electrochromic Windows', kicker: 'View',
    body: '30% larger daylight portholes with instant electrochromic tinting at your fingertips.',
    at: [-1.05, FLOOR + 1.0, 0.15], cam: W([1.6, FLOOR + 1.3, 2.9]), target: W([-1.1, FLOOR + 1.0, 0.15])
  }
]

const rr = (w, h, r) => {
  const s = new Shape(), x = -w / 2, y = -h / 2
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y)
  return s
}
const lathe = (pts) => pts.map(([x, y]) => new Vector2(x, y))
const std = (color, roughness = 0.6, metalness = 0, extra = {}) => new MeshStandardMaterial({ color, roughness, metalness, ...extra })
const canvasTex = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4
  return t
}
const fixUV = (geo, w, h) => {
  const p = geo.attributes.position, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5)
  uv.needsUpdate = true
  return geo
}

const R0 = [390, 200], RC = [250, 10], R1 = [112, 104]
const bez = (t) => [(1 - t) * (1 - t) * R0[0] + 2 * (1 - t) * t * RC[0] + t * t * R1[0], (1 - t) * (1 - t) * R0[1] + 2 * (1 - t) * t * RC[1] + t * t * R1[1]]
const dbez = (t) => [2 * (1 - t) * (RC[0] - R0[0]) + 2 * t * (R1[0] - RC[0]), 2 * (1 - t) * (RC[1] - R0[1]) + 2 * t * (R1[1] - RC[1])]

const HANDI = lathe([[0, 0], [0.1, 0], [0.13, 0.04], [0.125, 0.095], [0.11, 0.1], [0.108, 0.045], [0, 0.03]])
const RAITA = lathe([[0, 0], [0.05, 0], [0.07, 0.025], [0.068, 0.055], [0.06, 0.057], [0.058, 0.025], [0, 0.018]])
const KATORI = lathe([[0, 0], [0.075, 0], [0.095, 0.025], [0.09, 0.06], [0.075, 0.062], [0.07, 0.025], [0, 0.02]])
const GLASS = lathe([[0, 0], [0.038, 0], [0.038, 0.006], [0.008, 0.014], [0.008, 0.09], [0.046, 0.125], [0.056, 0.19], [0.05, 0.235]])
const LASSI = lathe([[0, 0.13], [0.044, 0.135], [0.053, 0.19], [0, 0.195]])
const SAUCER = lathe([[0, 0], [0.07, 0], [0.095, 0.012], [0.095, 0.016], [0.07, 0.008], [0, 0.008]])
const CUP = lathe([[0, 0], [0.035, 0], [0.05, 0.02], [0.055, 0.06], [0.05, 0.062], [0.046, 0.058], [0.04, 0.02], [0, 0.012]])
const PUFF = new SphereGeometry(0.03, 10, 8)

const planeGeometry = () => {
  const top = [[0.5, 0], [0.15, 0.07], [-0.1, 0.42], [-0.22, 0.42], [-0.12, 0.06], [-0.36, 0.04], [-0.44, 0.17], [-0.52, 0.17], [-0.45, 0]]
  const pts = [...top, ...top.slice(1, -1).reverse().map(([x, y]) => [x, -y])]
  const s = new Shape(); s.moveTo(pts[0][0], pts[0][1])
  pts.slice(1).forEach(([x, y]) => s.lineTo(x, y))
  return new ShapeGeometry(s)
}

const makeSky = () => canvasTex(128, 160, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h)
  gr.addColorStop(0, '#6EC1E4'); gr.addColorStop(0.55, '#B5E0F2'); gr.addColorStop(1, '#E8F6FF')
  g.fillStyle = gr; g.fillRect(0, 0, w, h)
  const clouds = [[30, 118, 40, 11, 0.9], [90, 104, 44, 12, 0.85], [60, 136, 56, 13, 0.95], [22, 90, 28, 8, 0.6], [104, 128, 34, 10, 0.8], [64, 78, 30, 7, 0.5]]
  clouds.forEach(([x, y, rx, ry, a]) => {
    g.save(); g.translate(x, y); g.scale(1, ry / rx)
    const rg = g.createRadialGradient(0, 0, 1, 0, 0, rx)
    rg.addColorStop(0, `rgba(255,255,255,${a})`); rg.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = rg; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill(); g.restore()
  })
})

const makeNight = () => canvasTex(128, 160, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h)
  gr.addColorStop(0, '#04060F'); gr.addColorStop(0.6, '#070B19'); gr.addColorStop(1, '#1C2B5A')
  g.fillStyle = gr; g.fillRect(0, 0, w, h)
  const hz = g.createRadialGradient(w / 2, h, 4, w / 2, h, w * 0.8)
  hz.addColorStop(0, 'rgba(120,150,230,0.45)'); hz.addColorStop(1, 'rgba(120,150,230,0)')
  g.fillStyle = hz; g.fillRect(0, 0, w, h)
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.5})`; g.fillRect(r() * w, r() * h * 0.85, 1, 1) }
})

const makeStars = () => canvasTex(128, 160, (g, w, h) => {
  let s = 31; const r = () => (s = (s * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 22; i++) {
    const x = r() * w, y = r() * h * 0.8, rg = g.createRadialGradient(x, y, 0, x, y, 3.2)
    rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = rg; g.fillRect(x - 4, y - 4, 8, 8)
  }
})

const makeShaft = () => canvasTex(64, 128, (g, w, h) => {
  const v = g.createLinearGradient(0, 0, 0, h)
  v.addColorStop(0, 'rgba(255,244,214,0.95)'); v.addColorStop(1, 'rgba(255,244,214,0)')
  g.fillStyle = v; g.fillRect(0, 0, w, h)
  g.globalCompositeOperation = 'destination-in'
  const hg = g.createLinearGradient(0, 0, w, 0)
  hg.addColorStop(0, 'rgba(0,0,0,0)'); hg.addColorStop(0.5, 'rgba(0,0,0,1)'); hg.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = hg; g.fillRect(0, 0, w, h)
})

const makeMap = () => canvasTex(512, 288, (g, w, h) => {
  const bg = g.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, '#06162B'); bg.addColorStop(1, '#0F3558')
  g.fillStyle = bg; g.fillRect(0, 0, w, h)
  g.strokeStyle = 'rgba(130,200,255,0.12)'; g.lineWidth = 1
  for (let x = 0; x <= w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke() }
  for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke() }
  g.fillStyle = 'rgba(70,130,185,0.38)'
  ;[[120, 110, 46, 26], [230, 130, 70, 50], [360, 165, 60, 46], [425, 232, 34, 22], [70, 190, 40, 30]].forEach(([x, y, rx, ry]) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0.3, 0, Math.PI * 2); g.fill() })
  const route = () => { g.beginPath(); g.moveTo(R0[0], R0[1]); g.quadraticCurveTo(RC[0], RC[1], R1[0], R1[1]); g.stroke() }
  g.setLineDash([6, 8]); g.strokeStyle = 'rgba(180,220,255,0.3)'; g.lineWidth = 2; route(); g.setLineDash([])
  g.shadowColor = '#FFB347'; g.shadowBlur = 20; g.strokeStyle = '#FFD27A'; g.lineWidth = 4.5; route()
  g.shadowBlur = 0; g.strokeStyle = '#FFF6DC'; g.lineWidth = 1.6; route()
  ;[[R0, 'BOM'], [R1, 'LHR']].forEach(([q, label]) => {
    g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(q[0], q[1], 6, 0, Math.PI * 2); g.fill()
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2; g.beginPath(); g.arc(q[0], q[1], 12, 0, Math.PI * 2); g.stroke()
    g.fillStyle = '#E8F4FF'; g.font = '600 15px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(label, q[0], q[1] + 30)
  })
  g.textAlign = 'left'; g.fillStyle = '#FFFFFF'; g.font = '700 30px system-ui, sans-serif'; g.fillText('BOM → LHR', 24, 44)
  g.fillStyle = 'rgba(200,225,255,0.85)'; g.font = '400 14px system-ui, sans-serif'; g.fillText('Mumbai → London Heathrow', 24, 66)
  g.fillText('3h 41m remaining', 24, 246)
  g.textAlign = 'right'; g.fillText('7,190 km', 488, 246)
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(24, 256, 464, 5)
  g.fillStyle = '#FFD27A'; g.fillRect(24, 256, 464 * 0.55, 5)
})

const makePlaque = () => canvasTex(256, 128, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, h)
  gr.addColorStop(0, '#E2C285'); gr.addColorStop(1, '#B8934F')
  g.fillStyle = gr; g.fillRect(0, 0, w, h)
  g.strokeStyle = '#8A6A32'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20)
  g.fillStyle = '#3A2A12'; g.font = '700 78px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1A', w / 2, h / 2 + 4)
})

const makeGlow = () => canvasTex(128, 128, (g, w, h) => {
  const rg = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2)
  rg.addColorStop(0, 'rgba(255,205,140,0.9)'); rg.addColorStop(0.5, 'rgba(255,190,120,0.3)'); rg.addColorStop(1, 'rgba(255,190,120,0)')
  g.fillStyle = rg; g.fillRect(0, 0, w, h)
})

function makeKit() {
  const sky = makeSky(), night = makeNight(), stars = makeStars(), shaft = makeShaft(), map = makeMap(), plaque = makePlaque(), glow = makeGlow()
  const frameShape = rr(0.64, 0.8, 0.26)
  frameShape.holes.push(rr(0.5, 0.66, 0.2))
  const D = { side: DoubleSide }
  const po = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }
  return {
    sky, night, stars, shaft, map, plaque, glow,
    frame: new ExtrudeGeometry(frameShape, { depth: 0.035, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }),
    pane: fixUV(new ShapeGeometry(rr(0.5, 0.66, 0.2), 10), 0.5, 0.66),
    planeGeo: planeGeometry(),
    stone: std('#DFDAD0', 0.9),
    ivory: std('#ECE8DF', 0.85),
    trim: std('#C9BFAE', 0.5, 0.3),
    charcoal: std('#2E2D2C', 0.8),
    nappa: std('#F3EFE6', 0.55),
    caramel: std('#B9783E', 0.5),
    brass: std('#C5A36A', 0.3, 0.85, D),
    gold: std('#D9B45E', 0.25, 0.9),
    china: std('#F4F0E7', 0.35, 0, D),
    copper: std('#B87333', 0.38, 0.72, D),
    biryani: std('#DDA63D', 0.75),
    saffron: std('#F08A24', 0.6),
    raita: std('#FBFAF4', 0.5),
    curry: std('#C85A17', 0.55),
    tikka: std('#A8420F', 0.6),
    dal: std('#3D1E0D', 0.6),
    lassi: std('#F4A922', 0.35),
    naan: std('#E2BE82', 0.8),
    linen: std('#F4F0E7', 0.95),
    chai: std('#7B3D1C', 0.35),
    mint: std('#5A9A4A', 0.7),
    crystal: std('#E8F4FF', 0.05, 0.1, { transparent: true, opacity: 0.35, side: DoubleSide, depthWrite: false }),
    uiGlow: std('#0B1A24', 0.4, 0, { emissive: '#6FD6FF', emissiveIntensity: 1.1 }),
    bulb: std('#FFE2B0', 0.4, 0, { emissive: '#FFC77A', emissiveIntensity: 1.2 }),
    led: std('#6B5A44', 0.5, 0, { emissive: '#FFB84D', emissiveIntensity: 0, side: DoubleSide }),
    skyDay: new MeshBasicMaterial({ map: sky, toneMapped: false }),
    nightMat: new MeshBasicMaterial({ map: night, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, ...po }),
    starMat: new MeshBasicMaterial({ map: stars, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, toneMapped: false, ...po }),
    shaftMat: new MeshBasicMaterial({ map: shaft, transparent: true, opacity: 0.3, blending: AdditiveBlending, depthWrite: false, toneMapped: false, side: DoubleSide }),
    floorGlow: new MeshBasicMaterial({ map: glow, color: '#FFB84D', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, toneMapped: false }),
    mapMat: new MeshBasicMaterial({ map, toneMapped: false }),
    planeMat: new MeshBasicMaterial({ color: '#FFFFFF', side: DoubleSide, toneMapped: false }),
    plaqueMat: new MeshStandardMaterial({ map: plaque, metalness: 0.6, roughness: 0.35 }),
    glowMat: new MeshBasicMaterial({ map: glow, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.6 }),
    glintMat: new SpriteMaterial({ map: glow, color: '#FFD98A', transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.9 })
  }
}

function Inst({ count, build, children, material }) {
  const ref = useRef()
  useEffect(() => {
    const obj = new Object3D()
    for (let i = 0; i < count; i++) { build(obj, i); obj.updateMatrix(); ref.current.setMatrixAt(i, obj.matrix) }
    ref.current.instanceMatrix.needsUpdate = true
  }, [count, build])
  return <instancedMesh ref={ref} args={[null, null, count]} material={material} frustumCulled={false}>{children}</instancedMesh>
}

function Steam({ position, rise = 0.16, size = 1, count = 3 }) {
  const refs = useRef([])
  const mats = useMemo(() => Array.from({ length: count }, () => new MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0, depthWrite: false })), [count])
  useEffect(() => () => mats.forEach((x) => x.dispose()), [mats])
  useFrame(({ clock }) => {
    const e = clock.elapsedTime
    refs.current.forEach((o, i) => {
      if (!o) return
      const t = (e * 0.28 + i / count) % 1, s = size * (0.5 + t * 1.8)
      o.position.set(Math.sin(e * 1.3 + i * 2.1) * 0.012 * size * (0.4 + t), t * rise, Math.cos(e + i) * 0.01)
      o.scale.set(s, s * 1.3, s)
      mats[i].opacity = Math.sin(t * Math.PI) * 0.22
    })
  })
  return <group position={position}>{mats.map((mt, i) => <mesh key={i} ref={(r) => { refs.current[i] = r }} geometry={PUFF} material={mt} userData={{ noCast: true }} />)}</group>
}

function Glint({ k, position, phase = 0, size = 0.08 }) {
  const ref = useRef()
  useFrame(({ clock }) => { ref.current.scale.setScalar(size * (0.5 + 0.5 * Math.max(0, Math.sin(clock.elapsedTime * 1.8 + phase)))) })
  return <sprite ref={ref} position={position} material={k.glintMat} />
}

function Shell({ k, m, slats }) {
  const h = 1.15
  return <>
    <RoundedBox args={[3.0, FLOOR, 3.4]} radius={0.03} smoothness={3} position={[0, FLOOR / 2, 0.25]} material={k.stone} />
    <mesh position={[0, FLOOR * 0.8, 0.25]} material={k.brass}><boxGeometry args={[3.04, 0.025, 3.44]} /></mesh>
    <mesh position={[0.005, FLOOR + 0.01, 0.035]} material={m.carpet}><boxGeometry args={[2.19, 0.02, 2.13]} /></mesh>
    <RoundedBox args={[2.3, 1.9, 0.14]} radius={0.03} smoothness={3} position={[-0.05, FLOOR + 0.95, -1.1]} material={k.charcoal} />
    <mesh position={[-0.05, FLOOR + 1.9 + 0.0175, -1.1]} material={k.brass}><boxGeometry args={[2.34, 0.035, 0.2]} /></mesh>
    <mesh position={[-0.05, FLOOR + 1.82, -1.03]} material={m.walnut}><boxGeometry args={[2.2, 0.16, 0.08]} /></mesh>
    <mesh position={[-0.05, FLOOR + 1.73, -0.985]} material={k.led}><boxGeometry args={[2.2, 0.016, 0.012]} /></mesh>
    <Inst count={27} build={slats} material={m.walnut}><boxGeometry args={[0.042, 1.72, 0.07]} /></Inst>
    <mesh position={[1.0, FLOOR + 0.95, -1.06]} material={k.charcoal}><cylinderGeometry args={[0.11, 0.11, 1.9, 24]} /></mesh>
    <mesh position={[1.0, FLOOR + 1.915, -1.06]} material={k.brass}><cylinderGeometry args={[0.116, 0.116, 0.03, 24]} /></mesh>
    <RoundedBox args={[0.1, h, 1.2]} radius={0.02} smoothness={3} position={[1.05, FLOOR + h / 2, -0.48]} material={k.charcoal} />
    <mesh position={[1.06, FLOOR + h + 0.015, -0.07]} material={k.brass}><boxGeometry args={[0.14, 0.03, 2.08]} /></mesh>
  </>
}

function Door({ k, m }) {
  const g = useRef(), h = 1.15
  useFrame((_, d) => { g.current.position.z = MathUtils.damp(g.current.position.z, suite.get().door ? -0.5 : 0.61, 4, d) })
  return <group ref={g} position={[1.15, FLOOR + h / 2, 0.61]}>
    <RoundedBox args={[0.08, h, 0.98]} radius={0.02} smoothness={3} material={m.walnut} />
    <mesh position={[0.043, 0.12, 0]} rotation={[0, Math.PI / 2, 0]} material={k.plaqueMat} userData={{ noCast: true }}><planeGeometry args={[0.2, 0.1]} /></mesh>
    <mesh position={[0.05, -0.1, 0.4]} material={k.brass}><boxGeometry args={[0.02, 0.3, 0.03]} /></mesh>
  </group>
}

function Wall({ k }) {
  const shades = useRef([])
  useFrame(() => {
    const h = MathUtils.lerp(0.16, 0.4, tone.n)
    shades.current.forEach((o) => o && o.scale.set(1, h, 1))
  })
  return <group>
    <mesh position={[-1.15, FLOOR + 0.75, 0.125]} material={k.ivory}><boxGeometry args={[0.12, 1.5, 2.45]} /></mesh>
    <group position={[-1.15, FLOOR + 1.5, 0.125]} rotation={[0, 0, -0.35]}>
      <mesh position={[0, 0.34, 0]} material={k.ivory}><boxGeometry args={[0.12, 0.68, 2.45]} /></mesh>
    </group>
    <mesh position={[-1.13, FLOOR + 0.04, 0.125]} material={k.trim}><boxGeometry args={[0.1, 0.08, 2.45]} /></mesh>
    <mesh position={[-1.07, FLOOR + 0.06, 0.125]} material={k.led}><boxGeometry args={[0.012, 0.014, 2.4]} /></mesh>
    {[-0.3, 0.6].map((z) => <group key={`s${z}`} position={[-0.5, FLOOR + 0.5, z]} rotation={[0, 0, 0.87]}>
      <mesh rotation={[0, Math.PI / 2, 0]} material={k.shaftMat} userData={{ noCast: true }}><planeGeometry args={[0.5, 1.56]} /></mesh>
    </group>)}
    {[-0.3, 0.6].map((z, wi) => <group key={z} position={[-1.088, FLOOR + 1.0, z]} rotation={[0, Math.PI / 2, 0]}>
      <mesh geometry={k.pane} material={k.skyDay} userData={{ noCast: true }} />
      <mesh geometry={k.pane} position={[0, 0, 0.002]} material={k.nightMat} renderOrder={1} userData={{ noCast: true }} />
      <mesh geometry={k.pane} position={[0, 0, 0.004]} material={k.starMat} renderOrder={2} userData={{ noCast: true }} />
      <mesh geometry={k.frame} material={k.trim} />
      <group ref={(r) => { shades.current[wi] = r }} position={[0, 0.33, 0.012]} scale={[1, 0.16, 1]}>
        <mesh position={[0, -0.5, 0]} material={k.ivory}><boxGeometry args={[0.52, 1, 0.012]} /></mesh>
        {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[0, -(i + 1) / 10, 0.007]} material={k.trim}><boxGeometry args={[0.5, 0.02, 0.004]} /></mesh>)}
        <mesh position={[0, -1, 0.005]} material={k.trim}><boxGeometry args={[0.12, 0.06, 0.014]} /></mesh>
      </group>
    </group>)}
  </group>
}

function Seat({ k, m }) {
  const back = useRef(), cush = useRef(), leg = useRef(), t = useRef(0)
  useFrame((_, d) => {
    t.current = MathUtils.damp(t.current, suite.get().bed ? 1 : 0, 3.5, d)
    const v = t.current
    back.current.rotation.x = MathUtils.lerp(-0.28, -1.42, v)
    back.current.position.set(0, MathUtils.lerp(0.4, 0.38, v), MathUtils.lerp(-0.52, 0.3, v))
    cush.current.position.z = 0.4 * v
    leg.current.position.z = 0.4 * v
  })
  return <group position={[0.22, FLOOR, -0.1]}>
    <RoundedBox args={[0.96, 0.28, 1.5]} radius={0.06} smoothness={4} position={[0, 0.14, 0.1]} material={m.walnut} />
    <group ref={cush}>
      <RoundedBox args={[0.74, 0.14, 0.62]} radius={0.06} smoothness={5} position={[0, 0.34, -0.05]} material={k.nappa} />
      {[-0.25, -0.1, 0.05, 0.2].map((z) => <mesh key={z} position={[0, 0.413, z]} material={k.caramel}><boxGeometry args={[0.68, 0.004, 0.004]} /></mesh>)}
      {[-0.2, 0, 0.2].map((x) => <mesh key={x} position={[x, 0.413, -0.02]} material={k.caramel}><boxGeometry args={[0.004, 0.004, 0.56]} /></mesh>)}
    </group>
    <group ref={leg}>
      <RoundedBox args={[0.62, 0.13, 0.46]} radius={0.06} smoothness={5} position={[0, 0.3, 0.5]} rotation={[0.1, 0, 0]} material={k.nappa} />
      <mesh position={[0, 0.4, 0.262]} material={k.caramel}><boxGeometry args={[0.72, 0.012, 0.012]} /></mesh>
    </group>
    <group ref={back} position={[0, 0.4, -0.52]} rotation={[-0.28, 0, 0]}>
      <RoundedBox args={[0.7, 0.88, 0.2]} radius={0.08} smoothness={5} position={[0, 0.44, 0]} material={k.nappa} />
      <RoundedBox args={[0.46, 0.3, 0.17]} radius={0.07} smoothness={5} position={[0, 0.98, 0.03]} material={k.nappa} />
      {[-1, 1].map((s) => <group key={s}>
        <RoundedBox args={[0.12, 0.34, 0.2]} radius={0.05} smoothness={4} position={[s * 0.29, 0.96, 0.08]} rotation={[0, -s * 0.35, 0]} material={k.nappa} />
        <RoundedBox args={[0.11, 0.6, 0.22]} radius={0.05} smoothness={4} position={[s * 0.4, 0.36, 0.08]} rotation={[0, -s * 0.2, 0]} material={k.nappa} />
        <mesh position={[s * 0.35, 0.96, 0.17]} material={k.caramel}><boxGeometry args={[0.012, 0.34, 0.012]} /></mesh>
      </group>)}
      <mesh position={[0, 1.13, 0.1]} material={k.caramel}><boxGeometry args={[0.46, 0.012, 0.012]} /></mesh>
      {[0.2, 0.34, 0.48, 0.62].map((y) => <mesh key={y} position={[0, y, 0.102]} material={k.caramel}><boxGeometry args={[0.5, 0.004, 0.004]} /></mesh>)}
      {[-0.15, 0.15].map((x) => <mesh key={x} position={[x, 0.42, 0.102]} material={k.caramel}><boxGeometry args={[0.004, 0.5, 0.004]} /></mesh>)}
    </group>
    {[-1, 1].map((s) => <group key={s} position={[s * 0.47, 0, -0.1]}>
      <RoundedBox args={[0.13, 0.3, 0.95]} radius={0.05} smoothness={4} position={[0, 0.2, 0]} material={k.nappa} />
      <RoundedBox args={[0.15, 0.04, 0.98]} radius={0.015} smoothness={3} position={[0, 0.37, 0]} material={m.walnut} />
    </group>)}
    <mesh position={[0.47, 0.391, 0]} material={k.brass}><boxGeometry args={[0.11, 0.006, 0.19]} /></mesh>
    <mesh position={[0.47, 0.395, 0]} rotation={[-Math.PI / 2, 0, 0]} material={k.uiGlow} userData={{ noCast: true }}><planeGeometry args={[0.09, 0.17]} /></mesh>
  </group>
}

function Credenza({ k, m }) {
  const top = FLOOR + 0.56, lamp = useRef()
  useFrame(() => { lamp.current.intensity = 1.2 + tone.n * 4.5 })
  return <>
    <RoundedBox args={[0.74, 0.56, 1.1]} radius={0.025} smoothness={4} position={[-0.72, FLOOR + 0.28, -0.25]} material={m.walnut} />
    <mesh position={[-0.345, FLOOR + 0.045, -0.25]} material={k.led}><boxGeometry args={[0.012, 0.016, 1.0]} /></mesh>
    <mesh position={[-0.15, FLOOR + 0.026, -0.25]} rotation={[-Math.PI / 2, 0, 0]} material={k.floorGlow} userData={{ noCast: true }}><planeGeometry args={[0.55, 1.3]} /></mesh>
    {[-0.5, 0].map((z) => [0.4, 0.18].map((y) => <mesh key={`${z}${y}`} position={[-0.349, FLOOR + y, z]} material={k.brass}><boxGeometry args={[0.012, 0.02, 0.2]} /></mesh>))}
    <group position={[-0.6, top, -0.05]}>
      <mesh material={k.china}><latheGeometry args={[SAUCER, 32]} /></mesh>
      <mesh position={[0, 0.014, 0]} rotation={[Math.PI / 2, 0, 0]} material={k.brass}><torusGeometry args={[0.095, 0.003, 6, 32]} /></mesh>
      <mesh position={[0, 0.008, 0]} material={k.china}><latheGeometry args={[CUP, 32]} /></mesh>
      <mesh position={[0, 0.06, 0]} material={k.chai}><cylinderGeometry args={[0.045, 0.046, 0.006, 24]} /></mesh>
      <mesh position={[0, 0.07, 0]} rotation={[Math.PI / 2, 0, 0]} material={k.brass}><torusGeometry args={[0.054, 0.004, 6, 28]} /></mesh>
      <mesh position={[0.06, 0.04, 0]} material={k.china}><torusGeometry args={[0.017, 0.005, 6, 16]} /></mesh>
      <Steam position={[0, 0.085, 0]} rise={0.14} size={0.8} />
      <Glint k={k} position={[0.02, 0.072, 0.02]} size={0.06} phase={1.3} />
    </group>
    <group position={[-0.9, top, -0.62]}>
      <mesh position={[0, 0.009, 0]} material={k.brass}><cylinderGeometry args={[0.06, 0.065, 0.018, 24]} /></mesh>
      <mesh position={[0, 0.168, 0]} material={k.brass}><cylinderGeometry args={[0.007, 0.007, 0.3, 10]} /></mesh>
      <mesh position={[0, 0.33, 0]} material={k.brass}><cylinderGeometry args={[0.03, 0.075, 0.1, 24, 1, true]} /></mesh>
      <mesh position={[0, 0.33, 0]} material={k.led}><cylinderGeometry args={[0.027, 0.071, 0.096, 24, 1, true]} /></mesh>
      <mesh position={[0, 0.31, 0]} material={k.bulb}><sphereGeometry args={[0.02, 12, 10]} /></mesh>
      <pointLight ref={lamp} position={[0, 0.29, 0]} color="#FFC98A" intensity={1.2} distance={2.5} decay={2} />
    </group>
    <mesh position={[-0.78, top + 0.003, -0.4]} rotation={[-Math.PI / 2, 0, 0]} material={k.glowMat} userData={{ noCast: true }}><planeGeometry args={[0.7, 0.7]} /></mesh>
    <group position={[-0.68, top, 0.12]} rotation={[0, 0.25, 0]}>
      <RoundedBox args={[0.2, 0.05, 0.13]} radius={0.02} smoothness={3} position={[0, 0.025, 0]} material={k.caramel} />
      <mesh position={[0, 0.052, 0]} material={k.brass}><boxGeometry args={[0.19, 0.006, 0.006]} /></mesh>
    </group>
  </>
}

function Dining({ k, m }) {
  const table = useRef(), t = useRef(0)
  useFrame((_, d) => {
    t.current = MathUtils.damp(t.current, suite.get().bed ? 1 : 0, 3.5, d)
    table.current.position.x = 0.335 + 0.2 * t.current
  })
  const saffron = [[-0.03, 0.123, 0.02], [0.02, 0.126, -0.03], [0.04, 0.12, 0.03], [-0.01, 0.128, -0.01], [0, 0.12, 0.05], [-0.05, 0.115, -0.02]]
  return <>
    <RoundedBox args={[0.1, 0.66, 0.3]} radius={0.02} smoothness={3} position={[0.86, FLOOR + 0.33, 0.3]} material={m.walnut} />
    <mesh position={[0.86, FLOOR + 0.2, 0.3]} material={k.brass}><boxGeometry args={[0.104, 0.02, 0.304]} /></mesh>
    <group ref={table} position={[0.335, FLOOR + 0.68, 0.3]}>
      <RoundedBox args={[1.13, 0.035, 0.6]} radius={0.012} smoothness={3} material={m.walnut} />
      <group position={[-0.115, 0.0175, 0]}>
        <RoundedBox args={[0.9, 0.012, 0.5]} radius={0.006} smoothness={3} position={[0, 0.006, 0]} material={k.brass} />
        <RoundedBox args={[0.86, 0.01, 0.46]} radius={0.005} smoothness={3} position={[0, 0.017, 0]} material={k.china} />
        <group position={[0, 0.022, 0]}>
          <group position={[-0.27, 0, -0.08]}>
            <mesh material={k.copper}><latheGeometry args={[HANDI, 32]} /></mesh>
            <mesh position={[0, 0.082, 0]} scale={[1, 0.42, 1]} material={k.biryani}><sphereGeometry args={[0.105, 24, 16]} /></mesh>
            {saffron.map(([x, y, z], i) => <mesh key={i} position={[x, y, z]} material={k.saffron}><sphereGeometry args={[0.007, 8, 6]} /></mesh>)}
            {[-1, 1].map((s) => <mesh key={s} position={[s * 0.135, 0.08, 0]} rotation={[0, Math.PI / 2, 0]} material={k.copper}><torusGeometry args={[0.02, 0.006, 8, 16]} /></mesh>)}
            <Steam position={[0, 0.14, 0]} rise={0.2} size={1.4} count={4} />
            <Glint k={k} position={[0.1, 0.098, 0.05]} size={0.07} />
            <Glint k={k} position={[-0.04, 0.135, 0.02]} size={0.06} phase={2.4} />
          </group>
          <group position={[-0.27, 0, 0.155]}>
            <mesh material={k.china}><latheGeometry args={[RAITA, 28]} /></mesh>
            <mesh position={[0, 0.04, 0]} material={k.raita}><cylinderGeometry args={[0.058, 0.06, 0.01, 20]} /></mesh>
            {[[-0.015, 0.047, 0.01], [0.02, 0.047, -0.015]].map(([x, y, z], i) => <mesh key={i} position={[x, y, z]} material={k.saffron}><sphereGeometry args={[0.005, 6, 5]} /></mesh>)}
          </group>
          <group position={[0, 0, -0.105]}>
            <mesh material={k.brass}><latheGeometry args={[KATORI, 28]} /></mesh>
            <mesh position={[0, 0.046, 0]} material={k.curry}><cylinderGeometry args={[0.068, 0.07, 0.012, 22]} /></mesh>
            {[[-0.025, 0.06, 0.01], [0.02, 0.06, -0.02], [0.025, 0.06, 0.025]].map(([x, y, z], i) => <mesh key={i} position={[x, y, z]} scale={[1, 0.7, 1]} material={k.tikka}><sphereGeometry args={[0.015, 10, 8]} /></mesh>)}
            <mesh position={[0, 0.054, 0]} rotation={[Math.PI / 2, 0, 0]} material={k.china}><torusGeometry args={[0.03, 0.004, 6, 20]} /></mesh>
          </group>
          <group position={[0, 0, 0.095]}>
            <mesh material={k.brass}><latheGeometry args={[KATORI, 28]} /></mesh>
            <mesh position={[0, 0.046, 0]} material={k.dal}><cylinderGeometry args={[0.068, 0.07, 0.012, 22]} /></mesh>
            <mesh position={[0, 0.054, 0]} scale={[1, 0.4, 1]} material={k.china}><sphereGeometry args={[0.014, 10, 8]} /></mesh>
          </group>
          <group position={[0.22, 0, -0.03]}>
            <mesh position={[0, 0.003, 0]} material={k.linen}><boxGeometry args={[0.22, 0.006, 0.3]} /></mesh>
            {[0, 1, 2].map((i) => <RoundedBox key={i} args={[0.17, 0.02, 0.12]} radius={0.008} smoothness={3} position={[0, 0.016 + i * 0.018, (i - 1) * 0.015]} rotation={[0, (i - 1) * 0.12, 0]} material={k.naan} />)}
            {[[-0.04, 0.003], [0.02, -0.02], [0.05, 0.025]].map(([x, z], i) => <mesh key={i} position={[x, 0.056, z]} scale={[1, 0.4, 1]} material={k.mint}><sphereGeometry args={[0.007, 8, 6]} /></mesh>)}
          </group>
          <group position={[0.365, 0.003, 0]}>
            <mesh position={[0, 0, -0.03]} material={k.gold}><boxGeometry args={[0.01, 0.004, 0.12]} /></mesh>
            <mesh position={[0, 0, 0.055]} material={k.gold}><boxGeometry args={[0.024, 0.004, 0.05]} /></mesh>
            {[-0.008, 0, 0.008].map((x) => <mesh key={x} position={[x, 0, 0.0925]} material={k.gold}><boxGeometry args={[0.004, 0.004, 0.025]} /></mesh>)}
          </group>
          <group position={[0.405, 0.003, 0]}>
            <mesh position={[0, 0, -0.035]} material={k.gold}><boxGeometry args={[0.012, 0.004, 0.11]} /></mesh>
            <mesh position={[0, 0, 0.065]} material={k.gold}><boxGeometry args={[0.018, 0.003, 0.09]} /></mesh>
          </group>
        </group>
      </group>
      <group position={[0.43, 0.0175, -0.12]}>
        <mesh material={k.crystal}><latheGeometry args={[GLASS, 28]} /></mesh>
        <mesh material={k.lassi}><latheGeometry args={[LASSI, 28]} /></mesh>
        <mesh position={[0, 0.198, 0]} scale={[1, 0.3, 1]} material={k.mint}><sphereGeometry args={[0.014, 8, 6]} /></mesh>
      </group>
    </group>
  </>
}

function Screen({ k }) {
  const icons = useRef([])
  useFrame(({ clock }) => {
    const t = 0.08 + ((clock.elapsedTime * 0.045) % 1) * 0.84
    const [px, py] = bez(t), [dx, dy] = dbez(t)
    icons.current.forEach((o) => {
      if (!o) return
      o.position.set((px / 512 - 0.5) * 0.82, (0.5 - py / 288) * 0.46, 0.004)
      o.rotation.z = Math.atan2(-dy * 0.46 / 288, dx * 0.82 / 512)
    })
  })
  return <group position={[0.22, FLOOR + 0.95, 1.5]}>
    <RoundedBox args={[0.96, 0.56, 0.08]} radius={0.02} smoothness={3} position={[0, 0.28, 0]} material={k.charcoal} />
    <RoundedBox args={[0.88, 0.5, 0.084]} radius={0.01} smoothness={3} position={[0, 0.28, 0]} material={k.brass} />
    {[1, -1].map((s, i) => <group key={s} position={[0, 0.28, s * 0.044]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
      <mesh material={k.mapMat} userData={{ noCast: true }}><planeGeometry args={[0.82, 0.46]} /></mesh>
      <mesh ref={(r) => { icons.current[i] = r }} geometry={k.planeGeo} material={k.planeMat} scale={0.06} userData={{ noCast: true }} />
    </group>)}
  </group>
}

function Console({ k, m }) {
  return <>
    <RoundedBox args={[2.19, 0.95, 0.5]} radius={0.03} smoothness={4} position={[0.005, FLOOR + 0.475, 1.35]} material={m.walnut} />
    <mesh position={[0.005, FLOOR + 0.956, 1.12]} material={k.brass}><boxGeometry args={[2.15, 0.012, 0.02]} /></mesh>
    <mesh position={[0.005, FLOOR + 0.62, 1.098]} material={k.brass}><boxGeometry args={[2.19, 0.012, 0.006]} /></mesh>
    <mesh position={[0.005, FLOOR + 0.3, 1.098]} material={k.charcoal}><boxGeometry args={[2.0, 0.34, 0.006]} /></mesh>
    <Screen k={k} />
    <RoundedBox args={[0.62, 0.22, 0.3]} radius={0.06} smoothness={4} position={[0.22, FLOOR + 0.11, 1.0]} material={k.nappa} />
    <mesh position={[0.22, FLOOR + 0.222, 1.0]} material={k.caramel}><boxGeometry args={[0.5, 0.006, 0.006]} /></mesh>
  </>
}

function Pins({ day }) {
  const { pins, active } = useSuite()
  const controls = useThree((s) => s.controls)
  const [drag, setDrag] = useState(false)
  useEffect(() => {
    if (!controls) return
    const a = () => setDrag(true), b = () => setDrag(false)
    controls.addEventListener('start', a); controls.addEventListener('end', b)
    return () => { controls.removeEventListener('start', a); controls.removeEventListener('end', b) }
  }, [controls])
  const show = pins && !drag
  return PINS.map((p, i) => {
    const on = active === i
    return <Html key={p.id} position={p.at} center zIndexRange={[20, 0]} pointerEvents="none">
      <button aria-label={p.title} tabIndex={show ? 0 : -1} onClick={() => suite.go(on ? null : i)}
        className="relative flex h-7 w-7 items-center justify-center rounded-full text-[15px] font-medium leading-none backdrop-blur-md"
        style={{
          background: on ? (day ? '#18181B' : '#F4EFE6') : (day ? 'rgba(255,255,255,.85)' : 'rgba(18,22,29,.82)'),
          color: on ? (day ? '#FFFFFF' : '#0E1116') : (day ? '#18181B' : '#F4EFE6'),
          border: day ? '1px solid rgba(24,24,27,.14)' : '1px solid rgba(255,255,255,.22)',
          boxShadow: day ? '0 4px 14px rgba(24,24,27,.14)' : '0 4px 18px rgba(0,0,0,.5)',
          opacity: show ? 1 : 0, transform: show ? 'scale(1)' : 'scale(.6)', pointerEvents: show ? 'auto' : 'none',
          transition: 'opacity .3s, transform .3s, background .5s, color .5s'
        }}>
        {!on && show && <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-full" style={{ background: day ? 'rgba(255,255,255,.7)' : 'rgba(255,184,77,.45)' }} />}
        <span className="relative">{on ? p.n : '+'}</span>
      </button>
    </Html>
  })
}

export default function CabinSuite({ day }) {
  const root = useRef(), amber = useRef()
  const m = useMemo(createMaterials, [])
  const k = useMemo(makeKit, [])
  const slats = useMemo(() => (o, i) => { o.position.set(-0.98 + i * 0.075, FLOOR + 0.86, -1.0); o.rotation.set(0, 0, 0) }, [])
  useEffect(() => () => {
    disposeMaterials(m)
    Object.values(k).forEach((v) => v && typeof v.dispose === 'function' && v.dispose())
  }, [m, k])
  useEffect(() => {
    root.current.traverse((o) => { if (o.isMesh) { o.castShadow = !o.userData.noCast; o.receiveShadow = true } })
  }, [day])
  useFrame(({ clock }) => {
    const n = tone.n, e = clock.elapsedTime
    k.led.emissiveIntensity = n * 2.6
    k.bulb.emissiveIntensity = 1.2 + n * 3.8
    k.nightMat.opacity = n
    k.starMat.opacity = n * (0.6 + 0.25 * Math.sin(e * 1.9) + 0.15 * Math.sin(e * 4.3))
    k.floorGlow.opacity = n * 0.6
    k.shaftMat.opacity = (1 - n) * 0.3
    amber.current.intensity = n * 3
  })
  return <group>
    <group ref={root}>
      <Shell k={k} m={m} slats={slats} />
      <Door k={k} m={m} />
      <Wall k={k} />
      <Credenza k={k} m={m} />
      <Seat k={k} m={m} />
      <Dining k={k} m={m} />
      <Console k={k} m={m} />
    </group>
    <pointLight ref={amber} position={[0, FLOOR + 1.6, 0.3]} color="#FFB84D" intensity={0} distance={4} decay={2} />
    <Pins day={day} />
  </group>
}