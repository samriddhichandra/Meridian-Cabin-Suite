import {
  CanvasTexture, Color, DoubleSide, MeshBasicMaterial, MeshPhysicalMaterial,
  MeshStandardMaterial, RepeatWrapping, SRGBColorSpace,
} from 'three'

const tex = (w, h, draw, { rep = [1, 1], color = false } = {}) => {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new CanvasTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(...rep); t.anisotropy = 8
  if (color) t.colorSpace = SRGBColorSpace
  return t
}
const grain = (c, w, h, base, a, n) => {
  c.fillStyle = base; c.fillRect(0, 0, w, h)
  for (let i = 0; i < n; i++) {
    const v = Math.random() < 0.5 ? 0 : 255
    c.fillStyle = `rgba(${v},${v},${v},${Math.random() * a})`
    c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2)
  }
}
const drawLeather = (c, w, h, col) => {
  grain(c, w, h, col ? '#EAE4D7' : '#999', 0.12, 9000)
  c.fillStyle = col ? 'rgba(95,80,58,.5)' : '#111'
  for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) {
    c.beginPath(); c.arc((x + 0.5) * 16, (y + 0.5) * 16, 2, 0, 7); c.fill()
  }
}
const drawWalnut = (c, w, h, col) => {
  c.fillStyle = col ? '#4A3525' : '#808080'; c.fillRect(0, 0, w, h)
  for (let i = 0; i < 260; i++) {
    const y = Math.random() * h, a = Math.random() * 0.25, dark = Math.random() < 0.5
    c.strokeStyle = col
      ? (dark ? `rgba(20,10,5,${a})` : `rgba(150,105,70,${a * 0.7})`)
      : `rgba(${dark ? 0 : 255},${dark ? 0 : 255},${dark ? 0 : 255},${a})`
    c.lineWidth = 0.5 + Math.random() * 2
    c.beginPath(); c.moveTo(0, y)
    for (let x = 0; x <= w; x += 32) c.lineTo(x, y + Math.sin(x * 0.02 + i) * 3 + Math.sin(x * 0.005 + i * 2) * 6)
    c.stroke()
  }
}
const drawBrushed = (c, w, h) => {
  for (let y = 0; y < h; y++) { const g = 95 + Math.random() * 75; c.fillStyle = `rgb(${g},${g},${g})`; c.fillRect(0, y, w, 1) }
}
const drawKnit = (c, w, h) => {
  c.fillStyle = '#808080'; c.fillRect(0, 0, w, h)
  for (let x = 0; x < w; x += 32) {
    const g = c.createLinearGradient(x, 0, x + 32, 0)
    g.addColorStop(0, '#555'); g.addColorStop(0.5, '#d0d0d0'); g.addColorStop(1, '#555')
    c.fillStyle = g; c.fillRect(x, 0, 32, h)
  }
}
const drawSky = (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#86B4E6'); g.addColorStop(0.55, '#CDE2F5'); g.addColorStop(1, '#FFF5E2')
  c.fillStyle = g; c.fillRect(0, 0, w, h)
  ;[[0.3, 0.62, 0.35], [0.75, 0.78, 0.4], [0.5, 0.4, 0.22]].forEach(([x, y, r]) => {
    const rg = c.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * w)
    rg.addColorStop(0, 'rgba(255,255,255,.85)'); rg.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = rg; c.fillRect(0, 0, w, h)
  })
}
const drawScreen = (c, w, h) => {
  c.fillStyle = '#0A0A0A'; c.fillRect(0, 0, w, h)
  c.fillStyle = '#F2F0EA'; c.font = '300 120px Inter, Helvetica, Arial'; c.fillText('07:42', 48, 160)
  c.fillStyle = '#9A978F'; c.font = '400 26px Inter, Helvetica, Arial'
  c.fillText('Meridian 218 to Lisbon', 52, 214); c.fillText('6h 12m remaining', 52, 250)
  c.fillStyle = '#4A4944'; c.fillRect(52, 320, w - 104, 2)
  c.fillStyle = '#F2F0EA'; c.fillRect(52, 320, (w - 104) * 0.62, 2)
  c.beginPath(); c.arc(52 + (w - 104) * 0.62, 321, 7, 0, 7); c.fill()
}

export const createMaterials = () => {
  const P = (o) => new MeshPhysicalMaterial(o)
  const lC = tex(256, 256, (c, w, h) => drawLeather(c, w, h, true), { color: true, rep: [3, 3] })
  const lB = tex(256, 256, (c, w, h) => drawLeather(c, w, h, false), { rep: [3, 3] })
  const wC = tex(512, 512, (c, w, h) => drawWalnut(c, w, h, true), { color: true })
  const wB = tex(512, 512, (c, w, h) => drawWalnut(c, w, h, false))
  const aR = tex(256, 256, drawBrushed, { rep: [3, 3] })
  const woolB = tex(256, 256, (c, w, h) => grain(c, w, h, '#888', 0.35, 26000), { rep: [8, 3] })
  const noiseB = tex(256, 256, (c, w, h) => grain(c, w, h, '#888', 0.2, 12000), { rep: [8, 8] })
  const knitB = tex(256, 256, drawKnit, { rep: [6, 4] })
  const sky = tex(128, 256, drawSky, { color: true })
  const scr = tex(640, 400, drawScreen, { color: true })
  return {
    leather: P({ map: lC, bumpMap: lB, bumpScale: 1.6, roughnessMap: lB, roughness: 1, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new Color('#FFF6E4'), clearcoat: 0.08, clearcoatRoughness: 0.6 }),
    walnut: P({ map: wC, bumpMap: wB, bumpScale: 0.7, roughness: 0.74 }),
    alu: P({ color: '#C8B9A6', metalness: 1, roughness: 1, roughnessMap: aR, bumpMap: aR, bumpScale: 0.3, anisotropy: 0.7 }),
    wool: P({ color: '#262729', bumpMap: woolB, bumpScale: 2, roughness: 1, sheen: 1, sheenRoughness: 0.8, sheenColor: new Color('#5A5B5E'), side: DoubleSide }),
    shell: P({ map: wC, bumpMap: wB, bumpScale: 0.7, roughness: 0.78, side: DoubleSide }),
    carpet: P({ color: '#D6D0C4', bumpMap: noiseB, bumpScale: 2.5, roughness: 1, sheen: 0.6 }),
    plinth: P({ color: '#ECE8DF', bumpMap: noiseB, bumpScale: 0.6, roughness: 0.88 }),
    knit: P({ color: '#D8CFBD', bumpMap: knitB, bumpScale: 3, roughness: 1, sheen: 1, sheenColor: new Color('#fff') }),
    ceramic: P({ color: '#F3EFE6', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1, side: DoubleSide }),
    coffee: P({ color: '#2B1B12', roughness: 0.15 }),
    body: P({ color: '#161618', roughness: 0.7 }),
    screen: new MeshStandardMaterial({ map: scr, emissiveMap: scr, emissive: '#fff', emissiveIntensity: 0.55, roughness: 0.6 }),
    sky: new MeshBasicMaterial({ map: sky, toneMapped: false }),
    shade: P({ color: '#EFEAE0', roughness: 0.9, side: DoubleSide }),
  }
}

export const disposeMaterials = (m) => {
  Object.values(m).forEach((mat) => {
    Object.values(mat).forEach((v) => v && v.isTexture && v.dispose())
    mat.dispose()
  })
}
