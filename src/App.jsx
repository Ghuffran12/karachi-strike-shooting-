import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import { useGame } from './store/gameStore.js'
import Hud from './ui/Hud.jsx'
import Atmosphere from './game/effects/Atmosphere.jsx'
import Flashlight from './game/effects/Flashlight.jsx'
import Cine from './game/cinematics/Cine.jsx'
import World from './game/maps/World.jsx'
import Interactables from './game/loot/Interactables.jsx'
import Npcs from './game/npcs/Npcs.jsx'
import Player from './game/player/Player.jsx'
import Zombies from './game/zombies/Zombies.jsx'
import Team from './game/modes/Team.jsx'
import Range from './game/modes/Range.jsx'

const DPR = { low: 1, medium: [1, 1.5], high: [1, 2] }

export default function App() {
  const screen = useGame((s) => s.screen), run = useGame((s) => s.run), mode = useGame((s) => s.mode), gfx = useGame((s) => s.settings.gfx)
  const zombies = mode === 'story' || mode === 'survival' || mode === 'free'
  return (
    <>
      {screen !== 'menu' && (
        <Canvas key={run} dpr={DPR[gfx]} camera={{ fov: 70, near: 0.1, far: 260, position: [0, 5, 28] }}>
          <Atmosphere />
          <Flashlight />
          <Cine />
          <Suspense fallback={null}>
            <Physics gravity={[0, -20, 0]} paused={screen !== 'playing'}>
              <World />
              {zombies && <><Interactables /><Npcs /><Zombies /></>}
              {mode === 'team' && <Team />}
              {mode === 'range' && <Range />}
              <Player />
            </Physics>
          </Suspense>
        </Canvas>
      )}
      <Hud />
    </>
  )
}
