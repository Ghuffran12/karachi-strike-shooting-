// Game logic tests in plain Node: zombie state machine, story stages, progression, saves and every mode's rules.
globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null }, setItem(k, v) { this.d[k] = String(v) } }
const { stepZombie, makeZombie, hitZombie, CLASSES } = await import('../src/game/zombies/zombieFsm.js')
const { useGame } = await import('../src/store/gameStore.js')
const { load } = await import('../src/game/save/save.js')
const { cur, MAPS, CHAPTERS } = await import('../src/game/missions/index.js')
const { chapterOpen, isOpen, CHARS } = await import('../src/game/progression/progress.js')
let fails = 0
const ok = (name, c) => { if (!c) fails++; console.log(c ? 'PASS' : 'FAIL', name) }
const S = () => useGame.getState()
const play = (o) => { S().launch(o); S().advance(); if (S().screen === 'cinematic') S().beginPlay() }

// ---- zombie state machine
const z = makeZombie('standard'), seen = [z.state]
for (let i = 0; i < 600; i++) { const r = stepZombie(z, 0.05, Math.max(0.5, 8 - i * 0.02), 0, false); if (seen.at(-1) !== z.state) seen.push(z.state); if (r.strike) { seen.push('STRIKE'); break } }
ok('zombie: dormant > awakening > alerted > pursuing > attacking > strike', seen.join('>') === 'dormant>awakening>alerted>pursuing>attacking>STRIKE')
const sp = makeZombie('special', 'pursuing'); sp.t = 2.5
ok('special infected lunges', stepZombie(sp, 0.01, 10, 0, false).vx > CLASSES.special.speed * 2)
const bo = makeZombie('boss', 'pursuing'); stepZombie(bo, 0.05, 3, 0, false)
ok('boss attacks from long reach', bo.state === 'attacking')
const hb = makeZombie('boss', 'pursuing'), hs = makeZombie('standard', 'pursuing'), hd = makeZombie('standard', 'dormant')
hitZombie(hb, 10); hitZombie(hs, 10); hitZombie(hd, 10)
ok('boss resists stun, standard is stunned, shot dormant wakes', hb.state === 'pursuing' && hs.state === 'stunned' && hd.state === 'alerted')
const st = makeZombie('fast', 'pursuing'); hitZombie(st, 4, 2.2)
ok('non-lethal stunner stuns for its full duration, boss is immune', st.state === 'stunned' && st.stunLen === 2.2 && hitZombie(makeZombie('boss', 'pursuing'), 4, 2.2) === false)
stepZombie(st, 1, 5, 0, false); ok('stun lasts longer than a normal hit', st.state === 'stunned')
stepZombie(st, 1.5, 5, 0, false); ok('then the zombie recovers', st.state === 'pursuing')
ok('lethal hit defeats and reports the kill; difficulty scales health', hitZombie(makeZombie('fast'), 99) === true && makeZombie('heavy', 'dormant', 1.3).hp === CLASSES.heavy.hp * 1.3)

// ---- story flow, chapter 1
play({ mode: 'story', map: 'dha', intro: true })
ok('new game: loading, intro cinematic, play', S().screen === 'playing' && cur.m.id === 'dha')
S().nextStage(); ok('use stage advances and saves a checkpoint', S().objective === 1 && load().checkpoint.objective === 1)
S().nextStage(); ok('hold stage completes into the rescue stage', S().objective === 2 && cur.m.stages[2].type === 'rescue')
S().rescue(); S().rescue(); ok('two survivors safe, rescue continues', S().objective === 2 && S().rescued === 2)
S().rescue(); ok('third survivor completes the rescue stage', S().objective === 3 && cur.m.stages[3].type === 'finish')
S().win(); ok('reaching the checkpoint starts the ending cinematic', S().screen === 'outro')
S().cineDone(); ok('ending shows the radio message and the unlock', S().screen === 'won' && S().result.sub.includes('Gulistan-e-Johar') && S().result.sub.includes('Sana'))
ok('completion is saved: done flag, best score, no stale checkpoint', load().done.dha && load().best.dha === S().score && load().checkpoint === null)
ok('chapter 2 opens only after chapter 1', chapterOpen(1, load().done) && !chapterOpen(2, load().done))
ok('Sana unlocks with chapter 1, Dawood does not', isOpen(CHARS.sana.need, load().done) && !isOpen(CHARS.dawood.need, load().done))
ok('first achievements recorded', !!load().ach.ch_dha)

// ---- collect stage and mission items (chapter 4)
play({ mode: 'story', map: 'nagan' }); useGame.setState({ objective: 1 })
S().collect('rec1', 'record'); ok('first record found, stage continues', S().objective === 1 && S().records === 1)
S().collect('rec2', 'record'); S().collect('rec3', 'record'); ok('all three records advance the stage', S().objective === 2)

// ---- timed rescue (chapter 2)
play({ mode: 'story', map: 'gulistan' }); useGame.setState({ objective: 3 }); S().nextStage()
ok('rescue stage starts its evacuation timer', S().timeLeft === 240)
useGame.setState({ timeLeft: 2 }); S().tick(); S().tick()
ok('timer running out fails the evacuation', S().screen === 'dead' && S().result.title === 'EVACUATION FAILED')

// ---- Continue restores the saved chapter and stage
play({ mode: 'story', map: 'faisal' }); useGame.setState({ objective: 2 }); S().checkpoint()
play({ mode: 'story', map: 'dha' })
S().launch({ resume: true }); S().advance()
ok('Continue loads the saved map and objective', cur.m.id === 'faisal' && S().objective === 2 && S().mode === 'story' && S().screen === 'playing')

// ---- combat, health, equipment
play({ mode: 'story', map: 'dha' }); S().collect('x', 'armor'); S().damage(40)
ok('armour soaks half of a hit', S().hp === 80 && S().armor === 30)
S().tryFire(); S().heal()
ok('Rafay medkit heals 65 and a shot spends ammo', S().hp === 100 && S().medkits === 0 && S().ammo.rifle.mag === 29)
S().startReload(); S().finishReload(); ok('reload refills the magazine', S().ammo.rifle.mag === 30)
S().toggleLight(); S().drainBattery(100); ok('spare battery swaps in', S().light && S().battery === 100 && S().batteries === 0)
S().drainBattery(100); ok('empty battery turns the light off', !S().light && S().battery === 0)
S().collect('b', 'battery'); ok('battery pickup', S().batteries === 1)
S().addKill(100); ok('kill scores and awards first blood', S().score === 100 && S().kills === 1 && load().ach.first)

// ---- characters and equipment
useGame.setState({ sel: { ...S().sel, char: 'dawood', loadout: ['sniper', 'heavy', 'stun'] } }); play({ mode: 'story', map: 'dha' })
ok('chosen character perk and loadout apply (armour, first weapon)', S().armor === 50 && S().weapon === 'sniper')
S().setSel({ char: 'rafay', loadout: ['rifle', 'pistol', 'stun'] })

// ---- modes
play({ mode: 'survival', map: 'urban' }); useGame.setState({ score: 500, wave: 3 }); S().damage(999)
ok('survival death records the best score on any map', S().screen === 'dead' && S().result.title === 'YOU FELL' && load().best['survival:urban'] === 500)
play({ mode: 'team', map: 'industrial' }); S().damage(999)
ok('team mode: death means spectating, not game over', S().screen === 'playing' && S().spectating && S().hp === 0)
play({ mode: 'range', map: 'range', range: 'sniper' }); ok('sniper challenge forces the sniper rifle', S().weapon === 'sniper')
play({ mode: 'range', map: 'range', range: 'training' }); ok('training ground keeps your loadout', S().weapon === 'rifle' && S().mode === 'range')
S().finish({ title: 'CHALLENGE COMPLETE', sub: 'x' }, 'range:pistol', 80)
ok('challenge results are stored as records', S().screen === 'won' && load().best['range:pistol'] === 80)
play({ mode: 'free', map: 'nipa' }); for (let i = 0; i < 6; i++) S().collect('s' + i, 'ammo')
ok('free roam exploration achievement', load().ach.explorer)
ok('all 12 maps selectable, free roam locked until chapter 5', Object.keys(MAPS).length === 12 && !isOpen('faisal', load().done) && CHAPTERS.length === 5)

// ---- settings and selections persist
S().setSettings({ sens: 1.5, gfx: 'low', music: 0.3 }); S().setSel({ difficulty: 'hard', team: 'b' })
ok('settings and selections persist across sessions', load().settings.sens === 1.5 && load().settings.gfx === 'low' && load().sel.difficulty === 'hard' && load().sel.team === 'b')
process.exit(fails ? 1 : 0)
