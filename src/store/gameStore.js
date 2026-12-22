import { create } from 'zustand'
import { WEAPONS } from '../game/combat/weapons.js'
import { cur, setMap } from '../game/missions/index.js'
import { shared } from '../game/engine/shared.js'
import { sfx, setMix } from '../game/audio/sfx.js'
import { load, save } from '../game/save/save.js'
import { CHARS, ACH, GEAR_NEED } from '../game/progression/progress.js'

const touch = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches
const SAVED = ['hp', 'armor', 'medkits', 'batteries', 'battery', 'weapon', 'ammo', 'score', 'kills', 'objective', 'rescued', 'records', 'taken', 'map']
const RANGE_GUN = { sniper: 'sniper', pistol: 'pistol', rifle: 'rifle' }
const sel0 = { char: 'rafay', loadout: ['rifle', 'pistol', 'stun'], difficulty: 'normal', team: 'a', ...load().sel }
const settings0 = { sens: 1, vol: 0.6, music: 0.8, fx: 1, gfx: 'medium', ...load().settings }
setMix(settings0)

export const freshAmmo = () => Object.fromEntries(Object.entries(WEAPONS).map(([k, w]) => [k, { mag: w.mag, reserve: w.mag * 3 }]))
const fresh = (sel, o = {}) => {
  const ch = CHARS[sel.char] || CHARS.rafay
  return {
    hp: 100, armor: ch.armor || 0, medkits: 1, batteries: ch.batteries || 1, battery: 100, light: false, reloading: false, ammo: freshAmmo(),
    weapon: o.range && o.range !== 'training' ? RANGE_GUN[o.range] : sel.loadout[0],
    score: 0, kills: 0, alive: 0, wave: 0, objective: 0, rescued: 0, records: 0, boss: null, warned: false, taken: [],
    timeLeft: null, scoped: false, spectating: false, info: [], result: null, showBoard: false, board: [],
    prompt: '', notice: touch ? '' : 'CLICK THE SCREEN TO CAPTURE THE MOUSE', noticeAt: 1, hitAt: 0, dmgAt: 0, t0: Date.now(),
  }
}

export const useGame = create((set, get) => ({
  screen: 'menu', // menu | loading | cinematic | playing | paused | inventory | dead | won | outro
  menu: 'main', showSettings: false, settingsTab: 'general', run: 0, next: 'playing',
  mode: 'story', map: 'dha', range: null, sel: sel0, settings: settings0,
  ...fresh(sel0),

  setScreen: (screen) => set(screen === 'menu' ? { screen, menu: 'main' } : { screen }),
  setMenu: (menu) => set({ menu }),
  setMap: (map) => set({ map }),
  setSel: (p) => { const sel = { ...get().sel, ...p }; save({ sel }); set({ sel }) },
  setSettings: (p) => { const s = { ...get().settings, ...p }; save({ settings: s }); setMix(s); set({ settings: s }) },
  toggleSettings: (showSettings, settingsTab) => set({ showSettings, ...(settingsTab ? { settingsTab } : {}) }),
  notify: (notice) => set({ notice, noticeAt: performance.now() }),
  setPrompt: (prompt) => { if (get().prompt !== prompt) set({ prompt }) },

  // o: { mode, map, range, intro, resume }. Shows a loading screen, then the intro cinematic (story) or play.
  launch: (o = {}) => {
    const s = get(), snap = o.resume ? load().checkpoint : null
    const map = snap ? snap.map : o.map || s.map, mode = snap ? 'story' : o.mode || 'story'
    const M = setMap(map)
    Object.assign(shared, { cine: { t: 0, paused: false, data: null }, chase: -1e9, survivors: {}, shots: 0, hits: 0, respawn: null, lastKiller: null, zone: null })
    set({
      ...fresh(s.sel, o), ...snap, mode, map, range: o.range || null, screen: 'loading', next: o.intro ? 'cinematic' : 'playing',
      menu: 'main', showSettings: false, run: s.run + 1, timeLeft: snap ? M.stages?.[snap.objective]?.timed ?? null : null,
    })
    setTimeout(() => get().screen === 'loading' && get().advance(), 2200)
  },
  advance: () => {
    if (get().next === 'cinematic') { shared.cine = { t: 0, paused: false, data: cur.m.cine.intro }; set({ screen: 'cinematic' }) }
    else get().beginPlay()
  },
  beginPlay: () => { const M = cur.m; set({ screen: 'playing', notice: M.kind === 'story' ? `${M.name}: ${M.title}` : M.name, noticeAt: performance.now() }) },
  cineDone: () => {
    const s = get(), M = cur.m
    if (s.screen === 'cinematic') return get().beginPlay()
    if (s.screen !== 'outro') return
    const un = [...Object.values(CHARS).filter((c) => c.need === M.id).map((c) => c.name), ...Object.entries(GEAR_NEED).filter(([, n]) => n === M.id).map(([id]) => WEAPONS[id].name)]
    set({ screen: 'won', result: { title: 'MISSION COMPLETE', sub: `"${M.ending}" Score ${s.score}, kills ${s.kills}.${un.length ? ' Unlocked: ' + un.join(', ') + '.' : ''}${M.id === 'faisal' ? ' Free Roam is now unlocked.' : ''}` } })
  },

  // Story progression: each stage is data in the chapter file.
  nextStage: () => {
    const s = get(), M = cur.m, st = M.stages[s.objective], objective = s.objective + 1
    set({ objective, wave: 0, records: 0, timeLeft: M.stages[objective]?.timed ?? null })
    get().notify(st.done || 'MISSION OBJECTIVE COMPLETED')
    get().checkpoint()
  },
  checkpoint: () => { const s = get(); if (s.mode === 'story') save({ checkpoint: Object.fromEntries(SAVED.map((k) => [k, s[k]])) }) },
  win: () => {
    const s = get(), M = cur.m, d = load(), best = d.best || {}
    save({ checkpoint: null, done: { ...d.done, [M.id]: true }, best: { ...best, [M.id]: Math.max(best[M.id] || 0, s.score) } })
    get().award('ch_' + M.id)
    shared.cine = { t: 0, paused: false, data: M.cine.outro }
    set({ screen: 'outro' }); sfx('win')
  },
  finish: (result, key, score) => { if (key) get().record(key, score); set({ screen: 'won', result }); sfx('win') },
  fail: (title, sub) => set({ screen: 'dead', result: { title, sub } }),
  record: (key, score) => { const best = load().best || {}; if (score > (best[key] || 0)) save({ best: { ...best, [key]: score } }) },
  award: (id) => {
    const ach = load().ach || {}
    if (ach[id] || !ACH[id]) return
    save({ ach: { ...ach, [id]: true } }); get().notify('ACHIEVEMENT: ' + ACH[id][0])
  },
  rescue: () => {
    const s = get(), n = cur.m.survivors.length, rescued = s.rescued + 1
    set({ rescued, score: s.score + 300 })
    if (rescued >= n) get().nextStage(); else get().notify(`SURVIVOR SAFE ${rescued}/${n}`)
    get().award('rescue')
  },
  tick: () => {
    const s = get()
    if (s.timeLeft == null || s.screen !== 'playing') return
    if (s.timeLeft <= 1) { set({ timeLeft: 0 }); get().fail('EVACUATION FAILED', 'The evacuation window closed before everyone was safe.') }
    else set({ timeLeft: s.timeLeft - 1 })
  },

  // Armour soaks half of each hit until it runs out. In team matches death means spectating until the next round.
  damage: (n) => {
    const s = get()
    if (s.screen !== 'playing' || s.hp <= 0) return
    const soak = Math.min(s.armor, n * 0.5), hp = Math.max(0, s.hp - (n - soak))
    set({ armor: s.armor - soak, hp, dmgAt: performance.now() })
    sfx('hurt')
    if (hp > 0) return
    if (s.mode === 'team') set({ spectating: true })
    else if (s.mode === 'survival') { get().record('survival:' + s.map, s.score); get().fail('YOU FELL', `Reached wave ${s.wave}. Score ${s.score}, kills ${s.kills}`) }
    else set({ screen: 'dead', result: null })
  },
  heal: () => {
    const s = get()
    if (s.medkits < 1 || s.hp >= 100 || s.hp <= 0) return
    set({ medkits: s.medkits - 1, hp: Math.min(100, s.hp + 40 + ((CHARS[s.sel.char] || {}).medBonus || 0)) })
    get().notify('MEDKIT USED')
  },
  regen: (n) => { const s = get(); if (s.hp > 0 && s.hp < 100) set({ hp: Math.min(100, s.hp + n) }) },
  collect: (id, kind) => {
    const s = get(), ammo = { ...s.ammo }, patch = { taken: [...s.taken, id] }
    if (kind === 'ammo') { for (const k in ammo) ammo[k] = { ...ammo[k], reserve: ammo[k].reserve + WEAPONS[k].mag * 2 }; patch.ammo = ammo }
    if (kind === 'medkit') patch.medkits = s.medkits + 1
    if (kind === 'armor') patch.armor = Math.min(100, s.armor + 50)
    if (kind === 'battery') patch.batteries = s.batteries + 1
    if (kind === 'record' || kind === 'card') patch.records = s.records + 1
    set(patch); sfx('pickup')
    const st = cur.m.stages?.[s.objective]
    if (patch.records && st?.type === 'collect') {
      if (patch.records >= st.n) get().nextStage(); else get().notify(`MISSION ITEM FOUND ${patch.records}/${st.n}`)
    } else get().notify({ ammo: 'AMMUNITION COLLECTED', medkit: 'MEDKIT ADDED', armor: 'ARMOUR RECOVERED', battery: 'BATTERY COLLECTED' }[kind])
    if (s.mode === 'free' && patch.taken.length >= 6) get().award('explorer')
  },
  toggleLight: () => {
    const s = get()
    if (s.screen !== 'playing') return
    const light = !s.light && (s.battery > 0 || s.batteries > 0)
    set({ light }); if (light) get().award('night')
  },
  drainBattery: (n) => {
    const s = get()
    let battery = s.battery - n, batteries = s.batteries, light = s.light
    if (battery <= 0) {
      if (batteries > 0) { battery = 100; batteries--; get().notify('BATTERY REPLACED') }
      else { battery = 0; light = false; get().notify('FLASHLIGHT BATTERY EMPTY') }
    }
    set({ battery, batteries, light })
  },

  tryFire: () => {
    const s = get(), a = s.ammo[s.weapon]
    if (s.reloading || a.mag < 1) return false
    set({ ammo: { ...s.ammo, [s.weapon]: { ...a, mag: a.mag - 1 } } })
    return true
  },
  startReload: () => {
    const s = get(), a = s.ammo[s.weapon]
    if (s.reloading || a.mag >= WEAPONS[s.weapon].mag || a.reserve < 1) return false
    set({ reloading: true })
    return true
  },
  finishReload: () => {
    const s = get(), a = s.ammo[s.weapon], n = Math.min(WEAPONS[s.weapon].mag - a.mag, a.reserve)
    set({ reloading: false, ammo: { ...s.ammo, [s.weapon]: { mag: a.mag + n, reserve: a.reserve - n } } })
  },
  addKill: (pts) => { set((s) => ({ score: s.score + pts, kills: s.kills + 1, alive: s.alive - 1 })); get().award('first') },
}))
