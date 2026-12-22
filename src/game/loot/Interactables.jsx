import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGame } from '../../store/gameStore.js'
import { cur } from '../missions/index.js'
import { shared, makeNoise } from '../engine/shared.js'
import { input } from '../controls/input.js'
import { sfx } from '../audio/sfx.js'

const COLORS = { ammo: '#ffd23e', medkit: '#ff4d4d', armor: '#4da3ff', battery: '#b5ff6b', record: '#c9a7ff', card: '#ff9ad5' }
const LABEL = { ammo: 'Collect ammunition', medkit: 'Take medkit', armor: 'Wear armour pack', battery: 'Take flashlight battery', record: 'Take communication record', card: 'Take access card' }
const GENERAL = ['ammo', 'medkit', 'armor', 'battery']
const stageOf = (M, g) => (g.mode === 'story' ? M.stages[g.objective] : null)
const visible = (M, g, i) => GENERAL.includes(i.kind) || (stageOf(M, g)?.type === 'collect' && stageOf(M, g).kind === i.kind)

// Everything the player can press E on, each with the condition that makes it available.
function build(M) {
  const pts = (M.items || []).map((i) => ({ ...i, label: LABEL[i.kind], ok: (g) => !g.taken.includes(i.id) && visible(M, g, i) }))
  for (const s of M.survivors || []) {
    pts.push({ id: s.id, kind: 'survivor', x: s.x, z: s.z, y: s.y, label: 'Send survivor to the checkpoint', ok: (g) => stageOf(M, g)?.type === 'rescue' && shared.survivors[s.id] === 'waiting' })
  }
  ;(M.stages || []).forEach((st, i) => st.at && pts.push({ id: 'st' + i, kind: st.type === 'finish' ? 'cp' : 'tx', stage: st, x: st.at[0], z: st.at[1], y: st.y, label: st.label, ok: (g) => g.mode === 'story' && g.objective === i }))
  return pts
}

export default function Interactables() {
  const M = cur.m, pts = useMemo(() => build(M), []), acc = useRef(0)
  const g0 = useGame((s) => s), taken = g0.taken, obj = g0.objective, mode = g0.mode
  const stages = M.stages || [], ri = stages.findIndex((s) => s.type === 'rescue'), fi = stages.findIndex((s) => s.type === 'finish')

  useFrame((_, dt) => {
    const g = useGame.getState(), want = input.interact
    input.interact = false
    if (g.screen !== 'playing') return
    const P = shared.player
    let best = null, bd = 7
    for (const p of pts) {
      if (Math.abs(P.y - 0.85 - (p.y || 0)) > 1.8 || !p.ok(g)) continue
      const d = (p.x - P.x) ** 2 + (p.z - P.z) ** 2
      if (d < bd) { bd = d; best = p }
    }
    g.setPrompt(best ? best.label : '')
    if (g.timeLeft != null && (acc.current += dt) >= 1) { acc.current -= 1; g.tick() }
    if (!want || !best) return
    if (best.kind === 'tx') { if (best.stage.noise) makeNoise(best.x, best.z, best.stage.noise); sfx('radio'); g.nextStage() }
    else if (best.kind === 'cp') g.win()
    else if (best.kind === 'survivor') { shared.survivors[best.id] = 'walking'; g.notify('SURVIVOR MOVING TO THE CHECKPOINT') }
    else g.collect(best.id, best.kind)
  })

  const story = mode === 'story'
  return (
    <>
      {(M.items || []).filter((i) => !taken.includes(i.id) && visible(M, { mode, objective: obj }, i)).map((i) => (
        <mesh key={i.id} position={[i.x, (i.y || 0) + 0.45, i.z]}><boxGeometry args={[0.55, 0.4, 0.4]} /><meshBasicMaterial color={COLORS[i.kind]} /></mesh>
      ))}
      {story && stages.map((st, i) => st.at && st.type !== 'finish' && i <= obj && (
        <mesh key={'d' + i} position={[st.at[0], (st.y || 0) + 1.6, st.at[1]]}>
          <boxGeometry args={[1, 3.2, 1]} />
          <meshLambertMaterial color="#2b2f36" emissive={i < obj ? '#2fe27a' : '#ff3b3b'} emissiveIntensity={0.6} />
        </mesh>
      ))}
      {story && fi >= 0 && obj >= (ri >= 0 ? ri : fi) && (
        <mesh position={[stages[fi].at[0], (stages[fi].y || 0) + 0.06, stages[fi].at[1]]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[1.6, 2.2, 32]} /><meshBasicMaterial color="#3dff8a" />
        </mesh>
      )}
    </>
  )
}
