// Unlocks, characters, difficulty, teams and achievements.
export const UNLOCK_ALL = typeof location !== 'undefined' && /[?&]unlock/.test(location.search)
export const CHAPTER_IDS = ['dha', 'gulistan', 'nipa', 'nagan', 'faisal']

export const CHARS = {
  rafay: { name: 'Rafay', role: 'Rescue medic', perk: 'Medkits heal 25 more', cloth: '#3f6b4a', need: null, medBonus: 25 },
  sana: { name: 'Sana', role: 'Scout', perk: '12% faster movement', cloth: '#2f6f7a', need: 'dha', speed: 1.12 },
  dawood: { name: 'Dawood', role: 'Breacher', perk: 'Starts with 50 armour', cloth: '#7a3b2f', need: 'nipa', armor: 50 },
  mehr: { name: 'Mehr', role: 'Marksman', perk: 'Tighter aim and 2 spare batteries', cloth: '#5a3f7a', need: 'faisal', spread: 0.6, batteries: 2 },
}
export const GEAR_NEED = { pistol: null, rifle: null, stun: 'gulistan', sniper: 'nipa', heavy: 'nagan' }
export const DIFF = { easy: { hp: 0.8, dmg: 0.6 }, normal: { hp: 1, dmg: 1 }, hard: { hp: 1.3, dmg: 1.4 } }
export const TEAMS = { a: { name: 'AEGIS UNIT', cloth: '#2f6fb0' }, b: { name: 'VORTEX CELL', cloth: '#b03a2f' } }

export const ACH = {
  first: ['First blood', 'Defeat an infected'], boss: ['Boss slayer', 'Defeat a boss infected'], rescue: ['Rescuer', 'Get a survivor to the checkpoint'],
  night: ['Light bearer', 'Switch on the flashlight'], wave8: ['Hold the line', 'Reach wave 8 in Zombie Survival'], team: ['Team player', 'Win a team match'],
  sharp: ['Sharpshooter', 'Score 150 in the sniper challenge'], explorer: ['Explorer', 'Collect 6 supplies in Free Roam'],
  ...Object.fromEntries(CHAPTER_IDS.map((id, i) => ['ch_' + id, [`Chapter ${i + 1} cleared`, `Complete chapter ${i + 1}`]])),
}
export const isOpen = (need, done) => UNLOCK_ALL || !need || !!done?.[need]
export const chapterOpen = (i, done) => UNLOCK_ALL || i === 0 || !!done?.[CHAPTER_IDS[i - 1]]
