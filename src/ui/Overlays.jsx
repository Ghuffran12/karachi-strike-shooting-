import { useEffect, useRef, useState } from 'react'
import { useGame } from '../store/gameStore.js'
import { input, isTouch } from '../game/controls/input.js'
import { shared } from '../game/engine/shared.js'
import { registry } from '../game/zombies/registry.js'
import { cur } from '../game/missions/index.js'
import { CHAPTER_IDS } from '../game/progression/progress.js'
import { load, save } from '../game/save/save.js'
import { sfx } from '../game/audio/sfx.js'

const useTick = (ms) => {
  const [, set] = useState(0)
  useEffect(() => { const id = setInterval(() => set((n) => n + 1), ms); return () => clearInterval(id) }, [])
}
const lock = () => { if (!isTouch()) document.querySelector('canvas:not(.mm)')?.requestPointerLock() }

// Cinematic overlay (intro or ending): black-screen titles, subtitles, closing messages, pause and skip.
export function Cinematic() {
  useTick(100)
  const c = shared.cine, d = c.data || { lines: [], title: [], blackUntil: 0, end: 1 }, t = c.t
  const line = d.lines.find(([a, b]) => t >= a && t < b)
  const title = d.title.filter(([a]) => t >= a).pop()
  const black = t < d.blackUntil ? 1 : Math.max(0, 1 - (t - d.blackUntil) / 2)
  useEffect(() => { if (line?.[4]) sfx('radio') }, [line && line[3]])
  const skip = () => { const s = useGame.getState(); if (s.screen === 'outro') return s.cineDone(); s.beginPlay(); lock() }
  return (
    <div className="cine">
      <div className="black" style={{ opacity: black }}>{t < d.blackUntil && title && <h1 key={title[1]}>{title[1]}</h1>}</div>
      {d.final && <div className="final">{d.final.map((s, i) => t > d.end - 7 + i * 2 && <div key={s}>{s}</div>)}</div>}
      {line && <div className="sub"><b>{line[2]}</b>{line[3]}</div>}
      <div className="cbtn">
        <button onClick={() => (c.paused = !c.paused)}>{c.paused ? 'Resume' : 'Pause'}</button>
        <button onClick={skip}>Skip</button>
      </div>
    </div>
  )
}

const TIPS = {
  team: 'Rounds cycle capture, plant-and-defend and rescue. Hold the zone, watch your flanks and win three rounds.',
  survival: 'Endless waves. Shelter in the green ring to recover health and grab the supplies dropped between waves.',
  range: 'Hit the targets for points: bullseye 10, inner ring 6, outer ring 3. Mind your ammunition.',
  free: 'No objectives. Explore, collect supplies and see what the city is hiding.',
}

// Per-map loading screen: location name, chapter and a gameplay tip.
export function Loading() {
  const M = cur.m, mode = useGame.getState().mode, ci = CHAPTER_IDS.indexOf(M.id)
  return (
    <div className="panel load">
      <h2>{mode === 'story' ? `CHAPTER ${ci + 1}` : mode === 'range' ? 'SHOOTING RANGE' : mode === 'team' ? 'TEAM OBJECTIVE' : mode === 'survival' ? 'ZOMBIE SURVIVAL' : 'FREE ROAM'}</h2>
      <h1>{M.name}</h1>
      <h2>{M.title}</h2>
      <p>{mode === 'story' ? `Difficulty: ${M.difficulty}. ${M.tip}` : TIPS[mode]}</p>
      <div className="bar2"><i /></div>
      <p>Loading</p>
    </div>
  )
}

const STEPS = [
  ['lock', 'Click the screen to capture the mouse'], ['move', 'Walk: WASD or the left stick'], ['crouch', 'Crouch: C'],
  ['light', 'Flashlight: F'], ['shoot', 'Shoot: left click or Fire'],
]

// First-run tutorial checklist; each step ticks off when the player does it, then it never shows again.
export function Tutorial() {
  const [d, setD] = useState({})
  useEffect(() => {
    const id = setInterval(() => setD({ ...input.done, lock: !!document.pointerLockElement || isTouch() }), 300)
    return () => clearInterval(id)
  }, [])
  const all = STEPS.every(([k]) => d[k])
  useEffect(() => { if (all) save({ tut: true }) }, [all])
  if (all || load().tut) return null
  return <div className="tut"><b>Training</b>{STEPS.map(([k, t]) => <div key={k} className={d[k] ? 'ok' : ''}>{d[k] ? '✓' : '○'} {t}</div>)}</div>
}

// Top-down map of the whole level plus the elapsed timer. Dormant infected and enemy team members stay hidden.
export function Minimap() {
  const cv = useRef()
  useTick(1000)
  useEffect(() => {
    const id = setInterval(() => {
      const x = cv.current?.getContext('2d'), g = useGame.getState(), M = cur.m
      if (!x) return
      const S = 50 / M.half, X = (v) => 52 + v * S
      const dot = (px, pz, c, r = 2.5) => { x.fillStyle = c; x.beginPath(); x.arc(X(px), X(pz), r, 0, 6.3); x.fill() }
      x.fillStyle = '#0a1318cc'; x.fillRect(0, 0, 104, 104)
      x.fillStyle = '#3b4252'
      M.blocks.forEach(([bx, bz, w, d, h, , by = 0]) => { if (h > 1 && by < 4) x.fillRect(X(bx - w / 2), X(bz - d / 2), w * S, d * S) })
      const st = g.mode === 'story' && M.stages[g.objective]
      if (st?.at) dot(st.at[0], st.at[1], '#ffb23e', 3)
      if (st?.type === 'rescue') M.survivors.forEach((s) => shared.survivors[s.id] === 'waiting' && dot(s.x, s.z, '#5aa8c9'))
      if (g.mode === 'team' && shared.zone) dot(shared.zone[0], shared.zone[1], '#ffd23e', 5)
      const mine = g.sel.team
      registry.forEach((e) => {
        const p = e.pos?.(), s = e.state?.()
        if (!p || s === 'dormant' || s === 'defeated') return
        if (e.team) { if (e.team === mine) dot(p.x, p.z, '#5aa8c9', 2.5) } else dot(p.x, p.z, '#ff5a4d', 2)
      })
      const P = shared.player
      dot(P.x, P.z, '#fff', 3)
      x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(X(P.x), X(P.z)); x.lineTo(X(P.x + shared.dir.x * 6), X(P.z + shared.dir.z * 6)); x.stroke()
    }, 120)
    return () => clearInterval(id)
  }, [])
  const secs = Math.floor((Date.now() - useGame.getState().t0) / 1000)
  const mm = String(Math.floor(secs / 60)).padStart(2, '0'), ss = String(secs % 60).padStart(2, '0')
  return <div><canvas ref={cv} className="mm" width="104" height="104" />Time {mm}:{ss}</div>
}
