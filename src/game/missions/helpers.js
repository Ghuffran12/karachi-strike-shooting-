// Layout helpers shared by every map. A block is [x, z, w, d, h, color, baseY, rotX, rotZ] (trailing fields optional).
export const row = (n, x, z, dx, dz, w, d, h, c) => Array.from({ length: n }, (_, i) => [x + dx * i, z + dz * i, w, d, h + ((i * 7) % 3), c])
export const slab = (x, z, w, d, y, c = '#44474d') => [x, z, w, d, 0.4, c, y] // walkable surface, top at y + 0.4
export const cars = (list) => list.flatMap(([x, z, c]) => [[x, z, 1.9, 4.2, 0.8, c, 0.2], [x, z - 0.2, 1.7, 2.2, 0.7, '#1d2229', 1.0]])
export const tower = (x, z, door, h, c = '#3a4352') => [...room(x, z, 16, 14, 4, door, c), [x, z, 14, 12, h, '#2e3846', 4.4]]

// Slope that rises to `rise` over `len`, climbing towards direction dir (n = -z, s = +z, e = +x, w = -x).
export function ramp(x, z, w, len, rise, dir, c = '#4a4a52') {
  const a = Math.atan2(rise, len), hyp = Math.hypot(rise, len), y = rise / 2 - 0.4
  if (dir === 'n') return [x, z, w, hyp, 0.4, c, y, a, 0]
  if (dir === 's') return [x, z, w, hyp, 0.4, c, y, -a, 0]
  return [x, z, hyp, w, 0.4, c, y, 0, dir === 'e' ? a : -a]
}

// Hollow building with 2.8 m doorways (doors: any of n s e w) and an optional walkable roof.
export function room(x, z, w, d, h = 3.4, doors = '', c = '#5a554d', roof = true) {
  const out = [], G = 2.8, t = 0.5
  const wall = (cx, cz, alongX, open) => {
    if (!open) return out.push(alongX ? [cx, cz, w, t, h, c] : [cx, cz, t, d, h, c])
    const seg = ((alongX ? w : d) - G) / 2, off = G / 2 + seg / 2
    for (const s of [-1, 1]) out.push(alongX ? [cx + s * off, cz, seg, t, h, c] : [cx, cz + s * off, t, seg, h, c])
    out.push(alongX ? [cx, cz, G, t, h - 2.4, c, 2.4] : [cx, cz, t, G, h - 2.4, c, 2.4])
  }
  wall(x, z - d / 2, true, doors.includes('n')); wall(x, z + d / 2, true, doors.includes('s'))
  wall(x - w / 2, z, false, doors.includes('w')); wall(x + w / 2, z, false, doors.includes('e'))
  if (roof) out.push([x, z, w + t, d + t, 0.4, c, h])
  return out
}

export const radio = (a, b, text) => [a, b, 'Radio', text, true]
export const introFor = (spawn, name, stamp, lines, end = 24) => {
  const [sx, , sz] = spawn
  return {
    end, blackUntil: 5, title: [[1.2, name], [3.2, stamp]], lines,
    shots: [[0, [sx - 18, 30, sz + 24], [sx, 0, sz - 12]], [end * 0.45, [sx, 7, sz + 12], [sx, 1, sz - 14]], [end, [sx + 1.2, 2.3, sz + 5], [sx, 1.4, sz - 1]]],
  }
}
export const outroFor = (fin, lines, final = null, end = 14) => ({
  end, blackUntil: 0, title: [], lines, final,
  shots: [[0, [fin[0] + 7, 3, fin[1] + 9], [fin[0], 1.5, fin[1]]], [end, [fin[0] - 9, 10, fin[1] + 15], [fin[0], 1, fin[1] - 4]]],
})
