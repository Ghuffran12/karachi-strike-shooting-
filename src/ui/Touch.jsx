import { useRef } from 'react'
import { input } from '../game/controls/input.js'
import { useGame } from '../store/gameStore.js'

const R = 50
const TAP = {
  jump: () => (input.jump = true), interact: () => (input.interact = true), reload: () => (input.reload = true), heal: () => (input.heal = true),
  light: () => { input.done.light = true; useGame.getState().toggleLight() },
  swap: () => { const { weapon, sel } = useGame.getState(); input.weaponKey = ((sel.loadout.indexOf(weapon) + 1) % 3) + 1 },
  crouch: () => (input.keys.KeyC = !input.keys.KeyC),
  pause: () => useGame.getState().setScreen('paused'),
  bag: () => useGame.getState().setScreen('inventory'),
}
// [label, right %, bottom %, action, held]
const BTN = [
  ['Fire', 4, 24, 'fire', 1], ['Aim', 18, 34, 'aim', 1], ['Jump', 4, 42, 'jump'], ['Use', 18, 12, 'interact'],
  ['Reload', 31, 22, 'reload'], ['Light', 31, 40, 'light'], ['Swap', 44, 12, 'swap'], ['Med', 44, 30, 'heal'], ['Crouch', 31, 58, 'crouch'],
]

// Landscape touch controls: left stick, drag-to-look on the right, action buttons. Multi-touch via pointer events.
export default function Touch() {
  const knob = useRef(), joy = useRef(null), look = useRef(null)
  const grab = (e) => e.currentTarget.setPointerCapture(e.pointerId)
  const stick = {
    onPointerDown: (e) => { grab(e); joy.current = [e.clientX, e.clientY] },
    onPointerMove: (e) => {
      if (!joy.current) return
      let x = (e.clientX - joy.current[0]) / R, y = (e.clientY - joy.current[1]) / R
      const m = Math.hypot(x, y)
      if (m > 1) { x /= m; y /= m }
      input.mv.x = x; input.mv.y = y; input.mvLen = Math.min(1, m)
      knob.current.style.transform = `translate(${x * R}px,${y * R}px)`
    },
    onPointerUp: () => { joy.current = null; input.mv.x = input.mv.y = input.mvLen = 0; knob.current.style.transform = '' },
  }
  const drag = {
    onPointerDown: (e) => { grab(e); look.current = [e.clientX, e.clientY] },
    onPointerMove: (e) => {
      if (!look.current) return
      const k = 0.006 * useGame.getState().settings.sens
      input.yaw -= (e.clientX - look.current[0]) * k
      input.pitch = Math.max(-0.6, Math.min(0.8, input.pitch - (e.clientY - look.current[1]) * k))
      look.current = [e.clientX, e.clientY]
    },
    onPointerUp: () => (look.current = null),
  }
  return (
    <div className="touch">
      <div className="look" {...drag} />
      <div className="joy" {...stick}><i ref={knob} /></div>
      {BTN.map(([label, r, b, k, held]) => (
        <div key={k} className={'tb' + (k === 'fire' ? ' big' : '')} style={{ right: r + '%', bottom: b + '%' }}
          {...(held
            ? { onPointerDown: (e) => { grab(e); input[k] = true }, onPointerUp: () => (input[k] = false), onPointerCancel: () => (input[k] = false) }
            : { onPointerDown: TAP[k] })}>{label}</div>
      ))}
      <div className="tb" style={{ top: 12, left: '45%' }} onPointerDown={TAP.pause}>Pause</div>
      <div className="tb" style={{ top: 12, left: '53%' }} onPointerDown={TAP.bag}>Bag</div>
    </div>
  )
}
