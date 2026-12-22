import { CHAPTERS } from './chapters.js'
import { ARENAS, RANGE } from './arenas.js'

const MOOD = { sky: '#0a1318', fog: [12, 75], ground: '#1a211a', amb: '#7f9bb4', ambI: 0.6, dirI: 0.7 }
const all = [...CHAPTERS, ...ARENAS, RANGE]
all.forEach((m) => { m.mood = { ...MOOD, ...m.mood } })

export const MAPS = Object.fromEntries(all.map((m) => [m.id, m]))
export { CHAPTERS, ARENAS, RANGE }
// The map currently loaded. Systems read cur.m at use time so one engine can play every chapter and arena.
export const cur = { m: CHAPTERS[0] }
export const setMap = (id) => (cur.m = MAPS[id] || CHAPTERS[0])
