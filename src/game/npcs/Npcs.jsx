import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import Humanoid from '../characters/Humanoid.jsx'
import { cur } from '../missions/index.js'
import { shared } from '../engine/shared.js'
import { useGame } from '../../store/gameStore.js'

const live = () => ['playing', 'cinematic'].includes(useGame.getState().screen)

// Civilians idle and look around. A survivor you send follows its route (ramps, doors, roads) and is counted on arrival.
function Person({ n, survivor }) {
  const g = useRef(), rig = useMemo(() => ({ arms: [] }), [])
  const s = useMemo(() => {
    const safe = survivor && shared.survivors[n.id] === 'safe', e = n.route?.at(-1)
    return { x: safe ? e[0] : n.x, z: safe ? e[1] : n.z, y: safe ? 0 : n.y || 0, wp: 0, seg: null, t: Math.random() * 6 }
  }, [])
  useFrame((_, rawDt) => {
    if (!g.current || !live()) return
    const dt = Math.min(rawDt, 0.05)
    let walking = false
    s.t += dt
    if (survivor && shared.survivors[n.id] === 'walking') {
      const [tx, tz, ty = 0] = n.route[s.wp]
      if (!s.seg || s.seg.wp !== s.wp) s.seg = { wp: s.wp, y0: s.y, len: Math.hypot(tx - s.x, tz - s.z) || 1 }
      const dx = tx - s.x, dz = tz - s.z, d = Math.hypot(dx, dz)
      if (d < 0.3) {
        if (++s.wp >= n.route.length) { shared.survivors[n.id] = 'safe'; useGame.getState().rescue() }
      } else {
        s.x += (dx / d) * 3 * dt; s.z += (dz / d) * 3 * dt
        s.y = s.seg.y0 + (ty - s.seg.y0) * Math.min(1, 1 - d / s.seg.len)
        g.current.rotation.y = Math.atan2(-dx, -dz); walking = true
      }
    } else g.current.rotation.y = n.face + Math.sin(s.t * 0.7) * 0.6
    g.current.position.set(s.x, s.y + (walking ? Math.abs(Math.sin(s.t * 9)) * 0.06 : 0), s.z)
    rig.arms.forEach((a, i) => a && (a.rotation.x = walking ? Math.sin(s.t * 9) * (i ? 0.7 : -0.7) : 0.05))
  })
  return <group ref={g} position={[s.x, s.y, s.z]}><Humanoid rig={rig} cloth={n.color} pants="#2a2f3a" /></group>
}

// Dogs and cats wander near home. They are never targets and never infected.
function Animal({ a }) {
  const g = useRef(), s = useMemo(() => ({ x: a.x, z: a.z, h: Math.random() * 6, t: 0 }), [])
  useFrame((_, rawDt) => {
    if (!g.current || !live()) return
    const dt = Math.min(rawDt, 0.05)
    s.t += dt; s.h += (Math.random() - 0.5) * dt * 5
    const nx = s.x + Math.sin(s.h) * a.speed * dt, nz = s.z + Math.cos(s.h) * a.speed * dt
    if (Math.hypot(nx - a.x, nz - a.z) < a.r) { s.x = nx; s.z = nz } else s.h += Math.PI * 0.5
    g.current.position.set(s.x, Math.abs(Math.sin(s.t * 8)) * 0.03, s.z)
    g.current.rotation.y = s.h
  })
  const part = (p, sz) => <mesh position={p.map((v) => v * a.k)}><boxGeometry args={sz.map((v) => v * a.k)} /><meshLambertMaterial color={a.color} /></mesh>
  return (
    <group ref={g} position={[a.x, 0, a.z]}>
      {part([0, 0.4, 0], [0.3, 0.3, 0.7])}
      {part([0, 0.55, 0.45], [0.2, 0.2, 0.22])}
      {[[0.1, 0.25], [-0.1, 0.25], [0.1, -0.25], [-0.1, -0.25]].map(([x, z], i) => <group key={i}>{part([x, 0.12, z], [0.07, 0.24, 0.07])}</group>)}
    </group>
  )
}

export default function Npcs() {
  const M = cur.m, gfx = useGame((s) => s.settings.gfx), npcs = M.npcs || []
  useMemo(() => {
    shared.survivors = {}
    const ri = (M.stages || []).findIndex((s) => s.type === 'rescue'), obj = useGame.getState().objective
    ;(M.survivors || []).forEach((s) => (shared.survivors[s.id] = useGame.getState().mode === 'story' && ri >= 0 && obj > ri ? 'safe' : 'waiting'))
  }, [])
  return (
    <>
      {(M.survivors || []).map((s) => <Person key={s.id} n={s} survivor />)}
      {npcs.slice(0, gfx === 'low' ? 2 : npcs.length).map((n) => <Person key={n.id} n={n} />)}
      {(M.animals || []).map((a) => <Animal key={a.id} a={a} />)}
    </>
  )
}
