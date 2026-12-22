import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { RigidBody, CapsuleCollider } from '@react-three/rapier'
import { MathUtils, Vector3 } from 'three'
import Humanoid from '../characters/Humanoid.jsx'
import { input, bindInput } from '../controls/input.js'
import { useGame } from '../../store/gameStore.js'
import { WEAPONS } from '../combat/weapons.js'
import { hitscan } from '../combat/hitscan.js'
import { registry } from '../zombies/registry.js'
import { shared, makeNoise } from '../engine/shared.js'
import { cur } from '../missions/index.js'
import { sfx, setMusic } from '../audio/sfx.js'
import { CHARS, TEAMS } from '../progression/progress.js'

const f = new Vector3(), head = new Vector3(), want = new Vector3()

export default function Player() {
  const M = cur.m, weapon = useGame((s) => s.weapon)
  const { char, team, loadout } = useGame.getState().sel, mode = useGame.getState().mode, ch = CHARS[char] || CHARS.rafay
  const rb = useRef(), vis = useRef(), cd = useRef(0), mus = useRef('calm'), scp = useRef(false)
  const rig = useMemo(() => ({ arms: [] }), [])
  const ud = useMemo(() => ({ player: true }), [])
  const { camera, gl, scene } = useThree()
  const start = useMemo(() => { if (mode !== 'team') return M.spawn; const b = M[team === 'a' ? 'sa' : 'sb']; return [b[0], 1, b[1]] }, [])
  useEffect(() => {
    const off = bindInput(gl.domElement)
    if (mode === 'team' && team === 'b') input.yaw = Math.PI
    Object.assign(window.__ks || (window.__ks = {}), { camera, scene })
    return off
  }, [gl])

  useFrame((_, rawDt) => {
    const body = rb.current
    if (!body) return
    const dt = Math.min(rawDt, 0.05), g = useGame.getState(), t = body.translation(), vel = body.linvel()
    shared.player.set(t.x, t.y, t.z)
    if (g.screen === 'cinematic' || g.screen === 'outro') return // the cinematic owns the camera
    if (shared.respawn) { // teleport request (new team round, QA tools)
      const [rx, rz, ry = 1] = shared.respawn
      shared.respawn = null
      body.setTranslation({ x: rx, y: ry, z: rz }, true); body.setLinvel({ x: 0, y: 0, z: 0 }, true)
      input.yaw = mode === 'team' && team === 'b' ? Math.PI : 0
      shared.player.set(rx, ry, rz)
      return
    }
    if (shared.topdown) { // QA overview camera
      if (!shared.td) { shared.td = true; scene.fog = null; scene.traverse((o) => { if (o.userData.ceil) o.visible = false }) }
      camera.fov = 50; camera.updateProjectionMatrix(); camera.up.set(0, 0, -1)
      camera.position.set(0, M.half * 2.3, 0.01); camera.lookAt(0, 0, 0)
      return
    }
    const { yaw, pitch, keys: k } = input, sin = Math.sin(yaw), cos = Math.cos(yaw)
    const w = WEAPONS[g.weapon], alive = g.hp > 0, scoped = alive && input.aim && !!w.scope

    // Over-the-shoulder camera, tighter when aiming, first person through a sniper scope.
    f.set(-sin * Math.cos(pitch), Math.sin(pitch), -cos * Math.cos(pitch))
    shared.dir.copy(f)
    const dist = scoped ? 0.01 : input.aim ? 2.4 : 3.8, side = scoped ? 0 : input.aim ? 0.55 : 0.9
    head.set(t.x, t.y + 0.55, t.z)
    want.set(head.x - f.x * dist + cos * side, head.y - f.y * dist + (scoped ? 0 : 0.35), head.z - f.z * dist - sin * side)
    camera.position.lerp(want, scoped ? 1 : 1 - Math.pow(0.0001, dt))
    camera.lookAt(head.x + cos * side + f.x * 20, head.y + f.y * 20, head.z - sin * side + f.z * 20)
    camera.fov = MathUtils.lerp(camera.fov, scoped ? 11 : input.aim ? 48 : 70, 0.2)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    if (scoped !== scp.current) { scp.current = scoped; useGame.setState({ scoped }); if (vis.current) vis.current.visible = !scoped }
    if (vis.current) vis.current.rotation.y = yaw
    rig.arms.forEach((a) => a && (a.rotation.x = 1.5 + pitch))
    if (g.screen !== 'playing') return
    if (!alive) { body.setLinvel({ x: 0, y: vel.y, z: 0 }, true); return }

    // Movement (keyboard or touch stick)
    const mx = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + input.mv.x, mz = (k.KeyS ? 1 : 0) - (k.KeyW ? 1 : 0) + input.mv.y
    const len = Math.max(1, Math.hypot(mx, mz)), run = k.ShiftLeft || input.mvLen > 0.95
    const speed = (k.KeyC ? 2.2 : run && !input.aim ? 7.5 : 4.8) * (ch.speed || 1)
    const jump = (k.Space || input.jump) && Math.abs(vel.y) < 0.05
    input.jump = false
    body.setLinvel({ x: ((mx * cos + mz * sin) / len) * speed, y: jump ? 7 : vel.y, z: ((-mx * sin + mz * cos) / len) * speed }, true)
    if (Math.hypot(mx, mz) > 0.2) input.done.move = true
    if (k.KeyC) input.done.crouch = true

    // Equipment slots 1 to 3 come from the chosen loadout; challenges lock the weapon.
    if (input.weaponKey) {
      const id = loadout[input.weaponKey - 1]
      input.weaponKey = 0
      if (id && !(mode === 'range' && g.range !== 'training') && !g.reloading && id !== g.weapon) { useGame.setState({ weapon: id }); g.notify(WEAPONS[id].name + ' EQUIPPED') }
    }
    if (input.heal) { input.heal = false; g.heal() }
    const a = g.ammo[g.weapon]
    const reload = () => { if (useGame.getState().startReload()) { sfx('reload'); setTimeout(() => useGame.getState().finishReload(), w.reload * 1000) } }
    if (input.reload) { input.reload = false; reload() }

    // Shooting: spends ammo, makes noise, then damages (or stuns) whatever the ray hits.
    cd.current -= dt
    if (input.fire && cd.current <= 0 && !g.reloading) {
      if (a.mag > 0 && useGame.getState().tryFire()) {
        cd.current = w.rate
        sfx(g.weapon); input.done.shoot = true
        makeNoise(t.x, t.z, w.scope ? 45 : 28)
        const r = hitscan(scene, camera, w, ch.spread || 1)
        if (mode === 'range') shared.shots++
        if (r && r.zid !== undefined) registry.get(r.zid)?.hit(w.damage, { stun: w.stun, team, point: r.point })
        if (!w.auto) input.fire = false
      } else if (a.mag <= 0) { input.fire = false; reload() }
    }
    const musMode = performance.now() - shared.chase < 1500 ? 'combat' : 'calm' // dynamic music
    if (musMode !== mus.current) { mus.current = musMode; setMusic(musMode) }
  })

  return (
    <RigidBody ref={rb} position={start} colliders={false} lockRotations>
      <CapsuleCollider args={[0.5, 0.35]} />
      <group ref={vis} userData={ud} position={[0, -0.85, 0]}>
        <Humanoid rig={rig} gun={WEAPONS[weapon].model} cloth={mode === 'team' ? TEAMS[team].cloth : ch.cloth} pants="#23262b" />
      </group>
    </RigidBody>
  )
}
