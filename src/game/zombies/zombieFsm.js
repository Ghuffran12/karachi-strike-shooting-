// Pure zombie logic: dormant > awakening > wandering > alerted > pursuing > attacking > stunned > defeated
export const CLASSES = {
  standard: { hp: 60, speed: 2.4, dmg: 8, scale: 1, color: '#4f6b45', skin: '#8fa77a', score: 100 },
  fast: { hp: 35, speed: 4.8, dmg: 5, scale: 0.92, color: '#7b7f2e', skin: '#b4b87a', score: 150 },
  heavy: { hp: 200, speed: 1.6, dmg: 18, scale: 1.35, color: '#3c4a66', skin: '#7a8aa0', score: 300, nostun: true },
  special: { hp: 90, speed: 3.2, dmg: 12, scale: 1.05, color: '#8a3b6b', skin: '#c9a0b8', score: 400, dash: true },
  boss: { hp: 700, speed: 2.1, dmg: 28, scale: 1.7, color: '#7a2222', skin: '#a05050', score: 2000, reach: 3.4, nostun: true },
}

export const makeZombie = (type, state = 'dormant', hpMul = 1) => ({
  type, state, hp: CLASSES[type].hp * hpMul, t: 0, stunCd: 0, flash: 0, heading: Math.random() * 6.28, hitDealt: false,
})

// dx, dz: vector from the zombie to the player. heard: a loud noise reached this zombie.
export function stepZombie(z, dt, dx, dz, heard) {
  const c = CLASSES[z.type], dist = Math.hypot(dx, dz)
  let vx = 0, vz = 0, strike = false
  z.t += dt
  z.stunCd = Math.max(0, z.stunCd - dt)
  z.flash = Math.max(0, z.flash - dt)
  const go = (s) => { z.state = s; z.t = 0; z.hitDealt = false; z.stunLen = 0 }
  switch (z.state) {
    case 'dormant': if (dist < 6 || heard) go('awakening'); break
    case 'awakening': if (z.t > 1.2) go('alerted'); break
    case 'wandering':
      z.heading += (Math.random() - 0.5) * dt * 3
      vx = Math.sin(z.heading) * 0.9; vz = Math.cos(z.heading) * 0.9
      if (dist < 14 || heard) go('alerted')
      break
    case 'alerted': if (z.t > 0.6) go('pursuing'); break
    case 'pursuing': {
      const sp = c.speed * (c.dash && z.t % 3 > 2.2 ? 2.4 : 1) // special infected lunge every few seconds
      vx = (dx / (dist || 1)) * sp; vz = (dz / (dist || 1)) * sp
      if (dist < (c.reach || 1.7)) go('attacking'); else if (dist > 70) go('wandering')
      break
    }
    case 'attacking': {
      const reach = c.reach || 1.7
      if (z.t > 0.45 && !z.hitDealt) { z.hitDealt = true; strike = dist < reach + 0.7 }
      if (z.t > 1.1) go(dist < reach + 0.3 ? 'attacking' : 'pursuing')
      break
    }
    case 'stunned': if (z.t > (z.stunLen || 0.45)) go('pursuing'); break
  }
  return { vx, vz, strike }
}

// Applies damage; returns true on the killing blow. `stun` (seconds) comes from non-lethal equipment.
export function hitZombie(z, dmg, stun = 0) {
  if (z.state === 'defeated') return false
  z.hp -= dmg
  z.flash = 0.12
  if (z.hp <= 0) { z.state = 'defeated'; z.t = 0; return true }
  const c = CLASSES[z.type]
  if (stun && !c.nostun) { z.state = 'stunned'; z.t = 0; z.stunLen = stun; z.hitDealt = false }
  else if (['dormant', 'awakening', 'wandering'].includes(z.state)) { z.state = 'alerted'; z.t = 0 }
  else if (!c.nostun && z.stunCd <= 0) { z.state = 'stunned'; z.t = 0; z.stunCd = 2; z.hitDealt = false }
  return false
}
