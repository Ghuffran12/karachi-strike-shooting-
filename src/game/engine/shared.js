import { Vector3 } from 'three'

// Mutable state shared between systems without triggering React renders.
export const shared = {
  player: new Vector3(0, 1, 22), dir: new Vector3(0, 0, -1),
  noise: { x: 0, z: 0, r: 0, t: -1e9 }, chase: -1e9, cine: { t: 0, paused: false, data: null }, survivors: {},
  shots: 0, hits: 0, respawn: null, topdown: false, lastKiller: null, zone: null,
}
export const makeNoise = (x, z, r) => { shared.noise = { x, z, r, t: performance.now() } }
