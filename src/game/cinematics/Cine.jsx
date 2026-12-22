import { useFrame } from '@react-three/fiber'
import { Vector3, MathUtils } from 'three'
import { useGame } from '../../store/gameStore.js'
import { shared } from '../engine/shared.js'

const a = new Vector3(), b = new Vector3(), la = new Vector3(), lb = new Vector3()

// Drives the camera along the active cinematic's shot rail (intro or ending), then hands over via cineDone().
export default function Cine() {
  useFrame(({ camera }, dt) => {
    const g = useGame.getState(), c = shared.cine
    if ((g.screen !== 'cinematic' && g.screen !== 'outro') || !c.data) return
    if (!c.paused) c.t += Math.min(dt, 0.05)
    const { end, shots } = c.data
    if (c.t >= end) return g.cineDone()
    let i = shots.findIndex((s, n) => n < shots.length - 1 && c.t < shots[n + 1][0])
    if (i < 0) i = shots.length - 2
    const k = MathUtils.smoothstep(c.t, shots[i][0], shots[i + 1][0])
    camera.position.copy(a.set(...shots[i][1]).lerp(b.set(...shots[i + 1][1]), k))
    camera.lookAt(la.set(...shots[i][2]).lerp(lb.set(...shots[i + 1][2]), k))
  })
  return null
}
