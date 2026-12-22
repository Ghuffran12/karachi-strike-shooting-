import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RigidBody } from '@react-three/rapier'
import { cur } from '../missions/index.js'
import { useGame } from '../../store/gameStore.js'

const SOLID = { solid: true }, CEIL = { solid: true, ceil: true }

function Lamp({ x, z, flicker }) {
  const l = useRef()
  useFrame(() => { if (flicker && l.current) l.current.intensity = Math.random() > 0.93 ? 4 : 40 })
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 2.25, 0]}><cylinderGeometry args={[0.07, 0.09, 4.5, 6]} /><meshLambertMaterial color="#222" /></mesh>
      <pointLight ref={l} position={[0, 4.6, 0]} intensity={40} distance={26} color="#ffc98a" />
    </group>
  )
}

// Renders any map from its data: roads (visual), solid blocks (walls, roofs, ramps, platforms) and street lamps.
export default function World() {
  const M = cur.m, h = M.half, mode = useGame((s) => s.mode), gfx = useGame((s) => s.settings.gfx)
  const safe = M.safe || [M.spawn[0], M.spawn[2]]
  const wall = (p, s, k) => <mesh key={k} position={p} userData={SOLID}><boxGeometry args={s} /><meshLambertMaterial color="#15171c" /></mesh>
  return (
    <>
      {M.roads.map(([x, z, w, d, c], i) => <mesh key={'r' + i} rotation-x={-Math.PI / 2} position={[x, 0.02, z]}><planeGeometry args={[w, d]} /><meshLambertMaterial color={c} /></mesh>)}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, -0.5, 0]} userData={SOLID}><boxGeometry args={[h * 2 + 20, 1, h * 2 + 20]} /><meshLambertMaterial color={M.mood.ground} /></mesh>
        {[-h, h].map((v) => wall([v, 2, 0], [1, 4, h * 2], 'x' + v))}
        {[-h, h].map((v) => wall([0, 2, v], [h * 2, 4, 1], 'z' + v))}
        {M.blocks.map(([x, z, w, d, hh, c, y = 0, rx = 0, rz = 0], i) => (
          <mesh key={i} position={[x, y + hh / 2, z]} rotation={[rx, 0, rz]} userData={y >= 6 ? CEIL : SOLID}>
            <boxGeometry args={[w, hh, d]} /><meshLambertMaterial color={c} />
          </mesh>
        ))}
      </RigidBody>
      {M.lamps.slice(0, gfx === 'low' ? 2 : M.lamps.length).map(([x, z], i) => <Lamp key={i} x={x} z={z} flicker={i % 2 === 0} />)}
      {mode === 'survival' && (
        <mesh position={[safe[0], 0.07, safe[1]]} rotation-x={-Math.PI / 2}><ringGeometry args={[4.4, 5, 40]} /><meshBasicMaterial color="#3dff8a" /></mesh>
      )}
    </>
  )
}
