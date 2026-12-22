import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { registry } from '../zombies/registry.js'
import { shared } from '../engine/shared.js'
import { useGame } from '../../store/gameStore.js'
import { sfx } from '../audio/sfx.js'

// Target tables: [x, z, radius, slide amplitude, slide speed]. The firing line is at z = 60.
const STAGES = {
  pistol: [
    { time: 40, t: [[-4, 48, 0.5], [4, 46, 0.5], [0, 42, 0.5], [-8, 40, 0.5], [8, 38, 0.5]] },
    { time: 40, t: [[-6, 44, 0.5], [6, 40, 0.5], [0, 36, 0.5, 6, 2], [0, 30, 0.45, 8, 3]] },
    { time: 40, t: [[-8, 42, 0.4, 5, 2.5], [8, 38, 0.4, 5, 3], [0, 32, 0.35, 9, 3.5], [0, 28, 0.35, 7, 4], [-4, 34, 0.4]] },
  ],
  rifle: [
    { time: 45, t: [[-6, 40, 0.6], [6, 34, 0.6], [0, 26, 0.6], [-12, 20, 0.6], [12, 16, 0.6]] },
    { time: 45, t: [[-8, 36, 0.5], [8, 28, 0.5], [0, 22, 0.5, 10, 2.5], [0, 12, 0.5, 12, 3]] },
    { time: 45, t: [[0, 30, 0.45, 12, 3], [0, 18, 0.45, 14, 3.5], [0, 6, 0.4, 14, 4], [-10, 24, 0.45], [10, 10, 0.45]] },
  ],
  sniper: [
    { time: 70, t: [[-8, 10, 0.7], [8, 0, 0.7], [0, -10, 0.7], [-14, -20, 0.8], [14, -30, 0.8], [0, -40, 0.9]] },
    { time: 70, t: [[-10, 0, 0.6], [10, -15, 0.6], [0, -25, 0.6, 12, 2.5], [0, -40, 0.65, 16, 3]] },
    { time: 70, t: [[0, -10, 0.5, 14, 3], [0, -30, 0.55, 18, 3.5], [0, -50, 0.6, 20, 4], [-12, -20, 0.55], [12, -45, 0.6]] },
  ],
  training: [{ time: 0, t: [[-8, 40, 0.6], [8, 36, 0.6], [0, 30, 0.5, 8, 2], [0, 20, 0.5, 10, 2.5], [-12, 10, 0.6], [12, 0, 0.6], [0, -10, 0.7, 14, 3]] }],
}
const LABEL = { sniper: 'SNIPER CHALLENGE', pistol: 'PISTOL CHALLENGE', rifle: 'RIFLE CHALLENGE', training: 'TRAINING GROUND' }

function Target({ t, id, onHit, respawn }) {
  const g = useRef(), ud = useMemo(() => ({ zid: id }), []), s = useMemo(() => ({ t: Math.random() * 6, down: 0 }), [])
  useEffect(() => {
    registry.set(id, {
      hit: (dmg, o = {}) => {
        if (ud.dead) return
        const ratio = o.point ? Math.hypot(o.point.x - g.current.position.x, o.point.y - 1.6) / t.r : 1
        ud.dead = true; s.down = 0.001
        onHit(ratio < 0.25 ? 10 : ratio < 0.6 ? 6 : 3)
      },
    })
    return () => registry.delete(id)
  }, [])
  useFrame((_, rawDt) => {
    if (!g.current || useGame.getState().screen !== 'playing') return
    const dt = Math.min(rawDt, 0.05)
    s.t += dt
    if (!ud.dead && t.amp) g.current.position.x = t.x + Math.sin((s.t * t.sp) / t.amp) * t.amp
    if (ud.dead) {
      s.down += dt
      g.current.rotation.x += (-Math.PI / 2 - g.current.rotation.x) * Math.min(1, dt * 8)
      if (respawn && s.down > 3) { ud.dead = false; s.down = 0; g.current.rotation.x = 0 }
    }
  })
  const disc = (r, z, c) => <mesh position={[0, 0, z]} rotation-x={Math.PI / 2}><cylinderGeometry args={[r, r, 0.1, 24]} /><meshBasicMaterial color={c} /></mesh>
  return (
    <group ref={g} position={[t.x, 1.6, t.z]}>
      <group userData={ud}>{disc(t.r, 0, '#d9482f')}{disc(t.r * 0.6, 0.06, '#f2f2f2')}{disc(t.r * 0.25, 0.12, '#d9482f')}</group>
      <mesh position={[0, -0.8 - t.r / 2, -0.1]}><boxGeometry args={[0.1, 1.6 + t.r, 0.1]} /><meshLambertMaterial color="#444" /></mesh>
    </group>
  )
}

// Shooting range: timed three-stage challenges (sniper, pistol, rifle) or the endless training ground.
export default function Range() {
  const kind = useGame.getState().range, stages = STAGES[kind], train = kind === 'training'
  const [si, setSi] = useState(0)
  const R = useMemo(() => ({ si: 0, t: stages[0].time, score: 0, hitStage: 0, over: false, infoT: 0 }), [])
  const list = useMemo(() => stages[si].t.map(([x, z, r, amp = 0, sp = 0], i) => ({ id: `r${si}_${i}`, x, z, r, amp, sp })), [si])
  const acc = () => (shared.shots ? Math.round((shared.hits / shared.shots) * 100) : 0)
  const onHit = (pts) => { R.score += pts; R.hitStage++; shared.hits++; sfx('pickup'); useGame.getState().notify(`+${pts}`) }

  useFrame((_, rawDt) => {
    const g = useGame.getState()
    if (g.screen !== 'playing' || R.over) return
    const dt = Math.min(rawDt, 0.05)
    if (train) {
      const a = g.ammo[g.weapon]
      if (a.reserve < 20) useGame.setState({ ammo: { ...g.ammo, [g.weapon]: { ...a, reserve: 90 } } })
    } else R.t -= dt
    const left = list.length - R.hitStage
    if (!train && (left === 0 || R.t <= 0)) {
      if (left === 0) { const bonus = Math.floor(R.t) * 2; R.score += bonus; g.notify(`STAGE CLEARED. TIME BONUS ${bonus}`) }
      if (R.si + 1 < stages.length) { R.si++; R.hitStage = 0; R.t = stages[R.si].time; setSi(R.si); sfx('round') }
      else {
        R.over = true
        g.finish({ title: 'CHALLENGE COMPLETE', sub: `${LABEL[kind]}: score ${R.score}, accuracy ${acc()}% (${shared.hits} hits from ${shared.shots} shots).` }, 'range:' + kind, R.score)
        if (kind === 'sniper' && R.score >= 150) g.award('sharp')
      }
      return
    }
    if ((R.infoT -= dt) <= 0) {
      R.infoT = 0.4
      useGame.setState({ info: train
        ? [LABEL[kind], `Hits ${shared.hits}   Accuracy ${acc()}%`, 'Targets stand up again after a few seconds. Switch weapons with 1, 2 and 3']
        : [`${LABEL[kind]}   stage ${R.si + 1} of ${stages.length}`, `Score ${R.score}   Time ${Math.max(0, Math.ceil(R.t))}   Targets ${R.hitStage}/${list.length}`, `Accuracy ${acc()}%. Bullseye 10, inner ring 6, outer ring 3`] })
    }
  })

  return list.map((t) => <Target key={t.id} t={t} id={t.id} onHit={onHit} respawn={train} />)
}
