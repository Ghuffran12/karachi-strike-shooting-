// Procedural audio, no asset files: wind bed, distant sirens, effects and a drone that intensifies in combat.
let ctx, master, sfxBus, musBus, drone, buf, lastGrowl = 0
const mix = { vol: 0.6, music: 0.8, fx: 1 }

export function setMix(p) {
  Object.assign(mix, { vol: p.vol ?? mix.vol, music: p.music ?? mix.music, fx: p.fx ?? mix.fx })
  if (master) { master.gain.value = mix.vol; musBus.gain.value = mix.music; sfxBus.gain.value = mix.fx }
}

export function initAudio() {
  if (ctx) return ctx.resume()
  ctx = new (window.AudioContext || window.webkitAudioContext)()
  master = ctx.createGain(); sfxBus = ctx.createGain(); musBus = ctx.createGain()
  sfxBus.connect(master); musBus.connect(master); master.connect(ctx.destination)
  setMix({})
  buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const wind = ctx.createBufferSource(), wf = ctx.createBiquadFilter(), wg = ctx.createGain()
  wind.buffer = buf; wind.loop = true; wf.type = 'lowpass'; wf.frequency.value = 350; wg.gain.value = 0.07
  wind.connect(wf).connect(wg).connect(musBus); wind.start()
  const lp = ctx.createBiquadFilter(), dg = ctx.createGain()
  lp.type = 'lowpass'; lp.frequency.value = 260; dg.gain.value = 0.035
  ;[55, 82.6, 110.5].forEach((hz) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz; o.connect(lp); o.start() })
  lp.connect(dg).connect(musBus); drone = { lp, dg }
  setInterval(() => tone('sine', 520, 840, 4, 0.02), 17000)
}

function tone(type, f0, f1, dur, v = 0.2, delay = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + delay
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur)
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur)
  o.connect(g).connect(sfxBus); o.start(t); o.stop(t + dur)
}
function burst(hz, dur, v = 0.3, type = 'bandpass') {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime
  s.buffer = buf; f.type = type; f.frequency.value = hz
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur)
  s.connect(f).connect(g).connect(sfxBus); s.start(t, Math.random()); s.stop(t + dur)
}
const FX = {
  pistol: () => { burst(1800, 0.12, 0.4); tone('square', 140, 40, 0.12, 0.3) },
  rifle: () => { burst(2400, 0.09, 0.35); tone('square', 180, 50, 0.09, 0.25) },
  sniper: () => { burst(900, 0.35, 0.5, 'lowpass'); tone('square', 90, 30, 0.3, 0.4) },
  heavy: () => { burst(1500, 0.07, 0.35); tone('square', 120, 45, 0.07, 0.28) },
  stun: () => { tone('sawtooth', 1400, 200, 0.25, 0.25); burst(4000, 0.2, 0.15, 'highpass') },
  reload: () => { tone('square', 900, 700, 0.04, 0.15); tone('square', 500, 400, 0.05, 0.15, 0.5) },
  hit: () => tone('sawtooth', 220, 80, 0.12, 0.2),
  growl: () => { tone('sawtooth', 110, 60, 0.7, 0.18); burst(300, 0.6, 0.15, 'lowpass') },
  hurt: () => { burst(200, 0.25, 0.5, 'lowpass'); tone('sine', 90, 40, 0.25, 0.4) },
  pickup: () => { tone('triangle', 660, 660, 0.08, 0.25); tone('triangle', 990, 990, 0.12, 0.25, 0.08) },
  radio: () => burst(3200, 0.45, 0.2, 'highpass'),
  round: () => [440, 660].forEach((f, i) => tone('square', f, f, 0.12, 0.2, i * 0.15)),
  boss: () => { tone('sawtooth', 70, 35, 1.2, 0.3); burst(150, 1, 0.3, 'lowpass') },
  win: () => [523, 659, 784].forEach((f, i) => tone('triangle', f, f, 0.6, 0.25, i * 0.25)),
  click: () => tone('square', 1200, 800, 0.03, 0.12),
}
export function sfx(name) {
  if (!ctx || ctx.state !== 'running') return
  if (name === 'growl') { if (ctx.currentTime - lastGrowl < 0.5) return; lastGrowl = ctx.currentTime }
  FX[name]?.()
}
export function setMusic(mode) { // 'calm' | 'combat'
  if (!drone) return
  const c = mode === 'combat', t = ctx.currentTime
  drone.dg.gain.setTargetAtTime(c ? 0.1 : 0.035, t, 0.5)
  drone.lp.frequency.setTargetAtTime(c ? 900 : 260, t, 0.5)
}
