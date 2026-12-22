import { useEffect } from 'react'
import { useGame } from '../store/gameStore.js'
import { WEAPONS } from '../game/combat/weapons.js'
import { cur, CHAPTERS } from '../game/missions/index.js'
import { load } from '../game/save/save.js'
import { initAudio, sfx } from '../game/audio/sfx.js'
import { isTouch } from '../game/controls/input.js'
import { TEAMS } from '../game/progression/progress.js'
import { Cinematic, Loading, Tutorial, Minimap } from './Overlays.jsx'
import { Inventory, Settings } from './Screens.jsx'
import Menus from './Menus.jsx'
import Touch from './Touch.jsx'

const Bar = ({ v, c }) => <div className={'bar ' + c}><i style={{ width: v + '%' }} /></div>
const lock = () => { if (!isTouch()) document.querySelector('canvas:not(.mm)')?.requestPointerLock() }
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

function objective(g, M) {
  if (g.mode === 'story') {
    const st = M.stages[g.objective]
    if (!st) return ''
    const extra = st.type === 'collect' ? ` (${g.records}/${st.n})` : st.type === 'rescue' ? ` (${g.rescued}/${M.survivors.length})` : st.type === 'hold' ? ` (wave ${g.wave}/${st.waves.length})` : ''
    return st.text + extra
  }
  if (g.mode === 'survival') return `Wave ${g.wave}. Shelter in the green ring to recover health`
  if (g.mode === 'free') return `Supplies found ${g.taken.length}, infected defeated ${g.kills}`
  return g.info[2] || ''
}

export default function Hud() {
  const g = useGame(), s = g.screen, saved = load(), M = cur.m
  useEffect(() => { if (s !== 'playing') document.exitPointerLock?.() }, [s])
  const resume = () => { g.setScreen('playing'); lock() }
  const go = (o) => () => { initAudio(); sfx('click'); g.launch(o) }
  const again = { mode: g.mode, map: g.map, range: g.range }
  const btn = (label, fn) => <button key={label} onClick={fn}>{label}</button>
  const menu = btn('Main menu', () => g.setScreen('menu'))
  const panel = (title, sub, ...btns) => <div className="panel dim"><h1>{title}</h1><h2>{sub}</h2><div>{btns}</div></div>

  let body
  if (s === 'menu') body = <Menus />
  else if (s === 'loading') body = <Loading />
  else if (s === 'cinematic' || s === 'outro') body = <Cinematic />
  else {
    const w = WEAPONS[g.weapon], a = g.ammo[g.weapon], zm = ['story', 'survival', 'free'].includes(g.mode)
    const next = g.mode === 'story' ? CHAPTERS[CHAPTERS.findIndex((m) => m.id === g.map) + 1] : null
    body = (
      <>
        {s !== 'won' && <div className="hud">
          <div className="tl">
            <b>{M.name}</b>{M.kind === 'story' ? `, ${M.title.toLowerCase()}` : ''}<br /><span>{objective(g, M)}</span>
            {g.timeLeft != null && <><br />Evacuation window {mmss(g.timeLeft)}</>}
          </div>
          <div className="mid">{g.info.slice(0, 2).map((l, i) => <div key={i}>{l}</div>)}</div>
          <div className="tr">Score {g.score}{zm && <><br />Infected {g.alive}</>}<Minimap /></div>
          <div className="bl">
            <Bar v={g.hp} c="hp" /><Bar v={g.armor} c="ar" />
            Health {Math.ceil(g.hp)}, armour {Math.ceil(g.armor)}, medkits {g.medkits}<br />
            Flashlight {g.light ? 'on' : 'off'} {g.battery}%, spare batteries {g.batteries}
          </div>
          <div className="br"><b>{w.name}</b><em>{g.reloading ? 'RELOADING' : `${a.mag} / ${a.reserve}`}</em></div>
          {g.boss && <div className="boss">Boss infected<Bar v={(g.boss.hp / g.boss.max) * 100} c="hp" /></div>}
          <div className="xh" />
          {g.hitAt > 0 && <div key={'h' + g.hitAt} className="hit" />}
          {g.dmgAt > 0 && <div key={'d' + g.dmgAt} className="dmg" />}
          {g.prompt && <div className="prompt">[E] {g.prompt}</div>}
          {g.spectating && <div className="prompt">ELIMINATED. THE NEXT ROUND STARTS SOON</div>}
          {g.notice && <div key={g.noticeAt} className="toast">{g.notice}</div>}
          {g.showBoard && g.board.length > 0 && (
            <div className="board"><table>
              <thead><tr><th>Name</th><th>Team</th><th>Kills</th><th>Deaths</th></tr></thead>
              <tbody>{[...g.board].sort((x, y) => y.k - x.k).map((r, i) => <tr key={i}><td>{r.name}</td><td>{TEAMS[r.team].name}</td><td>{r.k}</td><td>{r.d}</td></tr>)}</tbody>
            </table></div>
          )}
          <Tutorial />
        </div>}
        {g.scoped && <div className="scope" />}
        {s === 'playing' && isTouch() && <Touch />}
        {s === 'paused' && panel('PAUSED', M.name, btn('Resume', resume), btn('Settings', () => g.toggleSettings(true, 'general')), btn('Restart', go(again)), menu)}
        {s === 'inventory' && <Inventory close={resume} />}
        {s === 'dead' && panel(g.result?.title || 'YOU DIED', g.result?.sub || `Score ${g.score}, kills ${g.kills}`, btn('Retry', go(again)), g.mode === 'story' && saved.checkpoint && btn('Load checkpoint', go({ resume: true })), menu)}
        {s === 'won' && panel(g.result?.title || 'COMPLETE', g.result?.sub || '', next && btn('Next chapter', go({ mode: 'story', map: next.id, intro: true })), btn('Play again', go(again)), menu)}
      </>
    )
  }
  return <>{body}{g.showSettings && <Settings />}</>
}
