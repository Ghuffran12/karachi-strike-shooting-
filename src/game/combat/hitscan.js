import { Raycaster } from 'three'

const ray = new Raycaster()
const owner = (o, key) => { for (; o; o = o.parent) if (o.userData[key] !== undefined) return o; return null }

// Casts a ray through the crosshair; returns the first zombie or solid surface hit.
export function hitscan(scene, camera, w, mult = 1) {
  const s = w.spread * mult
  ray.setFromCamera({ x: (Math.random() - 0.5) * s * 2, y: (Math.random() - 0.5) * s * 2 }, camera)
  ray.far = w.range
  for (const h of ray.intersectObjects(scene.children, true)) {
    if (owner(h.object, 'player')) continue
    const z = owner(h.object, 'zid')
    if (z) { if (z.userData.dead) continue; return { zid: z.userData.zid, point: h.point } }
    if (owner(h.object, 'solid')) return { point: h.point }
  }
  return null
}
