import { useGame } from '../../store/gameStore.js'

const blank = () => ({
  keys: {}, yaw: 0, pitch: 0.1, fire: false, aim: false, interact: false, reload: false, heal: false, jump: false,
  weaponKey: 0, mv: { x: 0, y: 0 }, mvLen: 0, done: {},
})
export const input = blank()
export const isTouch = () => !!window.matchMedia?.('(pointer: coarse)').matches

// Keyboard and mouse (pointer lock); the touch overlay writes to the same `input` object. Returns a cleanup function.
export function bindInput(el) {
  Object.assign(input, blank())
  const st = () => useGame.getState()
  const ev = [
    [window, 'keydown', (e) => {
      if (e.code === 'Tab') { e.preventDefault(); useGame.setState({ showBoard: true }) }
      input.keys[e.code] = true
      if (e.repeat) return
      const s = st()
      if (e.code === 'KeyE') input.interact = true
      if (e.code === 'KeyR') input.reload = true
      if (e.code === 'KeyH') input.heal = true
      if (e.code === 'KeyF') { input.done.light = true; s.toggleLight() }
      if (e.code === 'Digit1') input.weaponKey = 1
      if (e.code === 'Digit2') input.weaponKey = 2
      if (e.code === 'Digit3') input.weaponKey = 3
      if (e.code === 'KeyI' && (s.screen === 'playing' || s.screen === 'inventory')) {
        const open = s.screen === 'playing'
        s.setScreen(open ? 'inventory' : 'playing')
        if (!open && !isTouch()) el.requestPointerLock()
      }
    }],
    [window, 'keyup', (e) => { input.keys[e.code] = false; if (e.code === 'Tab') useGame.setState({ showBoard: false }) }],
    [el, 'mousedown', (e) => {
      if (st().screen !== 'playing') return
      if (!document.pointerLockElement) return isTouch() ? undefined : el.requestPointerLock()
      if (e.button === 0) input.fire = true
      if (e.button === 2) input.aim = true
    }],
    [window, 'mouseup', (e) => { if (e.button === 0) input.fire = false; if (e.button === 2) input.aim = false }],
    [window, 'mousemove', (e) => {
      if (!document.pointerLockElement) return
      const k = 0.0022 * st().settings.sens * (st().scoped ? 0.25 : 1)
      input.yaw -= e.movementX * k
      input.pitch = Math.max(-0.6, Math.min(0.8, input.pitch - e.movementY * k))
    }],
    [document, 'pointerlockchange', () => { if (!document.pointerLockElement && st().screen === 'playing') st().setScreen('paused') }],
    [el, 'contextmenu', (e) => e.preventDefault()],
  ]
  ev.forEach(([t, n, f]) => t.addEventListener(n, f))
  return () => ev.forEach(([t, n, f]) => t.removeEventListener(n, f))
}
