import { useState } from 'react'
import { useGame } from '../store/gameStore.js'
import { CHAPTERS, ARENAS, MAPS } from '../game/missions/index.js'
import { WEAPONS } from '../game/combat/weapons.js'
import { CHARS, GEAR_NEED, ACH, TEAMS, chapterOpen, isOpen } from '../game/progression/progress.js'
import { load } from '../game/save/save.js'
import { initAudio, sfx } from '../game/audio/sfx.js'
import Preview from './Preview.jsx'

// Main menu and its sub-screens: missions, modes, maps, character, equipment, credits, exit.
export default function Menus() {
  const g = useGame(), d = load(), done = d.done || {}, best = d.best || {}, ach = d.ach || {}, [pv, setPv] = useState('rifle')
  const go = (o) => () => { initAudio(); sfx('click'); g.launch(o) }
  const roam = isOpen('faisal', done)
  const kind = MAPS[g.map]?.kind
  const arenaMap = kind === 'arena' ? g.map : 'urban', roamMap = kind === 'story' ? g.map : 'dha', survMap = kind === 'story' || kind === 'arena' ? g.map : 'dha'
  const shell = (title, ...kids) => (
    <div className="panel menu"><h1 className="sm">{title}</h1>{kids}<button onClick={() => g.setMenu('main')}>Back</button></div>
  )
  const diff = (
    <div key="diff">Difficulty {['easy', 'normal', 'hard'].map((q) => <button key={q} className={g.sel.difficulty === q ? 'on' : ''} onClick={() => g.setSel({ difficulty: q })}>{q}</button>)}</div>
  )

  if (g.menu === 'missions') {
    return shell('Mission selection', diff,
      <div key="c" className="cards">
        {CHAPTERS.map((m, i) => {
          const open = chapterOpen(i, done)
          return (
            <div key={m.id} className={'card' + (open ? '' : ' lock')}>
              <b>Chapter {i + 1}: {m.name}</b><span>{m.title}</span>
              <span>{m.difficulty}{best[m.id] ? `, best score ${best[m.id]}` : ''}{done[m.id] ? ', completed' : ''}</span>
              <button disabled={!open} onClick={go({ mode: 'story', map: m.id, intro: true })}>{open ? (done[m.id] ? 'Replay' : 'Play') : `Locked: finish chapter ${i}`}</button>
            </div>
          )
        })}
      </div>,
      <h3 key="h">Achievements</h3>,
      <div key="a" className="ach">{Object.entries(ACH).map(([k, [n, t]]) => <span key={k} className={ach[k] ? 'ok' : ''} title={t}>{ach[k] ? '✓' : '○'} {n}</span>)}</div>)
  }

  if (g.menu === 'modes') {
    const modes = [
      ['Zombie survival', `Endless waves, a safe zone to recover in, supplies between waves and a boss every fifth wave. Map: ${MAPS[survMap].name}. Best wave score ${best['survival:' + survMap] || 0}.`, go({ mode: 'survival', map: survMap })],
      ['Team objective', `Aegis Unit against Vortex Cell with AI squads: capture, plant and rescue rounds, first to three. Map: ${MAPS[arenaMap].name}. You play as ${TEAMS[g.sel.team].name}.`, go({ mode: 'team', map: arenaMap })],
      ['Sniper challenge', 'Scoped long-range targets, static then moving, three timed stages with limited ammunition.', go({ mode: 'range', map: 'range', range: 'sniper' })],
      ['Pistol challenge', 'Quick-fire sidearm targets in three timed stages. Mind your magazines.', go({ mode: 'range', map: 'range', range: 'pistol' })],
      ['Rifle challenge', 'Mid-range rifle targets with moving stages and ammunition management.', go({ mode: 'range', map: 'range', range: 'rifle' })],
      ['Free roam', `Explore the city with civilians, animals and a few infected, no objectives. Map: ${MAPS[roamMap].name}.`, go({ mode: 'free', map: roamMap }), !roam],
    ]
    return shell('Game modes',
      <div key="c" className="cards">
        {modes.map(([name, text, fn, locked]) => (
          <div key={name} className={'card' + (locked ? ' lock' : '')}><b>{name}</b><span>{text}</span>
            <button disabled={locked} onClick={fn}>{locked ? 'Unlocks after chapter 5' : 'Play'}</button></div>
        ))}
      </div>,
      <button key="m" onClick={() => g.setMenu('maps')}>Change map</button>)
  }

  if (g.menu === 'maps') {
    return shell('Map selection',
      <h2 key="t">Karachi chapters are used by Zombie survival and Free roam. The six competitive arenas are used by Team objective and also work for Zombie survival.</h2>,
      <div key="c" className="cards">
        {[...CHAPTERS, ...ARENAS].map((m) => (
          <div key={m.id} className={'card' + (g.map === m.id ? ' sel' : '')}>
            <b>{m.name}</b><span>{m.title}</span><span>{m.kind === 'story' ? 'Karachi chapter' : 'Competitive arena'}</span>
            <button onClick={() => g.setMap(m.id)}>{g.map === m.id ? 'Selected' : 'Select'}</button>
          </div>
        ))}
      </div>)
  }

  if (g.menu === 'chars') {
    return shell('Character selection',
      <div key="s" className="split">
        <div className="cards">
          {Object.entries(CHARS).map(([id, c]) => {
            const open = isOpen(c.need, done)
            return (
              <div key={id} className={'card' + (g.sel.char === id ? ' sel' : '') + (open ? '' : ' lock')}>
                <b>{c.name}, {c.role}</b><span>{c.perk}</span>
                <button disabled={!open} onClick={() => g.setSel({ char: id })}>{open ? (g.sel.char === id ? 'Selected' : 'Select') : `Finish ${MAPS[c.need].name}`}</button>
              </div>
            )
          })}
        </div>
        <Preview kind="char" id={g.sel.char} />
      </div>,
      <div key="t">Team for Team objective {['a', 'b'].map((t) => <button key={t} className={g.sel.team === t ? 'on' : ''} onClick={() => g.setSel({ team: t })}>{TEAMS[t].name}</button>)}</div>)
  }

  if (g.menu === 'gear') {
    const ids = Object.keys(WEAPONS).filter((id) => isOpen(GEAR_NEED[id], done))
    const cycle = (i) => g.sel.loadout.map((w, j) => (j === i ? ids[(ids.indexOf(w) + 1) % ids.length] : w))
    return shell('Equipment selection',
      <div key="s" className="split">
        <div className="cards">
          {Object.entries(WEAPONS).map(([id, w]) => {
            const open = isOpen(GEAR_NEED[id], done)
            return (
              <div key={id} className={'card' + (pv === id ? ' sel' : '') + (open ? '' : ' lock')} onClick={() => setPv(id)}>
                <b>{w.name}</b><span>{w.cls}</span>
                <span>Damage {w.damage}, {(1 / w.rate).toFixed(1)} shots/s, magazine {w.mag}, reload {w.reload}s, range {w.range} m{w.stun ? ', stuns infected' : ''}</span>
                {!open && <span>Finish {MAPS[GEAR_NEED[id]].name} to unlock</span>}
              </div>
            )
          })}
        </div>
        <Preview kind="gun" id={pv} />
      </div>,
      <div key="l">Loadout (keys 1, 2, 3) {g.sel.loadout.map((id, i) => <button key={i} onClick={() => g.setSel({ loadout: cycle(i) })}>{i + 1}: {WEAPONS[id].name}</button>)}</div>)
  }

  if (g.menu === 'credits') {
    return shell('Credits',
      <h2 key="c">Karachi Strike. Design, code, maps, characters and sound are original and generated in code, with no third-party game assets. Built with React, React Three Fiber, Three.js, Rapier and Zustand. Arena layouts are original works shaped only by general level-design principles such as connected rooms, multiple routes, verticality and long sightlines.</h2>)
  }

  if (g.menu === 'exit') {
    return shell('Exit',
      <h2 key="e">Thanks for playing. Your progress, settings and records are saved in this browser.</h2>,
      <button key="x" onClick={() => window.close()}>Close window</button>)
  }

  const items = [
    ['New game', go({ mode: 'story', map: 'dha', intro: true })],
    ['Continue', go({ resume: true }), !d.checkpoint, 'No saved checkpoint yet'],
    ['Mission selection', () => g.setMenu('missions')], ['Game modes', () => g.setMenu('modes')], ['Map selection', () => g.setMenu('maps')],
    ['Character selection', () => g.setMenu('chars')], ['Equipment selection', () => g.setMenu('gear')],
    ['Training ground', go({ mode: 'range', map: 'range', range: 'training' })],
    ['Free roam', go({ mode: 'free', map: roamMap }), !roam, 'Unlocks when chapter 5 is complete'],
    ['Settings', () => g.toggleSettings(true, 'general')], ['Graphics', () => g.toggleSettings(true, 'graphics')],
    ['Audio', () => g.toggleSettings(true, 'audio')], ['Controls', () => g.toggleSettings(true, 'controls')],
    ['Credits', () => g.setMenu('credits')], ['Exit', () => g.setMenu('exit')],
  ]
  return (
    <div className="panel">
      <h1>KARACHI STRIKE</h1>
      <h2>Survive the city. Complete the mission.</h2>
      <div className="grid">{items.map(([label, fn, off, why]) => <button key={label} onClick={fn} disabled={!!off} title={off ? why : ''}>{label}</button>)}</div>
    </div>
  )
}
