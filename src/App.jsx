import React, { lazy, Suspense, useState } from 'react'
import OverlayUI from './components/ui/OverlayUI'
import SceneSkeleton from './components/ui/SceneSkeleton'
import { COLORS, VIEWS } from './utils/config'

const SceneCanvas = lazy(() => import('./components/3d/SceneCanvas'))

export default function App() {
  const [view, setView] = useState(VIEWS[0])
  const [day, setDay] = useState(true)
  return (
    <div className="fixed inset-0 overflow-hidden" style={{ background: COLORS.paper, fontFamily: 'Inter, "Helvetica Neue", Helvetica, Arial, sans-serif' }}>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&display=swap" />
      <Suspense fallback={<SceneSkeleton />}>
        <SceneCanvas view={view} day={day} />
      </Suspense>
      <OverlayUI view={view} onView={setView} day={day} onDay={setDay} />
    </div>
  )
}
