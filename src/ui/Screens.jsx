import { useGame } from '../store/gameStore.js'
import { WEAPONS } from '../game/combat/weapons.js'
import { cur } from '../game/missions/index.js'

const row = (k, v) => <div key={k} className="row"><span>{k}</span><b>{v}</b></div>

export function Inventory({ close }) {
  const g = useGame(), M = cur.m
  return (
    <div className="panel dim">
      <h1 className="sm">INVENTORY</h1>
      <div className="inv">
        <h3>Medical</h3>{row('Medkits', g.medkits)}{row('Health', Math.ceil(g.hp))}{row('Armour', Math.ceil(g.armor))}
        <h3>Ammunition</h3>{Object.keys(WEAPONS).map((k) => row(WEAPONS[k].name + (g.sel.loadout.includes(k) ? ' (loadout)' : ''), `${g.ammo[k].mag} loaded, ${g.ammo[k].reserve} reserve`))}
        <h3>Utility</h3>{row('Flashlight battery', g.battery + '%')}{row('Spare batteries', g.batteries)}
        <h3>Mission</h3>{row('Survivors safe', `${g.rescued} of ${M.survivors?.length || 0}`)}{row('Mission items', g.records)}{row('Infected defeated', g.kills)}
      </div>
      <div><button onClick={() => g.heal()}>Use medkit</button><button onClick={close}>Close</button></div>
    </div>
  )
}

const CONTROLS = [
  ['Move', 'W A S D'], ['Look', 'Mouse (click the screen to capture it)'], ['Shoot / aim', 'Left / right mouse button'], ['Sprint / crouch / jump', 'Shift / C / Space'],
  ['Reload / interact / medkit', 'R / E / H'], ['Flashlight', 'F'], ['Equipment slots', '1, 2 and 3'], ['Inventory / scoreboard', 'I / Tab'], ['Pause', 'Esc'],
  ['Touch screens', 'Left stick to move, drag the right side to look, on-screen buttons for actions'],
]

export function Settings() {
  const g = useGame(), c = g.settings, tab = g.settingsTab
  const slider = (label, key, min, max, step) => (
    <label key={key}>{label} <input type="range" min={min} max={max} step={step} value={c[key]} onChange={(e) => g.setSettings({ [key]: +e.target.value })} /></label>
  )
  return (
    <div className="panel dim top">
      <h1 className="sm">SETTINGS</h1>
      <div>{['general', 'graphics', 'audio', 'controls'].map((t) => <button key={t} className={tab === t ? 'on' : ''} onClick={() => g.toggleSettings(true, t)}>{t}</button>)}</div>
      {tab === 'general' && (
        <>
          {slider('Look sensitivity', 'sens', 0.4, 2.5, 0.1)}
          <div>Difficulty {['easy', 'normal', 'hard'].map((q) => <button key={q} className={g.sel.difficulty === q ? 'on' : ''} onClick={() => g.setSel({ difficulty: q })}>{q}</button>)}</div>
        </>
      )}
      {tab === 'graphics' && (
        <>
          <div>Preset {['low', 'medium', 'high'].map((q) => <button key={q} className={c.gfx === q ? 'on' : ''} onClick={() => g.setSettings({ gfx: q })}>{q}</button>)}</div>
          <h2>Low renders at native resolution with fewer lamps, a shorter view distance and fewer civilians. High renders at up to twice the resolution.</h2>
        </>
      )}
      {tab === 'audio' && <>{slider('Master volume', 'vol', 0, 1, 0.05)}{slider('Music and ambience', 'music', 0, 1, 0.05)}{slider('Effects', 'fx', 0, 1, 0.05)}</>}
      {tab === 'controls' && <div className="inv">{CONTROLS.map(([k, v]) => row(k, v))}</div>}
      <button onClick={() => g.toggleSettings(false)}>Back</button>
    </div>
  )
}
