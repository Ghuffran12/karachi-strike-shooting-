import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { RigidBody, CapsuleCollider } from '@react-three/rapier'
import Humanoid from '../characters/Humanoid.jsx'
import { CLASSES, makeZombie, stepZombie, hitZombie } from './zombieFsm.js'
import { registry } from './registry.js'
import { shared } from '../engine/shared.js'
import { useGame } from '../../store/gameStore.js'
import { cur } from '../missions/index.js'
import { sfx } from '../audio/sfx.js'
import { DIFF } from '../progression/progress.js'

// [forward lean, arm raise] per state: each state has its own pose.
const POSE = {
  dormant: [0.35, 0.05], awakening: [0.2, 0.5], wandering: [0.15, 0.5], alerted: [-0.3, 2.3],
  pursuing: [0.2, 1.45], attacking: [0.25, 1.3], stunned: [-0.45, 0.8], defeated: [-1.5, 0.2],
}
const ease = (a, b, k) => a + (b - a) * Math.min(1, k)
const mk = (id, type, state, x, z) => ({ id, type, state, pos: [x, 0.9 * CLASSES[type].scale, z] })
const diffOf = () => DIFF[useGame.getState().sel.difficulty] || DIFF.normal

// Endless wave generator for Zombie Survival: a boss every fifth wave.
const survWave = (n) => ({
  standard: Math.min(12, 3 + n),
  ...(n >= 3 && { fast: Math.min(6, Math.floor(n / 2)) }),
  ...(n >= 4 && { special: Math.min(4, Math.floor(n / 3)) }),
  ...(n >= 6 && { heavy: Math.min(3, Math.floor(n / 4)) }),
  ...(n % 5 === 0 && { boss: n >= 10 ? 2 : 1 }),
})

function Zombie({ id, type, state, pos, onKill, onGone }) {
  const c = CLASSES[type], D = diffOf()
  const rb = useRef(), vis = useRef()
  const z = useMemo(() => makeZombie(type, state, D.hp), [])
  const rig = useMemo(() => ({ arms: [] }), [])
  const ud = useMemo(() => ({ zid: id }), [])

  useEffect(() => {
    vis.current.rotation.order = 'YXZ'
    registry.set(id, {
      pos: () => rb.current?.translation(), state: () => z.state,
      hit: (dmg, o = {}) => {
        const killed = hitZombie(z, dmg, o.stun)
        useGame.setState({ hitAt: performance.now() })
        sfx('hit')
        if (type === 'boss') useGame.setState({ boss: killed ? null : { hp: z.hp, max: c.hp * D.hp } })
        if (killed) {
          const g = useGame.getState()
          g.addKill(c.score); if (type === 'boss') g.award('boss')
          onKill(id); setTimeout(() => onGone(id), 3000)
        }
      },
    })
    return () => registry.delete(id)
  }, [])

  useFrame((_, rawDt) => {
    const body = rb.current, v = vis.current
    if (!body || !v || useGame.getState().screen !== 'playing') return
    const dt = Math.min(rawDt, 0.05), p = body.translation(), P = shared.player, n = shared.noise
    const dx = P.x - p.x, dz = P.z - p.z
    const gs = useGame.getState(), dxz = Math.hypot(dx, dz)
    const lit = gs.light && gs.battery > 0 && dxz < 10 && shared.dir.x * dx + shared.dir.z * dz > 0.7 * dxz * Math.hypot(shared.dir.x, shared.dir.z)
    const heard = lit || (performance.now() - n.t < 150 && Math.hypot(n.x - p.x, n.z - p.z) < n.r)
    const prev = z.state
    const { vx, vz, strike } = stepZombie(z, dt, dx, dz, heard)
    if (z.state !== prev) {
      if ((z.state === 'awakening' || z.state === 'alerted') && dxz < 40) sfx('growl')
      if (z.state === 'awakening' && !gs.warned) { useGame.setState({ warned: true }); gs.notify('WARNING: UNIDENTIFIED MOVEMENT DETECTED') }
    }
    if (z.state === 'pursuing' || z.state === 'attacking') shared.chase = performance.now()

    if (z.state === 'defeated') {
      if (!ud.dead) { ud.dead = true; body.setLinvel({ x: 0, y: 0, z: 0 }, true); body.setEnabled?.(false) }
    } else {
      body.setLinvel({ x: vx, y: body.linvel().y, z: vz }, true)
      const chase = ['alerted', 'pursuing', 'attacking', 'stunned'].includes(z.state)
      const fx = chase ? dx : vx, fz = chase ? dz : vz
      if (fx || fz) v.rotation.y = Math.atan2(-fx, -fz)
      if (strike) useGame.getState().damage(c.dmg * D.dmg)
    }

    const [lean, arm] = POSE[z.state], k = dt * 10
    const sway = z.state === 'attacking' ? Math.sin(z.t * 14) * (type === 'boss' ? 1.2 : 0.6) : z.state === 'pursuing' ? Math.sin(performance.now() / 120) * 0.15 : 0
    v.rotation.x = ease(v.rotation.x, -lean, k)
    rig.arms.forEach((a, i) => a && (a.rotation.x = ease(a.rotation.x, arm + (i ? sway : -sway), k)))
    const e = z.flash > 0 ? 0.7 : 0 // hit flash
    if (z.e !== e) { z.e = e; v.traverse((o) => o.material?.emissive?.setScalar(e)) }
  })

  return (
    <RigidBody ref={rb} position={pos} colliders={false} lockRotations linearDamping={1}>
      <CapsuleCollider args={[0.5 * c.scale, 0.35 * c.scale]} />
      <group ref={vis} userData={ud} position={[0, -0.85 * c.scale, 0]} scale={c.scale}>
        <Humanoid rig={rig} skin={c.skin} cloth={c.color} />
      </group>
    </RigidBody>
  )
}

// Placed infected plus the wave manager: story hold-stages use the chapter's waves, survival generates endless ones.
export default function Zombies() {
  const M = cur.m, mode = useGame.getState().mode, obj0 = useGame.getState().objective
  const [list, setList] = useState(() => (mode === 'free' || (mode === 'story' && obj0 === 0) ? (M.placed || []).map(([t, x, z, s], i) => mk('d' + i, t, s || 'dormant', x, z)) : []))
  const w = useMemo(() => ({ stage: -1, n: 0, left: 0, wait: 0, cleared: false, regen: 0 }), [])
  useEffect(() => { useGame.setState({ alive: list.length }) }, [])
  const onKill = (id) => { if (id[0] === 'w') w.left-- }
  const onGone = (id) => setList((l) => l.filter((e) => e.id !== id))

  const spawn = (cfg, g) => {
    const out = [], pts = M.spawns?.length ? M.spawns : [[-30, -30], [30, -30], [-30, 30], [30, 30]]
    Object.entries(cfg).forEach(([type, num]) => {
      for (let i = 0; i < num; i++) {
        const sp = pts[out.length % pts.length]
        out.push(mk(`w${w.n}_${out.length}`, type, 'alerted', sp[0] + Math.random() * 4 - 2, sp[1] + Math.random() * 4 - 2))
      }
    })
    w.left = out.length
    useGame.setState((s) => ({ alive: s.alive + out.length, wave: w.n }))
    if (out.some((e) => e.type === 'boss')) {
      const hp = CLASSES.boss.hp * diffOf().hp
      useGame.setState({ boss: { hp, max: hp } }); sfx('boss'); g.notify('WARNING: BOSS ENCOUNTER')
    } else g.notify('NEW WAVE STARTED')
    setList((l) => [...l, ...out])
  }

  useFrame((_, rawDt) => {
    const g = useGame.getState()
    if (g.screen !== 'playing' || g.hp <= 0) return
    const dt = Math.min(rawDt, 0.05)
    if (mode === 'survival') {
      const sz = M.safe || [M.spawn[0], M.spawn[2]]
      if (Math.hypot(shared.player.x - sz[0], shared.player.z - sz[1]) < 5 && (w.regen += dt) >= 1) { w.regen = 0; g.regen(4) }
      if (w.left > 0) return
      if (w.n > 0 && !w.cleared) {
        w.cleared = true; w.wait = 5
        useGame.setState({ score: g.score + 250 * w.n, taken: [] })
        g.notify(`WAVE ${w.n} CLEARED. SUPPLIES RESTOCKED`)
        g.record('survival:' + g.map, g.score + 250 * w.n)
        if (w.n >= 8) g.award('wave8')
      }
      if ((w.wait -= dt) > 0) return
      w.n++; w.cleared = false
      return spawn(survWave(w.n), g)
    }
    if (mode !== 'story') return
    const st = M.stages[g.objective]
    if (st?.type !== 'hold') return
    if (w.stage !== g.objective) Object.assign(w, { stage: g.objective, n: 0, left: 0, wait: 0, cleared: false })
    if (w.left > 0) return
    if (w.n > 0 && !w.cleared) {
      w.cleared = true; w.wait = 4
      useGame.setState({ score: g.score + 250 * w.n })
      g.notify('WAVE ' + w.n + ' CLEARED')
    }
    if (w.n >= st.waves.length) return g.nextStage()
    if ((w.wait -= dt) > 0) return
    w.n++; w.cleared = false
    spawn(st.waves[w.n - 1], g)
  })

  return list.map((e) => <Zombie key={e.id} {...e} onKill={onKill} onGone={onGone} />)
}
