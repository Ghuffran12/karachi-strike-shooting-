// Six original competitive arenas plus the shooting range. Layouts use shared building blocks only.
import { slab, ramp, room, cars, row } from './helpers.js'

const R = '#2a2c31'
const base = { kind: 'arena', half: 36, spawn: [0, 1, 30], sa: [0, 30], sb: [0, -30], spawns: [[-34, -34], [34, -34], [-34, 34], [34, 34], [0, -34]], placed: [] }

const urban = {
  ...base, id: 'urban', name: 'URBAN DISTRICT', title: 'Multi-level commercial blocks around a central plaza',
  zones: { capture: [0, 0], plant: [-22, -4], rescue: [22, -4] },
  roads: [[0, 0, 12, 72, R], [0, 0, 72, 12, R]],
  blocks: [
    ...room(-24, -22, 14, 12, 3.4, 's', '#5a5448'), ...room(24, -22, 14, 12, 3.4, 's', '#4d5560'),
    ...room(-24, 22, 14, 12, 3.4, 'n', '#4d5560'), ...room(24, 22, 14, 12, 3.4, 'n', '#5a5448'),
    ramp(-28, -12, 3, 8, 3.8, 'n'), ramp(28, -12, 3, 8, 3.8, 'n'), ramp(-28, 12, 3, 8, 3.8, 's'), ramp(28, 12, 3, 8, 3.8, 's'),
    [-10, 0, 2, 12, 2.4, '#4f535a'], [10, 0, 2, 12, 2.4, '#4f535a'], [0, -8, 3, 3, 2.2, '#7a5a2a'], [0, 8, 3, 3, 2.2, '#7a5a2a'],
    [-4, 3, 2, 2, 1.2, '#6a4a2a'], [4, -3, 2, 2, 1.2, '#6a4a2a'], ...cars([[-16, 0, '#6b2d2d'], [16, 0, '#2d3f6b']]),
  ],
  lamps: [[-8, -20], [8, -20], [-8, 20], [8, 20], [0, 0]],
}

const industrial = {
  ...base, id: 'industrial', name: 'INDUSTRIAL COMPLEX', title: 'Warehouses, shipping containers and a high catwalk',
  mood: { ground: '#2a2d30', fog: [10, 60] },
  zones: { capture: [0, 0], plant: [26, 0], rescue: [-26, 0] },
  roads: [[0, 0, 14, 72, '#34373b']],
  blocks: [
    ...room(-26, 0, 16, 14, 5, 'e', '#5a5248'), ...room(26, 0, 16, 14, 5, 'w', '#4a5058'),
    slab(0, 0, 36, 4, 5.0), ramp(-26, -13.5, 3, 12, 5.4, 's'), ramp(26, 13.5, 3, 12, 5.4, 'n'),
    [-8, -14, 6, 2.6, 2.6, '#8a3a2a'], [-8, -14, 6, 2.6, 2.6, '#8a3a2a', 2.6], [8, -14, 6, 2.6, 2.6, '#2a5a8a'], [8, 14, 6, 2.6, 2.6, '#2a5a8a'],
    [-8, 14, 6, 2.6, 2.6, '#8a3a2a'], [-8, 14, 6, 2.6, 2.6, '#8a3a2a', 2.6], [0, -22, 2.6, 6, 2.6, '#6a6a2a'], [0, 22, 2.6, 6, 2.6, '#6a6a2a'],
  ],
  lamps: [[-10, -8], [10, 8], [-26, 0], [26, 0], [0, -26]],
}

const desert = {
  ...base, id: 'desert', name: 'DESERT OUTPOST', title: 'Open dunes, a walled compound and two watchtowers',
  mood: { sky: '#2b2418', ground: '#7a6a45', fog: [20, 90], amb: '#d0b080', ambI: 0.85, dirI: 1.0 },
  sa: [0, 32], sb: [0, -32], spawn: [0, 1, 32], zones: { capture: [0, -14], plant: [0, 0], rescue: [-16, 12] },
  roads: [],
  blocks: [
    ...room(0, 0, 22, 16, 3.4, 'nsew', '#8a7a5a'), ...room(-16, 12, 8, 8, 3.4, 'e', '#8a7a5a'),
    [-26, -20, 4, 4, 9, '#7a6a4a'], [26, 20, 4, 4, 9, '#7a6a4a'], ramp(-26, -8, 3, 20, 9, 'n'), ramp(26, 8, 3, 20, 9, 's'),
    ramp(-8, -26, 10, 8, 2, 's'), ramp(-8, -18, 10, 8, 2, 'n'), ramp(10, 24, 10, 8, 2, 's'), ramp(10, 32, 10, 8, 2, 'n'),
    [-10, -12, 4, 1, 1.2, '#a08a5a'], [10, 12, 4, 1, 1.2, '#a08a5a'], [16, -10, 1, 4, 1.2, '#a08a5a'], [-18, -6, 1, 4, 1.2, '#a08a5a'], [22, -2, 4, 1, 1.2, '#a08a5a'],
  ],
  lamps: [[-8, 0], [8, 0], [0, -14], [0, 14], [-26, -14]],
}

const ancient = {
  ...base, id: 'ancient', name: 'ANCIENT CITY', title: 'Stone gates, colonnades and a stepped temple',
  mood: { sky: '#14161c', ground: '#5a4f3a', amb: '#9aa6b8' },
  sa: [0, 31], sb: [0, -31], spawn: [0, 1, 31], zones: { capture: [0, 14], plant: [-26, 2], rescue: [26, -2] },
  roads: [],
  blocks: [
    [0, 0, 22, 22, 1, '#8a7e62'], [0, 0, 16, 16, 1, '#9a8e72', 1], [0, 0, 10, 10, 1, '#a89c80', 2], [0, 0, 4, 4, 1, '#b8ac90', 3],
    ...row(6, -15, -16, 6, 0, 1.4, 1.4, 5, '#8a8068'), ...row(6, -15, 16, 6, 0, 1.4, 1.4, 5, '#8a8068'),
    [-4, -26, 1.6, 1.6, 5.5, '#8a7e62'], [4, -26, 1.6, 1.6, 5.5, '#8a7e62'], [0, -26, 9.6, 1.6, 1.0, '#8a7e62', 5.5],
    [-4, 26, 1.6, 1.6, 5.5, '#8a7e62'], [4, 26, 1.6, 1.6, 5.5, '#8a7e62'], [0, 26, 9.6, 1.6, 1.0, '#8a7e62', 5.5],
    ...room(-26, -8, 10, 10, 3.2, 'e', '#8a7a5a'), ...room(-26, 12, 10, 10, 3.2, 'e', '#8a7a5a'),
    ...room(26, 8, 10, 10, 3.2, 'w', '#8a7a5a'), ...room(26, -12, 10, 10, 3.2, 'w', '#8a7a5a'),
  ],
  lamps: [[-12, -20], [12, -20], [-12, 20], [12, 20], [0, 0]],
}

const underground = {
  ...base, id: 'underground', name: 'UNDERGROUND FACILITY', title: 'Sealed rooms, a mezzanine hall and low ceilings',
  mood: { sky: '#05080b', ground: '#3a414a', fog: [8, 58], amb: '#8aa6bc', ambI: 1.0, dirI: 0 },
  sa: [0, 31], sb: [0, -31], spawn: [0, 1, 31], zones: { capture: [0, 0], plant: [-22, -22], rescue: [22, 22] },
  roads: [],
  blocks: [
    slab(0, 0, 76, 76, 6.1, '#2a2f36'),
    ...room(-22, -22, 16, 14, 6.1, 'se', '#3a4048', false), ...room(22, -22, 16, 14, 6.1, 'sw', '#3a4048', false),
    ...room(-22, 22, 16, 14, 6.1, 'ne', '#3a4048', false), ...room(22, 22, 16, 14, 6.1, 'nw', '#3a4048', false),
    slab(0, 0, 14, 8, 2.6), ramp(-11, 0, 3, 8, 3, 'e'), ramp(11, 0, 3, 8, 3, 'w'),
    [-8, -10, 1.5, 1.5, 6.1, '#4a4f55'], [8, -10, 1.5, 1.5, 6.1, '#4a4f55'], [-8, 10, 1.5, 1.5, 6.1, '#4a4f55'], [8, 10, 1.5, 1.5, 6.1, '#4a4f55'],
    [-12, -8, 3, 2, 1.6, '#5a4a2a'], [12, 8, 3, 2, 1.6, '#5a4a2a'], [0, -14, 6, 1.2, 1.4, '#4a4f55'], [0, 14, 6, 1.2, 1.4, '#4a4f55'],
  ],
  lamps: [[-22, -22], [22, -22], [-22, 22], [22, 22], [0, -8]],
}

const complex = {
  ...base, id: 'complex', name: 'MODERN COMMERCIAL COMPLEX', title: 'Office towers, a skybridge, a parking deck and an atrium',
  mood: { sky: '#0c1420', ground: '#202830', fog: [14, 85] },
  sa: [0, 31], sb: [0, -31], spawn: [0, 1, 31], zones: { capture: [0, 0], plant: [22, 24], rescue: [-22, 26] },
  roads: [[0, 0, 12, 72, R], [0, 0, 72, 12, R]],
  blocks: [
    ...room(-24, -22, 14, 12, 3.6, 's', '#3a4a5c'), ...room(24, -22, 14, 12, 3.6, 's', '#3a4a5c'),
    [-24, -22, 8, 6, 12, '#2e3b4a', 4.0], [24, -22, 8, 6, 12, '#2e3b4a', 4.0],
    slab(0, -22, 34, 4, 3.6), ramp(-29, -11, 3, 10, 4.0, 'n'),
    slab(-22, 24, 20, 16, 3.2), ramp(-22, 11, 4, 10, 3.6, 's'),
    [-31, 17, 1, 1, 3.2, '#6a6a70'], [-13, 17, 1, 1, 3.2, '#6a6a70'], [-31, 31, 1, 1, 3.2, '#6a6a70'], [-13, 31, 1, 1, 3.2, '#6a6a70'],
    ...room(22, 24, 16, 12, 4.4, 'nw', '#3e5468'),
    [-6, 0, 3, 3, 0.9, '#3a5a3a'], [6, 0, 3, 3, 0.9, '#3a5a3a'], [0, 8, 6, 1.6, 0.9, '#3a5a3a'], [0, -8, 6, 1.6, 0.9, '#3a5a3a'],
  ],
  lamps: [[-8, -10], [8, -10], [-8, 10], [8, 10], [0, 0]],
}

export const ARENAS = [urban, industrial, desert, ancient, underground, complex]

export const RANGE = {
  id: 'range', kind: 'range', name: 'TRAINING RANGE', title: 'Static and moving targets from 10 to 120 metres', half: 70, spawn: [0, 1, 60],
  mood: { sky: '#101820', ground: '#23282c', fog: [80, 210] }, roads: [[0, 0, 20, 140, '#303338']],
  blocks: [[-6, 64, 0.4, 4, 1.1, '#444'], [6, 64, 0.4, 4, 1.1, '#444'], [0, 67, 14, 0.6, 1.1, '#444']],
  lamps: [[-10, 56], [10, 56], [-10, 20], [10, 20], [0, -20]], spawns: [], placed: [],
}
