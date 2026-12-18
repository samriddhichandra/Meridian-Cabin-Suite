import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { ACESFilmicToneMapping, Color, MathUtils, NeutralToneMapping, Vector3 } from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, OrbitControls } from '@react-three/drei'
import CabinSuite, { PINS, SUITE_POS, tone, useSuite } from './CabinSuite'

const DAY_BG = new Color('#F5F4F0'), NIGHT_BG = new Color('#0E1116')
const SUN_DAY = new Color('#FFF0D4'), SUN_NIGHT = new Color('#6E8BB5')
const FILL_DAY = new Color('#DDE8FF'), FILL_NIGHT = new Color('#33415C')

function Lights({ day }) {
  const sun = useRef(), fill = useRef(), scene = useThree((s) => s.scene)
  useState(() => { tone.n = day ? 0 : 1 })
  useFrame((_, d) => {
    tone.n = MathUtils.damp(tone.n, day ? 0 : 1, 2.2, d)
    const n = tone.n, L = MathUtils.lerp
    sun.current.intensity = L(2.6, 0.9, n)
    sun.current.color.lerpColors(SUN_DAY, SUN_NIGHT, n)
    fill.current.intensity = L(0.5, 0.18, n)
    fill.current.color.lerpColors(FILL_DAY, FILL_NIGHT, n)
    scene.environmentIntensity = L(1, 0.16, n)
    if (scene.background && scene.background.isColor) {
      scene.background.lerpColors(DAY_BG, NIGHT_BG, n)
      if (scene.fog) scene.fog.color.copy(scene.background)
    }
  })
  return (
    <>
      <directionalLight ref={sun} position={[5, 9, 6]} color="#FFF0D4" intensity={2.6} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-camera-near={1} shadow-camera-far={40} shadow-bias={-0.0003} shadow-normalBias={0.015} />
      <directionalLight ref={fill} position={[-4, 3, 5]} color="#DDE8FF" intensity={0.5} />
    </>
  )
}

function Rig({ view }) {
  const { camera, controls } = useThree()
  const goal = useRef(null)
  useEffect(() => { goal.current = { p: new Vector3(...view.pos), t: new Vector3(...view.target) } }, [view])
  useEffect(() => {
    if (!controls) return
    const stop = () => { goal.current = null }
    controls.addEventListener('start', stop)
    return () => controls.removeEventListener('start', stop)
  }, [controls])
  useFrame((_, d) => {
    const g = goal.current
    if (!g || !controls) return
    const k = 1 - Math.exp(-3.2 * d)
    camera.position.lerp(g.p, k); controls.target.lerp(g.t, k); controls.update()
    if (camera.position.distanceTo(g.p) < 0.01 && controls.target.distanceTo(g.t) < 0.01) goal.current = null
  })
  return null
}

export default function SceneCanvas({ view, day }) {
  const { active } = useSuite()
  const framedView = useMemo(() => {
    if (active !== null) return { ...view, pos: PINS[active].cam, target: PINS[active].target }
    if (view.id === 'overview') return { ...view, pos: [3.4, 2.7, 3.8], target: [0.2, 0.4, 0.1] }
    if (view.id === 'seat') return { ...view, pos: [3.2, 2.0, 3.2], target: [0.77, 0.6, 0.1] }
    return view
  }, [view, active])
  return (
    <Canvas shadows dpr={[1, 1.5]} frameloop="always" camera={{ position: [3.4, 2.7, 3.8], fov: 30, near: 0.1, far: 60 }}
      gl={{ antialias: true, stencil: true, toneMapping: NeutralToneMapping ?? ACESFilmicToneMapping, toneMappingExposure: 1 }}>
      <color attach="background" args={[day ? '#F5F4F0' : '#0E1116']} />
      <fog attach="fog" args={[day ? '#F5F4F0' : '#0E1116', 16, 34]} />
      <Suspense fallback={null}><Environment preset="studio" /></Suspense>
      <Lights day={day} />
      <group position={SUITE_POS}>
        <CabinSuite day={day} />
      </group>
      <ContactShadows frames={1} position={[SUITE_POS[0], SUITE_POS[1] + 0.002, 0]} opacity={0.35} scale={6} blur={2.2} far={2.2} resolution={512} color="#3A3328" />
      <OrbitControls makeDefault enablePan={false} enableDamping dampingFactor={0.06} minDistance={2} maxDistance={14} minPolarAngle={0.3} maxPolarAngle={1.5} />
      <Rig view={framedView} />
    </Canvas>
  )
}