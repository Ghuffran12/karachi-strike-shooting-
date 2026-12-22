// Original arcade-style equipment. model = [width, height, length, colour] of the in-hand shape.
export const WEAPONS = {
  pistol: { name: 'SIDEARM', cls: 'Pistol', mag: 12, rate: 0.3, damage: 28, reload: 1.1, auto: false, range: 60, spread: 0.004, model: [0.07, 0.12, 0.3, '#15171c'] },
  rifle: { name: 'CARBINE', cls: 'Rifle', mag: 30, rate: 0.11, damage: 15, reload: 1.8, auto: true, range: 90, spread: 0.014, model: [0.08, 0.12, 0.7, '#15171c'] },
  sniper: { name: 'LONGSIGHT', cls: 'Precision', mag: 5, rate: 1.1, damage: 120, reload: 2.4, auto: false, range: 220, spread: 0.0006, scope: true, model: [0.07, 0.14, 1.0, '#202830'] },
  heavy: { name: 'HAMMERFALL', cls: 'Heavy arcade', mag: 60, rate: 0.07, damage: 11, reload: 3.4, auto: true, range: 70, spread: 0.03, model: [0.14, 0.18, 0.8, '#2b2b33'] },
  stun: { name: 'ARC-9 STUNNER', cls: 'Non-lethal', mag: 8, rate: 0.6, damage: 4, reload: 1.5, auto: false, range: 28, spread: 0.006, stun: 2.2, model: [0.09, 0.14, 0.4, '#2a4a6a'] },
}
