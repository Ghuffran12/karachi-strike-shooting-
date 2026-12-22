import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import Humanoid from '../game/characters/Humanoid.jsx'
import { CHARS } from '../game/progression/progress.js'
import { WEAPONS } from '../game/combat/weapons.js'

function Spin({ children }) {
  const g = useRef()
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * 0.8 })
  return <group ref={g}>{children}</group>
}
function Person({ id }) {
  const rig = useMemo(() => ({ arms: [] }), [])
  useFrame(() => rig.arms.forEach((a) => a && (a.rotation.x = 1.3)))
  return <group position={[0, -0.9, 0]}><Humanoid rig={rig} gun={WEAPONS.rifle.model} cloth={CHARS[id].cloth} /></group>
}
function Gun({ id }) {
  const [w, h, l, c] = WEAPONS[id].model
  return (
    <group scale={2.2}>
      <mesh><boxGeometry args={[w, h, l]} /><meshLambertMaterial color={c} /></mesh>
      <mesh position={[0, -h, l * 0.25]}><boxGeometry args={[w * 0.8, h * 1.4, 0.08]} /><meshLambertMaterial color="#222" /></mesh>
    </group>
  )
}

// Rotating 3D preview of a character or a piece of equipment.
export default function Preview({ kind, id }) {
  return (
    <div className="prev">
      <Canvas dpr={1} camera={{ position: [0, 0.4, kind === 'char' ? 3.6 : 3.2], fov: 40 }}>
        <ambientLight intensity={0.9} />
        <directionalLight position={[3, 4, 3]} intensity={1.4} />
        <Spin>{kind === 'char' ? <Person id={id} /> : <Gun id={id} />}</Spin>
      </Canvas>
    </div>
  )
}
