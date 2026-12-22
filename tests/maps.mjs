// Data integrity for every chapter and arena: nothing important may sit inside a wall.
import { MAPS, CHAPTERS, ARENAS } from '../src/game/missions/index.js'
let fails = 0
const ok = (name, c) => { if (!c) fails++; console.log(c ? 'PASS' : 'FAIL', name) }
const blocked = (m, x, z, y = 0) => m.blocks.some(([bx, bz, w, d, h, , by = 0, rx = 0, rz = 0]) =>
  !rx && !rz && Math.abs(x - bx) < w / 2 + 0.4 && Math.abs(z - bz) < d / 2 + 0.4 && by + h > y + 0.3 && by < y + 1.8)

for (const m of Object.values(MAPS)) {
  const bad = []
  const chk = (label, x, z, y = 0) => { if (blocked(m, x, z, y) || Math.abs(x) > m.half || Math.abs(z) > m.half) bad.push(`${label}(${x},${z},${y})`) }
  chk('spawn', m.spawn[0], m.spawn[2])
  for (const [x, z] of m.spawns || []) chk('zspawn', x, z)
  for (const [, x, z] of m.placed || []) chk('placed', x, z)
  for (const i of m.items || []) chk('item ' + i.id, i.x, i.z, i.y || 0)
  for (const s of m.survivors || []) { chk(s.id, s.x, s.z, s.y || 0); for (const [x, z, y] of s.route) chk(s.id + ' route', x, z, y || 0) }
  for (const st of m.stages || []) if (st.at) chk('stage ' + st.type, st.at[0], st.at[1], st.y || 0)
  if (m.kind === 'arena') { for (const k of ['sa', 'sb']) chk(k, m[k][0], m[k][1]); for (const [k, [x, z]] of Object.entries(m.zones)) chk('zone ' + k, x, z) }
  ok(`${m.id}: nothing placed inside walls ${bad.join(' ')}`, bad.length === 0)
}
for (const m of CHAPTERS) {
  const types = m.stages.map((s) => s.type)
  ok(`${m.id}: stages end with finish and use known types`, types.at(-1) === 'finish' && types.every((t) => ['use', 'collect', 'hold', 'rescue', 'finish'].includes(t)))
  ok(`${m.id}: hold stages define waves, use/finish stages a location`, m.stages.every((s) => (s.type !== 'hold' || s.waves?.length) && (!['use', 'finish'].includes(s.type) || s.at)))
  ok(`${m.id}: rescue has survivors, collect has enough items`, (!types.includes('rescue') || m.survivors.length === 3) && m.stages.every((s) => s.type !== 'collect' || m.items.filter((i) => i.kind === s.kind).length >= s.n))
  ok(`${m.id}: has intro and outro cinematics`, m.cine.intro.shots.length >= 2 && m.cine.outro.shots.length >= 2 && !!m.ending)
}
ok('six competitive arenas with team spawns and three zones', ARENAS.length === 6 && ARENAS.every((a) => a.sa && a.sb && Object.keys(a.zones).length === 3))
ok('five story chapters, ids unique', CHAPTERS.length === 5 && new Set(Object.keys(MAPS)).size === 12)
process.exit(fails ? 1 : 0)
