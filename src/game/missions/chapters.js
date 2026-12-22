// The five Karachi story chapters. Every chapter is plain data: the same engine plays all of them.
import { row, slab, ramp, room, cars, tower, radio, introFor, outroFor } from './helpers.js'

const R = '#2a2c31'
const STD = [['standard', 1, 0]]
const gen = { ammo: 'a', medkit: 'm', armor: 'r', battery: 'b' }
const items = (list) => list.map(([k, x, z, y], i) => ({ id: gen[k] + i, kind: k, x, z, ...(y ? { y } : {}) }))

// ---- Chapter 1: DHA Karachi
const dhaEnd = 'Response unit, your signal has been received. More survivors are waiting in Gulistan-e-Johar.'
const dha = {
  id: 'dha', kind: 'story', name: 'DHA KARACHI', title: 'THE SILENT NEIGHBOURHOOD', difficulty: 'Normal', half: 40, spawn: [0, 1, 22],
  tip: 'Dormant infected wake to noise and light. Fight in the open and keep moving.',
  roads: [[0, 0, 14, 84, R]],
  blocks: [...row(4, -13, -30, 0, 14, 10, 9, 5, '#5c5548'), ...row(4, 13, -30, 0, 14, 10, 9, 5, '#4a463f'),
    ...cars([[-3, 14, '#6b2d2d'], [4, 2, '#2d3f6b'], [-4, -12, '#3a3a3a'], [3, -24, '#6b6b2d']])],
  lamps: [[-6, 18], [6, 4], [-6, -10], [6, -24], [0, -33]],
  spawns: [[-34, -34], [34, -34], [-34, 4], [34, 4], [0, -38]],
  placed: [['standard', -6, -6], ['standard', 6, -14], ['standard', -6, 8], ['fast', 6, 6], ['standard', -2, -22], ['standard', 13, -23],
    ['heavy', 3, -32], ['standard', -5, 2, 'wandering'], ['fast', 5, -18, 'wandering']],
  items: items([['ammo', -3, 19], ['medkit', 6, 14], ['armor', -9, 3], ['ammo', 8, -9], ['medkit', -6, -20], ['armor', 6, -30], ['ammo', -4, -31], ['battery', 4, 8], ['battery', -5, -26]]),
  survivors: [
    { id: 's1', x: -13, z: -23, face: 1.57, color: '#5b7fa6', route: [[0, -23], [-2.5, 26]] },
    { id: 's2', x: 13, z: 5, face: -1.57, color: '#a65b5b', route: [[0, 5], [0, 27]] },
    { id: 's3', x: 13, z: -9, face: -1.57, color: '#6ba65b', route: [[0, -9], [2.5, 26]] },
  ],
  npcs: [{ id: 'g1', x: 2, z: 19, face: 0, color: '#3a5a3a' }, { id: 'g2', x: -3, z: 23, face: 3.1, color: '#2e4a3a' },
    { id: 'g3', x: 3, z: 23, face: 3.0, color: '#c97a2a' }, { id: 'g4', x: 7, z: 12, face: 1.6, color: '#7a6aa6' }],
  animals: [{ id: 'dog', k: 1, x: -6, z: 19, r: 5, speed: 1.2, color: '#8a6b45' }, { id: 'cat', k: 0.7, x: 7, z: 20, r: 4, speed: 0.8, color: '#555' }],
  stages: [
    { type: 'use', at: [0, -36], text: 'Find the emergency transmitter at the north end of the street', label: 'Restore transmitter', done: 'TRANSMITTER ACTIVE. INFECTED ALERTED', noise: 60 },
    { type: 'hold', text: 'Hold your position while the signal uploads', done: 'SIGNAL SENT. PROGRESS SAVED. FIND THE SURVIVORS',
      waves: [{ standard: 4 }, { standard: 7 }, { standard: 5, fast: 3 }, { standard: 3, fast: 2, special: 2 }, { boss: 1, standard: 4 }] },
    { type: 'rescue', text: 'Find the three survivors and send them to the checkpoint', done: 'ALL SURVIVORS SAFE. PROGRESS SAVED. BOARD THE VEHICLE' },
    { type: 'finish', at: [0, 24], text: 'Board the evacuation vehicle at the checkpoint', label: 'Board evacuation vehicle' },
  ],
  ending: dhaEnd,
  cine: {
    intro: {
      end: 44, blackUntil: 7, title: [[2, 'KARACHI STRIKE'], [4.5, 'KARACHI — 02:17 AM']],
      lines: [[1, 6.5, 'Announcement', 'All residents are advised to remain indoors. Emergency services are responding.'], [24, 27.5, 'Soldier 1', 'Anyone there?'],
        [28, 32.5, 'Soldier 2', "Don't move. Something is outside."], radio(33, 37, 'Emergency response unit... do you copy?'),
        radio(37.5, 43, 'Multiple locations reporting unidentified infected individuals. Proceed with caution.')],
      shots: [[0, [-18, 30, 50], [0, 0, 8]], [19, [0, 7, 36], [0, 1, 12]], [27, [0, 1.8, 29], [0, 1.6, 8]], [43, [1.2, 2.3, 27], [0, 1.4, 21]]],
    },
    outro: outroFor([0, 24], [radio(0.5, 12, dhaEnd)]),
  },
}

// ---- Chapter 2: Gulistan-e-Johar (apartments, market, rooftops, timed rescue)
const gulEnd = 'An emergency vehicle is waiting near NIPA. Your next destination is confirmed.'
const gulistan = {
  id: 'gulistan', kind: 'story', name: 'GULISTAN-E-JOHAR', title: 'THE LOST SIGNAL', difficulty: 'Intermediate', half: 40, spawn: [0, 1, 36],
  tip: 'Apartments hide dormant infected. Check rooftops and use the flashlight indoors.',
  roads: [[0, 0, 10, 84, R], [0, 0, 84, 10, R]],
  blocks: [
    ...[-30, -17, 17, 30].flatMap((z) => room(-16, z, 14, 11, 3.4, 'e', '#5a5448')),
    ...[-30, -17, 17, 30].flatMap((z) => room(16, z, 14, 11, 3.4, 'w', '#4d5560')),
    ramp(-30, -17, 3, 13, 3.8, 'e'), ramp(30, 17, 3, 13, 3.8, 'w'),
    ...[[-30, 7.5], [-24, 7.5], [-30, -7.5], [-24, -7.5], [24, 7.5], [30, 7.5], [24, -7.5], [30, -7.5]].map(([x, z]) => [x, z, 4, 2.4, 2.2, '#8a5a2a']),
    ...cars([[-3, 20, '#6b2d2d'], [3, -12, '#2d3f6b'], [-3, -24, '#3a3a3a'], [3, 26, '#6b6b2d'], [-24, 3, '#5a2d6b']]),
  ],
  lamps: [[-6, 30], [6, 12], [-6, -12], [6, -30], [-22, 6]],
  spawns: [[-36, -36], [36, -36], [-36, 36], [36, 36], [0, -38]],
  placed: [['standard', -16, -30], ['standard', 16, -30], ['fast', -16, 30], ['standard', 16, 30], ['heavy', 14, -20], ['standard', 27, 9],
    ['standard', -27, -9], ['standard', 0, -15, 'wandering'], ['fast', 12, 1, 'wandering']],
  items: items([['ammo', -18, 14], ['medkit', 18, -14], ['armor', 6, 20], ['ammo', -6, -6], ['battery', 6, -26], ['medkit', -18, 28], ['armor', 18, 30], ['ammo', -6, 30], ['battery', 22, -3]]),
  survivors: [
    { id: 's1', x: -16, z: -17, y: 3.8, face: 1.57, color: '#5b7fa6', route: [[-24, -17, 3.8], [-36, -17, 0], [-36, -3, 0], [0, -3, 0], [0, 32, 0], [-2.5, 33.5, 0]] },
    { id: 's2', x: -16, z: 17, face: 1.57, color: '#a65b5b', route: [[-9, 17], [0, 17], [0, 32], [0, 33.5]] },
    { id: 's3', x: 16, z: 17, y: 3.8, face: -1.57, color: '#6ba65b', route: [[24, 17, 3.8], [36, 17, 0], [36, 3, 0], [0, 3, 0], [0, 32, 0], [2.5, 33.5, 0]] },
  ],
  npcs: [{ id: 'g1', x: 6, z: 22, face: 3, color: '#3a5a3a' }, { id: 'g2', x: -6, z: -20, face: 1, color: '#c97a2a' }, { id: 'g3', x: 7, z: -8, face: 2, color: '#7a6aa6' }, { id: 'g4', x: -22, z: 7, face: 0, color: '#2e4a3a' }],
  animals: [{ id: 'dog', k: 1, x: 6, z: 28, r: 5, speed: 1.2, color: '#8a6b45' }, { id: 'cat', k: 0.7, x: -26, z: 10, r: 4, speed: 0.8, color: '#555' }],
  stages: [
    { type: 'use', at: [-28, 0], text: 'Find the source of the emergency signal in the market', label: 'Trace the signal', done: 'SIGNAL SOURCE FOUND. FIND THE SHELTER' },
    { type: 'use', at: [7.5, -17], text: 'Locate the residential shelter', label: 'Enter the shelter', done: 'SHELTER LOCATED. RESTORE THE TERMINAL' },
    { type: 'use', at: [16, -17], text: 'Restore the communication terminal inside the shelter', label: 'Restore terminal', done: 'TERMINAL ONLINE. INFECTED ALERTED', noise: 45 },
    { type: 'hold', text: 'Hold the shelter while the evacuation is arranged', done: 'AREA CLEAR. PROGRESS SAVED. SURVIVORS ARE WAITING UPSTAIRS',
      waves: [{ standard: 6 }, { standard: 6, fast: 3 }, { standard: 5, fast: 4, special: 1 }, { standard: 6, special: 2, fast: 3 }] },
    { type: 'rescue', timed: 240, text: 'Our neighbours are waiting upstairs. Send all three survivors to the checkpoint before time runs out', done: 'EVACUATION COMPLETE. PROGRESS SAVED' },
    { type: 'finish', at: [0, 30], text: 'Board the emergency vehicle at the checkpoint', label: 'Board emergency vehicle' },
  ],
  ending: gulEnd,
  cine: {
    intro: introFor([0, 1, 36], 'GULISTAN-E-JOHAR', 'GULISTAN-E-JOHAR — 03:42 AM',
      [radio(6, 11, 'Weak signal detected near a residential block. Find the shelter.'), [12, 17.5, 'Resident', 'Please, our neighbours are still waiting upstairs.']]),
    outro: outroFor([0, 30], [radio(0.5, 12, gulEnd)]),
  },
}

// ---- Chapter 3: NIPA Karachi (junction, flyover, construction, boss)
const nipaEnd = '4K Nagan communication is unavailable. Investigate immediately.'
const nipa = {
  id: 'nipa', kind: 'story', name: 'NIPA KARACHI', title: 'THE BROKEN HIGHWAY', difficulty: 'Advanced', half: 40, spawn: [-30, 1, 36],
  tip: 'Wide open ground. Use the flyover for height and watch for fast infected.',
  roads: [[0, 0, 16, 84, R], [0, 0, 84, 16, R]],
  blocks: [
    slab(0, -26, 42, 9, 4.6), ramp(-29, -26, 9, 16, 5, 'e'), ramp(29, -26, 9, 16, 5, 'w'),
    ...[-12, 0, 12].map((x) => [x, -26, 1.2, 1.2, 4.6, '#6a6a70']),
    [20, 12, 3, 3, 3, '#a07a2a'], [24, 12, 3, 3, 3, '#a07a2a'], [22, 15, 3, 3, 3, '#a07a2a'], [22, 12, 3, 3, 3, '#b8892b', 3],
    [18, 22, 12, 0.6, 1.2, '#c0562a'], [30, 18, 0.6, 10, 1.2, '#c0562a'],
    ...room(-26, 28, 14, 11, 3.6, 'n', '#5a5448'), ...room(26, 28, 14, 11, 3.6, 'n', '#4d5560'), ...room(0, 34, 12, 9, 3.6, 'n', '#5a5a5a'),
    [-18, 3, 9, 3, 3, '#b8892b'], [14, -3, 9, 3, 3, '#2b6fb8'],
    ...cars([[-4, 12, '#6b2d2d'], [5, -14, '#3a3a3a'], [-5, 18, '#2d3f6b'], [30, -6, '#6b6b2d']]),
  ],
  lamps: [[-10, 10], [10, -10], [-10, -10], [10, 10], [0, -33]],
  spawns: [[-36, -36], [36, -36], [-38, -10], [38, 10], [0, -38]],
  placed: [['standard', -6, 12], ['fast', 8, 6, 'wandering'], ['standard', -14, -4], ['standard', 20, -2], ['heavy', 0, -8], ['standard', 26, 14], ['fast', -30, 12], ['standard', -10, 26], ['standard', -20, -32]],
  items: items([['ammo', -28, 30], ['medkit', 26, 30], ['armor', 0, 34], ['battery', 6, -4], ['ammo', -10, -6], ['medkit', 22, 6], ['armor', 10, -26, 5], ['battery', 30, -16], ['ammo', 0, -33], ['medkit', -8, 18]]),
  survivors: [
    { id: 's1', x: -16, z: 5, face: 0, color: '#5b7fa6', route: [[0, 5], [0, 26], [-2.5, 27]] },
    { id: 's2', x: 22, z: 5, face: 0, color: '#a65b5b', route: [[0, 5], [0, 26], [0, 27]] },
    { id: 's3', x: -12, z: 22, face: 0, color: '#6ba65b', route: [[-2.5, 27], [2.5, 27]] },
  ],
  npcs: [{ id: 'g1', x: -28, z: 36, face: 3, color: '#3a5a3a' }, { id: 'g2', x: 4, z: 24, face: 3, color: '#c97a2a' }, { id: 'g3', x: -20, z: 8, face: 1, color: '#7a6aa6' }, { id: 'g4', x: 12, z: 8, face: 2, color: '#2e4a3a' }],
  animals: [{ id: 'dog', k: 1, x: 14, z: 20, r: 5, speed: 1.2, color: '#8a6b45' }, { id: 'cat', k: 0.7, x: -22, z: 20, r: 4, speed: 0.8, color: '#555' }],
  stages: [
    { type: 'use', at: [-12, 18], text: 'Reach the emergency transport checkpoint', label: 'Check in at the checkpoint', done: 'CHECKPOINT REACHED. FIND THE RESCUE TEAM' },
    { type: 'use', at: [26, -4], text: 'Locate the missing rescue team on the highway', label: 'Contact rescue team', done: 'RESCUE TEAM LOCATED. RESTORE NAVIGATION' },
    { type: 'use', at: [0, -26], y: 5, text: 'Climb the flyover and restore the emergency navigation system', label: 'Restore navigation', done: 'NAVIGATION ONLINE. INFECTED ALERTED', noise: 60 },
    { type: 'hold', text: 'Hold the junction while the navigation system uploads', done: 'JUNCTION SECURED. PROGRESS SAVED. HELP THE STRANDED CIVILIANS',
      waves: [{ standard: 6, fast: 2 }, { standard: 8, fast: 4 }, { heavy: 2, special: 2, standard: 4 }, { boss: 1, standard: 6, fast: 3 }] },
    { type: 'rescue', text: 'Assist the three stranded civilians to the safe zone', done: 'CIVILIANS SAFE. PROGRESS SAVED' },
    { type: 'finish', at: [0, 28], text: 'Reach the next safe zone', label: 'Enter safe zone' },
  ],
  ending: nipaEnd,
  cine: {
    intro: introFor([-30, 1, 36], 'NIPA KARACHI', 'NIPA — 04:55 AM', [radio(6, 12, 'Rescue vehicles are stranded on the highway. Establish a safe passage.')]),
    outro: outroFor([0, 28], [radio(0.5, 12, nipaEnd)]),
  },
}

// ---- Chapter 4: 4K Nagan (dense blocks, records, extraction)
const nagEnd = 'Recovered records show the outbreak has reached a major commercial district. Next destination: Shahrah-e-Faisal.'
const nagan = {
  id: 'nagan', kind: 'story', name: '4K NAGAN', title: 'NO WAY BACK', difficulty: 'Advanced', half: 40, spawn: [0, 1, 38],
  tip: 'Supplies are limited. Search the alleys and rooms, and save ammunition for the extraction.',
  roads: [[0, 0, 8, 84, R], [0, 0, 84, 8, R], [-12, 0, 8, 84, R], [12, 0, 8, 84, R]],
  blocks: [
    ...[-24, 0, 24].flatMap((z) => [-24, 0, 24].flatMap((x) => (x === 24 && z === 24 ? [] : room(x, z, 16, 14, 3.6, 'ns', (x + z) % 48 ? '#5a5448' : '#4d5560')))),
    ...room(24, 24, 16, 14, 3.6, 's', '#2f5f7a'),
    ramp(-12, 0, 3, 7.5, 3.8, 'w'), ramp(12, -24, 3, 7.5, 3.8, 'e'),
    ...[[-12, -12], [12, -12], [-12, 12], [12, 12]].map(([x, z]) => [x, z, 3, 1.4, 2.4, '#7a5a2a']), [-36, 0, 1.2, 5, 2.6, '#2a4a6a'],
  ],
  lamps: [[-12, -18], [12, -18], [-12, 18], [12, 18], [0, -38]],
  spawns: [[-36, -36], [36, -36], [-36, 36], [36, 36], [0, -38]],
  placed: [['standard', -24, 0], ['fast', 0, 0], ['standard', 24, 0], ['heavy', 0, 24], ['standard', -24, 22], ['standard', -12, -6, 'wandering'], ['fast', 12, 18, 'wandering'], ['special', 36, 0], ['standard', -36, 20]],
  items: [...items([['ammo', -12, -6], ['medkit', 12, 6], ['armor', -36, 10], ['battery', 36, -10], ['ammo', -12, 24], ['medkit', 36, 12], ['armor', 0, -12], ['ammo', -36, -20], ['battery', 12, 30]]),
    { id: 'rec1', kind: 'record', x: -20, z: 26 }, { id: 'rec2', kind: 'record', x: 24, z: -12 }, { id: 'rec3', kind: 'record', x: 0, z: 12 }],
  survivors: [
    { id: 's1', x: -24, z: -24, face: 3, color: '#5b7fa6', route: [[-24, -31], [-24, -35], [-2, -35.5]] },
    { id: 's2', x: 0, z: -24, face: 3, color: '#a65b5b', route: [[0, -31], [0, -35.5]] },
    { id: 's3', x: 24, z: -24, face: 3, color: '#6ba65b', route: [[24, -31], [24, -35], [2, -35.5]] },
  ],
  npcs: [{ id: 'g1', x: 2, z: 36, face: 3, color: '#3a5a3a' }, { id: 'g2', x: -36, z: 30, face: 1, color: '#c97a2a' }, { id: 'g3', x: 36, z: -30, face: 2, color: '#7a6aa6' }, { id: 'g4', x: -12, z: 6, face: 0, color: '#2e4a3a' }],
  animals: [{ id: 'dog', k: 1, x: 12, z: -6, r: 4, speed: 1.2, color: '#8a6b45' }, { id: 'cat', k: 0.7, x: -12, z: 30, r: 3, speed: 0.8, color: '#555' }],
  stages: [
    { type: 'use', at: [24, 33.5], text: 'Find the emergency station in the south-east corner', label: 'Enter the station', done: 'STATION FOUND. RECOVER THE RECORDS' },
    { type: 'collect', kind: 'record', n: 3, text: 'Recover the missing communication records', done: 'ALL RECORDS RECOVERED. FIND THE SURVIVORS' },
    { type: 'rescue', text: 'Locate the remaining survivors in the north buildings', done: 'SURVIVORS SAFE. PROGRESS SAVED. RESTORE COMMUNICATIONS' },
    { type: 'use', at: [24, 24], text: 'Restore the emergency communication system inside the station', label: 'Restore communications', done: 'COMMUNICATIONS RESTORED. INFECTED ALERTED', noise: 55 },
    { type: 'hold', text: 'Survive until the extraction vehicle arrives', done: 'EXTRACTION READY. PROGRESS SAVED',
      waves: [{ standard: 8, fast: 2 }, { standard: 6, fast: 4, special: 2 }, { heavy: 2, standard: 8, special: 2 }, { boss: 1, fast: 5, standard: 6 }] },
    { type: 'finish', at: [0, -37], text: 'Reach the extraction checkpoint', label: 'Board extraction vehicle' },
  ],
  ending: nagEnd,
  cine: {
    intro: introFor([0, 1, 38], '4K NAGAN', '4K NAGAN — 05:31 AM', [radio(6, 12, 'The communication network has stopped responding in 4K Nagan. Investigate immediately.')]),
    outro: outroFor([0, -37], [radio(0.5, 13, nagEnd)]),
  },
}

// ---- Chapter 5: Shahrah-e-Faisal (towers, parking deck, facility, final boss)
const faisal = {
  id: 'faisal', kind: 'story', name: 'SHAHRAH-E-FAISAL', title: 'THE LAST EVACUATION', difficulty: 'Expert', half: 40, spawn: [0, 1, 36],
  tip: 'The final push. Use the parking deck for the access card and keep your armour topped up.',
  roads: [[0, 0, 22, 84, R]],
  blocks: [
    [0, -12, 1, 12, 1.1, '#6a6a6a'], [0, 22, 1, 26, 1.1, '#6a6a6a'],
    ...tower(-26, -4, 'e', 22), ...tower(-26, 20, 'e', 28), ...tower(26, 14, 'w', 26), ...tower(26, 32, 'w', 20),
    ...room(0, -30, 26, 12, 4.6, 's', '#3d5160'), ramp(-19, -30, 3, 10.75, 5, 'e'),
    slab(26, -22, 16, 16, 3.4), ramp(26, -8.5, 4, 11, 3.8, 'n'),
    ...[[19, -29], [33, -29], [19, -15], [33, -15]].map(([x, z]) => [x, z, 1, 1, 3.4, '#6a6a70']),
    ...cars([[-6, 10, '#6b2d2d'], [6, -2, '#2d3f6b'], [-5, 28, '#3a3a3a']]),
  ],
  lamps: [[-12, 30], [12, 10], [-12, -10], [12, -16], [0, -20]],
  spawns: [[-38, 36], [38, -36], [-38, -36], [38, 36], [0, -38]],
  placed: [['standard', -22, -8], ['fast', -22, 16], ['standard', 22, 10], ['heavy', 26, 32], ['special', 0, -30], ['standard', 22, -22], ['standard', -8, 4, 'wandering'], ['fast', 8, 22, 'wandering'], ['standard', 0, 8]],
  items: [...items([['ammo', -14, 30], ['medkit', 14, 28], ['armor', -14, 6], ['battery', 14, -4], ['ammo', -6, 14], ['medkit', 30, -4], ['armor', -30, 10], ['battery', -30, -16], ['ammo', 6, -28], ['medkit', -6, -28]]),
    { id: 'k1', kind: 'card', x: 26, z: -22, y: 3.8 }],
  survivors: [
    { id: 's1', x: -26, z: -4, face: 1.57, color: '#5b7fa6', route: [[-18, -4], [-8, -4], [-8, 34], [5, 34.5]] },
    { id: 's2', x: -26, z: 20, face: 1.57, color: '#a65b5b', route: [[-18, 20], [-8, 20], [-8, 34], [8, 34.5]] },
    { id: 's3', x: 26, z: 14, face: -1.57, color: '#6ba65b', route: [[18, 14], [8, 14], [8, 34], [11, 34.5]] },
  ],
  npcs: [{ id: 'g1', x: -4, z: 38, face: 3, color: '#3a5a3a' }, { id: 'g2', x: 4, z: 38, face: 3, color: '#c97a2a' }, { id: 'g3', x: -14, z: 22, face: 1, color: '#7a6aa6' }, { id: 'g4', x: 14, z: 2, face: 2, color: '#2e4a3a' }],
  animals: [{ id: 'dog', k: 1, x: 12, z: 26, r: 5, speed: 1.2, color: '#8a6b45' }, { id: 'cat', k: 0.7, x: -12, z: 14, r: 4, speed: 0.8, color: '#555' }],
  stages: [
    { type: 'use', at: [0, -22], text: 'Reach the central emergency facility at the north end', label: 'Enter the facility', done: 'FACILITY REACHED. FIND THE ACCESS CARD' },
    { type: 'collect', kind: 'card', n: 1, text: 'Find the access card on the parking deck', done: 'ACCESS CARD FOUND. RESTORE THE TERMINAL' },
    { type: 'use', at: [0, -30], text: 'Restore the communication terminal inside the facility', label: 'Restore terminal', done: 'TERMINAL ONLINE. INFECTED ALERTED', noise: 70 },
    { type: 'rescue', timed: 300, text: 'Rescue the office workers trapped in the towers', done: 'ALL WORKERS SAFE. PROGRESS SAVED. HOLD THE FACILITY' },
    { type: 'hold', text: 'Hold the facility against the final assault', done: 'FINAL ASSAULT REPELLED. CLIMB TO THE ROOF',
      waves: [{ standard: 8, fast: 4 }, { heavy: 2, standard: 6, fast: 4, special: 2 }, { special: 4, heavy: 2, standard: 8 }, { boss: 1, special: 2, standard: 8 }, { boss: 2, heavy: 2, special: 3 }] },
    { type: 'use', at: [0, -30], y: 5, text: 'Climb to the facility roof and activate the evacuation announcement', label: 'Activate announcement', done: 'EVACUATION ANNOUNCEMENT BROADCASTING' },
    { type: 'finish', at: [8, 36], text: 'Reach the final safe zone', label: 'Board the rescue convoy' },
  ],
  ending: 'The citywide communication system is active. The rescue convoy is leaving.',
  cine: {
    intro: introFor([0, 1, 36], 'SHAHRAH-E-FAISAL', 'SHAHRAH-E-FAISAL — 06:20 AM', [radio(6, 12, 'The central emergency facility has stopped transmitting. This is the last evacuation.')], 26),
    outro: outroFor([8, 36], [radio(0.5, 8, 'The citywide communication system is active. Emergency announcements are broadcasting. The rescue convoy is leaving.', true)],
      ['Karachi has not given up.', 'MISSION COMPLETED', 'THE CITY STILL HAS HOPE.'], 16),
  },
}
void STD

export const CHAPTERS = [dha, gulistan, nipa, nagan, faisal]
