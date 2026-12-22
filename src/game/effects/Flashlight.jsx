import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector3 } from 'three'
import { useGame } from '../../store/gameStore.js'

const d = new Vector3()

// Spotlight on the camera that drains the battery while on. Intensity (not visibility) toggles so shaders never recompile.
export default function Flashlight() {
  const lamp = useRef(), aim = useRef(), acc = useRef(0)
  const { camera } = useThree()
  useEffect(() => { lamp.current.target = aim.current }, [])
  useFrame((_, dt) => {
    const g = useGame.getState(), on = g.light && g.battery > 0
    lamp.current.intensity = on ? 160 : 0
    lamp.current.position.copy(camera.position)
    aim.current.position.copy(camera.position).addScaledVector(camera.getWorldDirection(d), 10)
    if (on && g.screen === 'playing' && (acc.current += dt * 1.2) >= 1) { g.drainBattery(Math.floor(acc.current)); acc.current %= 1 }
  })
  return (
    <>
      <spotLight ref={lamp} angle={0.45} penumbra={0.7} distance={45} color="#ffe6bf" />
      <object3D ref={aim} />
    </>
  )
}
