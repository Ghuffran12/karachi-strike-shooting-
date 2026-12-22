import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { RigidBody, CapsuleCollider } from '@react-three/rapier'
import { Raycaster, Vector3 } from 'three'
import Humanoid from '../characters/Humanoid.jsx'
import { WEAPONS } from '../combat/weapons.js'
import { registry } from '../zombies/registry.js'
import { shared } from '../engine/shared.js'
import { useGame, freshAmmo } from '../../store/gameStore.js'
import { cur } from '../missions/index.js'
import { sfx } from '../audio/sfx.js'
import { TEAMS, DIFF } from '../progression/progress.js'

const ray = new Raycaster(), o3 = new Vector3(), d3 = new Vector3()
export const combatants = new Map() // id -> { team, x, z, alive, isPlayer }
const OBJ = ['capture', 'plant', 'rescue'], LABEL = { capture: 'CAPTURE', plant: 'PLANT AND DEFEND', rescue: 'RESCUE' }
const NAMES = { a: ['Imran', 'Zoya', 'Bilal'], b: ['Kamran', 'Farah', 'Omar', 'Nida'] }
const WIN = 3

// True when no solid block lies between two points at the given ray height (low cover does not block sight).
const clear = (solids, ax, az, bx, bz, y = 1.2) => {
  o3.set(ax, y, az); d3.set(bx - ax, 0, bz - az)
  const len = d3.length()
  if (len < 0.1) return true
  ray.set(o3, d3.normalize()); ray.far = len
  return ray.intersectObjects(solids, false).length === 0
}
const rot = (x, z, a) => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)]

// Walk towards (gx, gz), feeling for walls with whiskers and turning away when stuck.
function steer(p, gx, gz, solids, s, dt) {
  let dx = gx - p.x, dz = gz - p.z
  const d = Math.hypot(dx, dz)
  if (d < 1.2) return [0, 0]
  dx /= d; dz /= d
  if (s.turn > 0) { s.turn -= dt; const r = rot(dx, dz, s.ang); dx = r[0]; dz = r[1] }
  else if (!clear(solids, p.x, p.z, p.x + dx * 2.8, p.z + dz * 2.8, 0.9)) {
    for (const a of [0.8, -0.8, 1.6, -1.6]) {
      const r = rot(dx, dz, a)
      if (clear(solids, p.x, p.z, p.x + r[0] * 2.8, p.z + r[1] * 2.8, 0.9)) { dx = r[0]; dz = r[1]; break }
    }
  }
  s.stuck += dt
  if (s.stuck > 1) {
    s.stuck = 0
    if (Math.hypot(p.x - s.lx, p.z - s.lz) < 0.6) { s.turn = 1.2; s.ang = (Math.random() < 0.5 ? 1 : -1) * 1.9 }
    s.lx = p.x; s.lz = p.z
  }
  return [dx, dz]
}

function Bot({ b, R, M, solids, diff }) {
  const rb = useRef(), vis = useRef()
  const rig = useMemo(() => ({ arms: [] }), [])
  const ud = useMemo(() => ({ zid: b.id }), [])
  const base = M[b.team === 'a' ? 'sa' : 'sb']
  const pos = useMemo(() => [base[0] + b.ox, 0.9, base[1]], [])
  const s = useMemo(() => ({ hp: 100, cd: 0.6 + Math.random(), see: 0, tgt: null, stuck: 0, lx: pos[0], lz: pos[2], turn: 0, ang: 0, goal: null, goalT: 0, t: Math.random() * 6 }), [])

  useEffect(() => {
    vis.current.rotation.order = 'YXZ'
    combatants.set(b.id, { team: b.team, x: pos[0], z: pos[2], alive: true })
    registry.set(b.id, {
      pos: () => rb.current?.translation(), state: () => 'bot', team: b.team,
      hit: (dmg, o = {}) => {
        if (s.hp <= 0 || o.team === b.team || R.phase !== 'live') return
        s.hp -= dmg
        if (!o.by) useGame.setState({ hitAt: performance.now() })
        if (s.hp > 0) return
        ud.dead = true; combatants.get(b.id).alive = false; rb.current?.setEnabled?.(false)
        R.board[b.id].d++
        const killer = R.board[o.by || 'p']
        if (killer) killer.k++
        sfx('hit')
      },
    })
    return () => { combatants.delete(b.id); registry.delete(b.id) }
  }, [])

  useFrame((_, rawDt) => {
    const body = rb.current, v = vis.current, g = useGame.getState()
    if (!body || !v || g.screen !== 'playing') return
    const dt = Math.min(rawDt, 0.05), p = body.translation(), me = combatants.get(b.id)
    if (me) { me.x = p.x; me.z = p.z }
    if (s.hp <= 0) { v.rotation.x += (1.5 - v.rotation.x) * Math.min(1, dt * 8); return }
    if (R.phase !== 'live') { body.setLinvel({ x: 0, y: body.linvel().y, z: 0 }, true); return }
    s.t += dt; s.cd -= dt; s.see -= dt; s.goalT -= dt
    if (s.see <= 0) { // choose the nearest visible enemy, four times a second
      s.see = 0.25; s.tgt = null
      let best = 42
      for (const [id, c] of combatants) {
        if (c.team === b.team || !c.alive) continue
        const d = Math.hypot(c.x - p.x, c.z - p.z)
        if (d < best && clear(solids, p.x, p.z, c.x, c.z)) { best = d; s.tgt = id }
      }
    }
    const tc = s.tgt && combatants.get(s.tgt)
    let vx = 0, vz = 0
    if (tc && tc.alive) { // engage: strafe and shoot
      const dx = tc.x - p.x, dz = tc.z - p.z, d = Math.hypot(dx, dz) || 1, side = Math.sin(s.t * 1.7 + b.ox)
      v.rotation.y = Math.atan2(-dx, -dz)
      vx = (-dz / d) * side * 1.8 + (d > 20 ? (dx / d) * 2 : 0); vz = (dx / d) * side * 1.8 + (d > 20 ? (dz / d) * 2 : 0)
      if (s.cd <= 0) {
        s.cd = 0.4 + Math.random() * 0.25
        if (Math.random() < Math.max(0.12, Math.min(0.5, 0.55 - d * 0.012)) * diff) {
          if (tc.isPlayer) { shared.lastKiller = b.id; g.damage(9 * diff) }
          else registry.get(s.tgt)?.hit(9, { team: b.team, by: b.id })
        }
        if (Math.hypot(shared.player.x - p.x, shared.player.z - p.z) < 30) sfx('pistol')
      }
    } else { // advance on the objective (attackers) or hold around it (defenders)
      if (s.goalT <= 0) {
        s.goalT = 5 + Math.random() * 3
        const [zx, zz] = R.zone, spread = b.team === R.atk ? 3 : 14
        s.goal = [zx + (Math.random() - 0.5) * spread, zz + (Math.random() - 0.5) * spread]
      }
      const [dx, dz] = steer(p, s.goal[0], s.goal[1], solids, s, dt)
      vx = dx * 3.4; vz = dz * 3.4
      if (dx || dz) v.rotation.y = Math.atan2(-dx, -dz)
    }
    body.setLinvel({ x: vx, y: body.linvel().y, z: vz }, true)
    rig.arms.forEach((a) => a && (a.rotation.x = 1.4))
  })

  return (
    <RigidBody ref={rb} position={pos} colliders={false} lockRotations linearDamping={1}>
      <CapsuleCollider args={[0.5, 0.35]} />
      <group ref={vis} userData={ud} position={[0, -0.85, 0]}>
        <Humanoid rig={rig} gun={WEAPONS.rifle.model} cloth={TEAMS[b.team].cloth} pants="#23262b" />
      </group>
    </RigidBody>
  )
}

function Hostage({ at }) {
  const rig = useMemo(() => ({ arms: [] }), [])
  return <group position={[at[0], 0, at[1]]}><Humanoid rig={rig} cloth="#e8e1cf" /></group>
}

// Team objective match: rounds cycle capture, plant-and-defend and rescue. First team to three round wins takes the match.
export default function Team() {
  const M = cur.m, { scene } = useThree()
  const sel = useGame.getState().sel, D = DIFF[sel.difficulty] || DIFF.normal
  const [round, setRound] = useState(1)
  const solids = useMemo(() => [], [])
  const roster = useMemo(() => {
    const mine = sel.team, other = mine === 'a' ? 'b' : 'a'
    return [
      ...[-4, 4, 8].map((ox, i) => ({ id: 't' + i, team: mine, ox, name: NAMES[mine][i] })),
      ...[-6, -2, 2, 6].map((ox, i) => ({ id: 'e' + i, team: other, ox, name: NAMES[other][i] })),
    ]
  }, [])
  const R = useMemo(() => {
    const board = { p: { name: 'You', team: sel.team, k: 0, d: 0 } }
    roster.forEach((b) => (board[b.id] = { name: b.name, team: b.team, k: 0, d: 0 }))
    return { phase: 'freeze', t: 3, round: 1, score: { a: 0, b: 0 }, type: 'capture', atk: 'b', zone: M.zones.capture, prog: 0, planted: false, plantT: 0, over: false, pdead: false, infoT: 0, board }
  }, [])
  const home = M[sel.team === 'a' ? 'sa' : 'sb']

  const start = (n) => {
    const type = OBJ[(n - 1) % 3]
    Object.assign(R, { phase: 'freeze', t: 3, type, atk: type === 'rescue' ? 'a' : 'b', zone: M.zones[type], prog: 0, planted: false, plantT: 0, pdead: false })
    shared.zone = R.zone
    if (n > 1) shared.respawn = [home[0], home[1]]
    useGame.setState({ hp: 100, armor: Math.max(useGame.getState().armor, 25), spectating: false, showBoard: false, ammo: freshAmmo(), reloading: false })
    useGame.getState().notify(`ROUND ${n}: ${LABEL[type]}. ${TEAMS[R.atk].name} ATTACK`)
  }
  useEffect(() => { scene.traverse((o) => { if (o.isMesh && o.userData.solid) solids.push(o) }); start(1) }, [])

  const mmss = (t) => `${String(Math.floor(Math.max(0, t) / 60)).padStart(2, '0')}:${String(Math.floor(Math.max(0, t) % 60)).padStart(2, '0')}`
  const objective = () => {
    if (R.type === 'capture') return `${TEAMS[R.atk].name} capture progress ${Math.floor(R.prog)}/15 seconds`
    if (R.type === 'rescue') return `${TEAMS[R.atk].name} free the hostage ${Math.floor(R.prog)}/5 seconds`
    return R.planted ? `Device planted: ${Math.ceil(R.plantT)} seconds left, defuse ${Math.floor(R.prog)}/3` : `${TEAMS[R.atk].name} plant the device ${Math.floor(R.prog)}/3 seconds`
  }
  const info = () => [`${TEAMS.a.name} ${R.score.a}  :  ${R.score.b} ${TEAMS.b.name}`, `Round ${R.round}: ${LABEL[R.type]}   ${R.phase === 'live' ? mmss(R.t) : R.phase === 'freeze' ? 'get ready' : 'round over'}`, objective()]

  const endRound = (winner, g) => {
    R.score[winner]++; R.phase = 'end'; R.t = 4
    g.notify(`${TEAMS[winner].name} WIN ROUND ${R.round}`)
    useGame.setState({ showBoard: true, board: Object.values(R.board), info: info() })
    if (R.score[winner] < WIN) return
    R.over = true
    const won = winner === sel.team, p = R.board.p
    if (won) g.award('team')
    setTimeout(() => {
      if (useGame.getState().screen === 'playing') useGame.getState().finish({ title: won ? 'MATCH WON' : 'MATCH LOST', sub: `Final score ${R.score.a} to ${R.score.b}. Your kills ${p.k}, deaths ${p.d}.` }, 'team:' + M.id, (won ? 100 : 0) + p.k * 10)
    }, 2500)
  }

  useFrame((_, rawDt) => {
    const g = useGame.getState()
    if (g.screen !== 'playing' || R.over) return
    const dt = Math.min(rawDt, 0.05), P = shared.player
    combatants.set('p', { team: sel.team, x: P.x, z: P.z, alive: g.hp > 0, isPlayer: true })
    if (g.hp <= 0 && !R.pdead) {
      R.pdead = true; R.board.p.d++
      const k = R.board[shared.lastKiller]
      if (k) k.k++
    }
    R.t -= dt
    if (R.phase === 'freeze') { if (R.t <= 0) { R.phase = 'live'; R.t = 90; sfx('round'); g.notify(`GO: ${LABEL[R.type]}`) } }
    else if (R.phase === 'end') { if (R.t <= 0) { R.round++; setRound(R.round); start(R.round) } }
    else {
      let pa = 0, pb = 0, aa = 0, ab = 0
      for (const c of combatants.values()) {
        if (!c.alive) continue
        if (c.team === 'a') aa++; else ab++
        if (Math.hypot(c.x - R.zone[0], c.z - R.zone[1]) < 4.5) { if (c.team === 'a') pa++; else pb++ }
      }
      const def = R.atk === 'a' ? 'b' : 'a', atkIn = R.atk === 'a' ? pa : pb, defIn = R.atk === 'a' ? pb : pa
      let winner = null
      if (R.type === 'plant' && R.planted) {
        R.plantT -= dt
        if (defIn > 0 && atkIn === 0) R.prog += dt
        if (R.prog >= 3) winner = def; else if (R.plantT <= 0) winner = R.atk
      } else if (atkIn > 0 && defIn === 0) {
        R.prog += dt
        const need = R.type === 'capture' ? 15 : R.type === 'rescue' ? 5 : 3
        if (R.prog >= need) {
          if (R.type === 'plant') { R.planted = true; R.plantT = 25; R.prog = 0; g.notify('DEVICE PLANTED. DEFENDERS HAVE 25 SECONDS') }
          else winner = R.atk
        }
      }
      if (!winner) { if (aa === 0) winner = 'b'; else if (ab === 0) winner = 'a' }
      if (!winner && R.t <= 0) winner = def
      if (winner) endRound(winner, g)
    }
    if ((R.infoT -= dt) <= 0) { R.infoT = 0.5; useGame.setState({ info: info(), board: Object.values(R.board) }) }
  })

  return (
    <>
      <mesh position={[R.zone[0], 0.08, R.zone[1]]} rotation-x={-Math.PI / 2}><ringGeometry args={[4, 4.5, 40]} /><meshBasicMaterial color="#ffd23e" /></mesh>
      {R.type === 'rescue' && <Hostage at={R.zone} />}
      {roster.map((b) => <Bot key={b.id + '-' + round} b={b} R={R} M={M} solids={solids} diff={D.dmg} />)}
    </>
  )
}
