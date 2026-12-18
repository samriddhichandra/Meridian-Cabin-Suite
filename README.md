# Meridian Cabin Suite

A browser-based 3D concept for exploring a private airline cabin suite. The scene is built with React Three Fiber and Three.js, with a responsive overlay for changing camera views, switching between daylight and starlight, toggling the suite door and lie-flat bed, and inspecting feature pins. The booking dialog is a front-end inquiry demo and does not submit or store information.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Getting started

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. The development server supports hot reload.

## Available commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint |

## Project structure

- `src/App.jsx` — application state and lazy-loaded scene setup
- `src/components/3d/SceneCanvas.jsx` — Three.js canvas, lighting, camera controls, and scene framing
- `src/components/3d/CabinSuite.jsx` — cabin geometry, materials, feature pins, and interactive suite state
- `src/components/ui/OverlayUI.jsx` — camera and lighting controls, feature details, and inquiry dialog
- `src/components/ui/SceneSkeleton.jsx` — loading fallback while the 3D scene loads
- `src/utils/config.js` — view presets and shared visual constants
- `src/utils/materials.js` — procedural texture and material creation

## Notes

The scene uses procedural geometry and canvas-generated textures; it does not require external 3D model files. Inter and some Three.js environment resources are loaded at runtime, so an internet connection may be needed for those resources. The inquiry confirmation is illustrative only; connect a booking or contact service before using it to collect real inquiries.
